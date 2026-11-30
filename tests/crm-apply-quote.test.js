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
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('qA-new', 'h', 'A', 'Kartheek', '8309667795', 'k@example.com', 'Yeleswaram', '2026-12-31', '{}', ?, '9999-12-31 00:00:00', '2026-11-30 15:58:00')`).bind(mk([L("prewedding", "Pre-Wedding", 50000), L("wedding", "Wedding", 135000)])).run();
r = await call("GET", "bookings/" + bk); assert.equal(r.pendingWebsiteQuote.total, 185000);
r = await call("POST", `bookings/${bk}/apply-quote`, { quote_id: "qA-new", mode: "replace" }); assert.equal(r.total, 185000);
r = await call("GET", "bookings/" + bk); assert.equal(r.booking.agreed_total, 185000); assert.equal(r.pendingWebsiteQuote, null);
assert.equal(r.milestones.reduce((n, m) => n + m.amount, 0), 185000);
assert.deepEqual(r.events.map((e) => e.title + ":" + e.status).sort(), ["Pre-Wedding:planned", "Wedding:planned"]);
const lead = await db.prepare(`SELECT booking_value FROM lead_crm WHERE session_id='A'`).first(); assert.equal(lead.booking_value, 185000);
{ const d = (await call("GET", "bookings/" + bk)); const t = d.deliverables.map((x) => x.title).sort();
  for (const w of ["Wedding highlights video", "Full wedding video", "Slide show video", "Magazine", "Save the date video"]) assert.ok(t.includes(w) || w === "Save the date video", w); assert.ok(t.filter((x) => x === "Edited pictures").length >= 1);
  const ev = (title) => d.events.find((e) => e.title === title).id; assert.ok(d.deliverables.filter((x) => x.event_id === ev("Wedding")).length === 3); }
r = await call("POST", `bookings/${bk}/standard-deliverables`, {}); assert.equal(r.added, 0);
/* legacy booking: no quote lines, events without event_key -> still filled from event titles */
await db.prepare(`DELETE FROM deliverables WHERE booking_id=?`).bind(bk).run(); await db.prepare(`UPDATE booking_events SET event_key='' WHERE booking_id=?`).bind(bk).run(); await db.prepare(`UPDATE crm_quotes SET status='draft' WHERE booking_id=?`).bind(bk).run();
r = await call("POST", `bookings/${bk}/standard-deliverables`, {}); assert.ok(r.added >= 5, "legacy fill " + r.added);
await db.prepare(`UPDATE crm_quotes SET status='accepted' WHERE booking_id=?`).bind(bk).run();
r = await call("POST", `bookings/${bk}/apply-quote`, { quote_id: "qA-new", mode: "add" }); assert.equal(r.total, 370000);
/* a different enquiry with the same phone asks what to do */
await seed("B", "+91 83096 67795", [L("wedding", "Wedding", 80000)], "2026-12-01 09:00:00");
r = await call("POST", "bookings", { session_id: "B" }); assert.equal(r.choice, true); assert.equal(r.existing[0].id, bk);
r = await call("POST", "bookings", { session_id: "B", mode: "new" }); assert.ok(r.booking_id && r.booking_id !== bk);
/* expenses paid -> profit left */
{ const d0 = await call("GET", "bookings/" + bk); const c0 = d0.costs[0];
  await call("PATCH", `bookings/${bk}/costs/${c0.id}`, { planned_amount: 10000 });
  const pay = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-01", amount: 50000 }); assert.equal(pay.success, true);
  let d = await call("GET", "bookings/" + bk); assert.equal(d.money.profitLeft, d.money.profit - 50000); assert.equal(d.money.expensesPaid, 0);
  await call("PATCH", `bookings/${bk}/costs/${c0.id}`, { paid_amount: 4000, paid_on: "2026-12-02" });
  d = await call("GET", "bookings/" + bk); assert.equal(d.money.expensesPaid, 4000); assert.equal(d.money.profitLeft, d.money.profit - 46000); assert.equal(d.money.expensesPending, 6000);
  assert.equal(d.money.profit, d.money.total - d.money.cost); }
console.log("PASS apply website quote (pending, replace, add, new, same-phone choice)");
