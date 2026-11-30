import { api, register, setHead, go, act, pdf, S, errMsg } from "./core.js";
import { $, $$, esc, inr, inrK, fdate, fshort, rel, daysTo, ymd, ic, pill, chip, donutSvg, ringSvg, toast, overlay, confirmBox, readForm, attachDates, ftime, initials } from "./ui.js";
import { bookCard } from "./v-leads.js";

const cname = (c) => (c.component === "other" && c.label) ? c.label : (COMP[c.component] || c.component);
const COMP = { albums: "Albums", primary_team: "Primary team", secondary_team: "Secondary team", travelling: "Travelling", live: "Live streaming", led_screens: "LED screens", editing: "Editing", other: "Other" };
const reload = () => window.dispatchEvent(new HashChangeEvent("hashchange"));

/* generic field-driven modal */
export function formModal({ title, kicker, fields, values = {}, submit = "Save", onSubmit, extra, onOpen }) {
  const f = (x) => { const v = values[x.name] ?? x.value ?? ""; const attrs = `name="${x.name}" ${x.required ? "required" : ""} ${x.placeholder ? `placeholder="${esc(x.placeholder)}"` : ""}`;
    const inp = x.type === "select" ? `<select class="in" ${attrs}>${x.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? "selected" : ""}>${esc(lab)}</option>`; }).join("")}</select>`
      : x.type === "textarea" ? `<textarea class="in" ${attrs}>${esc(v)}</textarea>` : x.type === "date" ? `<input class="in date" ${attrs} value="${esc(String(v).slice(0, 10))}">` : `<input class="in" type="${x.type || "text"}" ${x.type === "number" ? `min="0" ${x.max ? `max="${x.max}"` : ""} ${x.step ? `step="${x.step}" inputmode="decimal"` : 'inputmode="numeric"'}` : ""} ${attrs} value="${esc(v)}">`;
    return `<div class="fld" ${x.showIf ? `data-showif="${x.showIf[0]}=${x.showIf[1]}"` : ""} ${x.full ? 'style="grid-column:1/-1"' : ""}><label>${x.label}</label>${inp}</div>`; };
  const o = overlay({ title, kicker, body: `<form class="fgrid" id="fm">${fields.map(f).join("")}</form>${extra || ""}`, footer: `<button class="btn ghost" data-c>Cancel</button><button class="btn" data-s>${submit}</button>` });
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
  setHead("Every couple you've booked", "Booked couples");
  const { bookings } = await api.get("/bookings");
  const f = (s) => bookings.filter((b) => (s === "all" ? true : s === "active" ? ["booked", "in_progress"].includes(b.status) : b.status === s));
  const tot = bookings.reduce((a, b) => ({ v: a.v + b.agreed_total, p: a.p + b.paid, d: a.d + b.due, pr: a.pr + b.profit }), { v: 0, p: 0, d: 0, pr: 0 });
  const draw = (page) => { $("#bl", page).innerHTML = f(BF).length ? f(BF).map(bookCard).join("") : `<div class="gl empty" style="grid-column:1/-1"><h3>No bookings here</h3>Convert a lead from the Leads screen with “Book couple”.</div>`; requestAnimationFrame(() => $$("[data-w]", page).forEach((e) => (e.style.width = e.dataset.w + "%"))); $$("#bf .chip", page).forEach((c) => c.classList.toggle("on", c.dataset.f === BF)); };
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Total booked</span><b>${inrK(tot.v)}</b></div><div class="gl stat"><span class="mo">Received</span><b>${inrK(tot.p)}</b></div><div class="gl stat"><span class="mo">Outstanding</span><b class="amb">${inrK(tot.d)}</b></div><div class="gl stat"><span class="mo">Profit</span><b>${inrK(tot.pr)}</b></div></div>
  <div class="chips scroll" id="bf" style="margin-bottom:16px">${[["active", "Active"], ["completed", "Completed"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, l]) => chip(l, BF === k, `data-f="${k}"`, f(k).length)).join("")}</div><div class="grid3" id="bl"></div>`,
    after(page) { draw(page); $("#bf", page).onclick = (e) => { const c = e.target.closest("[data-f]"); if (c) { BF = c.dataset.f; draw(page); } }; } };
});

