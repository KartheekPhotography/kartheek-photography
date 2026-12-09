/* One change, same everywhere: quotation <-> booking <-> lead.  Run: node tests/sync-everywhere.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { onRequestGet as workspace } from "../functions/api/crm/workspace.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const call = async (method, path, body) => { const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } }); const j = await res.json(); if (res.status >= 400) console.log("ERR", path, j); return j; };
const lead = async (sid) => (await (await workspace({ env })).json()).leads.find((l) => l.session_id === sid);
const revs = async (sid) => (await (await workspace({ env })).json()).revisions.filter((r) => r.session_id === sid);
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
let n = 0; const t = (name, c, extra) => { if (!c) console.log("   got:", extra); assert.ok(c, name); n++; console.log("PASS", name); };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('w', 'h', 'R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad', '2026-12-31', '{}', ?, '9999-12-31 00:00:00', '2026-12-08 15:00:00')`).bind(JSON.stringify({ total: 50000, lines: [L("prewedding", "Pre-Wedding", 50000)] })).run();
// lead had a follow-up planned
await db.prepare(`INSERT INTO lead_crm (session_id, lead_status, next_follow_up) VALUES ('R', 'Negotiation', '2026-12-11')`).run();
// quotation v1 -> edit to 1.6L - 15k, date 31 Dec, send
let q = await call("POST", "quotes", { session_id: "R" });
await call("PATCH", "quotes/" + q.id, { lines: [L("prewedding", "Pre-Wedding", 50000), L("reception", "Reception - 2 persons", 40000), L("wedding", "Wedding", 70000)], discount_type: "flat", discount_value: 15000, event_date: "2026-12-31" });
await db.prepare(`UPDATE crm_quotes SET status='sent', sent_at='2026-12-09 11:49:00' WHERE id=?`).bind(q.id).run();
// book
const bk = (await call("POST", "bookings", { session_id: "R" })).booking_id;
let d = await call("GET", "bookings/" + bk);
const wed = () => d.events.find((e) => e.event_key === "wedding");
t("booked: wedding on 31 Dec, total 1.45L", wed().event_date === "2026-12-31" && d.booking.agreed_total === 145000);
let l = await lead("R");
t("booked: follow-up cleared", !l.next_follow_up && l.lead_status === "Booked", l.next_follow_up);
t("lead shows booking total and date", l.latest_quotation_value === 145000 && l.event_date === "2026-12-31", [l.latest_quotation_value, l.event_date]);
t("lead quotation list says Booked", (await revs("R")).some((r) => r.source === "crm" && r.crm_status === "Booked"));
const ms0 = d.milestones.map((m) => m.due_date);
// change the quotation's date to 10 Feb 2027
await call("PATCH", "quotes/" + q.id, { event_date: "2027-02-10" });
d = await call("GET", "bookings/" + bk);
t("quote date -> booking wedding event", wed().event_date === "2027-02-10", wed().event_date);
t("pre-wedding / reception dates untouched", d.events.filter((e) => e.event_key !== "wedding").every((e) => !e.event_date));
t("payment stages moved with the date", d.milestones.some((m) => m.due_date === "2027-02-10") && !d.milestones.some((m) => m.due_date === "2026-12-31"), [ms0, d.milestones.map((m) => m.due_date)]);
l = await lead("R"); t("lead shows the new date", l.event_date === "2027-02-10", l.event_date);
let ov = await call("GET", "overview"); t("Coming up shows the new date", ov.upcoming.some((e) => e.event_date === "2027-02-10") && !ov.upcoming.some((e) => e.event_date === "2026-12-31"));
// change the wedding date on the timeline -> quotation follows
await call("PATCH", `bookings/${bk}/events/${wed().id}`, { event_date: "2027-02-12" });
q = (await call("GET", "quotes/" + q.id)).quote; d = await call("GET", "bookings/" + bk);
t("timeline wedding date -> quotation date", q.event_date === "2027-02-12");
t("timeline date -> payment stages", d.milestones.some((m) => m.due_date === "2027-02-12"));
l = await lead("R"); t("timeline date -> lead", l.event_date === "2027-02-12");
// another event's date does not touch the quotation
const pw = d.events.find((e) => e.event_key === "prewedding");
await call("PATCH", `bookings/${bk}/events/${pw.id}`, { event_date: "2027-01-05" });
q = (await call("GET", "quotes/" + q.id)).quote; t("pre-wedding date does not change the quotation", q.event_date === "2027-02-12");
// amount change on the final quotation -> booking + lead
await call("PATCH", "quotes/" + q.id, { discount_value: 20000 });
d = await call("GET", "bookings/" + bk); l = await lead("R");
t("discount change -> booking total", d.booking.agreed_total === 140000);
t("discount change -> payment stages add up", d.milestones.reduce((a, m) => a + m.amount, 0) === 140000);
t("discount change -> lead value + booking value", l.latest_quotation_value === 140000 && l.booking_value === 140000, [l.latest_quotation_value, l.booking_value]);
// edit agreed total on booking directly
await call("PATCH", "bookings/" + bk, { agreed_total: 150000 }); l = await lead("R");
t("booking total -> lead", l.booking_value === 150000 && l.latest_quotation_value === 150000);
// client edit -> lead
await call("PATCH", "clients/" + d.client.id, { name: "Ruchitha R", phone: "9999988888", email: "new@example.com", city: "Vijayawada" });
l = await lead("R");
t("client edit -> lead name/phone/email/location", l.customer_name === "Ruchitha R" && l.customer_phone === "9999988888" && l.customer_email === "new@example.com" && l.event_location === "Vijayawada", l);
// old mismatch repair: quote 10 Feb but wedding still 31 Dec -> saving the quotation once fixes it
await db.prepare(`UPDATE booking_events SET event_date='2026-12-31' WHERE id=?`).bind(wed().id).run();
await db.prepare(`UPDATE crm_quotes SET event_date='2027-02-10' WHERE id=?`).bind(q.id).run();
await db.prepare(`UPDATE payment_milestones SET due_date='2026-12-31' WHERE booking_id=? AND sort_order=(SELECT MAX(sort_order) FROM payment_milestones WHERE booking_id=?)`).bind(bk, bk).run();
await call("PATCH", "quotes/" + q.id, { event_date: "2027-02-10" });
d = await call("GET", "bookings/" + bk);
t("re-saving the quotation repairs an old mismatch", wed().event_date === "2027-02-10" && d.milestones.some((m) => m.due_date === "2027-02-10") && !d.milestones.some((m) => m.due_date === "2026-12-31"));
// bookings totals ignore cancelled
console.log(`\n${n} passed`);
