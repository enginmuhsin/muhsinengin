const fs = require('fs'); const { chromium } = require('playwright');
const noktalar = JSON.parse(process.argv[2]), cik = process.argv[3] || '/tmp/bak';
(async () => {
  fs.mkdirSync(cik, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 520 } });
  await p.goto((process.env.MUF_URL || 'http://localhost:8765') + '/dron-ucus/?harita=istanbul&kalite=tam', { waitUntil: 'load', timeout: 300000 });
  await p.waitForFunction(() => window.ISTANBUL && window.IST_TRAFIK && IST_TRAFIK.aracSayisi && ISTANBUL.sinir, null, { timeout: 300000 });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.contains(document.querySelector('canvas'))) e.style.display = 'none'; }); });
  await p.addScriptTag({ path: require('path').join(__dirname, 'sayfa.js') });
  for (const [ad, x, z, y, uz, aci] of noktalar) {
    const yy = y != null ? y : await p.evaluate(([x, z]) => MUFETTIS.carpYuk(x, z).h, [x, z]);
    const u = await p.evaluate(([x, z, y, uz, aci]) => MUFETTIS.foto(x, z, y, uz, aci), [x, z, yy, uz || 22, aci || 0.6]);
    fs.writeFileSync(`${cik}/${ad}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  }
  await b.close();
})();
