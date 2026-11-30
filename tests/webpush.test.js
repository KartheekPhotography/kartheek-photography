/* Web Push: RFC 8291 Appendix A vector + VAPID signature check + decrypt round trip. */
import assert from "node:assert/strict";
import { webcrypto, createPublicKey, verify } from "node:crypto";
import { encryptPayload, vapidAuthorization, b64u, unb64u } from "../functions/_lib/webpush.js";
if (!globalThis.crypto) globalThis.crypto = webcrypto;

/* 1. Exact RFC 8291 example */
const RFC = {
  plaintext: "When I grow up, I want to be a watermelon",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  uaPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  body: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};
const out = await encryptPayload({ p256dh: RFC.uaPublic, auth: RFC.auth }, RFC.plaintext, { asPublic: RFC.asPublic, asPrivate: RFC.asPrivate, salt: RFC.salt });
assert.equal(b64u(out), RFC.body, "matches the RFC 8291 example byte for byte");

/* 2. Round trip with random keys, decrypted by an independent Node implementation */
import { createECDH, createDecipheriv, hkdfSync } from "node:crypto";
const ua = createECDH("prime256v1"); ua.generateKeys(); const auth = webcrypto.getRandomValues(new Uint8Array(16));
const msg = JSON.stringify({ title: "New lead", body: "Priya · ₹1,18,000", url: "/crm/#/leads" });
const body = await encryptPayload({ p256dh: b64u(ua.getPublicKey()), auth: b64u(auth) }, msg);
const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen);
const ecdh = ua.computeSecret(Buffer.from(asPub));
const ikm = Buffer.from(hkdfSync("sha256", ecdh, Buffer.from(auth), Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), Buffer.from(asPub)]), 32));
const cek = Buffer.from(hkdfSync("sha256", ikm, Buffer.from(salt), Buffer.from("Content-Encoding: aes128gcm\0"), 16));
const nonce = Buffer.from(hkdfSync("sha256", ikm, Buffer.from(salt), Buffer.from("Content-Encoding: nonce\0"), 12));
const d = createDecipheriv("aes-128-gcm", cek, nonce); d.setAuthTag(Buffer.from(ct.slice(-16)));
const plain = Buffer.concat([d.update(Buffer.from(ct.slice(0, -16))), d.final()]);
assert.equal(plain[plain.length - 1], 2); assert.equal(plain.slice(0, -1).toString("utf8"), msg);

/* 3. VAPID JWT verifies with the public key */
const kp = createECDH("prime256v1"); kp.generateKeys();
const pub = b64u(kp.getPublicKey()), priv = b64u(kp.getPrivateKey());
const hdr = await vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc", { publicKey: pub, privateKey: priv, subject: "mailto:a@b.c" });
const m = hdr.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/); assert.ok(m && m[4] === pub);
const spki = createPublicKey({ key: { kty: "EC", crv: "P-256", x: b64u(kp.getPublicKey().slice(1, 33)), y: b64u(kp.getPublicKey().slice(33, 65)) }, format: "jwk" });
assert.ok(verify("sha256", Buffer.from(`${m[1]}.${m[2]}`), { key: spki, dsaEncoding: "ieee-p1363" }, Buffer.from(unb64u(m[3]))), "JWT signature valid");
assert.equal(JSON.parse(Buffer.from(unb64u(m[2])).toString()).aud, "https://fcm.googleapis.com");
console.log("PASS web push (RFC 8291 vector, round trip, VAPID)");
