import { api } from "../api.js";
import { $, $$, esc, ic, toast, overlay, ftime } from "./ui.js";

const b64uToBytes = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - (s.length % 4)) % 4); return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const KIND = { new_lead: "users", back_online: "bell", submitted: "file", digest: "home", tomorrow: "cam", countdown: "cam", test: "bell" };

export async function registerSW() {
  if (!("serviceWorker" in navigator)) return null;
  try { const reg = await navigator.serviceWorker.register("/crm/sw.js", { scope: "/crm/" });
    navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.type === "navigate") { const h = String(e.data.url).split("#")[1]; if (h) location.hash = h; } });
    return reg; } catch { return null; }
}
export async function currentSub() { if (!pushSupported()) return null; const reg = await navigator.serviceWorker.getRegistration("/crm/"); return reg ? reg.pushManager.getSubscription() : null; }
export async function enablePush(label) {
  if (!pushSupported()) throw new Error("This browser can't receive notifications. Open the app in Chrome on your phone.");
  const { key, configured } = await api.get("/push/key");
  if (!configured) throw new Error("Notification keys aren't set up on the server yet (see setup steps).");
  const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error("Notifications are blocked. Allow them in the browser or app settings, then try again.");
  const reg = (await navigator.serviceWorker.getRegistration("/crm/")) || (await registerSW()); await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) });
  const j = sub.toJSON(); await api.post("/push/subscribe", { endpoint: j.endpoint, keys: j.keys, label: label || deviceLabel() });
  return sub;
}
export async function disablePush() { const s = await currentSub(); if (s) { try { await api.post("/push/unsubscribe", { endpoint: s.endpoint }); } catch {} await s.unsubscribe(); } }
const deviceLabel = () => { const u = navigator.userAgent; const m = u.match(/SM-[A-Z0-9]+/); return (m ? "Samsung " + m[0] : /Android/.test(u) ? "Android phone" : /iPhone|iPad/.test(u) ? "iPhone" : "Computer") + (matchMedia("(display-mode: standalone)").matches ? " (app)" : " (browser)"); };

/* ---------- bell + inbox ---------- */
let timer = 0;
export function mountBell() {
  const top = $(".top"); if (!top || $("#bell")) return;
  const sb = $("#sb"); (sb || top.lastElementChild).insertAdjacentHTML("afterend", `<button class="bellbtn" id="bell" type="button" aria-label="Notifications">${ic("bell")}<i class="bdg" hidden></i></button>`);
  $("#bell").onclick = openInbox; refreshBadge();
  clearInterval(timer); timer = setInterval(refreshBadge, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshBadge(); });
}
async function refreshBadge() {
  try { const r = await api.get("/notifications"); const b = $("#bell .bdg"); if (b) { b.hidden = !r.unread; b.textContent = r.unread > 9 ? "9+" : r.unread; }
    if (navigator.setAppBadge) (r.unread ? navigator.setAppBadge(r.unread) : navigator.clearAppBadge()).catch(() => {}); return r; } catch {}
}
async function openInbox() {
  if (document.querySelector('[data-okey="inbox"]')) return;
  const o = overlay({ key: "inbox", title: "Notifications", kicker: "Inbox", kind: "drawer", body: `<div id="nbx"><p class="mut sm">Loading…</p></div>`, footer: `<button class="btn ghost" id="nra" type="button">${ic("check")} Mark all read</button><button class="btn ghost" id="ncl" type="button">${ic("trash")} Clear all</button>` });
  const draw = async () => { const r = await api.get("/notifications"); const box = $("#nbx", o.box); if (!box) return;
    box.innerHTML = r.notifications.length ? r.notifications.map((n) => `<div class="nwrap"><button class="li nrow ${n.read_at ? "" : "unread"}" data-id="${n.id}" data-u="${esc(n.url || "")}" type="button" style="width:100%;text-align:left"><span class="dot-ic">${ic(KIND[n.kind] || "bell")}</span><div class="t"><b>${esc(n.title)}</b><span>${esc(n.body || "")}</span><span>${ftime(n.created_at)}</span></div></button><button class="nx" data-x="${n.id}" type="button" aria-label="Dismiss notification">${ic("x")}</button></div>`).join("") : `<div class="empty"><h3>Nothing yet</h3>New leads and daily reminders will show up here.</div>`;
    $$(".nx", box).forEach((x) => (x.onclick = async (e) => { e.stopPropagation(); x.disabled = true; try { await api.post(`/notifications/${x.dataset.x}/dismiss`, {}); } catch { x.disabled = false; return; } const w = x.closest(".nwrap"); w && w.remove(); if (!$$(".nrow", box).length) await draw(); refreshBadge(); }));
    $$(".nrow", box).forEach((b) => (b.onclick = async () => { try { await api.post(`/notifications/${b.dataset.id}/read`, {}); } catch {} const h = (b.dataset.u.split("#")[1]) || ""; o.close(); refreshBadge(); if (h) location.hash = h; })); };
  $("#nra", o.box).onclick = async () => { await api.post("/notifications/read-all", {}); await draw(); refreshBadge(); };
  $("#ncl", o.box).onclick = async () => { if (!$$(".nrow", o.box).length) return; try { await api.post("/notifications/clear-all", {}); } catch { return; } await draw(); refreshBadge(); };
  try { await draw(); } catch { $("#nbx", o.box).innerHTML = `<div class="empty"><h3>Couldn't load</h3>Apply migration 0013 first.</div>`; }
}

