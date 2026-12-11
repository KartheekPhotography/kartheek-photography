/* One lead per couple, not per browser.
   A quote from a browser we have not seen before is matched to an existing lead by phone (last 10 digits) OR email.
   It joins that lead when the lead is:
     - open (New / Contacted / Follow-up / Negotiation) and active in the last 90 days, or
     - Lost / Not Interested and active in the last 90 days (the lead is reopened as New), or
     - Booked and the wedding is still ahead (or has no date yet).
   Otherwise (older, wedding done, no match) the quote starts a new lead; the CRM shows a "Returning" tag
   when the number or email was seen before. Leads in the Bin, or deleted for good, are never joined. */

export const normPhone = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : d; };
export const normEmail = (e) => String(e || "").trim().toLowerCase();
export const JOIN_DAYS = 90;

const CLOSED = ["Lost", "Not Interested"];
const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const daysSince = (ts) => { const t = Date.parse(String(ts || "").replace(" ", "T") + (String(ts || "").includes("Z") ? "" : "Z")); return Number.isFinite(t) ? (Date.now() - t) / 86400000 : Infinity; };

/* All leads that share this phone or email, newest activity first, with what the rule needs. */
export async function sameContactLeads(env, phone, email, excludeSession) {
  const p = normPhone(phone), e = normEmail(email);
  if (!p && !e) return [];
  const rows = (await env.DB.prepare(`SELECT qs.session_id, qs.customer_name, qs.customer_phone, qs.customer_email, qs.event_location,
        qs.first_seen_at, qs.last_activity_at, COALESCE(lc.lead_status,'New') AS lead_status,
        (SELECT COALESCE(fq.event_date, (SELECT MAX(e.event_date) FROM booking_events e WHERE e.booking_id=b.id AND e.status!='cancelled'))
           FROM clients c JOIN bookings b ON b.client_id=c.id LEFT JOIN crm_quotes fq ON fq.id=b.final_quote_id
           WHERE c.source_session_id=qs.session_id AND b.status!='cancelled' ORDER BY b.created_at DESC LIMIT 1) AS wedding_date,
        (SELECT COUNT(*) FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id AND b.status!='cancelled') AS live_bookings
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id
      ORDER BY qs.last_activity_at DESC LIMIT 5000`).all()).results || [];
  /* every phone and email the couple ever used (each quote keeps its own), not only the latest */
  const used = {};
  const add = (sid, ph, em) => { const u = (used[sid] = used[sid] || { p: new Set(), e: new Set() }); if (normPhone(ph)) u.p.add(normPhone(ph)); if (normEmail(em)) u.e.add(normEmail(em)); };
  for (const r of rows) add(r.session_id, r.customer_phone, r.customer_email);
  for (const q of ((await env.DB.prepare(`SELECT session_id, customer_phone, customer_email FROM quotes WHERE session_id IS NOT NULL ORDER BY updated_at DESC LIMIT 20000`).all()).results || [])) add(q.session_id, q.customer_phone, q.customer_email);
  /* numbers and emails you added in the CRM (father, groom, a new WhatsApp), including ones moved to "Previous contacts" */
  try { for (const c of ((await env.DB.prepare(`SELECT session_id, kind, value FROM lead_contacts LIMIT 20000`).all()).results || [])) add(c.session_id, c.kind === "phone" ? c.value : "", c.kind === "email" ? c.value : ""); } catch { /* migration 0015 not applied yet */ }
  return rows.filter((r) => r.session_id !== excludeSession && ((p && used[r.session_id]?.p.has(p)) || (e && used[r.session_id]?.e.has(e))))
    .map((r) => ({ ...r, by: p && used[r.session_id]?.p.has(p) ? "phone" : "email" }));
}

/* Can a new quote join this lead? */
export function joinable(r) {
  const st = r.lead_status || "New";
  if (st === "Booked" || r.live_bookings) return !r.wedding_date || r.wedding_date >= istToday();
  return daysSince(r.last_activity_at) <= JOIN_DAYS;   /* open, or Lost / Not Interested (reopened) */
}

/* The lead a new quote should join (phone matches first, then the most recent), or null. */
export async function findLeadToJoin(env, phone, email, excludeSession) {
  const all = await sameContactLeads(env, phone, email, excludeSession);
  const ok = all.filter(joinable);
  return ok.find((r) => r.by === "phone") || ok[0] || null;
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const shortDate = (ymd) => { const [y, m, d] = String(ymd || "").slice(0, 10).split("-"); return y && m && d ? `${+d} ${MON[+m - 1]} ${y}` : String(ymd || "—"); };
export const todayLabel = () => { const t = istToday(); return `${+t.slice(8, 10)} ${MON[+t.slice(5, 7) - 1]}`; };

/* "Location Madanapalle → Goa · Date 20 Jan 2027 → 16 Jan 2027 · Name …" between the lead's latest quote and the new one. */
export function changeNote(prev, next) {
  const out = [];
  const diff = (label, a, b, fmt = (x) => x) => { if (String(a || "").trim().toLowerCase() !== String(b || "").trim().toLowerCase()) out.push(`${label} ${fmt(a) || "—"} → ${fmt(b) || "—"}`); };
  diff("Name", prev.customer_name, next.name);
  if (normPhone(prev.customer_phone) !== normPhone(next.phone)) out.push(`Phone ${prev.customer_phone || "—"} → ${next.phone}`);
  if (normEmail(prev.customer_email) !== normEmail(next.email)) out.push(`Email ${prev.customer_email || "—"} → ${next.email || "—"}`);
  diff("Location", prev.event_location, next.city);
  diff("Date", prev.event_date, next.eventDate, shortDate);
  if (prev.total != null && Math.round(+prev.total) !== Math.round(+next.total)) out.push(`Quote ₹${Math.round(+prev.total).toLocaleString("en-IN")} → ₹${Math.round(+next.total).toLocaleString("en-IN")}`);
  return out.join(" · ");
}
