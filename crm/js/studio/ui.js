/* Studio UI kit: helpers, icons, overlays, date picker, charts. No dependencies. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
export const inrK = (n) => { n = Number(n) || 0; return n >= 1e7 ? "₹" + (n / 1e7).toFixed(2) + "Cr" : n >= 1e5 ? "₹" + (n / 1e5).toFixed(n >= 1e6 ? 1 : 2).replace(/\.?0+$/, "") + "L" : inr(n); };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const ymd = (d = new Date()) => { const z = new Date(d.getTime() + 330 * 60000); return z.toISOString().slice(0, 10); };
export const fdate = (s) => { if (!s) return "—"; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : esc(s); };
export const fshort = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : "—"; };
export const daysTo = (s) => { if (!s) return null; const a = new Date(s.slice(0, 10) + "T00:00:00Z"), b = new Date(ymd() + "T00:00:00Z"); return Math.round((a - b) / 864e5); };
export const rel = (s) => { const d = daysTo(s); if (d === null) return ""; return d === 0 ? "Today" : d === 1 ? "Tomorrow" : d === -1 ? "Yesterday" : d > 0 ? `in ${d} days` : `${-d} days ago`; };
export const ftime = (s) => { if (!s) return "—"; const d = new Date(String(s).replace(" ", "T") + "Z"); return isNaN(d) ? esc(s) : d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }); };
export const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

const P = {
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="10" rx="1.5"/><rect x="16" y="4" width="5" height="13" rx="1.5"/>',
  cam: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  file: '<path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  rupee: '<path d="M7 5h10M7 9h10M7 5c5 0 7 2 7 4s-2 4-7 4l7 7"/>',
  wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8z"/><path d="M9 9.5c.3 2.5 2.5 4.7 5 5l1.2-1.2-1.8-.9-.8.6a4 4 0 0 1-1.6-1.6l.6-.8-.9-1.8z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  down: '<path d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14"/>', send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M5 4 2.5 6.5M19 4l2.5 2.5"/>', out: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9"/>',
  pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>', chev: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M6 15l6-6 6 6"/>', dn: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 5l-7 7 7 7"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', sort: '<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
};
export const ic = (n, c = "") => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
/* A steady id for a row object, so it can slide from its old place to its new one. */
const fkMap = new WeakMap(); let fkN = 0;
export const fkey = (o) => { if (!fkMap.has(o)) fkMap.set(o, "r" + ++fkN); return fkMap.get(o); };
/* Move up / down arrows for a list (quotation lines, payment stages). */
export const mvBtns = (i, n, name) => `<span class="mv"><button type="button" class="ib mvb" data-${name}-up="${i}" aria-label="Move up"${i === 0 ? " disabled" : ""}>${ic("up")}</button><button type="button" class="ib mvb" data-${name}-dn="${i}" aria-label="Move down"${i === n - 1 ? " disabled" : ""}>${ic("dn")}</button></span>`;
/* Smooth slide when a list changes order: note where each row ([data-fk]) was, redraw, then slide every row from its old place to its new one. */
export async function flip(sel, change) {
  const before = new Map(); document.querySelectorAll(sel).forEach((e) => before.set(e.dataset.fk, e.getBoundingClientRect().top));
  await change();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(sel).forEach((e) => { const t = before.get(e.dataset.fk); if (t == null) return; const dy = t - e.getBoundingClientRect().top; if (Math.abs(dy) > 1) e.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" }); });
}

/* ---------- toasts ---------- */
export function toast(msg, err) {
  let box = $(".toasts"); if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
  const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg; box.append(t);
  setTimeout(() => { t.style.transition = "opacity .4s, transform .4s"; t.style.opacity = 0; t.style.transform = "translateY(10px)"; setTimeout(() => t.remove(), 450); }, err ? 4800 : 2600);
}

/* ---------- overlays ---------- */
let stack = [];
/* Opens a popup only once: tapping the button again while it is loading or open does nothing. */
const opening = new Set();
export async function openOnce(key, fn) { if (opening.has(key) || document.querySelector(`[data-okey="${key}"]`)) return; opening.add(key); try { return await fn(); } finally { opening.delete(key); } }
export function overlay({ title, kicker, body, footer, kind = "modal", wide, onClose, key }) {
  const scrim = document.createElement("div"); scrim.className = "scrim";
  const box = document.createElement("div"); box.className = `${kind} gl ${wide ? "wide" : ""}`; box.setAttribute("role", "dialog"); if (key) box.dataset.okey = key; box.setAttribute("aria-modal", "true");
  box.innerHTML = `<div class="ov-h"><div class="t">${kicker ? `<span class="mo">${esc(kicker)}</span>` : ""}<h2>${title || ""}</h2></div><button class="ib" data-x aria-label="Close">${ic("x")}</button></div><div class="ov-b"></div>${footer ? `<div class="ov-f"></div>` : ""}`;
  const b = $(".ov-b", box); if (typeof body === "string") b.innerHTML = body; else if (body) b.append(body);
  const f = $(".ov-f", box); if (f && footer) { if (typeof footer === "string") f.innerHTML = footer; else f.append(footer); }
  /* A popup opened from another one sits fully on top: its shade covers the one below, and the one below can't be clicked until this one closes. */
  const depth = stack.length; if (depth) { scrim.style.zIndex = 70 + depth * 2; box.style.zIndex = 71 + depth * 2; stack.forEach((x) => { x.box.inert = true; }); }
  document.body.append(scrim, box);
  const prevFocus = document.activeElement; document.documentElement.style.overflow = "hidden";
  const api = { box, body: b, footer: f, close() { if (!box.isConnected) return; delete box.dataset.okey; box.style.transition = "opacity .25s, transform .3s"; box.style.opacity = 0; scrim.style.opacity = 0; scrim.style.transition = "opacity .25s"; stack = stack.filter((x) => x !== api); const top = stack.at(-1); if (top) top.box.inert = false;
    setTimeout(() => { box.remove(); scrim.remove(); if (!stack.length) document.documentElement.style.overflow = ""; prevFocus?.focus?.(); onClose?.(); }, 250); } };
  /* popups with an ✕ close only with the ✕ (or Esc on a keyboard), never by tapping outside */ $("[data-x]", box).onclick = () => api.close(); stack.push(api);
  setTimeout(() => ($("input,select,textarea", b) || $("[data-x]", box)).focus({ preventScroll: true }), 80);
  return api;
}
export function closeAll() { [...stack].forEach((o) => o.close()); $(".cal")?.remove(); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const c = $(".cal"); if (c) return c.remove(); stack.at(-1)?.close(); } });
/* Pick one of several actions. Resolves to the option id, or null if cancelled. */
export function pickOption({ title, kicker = "Choose", message = "", options }) {
  return new Promise((res) => {
    let done = false; const fin = (v) => { if (done) return; done = true; res(v); };
    const o = overlay({ title, kicker, body: `<p class="mut">${message}</p><div class="stack gap-s" style="margin-top:16px">${options.map((x, i) => `<button class="opt ${i ? "" : "pri"}" data-o="${x.id}"><b>${x.label}</b>${x.hint ? `<span>${x.hint}</span>` : ""}</button>`).join("")}</div>`, onClose: () => fin(null) });
    o.box.addEventListener("click", (e) => { const b = e.target.closest("[data-o]"); if (b) { fin(b.dataset.o); o.close(); } });
  });
}
export function confirmBox({ title, message, confirm = "Confirm", danger, typed, check, kicker }) {
  /* "Permanent action" only when it really is: anything that goes to the Recycle bin can be restored */
  const kk = kicker || (danger ? (/recycle bin/i.test(String(message)) ? "Can be restored" : "Permanent action") : "Please confirm");
  return new Promise((res) => {
    const o = overlay({ title, kicker: kk, body: `<p class="mut">${message}</p>${typed ? `<div class="fld" style="margin-top:16px"><label>Type <b class="amb">${esc(typed)}</b> to confirm</label><input class="in" id="cf" autocomplete="off"></div>` : ""}${check ? `<label class="ckrow"><input type="checkbox" id="ck"><span>${esc(check)}</span></label>` : ""}`,
      footer: `<button class="btn ghost" data-n>Cancel</button><button class="btn ${danger ? "danger" : "ghost"}" data-y ${typed || check ? "disabled" : ""}>${confirm}</button>`, onClose: () => res(false) });
    const y = $("[data-y]", o.box); if (check) $("#ck", o.box).onchange = (e) => (y.disabled = !e.target.checked); if (typed) $("#cf", o.box).oninput = (e) => (y.disabled = e.target.value.trim().toLowerCase() !== typed.toLowerCase());
    $("[data-n]", o.box).onclick = () => o.close(); y.onclick = () => { res(true); o.onClose = null; o.close(); };
  });
}

