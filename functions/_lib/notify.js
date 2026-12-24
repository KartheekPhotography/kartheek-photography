/* Notifications: inbox + web push to every phone that opted in. Used by the Pages API, the quote endpoint and the cron worker.
   Never throws into callers: a failed push must not break a quote, a booking or a scheduled job. */
import { sendPush, vapidFromEnv } from "./webpush.js";

const stamp = () => new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
const uid = () => crypto.randomUUID();
const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
export const istNow = (d = new Date()) => { const z = new Date(d.getTime() + 330 * 60000); return { ymd: z.toISOString().slice(0, 10), hour: z.getUTCHours(), minute: z.getUTCMinutes() }; };
const addDays = (ymd, n) => new Date(new Date(ymd + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
const fshort = (ymd) => { const [y, m, d] = String(ymd).slice(0, 10).split("-"); return `${+d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m - 1]}`; };

export const DEFAULT_PREFS = { new_lead: true, back_online: true, submitted: true, digest: true, tomorrow: true, countdown: true };
export async function getPrefs(env) {
  try { const r = await env.DB.prepare(`SELECT value FROM crm_settings WHERE key='notify_prefs'`).first(); return { ...DEFAULT_PREFS, ...(r ? JSON.parse(r.value) : {}) }; } catch { return { ...DEFAULT_PREFS }; }
}
export async function setPrefs(env, patch) {
  const cur = await getPrefs(env), next = { ...cur }; for (const k of Object.keys(DEFAULT_PREFS)) if (typeof patch[k] === "boolean") next[k] = patch[k];
  await env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES ('notify_prefs', ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(JSON.stringify(next), stamp()).run();
  return next;
}

/* Store in the inbox (deduplicated) and push to all devices. Returns { id, skipped?, sent, failed }. */
export async function notify(env, { kind, title, body = "", url = "/crm/#/overview", dedupe = null, urgency = "normal", force = false }) {
  try {
    if (!force) { const prefs = await getPrefs(env); if (prefs[kind] === false) return { skipped: "off" }; }
    const id = uid();
    const ins = await env.DB.prepare(`INSERT OR IGNORE INTO notifications (id, kind, title, body, url, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(id, kind, title, body, url, dedupe, stamp()).run();
    if (ins && ins.meta && ins.meta.changes === 0) return { skipped: "duplicate" };
    if (!vapidFromEnv(env)) return { id, sent: 0, failed: 0, note: "vapid_not_configured" };
    const subs = (await env.DB.prepare(`SELECT id, endpoint, p256dh, auth FROM push_subscriptions`).all()).results || [];
    let sent = 0, failed = 0; const errors = [];
    await Promise.all(subs.map(async (s) => {
      const r = await sendPush(env, s, { id, kind, title, body, url, tag: dedupe || id }, { urgency, topic: kind });
      if (r.ok) { sent++; await env.DB.prepare(`UPDATE push_subscriptions SET last_ok_at=?, fail_count=0 WHERE id=?`).bind(stamp(), s.id).run(); }
      else { failed++; errors.push(`${r.status || "error"} ${r.detail || r.error || ""}`.trim()); if (r.gone) await env.DB.prepare(`DELETE FROM push_subscriptions WHERE id=?`).bind(s.id).run(); else await env.DB.prepare(`UPDATE push_subscriptions SET fail_count=fail_count+1 WHERE id=?`).bind(s.id).run(); }
    }));
    return { id, sent, failed, errors };
  } catch (e) { console.error("notify failed", e); return { error: String(e && e.message || e) }; }
}

/* A brand-new enquiry (first quotation of a browser session). */
export const notifyNewLead = (env, { sessionId, name, phone, city, eventDate, total }) => notify(env, {
  kind: "new_lead", title: `New lead · ${name || "Website visitor"}`,
  body: [total ? inr(total) : "", eventDate ? "event " + fshort(eventDate) : "date not set", city, phone].filter(Boolean).join(" · "),
  url: "/crm/#/leads?open=" + encodeURIComponent(sessionId), dedupe: "lead:" + sessionId, urgency: "high" });

export const notifySubmitted = (env, { sessionId, quoteId, revision, name, total }) => notify(env, {
  kind: "submitted", title: `${name || "A client"} submitted their quotation`, body: total ? `${inr(total)} · revision ${revision}` : `revision ${revision}`,
  url: "/crm/#/leads?open=" + encodeURIComponent(sessionId), dedupe: `submitted:${quoteId}:${revision}`, urgency: "high" });

/* A lead you already contacted is back on the website (at most once every 6 hours per lead). */
export async function notifyBackOnline(env, sessionId) {
  try {
    const l = await env.DB.prepare(`SELECT qs.customer_name, qs.customer_phone, COALESCE(lc.lead_status,'New') AS st, lc.last_contacted_date AS lcd,
        (SELECT b.id FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id LIMIT 1) AS booking_id
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id WHERE qs.session_id=?`).bind(sessionId).first();
    if (!l || l.booking_id || !["Contacted", "Follow-up", "Negotiation", "Lost"].includes(l.st)) return { skipped: "stage" };
    const today = istNow().ymd; if (l.lcd && String(l.lcd).slice(0, 10) >= today) return { skipped: "contacted_today" };
    return await notify(env, { kind: "back_online", title: `${l.customer_name || "A lead"} is back on the website`, body: `${l.st} · ${l.customer_phone || ""} · good time to call`.replace(/ · $/, ""),
      url: "/crm/#/leads?open=" + encodeURIComponent(sessionId), dedupe: `back:${sessionId}:${Math.floor(Date.now() / (6 * 3600e3))}`, urgency: "high" });
  } catch (e) { console.error("back online check failed", e); return { error: String(e) }; }
}

/* ---- Daily digests (called by the cron worker every minute; deduplicated per day) ---- */
export async function buildDigest(env, today) {
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results || []).catch(() => []);
  const [follow, pay, shoots, dv, leads24] = await Promise.all([
    q(`SELECT qs.customer_name AS n FROM quote_sessions qs JOIN lead_crm lc ON lc.session_id=qs.session_id
       WHERE COALESCE(lc.next_follow_up, lc.next_contact_date) IS NOT NULL AND COALESCE(lc.next_follow_up, lc.next_contact_date) != ''
         AND substr(COALESCE(lc.next_follow_up, lc.next_contact_date),1,10) <= ? AND lc.lead_status NOT IN ('Booked','Lost','Not Interested') LIMIT 30`, today),
    q(`SELECT m.label, m.amount, c.name AS n,
         (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
         (SELECT COALESCE(SUM(x.amount),0) FROM payment_milestones x WHERE x.booking_id=m.booking_id AND (x.sort_order < m.sort_order OR (x.sort_order = m.sort_order AND x.rowid < m.rowid))) AS before_amt
       FROM payment_milestones m JOIN bookings b ON b.id=m.booking_id JOIN clients c ON c.id=b.client_id
       WHERE m.due_date IS NOT NULL AND m.due_date <= ? AND b.status!='cancelled' LIMIT 50`, today),
    q(`SELECT e.title, c.name AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
       WHERE e.event_date = ? AND e.status!='cancelled' AND b.status!='cancelled'`, today),
    q(`SELECT d.title FROM deliverables d JOIN bookings b ON b.id=d.booking_id WHERE d.status!='delivered' AND d.due_date IS NOT NULL AND d.due_date <= ? AND b.status!='cancelled' LIMIT 30`, today),
    q(`SELECT COUNT(*) AS n FROM quote_sessions WHERE first_seen_at >= datetime('now','-1 day')`),
  ]);
  const payDue = pay.map((m) => ({ ...m, due: Math.max(0, m.amount - Math.max(0, m.paid - m.before_amt)) })).filter((m) => m.due > 0);
  return { follow, payDue, shoots, dv, newLeads: (leads24[0] && leads24[0].n) || 0 };
}
const names = (arr, key, max = 3) => { const u = [...new Set(arr.map((x) => x[key]).filter(Boolean))]; return u.slice(0, max).join(", ") + (u.length > max ? ` +${u.length - max}` : ""); };

const getFlag = async (env, key) => { try { return (await env.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(key).first())?.value || ""; } catch { return ""; } };
const setFlag = (env, key, v) => env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(key, v, stamp()).run().catch(() => {});

const inDays = (n) => n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 864e5);
export async function shootCountdown(env, ymd, force = false) {
  const rows = (await env.DB.prepare(`SELECT e.booking_id AS bid, e.title, e.event_date, e.start_time, e.venue, e.city, c.name AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
    WHERE e.event_date >= ? AND e.event_date <= ? AND COALESCE(e.status,'planned') NOT IN ('cancelled','done') AND COALESCE(b.status,'') != 'cancelled'
    ORDER BY e.event_date, e.start_time, e.sort_order`).bind(ymd, addDays(ymd, 7)).all().catch(() => ({ results: [] }))).results || [];
  const byBooking = new Map();
  for (const r of rows) { if (!byBooking.has(r.bid)) byBooking.set(r.bid, []); byBooking.get(r.bid).push(r); }
  const out = [];
  for (const [bid, ev] of byBooking) {
    const key = "countdown:" + bid;
    if (!force && (await getFlag(env, key)) === ymd) continue;   /* this booking already had today's alert */
    await setFlag(env, key, ymd);
    const name = (ev[0].n || "Your couple").trim(), first = ev[0], d0 = daysBetween(ymd, first.event_date);
    const title = `${name}: ${first.title || "Shoot"} ${inDays(d0)}${d0 > 1 ? " (" + fshort(first.event_date) + ")" : ""}`;
    /* one event: the second line gives where and when instead of repeating the title (Dec 2026) */
    const one1 = ev.length === 1 ? [first.title || "Shoot", first.venue || first.city || "", first.start_time || ""].filter(Boolean).join(" · ") : "";
    const body = one1 && one1 !== (first.title || "Shoot") ? one1 : ev.map((e) => { const d = daysBetween(ymd, e.event_date); return `${e.title || "Shoot"} ${inDays(d)}${d > 1 ? " (" + fshort(e.event_date) + ")" : e.start_time ? " " + e.start_time : ""}`; }).join(" · ");
    out.push(await notify(env, { kind: "countdown", title, body, url: "/crm/#/bookings/" + bid, dedupe: key + ":" + ymd, urgency: d0 <= 1 ? "high" : "normal" }));
  }
  return out;
}

/* Each reminder is computed once per day (flag in crm_settings), so the every-minute cron stays cheap. */
export async function runReminders(env, now = new Date(), force = false) {
  const { ymd, hour } = istNow(now), out = [];
  if ((force || (hour >= 9 && hour < 21 && (await getFlag(env, "reminder_digest_day")) !== ymd))) {
    await setFlag(env, "reminder_digest_day", ymd);
    const d = await buildDigest(env, ymd), parts = [];
    /* Shoots come in their own countdown alert (one per couple); only listed here if that switch is off. */
    if (d.shoots.length && (await getPrefs(env)).countdown === false) parts.push(`${d.shoots.length} shoot${d.shoots.length > 1 ? "s" : ""} today (${names(d.shoots, "n")})`);
    if (d.follow.length) parts.push(`${d.follow.length} follow-up${d.follow.length > 1 ? "s" : ""} (${names(d.follow, "n")})`);
    if (d.payDue.length) parts.push(`${d.payDue.length} payment${d.payDue.length > 1 ? "s" : ""} due, ${inr(d.payDue.reduce((s, m) => s + m.due, 0))} (${names(d.payDue, "n")})`);
    if (d.dv.length) parts.push(`${d.dv.length} deliverable${d.dv.length > 1 ? "s" : ""} due`);
    if (d.newLeads) parts.push(`${d.newLeads} new lead${d.newLeads > 1 ? "s" : ""} in 24 hrs`);
    if (parts.length) out.push(await notify(env, { kind: "digest", title: "Today on your list", body: parts.join(" · "), url: "/crm/#/overview", dedupe: "digest:" + ymd }));
  }
  /* Shoot countdown (Dec 2026): from 7 days before a booking's first event until its last event, one alert per booking each day
     from 9 AM, listing that couple's coming events. Checked once an hour, so a booking added later in the day still gets today's alert. */
  if (force || (hour >= 9 && hour < 21 && (await getFlag(env, "countdown_hour")) !== ymd + ":" + hour)) {
    await setFlag(env, "countdown_hour", ymd + ":" + hour);
    out.push(...await shootCountdown(env, ymd, force));
  }
  if ((force || (hour >= 18 && hour < 23 && (await getFlag(env, "reminder_tomorrow_day")) !== ymd))) {
    await setFlag(env, "reminder_tomorrow_day", ymd);
    const tmr = addDays(ymd, 1);
    const ev = (await env.DB.prepare(`SELECT e.title, e.start_time, e.venue, e.city, c.name AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
      WHERE e.event_date=? AND e.status!='cancelled' AND b.status!='cancelled'`).bind(tmr).all().catch(() => ({ results: [] }))).results || [];
    if (ev.length) out.push(await notify(env, { kind: "tomorrow", title: `Tomorrow: ${ev.length} shoot${ev.length > 1 ? "s" : ""}`, body: ev.map((e) => `${e.n} · ${e.title}${e.start_time ? " " + e.start_time : ""}${e.venue || e.city ? " · " + (e.venue || e.city) : ""}`).join("  |  "),
      url: "/crm/#/bookings", dedupe: "tomorrow:" + tmr, urgency: "high" }));
  }
  return out;
}
