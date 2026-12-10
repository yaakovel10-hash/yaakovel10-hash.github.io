// רשימת קניות: שמירת האפליקציה בטלפון כדי שתיפתח מיד, גם בלי אינטרנט. הנתונים עצמם נשמרים ב-Firebase.
const CACHE = "kniyot-v1";
const SHELL = ["./", "./index.html", "./app.js?v=1", "./catalog.js?v=1", "./art.js?v=1", "./manifest.json", "./icon-192.png", "./badge-96.png",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js"];
const CACHEABLE = ["https://www.gstatic.com/firebasejs/", "https://fonts.googleapis.com/", "https://fonts.gstatic.com/"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x.startsWith("kniyot-")).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url), same = url.origin === self.location.origin;
  if (same && !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (!same && !CACHEABLE.some(p => req.url.startsWith(p))) return;
  // the page: network first (fresh version), cache when offline
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put("./index.html", c)); return r; }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
});
// a push from the server (reminders): show it
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const m = d.data || {}, n = d.notification || {};
  e.waitUntil(self.registration.showNotification(m.title || n.title || "רשימת קניות", { body: m.body || n.body || "", tag: m.tag || "kniyot", renotify: true, icon: "icon-192.png", badge: "badge-96.png", lang: "he", dir: "rtl", data: { hash: m.hash || "" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || "";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = all.find(x => x.url.startsWith(self.registration.scope));
    if (c) { await c.focus(); c.postMessage({ type: "nav", hash }); return; }
    await self.clients.openWindow(self.registration.scope + "#/" + hash);
  })());
});
