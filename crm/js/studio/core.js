import { api } from "../api.js";
import { mountBell } from "./notify.js";
import { $, $$, esc, ic, toast, overlay, attachDates, animateIn, closeAll } from "./ui.js";
export { api };

export const S = { user: null, cache: {}, route: null };
export const ROUTES = [
  { id: "overview", label: "Overview", icon: "home", title: "Studio overview" },
  { id: "leads", label: "Leads", icon: "users", title: "Leads" },
  { id: "pipeline", label: "Pipeline", icon: "board", title: "Pipeline" },
  { id: "bookings", label: "Bookings", icon: "cam", title: "Booked couples" },
  { id: "deliverables", label: "Deliverables", icon: "book", title: "Deliverables" },
  { id: "quotes", label: "Quotations", icon: "file", title: "Quotations" },
  { id: "invoices", label: "Invoices", icon: "rupee", title: "Invoices" },
  { id: "emails", label: "Activity", icon: "mail", title: "Emails & activity" },
  { id: "bin", label: "Recycle bin", icon: "trash", title: "Recycle bin" },
  { id: "settings", label: "Settings", icon: "gear", title: "Settings" },
];
const MOBILE = ["overview", "leads", "bookings", "invoices"];
export const go = (h) => { if (location.hash === "#" + h) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = h; };
export const errMsg = (e) => ({ invalid_email: "Enter a valid email address.", no_links: "Add at least one valid https:// link." }[e.code] || e.message || "Something went wrong");
export async function act(btn, fn, okMsg) {
  const t = btn?.innerHTML; if (btn) { btn.disabled = true; btn.style.opacity = .6; }
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { toast(errMsg(e), true); return null; } finally { if (btn) { btn.disabled = false; btn.style.opacity = ""; btn.innerHTML = t; } }
}
export async function pdf(path, name) { try { await api.downloadPdf(path, name); toast("Downloaded " + name); } catch (e) { toast(errMsg(e), true); } }

/* ---------- ambient world (same layers as the website) ---------- */
export function ambient() {
  if ($(".fx-bg")) return;
  document.body.insertAdjacentHTML("afterbegin", `<div class="fx-bg" aria-hidden="true"><i class="spot"></i><i class="grid"></i><i class="orb o1"></i><i class="orb o2"></i>
<svg class="aperture" viewBox="0 0 800 800" fill="none"><defs><radialGradient id="apg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e0a96d" stop-opacity=".02"/><stop offset=".55" stop-color="#e0a96d" stop-opacity=".16"/><stop offset="1" stop-color="#e0a96d" stop-opacity=".30"/></radialGradient></defs>
<circle cx="400" cy="400" r="392" stroke="#e0a96d" stroke-opacity=".22" stroke-width="3"/><circle class="spin2" cx="400" cy="400" r="368" stroke="#e0a96d" stroke-opacity=".4" stroke-width="8" stroke-dasharray="2 22"/>
<g class="spin"><path d="M400.0 280.0L718.1 280.0A340 340 0 0 1 663.0 615.5L503.9 340.0ZM503.9 340.0L663.0 615.5A340 340 0 0 1 344.9 735.5L503.9 460.0ZM503.9 460.0L344.9 735.5A340 340 0 0 1 81.9 520.0L400.0 520.0ZM400.0 520.0L81.9 520.0A340 340 0 0 1 137.0 184.5L296.1 460.0ZM296.1 460.0L137.0 184.5A340 340 0 0 1 455.1 64.5L296.1 340.0ZM296.1 340.0L455.1 64.5A340 340 0 0 1 718.1 280.0L400.0 280.0Z" fill="url(#apg)" stroke="#e0a96d" stroke-opacity=".3" stroke-width="3" stroke-linejoin="round"/></g>
<circle cx="400" cy="400" r="352" stroke="#e0a96d" stroke-opacity=".28" stroke-width="3"/></svg><div class="aperture ap2" aria-hidden="true"><img class="ly ly-s" src="/crm/img/aperture-ly-s.png" alt="" width="1200" height="1200" decoding="async"><img class="ly ly-b" src="/crm/img/aperture-ly-b.png" alt="" width="1200" height="1200" decoding="async"><img class="ly ly-a" src="/crm/img/aperture-ly-a.png" alt="" width="1200" height="1200" decoding="async"></div></div><div class="fx-glow"></div><div class="fx-grain"></div><div class="fx-vig"></div><div class="fx-prog"></div>`);
  const glow = $(".fx-glow"); let raf = 0, x = 0, y = 0;
  if (matchMedia("(pointer:fine)").matches) addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; glow.classList.add("on"); if (!raf) raf = requestAnimationFrame(() => { glow.style.transform = `translate(${x}px,${y}px)`; raf = 0; }); }, { passive: true });
  const prog = $(".fx-prog"), topEl = () => $(".top"); let tick = 0, lastP = -1, lastS = null;
  /* Phones draw the page in tiles while you scroll; the slowly spinning background competes with that and parts of the page
     could show up late. While you scroll, the background holds still (class "scrolling"), and starts again 400 ms after you stop. */
  let still = 0; addEventListener("scroll", () => { document.documentElement.classList.add("scrolling"); clearTimeout(still); still = setTimeout(() => document.documentElement.classList.remove("scrolling"), 400); }, { passive: true });
  addEventListener("scroll", () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; const m = document.documentElement.scrollHeight - innerHeight, p = m > 0 ? Math.min(1, scrollY / m) : 0, sc = scrollY > 8; if (Math.abs(p - lastP) > .004) { lastP = p; prog.style.setProperty("--p", p.toFixed(3)); } if (sc !== lastS) { lastS = sc; const t = topEl(); t && t.classList.toggle("scrolled", sc); } }); }, { passive: true });
}
const LOGO = "https://images.kartheekphotography.com/src/logo/logo.webp";

