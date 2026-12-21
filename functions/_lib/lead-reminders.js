/* Call reminders for leads (Dec 2026).
   "Call me on Sunday after 6": a reminder with a time and Kartheek's own note, attached to the lead.
   Stored in crm_settings as rem:<id> (JSON), so no database migration is needed.
   The every-minute cron (cleanup-worker.js → runReminders) sends the phone notification when it is due. */
import { notify } from "./notify.js";
import { REPLY } from "./meta-capi.js";

const KEY = "rem:";
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

/* Words that tell Meta "the couple replied" (meta-capi.js REPLY) must not appear by accident in a reminder line. */
const REPLY_WORDS = new RegExp(REPLY.source, "g");   /* the same words Meta counts (meta-capi.js), so the two never drift apart */
const neutral = (t) => String(t || "").replace(REPLY_WORDS, (m) => m.toLowerCase());

const IST = 330 * 60000;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const istDay = (d = new Date()) => { const z = new Date(d.getTime() + IST); return `${z.getUTCDate()} ${MON[z.getUTCMonth()]}`; };
const istTime = (iso) => { const z = new Date(new Date(iso).getTime() + IST); let h = z.getUTCHours(); const m = z.getUTCMinutes(), ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return `${h}${m ? ":" + String(m).padStart(2, "0") : ""} ${ap}`; };

async function all(env) {
  const rows = (await env.DB.prepare(`SELECT key, value FROM crm_settings WHERE key LIKE 'rem:%'`).all().catch(() => ({ results: [] }))).results || [];
  return rows.map((r) => { try { return JSON.parse(r.value); } catch { return null; } }).filter(Boolean);
}
const save = (env, r) => env.DB.prepare(`INSERT OR REPLACE INTO crm_settings (key, value) VALUES (?, ?)`).bind(KEY + r.id, JSON.stringify(r)).run();
async function leadInfo(env, sid) {
  return env.DB.prepare(`SELECT qs.session_id, qs.customer_name AS name, qs.event_location AS city, qs.customer_phone AS phone, lc.main_phone FROM quote_sessions qs
    LEFT JOIN lead_crm lc ON lc.session_id = qs.session_id WHERE qs.session_id = ?`).bind(sid).first().catch(() => null);
}

/* Open reminders (and those done today), with the lead's name, city and number. */
export async function listReminders(env, { sid = null } = {}) {
  const today = istDay();
  const rs = (await all(env)).filter((r) => (!sid || r.sid === sid) && (r.status === "open" || (r.done_at && istDay(new Date(r.done_at)) === today)));
  const out = [];
  for (const r of rs) { const l = await leadInfo(env, r.sid), phone = l?.main_phone || l?.phone || "";
    /* WhatsApp greeting: the main number's saved name (e.g. the groom), else the couple's first name (worked out on screen) */
    let greet = ""; const ten = String(phone).replace(/\D/g, "").slice(-10);
    if (ten && l?.main_phone) { const cs = (await env.DB.prepare(`SELECT value, name FROM lead_contacts WHERE session_id=? AND kind='phone' AND removed_at IS NULL AND name IS NOT NULL AND name<>''`).bind(r.sid).all().catch(() => ({ results: [] }))).results || [];
      greet = (cs.find((c) => String(c.value).replace(/\D/g, "").slice(-10) === ten) || {}).name || ""; }
    out.push({ ...r, name: l?.name || "Lead", city: l?.city || "", phone, greet: greet.trim(), when: istTime(r.due) }); }
  return out.sort((a, b) => String(a.due).localeCompare(String(b.due)));
}

export async function addReminder(env, { session_id, due_at, note }) {
  const sid = String(session_id || "").slice(0, 120), due = new Date(due_at);
  if (!sid || isNaN(due)) throw Object.assign(new Error("Pick a date and time."), { status: 400 });
  if (!(await leadInfo(env, sid))) throw Object.assign(new Error("Lead not found."), { status: 404 });
  const r = { id: uid(), sid, due: due.toISOString(), note: String(note || "").trim().slice(0, 300), status: "open", created_at: now(), notified_at: null, done_at: null };
  await save(env, r); return r;
}

async function one(env, id) { const row = await env.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(KEY + id).first(); if (!row) throw Object.assign(new Error("Reminder not found."), { status: 404 }); return JSON.parse(row.value); }

/* Snooze or change the time: it notifies again at the new time. */
export async function moveReminder(env, id, due_at) {
  const r = await one(env, id), due = new Date(due_at); if (isNaN(due)) throw Object.assign(new Error("Pick a date and time."), { status: 400 });
  Object.assign(r, { due: due.toISOString(), notified_at: null, status: "open", done_at: null }); await save(env, r); return r;
}

/* Done: the reminder's note goes into the lead's Activity ("22 Dec: Reminder done – …"). */
export async function doneReminder(env, id) {
  const r = await one(env, id); if (r.status === "done") return r;
  Object.assign(r, { status: "done", done_at: now() }); await save(env, r);
  const line = `${istDay()}: Reminder done – ${istTime(r.due)} call${r.note ? " · " + neutral(r.note) : ""}`;
  const lc = await env.DB.prepare(`SELECT follow_up_notes FROM lead_crm WHERE session_id=?`).bind(r.sid).first().catch(() => null);
  const notes = (line + (lc?.follow_up_notes ? "\n" + lc.follow_up_notes : "")).slice(0, 4000);
  if (lc) await env.DB.prepare(`UPDATE lead_crm SET follow_up_notes=?, updated_at=? WHERE session_id=?`).bind(notes, now(), r.sid).run();
  else await env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?)`).bind(r.sid, notes, now()).run().catch(() => {});
  return r;
}

export async function deleteReminder(env, id) { await env.DB.prepare(`DELETE FROM crm_settings WHERE key=?`).bind(KEY + id).run(); return { id }; }

/* Cron (every minute): push each reminder once when its time comes. */
export async function sendDueReminders(env, at = new Date()) {
  const due = (await all(env)).filter((r) => r.status === "open" && !r.notified_at && new Date(r.due) <= at);
  const out = [];
  for (const r of due) {
    r.notified_at = now(); await save(env, r);   // mark first, so a slow push is never sent twice
    const l = await leadInfo(env, r.sid);
    out.push(await notify(env, { kind: "reminder", force: true, urgency: "high",
      title: `⏰ Call ${l?.name || "your lead"}${l?.city ? " (" + l.city + ")" : ""} now`,
      body: r.note || `Reminder set for ${istTime(r.due)}`,
      url: `/crm/#/leads?from=overview&open=${encodeURIComponent(r.sid)}&rem=${encodeURIComponent(r.id)}`,
      dedupe: `rem:${r.id}:${r.due}` }));
  }
  return out;
}
