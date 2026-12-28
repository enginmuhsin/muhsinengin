// Kullanım: node onizleme/havada.cjs AD SURUM(once|sonra) YAVASLATMA GENISLIK YUKSEKLIK KALITE
const { chromium } = require('playwright'); const fs = require('fs');
const [ad, surum, yavas, W, H, kalite] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, isMobile: +W < 600, hasTouch: +W < 600 }); const s = await ctx.newPage();
  s.on('pageerror', (e) => console.log('JS HATASI', e.message));
  if (surum === 'once') { await s.route(/\/dron-ucus\/(\?|$)/, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync('onizleme/once/index.html') })); await s.route(/istanbul-trafik\.js/, (r) => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync('onizleme/once/istanbul-trafik.js') })); }
  await s.addInitScript(() => { const R = window.requestAnimationFrame.bind(window); window.__kare = []; window.requestAnimationFrame = (f) => R((t) => { if (f.name === 'dongu' && window.__kare.length < 6) { let o = null; try { o = (0, eval)('son'); } catch (e) { } window.__kare.push({ kare: Math.round(t), son: Math.round(o), simdi: Math.round(performance.now()), dt: +((t - o) / 1000).toFixed(3) }); } return f(t); }); });
  const c = await ctx.newCDPSession(s); if (+yavas > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: +yavas });
  const t0 = Date.now();
  await s.goto('http://localhost:8765/dron-ucus/?harita=istanbul&kalite=' + kalite, { waitUntil: 'commit', timeout: 200000 });
  await s.waitForFunction(() => window.__kare && window.__kare.length >= 3, null, { timeout: 400000, polling: 1000 });
  const say = () => s.evaluate(() => { const T = window.IST_TRAFIK; let n = 0, ust = 0, geri = 0, mx = -1e9; for (const M of Object.values(T.MESH)) { const e = M.m.instanceMatrix.array; for (let j = 0; j < M.m.count; j++) { n++; const y = e[j * 16 + 13]; if (y > 32) ust++; if (y > mx) mx = y; } } for (const a of T.ARAC) if (a.d < 0) geri++; return { cizilen: n, goktekiler: ust, geriDusen: geri, toplam: T.ARAC.length, enYuksek: +mx.toFixed(1), denetim: T.cizimDenetle ? T.cizimDenetle() : null }; });
  console.log(ad, 'açılış sn', (Date.now() - t0) / 1000); console.log('ilk kareler', JSON.stringify(await s.evaluate(() => window.__kare))); console.log('açılışta', JSON.stringify(await say()));
  if (+yavas > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await s.evaluate(() => { document.getElementById('basla').click(); window.GEZINTI.baslat('bogaz'); const y = window.GEZINTI._dene('bogaz'); y.s = y.L * 0.1489; });
  for (let i = 0; i < 3; i++) { await s.waitForTimeout(4000); await s.evaluate(() => { const y = window.GEZINTI._dene('bogaz'); y.s = y.L * 0.1489; }); await s.waitForTimeout(1500); console.log('gezintide', JSON.stringify(await say())); await s.screenshot({ path: `onizleme-cikti/${ad}-${i}.png`, timeout: 120000 }); }
  await b.close();
})().catch((e) => { console.log('BETİK HATASI', e.stack); process.exit(1); });