/* ---------- login ---------- */
export function renderLogin(root, onDone) {
  root.innerHTML = `<div class="login"><div class="login-card gl orbit"><img class="login-logo" src="${LOGO}" alt="Kartheek Photography" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'Kartheek Photography'}))"><h1>Studio <em>CRM</em></h1><p class="login-sub">Private access. A one-time code is sent to the studio email.</p>
  <form id="lf" novalidate><div id="s1"><div class="fld"><label for="em">Email address</label><input class="in" id="em" type="email" autocomplete="email" inputmode="email" placeholder="kartheekphotography.kp@gmail.com" required></div><button class="btn" id="send" type="submit">Send code</button></div>
  <div id="s2" hidden><div class="fld"><label>6-digit code</label><div class="code-inputs" id="ci">${'<input type="text" maxlength="1" inputmode="numeric" autocomplete="one-time-code">'.repeat(6)}</div></div><div class="row"><button class="btn ghost" type="button" id="back" style="flex:0 0 auto">Back</button><button class="btn" type="button" id="ver" disabled style="flex:1">Verify &amp; enter</button></div><p class="login-note" id="rs"></p></div><p class="field-error" id="er" hidden></p></form>
  <p class="login-note">If this email is allowed, a code has been sent.</p></div></div>`;
  const er = $("#er"), ins = $$("#ci input"), em = $("#em"); let timer = null;
  const showErr = (m) => { er.textContent = m; er.hidden = !m; };
  const code = () => ins.map((i) => i.value).join("");
  const sync = () => { $("#ver").disabled = code().length !== 6; };
  const startTimer = () => { let n = 60; clearInterval(timer); const t = () => { $("#rs").innerHTML = n > 0 ? `Resend available in ${n}s` : `<a href="#" id="rsb" style="color:var(--amber)">Resend code</a>`; if (n-- <= 0) clearInterval(timer); }; t(); timer = setInterval(t, 1000); };
  $("#rs").addEventListener("click", (e) => { if (e.target.id === "rsb") { e.preventDefault(); send(); } });
  async function send() { showErr(""); const v = em.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return showErr("Enter a valid email address."); const b = $("#send"); b.disabled = true; try { await api.auth.requestOtp(v); $("#s1").hidden = true; $("#s2").hidden = false; ins.forEach((i) => (i.value = "")); ins[0].focus(); startTimer(); } catch (e) { showErr(e.message); } finally { b.disabled = false; } }
  $("#lf").onsubmit = (e) => { e.preventDefault(); if (!$("#s2").hidden) return verify(); send(); };
  ins.forEach((i, k) => { i.oninput = () => { i.value = i.value.replace(/\D/g, "").slice(0, 1); if (i.value && ins[k + 1]) ins[k + 1].focus(); sync(); if (code().length === 6) verify(); }; i.onkeydown = (e) => { if (e.key === "Backspace" && !i.value && ins[k - 1]) ins[k - 1].focus(); };
    i.onpaste = (e) => { const d = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6); if (!d) return; e.preventDefault(); d.split("").forEach((c, j) => (ins[j].value = c)); ins[Math.min(5, d.length)].focus(); sync(); if (d.length === 6) verify(); }; });
  let busy = false;
  async function verify() { if (busy || code().length !== 6) return; busy = true; showErr(""); try { const r = await api.auth.verifyOtp(em.value.trim().toLowerCase(), code()); S.user = { email: r.email || em.value.trim() }; onDone(); } catch (e) { showErr(e.message || "That code didn't work."); ins.forEach((i) => i.classList.add("error")); setTimeout(() => ins.forEach((i) => i.classList.remove("error")), 900); } finally { busy = false; } }
  $("#ver").onclick = verify; $("#back").onclick = () => { $("#s2").hidden = true; $("#s1").hidden = false; showErr(""); clearInterval(timer); };
  em.focus();
}

