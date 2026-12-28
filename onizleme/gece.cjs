// Gerçek Chromium: aynı açıdan önce/sonra gece görüntüleri, kare süresi ölçümü, hata taraması
const { chromium } = require('playwright'), fs = require('fs'), is = process.argv[2], YENI = is.startsWith('canli') ? 'https://muhsinengin.com/' : 'http://localhost:8765/', ESKI = 'http://localhost:8766/', yaz = (...a) => console.log(...a);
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

  const uca = (s, id, k, h) => s.evaluate(({ id, k, h }) => { const y = IST_YAPILAR.YER[id], c = Math.cos(y.aci), n = Math.sin(y.aci), d = ([lx, ly, lz]) => [y.x + (lx * c + lz * n) * y.olcek, (y.taban || 0) + ly * y.olcek, y.z + (-lx * n + lz * c) * y.olcek], a = d(k), b2 = d(h); uc.poz.set(...a); if (uc._son) uc._son.copy(uc.poz); if (uc.onceki) uc.onceki.copy(uc.poz); uc.hiz.set(0, 0, 0); uc.yerde = false; uc.yaw = Math.atan2(-(b2[0] - a[0]), -(b2[2] - a[2])); if (typeof kameraAni !== 'undefined') kameraAni = true; }, { id, k, h });
  const cek = async (s, ad) => { try { await s.screenshot({ path: `cikti/${ad}.jpg`, type: 'jpeg', quality: 88, timeout: 120000 }); yaz('görüntü', ad); } catch (e) { yaz('görüntü olmadı', ad, e.message.split('\n')[0]); } };
  if (is === 'serbest') {
    const s = await ac(1366, 768);
    await adim('aç', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul'); await hazir(s); await s.evaluate(() => document.querySelector('[data-zaman=aksam]').click()); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); yaz(await s.evaluate(() => JSON.stringify([durum, ayar.zaman, IST_ISIK.yapilar.length]))); });
    for (const [id, k, h] of [['ortakoy', [-25, 22, -95], [0, 14, 0]], ['dolmabahce', [-60, 30, -170], [-90, 10, 0]], ['ciragan', [-40, 25, -150], [0, 10, 0]]]) await adim(id, async () => { await uca(s, id, k, h); await s.waitForTimeout(3500); await uca(s, id, k, h); await s.waitForTimeout(1200); await cek(s, 'serbest-' + id); });
    await adim('gündüze dön', async () => { await s.evaluate(() => { ayar.zaman = 'gunduz'; zamanUygula(); }); await uca(s, 'ortakoy', [-25, 22, -95], [0, 14, 0]); await s.waitForTimeout(3000); await cek(s, 'serbest-gunduz-ortakoy'); });
  }
  if (is === 'tur' || is === 'turtel' || is === 'canlitur') {
    const mob = is === 'turtel', s = await ac(...(mob ? [412, 915, { mobil: 1, dpr: 1.5 }] : [1366, 768]));
    const atla = (t) => s.evaluate((t) => { const y = BOGAZ_GEZI.yol, d = BOGAZ_GEZI.durum().t; let q = 0; while (y.saniye(q) < t) q += 2; y.s = q; y.t = t; const A = IST_DENIZ.anadoluT, O = IST_DENIZ._orta(); let L = 0; for (let i = 1; i < O.length; i++) L += Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1]); A.s += 1.4 * (t - d) / L; }, t);
    const bekle = (t) => s.waitForFunction((t) => BOGAZ_GEZI.durum().t >= t || BOGAZ_GEZI.durum().faz === 'son', t, { timeout: 200000, polling: 300 });
    await adim('açılış sayfasından', async () => { await s.goto(YENI); await s.waitForTimeout(1500); if (mob) await s.evaluate(() => document.getElementById('bogaz').scrollIntoView({ block: 'center' })); await s.click('.bogaz-kutu .manzara-git'); await s.waitForURL(/gezinti=bogaz/); await s.waitForFunction(() => window.BOGAZ_GEZI && BOGAZ_GEZI.yol && !document.getElementById('yukleme'), null, { timeout: 280000, polling: 500 }); });
    await adim('gece', async () => { await s.evaluate(() => document.querySelector('#bgzZaman [data-z=gece]').click()); await s.waitForTimeout(12000); yaz(await s.evaluate(() => JSON.stringify([BOGAZ_GOK.gece, ayar.zaman, BOGAZ_GOK.saatYazi && BOGAZ_GOK.saatYazi()]))); });
    for (const [t, ad] of mob || is === 'canlitur' ? [[45, 'dolmabahce'], [84, 'ortakoy']] : [[45, 'dolmabahce'], [60, 'ciragan'], [84, 'ortakoy'], [119, 'rumeli'], [270, 'kuleli'], [287, 'beylerbeyi']]) await adim(ad, async () => { await atla(t - 5); await bekle(t); await cek(s, `${is}-${ad}`); });
    if (is === 'tur') await adim('sisli gece', async () => { await s.evaluate(() => { BOGAZ_GOK.hava = BOGAZ_GOK.cevir({ temperature_2m: 5, cloud_cover: 100, weather_code: 45, wind_speed_10m: 5, wind_direction_10m: 30 }); BOGAZ_GOK.hemen(); }); await atla(78); await bekle(84); await cek(s, 'tur-sisli-ortakoy'); });
  }
  if (is === 'canli') {   // yayından sonra: canlı sitede gece
    const CANLI = 'https://muhsinengin.com/', s = await ac(1366, 768);
    await adim('aç', async () => { await s.goto(CANLI + 'dron-ucus/?harita=istanbul'); await hazir(s); yaz('sürüm', await s.evaluate(() => fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.text()).then((t) => (t.match(/ucus-v\d+/) || [])[0]))); await s.evaluate(() => document.querySelector('[data-zaman=aksam]').click()); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); yaz(await s.evaluate(() => JSON.stringify([durum, ayar.zaman, IST_ISIK.yapilar.length, IST_ISIK.sayac]))); });
    for (const [id, k, h] of [['ortakoy', [-25, 22, -95], [0, 14, 0]], ['dolmabahce', [-60, 30, -170], [-90, 10, 0]]]) await adim(id, async () => { await uca(s, id, k, h); await s.waitForTimeout(3500); await uca(s, id, k, h); await s.waitForTimeout(1200); await cek(s, 'canli-' + id); });
  }
  if (is === 'hiz') {
    const s1 = await ac(1280, 720), s2 = await ac(1280, 720);
    await adim('yükle', async () => { await s1.goto(ESKI + 'dron-ucus/?harita=istanbul&kalite=hafif'); await hazir(s1); await dondur(s1); await s2.goto(YENI + 'dron-ucus/?harita=istanbul&kalite=hafif'); await hazir(s2); await dondur(s2); });
    const T = {}; G.ortakoy.k = [-10, 14, -120];
    for (let tur = 0; tur < 2; tur++) await adim('tur ' + tur, async () => { for (const g of ['ortakoy', 'dolmabahce', 'bogaz']) for (const [on, s] of tur % 2 ? [['sonra', s2], ['once', s1]] : [['once', s1], ['sonra', s2]]) { const r = await kare(s, G[g], 1280, 720, 'aksam', 3); ((T[g] = T[g] || {})[on] = T[g][on] || []).push(...r.S); T[g][on + 'C'] = [r.cagri, r.ucgen, r.prog]; } });
    for (const g in T) yaz('HIZ', g, 'önce', med(T[g].once).toFixed(0), 'sonra', med(T[g].sonra).toFixed(0), 'ms (yazılımla çizim)', T[g].onceC.join('/'), '→', T[g].sonraC.join('/'));
  }
  if (is === 'kontrol') {
    const s = await ac(1366, 768);
    await adim('dönem 1632', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul&donem=1632'); await hazir(s); await dondur(s); kaydet('kontrol-1632', await kare(s, G.yarimada, 1366, 768, 'aksam', 0)); yaz(await s.evaluate(() => JSON.stringify([IST_DONEM.yil, IST_ISIK.yapilar.length, IST_ISIK.sayac]))); });
    await adim('kazan', async () => { await s.goto(YENI + 'dron-ucus/'); await s.waitForTimeout(6000); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(4000); yaz('durum', await s.evaluate(() => durum)); });
  }
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
