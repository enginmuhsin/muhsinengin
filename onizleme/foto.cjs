// Önizleme görüntüleri (yalnız önizleme dalında; siteye girmez).
const { chromium } = require('playwright');
const fs = require('fs');
const KOK = 'http://localhost:8765/';
const CIKTI = 'onizleme-cikti';
fs.mkdirSync(CIKTI, { recursive: true });
const sayfalar = [['fpv', ''], ['once', 'onizleme-once.html'], ['a', 'onizleme-a.html'], ['b', 'onizleme-b.html'], ['c', 'onizleme-c.html']];
const ekranlar = [
  { ad: 'masaustu', viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 },
  { ad: 'telefon', viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const rapor = [];
(async () => {
  const tar = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const e of ekranlar) {
    for (const [ad, yol] of sayfalar) {
      const ctx = await tar.newContext({ viewport: e.viewport, deviceScaleFactor: e.deviceScaleFactor, isMobile: !!e.isMobile, hasTouch: !!e.hasTouch, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', colorScheme: 'light' });
      const s = await ctx.newPage();
      const hatalar = [];
      s.on('pageerror', (x) => hatalar.push(x.message));
      s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text().slice(0, 160)); });
      await s.goto(KOK + yol, { waitUntil: 'load' });
      await s.waitForTimeout(3000);
      await s.screenshot({ path: `${CIKTI}/${e.ad}-${ad}.png` });
      if (e.ad === 'telefon') {
        // açılışın tamamı: başlıktan "Hemen dene" bölümüne kadar
        const h = await s.evaluate(() => { const el = document.querySelector('.oyna-serit'); return el ? el.getBoundingClientRect().top + scrollY + 120 : 2400; });
        await s.setViewportSize({ width: 412, height: Math.min(4000, Math.round(h)) });
        await s.waitForTimeout(800);
        await s.screenshot({ path: `${CIKTI}/telefon-acilis-${ad}.png` });
        const boy = await s.evaluate(() => document.documentElement.scrollHeight);
        rapor.push(`${ad} telefon sayfa boyu: ${boy}px`);
      }
      rapor.push(`${e.ad} ${ad}: ${hatalar.length ? 'HATA ' + hatalar.join(' | ') : 'hatasız'}`);
      await ctx.close();
    }
    // Arama: pencereyi aç, yaz, sonuçları kaydet
    for (const [q, dosya] of [['köprü', 'arama-kopru'], ['haftanın', 'arama-hafta'], ['', 'arama-bos']]) {
      const ctx = await tar.newContext({ viewport: e.viewport, deviceScaleFactor: e.deviceScaleFactor, isMobile: !!e.isMobile, hasTouch: !!e.hasTouch, locale: 'tr-TR', colorScheme: 'light' });
      const s = await ctx.newPage();
      const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message));
      await s.goto(KOK, { waitUntil: 'load' });
      await s.waitForTimeout(1500);
      const dugme = e.isMobile ? '.mc-ara' : '.arama-sekme';
      await s.click(dugme);
      await s.waitForSelector('.me-arama[open] input');
      if (q) { await s.keyboard.type(q, { delay: 40 }); await s.waitForTimeout(700); }
      else await s.waitForTimeout(500);
      await s.screenshot({ path: `${CIKTI}/${e.ad}-${dosya}.png` });
      const ilk = await s.$$eval('.me-arama-liste a b', (x) => x.slice(0, 5).map((b) => b.textContent));
      rapor.push(`${e.ad} arama "${q}": ${ilk.join(' / ') || '(öneriler)'} ${hatalar.length ? 'HATA ' + hatalar.join(' | ') : ''}`);
      await ctx.close();
    }
  }
  // FPV penceresi: iki an (hareket) ve koyu tema
  for (const [renk, ek] of [['light', ''], ['dark', '-koyu']]) for (const e of ekranlar) {
    const ctx = await tar.newContext({ viewport: e.viewport, deviceScaleFactor: e.deviceScaleFactor, isMobile: !!e.isMobile, hasTouch: !!e.hasTouch, locale: 'tr-TR', colorScheme: renk });
    const s = await ctx.newPage(); const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message));
    await s.goto(KOK, { waitUntil: 'load' });
    await s.evaluate(() => { const c = document.getElementById('parkur'); if (c) c.scrollIntoView({ block: 'center' }); });
    for (const an of [2500, 2200]) { await s.waitForTimeout(an); const el = await s.$('#parkur'); if (el) await el.screenshot({ path: `${CIKTI}/fpv-${e.ad}${ek}-${an === 2500 ? 1 : 2}.png` }); }
    // kare hızı: 3 sn'de kaç kare çizildi
    const kare = await s.evaluate(() => new Promise((coz) => { let n = 0; const c = document.getElementById('parkur'), g = c.getContext('2d'), eski = g.clearRect.bind(g); g.clearRect = (...a) => { n++; return eski(...a); }; setTimeout(() => coz(n / 3), 3000); }));
    rapor.push(`fpv ${e.ad}${ek}: ${kare.toFixed(1)} kare/sn ${hatalar.length ? 'HATA ' + hatalar.join(' | ') : 'hatasız'}`);
    await ctx.close();
  }
  // İşlev denemeleri (masaüstü): kısayol, Türkçe harfsiz yazım, Enter ile gitme, Esc ile kapanma, bölüm bağlantısı
  {
    const ctx = await tar.newContext({ viewport: { width: 1280, height: 800 }, locale: 'tr-TR' });
    const s = await ctx.newPage();
    await s.goto(KOK, { waitUntil: 'load' }); await s.waitForTimeout(1200);
    await s.keyboard.press('/');
    const acik1 = await s.$('.me-arama[open]');
    await s.keyboard.type('sifre dairesi'); await s.waitForTimeout(500);
    const ilk = await s.$eval('.me-arama-liste a b', (b) => b.textContent);
    await s.keyboard.press('Escape'); await s.waitForTimeout(300);
    const kapali = !(await s.$('.me-arama[open]'));
    await s.keyboard.press('Control+k'); await s.keyboard.type('takvim'); await s.waitForTimeout(400);
    await s.keyboard.press('Enter'); await s.waitForTimeout(800);
    const hash = await s.evaluate(() => location.hash), kapali2 = !(await s.$('.me-arama[open]'));
    await s.keyboard.press('/'); await s.keyboard.type('satranc'); await s.waitForTimeout(400);
    await Promise.all([s.waitForNavigation(), s.keyboard.press('Enter')]);
    const yeni = s.url();
    rapor.push(`işlev: "/" açtı=${!!acik1}, "sifre dairesi" ilk=${ilk}, Esc kapattı=${kapali}, Ctrl+K+takvim+Enter → ${hash} kapandı=${kapali2}, satranc+Enter → ${yeni}`);
    await ctx.close();
  }
  await tar.close();
  fs.writeFileSync(`${CIKTI}/rapor.txt`, rapor.join('\n') + '\n');
  console.log(rapor.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
