/* يحفظ ملفات فنجان الأطفال ليعمل بدون إنترنت بعد أول زيارة */
const V = "fk-v1";
const CORE = ["./", "index.html", "kids.css?v=1", "kids.js?v=1", "engines.js?v=1", "data/content.js?v=1", "data/media.js?v=1"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin !== location.origin && !/everyayah\.com|alquran\.cloud|fonts\.(googleapis|gstatic)\.com/.test(u.host)) return;
  const isMedia = /\.(mp4|webm|mp3|m4a)$/i.test(u.pathname);
  if (isMedia && u.origin === location.origin) return; // big local media: let the browser stream it
  e.respondWith(
    fetch(e.request).then(r => { if (r.ok && (r.type === "basic" || r.type === "cors")) { const c = r.clone(); caches.open(V).then(cc => cc.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request))
  );
});
