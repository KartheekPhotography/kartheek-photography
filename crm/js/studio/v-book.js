import { api, register, setHead, go, act, pdf, S, errMsg, route } from "./core.js";
import { openOnce, mvBtns, flip, $, $$, esc, inr, inrK, fdate, fshort, rel, daysTo, ymd, ic, pill, chip, donutSvg, ringSvg, toast, overlay, confirmBox, pickOption, readForm, attachDates, ftime, initials, rangeSeg, inRange, dvShut } from "./ui.js";
import { bookCard, waDigits } from "./v-leads.js";
import { wordingFor, fillTerms, inr as tinr, pctText } from "./term-words.js";
import { firstName } from "./names.js";
import { pickerHtml, wirePicker, uploadProofs, openViewer, openAll, proofUrl } from "./proofs.js";

const cname = (c) => (c.component === "other" && c.label) ? c.label : (COMP[c.component] || c.component);
const COMP = { albums: "Albums", primary_team: "Primary team", secondary_team: "Secondary team", travelling: "Travelling", live: "Live streaming", led_screens: "LED screens", editing: "Editing", other: "Other" };
/* Refresh the screen in place after a change: the tab you are on, what is open and the scroll position all stay. */
const reload = () => route(true, true), refresh = reload;

/* generic field-driven modal */
export function formModal({ title, kicker, fields, values = {}, submit = "Save", onSubmit, extra, onOpen }) {
  const f = (x) => { const v = values[x.name] ?? x.value ?? ""; const attrs = `name="${x.name}" ${x.required ? "required" : ""} ${x.placeholder ? `placeholder="${esc(x.placeholder)}"` : ""}`;
    const inp = x.type === "select" ? `<select class="in" ${attrs}>${x.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? "selected" : ""}>${esc(lab)}</option>`; }).join("")}</select>`
      : x.type === "textarea" ? `<textarea class="in" ${attrs}>${esc(v)}</textarea>` : x.type === "date" ? `<input class="in date" ${attrs} value="${esc(String(v).slice(0, 10))}">` : `<input class="in" type="${x.type || "text"}" ${x.type === "number" ? `min="0" ${x.max ? `max="${x.max}"` : ""} ${x.step ? `step="${x.step}" inputmode="decimal"` : 'inputmode="numeric"'}` : ""} ${attrs} value="${esc(v)}">`;
    return `<div class="fld" ${x.showIf ? `data-showif="${x.showIf[0]}=${x.showIf[1]}"` : ""} ${x.full ? 'style="grid-column:1/-1"' : ""}><label>${x.label}</label>${inp}</div>`; };
  const o = overlay({ title, kicker, body: `<form class="fgrid" id="fm">${fields.map(f).join("")}</form>${extra || ""}`, footer: `<button class="btn ghost" data-c>Cancel</button><button class="btn ghost" data-s>${submit}</button>` });
  attachDates(o.box); $("[data-c]", o.box).onclick = () => o.close(); const form = $("#fm", o.box);
  const cond = () => $$("[data-showif]", form).forEach((el) => { const [k, v] = el.dataset.showif.split("="); const on = form.elements[k]?.value === v; el.hidden = !on; $("input,select,textarea", el).required = on; });
  form.addEventListener("change", cond); cond(); form.onsubmit = (e) => { e.preventDefault(); $("[data-s]", o.box).click(); };
  $("[data-s]", o.box).onclick = (e) => { if (!form.reportValidity()) return; act(e.currentTarget, async () => { await onSubmit(readForm(form)); o.close(); }); };
  onOpen?.(form, o);
  return o;
}

/* ================= BOOKINGS LIST ================= */
let BF = "active";
register("bookings", async ({ parts }) => {
  if (parts[0]) return bookingPage(parts[0]);
  setHead("Every couple you've booked", "Booked couples", rangeSeg("bookings"));
  const bookings = (await api.get("/bookings")).bookings.filter((b) => inRange("bookings", b.booked_on || b.created_at));
  const f = (s) => bookings.filter((b) => (s === "all" ? true : s === "active" ? ["booked", "in_progress"].includes(b.status) : b.status === s));
  const tot = bookings.filter((b) => b.status !== "cancelled").reduce((a, b) => ({ v: a.v + b.agreed_total, p: a.p + b.paid, d: a.d + b.due, pr: a.pr + b.profit, pl: a.pl + (b.profit_left || 0), ep: a.ep + (b.exp_pending || 0) }), { v: 0, p: 0, d: 0, pr: 0, pl: 0, ep: 0 });
  const draw = (page) => { $("#bl", page).innerHTML = f(BF).length ? f(BF).map(bookCard).join("") : `<div class="gl empty" style="grid-column:1/-1"><h3>No bookings here</h3>Convert a lead from the Leads screen with “Book couple”.</div>`; $$("#bl .rv", page).forEach((e) => e.classList.add("shown"));   /* cards drawn after a filter tap would otherwise stay hidden */ requestAnimationFrame(() => $$("[data-w]", page).forEach((e) => (e.style.width = e.dataset.w + "%"))); $$("#bf .chip", page).forEach((c) => c.classList.toggle("on", c.dataset.f === BF)); };
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Total booked</span><b>${inrK(tot.v)}</b></div><div class="gl stat"><span class="mo">Received</span><b>${inrK(tot.p)}</b></div><div class="gl stat"><span class="mo">Outstanding</span><b class="amb">${inrK(tot.d)}</b></div><div class="gl stat"><span class="mo">Profit</span><b>${inrK(tot.pr)}</b></div><div class="gl stat"><span class="mo">Profit left</span><b class="${tot.pl < 0 ? "bad" : "amb"}">${inrK(tot.pl)}</b></div><div class="gl stat"><span class="mo">Expenses to pay</span><b>${inrK(tot.ep)}</b></div></div>
  <div class="chips scroll" id="bf" style="margin-bottom:16px">${[["active", "Active"], ["completed", "Completed"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, l]) => chip(l, BF === k, `data-f="${k}"`, f(k).length)).join("")}</div><div class="grid3" id="bl"></div>`,
    after(page) { draw(page); $("#bf", page).onclick = (e) => { const c = e.target.closest("[data-f]"); if (c) { BF = c.dataset.f; draw(page); } }; } };
});

/* ================= BOOKING DETAIL ================= */
/* WhatsApp: opens a pre-filled chat (wa.me can't attach files, so PDFs are downloaded and attached by hand). */
export function waCompose({ phone, name, text, title = "WhatsApp" }) {
  const n = waDigits(phone);
  if (n.startsWith("91") ? n.length !== 12 : n.length < 8) return toast("No valid phone number on file — add one under Edit first.", true);
  formModal({ title, kicker: name || "Client", submit: "Open WhatsApp", fields: [{ name: "text", label: "Message", type: "textarea", full: true, required: true }], values: { text },
    onSubmit: async (v) => { window.open(`https://wa.me/${n}?text=${encodeURIComponent(v.text)}`, "_blank", "noopener"); } });
}
/* WhatsApp with the CRM's ready message: the couple's name, the details and a secure link to the PDF.
   You can edit the text; "Open WhatsApp" opens their chat with it filled in, you press Send.
   It is then listed with the emails (and a quotation / invoice counts as sent). */
/* "Send to" (Dec 2026): with more than one number / email on the lead, choose who gets it; the main one is first.
   Returns { value, name } or null when cancelled. The PDF itself always keeps the name the quotation was built with. */
export async function chooseRecipient(kind, id, type, fallback, preloaded) {
  let list = preloaded;
  if (!list) { let c; try { c = await api.get(`/doc-contacts?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`); } catch { return fallback; } list = (type === "email" ? c.emails : c.phones) || []; }
  if (list.length < 2) return fallback;
  const sorted = [...list].sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
  const show = (v) => (type === "email" ? v : fmtPhone(v));
  const i = await pickOption({ title: "Send to", kicker: type === "email" ? "Email" : "WhatsApp", options: sorted.map((x, k) => ({ id: String(k), label: esc(x.name || "Contact"), hint: esc(show(x.value) + (x.main ? " · Main" : "")) })) });
  return i == null || i === "" ? null : sorted[+i] || null;
}
const fmtPhone = (v) => { const s = String(v || ""); if (s.startsWith("+") && !s.startsWith("+91")) return s; const d = s.replace(/\D/g, "").slice(-10); return d.length === 10 ? d.slice(0, 5) + " " + d.slice(5) : s; };
export async function waSend({ kind, id, label = "", milestone_id, links, note, events, content, deliverable_ids, title, after }) {
  let r; try { r = await api.post("/wa", { kind, id, milestone_id, links, note, events, content }); } catch (e) { return toast(errMsg(e), true); }
  const who = await chooseRecipient(kind, id, "phone", { value: r.phone, name: r.name }, r.choices || []); if (!who) return;   /* contacts came with the message */
  if (who.value !== r.phone) { const to = String(who.name || "").trim(); r = { ...r, phone: who.value, name: to || r.name, text: to ? r.text.replace(/^Hi [^\n]*?(,| 😊)/u, (m, end) => `Hi ${to}${end}`) : r.text }; }
  const n = waDigits(r.phone);
  if (n.startsWith("91") ? n.length !== 12 : n.length < 8) return toast("No valid phone number on file — add one under Edit first.", true);
  formModal({ title: title || "WhatsApp", kicker: r.name || "Client", submit: "Open WhatsApp", fields: [{ name: "text", label: "Message (you can edit it)", type: "textarea", full: true, required: true }], values: { text: r.text },
    onOpen: (form) => { const t = form.elements.text; t.style.minHeight = "300px"; },
    onSubmit: async (v) => { window.open(`https://wa.me/${n}?text=${encodeURIComponent(v.text)}`, "_blank", "noopener");
      api.post("/wa-log", { kind, id, phone: n, label, deliverable_ids }).then(() => after?.()).catch(() => {}); } });
}
/* Stage popups: the term sheet sentence is shown finished, with the real ₹ and %, under "On the term sheet".
   "Edit wording" opens it for editing in plain words; the figures stay linked to the % and amount above
   (stored as {amount} / {pct}, which you never have to type). Left unchanged, the stage keeps the standard wording. */
