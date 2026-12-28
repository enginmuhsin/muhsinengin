// Gerçek Chromium: aynı açıdan önce/sonra gece görüntüleri, kare süresi ölçümü, hata taraması
const { chromium } = require('playwright'), fs = require('fs'), is = process.argv[2], YENI = 'http://localhost:8765/', ESKI = 'http://localhost:8766/', yaz = (...a) => console.log(...a);
const Y = (id, k, h, f) => ({ id, k, h, f });
const G = {
  ortakoy: Y('ortakoy', [-42, 14, -62], [0, 14, 4], 42), dolmabahce: Y('dolmabahce', [-140, 22, -230], [-90, 14, 0], 55), ciragan: Y('ciragan', [-60, 16, -170], [0, 10, 0], 55),
  beylerbeyi: Y('beylerbeyi', [-55, 18, -115], [0, 10, 0], 50), kucuksu: Y('kucuksu', [-25, 9, -50], [0, 7, 0], 50), kizkulesi: Y('kizkulesi', [-20, 14, -80], [0, 10, 0], 40), kuleli: Y('kuleli', [-90, 25, -190], [0, 15, 0], 55),
  rumeli: Y('rumelihisari', [-60, 30, -260], [0, 40, 0], 60), yenicami: Y('yenicami', [80, 40, -170], [0, 25, 0], 50), hidiv: Y('hidiv', [-60, 25, -60], [0, 8, 0], 50),
  bogaz: { K: [300, 55, -170], H: [345, 8, -330], f: 62 }, bogaz2: { K: [210, 22, -150], H: [330, 6, -380], f: 60 }, bogaz3: { K: [430, 45, -430], H: [560, 5, -520], f: 62 }, yarimada: { K: [30, 25, -60], H: [-120, 12, 10], f: 60 },
  yalilar: { K: [560, 12, -400], H: [600, 3, -480], f: 60 },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ac = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobil, hasTouch: !!o.mobil, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }); const s = await c.newPage(); s.setDefaultTimeout(300000); s.setDefaultNavigationTimeout(300000);
    s.on('pageerror', (e) => yaz('JS HATASI', e.message, (e.stack || '').split('\n')[1])); s.on('console', (m) => { if ((m.type() === 'error' || /THREE|WebGL|shader/i.test(m.text())) && !/toNonIndexed|GPU stall/.test(m.text())) yaz('konsol', m.type(), m.text().slice(0, 400)); }); return s; };
  const hazir = (s) => s.waitForFunction(() => window.IST_YAPILAR && window.GEZINTI && !document.getElementById('yukleme') && typeof sahne !== 'undefined', null, { timeout: 300000, polling: 500 });
  const adim = async (ad, f) => { const t = Date.now(); try { await f(); } catch (e) { yaz('ADIM OLMADI', ad, e.message.split('\n')[0]); } yaz('---', ad, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); };
  // döngüyü durdur, kamerayı elle koy, tek kare çiz
  const dondur = async (s) => {   // gecede birkaç kare işlesin (köprü ışıkları yansın), sonra döngüyü durdur
    await s.evaluate(() => { ayar.zaman = 'aksam'; zamanUygula(); window.__say = 0; const eski = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => eski((t) => { window.__say++; f(t); }); });
    await s.waitForFunction(() => window.__say >= 8, null, { timeout: 120000, polling: 300 }).catch(() => yaz('kare sayısı az'));
    await s.evaluate(() => { window.requestAnimationFrame = () => 0; }); };
  const kare = (s, q, w, h, zaman, tekrar) => s.evaluate(({ q, w, h, zaman, tekrar }) => {
    if (ayar.zaman !== zaman) ayar.zaman = zaman; zamanUygula();
    let k = q.K, H = q.H; if (q.id) { const y = IST_YAPILAR.YER[q.id], c = Math.cos(y.aci), n = Math.sin(y.aci), d = ([lx, ly, lz]) => [y.x + (lx * c + lz * n) * y.olcek, (y.taban || 0) + ly * y.olcek, y.z + (-lx * n + lz * c) * y.olcek]; k = d(q.k); H = d(q.h); }
    kamera.clearViewOffset(); kamera.position.set(...k); kamera.fov = q.f * (w < h ? 1.25 : 1); kamera.near = 0.3; kamera.aspect = w / h; kamera.updateProjectionMatrix(); kamera.lookAt(...H); kamera.updateMatrixWorld();
    if (dron) dron.visible = false; if (gokKure) gokKure.position.copy(kamera.position); if (yildizlar) yildizlar.position.copy(kamera.position);
    renderer.setRenderTarget(null); renderer.setSize(w, h, false); const gl = renderer.getContext(), px = new Uint8Array(4), S = [];
    renderer.render(sahne, kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const url = tekrar ? null : renderer.domElement.toDataURL('image/jpeg', 0.9);
    for (let i = 0; i < (tekrar || 0); i++) { const t = performance.now(); renderer.render(sahne, kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); S.push(performance.now() - t); }
    return { url, S, cagri: renderer.info.render.calls, ucgen: renderer.info.render.triangles, prog: renderer.info.programs.length };
  }, { q, w, h, zaman, tekrar });
  const kaydet = (ad, r) => { fs.writeFileSync(`cikti/${ad}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); };
  const med = (a) => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; };

  if (is === 'tam' || is === 'hafif' || is === 'telefon') {
    const [w, h, o, kal] = is === 'telefon' ? [412, 915, { mobil: 1, dpr: 2 }, 'hafif'] : [1600, 900, {}, is];
    const gor = is === 'telefon' ? ['ortakoy', 'dolmabahce', 'ciragan', 'bogaz2'] : is === 'hafif' ? ['ortakoy', 'dolmabahce', 'ciragan', 'bogaz'] : ['ortakoy', 'dolmabahce', 'ciragan', 'bogaz', 'bogaz2', 'beylerbeyi'];
    await Promise.all([['once', ESKI], ['sonra', YENI]].map(async ([on, KOK]) => { const s = await ac(w, h, o); await adim(on, async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&kalite=' + kal); await hazir(s); await s.waitForTimeout(1500); await dondur(s); await s.evaluate((d) => renderer.setPixelRatio(d), o.dpr || 1); for (const g of gor) { const r = await kare(s, G[g], w, h, 'aksam', 0); kaydet(`${is}-${on}-${g}`, r); yaz(on, g, r.cagri, r.ucgen, r.prog); } }); await s.context().close(); }));
  }
  if (is === 'hiz') {   // aynı makinede dönüşümlü ölçüm: eski, yeni, eski, yeni…
    const s1 = await ac(1280, 720), s2 = await ac(1280, 720);
    await adim('yükle', async () => { await s1.goto(ESKI + 'dron-ucus/?harita=istanbul&kalite=hafif'); await hazir(s1); await dondur(s1); await s2.goto(YENI + 'dron-ucus/?harita=istanbul&kalite=hafif'); await hazir(s2); await dondur(s2); });
    const T = {};
    for (let tur = 0; tur < 2; tur++) await adim('tur ' + tur, async () => { for (const g of ['ortakoy', 'dolmabahce', 'bogaz']) for (const [on, s] of tur % 2 ? [['sonra', s2], ['once', s1]] : [['once', s1], ['sonra', s2]]) { const r = await kare(s, G[g], 854, 480, 'aksam', 3); ((T[g] = T[g] || {})[on] = T[g][on] || []).push(...r.S); T[g][on + 'C'] = [r.cagri, r.ucgen, r.prog]; } });
    for (const g in T) yaz('HIZ', g, 'önce', med(T[g].once).toFixed(0), 'sonra', med(T[g].sonra).toFixed(0), 'ms (yazılımla çizim)', 'çizim/üçgen/program', T[g].onceC.join('/'), '→', T[g].sonraC.join('/'));
  }
  if (is === 'gezinti' || is === 'gezintitel') {
    const mob = is === 'gezintitel', [w, h] = mob ? [412, 915] : [1366, 768], s = await ac(w, h, mob ? { mobil: 1, dpr: 1.5 } : {});
    await adim('aç', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul'); await hazir(s); await s.evaluate(() => document.querySelector('[data-zaman=aksam]').click()); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); yaz(await s.evaluate(() => durum)); await s.evaluate(() => GEZINTI.baslat('bogaz')); await s.waitForTimeout(5000); });
    const yolu = await s.evaluate(() => { const y = GEZINTI._dene('bogaz'); return { L: y.L, d: y.duraklar.map((d) => [(d.k && (d.k.id || d.k.ad)) || "?", d.s0, d.s1]) }; }).catch((e) => (yaz(e.message.split('\n')[0]), null)); yaz(JSON.stringify(yolu));
    if (yolu) for (const [ad, s0, s1] of yolu.d.filter((d) => ['dolmabahce', 'ciragan', 'ortakoy', 'kuleli', 'beylerbeyi'].includes(d[0]))) await adim('gezinti ' + ad, async () => { await s.evaluate((q) => { GEZINTI._dene('bogaz').s = q; }, s0 + (s1 - s0) * 0.3); await s.waitForTimeout(mob ? 5000 : 7000); await s.screenshot({ path: `cikti/${is}-${String(ad).replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_')}.jpg`, type: 'jpeg', quality: 86, timeout: 90000 }); });
  }
  if (is === 'kontrol') {
    const s = await ac(1366, 768);
    await adim('gece/gündüz geçişi', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul'); await hazir(s); await dondur(s); for (const [z, n] of [['gunduz', 'gunduz'], ['aksam', 'gece'], ['gunbatimi', 'batim'], ['gunduz', 'gunduz2']]) { const r = await kare(s, G.ortakoy, 1366, 768, z, 0); kaydet('kontrol-' + n, r); } yaz(await s.evaluate(() => JSON.stringify([IST_ISIK.yapilar, IST_ISIK.sayac]))); });
    await adim('dönem 1632', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul&donem=1632'); await hazir(s); await dondur(s); kaydet('kontrol-1632', await kare(s, G.yarimada, 1366, 768, 'aksam', 0)); yaz(await s.evaluate(() => JSON.stringify([IST_DONEM.yil, IST_ISIK.yapilar.length, IST_ISIK.sayac]))); });
    await adim('kazan', async () => { await s.goto(YENI + 'dron-ucus/'); await s.waitForTimeout(6000); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); yaz('durum', await s.evaluate(() => durum)); });
  }
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
