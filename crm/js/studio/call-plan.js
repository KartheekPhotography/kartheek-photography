/* "Call today" plan for the dashboard.
   Scores every open lead from what is already in the CRM and splits them into:
     call  – strong leads to phone (all of them, strongest first)
     close – leads whose wedding date has passed / is too close, or who never replied to 3 messages
   Only couples who have responded can be on the call list. Only real conversations count: Spoke on call (older notes: Spoke / replied), After a call, Met in person. Tapping Call is ignored,
   so a call nobody picked up changes nothing and the lead simply shows again the next day.
   Pure functions, no DOM, so they can be tested in Node. */

export const CALL_MIN_SCORE = 5;      // points a lead needs to be on the call list
export const CALL_WINDOW_DAYS = 10;   // days after the last real conversation (or the enquiry) a lead stays on it
export const CALL_REST_DAYS = 2;      // after a logged conversation, wait this long before it shows again

const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const TALK = /Spoke on call|Spoke \/ replied|After a call|Met in person/;   // a call or a meeting (case-sensitive: done reminders write these words in lowercase on purpose)
const MET = /Met in person/;
const FOLLOW = /Follow-up \d/;
const REACT = /Built again|Quote built again/i;   // they came back and changed the quote: not a talk, but not silence either
const BUD = { "1-1.5": 150000, "1.5-2": 200000, "2-2.5": 250000, "2.5-3": 300000, "3+": Infinity };
const BUDL = { "1-1.5": "₹1–1.5L", "1.5-2": "₹1.5–2L", "2-2.5": "₹2–2.5L", "2.5-3": "₹2.5–3L", "3+": "Above ₹3L" };

const dayNum = (ymd) => { const t = Date.parse(String(ymd || "").slice(0, 10) + "T00:00:00Z"); return isNaN(t) ? null : Math.round(t / 864e5); };
const lakh = (v) => "₹" + (v >= 100000 ? (Math.round(v / 1000) / 100) + "L" : Math.round(v / 1000) + "k");

/* "21 Dec: Note – Spoke / replied" -> day number. The notes have no year: a date later than today belongs to last year. */
function noteDay(line, today) {
  const m = /^(\d{1,2}) ([A-Za-z]{3})\b/.exec(String(line).trim());
  if (!m || MON[m[2].toLowerCase()] == null) return null;
  const y = new Date(today * 864e5).getUTCFullYear();
  let d = Math.round(Date.UTC(y, MON[m[2].toLowerCase()], +m[1]) / 864e5);
  if (d > today + 1) d = Math.round(Date.UTC(y - 1, MON[m[2].toLowerCase()], +m[1]) / 864e5);
  return d;
}

export function scoreLead(l, todayYmd) {
  const today = dayNum(todayYmd);
  const st = l.lead_status || "New";
  if (l.booking_id || ["Booked", "Lost", "Not Interested"].includes(st)) return null;
  const lines = String(l.follow_up_notes || "").split("\n").map((s) => s.trim()).filter(Boolean);
  let lastTalk = null, lastReact = null, met = false, talked = false;
  const follows = [];
  for (const ln of lines) {
    const d = noteDay(ln, today);
    if (d == null) continue;
    if (TALK.test(ln)) { talked = true; if (MET.test(ln)) met = true; if (lastTalk == null || d > lastTalk) lastTalk = d; }
    else if (REACT.test(ln)) { if (lastReact == null || d > lastReact) lastReact = d; }
    else if (FOLLOW.test(ln)) follows.push(d);
  }
  const first = dayNum(String(l.first_seen_at || "").slice(0, 10));
  const ev = dayNum(l.event_date), toEv = ev == null ? null : ev - today;
  const q = +l.latest_quotation_value || 0;
  const heard = Math.max(lastTalk ?? -1e9, lastReact ?? -1e9);
  const unanswered = follows.filter((d) => d > heard).length;
  const isNew = first != null && today - first <= 7;

  /* Close it? */
  let close = null;
  if (toEv != null && toEv < 0) close = "Wedding date has passed";
  else if (toEv != null && toEv < 14 && !isNew && (lastTalk == null || today - lastTalk > 7)) close = `Wedding in ${toEv} day${toEv === 1 ? "" : "s"}, no recent talk`;
  else if (unanswered >= 3) close = "No reply to 3 messages";

  /* Score */
  let s = 0; const why = [];
  if (met) { s += 4; why.push("Met"); } else if (talked) { s += 3; why.push("Spoke"); }
  if (lastTalk != null) why[why.length - 1] += " " + new Date(lastTalk * 864e5).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  if (st === "Negotiation") { s += 3; why.push("Negotiation"); }
  const top = BUD[l.budget_range];
  if (top && q) {
    if (q <= top) { s += 2; why.push(`${lakh(q)} fits ${BUDL[l.budget_range]}`); }
    else if (q <= top * 1.3) { s += 1; why.push(`${lakh(q)} near ${BUDL[l.budget_range]}`); }
    if (top >= 300000) s += 1;
  } else if (q) why.push(lakh(q));
  if ((+l.download_count || 0) > 0 || (+l.quote_count || 0) >= 2) { s += 2; why.push((+l.download_count || 0) > 0 ? "Downloaded quote" : "Rebuilt quote"); }
  if (toEv != null && toEv >= 0 && toEv < 14) { s += 2; why.push(`Wedding in ${toEv} day${toEv === 1 ? "" : "s"}`); }
  else if (toEv != null && toEv >= 14 && toEv <= 120) { s += 2; why.push("Wedding " + new Date(ev * 864e5).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })); }
  else if (toEv != null && toEv > 120 && toEv <= 180) s += 1;
  if (l.interest === "Hot") { s += 2; why.push("Marked Hot"); } else if (l.interest === "Cold") s -= 2;
  if (unanswered) { s -= unanswered; why.push(`${unanswered} message${unanswered === 1 ? "" : "s"} unanswered`); }

  const anchor = lastTalk ?? first;
  const resting = lastTalk != null && today - lastTalk < CALL_REST_DAYS;
  const inWindow = anchor != null && today - anchor <= CALL_WINDOW_DAYS;
  if (first != null) why.unshift("Enquired " + new Date(first * 864e5).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }));
  /* Only couples who have replied / spoken / met: a lead that never responded stays on WhatsApp follow-ups. */
  const call = talked && !close && s >= CALL_MIN_SCORE && inWindow && !resting;
  return { score: s, why, close, call, resting, lastTalk, value: q };
}

export function callPlan(leads, todayYmd) {
  const call = [], close = [];
  for (const l of leads || []) {
    const r = scoreLead(l, todayYmd);
    if (!r) continue;
    if (r.close) close.push({ lead: l, ...r });
    else if (r.call) call.push({ lead: l, ...r });
  }
  call.sort((a, b) => b.score - a.score || b.value - a.value);
  close.sort((a, b) => String(a.lead.event_date || "").localeCompare(String(b.lead.event_date || "")));
  return { call, close };
}