/* ---------- shell ---------- */
export function renderShell(root) {
  const nav = ROUTES.map((r) => `<a class="nav" href="#/${r.id}" data-r="${r.id}">${ic(r.icon)}<span>${r.label}</span></a>`).join("");
  const mob = MOBILE.map((id) => { const r = ROUTES.find((x) => x.id === id); return `<a href="#/${id}" data-r="${id}">${ic(r.icon)}${r.label}</a>`; }).join("") + `<button id="more" type="button">${ic("more")}More</button>`;
  root.innerHTML = `<div class="shell"><aside class="side"><a class="brand" href="#/overview"><img src="${LOGO}" alt="Kartheek Photography" onerror="this.outerHTML='<b>Kartheek</b>'"></a>${nav}<div class="grow"></div><button class="nav" id="out" type="button">${ic("out")}<span>Sign out</span></button></aside>
  <div class="main"><header class="top"><div class="ttl"><span class="mo" id="kick"></span><h1 id="ttl"></h1></div><button class="searchbtn" id="sb" type="button">${ic("search")}<span>Search clients, quotes…</span><kbd>Ctrl K</kbd></button><div id="topact" class="row"></div></header><div id="view"></div></div></div>
  <nav class="mnav gl" aria-label="Primary"><i class="ind"></i>${mob}</nav>`;
  mountBell();
  $("#out").onclick = async () => { try { await api.auth.logout(); } catch {} location.hash = ""; location.reload(); };
  $("#more").onclick = openMore;
  $("#sb").onclick = openSearch; addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); } });
}
function openMore() {
  const o = overlay({ title: "More", kicker: "Studio", body: `<div class="stack">${ROUTES.filter((r) => !MOBILE.includes(r.id)).map((r) => `<a class="btn ghost" href="#/${r.id}" style="justify-content:flex-start">${ic(r.icon)} ${r.label}</a>`).join("")}<button class="btn danger" id="o2">${ic("out")} Sign out</button></div>` });
  $$("a", o.box).forEach((a) => (a.onclick = () => o.close())); $("#o2", o.box).onclick = () => $("#out").click();
}
export function setActive(id) {
  $$(".nav[data-r]").forEach((a) => a.classList.toggle("on", a.dataset.r === id));
  const m = $$(".mnav [data-r]"), idx = m.findIndex((a) => a.dataset.r === id); m.forEach((a) => a.classList.toggle("on", a.dataset.r === id));
  const ind = $(".mnav .ind"); if (ind) { ind.style.opacity = idx < 0 ? 0 : 1; ind.style.transform = `translateX(${Math.max(0, idx) * 100}%)`; }
}
export function setHead(kick, title, actions = "") { $("#kick").textContent = kick; $("#ttl").textContent = title; $("#topact").innerHTML = actions; document.title = "CRM - Kartheek Photography"; }

/* ---------- command search ---------- */
async function openSearch() {
  if ($(".cmd")) return; const sc = document.createElement("div"); sc.className = "scrim"; const box = document.createElement("div"); box.className = "cmd gl";
  box.innerHTML = `<input placeholder="Search clients, bookings, invoices…" aria-label="Search"><div class="res"></div>`; document.body.append(sc, box);
  const inp = $("input", box), res = $(".res", box); inp.focus(); const close = () => { box.remove(); sc.remove(); }; sc.onclick = close; inp.onkeydown = (e) => { if (e.key === "Escape") close(); if (e.key === "Enter") $(".it", box)?.click(); };
  const [w, b, i] = await Promise.all([api.get("/workspace").catch(() => ({})), api.get("/bookings").catch(() => ({})), api.get("/invoices").catch(() => ({}))]);
  const items = [...(w.leads || []).map((l) => ({ k: "Lead", t: l.customer_name || "Unnamed", s: l.customer_phone || "", h: "/leads?open=" + encodeURIComponent(l.session_id) })), ...(b.bookings || []).map((x) => ({ k: "Booking", t: x.client_name, s: x.title || "", h: "/bookings/" + x.id })), ...(i.invoices || []).map((x) => ({ k: "Invoice", t: x.number, s: x.billed_name || "", h: "/bookings/" + x.booking_id }))];
  const draw = () => { const q = inp.value.trim().toLowerCase(); const hit = (q ? items.filter((x) => (x.t + " " + x.s).toLowerCase().includes(q)) : ROUTES.map((r) => ({ k: "Go to", t: r.label, s: "", h: "/" + r.id }))).slice(0, 30);
    res.innerHTML = hit.length ? hit.map((x, n) => `<button class="it ${n ? "" : "on"}" data-h="${esc(x.h)}"><span style="margin:0;min-width:64px" class="mo">${x.k}</span><b style="font-weight:500">${esc(x.t)}</b><span>${esc(x.s)}</span></button>`).join("") : `<div class="empty">Nothing found</div>`; };
  inp.oninput = draw; draw(); res.onclick = (e) => { const b = e.target.closest(".it"); if (b) { close(); location.hash = b.dataset.h; } };
}

