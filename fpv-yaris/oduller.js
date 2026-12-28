/* =====================================================================
   FPV YARIŞ — ödüller, sorular ve puan (fpv-yaris/oduller.js)
   Çizim yok; yalnız kural. Yerler parkurlar.js'teki odulYerlestir'den gelir, görünüş odul-cizim.js'te.

   Uçuşta toplananlar: ışık, altın, elmas, hazine, kayan yıldız. Etkinlikler: soru halkası, süre bölümü,
   turbo halkası, mıknatıs. Hepsi isteğe bağlıdır: hiçbirini almadan da parkur biter.

   Puan = (kapılar + toplananlar + etkinlikler + süre + temiz uçuş) × kademe çarpanı + bitirme ödülü
   Dosya hem sayfada hem testlerde (testler/fpv-yaris) çalışır.
   ===================================================================== */
'use strict';

const PUAN = { kapi: 100, isik: 5, altin: 25, elmas: 150, hazine: 500, yildiz: 300, soru: 250, zaman: 400, temiz: 500, saniye: 20 };
const CARPAN = { yardimli: 1, yari: 2, tam: 3 };
const BITIS = { yardimli: 500, yari: 1500, tam: 4000 };                      // parkuru bitirene, çarpandan ayrı
const KUPA = { yardimli: 'Bronz madalya', yari: 'Gümüş kupa', tam: 'Altın kupa' };
const HAZINE = { matematik: 'Altın oran küresi', tarla: 'Altın başak', macera: 'Güneş taşı', fantastik: 'Gökkuşağı yumurtası', tunel: 'Kalp kristali', bilimkurgu: 'Yıldız çekirdeği', orman: 'Kehribar kozalak' };
const ZAMAN_HIZ = { yardimli: 10, yari: 10.5, tam: 7.5 };                    // süre bölümünde istenen ortalama hız (m/s)
const ZAMAN_AD = { matematik: 'Zil çalmak üzere', tarla: 'Yağmur geliyor', macera: 'Sel geliyor', fantastik: 'Fırtına yaklaşıyor', tunel: 'Göçük var', bilimkurgu: 'Kalkan kapanıyor', orman: 'Sis bastırıyor' };

/* ---------- Sorular ----------
   Her üretici { m: soru, d: doğru, y: yanlış } verir. r(): 0 ile 1 arası rastgele sayı. Zorluk kademeyle artar. */
