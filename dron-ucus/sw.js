/* Dron Uçuş Simülatörü çevrimdışı önbelleği (Oyun Salonu ile aynı yöntem). */
const SURUM = 'ucus-v125';
const DOSYALAR = ['./', 'index.html', 'ek-gorevler.js', 'kurtarma.js', 'tasima.js', 'hastane-gorev.js', 'fener.js', 'sehir.js', 'sehir-ses.js', 'cami.js', 'cemaat.js', 'okul.js', 'okul-gorev.js', 'iha.js', 'kapisma.js', 'pilot-okulu.js', 'karne.js', 'istanbul.js', 'istanbul-yapilar.js', 'istanbul-deniz.js', 'istanbul-trafik.js', 'istanbul-ses.js', 'istanbul-agac.js', 'istanbul-tramvay.js', 'istanbul-otoyol.js', 'istanbul-insan.js', 'istanbul-gece.js', 'kanal.js', 'kanal-gezinti.js', 'istanbul-isik.js', 'istanbul-osm.js', 'istanbul-kiyi.js', 'istanbul-surpriz.js', 'istanbul-ic.js', 'istanbul-carsi.js', 'istanbul-ortakoy.js', 'istanbul-kizkulesi.js', 'istanbul-ibadet.js', 'istanbul-seyir.js', 'istanbul-kumru.js', 'istanbul-gezinti.js', 'bogaz-gokyuzu.js', 'bogaz-gezintisi.js', 'istanbul-hazerfen.js', 'istanbul-donem.js', 'istanbul-lagari.js', 'istanbul-takiyuddin.js', 'istanbul-leonardo.js', 'istanbul-yangin.js', 'istanbul-iftar.js', 'istanbul-mahyaci.js', 'istanbul-surre.js', 'istanbul-mihrimah.js', 'istanbul-halic.js', 'istanbul-tasit.js', 'istanbul-denetim.js', 'ucus-defteri.js', 'tahta.js', 'iki-pilot.js', 'birlikte.js', '../ortak/mahya.js', 'ornek-kayit.csv', 'manifest.webmanifest', 'istanbul.webmanifest', 'istanbul-uygulama.js', 'simge/maket-istanbul.svg', 'simge/maket-istanbul-180.png', 'simge/maket-istanbul-192.png', 'simge/maket-istanbul-512.png', '../dron-lab/hesap.js', '../dron-lab/gorunum.js', '../ortak/kutuphane/three-r128.min.js', '../simge.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('ucus-') && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then((r) => { const k = r.clone(); caches.open(SURUM).then((c) => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))); return; }
  // Önce ağ (tarayıcının kendi HTTP önbelleğiyle hızlı), ağ yoksa bu sürümün önbelleği.
  // Eskiden önce önbellek veriliyordu: yeni yayından sonra yeni sayfa eski betiklerle açılıp takılabiliyordu.
  // Büyük veri dosyaları (İstanbul haritası, birkaç MB) her sürümde yalnız bir kez önbelleğe yazılır (çevrimdışı için).
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && r.type === 'basic') { const k = r.clone(), buyuk = /-veri\.js$/.test(u.pathname);
      caches.open(SURUM).then((c) => buyuk ? c.match(e.request).then((m) => m || c.put(e.request, k)) : c.put(e.request, k)); }
    return r;
  }).catch(() => caches.open(SURUM).then((c) => c.match(e.request)).then((r) => r || caches.match(e.request))));
});
