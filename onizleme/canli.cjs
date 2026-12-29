const { chromium } = require('playwright'), is = process.argv[2], KOK = process.env.KOK || 'http://localhost:8765/', yaz = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const tel = /-tel/.test(is), gece = /gece/.test(is); let INEN = {};
  const ac = async () => { const c = await b.newContext(tel ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, timezoneId: 'Europe/Istanbul', locale: 'tr-TR', serviceWorkers: 'block' } : { viewport: { width: 1366, height: 768 }, timezoneId: 'Europe/Istanbul', locale: 'tr-TR', serviceWorkers: 'block' }); c.setDefaultTimeout(170000); c.setDefaultNavigationTimeout(170000);
    await c.addInitScript(() => { try { localStorage.setItem('dron-iha-v1', JSON.stringify({ gorev: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 }, inis: { tb2: 1, tb3: 2, akinci: 1 }, gemi: {} })); } catch (e) {} });
    const s = await c.newPage(); const HT = {}; s.on('pageerror', (e) => { const k = e.message; HT[k] = (HT[k] || 0) + 1; if (HT[k] < 3) yaz('JS HATASI', e.message, (e.stack || '').split('\n')[1]); }); s.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|NonIndexed/.test(m.text())) yaz('konsol.' + m.type(), m.text().slice(0, 220)); });
    s.on('response', async (r) => { try { const u = new URL(r.url()).pathname.split('/').pop() || '/', n = +(r.headers()['content-length'] || 0); INEN[u] = n; } catch (e) {} }); return s; };
  const cek = async (s, ad) => { try { await s.screenshot({ path: `cikti/${ad}.jpg`, type: 'jpeg', quality: 90, timeout: 90000 }); yaz('görüntü', ad); } catch (e) { yaz('görüntü olmadı', ad, e.message.split('\n')[0]); } };
  const adim = async (ad, f) => { const t = Date.now(); try { await f(); } catch (e) { yaz('ADIM OLMADI', ad, e.message.split('\n')[0]); } yaz('---', ad, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); };
  const top = () => { const k = Object.entries(INEN).filter(([u]) => /kanal/.test(u)); return 'toplam ' + (Object.values(INEN).reduce((t, v) => t + v, 0) / 1e6).toFixed(2) + ' MB, kanal ' + (k.reduce((t, [, v]) => t + v, 0) / 1e6).toFixed(2) + ' MB ' + k.map(([u, v]) => u + ':' + (v / 1024 | 0)).join(' '); };
  const hazir = (s) => s.waitForFunction(() => document.readyState === 'complete' && !document.getElementById('yukleme') && window.ISTANBUL, null, { timeout: 300000, polling: 300 });
  // durağan kare: oyun döngüsü durur, kamera verilen yere konur
  const dur = (s) => s.evaluate(() => { window.__raf = window.__raf || window.requestAnimationFrame; window.requestAnimationFrame = () => 0; window.__gizle = (g) => document.querySelectorAll('body *').forEach((e) => { if (e !== renderer.domElement && !e.contains(renderer.domElement) && e.tagName !== 'SCRIPT' && !e.closest('#istAtif')) e.style.visibility = g ? 'hidden' : ''; }); __gizle(true); });
  const kare = (s, k, h, f, n) => s.evaluate(async ([k, h, f, n]) => {
    if (typeof dron !== 'undefined' && dron) dron.visible = false; kamera.clearViewOffset(); kamera.position.set(...k); kamera.up.set(0, 1, 0); kamera.lookAt(...h); kamera.fov = f || 55; kamera.aspect = innerWidth / innerHeight; kamera.near = 0.5; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
    if (typeof gokKure !== 'undefined' && gokKure) gokKure.position.copy(kamera.position); const p = new THREE.Vector3(...k); gunes.position.copy(p).add(GUNES_OFS); gunes.target.position.copy(p); gunes.target.updateMatrixWorld();
    for (let i = 0; i < (n || 60); i++) ISTANBUL.adim(0.04, p, KUTULAR, [], false);
    const px = new Uint8Array(4), gl = renderer.getContext(), L = []; renderer.render(sahne, kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let i = 0; i < 3; i++) { const t = performance.now(); renderer.render(sahne, kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); L.push(performance.now() - t); } const ta = performance.now(); for (let i = 0; i < 30; i++) ISTANBUL.adim(0.016, p, KUTULAR, [], false); const ja = (performance.now() - ta) / 30;
    L.sort((a, b) => a - b); return { ucgen: renderer.info.render.triangles, cizim: renderer.info.render.calls, cizimMs: +L[1].toFixed(0), hesapMs: +ja.toFixed(2), doku: renderer.info.memory.textures, geo: renderer.info.memory.geometries, arac: window.KANAL ? KANAL.aracSay : 0 };
  }, [k, h, f, n]);
  const ist = (s) => s.evaluate(() => { const D = window.KANAL && KANAL._.D, V = window.KANAL && KANAL._.V; return { kademe: ISTANBUL.KADEME, durum: ISTANBUL.kanalDurum, sure: ISTANBUL.kanalSure, bellek: performance.memory ? (performance.memory.usedJSHeapSize / 1e6 | 0) + ' MB' : '', parca: window.KANAL && KANAL.sure ? Object.entries(KANAL.sure).map(([k, q]) => k + ' ' + q[0].toFixed(0) + '/' + q[1].toFixed(0)).join(', ') : '', bolge: V ? [V.x0, V.x1, V.z0, V.z1] : 0 }; });
  const N = (s, L) => s.evaluate((L) => L.map(([ss, n, y]) => { const q = KANAL.nokta(ss, n); return [q.x, y, q.z]; }), L);

  const isim = is.replace(/^canli-/, '');
  const surum = await (async () => { try { const r = await fetch(KOK + 'dron-ucus/sw.js?' + Date.now()); return (await r.text()).match(/ucus-v\d+/)[0]; } catch (e) { return e.message; } })(); yaz('ADRES', KOK, 'SÜRÜM', surum);
  if (/^menu/.test(isim)) {
    const s = await ac();
    await adim('ev haritası', async () => { await s.goto(KOK + 'dron-ucus/', { waitUntil: 'load' }); await s.waitForTimeout(6000); yaz('EV', JSON.stringify(await s.evaluate(() => ({ baslik: document.title, ist: !!window.ISTANBUL, kutu: typeof KUTULAR !== 'undefined' ? KUTULAR.length : -1 })))); await cek(s, is + '-ev'); });
    await adim('menüden kanal', async () => { const d = s.locator('[data-harita="kanal"]'); await d.scrollIntoViewIfNeeded(); await cek(s, is + '-menu'); INEN = {}; await Promise.all([s.waitForNavigation({ waitUntil: 'commit' }), d.click()]); await hazir(s); await s.waitForTimeout(4000); yaz('KANAL SAYFASI', s.url(), await s.title(), top(), JSON.stringify(await ist(s))); });
    await adim('uçuş', async () => { await s.click('#basla'); await s.waitForTimeout(9000); await cek(s, is + '-ucus'); });
    await dur(s);
    for (const z of ['gunduz', 'aksam']) { await s.evaluate((z) => { ayar.zaman = z; zamanUygula(); }, z);
      const L = [['sazlidere', ...(await N(s, [[470, 60, 45], [380, -20, 0]]))], ['havalimani', ...(await s.evaluate(() => [[-2100, 60, -2610], [-2040, 12, -2700]].map((q) => [q[0] + KANAL.ox, q[1], q[2] + KANAL.oz])))]];
      for (const [ad, k, h] of L) await adim(z + ' ' + ad, async () => { yaz('KARE', z, ad, JSON.stringify(await kare(s, k, h, 60))); await cek(s, is + '-' + z + '-' + ad); }); }
  }
  if (/^bati/.test(isim)) {
    const s = await ac();
    await adim('aç', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul' + (tel ? '' : '&kalite=tam'), { waitUntil: 'commit' }); await hazir(s); await s.click('#basla'); await s.waitForTimeout(6000); await cek(s, is + '-istanbul'); });
    await dur(s); await adim('boğaz', async () => { yaz('BOĞAZ', JSON.stringify(await kare(s, [40, 30, -40], [160, 5, -400], 60))); await cek(s, is + '-bogaz'); yaz('kanal inmemiş olmalı:', await s.evaluate(() => ISTANBUL.kanalDurum + ' ' + !!window.KANAL), top()); });
    // İHA meydanından kalkış, batıya dönüş, kanala kesintisiz uçuş (kanalı oyun kendisi yükler)
    await adim('batıya uçuş', async () => { INEN = {}; yaz('UÇUŞ', JSON.stringify(await s.evaluate(async () => {
      IHA.baslat('kizilelma', 'pist'); const q = IHA._durum(), S = q.s, L = [], Q = IHA._kumanda, K = ISTANBUL.KANAL_YER; IHA._elle = true; Q.gazHiz = 1; Q.roll = Q.yaw = 0; Q.pitch = 0; let t = 0, dr = '', bitti = 0, en = 0;
      for (let i = 0; i < 4200 && !IHA._durum().sonuc; i++) { t += 0.033; S.gaz = 1; if (!S.ap) { Q.pitch = S.yerde ? (S.V > 20 ? 0.7 : 0) : 0.25; if (!S.yerde && S.altY > 8) { S.ap = true; S.teker = false; Q.pitch = 0; } } if (S.ap) { S.apY = 30; S.apPsi = Math.atan2(-(K[0] - S.x), -(K[1] - S.z)); }
        const a = performance.now(); IHA.adim(0.033); ISTANBUL.adim(0.033, { x: S.x, y: S.y, z: S.z }, KUTULAR, [], true); const d = performance.now() - a; if (i > 5) en = Math.max(en, d);
        if (ISTANBUL.kanalDurum !== dr) { dr = ISTANBUL.kanalDurum; L.push([+t.toFixed(1), dr, S.x | 0, S.y | 0, S.z | 0]); } if (i % 300 === 0) L.push([+t.toFixed(1), S.x | 0, S.y | 0, S.z | 0, S.V | 0]);
        const u = Math.hypot(K[0] - S.x, K[1] - S.z); if (u < 60) { bitti = t; L.push(['VARDI', +t.toFixed(1), S.x | 0, S.y | 0, S.z | 0]); break; } await new Promise((r) => setTimeout(r, 8)); }
      return { L, bitti, enUzunIs: +en.toFixed(0), faz: IHA._durum().faz, sonuc: IHA._durum().sonuc, durum: ISTANBUL.kanalDurum, sure: ISTANBUL.kanalSure }; }))); yaz('inen', top()); });
    for (const z of ['gunduz', 'aksam']) await adim(z + ' kanal üstünde', async () => { await s.evaluate((z) => { ayar.zaman = z; zamanUygula(); __gizle(false); window.requestAnimationFrame = window.__raf; dron.visible = true; IHA._elle = false; if (z === 'gunduz' || IHA._durum().sonuc) { IHA.kapat && IHA.kapat(true); IHA.baslat('kizilelma', 'pist'); }
        const q = KANAL.nokta(455, 30), h = KANAL.nokta(403, -6), S = IHA._durum().s; S.x = q.x; S.z = q.z; S.y = 19; S.psi = Math.atan2(-(h.x - q.x), -(h.z - q.z)); S.yerde = false; S.V = 60; S.gaz = 0.7; S.teker = false; S.tk = 1; S.apPsi = S.psi; S.apY = S.y; S.ap = true; for (let i = 0; i < 40; i++) IHA.adim(0.033); if (z === 'gunduz') requestAnimationFrame(dongu); }, z); await s.waitForTimeout(8000); await cek(s, is + '-' + z); });
  }
  if (/^gezi/.test(isim)) {
    const s = await ac();
    await adim('ana sayfa', async () => { await s.goto(KOK, { waitUntil: 'load' }); await s.waitForTimeout(3000); await cek(s, is + '-anasayfa'); });
    await adim('gezinti', async () => { await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await s.waitForFunction(() => document.readyState === 'complete' && window.ISTANBUL && typeof renderer !== 'undefined', null, { timeout: 200000 }); await s.waitForTimeout(45000); yaz('GEZİNTİ', await s.title(), JSON.stringify(await s.evaluate(() => ({ kanal: !!window.KANAL, kutu: KUTULAR.length, ucgen: renderer.info.render.triangles, ortu: !!document.getElementById('yukleme') })))); await cek(s, is + '-gezinti'); });
    await adim('istanbul sayfası', async () => { await s.goto(KOK + 'istanbul/', { waitUntil: 'load' }); await s.waitForTimeout(2500); await cek(s, is + '-istanbul-sayfasi'); });
  }
  await b.close();
})().catch((e) => { yaz('BETİK HATASI', e.stack); process.exit(1); });
