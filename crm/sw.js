/* KP Studio service worker: receives push notifications and opens the right screen. No caching, so the app is always current. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title: "KP Studio", body: e.data ? e.data.text() : "" }; }
  const title = d.title || "KP Studio";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "", tag: d.tag || d.kind || undefined, renotify: !!d.tag,
    icon: "/crm/img/icon-192.png?v=2", badge: "/crm/img/badge-96.png?v=2",
    data: { url: d.url || "/crm/" }, vibrate: [120, 60, 120],
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/crm/", self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if (c.url.startsWith(self.location.origin + "/crm")) { await c.focus(); c.postMessage({ type: "navigate", url }); return; } }
    await self.clients.openWindow(url);
  })());
});
