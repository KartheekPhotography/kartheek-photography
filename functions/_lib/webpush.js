/* Web Push for Cloudflare Workers / Pages Functions (no dependencies).
   - Payload encryption: RFC 8291 (aes128gcm content coding, RFC 8188)
   - Sender identification: VAPID, RFC 8292 (ES256 JWT)
   Uses only WebCrypto, so it runs unchanged in Workers and Node 20+. */

const enc = new TextEncoder();

export const b64u = (bytes) => {
  let s = ""; const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const unb64u = (str) => {
  const s = String(str).replace(/-/g, "+").replace(/_/g, "/"), pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s + pad), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out;
};
const cat = (...parts) => { const n = parts.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

async function hkdf(ikm, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}

const jwkFor = (pubRaw, d) => ({ kty: "EC", crv: "P-256", x: b64u(pubRaw.slice(1, 33)), y: b64u(pubRaw.slice(33, 65)), ...(d ? { d } : {}), ext: true });

/* Encrypt `plaintext` (string or bytes) for a subscription's keys. Returns the request body bytes.
   `fixed` ({ asPublic, asPrivate (b64url d), salt }) is only for tests with the RFC vector. */
export async function encryptPayload({ p256dh, auth }, plaintext, fixed = null) {
  const uaPublic = unb64u(p256dh), authSecret = unb64u(auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error("bad_p256dh");
  const data = typeof plaintext === "string" ? enc.encode(plaintext) : plaintext;
  let asPublic, asPrivateKey;
  if (fixed) { asPublic = unb64u(fixed.asPublic); asPrivateKey = await crypto.subtle.importKey("jwk", jwkFor(asPublic, fixed.asPrivate), { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]); }
  else { const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]); asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey)); asPrivateKey = kp.privateKey; }
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPrivateKey, 256));
  const salt = fixed ? unb64u(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(ecdh, authSecret, cat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);
  if (data.length > 3800) throw new Error("payload_too_large");
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(data, new Uint8Array([2]))));
  const header = new Uint8Array(21); header.set(salt, 0); new DataView(header.buffer).setUint32(16, 4096); header[20] = 65;
  return cat(header, asPublic, cipher);
}

/* VAPID: Authorization header value for a push endpoint. publicKey = base64url 65-byte key, privateKey = base64url 32-byte d. */
export async function vapidAuthorization(endpoint, { publicKey, privateKey, subject }, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject || "mailto:admin@example.com" })));
  const key = await crypto.subtle.importKey("jwk", jwkFor(unb64u(publicKey), privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`)));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${publicKey}`;
}

export const vapidFromEnv = (env) => (env && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
  ? { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT || "mailto:kartheekphotography@gmail.com" } : null);

/* Send one push. Returns { ok, status, gone } — gone=true means the subscription is dead and should be removed. */
export async function sendPush(env, sub, payload, { ttl = 86400, urgency = "normal", topic } = {}) {
  const vapid = vapidFromEnv(env); if (!vapid) return { ok: false, status: 0, error: "vapid_not_configured" };
  try {
    const body = await encryptPayload({ p256dh: sub.p256dh, auth: sub.auth }, JSON.stringify(payload));
    const headers = { Authorization: await vapidAuthorization(sub.endpoint, vapid), TTL: String(ttl), Urgency: urgency, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" };
    if (topic) headers.Topic = String(topic).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
    const res = await fetch(sub.endpoint, { method: "POST", headers, body });
    const ok = res.status >= 200 && res.status < 300; let detail = ""; if (!ok) { try { detail = (await res.text()).slice(0, 160); } catch {} }
    return { ok, status: res.status, gone: res.status === 404 || res.status === 410, detail };
  } catch (e) { return { ok: false, status: 0, error: String(e && e.message || e) }; }
}
