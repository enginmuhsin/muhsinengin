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
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
