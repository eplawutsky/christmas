/* Keeps the games opening on weak Wi-Fi: try the network for 4 seconds, then use the saved copy. Only covers this folder. */
const CACHE = "pc-1", FILES = ["./", "css/style.css", "js/config.js", "js/content.js", "js/core.js", "js/app.js", "manifest.webmanifest", "icon.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), opt = { ignoreSearch: true };
    const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    net.catch(() => {});
    const old = await c.match(e.request, opt);
    if (!old) return net;
    return Promise.race([net.then(r => r.ok ? r : old).catch(() => old), new Promise(r => setTimeout(() => r(old), 4000))]);
  })());
});
