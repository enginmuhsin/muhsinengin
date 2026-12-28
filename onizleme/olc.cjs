// Telefon ölçümü: benzetilmiş telefon ekranı + yavaşlatılmış işlemci; karenin hangi parçası ne kadar sürüyor?
const { chromium } = require('playwright'), fs = require('fs'); const C = 'onizleme-cikti'; fs.mkdirSync(C, { recursive: true }); const rapor = []; const yaz = (...a) => { const s = a.join(' '); console.log(s); rapor.push(s); };
const YERLER = (process.env.YERLER || 'eski=http://localhost:8765/eski/fpv-yaris/,yeni=http://localhost:8765/yeni/fpv-yaris/').split(',').map((s) => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; });
(async () => {
  const t = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [ad, url] of YERLER) for (const [ek, vp] of [['dik', { width: 412, height: 780 }], ['yatay', { width: 892, height: 360 }]]) for (const p of ek === 'dik' ? ['matematik', 'fantastik'] : ['matematik', 'macera', 'fantastik', 'bilimkurgu', 'orman']) {
    const c = await t.newContext({ viewport: vp, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 }), s = await c.newPage(); await s.goto(url + '#parkur=' + p, { waitUntil: 'domcontentloaded' }); await s.waitForFunction(() => typeof P !== 'undefined' && P && D, null, { timeout: 60000 });
    const cdp = await c.newCDPSession(s); await s.evaluate(() => { window.kaliteOlc = () => {}; ucusBaslat(); }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 5 });
    const r = await s.evaluate(async () => { const T = { fizik: 0, dunya: 0, osd: 0, cizim: 0 }, sar1 = (k, f) => function (...a) { const b = performance.now(); try { return f.apply(this, a); } finally { T[k] += performance.now() - b; } };
      ucusAdim = sar1('fizik', ucusAdim); osdCiz = sar1('osd', osdCiz); D.guncelle = sar1('dunya', D.guncelle); renderer.render = sar1('cizim', renderer.render); uc.sayac = 0; tus.ArrowUp = true;
      await new Promise((ok) => setTimeout(ok, 1500)); for (const k in T) T[k] = 0; let n = 0; const b = performance.now(); await new Promise((ok) => { const f = () => { n++; performance.now() - b > 4000 ? ok() : requestAnimationFrame(f); }; f(); }); const sn = (performance.now() - b) / 1000;
      const o = {}; for (const k in T) o[k] = (T[k] / n).toFixed(1); return { o, hiz: (n / sn).toFixed(0), px: renderer.domElement.width + '×' + renderer.domElement.height, osd: osd.width + '×' + osd.height, uc: renderer.info.render.triangles, cagri: renderer.info.render.calls }; });
    yaz(ad.padEnd(5), ek.padEnd(5), p.padEnd(10), `kare/sn ${r.hiz}`, 'ms/kare:', JSON.stringify(r.o), 'sahne', r.px, 'yazı katmanı', r.osd, r.uc + ' üçgen', r.cagri + ' çizim'); await c.close(); }
  fs.writeFileSync(C + '/olcum.txt', rapor.join('\n')); await t.close(); process.exit(0);
})().catch((e) => { fs.writeFileSync(C + '/olcum.txt', rapor.join('\n') + '\nÇÖKTÜ ' + e.stack); console.error(e); process.exit(1); });
