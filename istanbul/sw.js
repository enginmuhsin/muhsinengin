/* Maket İstanbul kabuğu için küçük çevrimdışı önbellek. Simülatörün dosyaları kendi önbelleğinde (dron-ucus/sw.js). */
const SURUM = 'maket-kabuk-v3';
const DOSYALAR = ['./', 'kabuk.js', '../dron-ucus/istanbul.webmanifest', '../dron-ucus/simge/maket-istanbul-192.png', '../dron-ucus/simge/maket-istanbul-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('maket-kabuk-') && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && r.type === 'basic') { const k = r.clone(); caches.open(SURUM).then((c) => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then((r) => r || caches.match('./'))));
});
