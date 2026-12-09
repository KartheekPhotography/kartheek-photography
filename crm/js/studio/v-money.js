import { notifyCardHtml, notifyCardInit } from "./notify.js";
import { api, register, setHead, go, act, pdf, errMsg } from "./core.js";
import { $, $$, esc, inr, inrK, fdate, ic, pill, chip, toast, confirmBox, attachDates, ftime, readForm, rangeSeg, inRange, overlay } from "./ui.js";
import { invoiceTable, wireInvoiceRows, waCompose } from "./v-book.js";
import { catalog, taken, suggestInstallments } from "./catalog.js";

const reload = () => window.dispatchEvent(new HashChangeEvent("hashchange"));

/* ================= QUOTATIONS ================= */
register("quotes", async ({ parts }) => {
  if (parts[0]) return quoteEditor(parts[0]);
  setHead("Every version, with negotiated amounts", "Quotations", rangeSeg("quotes"));
  const quotes = (await api.get("/quotes")).quotes.filter((q) => inRange("quotes", q.created_at));
  const tot = quotes.reduce((s, q) => s + q.total, 0);
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Quotations</span><b>${quotes.length}</b></div><div class="gl stat"><span class="mo">Sent</span><b>${quotes.filter((q) => q.sent_at).length}</b></div><div class="gl stat"><span class="mo">Accepted</span><b>${quotes.filter((q) => q.status === "accepted").length}</b></div><div class="gl stat"><span class="mo">Total quoted</span><b>${inrK(tot)}</b></div></div>
  ${quotes.length ? `<div class="gl tw"><table class="tbl"><thead><tr><th>Client</th><th>Version</th><th>Status</th><th>Event date</th><th class="n">Subtotal</th><th class="n">Discount</th><th class="n">Total</th><th>Sent</th><th></th></tr></thead><tbody>${quotes.map((q) => `<tr class="r" data-q="${q.id}"><td class="nm" data-l="Client">${esc(q.client_name || "—")}</td><td data-l="Version">v${q.version}</td><td data-l="Status">${pill(q.status)}</td><td data-l="Event">${fdate(q.event_date)}</td><td class="n" data-l="Subtotal">${inr(q.subtotal)}</td><td class="n" data-l="Discount">${q.discount_amount ? "− " + inr(q.discount_amount) : "—"}</td><td class="n" data-l="Total"><b>${inr(q.total)}</b></td><td data-l="Sent">${q.sent_at ? ftime(q.sent_at) : "—"}</td><td data-l=""><button class="btn ghost xs" data-qp="${q.id}">${ic("down")} PDF</button><button class="btn danger xs ico qdel" data-qdel="${q.id}" aria-label="Delete quotation" title="Move to recycle bin">${ic("trash")}</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="gl empty"><h3>No quotations yet</h3>Open a lead and choose “Quotation” to start negotiating.</div>`}`,
    after(p) { p.onclick = async (e) => { const dq = e.target.closest("[data-qdel]"); if (dq) { e.stopPropagation(); const q = quotes.find((x) => x.id === dq.dataset.qdel); if (await confirmBox({ title: "Delete this quotation?", message: `${esc(q?.client_name || "Client")} · v${q?.version} (${inr(q?.total || 0)}) moves to the Recycle bin. You can restore it from there.`, confirm: "Move to recycle bin", danger: true })) { try { await api.delete("/quotes/" + dq.dataset.qdel); toast("Moved to recycle bin"); window.dispatchEvent(new HashChangeEvent("hashchange")); } catch (er) { toast(errMsg(er), true); } } return; } const b = e.target.closest("[data-qp]"); if (b) return pdf(`/quotes/${b.dataset.qp}/pdf`, "Quotation.pdf"); const r = e.target.closest("[data-q]"); if (r) go("/quotes/" + r.dataset.q); }; } };
});

