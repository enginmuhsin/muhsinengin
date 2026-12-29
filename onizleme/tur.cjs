// canlı sitede gerçek zamanlı gezinti: baştan sona dokunmadan izler
const { chromium } = require('playwright'), is = process.argv[2], KOK = process.env.KOK || 'http://localhost:8765/', yaz = (...a) => console.log(...a);
(async () => {
  for (let i = 0; i < 40; i++) { let v = ''; try { v = ((await (await fetch(KOK + 'dron-ucus/sw.js?' + Date.now())).text()).match(/ucus-v\d+/) || [''])[0]; } catch (e) { v = e.message; } if (v === 'ucus-v125' || i === 39) { yaz('ADRES', KOK, 'SÜRÜM', v, 'bekleme', i * 10, 'sn'); break; } await new Promise((r) => setTimeout(r, 10000)); }
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), tel = /tel|dik/.test(is), dik = /dik/.test(is);
  const c = await b.newContext(tel ? { viewport: dik ? { width: 390, height: 780 } : { width: 844, height: 390 }, isMobile: true, hasTouch: true, timezoneId: 'Europe/Istanbul', locale: 'tr-TR', serviceWorkers: 'block' } : { viewport: { width: 1366, height: 768 }, timezoneId: 'Europe/Istanbul', locale: 'tr-TR', serviceWorkers: 'block' }); c.setDefaultTimeout(170000); c.setDefaultNavigationTimeout(170000);
  await c.addInitScript(() => { const A = window.Audio; window.__ses = []; window.Audio = function (...a) { const q = new A(...a); window.__ses.push(q); return q; }; window.Audio.prototype = A.prototype; window.__kare = 0; window.__uzun = 0; let o = performance.now(); (function f() { const n = performance.now(); window.__kare++; window.__uzun = Math.max(window.__uzun, n - o); o = n; requestAnimationFrame(f); })(); });
  const s = await c.newPage(), HT = {}; let kotu = 0;
  s.on('pageerror', (e) => { HT[e.message] = (HT[e.message] || 0) + 1; if (HT[e.message] < 3) yaz('JS HATASI', e.message, (e.stack || '').split('\n')[1]); });
  s.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|NonIndexed/.test(m.text())) yaz('konsol.' + m.type(), m.text().slice(0, 220)); });
  s.on('response', (r) => { if (r.status() >= 400) { kotu++; yaz('YANIT', r.status(), r.url().slice(0, 160)); } });
  const cek = async (ad) => { try { await s.screenshot({ path: `cikti/${is}-${ad}.jpg`, type: 'jpeg', quality: 90, timeout: 90000 }); } catch (e) { yaz('görüntü olmadı', ad, e.message.split('\n')[0]); } };
  const calan = () => s.evaluate(() => { const L = __ses.filter((a) => a.src && !a.paused && a.volume > 0.01).map((a) => a.src.split('/').pop().replace('.mp3', '') + ' ' + a.currentTime.toFixed(0) + ' sn ses ' + a.volume.toFixed(2)); return L; });
  const hazir = () => s.waitForFunction(() => document.readyState === 'complete' && !document.getElementById('yukleme') && window.ISTANBUL && window.GEZINTI, null, { timeout: 300000, polling: 300 });
  if (/^tur/.test(is)) {
    const t0 = Date.now(); await s.goto(KOK + 'dron-ucus/?harita=kanal' + (/dogrudan|dik/.test(is) ? '&gezinti=kanal' : ''), { waitUntil: 'commit' }); await hazir(); yaz('açılış', ((Date.now() - t0) / 1000).toFixed(1), 'sn', await s.title());
    if (!/dogrudan|dik/.test(is)) { await s.locator('#gezBasla').scrollIntoViewIfNeeded(); await cek('menu'); await s.click('#gezBasla'); }
    await s.waitForTimeout(500); await s.evaluate(() => renderer.setPixelRatio(0.35)); const t1 = Date.now(); let onceYazi = '', onceMuzik = '', n = 0, bos = 0; const YAZ = [], MUZ = [];
    while (Date.now() - t1 < 900000) {
      const r = await s.evaluate(() => { const y = KANAL_GEZI._yol(), e = document.getElementById('kgYer'), m = document.getElementById('kgMini'), q = GEZINTI.rehberPoz(), v = q ? q.clone().project(kamera) : { x: 0, y: 0 }; return { a: GEZINTI.aktif, s: y ? +y.s.toFixed(0) : 0, L: y ? +y.L.toFixed(0) : 0, yazi: e && getComputedStyle(e).opacity > 0.5 ? e.querySelector('h2').textContent : '', nerde: document.getElementById('kgNerde').textContent, mini: !!(m && !m.hidden), dugme: getComputedStyle(document.querySelector('.ust') || document.body).opacity, dron: [(v.x + 1) / 2 * innerWidth | 0, (1 - v.y) / 2 * innerHeight | 0] }; });
      const m = await calan(), sn = ((Date.now() - t1) / 1000).toFixed(0), ad = m.map((q) => q.split(' ')[0]).join('+'); if (!m.length && sn > 8 && r.a) bos++;
      if (r.yazi && r.yazi !== onceYazi) { onceYazi = r.yazi; YAZ.push(sn + ' ' + r.yazi + ' [' + r.nerde + ']'); yaz('YAZI', sn, r.yazi, r.nerde); await cek(String(++n).padStart(2, '0')); }
      if (ad && ad !== onceMuzik && m.length === 1) { onceMuzik = ad; MUZ.push(sn + ' ' + m[0]); yaz('PARÇA', sn, m[0]); }
      if (!r.a) { yaz('BİTTİ', sn, 'sn', JSON.stringify(r)); break; } await s.waitForTimeout(1500);
    }
    yaz('YAZILAR', YAZ.length, YAZ.join(' | ')); yaz('MÜZİK', MUZ.join(' | '), 'sessiz örnek', bos); await s.waitForTimeout(3000); await cek('bitis');
    yaz('SON', JSON.stringify(await s.evaluate(() => ({ aktif: GEZINTI.aktif, poz: uc.poz.toArray().map((v) => +v.toFixed(1)), sinif: document.body.className, kare: __kare }))), 'kötü yanıt', kotu);
  } else {
    await s.goto(KOK + 'dron-ucus/?harita=istanbul', { waitUntil: 'commit' }); await hazir(); yaz('SAYFA', await s.title()); await s.click('#basla'); await s.waitForTimeout(4000); await s.click('#bGezinti'); await s.waitForTimeout(2000); await cek('panel');
    yaz('LİSTE', JSON.stringify(await s.evaluate(() => [...document.querySelectorAll('#gezSec .gs-rota button, #gezSec .gs-kanal')].map((e) => e.textContent.trim()))));
    const bak = async (r, sn) => { await s.evaluate((r) => document.querySelector(`#gezSec [data-r="${r}"]`).click(), r); for (let i = 0; i < 3; i++) { await s.waitForTimeout(sn * 1000 / 3); yaz(r, JSON.stringify(await s.evaluate(() => ({ a: GEZINTI.aktif, kanalYazisi: !!document.getElementById('kgMini'), bilgi: (document.querySelector('#gezBilgi h3') || {}).textContent, gizli: document.getElementById('gezBilgi').hidden, rota: document.getElementById('gezRota').textContent, il: document.getElementById('gezIlerleme').style.width, poz: uc.poz.toArray().map((v) => v | 0) }))), (await calan()).join('+')); } await cek(r); await s.evaluate(() => GEZINTI.bitir()); await s.waitForTimeout(2500); yaz(r, 'bitirildi', JSON.stringify(await s.evaluate(() => ({ a: GEZINTI.aktif, poz: uc.poz.toArray().map((v) => v | 0) })))); };
    await bak('kisa', 60); await bak('bogaz', 75);
    await s.goto(KOK, { waitUntil: 'load' }); await s.waitForTimeout(2500); const g = await s.evaluate(() => [...document.querySelectorAll('a[href*="gezinti=bogaz"], a[href*="bogaz"]')].map((a) => a.href).slice(0, 3)); yaz('ANA SAYFA bağlantı', JSON.stringify(g));
    await s.goto(KOK + 'dron-ucus/?harita=istanbul&gezinti=bogaz', { waitUntil: 'commit' }); await hazir(); yaz('BOĞAZ GEZİNTİSİ', await s.title()); await s.mouse.click(400, 200); const M = [];
    for (let i = 0; i < 5; i++) { await s.waitForTimeout(18000); M.push((await calan()).join('+') + ' @' + (await s.evaluate(() => GEZINTI.rehberPoz ? GEZINTI.rehberPoz().toArray().map((v) => v | 0).join(',') : ''))); } yaz('MÜZİK', M.join(' | ')); await cek('film'); yaz('kötü yanıt', kotu);
  }
  await b.close();
})().catch((e) => { yaz('BETİK HATASI', e.stack); process.exit(1); });
