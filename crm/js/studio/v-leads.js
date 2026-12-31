import { api, register, setHead, go, act, S, errMsg, route } from "./core.js";
import { leadReminders, remRow, bindRows, isLate } from "./reminders.js";
import { firstName } from "./names.js";
import { callPlan } from "./call-plan.js";
import { formModal } from "./v-book.js";
import { openOnce, $, $$, esc, inr, inrK, fdate, fshort, rel, daysTo, ymd, ic, pill, chip, sparkline, ringSvg, donutSvg, areaChart, tripleRing, heatCal, toast, copyText, overlay, confirmBox, pickOption, readForm, attachDates, ftime, initials, rangeSeg, customLabel, pickCustomRange, inRange, download } from "./ui.js";

const STATUSES = ["New", "Contacted", "Follow-up", "Negotiation", "Booked", "Lost", "Not Interested"];

/* ================= OVERVIEW ================= */
let RANGE = "month";
const MON3 = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const CN = { albums: "Albums", primary_team: "Primary team", secondary_team: "Secondary team", travelling: "Travelling", live: "Live", led_screens: "LED screens", editing: "Editing", other: "Other" };
const PCOL = { New: "#7f9aa8", Contacted: "#b3c4cd", "Follow-up": "#f0c58f", Negotiation: "#e0a96d", Booked: "#efeae2", Lost: "#6b6760", "Not Interested": "#4a4843" };
/* Interest (Hot / Warm / Cold) + "back on the website" flag */
const INTERESTS = ["Hot", "Warm", "Cold"];
const SOURCES = ["Instagram ad", "Instagram (not ad)", "Facebook ad", "Facebook (not ad)", "Google search", "Google ad", "Google Business Profile", "WhatsApp", "Website", "Referral (past couple)", "Vendor / planner", "WedMeGood / WeddingWire", "Other"];
const LOST_REASONS = ["Budget didn't match", "Trust – not sure about us", "Went with a local photographer", "Chose another photographer", "Family didn't agree", "Date not available", "Wedding postponed or cancelled", "No reply after quotation", "Other"];
const tsOf = (t) => Date.parse(String(t || "").replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(t || "")) ? "" : "Z")) || 0;
const isActive = (l) => { if (!l || l.booking_id) return false; const st = l.lead_status || "New"; if (!["Contacted", "Follow-up", "Negotiation", "Lost"].includes(st)) return false; const t = tsOf(l.last_activity_at); if (!t || Date.now() - t > 48 * 36e5) return false; const lc = String(l.last_contacted_date || "").slice(0, 10); return !lc || ymd(new Date(t)) > lc; };
const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - tsOf(t)) / 60000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : `${Math.round(m / 1440)} day ago`; };
const heatTag = (l) => (l.interest ? `<span class="itag h-${esc(l.interest)}" title="${esc(l.interest_note || l.interest)}"><i></i>${esc(l.interest)}</span>` : "");
/* Returning: an older lead has the same phone or email (a past couple, a friend, or the same couple after 90 days). */
const retTag = (l) => (l.returning_of ? `<span class="itag h-ret" title="Same ${l.returning_of.by} as ${esc(l.returning_of.name || "an earlier lead")}">↺ Returning</span>` : "");
const monthYear = (ts) => { const d = new Date(String(ts || "").replace(" ", "T") + "Z"); return isNaN(d) ? "" : d.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" }); };
const activeTag = (l) => (isActive(l) ? `<span class="itag h-act" title="Opened the website after your last contact">${ic("pulse")} Back ${ago(l.last_activity_at)}</span>` : "");
/* "Call today": strong leads to phone, strongest first; plus leads worth closing. Logic in call-plan.js.
   The phone button here only dials; it logs nothing (tap "Spoke on call" on the lead when you actually talk). */
const CALL_SHOW = 5;   /* Call today and Needs attention show 5, then "View all" (Dec 2026) */
/* Follow-ups due today or earlier, from the same lead list the Leads page shows (Dec 2026): the server's short list
   stopped at 8 (oldest first), so today's follow-ups could go missing when older ones were still open. */
function dueFollowups(leads, o) {
  const today = o.today || ymd(new Date());
  if (!leads || !leads.length) return o.followups || [];
  return leads.map((l) => ({ ...l, due_on: String(l.next_follow_up || l.next_contact_date || "").slice(0, 10) }))
    .filter((l) => l.due_on && l.due_on <= today && !l.booking_id && !["Booked", "Lost", "Not Interested"].includes(l.lead_status))
    .sort((a, b) => a.due_on.localeCompare(b.due_on));
}
const attRow = (a) => `<a class="li" href="#${a.h}" style="text-decoration:none"><span class="dot-ic" ${a.bad ? 'style="color:var(--bad);border-color:rgba(229,138,124,.45);background:rgba(229,138,124,.08)"' : ""}>${ic(a.ic)}</span><div class="t"><b>${esc(a.t)}${a.tag ? `<span class="tg-call">${esc(a.tag)}</span>` : ""}</b><span ${a.bad ? 'style="color:var(--bad)"' : ""}>${esc(a.s)}</span></div>${ic("chev")}</a>`;
const callRow = (c, i) => { const l = c.lead, h = "#/leads?from=overview&open=" + encodeURIComponent(l.session_id), p = String(l.main_phone || l.customer_phone || "").replace(/[^\d+]/g, "");
  return `<div class="li cpr"><span class="dot-ic num" title="Rank">${i + 1}</span><a class="t" href="${h}" style="text-decoration:none;color:inherit"><b>${esc(l.customer_name || "Lead")}</b><span class="why">${esc(c.why.join(" · "))}</span></a>${p ? `<a class="btn ghost s ico" href="tel:${esc(p)}" aria-label="Call ${esc(l.customer_name || "")}" title="Call (does not log anything)">${ic("phone")}</a>` : ""}</div>`; };
function callBox(plan) {
  const { call } = plan;   /* "Close these?" was removed from the dashboard (Dec 2026): those leads stay in the Leads list */
  return `<section class="gl pad rv" id="callbox" style="margin-top:18px"><div class="row sp"><h2>Call today</h2><span class="mo">${call.length} strong lead${call.length === 1 ? "" : "s"}</span></div>
  ${call.length ? call.slice(0, CALL_SHOW).map(callRow).join("") + (call.length > CALL_SHOW ? `<div class="cp-more" hidden>${call.slice(CALL_SHOW).map((c, i) => callRow(c, i + CALL_SHOW)).join("")}</div><button type="button" class="btn ghost s" data-cpmore style="margin-top:8px">View all (${call.length})</button>` : "") : `<div class="empty">No strong leads to call today. The rest get the usual WhatsApp follow-ups.</div>`}
</section>`;
}
register("overview", async () => {
  const [o, bk, ws, rm] = await Promise.all([api.get("/overview?range=" + encodeURIComponent(RANGE)), api.get("/bookings"), api.get("/workspace").catch(() => ({ leads: [] })), api.get("/reminders").catch(() => ({ reminders: [] }))]);
  /* Reminders today: open ones due before tonight midnight (India), missed ones first in red */
  const eod = new Date(new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10) + "T23:59:59+05:30");
  const remToday = (rm.reminders || []).filter((r) => r.status === "open" && new Date(r.due) <= eod);
  const plan = callPlan(ws.leads || [], o.today || ymd(new Date())), onCall = new Set(plan.call.map((c) => c.lead.session_id));
  const k = o.kpis, r = o.range, hr = new Date(Date.now() + 330 * 60000).getUTCHours();
  const dAdd = (d, n) => new Date(new Date(d + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
  const ACT = { send_quotation: "Quotation emailed", create_invoice: "Invoice created", send_invoice: "Invoice emailed", record_payment: "Payment recorded", delete_payment: "Payment removed", send_reminder: "Payment reminder sent", send_drive_link: "Drive link sent", bin_client: "Couple moved to recycle bin", bin_invoice: "Invoice moved to recycle bin", restore_bin: "Restored from recycle bin", purge_bin: "Deleted permanently", delete_lead: "Lead deleted", update_lead: "Lead updated", book_client: "Couple booked" };
  const rl = { today: "Today", month: "This month", all: "All time" };
  setHead(fdate(o.today), (hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening") + ", Kartheek",
    `<div class="seg" id="rg">${["today", "month", "all"].map((x) => `<button class="${RANGE === x ? "on" : ""}" data-r="${x}">${rl[x]}</button>`).join("")}<button class="${RANGE.startsWith("c:") ? "on" : ""}" data-r="custom">${esc(customLabel(RANGE))}</button></div><button class="btn ghost s rfb" id="rf" aria-label="Refresh">${ic("pulse")}<span class="rft"> Refresh</span></button>`);
  const tot = o.pipeline.reduce((s, p) => s + p.n, 0) || 0;
  const pl = ["New", "Contacted", "Follow-up", "Negotiation", "Booked", "Lost", "Not Interested"].map((s) => ({ s, n: o.pipeline.find((p) => p.status === s)?.n || 0 }));
  const conv = tot ? Math.round((pl.find((p) => p.s === "Booked").n / tot) * 100) : 0;
  const hotCalls = (o.hot_leads || []).filter((l) => !onCall.has(l.session_id) && !l.booking_id && (l.interest === "Hot" || isActive(l))).sort((a, b) => (isActive(b) - isActive(a)) || ((b.interest === "Hot") - (a.interest === "Hot"))).slice(0, 6);
  const att = [
    ...hotCalls.map((l) => ({ ic: "phone", t: `${isActive(l) ? "Back on website" : "Hot lead"} · ${l.customer_name || "Lead"}`, s: `${l.interest ? l.interest + " · " : ""}${l.lead_status}${isActive(l) ? " · " + ago(l.last_activity_at) : ""}${l.interest_note ? " · " + l.interest_note : ""}`, bad: isActive(l), h: "/leads?from=overview&open=" + encodeURIComponent(l.session_id) })),
    ...o.due_milestones.map((m) => ({ ic: "rupee", t: `${m.client_name} · ${m.label}`, s: `${inr(m.due)} ${m.overdue ? "overdue since " : "due "}${fshort(m.due_date)}`, bad: m.overdue, h: "/bookings/" + m.booking_id })),
    ...dueFollowups(ws.leads, o).map((f) => ({ ic: "phone", t: `Follow up · ${f.customer_name || "Lead"}`, s: `${f.lead_status || "New"} · due ${fshort(f.due_on)}`, tag: onCall.has(f.session_id) ? "In Call today" : "", bad: daysTo(f.due_on) < 0, h: "/leads?from=overview&open=" + encodeURIComponent(f.session_id) })),
    ...o.deliverables_due.map((d) => ({ ic: "cam", t: d.title, s: `${d.booking_title} · due ${fshort(d.due_date)}`, bad: daysTo(d.due_date) < 0, h: "/bookings/" + d.booking_id }))];
  const kp = (l, v, s, fmt = "") => `<div class="gl kpi hv rv"><span class="mo">${l}</span><div class="v" data-count="${v}" ${fmt}>0</div><div class="s">${s}</div></div>`;
  const cm = o.cost_mix.map((c, i) => ({ v: c.total, n: CN[c.component] || c.component })), cmT = cm.reduce((a, c) => a + c.v, 0);
  const out = o.outstanding, outMax = Math.max(...out.map((x) => x.total), 1);
  const evMax = Math.max(...o.events_by_month.map((e) => e.n), 1);
  const live = bk.bookings.filter((b) => b.status !== "cancelled" && b.status !== "completed").sort((a, b) => String(a.next_event || "9999").localeCompare(String(b.next_event || "9999"))).slice(0, 5);
  const maxPl = Math.max(...pl.map((p) => p.n), 1);
  return { html: `
  <section class="gl orbit hero cmdc rv"><div><span class="mo">Command centre</span><h1 style="margin-top:6px">${k.bookings ? `<em>${k.bookings}</em> couple${k.bookings === 1 ? "" : "s"} booked, ${inrK(k.pending)} to collect.` : "Your studio, <em>in focus.</em>"}</h1><p class="mut" style="margin-top:8px">${k.events_30d} shoot${k.events_30d === 1 ? "" : "s"} in 30 days · ${att.length} item${att.length === 1 ? "" : "s"} need${att.length === 1 ? "s" : ""} attention</p>
    <div class="row" style="margin-top:14px"><a class="btn ghost s" href="#/leads">${ic("users")} Open leads</a><a class="btn ghost s" href="#/bookings">${ic("cam")} Booked couples</a><a class="btn ghost s" href="#/deliverables">${ic("book")} Deliverables</a></div></div><div class="hide-s">${tripleRing([{ label: "Collected", pct: k.booked_value ? k.received / k.booked_value * 100 : 0 }, { label: "Delivered", pct: o.dv_stats.total ? o.dv_stats.done / o.dv_stats.total * 100 : 0 }, { label: "Lead → booked", pct: conv }])}</div></section>
  ${remToday.length ? `<section class="gl pad rv" id="rembox" style="margin-top:18px"><div class="row sp"><h2>Reminders today</h2><span class="mo">${remToday.length}${remToday.some(isLate) ? ` · <span style="color:var(--bad)">${remToday.filter(isLate).length} missed</span>` : ""}</span></div>${remToday.map((r) => remRow(r)).join("")}</section>` : ""}
  <section class="gl pad rv" id="attbox" style="margin-top:18px"><div class="row sp"><h2>Needs attention</h2><span class="mo">${att.length} open</span></div>${att.length ? att.slice(0, CALL_SHOW).map(attRow).join("") + (att.length > CALL_SHOW ? `<div class="cp-more" data-attmore-box hidden>${att.slice(CALL_SHOW).map(attRow).join("")}</div><button type="button" class="btn ghost s" data-attmore style="margin-top:8px">View all (${att.length})</button>` : "") : `<div class="empty"><h3>All clear</h3>No overdue payments, follow-ups or deliverables.</div>`}</section>
  ${callBox(plan)}
    <section class="gl pad rv" style="margin-top:18px"><div class="row sp"><h2>Coming up</h2><span class="mo">next shoots</span></div>${o.upcoming.length ? o.upcoming.slice(0, 6).map((e) => `<a class="li" href="#/bookings/${e.booking_id}" style="text-decoration:none"><div class="datebox"><b>${+e.event_date.slice(8, 10)}</b><span>${fshort(e.event_date).split(" ")[1]}</span></div><div class="t"><b>${esc(e.client_name)} · ${esc(e.title)}</b><span>${esc([e.venue, e.city].filter(Boolean).join(", ") || "Venue to be added")}</span></div><span class="cd">${rel(e.event_date)}</span></a>`).join("") : `<div class="empty">No upcoming events.</div>`}</section>
  <div class="split" style="margin-top:18px">
    <section class="gl pad rv"><div class="row sp"><h2>Money to collect</h2><span class="mo">by couple</span></div>${out.length ? `<div class="funnel" style="margin-top:12px">${out.map((x) => `<a href="#/bookings/${x.id}" style="text-decoration:none"><div class="row sp sm" style="margin-bottom:5px"><span>${esc(x.client_name)}</span><b class="amb">${inrK(x.total - x.paid)}</b></div><div class="stk" title="Paid ${inr(x.paid)} of ${inr(x.total)}"><i class="a" data-w="${x.paid / outMax * 100}"></i><i class="b" data-w="${(x.total - x.paid) / outMax * 100}"></i></div></a>`).join("")}<div class="legend"><span><i style="background:#e0a96d"></i>Paid</span><span><i style="background:rgba(224,169,109,.28)"></i>Due</span></div></div>` : `<div class="empty">Nothing outstanding.</div>`}</section>
    <section class="gl pad rv"><div class="row sp"><h2>Upcoming bookings</h2><a class="mo amb" href="#/bookings">View all</a></div>${live.length ? live.map((b) => `<a class="li" href="#/bookings/${b.id}" style="text-decoration:none"><span class="dot-ic">${ic("cam")}</span><div class="t"><b>${esc(b.client_name)}${b.partner_name ? " & " + esc(b.partner_name) : ""}</b><span>${b.next_event ? `${fshort(b.next_event)} · ${rel(b.next_event)}` : "No upcoming event"}</span></div><b class="${b.due ? "amb" : "mut"}" style="white-space:nowrap">${b.due ? inrK(b.due) + " due" : "Paid"}</b></a>`).join("") : `<div class="empty">No active bookings.</div>`}</section>
  </div>
  <div class="sec"><h2>${rl[RANGE] || customLabel(RANGE)}</h2><span class="mo">live from the database</span></div>
  <div class="grid4 st"><div class="gl kpi hv rv"><span class="mo">New leads</span><div class="v" data-count="${r.leads}" data-fmt="n">0</div><div class="s">enquiries received</div>${sparkline(Array.from({ length: 14 }, (_, i) => o.leads_daily.find((x) => x.d === dAdd(o.today, i - 13))?.n || 0))}</div>${kp("Quotations sent", r.quotes_sent, "emailed to clients", 'data-fmt="n"')}${kp("Couples booked", r.booked_n, inr(r.booked_v) + " value", 'data-fmt="n"')}${kp("Money received", r.received, r.invoices_n + " invoice" + (r.invoices_n === 1 ? "" : "s") + " raised", 'data-fmt="k"')}</div>
  <div class="split" style="margin-top:18px">
    <section class="gl pad rv"><div class="row sp"><h2>Lead funnel</h2><a class="mo amb" href="#/pipeline">Board</a></div><div class="row" style="gap:16px;margin:10px 0 6px;flex-wrap:nowrap">${ringSvg(conv, 84, 8)}<div><div class="num" style="font-size:22px">${tot}</div><div class="mo">total leads</div></div></div><div class="funnel">${pl.map((p) => `<div class="r"><span><i class="dotsw" style="background:${PCOL[p.s]}"></i>${p.s}</span><div class="t"><i style="background:${PCOL[p.s]}" data-w="${p.n / maxPl * 100}"></i></div><b class="mo" style="text-align:right">${p.n}</b></div>`).join("")}</div></section>
    <section class="gl pad rv"><div class="row sp"><h2>Shoot calendar</h2><span class="mo">next 12 weeks</span></div><div style="margin-top:12px">${heatCal(o.event_days, o.today)}</div></section>
  </div>
  <div class="sec"><h2>Business health</h2></div>
  <div class="grid4 st">${kp("Total booked", k.booked_value, k.bookings + " booking" + (k.bookings === 1 ? "" : "s"), 'data-fmt="k"')}${kp("Collected", k.received, (k.booked_value ? Math.round(k.received / k.booked_value * 100) : 0) + "% of booked", 'data-fmt="k"')}${kp("Pending", k.pending, "to collect from clients", 'data-fmt="k"')}${kp("Net profit", k.profit, k.margin + "% margin", 'data-fmt="k"')}</div>
  <div class="split" style="margin-top:18px"><section class="gl pad rv"><div class="row sp"><h2>Booked vs received</h2><span class="mo">last 12 months</span></div><div class="chartbox">${areaChart(o.series.map((m) => MON3[+m.month.slice(5) - 1]), o.series.map((m) => m.booked), o.series.map((m) => m.received))}</div></section>
    <section class="gl pad rv"><div class="row sp"><h2>Where the money goes</h2><span class="mo">all bookings</span></div>${cm.length ? `<div class="row" style="flex-wrap:nowrap;gap:18px;margin-top:12px">${donutSvg(cm, inrK(cmT), "total cost")}<div class="stack gap-s" style="flex:1;min-width:0">${cm.map((c, i) => `<div class="row sp sm" style="flex-wrap:nowrap"><span><i class="dotsw sw${i % 8}"></i>${esc(c.n)}</span><b>${Math.round(c.v / cmT * 100)}%</b></div>`).join("")}</div></div>` : `<div class="empty">Add costs on a booking to see the split.</div>`}</section></div>
  <div class="split" style="margin-top:18px">
    <section class="gl pad rv"><div class="row sp"><h2>Shoots ahead</h2><span class="mo">per month</span></div>${o.events_by_month.length ? `<div class="funnel" style="margin-top:12px">${o.events_by_month.map((e) => `<div class="fr"><span class="mo" style="min-width:42px">${MON3[+e.month.slice(5) - 1]} ${e.month.slice(2, 4)}</span><div class="pbar" style="flex:1"><i data-w="${Math.max(8, e.n / evMax * 100)}"></i></div><b class="mo">${e.n}</b></div>`).join("")}</div>` : `<div class="empty">No events scheduled.</div>`}</section>
    <section class="gl pad rv"><div class="row sp"><h2>Recent activity</h2><a class="mo amb" href="#/emails">All</a></div>${o.recent.length ? o.recent.slice(0, 6).map((a) => `<div class="li"><span class="dot-ic">${ic("pulse")}</span><div class="t"><b>${esc(ACT[a.action] || a.action.replace(/_/g, " "))}</b><span>${ftime(a.at)}</span></div></div>`).join("") : `<div class="empty">Nothing yet.</div>`}</section>
  </div>`,
    after(page) {
      /* Dec 2026: a lead tapped on the dashboard opens right here, on top of the dashboard – no jump to the Leads tab (that flicker showed its date filter) */
      page.addEventListener("click", async (e) => { const a = e.target.closest?.('a[href^="#/leads?from=overview&open="]') || e.target.closest?.(".cpr")?.querySelector('a.t');   /* Call today: the whole row opens the lead, not only the name */
        if (!a || e.target.closest("[href^='tel:'], [href*='wa.me']")) return;
        e.preventDefault(); const u = new URLSearchParams(a.getAttribute("href").split("?")[1]); await loadLeads(true, 180000); openLead(u.get("open"), "/overview", u.get("rem") || ""); });   /* uses what the dashboard just loaded: opens at once */
      const rg = $("#rg"); rg.onclick = (e) => { const b = e.target.closest("[data-r]"); if (!b) return; if (b.dataset.r === "custom") { pickCustomRange(RANGE).then((v) => { if (v) { RANGE = v; window.dispatchEvent(new HashChangeEvent("hashchange")); } }); return; } RANGE = b.dataset.r; window.dispatchEvent(new HashChangeEvent("hashchange")); }; $("#rf").onclick = () => { api.clearCache?.(); window.dispatchEvent(new HashChangeEvent("hashchange")); };
      const mb = $("[data-cpmore]", page); if (mb) mb.onclick = () => { const m = $("#callbox .cp-more", page); m.hidden = false; $$(".rv", m).forEach((e) => e.classList.add("shown")); mb.remove(); };
      const ab = $("[data-attmore]", page); if (ab) ab.onclick = () => { $("[data-attmore-box]", page).hidden = false; ab.remove(); };
      const rb = $("#rembox", page); if (rb) bindRows(rb, () => remToday, () => route(true, true)); } };
});
/* Turn a lead into a booking. If the same phone number already has a booking, ask: add to it, replace it, or create a new one. */
async function bookLead(sid) {
  let r = await api.post("/bookings", { session_id: sid });
  if (!r.choice) return r.booking_id;
  const ex = r.existing[0];
  const mode = await pickOption({ title: "This client already has a booking", kicker: "Existing booking found", message: `<b>${esc(ex.title)}</b> (${inr(ex.total)}) is already booked with the same phone number. What should this quotation do?`,
    options: [{ id: "add", label: "Add to the existing booking", hint: "Adds its events and amount on top of the current booking" }, { id: "replace", label: "Replace the existing booking", hint: "Updates the current booking to this quotation; removed events are marked cancelled, nothing is deleted" }, { id: "new", label: "Create a new booking", hint: "A separate booking with its own payments and term sheet" }] });
  if (!mode) return null;
  r = await api.post("/bookings", { session_id: sid, mode, booking_id: ex.id });
  return r.booking_id;
}
export function bookCard(b) {
  const pct = b.agreed_total ? Math.round(b.paid / b.agreed_total * 100) : 0, d = daysTo(b.next_event);
  return `<a class="gl hv bk rv" href="#/bookings/${b.id}" style="text-decoration:none"><div class="top2"><div><span class="mo">${esc(b.event_type || "Wedding")}</span><h3>${esc(b.client_name)}${b.partner_name ? ` <em class="amb">&</em> ${esc(b.partner_name)}` : ""}</h3></div>${pill(b.status)}</div>
  <div class="row sp sm"><span class="mut">${b.next_event ? `${ic("cal")} ${fdate(b.next_event)}` : "No upcoming event"}</span>${b.next_event ? `<span class="cd">${rel(b.next_event)}</span>` : ""}</div>
  <div class="mini"><div><span class="mo">Total</span><b>${inrK(b.agreed_total)}</b></div><div><span class="mo">Paid</span><b>${inrK(b.paid)}</b></div><div><span class="mo">Due</span><b ${b.due ? 'class="amb"' : ""}>${inrK(b.due)}</b></div></div>
  <div><div class="pbar"><i data-w="${pct}"></i></div><div class="row sp mo" style="margin-top:6px"><span>${pct}% collected</span><span>Profit ${inrK(b.profit)} · ${b.margin}%</span></div></div></a>`;
}

/* ================= LEADS ================= */
let L = { q: "", sort: "recent", rows: [], f: {} };
/* Filters: one sheet with groups on the left and options on the right (several can be ticked). Remembered on this device. */
const SORTS = [["recent", "Latest activity"], ["event", "Event date"], ["value", "Quote value"], ["follow", "Follow-up due"]];
try { const sv = JSON.parse(localStorage.getItem("kp_leads_view") || "{}"); if (sv.f) L.f = sv.f; if (sv.sort) L.sort = sv.sort; } catch {}
const saveView = () => { try { localStorage.setItem("kp_leads_view", JSON.stringify({ f: L.f, sort: L.sort })); } catch {} };
const dayDiff = (d) => (d ? daysTo(String(d).slice(0, 10)) : null);
const FGROUPS = [
  { id: "status", label: "Status", opts: STATUSES.map((s) => [s, s]), test: (x, v) => (x.lead_status || "New") === v },
  { id: "interest", label: "Interest", opts: [["Hot", "Hot"], ["Warm", "Warm"], ["Cold", "Cold"], ["none", "Not set"]], test: (x, v) => (v === "none" ? !x.interest : x.interest === v) },
  { id: "chan", label: "Came from", get opts() { return [["website", "Website"], ["instagram", "Instagram"], ["facebook", "Facebook"], ["google", "Google"], ["whatsapp", "WhatsApp"], ["call", "Call"], ["referral", "Referral"]]; }, test: (x, v) => srcOf(x)[0] === v },
  { id: "follow", label: "Follow-up due", opts: [["overdue", "Overdue"], ["today", "Today"], ["week", "Next 7 days"], ["none", "No follow-up set"]],
    test: (x, v) => { if (isClosed(x)) return false; const n = dayDiff(x.next_follow_up); return v === "none" ? n == null : n != null && (v === "overdue" ? n < 0 : v === "today" ? n === 0 : n >= 0 && n <= 7); } },
  { id: "event", label: "Event date", opts: [["month", "This month"], ["3m", "Next 3 months"], ["later", "Later"], ["none", "No date"]],
    test: (x, v) => { const n = dayDiff(x.event_date); if (v === "none") return n == null; if (n == null || n < 0) return false; const ev = String(x.event_date).slice(0, 7), now = ymd(new Date()).slice(0, 7); return v === "month" ? ev === now : v === "3m" ? n <= 92 : n > 92; } },
  { id: "budget", label: "Budget", get opts() { return [...Object.entries(BUDGETS).map(([k, b]) => [k, b.label]), ["none", "Not given"]]; }, test: (x, v) => (v === "none" ? !x.budget_range : x.budget_range === v) },
  { id: "value", label: "Quote value", opts: [["lt1", "Under ₹1L"], ["1to2", "₹1L – ₹2L"], ["gt2", "Above ₹2L"]], test: (x, v) => { const q = +x.latest_quotation_value || 0; return v === "lt1" ? q > 0 && q < 100000 : v === "1to2" ? q >= 100000 && q <= 200000 : q > 200000; } },
  { id: "active", label: "Back on website", opts: [["yes", "Back on website in the last 2 days"]], test: (x) => isActive(x) },
];
const fCount = (f = L.f) => Object.values(f).reduce((n, a) => n + (a || []).length, 0);
const passes = (x, f = L.f, skip) => FGROUPS.every((g) => g.id === skip || !(f[g.id] || []).length || f[g.id].some((v) => g.test(x, v)));
const fbarHtml = () => `<button type="button" class="btn ghost s" data-sort>${ic("sort")} ${SORTS.find((x) => x[0] === L.sort)?.[1] || "Latest activity"}</button><button type="button" class="btn ghost s ${fCount() ? "on" : ""}" data-filters>${ic("filter")} Filters${fCount() ? `<span class="fcnt">${fCount()}</span>` : ""}</button>`;
const achipsHtml = () => { const out = []; for (const g of FGROUPS) for (const v of L.f[g.id] || []) { const o = g.opts.find((x) => x[0] === v); if (o) out.push(`<button type="button" class="chip on" data-rmf="${g.id}|${esc(v)}">${esc(g.id === "active" ? "Back on website" : o[1])} <b aria-hidden="true">✕</b></button>`); }
  return out.length ? out.join("") + `<button type="button" class="chip clr" data-clrf>Clear all</button>` : ""; };
function openFilters(onApply) { if (document.querySelector('[data-okey="filters"]')) return;
  const draft = JSON.parse(JSON.stringify(L.f)); let cur = FGROUPS[0].id;
  const shown = () => L.rows.filter((x) => passes(x, draft)).length;
  const o = overlay({ key: "filters", kicker: "Leads", title: "Filters", wide: true, body: `<div class="fs-b"><div class="fs-l" id="fsl"></div><div class="fs-r" id="fsr"></div></div>`,
    footer: `<button type="button" class="btn ghost" data-fclr>Clear all</button><span style="flex:1"></span><button type="button" class="btn ghost" data-fx>Close</button><button type="button" class="btn ghost" data-fapply></button>` });
  o.box.classList.add("fsheet");
  const draw = () => { const g = FGROUPS.find((x) => x.id === cur);
    $("#fsl", o.box).innerHTML = FGROUPS.map((x) => `<button type="button" class="${x.id === cur ? "on" : ""}" data-fg="${x.id}"><span>${x.label}</span>${(draft[x.id] || []).length ? `<i>${draft[x.id].length}</i>` : ""}</button>`).join("");
    $("#fsr", o.box).innerHTML = g.opts.map(([v, lb]) => { const on = (draft[g.id] || []).includes(v); const n = L.rows.filter((x) => passes(x, draft, g.id) && g.test(x, v)).length;
      return `<button type="button" class="fo" data-fo="${esc(v)}" aria-pressed="${on}"><span class="bx ${on ? "on" : ""}"></span><span class="lb">${esc(lb)}</span><span class="n">${n}</span></button>`; }).join("");
    const n = shown(); $("[data-fapply]", o.box).textContent = `Show ${n} lead${n === 1 ? "" : "s"}`; };
  draw();
  o.box.addEventListener("click", (e) => {
    const gb = e.target.closest("[data-fg]"); if (gb) { cur = gb.dataset.fg; return draw(); }
    const ob = e.target.closest("[data-fo]"); if (ob) { const a = (draft[cur] = draft[cur] || []), v = ob.dataset.fo, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); if (!a.length) delete draft[cur]; return draw(); }
    if (e.target.closest("[data-fclr]")) { for (const k of Object.keys(draft)) delete draft[k]; return draw(); }
    if (e.target.closest("[data-fx]")) return o.close();
    if (e.target.closest("[data-fapply]")) { L.f = draft; saveView(); o.close(); onApply(); }
  });
}
/* Filter chips with their counts (New 2, Contacted 4… / Hot, Warm…), built from the current rows so they can be redrawn after any change. */
/* Redraw the table AND the counts, so a WhatsApp / Call / status change shows at once, without refreshing the page. */
function redrawLeads() { const lt = $("#lt"); if (!lt) return; lt.innerHTML = leadTable(); const fb = $("#lfb"), ac = $("#lac"); if (fb) fb.innerHTML = fbarHtml(); if (ac) ac.innerHTML = achipsHtml(); }
const loadLeads = async (every = false, maxAge) => { const w = await api.get("/workspace", maxAge); L.rows = (w.leads || []).filter((x) => every || inRange("leads", x.last_activity_at || x.first_seen_at)); L.quotes = w.quotes || []; L.revisions = w.revisions || []; };
register("leads", async ({ q }) => {
  if (S.fromId && S.fromId !== "leads") L.q = "";   /* search clears after visiting another tab (Dec 2026) */
  setHead("Enquiries", "Leads", rangeSeg("leads") + `<button type="button" class="btn ghost s lh-act" data-lnew>${ic("plus")} New enquiry</button><button type="button" class="btn ghost s lh-act" data-lexp title="Download every lead as a file that opens in Google Sheets or Excel">${ic("down")} Export</button>`);
  await loadLeads();
  return { html: `<div class="lacts rv"><button type="button" class="btn ghost" data-lnew>${ic("plus")} New enquiry</button><button type="button" class="btn ghost" data-lexp>${ic("down")} Export</button></div><div class="bar rv"><div class="sfield grow">${ic("search")}<input class="in" id="lq" placeholder="Search name, phone, email, location…" value="${esc(L.q)}"></div><div class="fbar" id="lfb">${fbarHtml()}</div></div>
  <div class="achips rv" id="lac">${achipsHtml()}</div><div id="lt"></div>`,
    after(page) { S.live = async () => { if ($("#lt tr.open")) return; const before = JSON.stringify([L.rows, L.quotes]); await loadLeads(); if (JSON.stringify([L.rows, L.quotes]) !== before) redrawLeads(); };   /* redraw only when something actually changed */   /* the auto-refresh updates the rows in place: search text, filters and scroll stay as they are */
      $$("[data-lexp]").forEach((ex) => (ex.onclick = () => exportLeads(ex))); const draw = () => redrawLeads(); draw();
      $("#lq", page).oninput = (e) => { L.q = e.target.value; draw(); }; 
      $("#lfb", page).onclick = async (e) => {
        if (e.target.closest("[data-filters]")) return openFilters(draw);
        if (e.target.closest("[data-sort]")) { const pick = await pickOption({ title: "Sort leads", kicker: "Sort by", options: SORTS.map(([id, label]) => ({ id, label: (id === L.sort ? "✓ " : "") + label })) }); if (pick) { L.sort = pick; saveView(); draw(); } } };
      $("#lac", page).onclick = (e) => { const rm = e.target.closest("[data-rmf]"); if (rm) { const [g, v] = rm.dataset.rmf.split("|"); L.f[g] = (L.f[g] || []).filter((x) => x !== v); if (!L.f[g].length) delete L.f[g]; saveView(); return draw(); }
        if (e.target.closest("[data-clrf]")) { L.f = {}; saveView(); draw(); } };
      $$("[data-lnew]").forEach((b) => (b.onclick = () => newEnquiry()));
      $("#lt", page).onclick = async (e) => { const wb = e.target.closest("[data-wa]"); if (wb) { e.stopPropagation(); const l = L.rows.find((x) => x.session_id === wb.dataset.wa); if (l) quickWhatsApp(l); return; } const cl = e.target.closest("[data-call]"); if (cl) { e.stopPropagation(); return; }   /* only opens the dialer: nothing is logged (tap Spoke on call after a real talk) */ const mb = e.target.closest("[data-more]"); if (mb) { e.stopPropagation(); slideDetails(mb.closest("tr"), mb); return; } const cb = e.target.closest("[data-copy]"); if (cb) { e.stopPropagation(); copyText(cb.dataset.copy); return; } const d = e.target.closest("[data-del]"); if (d) { e.stopPropagation(); const l = L.rows.find((x) => x.session_id === d.dataset.del); if (l && await deleteLead(l)) draw(); return; } const r = e.target.closest("[data-sid]"); if (r) openLead(r.dataset.sid); };
      if (q.get("open")) { const sid = q.get("open"), back = q.get("from") === "overview" ? "/overview" : "", rem = q.get("rem") || ""; history.replaceState(null, "", "#/leads"); openLead(sid, back, rem); } } };   /* open it once, then drop ?open= so a refresh (or the auto-refresh) never re-opens it */
});
const isClosed = (x) => ["Booked", "Lost", "Not Interested"].includes(x.lead_status);
function leadTable() {
  const t = L.q.trim().toLowerCase();
  let r = L.rows.filter((x) => passes(x));
  /* search by name, place, or any number / email of the lead (main, original and the ones under Contacts); numbers match with or without spaces or +91 */
  const tDigits = t.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (t) r = r.filter((x) => { const hay = [x.customer_name, x.customer_phone, x.customer_email, x.main_phone, x.main_email, x.event_location, x.contact_search].join(" ").toLowerCase();
    return hay.includes(t) || (tDigits.length >= 4 && hay.replace(/(\d)[\s-]+(?=\d)/g, "$1").includes(tDigits)); });
  const key = { recent: (x) => -(Date.parse((x.last_activity_at || "").replace(" ", "T")) || 0), event: (x) => x.event_date || "9999", value: (x) => -(x.latest_quotation_value || 0), follow: (x) => x.next_follow_up || x.next_contact_date || "9999" }[L.sort];
  r = [...r].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0));
  if (!r.length) return `<div class="gl empty"><h3>No leads here</h3>Try another filter or search.</div>`;
  const ids = (x) => { try { return JSON.parse(x.quote_ids_json || "[]").join(", "); } catch { return ""; } };
  const COLS = [["Customer Name", (x) => `<b class="nm">${esc(x.customer_name || "Unnamed")}</b>${chTag(x)}${activeTag(x)}${retTag(x)}`, ""], ["Session ID", (x) => `<span class="cp"><span class="mo" style="letter-spacing:.04em">${esc(x.session_id)}</span><button type="button" class="cpb" data-copy="${esc(x.session_id)}" aria-label="Copy session ID" title="Copy">${ic("copy")}</button></span>`, "hide-m"], ["Lead Status", (x) => pill(x.lead_status || "New"), ""], ["Interest", (x) => heatTag(x) || "—", ""], ["Phone", (x) => esc(x.main_phone || x.customer_phone || "—"), ""], ["Email", (x) => esc(x.customer_email || "—"), "hide-m"], ["Location", (x) => esc(x.event_location || "—"), "hide-m"],
    ["Event Date", (x) => fdate(x.event_date), ""], ["Latest Quotation Value", (x) => x.latest_quotation_value ? inr(x.latest_quotation_value) : "—", "", 1], ["Budget", budgetTag, ""], ["Latest Quotation Status", (x) => x.latest_quotation_status ? pill(x.latest_quotation_status) : "—", "hide-m"],
    ["Quotation Created", (x) => ftime(x.first_seen_at), "hide-m"], ["Last Activity", (x) => ftime(x.last_activity_at), "hide-m"], ["Quotation Count", (x) => x.quote_count || 0, "hide-m", 1], ["Build Count", (x) => x.build_count || 0, "hide-m", 1], ["Download / Submit Count", (x) => x.download_count || 0, "hide-m", 1], ["Inactivity Count", (x) => x.inactivity_count || 0, "hide-m", 1], ["Version Count", (x) => x.version_count || 0, "hide-m", 1],
    ["Quotation IDs", (x) => ids(x) ? `<span class="cp"><span class="mo" style="letter-spacing:.02em">${esc(ids(x))}</span><button type="button" class="cpb" data-copy="${esc(ids(x))}" aria-label="Copy quotation IDs" title="Copy">${ic("copy")}</button></span>` : "—", "hide-m"], ["Next Follow-up", (x) => isClosed(x) ? "—" : `<span ${x.next_follow_up && daysTo(x.next_follow_up) < 0 ? 'style="color:var(--bad)"' : ""}>${fdate(x.next_follow_up)}</span>`, ""], ["Next Contact Date", (x) => isClosed(x) ? "—" : fdate(x.next_contact_date), "hide-m"], ["Last Contacted Date", (x) => fdate(x.last_contacted_date), "hide-m"], ["Follow-up Count", (x) => x.follow_up_count || 0, "hide-m", 1],
    ["Follow-up Notes", (x) => esc(x.follow_up_notes || "—"), "hide-m"], ["Booking Value", (x) => x.booking_value ? inr(x.booking_value) : "—", "hide-m", 1], ["Lost Reason", (x) => esc(x.lost_reason || "—"), "hide-m"], ["Source", (x) => esc(x.lead_source || "—"), "hide-m"], ["Comments", (x) => esc(x.latest_comments || "—"), "hide-m"]];
  return `<div class="gl tw"><table class="tbl"><thead><tr>${COLS.map((c) => `<th class="${c[3] ? "n" : ""}">${c[0]}</th>`).join("")}<th></th></tr></thead><tbody>
  ${r.map((x) => `<tr class="r" data-sid="${esc(x.session_id)}">${COLS.map((c) => `<td class="${c[3] ? "n" : ""} ${c[2]}" data-l="${c[0]}">${c[1](x)}</td>`).join("")}<td class="rowact">${ph(x) ? `<button type="button" class="btn ghost s ico" data-wa="${esc(x.session_id)}" aria-label="WhatsApp" title="WhatsApp with a ready message (logs the contact)">${ic("wa")}</button><a class="btn ghost s ico" data-call="${esc(x.session_id)}" href="tel:${esc(ph(x))}" aria-label="Call" title="Call">${ic("phone")}</a>` : ""}<button type="button" class="btn ghost s more-m" data-more>All details</button><button class="btn danger s ico" data-del="${esc(x.session_id)}" aria-label="Delete lead" title="Move to recycle bin">${ic("trash")}</button></td></tr>`).join("")}</tbody></table></div><div class="cnt">${r.length} of ${L.rows.length} leads</div>`;
}

