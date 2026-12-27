// חתונה: שמירת האפליקציה בטלפון כדי שתיפתח מיד, גם בלי אינטרנט. הנתונים עצמם ב-Firebase.
const CACHE = "erusin-v55";
const SHELL = ["./", "./index.html", "./app.js?v=51", "./event.js?v=12", "./home.js?v=15", "./compare.js?v=4", "./manifest.json", "./icon-192.png", "./badge-96.png",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js"];
const CACHEABLE = ["https://www.gstatic.com/firebasejs/", "https://fonts.googleapis.com/", "https://fonts.gstatic.com/"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x.startsWith("erusin-")).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url), same = url.origin === self.location.origin;
  if (same && !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (!same && !CACHEABLE.some(p => req.url.startsWith(p))) return;
  if (same && url.pathname.endsWith("/version.json")) return; // always asked from the server, never kept
  if (req.mode === "navigate") {
    // the page opens at once from the phone; a fresh copy is fetched alongside for next time. A new version is caught by
    // the app's own version check, which reloads, so nothing waits for the network here.
    const fresh = fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put("./index.html", c)); } return r; });
    e.respondWith(caches.match("./index.html").then(hit => { if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; } return fresh.catch(() => caches.match("./index.html")); }));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const m = d.data || {}, n = d.notification || {};
  e.waitUntil(self.registration.showNotification(m.title || n.title || "חתונה", { body: m.body || n.body || "", tag: m.tag || "erusin", renotify: true, icon: "icon-192.png", badge: "badge-96.png", lang: "he", dir: "rtl" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = all.find(x => x.url.startsWith(self.registration.scope));
    if (c) { await c.focus(); c.postMessage({ type: "nav" }); return; }
    await self.clients.openWindow(self.registration.scope);
  })());
});
