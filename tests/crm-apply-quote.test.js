/* Website quote vs booking: pending banner data, replace / add / new, and the same-phone choice.  Run: node tests/crm-apply-quote.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const call = async (method, path, body) => { const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } }); return { status: res.status, ...(await res.json()) }; };
const mk = (lines) => JSON.stringify({ total: lines.reduce((n, l) => n + l.amount, 0), lines });
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
const seed = async (sid, phone, lines, at) => {
  await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES (?, 'Kartheek', ?, 'k@example.com', 'Yeleswaram')`).bind(sid, phone).run();
  await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES (?, 'h', ?, 'Kartheek', ?, 'k@example.com', 'Yeleswaram', '2026-12-31', '{}', ?, '9999-12-31 00:00:00', ?)`).bind("q-" + sid + at, sid, phone, mk(lines), at).run();
};
await seed("A", "8309667795", [L("wedding", "Wedding", 35000)], "2026-11-30 10:00:00");
let r = await call("POST", "bookings", { session_id: "A" }); assert.ok(r.booking_id); const bk = r.booking_id;
r = await call("GET", "bookings/" + bk); assert.equal(r.booking.agreed_total, 35000); assert.equal(r.pendingWebsiteQuote, null);
/* a bigger quote arrives in the same session */
await seed("A2", "x", [], "z").catch(() => {});
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('qA-new', 'h', 'A', 'Kartheek', '8309667795', 'k@example.com', 'Yeleswaram', '2026-12-31', '{}', ?, '9999-12-31 00:00:00', '2026-11-30 15:58:00')`).bind(mk([L("pre", "Pre-Wedding", 50000), L("wedding", "Wedding", 135000)])).run();
r = await call("GET", "bookings/" + bk); assert.equal(r.pendingWebsiteQuote.total, 185000);
r = await call("POST", `bookings/${bk}/apply-quote`, { quote_id: "qA-new", mode: "replace" }); assert.equal(r.total, 185000);
r = await call("GET", "bookings/" + bk); assert.equal(r.booking.agreed_total, 185000); assert.equal(r.pendingWebsiteQuote, null);
assert.equal(r.milestones.reduce((n, m) => n + m.amount, 0), 185000);
assert.deepEqual(r.events.map((e) => e.title + ":" + e.status).sort(), ["Pre-Wedding:planned", "Wedding:planned"]);
const lead = await db.prepare(`SELECT booking_value FROM lead_crm WHERE session_id='A'`).first(); assert.equal(lead.booking_value, 185000);
r = await call("POST", `bookings/${bk}/apply-quote`, { quote_id: "qA-new", mode: "add" }); assert.equal(r.total, 370000);
/* a different enquiry with the same phone asks what to do */
await seed("B", "+91 83096 67795", [L("wedding", "Wedding", 80000)], "2026-12-01 09:00:00");
r = await call("POST", "bookings", { session_id: "B" }); assert.equal(r.choice, true); assert.equal(r.existing[0].id, bk);
r = await call("POST", "bookings", { session_id: "B", mode: "new" }); assert.ok(r.booking_id && r.booking_id !== bk);
console.log("PASS apply website quote (pending, replace, add, new, same-phone choice)");