/* ================= QUICK CONTACT =================
   One tap: WhatsApp (with a ready message) or Call, and the CRM logs it by itself:
   last contacted = today, follow-ups +1, next follow-up set, status New -> Contacted -> Follow-up,
   and a dated line in the notes. Nothing is ever sent automatically: WhatsApp opens with the
   text filled in and Kartheek presses Send himself. */
/* What the couple is planning, in plain words, from their latest website quotation:
   wedding first, then engagement, reception, any other event, pre-wedding shoot last. */
function occasion(l) {
  const qs = (L.quotes || []).filter((q) => q.session_id === l.session_id).sort((a, b) => String(b.updated_at || b.created_at || "").localeCompare(String(a.updated_at || a.created_at || "")));
  let names = []; try { names = (JSON.parse(qs[0]?.quote_json || "{}").lines || []).map((x) => String(x.name || "").trim()).filter((n) => n && !/album/i.test(n)); } catch {}
  const has = (re) => names.find((n) => re.test(n));
  const ev = has(/^wedding$/i) ? "wedding" : has(/engagement/i) ? "engagement" : has(/reception/i) ? "reception" : names.find((n) => !/pre-?wedding/i.test(n)) || (has(/pre-?wedding/i) ? "pre-wedding shoot" : "wedding");
  const where = l.event_location ? ` in ${l.event_location}` : "", when = l.event_date && ev !== "pre-wedding shoot" ? ` on ${fshort(l.event_date)}` : "";
  return { ev, full: `your ${ev}${where}${when}` };
}
/* Planned budget the couple chose on the website (the form asks only when the quote is 1 lakh or more).
   fits = the quote is within their range, close = up to 30% above the top of it, far = more than that. */