export function termWording(form, { total, isFirst = false, isLast = false }) {
  const ta = form.elements.terms; if (!ta) return;
  const fld = ta.closest(".fld"), am = form.elements.amount, lab = form.elements.label;
  const hidden = document.createElement("input"); hidden.type = "hidden"; hidden.name = "terms"; ta.removeAttribute("name"); form.append(hidden);
  let custom = !!ta.value.trim(), tpl = ta.value.trim();
  const std = () => wordingFor(lab?.value || "", isFirst, isLast);
  const cur = () => (custom ? tpl : std()), amt = () => Math.max(0, Math.round(+am?.value || 0)), T = () => total() || 0;
  const strs = () => ["₹" + tinr(amt()), pctText(amt(), T())];
  const box = document.createElement("div"); box.className = "fld tprev"; box.style.gridColumn = "1/-1";
  box.innerHTML = `<label>On the term sheet</label><p class="tp-text"></p><button type="button" class="tp-edit">${ic("edit")} Edit wording</button>`;
  fld.before(box); fld.hidden = true;
  $("label", fld).textContent = "Term sheet wording";
  const hint = document.createElement("p"); hint.className = "mut sm"; hint.style.margin = "6px 0 0"; hint.textContent = "The ₹ amount and % update by themselves when you change them above.";
  ta.after(hint); ta.placeholder = ""; ta.rows = 4;
  const draw = () => { const t = fillTerms(cur(), amt(), T()); $(".tp-text", box).textContent = t; if (!fld.hidden && document.activeElement !== ta) ta.value = t; hidden.value = custom ? tpl : ""; };
  $(".tp-edit", box).onclick = () => { fld.hidden = false; box.hidden = true; ta.value = fillTerms(cur(), amt(), T()); ta.focus(); };
  ta.addEventListener("input", () => { const [a, p] = strs(); let t = ta.value.trim(); t = t.replace(a, "{amount}").replace(p, "{pct}"); tpl = t; custom = !!t && t !== std(); hidden.value = custom ? tpl : ""; });
  ta.addEventListener("blur", draw);
  [am, form.elements.pct, lab].forEach((el) => el && el.addEventListener("input", () => setTimeout(draw)));
  draw();
}
let TAB = "timeline";
async function bookingPage(id) {
  const d = await api.get("/bookings/" + id); const { booking: b, client: c, money: m } = d;
  setHead(`${b.event_type || "Wedding"} · booked ${fdate(b.booked_on)}`, `${c.name}${c.partner_name ? " & " + c.partner_name : ""}`, `<a class="ib" href="#/bookings" aria-label="Back">${ic("left")}</a>`);
  const pct = m.total ? Math.round(m.paid / m.total * 100) : 0;
  const tabs = [["timeline", "Timeline"], ["costs", "Costs & profit"], ["payments", "Payments"], ["quotes", "Quotations"], ["invoices", "Invoices"], ["deliver", "Deliverables"], ["emails", "Emails"], ["notes", "Notes"]];
  const html = `<section class="gl orbit hero rv"><div><div class="row"><span class="mo">Agreed total</span>${pill(b.status)}</div><h1 style="margin:8px 0 4px"><span data-count="${m.total}">0</span></h1><p class="mut">${m.discount ? `after ${inr(m.discount)} discount · ` : ""}${esc(c.city || "")} ${c.phone ? "· " + esc(c.phone) : ""} ${c.email ? "· " + esc(c.email) : `· <span style="color:var(--bad)">no email</span>`}</p>
    <div class="bh-act" style="margin-top:16px"><button class="btn ghost s" id="b-inv">${ic("rupee")} New invoice</button><button class="btn ghost s" id="b-rem">${ic("bell")} Payment reminder</button><button class="btn ghost s" id="b-drv">${ic("link")} Send Drive link</button><button class="btn ghost s" id="b-edit">${ic("edit")} Edit</button><button class="btn danger s" id="b-del">${ic("trash")} Delete</button></div></div>${ringSvg(pct, 128, 10)}</section>
  <div class="stats st"><div class="gl stat"><span class="mo">Received</span><b>${inr(m.paid)}</b></div><div class="gl stat"><span class="mo">Balance due</span><b class="amb">${inr(m.due)}</b></div><div class="gl stat"><span class="mo">Total cost</span><b>${inr(m.cost)}</b></div><div class="gl stat"><span class="mo">Profit</span><b>${inr(m.profit)}</b><span class="mo">${m.margin}% margin</span></div></div>
  ${d.pendingWebsiteQuote ? `<div class="warnbox row sp" style="gap:12px;margin-bottom:14px"><span>A newer website quotation of <b>${inr(d.pendingWebsiteQuote.total)}</b>${d.pendingWebsiteQuote.event_date ? " (event " + fdate(d.pendingWebsiteQuote.event_date) + ")" : ""} is available. This booking is still <b>${inr(m.total)}</b>.</span><button class="btn ghost s" id="wq-use">Use this quote</button></div>` : ""}
  <div class="tabs" id="tabs">${tabs.map(([k, l]) => `<button class="${TAB === k ? "on" : ""}" data-t="${k}">${l}</button>`).join("")}</div><div id="tp"></div>`;
  return { html, after(page) {
    const panes = { timeline: tTimeline, costs: tCosts, payments: tPayments, quotes: tQuotes, invoices: tInvoices, deliver: tDeliver, emails: tEmails, notes: tNotes };
    const show = () => { $("#tp", page).innerHTML = panes[TAB](d); $$("#tabs button", page).forEach((x) => x.classList.toggle("on", x.dataset.t === TAB)); attachDates($("#tp", page)); requestAnimationFrame(() => { $$("[data-dash]", page).forEach((e) => (e.style.strokeDasharray = e.dataset.dash)); $$("[data-w]", page).forEach((e) => (e.style.width = e.dataset.w + "%")); const pr = $(".tl .prog", page); if (pr) pr.style.height = pr.dataset.h + "%"; }); };
    $("#tabs", page).onclick = (e) => { const t = e.target.closest("[data-t]"); if (t) { TAB = t.dataset.t; show(); } }; show();
    wireBooking(page, d, show);
  } };
}
const empty = (t, s = "") => `<div class="gl empty"><h3>${t}</h3>${s}</div>`;
const addBtn = (id, label) => `<button class="btn ghost s" id="${id}">${ic("plus")} ${label}</button>`;

