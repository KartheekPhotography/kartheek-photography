import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle, repairMainContacts } from "../functions/_lib/crm-api.js";
import { onRequestGet } from "../functions/doc/[token].js";
import { onRequestGet as shortGet } from "../functions/d/[code].js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, RESEND_API_KEY: "test", OTP_PEPPER: "pep" };
const raw = async (method, path, body) => handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("?")[0].split("/") } });   /* like Pages: the query is not part of the path */
const call = async (m, p, b) => { const r = await raw(m, p, b); return { status: r.status, ...(await r.json()) }; };
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('R', 'Renu Sri', '9014475877', 'r@example.com', 'Nuzvid')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('w', 'h', 'R', 'Renu Sri', '9014475877', 'r@example.com', 'Nuzvid', '2027-02-10', '{}', ?, '9999-12-31 00:00:00', '2026-12-08 15:00:00')`).bind(JSON.stringify({ total: 160000, lines: [L("prewedding", "Pre-Wedding", 50000), L("engagement", "Engagement", 40000), L("wedding", "Wedding", 70000)] })).run();
const qid = (await call("POST", "quotes", { session_id: "R" })).id;
await call("PATCH", "quotes/" + qid, { discount_type: "flat", discount_value: 10000, event_date: "2027-02-10" });
let r = await call("POST", "wa", { kind: "quote", id: qid }); console.log(r.text); assert.ok(r.success && r.phone === "9014475877" && /Hi Renu/.test(r.text) && !/₹|Total/.test(r.text));   /* Dec 2026: no amount in the quotation message, the PDF has it */
/* messages carry the short link (Dec 2026); a person tapping it is sent on to the signed /doc/ link */
const tokOf = async (text) => { const code = text.match(/https:\/\/kartheekphotography\.com\/d\/([A-Z2-9]{6})(?=\s|$)/)[1];
  const res = await shortGet({ params: { code }, env, request: new Request("https://kartheekphotography.com/d/" + code, { headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) Chrome/131" } }) });
  assert.equal(res.status, 302); return res.headers.get("Location").split("/doc/")[1]; };
assert.ok(!/\/doc\//.test(r.text), "no long link in the message");
const link = await tokOf(r.text);
{ const code = r.text.match(/\/d\/([A-Z2-9]{6})/)[1];
  const bot = await shortGet({ params: { code }, env, request: new Request("https://kartheekphotography.com/d/" + code, { headers: { "User-Agent": "WhatsApp/2.24.1 A" } }) });
  const html = await bot.text(); assert.equal(bot.status, 200);
  assert.match(html, /og:title" content="Your quotation – Kartheek Photography"/); assert.match(html, /og:image" content="https:\/\/kartheekphotography\.com\/src\/logo\/share\.jpg"/);
  assert.equal((await shortGet({ params: { code: "ZZZZZZ" }, env, request: new Request("https://kartheekphotography.com/d/ZZZZZZ") })).status, 404, "unknown code");
  assert.equal((await shortGet({ params: { code }, env, request: new Request("https://crm.kartheekphotography.com/d/" + code) })).status, 404, "not on the CRM address"); }
const open = (tok) => onRequestGet({ params: { token: tok }, env, request: new Request("https://kartheekphotography.com/doc/" + tok) });
let res = await open(link); assert.equal(res.status, 200); assert.equal(res.headers.get("Content-Type"), "application/pdf");
res = await open(link.slice(0, -2) + "xx"); assert.equal(res.status, 404, "tampered");
res = await open(link.replace(qid, qid.slice(0, -1) + (qid.endsWith("a") ? "b" : "a"))); assert.equal(res.status, 404, "other id");
r = await call("POST", "wa", { kind: "qterm", id: qid }); console.log(r.text); assert.ok(r.success, JSON.stringify(r));
res = await open(await tokOf(r.text)); assert.equal(res.status, 200);
await call("POST", "wa-log", { kind: "quote", id: qid, phone: "9014475877" });
const q = (await call("GET", "quotes/" + qid)).quote; assert.ok(q.sent_at, "marked sent");
const bk = (await call("POST", `quotes/${qid}/accept`, {})).booking_id;
await call("PUT", "settings", { upi_id: "kartheek@upi" });
let d = await call("GET", "bookings/" + bk);
r = await call("POST", "wa", { kind: "reminder", id: bk, milestone_id: d.milestones[0].id }); console.log(r.text); assert.ok(/kartheek@upi/.test(r.text) && /Advance/i.test(r.text));
r = await call("POST", "wa", { kind: "term", id: bk }); assert.ok(r.success, JSON.stringify(r)); res = await open(await tokOf(r.text)); assert.equal(res.status, 200);
const pay = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-15", amount: 15000, mode: "UPI", milestone_id: d.milestones[0].id });
r = await call("POST", "wa", { kind: "invoice", id: pay.invoice_id }); console.log(r.text); res = await open(await tokOf(r.text)); assert.equal(res.status, 200);
assert.match(r.text, /Thank you so much for confirming/); assert.match(r.text, /date is now reserved/);
{ const pay2 = await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-20", amount: 5000, mode: "UPI" });
  const r2 = await call("POST", "wa", { kind: "invoice", id: pay2.invoice_id }); console.log(r2.text);
  assert.doesNotMatch(r2.text, /confirming/); assert.match(r2.text, /We've received your payment of/); }
r = await call("POST", "wa", { kind: "drive", id: bk, links: ["https://drive.google.com/x"], note: "Album soon." }); console.log(r.text);
await call("POST", "wa-log", { kind: "drive", id: bk, phone: "9014475877" });
d = await call("GET", "bookings/" + bk); assert.ok(d.emails.some((e) => e.kind === "wa_drive"), "history"); assert.ok(d.emails.some((e) => e.kind === "wa_quote"), "quote history");
res = await onRequestGet({ params: { token: link }, env, request: new Request("https://crm.kartheekphotography.com/doc/" + link) }); assert.equal(res.status, 404);
/* Main number for everything (Dec 2026): after changing the lead's main number, quotation, term sheets, invoice and reminder all go to it */
{ /* like Subramanyam's lead: the client record does not point back to the lead, so its number is not updated */
  await db.prepare(`UPDATE clients SET source_session_id=NULL`).run();
  await call("POST", "contacts/R", { kind: "phone", value: "+1 (617) 513-6465", name: "Harini" });
  const mk = await call("POST", "contacts/R/main", { kind: "phone", value: "+16175136465" }); assert.equal(mk.status, 200, JSON.stringify(mk));
  for (const [kind, id, extra] of [["quote", qid], ["qterm", qid], ["term", bk], ["invoice", pay.invoice_id], ["reminder", bk, { milestone_id: "__all" }], ["drive", bk, { links: ["https://drive.google.com/x"] }]]) {
    const w = await call("POST", "wa", { kind, id, ...(extra || {}) });
    assert.ok(w.success, kind + " " + JSON.stringify(w)); assert.equal(w.phone, "+16175136465", kind + " goes to the main number");
    assert.match(w.text, /^Hi Harini/, kind + " greets the main contact"); }
  console.log("ok - quotation, term sheets, invoice and reminder all go to the new main number");
  /* the couple record behind the quotation follows too (booking page, emails, new invoices) */
  const qc = (await db.prepare(`SELECT client_id FROM crm_quotes WHERE id=?`).bind(qid).first()).client_id;
  assert.equal((await db.prepare(`SELECT phone FROM clients WHERE id=?`).bind(qc).first()).phone, "+16175136465", "couple record has the main number");
  await call("POST", "contacts/R", { kind: "email", value: "harini@example.com", make_main: true });
  assert.equal((await db.prepare(`SELECT email FROM clients WHERE id=?`).bind(qc).first()).email, "harini@example.com", "couple record has the main email");
  console.log("ok - couple record keeps the main number and email (booking page, emails)");
  /* one-time repair of leads changed before this fix */
  await db.prepare(`UPDATE clients SET phone='9014475877', email='r@example.com' WHERE id=?`).bind(qc).run();
  assert.ok(await repairMainContacts(env) >= 1, "repair ran");
  const fixed = await db.prepare(`SELECT phone, email FROM clients WHERE id=?`).bind(qc).first();
  assert.equal(fixed.phone, "+16175136465"); assert.equal(fixed.email, "harini@example.com");
  assert.equal(await repairMainContacts(env), 0, "repair runs only once");
  console.log("ok - existing leads repaired once"); }
// PhonePe / GPay: shown in messages; the personal number is refused
let st = await call("PUT", "settings", { upi_id: "kartheek@upi", phonepe: "8309667795" }); assert.equal(st.code, "personal_number");
st = await call("PUT", "settings", { upi_id: "kartheek@upi", phonepe: "83749 67795" }); assert.ok(st.success && st.settings.phonepe === "8374967795");
d = await call("GET", "bookings/" + bk);
r = await call("POST", "wa", { kind: "reminder", id: bk, milestone_id: d.milestones[1].id }); assert.ok(/PhonePe \/ GPay: 83749 67795/.test(r.text), r.text);
// Drive link names the events and what is in it
r = await call("POST", "wa", { kind: "drive", id: bk, links: ["https://drive.google.com/x"], events: ["Engagement", "Haldi"], content: "photos" }); assert.ok(/Your Engagement & Haldi photos are ready!/.test(r.text), r.text);
r = await call("POST", "wa", { kind: "drive", id: bk, links: ["https://drive.google.com/x"], content: "highlights" }); assert.ok(/Your wedding highlights video is ready!/.test(r.text), r.text);
// an old quotation link opens the newest quotation
const v2 = (await call("POST", "quotes", { client_id: q.client_id, copy_from: qid })).id; await call("PATCH", "quotes/" + v2, { discount_type: "flat", discount_value: 20000 });
const { docBytes } = await import("../functions/_lib/crm-api.js");
const size = async (k, id) => (await import("node:crypto")).createHash("sha1").update(Buffer.from((await docBytes(env, k, id)).bytes)).digest("hex");   /* the PDF itself, not just its length */
await db.prepare(`UPDATE crm_quotes SET sent_at=?, status='sent' WHERE id=?`).bind("2026-12-20 10:00:00", qid).run();
assert.equal(await size("q", qid), await size("q", qid), "same link, same PDF");
const ownV1 = await size("q", qid);
await db.prepare(`UPDATE crm_quotes SET sent_at=NULL, status='draft', version=9 WHERE id=?`).bind(v2).run();   /* an unsent draft with a higher version (Rajesh, Dec 2026) */
assert.equal(await size("q", qid), ownV1, "old link does NOT show an unsent draft, even with a higher version");
await db.prepare(`UPDATE crm_quotes SET sent_at=?, status='sent' WHERE id=?`).bind("2026-12-21 10:00:00", v2).run();
assert.notEqual(await size("q", v2), ownV1, "the two versions differ"); assert.equal(await size("q", qid), await size("q", v2), "once the newer one is sent, the old link shows it");
console.log("ok - quotation link: latest sent version, never an unsent draft");
/* untouched copy: removed on leaving; an edited one, a sent one, or one with nothing sent before stays */
{ const cl2 = (await db.prepare(`SELECT client_id c FROM crm_quotes WHERE id=?`).bind(v2).first()).c;
  const cp = (await call("POST", "quotes", { client_id: cl2, copy_from: v2 })).id;
  const r1 = await call("DELETE", "quotes/" + cp + "?untouched=1"); assert.equal(r1.removed, true, "untouched copy removed");
  assert.equal(await db.prepare(`SELECT id FROM crm_quotes WHERE id=?`).bind(cp).first(), null);
  const cp2 = (await call("POST", "quotes", { client_id: cl2, copy_from: v2 })).id;
  await db.prepare(`UPDATE crm_quotes SET updated_at='2099-01-01 00:00:00' WHERE id=?`).bind(cp2).run();   /* edited */
  assert.equal((await call("DELETE", "quotes/" + cp2 + "?untouched=1")).removed, false, "edited draft kept");
  assert.equal((await call("DELETE", "quotes/" + v2 + "?untouched=1")).removed, false, "sent quotation kept");
  /* the lead's list includes a quotation saved under the couple record without the lead's id */
  const sidL = (await db.prepare(`SELECT source_session_id s FROM clients WHERE id=?`).bind(cl2).first()).s || "S-LINKTEST";
  await db.prepare(`UPDATE clients SET source_session_id=? WHERE id=?`).bind(sidL, cl2).run();
  await db.prepare(`UPDATE crm_quotes SET session_id=NULL WHERE id=?`).bind(cp2).run();
  const lst = await call("GET", "quotes?session_id=" + encodeURIComponent(sidL));
  assert.ok(lst.quotes.some((x) => x.id === cp2), "hidden draft now listed for the lead");
  console.log("ok - untouched copies removed safely; every quotation of the couple listed"); }
/* a revised quotation's PDF says it replaces the earlier one */
{ const { execFileSync } = await import("node:child_process"); const fs = await import("node:fs");
  const txt = async (id) => { fs.writeFileSync("/tmp/q.pdf", Buffer.from(await (await raw("GET", "quotes/" + id + "/pdf")).arrayBuffer()));   /* this version itself (a link would jump to the latest) */ return execFileSync("pdftotext", ["/tmp/q.pdf", "-"]).toString(); };
  const first = (await db.prepare(`SELECT id FROM crm_quotes WHERE client_id=(SELECT client_id FROM crm_quotes WHERE id=?) AND sent_at IS NOT NULL ORDER BY sent_at LIMIT 1`).bind(v2).first()).id;
  assert.ok(!/Updated quotation/.test(await txt(first)), "the first quotation has no note");
  const t2 = await txt(v2); assert.ok(/Updated quotation · replaces the one sent on 20 Dec 2026/.test(t2.replace(/\s+/g, " ")), t2.slice(0, 300));
  console.log("ok - revised PDF: Updated quotation · replaces the one sent on …"); }
// editing the Final stage itself moves nothing else
d = await call("GET", "bookings/" + bk); const before = d.milestones.map((m) => m.amount), fin = d.milestones.at(-1);
await call("PATCH", `bookings/${bk}/milestones/${fin.id}`, { amount: fin.amount + 1000 }); d = await call("GET", "bookings/" + bk);
assert.deepEqual(d.milestones.slice(0, -1).map((m) => m.amount), before.slice(0, -1)); assert.equal(d.milestones.at(-1).amount, fin.amount + 1000);
console.log("ALL OK");