const BUDGETS = { "1-1.5": { label: "₹1–1.5L", top: 150000 }, "1.5-2": { label: "₹1.5–2L", top: 200000 }, "2-2.5": { label: "₹2–2.5L", top: 250000 }, "2.5-3": { label: "₹2.5–3L", top: 300000 },
  "3+": { label: "Above ₹3L", top: Infinity }, undecided: { label: "Not decided", top: null } };
function budgetFit(l) {
  const b = BUDGETS[l.budget_range], q = +l.latest_quotation_value || 0;
  if (!b || b.top == null || !q) return null;
  return q <= b.top ? "fits" : q <= b.top * 1.3 ? "close" : "far";
}
const budgetTag = (l) => { const b = BUDGETS[l.budget_range]; if (!b) return "—"; const f = budgetFit(l);
  const c = f === "fits" ? "var(--ok)" : f === "close" ? "var(--amber)" : f === "far" ? "var(--bad)" : ""; return `<span${c ? ` style="color:${c}"` : ""}>${b.label}</span>`; };
/* stage: the lead status this message moves the lead to (never moves Booked / Lost / Not Interested,
   and never moves a lead backwards). days: next reminder; null = no more reminders. */
const QT = [
  { id: "first", label: "Quote received", hint: "First message after they build a quote · status Contacted", days: 2, stage: "Contacted",
    text: (l) => { const f = budgetFit(l), b = BUDGETS[l.budget_range];
      const mid = f === "fits" ? "Your quotation fits within the range you mentioned. Would you be free for a quick call today or tomorrow? I can walk you through the coverage, and we can block your date once you're happy with everything."
        : f === "close" ? `I noticed you're planning around ${b.label}. I can adjust the coverage to bring it close to that while keeping all the important moments. Would you be free for a quick call today or tomorrow so I can walk you through it?`
        : f === "far" ? `I noticed you're planning around ${b.label}. Covering all the events within that would be difficult, but I can suggest which ones to focus on so the most important moments are covered beautifully. Would you be free for a quick call today or tomorrow so I can walk you through it?`
        : `Would you be free for a quick call today or tomorrow? I can walk you through the coverage and help customise the package to suit what you have in mind.${(+l.latest_quotation_value || 0) >= 150000 ? " Whether you'd like to go ahead with everything as it is or keep a few functions simpler, I'm happy to help either way." : ""}`;
      return `Hi ${fname(l)},\n\nThis is Kartheek from Kartheek Photography. I went through the quotation you created for ${occasion(l).full}. Thank you for considering us!\n\n${mid}\n\nWarm regards,\nKartheek`; } },
  /* The couple came back and built the quote again: a warm thank-you, and the follow-ups start again from 1. */
  { id: "again", label: "Quote built again", hint: "They came back and built the quote again · follow-ups start again from 1", days: 2, stage: "Contacted", reset: true,
    text: (l) => `Hi ${fname(l)} 😊\n\nThank you for taking another look at your quotation. It truly means a lot that you're still considering us for your ${occasion(l).ev}!\n\nI know choosing your photographer is a big decision, and I'm happy to help in any way I can. On a quick call, I can walk you through the coverage, share a few of our recent weddings, and shape the package around what you have in mind.\n\nWhenever it suits you, today or tomorrow, just let me know a good time to call.\n\nWarm regards,\nKartheek\nKartheek Photography` },
  { id: "f1", label: "Follow-up 1", hint: "No reply yet · status Follow-up", days: 2, stage: "Follow-up",
    text: (l) => `Hi ${fname(l)} 😊\n\nJust checking if you got a chance to go through the quotation. ${["close", "far"].includes(budgetFit(l)) ? "If the overall amount is more than you planned, just let me know and I'll suggest options within your budget. Happy to help with any questions too." : "If you have any questions or would like to change anything, I'm happy to help."}\n\nLooking forward to hearing from you!` },
  { id: "f2", label: "Follow-up 2", hint: "Still deciding · status Follow-up", days: 2, stage: "Follow-up",
    text: (l) => `Hi ${fname(l)},\n\nJust wanted to reconnect regarding your ${occasion(l).ev} photography. I completely understand that choosing the right team takes time, and families usually like to discuss it together.\n\nIf you're still exploring options, I'd be happy to suggest changes to the package or answer any questions. Feel free to reach out whenever you're ready 😊` },
  { id: "f3", label: "Follow-up 3 (final)", hint: "Last message", days: null, stage: "Follow-up",
    text: (l) => `Hi ${fname(l)} 😊\n\nI don't want to keep disturbing you, so I'll leave it here for now. If you're still considering us, I'd be happy to connect whenever the time is right.\n\nThank you for considering Kartheek Photography. Wishing you both ${["wedding", "engagement", "reception"].includes(occasion(l).ev) ? "a beautiful " + occasion(l).ev : "beautiful celebrations"}!` },
  /* Ready to book: asks for the advance (from your negotiated quotation's Advance stage, else 10% of their latest website quote), with your payment details. */
  { id: "advance", label: "Confirm your date (advance)", hint: "When they're ready to book · asks for the advance with your payment details · status Negotiation", days: 2, stage: "Negotiation",
    text: (l) => { const a = advInfo(l), ev = occasion(l), when = l.event_date && ev.ev !== "pre-wedding shoot" ? ` on ${fdate(l.event_date)}` : "";
      return `Hi ${fname(l)} 😊\n\nThank you so much for choosing Kartheek Photography! We'd love to capture your ${ev.ev}${when}.\n\nTo block your date and confirm the booking, an advance of *${inr(a.adv)}* is all it takes${a.total ? ` (out of the total ${inr(a.total)})` : ""}. The rest follows the payment schedule, which I'll share with you.${a.pay ? "\n\n" + a.pay : ""}\n\nOnce it's done, just share the screenshot here and I'll confirm your booking right away. We're so excited to be a part of your celebrations!\n\nWarm regards,\nKartheek\nKartheek Photography` } },
  /* Only for couples you met in person: a thank-you the same day, and a check-in 3 days after the meeting. */
  { id: "met", label: "Nice meeting you", hint: "Same day, after you meet them · status Negotiation", days: 3, stage: "Negotiation", only: (l) => isMet(l),
    text: (l) => `Hi ${fname(l)} 😊\n\nIt was nice meeting you today! Thank you for taking the time to talk with us about your ${occasion(l).ev}.\n\nIf you have any questions or would like to discuss anything further, just message me here. I'm happy to help.\n\nWarm regards,\nKartheek\nKartheek Photography` },
  { id: "metf", label: "Follow-up after meeting", hint: "3 days after the meeting · a gentle check-in", days: 2, stage: "Negotiation", only: (l) => isMet(l),
    text: (l) => `Hi ${fname(l)} 😊\n\nHope you're doing well! Just checking in after our meeting.\n\nIf there's anything you'd like to discuss or any details you need from our side, feel free to let me know. Happy to help whenever you're ready.\n\nWarm regards,\nKartheek\nKartheek Photography` },
  { id: "call", label: "After a call", hint: "Thank them after you speak · status Negotiation", days: 2, stage: "Negotiation",
    text: (l) => `Hi ${fname(l)},\n\nIt was nice speaking with you, and thank you for sharing your plans with me. I hope I was able to answer your questions.\n\nIf anything else comes to mind, feel free to message me here anytime. We'd love to be a part of your celebrations!` },
  { id: "blank", label: "Just open the chat", hint: "Opens with “Hi name,” so you can type your own · nothing in the CRM changes", days: null, stage: null, text: (l) => `Hi ${fname(l)},`, noLog: true }];
