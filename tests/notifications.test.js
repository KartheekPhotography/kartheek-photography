/* Notifications: subscribe, new lead push (decrypted), dedupe, back-online rules, digest, prefs, dead subscription cleanup.  Run: node tests/notifications.test.js */
import assert from "node:assert/strict";
import { createECDH, createDecipheriv, hkdfSync, webcrypto } from "node:crypto";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { onRequestPost as quotePost } from "../functions/api/quote.js";
import { b64u } from "../functions/_lib/webpush.js";
import { runReminders, notifyBackOnline } from "../functions/_lib/notify.js";
if (!globalThis.crypto) globalThis.crypto = webcrypto;

const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const vap = createECDH("prime256v1"); vap.generateKeys();
const env = { DB: db, RESEND_API_KEY: "t", VAPID_PUBLIC_KEY: b64u(vap.getPublicKey()), VAPID_PRIVATE_KEY: b64u(vap.getPrivateKey()) };
const call = async (method, path, body) => { const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } }); return res.json(); };

/* a phone: real P-256 keys so we can decrypt what the server sends */
const ua = createECDH("prime256v1"); ua.generateKeys(); const authSecret = webcrypto.getRandomValues(new Uint8Array(16));
const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/PHONE1", keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(authSecret) } };
const pushes = []; let status = 201;
globalThis.fetch = async (url, init) => { pushes.push({ url: String(url), headers: init.headers, body: init.body }); return new Response("", { status }); };
const open = (p) => { const salt = p.body.slice(0, 16), idl = p.body[20], asPub = p.body.slice(21, 21 + idl), ct = p.body.slice(21 + idl);
  const ikm = Buffer.from(hkdfSync("sha256", ua.computeSecret(Buffer.from(asPub)), Buffer.from(authSecret), Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), Buffer.from(asPub)]), 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, Buffer.from(salt), Buffer.from("Content-Encoding: aes128gcm\0"), 16)), nonce = Buffer.from(hkdfSync("sha256", ikm, Buffer.from(salt), Buffer.from("Content-Encoding: nonce\0"), 12));
  const d = createDecipheriv("aes-128-gcm", cek, nonce); d.setAuthTag(Buffer.from(ct.slice(-16))); const pl = Buffer.concat([d.update(Buffer.from(ct.slice(0, -16))), d.final()]); return JSON.parse(pl.slice(0, -1).toString()); };

let r = await call("GET", "push/key"); assert.equal(r.configured, true); assert.equal(r.key, env.VAPID_PUBLIC_KEY);
r = await call("POST", "push/subscribe", { ...sub, label: "My phone" }); assert.equal(r.success, true);
r = await call("POST", "push/subscribe", { ...sub, label: "My phone" }); assert.equal((await call("GET", "push/devices")).devices.length, 1, "same endpoint is stored once");
assert.equal((await call("POST", "push/subscribe", { endpoint: "http://bad", keys: {} })).success, false);

/* test notification */
r = await call("POST", "push/test"); assert.equal(r.sent, 1);
let m = open(pushes.at(-1)); assert.equal(m.title, "Test notification"); assert.ok(pushes.at(-1).headers.Authorization.startsWith("vapid t="));

/* new lead via the real quote endpoint */
const quoteBody = (extra = {}) => ({ action: "create", sessionId: "sess-ABC12345", client: { name: "Priya Nair", phone: "9012345678", city: "Kochi", email: "" }, eventDate: "2026-12-20", comments: "", selection: { a: 1 }, quote: { total: 118000, lines: [{ name: "Wedding", amount: 118000 }] }, ...extra });
const bgs = []; const ctx = (body) => ({ request: new Request("https://x/api/quote", { method: "POST", body: JSON.stringify(body) }), env, waitUntil: (p) => bgs.push(p) });
let res = await quotePost(ctx(quoteBody())); assert.equal(res.status, 200); await Promise.all(bgs.splice(0));
m = open(pushes.at(-1)); assert.equal(m.title, "New lead · Priya Nair"); assert.ok(m.body.includes("₹1,18,000") && m.body.includes("Kochi") && m.body.includes("9012345678")); assert.ok(m.url.includes("/crm/#/leads?open=sess-ABC12345"));
const n1 = pushes.length;
/* second quote in the same browser session is NOT a new lead */
res = await quotePost(ctx(quoteBody())); await Promise.all(bgs.splice(0)); assert.equal(pushes.length, n1, "no new-lead push for a repeat quote");