/* ---------- date picker (themed calendar) ---------- */
export function enhanceSelects(root = document) {
  $$("select.in", root).forEach((sel) => {
    if (sel.dataset.cs) return; sel.dataset.cs = 1; sel.classList.add("cs-native");
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "in cs-btn"; btn.setAttribute("aria-haspopup", "listbox");
    const sync = () => { btn.innerHTML = `<span>${esc(sel.selectedOptions[0]?.textContent || "")}</span>`; };
    sel.after(btn); sync(); sel.addEventListener("change", sync); sel.csSync = sync;   /* call after setting .value in code, so the shown choice follows */
    const open = () => {
      $(".cs-pop")?.remove(); const pop = document.createElement("div"); pop.className = "cs-pop gl"; pop.setAttribute("role", "listbox");
      pop.innerHTML = [...sel.options].map((o, i) => `<button type="button" role="option" data-i="${i}" class="${o.selected ? "on" : ""}">${esc(o.textContent)}${o.selected ? ic("check") : ""}</button>`).join(""); document.body.append(pop);
      const r = btn.getBoundingClientRect(), h = Math.min(pop.scrollHeight, 300); let t = r.bottom + 6; if (t + h > innerHeight - 8) t = Math.max(8, r.top - h - 6);
      pop.style.cssText += `;left:${Math.min(r.left, innerWidth - r.width - 8)}px;top:${t}px;width:${r.width}px;max-height:300px`;
      $(".on", pop)?.scrollIntoView({ block: "nearest" });
      const close = () => { pop.remove(); document.removeEventListener("pointerdown", off, true); document.removeEventListener("keydown", key, true); };
      const off = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) close(); };
      const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); btn.focus(); } };
      pop.onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; sel.selectedIndex = +b.dataset.i; sel.dispatchEvent(new Event("change", { bubbles: true })); close(); btn.focus(); };
      document.addEventListener("pointerdown", off, true); document.addEventListener("keydown", key, true);
    };
    btn.onclick = () => ($(".cs-pop") ? $(".cs-pop").remove() : open());
    btn.onkeydown = (e) => { if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(); } };
  });
}
export function attachDates(root = document) {
  enhanceSelects(root);
  $$("input.date", root).forEach((inp) => {
    if (inp.dataset.dp) return; inp.dataset.dp = 1; inp.readOnly = true; inp.placeholder ||= "Pick a date";
    const show = () => openCal(inp); inp.addEventListener("click", show); inp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } if (e.key === "Backspace" || e.key === "Delete") { inp.value = ""; inp.dispatchEvent(new Event("change", { bubbles: true })); } });
  });
}
function openCal(inp) {
  $(".cal")?.remove(); const cal = document.createElement("div"); cal.className = "cal gl"; document.body.append(cal);
  const cur = /^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : ymd(); let y = +cur.slice(0, 4), m = +cur.slice(5, 7) - 1;
  const pos = () => { const r = inp.getBoundingClientRect(); const w = 292, h = 360; let l = Math.min(Math.max(8, r.left), innerWidth - w - 8), t = r.bottom + 8; if (t + h > innerHeight) t = Math.max(8, r.top - h - 8); cal.style.left = l + "px"; cal.style.top = t + "px"; };
  const draw = () => {
    const first = new Date(Date.UTC(y, m, 1)).getUTCDay(), n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), today = ymd();
    let g = "SMTWTFS".split("").map((d) => `<i>${d}</i>`).join("") + "<span></span>".repeat(first).replace(/<span><\/span>/g, "<i></i>");
    for (let d = 1; d <= n; d++) { const s = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`; g += `<button type="button" data-d="${s}" class="${s === today ? "td" : ""} ${s === inp.value ? "sel" : ""}">${d}</button>`; }
    cal.innerHTML = `<div class="h"><button type="button" data-p>${ic("left")}</button><b>${MONTHS[m]} ${y}</b><button type="button" data-n>${ic("chev")}</button></div><div class="g">${g}</div><div class="f"><button type="button" data-t>Today</button><button type="button" data-c>Clear</button></div>`;
    pos();
  };
  const set = (v) => { inp.value = v; inp.dispatchEvent(new Event("change", { bubbles: true })); inp.dispatchEvent(new Event("input", { bubbles: true })); cal.remove(); };
  cal.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.d) set(b.dataset.d); else if ("p" in b.dataset) { m--; if (m < 0) { m = 11; y--; } draw(); } else if ("n" in b.dataset) { m++; if (m > 11) { m = 0; y++; } draw(); } else if ("t" in b.dataset) set(ymd()); else if ("c" in b.dataset) set(""); };
  draw(); setTimeout(() => { const off = (e) => { if (!cal.contains(e.target) && e.target !== inp) { cal.remove(); document.removeEventListener("pointerdown", off); } }; document.addEventListener("pointerdown", off); }, 0);
}

/* ---------- motion helpers ---------- */
export function countUp(el, to, fmt = inr, ms = 1100) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) { el.textContent = fmt(to); return; }
  const t0 = performance.now(); const step = (t) => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(to); }; requestAnimationFrame(step);
}
/* instant = a background refresh: show the final state straight away (no fade-in, no count-up, no bars growing), so nothing blinks. */
export function animateIn(root, instant = false) {
  const fmtOf = (el) => (el.dataset.fmt === "n" ? (v) => String(Math.round(v)) : el.dataset.fmt === "k" ? inrK : inr);
  if (instant) {
    const els = $$("[data-w],[data-h],[data-dash],[data-off],.rv", root); els.forEach((el) => (el.style.transition = "none"));
    $$("[data-count]", root).forEach((el) => (el.textContent = fmtOf(el)(+el.dataset.count)));
    $$("[data-w]", root).forEach((el) => (el.style.width = el.dataset.w + "%")); $$("[data-h]", root).forEach((el) => (el.style.height = el.dataset.h + "%"));
    $$("[data-dash]", root).forEach((el) => (el.style.strokeDasharray = el.dataset.dash)); $$("[data-off]", root).forEach((el) => (el.style.strokeDashoffset = el.dataset.off));
    $$(".rv", root).forEach((el) => el.classList.add("shown"));
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((el) => (el.style.transition = ""))));
    $$(".gl.hv", root).forEach((el) => { el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); el.style.setProperty("--mx", e.clientX - r.left + "px"); el.style.setProperty("--my", e.clientY - r.top + "px"); }); });
    return;
  }
  $$("[data-count]", root).forEach((el) => countUp(el, +el.dataset.count, fmtOf(el)));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$("[data-w]", root).forEach((el) => (el.style.width = el.dataset.w + "%")); $$("[data-h]", root).forEach((el) => (el.style.height = el.dataset.h + "%"));
    $$("[data-dash]", root).forEach((el) => (el.style.strokeDasharray = el.dataset.dash)); $$("[data-off]", root).forEach((el) => (el.style.strokeDashoffset = el.dataset.off));
  }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("shown"); io.unobserve(e.target); } }), { threshold: .08 });
  $$(".rv", root).forEach((el, i) => { el.style.setProperty("--d", Math.min(i, 8) * .05 + "s"); io.observe(el); });
  $$(".gl.hv", root).forEach((el) => { el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); el.style.setProperty("--mx", e.clientX - r.left + "px"); el.style.setProperty("--my", e.clientY - r.top + "px"); }); });
}

/* ---------- charts (inline SVG) ---------- */
export function sparkline(vals) {
  if (!vals.length) vals = [0, 0]; if (vals.length < 2) vals = [vals[0], vals[0]]; const mx = Math.max(...vals, 1), w = 100, h = 30;
  const pts = vals.map((v, i) => [i * (w / (vals.length - 1)), h - 3 - (v / mx) * (h - 8)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none"><defs><linearGradient id="spk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e0a96d" stop-opacity=".35"/><stop offset="1" stop-color="#e0a96d" stop-opacity="0"/></linearGradient></defs><path class="fill" d="${d} L100 30 L0 30Z"/><path d="${d}" vector-effect="non-scaling-stroke"/></svg>`;
}
export function ringSvg(pct, size = 74, stroke = 7, center = "") {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#f0c58f"/><stop offset="1" stop-color="#e0a96d"/></linearGradient></defs><circle class="tk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${off}"/></svg><span class="c"><b>${center || Math.round(pct) + "%"}</b></span></span>`;
}
export function donutSvg(parts, centerTop, centerSub) {
  const R = 78, C = 2 * Math.PI * R, tot = parts.reduce((s, p) => s + p.v, 0) || 1; let acc = 0;
  const segs = parts.map((p, i) => { const len = (p.v / tot) * C, gap = parts.filter((x) => x.v > 0).length > 1 && p.v > 0 ? 3 : 0; const s = `<circle class="${p.cls || "c" + (i % 8)}" data-i="${i}" cx="95" cy="95" r="${R}" stroke-dasharray="0 ${C}" data-dash="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-acc}"/>`; acc += len; return s; }).join("");
  return `<div class="donut"><svg viewBox="0 0 190 190"><circle class="tk" cx="95" cy="95" r="${R}"/>${segs}</svg><div class="c"><div><b>${centerTop}</b><div class="mo" style="margin-top:4px">${centerSub}</div></div></div></div>`;
}
export const pill = (s) => `<span class="pill p-${esc(String(s).replace(/ /g, "\\ "))}">${esc(String(s).replace(/_/g, " "))}</span>`;
export const chip = (label, on, attrs = "", n) => `<button class="chip ${on ? "on" : ""}" ${attrs}>${label}${n != null ? ` <i>${n}</i>` : ""}</button>`;
export function readForm(root) {
  const o = {}; $$("[name]", root).forEach((el) => { o[el.name] = el.type === "checkbox" ? el.checked : el.value; }); return o;
}
export function download(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
export async function busy(btn, fn) { const t = btn.innerHTML; btn.disabled = true; btn.style.opacity = .6; btn.textContent = "Please wait…"; try { return await fn(); } finally { btn.disabled = false; btn.style.opacity = ""; btn.innerHTML = t; } }

export function areaChart(labels, a, b, names = ["Booked", "Received"]) {
  const W = 640, H = 230, L = 8, R = 8, T = 16, B = 30, mx = Math.max(...a, ...b, 1) * 1.1, n = labels.length; if (n < 2) return `<div class="empty">No data yet</div>`;
  const X = (i) => L + i * ((W - L - R) / (n - 1)), Y = (v) => T + (H - T - B) * (1 - v / mx);
  const path = (arr) => { let d = `M${X(0)} ${Y(arr[0])}`; for (let i = 1; i < n; i++) { const cx = (X(i - 1) + X(i)) / 2; d += ` C${cx} ${Y(arr[i - 1])} ${cx} ${Y(arr[i])} ${X(i)} ${Y(arr[i])}`; } return d; };
  const grid = [0, .25, .5, .75, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${T + (H - T - B) * f}" y2="${T + (H - T - B) * f}" stroke="rgba(255,255,255,.06)"/>`).join("");
  const lab = labels.map((l, i) => (n > 8 && (n - 1 - i) % 2 ? "" : `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" fill="#948f87" font-size="10" font-family="DM Mono,monospace">${l}</text>`)).join("");
  const dots = (arr, col) => arr.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="#0a0a0c" stroke="${col}" stroke-width="2"><title>${labels[i]}: ${inr(v)}</title></circle>`).join("");
  return `<svg class="area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e0a96d" stop-opacity=".4"/><stop offset="1" stop-color="#e0a96d" stop-opacity="0"/></linearGradient><linearGradient id="gb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7f9aa8" stop-opacity=".35"/><stop offset="1" stop-color="#7f9aa8" stop-opacity="0"/></linearGradient></defs>${grid}
  <path d="${path(a)} L${X(n - 1)} ${H - B} L${X(0)} ${H - B}Z" fill="url(#ga)"/><path class="ln" d="${path(a)}" stroke="#e0a96d"/><path d="${path(b)} L${X(n - 1)} ${H - B} L${X(0)} ${H - B}Z" fill="url(#gb)"/><path class="ln" d="${path(b)}" stroke="#7f9aa8"/>${dots(a, "#e0a96d")}${dots(b, "#7f9aa8")}${lab}</svg>
  <div class="legend"><span><i style="background:#e0a96d"></i>${names[0]}</span><span><i style="background:#7f9aa8"></i>${names[1]}</span></div>`;
}
export function tripleRing(rings, size = 190) {
  const cx = size / 2, st = 11, gap = 6; const defs = `<defs><linearGradient id="tr0" x1="0" x2="1"><stop offset="0" stop-color="#f0c58f"/><stop offset="1" stop-color="#e0a96d"/></linearGradient><linearGradient id="tr1" x1="0" x2="1"><stop offset="0" stop-color="#b3c4cd"/><stop offset="1" stop-color="#7f9aa8"/></linearGradient><linearGradient id="tr2" x1="0" x2="1"><stop offset="0" stop-color="#efeae2"/><stop offset="1" stop-color="#c9bfae"/></linearGradient></defs>`;
  const arcs = rings.map((r, i) => { const rad = cx - st / 2 - 2 - i * (st + gap), c = 2 * Math.PI * rad, off = c * (1 - Math.max(0, Math.min(100, r.pct)) / 100);
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${st}"/><circle class="tr" cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="url(#tr${i})" stroke-width="${st}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${off}" style="transition:stroke-dashoffset 1.6s var(--ease) ${i * .18}s;filter:drop-shadow(0 0 6px rgba(224,169,109,.45))"/>`; }).join("");
  return `<div class="trw"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">${defs}${arcs}</svg><div class="trl">${rings.map((r, i) => `<div><i style="background:${["#e0a96d", "#7f9aa8", "#efeae2"][i]}"></i><span>${r.label}</span><b>${Math.round(r.pct)}%</b></div>`).join("")}</div></div>`;
}
export function heatCal(counts, start) {
  const map = Object.fromEntries(counts.map((c) => [c.d, c.n])), d0 = new Date(start + "T00:00:00Z"), pad = (d0.getUTCDay() + 6) % 7, M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; let out = "", months = "", last = -1;
  for (let w = 0; w < 12; w++) {
    const first = new Date(d0.getTime() + Math.max(0, w * 7 + 3 - pad) * 864e5), mo = first.getUTCMonth(); months += `<span>${mo !== last ? M[mo] : ""}</span>`; last = mo;
    out += `<div class="hw">`;
    for (let d = 0; d < 7; d++) { const i = w * 7 + d - pad; if (i < 0 || i > 83) { out += `<i class="hc off"></i>`; continue; } const dt = new Date(d0.getTime() + i * 864e5), k = dt.toISOString().slice(0, 10), n = map[k] || 0; out += `<i class="hc ${n ? "on l" + Math.min(n, 3) : ""} ${i === 0 ? "td" : ""}" title="${k}${n ? " · " + n + " shoot" + (n > 1 ? "s" : "") : ""}">${dt.getUTCDate()}</i>`; }
    out += `</div>`;
  }
  return `<div class="heatwrap"><div class="hm"><span></span>${months}</div><div class="heatrow"><div class="hd"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div class="heat">${out}</div></div></div><div class="legend"><span><i style="background:rgba(255,255,255,.07)"></i>Free</span><span><i style="background:#e0a96d"></i>Shoot</span><span><i style="background:#f6dcb4"></i>2+ shoots</span></div>`;
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); try { document.execCommand("copy"); } catch {} a.remove(); }
  toast("Copied");
}

