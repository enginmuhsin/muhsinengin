/* Kalıp denetim betiği · node kalip_dene.js TM02.js [TM03.js ...]
   Aynı klasörde cekirdek.js ve ../data/curriculum.json (ya da ./curriculum.json) bulunmalı.
   Her kazanım ve kademe için 300 soru üretir; kuralları kodla denetler; paket talebini dener.
   Çıkış kodu 0 = geçti. */
'use strict';
const fs = require('fs'), path = require('path');
const dir = __dirname;
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(dir, 'cekirdek.js'), 'utf8'));
const dosyalar = process.argv.slice(2);
if (!dosyalar.length) { console.log('Kullanım: node kalip_dene.js TM02.js [TM03.js ...]'); process.exit(2); }
if (fs.existsSync(path.join(dir, 'dersnotu.js'))) eval(fs.readFileSync(path.join(dir, 'dersnotu.js'), 'utf8'));
for (const f of dosyalar) eval(fs.readFileSync(path.resolve(f), 'utf8'));
const U = globalThis.Uretec;
const curYol = [path.join(dir, '..', 'data', 'curriculum.json'), path.join(dir, 'curriculum.json')].find(p => fs.existsSync(p));
const cur = curYol ? JSON.parse(fs.readFileSync(curYol, 'utf8')) : null;
let hata = 0; const uyar = [];
const H = m => { hata++; console.log('  HATA  ' + m); };
const W = m => { uyar.push(m); console.log('  uyarı ' + m); };
const konular = [...new Set(Object.keys(U.KALIPLAR).map(k => k.split('.')[0]))].filter(t => !['TM01', 'TM05'].includes(t) || dosyalar.some(f => f.includes(t)));

for (const tid of konular) {
  console.log('\n## ' + tid);
  const T = cur && cur.topics.find(t => t.id === tid);
  if (T) {
    for (const k of T.k) for (const d of [1, 2, 3]) if (!(U.KALIPLAR[k.id] && U.KALIPLAR[k.id][d])) H(`${k.id} kademe ${d} için kalıp yok`);
    if (!(globalThis.DersNotu && T.k.every(k => DersNotu[k.id]))) H('Ders notu eksik: ' + T.k.filter(k => !(globalThis.DersNotu && DersNotu[k.id])).map(k => k.id).join(', '));
  }
  for (const k of Object.keys(U.KALIPLAR).filter(x => x.startsWith(tid + '.')).sort()) {
    for (const d of Object.keys(U.KALIPLAR[k]).map(Number)) {
      let ok = 0, mis = 0; const harf = { A: 0, B: 0, C: 0, D: 0, E: 0 }; const imza = new Set();
      for (let i = 0; i < 300; i++) {
        const q = U.uret(k, d, 'dene' + i, new Set());
        if (!q) continue; ok++; harf[q.ans]++; mis += Object.keys(q.dist).length;
        imza.add((q.sig || []).join('|'));
        const metin = q.stem + q.opts.join('') + q.sol;
        if (/NaN|undefined|Infinity|\[object/.test(metin)) { H(`${k} d${d}: bozuk metin: ${metin.slice(0, 120)}`); break; }
        if (new Set(q.opts).size !== 5) { H(`${k} d${d}: aynı şık iki kez`); break; }
        if (!q.sig || !q.sig.length) { H(`${k} d${d}: sig (imza) yok`); break; }
        if (/benzet|gibidir|tıpkı/i.test(q.stem + q.sol)) { H(`${k} d${d}: benzetme kullanılmış`); break; }
        if (/\d'(dir|in|nin|de|den|i)\b/.test(q.stem.replace(/\\\(.*?\\\)/g, '')) && !/ek\./.test(fn_kaynak(k, d))) W(`${k} d${d}: sayıya sabit ek eklenmiş olabilir, Uretec.ek kullanın: ${q.stem.slice(0, 80)}`);
      }
      const yuz = x => Math.round(100 * x / Math.max(ok, 1));
      console.log(`  ${k} d${d}: ${ok}/300 · farklı imza ${imza.size} · harf ${Object.values(harf).map(yuz).join('/')}% · ort. yanılgı çeldiricisi ${(mis / Math.max(ok, 1)).toFixed(2)}`);
      if (ok < 290) H(`${k} d${d}: üretim başarısı düşük (${ok}/300)`);
      if (imza.size < 40) H(`${k} d${d}: farklı soru sayısı az (${imza.size}); paket başına 20+ soru gerekir, sayı aralığını genişletin`);
      if (mis / Math.max(ok, 1) < 2.5) W(`${k} d${d}: yanılgıya dayalı çeldirici ortalaması 2,5'in altında`);
      if (Object.values(harf).some(x => yuz(x) > 40)) W(`${k} d${d}: doğru cevap tek harfte yığılıyor`);
      // paket talebi: aynı yasak kümesiyle 22 soru (Gelişiyor/Eksik paketinin üst sınırı)
      const yasak = new Set(); let p = 0;
      for (let j = 0; j < 22; j++) if (U.uret(k, d, 'paket|' + j, yasak)) p++;
      if (p < 22) H(`${k} d${d}: tek pakette 22 farklı soru üretilemedi (${p})`);
    }
  }
}
function fn_kaynak(k, d) { return String((U.KALIPLAR[k][d] || []).join('\n')); }
console.log(`\nSONUÇ: ${hata} hata, ${uyar.length} uyarı`);
process.exit(hata ? 1 : 0);
