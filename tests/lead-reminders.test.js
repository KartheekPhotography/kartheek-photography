/* Call reminders on leads. Run: node tests/lead-reminders.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { sendDueReminders } from "../functions/_lib/lead-reminders.js";
import { replied } from "../functions/_lib/meta-capi.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, OTP_PEPPER: "pep" };
const call = async (method, path, body) => { const r = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("?")[0].split("/") } }); return { status: r.status, ...(await r.json()) }; };
let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; console.log("ok -", name); };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, event_location) VALUES ('S1', 'Ramya', '9848629382', 'Ongole')`).run();
await db.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes) VALUES ('S1', 'Negotiation', '21 Dec: Quotation v2 sent on WhatsApp – ₹2,25,000')`).run();

const soon = new Date(Date.now() + 30 * 60000).toISOString();
let r = await call("POST", "reminders", { session_id: "S1", due_at: soon, note: "Father decides; discuss album + drone. Spoke on call earlier" });
ok("reminder saved", r.success && r.reminder.id && r.reminder.status === "open");
const id = r.reminder.id;
r = await call("POST", "reminders", { session_id: "S1", due_at: "nonsense" }); ok("bad time refused", r.status === 400);
r = await call("POST", "reminders", { session_id: "nope", due_at: soon }); ok("unknown lead refused", r.status === 404);
r = await call("GET", "reminders?session_id=S1"); ok("listed with lead name, city and number", r.reminders.length === 1 && r.reminders[0].name === "Ramya" && r.reminders[0].city === "Ongole" && r.reminders[0].phone === "9848629382");

let sent = await sendDueReminders(env, new Date()); ok("not sent before its time", sent.length === 0);
sent = await sendDueReminders(env, new Date(Date.now() + 31 * 60000)); ok("sent when due", sent.length === 1);
const nt = await db.prepare(`SELECT title, body, url FROM notifications WHERE kind='reminder'`).first();
ok("notification text and link", nt && /⏰ Call Ramya \(Ongole\) now/.test(nt.title) && /Father decides/.test(nt.body) && nt.url.includes("open=S1") && nt.url.includes("rem=" + id));
sent = await sendDueReminders(env, new Date(Date.now() + 40 * 60000)); ok("sent only once", sent.length === 0);

const later = new Date(Date.now() + 90 * 60000).toISOString();
r = await call("PATCH", "reminders/" + id, { due_at: later }); ok("snoozed", r.reminder.due === later && r.reminder.notified_at === null);
sent = await sendDueReminders(env, new Date(Date.now() + 91 * 60000)); ok("snoozed reminder notifies again", sent.length === 1);

r = await call("PATCH", "reminders/" + id, { done: true }); ok("done", r.reminder.status === "done");
const notes = (await db.prepare(`SELECT follow_up_notes FROM lead_crm WHERE session_id='S1'`).first()).follow_up_notes;
ok("note saved in Activity as a dated line", /^\d{1,2} [A-Z][a-z]{2}: Reminder done – /.test(notes.split("\n")[0]) && /Father decides/.test(notes));
ok("reminder text never counts as a reply for Meta", replied(notes) === false);

r = await call("POST", "reminders", { session_id: "S1", due_at: soon }); r = await call("DELETE", "reminders/" + r.reminder.id);
r = await call("GET", "reminders?session_id=S1"); ok("deleted one is gone; done one shows today", r.reminders.length === 1 && r.reminders[0].status === "done");
console.log(`${n} reminder checks passed.`);
