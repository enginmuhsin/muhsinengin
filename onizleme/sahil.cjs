// Gerçek Chromium: Sarayburnu sahili, aynı kameradan önce ve sonra; dönem haritaları; kıyıda gerçek döngüyle uçuş ve hata taraması
const { chromium } = require('playwright'), fs = require('fs'), is = process.argv[2], YENI = 'http://localhost:8765/', ESKI = 'http://localhost:8766/', yaz = (...a) => console.log(...a);
const G = {
  deniz: { K: [74, 7, 26], H: [10, 3.2, 44], f: 46 }, yol: { K: [33.2, 1.9, 58], H: [27.5, 1.3, 26], f: 62 }, ust: { K: [66, 40, 88], H: [10, 0, 38], f: 48 }, ahirkapi: { K: [36, 6, 112], H: [8, 2, 84], f: 52 },
  kose: { K: [44, 5, 8], H: [20, 2.6, 24], f: 52 }, avlu: { K: [40, 16, 10], H: [14, 3.4, 22], f: 45 }, sultanahmet: { K: [-40, 9, 190], H: [-64, 3, 130], f: 52 },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ac = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobil, hasTouch: !!o.mobil, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }); const s = await c.newPage(); s.setDefaultTimeout(300000);
    const G0 = new Map(); s.on('pageerror', (e) => { const k = e.message, n = (G0.get(k) || 0) + 1; G0.set(k, n); if (n === 1 || n % 100 === 0) yaz('JS HATASI', n, e.message, (e.stack || '').split('\n')[1]); }); s.on('console', (m) => { if ((m.type() === 'error' || /denetim|WebGL|shader/i.test(m.text())) && !/toNonIndexed|GPU stall/.test(m.text())) yaz('konsol', m.type(), m.text().slice(0, 300)); }); return s; };
  const hazir = (s) => s.waitForFunction(() => window.IST_YAPILAR && !document.getElementById('yukleme') && typeof sahne !== 'undefined', null, { timeout: 300000, polling: 500 });
  const adim = async (ad, f) => { const t = Date.now(); try { await f(); } catch (e) { yaz('ADIM OLMADI', ad, e.message.split('\n')[0]); } yaz('---', ad, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); };
  const dondur = (s) => s.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const kare = async (s, q, w, h, dosya) => { const url = await s.evaluate(({ q, w, h }) => {
    ayar.zaman = 'gunduz'; zamanUygula(); kamera.clearViewOffset(); kamera.position.set(...q.K); kamera.up.set(0, 1, 0); kamera.fov = q.f * (w < h ? 1.25 : 1); kamera.near = 0.2; kamera.aspect = w / h; kamera.updateProjectionMatrix(); kamera.lookAt(...q.H); kamera.updateMatrixWorld();
    if (dron) dron.visible = false; if (gokKure) gokKure.position.copy(kamera.position);
    if (typeof gunes !== 'undefined') { gunes.position.set(q.H[0] + GUNES_OFS.x, GUNES_OFS.y, q.H[2] + GUNES_OFS.z); gunes.target.position.set(...q.H); gunes.target.updateMatrixWorld(); }
    renderer.setRenderTarget(null); renderer.setSize(w, h, false); renderer.render(sahne, kamera); return renderer.domElement.toDataURL('image/jpeg', 0.92); }, { q, w, h }); fs.writeFileSync('cikti/' + dosya + '.jpg', Buffer.from(url.split(',')[1], 'base64')); };
  if (is === 'kare' || is === 'hafif') {
    const [w, h] = [1600, 900], gor = is === 'kare' ? Object.keys(G) : ['deniz', 'yol', 'kose'];
    for (const [on, KOK] of [['once', ESKI], ['sonra', YENI]]) { const s = await ac(w, h); await adim(on, async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&kalite=' + (is === 'kare' ? 'tam' : 'hafif')); await hazir(s); await s.waitForTimeout(6000); await dondur(s); for (const g of gor) await kare(s, G[g], w, h, `${is}_${on}_${g}`); }); await s.close(); }
  }
  if (is === 'donem') for (const y of [1632, 1633, 1845]) { const s = await ac(1366, 768); await adim('dönem ' + y, async () => { await s.goto(YENI + `dron-ucus/?harita=istanbul&kalite=tam&donem=${y}`); await hazir(s); await s.waitForTimeout(3000); await dondur(s); for (const g of ['deniz', 'ust']) await kare(s, G[g], 1366, 768, `donem_${y}_${g}`); }); await s.close(); }
  if (is === 'telefon') { const s = await ac(412, 915, { mobil: 1, dpr: 2 }); await adim('telefon', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul'); await hazir(s); await s.waitForTimeout(4000); await dondur(s); for (const g of ['deniz', 'yol']) await kare(s, G[g], 412, 915, `telefon_${g}`); }); }
  if (is === 'ucus') {   // menüden başla, sahil boyunca dronu yol üstünde ilerlet (gerçek döngü), her durakta ekran
    const s = await ac(1366, 768); await adim('aç', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul&kalite=hafif'); await hazir(s); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(3000); await s.screenshot({ path: 'cikti/ucus_0_kalkis.jpg', type: 'jpeg', quality: 85 }); });
    for (const [i, x, z, yaw, ad] of [[1, 30.6, 46, 0, 'kennedy'], [2, 24, 74, 0.5, 'gulhane'], [3, 15.8, 100, 0.8, 'ahirkapi'], [4, 27, 9, -0.2, 'burun']]) await adim(ad, async () => {
      await s.evaluate(([x, z, yaw]) => { const g = ISTANBUL.zemin(x, z); uc.poz.set(x, g.y + 0.9, z); uc.hiz.set(0, 0, 0); uc.yaw = yaw; uc._son = null; uc.dustu = false; uc.yerde = false; uc.oto = null; kameraAni = true; document.getElementById('bOto').click(); }, [x, z, yaw]); await s.waitForTimeout(5000);
      yaz(ad, await s.evaluate(() => JSON.stringify({ durum, y: +uc.poz.y.toFixed(2), zemin: +ISTANBUL.zemin(uc.poz.x, uc.poz.z).y.toFixed(2), dustu: uc.dustu }))); await s.screenshot({ path: `cikti/ucus_${i}_${ad}.jpg`, type: 'jpeg', quality: 85 }); });
  }
  if (is === 'canli') {   // CANLI SİTE: sürüm, sahil yolunun yüksekliği, iki kare, kısa uçuş
    const K = 'https://muhsinengin.com/', s = await ac(1600, 900);
    await adim('sürüm', async () => { for (let i = 0; i < 30; i++) { const r = await s.request.get(K + 'dron-ucus/sw.js?t=' + Date.now()), t = await r.text(), v = (t.match(/ucus-v\d+/) || [])[0]; const y = await (await s.request.get(K + 'dron-ucus/istanbul-yapilar.js')).text(), z = await (await s.request.get(K + 'dron-ucus/istanbul.js')).text(); const ok = /kiyiPayi/.test(y) && /D\[5\]/.test(z); yaz(new Date().toISOString(), v, 'yeni zemin kodu:', ok); if (v === 'ucus-v115' && ok) break; await s.waitForTimeout(20000); } });
    await adim('aç', async () => { await s.goto(K + 'dron-ucus/?harita=istanbul&kalite=tam'); await hazir(s); await s.waitForTimeout(5000); });
    await adim('ölç', async () => yaz('yükseklik (m)', JSON.stringify(await s.evaluate(() => { const I = ISTANBUL, V = IST_OSM.veri(), P = { ahirkapi_sarayburnu: (x, z) => x > 10 && x < 45 && z > 0 && z < 112, sultanahmet: (x, z) => x > -60 && x < 45 && z >= 112 && z < 175 }, C = {}; for (const k in P) C[k] = [];
      for (const y of V.yol) { if (y.sinif > 1) continue; for (let i = 0; i + 1 < y.p.length; i++) { const a = y.p[i], b = y.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < L; t++) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L; if (I.kiyiUzak(x, z) >= 17) continue; for (const k in P) if (P[k](x, z)) C[k].push(I.zemin(x, z).y * 10); } } }
      const R = {}; for (const k in C) R[k] = { n: C[k].length, ort: +(C[k].reduce((a, b) => a + b, 0) / C[k].length).toFixed(1), enCok: +Math.max(...C[k]).toFixed(1) }; const p = I.YER.topkapi; R.topkapiZemin = p ? +(I.zemin(p.x, p.z).y * 10).toFixed(1) : null; return R; }))));
    await adim('uçuş', async () => { await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); await s.evaluate(() => { const x = 30.6, z = 46, g = ISTANBUL.zemin(x, z); uc.poz.set(x, g.y + 0.9, z); uc.hiz.set(0, 0, 0); uc.yaw = 0; uc._son = null; uc.dustu = false; uc.yerde = false; uc.oto = null; kameraAni = true; }); await s.waitForTimeout(6000); yaz('uçuş', await s.evaluate(() => JSON.stringify({ durum, y: +uc.poz.y.toFixed(2), dustu: uc.dustu }))); await s.screenshot({ path: 'cikti/canli_ucus.jpg', type: 'jpeg', quality: 85 }); });
    await dondur(s); for (const g of ['deniz', 'yol', 'ust']) await adim('kare ' + g, () => kare(s, G[g], 1600, 900, 'canli_' + g));
  }
  if (is === 'bina' || is === 'binahafif') {   // yol kenarındaki binalar: aynı kameradan önce ve sonra; sonra kısa uçuş
    const KB = { ucus: { K: [30.6, 1.9, 48.5], H: [29.9, 1.0, 36], f: 62 }, ust: { K: [38, 16, 50], H: [28, 0, 48], f: 55 }, ahirkapi: { K: [33, 5, 84], H: [26, 0.6, 58], f: 55 }, cankurtaran: { K: [-8, 9, 152], H: [-20, 0, 133], f: 55 }, cibali: { K: [-206, 12, -122], H: [-216, 0, -117], f: 60 } };
    for (const [on, KOK] of [['once', ESKI], ['sonra', YENI]]) { const s = await ac(1600, 900); await adim(is + ' ' + on, async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&kalite=' + (is === 'bina' ? 'tam' : 'hafif')); await hazir(s); await s.waitForTimeout(6000);
      if (is === 'bina') { await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); await s.evaluate(() => { const x = 30.6, z = 46, g = ISTANBUL.zemin(x, z); uc.poz.set(x, g.y + 0.9, z); uc.hiz.set(0, 0, 0); uc.yaw = 0; uc._son = null; uc.dustu = false; uc.yerde = false; uc.oto = null; kameraAni = true; }); await s.waitForTimeout(5000); yaz('uçuş', on, await s.evaluate(() => JSON.stringify({ durum, y: +uc.poz.y.toFixed(2), dustu: uc.dustu }))); await s.screenshot({ path: `cikti/bina_${on}_canliaci.jpg`, type: 'jpeg', quality: 88 }); }
      await dondur(s); for (const g of Object.keys(KB)) await kare(s, KB[g], 1600, 900, `${is}_${on}_${g}`); }); await s.close(); }
  }
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
