import { notifyCardHtml, notifyCardInit } from "./notify.js";
import { api, register, setHead, go, act, pdf, errMsg, route } from "./core.js";
import { $, $$, esc, inr, inrK, fdate, ic, pill, chip, toast, confirmBox, attachDates, ftime, readForm, rangeSeg, inRange, overlay, mvBtns, flip, fkey } from "./ui.js";
import { invoiceTable, wireInvoiceRows, waSend, formModal, termWording, chooseRecipient } from "./v-book.js";
import { wordingFor } from "./term-words.js";
import { catalog, taken, suggestInstallments } from "./catalog.js";

/* Refresh the screen in place after a change: what is open stays open and the page keeps its scroll position. */
const reload = () => route(true, true);

/* ================= QUOTATIONS ================= */
register("quotes", async ({ parts, q: qs }) => {
  if (parts[0]) return quoteEditor(parts[0], qs);
  setHead("Every version, with negotiated amounts", "Quotations", rangeSeg("quotes"));
  const quotes = (await api.get("/quotes")).quotes.filter((q) => inRange("quotes", q.created_at));
  const tot = quotes.reduce((s, q) => s + q.total, 0);
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Quotations</span><b>${quotes.length}</b></div><div class="gl stat"><span class="mo">Sent</span><b>${quotes.filter((q) => q.sent_at).length}</b></div><div class="gl stat"><span class="mo">Accepted</span><b>${quotes.filter((q) => q.status === "accepted").length}</b></div><div class="gl stat"><span class="mo">Total quoted</span><b>${inrK(tot)}</b></div></div>
  ${quotes.length ? `<div class="gl tw"><table class="tbl"><thead><tr><th>Client</th><th>Version</th><th>Status</th><th>Event date</th><th class="n">Subtotal</th><th class="n">Discount</th><th class="n">Total</th><th>Sent</th><th></th></tr></thead><tbody>${quotes.map((q) => `<tr class="r" data-q="${q.id}"><td class="nm" data-l="Client">${esc(q.client_name || "—")}</td><td data-l="Version">v${q.version}</td><td data-l="Status">${pill(q.status)}</td><td data-l="Event">${fdate(q.event_date)}</td><td class="n" data-l="Subtotal">${inr(q.subtotal)}</td><td class="n" data-l="Discount">${q.discount_amount ? "− " + inr(q.discount_amount) : "—"}</td><td class="n" data-l="Total"><b>${inr(q.total)}</b></td><td data-l="Sent">${q.sent_at ? ftime(q.sent_at) : "—"}</td><td data-l=""><button class="btn ghost xs" data-qp="${q.id}">${ic("down")} PDF</button><button class="btn danger xs ico qdel" data-qdel="${q.id}" aria-label="Delete quotation" title="Move to recycle bin">${ic("trash")}</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="gl empty"><h3>No quotations yet</h3>Open a lead and choose “Quotation” to start negotiating.</div>`}`,
    after(p) { p.onclick = async (e) => { const dq = e.target.closest("[data-qdel]"); if (dq) { e.stopPropagation(); const q = quotes.find((x) => x.id === dq.dataset.qdel); if (await confirmBox({ title: "Delete this quotation?", message: `${esc(q?.client_name || "Client")} · v${q?.version} (${inr(q?.total || 0)}) moves to the Recycle bin. You can restore it from there.`, confirm: "Move to recycle bin", danger: true })) { try { await api.delete("/quotes/" + dq.dataset.qdel); toast("Moved to the Recycle bin"); window.dispatchEvent(new HashChangeEvent("hashchange")); } catch (er) { toast(errMsg(er), true); } } return; } const b = e.target.closest("[data-qp]"); if (b) return pdf(`/quotes/${b.dataset.qp}/pdf`, "Quotation.pdf"); const r = e.target.closest("[data-q]"); if (r) go("/quotes/" + r.dataset.q); }; } };
});