/* Advance for "Confirm your date": filled in from the CRM when the WhatsApp list opens (see loadAdv). */
const ADV = {};
function advInfo(l) { const a = ADV[l.session_id]; if (a) return a; const total = +l.latest_quotation_value || 0; return { total, adv: Math.round(total * 0.1), pay: "" }; }
async function loadAdv(l) {
  let total = +l.latest_quotation_value || 0, adv = Math.round(total * 0.1), pay = "";
  try { const { quotes } = await api.get("/quotes?session_id=" + encodeURIComponent(l.session_id));
    const latest = [...(quotes || [])].sort((a, b) => (b.version || 0) - (a.version || 0))[0];
    if (latest) { const { quote: q } = await api.get("/quotes/" + latest.id); total = q.total; const st = (q.schedule || []).find((x) => /advance/i.test(x.label)) || (q.schedule || [])[0]; adv = st ? st.amount : Math.round(total * 0.1); } } catch {}
  try { const { settings: s } = await api.get("/settings"); const o = [], pp = String(s.phonepe || "").replace(/\D/g, "");
    if (s.upi_id) o.push("UPI: " + s.upi_id); if (pp.length === 10) o.push(`PhonePe / GPay: ${pp.slice(0, 5)} ${pp.slice(5)}`); if (s.bank_details) o.push("Bank transfer:\n" + s.bank_details); /* the advance message asks for the screenshot itself, so the Settings note is not repeated here */
    pay = o.length ? "*Payment details*\n" + o.join("\n") : ""; } catch {}
  return (ADV[l.session_id] = { total, adv, pay });
}
/* A couple you met in person: added as "Met in person", or a meeting was logged on the lead. */
/* Follow-up notes hold two kinds of lines in one field: dated lines the CRM adds ("21 Dec: WhatsApp – …")
   and your own notes. The popup shows them apart: Activity (read-only) and My notes (editable). */
const ACT_RE = /^\d{1,2} [A-Z][a-z]{2}( \d{4})?: /;
const splitNotes = (t) => { const ls = String(t || "").split("\n"); return { act: ls.filter((x) => ACT_RE.test(x)), mine: ls.filter((x) => !ACT_RE.test(x)).join("\n").trim() }; };
const joinNotes = (act, mine) => [...act, ...(String(mine || "").trim() ? [String(mine).trim()] : [])].join("\n").slice(0, 4000);
const actHtml = (l, all) => { const a = splitNotes(l.follow_up_notes).act; if (!a.length) return `<div class="mut sm" style="padding:10px 0">Nothing yet.</div>`;
  const rows = (all ? a : a.slice(0, 3)).map((x) => { const i = x.indexOf(": "); return `<div class="actr"><span class="actd">${esc(x.slice(0, i))}</span><span>${esc(x.slice(i + 2))}</span></div>`; }).join("");
  return rows + (a.length > 3 ? `<button type="button" class="actmore" data-actall="${all ? 0 : 1}">${all ? "Show less ‹" : `Show all ${a.length} ›`}</button>` : ""); };
const isMet = (l) => l.channel === "inperson" || /Met in person/.test(String(l.follow_up_notes || ""));
/* Greet whoever the messages go to: when you made another contact the main number (e.g. the groom or a parent)
   and gave that contact a name, messages use that name exactly as typed (e.g. "Rama Krishna"); otherwise the couple's name from the enquiry. */
function fname(l) { const m = String(l.main_name || "").trim().replace(/\s+/g, " "); return m || firstName(l.customer_name); }   /* an added contact is greeted exactly as you typed the name */
/* The main number / email (the one WhatsApp, calls, quotes and invoices use): the couple's own unless you made another one main. */
const ph = (l) => l.main_phone || l.customer_phone || "";
const em = (l) => l.main_email || l.customer_email || "";
const CH = { website: "Website", instagram: "Instagram", whatsapp: "WhatsApp", call: "Call", referral: "Referral", inperson: "Met in person" };
/* Website leads: the tag shows where they came from (filled automatically from the visit, or set by hand in Source). */
const SRC_TAG = { "Instagram ad": ["instagram", "Insta ad"], "Instagram (not ad)": ["instagram", "Instagram"], "Facebook ad": ["facebook", "FB ad"], "Facebook (not ad)": ["facebook", "Facebook"],
  "Google search": ["google", "Google"], "Google ad": ["google", "Google ad"], "Google Business Profile": ["google", "Google profile"], "WhatsApp": ["whatsapp", "WhatsApp"],
  "Referral (past couple)": ["referral", "Referral"], "Vendor / planner": ["referral", "Vendor"], "WedMeGood / WeddingWire": ["website", "WedMeGood"] };
const srcOf = (x) => (x.channel && x.channel !== "website" ? [x.channel, CH[x.channel] || x.channel] : SRC_TAG[x.lead_source] || ["website", "Website"]);
/* Leads you added yourself (New enquiry): where they came from can be changed by tapping the tag. */
const manualLead = (x) => String(x.session_id || "").startsWith("m-") && x.channel && x.channel !== "website";
const chTag = (x) => { const [k, t] = srcOf(x); return `<span class="srctag ch-${esc(k)}">${esc(t)}</span>`; };
/* WhatsApp number: Indian → 91 + 10 digits; a number saved with another country code (+1…) is used as it is (Dec 2026). */
export const waDigits = (p) => { const s = String(p || "").trim(), d = s.replace(/\D/g, ""); return s.startsWith("+") && !d.startsWith("91") ? d : "91" + d.slice(-10); };
function waLink(l, text, num) { return `https://wa.me/${waDigits(num || ph(l))}${text ? "?text=" + encodeURIComponent(text) : ""}`; }
const fmtPh = (v) => { const s = String(v || "").trim(); if (s.startsWith("+") && !s.startsWith("+91")) return s; const d = s.replace(/\D/g, "").slice(-10); return d.length === 10 ? d.slice(0, 5) + " " + d.slice(5) : s; };
const who = (c) => c.name || (c.who === "couple" ? "Couple" : "Family");
/* Retry any contact log that did not reach the server (the phone left the app for WhatsApp before it finished). */
async function flushPending() {
  let sent = 0;
  try { for (const k of Object.keys(localStorage)) { if (!k.startsWith("kp_pending_")) continue; const body = JSON.parse(localStorage.getItem(k) || "null"); if (!body) { localStorage.removeItem(k); continue; } await api.patch("/leads/" + encodeURIComponent(k.slice(11)), body); localStorage.removeItem(k); sent++; } } catch {}
  /* show the saved update straight away when you come back from WhatsApp, instead of waiting for the next background refresh */
  if (sent && $("#lt") && !document.querySelector(".drawer, .modal")) { try { await loadLeads(); redrawLeads(); } catch {} }
}
flushPending(); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") flushPending(); });
async function logContact(l, via, label, days, stage, reset) {
  const today = ymd(new Date()), next = days == null ? null : ymd(new Date(Date.now() + days * 864e5));
  const st = l.lead_status || "New";
  const ORDER = ["New", "Contacted", "Follow-up", "Negotiation"]; const want = stage === undefined ? (st === "New" ? "Contacted" : st) : stage;
  /* Follow-up messages always show the lead as "Follow-up" (even after a call, because the couple has gone quiet);
     other messages only move a lead forward. Booked / Lost / Not Interested are never touched. */
  const lead_status = !want || !ORDER.includes(st) ? st : want === "Follow-up" && /^Follow-up \d/.test(label) ? want : ORDER.indexOf(want) > ORDER.indexOf(st) ? want : st;
  const line = `${fshort(today)}: ${via} – ${label}`;
  const closed = ["Booked", "Lost", "Not Interested"].includes(st);
  /* Tapping the same message again on the same day doesn't add another line: the old line is removed,
     the new one goes on top (so it stays the latest), and a follow-up isn't counted twice. */
  const old = String(l.follow_up_notes || "").split("\n"), again = old.includes(line), rest = old.filter((x) => x !== line).join("\n");
  const patch = { last_contacted_date: today, follow_up_count: reset ? 0 : (+l.follow_up_count || 0) + (/^Follow-up (\d|after meeting)/.test(label) && !again ? 1 : 0),   /* only the follow-up messages count as follow-ups; "Quote built again" starts them again from 1 */ next_follow_up: closed ? null : next, follow_up_notes: (line + (rest ? "\n" + rest : "")).slice(0, 4000), ...(lead_status !== st ? { lead_status } : {}) };
  const pk = "kp_pending_" + l.session_id; try { localStorage.setItem(pk, JSON.stringify(patch)); } catch {}   /* if the phone switches to WhatsApp before the save lands, it is retried next time the app is open */
  /* Dec 2026: the lead changes at once (status, next message, filters), not when the save lands: on a phone the save
     often finishes only after you come back from WhatsApp, and tapping the lead in between suggested the same message again.
     If the save is still waiting, it is kept and retried (see flushPending); if the server says no, the lead goes back. */
  const before = Object.fromEntries(Object.keys(patch).map((k) => [k, l[k]])); Object.assign(l, patch); redrawLeads();
  try { await api.patch("/leads/" + encodeURIComponent(l.session_id), patch); try { localStorage.removeItem(pk); } catch {} Object.assign(l, patch); redrawLeads(); toast(`Logged ${via === "Note" ? label.toLowerCase() : via.toLowerCase()} · ${next ? "next follow-up " + fshort(next) : "no more follow-ups planned"}`); return true; }
  catch (e) { if (e && e.status >= 400 && e.status < 500) { Object.assign(l, before); redrawLeads(); try { localStorage.removeItem(pk); } catch {} } toast("Opened, but could not log it: " + e.message, true); return false; }
}
/* The message that comes next for this couple, from the newest action the CRM logged in the notes:
   a WhatsApp template moves the sequence on, a call suggests "After a call", and "Spoke / replied"
   just pushes the reminder out; when it comes due, the next follow-up in the sequence is suggested. */
