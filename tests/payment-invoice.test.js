/* Recording a payment makes its invoice.  Run: node tests/payment-invoice.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const raw = async (method, path, body) => handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } });
const call = async (m, p, b) => { const r = await raw(m, p, b); return { status: r.status, ...(await r.json()) }; };
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", name); };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('w', 'h', 'R', 'Ruchitha', '6281645159', 'r@example.com', 'Hyderabad', '2027-02-10', '{}', ?, '9999-12-31 00:00:00', '2026-12-08 15:00:00')`).bind(JSON.stringify({ total: 160000, lines: [L("prewedding", "Pre-Wedding", 50000), L("reception", "Reception - 2 persons", 40000), L("wedding", "Wedding", 70000)] })).run();
const qid = (await call("POST", "quotes", { session_id: "R" })).id;
await call("PATCH", "quotes/" + qid, { discount_type: "flat", discount_value: 15000 });
const bk = (await call("POST", `quotes/${qid}/accept`, {})).booking_id;
let d = await call("GET", "bookings/" + bk);
// 1. advance paid -> invoice made
let r = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-09", amount: 14500, mode: "UPI", milestone_id: d.milestones[0].id });
t("payment returns its new invoice", r.success && r.invoice_id && /^KP0912-\d\d$/.test(r.invoice_number), r);
let inv = (await call("GET", "invoices/" + r.invoice_id)).invoice;
t("invoice: ₹14,500, paid, dated the payment day", inv.invoice_amount === 14500 && inv.status === "paid" && inv.issued_on === "2026-12-09" && inv.paid_amount === 14500 && inv.amount_due === 130500, inv);
t("invoice note names the stage", /Received ₹14,500 on 09-12-2026 via UPI towards Advance Payment/.test(inv.notes), inv.notes);
d = await call("GET", "bookings/" + bk);
t("payment linked to its invoice; listed under Invoices", d.payments[0].invoice_id === inv.id && d.invoices.some((x) => x.id === inv.id));
let pdf = await raw("GET", `invoices/${inv.id}/pdf`); t("invoice PDF", pdf.status === 200);
// 2. open invoice for the same amount -> marked paid, no duplicate
const open = await call("POST", "invoices", { booking_id: bk, invoice_amount: 21750 });
r = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-20", amount: 21750, mode: "Bank" });
inv = (await call("GET", "invoices/" + open.id)).invoice;
t("your open invoice for that amount is marked paid (no second invoice)", r.invoice_id === open.id && r.invoice_matched && inv.status === "paid" && inv.paid_amount === 36250 && inv.amount_due === 108750, inv);
d = await call("GET", "bookings/" + bk); t("2 invoices in total", d.invoices.length === 2, d.invoices.length);
// 3. edit payment amount -> its invoice follows
const p1 = d.payments.find((p) => p.amount === 14500);
await call("PATCH", `bookings/${bk}/payments/${p1.id}`, { amount: 15000 });
inv = (await call("GET", "invoices/" + p1.invoice_id)).invoice;
t("edit payment -> invoice amount + note", inv.invoice_amount === 15000 && inv.paid_amount === 15000 && /Received ₹15,000/.test(inv.notes), inv);
// 4. delete payment -> its own invoice goes to the Bin with it; an invoice of yours it was matched to goes back to unpaid
await call("DELETE", `bookings/${bk}/payments/${p1.id}`);
inv = (await call("GET", "invoices/" + p1.invoice_id)).invoice; t("delete payment -> its invoice moves to the Bin with it", !inv && (await call("GET", "bin")).items.some((x) => x.kind === "payment"));
const p2 = (await call("GET", "bookings/" + bk)).payments[0];
await call("DELETE", `bookings/${bk}/payments/${p2.id}`);
inv = (await call("GET", "invoices/" + open.id)).invoice; t("delete payment -> your own invoice goes back to unpaid", inv.status === "draft");
// 5. old payment without invoice -> Make invoice
await db.prepare(`INSERT INTO payments (id, booking_id, received_on, amount, mode, created_at) VALUES ('old', ?, '2026-12-09', 14500, 'UPI', '2026-12-09 10:00:00')`).bind(bk).run();
r = await call("POST", `bookings/${bk}/payments/old/invoice`, {});
t("'Make invoice' for an earlier payment", r.success && r.number && (await call("GET", "invoices/" + r.id)).invoice.status === "paid");
r = await call("POST", `bookings/${bk}/payments/old/invoice`, {}); t("pressing it again does not duplicate", r.existing === true);
t("money untouched by invoices", (await call("GET", "bookings/" + bk)).money.paid === 14500);
console.log(`\n${n} passed`);