/* ---------- router ---------- */
const views = {};
export const register = (id, fn) => (views[id] = fn);
export async function route(silent) {
  const raw = location.hash.replace(/^#/, "") || "/overview"; const [pathPart, qs] = raw.split("?"); const parts = pathPart.split("/").filter(Boolean);
  const id = parts[0] || "overview"; const r = ROUTES.find((x) => x.id === id) || ROUTES[0]; setActive(r.id);
  const view = $("#view"); if (!view) return; if (!silent) closeAll();
  const token = (S.route = Symbol()); S.live = null; if (!silent) S.dirty = false;   /* opening a screen starts clean */   /* a view that can update in place sets S.live again after it renders */
  if (!silent) view.innerHTML = `<div class="page"><div class="grid4">${'<div class="gl kpi" style="height:120px;opacity:.5"></div>'.repeat(4)}</div></div>`;
  if (!silent) scrollTo(0, 0);
  try { const html = await views[r.id]({ parts: parts.slice(1), q: new URLSearchParams(qs || ""), token }); if (S.route !== token) return; if (html === undefined) return;
    const markup = html.html || html;
    if (silent && markup === S.lastHtml && view.firstElementChild) { S.live = S.keepLive; return; }   /* background refresh found nothing new: leave the screen exactly as it is */
    const y = scrollY, page = document.createElement("div"); page.className = silent ? "page quiet" : "page";   /* a refresh after a save swaps the screen without replaying the entrance animation (no blink) */ page.innerHTML = markup; view.replaceChildren(page); S.lastHtml = markup;
    html.after?.(page); S.keepLive = S.live; attachDates(page); animateIn(page, !!silent); if (silent) scrollTo(0, y); }
  catch (e) { if (S.route !== token) return; view.innerHTML = `<div class="gl empty"><h3>Couldn't load this view</h3><p>${esc(errMsg(e))}</p><button class="btn" onclick="location.reload()" style="margin-top:14px">Retry</button></div>`; }
}
/* Keep the lead/overview screens in step with the website: quietly reload them every 30 seconds and when the app comes back to the front. */
const LIVE = ["overview", "leads", "pipeline", "bookings"];
function autoRefresh() {
  /* Never refresh under your hands: not while you hold the mouse / finger down (dragging a card), and not once you have typed
     anything on the screen that is not saved yet (it waits until you open another screen). The leads search box is the only exception:
     the leads refresh keeps whatever is typed there. */
  let pressed = false;
  addEventListener("pointerdown", () => (pressed = true), true); addEventListener("pointerup", () => (pressed = false), true);
  addEventListener("pointercancel", () => (pressed = false), true); addEventListener("dragend", () => (pressed = false), true);
  addEventListener("input", (e) => { const t = e.target; if (t && t.closest && t.closest("#view") && t.id !== "lq") S.dirty = true; }, true);
  const tick = () => {
    if (document.hidden || !S.user) return;
    const path = location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean), id = path[0] || "overview";
    if (!LIVE.includes(id) || path.length > 1) return;                       /* list screens only: a booking's own page is never refreshed */
    if (pressed || S.dirty || document.querySelector(".drag")) return;
    if (document.querySelector(".drawer, .modal, .cal, .scrim")) return;   /* never change what is open in front of you */
    if (S.live) { S.live().catch(() => {}); return; }                     /* Leads: refresh the data in place, even while the search box has the cursor */
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    route(true);
  };
  setInterval(tick, 30000);
  /* Coming back to the app (from recent apps, a notification, unlocking the phone): refresh at once, and again a moment later
     in case the phone's network was still waking up. A finger that was down when the app went to the background is forgotten. */
  const back = () => { if (document.hidden) return; tick(); setTimeout(tick, 2500); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) pressed = false; else back(); });
  addEventListener("pageshow", back); addEventListener("focus", back); addEventListener("online", back); document.addEventListener("resume", back);
}
export function boot() {
  const root = $("#app"); ambient();
  const start = () => { renderShell(root); addEventListener("hashchange", () => route()); route(); autoRefresh(); };
  api.auth.me().then((r) => { if (r && r.success !== false && r.email) { S.user = { email: r.email }; start(); } else renderLogin(root, start); }).catch(() => renderLogin(root, start));
}