function nextMsg(l) {
  const st = l.lead_status || "New", lines = String(l.follow_up_notes || "").split("\n").filter(Boolean);
  /* The status the newest logged action leaves a lead in. If the status was changed by hand since (it no longer matches), suggest from the status instead. */
  const stageOf = (line) => /Spoke \/ replied|Spoke on call|After a call|Confirm your date|Met in person|Nice meeting you|Follow-up after meeting/.test(line) ? "Negotiation" : /Follow-up \d/.test(line) ? "Follow-up" : /Quote received|Call – Called|Open chat only/.test(line) ? "Contacted" : null;
  const last = lines.length ? stageOf(lines[0]) : null;
  if (!lines.length || (last && last !== st)) {
    if (st === "New") return "first";
    if (st === "Contacted") return "f1";
    if (st === "Follow-up") { const n = +l.follow_up_count || 0; return n <= 0 ? "f1" : n === 1 ? "f2" : "f3"; }
    if (st === "Negotiation") return "call";
    return null;
  }
  let spoke = false;
  /* A couple you met: until "Follow-up after meeting" has gone out since the newest meeting, that is the next follow-up (not Follow-up 1). */
  const metAt = lines.findIndex((x) => /: Met in person/.test(x)), afterMeetSent = metAt >= 0 && lines.slice(0, metAt).some((x) => /WhatsApp – Follow-up after meeting/.test(x));
  const afterMeet = (id) => metAt >= 0 && !afterMeetSent && id === "f1" ? "metf" : id;
  for (const [i, line] of lines.entries()) {
    if (/Spoke \/ replied|Spoke on call/.test(line)) { spoke = true; continue; }   // a chat or call only delays the sequence, it never resets it
    if (/Call – Called/.test(line)) return "call";
    /* built again: "Quote built again" only once you had already sent them a message; before that, "Quote received" is still the first one (Dec 2026) */
    if (/Built again from another browser/.test(line)) { if (!lines.slice(i + 1).some((x) => /WhatsApp – /.test(x))) continue; return spoke ? "call" : "again"; }
    if (/: Met in person/.test(line)) return "met";   // met them: the thank-you comes first   // came back and built the quote again, not contacted since
    const m = line.match(/WhatsApp – (Quote received|Quote built again|Confirm your date \(advance\)|Nice meeting you|Follow-up after meeting|Follow-up 1|Follow-up 2|Follow-up 3 \(final\)|After a call)/);
    if (m && spoke && m[1] === "Follow-up 3 (final)") return "call";   /* Dec 2026: follow-ups were done, then you spoke: thank them ("After a call"), then Follow-up 1, 2, 3 start again */
    if (m) return afterMeet({ "Quote received": "f1", "Quote built again": "f1", "Confirm your date (advance)": "f1", "Nice meeting you": "metf", "Follow-up after meeting": "f2", "Follow-up 1": "f2", "Follow-up 2": "f3", "After a call": "f1" }[m[1]] || null);   /* after meeting counts as follow-up 1, so Follow-up 2 comes next */
  }
  return "first";
}
/* Spoke on call: you actually talked on the phone (older notes say "Spoke / replied"). Moves the lead to
   Negotiation, records today as last contacted and pushes the next reminder 3 days out,
   so no follow-up message is suggested while the conversation is going on. */
/* Follow-ups finished: the newest sequence message sent is Follow-up 3 (final). A call after that starts them again, so the count goes back to 0. */
const seqDone = (l) => { const m = String(l.follow_up_notes || "").split("\n").map((x) => x.match(/WhatsApp – (Quote received|Quote built again|Confirm your date \(advance\)|Nice meeting you|Follow-up after meeting|Follow-up 3 \(final\)|Follow-up \d|After a call)/)).find(Boolean); return !!m && m[1] === "Follow-up 3 (final)"; };
/* From the dashboard only the follow-up messages are highlighted (never "After a call" or the meeting messages, you may skip those).
   Picked by the newest FOLLOW-UP sent; other messages in between (Quote received, After a call, Nice meeting you…) never move it back
   (Dec 2026: a "Quote received" sent after Follow-up 1 brought Follow-up 1 back):
   Follow-up 1 → 2, Follow-up 2 → 3, Follow-up after meeting → 2, Follow-up 3 → none, unless you spoke or met them after it → Follow-up 1 again.
   They built the quote again ("Quote built again" sent) or you met them, before any follow-up since → Follow-up 1. No follow-up yet → Follow-up 1. */
function nextFollowup(l) {
  let talked = false;
  for (const line of String(l.follow_up_notes || "").split("\n")) {
    if (/: Met in person/.test(line)) return "f1";   // a meeting starts the follow-ups again
    if (/Spoke \/ replied|Spoke on call|Call – Called/.test(line)) { talked = true; continue; }
    if (/WhatsApp – Quote built again/.test(line)) return "f1";
    const m = line.match(/WhatsApp – (Follow-up 3 \(final\)|Follow-up 2|Follow-up 1|Follow-up after meeting)/);
    if (!m) continue;
    if (m[1] === "Follow-up 3 (final)") return talked ? "f1" : null;
    return { "Follow-up 2": "f3", "Follow-up 1": "f2", "Follow-up after meeting": "f2" }[m[1]];
  }
  return "f1";
}
function quickSpoke(l, after) { logContact(l, "Note", "Spoke on call", 2, "Negotiation", seqDone(l)).then((ok) => ok && after && after()); }
function quickWhatsApp(l, after, dash = false) {   /* dash: opened from the dashboard, so a follow-up is highlighted, never "After a call" */
  if (!ph(l)) return toast("No phone number for this lead yet. Add one under Contacts.", true);
  const o = overlay({ kicker: "WhatsApp " + fmtPh(ph(l)), title: esc(l.customer_name || "Lead"),
    body: `<p class="mut sm">Pick a message. WhatsApp opens with it filled in, you check it and press Send. Choose <b>WhatsApp Business</b> if your phone asks which app.</p><div class="stack gap-s" style="margin-top:14px">${(() => { const nx = dash ? nextFollowup(l) : nextMsg(l); return QT.filter((t) => !t.only || t.only(l)).sort((a, b) => (b.id === nx) - (a.id === nx) || (dash ? (/^f[123]$/.test(b.id)) - (/^f[123]$/.test(a.id)) : 0)).map((t) => [t, t.id === nx]); })()   /* from the dashboard the follow-ups come first */.map(([t, on]) => `<a class="opt ${on ? "pri" : ""}" data-t="${t.id}" target="_blank" rel="noopener" href="${esc(waLink(l, t.text(l)))}" style="text-decoration:none"><b>${t.label}</b><span>${t.hint}${t.noLog ? "" : (t.days == null ? " · no further follow-up" : ` · next follow-up in ${t.days} days`)}</span></a>`).join("")}</div>` });
  /* the advance message needs the negotiated quotation and payment details: fetched now, the link is updated when they arrive */
  loadAdv(l).then(() => { const a = o.box.querySelector('[data-t="advance"]'); if (!a) return; const t = QT.find((x) => x.id === "advance"); a.href = waLink(l, t.text(l)); const h = a.querySelector("span"); if (h) h.textContent = `Advance ${inr(advInfo(l).adv)} · asks for it with your payment details · status Negotiation · next follow-up in 2 days`; }).catch(() => {});
  o.box.addEventListener("click", (e) => { const a = e.target.closest("[data-t]"); if (!a) return; const t = QT.find((x) => x.id === a.dataset.t); setTimeout(() => o.close(), 50); if (t.noLog) return; logContact(l, "WhatsApp", t.label, t.days, t.stage, t.reset).then((ok) => ok && after && after()); });
}
/* Met in person: the date (today unless you change it) and a short note. Moves the lead to Negotiation
   (a Lost / Not interested lead reopens; Booked is never touched), last contacted that day, next follow-up 3 days after. */
function metInPerson(l, after) {
  formModal({ title: "Met in person", kicker: l.customer_name || "Lead", submit: "Save meeting", values: { date: ymd(new Date()), note: "" },
    fields: [{ name: "date", label: "Date of the meeting", type: "date", required: true }, { name: "note", label: "Note (optional)", type: "textarea", full: true, placeholder: "e.g. Met at the venue, liked the album samples" }],
    onSubmit: async (v) => { const st = l.lead_status || "New"; if (st === "Booked") { toast("This couple is already booked."); return; }
      const d = String(v.date).slice(0, 10), next = ymd(new Date(new Date(d + "T00:00:00").getTime() + 3 * 864e5));
      const line = `${fshort(d)}: Met in person${v.note.trim() ? " – " + v.note.trim().replace(/\s+/g, " ") : ""}`;
      const patch = { lead_status: ["New", "Contacted", "Follow-up", "Lost", "Not Interested"].includes(st) ? "Negotiation" : st, last_contacted_date: d, next_follow_up: next, follow_up_count: 0,   /* the meeting is a fresh start for follow-ups */ follow_up_notes: l.follow_up_notes ? line + "\n" + l.follow_up_notes : line };
      await api.patch("/leads/" + encodeURIComponent(l.session_id), patch); Object.assign(l, patch); redrawLeads(); toast(`Meeting saved · next follow-up ${fshort(next)}`); after && after(); } });
}
/* A note in the couple's history only: no status, no follow-up date. */
async function logNote(l, line) {
  const patch = { follow_up_notes: (`${fshort(ymd(new Date()))}: ${line}` + (l.follow_up_notes ? "\n" + l.follow_up_notes : "")).slice(0, 4000) };
  const pk = "kp_pending_" + l.session_id; try { localStorage.setItem(pk, JSON.stringify(patch)); } catch {}
  try { await api.patch("/leads/" + encodeURIComponent(l.session_id), patch); try { localStorage.removeItem(pk); } catch {} Object.assign(l, patch); } catch {}
}
/* WhatsApp to any number that is not the main one (father, groom…): a greeting, or the chat with "Hi name,". Status and follow-ups stay as they are. */
function whatsAppOther(l, c) {
  const nm = c.who === "family" ? (c.name || "") : (c.name ? firstName(c.name) : "");
  const greet = c.who === "family"
    ? `Namaste${nm ? " " + nm : ""},\n\nThis is Kartheek from Kartheek Photography. ${fname(l)} had reached out to us for the wedding photography, and I've shared a quotation with them. Would you be free for a quick call? I'd be happy to walk you through it.\n\nWarm regards,\nKartheek`
    : `Hi${nm ? " " + nm : ""},\n\nThis is Kartheek from Kartheek Photography. I've shared the quotation for your wedding with ${fname(l)}. Would you be free for a quick call? I'd be happy to walk you through it.\n\nWarm regards,\nKartheek`;
  const opts = [{ id: "greet", label: "Greeting message", hint: "A short introduction · status and follow-ups don't change", text: greet }, { id: "chat", label: "Open the chat", hint: `Opens with “Hi${nm ? " " + nm : ""},” so you can type your own`, text: nm ? `Hi ${nm},` : "Hello," }];
  const o = overlay({ kicker: "WhatsApp " + fmtPh(c.value) + " · " + who(c), title: esc(l.customer_name || "Lead"),
    body: `<p class="mut sm">This is not the main number, so only a greeting or an open chat. To follow up with this person, make their number the main one.</p><div class="stack gap-s" style="margin-top:14px">${opts.map((t, i) => `<a class="opt ${i ? "" : "pri"}" data-g="${t.id}" target="_blank" rel="noopener" href="${esc(waLink(l, t.text, c.value))}" style="text-decoration:none"><b>${t.label}</b><span>${t.hint}</span></a>`).join("")}</div>` });
  o.box.addEventListener("click", (e) => { const a = e.target.closest("[data-g]"); if (!a) return; setTimeout(() => o.close(), 50);
    logNote(l, `WhatsApp to ${who(c)} (${fmtPh(c.value)}) – ${a.dataset.g === "greet" ? "Greeting" : "Chat"}`); });
}
/* Contacts: every number and email of the couple. One main number and email; website ones are locked;
   nothing is ever lost (removed or replaced ones stay under Previous contacts, with Restore). */