/* ================= BOOKING DETAIL ================= */
/* WhatsApp: opens a pre-filled chat (wa.me can't attach files, so PDFs are downloaded and attached by hand). */
export function waCompose({ phone, name, text, title = "WhatsApp" }) {
  const n = String(phone || "").replace(/\D/g, "").slice(-10);
  if (n.length < 10) return toast("No valid phone number on file — add one under Edit first.", true);
  formModal({ title, kicker: name || "Client", submit: "Open WhatsApp", fields: [{ name: "text", label: "Message", type: "textarea", full: true, required: true }], values: { text },
    onSubmit: async (v) => { window.open(`https://wa.me/91${n}?text=${encodeURIComponent(v.text)}`, "_blank", "noopener"); } });
}
let TAB = "timeline";
async function bookingPage(id) {
  const d = await api.get("/bookings/" + id); const { booking: b, client: c, money: m } = d;
  setHead(`${b.event_type || "Wedding"} · booked ${fdate(b.booked_on)}`, `${c.name}${c.partner_name ? " & " + c.partner_name : ""}`, `<a class="ib" href="#/bookings" aria-label="Back">${ic("left")}</a>`);
  const pct = m.total ? Math.round(m.paid / m.total * 100) : 0;
  const tabs = [["timeline", "Timeline"], ["costs", "Costs & profit"], ["payments", "Payments"], ["quotes", "Quotations"], ["invoices", "Invoices"], ["deliver", "Deliverables"], ["emails", "Emails"], ["notes", "Notes"]];
  const html = `<section class="gl orbit hero rv"><div><div class="row"><span class="mo">Agreed total</span>${pill(b.status)}</div><h1 style="margin:8px 0 4px"><span data-count="${m.total}">0</span></h1><p class="mut">${m.discount ? `after ${inr(m.discount)} discount · ` : ""}${esc(c.city || "")} ${c.phone ? "· " + esc(c.phone) : ""} ${c.email ? "· " + esc(c.email) : `· <span style="color:var(--bad)">no email</span>`}</p>
    <div class="bh-act" style="margin-top:16px"><button class="btn s" id="b-inv">${ic("rupee")} New invoice</button><button class="btn ghost s" id="b-rem">${ic("bell")} Payment reminder</button><button class="btn ghost s" id="b-wa">${ic("wa")} WhatsApp</button><button class="btn ghost s" id="b-drv">${ic("link")} Send Drive link</button><button class="btn ghost s" id="b-edit">${ic("edit")} Edit</button></div></div>${ringSvg(pct, 128, 10)}</section>
  <div class="stats st"><div class="gl stat"><span class="mo">Received</span><b>${inr(m.paid)}</b></div><div class="gl stat"><span class="mo">Balance due</span><b class="amb">${inr(m.due)}</b></div><div class="gl stat"><span class="mo">Total cost</span><b>${inr(m.cost)}</b></div><div class="gl stat"><span class="mo">Profit</span><b>${inr(m.profit)}</b><span class="mo">${m.margin}% margin</span></div></div>
  <div class="tabs" id="tabs">${tabs.map(([k, l]) => `<button class="${TAB === k ? "on" : ""}" data-t="${k}">${l}</button>`).join("")}</div><div id="tp"></div>`;
  return { html, after(page) {
    const panes = { timeline: tTimeline, costs: tCosts, payments: tPayments, quotes: tQuotes, invoices: tInvoices, deliver: tDeliver, emails: tEmails, notes: tNotes };
    const show = () => { $("#tp", page).innerHTML = panes[TAB](d); $$("#tabs button", page).forEach((x) => x.classList.toggle("on", x.dataset.t === TAB)); attachDates($("#tp", page)); requestAnimationFrame(() => { $$("[data-dash]", page).forEach((e) => (e.style.strokeDasharray = e.dataset.dash)); $$("[data-w]", page).forEach((e) => (e.style.width = e.dataset.w + "%")); const pr = $(".tl .prog", page); if (pr) pr.style.height = pr.dataset.h + "%"; }); };
    $("#tabs", page).onclick = (e) => { const t = e.target.closest("[data-t]"); if (t) { TAB = t.dataset.t; show(); } }; show();
    wireBooking(page, d, show);
  } };
}
const empty = (t, s = "") => `<div class="gl empty"><h3>${t}</h3>${s}</div>`;
const addBtn = (id, label) => `<button class="btn s" id="${id}">${ic("plus")} ${label}</button>`;

