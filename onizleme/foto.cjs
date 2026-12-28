const { chromium } = require('playwright'); const fs = require('node:fs');
(async () => {
  const K = 'http://localhost:8765/', C = 'onizleme-cikti/'; fs.mkdirSync(C, { recursive: true });
  const t = await chromium.launch(); const rapor = [];
  const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const e of [
    { ad: 'bilgisayar-acik', w: 1280, h: 900, tema: 'light' }, { ad: 'bilgisayar-koyu', w: 1280, h: 900, tema: 'dark' },
    { ad: 'telefon-acik', w: 390, h: 844, tema: 'light', m: 1 }, { ad: 'telefon-koyu', w: 390, h: 844, tema: 'dark', m: 1 },
    { ad: 'telefon-320', w: 320, h: 640, tema: 'light', m: 1 }, { ad: 'telefon-600', w: 600, h: 900, tema: 'light', m: 1 }, { ad: 'tablet', w: 820, h: 1180, tema: 'light', m: 1 }]) {
    const c = await t.newContext({ viewport: { width: e.w, height: e.h }, isMobile: !!e.m, hasTouch: !!e.m, deviceScaleFactor: 2, colorScheme: e.tema, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', reducedMotion: 'reduce' });
    const s = await c.newPage(); const hata = [];
    s.on('pageerror', (x) => hata.push('JS: ' + x.message)); s.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(K)) hata.push(r.status() + ' ' + r.url()); });
    // 1) doğrudan bağlantı: /#kitaplar iki bölümü de açıp oraya kaydırmalı
    await s.goto(K + '#kitaplar', { waitUntil: 'load' }); await s.waitForTimeout(1500);
    const d = await s.evaluate(() => { const k = document.getElementById('kitaplar'), r = k.getBoundingClientRect(); return { hakkimda: document.getElementById('hakkimda').open, kitaplar: k.open, ust: Math.round(r.top), tasma: document.documentElement.scrollWidth - innerWidth }; });
    await s.addStyleTag({ content: '.mobil-cubuk,.sm-davet,.me-gorus{visibility:hidden!important}' });
    await s.evaluate(() => { document.querySelectorAll('#kitaplar img').forEach((i) => { i.loading = 'eager'; }); }); await s.waitForTimeout(500);
    const gorsel = await s.evaluate(() => [...document.querySelectorAll('#kitaplar img')].map((i) => [i.getAttribute('src').split('/').pop(), i.complete && i.naturalWidth, Math.round(i.getBoundingClientRect().width), i.alt]));
    const tasan = await s.evaluate(() => [...document.querySelectorAll('#kitaplar *')].filter((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth).map((x) => x.className + ':' + x.textContent.trim().slice(0, 30)));
    await s.locator('#kitaplar').screenshot({ path: C + e.ad + '-bolum.png' });
    // bölüm Hakkımda içinde nasıl duruyor (ekran görüntüsü)
    await s.evaluate(() => document.getElementById('hakkimda').scrollIntoView()); await s.waitForTimeout(300);
    await s.screenshot({ path: C + e.ad + '-ekran.png' });
    // 2) erişilebilirlik
    await s.addScriptTag({ content: axe });
    const a = await s.evaluate(async () => (await axe.run('#hakkimda, .basarilar', { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })).violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')));
    // 3) vitrin listesi
    await s.goto('about:blank'); await s.goto(K, { waitUntil: 'load' }); await s.waitForTimeout(1200);
    const kapaliykenIndirilen = await s.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.includes('/kitaplar/')).length);
    const say = await s.evaluate(() => document.querySelectorAll('#basarilar > li').length);
    if (e.m && await s.locator('.basari-tumu').isVisible()) await s.locator('.basari-tumu').click();
    await s.locator('#basarilar').screenshot({ path: C + e.ad + '-vitrin.png' });
    // 4) arama: "tyt" yazıp Kitaplar'a git
    const ara = {};
    for (const q of e.ad.endsWith('acik') ? ['tyt', '11. sınıf', 'çeldirici', 'geometri soru bankası'] : ['tyt']) {
      await s.goto('about:blank'); await s.goto(K, { waitUntil: 'load' }); await s.waitForTimeout(600);
      await s.keyboard.press('/'); await s.waitForTimeout(500);
      await s.keyboard.type(q); await s.waitForTimeout(700);
      const liste = await s.locator('dialog a[role=option], [role=option]').allInnerTexts(); ara[q] = liste.slice(0, 3).map((x) => x.split('\n')[0]);
      if (q === 'tyt') { await s.locator('a[role=option][href="#kitaplar"]').first().click(); await s.waitForTimeout(900);
        ara.git = await s.evaluate(() => ({ hakkimda: document.getElementById('hakkimda').open, kitaplar: document.getElementById('kitaplar').open, ust: Math.round(document.getElementById('kitaplar').getBoundingClientRect().top) })); }
    }
    // 5) eski bağlantı bozulmadı mı: #hakkimda yalnız Hakkımda'yı açar
    await s.goto('about:blank'); await s.goto(K + '#hakkimda', { waitUntil: 'load' }); await s.waitForTimeout(800);
    const eski = await s.evaluate(() => ({ hakkimda: document.getElementById('hakkimda').open, kitaplar: document.getElementById('kitaplar').open, ust: Math.round(document.getElementById('hakkimda').getBoundingClientRect().top) }));
    rapor.push({ ekran: e.ad, gorsel, tasan, kapaliykenIndirilen, dogrudan: d, vitrinMadde: say, ara, eski, axe: a, hata });
    await c.close();
  }
  fs.writeFileSync(C + 'rapor.json', JSON.stringify(rapor, null, 1)); await t.close();
})().catch((x) => { console.error(x); fs.mkdirSync('onizleme-cikti', { recursive: true }); fs.writeFileSync('onizleme-cikti/hata.txt', String(x.stack)); });