/* ---------- settings card ---------- */
const PREF_LABELS = [["new_lead", "New lead arrives", "As soon as someone requests a quote on the website"], ["submitted", "Quote submitted", "When a client submits their final selection"], ["back_online", "Lead back on website", "A lead you already contacted is browsing again"], ["digest", "Morning digest", "Follow-ups, shoots and payments due today"], ["countdown", "Shoot countdown", "Every morning from 7 days before each couple's shoot"], ["tomorrow", "Tomorrow's shoots", "An evening heads-up"]];
export function notifyCardHtml() { return `<section class="gl pad rv" id="ncard"><h2>Phone notifications</h2><p class="mut sm" style="margin:4px 0 16px">Get new leads and daily reminders on this phone, even when the app is closed.</p><div id="nbody"><p class="mut sm">Checking…</p></div></section>`; }
export async function notifyCardInit(root) {
  const body = $("#nbody", root); if (!body) return;
  const draw = async () => {
    let prefs = {}, devices = [], configured = true; try { prefs = (await api.get("/notify-prefs")).prefs || {}; devices = (await api.get("/push/devices")).devices || []; configured = (await api.get("/push/key")).configured; } catch {}
    const sub = await currentSub(); const here = sub && devices.some((d) => d.endpoint === sub.endpoint || d.id === sub.endpoint);
    const perm = pushSupported() ? Notification.permission : "unsupported";
    body.innerHTML = `<div class="stack">
      ${!pushSupported() ? `<p class="mut sm">This browser can't receive push. Open this page in Chrome on your phone and choose “Install app”.</p>` : !configured ? `<p class="mut sm">Server keys not set yet: run <b>node tools/gen-vapid.mjs</b> and follow the setup steps.</p>` : sub ? `<p class="sm">${ic("check")} Notifications are <b>on</b> for this device.</p><div class="row"><button class="btn ghost" id="nt" type="button">Send test</button><button class="btn ghost" id="nd" type="button">Turn off here</button></div>` : perm === "denied" ? `<p class="mut sm">Notifications are blocked for this site. Allow them in your phone's app settings, then come back.</p>` : `<button class="btn" id="ne" type="button">${ic("bell")} Enable on this device</button>`}
      <div class="stack" style="gap:2px">${PREF_LABELS.map(([k, t, s]) => `<label class="li" style="cursor:pointer"><div class="t"><b>${t}</b><span>${s}</span></div><input type="checkbox" data-p="${k}" ${prefs[k] !== false ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--amber)"></label>`).join("")}</div>
      <button class="btn ghost" id="nrun" type="button">Send today's digest now</button>
      ${devices.length ? `<p class="mut sm">Devices: ${devices.map((d) => esc(d.label || "Device")).join(", ")}</p>` : ""}</div>`;
    const run = (id, fn, ok) => { const b = $(id, body); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); if (ok) toast(ok); } catch (e) { toast(e.message || "Failed", true); } await draw(); }; };
    run("#ne", () => enablePush(), "Notifications enabled"); run("#nd", disablePush, "Turned off on this device");
    run("#nt", async () => { const r = await api.post("/push/test", {}); if (!r.sent) throw new Error(r.note === "vapid_not_configured" ? "Server keys are missing. Check both VAPID secrets on the website, then redeploy." : r.failed ? "Phone service refused it: " + (r.errors || []).join("; ") : "This phone isn't registered. Tap Enable on this device first."); }, "Test sent");
    run("#nrun", async () => { await api.post("/push/run-reminders", {}); }, "Summary email sent (if anything is due)");
    $$("[data-p]", body).forEach((c) => (c.onchange = async () => { try { await api.put("/notify-prefs", { [c.dataset.p]: c.checked }); } catch (e) { toast(e.message, true); c.checked = !c.checked; } }));
  };
  await draw();
}