function tTimeline(d) {
  const ev = d.events, today = ymd(); const nextI = ev.findIndex((e) => e.event_date >= today && e.status !== "done");
  const doneN = ev.filter((e) => e.event_date && e.event_date < today || e.status === "done").length;
  return `<div class="row sp" style="margin-bottom:14px"><h2>Event timeline</h2>${addBtn("ev-add", "Add event")}</div>${ev.length ? `<div class="tl"><i class="prog" data-h="${Math.round(doneN / ev.length * 100)}" style="height:0"></i>${ev.map((e, i) => `<div class="gl ev ${e.status === "done" || (e.event_date && e.event_date < today) ? "done" : i === nextI ? "next" : ""} rv shown"><div class="row sp"><h3>${esc(e.title)}</h3><span class="cd">${e.event_date ? rel(e.event_date) : "Date TBD"}</span></div><div class="meta"><span>${ic("cal")} ${fdate(e.event_date)}${e.start_time ? " · " + esc(e.start_time) : ""}</span>${e.venue || e.city ? `<span>${esc([e.venue, e.city].filter(Boolean).join(", "))}</span>` : ""}${pill(e.status)}</div>${e.team_notes ? `<p class="mut sm" style="margin-top:8px">${esc(e.team_notes)}</p>` : ""}<div class="row" style="margin-top:10px"><button class="btn ghost xs" data-ev-edit="${e.id}">${ic("edit")} Edit</button><button class="btn ghost xs" data-del="events/${e.id}">${ic("trash")}</button></div></div>`).join("")}</div>` : empty("No events yet", "Add the engagement, haldi, wedding and reception dates.")}`;
}
function tCosts(d) {
  const costs = d.costs, tot = costs.reduce((s, c) => s + (c.actual_amount ?? c.planned_amount), 0), m = d.money;
  const parts = costs.map((c) => ({ v: c.actual_amount ?? c.planned_amount, n: cname(c) }));
  return `<div class="grid2"><section class="gl pad"><h2>Cost split</h2><div class="row" style="margin-top:16px;gap:24px;flex-wrap:nowrap">${donutSvg(parts, m.margin + "%", "profit margin")}<div class="stack gap-s" style="flex:1;min-width:0"><div class="mo">Revenue</div><div class="num" style="font-size:26px">${inr(m.total)}</div><div class="mo">Cost</div><div class="num" style="font-size:26px">${inr(tot)}</div><div class="mo">Profit</div><div class="num amb" style="font-size:30px">${inr(m.total - tot)}</div></div></div></section>
  <section class="gl pad"><div class="row sp"><h2>Components</h2><span class="mo">tap to edit</span></div><div class="chead mo"><i></i><span>Component</span><span>Planned</span><span>Actual</span><span></span></div>${costs.map((c, i) => { const v = c.actual_amount ?? c.planned_amount; return `<div class="crow" data-cost="${c.id}"><span class="sw sw${i % 8}"></span><b style="font-weight:500">${esc(cname(c))}${c.payee ? `<br><span class="mut sm">${esc(c.payee)}</span>` : ""}</b><span>${inr(c.planned_amount)}</span><span>${c.actual_amount == null ? '<span class="mut">—</span>' : inr(c.actual_amount)}</span><span class="pc">${tot ? Math.round(v / tot * 100) : 0}%</span></div>`; }).join("")}<div class="row" style="margin-top:12px"><button class="btn ghost xs" id="cost-add">${ic("plus")} Add other cost</button></div></section></div>`;
}
function tPayments(d) {
  const ms = d.milestones;
  const stSum = ms.reduce((x, y) => x + y.amount, 0), off = stSum !== d.money.total;
  return `${off ? `<div class="warnbox row sp" style="gap:12px"><span>Payment stages add up to <b>${inr(stSum)}</b> but the agreed total is <b>${inr(d.money.total)}</b>.</span><button class="btn s" id="ms-fix">Balance stages</button></div>` : ""}<div class="grid2"><section><div class="row sp" style="margin-bottom:14px"><h2>Payment schedule</h2>${addBtn("ms-add", "Add stage")}</div><div class="row" style="gap:8px;flex-wrap:wrap;margin:-4px 0 14px"><button class="btn ghost xs" id="ts-pdf">${ic("down")} Term sheet PDF</button><button class="btn ghost xs" id="ts-mail">${ic("mail")} Email term sheet</button><button class="btn ghost xs" id="ts-wa">${ic("wa")} WhatsApp</button><button class="btn ghost xs" id="ts-std">Apply standard schedule</button></div>${ms.map((x) => `<div class="gl ms ${x.state}"><span class="ck"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="t"><b>${esc(x.label)}</b><span>${x.due_date ? "Due " + fdate(x.due_date) : "No date"} · ${d.money.total ? Math.round(x.amount / d.money.total * 10000) / 100 + "%" : ""} · ${x.state === "paid" ? "paid in full" : x.state === "part" ? inr(x.paid) + " paid, " + inr(x.due) + " left" : inr(x.amount)}</span></div><b class="num">${inr(x.amount)}</b><button class="ib" style="width:36px;height:36px" data-ms-edit="${x.id}" aria-label="Edit">${ic("edit")}</button>${ms.length > 1 ? `<button class="ib" style="width:36px;height:36px" data-del="milestones/${x.id}" aria-label="Delete stage">${ic("trash")}</button>` : ""}</div>`).join("") || empty("No schedule")}</section>
  <section><div class="row sp" style="margin-bottom:14px"><h2>Payments received</h2>${addBtn("pay-add", "Record payment")}</div>${d.payments.length ? `<div class="gl pad-s">${d.payments.map((p) => `<div class="li"><span class="dot-ic">${ic("check")}</span><div class="t"><b>${inr(p.amount)}</b><span>${fdate(p.received_on)} · ${esc(p.mode || "—")}${p.reference ? " · " + esc(p.reference) : ""}</span></div><button class="ib" style="width:36px;height:36px" data-del="payments/${p.id}" aria-label="Delete">${ic("trash")}</button></div>`).join("")}</div>` : empty("No payments yet")}</section></div>`;
}
function tQuotes(d) {
  return `<div class="row sp" style="margin-bottom:14px"><h2>All quotations</h2><button class="btn s" id="q-new">${ic("plus")} New version</button></div>${d.quotes.length || d.websiteQuotes.length ? `<div class="gl tw"><table class="tbl"><thead><tr><th>Version</th><th>Status</th><th>Event date</th><th class="n">Subtotal</th><th class="n">Discount</th><th class="n">Total</th><th>Sent</th><th></th></tr></thead><tbody>${d.quotes.map((q) => `<tr class="r" data-qo="${q.id}"><td class="nm" data-l="Version">Quotation v${q.version}${d.booking.final_quote_id === q.id ? ' <span class="amb">· final</span>' : ""}</td><td data-l="Status">${pill(q.status)}</td><td data-l="Event">${fdate(q.event_date)}</td><td class="n" data-l="Subtotal">${inr(q.subtotal)}</td><td class="n" data-l="Discount">${q.discount_amount ? "− " + inr(q.discount_amount) : "—"}</td><td class="n" data-l="Total"><b>${inr(q.total)}</b></td><td data-l="Sent">${q.sent_at ? ftime(q.sent_at) : "—"}</td><td data-l=""><button class="btn ghost xs" data-qpdf="${q.id}">${ic("down")} PDF</button></td></tr>`).join("")}${d.websiteQuotes.map((q) => `<tr><td class="nm">Website quote rev ${q.revision}</td><td>${pill(q.status)}</td><td>${fdate(q.event_date)}</td><td class="n">—</td><td class="n">—</td><td class="n"><b>${inr(q.total)}</b></td><td>${ftime(q.created_at)}</td><td></td></tr>`).join("")}</tbody></table></div>` : empty("No quotations")}`;
}
function tInvoices(d) {
  return `<div class="row sp" style="margin-bottom:14px"><h2>Invoices</h2>${addBtn("inv-add", "New invoice")}</div>${d.invoices.length ? invoiceTable(d.invoices) : empty("No invoices yet", "Invoices are numbered KP + date, e.g. KP0906-01.")}`;
}
function tDeliver(d) {
  const dv = d.deliverables, done = dv.filter((x) => x.status === "delivered").length;
  return `<div class="row sp" style="margin-bottom:14px"><div><h2>Deliverables</h2><span class="mo">${done} of ${dv.length} delivered</span></div><div class="row"><button class="btn ghost s" id="b-drv2">${ic("link")} Email Drive link</button>${addBtn("dv-add", "Add")}</div></div>
  <div class="pbar" style="margin-bottom:16px"><i data-w="${dv.length ? done / dv.length * 100 : 0}"></i></div>${dv.length ? dv.map((x) => `<div class="gl ms ${x.status === "delivered" ? "paid" : x.status === "pending" ? "" : "part"}"><span class="ck"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="t"><b>${esc(x.title)}</b><span>${x.due_date ? "Due " + fdate(x.due_date) : "No due date"}${x.assignee ? " · " + esc(x.assignee) : ""}${x.link_url ? ` · <a class="amb" target="_blank" rel="noopener" href="${esc(x.link_url)}">link</a>` : ""}</span></div>${pill(x.status)}<button class="ib" style="width:36px;height:36px" data-dv-edit="${x.id}" aria-label="Edit">${ic("edit")}</button><button class="ib" style="width:36px;height:36px" data-del="deliverables/${x.id}" aria-label="Delete">${ic("trash")}</button></div>`).join("") : empty("Nothing to deliver yet")}`;
}
function tEmails(d) { return `<h2 style="margin-bottom:14px">Emails sent to this client</h2>${d.emails.length ? `<div class="gl pad-s">${d.emails.map((e) => `<div class="li"><span class="dot-ic">${ic("mail")}</span><div class="t"><b>${esc(e.subject || e.kind)}</b><span>${esc(e.to_email)} · ${ftime(e.created_at)}${e.error ? " · " + esc(e.error) : ""}</span></div>${pill(e.status)}</div>`).join("")}</div>` : empty("No emails yet", "Quotations, invoices, reminders and Drive links appear here.")}`; }
function tNotes(d) { return `<h2 style="margin-bottom:14px">Notes</h2><div class="gl pad"><div class="fld"><textarea class="in" id="nt" placeholder="Add a note about this couple…"></textarea></div><button class="btn s" id="nt-add" style="margin-top:12px">Add note</button></div><div style="margin-top:14px">${d.notes.map((n) => `<div class="gl pad-s" style="margin-bottom:10px"><div class="mo">${ftime(n.created_at)}</div><p style="margin-top:4px;white-space:pre-wrap">${esc(n.body)}</p></div>`).join("")}</div>`; }

