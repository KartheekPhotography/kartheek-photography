/* Meta Conversions API (Dec 2026).
   Tells Meta, from our own server, which website leads turned into real couples, so the ads learn
   to find more people like the ones who reply and book (not just people who build a quote).

   Events sent to the "Kartheek Photography" dataset (pixel 1053838895753149):
     - Lead           when a new couple builds a quote on the website (same event_id as the browser Pixel,
                      so Meta counts it once)
     - QualifiedLead  when the lead is moved to Negotiation (or straight to Booked) in the CRM
     - Purchase       when the lead is Booked, with the booking value in INR

   Nothing personal is sent in plain text: email, phone, name and city are SHA-256 hashed, as Meta requires.
   Needs the secret META_CAPI_TOKEN (pasted into Cloudflare by the owner). Without it, nothing is sent and
   nothing breaks: leads are still recorded, and their events go out once the token is added (Meta accepts
   events up to 7 days old). Optional: META_PIXEL_ID, META_TEST_EVENT_CODE (Events Manager > Test events).

   Storage uses the existing crm_settings table, so no database migration is needed:
     meta_lead:<session_id>          what we know about the click (fbc, fbp, utm, ip, browser), JSON
     meta_sent:<session_id>:<event>  marker that an event was sent (claimed before sending, removed if it fails) */

const GRAPH = "https://graph.facebook.com/v26.0";
const DEFAULT_PIXEL = "1053838895753149";
const DAY = 24 * 60 * 60 * 1000;
const EVENTS = ["Lead", "QualifiedLead", "Purchase"];

const nowText = () => new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);
const tsOf = (t) => Date.parse(String(t || "").replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(t || "")) ? "" : "Z")) || 0;