function tTimeline(d) {
  const ev = d.events, today = ymd();
  /* an event is shown as completed when you marked it done, or its date has passed (unless cancelled) — display only */
  const evDone = (e) => e.status === "done" || (e.status !== "cancelled" && e.event_date && e.event_date < today); const nextI = ev.findIndex((e) => e.event_date >= today && e.status !== "done");
  const doneN = ev.filter((e) => e.event_date && e.event_date < today || e.status === "done").length;
  return `<div class="row sp" style="margin-bottom:14px"><h2>Event timeline</h2>${addBtn("ev-add", "Add event")}</div>${ev.length ? `<div class="tl"><i class="prog" data-h="${Math.round(doneN / ev.length * 100)}" style="height:0"></i>${ev.map((e, i) => `<div class="gl ev ${evDone(e) ? "done" : i === nextI ? "next" : ""} rv shown"><div class="row sp"><h3>${esc(e.title)}</h3><span class="cd">${e.status === "cancelled" ? "" : evDone(e) ? "Done" + (e.event_date && e.event_date < today ? " · " + rel(e.event_date) : "") : e.event_date ? rel(e.event_date) : "Date TBD"}</span></div><div class="meta"><span>${ic("cal")} ${fdate(e.event_date)}${e.start_time ? " · " + esc(e.start_time) : ""}</span>${e.venue || e.city ? `<span>${esc([e.venue, e.city].filter(Boolean).join(", "))}</span>` : ""}${pill(e.status === "cancelled" ? "cancelled" : evDone(e) ? "completed" : e.status)}</div>${e.team_notes ? `<p class="mut sm" style="margin-top:8px">${esc(e.team_notes)}</p>` : ""}<div class="row" style="margin-top:10px"><button class="btn ghost xs" data-ev-edit="${e.id}">${ic("edit")} Edit</button><button class="btn ghost xs" data-del="events/${e.id}">${ic("trash")}</button></div></div>`).join("")}</div>` : empty("No events yet", "Add the engagement, haldi, wedding and reception dates.")}`;
}
/* The cost split circle (Dec 2026): flat slices with thin gaps, starting at 12 o'clock. */
function costRing(parts, base, cashShare, margin) {
  const NS = (r, a0, a1, cls, w, attrs = "") => { const C = 2 * Math.PI * r, len = Math.max(0, (a1 - a0) * C);
    return `<circle class="${cls}" ${attrs} cx="110" cy="110" r="${r}" fill="none" stroke-width="${w}" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-a0 * C).toFixed(2)}"/>`; };
  const gap = parts.length > 1 ? .008 : 0; let a = 0, segs = "";
  parts.forEach((p, i) => { const f = p.v / base, s0 = a + gap / 2, e = Math.max(s0, a + f - gap / 2);
    segs += NS(76, s0, e, p.cls + " rm", 18, `data-i="${i}"`);
    if (p.cls !== "cprofit") { segs += NS(56, s0, e, p.cls + " ri pdue", 6, `data-j="${i}"`); if (p.pv > 0) segs += NS(56, s0, s0 + (e - s0) * p.pv / p.v, p.cls + " ri", 6, `data-j="${i}"`); }
    a += f; });
  const cash = NS(98, 0, 1, "ctrack ro", 4) + (cashShare > 0 ? NS(98, 0, cashShare, "ccash ro", 4, 'data-cash="1"') : "");
  return `<div class="donut cring"><svg viewBox="0 0 220 220"><defs><filter id="pglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>${cash}${NS(76, 0, 1, "ctrack rm", 18)}${NS(56, 0, 1, "ctrack ri", 6)}${segs}</svg><div class="c"><div><b>${margin}%</b><div class="mo" style="margin-top:4px">profit margin</div></div></div></div>`;
}
function tCosts(d) {
  const costs = d.costs, tot = costs.reduce((s, c) => s + (c.actual_amount ?? c.planned_amount), 0), m = d.money;
  /* Cost split (Dec 2026): the circle is the whole booking amount – every cost in its own colour, plus profit in green – with a key below */
  const profit = m.total - tot, base = Math.max(m.total, tot) || 1;
  const CI = { albums: 0, primary_team: 1, secondary_team: 2, travelling: 3, live: 4, led_screens: 5, editing: 6, other: 7 }, ci = (c) => CI[c.component] ?? 7;   /* each component keeps its colour on every booking */
  /* Dec 2026 v2: profit first at the top, then costs largest first; inner thin ring = paid so far for each cost; outer thin ring = money received */
  const parts = [...(profit > 0 ? [{ v: profit, n: "Profit", cls: "cprofit" }] : []),
    ...costs.map((c) => { const v = c.actual_amount ?? c.planned_amount; return { id: c.id, v, n: cname(c), cls: "c" + ci(c), sw: "sw" + ci(c), pv: Math.min(c.paid_amount || 0, v), paid: v > 0 ? ((c.paid_amount || 0) >= v ? "Paid in full · " + inr(v) : (c.paid_amount || 0) > 0 ? `Paid ${inr(c.paid_amount || 0)} of ${inr(v)}` : "Not paid yet") : "" }; })
      .filter((p) => p.v > 0).sort((a, b) => b.v - a.v)];
  const key = parts.map((p, i) => `<div class="ckey-r" role="button" tabindex="0" data-k="${i}" data-cid="${p.id || ""}" data-v="${p.v}" data-pv="${p.pv || 0}" data-pct="${Math.round(p.v / base * 100)}" data-n="${esc(p.n)}" data-paid="${esc(p.paid || "")}"><i class="${p.sw || "kprofit"}"></i><span>${esc(p.n)}${p.cls === "cprofit" ? "" : `<small>${esc(p.paid)}</small>`}</span><b>${inr(p.v)}</b><em>${Math.round(p.v / base * 100)}%</em></div>`).join("")
    + (m.total > 0 ? `<div class="ckey-r ckey-cash"><i class="kcash"></i><span>Money received<small>outer thin ring</small></span><b>${inr(m.paid)}</b><em>${Math.round(m.paid / m.total * 100)}%</em></div>` : "");
  const ring = costRing(parts, base, m.total > 0 ? Math.min(1, m.paid / m.total) : 0, m.margin);
  const paidOf = (c) => c.paid_amount || 0, costOf = (c) => c.actual_amount ?? c.planned_amount;
  /* Dec 2026: Profit and Received are already in the top cards, so this tab shows one progress card instead.
     Same formula as before: profit left = profit − (received − expenses paid); profit in hand = received − expenses paid. */
  const tc = Math.max(0, m.expensesPaid + m.expensesPending), prof = m.total - tot, inHand = m.paid - m.expensesPaid;
  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0);
  const kpi = `<section class="gl pad pcard" style="margin-bottom:16px">
    <div class="pc-r"><div class="pc-top"><span class="mo">Expenses paid</span><span class="pc-v">${inr(m.expensesPaid)} <small>of ${inr(tc)}</small></span></div>
      <div class="pc-bar"><i style="width:${pct(m.expensesPaid, tc)}%;background:var(--amber,#e0a96d)"></i></div>
      <div class="pc-s"><span>${pct(m.expensesPaid, tc)}% paid to your team</span><span><b>${inr(m.expensesPending)}</b> still to pay</span></div></div>
    <div class="pc-r"><div class="pc-top"><span class="mo">Profit left</span><span class="pc-v ${m.profitLeft < 0 ? "bad" : "ok"}">${inr(m.profitLeft)} <small>of ${inr(prof)}</small></span></div>
      <div class="pc-bar"><i style="width:${pct(m.profitLeft, prof)}%;background:#8fd18a"></i></div>   <!-- bar = profit left, out of the full profit -->
      <div class="pc-s"><span>${pct(m.profitLeft, prof)}% of your profit still to come</span><span><b>${inr(inHand)}</b> already in hand</span></div></div></section>`;
  return `${kpi}<div class="grid2 csplit" data-rv="${m.total}" data-ct="${tot}"><section class="gl pad"><h2>Cost split</h2><div class="row" style="margin-top:16px;gap:24px;flex-wrap:nowrap">${ring}<div class="stack gap-s" style="flex:1;min-width:0"><div class="mo">Revenue</div><div class="num" style="font-size:26px">${inr(m.total)}</div><div class="mo">Cost</div><div class="num" style="font-size:26px">${inr(tot)}</div><div class="mo">Profit</div><div class="num amb" style="font-size:30px">${inr(m.total - tot)}</div></div></div>${key ? `<div class="ckey" style="display:none" aria-hidden="true">${key}</div>` : ""}</section>
  <section class="gl pad"><div class="row sp"><h2>Components</h2><span class="mo">tap to edit</span></div><div class="chead mo"><i></i><span>Component</span><span>Planned</span><span>Actual</span><span></span></div>${costs.map((c, i) => { const v = c.actual_amount ?? c.planned_amount; return `<div class="crow" data-cost="${c.id}"><span class="sw sw${ci(c)}"></span><b style="font-weight:500">${esc(cname(c))}${c.payee ? `<br><span class="mut sm">${esc(c.payee)}</span>` : ""}${v > 0 ? `<br><span class="mut sm">${paidOf(c) >= v ? "✓ Paid " + inr(paidOf(c)) : "Paid " + inr(paidOf(c)) + " of " + inr(v)}</span> <button type="button" class="btn ghost xs" data-paid="${c.id}" style="margin-top:6px">${paidOf(c) >= v ? "Add payment" : "Mark paid"}</button>` : ""}</b><span>${inr(c.planned_amount)}</span><span>${c.actual_amount == null ? '<span class="mut">—</span>' : inr(c.actual_amount)}</span><span class="pc">${tot ? Math.round(v / tot * 100) : 0}%</span><button type="button" class="btn danger xs ico cdel" data-cdel="${c.id}" aria-label="Remove ${esc(cname(c))}">${ic("trash")}</button></div>`; }).join("")}<div class="row" style="margin-top:12px"><button class="btn ghost xs" id="cost-add">${ic("plus")} Add other cost</button></div></section></div>`;
}
/* proof of payment: a thumbnail + count when there are screenshots, else a camera button to add one */
const proofBtn = (d, p) => { const ps = (d.proofs || []).filter((x) => x.payment_id === p.id);
  return ps.length ? `<button type="button" class="pf-btn" data-pf="${p.id}" title="${ps.length} screenshot${ps.length > 1 ? "s" : ""}"><img loading="lazy" src="${proofUrl(ps[ps.length - 1].key)}" alt=""><span>${ps.length}</span></button>`
    : `<button type="button" class="ib" style="width:36px;height:36px" data-pfadd="${p.id}" aria-label="Add payment screenshot" title="Add payment screenshot">${ic("cam")}</button>`; };
