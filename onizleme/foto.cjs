const { chromium } = require('playwright'); const fs = require('node:fs');
(async () => {
  const K = 'http://localhost:8765/', C = 'onizleme-cikti/'; fs.mkdirSync(C, { recursive: true });
  const t = await chromium.launch(); const rapor = [];
  // 1) temiz tarayıcıda: bölüm kapalıyken kapaklar iniyor mu?
  for (const e of [{ ad: 'bilgisayar', w: 1280, h: 900 }, { ad: 'telefon', w: 390, h: 844, m: 1 }]) {
    const c = await t.newContext({ viewport: { width: e.w, height: e.h }, isMobile: !!e.m, hasTouch: !!e.m, deviceScaleFactor: e.m ? 3 : 1 });
    const s = await c.newPage(); let n = 0; const ad = []; s.on('response', (r) => { if (r.url().includes('/kitaplar/')) { n++; ad.push(r.url().split('/').pop()); } });
    const a = {}; await s.goto(K, { waitUntil: 'load' }); await s.waitForTimeout(2000); a.acilis = n;
    await s.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } }); await s.waitForTimeout(800); a.kaydirma = n;
    await s.evaluate(() => { document.getElementById('hakkimda').open = true; document.getElementById('hakkimda').scrollIntoView(); }); await s.waitForTimeout(800); a.hakkimdaAcik = n;
    await s.evaluate(() => { document.getElementById('kitaplar').open = true; document.getElementById('kitaplar').scrollIntoView(); }); await s.waitForTimeout(1200); a.kitaplarAcik = n; a.dosya = ad;
    rapor.push({ yukleme: e.ad, ...a }); await c.close();
  }
  // 2) görüntüler: kapakların çözülmesi beklenir
  for (const e of [
    { ad: 'bilgisayar-acik', w: 1280, h: 900, tema: 'light' }, { ad: 'bilgisayar-koyu', w: 1280, h: 900, tema: 'dark' },
    { ad: 'telefon-acik', w: 390, h: 844, tema: 'light', m: 1 }, { ad: 'telefon-koyu', w: 390, h: 844, tema: 'dark', m: 1 }, { ad: 'telefon-320', w: 320, h: 640, tema: 'light', m: 1 }]) {
    const c = await t.newContext({ viewport: { width: e.w, height: e.h }, isMobile: !!e.m, hasTouch: !!e.m, deviceScaleFactor: 2, colorScheme: e.tema, locale: 'tr-TR', reducedMotion: 'reduce' });
    const s = await c.newPage(); const hata = []; s.on('pageerror', (x) => hata.push(x.message));
    await s.goto(K + '#kitaplar', { waitUntil: 'load' });
    // ziyaretçi gibi: sayfayı kaydırınca son kapak kendiliğinden görünüyor mu
    await s.locator('#kitaplar img').last().scrollIntoViewIfNeeded(); await s.waitForTimeout(900);
    await s.addStyleTag({ content: '.mobil-cubuk,.sm-davet{visibility:hidden!important}' });
    await s.screenshot({ path: C + e.ad + '-son-kapak.png' });
    await s.evaluate(() => Promise.all([...document.querySelectorAll('#kitaplar img')].map((i) => { i.loading = 'eager'; i.decoding = 'sync'; return i.decode(); }))); await s.waitForTimeout(500);
    await s.locator('#kitaplar').screenshot({ path: C + e.ad + '-bolum.png' });
    rapor.push({ ekran: e.ad, hata }); await c.close();
  }
  fs.writeFileSync(C + 'rapor.json', JSON.stringify(rapor, null, 1)); await t.close();
})().catch((x) => { console.error(x); fs.mkdirSync('onizleme-cikti', { recursive: true }); fs.writeFileSync('onizleme-cikti/hata.txt', String(x.stack)); });