function openContacts(l, onChange) { return openOnce("contacts", () => openContacts0(l, onChange)); }
/* Contacts are fetched as soon as a lead opens, so the Contacts popup opens at once (Dec 2026) */
const CPRE = new Map();
const prefetchContacts = (sid) => { const p = api.get("/contacts/" + encodeURIComponent(sid)).then((r) => r.contacts); CPRE.set(sid, p); p.catch(() => CPRE.delete(sid)); return p; };
async function openContacts0(l, onChange) {
  const pre = CPRE.get(l.session_id); CPRE.delete(l.session_id);
  let C; try { C = await (pre || prefetchContacts(l.session_id)); CPRE.delete(l.session_id); } catch (e) { return toast(e.message || "Couldn't load contacts", true); }
  let changed = false;
  const o = overlay({ key: "contacts", kicker: l.customer_name || "Lead", title: "Contacts", body: `<div id="ctb"></div>`, onClose: () => { if (changed) { changed = false; onChange?.(); } } });
  const row = (c) => `<div class="ct ${c.main ? "main" : ""}"><div class="ctx"><b><span class="nw">${c.kind === "phone" ? fmtPh(c.value) : esc(c.value)}</span><span class="tg l">${esc(who(c))}</span>${c.main ? `<span class="tg m">Main</span>` : ""}</b>
    <small>${c.locked ? `<span class="lk" title="From the website, can't be changed">${ic("lock")}</span>` : ""}${c.main ? (c.kind === "phone" ? "WhatsApp and calls use this" : "Quotes, invoices and term sheet go here") : c.origin === "added" ? "Added " + fdate(c.added_on) : CH[C.channel] || "Enquiry"}</small></div>
    <div class="bs">${c.kind === "phone" ? `<button type="button" class="ib" data-cw="${esc(c.id)}" aria-label="WhatsApp">${ic("wa")}</button><a class="ib" href="tel:${esc(c.value)}" aria-label="Call">${ic("phone")}</a>` : `<a class="ib" href="mailto:${esc(c.value)}" aria-label="Email">${ic("mail")}</a>`}${!c.main || !c.locked ? `<button type="button" class="ib" data-cm="${esc(c.id)}" aria-label="More">${ic("more")}</button>` : ""}</div></div>`;
  const draw = () => { $("#ctb", o.box).innerHTML = `<div class="sh">Phone numbers</div>${C.phones.map(row).join("") || `<p class="mut sm">No number yet.</p>`}<button type="button" class="addc" data-add="phone">+ Add number</button>
    <div class="sh">Emails</div>${C.emails.map(row).join("") || `<p class="mut sm">No email yet.</p>`}<button type="button" class="addc" data-add="email">+ Add email</button>
    ${C.previous.length ? `<div class="sh">Previous contacts</div>${C.previous.map((c) => `<div class="ct old"><div class="ctx"><b>${c.kind === "phone" ? fmtPh(c.value) : esc(c.value)}</b><small>${esc(c.name && c.name !== "Replaced" ? c.name + " · " : "")}Removed ${fdate(c.removed_on)} · still used to recognise them</small></div><div class="bs"><button type="button" class="btn ghost xs" data-cr="${esc(c.id)}">Restore</button><button type="button" class="ib dz" data-cd="${esc(c.id)}" aria-label="Delete for good">${ic("trash")}</button></div></div>`).join("")}` : ""}`; };
  draw();
  const all = () => [...C.phones, ...C.emails];
  const apply = (r) => { C = r.contacts; changed = true; l.main_phone = C.main_phone; l.main_email = C.main_email; l.main_name = ((C.phones || []).find((x) => x.value === C.main_phone && x.origin === "added") || {}).name || ""; if (C.manual) { l.customer_phone = (C.phones.find((x) => x.origin === "enquiry") || {}).value || ""; l.customer_email = (C.emails.find((x) => x.origin === "enquiry") || {}).value || ""; } l.extra_contacts = all().filter((x) => x.origin === "added").length; draw(); };
  const base = (kind) => C.manual && !(kind === "phone" ? C.phones : C.emails).some((x) => x.origin === "enquiry");
  const addForm = (kind) => formModal({ title: kind === "phone" ? "Add a number" : "Add an email", kicker: "Contacts", submit: "Add",
    fields: [{ name: "value", label: kind === "phone" ? "Phone number" : "Email", type: kind === "phone" ? "tel" : "email", required: true, full: true }, ...(base(kind) ? [] : [{ name: "who", label: "Whose", type: "select", options: [["family", "Family"], ["couple", "Couple (bride or groom)"]] }, { name: "name", label: "Name or relation", placeholder: "e.g. Father, Mother, Groom" }])],
    onSubmit: async (v) => { apply(base(kind) ? await api.patch(`/contacts/${encodeURIComponent(l.session_id)}/base`, { kind, value: v.value }) : await api.post("/contacts/" + encodeURIComponent(l.session_id), { kind, value: v.value, who: v.who, name: v.name })); toast("Saved"); } });
  o.box.addEventListener("click", async (e) => {
    const ad = e.target.closest("[data-add]"); if (ad) return addForm(ad.dataset.add);
    const wb = e.target.closest("[data-cw]"); if (wb) { const c = all().find((x) => x.id === wb.dataset.cw); if (!c) return; return c.main ? quickWhatsApp(l, () => {}) : whatsAppOther(l, c); }
    const dl = e.target.closest("[data-cd]"); if (dl) { const c = C.previous.find((x) => x.id === dl.dataset.cd); if (!c) return;
      if (!(await confirmBox({ title: "Delete for good?", message: `<b>${c.kind === "phone" ? fmtPh(c.value) : esc(c.value)}</b> will be removed completely. It won't be used to recognise this couple any more, and it can't be restored.`, confirm: "Delete", danger: true }))) return;
      try { apply(await api.delete(`/contacts/${encodeURIComponent(l.session_id)}/${encodeURIComponent(c.id)}/forever`)); toast("Deleted"); } catch (er) { toast(er.message, true); } return; }
    const rs = e.target.closest("[data-cr]"); if (rs) { try { apply(await api.post(`/contacts/${encodeURIComponent(l.session_id)}/${encodeURIComponent(rs.dataset.cr)}/restore`, {})); toast("Restored"); } catch (er) { toast(er.message, true); } return; }
    const mb = e.target.closest("[data-cm]"); if (!mb) return;
    const c = all().find((x) => x.id === mb.dataset.cm); if (!c) return;
    const opts = [];
    if (!c.main) opts.push({ id: "main", label: "Make main", hint: c.kind === "phone" ? "WhatsApp and calls will use this number" : "Quotes, invoices and the term sheet will go here" });
    if (c.origin === "added") opts.push({ id: "label", label: "Edit label", hint: "Whose number this is" }, { id: "remove", label: "Remove", hint: "Moves to Previous contacts · you can restore it" });
    if (c.origin === "enquiry") opts.push({ id: "change", label: c.kind === "phone" ? "Change number" : "Change email", hint: "The old one stays under Previous contacts" });
    const pick = await pickOption({ title: c.kind === "phone" ? fmtPh(c.value) : esc(c.value), kicker: who(c), options: opts }); if (!pick) return;
    try {
      if (pick === "main") { const cur = c.kind === "phone" ? C.main_phone : C.main_email;
        if (!(await confirmBox({ title: c.kind === "phone" ? "Make this the main number?" : "Make this the main email?", message: c.kind === "phone" ? `WhatsApp and calls will use <b>${fmtPh(c.value)}</b> instead of <b>${fmtPh(cur)}</b>. The old number stays in the list.` : `Quotes, invoices and the term sheet will go to <b>${esc(c.value)}</b> instead of <b>${esc(cur)}</b>. The old email stays in the list.`, confirm: "Make main" }))) return;
        apply(await api.post(`/contacts/${encodeURIComponent(l.session_id)}/main`, { kind: c.kind, value: c.value })); toast("Main " + (c.kind === "phone" ? "number" : "email") + " changed"); }
      if (pick === "label") formModal({ title: "Edit label", kicker: "Contacts", submit: "Save", values: { who: c.who, name: c.name }, fields: [{ name: "who", label: "Whose", type: "select", options: [["family", "Family"], ["couple", "Couple (bride or groom)"]] }, { name: "name", label: "Name or relation", placeholder: "e.g. Father, Mother, Groom" }],
        onSubmit: async (v) => apply(await api.patch(`/contacts/${encodeURIComponent(l.session_id)}/${encodeURIComponent(c.id)}`, v)) });
      if (pick === "remove") { if (!(await confirmBox({ title: "Remove this " + (c.kind === "phone" ? "number" : "email") + "?", message: "It moves to Previous contacts and still helps recognise the couple. You can restore it anytime.", confirm: "Remove" }))) return;
        apply(await api.delete(`/contacts/${encodeURIComponent(l.session_id)}/${encodeURIComponent(c.id)}`)); toast("Moved to Previous contacts"); }
      if (pick === "change") formModal({ title: c.kind === "phone" ? "Change number" : "Change email", kicker: "Contacts", submit: "Save", values: { value: c.value }, fields: [{ name: "value", label: c.kind === "phone" ? "Phone number" : "Email", type: c.kind === "phone" ? "tel" : "email", required: true, full: true }],
        onSubmit: async (v) => { if (!(await confirmBox({ title: "Change it?", message: `<b>${esc(c.value)}</b> becomes <b>${esc(v.value)}</b>. The old one stays under Previous contacts.`, confirm: "Change" }))) return; apply(await api.patch(`/contacts/${encodeURIComponent(l.session_id)}/base`, { kind: c.kind, value: v.value })); } });
    } catch (er) { toast(er.message || "Couldn't save", true); }
  });
}

/* Export: every lead (all time, all statuses) with every CRM field, as a CSV that opens in
   Google Sheets, Excel or LibreOffice. Read-only: it changes nothing in the database. */