function tPayments(d) {
  const ms = d.milestones;
  const stSum = ms.reduce((x, y) => x + y.amount, 0), off = stSum !== d.money.total;
  return `${off ? `<div class="warnbox row sp" style="gap:12px"><span>Payment stages add up to <b>${inr(stSum)}</b> but the agreed total is <b>${inr(d.money.total)}</b>.</span><button class="btn ghost s" id="ms-fix">Balance stages</button></div>` : ""}<div class="grid2"><section class="ms-sec"><div class="row sp ms-head" style="margin-bottom:14px"><h2>Payment schedule</h2>${addBtn("ms-add", "Add stage")}</div>${ms.map((x, i) => `<div class="gl ms ${x.state}" data-fk="${x.id}">${x.due > 0 ? `<button type="button" class="ck ckb" data-ms-pay="${x.id}" aria-label="Record a payment for ${esc(x.label)}" title="Record a payment for this stage">` : d.payments.some((p) => p.milestone_id === x.id) ? `<button type="button" class="ck ckb" data-ms-undo="${x.id}" aria-label="Undo the payment for ${esc(x.label)}" title="Undo this payment">` : `<span class="ck">`}<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${x.due > 0 || d.payments.some((p) => p.milestone_id === x.id) ? "</button>" : "</span>"}<div class="t"><b>${esc(x.label)}</b><span>${x.due_date ? "Due " + fdate(x.due_date) : "No date"} · ${d.money.total ? Math.round(x.amount / d.money.total * 10000) / 100 + "%" : ""} · ${x.state === "paid" ? "paid in full" : x.state === "part" ? inr(x.paid) + " paid, " + inr(x.due) + " left" : inr(x.amount)}</span></div>${ms.length > 1 ? mvBtns(i, ms.length, "msm") : ""}<b class="num">${inr(x.amount)}</b>${x.due > 0 ? `<button class="ib" style="width:36px;height:36px" data-ms-rem="${x.id}" aria-label="Email reminder for this stage" title="Email reminder for this stage">${ic("bell")}</button><button class="ib" style="width:36px;height:36px" data-ms-wa="${x.id}" aria-label="WhatsApp reminder for this stage" title="WhatsApp reminder for this stage">${ic("wa")}</button>` : ""}<button class="ib" style="width:36px;height:36px" data-ms-edit="${x.id}" aria-label="Edit">${ic("edit")}</button>${ms.length > 1 ? `<button class="ib" style="width:36px;height:36px" data-del="milestones/${x.id}" aria-label="Delete stage">${ic("trash")}</button>` : ""}</div>`).join("") || empty("No schedule")}<div class="row ts-act" style="gap:8px;flex-wrap:wrap;margin:4px 0 0"><button class="btn ghost xs" id="ts-view">${ic("eye")} Preview</button><button class="btn ghost xs" id="ts-pdf">${ic("down")} Term sheet PDF</button><button class="btn ghost xs" id="ts-mail">${ic("mail")} Email term sheet</button><button class="btn ghost xs" id="ts-wa">${ic("wa")} WhatsApp</button><button class="btn ghost xs" id="ts-std">Apply standard schedule</button>${ms.length > 1 ? `<button class="btn ghost xs" id="ms-ord" type="button">Default order</button>` : ""}</div></section>
  <section><div class="row sp" style="margin-bottom:14px"><h2>Payments received</h2>${addBtn("pay-add", "Record payment")}</div>${d.payments.length ? `${d.payments.map((p) => `<div class="gl ms paid"><span class="ck"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="t"><b>${inr(p.amount)}</b><span>${fdate(p.received_on)} · ${esc(p.mode || "—")}${p.reference ? " · " + esc(p.reference) : ""}</span></div>${proofBtn(d, p)}${(() => { const inv = p.invoice_id && d.invoices.find((x) => x.id === p.invoice_id && x.status !== "void"); return inv ? `<button class="btn ghost xs" data-iopen="${inv.id}" title="Open the invoice for this payment">${ic("file")} Invoice #${esc(inv.number)}</button>` : `<button class="btn ghost xs" data-pinv="${p.id}" title="Make the invoice for this payment">${ic("rupee")} Make invoice</button>`; })()}<button class="ib" style="width:36px;height:36px" data-del="payments/${p.id}" aria-label="Delete">${ic("trash")}</button></div>`).join("")}` : empty("No payments yet")}${(d.proofs || []).length ? `<div class="row" style="margin-top:6px"><button class="btn ghost xs" id="pf-all">${ic("eye")} All screenshots (${d.proofs.length})</button></div>` : ""}</section></div>`;
}
function tQuotes(d) {
  return `<div class="row sp" style="margin-bottom:14px"><h2>All quotations</h2><button class="btn ghost s" id="q-new">${ic("plus")} New version</button></div>${d.quotes.length || d.websiteQuotes.length ? `<div class="gl tw"><table class="tbl"><thead><tr><th>Version</th><th>Status</th><th>Event date</th><th class="n">Subtotal</th><th class="n">Discount</th><th class="n">Total</th><th>Sent</th><th></th></tr></thead><tbody>${d.quotes.map((q) => `<tr class="r" data-qo="${q.id}"><td class="nm" data-l="Version">Quotation v${q.version}${d.booking.final_quote_id === q.id ? ' <span class="amb">· final</span>' : ""}</td><td data-l="Status">${pill(q.status)}</td><td data-l="Event">${fdate(q.event_date)}</td><td class="n" data-l="Subtotal">${inr(q.subtotal)}</td><td class="n" data-l="Discount">${q.discount_amount ? "− " + inr(q.discount_amount) : "—"}</td><td class="n" data-l="Total"><b>${inr(q.total)}</b></td><td data-l="Sent">${q.sent_at ? ftime(q.sent_at) : "—"}</td><td data-l=""><button class="btn ghost xs" data-qpdf="${q.id}">${ic("down")} PDF</button></td></tr>`).join("")}${d.websiteQuotes.map((q) => `<tr><td class="nm">Website quote rev ${q.revision}</td><td>${pill(q.status)}</td><td>${fdate(q.event_date)}</td><td class="n">—</td><td class="n">—</td><td class="n"><b>${inr(q.total)}</b></td><td>${ftime(q.created_at)}</td><td></td></tr>`).join("")}</tbody></table></div>` : empty("No quotations")}`;
}
function tInvoices(d) {
  return `<div class="row sp" style="margin-bottom:14px"><h2>Invoices</h2>${addBtn("inv-add", "New invoice")}</div>${d.invoices.length ? invoiceTable(d.invoices) : empty("No invoices yet", "Invoices are numbered KP + date, e.g. KP0906-01.")}`;
}
function tDeliver(d) {
  const dv = d.deliverables, done = dv.filter((x) => x.status === "delivered").length;
  return `<div class="row sp" style="margin-bottom:14px"><div><h2>Deliverables</h2><span class="mo">${done} of ${dv.length} delivered</span></div><div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn ghost s" id="dv-std">${ic("check")} Add standard deliverables</button><button class="btn ghost s" id="b-drv2">${ic("link")} Email Drive link</button>${addBtn("dv-add", "Add")}</div></div>
  <div class="pbar" style="margin-bottom:16px"><i data-w="${dv.length ? done / dv.length * 100 : 0}"></i></div>${dvGroups(d, dv)}`;
}
const dvItem = (x) => `<div class="dvi ${x.status === "delivered" ? "ok" : ""}"><button class="ck ${x.status === "delivered" ? "on" : ""}" data-dv-chk="${x.id}" aria-label="${x.status === "delivered" ? "Reopen" : "Mark complete"}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button><div class="t"><b>${esc(x.title)}</b><span class="mut sm">${x.status === "delivered" ? `Delivered ${fdate(x.delivered_on)}` : x.due_date ? "Due " + fdate(x.due_date) : "No due date"}${x.assignee ? " · " + esc(x.assignee) : ""}${x.link_url ? ` · <a class="amb" target="_blank" rel="noopener" href="${esc(x.link_url)}">link</a>` : ""}</span>${x.notes ? `<span class="mut sm">${esc(x.notes)}</span>` : ""}</div>${pill(x.status)}<button class="ib sm-ib" data-dv-edit="${x.id}" aria-label="Edit">${ic("edit")}</button><button class="ib sm-ib" data-del="deliverables/${x.id}" aria-label="Delete">${ic("trash")}</button></div>`;
/* Deliverables grouped by event (same layout as the Deliverables page). */
function dvGroups(d, dv) {
  if (!d.events.length && !dv.length) return empty("Nothing to deliver yet");
  const groups = [...d.events.filter((e) => e.status !== "cancelled" || dv.some((x) => x.event_id === e.id)).map((e) => ({ ev: e, items: dv.filter((x) => x.event_id === e.id) })), { ev: null, items: dv.filter((x) => !x.event_id || !d.events.some((e) => e.id === x.event_id)) }].filter((g) => g.ev || g.items.length);
  return groups.map((g) => { const dn = g.items.filter((x) => x.status === "delivered").length; const key = d.booking.id + "|" + (g.ev ? g.ev.id : "general"); return `<section class="dvg ${dvShut(key) ? "shut" : ""}" style="margin-bottom:22px"><div class="row sp" style="margin-bottom:10px"><button type="button" class="dvt" data-dvtog="${key}" aria-expanded="${!dvShut(key)}"><span class="chev">${ic("chev")}</span><span><h3 style="margin:0">${esc(g.ev ? g.ev.title : "General")}</h3><span class="mo">${g.ev && g.ev.event_date ? fdate(g.ev.event_date) + " · " : ""}${dn} of ${g.items.length} delivered</span></span></button><button class="btn ghost xs" data-dv-add-ev="${g.ev ? g.ev.id : ""}">${ic("plus")} Add</button></div><div class="dvbody">${g.items.length ? g.items.map(dvItem).join("") : `<p class="mut sm" style="padding:6px 2px">No deliverables for this event yet.</p>`}</div></section>`; }).join("");
}
function tEmails(d) { return `<h2 style="margin-bottom:14px">Emails sent to this client</h2>${d.emails.length ? `<div class="gl pad-s">${d.emails.map((e) => `<div class="li"><span class="dot-ic">${ic("mail")}</span><div class="t"><b>${esc(e.subject || e.kind)}</b><span>${esc(e.to_email)} · ${ftime(e.created_at)}${e.error ? " · " + esc(e.error) : ""}</span></div>${pill(e.status)}</div>`).join("")}</div>` : empty("No emails yet", "Quotations, invoices, reminders and Drive links appear here.")}`; }
function tNotes(d) { return `<h2 style="margin-bottom:14px">Notes</h2><div class="gl pad"><div class="fld"><textarea class="in" id="nt" placeholder="Add a note about this couple…"></textarea></div><button class="btn ghost s" id="nt-add" style="margin-top:12px">Add note</button></div><div style="margin-top:14px">${d.notes.map((n) => `<div class="gl pad-s" style="margin-bottom:10px"><div class="mo">${ftime(n.created_at)}</div><p style="margin-top:4px;white-space:pre-wrap">${esc(n.body)}</p></div>`).join("")}</div>`; }

export function invoiceTable(list, showName) {
  return `<div class="gl tw"><table class="tbl"><thead><tr><th>Invoice</th>${showName ? "<th>Billed to</th>" : ""}<th>Issued</th><th>Due</th><th class="n">This invoice</th><th class="n">Balance</th><th>Status</th><th></th></tr></thead><tbody>${list.map((i) => `<tr class="r" data-inv="${i.id}"><td class="nm" data-l="Invoice">#${esc(i.number)}</td>${showName ? `<td data-l="Billed to">${esc(i.billed_name)}</td>` : ""}<td data-l="Issued">${fdate(i.issued_on)}</td><td data-l="Due">${fdate(i.due_date)}</td><td class="n" data-l="Amount"><b>${inr(i.invoice_amount)}</b></td><td class="n" data-l="Balance">${inr(i.amount_due)}</td><td data-l="Status">${pill(i.status)}</td><td data-l=""><button class="btn ghost xs" data-ipdf="${i.id}" data-num="${esc(i.number)}">${ic("down")} PDF</button></td></tr>`).join("")}</tbody></table></div>`;
}
export function wireInvoiceRows(page, onChange) {
  page.addEventListener("click", async (e) => {
    const p = e.target.closest("[data-ipdf]"); if (p) { e.stopPropagation(); return pdf(`/invoices/${p.dataset.ipdf}/pdf`, `Invoice_${p.dataset.num}.pdf`); }
    const r = e.target.closest("[data-inv]"); if (r && !e.target.closest("button")) openInvoice(r.dataset.inv, onChange);
  });
}
export function openInvoice(id, onChange) { return openOnce("invoice", () => openInvoice0(id, onChange)); }
async function openInvoice0(id, onChange) {
  const { invoice: i } = await api.get("/invoices/" + id);
  const o = overlay({ key: "invoice", kicker: "Invoice", title: "#" + esc(i.number), body: `${i.from_payment ? `<div class="inv-stage"><span class="l">Payment for</span><b>${esc(i.from_payment.stage || "Payment (no stage chosen)")}</b><span class="mut sm">${inr(i.from_payment.amount)} · received ${fdate(i.from_payment.received_on)}${i.from_payment.mode ? " · " + esc(i.from_payment.mode) : ""}</span>${i.from_payment.stage ? `<span class="inv-part ${i.from_payment.left > 0 ? "part" : "full"}">${i.from_payment.left > 0 ? `Part payment · ${inr(i.from_payment.left)} still due on this stage` : "Stage paid in full"}</span>` : ""}</div>` : ""}<div class="inv-paper"><div class="g3"><div><div class="l">Billed to</div><b>${esc(i.billed_name)}</b><div class="l">${esc([i.billed_city, i.billed_phone].filter(Boolean).join(" · "))}</div><div class="l">${esc(i.billed_email || "No email on file")}</div></div><div><div class="l">Issued</div><b>${fdate(i.issued_on)}</b><div class="l" style="margin-top:8px">Due</div><b>${fdate(i.due_date)}</b></div><div><div class="l" style="text-align:right">Invoice of</div><div class="amt">${inr(i.invoice_amount)}</div></div></div><hr>
    <div class="rw"><span>Total amount</span><b>${inr(i.total_amount)}</b></div>${i.discount_amount ? `<div class="rw"><span>Discount</span><b>− ${inr(i.discount_amount)}</b></div>` : ""}<div class="rw"><span>Paid amount</span><b>${inr(i.paid_amount)}</b></div><hr><div class="rw"><b>Amount due</b><b style="color:#fba677">${inr(i.amount_due)}</b></div></div>
    <div class="fgrid" style="margin-top:16px"><div class="fld"><label>Due date</label><input class="in date" id="idue" value="${esc(i.due_date || "")}"></div><div class="fld"><label>Invoice amount ₹</label>${i.from_payment ? `<input class="in" id="iamt" type="number" value="${i.invoice_amount}" readonly aria-readonly="true" style="opacity:.75"><p class="mut sm" style="margin:6px 0 0">From the ${inr(i.from_payment.amount)} payment of ${fdate(i.from_payment.received_on)}. To change it, edit the payment.</p>` : `<input class="in" id="iamt" type="number" min="1" inputmode="numeric" value="${i.invoice_amount}"><p class="mut sm" id="iamt-w" style="margin:6px 0 0">${inr(i.invoice_amount)}</p>`}</div></div>`,
    /* two even rows, all buttons in the same style: [delete] Download Save / WhatsApp Email */
    footer: `<div class="inv-f"><div><button class="btn danger s" id="idel" aria-label="Delete invoice">${ic("trash")}</button><button class="btn ghost" id="ipdf">${ic("down")} Download</button><button class="btn ghost" id="isave">${ic("check")} Save</button></div><div><button class="btn ghost" id="iwa">${ic("wa")} WhatsApp</button><button class="btn ghost" id="isend">${ic("send")} Email</button></div></div>` });
  attachDates(o.box); const done = () => { o.close(); onChange?.(); };
  $("#ipdf", o.box).onclick = () => pdf(`/invoices/${id}/pdf`, `Invoice_${i.number}.pdf`);
  /* the amount is shown as ₹ while typing, so an extra 0 stands out; a big change (double or more, half or less) asks first */
  const am = $("#iamt", o.box), amW = $("#iamt-w", o.box); if (amW) am.addEventListener("input", () => { amW.textContent = +am.value > 0 ? inr(+am.value) : "Enter an amount"; });
  $("#isave", o.box).onclick = async (e) => { const n = Math.round(+am.value || 0), was = i.invoice_amount;
    if (!i.from_payment && n !== was) { if (n <= 0) return toast("Enter an amount above zero.", true);
      if ((n >= was * 2 || n <= was / 2) && !(await confirmBox({ title: "Change the invoice amount?", message: `From <b>${inr(was)}</b> to <b>${inr(n)}</b>. Please check the number before saving.`, confirm: "Yes, change it" }))) return; }
    act(e.currentTarget, async () => { await api.patch("/invoices/" + id, { due_date: $("#idue", o.box).value, ...(i.from_payment ? {} : { invoice_amount: n }) }); if (!i.from_payment) i.invoice_amount = n; onChange?.(); }, "Invoice updated"); };   /* stays open; the screen behind refreshes */
  $("#iwa", o.box).onclick = () => waSend({ kind: "invoice", id, label: "#" + i.number, title: "Invoice on WhatsApp", after: () => onChange?.() });
  $("#isend", o.box).onclick = async (e) => { const btn = e.currentTarget; const to = await chooseRecipient("invoice", id, "email", { value: i.billed_email || "" }); if (!to) return;
    act(btn, async () => { await api.post(`/invoices/${id}/send`, to.value ? { to: to.value } : {}); done(); }, "Invoice emailed with PDF"); };
  /* An invoice made for a payment goes together with that payment (the stage unticks); one you made by hand goes alone. */
  $("#idel", o.box).onclick = async () => { let pays = []; try { pays = ((await api.get("/bookings/" + i.booking_id)).payments || []).filter((p) => p.invoice_id === id); } catch {}
    const amt = pays.reduce((n, p) => n + p.amount, 0);
    if (await confirmBox({ title: "Delete invoice?", message: pays.length ? `Invoice #${esc(i.number)} is for the ${inr(amt)} payment received on ${fdate(pays[0].received_on)}. Deleting it also removes that payment, and its stage will be unticked. Both move to the Recycle bin, where you can restore them together.` : `Invoice #${esc(i.number)} moves to the Recycle bin. You can restore or permanently delete it there.`, confirm: pays.length ? "Delete both" : "Move to recycle bin", danger: true })) {
      try { await api.delete("/invoices/" + id); toast(pays.length ? "Invoice and its payment moved to the Recycle bin" : "Moved to the Recycle bin"); done(); } catch (er) { toast(errMsg(er), true); } } };
}

/* ---------- booking actions ---------- */
function wireBooking(page, d, redraw) {
  const bid = d.booking.id, c = d.client, ok = async (fn, msg) => { try { await fn(); if (msg) toast(msg); reload(); } catch (e) { toast(errMsg(e), true); throw e; } };
  const crud = (kind, title, fields, row, extraDefaults = {}) => formModal({ title: (row ? "Edit " : "Add ") + title, kicker: "Booking", fields, values: row ? { ...row, ...(kind === "milestones" && d.money.total ? { pct: Math.round(row.amount / d.money.total * 10000) / 100 } : {}) } : extraDefaults, onOpen: kind === "milestones" ? (form) => { const T = d.money.total, am = form.elements.amount, pc = form.elements.pct; pc.oninput = () => { if (pc.value !== "") am.value = Math.round(T * (+pc.value) / 100); }; am.oninput = () => { pc.value = T && am.value !== "" ? Math.round(+am.value / T * 10000) / 100 : ""; };
    const k = row ? d.milestones.findIndex((x) => x.id === row.id) : -1; termWording(form, { total: () => T, isFirst: k === 0, isLast: k >= 0 && k === d.milestones.length - 1 }); } : undefined, onSubmit: (v) => ok(() => (row ? api.patch(`/bookings/${bid}/${kind}/${row.id}`, v) : api.post(`/bookings/${bid}/${kind}`, v)), kind === "milestones" ? finalMsg(row, v) : "Saved") });
  /* Payment stages: the Final stage takes what's left, same short message as the quotation term sheet */
  const finalMsg = (row, v) => { const ms = d.milestones, T = d.money.total; let fi = -1; for (let k = ms.length - 1; k >= 0; k--) if (/\bfinal\b/i.test(ms[k].label)) { fi = k; break; } if (fi < 0) fi = ms.length - 1;
    const fin = ms[fi]; if (!fin || !T || (row && row.id === fin.id)) return "Saved";
    const left = T - ms.reduce((a, x) => a + (x.id === fin.id ? 0 : row && x.id === row.id ? Math.round(+v.amount || 0) : x.amount), 0) - (row ? 0 : Math.round(+v.amount || 0));
    return left >= 0 && left !== fin.amount ? `Final stage is now ${Math.round(left / T * 10000) / 100}%` : "Saved"; };
  const FE = [{ name: "title", label: "Event", required: true, full: true }, { name: "event_date", label: "Date", type: "date" }, { name: "start_time", label: "Start time", placeholder: "e.g. 7:30 AM" }, { name: "venue", label: "Venue" }, { name: "city", label: "City" }, { name: "status", label: "Status", type: "select", options: [["planned", "Planned"], ["done", "Done"], ["cancelled", "Cancelled"]] }, { name: "team_notes", label: "Team notes", type: "textarea", full: true }];
  const FM = [{ name: "label", label: "Stage", required: true }, { name: "pct", label: "% of total", type: "number", step: "0.01", max: "100", placeholder: "e.g. 30" }, { name: "amount", label: "Amount ₹", type: "number", required: true }, { name: "due_date", label: "Due / expected date (internal, not on term sheet)", type: "date" }, { name: "terms", label: "Term sheet wording", type: "textarea", full: true }];
  const FP = [{ name: "amount", label: "Amount ₹", type: "number", required: true }, { name: "received_on", label: "Received on", type: "date", required: true }, { name: "mode", label: "Mode", type: "select", options: ["UPI", "Bank transfer", "Cash", "Cheque", "Card"] }, { name: "reference", label: "Reference / UTR" }, { name: "note", label: "Note", full: true }];
  const FD = (() => [{ name: "title", label: "Deliverable", required: true, full: true }, { name: "kind", label: "Type", type: "select", options: [["album", "Album"], ["photos", "Photos"], ["video", "Video"], ["reel", "Reel"], ["teaser", "Teaser"], ["other", "Other"]] }, { name: "status", label: "Status", type: "select", options: [["pending", "Pending"], ["in_progress", "In progress"], ["ready", "Ready"], ["delivered", "Delivered"]] }, { name: "due_date", label: "Due date", type: "date" }, { name: "event_id", label: "For event", type: "select", options: [["", "General (whole booking)"], ...d.events.map((e) => [e.id, e.title + (e.event_date ? " · " + fshort(e.event_date) : "")])] }, { name: "assignee", label: "Assigned to" }, { name: "delivered_on", label: "Delivered on", type: "date" }, { name: "link_url", label: "Link (https://…)", full: true }, { name: "notes", label: "Notes", full: true }])();
  const FC = (c) => [{ name: "component", label: "Component", type: "select", options: Object.entries(COMP) }, { name: "label", label: "Name of this cost", showIf: ["component", "other"], placeholder: "e.g. Drone pilot, Printing", full: true }, { name: "planned_amount", label: "Planned ₹", type: "number" }, { name: "actual_amount", label: "Actual ₹ (blank = planned)", type: "number" }, { name: "payee", label: "Paid to" }, { name: "paid_amount", label: "Paid so far ₹", type: "number" }, { name: "paid_on", label: "Last paid on", type: "date" }, { name: "notes", label: "Notes", full: true }];
  const nextMs = d.milestones.find((m) => m.due > 0);

  $("#b-inv", page).onclick = () => formModal({ title: "New invoice", kicker: "Invoice", submit: "Create invoice", fields: [{ name: "invoice_amount", label: "Invoice amount ₹", type: "number", required: true, value: nextMs?.due || d.money.due }, { name: "due_date", label: "Due date", type: "date", value: nextMs?.due_date || "" }, { name: "event_label", label: "Event label", value: d.booking.event_type || "Wedding" }, { name: "notes", label: "Note", full: true }],
    onSubmit: async (v) => { const r = await api.post("/invoices", { booking_id: bid, ...v }); toast("Invoice #" + r.number + " created"); TAB = "invoices"; reload(); } });
  $("#wq-use", page)?.addEventListener("click", async () => {
    const w = d.pendingWebsiteQuote, m = d.money, mode = await pickOption({ title: "Use this website quotation", kicker: "New quote " + inr(w.total), message: `This booking is <b>${inr(m.total)}</b>. Payments already recorded stay as they are.`,
      options: [{ id: "replace", label: "Replace the booking with this quote", hint: "Total becomes " + inr(w.total) + "; events no longer in the quote are marked cancelled, not deleted" }, { id: "add", label: "Add it to this booking", hint: "Total becomes " + inr(m.total + w.total) + "; its events are added" }, { id: "new", label: "Create a separate booking", hint: "For a different wedding or shoot" }] });
    if (!mode) return;
    try { const r = await api.post(`/bookings/${bid}/apply-quote`, { quote_id: w.id, mode }); toast(mode === "new" ? "New booking created" : "Booking updated — consider creating a new term sheet"); if (mode === "new") go("/bookings/" + r.booking_id); else reload(); } catch (e) { toast(errMsg(e), true); }
  });
  /* Reminders: choose which payment stage (or the total balance) to remind about. */
  const stageText = (ms) => ms ? `${inr(ms.due)} is due for "${ms.label}"${ms.paid > 0 ? ` (${inr(ms.paid)} of ${inr(ms.amount)} already received)` : ""}` : `a balance of ${inr(d.money.due)} is due`;
  const pickStage = (verb) => { const open = d.milestones.filter((m) => m.due > 0); if (!open.length && d.money.due <= 0) { toast("Nothing is due on this booking.", true); return Promise.resolve(null); }
    return pickOption({ title: verb, kicker: c.name, message: "Which payment is this about?", options: [...open.map((m) => ({ id: m.id, label: m.label, hint: m.paid > 0 ? `${inr(m.due)} left of ${inr(m.amount)}` : inr(m.amount) })), { id: "__all", label: "Total balance", hint: inr(d.money.due) }] }); };
  const sendRem = (btn, id) => { if (!c.email) return toast("No email on file — add one under Edit first.", true); const ms = id === "__all" ? null : d.milestones.find((m) => m.id === id);
    (async () => { const to = await chooseRecipient("reminder", bid, "email", { value: c.email }); if (!to) return; if (await confirmBox({ title: "Send payment reminder?", message: `Emails ${esc(to.value)} a reminder: ${esc(stageText(ms))}, with your payment details.`, confirm: "Send reminder" })) act(btn, async () => { await api.post(`/bookings/${bid}/remind`, { ...(ms ? { milestone_id: ms.id } : { all: true }), to: to.value }); reload(); }, "Payment reminder sent"); })(); };
  const waRem = (id) => { const ms = id === "__all" ? null : d.milestones.find((m) => m.id === id); waSend({ kind: "reminder", id: bid, milestone_id: id, label: ms ? ms.label : "Total balance", title: "Payment reminder on WhatsApp", after: refresh }); };
  /* Payment reminder: pick the payment, then WhatsApp or email. With nothing due, it offers to open their WhatsApp chat. */
  $("#b-rem", page).onclick = async (e) => { const btn = e.currentTarget;
    if (d.money.due <= 0) { const ch = await pickOption({ title: "Nothing is due", kicker: c.name, message: "Every payment on this booking is received.", options: [{ id: "wa", label: "Open WhatsApp chat", hint: "Opens the chat with “Hi " + esc(firstName(c.name)) + ",” so you can type your own" }] });
      if (ch) waCompose({ phone: c.phone, name: c.name, text: `Hi ${firstName(c.name)},\n\n` }); return; }
    const id = await pickStage("Remind about which payment?"); if (!id) return;
    const ms = id === "__all" ? null : d.milestones.find((m) => m.id === id);
    await new Promise((r) => setTimeout(r, 260));   /* let the first sheet slide away */
    const how = await pickOption({ title: "Send the reminder by", kicker: ms ? ms.label : "Total balance", message: esc(stageText(ms)) + ".", options: [{ id: "wa", label: "WhatsApp", hint: "Opens their chat with the ready message; you press Send" }, { id: "mail", label: "Email", hint: c.email ? "Sends to " + esc(c.email) : "No email on file — add one under Edit first" }] });
    if (how === "wa") waRem(id); else if (how === "mail") sendRem(btn, id); };
  page.addEventListener("click", (e) => { const r = e.target.closest("[data-ms-rem]"); if (r) return sendRem(r, r.dataset.msRem); const w = e.target.closest("[data-ms-wa]"); if (w) waRem(w.dataset.msWa); });
  /* Drive link: which events it is for (in booking order) and what is in it, so the message says e.g. "Your Engagement & Haldi photos are ready". */
  const evNames = [...new Set(d.events.filter((e) => e.status !== "cancelled").map((e) => e.title).filter(Boolean))], evPicked = () => $$("#dve .on").map((x) => x.dataset.ev);
  const drive = () => formModal({ title: "Send Drive link", kicker: "Deliverables", submit: "Email links", fields: [{ name: "links", label: "Google Drive links (one per line)", type: "textarea", full: true, required: true, placeholder: "https://drive.google.com/…" }, { name: "content", label: "What's in the link", type: "select", full: true, options: [["photos", "Photos"], ["videos", "Videos"], ["highlights", "Highlights video"], ["both", "Photos & videos"]] }, { name: "note", label: "Personal note", type: "textarea", full: true }], extra: (evNames.length ? `<div class="fld" style="margin-top:14px"><label>Which event (tick one or more)</label><div class="chips" id="dve">${evNames.map((n) => `<button type="button" class="chip" data-ev="${esc(n)}">${esc(n)}</button>`).join("")}</div></div>` : "") + (d.deliverables.length ? `<div class="fld" style="margin-top:14px"><label>Mark as delivered</label><div class="chips" id="dvs">${d.deliverables.filter((x) => x.status !== "delivered").map((x) => `<button type="button" class="chip" data-id="${x.id}">${esc(x.title)}</button>`).join("") || '<span class="mut sm">Everything already delivered</span>'}</div></div>` : ""),
    onOpen: (form, o) => { const w = document.createElement("button"); w.type = "button"; w.className = "btn ghost"; w.innerHTML = `${ic("wa")} WhatsApp`; $("[data-s]", o.box).before(w);
      w.onclick = () => { if (!form.reportValidity()) return; const v = readForm(form), links = v.links.split(/\s+/).filter(Boolean), ids = $$("#dvs .on").map((x) => x.dataset.id); o.close();
        waSend({ kind: "drive", id: bid, links, note: v.note, events: evPicked(), content: v.content, deliverable_ids: ids, title: "Drive link on WhatsApp", after: reload }); }; },
    onSubmit: async (v) => { const ids = $$("#dvs .on").map((x) => x.dataset.id); await api.post(`/bookings/${bid}/drive-link`, { links: v.links.split(/\s+/).filter(Boolean), note: v.note, events: evPicked(), deliverable_ids: ids }); toast("Drive link emailed"); reload(); } });
  document.addEventListener("click", function h(e) { if (!document.body.contains(page)) return document.removeEventListener("click", h); const x = e.target.closest("#dvs .chip, #dve .chip"); if (x) x.classList.toggle("on"); });
  $("#b-drv", page).onclick = drive;
  $("#b-edit", page).onclick = () => { const o = formModal({ title: "Edit booking", kicker: c.name, fields: [{ name: "name", label: "Client name", required: true }, { name: "partner_name", label: "Partner" }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" }, { name: "city", label: "City" }, { name: "status", label: "Status", type: "select", options: [["booked", "Booked"], ["in_progress", "In progress"], ["completed", "Completed"], ["cancelled", "Cancelled"]] }, { name: "title", label: "Booking title", full: true }], values: { ...c, status: d.booking.status, title: d.booking.title },
    onSubmit: async (v) => { await api.patch("/clients/" + c.id, { name: v.name, partner_name: v.partner_name, phone: v.phone, email: v.email, city: v.city }); await api.patch("/bookings/" + bid, { status: v.status, title: v.title }); toast("Saved"); reload(); } });
    const del = document.createElement("button"); del.className = "btn danger s"; del.innerHTML = `${ic("trash")} Delete couple`; del.style.marginRight = "auto"; $(".ov-f", o.box).prepend(del);
    del.onclick = () => delCouple(() => o.close()); };
  /* Delete couple: the same as Edit › Delete couple — everything for this couple goes to the Recycle bin. */
  const delCouple = async (closeFn) => { if (await confirmBox({ title: `Delete ${esc(c.name)}?`, message: "Moves this couple, booking, events, costs, payments, invoices, quotations and notes (and the website enquiry) to the Recycle bin. Nothing is lost until you delete it there.", confirm: "Move to recycle bin", danger: true, check: "I understand this moves everything for this couple to the Recycle bin." })) { try { await api.delete("/clients/" + c.id); toast("Moved to the Recycle bin"); closeFn?.(); go("/bookings"); } catch (er) { toast(errMsg(er), true); } } };
  $("#b-del", page).onclick = () => delCouple();

  /* Record payment: from the button, or from a stage's tick (then it is filled with what is left on that stage and linked to it). */
  /* While saving, the Save button says what is happening ("Saving payment…", "Uploading screenshot 1 of 2…"), so the screen never looks stuck. */
  const payForm = (st) => { let pk, sb; formModal({ title: st ? "Payment for " + st.label : "Add payment", kicker: "Booking", fields: FP, values: { received_on: ymd(), mode: "UPI", amount: (st ? st.due : nextMs?.due) || "" }, extra: pickerHtml(), onOpen: (f, o) => { pk = wirePicker(o.box); sb = $("[data-s]", o.box); },
      onSubmit: async (v) => { const say = (t) => { if (sb) { sb.innerHTML = `<span class="bspin" aria-hidden="true"></span> ${t}`; sb.style.opacity = 1; } };
        if (st) v.milestone_id = st.id; say("Saving payment…"); const r = await api.post(`/bookings/${bid}/payments`, v); const fs = pk ? pk.files() : []; let upErr = "";
        if (fs.length && r.id) { say(fs.length > 1 ? `Uploading screenshot 1 of ${fs.length}…` : "Uploading screenshot…");
          try { await uploadProofs(bid, r.id, fs, (n) => { if (n < fs.length) say(`Uploading screenshot ${n + 1} of ${fs.length}…`); }); } catch (er) { upErr = er.message || "upload failed"; } }
        toast(upErr ? "Payment recorded. The screenshot didn't upload, please add it again from the payment." : r.invoice_number ? "Payment recorded and invoice created" : "Payment recorded", !!upErr); reload(); } }); };
  /* Tap a ticked stage: undo its payment. The payment and its invoice go to the Recycle bin together and the stage unticks. */
  const invOf = (p) => d.invoices.find((i) => i.id === p.invoice_id && i.status !== "void");
  const undoStage = async (st) => { const ps = d.payments.filter((p) => p.milestone_id === st.id); if (!ps.length) return;
    let p = ps[0];
    if (ps.length > 1) { const pick = await pickOption({ title: "Undo which payment?", kicker: st.label, options: ps.map((x) => ({ id: x.id, label: `${inr(x.amount)} · ${fdate(x.received_on)}`, hint: x.mode || "" })) }); if (!pick) return; p = ps.find((x) => x.id === pick); }
    const inv = invOf(p);
    if (await confirmBox({ title: "Undo this payment?", message: `${inr(p.amount)} received on ${fdate(p.received_on)}${inv ? ` and its invoice #${esc(inv.number)}` : ""} will move to the Recycle bin, and <b>${esc(st.label)}</b> will be unticked. You can restore it from the Recycle bin.`, confirm: "Undo payment", danger: true }))
      ok(() => api.delete(`/bookings/${bid}/payments/${p.id}`, { proofs: "delete" }), "Payment undone and moved to the Recycle bin"); };
  /* Payment stages in a new order: they slide into place at once, the order is saved, then the page refreshes quietly. */
  const moveStages = async (ids) => {
    const sec = $(".ms-sec", page), anchor = sec && $(".ts-act", sec); if (!anchor) return;
    await flip(".ms-sec > .gl.ms[data-fk]", () => ids.forEach((id) => { const r = sec.querySelector(`:scope > .gl.ms[data-fk="${id}"]`); if (r) sec.insertBefore(r, anchor); }));
    try { await api.post(`/bookings/${bid}/stage-order`, { ids }); } catch (er) { toast(errMsg(er), true); }
    setTimeout(reload, 340);
  };
  page.addEventListener("click", async (e) => {
    const t = e.target, q = (s) => t.closest(s);
    if (q("#ev-add")) crud("events", "event", FE, null, { status: "planned" });
    else if (q("[data-ev-edit]")) crud("events", "event", FE, d.events.find((x) => x.id === q("[data-ev-edit]").dataset.evEdit));
    else if (q("#ms-add")) crud("milestones", "stage", FM);
    else if (q("#ts-wa")) waSend({ kind: "term", id: bid, title: "Term sheet on WhatsApp", after: refresh });
    else if (q("#dv-std")) { (async () => { if (await confirmBox({ title: "Add standard deliverables?", message: "Adds the standard deliverables for each event in this booking (photos, videos, albums). Nothing existing is changed or removed.", confirm: "Add" })) act(q("#dv-std"), async () => { const r = await api.post(`/bookings/${bid}/standard-deliverables`, {}); toast(r.added ? `${r.added} deliverables added` : "Already up to date"); reload(); }); })(); }
    else if (q("#ts-view")) { const sent = d.emails.find((e) => e.kind === "term_sheet" && e.status !== "failed"); overlay({ kicker: "Term sheet", title: "Payment Schedule & Terms", wide: true, body: `<p class="mut sm" style="margin-bottom:12px">For ${esc(c.name)} · agreed total <b>${inr(d.money.total)}</b>${sent ? ` · last emailed ${ftime(sent.created_at)} to ${esc(sent.to_email)}` : " · not emailed yet"}</p>${d.termPreview.map((x) => `<div class="gl pad-s" style="margin-bottom:10px"><div class="row sp"><b>${esc(x.title)}</b><b class="num">${inr(x.amount)}</b></div><p class="mut sm" style="margin-top:6px">${esc(x.sentence)}</p></div>`).join("")}`, footer: `<button class="btn ghost" data-x2>Close</button>` }).box.querySelector("[data-x2]").onclick = (ev) => ev.target.closest(".modal").querySelector("[data-x]").click(); }
    else if (q("#ts-pdf")) pdf(`/bookings/${bid}/term-sheet`, `Payment_Schedule_Terms_${c.name}.pdf`);
    else if (q("#ts-mail")) { const btn = q("#ts-mail"); (async () => { if (!c.email) return toast("No email on file — add one under Edit first.", true); const to = await chooseRecipient("term", bid, "email", { value: c.email }); if (!to) return; if (await confirmBox({ title: "Email term sheet?", message: `Sends the Payment Schedule & Terms PDF to ${esc(to.value)}.`, confirm: "Send" })) act(btn, async () => { await api.post(`/bookings/${bid}/term-sheet`, { to: to.value }); reload(); }, "Term sheet sent"); })(); }
    else if (q("#ts-std")) { (async () => { if (await confirmBox({ title: "Apply standard schedule?", message: "Replaces the current payment stages with the standard split for this booking's events (10% advance, then by event). Recorded payments stay, but are no longer linked to a stage.", confirm: "Apply", danger: true })) ok(() => api.post(`/bookings/${bid}/standard-schedule`, {}), "Standard schedule applied"); })(); }
    else if (q("[data-msm-up],[data-msm-dn]")) { const b = q("[data-msm-up],[data-msm-dn]"), ids = d.milestones.map((x) => x.id), i = +(b.dataset.msmUp ?? b.dataset.msmDn), j = b.dataset.msmUp !== undefined ? i - 1 : i + 1; if (j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; moveStages(ids); } }
    else if (q("#ms-ord")) { const isF = (l) => /\bfinal\b/i.test(l || ""), rk = (x) => /\badvance\b/i.test(x.label || "") ? 0 : isF(x.label) ? 2 : 1;
      const ids = d.milestones.map((x, i) => [x, i]).sort((a, b) => rk(a[0]) - rk(b[0]) || a[1] - b[1]).map((x) => x[0].id);
      if (ids.every((id, i) => id === d.milestones[i].id)) toast("Already in the default order"); else moveStages(ids); }
    else if (q("#ms-fix")) ok(() => api.patch(`/bookings/${bid}`, { agreed_total: d.booking.agreed_total }), "Stages balanced");
    else if (q("[data-ms-edit]")) crud("milestones", "stage", FM, d.milestones.find((x) => x.id === q("[data-ms-edit]").dataset.msEdit));
    else if (q("#pay-add")) payForm(null);
    else if (q("[data-iopen]")) openInvoice(q("[data-iopen]").dataset.iopen, reload);   /* same invoice popup as the Invoices tab */
    else if (q("[data-ms-undo]")) undoStage(d.milestones.find((x) => x.id === q("[data-ms-undo]").dataset.msUndo));
    else if (q("[data-ms-pay]")) payForm(d.milestones.find((x) => x.id === q("[data-ms-pay]").dataset.msPay));
    else if (q("[data-pf]")) { const pid = q("[data-pf]").dataset.pf, p = d.payments.find((x) => x.id === pid);
      openViewer({ items: (d.proofs || []).filter((x) => x.payment_id === pid), sub: () => `${inr(p.amount)} · ${fdate(p.received_on)}${p.mode ? " · " + p.mode : ""}`, onChanged: () => reload(), addFor: { bid, pid } }); }
    else if (q("[data-pfadd]")) { const pid = q("[data-pfadd]").dataset.pfadd, inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
      inp.onchange = async () => { const fs = [...inp.files]; if (!fs.length) return; toast(`Uploading ${fs.length > 1 ? fs.length + " screenshots" : "screenshot"}…`); try { const n = await uploadProofs(bid, pid, fs); toast(`${n} screenshot${n > 1 ? "s" : ""} saved`); reload(); } catch (er) { toast(er.message || "Upload failed. Please try again.", true); } };
      inp.click(); }
    else if (q("#pf-all")) openAll(d, () => reload());
    else if (q("[data-pinv]")) { const btn = q("[data-pinv]"); act(btn, async () => { const r = await api.post(`/bookings/${bid}/payments/${btn.dataset.pinv}/invoice`, {}); toast(`Invoice #${r.number} ${r.matched ? "marked as paid" : "created"}`); reload(); }); }
    /* invoice download buttons ([data-ipdf]) are handled once by wireInvoiceRows on this page */
    else if (q("[data-dv-chk]")) { const x = d.deliverables.find((y) => y.id === q("[data-dv-chk]").dataset.dvChk);
      if (x.status === "delivered") { (async () => { if (await confirmBox({ title: "Reopen this deliverable?", message: "It goes back to pending.", confirm: "Reopen" })) ok(() => api.patch(`/bookings/${bid}/deliverables/${x.id}`, { status: "pending", delivered_on: null }), "Reopened"); })(); }
      else formModal({ title: "Mark as delivered", kicker: `${c.name} · ${x.title}`, submit: "Mark complete", fields: [{ name: "delivered_on", label: "Delivered on", type: "date", required: true, value: ymd() }, { name: "link_url", label: "Delivery link (Drive etc.)", full: true }, { name: "assignee", label: "Delivered by" }, { name: "notes", label: "Notes", full: true }], values: { link_url: x.link_url, assignee: x.assignee, notes: x.notes }, onSubmit: (v) => ok(() => api.patch(`/bookings/${bid}/deliverables/${x.id}`, { ...v, status: "delivered" }), "Marked as delivered") }); }
    else if (q("[data-dv-add-ev]")) crud("deliverables", "deliverable", FD, null, { status: "pending", kind: "photos", event_id: q("[data-dv-add-ev]").dataset.dvAddEv });
    else if (q("#dv-add")) crud("deliverables", "deliverable", FD, null, { status: "pending", kind: "album" });
    else if (q("[data-dv-edit]")) crud("deliverables", "deliverable", FD, d.deliverables.find((x) => x.id === q("[data-dv-edit]").dataset.dvEdit));
    else if (q("#b-drv2")) drive();
    else if (q("[data-cdel]")) { const row = d.costs.find((x) => x.id === q("[data-cdel]").dataset.cdel), nm = cname(row), paid = row.paid_amount || 0;   /* remove a component this booking doesn't need (Dec 2026) */
      if (await confirmBox({ title: `Remove ${nm}?`, message: `${paid > 0 ? `${inr(paid)} paid for it will be removed from expenses too. ` : ""}This can't be undone, but you can add it again anytime with “Add other cost”.`, confirm: "Remove", danger: true }))
        ok(() => api.delete(`/bookings/${bid}/costs/${row.id}`), `${nm} removed`); }
    else if (q("[data-paid]")) { const row = d.costs.find((x) => x.id === q("[data-paid]").dataset.paid), cost = row.actual_amount ?? row.planned_amount, left = Math.max(0, cost - (row.paid_amount || 0));
      formModal({ title: "Mark expense paid", kicker: cname(row), submit: "Save payment", fields: [{ name: "amt", label: `Amount paid now ₹ (${inr(left)} left of ${inr(cost)})`, type: "number", required: true }, { name: "paid_on", label: "Paid on", type: "date", required: true }, { name: "payee", label: "Paid to" }], values: { amt: left, paid_on: ymd(), payee: row.payee || "" },
        onSubmit: async (v) => { const amt = Math.round(Number(v.amt) || 0); if (amt <= 0) throw new Error("Enter the amount you paid."); await api.patch(`/bookings/${bid}/costs/${row.id}`, { paid_amount: (row.paid_amount || 0) + amt, paid_on: v.paid_on, payee: v.payee || row.payee || "" }); toast("Expense marked paid"); reload(); } }); }
    else if (q("#cost-add")) crud("costs", "cost", FC(), null, { component: "other" });
    else if (q("[data-cost]")) { const row = d.costs.find((x) => x.id === q("[data-cost]").dataset.cost); crud("costs", cname(row), FC(), row); }
    else if (q("#inv-add")) $("#b-inv", page).click();
    else if (q("[data-del]") && q("[data-del]").dataset.del.startsWith("payments/") && (d.proofs || []).some((x) => x.payment_id === q("[data-del]").dataset.del.split("/")[1])) {
      const pid = q("[data-del]").dataset.del.split("/")[1], n = d.proofs.filter((x) => x.payment_id === pid).length;
      const ch = await pickOption({ title: "Delete this payment?", kicker: `${n} screenshot${n > 1 ? "s" : ""} attached`, message: "The payment and its invoice move to the Recycle bin, and the stage unticks. What should happen to its screenshots?",
        options: [{ id: "keep", label: "Delete payment, keep screenshots", hint: "They stay under “All screenshots” for this couple" }, { id: "delete", label: "Delete payment and its screenshots", hint: "Everything goes to the Recycle bin together (you can restore it)" }, { id: "", label: "Cancel" }] });
      if (ch) ok(() => api.delete(`/bookings/${bid}/payments/${pid}`, { proofs: ch }), "Payment and its invoice moved to the Recycle bin"); }
    else if (q("[data-del]") && q("[data-del]").dataset.del.startsWith("payments/")) { const p = d.payments.find((x) => x.id === q("[data-del]").dataset.del.split("/")[1]); const inv = p && invOf(p);
      if (p && await confirmBox({ title: "Delete this payment?", message: `${inr(p.amount)} received on ${fdate(p.received_on)}${inv ? ` and its invoice #${esc(inv.number)}` : ""} will move to the Recycle bin, and its stage will be unticked. You can restore it from the Recycle bin.`, confirm: "Delete payment", danger: true }))
        ok(() => api.delete(`/bookings/${bid}/payments/${p.id}`, { proofs: "delete" }), "Payment and its invoice moved to the Recycle bin"); }
    else if (q("[data-del]")) { const [k, id] = q("[data-del]").dataset.del.split("/"); if (await confirmBox({ title: "Delete this entry?", message: "It will be removed from the database.", confirm: "Delete", danger: true })) ok(() => api.delete(`/bookings/${bid}/${k}/${id}`), "Deleted"); }
    else if (q("#nt-add")) { const v = $("#nt", page).value.trim(); if (v) ok(() => api.post(`/bookings/${bid}/notes`, { body: v }), "Note added"); }
    else if (q("[data-qpdf]")) { e.stopPropagation(); pdf(`/quotes/${q("[data-qpdf]").dataset.qpdf}/pdf`, "Quotation.pdf"); }
    else if (q("[data-qo]")) go("/quotes/" + q("[data-qo]").dataset.qo);
    else if (q("#q-new")) { const latest = d.quotes[0]; try { const r = await api.post("/quotes", { client_id: c.id, ...(latest ? { copy_from: latest.id } : {}) }); go("/quotes/" + r.id); } catch (er) { toast(errMsg(er), true); } }
  });
  wireInvoiceRows(page, reload);
  const hl = (e, on) => { const r = e.target.closest?.(".crow"); if (!r) return; const id = r.querySelector("[data-cost]")?.dataset.cost || r.dataset.cost; const k = $(`.ckey-r[data-cid="${id}"]`, page); const i = k ? +k.dataset.k : -1; $$(".donut circle[data-i]", page).forEach((s) => (s.style.opacity = !on || +s.dataset.i === i ? 1 : .25)); r.classList.toggle("hl", on); };
  page.addEventListener("mouseover", (e) => hl(e, true)); page.addEventListener("mouseout", (e) => hl(e, false));
  /* Cost split (Dec 2026): tap a colour in the circle or a line in the key – that block stays bright, the middle shows its share
     (and for a cost, how much is paid); tap it again or anywhere else to go back. */
  let picked = null;
  const pick = (i) => {
    const box = $(".csplit", page); if (!box) return; const center = $(".donut .c", box); if (!center) return;
    center.dataset.orig ??= center.innerHTML; picked = i;
    $$(".donut circle[data-i]", box).forEach((c) => { const on = i == null || +c.dataset.i === i; c.style.opacity = on ? 1 : .2; c.classList.toggle("sel", i != null && on); });
    $$(".donut circle[data-j]", box).forEach((c) => { c.style.opacity = i == null || +c.dataset.j === i ? "" : .15; });
    $$(".donut circle[data-cash]", box).forEach((c) => { c.style.opacity = i == null ? "" : .25; });
    /* soft glow only under the tapped slice, in its own colour */
    $$(".donut circle.pglow", box).forEach((c) => c.remove());
    const sel = i == null ? null : $(`.donut circle.rm[data-i="${i}"]`, box);
    if (sel) { const g = sel.cloneNode(); g.removeAttribute("data-i"); g.setAttribute("class", sel.getAttribute("class").replace(/\b(rm|sel)\b/g, "") + " pglow"); g.setAttribute("filter", "url(#pglow)"); g.style.opacity = ""; sel.before(g); }
    $$(".ckey-r", box).forEach((k) => k.classList.toggle("on", i != null && +k.dataset.k === i));
    const k = i == null ? null : $(`.ckey-r[data-k="${i}"]`, box);
    /* quick bar under the circle (Dec 2026): update this cost without scrolling to the list */
    $(".cbar", box)?.remove();
    if (k) { const v = +k.dataset.v, pv = +k.dataset.pv, cid = k.dataset.cid, rev = +box.dataset.rv, cost = +box.dataset.ct;
      $(".donut", box).closest(".row").insertAdjacentHTML("afterend", cid
        ? `<div class="cbar"><div><b>${esc(k.dataset.n)}</b><span>Planned ${inr(v)} · Paid ${inr(pv)}${v - pv > 0 ? ` · ${inr(v - pv)} left` : ""}</span></div><div class="acts">${v - pv > 0 ? `<button type="button" class="btn ghost s" data-paid="${cid}">Mark paid</button>` : ""}<button type="button" class="btn ghost s" data-cost="${cid}">Edit</button></div></div>`
        : `<div class="cbar"><div><b>Profit</b><span>Revenue ${inr(rev)} − Cost ${inr(cost)} = ${inr(rev - cost)}</span></div></div>`); }
    center.innerHTML = k ? `<div><b>${k.dataset.pct}%</b><div class="mo" style="margin-top:4px">${esc(k.dataset.n)}</div>${k.dataset.paid ? `<div class="cpaid">${esc(k.dataset.paid)}</div>` : ""}</div>` : center.dataset.orig;
  };
  const onPick = (e) => {
    const t = e.target.closest?.(".csplit .donut circle[data-i], .csplit .ckey-r[data-k]");
    if (t) { const i = +(t.dataset.i ?? t.dataset.k); pick(picked === i ? null : i); return; }
    if (picked != null) pick(null);
  };
  page.addEventListener("click", onPick);
  page.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest?.(".ckey-r")) { e.preventDefault(); onPick(e); } });
}