export function invoiceTable(list, showName) {
  return `<div class="gl tw"><table class="tbl"><thead><tr><th>Invoice</th>${showName ? "<th>Billed to</th>" : ""}<th>Issued</th><th>Due</th><th class="n">This invoice</th><th class="n">Balance</th><th>Status</th><th></th></tr></thead><tbody>${list.map((i) => `<tr class="r" data-inv="${i.id}"><td class="nm" data-l="Invoice">#${esc(i.number)}</td>${showName ? `<td data-l="Billed to">${esc(i.billed_name)}</td>` : ""}<td data-l="Issued">${fdate(i.issued_on)}</td><td data-l="Due">${fdate(i.due_date)}</td><td class="n" data-l="Amount"><b>${inr(i.invoice_amount)}</b></td><td class="n" data-l="Balance">${inr(i.amount_due)}</td><td data-l="Status">${pill(i.status)}</td><td data-l=""><button class="btn ghost xs" data-ipdf="${i.id}" data-num="${esc(i.number)}">${ic("down")} PDF</button></td></tr>`).join("")}</tbody></table></div>`;
}
export function wireInvoiceRows(page, onChange) {
  page.addEventListener("click", async (e) => {
    const p = e.target.closest("[data-ipdf]"); if (p) { e.stopPropagation(); return pdf(`/invoices/${p.dataset.ipdf}/pdf`, `Invoice_${p.dataset.num}.pdf`); }
    const r = e.target.closest("[data-inv]"); if (r && !e.target.closest("button")) openInvoice(r.dataset.inv, onChange);
  });
}
export async function openInvoice(id, onChange) {
  const { invoice: i } = await api.get("/invoices/" + id);
  const o = overlay({ kicker: "Invoice", title: "#" + esc(i.number), body: `<div class="inv-paper"><div class="g3"><div><div class="l">Billed to</div><b>${esc(i.billed_name)}</b><div class="l">${esc([i.billed_city, i.billed_phone].filter(Boolean).join(" · "))}</div><div class="l">${esc(i.billed_email || "No email on file")}</div></div><div><div class="l">Issued</div><b>${fdate(i.issued_on)}</b><div class="l" style="margin-top:8px">Due</div><b>${fdate(i.due_date)}</b></div><div><div class="l" style="text-align:right">Invoice of</div><div class="amt">${inr(i.invoice_amount)}</div></div></div><hr>
    <div class="rw"><span>Total amount</span><b>${inr(i.total_amount)}</b></div>${i.discount_amount ? `<div class="rw"><span>Discount</span><b>− ${inr(i.discount_amount)}</b></div>` : ""}<div class="rw"><span>Paid amount</span><b>${inr(i.paid_amount)}</b></div><hr><div class="rw"><b>Amount due</b><b style="color:#fba677">${inr(i.amount_due)}</b></div></div>
    <div class="fgrid" style="margin-top:16px"><div class="fld"><label>Due date</label><input class="in date" id="idue" value="${esc(i.due_date || "")}"></div><div class="fld"><label>Invoice amount ₹</label><input class="in" id="iamt" type="number" value="${i.invoice_amount}"></div></div>`,
    footer: `<button class="btn danger s" id="idel">${ic("trash")}</button><span style="flex:1"></span><button class="btn ghost" id="ipdf">${ic("down")} Download</button><button class="btn ghost" id="isave">Save</button><button class="btn ghost" id="iwa">${ic("wa")} WhatsApp</button><button class="btn" id="isend">${ic("send")} Email to client</button>` });
  attachDates(o.box); const done = () => { o.close(); onChange?.(); };
  $("#ipdf", o.box).onclick = () => pdf(`/invoices/${id}/pdf`, `Invoice_${i.number}.pdf`);
  $("#isave", o.box).onclick = (e) => act(e.currentTarget, async () => { await api.patch("/invoices/" + id, { due_date: $("#idue", o.box).value, invoice_amount: +$("#iamt", o.box).value }); done(); }, "Invoice updated");
  $("#iwa", o.box).onclick = () => waCompose({ phone: i.billed_phone, name: i.billed_name, title: "Invoice on WhatsApp", text: `Hi ${i.billed_name}, your invoice #${i.number} from Kartheek Photography: ${inr(i.invoice_amount)} due${i.due_date ? " by " + fdate(i.due_date) : ""}. Balance after this: ${inr(i.amount_due)}. (PDF attached)` });
  $("#isend", o.box).onclick = (e) => act(e.currentTarget, async () => { await api.post(`/invoices/${id}/send`, {}); done(); }, "Invoice emailed with PDF");
  $("#idel", o.box).onclick = async () => { if (await confirmBox({ title: "Delete invoice?", message: `Invoice #${esc(i.number)} moves to the Recycle bin. You can restore or permanently delete it there.`, confirm: "Move to recycle bin", danger: true })) { await api.delete("/invoices/" + id); toast("Moved to recycle bin"); done(); } };
}