async function exportLeads(btn) {
  btn.disabled = true;
  try {
    const w = await api.get("/workspace"); const rows = w.leads || [];
    const day = (v) => String(v || "").slice(0, 10), time = (v) => String(v || "").replace("T", " ").slice(0, 16);
    const ids = (x) => { try { return JSON.parse(x.quote_ids_json || "[]").join(" "); } catch { return ""; } };
    const F = [["Customer Name", "customer_name"], ["Phone", (x) => x.main_phone || x.customer_phone || ""], ["Email", (x) => x.main_email || x.customer_email || ""], ["Location", "event_location"], ["Lead Status", (x) => x.lead_status || "New"],
      ["Interest", "interest"], ["Interest Note", "interest_note"], ["Source", "lead_source"], ["Event Date", (x) => day(x.event_date)], ["Latest Quotation Value", "latest_quotation_value"], ["Budget", (x) => (BUDGETS[x.budget_range] || {}).label || ""],
      ["Latest Quotation Status", "latest_quotation_status"], ["Quotation Created", (x) => time(x.first_seen_at)], ["Last Activity", (x) => time(x.last_activity_at)],
      ["Quotation Count", "quote_count"], ["Build Count", "build_count"], ["Download / Submit Count", "download_count"], ["Inactivity Count", "inactivity_count"], ["Version Count", "version_count"],
      ["Next Follow-up", (x) => day(x.next_follow_up)], ["Next Contact Date", (x) => day(x.next_contact_date)], ["Last Contacted Date", (x) => day(x.last_contacted_date)], ["Follow-up Count", "follow_up_count"],
      ["Follow-up Notes", "follow_up_notes"], ["Booking Value", "booking_value"], ["Lost Reason", "lost_reason"], ["Booked", (x) => (!x.booking_id ? "" : x.booking_status === "cancelled" ? "Cancelled" : "Yes")], ["Comments", "latest_comments"],
      ["Session ID", "session_id"], ["Quotation IDs", ids]];
    const cell = (v) => { let t = v == null ? "" : String(v); if (/^[=+\-@]/.test(t)) t = "'" + t; return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const csv = [F.map((f) => f[0]), ...rows.map((x) => F.map((f) => (typeof f[1] === "function" ? f[1](x) : x[f[1]])))].map((r) => r.map(cell).join(",")).join("\r\n");
    download(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }), `Kartheek-CRM-Leads-${ymd(new Date())}.csv`);
    toast(`Exported ${rows.length} lead${rows.length === 1 ? "" : "s"}`);
  } catch (e) { toast(e.message || "Export failed. Please try again.", true); } finally { btn.disabled = false; }
}
/* Phone cards: "All details" slides the extra rows open (and closed) instead of jumping. */
function slideDetails(tr, btn) {
  if (tr._anim) return;
  const opening = !tr.classList.contains("open");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  btn.textContent = opening ? "Hide details" : "All details";
  if (opening) tr.classList.add("open");
  const cells = [...tr.querySelectorAll("td.hide-m")];
  if (reduce || !cells.length || !cells[0].animate) { if (!opening) tr.classList.remove("open"); return; }
  const ease = "cubic-bezier(.22,.8,.18,1)", dur = opening ? 380 : 300;
  const anims = cells.map((td, i) => {
    const cs = getComputedStyle(td), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const bh = td.getBoundingClientRect().height, h = cs.boxSizing === "border-box" ? bh : bh - pad;   /* end exactly at the real height: no jump at the end */
    const full = { height: h + "px", paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: "none" };
    const shut = { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, transform: "translateY(-6px)" };
    td.style.overflow = "hidden";
    return td.animate(opening ? [shut, full] : [full, shut], { duration: dur, delay: opening ? Math.round(i * Math.min(18, 120 / cells.length)) : 0, easing: ease, fill: "both" });
  });
  tr._anim = true;
  Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => {
    if (!opening) tr.classList.remove("open");
    anims.forEach((a) => a.cancel()); cells.forEach((td) => (td.style.overflow = ""));
    tr._anim = false;
  });
}
async function deleteLead(l) {
  if (!(await confirmBox({ title: `Delete ${l.customer_name || "this lead"}?`, message: "The enquiry, its website quotations and any linked couple records move to the Recycle bin. You can restore them there, or delete them permanently from the database.", confirm: "Move to recycle bin", danger: true }))) return false;
  /* The card goes away at once; the server moves it to the Recycle bin in the background. If that fails, the card comes back. */
  const sid = l.session_id, kept = L.rows; L.rows = L.rows.filter((x) => x !== l && x.session_id !== sid);
  api.delete("/leads/" + encodeURIComponent(sid)).then(async () => { toast("Moved to the Recycle bin"); try { await loadLeads(); L.rows = L.rows.filter((x) => x.session_id !== sid); if ($("#lt") && !document.querySelector(".drawer, .modal")) redrawLeads(); } catch {}
      /* Dec 2026: the dashboard may have reloaded while the delete was still running and kept the lead: draw it again now */
      if (/^#\/overview/.test(location.hash) && !document.querySelector(".drawer, .modal")) window.dispatchEvent(new HashChangeEvent("hashchange")); })
    .catch((e) => { L.rows = kept; toast((e.message || "Couldn't delete. Please try again.") + " · the lead is back in the list", true); if ($("#lt")) redrawLeads(); });
  return true;
}
const qDetail = (q) => { let j = {}; try { j = JSON.parse(q.quote_json || "{}"); } catch {} const lines = Array.isArray(j.lines) ? j.lines : [];
  return `<details class="qd"><summary><div class="t"><b>Rev ${q.rev_no || q.revision} · ${inr(q.quote_total)}</b><span class="mut">${q.event_location ? esc(q.event_location) + " · " : ""}${q.event_date ? fdate(q.event_date) : "No date"} · ${ftime(q.updated_at || q.created_at)}</span></div><span class="qd-r">${pill(q.status)}${q.del ? `<button type="button" class="btn danger xs ico qdel" ${q.del} aria-label="Delete this version" title="Move to recycle bin">${ic("trash")}</button>` : ""}${q.sep ? `<button type="button" class="btn ghost xs" data-sep="${esc(q.sep)}" title="This version is from a different couple: move it to its own lead">Not the same couple – separate</button>` : ""}</span></summary>
  ${lines.map((x) => `<div class="ql"><div><b>${esc(x.name || x.key || "Item")}</b>${Array.isArray(x.services) && x.services.length ? `<ul class="mut sm" style="margin:4px 0 0;padding-left:18px">${x.services.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}</div><span class="mo">${x.amount != null ? inr(x.amount) : x.total != null ? inr(x.total) : ""}</span></div>`).join("") || `<div class="mut sm" style="padding-top:8px">${esc(q.selected_services || "No line items saved.")}</div>`}
  ${BUDGETS[j.budget] ? `<div class="ql"><span>Planned budget</span><span class="mo">${BUDGETS[j.budget].label}</span></div>` : ""}${j.discount ? `<div class="ql"><span>Discount</span><span class="mo">− ${inr(j.discount)}</span></div>` : ""}<div class="ql"><b>Total</b><b class="amb">${inr(q.quote_total)}</b></div>${q.comments ? `<div class="mut sm" style="margin-top:6px">“${esc(q.comments)}”</div>` : ""}</details>`; };
/* One row per saved version, newest first: Rev 1 is the "New Quotation" the mail showed, later revisions are the edits that followed. */
const revList = (qs, sid) => {
  const revs = (L.revisions || []).filter((r) => r.session_id === sid);
  if (!revs.length) return (L.rows || []).some((x) => x.session_id === sid && x.versions_hidden) ? "" : qs.map(qDetail).join("");   /* all deleted: show none */
  const byId = Object.fromEntries(qs.map((q) => [q.id || q.quote_id, q]));
  const many = qs.length > 1;   /* versions from more than one browser: each one can be taken out into its own lead */
  return revs.map((r) => { if (r.source === "crm") return qDetail({ revision: r.revision, rev_no: r.rev_no, quote_json: r.quote_json, quote_total: r.quote_total, event_date: r.event_date, updated_at: r.created_at, status: r.crm_status,
      del: `data-vdel="crm" data-qid="${esc(r.quote_id)}" data-rn="${r.rev_no}" data-tot="${r.quote_total || 0}"` });
    const q = byId[r.quote_id] || {}; const latest = q.revision === r.revision;
    return qDetail({ ...q, revision: r.revision, rev_no: r.rev_no, sep: many && latest ? r.quote_id : "", del: `data-vdel="web" data-qid="${esc(r.quote_id)}" data-rev="${r.revision}" data-rn="${r.rev_no}" data-tot="${r.quote_total || 0}"`, quote_json: r.quote_json, quote_total: r.quote_total, updated_at: r.created_at, created_at: r.created_at,
      status: latest && q.status === "submitted" ? "Submitted" : r.revision === 1 ? "New quotation" : "Updated", selected_services: "" }); }).join(""); };
/* Built again from another browser: what changed between the last two website quotations. */
const changeBox = (qs) => {
  if (qs.length < 2) return "";
  const [b, a] = [...qs].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
  const low = (v) => String(v || "").trim().toLowerCase(), digits = (v) => String(v || "").replace(/\D/g, "").slice(-10);
  const ch = [];
  if (low(a.customer_name) !== low(b.customer_name)) ch.push(`Name ${esc(a.customer_name || "—")} → ${esc(b.customer_name || "—")}`);
  if (digits(a.customer_phone) !== digits(b.customer_phone)) ch.push(`Phone ${esc(a.customer_phone || "—")} → ${esc(b.customer_phone || "—")}`);
  if (low(a.customer_email) !== low(b.customer_email)) ch.push(`Email ${esc(a.customer_email || "—")} → ${esc(b.customer_email || "—")}`);
  if (low(a.event_location) !== low(b.event_location)) ch.push(`Location ${esc(a.event_location || "—")} → ${esc(b.event_location || "—")}`);
  if ((a.event_date || "") !== (b.event_date || "")) ch.push(`Date ${fdate(a.event_date)} → ${fdate(b.event_date)}`);
  if (Math.round(a.quote_total || 0) !== Math.round(b.quote_total || 0)) ch.push(`Quote ${inr(a.quote_total || 0)} → ${inr(b.quote_total || 0)}`);
  return `<div class="infobox chg">${ic("edit")}<div><b>Latest build changed:</b> ${ch.length ? ch.join(" · ") : "nothing — same details as before"}</div></div>`;
};
/* Dec 2026: the couple's link shows the quotation sent last ("Client sees this"); earlier sent ones are greyed; unsent drafts sit folded under Drafts. */
const isSent = (q) => !!q.sent_at || q.status === "accepted";
function quoteGroups(list) {
  const sent = list.filter(isSent).sort((a, b) => String(b.sent_at || b.updated_at || "").localeCompare(String(a.sent_at || a.updated_at || "")) || String(b.created_at || "").localeCompare(String(a.created_at || "")) || (b.version || 0) - (a.version || 0));   /* same order as the couple's link */
  const drafts = list.filter((q) => !isSent(q)).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  if (!list.length) return "";
  return `<div class="row sp" style="margin-top:16px"><h3>Negotiated quotations</h3><span class="mo">${list.length}</span></div>`
    + (sent[0] ? crmDetail(sent[0], "main") : `<p class="mut sm" style="margin:6px 0 2px">Not sent yet. The couple sees a quotation once you send it.</p>`)
    + sent.slice(1).map((q) => crmDetail(q, "old")).join("")
    + (drafts.length ? `<button type="button" class="drf-tog" aria-expanded="false"><span>Drafts (${drafts.length})</span><i aria-hidden="true">▾</i></button><div class="drf"><div>${drafts.map((q) => crmDetail(q, "draft")).join("")}<p class="mut sm" style="margin:6px 0 0">Drafts are only for you. A draft becomes the client's quotation when you send it.</p></div></div>` : "");
}
const crmDetail = (q, kind = "") => `<div class="li ${kind === "old" ? "q-old" : ""}"><div class="t"><b>Quotation v${q.version} · ${inr(q.total)}${kind === "main" ? ` <span class="tg-sees">Client sees this</span>` : ""}</b><span>${inr(q.subtotal)} subtotal${q.discount_amount ? ` − ${inr(q.discount_amount)} discount` : ""}${q.sent_at ? " · sent " + fshort(q.sent_at) : ""}</span></div>${pill(q.status)}<a class="btn ghost s" href="#/quotes/${q.id}?from=lead">Open</a><button class="btn danger xs ico qdel" data-cqdel="${q.id}" aria-label="Delete quotation" title="Move to recycle bin">${ic("trash")}</button></div>`;

function openLead(sid, back = "", rem = "") { return openOnce("lead", () => openLead0(sid, back, rem)); }
async function openLead0(sid, back = "", remId = "") {
  const l = L.rows.find((x) => x.session_id === sid);
  if (!l) { toast("This lead was deleted", true); if (/^#\/overview/.test(location.hash)) { api.clearCache?.(); window.dispatchEvent(new HashChangeEvent("hashchange")); } return; }   /* a row left over from before a delete: the dashboard is drawn again without it */
  const qs = (L.quotes || []).filter((q) => q.session_id === sid);
  /* quotations of this lead: website versions and the ones you made in the CRM (an Instagram / WhatsApp / call lead has only the latter) */
  const revsHere = (L.revisions || []).filter((r) => r.session_id === sid), nVer = revsHere.length || qs.length;
  const booked = !!l.booking_id;
  const nCt = (l.customer_phone ? 1 : 0) + (l.customer_email ? 1 : 0) + (+l.extra_contacts || 0);
  const onDash = () => back === "/overview" && location.hash.startsWith("#/overview");
  prefetchContacts(sid);
  const o = overlay({ key: "lead", kind: "drawer", onClose: () => { if (onDash()) route(true, true); }, kicker: l.lead_status || "New", title: esc(l.customer_name || "Unnamed lead") + " " + (manualLead(l) ? `<button type="button" class="srcbtn" id="d-ch" title="Change where they came from">${chTag(l)}</button>` : chTag(l)) + `<span class="remwrap"><button type="button" class="btn ghost s ico remic" id="d-rem" title="Remind me to call" aria-label="Reminders">${ic("alarm")}</button><i id="d-remn" hidden></i></span>`, body: `<div id="d-remtop"></div>
  <div class="row" style="margin-bottom:14px">${ph(l) ? `<a class="chip" id="d-call" href="tel:${esc(ph(l))}">${ic("phone")} ${esc(ph(l))}</a><button type="button" class="chip" id="d-wa">${ic("wa")} WhatsApp</button><button type="button" class="chip" id="d-spoke" title="Tap only when you actually talked on the phone. A WhatsApp reply does not count.">${ic("check")} Spoke on call</button>` : ""}<button type="button" class="chip" id="d-met" title="You met them in person">${ic("users")} Met in person</button><button type="button" class="chip" id="d-ct">${ic("users")} Contacts${l.extra_contacts ? " · " + nCt : ""}</button>${em(l) ? `<a class="chip" href="mailto:${esc(em(l))}">${ic("mail")} ${esc(em(l))}</a>` : ""}</div>
  <div class="mini" style="margin-bottom:16px;grid-template-columns:repeat(2,1fr)"><div><span class="mo">Quote</span><b>${l.latest_quotation_value ? inrK(l.latest_quotation_value) : "—"}</b></div><div><span class="mo">Budget</span><b style="font-size:15px">${budgetTag(l)}</b></div><div><span class="mo">Event</span><b style="font-size:15px">${fdate(l.event_date)}</b></div><div><span class="mo">Location</span><b style="font-size:15px">${esc(l.event_location || "—")}</b></div></div>
  ${isActive(l) ? `<div class="warnbox" style="border-color:rgba(224,169,109,.5)">${ic("pulse")} <b>${esc(l.customer_name || "This lead")}</b> was back on the website <b>${ago(l.last_activity_at)}</b>, after your last contact. A good time to call.</div>` : ""}${l.returning_of ? `<div class="infobox">${ic("users")}<div><b>Returning</b> · same ${l.returning_of.by} as <a href="#" data-openlead="${esc(l.returning_of.session_id)}">${esc(l.returning_of.name || "an earlier lead")}</a> (${esc(l.returning_of.status)}, ${monthYear(l.returning_of.first_seen_at)}).<div class="mut sm">A past couple, a friend of theirs, or the same couple coming back. If it is the same couple, merge them into one lead.</div></div><button type="button" class="btn ghost xs" data-merge="${esc(l.returning_of.session_id)}">Same couple – merge</button></div>` : ""}${l.bin_note ? `<div class="infobox">${ic("trash")}<div>This ${l.customer_phone ? "number" : "email"} is in the <a href="#/bin">Recycle bin</a> (lead “${esc(l.bin_note.name || "")}”, deleted ${fdate(l.bin_note.deleted_at)}).</div></div>` : ""}${(l.lead_status === "Booked" && !booked) ? `<div class="warnbox">This lead is marked <b>Booked</b> but has no booking yet, so it is missing from Bookings and Deliverables. Tap <b>Book couple</b> below to create it.</div>` : ""}<form id="lfm" class="stack"><div class="fgrid"><div class="fld"><label>Status</label><select class="in" name="lead_status">${STATUSES.map((s) => `<option ${s === (l.lead_status || "New") ? "selected" : ""}>${s}</option>`).join("")}</select></div>
  <div class="fld" data-open><label>Interest</label><select class="in" name="interest"><option value="">Not set</option>${INTERESTS.map((i) => `<option ${l.interest === i ? "selected" : ""}>${i}</option>`).join("")}</select></div>
  <div class="fld" data-open><label>Next follow-up</label><input class="in date" name="next_follow_up" value="${esc((l.next_follow_up || "").slice(0, 10))}"></div>
  <div class="fld"><label>Last contacted</label><input class="in date" name="last_contacted_date" value="${esc((l.last_contacted_date || "").slice(0, 10))}"></div>
  <div class="fld" data-open><label>Follow-ups made</label><input class="in" name="follow_up_count" type="number" min="0" value="${l.follow_up_count || 0}"></div>
  <div class="fld" data-lost><label>Reason</label><select class="in" name="lost_reason"><option value="">Choose a reason</option>${LOST_REASONS.map((r) => `<option ${l.lost_reason === r ? "selected" : ""}>${esc(r)}</option>`).join("")}${l.lost_reason && !LOST_REASONS.includes(l.lost_reason) ? `<option selected>${esc(l.lost_reason)}</option>` : ""}</select></div>
  <div class="fld"><label>Lead source</label><select class="in" name="lead_source"><option value="">Not set</option>${SOURCES.map((x) => `<option ${l.lead_source === x ? "selected" : ""}>${x}</option>`).join("")}${l.lead_source && !SOURCES.includes(l.lead_source) ? `<option selected>${esc(l.lead_source)}</option>` : ""}</select></div></div>
  <div class="fld" style="grid-column:1/-1"><label>Activity</label><div class="actbox" id="d-act">${actHtml(l)}</div></div>
  <div class="fld" style="grid-column:1/-1"><label>My notes</label><textarea class="in" name="my_notes" placeholder="Anything to remember about this couple">${esc(splitNotes(l.follow_up_notes).mine)}</textarea></div></form>
  <div class="divider"></div><div class="row sp"><h3>Quotations</h3><span class="mo">${nVer} version${nVer === 1 ? "" : "s"}${qs.length ? " on website" : ""}</span></div>
  ${changeBox(qs)}${qs.length || revsHere.length ? revList(qs, sid) : `<p class="mut sm">No quotation yet.</p>`}<div id="cq"></div>
  <div class="row" style="margin-top:14px;gap:8px"><button type="button" class="btn ghost xs" data-copy="${esc(l.session_id)}">${ic("copy")} Session ID</button>${qs.length ? `<button type="button" class="btn ghost xs" data-copy="${esc(qs.map((q) => q.quote_id || q.id).join(", "))}">${ic("copy")} Quotation IDs</button>` : ""}</div><div class="mo" style="margin-top:14px">First seen ${ftime(l.first_seen_at)} · Last active ${ftime(l.last_activity_at)} · ${l.inactivity_count || 0} inactivity pings${l.latest_comments ? ` · “${esc(l.latest_comments)}”` : ""}</div>`,
    footer: `<button class="btn danger s" id="d-del" aria-label="Delete lead">${ic("trash")}</button><span style="flex:1"></span>${booked ? `<a class="btn ghost" href="#/bookings/${l.booking_id}">${ic("cam")} Open booking</a>` : `<button class="btn ghost" id="d-quote">${ic("file")} Quotation</button><button class="btn ghost" id="d-book">${ic("check")} Book couple</button>`}<button class="btn ghost" id="d-save">Save</button>` });
  let CQ = [];
  const loadCQ = () => api.get("/quotes?session_id=" + encodeURIComponent(sid)).then((r) => { CQ = r.quotes || []; const el = $("#cq", o.box); if (el) el.innerHTML = quoteGroups(CQ); }).catch(() => {});
  loadCQ();
  /* Delete works the same as on the Quotations page: it moves to the Recycle bin and can be restored there. */
  o.box.addEventListener("click", (e) => { const t = e.target.closest(".drf-tog"); if (!t) return; const open = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", open ? "true" : "false"); t.nextElementSibling?.classList.toggle("open", open); });
  o.box.addEventListener("click", async (e) => { const dq = e.target.closest("[data-cqdel]"); if (!dq) return; e.stopPropagation(); const q = CQ.find((x) => x.id === dq.dataset.cqdel);
    if (!(await confirmBox({ title: "Delete this quotation?", message: `${esc(l.customer_name || "Client")} · v${q?.version} (${inr(q?.total || 0)}) moves to the Recycle bin. You can restore it from there.`, confirm: "Move to recycle bin", danger: true }))) return;
    try { await api.delete("/quotes/" + dq.dataset.cqdel); toast("Moved to the Recycle bin"); loadCQ(); } catch (er) { toast(errMsg(er), true); } });
  o.box.addEventListener("click", async (e) => { const cb = e.target.closest("[data-copy]"); if (cb) copyText(cb.dataset.copy);
    const ol = e.target.closest("[data-openlead]"); if (ol) { e.preventDefault(); o.close(); setTimeout(() => openLead(ol.dataset.openlead), 350); return; }
    const mg = e.target.closest("[data-merge]");
    if (mg) { const into = mg.dataset.merge, other = l.returning_of || {};
      if (!(await confirmBox({ title: "Merge into one lead?", message: `<b>${esc(l.customer_name || "This lead")}</b> and <b>${esc(other.name || "the earlier lead")}</b> become one lead with all their quotations, notes and follow-ups. Use this only when it is the same couple.`, confirm: "Merge" }))) return;
      try { await api.post("/leads-merge", { from: sid, into }); toast("Merged into one lead"); o.close(); await loadLeads(); redrawLeads(); setTimeout(() => openLead(into), 350); } catch (er) { toast(er.message || "Couldn't merge", true); } return; }
    /* Delete a version: same as other deletes – it moves to the Recycle bin and can be restored there. */
    const am = e.target.closest("[data-actall]"); if (am) { e.preventDefault(); $("#d-act", o.box).innerHTML = actHtml(l, am.dataset.actall === "1"); return; }
    const vd = e.target.closest("[data-vdel]");
    if (vd) { e.preventDefault(); e.stopPropagation();
      if (!(await confirmBox({ title: `Delete Rev ${vd.dataset.rn}?`, message: `<b>Rev ${esc(vd.dataset.rn)} · ${inr(+vd.dataset.tot || 0)}</b> moves to the Recycle bin. You can restore it from there.`, confirm: "Move to recycle bin", danger: true }))) return;
      try {
        if (vd.dataset.vdel === "crm") await api.delete("/quotes/" + vd.dataset.qid);
        else await api.post("/version-delete", { session_id: sid, quote_id: vd.dataset.qid, revision: +vd.dataset.rev, rev_no: +vd.dataset.rn, total: +vd.dataset.tot });
        vd.closest("details")?.remove(); toast("Moved to the Recycle bin"); loadLeads().catch(() => {});
      } catch (er) { toast(er.message || "Couldn't delete", true); } return; }
    const sp = e.target.closest("[data-sep]");
    if (sp) { e.preventDefault(); e.stopPropagation();
      if (!(await confirmBox({ title: "Not the same couple?", message: "This version moves out into its own lead. If it came from a lead you merged, that lead comes back exactly as it was before — its own quotations, status, notes and follow-ups.", confirm: "Separate" }))) return;
      try { const r = await api.post("/leads-separate", { session_id: sid, quote_id: sp.dataset.sep }); toast(r.unmerged ? "Leads separated. Both are back as they were." : "Moved to its own lead"); o.close(); await loadLeads(); redrawLeads(); setTimeout(() => openLead(r.session_id), 350); } catch (er) { toast(er.message || "Couldn't separate", true); } } });
  attachDates(o.box); const form = $("#lfm", o.box);
  /* Booked, Lost and Not Interested leads have no follow-ups: those fields are hidden (and a booked couple's value comes from the booking). */
  const shutFields = () => { const st = form.lead_status.value; const shut = ["Booked", "Lost", "Not Interested"].includes(st); $$("[data-open]", form).forEach((el) => (el.hidden = shut)); $$("[data-unbooked]", form).forEach((el) => (el.hidden = st === "Booked")); $$("[data-lost]", form).forEach((el) => (el.hidden = !["Lost", "Not Interested"].includes(st))); };
  form.lead_status.addEventListener("change", shutFields); shutFields();
  const refill = () => { const f = $("#lfm", o.box); if (!f) return; f.lead_status.value = l.lead_status || "New"; f.lead_status.csSync?.(); const kk = $(".ov-h .mo", o.box); if (kk) kk.textContent = l.lead_status || "New";   /* Dec 2026: the Status box and the label on top follow a quick action (Spoke on call, Met in person…) */ f.last_contacted_date.value = (l.last_contacted_date || "").slice(0, 10); f.follow_up_count.value = l.follow_up_count || 0; f.next_follow_up.value = (l.next_follow_up || "").slice(0, 10); f.my_notes.value = splitNotes(l.follow_up_notes).mine; const ab = $("#d-act", o.box); if (ab) ab.innerHTML = actHtml(l); shutFields(); };
  /* Opened from the dashboard: once the WhatsApp follow-up is sent, go back to the dashboard for the next one (a call or "Spoke on call" keeps the lead open). */
  const doneContact = () => { if (back) { o.close(); if (!onDash()) go(back); } else refill(); };   /* on the dashboard the panel closes and the list refreshes */
  $("#d-met", o.box)?.addEventListener("click", () => metInPerson(l, refill));
  $("#d-ch", o.box)?.addEventListener("click", async () => {
    const v = await pickOption({ title: "Came from", kicker: l.customer_name || "Lead", message: "How they contacted you.", options: Object.entries(CH).filter(([k]) => k !== "website").map(([k, t]) => ({ id: k, label: t + (k === l.channel ? " · now" : "") })) });
    if (!v || v === l.channel) return;
    try { await api.patch("/leads/" + encodeURIComponent(sid), { channel: v }); const was = CH[l.channel]; l.channel = v; if (was) l.follow_up_notes = String(l.follow_up_notes || "").replace("Enquiry – " + was, "Enquiry – " + CH[v]);
      $("#d-ch", o.box).innerHTML = chTag(l); const ab = $("#d-act", o.box); if (ab) ab.innerHTML = actHtml(l); redrawLeads(); toast("Now shown as " + CH[v]); } catch (er) { toast(errMsg(er), true); } });
  $("#d-wa", o.box)?.addEventListener("click", () => quickWhatsApp(l, doneContact, back === "/overview"));
  $("#d-ct", o.box)?.addEventListener("click", () => openContacts(l, () => { o.close(); redrawLeads(); setTimeout(() => openLead(sid), 320); }));
  /* The number only opens the phone's dialer; nothing is logged or sent to Meta. */
  /* ⏰ beside the name: this lead's call reminders. The icon glows while one is open; opened from a reminder notification, its note shows on top. */
  let rems = [];
  const remLoad = async () => { try { rems = (await api.get("/reminders?session_id=" + encodeURIComponent(sid))).reminders || []; } catch { rems = []; }
    const open = rems.filter((r) => r.status === "open"), btn = $("#d-rem", o.box), n = $("#d-remn", o.box); if (!btn) return;
    btn.classList.toggle("on", open.length > 0); n.hidden = !open.length; n.textContent = open.length;
    const top = rems.find((r) => r.id === remId && r.status === "open") || (remId ? null : open.find(isLate));
    $("#d-remtop", o.box).innerHTML = top ? `<div class="remtop"><span class="mo amb">⏰ Reminder</span>${remRow(top, { lead: false })}</div>` : ""; };
  remLoad(); bindRows($("#d-remtop", o.box), () => rems, () => { remLoad(); loadLeads().catch(() => {}); refillSoon(); });
  const refillSoon = () => setTimeout(async () => { try { await loadLeads(); const fresh = L.rows.find((x) => x.session_id === sid); if (fresh) { Object.assign(l, fresh); refill(); } } catch {} }, 300);
  $("#d-rem", o.box).onclick = (e) => { e.stopPropagation(); leadReminders(l, remLoad); };
  $("#d-spoke", o.box)?.addEventListener("click", () => quickSpoke(l, refill));
  const toPatch = () => { const d = readForm(form); const shut = ["Booked", "Lost", "Not Interested"].includes(d.lead_status); return { lead_status: d.lead_status, next_follow_up: shut ? null : (d.next_follow_up || null), last_contacted_date: d.last_contacted_date || null, follow_up_count: +d.follow_up_count || 0, lost_reason: ["Lost", "Not Interested"].includes(d.lead_status) ? (d.lost_reason || null) : (l.lost_reason || null), follow_up_notes: joinNotes(splitNotes(l.follow_up_notes).act, d.my_notes), ...((d.interest || null) !== (l.interest || null) ? { interest: d.interest || null } : {}), ...((d.lead_source || null) !== (l.lead_source || null) ? { lead_source: d.lead_source || null } : {}) }; };
  const bookIt = (btn) => act(btn, async () => { await api.patch("/leads/" + encodeURIComponent(sid), toPatch()); const bid = await bookLead(sid); if (!bid) return; o.close(); go("/bookings/" + bid); }, "Couple booked");
  $("#d-save", o.box).onclick = async (e) => { const btn = e.currentTarget, from = l.lead_status || "New", to = toPatch().lead_status;
    if (to === "Booked" && !l.booking_id) { if (await confirmBox({ title: "Book this couple?", message: `Marking <b>${esc(l.customer_name || "this lead")}</b> as Booked also creates the booking: client, event timeline, cost sheet and payment schedule from the latest quotation, so they appear in Bookings and Deliverables.`, confirm: "Book couple" })) bookIt(btn); return; }
    if (to !== from && !(await confirmBox({ title: "Change lead status?", message: `${esc(l.customer_name || "This lead")} will move from <b>${esc(from)}</b> to <b>${esc(to)}</b>.${from === "Booked" ? " Its booking is cancelled: it leaves Bookings and the dashboard (you can still find it under Bookings → Cancelled)." : ""}`, confirm: "Change status" }))) return;
    act(btn, async () => { await api.patch("/leads/" + encodeURIComponent(sid), toPatch()); Object.assign(l, toPatch()); redrawLeads(); o.close(); }, "Lead saved"); };
  const toQuote = async (btn) => act(btn, async () => { await api.patch("/leads/" + encodeURIComponent(sid), toPatch()); const r = await api.post("/quotes", { session_id: sid }); o.close(); go("/quotes/" + r.id + "?from=lead"); });
  $("#d-quote", o.box)?.addEventListener("click", (e) => toQuote(e.currentTarget));
  $("#d-book", o.box)?.addEventListener("click", async (e) => { if (!(await confirmBox({ title: "Book this couple?", message: "Creates the client, booking, event timeline, cost sheet and payment schedule from the latest quotation. You can edit everything after.", confirm: "Book couple" }))) return;
    act(e.currentTarget, async () => { const bid = await bookLead(sid); if (!bid) return; o.close(); go("/bookings/" + bid); }, "Couple booked"); });
  $("#d-del", o.box).onclick = async () => { if (await deleteLead(l)) { o.close(); redrawLeads(); } };
}

/* New enquiry from Instagram, WhatsApp, a call or a referral: a lead with a quotation to fill in (same events and prices as the website).
   Never sent to Meta: only a real build on the website counts as a Meta lead. */
function newEnquiry() {
  formModal({ title: "New enquiry", kicker: "Instagram, WhatsApp, call…", submit: "Create lead and quote",
    fields: [{ name: "name", label: "Couple name", required: true, full: true, placeholder: "Bride or groom name" }, { name: "channel", label: "Came from", type: "select", required: true, options: [["", "Choose…"], ["inperson", "Met in person"], ["instagram", "Instagram"], ["whatsapp", "WhatsApp"], ["call", "Call"], ["referral", "Referral"]] },
      { name: "event_date", label: "Main event date (tentative is fine)", type: "date" }, { name: "phone", label: "Phone (optional)", type: "tel", placeholder: "Add later" }, { name: "email", label: "Email (optional)", type: "email", placeholder: "Add later" },
      { name: "location", label: "Location", full: true, placeholder: "City or venue" }],
    onSubmit: async (v) => { const r = await api.post("/enquiries", v); toast("Lead created · now add the events"); go("/quotes/" + r.quote_id + "?from=lead"); } });
}

/* ================= PIPELINE ================= */
register("pipeline", async () => {
  setHead("Drag a card, or tap Move", "Pipeline", rangeSeg("pipeline"));
  const w = await api.get("/workspace"); const rows = (w.leads || []).filter((x) => inRange("pipeline", x.last_activity_at || x.first_seen_at)); const bkOf = Object.fromEntries(rows.map((r) => [r.session_id, r.booking_id]));
  return { html: `<div class="kan">${STATUSES.map((s) => { const c = rows.filter((r) => (r.lead_status || "New") === s); return `<section class="gl col" data-s="${s}"><header><b>${s}</b><span class="mo">${c.length} · ${inrK(c.reduce((a, r) => a + (r.latest_quotation_value || 0), 0))}</span></header>${c.map(kcard).join("") || `<p class="mut sm" style="padding:10px">Nothing here</p>`}</section>`; }).join("")}</div>`,
    after(page) {
      const move = async (sid, s, card, ask) => { const from = card.closest(".col")?.dataset.s; if (from === s) return; const nm = card.querySelector("b")?.textContent; if (s === "Booked" && !bkOf[sid]) { if (!(await confirmBox({ title: "Book this couple?", message: `Moving <b>${esc(nm)}</b> to Booked also creates the booking (client, timeline, costs, payment schedule) so it shows in Bookings and Deliverables.`, confirm: "Book couple" }))) return; try { const bid = await bookLead(sid); if (!bid) { route2(); return; } toast("Couple booked"); go("/bookings/" + bid); } catch (er) { toast(er.message, true); } return; } if (ask && !(await confirmBox({ title: "Change lead status?", message: `${esc(nm)} will move from <b>${esc(from)}</b> to <b>${esc(s)}</b>.`, confirm: "Move" }))) return; page.querySelector(`.col[data-s="${s}"]`)?.append(card); try { await api.patch("/leads/" + encodeURIComponent(sid), { lead_status: s }); toast(`Moved to ${s}`); } catch (er) { toast(er.message, true); route2(); } };
      let drag = null; page.addEventListener("dragstart", (e) => { const c = e.target.closest(".card"); if (c) { drag = c; c.classList.add("drag"); e.dataTransfer.setData("text/plain", c.dataset.sid); } });
      page.addEventListener("dragend", () => { drag?.classList.remove("drag"); $$(".col", page).forEach((c) => c.classList.remove("over")); });
      $$(".col", page).forEach((col) => { col.ondragover = (e) => { e.preventDefault(); col.classList.add("over"); }; col.ondragleave = () => col.classList.remove("over");
        col.ondrop = (e) => { e.preventDefault(); col.classList.remove("over"); if (drag) move(drag.dataset.sid, col.dataset.s, drag, true); }; });
      page.addEventListener("click", async (e) => { const mv = e.target.closest("[data-mv]"); if (mv) { e.stopPropagation(); const card = mv.closest(".card"), cur = card.closest(".col")?.dataset.s; const to = await pickOption({ title: "Move to which stage?", kicker: card.querySelector("b")?.textContent || "Lead", message: `Currently in <b>${esc(cur)}</b>.`, options: STATUSES.filter((x) => x !== cur).map((x) => ({ id: x, label: x })) }); if (to) move(card.dataset.sid, to, card, false); return; } const c = e.target.closest(".card"); if (c) go("/leads?open=" + encodeURIComponent(c.dataset.sid)); });
    } };
});
const route2 = () => window.dispatchEvent(new HashChangeEvent("hashchange"));
const kcard = (r) => `<div class="card" draggable="true" data-sid="${esc(r.session_id)}"><button type="button" class="btn ghost s mv" data-mv aria-label="Move to another stage">Move</button><b>${esc(r.customer_name || "Unnamed")}</b>${heatTag(r) || activeTag(r) || retTag(r) ? `<div class="row" style="gap:6px;margin:6px 0 2px;flex-wrap:wrap">${heatTag(r)}${activeTag(r)}${retTag(r)}</div>` : ""}<div class="row"><span>${r.latest_quotation_value ? inr(r.latest_quotation_value) : "No quote"}</span><span>${r.event_date ? fshort(r.event_date) : ""}</span></div>${r.next_follow_up && !isClosed(r) ? `<div class="row mo" style="margin-top:6px;${daysTo(r.next_follow_up) < 0 ? "color:var(--bad)" : ""}">${ic("bell")} ${fshort(r.next_follow_up)}</div>` : ""}</div>`;