/* back online: only for contacted leads, once per 6h */
await db.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES ('sess-ABC12345','New')`).run();
assert.equal((await notifyBackOnline(env, "sess-ABC12345")).skipped, "stage");
await db.prepare(`UPDATE lead_crm SET lead_status='Follow-up', last_contacted_date='2026-01-01' WHERE session_id='sess-ABC12345'`).run();
r = await notifyBackOnline(env, "sess-ABC12345"); assert.equal(r.sent, 1); assert.ok(open(pushes.at(-1)).title.includes("back on the website"));
assert.equal((await notifyBackOnline(env, "sess-ABC12345")).skipped, "duplicate");
/* submit */
const qid = (await db.prepare(`SELECT id FROM quotes WHERE session_id='sess-ABC12345' ORDER BY created_at LIMIT 1`).first()).id;
/* preferences */
r = await call("PUT", "notify-prefs", { back_online: false }); assert.equal(r.prefs.back_online, false);
await db.prepare(`DELETE FROM notifications WHERE kind='back_online'`).run(); const nb = pushes.length;
assert.equal((await notifyBackOnline(env, "sess-ABC12345")).skipped, "off"); assert.equal(pushes.length, nb);
await call("PUT", "notify-prefs", { back_online: true });

/* inbox */
r = await call("GET", "notifications"); assert.ok(r.notifications.length >= 2 && r.unread >= 2); assert.equal(r.notifications[0].read_at, null);
await call("POST", `notifications/${r.notifications[0].id}/read`); assert.equal((await call("GET", "notifications")).unread, r.unread - 1);
{ const before = await call("GET", "notifications"); await call("POST", `notifications/${before.notifications[0].id}/dismiss`); const after = await call("GET", "notifications");
  assert.equal(after.notifications.length, before.notifications.length - 1); assert.ok(!after.notifications.some((n) => n.id === before.notifications[0].id)); }
await call("POST", "notifications/read-all"); assert.equal((await call("GET", "notifications")).unread, 0);
await call("POST", "notifications/clear-all"); r = await call("GET", "notifications"); assert.equal(r.notifications.length, 0); assert.equal(r.unread, 0);   /* cleared inbox is empty */

/* daily digest: follow-up due + a shoot today, sent once */
await db.prepare(`UPDATE lead_crm SET next_follow_up='2026-11-29' WHERE session_id='sess-ABC12345'`).run();
const noon = new Date("2026-11-30T06:30:00Z"); /* 12:00 IST */
const before = pushes.length; let out = await runReminders(env, noon); assert.equal(out.length, 1); assert.equal(pushes.length, before + 1);
m = open(pushes.at(-1)); assert.equal(m.title, "Today on your list"); assert.ok(/1 follow-up/.test(m.body), m.body);
out = await runReminders(env, noon); assert.equal(out.length, 0, "digest only once a day");
assert.equal((await runReminders(env, new Date("2026-12-01T01:00:00Z"))).length, 0, "6:30 AM IST: too early");

/* dead subscription is removed */
status = 410; await call("POST", "push/test"); assert.equal((await call("GET", "push/devices")).devices.length, 0, "410 Gone removes the device");
/* works (inbox only) without VAPID keys */
delete env.VAPID_PRIVATE_KEY; r = await call("POST", "push/test"); assert.equal(r.sent, 0); assert.equal((await call("GET", "push/key")).configured, false);
console.log("PASS notifications (subscribe, new lead, dedupe, back online, prefs, inbox, digest, cleanup)");