async function sha256(v) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/* Meta's normalising rules: lowercase, no spaces; phone with country code, digits only. */
export function normPhoneIN(p) {
  let d = String(p || "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10) d = "91" + d;
  return d.length >= 11 && d.length <= 15 ? d : "";
}
const normEmail = (e) => { const v = String(e || "").trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : ""; };
const normName = (n) => String(n || "").toLowerCase().normalize("NFKD").replace(/[^a-zऀ-෿]/g, "");
const normCity = (c) => normName(String(c || "").split(",")[0]);

export async function userData({ name, phone, email, city, sessionId, fbc, fbp, ip, ua }) {
  const u = {};
  const add = async (k, v) => { if (v) u[k] = [await sha256(v)]; };
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  await add("em", normEmail(email));
  await add("ph", normPhoneIN(phone));
  await add("fn", normName(parts[0]));
  if (parts.length > 1) await add("ln", normName(parts[parts.length - 1]));
  await add("ct", normCity(city));
  await add("country", "in");
  await add("external_id", str(sessionId, 80));
  if (fbc) u.fbc = str(fbc, 500);
  if (fbp) u.fbp = str(fbp, 200);
  if (ip) u.client_ip_address = str(ip, 64);
  if (ua) u.client_user_agent = str(ua, 500);
  return u;
}

/* Cleans what the browser sent about the visit (all optional). */
export function cleanAttr(a) {
  a = a && typeof a === "object" ? a : {};
  const o = {};
  /* Dec 2026: Meta leaves names like {{campaign.name}} unfilled when the link isn't from an Ads Manager ad (bio link, boosted post) – ignore those */
  for (const k of ["fbclid", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src"]) { const v = str(a[k], 200); if (v && !/\{\{|\}\}/.test(v)) o[k] = v; }
  const ref = str(a.ref, 120).toLowerCase(); if (ref) o.ref = ref;
  if (a.app === "instagram" || a.app === "facebook") o.app = a.app;
  const fbc = str(a.fbc, 500); if (/^fb\.\d\.\d+\..+/.test(fbc)) o.fbc = fbc;
  else if (o.fbclid) o.fbc = `fb.1.${Number(a.clickTs) > 0 ? Math.round(Number(a.clickTs)) : Date.now()}.${o.fbclid}`;
  const fbp = str(a.fbp, 200); if (/^fb\.\d\.\d+\.\d+/.test(fbp)) o.fbp = fbp;
  const url = str(a.landing || a.url, 500); if (/^https:\/\/(www\.)?kartheekphotography\.com\//i.test(url)) o.url = url;
  const ev = str(a.eventId, 80); if (/^[A-Za-z0-9_-]{8,80}$/.test(ev)) o.eventId = ev;
  o.metaLead = a.metaLead === true;   // false: the browser already counted this couple as a lead before
  return o;
}

/* Where the couple came from, in the CRM's own Source words. Strongest signal first:
   1. our ad tags (utm_medium=paid; Meta's {{site_source_name}} says fb / ig), Google Ads click (gclid)
   2. our own link tags (?src=wa / gbp / ig / fb / ref) for links shared on WhatsApp, Google profile, Instagram bio
   3. the page or app that sent them (Google, Instagram, Facebook, WhatsApp)
   4. opened inside the Instagram / Facebook app
   Nothing found: "Website" (typed the address, a bookmark, or the source is hidden). */
export function sourceFor(a) {
  a = a || {};
  const us = String(a.utm_source || "").toLowerCase(), um = String(a.utm_medium || "").toLowerCase(), src = String(a.src || "").toLowerCase();
  const ref = String(a.ref || "").toLowerCase(), app = a.app || "";
  const paid = /^(paid|cpc|ppc|paid_?social|ads?)$/.test(um);
  const isIg = (x) => /(^|\b)(ig|instagram)(\b|$)/.test(x), isFb = (x) => /(^|\b)(fb|facebook|msg|messenger|an)(\b|$)/.test(x);
  if (paid && (isIg(us) || isFb(us))) return isIg(us) ? "Instagram ad" : "Facebook ad";
  if (paid && (us === "meta" || a.fbclid)) return app === "facebook" || /facebook|fb\.com|katana/.test(ref) ? "Facebook ad" : "Instagram ad";
  if (a.gclid || (paid && /google/.test(us))) return "Google ad";
  if (src) {
    if (/^(wa|whatsapp)$/.test(src)) return "WhatsApp";
    if (/^(gbp|gmb|maps|google_?profile)$/.test(src)) return "Google Business Profile";
    if (isIg(src)) return "Instagram (not ad)";
    if (isFb(src)) return "Facebook (not ad)";
    if (/^(ref|referral)$/.test(src)) return "Referral (past couple)";
  }
  if (/whatsapp/.test(ref) || /^(wa|whatsapp)$/.test(us)) return "WhatsApp";
  if (/instagram/.test(ref) || isIg(us) || app === "instagram") return "Instagram (not ad)";
  if (/facebook|fb\.com|fb\.me|katana/.test(ref) || isFb(us) || app === "facebook") return "Facebook (not ad)";
  if (a.fbclid) return "Instagram (not ad)";   // a Meta link with nothing else to go on: Instagram is where most couples come from
  if (/(^|\.)google\.|googlequicksearchbox|google\.android/.test(ref) || /google/.test(us)) return "Google search";
  if (/wedmegood|weddingwire|weddingbazaar/.test(ref + " " + us)) return "WedMeGood / WeddingWire";
  return "Website";
}

const getSetting = async (env, key) => { try { const r = await env.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(key).first(); return r ? r.value : null; } catch { return null; } };
const putSetting = (env, key, value) => env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(key, value, nowText()).run();
/* true if we got the marker (so this call sends the event); a second caller gets false */
async function claim(env, sid, ev) {
  const r = await env.DB.prepare(`INSERT OR IGNORE INTO crm_settings (key, value, updated_at) VALUES (?, 'sending', ?)`).bind(`meta_sent:${sid}:${ev}`, nowText()).run();
  return !!(r && r.meta && r.meta.changes);
}
const unclaim = (env, sid, ev) => env.DB.prepare(`DELETE FROM crm_settings WHERE key=?`).bind(`meta_sent:${sid}:${ev}`).run().catch(() => {});
const markSent = (env, sid, ev) => env.DB.prepare(`UPDATE crm_settings SET value='sent', updated_at=? WHERE key=?`).bind(nowText(), `meta_sent:${sid}:${ev}`).run().catch(() => {});

export async function postEvents(env, events, fetchImpl = fetch) {
  const token = env.META_CAPI_TOKEN;
  if (!token || !events.length) return { ok: false, skipped: true };
  const body = { data: events };
  if (env.META_TEST_EVENT_CODE) body.test_event_code = String(env.META_TEST_EVENT_CODE);
  const res = await fetchImpl(`${GRAPH}/${env.META_PIXEL_ID || DEFAULT_PIXEL}/events?access_token=${encodeURIComponent(token)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) console.error("Meta CAPI error", res.status, JSON.stringify(out).slice(0, 500));
  return { ok: res.ok, status: res.status, out };
}

/* Called by the website when a quote is built for the first time (a new couple, not one we already had).
   Records the visit, fills the CRM Source when it is clear, and sends the Lead event. */
export async function recordWebsiteLead(env, { sessionId, name, phone, email, city, attr, ip, ua, fetchImpl }) {
  const a = cleanAttr(attr);
  const rec = { ...a, ip: str(ip, 64), ua: str(ua, 500), at: Date.now() };
  await putSetting(env, `meta_lead:${sessionId}`, JSON.stringify(rec));
  const source = sourceFor(a);
  const ad = [a.utm_campaign, a.utm_content].filter(Boolean).join(" › ");
  const note = ad ? `${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}: Came from ad – ${ad}` : null;
  if (source || note) {
    try {
      await env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, lead_source, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET lead_source=COALESCE(lead_crm.lead_source, excluded.lead_source)`).bind(sessionId, source, note, nowText()).run();
    } catch (e) { console.error("lead source", e); }   // migration 0014 not applied: the Source column is missing, skip it
  }
  if (a.metaLead) await sendLead(env, sessionId, { name, phone, email, city }, rec, fetchImpl);
}

async function sendLead(env, sid, c, rec, fetchImpl) {
  if (!env.META_CAPI_TOKEN || !(await claim(env, sid, "Lead"))) return;
  try {
    const ev = {
      event_name: "Lead", event_time: Math.floor((rec.at || Date.now()) / 1000), action_source: "website",
      event_id: rec.eventId || `lead-${sid}`, event_source_url: rec.url || "https://kartheekphotography.com/",
      user_data: await userData({ ...c, sessionId: sid, fbc: rec.fbc, fbp: rec.fbp, ip: rec.ip, ua: rec.ua }),
      custom_data: { content_name: "Quote builder" },
    };
    const r = await postEvents(env, [ev], fetchImpl);
    await noteReply(env, sid, "Lead", r);
    if (r.ok) await markSent(env, sid, "Lead"); else await unclaim(env, sid, "Lead");
  } catch (e) { console.error("Meta Lead", e); await unclaim(env, sid, "Lead"); }
}

/* Looks for website leads that moved forward in the CRM and tells Meta. Cheap when there is nothing to do;
   runs at most once a minute per server instance, in the background after CRM requests. */
let lastSync = 0;
/* "Good lead" for Meta means the couple actually responded. Sending a quotation from the CRM moves the lead
   to Negotiation (for your follow-ups), but on its own that isn't a reply, so Meta isn't told until you log
   one: Spoke / replied, a call, Met in person, or Booked (the first payment). A lead you moved to Negotiation
   by hand (no quotation sent from the CRM) still counts, as before. */
/* "Call – Called" is not a reply (Dec 2026): tapping the number only opens the dialer, the call may not be answered. */
export const REPLY = /Spoke \/ replied|Spoke on call|After a call|Met in person|Nice meeting you|Follow-up after meeting/;   /* "Confirm your date" (asking for the advance) no longer counts (Dec 2026): the first payment = Booked tells Meta */
const QUOTE_SENT = /Quotation( v\d+)? sent (on WhatsApp|by email)/;
export function replied(notes) { const n = String(notes || ""); return REPLY.test(n) || !QUOTE_SENT.test(n); }
/* Good lead for Meta (Dec 2026): Booked; or in Negotiation with a reply (above); or you spoke on a call / met them,
   whatever the status now (a follow-up can move a lead back to Follow-up after you spoke), unless Lost / Not Interested. */
export function qualifies(st, notes) {
  if (st === "Booked") return true;
  if (st === "Lost" || st === "Not Interested") return false;
  return (st === "Negotiation" && replied(notes)) || REPLY.test(String(notes || ""));
}
export async function syncMetaEvents(env, { force = false, fetchImpl } = {}) {
  if (!env || !env.DB || !env.META_CAPI_TOKEN) return { sent: 0 };
  if (!force && Date.now() - lastSync < 60 * 1000) return { sent: 0 };
  lastSync = Date.now();
  /* Plain lookups joined here (Dec 2026): the earlier single query with a correlated LIKE sub-query failed on the
     live database, so the sync stopped before sending anything. Errors are now kept for the check page. */
  let rows = [];
  try {
    const st = (await env.DB.prepare(`SELECT key, value FROM crm_settings WHERE key LIKE 'meta_lead:%' OR key LIKE 'meta_sent:%'`).all()).results || [];
    const sentBy = {};
    for (const x of st) if (x.key.startsWith("meta_sent:")) { const [, sid, ev] = x.key.split(":"); (sentBy[sid] = sentBy[sid] || []).push(ev); }
    for (const x of st) {
      if (!x.key.startsWith("meta_lead:")) continue;
      const sid = x.key.slice(10);
      let l = null;
      try { l = await env.DB.prepare(`SELECT qs.customer_name AS name, qs.event_location AS city, qs.customer_email AS q_email, qs.customer_phone AS q_phone,
          lc.lead_status, lc.booking_value, lc.follow_up_notes AS notes, lc.main_email, lc.main_phone
        FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id = qs.session_id WHERE qs.session_id = ?`).bind(sid).first(); }
      catch { l = await env.DB.prepare(`SELECT qs.customer_name AS name, qs.event_location AS city, qs.customer_email AS q_email, qs.customer_phone AS q_phone,
          lc.lead_status, lc.booking_value, lc.follow_up_notes AS notes
        FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id = qs.session_id WHERE qs.session_id = ?`).bind(sid).first(); }   /* migration 0015 missing */
      if (!l) continue;
      rows.push({ key: x.key, value: x.value, lead_status: l.lead_status, booking_value: l.booking_value, notes: l.notes,
        email: l.main_email || l.q_email, phone: l.main_phone || l.q_phone, name: l.name, city: l.city, sent: (sentBy[sid] || []).join(",") });
    }
  } catch (e) {
    console.error("Meta sync", e);
    await putSetting(env, "meta_sync_last", JSON.stringify({ at: nowText(), force, error: String(e && e.message || e).slice(0, 300) })).catch(() => {});
    return { sent: 0, error: String(e && e.message || e) };
  }
  let sent = 0;
  for (const r of rows) {
    const sid = r.key.slice(10), done = new Set(String(r.sent || "").split(",").filter(Boolean));
    let rec; try { rec = JSON.parse(r.value); } catch { continue; }
    const c = { name: r.name, phone: r.phone, email: r.email, city: r.city };
    /* Lead the website could not send (no token yet, or Meta was down): send it while Meta still accepts it */
    if (rec.metaLead && !done.has("Lead") && Date.now() - (rec.at || 0) < 6.5 * DAY) { await sendLead(env, sid, c, rec, fetchImpl); sent++; }
    const st = r.lead_status;
    const wants = [];
    if (qualifies(st, r.notes) && !done.has("QualifiedLead")) wants.push("QualifiedLead");
    /* Purchase waits for the booking value (it is filled in when the booking is made), so Meta never gets a ₹0 sale. */
    if (st === "Booked" && !done.has("Purchase") && Number(r.booking_value) > 0) wants.push("Purchase");
    for (const ev of wants) {
      if (!(await claim(env, sid, ev))) continue;
      try {
        const event = {
          event_name: ev, event_time: Math.floor(Date.now() / 1000), action_source: "system_generated", event_id: `${ev.toLowerCase()}-${sid}`,
          user_data: await userData({ ...c, sessionId: sid, fbc: rec.fbc, fbp: rec.fbp, ip: rec.ip, ua: rec.ua }),
          custom_data: ev === "Purchase" ? { currency: "INR", value: Math.max(0, Math.round(Number(r.booking_value) || 0)) } : { lead_event_source: "Kartheek Photography CRM", event_source: "crm" },
        };
        const res = await postEvents(env, [event], fetchImpl);
        await noteReply(env, sid, ev, res);
        if (res.ok) { await markSent(env, sid, ev); sent++; } else await unclaim(env, sid, ev);
      } catch (e) { console.error("Meta", ev, e); await noteReply(env, sid, ev, { ok: false, status: 0, out: { error: String(e && e.message || e) } }); await unclaim(env, sid, ev); }
    }
  }
  await putSetting(env, "meta_sync_last", JSON.stringify({ at: nowText(), force, leads: rows.length, sent })).catch(() => {});
  return { sent };
}

/* Check page (Dec 2026): Meta's exact reply to the last try of each event, so a refused event can be seen and fixed.
   Kept in crm_settings as meta_res:<session_id>:<event>; no migration needed. */
async function noteReply(env, sid, ev, res) {
  try { await putSetting(env, `meta_res:${sid}:${ev}`, JSON.stringify({ at: nowText(), ok: !!res.ok, status: res.status || 0, reply: JSON.stringify(res.out || {}).slice(0, 700) })); } catch {}
}
export async function metaStatus(env) {
  const all = (await env.DB.prepare(`SELECT key, value, updated_at FROM crm_settings WHERE key LIKE 'meta_%'`).all().catch(() => ({ results: [] }))).results || [];
  const by = {};
  for (const r of all) {
    const m = r.key.match(/^meta_(lead|sent|res):([^:]+)(?::(.+))?$/); if (!m) continue;
    const o = (by[m[2]] = by[m[2]] || { sent: {}, reply: {} });
    if (m[1] === "lead") { try { const v = JSON.parse(r.value); o.at = v.at; o.from_ad = !!v.metaLead; o.utm = v.utm_campaign || ""; } catch {} }
    if (m[1] === "sent") o.sent[m[3]] = r.value + " " + (r.updated_at || "");
    if (m[1] === "res") { try { o.reply[m[3]] = JSON.parse(r.value); } catch {} }
  }
  const ids = Object.keys(by);
  const leads = [];
  for (const sid of ids) {
    const l = await env.DB.prepare(`SELECT qs.customer_name AS name, lc.lead_status AS status, lc.follow_up_notes AS notes, lc.booking_value FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id WHERE qs.session_id=?`).bind(sid).first().catch(() => null);
    if (!l) continue;
    const st = l.status || "New";
    leads.push({ session_id: sid, name: l.name, status: st, recorded: by[sid].at ? new Date(by[sid].at).toISOString().slice(0, 16) : null, from_ad: by[sid].from_ad, campaign: by[sid].utm,
      should_send: [...(qualifies(st, l.notes) ? ["QualifiedLead"] : []), ...(st === "Booked" && Number(l.booking_value) > 0 ? ["Purchase"] : [])],
      sent: by[sid].sent, meta_reply: by[sid].reply });
  }
  leads.sort((a, b) => String(b.recorded || "").localeCompare(String(a.recorded || "")));
  return { token: !!env.META_CAPI_TOKEN, pixel: env.META_PIXEL_ID || DEFAULT_PIXEL, test_code_set: !!env.META_TEST_EVENT_CODE,
    last_sync: (all.find((r) => r.key === "meta_sync_last") || {}).value || null, leads };
}

/* For CRM request handlers: run the sync after the response, never slowing or breaking the CRM. */
export function syncInBackground(context, { force = false } = {}) {
  try {
    if (!context || !context.env || !context.env.META_CAPI_TOKEN) return;
    /* a short wait so the CRM change that triggered this is saved first */
    const p = new Promise((r) => setTimeout(r, force ? 2500 : 0)).then(() => syncMetaEvents(context.env, { force })).catch((e) => console.error("Meta sync", e));
    if (typeof context.waitUntil === "function") context.waitUntil(p);
  } catch {}
}
export { EVENTS };