async function quoteEditor(id, qs) {
  const { quote: q } = await api.get("/quotes/" + id); const c = q.client || {}; const locked = false;
  /* Dec 2026: an untouched copy (nothing saved here, never sent) is removed when you leave, so drafts don't pile up. The server double-checks. */
  let touched = false;
  if (q.status === "draft" && !q.sent_at) { const leave = () => { if (location.hash.includes(id)) return; window.removeEventListener("hashchange", leave); if (!touched) api.delete("/quotes/" + id + "?untouched=1").catch(() => {}); }; window.addEventListener("hashchange", leave); }
  /* Dec 2026: opened from a lead → back returns to that lead (open); the couple's name opens their lead from any quotation */
  const sid = q.session_id || c.source_session_id || "", toLead = sid ? "#/leads?open=" + encodeURIComponent(sid) : "";
  setHead(`Quotation v${q.version} · ${q.status}`, c.name || "Quotation", `<a class="ib" href="${qs?.get("from") === "lead" && toLead ? toLead : "#/quotes"}" aria-label="Back">${ic("left")}</a>`);
  if (toLead) { const t = document.getElementById("ttl"); t.classList.add("ttl-link"); t.setAttribute("role", "link"); t.setAttribute("tabindex", "0"); t.onclick = () => { location.hash = toLead; }; t.onkeydown = (e) => { if (e.key === "Enter") location.hash = toLead; }; }
  const html = `<div class="split"><section class="gl pad rv"><div class="row sp"><h2>Line items</h2><span class="row" style="gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="btn ghost xs" id="lord" type="button">Default order</button><button class="btn ghost xs" id="addl">${ic("plus")} Add line</button></span></div><div id="lines" style="margin-top:14px"></div></section>
  <aside class="stack"><section class="gl orbit pad rv"><span class="mo">Quotation total</span><div class="num" id="tot" style="font-size:46px;color:var(--amber);line-height:1.1;margin:6px 0">${inr(q.total)}</div><div class="row sp sm"><span class="mut">Subtotal</span><b id="sub">${inr(q.subtotal)}</b></div><div class="row sp sm"><span class="mut">Discount</span><b id="dis">− ${inr(q.discount_amount)}</b></div>
    <div class="divider"></div><div class="fgrid" style="grid-template-columns:1fr 1fr"><div class="fld"><label>Discount</label><select class="in" id="dt"><option value="none">None</option><option value="flat">Flat ₹</option><option value="percent">Percent %</option></select></div><div class="fld"><label>Value</label><input class="in" id="dv" type="number" min="0" value="${q.discount_value || 0}"></div></div>
    <div class="fld" style="margin-top:12px"><label>Reason (shown to nobody)</label><input class="in" id="dr" value="${esc(q.discount_reason || "")}" placeholder="e.g. Festival offer, referral"></div><div class="fld" style="margin-top:12px"><label>Installments <span class="mut" id="ih"></span></label><input class="in" id="ni" type="number" min="1" max="24" inputmode="numeric" value="${q.installments || ""}" placeholder="None"></div><div class="fld" style="margin-top:12px"><label>Event date</label><input class="in date" id="ed" value="${esc(q.event_date || "")}"></div>
    <div class="fld" style="margin-top:12px"><label>Internal notes</label><textarea class="in" id="qn">${esc(q.notes || "")}</textarea></div></section>
  <section class="gl pad rv"><div class="stack gap-s"><button class="btn ghost" id="qs">${ic("check")} Save changes</button><button class="btn ghost" id="qpv" type="button">${ic("eye")} Preview</button><button class="btn ghost" id="qp">${ic("down")} Download PDF</button><button class="btn ghost" id="qimg">${ic("down")} Quote image</button><button class="btn ghost" id="tso">${ic("file")} Term sheet</button><button class="btn ghost" id="qw">${ic("wa")} WhatsApp</button><button class="btn ghost" id="qm">${ic("send")} Email to ${esc(c.email || "client")}</button>${q.booking_id ? `<a class="btn ghost" href="#/bookings/${q.booking_id}">${ic("cam")} Open booking</a>` : `<button class="btn ghost" id="qa">${ic("cam")} Accept &amp; book</button><button class="btn danger s" id="qd">${ic("trash")} Delete draft</button>`}</div>${c.email ? "" : `<p class="sm" style="color:var(--bad);margin-top:10px">No email on file — download the PDF instead, or add an email to the client.</p>`}</section></aside></div>`;
  return { html, after(page) {
    let lines = q.lines.map((l) => ({ ...l })); const dt = $("#dt", page), dv = $("#dv", page); dt.value = q.discount_type || "none";
    const calc = () => { const sub = lines.reduce((s, l) => s + (+l.amount || 0), 0); let dis = dt.value === "flat" ? +dv.value || 0 : dt.value === "percent" ? Math.round(sub * Math.min(100, +dv.value || 0) / 100) : 0; dis = Math.min(sub, dis); $("#sub", page).textContent = inr(sub); $("#dis", page).textContent = "− " + inr(dis); $("#tot", page).textContent = inr(sub - dis); dv.disabled = dt.value === "none"; typeof drawSched === "function" && drawSched(); };
    const draw = () => { $("#lines", page).innerHTML = lines.map((l, i) => `<div class="gl pad-s qline" data-fk="${fkey(l)}" style="margin-bottom:10px;background:rgba(10,10,12,.4)"><div class="row" style="flex-wrap:wrap"><div class="fld" style="flex:1 1 100%"><input class="in" data-n="${i}" value="${esc(l.name)}" aria-label="Event name"></div><div class="fld" style="flex:1 1 140px"><input class="in" type="number" min="0" data-a="${i}" value="${l.amount}" aria-label="Amount" style="text-align:right"></div><button class="ib" style="width:38px;height:38px" data-rm="${i}" aria-label="Remove">${ic("x")}</button>${mvBtns(i, lines.length, "lm")}</div>${swChips(l, i)}<div class="fld" style="margin-top:8px"><textarea class="in" rows="3" data-d="${i}" aria-label="Description shown on the PDF" placeholder="Description shown on the PDF (one bullet point per line)">${esc((l.services || []).join("\n"))}</textarea></div></div>`).join(""); calc(); fitAll(); };
    /* ---- Term sheet (payment schedule & terms) ---- */
    let sched = (q.schedule || []).map((x) => ({ label: x.label, terms: x.terms || "", pct: x.pct })), schedEdited = false, schedReset = false, linesTouched = false;
    const curTotal = () => { const sub = lines.reduce((s2, l) => s2 + (+l.amount || 0), 0); let dis = dt.value === "flat" ? +dv.value || 0 : dt.value === "percent" ? Math.round(sub * Math.min(100, +dv.value || 0) / 100) : 0; return sub - Math.min(sub, dis); };
    const split = (t) => { const a = sched.map((x) => Math.round(t * x.pct / 100)); if (a.length) a[a.length - 1] += t - a.reduce((x, y) => x + y, 0); return a; };
    const pctSum = () => Math.round(sched.reduce((a, x) => a + (+x.pct || 0), 0) * 100) / 100;
    let tsBox = null;   /* the term sheet popup, when open */
    const tsNote = () => q.schedule_from_booking ? "Same as the booking's payment schedule: a change here changes the booking, and a change there shows here." : linesTouched && !schedEdited && !q.schedule_custom ? "Standard stages for these events. Save the quotation to refresh them after changing the events." : schedEdited || q.schedule_custom ? "Your own stages for this couple. When they book, the booking gets exactly these." : "Standard stages for these events. When they book, the booking gets exactly these.";
    const drawSched = () => { const el = tsBox && $("#tsl", tsBox); if (!el) return; const t = curTotal(), am = split(t), sum = pctSum(), off = Math.abs(sum - 100) >= 0.05;
      $("#tsn", tsBox).textContent = tsNote();
      el.innerHTML = sched.map((x, i) => `<div class="gl ms tsr" data-fk="${fkey(x)}"><div class="t"><b>${esc(x.label)}</b><span>${x.pct}% · ${esc(String(x.terms || wordingFor(x.label, i === 0, i === sched.length - 1)).replace(/\{amount\}/g, inr(am[i])).replace(/\{pct\}/g, x.pct + "%"))}</span></div>${sched.length > 1 ? mvBtns(i, sched.length, "sm") : ""}<b class="num">${inr(am[i])}</b><button class="ib" style="width:36px;height:36px" data-se="${i}" aria-label="Edit stage">${ic("edit")}</button>${sched.length > 1 ? `<button class="ib" style="width:36px;height:36px" data-sd="${i}" aria-label="Delete stage">${ic("trash")}</button>` : ""}</div>`).join("")
        + `<div class="row sp sm" style="margin-top:6px"><span class="mut">Total</span><b style="${off ? "color:var(--bad)" : ""}">${sum}% · ${inr(t)}</b></div>${off ? `<div class="warnbox" style="margin-top:10px">The stages add up to <b>${sum}%</b>. Make them 100% before saving or sending.</div>` : ""}`; };
    const schedChanged = () => { schedEdited = true; schedReset = false; $("#ni", page).value = sched.length; instManual = true; $("#ih", page).textContent = "· from the term sheet"; drawSched(); };
    /* description boxes grow with their text, so every line is visible */
    const fit = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
    const fitAll = () => requestAnimationFrame(() => $$("textarea[data-d]", page).forEach(fit));
    /* events with options (2 / 4 persons, Photos / Video, sheets, haldi type): a switch that swaps the name, price and description */
    let cat = []; catalog().then((c) => { cat = c; draw(); }).catch(() => {});
    const sib = (l) => { const m = cat.find((it) => String(l.name || "").toLowerCase() === it.name.toLowerCase() || (l.key && l.key === it.key)) || cat.find((it) => String(l.name || "").toLowerCase().startsWith(it.base.toLowerCase())); return m ? cat.filter((it) => it.group === m.group) : []; };
    /* Haldi works like the website: Bride and Groom can both be on (each its own line), Couple replaces them. */
    const isHaldi = (it) => String(it.key || "").startsWith("haldi_");
    const keyOf = (l) => l.key || (cat.find((it) => it.name.toLowerCase() === String(l.name || "").toLowerCase()) || {}).key || "";
    /* Default order = the website's event order (Engagement … Vratham, Albums). A custom event sits just before Albums. */
    const rankOf = (l) => { const k = keyOf(l); let i = k ? cat.findIndex((it) => it.key === k) : -1; if (i < 0) { const g = sib(l); if (g.length) i = cat.indexOf(g[0]); }
      if (i >= 0) return i; const a = cat.findIndex((it) => it.key === "albums"); return a >= 0 ? a - 0.5 : 1e6; };
    const defaultOrder = (ls) => ls.map((l, i) => [l, i]).sort((a, b) => rankOf(a[0]) - rankOf(b[0]) || a[1] - b[1]).map((x) => x[0]);
    /* a new event goes into its default place: after the last line that comes before it */
    const slotFor = (nl) => { const r = rankOf(nl); for (let i = lines.length - 1; i >= 0; i--) if (rankOf(lines[i]) <= r) return i + 1; return 0; };
    const haldiOn = (it) => lines.some((l) => keyOf(l) === it.key);
    const pickHaldi = (li, it) => {
      const mk = () => ({ key: it.key, name: it.name, services: [...it.services], amount: it.amount, opt: it.label });
      const hs = () => lines.map((l, i) => [l, i]).filter(([l]) => keyOf(l).startsWith("haldi_"));
      if (it.key === "haldi_couple") { lines[li] = mk(); lines = lines.filter((l, i) => i === li || !keyOf(l).startsWith("haldi_")); return; }
      const have = lines.findIndex((l) => keyOf(l) === it.key);
      if (have >= 0) { if (hs().length > 1) lines.splice(have, 1); return; }   /* tap again to remove it (the last Haldi line stays; use ✕ for that) */
      if (keyOf(lines[li]) === "haldi_couple") { lines[li] = mk(); return; }
      const last = hs().at(-1)[1]; lines.splice(last + 1, 0, mk());
    };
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
      const same = (it) => isHaldi(it) ? haldiOn(it) : it === cur;
      return `<div class="swrow" role="group" aria-label="Option">${opts.map((it) => `<button type="button" class="swb${same(it) ? " on" : ""}" data-sw="${i}:${cat.indexOf(it)}">${esc(it.label)}</button>`).join("")}</div>`; };
    let instManual = false;   /* once you type a number yourself it stays; until then it follows the events on the quotation */
    const autoInst = async () => { if (instManual) return; try { const n = await suggestInstallments(lines); $("#ni", page).value = n || ""; $("#ih", page).textContent = n ? "· suggested from the events" : ""; } catch {} };
    $("#ni", page).oninput = () => { instManual = true; $("#ih", page).textContent = "· set by you"; };
    draw(); const body = $("#lines", page);
    body.addEventListener("input", () => { linesTouched = true; drawSched(); }); body.addEventListener("click", (e) => { if (e.target.closest("[data-sw],[data-rm],.mvb")) { linesTouched = true; setTimeout(drawSched); } });
    body.oninput = (e) => { const t = e.target; if (t.dataset.a !== undefined) lines[t.dataset.a].amount = Math.max(0, +t.value || 0); if (t.dataset.n !== undefined) lines[t.dataset.n].name = t.value; if (t.dataset.d !== undefined) { lines[t.dataset.d].services = t.value.split("\n").map((x) => x.trim()).filter(Boolean); fit(t); } calc(); };
    body.onclick = (e) => { const mu = e.target.closest("[data-lm-up],[data-lm-dn]"); if (mu) { const i = +(mu.dataset.lmUp ?? mu.dataset.lmDn), j = mu.dataset.lmUp !== undefined ? i - 1 : i + 1; if (j < 0 || j >= lines.length) return; [lines[i], lines[j]] = [lines[j], lines[i]]; flip("#lines .qline", draw); return; } const sw = e.target.closest("[data-sw]"); if (sw) { const [li, ci] = sw.dataset.sw.split(":").map(Number), it = cat[ci]; if (isHaldi(it)) { pickHaldi(li, it); draw(); autoInst(); return; } lines[li] = { key: it.key, name: it.name, services: [...it.services], amount: it.amount, opt: it.label };   /* opt: which option is highlighted (kept while editing only) */ draw(); autoInst(); return; } const r = e.target.closest("[data-rm]"); if (r && lines.length > 1) { lines.splice(+r.dataset.rm, 1); draw(); autoInst(); } };
    const addLine = (l, quiet) => { linesTouched = true; const hi = isHaldi(l) ? lines.findIndex((x) => keyOf(x).startsWith("haldi_")) : -1;
      if (hi >= 0) { pickHaldi(hi, l); draw(); autoInst(); return; }   /* Haldi from "Add line" follows the same rule: Couple replaces Bride / Groom, and the other way round */
      const nl = { key: l.key || "", name: l.name, services: l.services || [], amount: l.amount || 0 }, at = slotFor(nl); lines.splice(at, 0, nl); draw(); autoInst(); if (quiet) return; const added = body.children[at]; added && added.scrollIntoView({ behavior: "smooth", block: "center" }); };
    $("#lord", page).onclick = async () => { if (!cat.length) { try { cat = await catalog(); } catch {} } const sorted = defaultOrder(lines); if (sorted.every((l, i) => l === lines[i])) return toast("Already in the default order"); lines = sorted; linesTouched = true; await flip("#lines .qline", draw); drawSched(); };
    $("#addl", page).onclick = async () => {
      let items = []; try { items = await catalog(); } catch (er) { toast(errMsg(er) + " — you can still add a custom event.", true); }
      /* one row per event (like the website); events with choices open to their options (2 / 4 persons, Photos / Video, sheets...) */
      const left = items.filter((it) => !taken(it, lines)), groups = [];
      left.forEach((it) => { let g = groups.find((x) => x.name === it.group); if (!g) groups.push((g = { name: it.group, opts: [] })); g.opts.push(it); });
      /* Tick as many events as you like (one option per event; Haldi Bride and Groom can go together), then add them all at once. */
      const picked = new Set(), isH = (it) => isHaldi(it);
      const tick = `<span class="pk" aria-hidden="true">${ic("check")}</span>`;
      const row = (g, gi) => g.opts.length === 1
        ? `<button class="li nrow" data-o="${items.indexOf(g.opts[0])}" type="button" style="width:100%;text-align:left"><div class="t"><b>${esc(g.name)}</b><span>${esc(g.opts[0].label)}</span></div><span class="mo">${inr(g.opts[0].amount)}</span>${tick}</button>`
        : `<button class="li nrow" data-g="${gi}" type="button" style="width:100%;text-align:left"><div class="t"><b>${esc(g.name)}</b><span data-gs="${gi}">${g.opts.length} options · from ${inr(Math.min(...g.opts.map((x) => x.amount)))}</span></div><span class="mo ch">${ic("chev")}</span></button>
          <div class="popts" data-gb="${gi}" hidden>${g.opts.map((x) => `<button class="li nrow" data-o="${items.indexOf(x)}" type="button"><div class="t"><b>${esc(x.label)}</b></div><span class="mo">${inr(x.amount)}</span>${tick}</button>`).join("")}</div>`;
      const o = overlay({ title: "Add events", kicker: "Quotation", kind: "modal", body: `<h3 style="margin:0 0 6px">Not selected yet</h3><p class="mut sm" style="margin:0 0 10px">Tick every event you want (choose the option for events that have one), then tap Add. Each comes with the standard price and description, and you can edit both afterwards.</p>
        <div id="pkl">${groups.length ? groups.map(row).join("") : `<p class="mut sm">Every standard event is already on this quotation.</p>`}</div>
        <div class="divider"></div><h3 style="margin:0 0 6px">Custom event</h3><p class="mut sm" style="margin:0 0 10px">Something that isn't on the price list, e.g. Post-wedding shoot.</p>
        <div class="fld"><label>Event name</label><input class="in" id="cn" placeholder="Post-Wedding Shoot"></div><div class="fld" style="margin-top:10px"><label>Description (shown on the PDF)</label><textarea class="in" id="cd" rows="3" placeholder="Candid and Traditional Photography & Videography"></textarea></div><div class="fld" style="margin-top:10px"><label>Price ₹</label><input class="in" id="cp" type="number" min="0" inputmode="numeric" placeholder="0"></div><button class="btn ghost s" id="cadd" type="button" style="margin-top:12px">${ic("plus")} Add custom event</button>`,
        footer: `<button class="btn ghost" id="padd" type="button" disabled>${ic("plus")} Add events</button>` });
      const sync = () => { $$("[data-o]", o.box).forEach((b) => b.classList.toggle("sel", picked.has(+b.dataset.o)));
        groups.forEach((g, gi) => { const el = $(`[data-gs="${gi}"]`, o.box); if (!el) return; const ch = g.opts.filter((x) => picked.has(items.indexOf(x)));
          el.textContent = ch.length ? "✓ " + ch.map((x) => x.label).join(" + ") : `${g.opts.length} options · from ${inr(Math.min(...g.opts.map((x) => x.amount)))}`; $(`[data-g="${gi}"]`, o.box)?.classList.toggle("has", !!ch.length); });
        const n = picked.size, b = $("#padd", o.box); b.disabled = !n; b.innerHTML = `${ic("plus")} ${n ? `Add ${n} event${n === 1 ? "" : "s"}` : "Add events"}`; };
      $("#pkl", o.box).onclick = (e) => {
        const ob = e.target.closest("[data-o]"); if (ob) { const k = +ob.dataset.o, it = items[k], g = groups.find((x) => x.opts.includes(it));
          if (picked.has(k)) picked.delete(k);
          else { for (const x of g.opts) { const j = items.indexOf(x); if (j === k) continue; if (!isH(it) || it.key === "haldi_couple" || x.key === "haldi_couple") picked.delete(j); } picked.add(k); }
          return sync(); }
        const gb = e.target.closest("[data-g]"); if (!gb) return; const box = $(`[data-gb="${gb.dataset.g}"]`, o.box), open = box.hidden;
        $$(".popts", o.box).forEach((x) => (x.hidden = true)); $$("[data-g]", o.box).forEach((x) => x.classList.remove("on")); if (open) { box.hidden = false; gb.classList.add("on"); }
      };
      $("#padd", o.box).onclick = () => { const list = [...picked].sort((x, y) => x - y).map((k) => items[k]); if (!list.length) return; list.forEach((it) => addLine(it, true)); o.close(); toast(`${list.length} event${list.length === 1 ? "" : "s"} added`);
        requestAnimationFrame(() => { const el = body.children[lines.length - 1]; el && el.scrollIntoView({ behavior: "smooth", block: "center" }); }); };
      $("#cadd", o.box).onclick = () => { const name = $("#cn", o.box).value.trim(); if (!name) return toast("Give the event a name.", true); addLine({ key: "", name, services: $("#cd", o.box).value.split("\n").map((x) => x.trim()).filter(Boolean), amount: Math.max(0, +$("#cp", o.box).value || 0) }); o.close(); };
    };
    /* Preview: the quotation as it stands on this screen (saved or not), shown like the lead screen does, not as the PDF. */
    $("#qpv", page).onclick = () => { const ls = lines.filter((l) => String(l.name || "").trim()), sub = ls.reduce((a, l) => a + (+l.amount || 0), 0);
      let dis = dt.value === "flat" ? +dv.value || 0 : dt.value === "percent" ? Math.round(sub * Math.min(100, +dv.value || 0) / 100) : 0; dis = Math.min(sub, dis);
      const ed = $("#ed", page).value, ni = +$("#ni", page).value || 0;
      overlay({ kicker: c.name || "Quotation", title: "Quotation preview", body: `<div class="qd" style="margin-top:0"><div class="t" style="margin-bottom:6px"><b>Quotation v${q.version} · ${inr(sub - dis)}</b><span class="mut sm">${ed ? fdate(ed) : "No date"}${ni ? ` · ${ni} installment${ni === 1 ? "" : "s"}` : ""}</span></div>
        ${ls.map((x) => `<div class="ql"><div><b>${esc(x.name)}</b>${(x.services || []).length ? `<ul class="mut sm" style="margin:4px 0 0;padding-left:18px">${x.services.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}</div><span class="mo">${inr(+x.amount || 0)}</span></div>`).join("") || `<div class="mut sm" style="padding-top:8px">No events yet.</div>`}
        ${dis ? `<div class="ql"><span>Subtotal</span><span class="mo">${inr(sub)}</span></div><div class="ql"><span>Discount</span><span class="mo">− ${inr(dis)}</span></div>` : ""}<div class="ql"><b>Total</b><b class="amb">${inr(sub - dis)}</b></div></div>` }); };
    dt.onchange = dv.oninput = calc;
    const payload = () => ({ installments: +$("#ni", page).value || null, lines: lines.filter((l) => l.name.trim()), discount_type: dt.value, discount_value: +dv.value || 0, discount_reason: $("#dr", page).value, event_date: $("#ed", page).value || null, notes: $("#qn", page).value, ...(schedEdited ? { schedule: sched } : schedReset ? { schedule: null } : {}) });
    const save = () => { touched = true; return api.patch("/quotes/" + id, payload()); };
    const stageForm = (x, i) => formModal({ title: i == null ? "Add a stage" : "Edit stage", kicker: "Term sheet", submit: i == null ? "Add stage" : "Save stage",
      fields: [{ name: "label", label: "Stage", required: true, full: true, placeholder: "e.g. Advance Payment" }, { name: "pct", label: "% of total", type: "number", step: "0.01", max: "100", required: true }, { name: "amount", label: "Amount ₹", type: "number", step: "1", min: "0" }, { name: "terms", label: "Term sheet wording", type: "textarea", full: true }],
      values: (() => { const v = x ? { ...x } : { pct: Math.max(0, Math.round((100 - pctSum()) * 100) / 100) }; v.amount = Math.round(curTotal() * (+v.pct || 0) / 100); return v; })(),
      /* % and amount stay in step: typing either one fills the other, from the quotation's total. */
      onOpen: (form) => { const pf = form.elements.pct, af = form.elements.amount; if (!pf || !af) return; const t = () => curTotal();
        pf.addEventListener("input", () => { af.value = Math.round(t() * (+pf.value || 0) / 100); });
        af.addEventListener("input", () => { const tt = t(); if (tt > 0) pf.value = Math.round((+af.value || 0) / tt * 10000) / 100; });
        termWording(form, { total: t, isFirst: i === 0, isLast: i != null && i === sched.length - 1 }); },
      onSubmit: async (v) => { const st = { label: v.label.trim(), pct: Math.round((+v.pct || 0) * 100) / 100, terms: (v.terms || "").trim() };
        const next = sched.map((x) => ({ ...x })); let at = i;
        if (i == null) { at = next.length; while (at > 0 && isFinalStage(next[at - 1].label)) at--; next.splice(at, 0, st); } else next[i] = st;
        const fin = finalIdx(next);
        if (fin !== at) { const others = Math.round(next.reduce((a, x, k) => a + (k === fin ? 0 : +x.pct || 0), 0) * 100) / 100;
          if (others > 100) throw new Error(`The other stages already add up to ${others}%. Lower one of them first.`);
          next[fin].pct = Math.round((100 - others) * 100) / 100; }
        sched = next; schedChanged(); if (fin !== at) toast(`Final stage is now ${sched[fin].pct}%`); } });
    /* The stage that takes whatever is left so the term sheet is always 100%: the last "Final" stage, else the last stage. */
    const finalIdx = (list) => { for (let k = list.length - 1; k >= 0; k--) if (isFinalStage(list[k].label)) return k; return list.length - 1; };
    const fillFinal = () => { const fin = finalIdx(sched); if (fin < 0) return; const others = Math.round(sched.reduce((a, x, k) => a + (k === fin ? 0 : +x.pct || 0), 0) * 100) / 100; if (others <= 100) sched[fin].pct = Math.round((100 - others) * 100) / 100; };
    /* Default stage order: Advance first, Final payment last, the rest in between as they are. */
    const isFinalStage = (lb) => /\bfinal\b/i.test(String(lb || "")), stageRank = (x) => /\badvance\b/i.test(x.label || "") ? 0 : isFinalStage(x.label) ? 2 : 1;
    const schedOk = () => { if (Math.abs(pctSum() - 100) >= 0.05) { toast(`The term sheet stages add up to ${pctSum()}%. Make them 100% first.`, true); return false; } return true; };
    /* Term sheet popup: everything the booking page offers (preview, PDF, email, WhatsApp, standard schedule, add / edit / delete stages). */
    $("#tso", page).onclick = () => {
      const snap = () => ({ sched: sched.map((x) => ({ ...x })), schedEdited, schedReset, ni: $("#ni", page).value, ih: $("#ih", page).textContent, instManual });
      let keep = snap(), saved = false, savedAny = false;
      const o = overlay({ kicker: c.name || "Quotation", title: "Payment Schedule & Terms", wide: true,
        body: `<p class="mut sm" id="tsn" style="margin:0 0 12px"></p><div class="row" style="gap:8px;flex-wrap:wrap;margin:0 0 14px"><button class="btn ghost xs" id="tsv">${ic("eye")} Preview</button><button class="btn ghost xs" id="tsp">${ic("down")} Term sheet PDF</button><button class="btn ghost xs" id="tsm">${ic("mail")} Email term sheet</button><button class="btn ghost xs" id="tsw">${ic("wa")} WhatsApp</button><button class="btn ghost xs" id="tsr">Apply standard schedule</button><button class="btn ghost xs" id="tso2" type="button">Default order</button><button class="btn ghost s" id="tsa">${ic("plus")} Add stage</button></div><div id="tsl"></div>`,
        footer: `<button class="btn ghost" data-tc>Cancel</button><button class="btn ghost" id="tss">${ic("check")} Save term sheet</button>`,
        onClose: () => { tsBox = null; if (!saved) { sched = keep.sched; schedEdited = keep.schedEdited; schedReset = keep.schedReset; $("#ni", page).value = keep.ni; $("#ih", page).textContent = keep.ih; instManual = keep.instManual; } if (savedAny) reload(); } });
      tsBox = o.box; drawSched();
      /* Save and stay here: the stages are read back from the server (Apply standard fills them in) and shown at once. */
      const commit = async (msg) => { await save(); savedAny = true;
        const fresh = (await api.get("/quotes/" + id)).quote; Object.assign(q, { schedule: fresh.schedule, schedule_custom: fresh.schedule_custom, schedule_from_booking: fresh.schedule_from_booking });
        sched = (fresh.schedule || []).map((x) => ({ label: x.label, terms: x.terms || "", pct: x.pct })); schedEdited = false; schedReset = false;
        if (fresh.installments) { $("#ni", page).value = fresh.installments; }
        keep = snap(); saved = false; drawSched(); toast(msg); };
      $("[data-tc]", o.box).onclick = () => o.close();
      $("#tsl", o.box).onclick = async (e) => { const mu = e.target.closest("[data-sm-up],[data-sm-dn]"); if (mu) { const i = +(mu.dataset.smUp ?? mu.dataset.smDn), j = mu.dataset.smUp !== undefined ? i - 1 : i + 1; if (j < 0 || j >= sched.length) return; [sched[i], sched[j]] = [sched[j], sched[i]]; flip("#tsl .tsr", schedChanged); return; } const ed = e.target.closest("[data-se]"); if (ed) return stageForm(sched[+ed.dataset.se], +ed.dataset.se); const del = e.target.closest("[data-sd]"); if (del && sched.length > 1 && await confirmBox({ title: "Remove this stage?", message: `<b>${esc(sched[+del.dataset.sd].label)}</b> is removed and its % goes to the Final stage, so the total stays 100%.`, confirm: "Remove" })) { sched.splice(+del.dataset.sd, 1); fillFinal(); schedChanged(); } };
      $("#tsa", o.box).onclick = () => stageForm(null, null);
      $("#tso2", o.box).onclick = () => { const s2 = sched.map((x, i) => [x, i]).sort((a, b) => stageRank(a[0]) - stageRank(b[0]) || a[1] - b[1]).map((x) => x[0]); if (s2.every((x, i) => x === sched[i])) return toast("Already in the default order"); sched = s2; flip("#tsl .tsr", schedChanged); };
      $("#tsr", o.box).onclick = async () => { if (!(await confirmBox({ title: "Apply the standard schedule?", message: "Replaces these stages with the standard schedule for the events on this quotation" + (q.schedule_from_booking ? ", and the booking's payment stages with it." : "."), confirm: "Apply" }))) return; schedEdited = false; schedReset = true; try { await commit("Standard schedule applied"); } catch (er) { toast(errMsg(er), true); } };
      $("#tss", o.box).onclick = (e) => { if (!schedOk()) return; act(e.currentTarget, () => commit("Term sheet saved")); };
      $("#tsv", o.box).onclick = () => { const t = curTotal(), am = split(t); overlay({ kicker: "Term sheet", title: "Payment Schedule & Terms", wide: true, body: `<p class="mut sm" style="margin-bottom:12px">For ${esc(c.name || "client")} · quotation total <b>${inr(t)}</b></p>${sched.map((x, i) => `<div class="gl pad-s" style="margin-bottom:10px"><div class="row sp"><b>${esc(x.label)} (${x.pct}%)</b><b class="num">${inr(am[i])}</b></div><p class="mut sm" style="margin-top:6px">${esc(String(x.terms || wordingFor(x.label, i === 0, i === sched.length - 1)).replace(/\{amount\}/g, inr(am[i])).replace(/\{pct\}/g, x.pct + "%"))}</p></div>`).join("")}`, footer: `<button class="btn ghost" data-x2>Close</button>` }).box.querySelector("[data-x2]").onclick = (ev) => ev.target.closest(".modal").querySelector("[data-x]").click(); };
      $("#tsp", o.box).onclick = async () => { if (!schedOk()) return; try { await save(); savedAny = true; schedEdited = false; schedReset = false; keep = snap(); } catch (er) { return toast(errMsg(er), true); } pdf(`/quotes/${id}/term-sheet`, `Payment_Schedule_Terms_${(c.name || "client").replace(/\W+/g, "_")}.pdf`); };
      $("#tsw", o.box).onclick = async () => { if (!schedOk()) return; try { await save(); savedAny = true; schedEdited = false; schedReset = false; keep = snap(); } catch (er) { return toast(errMsg(er), true); } waSend({ kind: "qterm", id, title: "Term sheet on WhatsApp" }); };
      $("#tsm", o.box).onclick = async (e) => { const btn = e.currentTarget; if (!schedOk()) return; if (!c.email) return toast("No email on file — download the PDF instead.", true); const to = await chooseRecipient("qterm", id, "email", { value: c.email }); if (!to) return; if (!(await confirmBox({ title: "Email the term sheet?", message: `Sends the Payment Schedule & Terms PDF to ${esc(to.value)}.`, confirm: "Send" }))) return; act(btn, async () => { await save(); savedAny = true; schedEdited = false; schedReset = false; keep = snap(); await api.post(`/quotes/${id}/term-sheet`, { to: to.value }); }, "Term sheet sent"); };
    };
    $("#qs", page).onclick = (e) => schedEdited && !schedOk() ? null : act(e.currentTarget, async () => { await save(); reload(); }, "Quotation saved");
    /* Quote image: the same quotation as pictures (one per page), to send in Instagram or WhatsApp chat. */
    $("#qimg", page).onclick = (e) => act(e.currentTarget, async () => {
      await save(); if (!lines.filter((l) => l.name.trim()).length) throw new Error("Add the events first.");
      const res = await fetch(`/api/crm/quotes/${id}/pdf`, { credentials: "include", headers: { "X-CRM": "1" } });
      if (!res.ok) throw new Error("Could not make the quotation.");
      const bytes = new Uint8Array(await res.arrayBuffer());
      const pdfjs = await import("/js/vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = "/js/vendor/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: bytes }).promise, base = `Quotation_${(c.name || "client").replace(/\W+/g, "_")}`, files = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 2.2 }), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
        const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: cx, viewport: vp }).promise;
        const blob = await new Promise((r) => cv.toBlob(r, "image/png")); files.push(new File([blob], `${base}${doc.numPages > 1 ? "-" + i : ""}.png`, { type: "image/png" }));
      }
      /* every page is saved to the phone (Downloads / gallery) first, then the share sheet opens for WhatsApp / Instagram */
      for (const f of files) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
      if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files, title: base }); } catch {} }
    }, "Quote images saved to your phone");
    $("#qp", page).onclick = async (e) => { try { await save(); } catch (er) { return toast(errMsg(er), true); } pdf(`/quotes/${id}/pdf`, `Quotation_${(c.name || "client").replace(/\W+/g, "_")}.pdf`); };
    $("#qw", page).onclick = async () => { try { await save(); } catch (er) { return toast(errMsg(er), true); } waSend({ kind: "quote", id, title: "Quotation on WhatsApp", after: reload }); };
    $("#qm", page).onclick = async (e) => { const btn = e.currentTarget; if (!c.email) return toast("No email on file — download the PDF instead.", true); const to = await chooseRecipient("quote", id, "email", { value: c.email }); if (!to) return; if (!(await confirmBox({ title: "Email this quotation?", message: `Sends the quotation PDF to ${esc(to.value)} with the current amounts${dt.value !== "none" ? " and discount" : ""}.`, confirm: "Send email" }))) return; act(btn, async () => { await save(); await api.post(`/quotes/${id}/send`, { to: to.value }); reload(); }, "Quotation emailed"); };
    $("#qa", page)?.addEventListener("click", async (e) => { if (!(await confirmBox({ title: "Accept and book?", message: "Locks in these amounts and creates the booking with event timeline, costs and payment schedule.", confirm: "Accept & book" }))) return; act(e.currentTarget, async () => { await save(); let r;
      try { r = await api.post(`/quotes/${id}/accept`, {}); }
      catch (err) { if (err.code !== "already_booked") throw err;
        /* Already booked: update that booking with this quotation instead of making a second one. */
        if (!(await confirmBox({ title: "Update the existing booking?", message: `<b>${esc(c.name || "This couple")}</b> is already booked. This quotation will update that booking: total, events and payment stages. Payments, invoices and screenshots already recorded stay as they are.`, confirm: "Update booking" }))) return;
        r = await api.post(`/quotes/${id}/accept`, { mode: "update" }); }
      go("/bookings/" + r.booking_id); }, "Booked"); });
    $("#qd", page)?.addEventListener("click", async () => { if (await confirmBox({ title: "Delete this draft?", message: "The draft moves to the Recycle bin. You can restore or permanently delete it there.", confirm: "Move to recycle bin", danger: true })) { await api.delete("/quotes/" + id); toast("Moved to the Recycle bin"); go("/quotes"); } });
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
  return { html: `<div class="grid2"><section class="gl orbit pad rv"><h2>Payment details</h2><p class="mut sm" style="margin:4px 0 16px">These appear in every invoice and payment reminder, by email and on WhatsApp, and in the advance message to a couple.</p><form class="stack" id="sf"><div class="fld"><label>UPI ID</label><input class="in" name="upi_id" value="${esc(s.upi_id || "")}" placeholder="name@bank"></div><div class="fld"><label>PhonePe / GPay number</label><input class="in" name="phonepe" type="tel" inputmode="numeric" value="${esc(s.phonepe || "")}" placeholder="8374967795"></div><div class="fld"><label>Bank details</label><textarea class="in" name="bank_details" rows="5" placeholder="Account name&#10;Account number&#10;IFSC">${esc(s.bank_details || "")}</textarea></div><div class="fld"><label>Note to clients</label><textarea class="in" name="payment_note" placeholder="e.g. Please share the screenshot after payment.">${esc(s.payment_note || "")}</textarea></div><button class="btn ghost" type="submit">${ic("check")} Save details</button></form></section>
  <section class="gl pad rv"><h2>Account</h2><p class="mut sm" style="margin:4px 0 16px">Signed in with a one-time code.</p><div class="stack"><a class="btn ghost" href="/crm/classic.html">Open classic CRM</a><p class="mut sm">Classic view keeps the original dashboard if you ever need it.</p></div></section>${notifyCardHtml()}</div>`,
    after(p) { notifyCardInit(p); $("#sf", p).onsubmit = (e) => { e.preventDefault(); act($("button", e.target), () => api.put("/settings", readForm(e.target)), "Payment details saved"); }; } };
});
