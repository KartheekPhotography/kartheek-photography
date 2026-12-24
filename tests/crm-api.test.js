/* End-to-end check of the CRM API against a local SQLite stand-in for D1.  Run: node tests/crm-api.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";

const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const sent = [];
globalThis.fetch = async (url, opts) => { const b = JSON.parse(opts.body); sent.push(b); return new Response(JSON.stringify({ id: "re_" + sent.length }), { status: 200 }); };
const env = { DB: db, RESEND_API_KEY: "test" };
const call = async (method, path, body) => {
  const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("?")[0].split("/") } });
  const type = res.headers.get("Content-Type");
  return type === "application/pdf" ? { status: res.status, pdf: new Uint8Array(await res.arrayBuffer()) } : { status: res.status, ...(await res.json()) };
};

/* seed a website enquiry */
const quote = { total: 95000, installments: 3, terms: ["Travel is included."], lines: [
  { key: "engagement", name: "Engagement", services: ["Candid photography"], amount: 30000 },
  { key: "wedding", name: "Wedding", services: ["Candid", "Traditional"], amount: 55000 },
  { key: "albums", name: "Albums", services: ["50 sheets"], amount: 10000 }] };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('sess-0001','Anusha','9133223684','anusha@example.com','Hyderabad')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at)
  VALUES ('q1','h','sess-0001','Anusha','9133223684','anusha@example.com','Hyderabad','2027-02-14','{}',?, '9999-12-31 00:00:00')`).bind(JSON.stringify(quote)).run();

/* 1. quotation from the lead, editable amounts and discount */
let r = await call("POST", "quotes", { session_id: "sess-0001" });
assert.equal(r.success, true); const qid = r.id;
r = await call("GET", "quotes/" + qid);
assert.equal(r.quote.total, 95000); assert.equal(r.quote.lines.length, 3);
const lines = r.quote.lines.map((l) => (l.key === "wedding" ? { ...l, amount: 50000 } : l));
r = await call("PATCH", "quotes/" + qid, { lines, discount_type: "percent", discount_value: 10, discount_reason: "Negotiated" });
assert.equal(r.subtotal, 90000); assert.equal(r.discount_amount, 9000); assert.equal(r.total, 81000);
r = await call("PATCH", "quotes/" + qid, { discount_type: "flat", discount_value: 5000 });
assert.equal(r.total, 85000);
r = await call("GET", `quotes/${qid}/pdf`); assert.equal(r.status, 200); assert.ok(r.pdf.length > 5000 && String.fromCharCode(...r.pdf.slice(0, 4)) === "%PDF");

/* 2. send quotation by email (with PDF attached) */
r = await call("POST", `quotes/${qid}/send`, {}); assert.equal(r.success, true, JSON.stringify(r));
assert.equal(sent.at(-1).to[0], "anusha@example.com"); assert.ok(sent.at(-1).attachments[0].filename.startsWith("Quotation_Anusha"));
assert.ok(sent.at(-1).html.includes("system-generated"));

/* 3. accept and book */
r = await call("POST", `quotes/${qid}/accept`, {}); assert.equal(r.success, true); const bid = r.booking_id;
r = await call("GET", "bookings/" + bid); assert.equal(r.success, true);
assert.equal(r.booking.agreed_total, 85000); assert.equal(r.events.length, 2, "albums is a deliverable, not an event");
assert.equal(r.events.find((e) => e.event_key === "wedding").event_date, "2027-02-14");
assert.equal(r.costs.length, 5, "default costs: all but Live streaming and LED screens (Dec 2026)"); assert.ok(!r.costs.some((c) => c.component === "live" || c.component === "led_screens")); assert.ok(r.milestones.length >= 3); assert.equal(r.milestones[0].label, "Advance Payment", "payment stages come from the quotation's term sheet");
assert.equal(r.milestones.reduce((s, m) => s + m.amount, 0), 85000);
assert.ok(r.deliverables.some((d) => d.kind === "album"));
const lead = await db.prepare(`SELECT lead_status, booking_value FROM lead_crm WHERE session_id='sess-0001'`).first();
assert.deepEqual(lead, { lead_status: "Booked", booking_value: 85000 });

/* editing the accepted quotation changes the booking amount */
r = await call("PATCH", "quotes/" + qid, { discount_type: "flat", discount_value: 10000 });
r = await call("GET", "bookings/" + bid); assert.equal(r.booking.agreed_total, 80000);

/* 4. costs, profit, payments */
const costs = r.costs;
for (const [comp, amt] of [["albums", 12000], ["primary_team", 15000], ["secondary_team", 8000], ["travelling", 4000], ["editing", 9000]])
  await call("PATCH", `bookings/${bid}/costs/${costs.find((c) => c.component === comp).id}`, { planned_amount: amt });
r = await call("POST", `bookings/${bid}/payments`, { received_on: "2026-11-30", amount: 20000, mode: "UPI" }); assert.equal(r.success, true);
r = await call("POST", `bookings/${bid}/payments`, { received_on: "2026-11-30", amount: 0 }); assert.equal(r.status, 400);
r = await call("GET", "bookings/" + bid);
assert.equal(r.money.paid, 20000); assert.equal(r.money.due, 60000); assert.equal(r.money.cost, 48000); assert.equal(r.money.profit, 32000); assert.equal(r.money.margin, 40);
assert.equal(r.milestones.reduce((s, m) => s + m.amount, 0), 80000, "milestones follow the negotiated total"); assert.equal(r.milestones[0].state, "paid"); assert.equal(r.milestones.at(-1).state, "open");

/* 5. invoices: sequential numbers, PDF, email, no-email fallback */
r = await call("POST", "invoices", { booking_id: bid }); assert.equal(r.success, true);
assert.match(r.number, /^KP\d{4}-01$/); const inv1 = r.id, num1 = r.number;
r = await call("POST", "invoices", { booking_id: bid, invoice_amount: 15000 }); assert.match(r.number, /^KP\d{4}-02$/);
r = await call("GET", `invoices/${inv1}/pdf`); assert.equal(r.status, 200); assert.ok(r.pdf.length > 5000);
r = await call("POST", `invoices/${inv1}/send`, {}); assert.equal(r.success, true);
assert.ok(sent.at(-1).attachments[0].filename === `Invoice_${num1}.pdf`);
r = await call("GET", "invoices"); assert.equal(r.invoices.length, 3, "2 made here + 1 made automatically for the ₹20,000 payment"); assert.equal(r.invoices.find((i) => i.id === inv1).status, "sent");
await db.prepare(`UPDATE clients SET email=NULL`).run(); await db.prepare(`UPDATE invoices SET billed_email=NULL`).run();
r = await call("POST", `invoices/${inv1}/send`, {}); assert.equal(r.code, "no_email");
r = await call("PATCH", "clients/" + (await db.prepare(`SELECT id FROM clients`).first()).id, { email: "not-an-email" }); assert.equal(r.code, "invalid_email");
r = await call("PATCH", "clients/" + (await db.prepare(`SELECT id FROM clients`).first()).id, { email: "Anusha@Example.com" }); assert.equal(r.success, true);

/* 5b. over-limit protection */
r = await call("POST", `bookings/${bid}/payments`, { received_on: "2026-11-30", amount: 999999 }); assert.equal(r.code, "exceeds_total");
r = await call("POST", `bookings/${bid}/milestones`, { label: "Extra", amount: 999999 }); assert.equal(r.code, "exceeds_total");
r = await call("PATCH", `bookings/${bid}/milestones/${(await call("GET", "bookings/" + bid)).milestones[0].id}`, { amount: 999999 }); assert.equal(r.code, "exceeds_total");
r = await call("POST", `bookings/${bid}/costs`, { component: "other", planned_amount: 100 }); assert.equal(r.code, "missing_label");

r = await call("GET", "deliverables"); assert.equal(r.bookings.length, 1); assert.ok(r.bookings[0].deliverables.length > 0 && r.bookings[0].events.length > 0);
{ const ms = (await call("GET", "bookings/" + bid)).milestones; for (const x of ms.slice(1)) await call("DELETE", `bookings/${bid}/milestones/${x.id}`);
  r = await call("DELETE", `bookings/${bid}/milestones/${ms[0].id}`); assert.equal(r.code, "last_milestone");
  const left = (await call("GET", "bookings/" + bid)).milestones; assert.equal(left.length, 1); assert.equal(left[0].amount, 80000, "last stage absorbs the full total"); }

/* 6. reminders and drive links */
r = await call("POST", `bookings/${bid}/remind`, {}); assert.equal(r.success, true);
assert.match(sent.at(-1).subject, /Payment reminder: ₹\d/); assert.ok(!sent.at(-1).html.includes("1234567890"));
await call("PUT", "settings", { upi_id: "kp@upi", bank_details: "Bank A\nAcc 123" });
await call("POST", `bookings/${bid}/remind`, {}); assert.ok(sent.at(-1).html.includes("kp@upi"));
r = await call("POST", `bookings/${bid}/drive-link`, { links: ["javascript:alert(1)"] }); assert.equal(r.code, "no_links");
const dv = (await call("GET", "bookings/" + bid)).deliverables[0];
r = await call("POST", `bookings/${bid}/drive-link`, { links: ["https://drive.google.com/drive/folders/abc"], note: "Enjoy", deliverable_ids: [dv.id] }); assert.equal(r.success, true);
assert.ok(sent.at(-1).html.includes("drive.google.com")); assert.equal((await call("GET", "bookings/" + bid)).deliverables.find((d) => d.id === dv.id).status, "delivered");
r = await call("GET", "bookings/" + bid); assert.ok(r.emails.length >= 4); assert.ok(r.emails.every((e) => e.status === "sent"));

/* 7. overview and list */
r = await call("GET", "overview"); assert.equal(r.success, true); assert.equal(r.kpis.booked_value, 80000); assert.equal(r.kpis.received, 20000);
r = await call("GET", "bookings"); assert.equal(r.bookings.length, 1); assert.equal(r.bookings[0].due, 60000);

/* 8. manual delete goes to the recycle bin first; permanent delete removes it for good */
const clientId = (await db.prepare(`SELECT id FROM clients`).first()).id;
const live = ["clients", "bookings", "booking_events", "booking_costs", "payments", "invoices", "crm_quotes", "deliverables", "quote_sessions", "quotes", "lead_crm"];
const counts = async () => Object.fromEntries(await Promise.all(live.map(async (t) => [t, (await db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).first()).c])));
const before = await counts();
r = await call("DELETE", "clients/" + clientId); assert.equal(r.success, true);
for (const t of live) assert.equal((await counts())[t], 0, t + " should be empty after delete");
r = await call("GET", "bin"); assert.equal(r.items.length, 1); assert.equal(r.items[0].kind, "couple"); const binId = r.items[0].id;
r = await call("POST", "bin/restore", { ids: [binId] }); assert.equal(r.restored, 1);
assert.deepEqual(await counts(), before, "restore brings back every row");
r = await call("GET", "bookings/" + bid); assert.equal(r.success, true); assert.equal(r.money.paid, 20000);
r = await call("DELETE", "invoices/" + inv1); r = await call("GET", "bin"); assert.equal(r.items[0].kind, "invoice");
r = await call("DELETE", "clients/" + clientId); r = await call("GET", "bin"); assert.equal(r.items.length, 2);
r = await call("POST", "bin/purge", { ids: r.items.map((i) => i.id) }); assert.equal(r.deleted, 2);
r = await call("GET", "bin"); assert.equal(r.items.length, 0);
for (const t of live) assert.equal((await counts())[t], 0, t + " stays empty");
assert.ok((await db.prepare(`SELECT COUNT(*) AS c FROM audit_log WHERE action='bin_client'`).first()).c === 2);
console.log("PASS CRM API flow (quotation, booking, costs, payments, invoices, emails, recycle bin)");