const _US = '⁰¹²³⁴⁵⁶⁷⁸⁹', us = (n) => String(n).split('').map((c) => _US[c]).join(''), eksi = (n) => String(n).replace('-', '−');
const arasi = (r, a, b) => a + Math.floor(r() * (b - a + 1)), biri = (r, L) => L[Math.floor(r() * L.length)];
const sapma = (r, d, L) => { const u = L.filter((x) => x !== d && x > 0); return biri(r, u); };   // doğru yanıta yakın, artı ve ondan farklı bir sayı
const YUZDE_EK = { 5: "%5'i", 10: "%10'u", 20: "%20'si", 25: "%25'i", 50: "%50'si", 75: "%75'i" };
const ASAL = [29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], BILESIK = [39, 51, 57, 69, 77, 87, 91, 93];
const SORULAR = {
  yardimli: [
    (r) => { const a = arasi(r, 3, 9), b = arasi(r, 4, 9), d = a * b; return { m: `${a} × ${b}`, d, y: sapma(r, d, [d + a, d - a, d + b, d - b]) }; },
    (r) => { const a = arasi(r, 6, 9), b = arasi(r, 6, 9), d = a * b; return { m: `${a} × ${b}`, d, y: sapma(r, d, [d + a, d - a, d + 1, d - 2]) }; },
    (r) => { const a = arasi(r, 4, 12), d = a * a; return { m: `${a}²`, d, y: sapma(r, d, [2 * a, (a + 1) ** 2, (a - 1) ** 2]) }; },
    (r) => { const a = arasi(r, 24, 68), b = arasi(r, 13, 29), d = a + b; return { m: `${a} + ${b}`, d, y: sapma(r, d, [d + 10, d - 10, d + 1]) }; },
    (r) => { const d = arasi(r, 17, 48); return { m: `${2 * d} ÷ 2`, d, y: sapma(r, d, [d + 1, d - 1, d + 5]) }; },
    (r) => { const [m, d, y] = biri(r, [['Üçgenin iç açıları toplamı', '180°', '360°'], ['Dörtgenin iç açıları toplamı', '360°', '180°'], ['Dik açı', '90°', '180°'], ['Tam açı', '360°', '180°'], ['Küpün yüz sayısı', 6, 8], ['Altıgenin kenar sayısı', 6, 8]]); return { m, d, y }; },
  ],
  yari: [
    (r) => { const p = biri(r, [5, 10, 20, 25, 50, 75]), n = 20 * arasi(r, 2, 10), d = n * p / 100, q = biri(r, [5, 10, 20, 25, 50].filter((x) => x !== p)); return { m: `${n} sayısının ${YUZDE_EK[p]}`, d, y: n * q / 100 }; },
    (r) => { const d = arasi(r, 11, 20); return { m: `√${d * d}`, d, y: sapma(r, d, [d + 1, d - 1, d + 2]) }; },
    (r) => { const k = arasi(r, 5, 10), d = 2 ** k; return { m: `2${us(k)}`, d, y: sapma(r, d, [2 * d, d / 2, 2 * k]) }; },
    (r) => { const k = arasi(r, 3, 5), d = 3 ** k; return { m: `3${us(k)}`, d, y: sapma(r, d, [3 * k, d / 3, d + 18]) }; },
    (r) => ({ m: 'Hangisi asal sayı', d: biri(r, ASAL), y: biri(r, BILESIK) }),
    (r) => { const a = arasi(r, 3, 9), b = arasi(r, 3, 9); return r() < .5 ? { m: `(−${a}) · (−${b})`, d: a * b, y: eksi(-a * b) } : { m: `(−${a}) · ${b}`, d: eksi(-a * b), y: a * b }; },
    (r) => { const a = arasi(r, 8, 15), b = arasi(r, 2, 7); return { m: `−${a} + ${b}`, d: eksi(b - a), y: eksi(-a - b) }; },
    (r) => { const [m, d, y] = biri(r, [['Düzgün beşgenin bir iç açısı', '108°', '120°'], ['Düzgün altıgenin bir iç açısı', '120°', '108°'], ['Düzgün sekizgenin bir iç açısı', '135°', '120°'], ['1/2 + 1/3', '5/6', '2/5'], ['1/2 + 1/4', '3/4', '2/6'], ['2/3 + 1/6', '5/6', '3/9'], ['3/4 − 1/2', '1/4', '2/2']]); return { m, d, y }; },
  ],
  tam: [
    (r) => { const [m, d, y] = biri(r, [['sin 30°', '1/2', '√3/2'], ['cos 60°', '1/2', '√3/2'], ['sin 60°', '√3/2', '1/2'], ['cos 30°', '√3/2', '1/2'], ['tan 45°', '1', '√3'], ['sin 90°', '1', '0'], ['cos 90°', '0', '1'], ['cos 180°', '−1', '0'], ['sin 45°', '√2/2', '1/2']]); return { m, d, y }; },
    (r) => { const d = arasi(r, 3, 10); return { m: `log₂ ${2 ** d}`, d, y: sapma(r, d, [d + 1, d - 1]) }; },
    (r) => { const [a, b, d] = biri(r, [[6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [20, 21, 29]]); return { m: `Dik kenarlar ${a} ve ${b}: hipotenüs`, d, y: sapma(r, d, [d + 1, d - 1, d + 2]) }; },
    (r) => { const n = arasi(r, 10, 20), d = n * (n + 1) / 2; return { m: `1 + 2 + … + ${n}`, d, y: sapma(r, d, [n * (n - 1) / 2, d + n + 1]) }; },
    (r) => { const n = arasi(r, 4, 6), d = [24, 120, 720][n - 4]; return { m: `${n}!`, d, y: sapma(r, d, [d / 2, d / n * 2, n * n]) }; },
    (r) => { const a = arasi(r, 13, 25), d = a * a; return { m: `${a}²`, d, y: sapma(r, d, [d + 10, d - 10, (a + 1) ** 2]) }; },
    (r) => { const d = arasi(r, 3, 10); return { m: `∛${d ** 3}`, d, y: sapma(r, d, [d + 1, d - 1, d + 2]) }; },
    (r) => { const n = arasi(r, 5, 9), d = n * (n - 1) / 2; return { m: `C(${n}, 2)`, d, y: sapma(r, d, [2 * d, d + n]) }; },
  ],
};
function soruUret(kademe, r) { const q = biri(r, SORULAR[kademe])(r), sol = r() < .5; return { m: q.m, d: String(q.d), y: String(q.y), dogru: sol ? 0 : 1, yanit: sol ? [String(q.d), String(q.y)] : [String(q.y), String(q.d)] }; }

/* ---------- Uçuş boyunca ---------- */
function odulKur(u, r = Math.random) {
  const P = u.P, tam = u.ayar.kademe === 'tam', bos = [], n = P.kapilar.length - 1, dolu = (i) => P.sorular.some((q) => q.i === i || q.i === i + 1) || (i >= P.zaman.bas - 1 && i < P.zaman.son);
  for (let i = 1; i < n - 1; i++) if (!dolu(i)) bos.push(i);
  // kayan yıldız iki kez, birbirinden uzak iki aralıkta gelir; hangileri olduğu her uçuşta değişir
  const y1 = bos.length ? biri(r, bos) : -1, uzak = bos.filter((i) => Math.abs(i - y1) > 2), y2 = uzak.length ? biri(r, uzak) : -1;
  const soru = P.sorular.map((q) => Object.assign(soruUret(u.ayar.kademe, r), { yer: q, durum: 0 })); if (soru.length > 1 && soru[1].m === soru[0].m) Object.assign(soru[1], soruUret(u.ayar.kademe, r));
  u.od = { say: { isik: 0, altin: 0, elmas: 0, hazine: 0, yildiz: 0, soru: 0, soruY: 0, zaman: 0, turbo: 0 }, var: { altin: P.oduller.filter((q) => q.tur === 'altin').length, elmas: P.oduller.filter((q) => q.tur === 'elmas').length, soru: soru.length },
    alindi: P.oduller.map((q) => tam && q.tur === 'turbo'), on: u.poz.clone(), miknatis: 0, seri: 0, seriT: -9, soru, yildizlar: [y1, y2].filter((i) => i >= 0), yildiz: null, sure: null, r };
  return u.od;
}

function parcaUzak2(a, b, p) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz, t = L > 1e-9 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / L)) : 0; return (a.x + dx * t - p.x) ** 2 + (a.y + dy * t - p.y) ** 2 + (a.z + dz * t - p.z) ** 2; }
const TUTMA = { altin: 1.5, elmas: 1.5, hazine: 1.7, miknatis: 1.7, turbo: 1.8 };   // alma uzaklığı (m); Yardımlı'da biraz daha geniş
function odulAdim(u, dt) {
  const o = u.od, P = u.P, k = u.ayar.kademe; if (!o) return; const a = o.on, b = u.poz;
  if (u.geriSar > 0 || u.kirik || u.sayac > 0 || a.distanceToSquared(b) > 200) { a.copy(b); return; }
  const ver = (tur, ek) => { if (o.say[tur] !== undefined) o.say[tur]++; if (u.zaman - o.seriT < 1.8) o.seri++; else o.seri = 0; o.seriT = u.zaman; u.olay('odul', Object.assign({ tur, puan: PUAN[tur] || 0, seri: o.seri }, ek)); };
  if (o.miknatis > 0) o.miknatis -= dt;
  const pay = k === 'yardimli' ? .35 : 0;
  P.oduller.forEach((q, i) => {
    if (o.alindi[i] || Math.abs(q.s - u.s) > 12) return; const cek = q.tur === 'altin' && o.miknatis > 0, R = cek ? 6 : TUTMA[q.tur] + pay; if (parcaUzak2(a, b, q.p) > R * R) return;
    o.alindi[i] = true; if (q.tur === 'turbo') { u.turbo = 2.2; } else if (q.tur === 'miknatis') o.miknatis = 9; ver(q.tur, { i, p: q.p });
  });
  // sorular: iki kapı önceden görünür; hangi halkanın içinden geçildiğine bakılır
  for (const s of o.soru) {
    const q = s.yer; if (s.durum === 0 && u.sira >= q.i - 1 && u.basladi) { s.durum = 1; u.olay('soru', s); } if (s.durum !== 1) continue;
    const g = (p) => (p.x - (q.halka[0].x + q.halka[1].x) / 2) * q.n.x + (p.z - (q.halka[0].z + q.halka[1].z) / 2) * q.n.z, z0 = g(a), z1 = g(b);
    if (z0 < 0 && z1 >= 0 && Math.abs(q.s - u.s) < 9) { const j = [0, 1].find((i) => q.halka[i].distanceToSquared(b) < (q.r + .5 + pay) ** 2); s.durum = 2; s.secilen = j; if (j === undefined) u.olay('sorukacti', s); else if (j === s.dogru) ver('soru', { p: q.halka[j], s }); else { o.say.soruY++; u.olay('yanlis', s); } }
    else if (u.sira > q.i + 1) { s.durum = 2; u.olay('sorukacti', s); }
  }
  // süre bölümü: yol / süre → en az şu ortalama hız
  const Z = P.zaman; if (!o.sure && u.sira === Z.bas + 1) { const T = Z.yol / ZAMAN_HIZ[k]; o.sure = { kalan: T, T, durum: 1 }; u.olay('zaman', o.sure); }
  if (o.sure && o.sure.durum === 1) { o.sure.kalan -= dt; if (u.sira > Z.son) { o.sure.durum = 2; ver('zaman', { kalan: o.sure.kalan }); } else if (o.sure.kalan <= 0) { o.sure.durum = 3; u.olay('zamanbitti'); } }
  // kayan yıldız: önünde, yol boyunca kaçar
  if (!o.yildiz && o.yildizlar.length && !u.bitti) { const i = o.yildizlar.findIndex((q) => q + 1 === u.sira); if (i >= 0) { o.yildizlar.splice(i, 1); o.yildiz = { s: u.s + 15, t: 0, v: 9, p: P.nokta(u.s + 15, u.poz.clone()) }; u.olay('yildizgeldi'); } }
  if (o.yildiz) {
    const y = o.yildiz, v = u.hiz.length(); y.t += dt; y.v += (Math.max(4.5, Math.min(12, v * .72)) - y.v) * Math.min(1, dt * 2); y.s += y.v * dt;
    P.nokta(y.s, y.p); const c = P.yon(y.s), yan = 1.1 * Math.sin(y.t * 1.9) * Math.min(1, y.t); y.p.x += Math.cos(c) * yan; y.p.z -= Math.sin(c) * yan; y.p.y += .35 * Math.sin(y.t * 3.1);
    const R = 1.9 + pay; if (parcaUzak2(a, b, y.p) < R * R) { ver('yildiz', { p: y.p.clone() }); o.yildiz = null; } else if (y.t > 9 || y.s > P.uzunluk - 4) { o.yildiz = null; u.olay('yildizgitti'); }
  }
  a.copy(b);
}

