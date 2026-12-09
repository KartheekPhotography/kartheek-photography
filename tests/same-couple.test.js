/* One lead per couple: matching by phone OR email, the 90-day / status rules, merge and separate.  Run: node tests/same-couple.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { onRequestPost as quoteApi } from "../functions/api/quote.js";
import { onRequestGet as workspace } from "../functions/api/crm/workspace.js";
import { handle } from "../functions/_lib/crm-api.js";
import { binLead } from "../functions/_lib/crm-core.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const notes = []; globalThis.fetch = async (u, o) => { notes.push(String(o && o.body || "")); return new Response("{}", { status: 200 }); };
const env = { DB: db, RESEND_API_KEY: "test", NOTIFY_EMAIL: "k@example.com" };
const waits = []; const ctx = (body) => ({ request: new Request("https://x/api/quote", { method: "POST", body: JSON.stringify(body) }), env, waitUntil: (p) => waits.push(p) });
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", String(n).padStart(2), name); };
const build = async (sid, { name = "Janardhan Yadav", phone = "9949847100", email = "saahojanrdhan2004@gmail.com", city = "Madanapalle", date = "2027-01-20", total = 50000 } = {}) => {
  const r = await quoteApi(ctx({ action: "create", sessionId: sid, client: { name, phone, email, city }, eventDate: date, selection: {}, quote: { total, lines: [{ name: "Pre-Wedding", services: [], amount: total }] } }));
  return r.json(); };
const ws = async () => (await (await workspace({ env })).json());
const leads = async () => (await ws()).leads;
const lead = async (sid) => (await leads()).find((l) => l.session_id === sid);
const crm = async (m, p, b) => (await handle({ request: new Request("https://crm.test/api/crm/" + p, { method: m, body: b ? JSON.stringify(b) : undefined }), env, params: { path: p.split("/") } })).json();
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString().replace("T", " ").slice(0, 19);
const setLead = async (sid, status, daysAgo) => { await db.prepare(`INSERT INTO lead_crm (session_id, lead_status) VALUES (?, ?) ON CONFLICT(session_id) DO UPDATE SET lead_status=excluded.lead_status`).bind(sid, status).run(); if (daysAgo != null) await db.prepare(`UPDATE quote_sessions SET last_activity_at=?, first_seen_at=? WHERE session_id=?`).bind(ago(daysAgo), ago(daysAgo + 1), sid).run(); };

// 1. same browser rebuild -> same lead (existing behaviour)
let r1 = await build("SES-A0000001");
let r = await quoteApi(ctx({ action: "save", sessionId: "SES-A0000001", id: r1.id, token: r1.token, client: { name: "Janardhan Yadav", phone: "9949847100", email: "saahojanrdhan2004@gmail.com", city: "Madanapalle" }, eventDate: "2027-01-20", selection: { x: 1 }, quote: { total: 60000, lines: [] } })).then((x) => x.json());
t("same browser rebuild stays in the same lead", r.success && r.sessionId === "SES-A0000001" && (await leads()).length === 1);
// 2. Janardhan: another browser, same phone, Goa + new date
r = await build("SES-B0000002", { city: "Goa", date: "2027-01-16" });
let L = await lead("SES-A0000001");
t("another browser, same phone -> joins the lead (no second lead)", r.sessionId === "SES-A0000001" && r.returning === true && (await leads()).length === 1, r);
t("change note: location + date + quote", /Built again from another browser – .*Location Madanapalle → Goa · Date 20 Jan 2027 → 16 Jan 2027 · Quote ₹60,000 → ₹50,000/.test(L.follow_up_notes), L.follow_up_notes);
t("lead shows the latest details (Goa)", L.event_location === "Goa" && L.quote_count === 2);
const W = await ws(); const revs = W.revisions.filter((x) => x.session_id === "SES-A0000001");
t("versions numbered per lead (Rev 1, Rev 2) with their own place", revs.map((x) => x.rev_no).sort().join() === "1,2" && revs.map((x) => x.event_location).sort().join() === "Goa,Madanapalle", revs.map((x) => [x.rev_no, x.event_location]));
// 3. different name, same phone
r = await build("SES-C0000003", { name: "Jana" });
L = await lead("SES-A0000001"); t("different name, same phone -> same lead, name change noted", r.sessionId === "SES-A0000001" && /Name Janardhan Yadav → Jana/.test(L.follow_up_notes));
// 4. different phone, same email
r = await build("SES-D0000004", { phone: "9000011111" });
L = await lead("SES-A0000001"); t("different phone, same email -> same lead, phone change noted", r.sessionId === "SES-A0000001" && /Phone 9949847100 → 9000011111/.test(L.follow_up_notes));
// 5. same phone, different email
r = await build("SES-E0000005", { email: "other@gmail.com" });
t("same phone, different email -> same lead", r.sessionId === "SES-A0000001");
// 7. email empty -> phone decides
r = await build("SES-F0000006", { email: "" });
t("no email -> phone alone decides", r.sessionId === "SES-A0000001");
// 8 / 9. formats
r = await build("SES-G0000007", { phone: "+91 99498 47100", email: "" }); const r8b = await build("SES-G0000008", { phone: "09949847100", email: "" });
t("+91 / spaces / leading 0 = same number", r.sessionId === "SES-A0000001" && r8b.sessionId === "SES-A0000001");
r = await build("SES-H0000009", { phone: "8888800000", email: "SaahoJanrdhan2004@Gmail.com " });
t("email in capitals = same email", r.sessionId === "SES-A0000001");
t("still one lead after all of that", (await leads()).length === 1, (await leads()).length);
// 6. phone matches A, email matches B -> joins A (phone first)
await build("SES-B1000001", { name: "Bhavya", phone: "7000000001", email: "bhavya@x.com" });
r = await build("SES-B1000002", { name: "Mix", phone: "9949847100", email: "bhavya@x.com" });
t("phone matches one lead, email another -> joins the phone one", r.sessionId === "SES-A0000001");
// 10. Lost within 90 days -> reopened
await build("SES-L0000001", { name: "Lakshmi", phone: "7000000002", email: "" }); await setLead("SES-L0000001", "Lost", 10);
r = await build("SES-L0000002", { name: "Lakshmi", phone: "7000000002", email: "" });
L = await lead("SES-L0000001"); t("Lost within 90 days -> same lead, reopened as New with a note", r.sessionId === "SES-L0000001" && L.lead_status === "New" && /came back after Lost – reopened as New/.test(L.follow_up_notes), [L.lead_status, L.follow_up_notes]);
// 13. older than 90 days -> new lead + Returning tag
await build("SES-O0000001", { name: "Old", phone: "7000000003", email: "" }); await setLead("SES-O0000001", "Follow-up", 120);
r = await build("SES-O0000002", { name: "Old", phone: "7000000003", email: "" });
L = await lead("SES-O0000002"); t("no activity for 90+ days -> new lead with Returning tag", r.sessionId === "SES-O0000002" && !r.returning && L.returning_of?.session_id === "SES-O0000001" && L.returning_of.by === "number", L?.returning_of);
// 11 / 12. booked couple: before wedding joins; after wedding new lead
await build("SES-K0000001", { name: "Kiran", phone: "7000000004", email: "", date: "2099-02-10" });
const bk1 = await crm("POST", "bookings", { session_id: "SES-K0000001" });
r = await build("SES-K0000002", { name: "Kiran", phone: "7000000004", email: "", date: "2099-02-10", total: 80000 });
t("booked couple rebuilds before the wedding -> same booked lead", r.sessionId === "SES-K0000001" && (await lead("SES-K0000001")).lead_status === "Booked");
await build("SES-P0000001", { name: "Past", phone: "7000000005", email: "", date: "2020-02-10" });
await crm("POST", "bookings", { session_id: "SES-P0000001" }); await db.prepare(`UPDATE quote_sessions SET first_seen_at=? WHERE session_id='SES-P0000001'`).bind(ago(400)).run();
r = await build("SES-P0000002", { name: "Friend of Past", phone: "7000000005", email: "", date: "2027-05-01" });
L = await lead("SES-P0000002"); t("booked couple after their wedding -> new lead, Returning (Booked)", r.sessionId === "SES-P0000002" && L.returning_of?.status === "Booked", L?.returning_of);
// 14. bride & groom different phone + email -> two leads, merge joins them
await build("SES-M0000001", { name: "Bride", phone: "7000000006", email: "bride@x.com" });
r = await build("SES-M0000002", { name: "Groom", phone: "7000000007", email: "groom@x.com" });
t("different phone and email -> two leads", r.sessionId === "SES-M0000002");
await db.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes, follow_up_count) VALUES ('SES-M0000002','Negotiation','groom note',2)`).run();
await crm("POST", "leads-merge", { from: "SES-M0000002", into: "SES-M0000001" });
L = await lead("SES-M0000001");
t("merge: one lead, both quotes, best status, notes kept", !(await lead("SES-M0000002")) && L.quote_count === 2 && L.lead_status === "Negotiation" && /groom note/.test(L.follow_up_notes) && /Merged with the lead from Groom/.test(L.follow_up_notes) && (await ws()).quotes.filter((q) => q.session_id === "SES-M0000001").length === 2, L);
// 15. separate a wrong join
const jQuotes = (await ws()).quotes.filter((q) => q.session_id === "SES-A0000001");
const mixQ = jQuotes.find((q) => q.customer_name === "Mix");
r = await crm("POST", "leads-separate", { session_id: "SES-A0000001", quote_id: mixQ.quote_id });
L = await lead(r.session_id);
t("separate: that quote becomes its own lead (New, with a note)", L && L.customer_name === "Mix" && L.lead_status === "New" && /Separated from/.test(L.follow_up_notes) && (await ws()).quotes.filter((q) => q.session_id === "SES-A0000001").length === jQuotes.length - 1, L);
r = await crm("POST", "leads-separate", { session_id: "SES-L0000001", quote_id: (await ws()).quotes.find((q) => q.session_id === "SES-L0000001").quote_id });
// (Lakshmi has 2 quotes, so it works; a lead with one quote refuses)
const one = (await ws()).quotes.find((q) => q.session_id === "SES-O0000002");
const r15 = await crm("POST", "leads-separate", { session_id: "SES-O0000002", quote_id: one.quote_id });
t("a lead's only quote can't be separated", r15.success === false && r15.code === "only_quote");
// Bin: deleted lead -> new lead + Bin note; deleted for good -> nothing
await build("SES-X0000001", { name: "Binned", phone: "7000000008", email: "" }); await db.prepare(`UPDATE quote_sessions SET first_seen_at=? WHERE session_id='SES-X0000001'`).bind(ago(5)).run();
await binLead(env, "SES-X0000001");
r = await build("SES-X0000002", { name: "Binned", phone: "7000000008", email: "" });
L = await lead("SES-X0000002"); t("lead in the Bin -> new lead with a Bin note (not joined)", r.sessionId === "SES-X0000002" && !r.returning && L.bin_note?.name === "Binned" && !L.returning_of, L);
await db.prepare(`DELETE FROM recycle_bin`).run();
L = await lead("SES-X0000002"); t("deleted from the Bin for good -> no note", !L.bin_note);
// alerts + Meta flag
const newLeadMails = notes.filter((b) => /New lead|new lead/.test(b)).length;
t("joined builds return returning:true (Meta skip); new leads don't", (await build("SES-Z0000001", { name: "Zed", phone: "7000000009", email: "" })).returning === undefined);
// save from an old page whose browser kept its own session id (cached JS) still works
const jr = await build("SES-Q0000001", { name: "Jana", phone: "9949847100", email: "" });
r = await quoteApi(ctx({ action: "save", sessionId: "SES-Q0000001", id: jr.id, token: jr.token, client: { name: "Jana", phone: "9949847100", email: "", city: "Goa" }, eventDate: "2027-01-16", selection: { y: 2 }, quote: { total: 55000, lines: [] } })).then((x) => x.json());
t("later save from that browser lands in the joined lead (no error)", jr.returning && r.success && r.sessionId === jr.sessionId && jr.sessionId !== "SES-Q0000001", r);
r = await quoteApi(ctx({ action: "save", sessionId: "SES-Q0000001", id: jr.id, token: "bad", client: { name: "x", phone: "1", email: "", city: "x" }, eventDate: "2027-01-16", selection: {}, quote: { total: 1, lines: [] } }));
t("wrong token is still refused", r.status === 404);
await Promise.allSettled(waits);
console.log(`\n${n} passed`);
