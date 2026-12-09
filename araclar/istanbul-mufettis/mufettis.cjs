#!/usr/bin/env node
/* İstanbul maketi müfettişi
   Kullanım (depo kökünde bir sunucu açıkken):  node araclar/istanbul-mufettis/mufettis.cjs [--url http://localhost:8765] [--cikti klasor] [--kalite tam|hafif] [--res 1]
   Çıktı: rapor.json, rapor.md, harita.png (bulgular işaretli), bolge-*.png (bölge yakın görünümleri) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const URL0 = arg('url', 'http://localhost:8765'), CIKTI = arg('cikti', 'mufettis-cikti'), KAL = arg('kalite', 'tam'), RES = +arg('res', 1);
const RENK = { kesik_yol: '#ff2d2d', ters_yon: '#ff9f1a', kopuk_ada: '#ffe600', denizde_arac: '#00e5ff', havada_arac: '#b06bff', gomulu_arac: '#7d4cff', binadan_gecen_yol: '#ff4fd8', kopru: '#ffffff', gemi_karada: '#1e90ff', carpisma_boslugu: '#ff0000', gorunmez_engel: '#00ff66', zemin_boslugu: '#000000' };
const AD = { kesik_yol: 'Kesik yol (araç U dönüşü)', ters_yon: 'Ters yönde araç (tek yönlü şerit)', kopuk_ada: 'Ağdan kopuk yol adası', denizde_arac: 'Denizde araç şeridi', havada_arac: 'Havada süzülen araç', gomulu_arac: 'Yere gömülü araç', binadan_gecen_yol: 'Binanın içinden geçen yol', kopru: 'Köprü bağlantı sorunu', gemi_karada: 'Karaya/kıyıya değen gemi', carpisma_boslugu: 'Çarpışma boşluğu (dron yapının içine girer)', gorunmez_engel: 'Görünmez engel', zemin_boslugu: 'Zemin boşluğu (boşluk görünüyor)' };
(async () => {
  fs.mkdirSync(CIKTI, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 480 } });
  const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    let A;
    Object.defineProperty(window, 'IST_AGAC', { configurable: true, get: () => A, set: (v) => {
      A = v; const k = v.kur;
      v.kur = function (I, sahne, ...r) { const once = new Set(sahne.children); const s = k.call(this, I, sahne, ...r); for (const c of sahne.children) if (!once.has(c)) c.traverse((o) => (o.userData.agac = true)); return s; };
    } });
  });
  const t0 = Date.now();
  await p.goto(`${URL0}/dron-ucus/?harita=istanbul&kalite=${KAL}`, { waitUntil: 'load', timeout: 300000 });
  await p.waitForFunction(() => window.ISTANBUL && window.IST_TRAFIK && IST_TRAFIK.aracSayisi && ISTANBUL.sinir, null, { timeout: 300000 });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });   // sahneyi dondur: kareleri biz süreceğiz
  await p.waitForTimeout(500);
  await p.addScriptTag({ path: path.join(__dirname, 'sayfa.js') });
  console.log('yüklendi', ((Date.now() - t0) / 1000).toFixed(1), 'sn');
  const bilgi = await p.evaluate(() => ({ sinir: ISTANBUL.sinir, kademe: ISTANBUL.KADEME, bina: ISTANBUL.EVLER.length, kutu: KUTULAR.length, yol: ISTANBUL.YOLLAR.length, arac: IST_TRAFIK.aracSayisi, tekne: window.IST_DENIZ ? IST_DENIZ.TEKNE.length : 0 }));
  console.log(bilgi);
  const yol = await p.evaluate(() => MUFETTIS.yollar());
  console.log('yol', yol.istat);
  const gemi = await p.evaluate(() => MUFETTIS.gemiler());
  console.log('gemi', gemi.istat);
  // yüzey taraması
  const S = bilgi.sinir, BOY = 256, PX = Math.round(BOY / RES), yuzey = [];
  const kx = Math.ceil((S.x1 - S.x0) / BOY), kz = Math.ceil((S.z1 - S.z0) / BOY);
  let n = 0;
  for (let j = 0; j < kz; j++) for (let i = 0; i < kx; i++) {
    const cx = S.x0 + (i + 0.5) * BOY, cz = S.z0 + (j + 0.5) * BOY;
    const r = await p.evaluate(([cx, cz, B, P]) => MUFETTIS.yuzeyKare(cx, cz, B, P), [cx, cz, BOY, PX]);
    yuzey.push(...r); n++;
    if (n % 10 === 0) console.log(`yüzey ${n}/${kx * kz}  bulgu ${yuzey.length}`);
  }
  const tum = [...yol.bul, ...gemi.bul, ...yuzey];
  for (const f of tum) { f.bolge = await p.evaluate(([x, z]) => MUFETTIS.bolge(x, z), [f.x, f.z]); const ll = await p.evaluate(([x, z]) => ISTANBUL.LL(x, z), [f.x, f.z]); f.enlem = +ll[0].toFixed(5); f.boylam = +ll[1].toFixed(5); }
  // önem puanı: çocuğun fark etme olasılığı
  const AGIR = { carpisma_boslugu: 3, zemin_boslugu: 3, kesik_yol: 2, binadan_gecen_yol: 2, denizde_arac: 3, havada_arac: 2, gomulu_arac: 1, gorunmez_engel: 2, ters_yon: 1, kopuk_ada: 1, kopru: 3, gemi_karada: 2 };
  for (const f of tum) f.onem = AGIR[f.tur] * (f.alan ? Math.min(3, 1 + Math.log10(f.alan)) : 1);
  // harita görüntüsü (2 m/piksel)
  const HR = 2, HB = 512, HP = HB / HR, W = kx * HP / 2, H = kz * HP / 2;
  const tuval = await p.evaluate(([W, H]) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.id = 'mufTuval'; document.body.appendChild(c); return true; }, [Math.ceil((S.x1 - S.x0) / HR), Math.ceil((S.z1 - S.z0) / HR)]);
  for (let j = 0; j * HB < S.z1 - S.z0; j++) for (let i = 0; i * HB < S.x1 - S.x0; i++) {
    const cx = S.x0 + (i + 0.5) * HB, cz = S.z0 + (j + 0.5) * HB;
    await p.evaluate(([cx, cz, B, P, i, j]) => { const d = MUFETTIS.renkKare(cx, cz, B, P); const c = document.getElementById('mufTuval').getContext('2d'); c.putImageData(new ImageData(new Uint8ClampedArray(d), P, P), i * P, j * P); }, [cx, cz, HB, HP, i, j]);
  }
  const ciz = async (dosya, x0, z0, x1, z1, olcek, etiket) => {
    const url = await p.evaluate(([S, HR, x0, z0, x1, z1, olcek, bul, RENK, etiket]) => {
      const kay = document.getElementById('mufTuval'), w = Math.round((x1 - x0) / HR * olcek), h = Math.round((z1 - z0) / HR * olcek);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.imageSmoothingEnabled = true; g.drawImage(kay, (x0 - S.x0) / HR, (z0 - S.z0) / HR, (x1 - x0) / HR, (z1 - z0) / HR, 0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, h);
      const px = (x) => (x - x0) / HR * olcek, pz = (z) => (z - z0) / HR * olcek;
      bul.forEach((f, i) => {
        if (f.x < x0 || f.x > x1 || f.z < z0 || f.z > z1) return;
        const r = Math.max(4, Math.min(14, 3 + Math.sqrt(f.alan || 10) * 0.5 * olcek));
        g.beginPath(); g.arc(px(f.x), pz(f.z), r, 0, 7); g.lineWidth = 2.5; g.strokeStyle = RENK[f.tur]; g.stroke(); g.lineWidth = 1; g.strokeStyle = '#000'; g.stroke();
        if (etiket && f.no) { g.font = 'bold 12px sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeText(f.no, px(f.x) + r + 2, pz(f.z) + 4); g.fillText(f.no, px(f.x) + r + 2, pz(f.z) + 4); }
      });
      return c.toDataURL('image/png');
    }, [S, HR, x0, z0, x1, z1, olcek, tum, RENK, etiket]);
    fs.writeFileSync(path.join(CIKTI, dosya), Buffer.from(url.split(',')[1], 'base64'));
  };
  // bölgelere göre sırala, numaralandır
  const BA = await p.evaluate(() => MUFETTIS.BOLGE_ADLARI);
  const grup = {}; for (const a of BA) grup[a] = [];
  for (const f of tum) (grup[f.bolge] = grup[f.bolge] || []).push(f);
  for (const a of Object.keys(grup)) { grup[a].sort((u, v) => v.onem - u.onem); grup[a].forEach((f, i) => (f.no = `${BA.indexOf(a) + 1}.${i + 1}`)); }
  await ciz('harita.png', S.x0, S.z0, S.x1, S.z1, 1, false);
  for (const a of BA) {
    const L = grup[a]; if (!L.length) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const f of L) { x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); }
    x0 = Math.max(S.x0, x0 - 40); z0 = Math.max(S.z0, z0 - 40); x1 = Math.min(S.x1, x1 + 40); z1 = Math.min(S.z1, z1 + 40);
    const olcek = Math.min(2, 1400 / Math.max((x1 - x0) / HR, (z1 - z0) / HR));
    await ciz(`bolge-${BA.indexOf(a) + 1}.png`, x0, z0, x1, z1, olcek, true);
  }
  const ozet = {}; for (const a of BA) { ozet[a] = {}; for (const f of grup[a]) ozet[a][f.tur] = (ozet[a][f.tur] || 0) + 1; }
  fs.writeFileSync(path.join(CIKTI, 'rapor.json'), JSON.stringify({ tarih: new Date().toISOString(), bilgi, yolIstat: yol.istat, gemiIstat: gemi.istat, ozet, bulgular: tum, sayfaHatalari: hatalar }, null, 1));
  // markdown
  let md = `# İstanbul maketi müfettiş raporu\n\n${new Date().toISOString().slice(0, 16)} · kademe ${bilgi.kademe} · ${bilgi.bina} bina kutusu, ${bilgi.yol} şerit, ${bilgi.arac} araç, ${bilgi.tekne} tekne\n\n`;
  md += `## Özet\n\n| Bölge | ${Object.keys(AD).map((k) => AD[k].split(' (')[0]).join(' | ')} | Toplam |\n|---|${Object.keys(AD).map(() => '---:').join('|')}|---:|\n`;
  for (const a of BA) md += `| ${a} | ${Object.keys(AD).map((k) => ozet[a][k] || '').join(' | ')} | ${grup[a].length} |\n`;
  md += `\nYol ağı: ${yol.istat.serit} şerit, ${yol.istat.toplamKm} km (gerçek uzunluk). Devamı olan uç ${yol.istat.devamli}, kesik uç ${yol.istat.kesik}, bölge sınırında biten ${yol.istat.sinirda}, karşı şeridi olmayan ${yol.istat.tekYonTers}, 40 m'den kısa şerit ${yol.istat.kisaSerit}.\n\n> ${yol.istat.not}\n\nKöprüler: ${yol.istat.kopruler.map((k) => `${k.id}: ${k.serit} şerit (${k.ileri}/${k.geri}), karaya bağlı ${k.karaBagli}`).join(' · ')}\n\nGemiler: ${gemi.istat.tekne} tekne, ${gemi.istat.ornek} örnek konumda ${gemi.istat.karada} kez karada, ${gemi.istat.sigir} kez kıyıya sürtünüyor.\n\n`;
  for (const a of BA) {
    if (!grup[a].length) continue;
    md += `## ${BA.indexOf(a) + 1}. ${a} (${grup[a].length})\n\n![${a}](bolge-${BA.indexOf(a) + 1}.png)\n\n| No | Tür | Açıklama | Konum |\n|---|---|---|---|\n`;
    for (const f of grup[a].slice(0, 60)) md += `| ${f.no} | ${AD[f.tur]} | ${f.aciklama || `${f.alan} m², ${f.en}×${f.boy} m, ${f.fark} m fark`} | ${f.enlem}, ${f.boylam} (x ${Math.round(f.x)}, z ${Math.round(f.z)}) |\n`;
    if (grup[a].length > 60) md += `\n…ve ${grup[a].length - 60} bulgu daha (rapor.json).\n`;
    md += '\n';
  }
  md += `## Renkler\n\n${Object.keys(AD).map((k) => `- ${RENK[k]}: ${AD[k]}`).join('\n')}\n`;
  fs.writeFileSync(path.join(CIKTI, 'rapor.md'), md);
  console.log('bitti', ((Date.now() - t0) / 1000).toFixed(0), 'sn; bulgu', tum.length, 'sayfa hatası', hatalar.length);
  await b.close();
})();