/* ---------- Puan ---------- */
function puanHesapla(u) {
  const o = u.od, k = u.ayar.kademe, s = o.say, L = [], ek = (ad, n, p) => { if (n > 0) L.push({ ad, n, p, t: n * p }); };
  // gözlükteki sayaç yalnız aradaki kapıları gösterir (11/11); puanda başlangıç ve bitiş kapısı da sayılır, satır bunu söyler
  ek(u.bitti ? 'Kapı (başlangıç ve bitiş dahil)' : 'Kapı (başlangıç dahil)', u.sira, PUAN.kapi); ek('Işık', s.isik, PUAN.isik); ek('Altın', s.altin, PUAN.altin); ek('Elmas', s.elmas, PUAN.elmas); ek('Hazine', s.hazine, PUAN.hazine); ek('Kayan yıldız', s.yildiz, PUAN.yildiz); ek('Doğru yanıt', s.soru, PUAN.soru); ek('Süre bölümü', s.zaman, PUAN.zaman);
  if (u.bitti) { ek('Hedeften erken (s)', Math.max(0, Math.round(hedefSure(u.P, k) - u.sure)), PUAN.saniye); if (u.kacanSay + u.donusSay === 0) ek('Temiz uçuş', 1, PUAN.temiz); }
  const ara = L.reduce((a, q) => a + q.t, 0), carpan = CARPAN[k], bitis = u.bitti ? BITIS[k] : 0; return { satir: L, ara, carpan, bitis, toplam: ara * carpan + bitis };
}

if (typeof module !== 'undefined') module.exports = { PUAN, CARPAN, BITIS, KUPA, HAZINE, SORULAR, soruUret, odulKur, odulAdim, puanHesapla, ZAMAN_HIZ, ZAMAN_AD };