/* ---- Today / This month / All time filter, remembered per tab ---- */
const RSTORE = (() => { try { return JSON.parse(sessionStorage.getItem("kp_range") || "{}"); } catch { return {}; } })();
export const getRange = (k) => RSTORE[k] || "all";
/* Custom range (Dec 2026): stored as "c:YYYY-MM-DD:YYYY-MM-DD" */
const RMON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dshort = (d) => `${+d.slice(8, 10)} ${RMON[+d.slice(5, 7) - 1]}`;
export const customLabel = (r) => { const m = /^c:(.{10}):(.{10})$/.exec(r || ""); return m ? (m[1] === m[2] ? dshort(m[1]) : `${dshort(m[1])} – ${dshort(m[2])}`) : "Custom"; };
export async function pickCustomRange(current) {
  const m = /^c:(.{10}):(.{10})$/.exec(current || ""), today = ymd();
  const { formModal } = await import("./v-book.js");
  return new Promise((res) => {
    formModal({ kicker: "Date range", title: "Choose dates", submit: "Show", values: { from: m ? m[1] : today.slice(0, 8) + "01", to: m ? m[2] : today },
      fields: [{ name: "from", label: "From", type: "date", required: true }, { name: "to", label: "To", type: "date", required: true }],
      onSubmit: async (v) => { if (!v.from || !v.to) throw new Error("Choose both dates"); const [a, b] = v.from <= v.to ? [v.from, v.to] : [v.to, v.from]; res(`c:${a}:${b}`); } });
  });
}
export const rangeSeg = (k) => `<div class="seg rseg" data-rk="${k}">${[["today", "Today"], ["month", "This month"], ["all", "All time"]].map(([v, l]) => `<button class="${getRange(k) === v ? "on" : ""}" data-r="${v}">${l}</button>`).join("")}<button class="${String(getRange(k)).startsWith("c:") ? "on" : ""}" data-r="custom">${esc(customLabel(getRange(k)))}</button></div>`;
export const inRange = (k, ds) => {
  const r = getRange(k); if (r === "all") return true; if (!ds) return false; const cr = /^c:(.{10}):(.{10})$/.exec(r);
  const t = String(ds); let day = t.slice(0, 10);
  if (t.length > 10) { const d = new Date(t.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? "" : "Z")); if (!isNaN(d)) day = ymd(d); }
  if (cr) return day >= cr[1] && day <= cr[2];
  const today = ymd(); return r === "today" ? day === today : day.slice(0, 7) === today.slice(0, 7);
};
document.addEventListener("click", async (e) => { const b = e.target.closest(".rseg [data-r]"); if (!b) return; const k = b.parentElement.dataset.rk;
  if (b.dataset.r === "custom") { const v = await pickCustomRange(getRange(k)); if (!v) return; RSTORE[k] = v; try { sessionStorage.setItem("kp_range", JSON.stringify(RSTORE)); } catch {} window.dispatchEvent(new HashChangeEvent("hashchange")); return; }
  RSTORE[k] = b.dataset.r; try { sessionStorage.setItem("kp_range", JSON.stringify(RSTORE)); } catch {} window.dispatchEvent(new HashChangeEvent("hashchange")); });

/* ---- collapsible event groups (Deliverables page + booking Deliverables tab) ---- */
const SHUT = (() => { try { return new Set(JSON.parse(sessionStorage.getItem("kp_shut") || "[]")); } catch { return new Set(); } })();
export const dvShut = (k) => SHUT.has(k);
document.addEventListener("click", (e) => { const t = e.target.closest("[data-dvtog]"); if (!t) return; e.stopPropagation(); const g = t.closest(".dvg"), k = t.dataset.dvtog, shut = !g.classList.contains("shut"); g.classList.toggle("shut", shut); t.setAttribute("aria-expanded", String(!shut)); shut ? SHUT.add(k) : SHUT.delete(k); try { sessionStorage.setItem("kp_shut", JSON.stringify([...SHUT])); } catch {} }, true);
