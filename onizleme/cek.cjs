const { chromium } = require('playwright'), is = process.argv[2], KOK = process.env.KOK || 'http://localhost:8765/', yaz = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ac = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobil, hasTouch: !!o.mobil, colorScheme: o.koyu ? 'dark' : 'light', timezoneId: 'America/New_York', locale: 'tr-TR' }); c.setDefaultTimeout(170000); c.setDefaultNavigationTimeout(170000); await c.addInitScript(() => { const o = HTMLMediaElement.prototype.play; window.__cal = []; HTMLMediaElement.prototype.play = function () { const p = o.call(this), k = this.src.split('/').pop(); if (p && p.then) p.then(() => window.__cal.push(k + ' çaldı'), (e) => window.__cal.push(k + ' ' + e.name)); return p; }; }); const s = await c.newPage(); s.on('pageerror', (e) => yaz('JS HATASI', e.message, (e.stack || '').split('\n')[1])); s.on('console', (m) => { if (m.type() === 'error') yaz('konsol.error', m.text().slice(0, 200)); }); s.on('request', (r) => { if (!r.url().startsWith(KOK) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) yaz('dış istek', r.method(), r.url(), JSON.stringify(r.headers()).slice(0, 300)); }); return s; };
  const cek = async (s, ad, o = {}) => { try { await s.screenshot(Object.assign({ path: `cikti/${ad}.jpg`, type: 'jpeg', quality: 86, timeout: 90000 }, o)); yaz('görüntü', ad); } catch (e) { yaz('görüntü olmadı', ad, e.message.split('\n')[0]); } };
  const hazir = async (s) => { await s.waitForFunction(() => window.BOGAZ_GEZI && BOGAZ_GEZI.yol && !document.getElementById('yukleme'), null, { timeout: 240000, polling: 500 }); };
  const atla = (s, t) => s.evaluate((t) => { const y = BOGAZ_GEZI.yol, d = BOGAZ_GEZI.durum().t; let q = 0; while (y.saniye(q) < t) q += 2; y.s = q; y.t = t; const A = IST_DENIZ.anadoluT, O = IST_DENIZ._orta(); let L = 0; for (let i = 1; i < O.length; i++) L += Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1]); A.s += 1.4 * (t - d) / L; }, t);
  const bekle = (s, t) => s.waitForFunction((t) => BOGAZ_GEZI.durum().t >= t || BOGAZ_GEZI.durum().faz === 'son', t, { timeout: 200000, polling: 300 });
  const dur = (s) => s.evaluate(() => JSON.stringify([BOGAZ_GEZI.durum(), BOGAZ_GOK.saatYazi(), BOGAZ_GOK.hava, document.getElementById('bgzSaat').textContent]));
  const adim = async (ad, f) => { const t = Date.now(); try { await f(); } catch (e) { yaz('ADIM OLMADI', ad, e.message.split('\n')[0]); } yaz('---', ad, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); };
  if (is === 'acilis') {
    for (const [ad, w, h, o] of [['acilis-bilgisayar', 1366, 768, {}], ['acilis-genis', 1920, 1000, {}], ['acilis-koyu', 1366, 768, { koyu: 1 }], ['acilis-tablet', 820, 1100, {}], ['acilis-telefon', 390, 844, { mobil: 1, dpr: 2 }]]) await adim(ad, async () => {
      const s = await ac(w, h, o); await s.goto(KOK); await s.waitForTimeout(2500);
      yaz(ad, 'ölçü', JSON.stringify(await s.evaluate(() => { const q = (i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round); }; return { filo: q('filo'), bogaz: q('bogaz'), parkur: q('parkur'), tasma: document.documentElement.scrollWidth - innerWidth, header: Math.round(document.querySelector('header.acilis').getBoundingClientRect().height) }; })));
      if (ad === 'acilis-telefon') await s.evaluate(() => document.getElementById('bogaz').scrollIntoView({ block: 'center' })); await s.waitForTimeout(800); await cek(s, ad);
      if (ad === 'acilis-bilgisayar') { await s.hover('.bogaz-kutu .manzara-git'); await s.waitForTimeout(500); await cek(s, ad + '-ustunde'); await cek(s, 'acilis-bilgisayar-tam', { clip: { x: 0, y: 0, width: 1366, height: 1500 }, fullPage: true }); }
      if (ad === 'acilis-bilgisayar' || ad === 'acilis-telefon' || ad === 'acilis-koyu') { for (const [n, z] of [['gece', '2026-12-28T18:30:00Z'], ['batim', '2026-12-28T14:25:00Z']]) { await s.evaluate((z) => window.__bogazSahne({ s: 113, saat: Date.parse(z) }), z); await s.waitForTimeout(400); await cek(s, ad + '-' + n); } }
      const olc = async () => s.evaluate(async () => { const t = performance.now(); for (let i = 0; i < 40; i++) __bogazSahne({ s: i * 8 }); return ((performance.now() - t) / 40).toFixed(1); });
      yaz(ad, 'kare ms', await olc()); if (o.mobil) { const c = await s.context().newCDPSession(s); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); yaz(ad, 'kare ms (4 kat yavaş işlemci)', await olc()); await c.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
      await s.context().close(); });
  }
  if (is === 'tur') {
    const s = await ac(1280, 720);
    await adim('tıklama', async () => { await s.goto(KOK); await s.waitForTimeout(1200); await s.click('.bogaz-kutu .manzara-git'); await s.waitForURL(/gezinti=bogaz/, { waitUntil: 'commit' }); await cek(s, 'tur-yukleniyor'); await hazir(s); yaz(await dur(s)); });
    await adim('müzik', async () => { await s.waitForTimeout(4000); yaz('ses düğmesi gizli mi', await s.evaluate(() => document.getElementById('bgzSes').hidden), 'müzik düğmesi', await s.evaluate(() => document.getElementById('bgzMuzik').getAttribute('aria-label'))); yaz('müzik', JSON.stringify(await s.evaluate(() => window.__cal))); });
    await adim('başlangıç', async () => { await cek(s, 'tur-baslangic'); });
    for (const [t, ad] of [[45, 'tur-dolmabahce'], [73, 'tur-tcg-anadolu'], [84, 'tur-ortakoy'], [119, 'tur-rumeli-hisari'], [287, 'tur-beylerbeyi']]) await adim(ad, async () => { await atla(s, t - 4); await bekle(s, t); await cek(s, ad); yaz(await dur(s)); });
  }
  if (is === 'tur2') {
    const s = await ac(1280, 720);
    await adim('aç', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await hazir(s); });
    await adim('gece', async () => { await s.mouse.move(300, 300); await s.mouse.move(420, 330); await s.click('#bgzSaat', { force: true }); await s.waitForTimeout(400); await cek(s, 'tur-zaman-paneli'); await s.click('[data-z=gece]'); await atla(s, 66); await s.waitForTimeout(9000); await bekle(s, 73); await cek(s, 'tur-gece-tcg-anadolu'); yaz(await dur(s)); await atla(s, 39); await bekle(s, 45); await cek(s, 'tur-gece-dolmabahce'); });
    await adim('gün batımı', async () => { await s.mouse.move(300, 300); await s.mouse.move(420, 330); await s.click('#bgzSaat', { force: true }); await s.click('[data-z=gunbatimi]'); await s.waitForTimeout(9000); await atla(s, 78); await bekle(s, 84); await cek(s, 'tur-batim-ortakoy'); yaz(await dur(s)); });
    await adim('tuşlar', async () => { await s.mouse.move(300, 300); await s.keyboard.press('Space'); yaz('duraklat', await s.evaluate(() => BOGAZ_GEZI.durum().duraklat)); await s.keyboard.press('Space'); await s.keyboard.press('m'); yaz('müzik düğmesi', await s.evaluate(() => document.getElementById('bgzMuzik').getAttribute('aria-label'))); await s.keyboard.press('m'); await s.keyboard.press('Escape'); await s.waitForTimeout(500); yaz('menü açılmadı mı', await s.evaluate(() => durum)); });
  }
  if (is === 'telefon') for (const [ad, w, h] of [['telefon', 390, 844], ['telefon-yatay', 844, 390]]) {
    const s = await ac(w, h, { mobil: 1, dpr: 1.25 });
    await adim(ad, async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await hazir(s); await s.waitForTimeout(3000); yaz('doğrudan açılış: ses düğmesi gizli mi', await s.evaluate(() => document.getElementById('bgzSes').hidden)); await cek(s, ad + '-baslangic');
      if (await s.evaluate(() => !document.getElementById('bgzSes').hidden)) { await s.tap('#bgzSes', { force: true }); await s.waitForTimeout(2500); yaz('müzik', JSON.stringify(await s.evaluate(() => window.__cal))); yaz('dokununca düğme gizlendi mi', await s.evaluate(() => document.getElementById('bgzSes').hidden)); }
      for (const [t, n] of [[73, 'tcg-anadolu'], [84, 'ortakoy']]) { await atla(s, t - 4); await bekle(s, t); await cek(s, ad + '-' + n); }
      await s.touchscreen.tap(w / 2, h / 2); await s.tap('#bgzSaat').catch(() => {}); await s.waitForTimeout(500); await cek(s, ad + '-panel'); yaz('taşma', await s.evaluate(() => document.documentElement.scrollWidth - innerWidth), await dur(s)); });
    await s.context().close();
  }
  if (is === 'son') {
    const s = await ac(1100, 620);
    await adim('son', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await hazir(s); const sure = await s.evaluate(() => BOGAZ_GEZI.yol.sure); yaz('süre dk', (sure / 60).toFixed(2)); await atla(s, sure - 8); await s.waitForFunction(() => BOGAZ_GEZI.durum().faz === 'son' && !document.getElementById('bgzSon').hidden, null, { timeout: 120000 }); await s.waitForTimeout(3500); await cek(s, 'son-ekran'); await s.click('#bgzYine'); await s.waitForTimeout(2000); yaz('yeniden', await dur(s)); });
    for (const [ad, kod, n] of [['yagmur', 63, 95]]) await adim(ad, async () => { await s.evaluate(([k, n]) => { BOGAZ_GOK.hava = BOGAZ_GOK.cevir({ temperature_2m: 5, cloud_cover: n, weather_code: k, wind_speed_10m: 18, wind_direction_10m: 30 }); BOGAZ_GOK.hemen(); }, [kod, n]); await atla(s, 67); await bekle(s, 73); await cek(s, 'hava-' + ad); });
  }
  if (is === 'eski') {
    const s = await ac(1366, 768);
    await adim('istanbul', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul', { waitUntil: 'commit' }); await s.waitForFunction(() => !document.getElementById('yukleme'), null, { timeout: 240000 }); yaz('gezi yüklenmedi mi', await s.evaluate(() => !window.BOGAZ_GEZI && !window.BOGAZ_GOK)); await s.click('#basla'); await s.waitForTimeout(4000); yaz('durum', await s.evaluate(() => durum)); await s.evaluate(() => GEZINTI.baslat('bogaz')); await s.waitForTimeout(12000); yaz('eski gezinti', await s.evaluate(() => JSON.stringify([GEZINTI.aktif, GEZINTI.film, document.body.classList.contains('gezinti'), document.getElementById('gezRota').textContent]))); await cek(s, 'eski-gezinti'); });
    await adim('kazan', async () => { await s.goto(KOK + 'dron-ucus/'); await s.waitForTimeout(6000); await s.click('#basla'); await s.waitForTimeout(4000); yaz('durum', await s.evaluate(() => durum)); });
    await adim('istanbul/', async () => { await s.goto(KOK + 'istanbul/', { waitUntil: 'commit' }); await s.waitForTimeout(8000); await cek(s, 'eski-istanbul-app'); });
    await adim('yenilikler', async () => { await s.goto(KOK + 'yenilikler/'); await s.waitForTimeout(2000); await cek(s, 'yenilikler'); });
  }
  if (/^boy[123]$/.test(is)) {   // bütün tur: 11 sn'de bir kare, her karede trafik sınaması
    const s = await ac(960, 540), n = +is[3], T = Array.from({ length: 30 }, (_, i) => 3 + i * 11.3).filter((_, i) => i % 3 === n - 1);
    await adim('aç', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await hazir(s); yaz('süre', await s.evaluate(() => BOGAZ_GEZI.yol.sure), 'ilk kare trafik', JSON.stringify(await s.evaluate(() => IST_TRAFIK.cizimDenetle()))); });
    for (const t of T) await adim('t ' + t.toFixed(0), async () => { await atla(s, t - 1); await bekle(s, t); await cek(s, 'boy-' + String(Math.round(t)).padStart(3, '0')); yaz(await s.evaluate(() => { const r = IST_TRAFIK.cizimDenetle(), p = BOGAZ_GEZI.poz(); return JSON.stringify({ t: BOGAZ_GEZI.durum().t.toFixed(1), arac: r.cizilen, sapan: r.sapan, enUzak: +r.enUzak.toFixed(3), dronY: +(p.y - ISTANBUL.zemin(p.x, p.z).y).toFixed(1) }); })); });
  }
  if (is === 'canli' || is === 'canlitel') {   // yayındaki site
    const tel = is === 'canlitel', s = await ac(tel ? 390 : 1366, tel ? 844 : 768, tel ? { mobil: 1, dpr: 1.25 } : {}), ad = is;
    await adim('açılış', async () => { await s.goto(KOK); await s.waitForTimeout(2500); if (tel) await s.evaluate(() => document.getElementById('bogaz').scrollIntoView({ block: 'center' })); await s.waitForTimeout(800); yaz('sürüm', await s.evaluate(async () => (await (await fetch('dron-ucus/sw.js', { cache: 'no-store' })).text()).match(/ucus-v\d+/)[0]), 'taşma', await s.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await cek(s, ad + '-acilis'); });
    await adim('tıkla', async () => { if (tel) await s.tap('.bogaz-kutu .manzara-git'); else await s.click('.bogaz-kutu .manzara-git'); await s.waitForURL(/gezinti=bogaz/, { waitUntil: 'commit' }); await hazir(s); yaz('gezinti açıldı', s.url(), await dur(s)); });
    await adim('müzik ve hava', async () => { await s.waitForTimeout(12000); yaz('İstanbul saati', new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }), 'müzik', JSON.stringify(await s.evaluate(() => window.__cal)), 'ses düğmesi gizli mi', await s.evaluate(() => document.getElementById('bgzSes').hidden), await dur(s)); await cek(s, ad + '-baslangic'); });
    await adim('trafik', async () => yaz(JSON.stringify(await s.evaluate(() => IST_TRAFIK.cizimDenetle()))));
    for (const [t, n] of [[73, 'tcg-anadolu'], [319, 'kiz-kulesi']]) await adim(n, async () => { await atla(s, t - 1); await bekle(s, t); await cek(s, ad + '-' + n); yaz(await dur(s), JSON.stringify(await s.evaluate(() => IST_TRAFIK.cizimDenetle()))); });
  }
  await b.close();
})().catch((e) => { console.log('ÇÖKTÜ', e.message); process.exit(1); });
