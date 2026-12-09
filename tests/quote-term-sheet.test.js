/* Term sheet on the quotation, and the same terms on the booking.  Run: node tests/quote-term-sheet.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const sent = []; globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return new Response(JSON.stringify({ id: "x" }), { status: 200 }); };
const raw = async (method, path, body) => handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } });
const call = async (m, p, b) => { const r = await raw(m, p, b); return { status: r.status, ...(await r.json()) }; };
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", name); };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('w', 'h', 'R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad', '2027-02-10', '{}', ?, '9999-12-31 00:00:00', '2026-12-08 15:00:00')`).bind(JSON.stringify({ total: 160000, lines: [L("prewedding", "Pre-Wedding", 50000), L("reception", "Reception - 2 persons", 40000), L("wedding", "Wedding", 70000)] })).run();
const qid = (await call("POST", "quotes", { session_id: "R" })).id;
await call("PATCH", "quotes/" + qid, { discount_type: "flat", discount_value: 15000 });
let q = (await call("GET", "quotes/" + qid)).quote;
t("quotation has the standard term sheet for its events (5 stages)", q.schedule.length === 5 && q.schedule[0].label === "Advance Payment" && !q.schedule_custom, q.schedule.map((x) => x.label));
t("stage amounts add up to the quotation total", q.schedule.reduce((a, x) => a + x.amount, 0) === 145000);
// PDF
let r = await raw("GET", `quotes/${qid}/term-sheet`); const buf = new Uint8Array(await r.arrayBuffer());
t("term sheet PDF from the quotation", r.status === 200 && String.fromCharCode(...buf.slice(0, 5)) === "%PDF-" && /Payment_Schedule_Terms_Ruchitha/.test(r.headers.get("content-disposition") || ""));
// your own stages
const mine = [{ label: "Advance Payment", pct: 20, terms: "" }, { label: "Payment After Pre-Wedding", pct: 20 }, { label: "Payment After Completion of All Events", pct: 50 }, { label: "Final Payment Before Album & Final Wedding Video Delivery", pct: 10, terms: "Final {amount} ({pct}) before albums." }];
r = await call("PATCH", "quotes/" + qid, { schedule: [...mine.slice(0, 3)] });
t("stages not adding to 100% are refused", r.status === 400 && r.code === "schedule_pct");
await call("PATCH", "quotes/" + qid, { schedule: mine });
q = (await call("GET", "quotes/" + qid)).quote;
t("your stages saved on the quotation", q.schedule_custom && q.schedule.length === 4 && q.schedule[0].amount === 29000 && q.schedule[3].terms.startsWith("Final"), q.schedule);
t("quotation's installments follow the term sheet (4)", q.installments === 4);
// email
r = await call("POST", `quotes/${qid}/term-sheet`, {});
t("email term sheet before booking", r.success && sent.at(-1).attachments?.[0]?.filename?.startsWith("Payment_Schedule_Terms") && sent.at(-1).to.includes("r@example.com"), sent.at(-1)?.to);
// new version keeps the stages
await db.prepare(`UPDATE crm_quotes SET status='sent', sent_at='2026-12-09 12:00:00' WHERE id=?`).bind(qid).run();
const v2 = (await call("POST", "quotes", { session_id: "R" })).id;
q = (await call("GET", "quotes/" + v2)).quote;
t("next version keeps your term sheet", q.schedule.length === 4 && q.schedule_custom);
// book -> booking shows the same terms
const bk = (await call("POST", `quotes/${v2}/accept`, {})).booking_id;
let d = await call("GET", "bookings/" + bk);
t("booking payment stages = the quotation's term sheet", d.milestones.length === 4 && d.milestones.map((m) => m.label).join("|") === mine.map((m) => m.label).join("|") && d.milestones.map((m) => m.amount).join() === "29000,29000,72500,14500", d.milestones.map((m) => [m.label, m.amount]));
t("booking term sheet wording = quotation wording", d.termPreview[3].sentence === "Final ₹14,500 (10%) before albums.", d.termPreview[3]);
t("advance due on booking day, events stage on the wedding date", d.milestones[0].due_date && d.milestones[2].due_date === "2027-02-10");
// booked: edit on the booking -> quotation shows it
await call("PATCH", `bookings/${bk}/milestones/${d.milestones[1].id}`, { label: "Payment After Pre-Wedding Shoot" });
q = (await call("GET", "quotes/" + v2)).quote;
t("booking stage edit -> quotation term sheet", q.schedule_from_booking && q.schedule[1].label === "Payment After Pre-Wedding Shoot");
// booked: edit on the quotation -> booking
const pay = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-10", amount: 29000, milestone_id: d.milestones[0].id });
await call("PATCH", "quotes/" + v2, { schedule: [{ label: "Advance Payment", pct: 20 }, { label: "Payment After Completion of All Events", pct: 70 }, { label: "Final Payment", pct: 10 }] });
d = await call("GET", "bookings/" + bk);
t("quotation term sheet edit -> booking stages", d.milestones.length === 3 && d.milestones[1].label === "Payment After Completion of All Events" && d.milestones[1].amount === 101500, d.milestones.map((m) => [m.label, m.amount]));
t("the advance stage keeps its id, date and payment", d.milestones[0].state === "paid" && d.milestones[0].due_date);
// discount on the booked quotation -> stages keep their shares
await call("PATCH", "quotes/" + v2, { discount_value: 25000 });
d = await call("GET", "bookings/" + bk); q = (await call("GET", "quotes/" + v2)).quote;
t("price change: stages keep 20/70/10 on both", d.milestones.map((m) => m.amount).join() === "27000,94500,13500" && q.schedule.map((x) => x.amount).join() === "27000,94500,13500", d.milestones.map((m) => m.amount));
// standard stages again
await call("PATCH", "quotes/" + v2, { schedule: null });
d = await call("GET", "bookings/" + bk);
t("'Standard stages' resets quotation and booking", d.milestones.length === 5 && d.milestones[0].label === "Advance Payment" && d.milestones.reduce((a, m) => a + m.amount, 0) === 135000);
console.log(`\n${n} passed`);
