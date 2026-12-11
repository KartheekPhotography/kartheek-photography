/* New enquiry (Instagram/WhatsApp/call/referral) + each couple's contacts.  Run: node tests/enquiries-contacts.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { findLeadToJoin } from "../functions/_lib/lead-match.js";
import * as ws from "../functions/api/crm/workspace.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test" };
const raw = async (method, path, body) => handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } });
const call = async (m, p, b) => { const r = await raw(m, p, b); return { status: r.status, ...(await r.json()) }; };
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", name); };
const leads = async () => (await (await ws.onRequestGet({ env })).json()).leads;

// 1. new enquiry, no phone/email
let r = await call("POST", "enquiries", { name: "Dhara", channel: "instagram", location: "Chatti, Khammam & Hyderabad", event_date: "2027-02-15" });
t("enquiry created with a draft quotation", r.success && /^m-/.test(r.session_id) && r.quote_id, r);
const sid = r.session_id, qid = r.quote_id;
t("refuses missing name / channel / bad phone", (await call("POST", "enquiries", { channel: "instagram" })).code === "name_required" && (await call("POST", "enquiries", { name: "X" })).code === "channel_required" && (await call("POST", "enquiries", { name: "X", channel: "call", phone: "123" })).code === "bad_phone");
let q = (await call("GET", "quotes/" + qid)).quote;
t("quotation opens empty, ready for events", q && q.lines.length === 0 && q.event_date === "2027-02-15", q);
await call("PATCH", "quotes/" + qid, { lines: [L("engagement", "Engagement - 4 persons", 35000), L("prewedding", "Pre-Wedding", 50000), L("pellikuthuru", "Pellikuthuru", 15000), L("haldi", "Bride Haldi", 20000), L("wedding", "Wedding", 70000), L("reception", "Reception - 4 persons", 35000), L("albums", "Albums", 35000)] });
let l = (await leads()).find((x) => x.session_id === sid);
t("lead listed: New, Instagram, ₹2,60,000", l && (l.lead_status || "New") === "New" && l.channel === "instagram" && l.latest_quotation_value === 260000, l);
t("website leads are marked Website", (await leads()).every((x) => x.session_id === sid || x.channel === "website"));
const pdf = await raw("GET", `quotes/${qid}/pdf`); t("quotation PDF works", pdf.status === 200);
// 2. contacts: add number + email later
let c = (await call("GET", "contacts/" + sid)).contacts;
t("no contacts yet", c.phones.length === 0 && c.emails.length === 0 && c.manual, c);
r = await call("PATCH", "contacts/" + sid + "/base", { kind: "phone", value: "98765 43210" });
t("enquiry's own number can be set", r.success && r.contacts.main_phone === "9876543210", r);
r = await call("PATCH", "contacts/" + sid + "/base", { kind: "email", value: "dhara@gmail.com" });
let cl = await db.prepare(`SELECT phone, email FROM clients WHERE source_session_id=?`).bind(sid).first();
t("client record follows (quotes / invoices use it)", cl.phone === "9876543210" && cl.email === "dhara@gmail.com", cl);
r = await call("POST", "contacts/" + sid, { kind: "phone", value: "+91 91234-56789", who: "family", name: "Father – Ramesh garu" });
t("add father's number", r.success && r.contacts.phones.length === 2 && r.contacts.main_phone === "9876543210", r.contacts);
t("same number twice refused", (await call("POST", "contacts/" + sid, { kind: "phone", value: "9123456789" })).code === "already_there");
const fid = r.contacts.phones.find((x) => x.value === "9123456789").id;
r = await call("POST", "contacts/" + sid + "/main", { kind: "phone", value: "9123456789" });
cl = await db.prepare(`SELECT phone FROM clients WHERE source_session_id=?`).bind(sid).first();
l = (await leads()).find((x) => x.session_id === sid);
t("make main: WhatsApp/calls + client use it, old stays in list", r.contacts.main_phone === "9123456789" && cl.phone === "9123456789" && l.main_phone === "9123456789" && r.contacts.phones.length === 2, { c: r.contacts, cl, lm: l.main_phone });
r = await call("DELETE", `contacts/${sid}/${fid}`);
t("remove main -> moves to Previous, main goes back to the first", r.contacts.previous.length === 1 && r.contacts.main_phone === "9876543210", r.contacts);
r = await call("POST", `contacts/${sid}/${fid}/restore`);
t("restore brings it back", r.contacts.previous.length === 0 && r.contacts.phones.some((x) => x.value === "9123456789"), r.contacts);
t("delete for good only from Previous", (await call("DELETE", `contacts/${sid}/${fid}/forever`)).code === "remove_first");
await call("POST", "contacts/" + sid, { kind: "phone", value: "9888877777", who: "family", name: "Test" });
let tmp = (await call("GET", "contacts/" + sid)).contacts.phones.find((x) => x.value === "9888877777").id;
await call("DELETE", `contacts/${sid}/${tmp}`);
r = await call("DELETE", `contacts/${sid}/${tmp}/forever`);
t("deleted for good: gone from Previous and no longer matches", r.success && !r.contacts.previous.some((x) => x.value === "9888877777") && !(await findLeadToJoin(env, "9888877777", "", "x")), r.contacts);
r = await call("PATCH", "contacts/" + sid + "/base", { kind: "phone", value: "9000011111" });
t("changing the enquiry's own number keeps the old one under Previous", r.contacts.previous.some((x) => x.value === "9876543210") && r.contacts.phones.some((x) => x.value === "9000011111"), r.contacts);
// 3. matching: website build with father's number or an OLD number joins this lead
let j = await findLeadToJoin(env, "9123456789", "", "new-browser");
t("website build with an added number joins the enquiry", j && j.session_id === sid, j);
j = await findLeadToJoin(env, "9876543210", "", "new-browser");
t("…and with a replaced (previous) number too", j && j.session_id === sid, j);
// 4. website lead: its own number is locked
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('W', 'Anusha', '9133223684', 'a@x.com', 'Hyderabad')`).run();
c = (await call("GET", "contacts/W")).contacts;
t("website number shown locked", c.phones[0].locked && c.phones[0].main && !c.manual, c);
t("website number can't be edited", (await call("PATCH", "contacts/W/base", { kind: "phone", value: "9000000000" })).code === "locked");
r = await call("POST", "contacts/W", { kind: "email", value: "anusha.new@x.com", who: "couple", name: "Anusha", make_main: true });
t("extra email can be made main straight away", r.contacts.main_email === "anusha.new@x.com" && r.contacts.emails.length === 2, r.contacts);
// 5. booking + term sheet email go to the main contacts
const bk = (await call("POST", `quotes/${qid}/accept`, {})).booking_id;
let d = await call("GET", "bookings/" + bk);
t("enquiry books like any lead (booking uses main contacts)", d.money.total === 260000 && d.client.phone === "9000011111" && d.client.email === "dhara@gmail.com", { m: d.money, c: d.client });
l = (await leads()).find((x) => x.session_id === sid);
t("lead shows Booked", l.lead_status === "Booked", l);
console.log(`\n${n} passed`);