/* ---------- booking actions ---------- */
function wireBooking(page, d, redraw) {
  const bid = d.booking.id, c = d.client, ok = async (fn, msg) => { try { await fn(); if (msg) toast(msg); reload(); } catch (e) { toast(errMsg(e), true); throw e; } };
  const crud = (kind, title, fields, row, extraDefaults = {}) => formModal({ title: (row ? "Edit " : "Add ") + title, kicker: "Booking", fields, values: row ? { ...row, ...(kind === "milestones" && d.money.total ? { pct: Math.round(row.amount / d.money.total * 10000) / 100 } : {}) } : extraDefaults, onOpen: kind === "milestones" ? (form) => { const T = d.money.total, am = form.elements.amount, pc = form.elements.pct; pc.oninput = () => { if (pc.value !== "") am.value = Math.round(T * (+pc.value) / 100); }; am.oninput = () => { pc.value = T && am.value !== "" ? Math.round(+am.value / T * 10000) / 100 : ""; }; } : undefined, onSubmit: (v) => ok(() => (row ? api.patch(`/bookings/${bid}/${kind}/${row.id}`, v) : api.post(`/bookings/${bid}/${kind}`, v)), "Saved") });
  const FE = [{ name: "title", label: "Event", required: true, full: true }, { name: "event_date", label: "Date", type: "date" }, { name: "start_time", label: "Start time", placeholder: "e.g. 7:30 AM" }, { name: "venue", label: "Venue" }, { name: "city", label: "City" }, { name: "status", label: "Status", type: "select", options: ["planned", "done", "cancelled"] }, { name: "team_notes", label: "Team notes", type: "textarea", full: true }];
  const FM = [{ name: "label", label: "Stage", required: true }, { name: "pct", label: "% of total", type: "number", step: "0.01", max: "100", placeholder: "e.g. 30" }, { name: "amount", label: "Amount ₹", type: "number", required: true }, { name: "due_date", label: "Due date", type: "date" }, { name: "terms", label: "Term wording (use {amount} and {pct})", type: "textarea", full: true, placeholder: "Shown under this stage on the term sheet" }];
  const FP = [{ name: "amount", label: "Amount ₹", type: "number", required: true }, { name: "received_on", label: "Received on", type: "date", required: true }, { name: "mode", label: "Mode", type: "select", options: ["UPI", "Bank transfer", "Cash", "Cheque", "Card"] }, { name: "reference", label: "Reference / UTR" }, { name: "note", label: "Note", full: true }];
  const FD = (() => [{ name: "title", label: "Deliverable", required: true, full: true }, { name: "kind", label: "Type", type: "select", options: ["album", "photos", "video", "reel", "teaser", "other"] }, { name: "status", label: "Status", type: "select", options: ["pending", "in_progress", "ready", "delivered"] }, { name: "due_date", label: "Due date", type: "date" }, { name: "event_id", label: "For event", type: "select", options: [["", "General (whole booking)"], ...d.events.map((e) => [e.id, e.title + (e.event_date ? " · " + fshort(e.event_date) : "")])] }, { name: "assignee", label: "Assigned to" }, { name: "delivered_on", label: "Delivered on", type: "date" }, { name: "link_url", label: "Link (https://…)", full: true }, { name: "notes", label: "Notes", full: true }])();
  const FC = (c) => [{ name: "component", label: "Component", type: "select", options: Object.entries(COMP) }, { name: "label", label: "Name of this cost", showIf: ["component", "other"], placeholder: "e.g. Drone pilot, Printing", full: true }, { name: "planned_amount", label: "Planned ₹", type: "number" }, { name: "actual_amount", label: "Actual ₹ (blank = planned)", type: "number" }, { name: "payee", label: "Paid to" }, { name: "paid_on", label: "Paid on", type: "date" }, { name: "notes", label: "Notes", full: true }];
  const nextMs = d.milestones.find((m) => m.due > 0);

  $("#b-inv", page).onclick = () => formModal({ title: "New invoice", kicker: "Invoice", submit: "Create invoice", fields: [{ name: "invoice_amount", label: "Invoice amount ₹", type: "number", required: true, value: nextMs?.due || d.money.due }, { name: "due_date", label: "Due date", type: "date", value: nextMs?.due_date || "" }, { name: "event_label", label: "Event label", value: d.booking.event_type || "Wedding" }, { name: "notes", label: "Note", full: true }],
    onSubmit: async (v) => { const r = await api.post("/invoices", { booking_id: bid, ...v }); toast("Invoice #" + r.number + " created"); TAB = "invoices"; reload(); } });
  $("#b-wa", page).onclick = () => waCompose({ phone: c.phone, name: c.name, text: d.money.due > 0 ? `Hi ${c.name}, this is Kartheek Photography. A gentle reminder: ${inr(nextMs?.due || d.money.due)} is due${nextMs ? " for " + nextMs.label : ""}. Total paid so far ${inr(d.money.paid)} of ${inr(d.money.total)}. Please let me know once done. Thank you!` : `Hi ${c.name}, this is Kartheek Photography. ` });
  $("#b-rem", page).onclick = async (e) => { if (!c.email) return toast("No email on file — add one under Edit first.", true); if (await confirmBox({ title: "Send payment reminder?", message: `Emails ${esc(c.email)} a reminder for ${inr(d.money.due)} with your payment details.`, confirm: "Send reminder" })) act(e.currentTarget, async () => { await api.post(`/bookings/${bid}/remind`, {}); TAB = "emails"; reload(); }, "Reminder sent"); };
  const drive = () => formModal({ title: "Send Drive link", kicker: "Deliverables", submit: "Email links", fields: [{ name: "links", label: "Google Drive links (one per line)", type: "textarea", full: true, required: true, placeholder: "https://drive.google.com/…" }, { name: "note", label: "Personal note", type: "textarea", full: true }], extra: d.deliverables.length ? `<div class="fld" style="margin-top:14px"><label>Mark as delivered</label><div class="chips" id="dvs">${d.deliverables.filter((x) => x.status !== "delivered").map((x) => `<button type="button" class="chip" data-id="${x.id}">${esc(x.title)}</button>`).join("") || '<span class="mut sm">Everything already delivered</span>'}</div></div>` : "",
    onSubmit: async (v) => { const ids = $$("#dvs .on").map((x) => x.dataset.id); await api.post(`/bookings/${bid}/drive-link`, { links: v.links.split(/\s+/).filter(Boolean), note: v.note, deliverable_ids: ids }); toast("Drive link emailed"); TAB = "emails"; reload(); } });
  document.addEventListener("click", function h(e) { if (!document.body.contains(page)) return document.removeEventListener("click", h); const x = e.target.closest("#dvs .chip"); if (x) x.classList.toggle("on"); });
  $("#b-drv", page).onclick = drive;
  $("#b-edit", page).onclick = () => { const o = formModal({ title: "Edit booking", kicker: c.name, fields: [{ name: "name", label: "Client name", required: true }, { name: "partner_name", label: "Partner" }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" }, { name: "city", label: "City" }, { name: "status", label: "Status", type: "select", options: ["booked", "in_progress", "completed", "cancelled"] }, { name: "title", label: "Booking title", full: true }], values: { ...c, status: d.booking.status, title: d.booking.title },
    onSubmit: async (v) => { await api.patch("/clients/" + c.id, { name: v.name, partner_name: v.partner_name, phone: v.phone, email: v.email, city: v.city }); await api.patch("/bookings/" + bid, { status: v.status, title: v.title }); toast("Saved"); reload(); } });
    const del = document.createElement("button"); del.className = "btn danger s"; del.innerHTML = `${ic("trash")} Delete couple`; del.style.marginRight = "auto"; $(".ov-f", o.box).prepend(del);
    del.onclick = async () => { if (await confirmBox({ title: `Delete ${esc(c.name)}?`, message: "Moves this couple, booking, events, costs, payments, invoices, quotations and notes (and the website enquiry) to the Recycle bin. Nothing is lost until you delete it there.", confirm: "Move to recycle bin", danger: true, check: "I understand this moves everything for this couple to the Recycle bin." })) { try { await api.delete("/clients/" + c.id); toast("Deleted from database"); o.close(); go("/bookings"); } catch (er) { toast(errMsg(er), true); } } }; };

  page.addEventListener("click", async (e) => {
    const t = e.target, q = (s) => t.closest(s);
    if (q("#ev-add")) crud("events", "event", FE, null, { status: "planned" });
    else if (q("[data-ev-edit]")) crud("events", "event", FE, d.events.find((x) => x.id === q("[data-ev-edit]").dataset.evEdit));
    else if (q("#ms-add")) crud("milestones", "stage", FM);
    else if (q("#ts-wa")) waCompose({ phone: c.phone, name: c.name, title: "Term sheet on WhatsApp", text: `Hi ${c.name}, please find the payment schedule & terms for your ${d.booking.event_type || "event"} with Kartheek Photography:\n\n${d.milestones.map((x) => `• ${x.label}: ${inr(x.amount)}`).join("\n")}\nTotal: ${inr(d.money.total)}\n\n(PDF attached)` });
    else if (q("#ts-pdf")) pdf(`/bookings/${bid}/term-sheet`, `Payment_Schedule_Terms_${c.name}.pdf`);
    else if (q("#ts-mail")) { (async () => { if (!c.email) return toast("No email on file — add one under Edit first.", true); if (await confirmBox({ title: "Email term sheet?", message: `Sends the Payment Schedule & Terms PDF to ${esc(c.email)}.`, confirm: "Send" })) act(q("#ts-mail"), async () => { await api.post(`/bookings/${bid}/term-sheet`, {}); TAB = "emails"; reload(); }, "Term sheet sent"); })(); }
    else if (q("#ts-std")) { (async () => { if (await confirmBox({ title: "Apply standard schedule?", message: "Replaces the current payment stages with the standard split for this booking's events (10% advance, then by event). Recorded payments stay, but are no longer linked to a stage.", confirm: "Apply", danger: true })) ok(() => api.post(`/bookings/${bid}/standard-schedule`, {}), "Standard schedule applied"); })(); }
    else if (q("#ms-fix")) ok(() => api.patch(`/bookings/${bid}`, { agreed_total: d.booking.agreed_total }), "Stages balanced");
    else if (q("[data-ms-edit]")) crud("milestones", "stage", FM, d.milestones.find((x) => x.id === q("[data-ms-edit]").dataset.msEdit));
    else if (q("#pay-add")) crud("payments", "payment", FP, null, { received_on: ymd(), mode: "UPI", amount: nextMs?.due || "" });
    else if (q("#dv-add")) crud("deliverables", "deliverable", FD, null, { status: "pending", kind: "album" });
    else if (q("[data-dv-edit]")) crud("deliverables", "deliverable", FD, d.deliverables.find((x) => x.id === q("[data-dv-edit]").dataset.dvEdit));
    else if (q("#b-drv2")) drive();
    else if (q("#cost-add")) crud("costs", "cost", FC(), null, { component: "other" });
    else if (q("[data-cost]")) { const row = d.costs.find((x) => x.id === q("[data-cost]").dataset.cost); crud("costs", cname(row), FC(), row); }
    else if (q("#inv-add")) $("#b-inv", page).click();
    else if (q("[data-del]")) { const [k, id] = q("[data-del]").dataset.del.split("/"); if (await confirmBox({ title: "Delete this entry?", message: "It will be removed from the database.", confirm: "Delete", danger: true })) ok(() => api.delete(`/bookings/${bid}/${k}/${id}`), "Deleted"); }
    else if (q("#nt-add")) { const v = $("#nt", page).value.trim(); if (v) ok(() => api.post(`/bookings/${bid}/notes`, { body: v }), "Note added"); }
    else if (q("[data-qpdf]")) { e.stopPropagation(); pdf(`/quotes/${q("[data-qpdf]").dataset.qpdf}/pdf`, "Quotation.pdf"); }
    else if (q("[data-qo]")) go("/quotes/" + q("[data-qo]").dataset.qo);
    else if (q("#q-new")) { const latest = d.quotes[0]; try { const r = await api.post("/quotes", { client_id: c.id, ...(latest ? { copy_from: latest.id } : {}) }); go("/quotes/" + r.id); } catch (er) { toast(errMsg(er), true); } }
  });
  wireInvoiceRows(page, reload);
  const hl = (e, on) => { const r = e.target.closest?.(".crow"); if (!r) return; const i = $$(".crow", page).indexOf(r); $$(".donut circle[data-i]", page).forEach((s) => (s.style.opacity = !on || +s.dataset.i === i ? 1 : .25)); r.classList.toggle("hl", on); };
  page.addEventListener("mouseover", (e) => hl(e, true)); page.addEventListener("mouseout", (e) => hl(e, false));
}
