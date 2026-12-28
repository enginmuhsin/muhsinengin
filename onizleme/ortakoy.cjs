// Gerçek Chromium: Ortaköy Camii önce/sonra, gece, hafif kademe, telefon ölçüsü ve gerçek döngüyle kapıdan içeri uçuş
const { chromium } = require('playwright'), fs = require('fs'), is = process.argv[2], YENI = 'http://localhost:8765/', ESKI = 'http://localhost:8766/', yaz = (...a) => console.log(...a);
// caminin yerel ekseni (birim): K kamera, H hedef; y harimin döşemesinden
const G = { deniz: { K: [-95, 20, -70], H: [0, 17, 4], f: 40 }, meydan: { K: [-70, 9, -52], H: [0, 17, 2], f: 48 }, kasir: { K: [70, 12, 30], H: [0, 16, 8], f: 48 }, kara: { K: [0, 26, 80], H: [0, 16, 6], f: 46 }, avlu: { K: [-3, 6, 42], H: [0, 2.4, 20], f: 55 }, minare: { K: [-22, 44, 44], H: [-9.3, 43, 22.8], f: 36 }, uzak: { K: [-240, 34, -210], H: [0, 14, 0], f: 34 }, ic: { K: [0, 3.4, -5.5], H: [0, 5, 12], f: 75 } };
const ON = { deniz: G.deniz, minare: { K: [-24, 38, 40], H: [-11.2, 31, 20.7], f: 36 }, meydan: G.meydan };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ac = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobil, hasTouch: !!o.mobil, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }); const s = await c.newPage(); s.setDefaultTimeout(300000);
    const G0 = new Map(); s.on('pageerror', (e) => { const k = e.message, n = (G0.get(k) || 0) + 1; G0.set(k, n); if (n === 1 || n % 100 === 0) yaz('JS HATASI', n, e.message, (e.stack || '').split('\n')[1]); }); s.on('console', (m) => { if (/error|warning/.test(m.type()) && !/toNonIndexed|GPU stall|swiftshader|WebGL-0x/i.test(m.text())) yaz('konsol', m.type(), m.text().slice(0, 300)); }); s.on('response', (r) => { if (r.status() >= 400) yaz(r.status(), r.url()); }); return s; };
  const hazir = (s) => s.waitForFunction(() => window.IST_YAPILAR && !document.getElementById('yukleme') && typeof sahne !== 'undefined', null, { timeout: 300000, polling: 500 });
  const adim = async (ad, f) => { const t = Date.now(); try { await f(); } catch (e) { yaz('ADIM OLMADI', ad, e.message.split('\n')[0]); } yaz('---', ad, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); };
  const dondur = (s) => s.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const kare = async (s, q, w, h, dosya, zaman = 'gunduz') => { const r = await s.evaluate(({ q, w, h, zaman }) => {
    const y = IST_YAPILAR.YER.ortakoy, c = Math.cos(y.aci), n = Math.sin(y.aci), D = ([a, b2, d]) => [y.x + (a * c + d * n) * y.olcek, y.taban + b2 * y.olcek, y.z + (-a * n + d * c) * y.olcek], K = D(q.K), H = D(q.H), p = new THREE.Vector3(...K);
    for (let i = 0; i < 4; i++) ISTANBUL.adim(0.3, p, KUTULAR, agaclar, true);
    ayar.zaman = zaman; zamanUygula(); kamera.clearViewOffset(); kamera.position.set(...K); kamera.up.set(0, 1, 0); kamera.fov = q.f * (w < h ? 1.35 : 1); kamera.near = 0.15; kamera.aspect = w / h; kamera.updateProjectionMatrix(); kamera.lookAt(...H); kamera.updateMatrixWorld();
    if (dron) dron.visible = false; if (gokKure) gokKure.position.copy(kamera.position);
    gunes.position.set(H[0] + GUNES_OFS.x, H[1] + GUNES_OFS.y, H[2] + GUNES_OFS.z); gunes.target.position.set(...H); gunes.target.updateMatrixWorld();
    renderer.setRenderTarget(null); renderer.setSize(w, h, false); renderer.render(sahne, kamera); return { u: renderer.domElement.toDataURL('image/jpeg', 0.92), c: renderer.info.render.calls, t: renderer.info.render.triangles }; }, { q, w, h, zaman }); fs.writeFileSync('cikti/' + dosya + '.jpg', Buffer.from(r.u.split(',')[1], 'base64')); yaz(dosya, 'çizim', r.c, 'üçgen', r.t); };
  const ACMA = (kok, kal) => kok + 'dron-ucus/?harita=istanbul&kalite=' + kal;
  if (is === 'tam') { const s = await ac(1600, 1000); await adim('tam', async () => { await s.goto(ACMA(YENI, 'tam')); await hazir(s); await s.waitForTimeout(6000); await dondur(s); for (const g of Object.keys(G)) await kare(s, G[g], 1600, 1000, 'tam_' + g); }); }
  if (is === 'once') { const s = await ac(1600, 1000); await adim('once', async () => { await s.goto(ACMA(ESKI, 'tam')); await hazir(s); await s.waitForTimeout(6000); await dondur(s); for (const g of Object.keys(ON)) await kare(s, ON[g], 1600, 1000, 'once_' + g); await kare(s, G.deniz, 1600, 1000, 'once_gece_deniz', 'aksam'); }); }
  if (is === 'gece') { const s = await ac(1600, 1000); await adim('gece', async () => { await s.goto(ACMA(YENI, 'tam')); await hazir(s); await s.waitForTimeout(6000); await dondur(s); for (const g of ['deniz', 'kara', 'minare']) await kare(s, G[g], 1600, 1000, 'gece_' + g, 'aksam'); await kare(s, G.meydan, 1600, 1000, 'gunbatimi_meydan', 'gunbatimi'); }); }
  if (is === 'hafif') { const s = await ac(412, 915, { mobil: 1, dpr: 2 }); await adim('telefon', async () => { await s.goto(YENI + 'dron-ucus/?harita=istanbul'); await hazir(s); await s.waitForTimeout(4000); yaz('kademe', await s.evaluate(() => ISTANBUL.KADEME)); await dondur(s); for (const g of ['deniz', 'avlu', 'minare']) await kare(s, G[g], 412, 915, 'telefon_' + g); }); }
  if (is === 'ucus') { const s = await ac(1366, 768); await adim('aç', async () => { await s.goto(ACMA(YENI, 'hafif')); await hazir(s); await s.evaluate(() => document.getElementById('basla').click()); await s.waitForTimeout(3000); });
    const git = (l, sn) => s.evaluate(([l, sn]) => new Promise((ok) => { const y = IST_YAPILAR.YER.ortakoy, c = Math.cos(y.aci), n = Math.sin(y.aci), D = ([a, b2, d]) => new THREE.Vector3(y.x + (a * c + d * n) * y.olcek, y.taban + b2 * y.olcek, y.z + (-a * n + d * c) * y.olcek), A = D(l[0]), B = D(l[1]); uc.poz.copy(A); uc.hiz.set(0, 0, 0); uc.yaw = Math.atan2(-(B.x - A.x), -(B.z - A.z)); uc._son = null; uc.dustu = false; uc.yerde = false; uc.oto = null; kameraAni = true; const t0 = performance.now(); let sap = 0, son = A.clone();
      const f = () => { const u = Math.min(1, (performance.now() - t0) / 1000 / sn), q = A.clone().lerp(B, u); sap = Math.max(sap, uc.poz.distanceTo(son)); uc.poz.copy(q); uc.hiz.set(0, 0, 0); son = q; if (u < 1) setTimeout(f, 60); else ok(JSON.stringify({ dustu: uc.dustu, itilme: +sap.toFixed(3), ic: IST_IC.icMekan(uc.poz), saygi: IST_IBADET.saygi(uc.poz) })); }; f(); }), [l, sn]);
    for (const [ad, l, sn] of [['kapi', [[0, 1.8, 40], [0, 2.0, 24]], 8], ['tackapi', [[0, 2.0, 24], [0, 2.1, 17]], 8], ['harim', [[0, 2.1, 17], [0, 2.8, 6.5]], 8]]) await adim(ad, async () => { yaz(ad, await git(l, sn)); await s.screenshot({ path: `cikti/ucus_${ad}.jpg`, type: 'jpeg', quality: 85 }); });
    await adim('rıhtım', async () => { await s.evaluate(() => { const y = IST_YAPILAR.YER.ortakoy, c = Math.cos(y.aci), n = Math.sin(y.aci), a = 4, d = -12; uc.poz.set(y.x + (a * c + d * n) * y.olcek, y.taban + 1.5, y.z + (-a * n + d * c) * y.olcek); uc.hiz.set(0, 0, 0); uc._son = null; uc.dustu = false; uc.oto = null; kameraAni = true; document.getElementById('bOto').click(); }); await s.waitForTimeout(9000); yaz('rıhtım', await s.evaluate(() => JSON.stringify({ y: +uc.poz.y.toFixed(2), taban: +IST_YAPILAR.YER.ortakoy.taban.toFixed(2), yerde: uc.yerde, dustu: uc.dustu, zemin: +zeminY(uc.poz.x, uc.poz.z, uc.poz.y).toFixed(2) }))); await s.screenshot({ path: 'cikti/ucus_rihtim.jpg', type: 'jpeg', quality: 85 }); });
  }
  // Boğaz gezintisi caminin yanından: saat elle ilerletilir (50 ms), gezinti baştan oynatılır; kameranın ve dronun camiye uzaklığı her adımda ölçülür
  const GEZ = { gezgunduz: ['gunduz', 1280, 720, {}, '&kalite=tam'], gezgece: ['gece', 1280, 720, {}, '&kalite=tam'], geztelefon: ['gunduz', 412, 915, { mobil: 1, dpr: 1 }, ''] };
  if (GEZ[is]) { const [zaman, w, h, o, ek] = GEZ[is], s = await ac(w, h, o); await adim(is, async () => {
    await s.goto(YENI + 'dron-ucus/?harita=istanbul&gezinti=bogaz' + ek);
    await s.waitForFunction(() => window.BOGAZ_GEZI && BOGAZ_GEZI.yol && window.GEZINTI && GEZINTI.aktif, null, { timeout: 300000, polling: 300 }); await s.waitForTimeout(1500);
    yaz('hazır', await s.evaluate((zaman) => {
      let sahte = performance.now(); performance.now = () => sahte; const kuyruk = []; window.requestAnimationFrame = (f) => { kuyruk.push(f); return kuyruk.length; };
      window.__CIZ = renderer.render.bind(renderer); renderer.render = () => { };
      window.__ADIM = () => { sahte += 50; for (const f of kuyruk.splice(0)) f(sahte); };
      BOGAZ_GOK.sec(zaman, true); BOGAZ_GEZI.baslat();
      const D = BOGAZ_GEZI.yol.durak.find((d) => /Ortaköy/.test(d.b.ad)); window.__OR = { d: D, enK: 1e9, enD: 1e9, ic: 0, n: 0 };
      const y = IST_YAPILAR.YER.ortakoy, kutu = KUTULAR.filter((k) => /cami/i.test(k.ad || '') && Math.hypot((k.x0 + k.x1) / 2 - y.x, (k.z0 + k.z1) / 2 - y.z) < 14);
      window.__OR.uz = (p) => { let e = 1e9; for (const k of kutu) { const a = Math.max(k.x0 - p.x, 0, p.x - k.x1), b = Math.max(k.y0 - p.y, 0, p.y - k.ust), c = Math.max(k.z0 - p.z, 0, p.z - k.z1); e = Math.min(e, Math.hypot(a, b, c)); } return e; };
      return JSON.stringify({ kutu: kutu.length, tepe: Math.max(...kutu.map((k) => k.ust)).toFixed(2), s0: D.s0.toFixed(1), s1: D.s1.toFixed(1), sure: BOGAZ_GEZI.yol.sure.toFixed(0) });
    }, zaman));
    // hedef yay uzunluğuna kadar (parça parça: tarayıcı donmasın)
    const git = async (hedef) => { for (;;) { const r = await s.evaluate((h) => { const O = window.__OR, Y = BOGAZ_GEZI.yol, t = Date.now(); while (Y.s < O.d.s0 + h && Date.now() - t < 5000) { __ADIM(); if (Y.s > O.d.s0 - 60) { const k = O.uz(kamera.position), d = O.uz(BOGAZ_GEZI.poz()); if (k < O.enK) { O.enK = k; O.yerK = [Y.s - O.d.s0, kamera.position.y]; } O.enD = Math.min(O.enD, d); if (k < 0.3 || d < 0.3) O.ic++; O.n++; } } return Y.s >= O.d.s0 + h; }, hedef); if (r) return; } };
    const boy = await s.evaluate(() => __OR.d.s1 - __OR.d.s0); let i = 0;
    for (const h of [-22, -6, boy * 0.3, boy * 0.65, boy, boy + 16]) { await git(h); i++; const r = await s.evaluate(() => { const y = IST_YAPILAR.YER.ortakoy; const p = new THREE.Vector3(y.x, 6, y.z).project(kamera), m = new THREE.Vector3(y.x, y.taban + 11.2, y.z).project(kamera); renderer.setRenderTarget(null); __CIZ(sahne, kamera); return { u: renderer.domElement.toDataURL('image/jpeg', 0.9), b: `cami karede x ${p.x.toFixed(2)} y ${p.y.toFixed(2)}..${m.y.toFixed(2)} uzaklık ${kamera.position.distanceTo(new THREE.Vector3(y.x, 5, y.z)).toFixed(1)}`, c: renderer.info.render.triangles }; });
      fs.writeFileSync(`cikti/${is}_${i}.jpg`, Buffer.from(r.u.split(',')[1], 'base64')); yaz(is, i, r.b, 'üçgen', r.c); }
    yaz('ölçü', await s.evaluate(() => { const O = __OR; return JSON.stringify({ adim: O.n, kameraEnYakin: +O.enK.toFixed(2), nerede: O.yerK.map((v) => +v.toFixed(1)), dronEnYakin: +O.enD.toFixed(2), icindenGecme: O.ic, dustu: uc.dustu }); }));
    await s.screenshot({ path: `cikti/${is}_ekran.jpg`, type: 'jpeg', quality: 85 }).catch((e) => yaz('ekran olmadı', e.message.split('\n')[0]));
  }); }
  // canlı site: sürüm ve cami
  if (is === 'canli') { const s = await ac(1600, 1000), K = 'https://muhsinengin.com/'; await adim('canli', async () => {
    for (let i = 0; i < 30; i++) { const v = (await (await s.request.get(K + 'dron-ucus/sw.js')).text()).match(/ucus-v\d+/)[0], d = (await s.request.get(K + 'dron-ucus/istanbul-ortakoy.js')).status(); if (i === 0 || (v === 'ucus-v117' && d === 200)) yaz('sw', v, 'ortakoy.js', d, i * 15 + ' sn'); if (v === 'ucus-v117' && d === 200) break; await new Promise((r) => setTimeout(r, 15000)); }
    await s.goto(K + 'dron-ucus/?harita=istanbul&kalite=tam'); await hazir(s); await s.waitForTimeout(6000); await dondur(s); yaz('yeni cami yüklü', await s.evaluate(() => !!window.IST_ORTAKOY));
    for (const g of ['deniz', 'kara', 'minare']) await kare(s, G[g], 1600, 1000, 'canli_' + g); await kare(s, G.deniz, 1600, 1000, 'canli_gece', 'aksam'); }); }
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