async function quoteEditor(id) {
  const { quote: q } = await api.get("/quotes/" + id); const c = q.client || {}; const locked = false;
  setHead(`Quotation v${q.version} · ${q.status}`, c.name || "Quotation", `<a class="ib" href="#/quotes" aria-label="Back">${ic("left")}</a>`);
  const html = `<div class="split"><section class="gl pad rv"><div class="row sp"><h2>Line items</h2><button class="btn ghost xs" id="addl">${ic("plus")} Add line</button></div><p class="mut sm" style="margin:4px 0 14px">Edit the name, price or description of any event, remove one, or add an event (standard or your own). The PDF and email use exactly what you see here.</p><div id="lines"></div></section>
  <aside class="stack"><section class="gl orbit pad rv"><span class="mo">Quotation total</span><div class="num" id="tot" style="font-size:46px;color:var(--amber);line-height:1.1;margin:6px 0">${inr(q.total)}</div><div class="row sp sm"><span class="mut">Subtotal</span><b id="sub">${inr(q.subtotal)}</b></div><div class="row sp sm"><span class="mut">Discount</span><b id="dis">− ${inr(q.discount_amount)}</b></div>
    <div class="divider"></div><div class="fgrid" style="grid-template-columns:1fr 1fr"><div class="fld"><label>Discount</label><select class="in" id="dt"><option value="none">None</option><option value="flat">Flat ₹</option><option value="percent">Percent %</option></select></div><div class="fld"><label>Value</label><input class="in" id="dv" type="number" min="0" value="${q.discount_value || 0}"></div></div>
    <div class="fld" style="margin-top:12px"><label>Reason (shown to nobody)</label><input class="in" id="dr" value="${esc(q.discount_reason || "")}" placeholder="e.g. Festival offer, referral"></div><div class="fld" style="margin-top:12px"><label>Installments <span class="mut" id="ih"></span></label><input class="in" id="ni" type="number" min="1" max="24" inputmode="numeric" value="${q.installments || ""}" placeholder="None"></div><div class="fld" style="margin-top:12px"><label>Event date</label><input class="in date" id="ed" value="${esc(q.event_date || "")}"></div>
    <div class="fld" style="margin-top:12px"><label>Internal notes</label><textarea class="in" id="qn">${esc(q.notes || "")}</textarea></div></section>
  <section class="gl pad rv"><div class="stack gap-s"><button class="btn" id="qs">${ic("check")} Save changes</button><button class="btn ghost" id="qp">${ic("down")} Download PDF</button><button class="btn ghost" id="qw">${ic("wa")} WhatsApp</button><button class="btn ghost" id="qm">${ic("send")} Email to ${esc(c.email || "client")}</button>${q.booking_id ? `<a class="btn ghost" href="#/bookings/${q.booking_id}">${ic("cam")} Open booking</a>` : `<button class="btn" id="qa">${ic("cam")} Accept &amp; book</button><button class="btn danger s" id="qd">${ic("trash")} Delete draft</button>`}</div>${c.email ? "" : `<p class="sm" style="color:var(--bad);margin-top:10px">No email on file — download the PDF instead, or add an email to the client.</p>`}</section></aside></div>`;
  return { html, after(page) {
    let lines = q.lines.map((l) => ({ ...l })); const dt = $("#dt", page), dv = $("#dv", page); dt.value = q.discount_type || "none";
    const calc = () => { const sub = lines.reduce((s, l) => s + (+l.amount || 0), 0); let dis = dt.value === "flat" ? +dv.value || 0 : dt.value === "percent" ? Math.round(sub * Math.min(100, +dv.value || 0) / 100) : 0; dis = Math.min(sub, dis); $("#sub", page).textContent = inr(sub); $("#dis", page).textContent = "− " + inr(dis); $("#tot", page).textContent = inr(sub - dis); dv.disabled = dt.value === "none"; };
    const draw = () => { $("#lines", page).innerHTML = lines.map((l, i) => `<div class="gl pad-s" style="margin-bottom:10px;background:rgba(10,10,12,.4)"><div class="row" style="flex-wrap:wrap"><div class="fld" style="flex:1 1 100%"><input class="in" data-n="${i}" value="${esc(l.name)}" aria-label="Event name"></div><div class="fld" style="flex:1 1 140px"><input class="in" type="number" min="0" data-a="${i}" value="${l.amount}" aria-label="Amount" style="text-align:right"></div><button class="ib" style="width:38px;height:38px" data-rm="${i}" aria-label="Remove">${ic("x")}</button></div>${swChips(l, i)}<div class="fld" style="margin-top:8px"><textarea class="in" rows="3" data-d="${i}" aria-label="Description shown on the PDF" placeholder="Description shown on the PDF (one line per row)">${esc((l.services || []).join("\n"))}</textarea></div></div>`).join(""); calc(); fitAll(); };
    /* description boxes grow with their text, so every line is visible */
    const fit = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
    const fitAll = () => requestAnimationFrame(() => $$("textarea[data-d]", page).forEach(fit));
    /* events with options (2 / 4 persons, Photos / Video, sheets, haldi type): a switch that swaps the name, price and description */
    let cat = []; catalog().then((c) => { cat = c; draw(); }).catch(() => {});
    const sib = (l) => { const m = cat.find((it) => String(l.name || "").toLowerCase() === it.name.toLowerCase() || (l.key && l.key === it.key)) || cat.find((it) => String(l.name || "").toLowerCase().startsWith(it.base.toLowerCase())); return m ? cat.filter((it) => it.group === m.group) : []; };
    const swChips = (l, i) => { const opts = sib(l); if (opts.length < 2) return ""; const nm = (x) => String(x || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim(), sv = (x) => (x || []).join("|").toLowerCase(), ln = nm(l.name);
      /* Options in one group share a key (Pre-Wedding Photos / Video / both, Engagement and Reception 2 / 4 persons, Album sizes),
         so the key cannot tell them apart: use the option picked here, else the description, else the name, else the amount.
         When nothing identifies one option for sure, none is highlighted rather than a wrong one. */
      const one = (a) => (a.length === 1 ? a[0] : null), lnm = String(l.name || "").toLowerCase(), amt = +l.amount || 0;
      const cur = (l.opt && opts.find((it) => it.label === l.opt))
        || one(opts.filter((it) => String(it.name).toLowerCase() === lnm && sv(it.services) === sv(l.services)))
        || one(opts.filter((it) => sv(it.services) === sv(l.services)))
        || one(opts.filter((it) => String(it.name).toLowerCase() === lnm))
        || one(opts.filter((it) => nm(it.name) === ln && +it.amount === amt))
        || one(opts.filter((it) => +it.amount === amt)) || null;
      const same = (it) => it === cur;
      return `<div class="swrow" role="group" aria-label="Option">${opts.map((it) => `<button type="button" class="swb${same(it) ? " on" : ""}" data-sw="${i}:${cat.indexOf(it)}">${esc(it.label)}</button>`).join("")}</div>`; };
    let instManual = false;   /* once you type a number yourself it stays; until then it follows the events on the quotation */
    const autoInst = async () => { if (instManual) return; try { const n = await suggestInstallments(lines); $("#ni", page).value = n || ""; $("#ih", page).textContent = n ? "· suggested from the events" : ""; } catch {} };
    $("#ni", page).oninput = () => { instManual = true; $("#ih", page).textContent = "· set by you"; };
    draw(); const body = $("#lines", page);
    body.oninput = (e) => { const t = e.target; if (t.dataset.a !== undefined) lines[t.dataset.a].amount = Math.max(0, +t.value || 0); if (t.dataset.n !== undefined) lines[t.dataset.n].name = t.value; if (t.dataset.d !== undefined) { lines[t.dataset.d].services = t.value.split("\n").map((x) => x.trim()).filter(Boolean); fit(t); } calc(); };
    body.onclick = (e) => { const sw = e.target.closest("[data-sw]"); if (sw) { const [li, ci] = sw.dataset.sw.split(":").map(Number), it = cat[ci]; lines[li] = { key: it.key, name: it.name, services: [...it.services], amount: it.amount, opt: it.label };   /* opt: which option is highlighted (kept while editing only) */ draw(); autoInst(); return; } const r = e.target.closest("[data-rm]"); if (r && lines.length > 1) { lines.splice(+r.dataset.rm, 1); draw(); autoInst(); } };
    const addLine = (l) => { lines.push({ key: l.key || "", name: l.name, services: l.services || [], amount: l.amount || 0 }); draw(); autoInst(); const last = body.lastElementChild; last && last.scrollIntoView({ behavior: "smooth", block: "center" }); };
    $("#addl", page).onclick = async () => {
      let items = []; try { items = await catalog(); } catch (er) { toast(errMsg(er) + " — you can still add a custom event.", true); }
      /* one row per event (like the website); events with choices open to their options (2 / 4 persons, Photos / Video, sheets...) */
      const left = items.filter((it) => !taken(it, lines)), groups = [];
      left.forEach((it) => { let g = groups.find((x) => x.name === it.group); if (!g) groups.push((g = { name: it.group, opts: [] })); g.opts.push(it); });
      const row = (g, gi) => g.opts.length === 1
        ? `<button class="li nrow" data-o="${items.indexOf(g.opts[0])}" type="button" style="width:100%;text-align:left"><div class="t"><b>${esc(g.name)}</b><span>${esc(g.opts[0].label)}</span></div><span class="mo">${inr(g.opts[0].amount)}</span></button>`
        : `<button class="li nrow" data-g="${gi}" type="button" style="width:100%;text-align:left"><div class="t"><b>${esc(g.name)}</b><span>${g.opts.length} options · from ${inr(Math.min(...g.opts.map((x) => x.amount)))}</span></div><span class="mo ch">${ic("chev")}</span></button>
          <div class="popts" data-gb="${gi}" hidden>${g.opts.map((x) => `<button class="li nrow" data-o="${items.indexOf(x)}" type="button"><div class="t"><b>${esc(x.label)}</b></div><span class="mo">${inr(x.amount)}</span></button>`).join("")}</div>`;
      const o = overlay({ title: "Add an event", kicker: "Quotation", kind: "modal", body: `<h3 style="margin:0 0 6px">Not selected yet</h3><p class="mut sm" style="margin:0 0 10px">Tap an event, choose its option if it has one, and it's added with the standard price and description. You can edit both afterwards.</p>
        <div id="pkl">${groups.length ? groups.map(row).join("") : `<p class="mut sm">Every standard event is already on this quotation.</p>`}</div>
        <div class="divider"></div><h3 style="margin:0 0 6px">Custom event</h3><p class="mut sm" style="margin:0 0 10px">Something that isn't on the price list, e.g. Post-wedding shoot.</p>
        <div class="fld"><label>Event name</label><input class="in" id="cn" placeholder="Post-Wedding Shoot"></div><div class="fld" style="margin-top:10px"><label>Description (shown on the PDF)</label><textarea class="in" id="cd" rows="3" placeholder="Candid and Traditional Photography & Videography"></textarea></div><div class="fld" style="margin-top:10px"><label>Price ₹</label><input class="in" id="cp" type="number" min="0" inputmode="numeric" placeholder="0"></div>`,
        footer: `<button class="btn" id="cadd" type="button">${ic("plus")} Add custom event</button>` });
      $("#pkl", o.box).onclick = (e) => {
        const ob = e.target.closest("[data-o]"); if (ob) { addLine(items[+ob.dataset.o]); o.close(); return; }
        const gb = e.target.closest("[data-g]"); if (!gb) return; const box = $(`[data-gb="${gb.dataset.g}"]`, o.box), open = box.hidden;
        $$(".popts", o.box).forEach((x) => (x.hidden = true)); $$("[data-g]", o.box).forEach((x) => x.classList.remove("on")); if (open) { box.hidden = false; gb.classList.add("on"); }
      };
      $("#cadd", o.box).onclick = () => { const name = $("#cn", o.box).value.trim(); if (!name) return toast("Give the event a name.", true); addLine({ key: "", name, services: $("#cd", o.box).value.split("\n").map((x) => x.trim()).filter(Boolean), amount: Math.max(0, +$("#cp", o.box).value || 0) }); o.close(); };
    };
    dt.onchange = dv.oninput = calc;
    const payload = () => ({ installments: +$("#ni", page).value || null, lines: lines.filter((l) => l.name.trim()), discount_type: dt.value, discount_value: +dv.value || 0, discount_reason: $("#dr", page).value, event_date: $("#ed", page).value || null, notes: $("#qn", page).value });
    const save = () => api.patch("/quotes/" + id, payload());
    $("#qs", page).onclick = (e) => act(e.currentTarget, async () => { await save(); reload(); }, "Quotation saved");
    $("#qp", page).onclick = async (e) => { try { await save(); } catch (er) { return toast(errMsg(er), true); } pdf(`/quotes/${id}/pdf`, `Quotation_${(c.name || "client").replace(/\W+/g, "_")}.pdf`); };
    $("#qw", page).onclick = () => waCompose({ phone: c.phone, name: c.name, title: "Quotation on WhatsApp", text: `Hi ${c.name}, thank you for considering Kartheek Photography. Please find your quotation${q.event_date ? " for " + fdate(q.event_date) : ""}. (PDF attached)` });
    $("#qm", page).onclick = async (e) => { if (!c.email) return toast("No email on file — download the PDF instead.", true); if (!(await confirmBox({ title: "Email this quotation?", message: `Sends the quotation PDF to ${esc(c.email)} with the current amounts${dt.value !== "none" ? " and discount" : ""}.`, confirm: "Send email" }))) return; act(e.currentTarget, async () => { await save(); await api.post(`/quotes/${id}/send`, {}); reload(); }, "Quotation emailed"); };
    $("#qa", page)?.addEventListener("click", async (e) => { if (!(await confirmBox({ title: "Accept and book?", message: "Locks in these amounts and creates the booking with event timeline, costs and payment schedule.", confirm: "Accept & book" }))) return; act(e.currentTarget, async () => { await save(); const r = await api.post(`/quotes/${id}/accept`, {}); go("/bookings/" + r.booking_id); }, "Booked"); });
    $("#qd", page)?.addEventListener("click", async () => { if (await confirmBox({ title: "Delete this draft?", message: "The draft moves to the Recycle bin. You can restore or permanently delete it there.", confirm: "Move to recycle bin", danger: true })) { await api.delete("/quotes/" + id); toast("Moved to recycle bin"); go("/quotes"); } });
  } };
}

/* ================= INVOICES ================= */
let IF = "all";
register("invoices", async () => {
  setHead("Numbered KP + date", "Invoices", rangeSeg("invoices"));
  const invoices = (await api.get("/invoices")).invoices.filter((i) => inRange("invoices", i.issued_on));
  const due = invoices.filter((i) => i.status !== "void").reduce((s, i) => s + (i.status === "paid" ? 0 : i.invoice_amount), 0);
  const view = () => invoices.filter((i) => IF === "all" || i.status === IF);
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Invoices</span><b>${invoices.length}</b></div><div class="gl stat"><span class="mo">Awaiting payment</span><b class="amb">${inrK(due)}</b></div><div class="gl stat"><span class="mo">Emailed</span><b>${invoices.filter((i) => i.sent_at).length}</b></div><div class="gl stat"><span class="mo">Paid</span><b>${invoices.filter((i) => i.status === "paid").length}</b></div></div>
  <p class="mut sm" style="margin-bottom:14px">Create invoices from a booking (Booked couples → couple → Invoices).</p><div class="chips scroll" id="if" style="margin-bottom:16px">${["all", "draft", "sent", "paid", "void"].map((s) => chip(s[0].toUpperCase() + s.slice(1), IF === s, `data-f="${s}"`)).join("")}</div><div id="it"></div>`,
    after(p) { const draw = () => { $("#it", p).innerHTML = view().length ? invoiceTable(view(), true) : `<div class="gl empty"><h3>No invoices</h3></div>`; $$("#if .chip", p).forEach((c) => c.classList.toggle("on", c.dataset.f === IF)); }; draw(); $("#if", p).onclick = (e) => { const c = e.target.closest("[data-f]"); if (c) { IF = c.dataset.f; draw(); } }; wireInvoiceRows(p, reload); } };
});

/* ================= ACTIVITY ================= */
register("emails", async () => {
  setHead("Everything the system has sent", "Emails & activity", rangeSeg("emails"));
  const emails = (await api.get("/emails")).emails.filter((e) => inRange("emails", e.created_at));
  return { html: emails.length ? `<div class="gl pad-s">${emails.map((e) => `<div class="li"><span class="dot-ic">${ic("mail")}</span><div class="t"><b>${esc(e.subject || e.kind)}</b><span>${esc(e.to_email)} · ${esc(e.kind)} · ${ftime(e.created_at)}${e.error ? " · " + esc(e.error) : ""}</span></div>${pill(e.status)}</div>`).join("")}</div>` : `<div class="gl empty"><h3>No emails yet</h3>Quotations, invoices, reminders and Drive links will be logged here.</div>` };
});

/* ================= SETTINGS ================= */
register("settings", async () => {
  setHead("Shown on invoices and payment reminders", "Settings");
  const { settings: s } = await api.get("/settings");
  return { html: `<div class="grid2"><section class="gl orbit pad rv"><h2>Payment details</h2><p class="mut sm" style="margin:4px 0 16px">These appear in every invoice and payment-reminder email.</p><form class="stack" id="sf"><div class="fld"><label>UPI ID</label><input class="in" name="upi_id" value="${esc(s.upi_id || "")}" placeholder="name@bank"></div><div class="fld"><label>Bank details</label><textarea class="in" name="bank_details" rows="5" placeholder="Account name&#10;Account number&#10;IFSC">${esc(s.bank_details || "")}</textarea></div><div class="fld"><label>Note to clients</label><textarea class="in" name="payment_note" placeholder="e.g. Please share the screenshot after payment.">${esc(s.payment_note || "")}</textarea></div><button class="btn" type="submit">${ic("check")} Save details</button></form></section>
  <section class="gl pad rv"><h2>Account</h2><p class="mut sm" style="margin:4px 0 16px">Signed in with a one-time code.</p><div class="stack"><a class="btn ghost" href="/crm/classic.html">Open classic CRM</a><p class="mut sm">Classic view keeps the original dashboard if you ever need it.</p></div></section>${notifyCardHtml()}</div>`,
    after(p) { notifyCardInit(p); $("#sf", p).onsubmit = (e) => { e.preventDefault(); act($("button", e.target), () => api.put("/settings", readForm(e.target)), "Payment details saved"); }; } };
});
