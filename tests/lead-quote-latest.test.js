/* Lead drawer "Quotation" button: continues from your latest CRM version.  Run: node tests/lead-quote-latest.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const call = async (method, path, body) => { const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } }); const j = await res.json(); if (res.status >= 400) console.log("ERR", path, j); return j; };
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
const seedWeb = async (id, lines, at) => db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES (?, 'h', 'S1', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad', '2026-12-31', '{}', ?, '9999-12-31 00:00:00', ?)`).bind(id, JSON.stringify({ total: lines.reduce((n, l) => n + l.amount, 0), lines }), at).run();
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('S1', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad')`).run();
await seedWeb("w1", [L("prewedding", "Pre-Wedding", 50000)], "2026-12-08 15:16:27");
let ok = 0; const t = (n, c) => { assert.ok(c, n); ok++; console.log("PASS", n); };
// 1. first time: from the website quote (₹50,000)
let r = await call("POST", "quotes", { session_id: "S1" }); const v1 = r.id;
let q = (await call("GET", "quotes/" + v1)).quote; t("1st: starts from website quote ₹50,000", q.total === 50000 && q.version === 1);
// 2. edit to ₹1,60,000 with a ₹10,000 discount, not sent yet -> pressing Quotation again reopens the same draft
await call("PATCH", "quotes/" + v1, { lines: [L("prewedding", "Pre-Wedding", 50000), L("wedding", "Wedding", 120000)], discount_type: "flat", discount_value: 10000 });
r = await call("POST", "quotes", { session_id: "S1" }); t("unsent draft: same draft reopened", r.id === v1 && r.reopened === true);
// 3. mark it sent (as Send does) -> Quotation creates v2 copied from it, discount included
await db.prepare(`UPDATE crm_quotes SET status='sent', sent_at='2026-12-09 10:18:00', updated_at='2026-12-09 10:18:00' WHERE id=?`).bind(v1).run();
r = await call("POST", "quotes", { session_id: "S1" }); const v2 = r.id;
q = (await call("GET", "quotes/" + v2)).quote;
t("after sending: new version from the latest (₹1,60,000)", v2 !== v1 && q.version === 2 && q.subtotal === 170000 && q.total === 160000 && q.discount_type === "flat" && q.discount_value === 10000);
t("new version has both lines", q.lines.map(l => l.name).join(",") === "Pre-Wedding,Wedding");
// 4. pressing again before sending v2 -> reopens v2
r = await call("POST", "quotes", { session_id: "S1" }); t("v2 unsent: reopened, no extra copy", r.id === v2);
// 5. couple rebuilds on the website AFTER v2 was sent -> start from their new website quote
await db.prepare(`UPDATE crm_quotes SET status='sent', sent_at='2026-12-09 11:00:00', updated_at='2026-12-09 11:00:00' WHERE id=?`).bind(v2).run();
await seedWeb("w2", [L("wedding", "Wedding", 70000), L("reception", "Reception - 4 persons", 35000)], "2026-12-09 12:00:00");
r = await call("POST", "quotes", { session_id: "S1" }); q = (await call("GET", "quotes/" + r.id)).quote;
t("couple rebuilt later on website: new version from their new website quote", q.total === 105000 && q.version === 3 && q.discount_type === "none");
// 6. booking page path (explicit copy_from) unchanged
r = await call("POST", "quotes", { session_id: "S1", copy_from: v1 }); q = (await call("GET", "quotes/" + r.id)).quote;
t("explicit copy_from still copies that version", q.subtotal === 170000);
console.log(`\n${ok} passed`);
