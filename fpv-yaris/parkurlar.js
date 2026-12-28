/* =====================================================================
   FPV YARIŞ — parkurlar (fpv-yaris/parkurlar.js)
   Yalnız geometri: yol eğrisi, kapıların yeri ve biçimi, çarpılabilen cisimler. Görünüş dunyalar.js'te.

   İki tür yol var:
     - "formul" : ilk günden beri olan iki parkur (tarla, orman). Eğri, kapılar ve ağaçlar aynen korunur;
                  eski rekorlar bu yüzden geçerlidir.
     - "parca"  : yol, art arda parçalardan örülür: [uzunluk (m), dönüş (°, + sola), tırmanış (m), 'sabit'?].
                  Dönüş her parçada yumuşak başlar ve yumuşak biter: eğrilik κ(s) = (τ/L)·(1 − cos(2πs/L)),
                  yani en dar yerde yarıçap R = L / (2τ). 'sabit' yazılan parça (sarmal) sabit yarıçaplıdır: R = L / τ.
     - "sinus"  : matematik parkuru; yol gerçekten bir sinüs eğrisidir: x = A·sin θ, θ = 360°·d/λ.

   Her parkur şunları verir: nokta(s), kapilar[], engeller[], koridor (tünel ya da kanyon), isiklar[].
   Dosya hem sayfada hem testlerde (testler/fpv-yaris) çalışır; THREE'ye yalnız Vector3 için gerek duyar.
   ===================================================================== */
'use strict';

const KAPI_W = 2.6, KAPI_H = 1.9, CUBUK = 0.14;      // eski dikdörtgen kapı (m)
const HALKA_KENAR = 32;                              // çember kapı: çarpışmada 32 kenarlı çokgen

const PARKURLAR = {
  matematik: {
    ad: 'Sinüs Ovası', tur: 'Matematik', zorluk: 1, tema: 'matematik', yol: 'sinus', A: 16, dalga: 150, periyot: 2,
    kisa: 'Yolun kendisi bir sinüs eğrisi. Kapılar üçgenden çembere düzgün çokgenler.',
    // kapılar her 60°'de bir: 0°, 60°, 120° … 720° (13 kapı)
    sekiller: [0, 3, 4, 5, 6, 8, 0, 3, 4, 5, 6, 8, 0], ri: 1.95,
  },
  tarla: {
    ad: 'Tarla koşusu', tur: 'Klasik', zorluk: 1, tema: 'tarla', yol: 'formul',
    kisa: '12 kapı, yumuşak virajlar. Rehberdeki gözlük görüntüsünün parkuru.', kapi: 12, ara: 34, A: [3.4, 0.042, 1.6, 0.105, 1.3], Y: [2.1, 0.9, 0.055, 2], agacUzak: 9,
  },
  macera: {
    ad: 'Kayıp Kanyon', tur: 'Macera', zorluk: 2, tema: 'macera', yol: 'parca', y0: 3,
    kisa: 'Kızıl kayaların arasında ırmak boyunca uç; taş kemerlerden, asma köprülerin altından geç, tapınağı bul.',
    parcalar: [[34, 0, 0], [46, 48, .8], [48, -72, 1.8], [30, 0, -1.4], [52, 78, 1.4], [48, -80, -1], [38, 26, 1.8], [52, 66, .4], [48, -56, -2], [44, 0, .4]],
    kapi: 13, ilk: 16, sekiller: ['kemer'], ri: 1.95,
    koridor: { tur: 'kanyon', gen: 7.2, tepe: 17 },
  },
  fantastik: {
    ad: 'Yüzen Adalar', tur: 'Fantastik', zorluk: 2, tema: 'fantastik', yol: 'parca', y0: 7,
    kisa: 'Bulutların üstünde dev ağacın çevresinde sarmal çiz, ışıklı halkalardan geçerek zirveye tırman, sonra süzül.',
    parcalar: [[34, 0, .5], [44, 42, 3], [30, 0, 1.5], [160, -400, 21, 'sabit'], [46, 34, -3], [54, -58, -8], [54, 66, -7], [46, -20, -2.5], [34, 0, 0]],
    kapi: 16, ilk: 16, sekiller: [0], ri: 1.95,
  },
  tunel: {
    ad: 'Kristal Tünel', tur: 'Tünel', zorluk: 3, tema: 'tunel', yol: 'parca', y0: 5.4,
    kisa: 'Eski bir madenden gir, parlayan kristallerin arasından kıvrıl, dağın öbür yanından gün ışığına çık.',
    parcalar: [[34, 0, 0], [44, 56, -.3], [44, -78, 3], [36, 36, -2.4], [48, 88, 2.2], [46, -90, -1.6], [40, 40, 2.6], [48, -76, -2.4], [44, 58, 1.2], [44, 0, 0]],
    kapi: 15, ilk: 15, sekiller: [8, 6], ri: 1.85,
    koridor: { tur: 'tunel', r: 4.1, bas: 26, son: 26 },
  },
  bilimkurgu: {
    ad: 'Neon Yörünge', tur: 'Bilimkurgu', zorluk: 4, tema: 'bilimkurgu', yol: 'parca', y0: 8,
    kisa: 'Halkalı bir gezegenin önünde, ışıklı kulelerin arasında: saç tokası viraj, burgu dalış, dar altıgenler.',
    parcalar: [[32, 0, 1], [40, 72, 4], [40, -88, -2], [34, 0, 2], [54, 168, 1], [40, -58, 6], [130, -460, -14, 'sabit'], [36, 44, 1], [46, -112, 3], [44, 84, -4], [40, 0, .5]],
    kapi: 18, ilk: 15, sekiller: [6], ri: 1.45,
  },
  orman: {
    ad: 'Orman slalomu', tur: 'Klasik', zorluk: 4, tema: 'orman', yol: 'formul',
    kisa: '14 kapı, sert virajlar, ağaçlar parkura yakın, kapı yükseklikleri değişir.', kapi: 14, ara: 24, A: [7, 0.07, 2.6, 0.16, 0.4], Y: [2.4, 1.5, 0.11, 0.7], agacUzak: 4.2,
  },
};
const PARKUR_SIRA = Object.keys(PARKURLAR);           // menüdeki sıra: kolaydan zora

/* ---------- Kapı biçimleri: kapının kendi düzleminde (x yana, y yukarı) kapalı çokgen ---------- */
// ri: içe çizilen (iç teğet) çemberin yarıçapı. Hepsinde aynıdır; üçgen de çember de aynı boydaki dronu geçirir.
function cokgenKose(N, ri) {
  const n = N || HALKA_KENAR, R = ri / Math.cos(Math.PI / n), bas = N === 4 ? Math.PI / 4 : Math.PI / 2, k = [];
  const kay = N === 6 || N === 8 ? Math.PI / n : 0;    // altıgen ve sekizgenin üst kenarı düz dursun
  for (let i = 0; i < n; i++) { const a = bas + kay + i / n * Math.PI * 2; k.push([R * Math.cos(a), R * Math.sin(a)]); }
  return k;
}
function kemerKose(ri) {                               // taş kemer: düz taban, dik yanlar, yarım daire üst
  const k = [[-ri, -ri], [ri, -ri], [ri, ri * .25]];
  for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; k.push([ri * Math.cos(a), ri * .25 + ri * Math.sin(a)]); }
  k.push([-ri, ri * .25]);
  return k;
}
const icAci = (N) => (N ? (N - 2) * 180 / N : null);   // düzgün çokgenin bir iç açısı (°)
// (x, y) kapının ağzında mı? Köşeler saat yönünün tersine sıralı ve biçim dışbükey.
function agizda(kose, x, y, pay) {
  for (let i = 0; i < kose.length; i++) {
    const a = kose[i], b = kose[(i + 1) % kose.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey) || 1;
    if ((ex * (y - a[1]) - ey * (x - a[0])) / L < (pay || 0)) return false;
  }
  return true;
}

// (x, y)'nin çokgene işaretli uzaklığı (+ dışarıda) ve en yakın kenar noktasından dışa bakan yön
function kenarUzak(kose, x, y) {
  let en = Infinity, ex = 0, ey = 0;
  for (let i = 0; i < kose.length; i++) {
    const a = kose[i], b = kose[(i + 1) % kose.length], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)));
    const dx = x - a[0] - vx * t, dy = y - a[1] - vy * t, d = dx * dx + dy * dy; if (d < en) { en = d; ex = dx; ey = dy; }
  }
  const d = Math.sqrt(en) || 1e-6, dis = agizda(kose, x, y) ? -1 : 1; return { d: d * dis, nx: ex / d * dis, ny: ey / d * dis };
}

/* ---------- Yol ---------- */
const YOL_ADIM = 0.5;                                  // örnekleme aralığı (m)
function yolParca(p) {
  const X = [], Y = [], Z = [], YON = []; let x = 0, z = 0, yon = 0, y = p.y0;   // yon: 0 → −z, + sola
  const ekle = () => { X.push(x); Y.push(y); Z.push(z); YON.push(yon); };
  const ALT = 10, h = YOL_ADIM / ALT; let kalan = 0; ekle();
  for (const [L, don, dy, sabit] of p.parcalar) {
    const tau = don * Math.PI / 180, yB = y, yonB = yon, n = Math.round(L / h);
    for (let i = 1; i <= n; i++) {
      const o = i / n;
      if (sabit) {                                     // sarmal: uçlarda %12 yumuşatma, ortada sabit eğrilik
        const e = .12, k = (q) => (q < e ? q * q / (2 * e) : q > 1 - e ? 1 - e - (1 - q) * (1 - q) / (2 * e) : q - e / 2) / (1 - e);
        yon = yonB + tau * k(o); y = yB + dy * k(o);
      } else { yon = yonB + tau * (o - Math.sin(2 * Math.PI * o) / (2 * Math.PI)); y = yB + dy * o * o * (3 - 2 * o); }
      x -= Math.sin(yon) * h; z -= Math.cos(yon) * h;
      if (++kalan === ALT) { kalan = 0; ekle(); }
    }
  }
  return { X, Y, Z, YON };
}
function yolSinus(p) {
  const X = [], Y = [], Z = [], YON = []; const w = 2 * Math.PI / p.dalga, son = p.dalga * p.periyot, on = 22, art = 34;
  let d = -on, bir = 0; const h = .02;
  // başta ve sonda eğri teğeti boyunca düz devam eder
  const f = (q) => (q < 0 ? p.A * w * q : q > son ? p.A * w * (q - son) : p.A * Math.sin(w * q));
  const ekle = () => { X.push(f(d)); Y.push(2.75 + .35 * Math.sin(w * d * .5)); Z.push(-d); YON.push(Math.atan2(-(f(d + h) - f(d)), h)); };
  ekle();
  while (d < son + art) { const a = f(d); d += h; bir += Math.hypot(f(d) - a, h); if (bir >= YOL_ADIM) { bir -= YOL_ADIM; ekle(); } }
  return { X, Y, Z, YON, sdBul: (dh) => { let i = 0; while (i < Z.length - 1 && -Z[i] < dh) i++; return i ? i - 1 + (dh + Z[i - 1]) / (Z[i - 1] - Z[i]) : 0; } };
}
function yolFormul(p) {
  const [a1, f1, a2, f2, q2] = p.A, [y0, y1, fy, qy] = p.Y;
  const yolX = (s) => a1 * Math.sin(s * f1) + a2 * Math.sin(s * f2 + q2), yolY = (s) => y0 + y1 * Math.sin(s * fy + qy);
  return { yolX, yolY, uzun: 18 + (p.kapi + 1) * p.ara };
}

/* ---------- Parkuru hazırla ---------- */
function parkurHazirla(ad) {
  const p = PARKURLAR[ad], V = THREE.Vector3; const P = { ad, p, tema: p.tema, kapilar: [], engeller: [], agaclar: [], koridor: null, isiklar: [] };
  if (p.yol === 'formul') {
    const { yolX, yolY, uzun } = yolFormul(p); P.yolX = yolX; P.yolY = yolY; P.bas = -12; P.uzunluk = uzun;
    P.nokta = (s, o) => o.set(yolX(s), yolY(s), -s);
    P.yon = (s) => Math.atan2(-(yolX(s + .5) - yolX(s - .5)), 1);
    for (let i = 0; i < p.kapi; i++) {
      const s = 18 + i * p.ara, x = yolX(s), y = yolY(s), z = -s, n = new V(yolX(s + 1) - x, 0, -1).normalize();   // kapının normali (uçuş yönü)
      P.kapilar.push({ s, merkez: new V(x, y, z), n, sag: new V(n.z, 0, -n.x), tip: 'dik', w: KAPI_W / 2, h: KAPI_H / 2, ilkSon: i === 0 || i === p.kapi - 1 });
    }
    // ağaçlar: parkurun iki yanında (çarpışmalı); tohumlu olduğu için her uçuşta aynı yerde
    let tohum = ad === 'orman' ? 21 : 9; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647, n = ad === 'orman' ? 260 : 150;
    for (let k = 0; k < n; k++) {
      const s = -20 + rnd() * (uzun + 40), yan = (rnd() < 0.5 ? -1 : 1) * (p.agacUzak + rnd() * (ad === 'orman' ? 14 : 40));
      const x = yolX(s) + yan, z = -s, sc = 0.8 + rnd() * 1.1, don = rnd() * 6;
      P.agaclar.push({ x, z, s: sc, don });
    }
  } else {
    const y = p.yol === 'sinus' ? yolSinus(p) : yolParca(p), n = y.X.length;
    P.ornek = y; P.bas = 0; P.uzunluk = (n - 1) * YOL_ADIM;
    const ara = (D, s) => { const i = sinirla(s / YOL_ADIM, 0, n - 1.0001), a = Math.floor(i); return D[a] + (D[a + 1] - D[a]) * (i - a); };
    P.nokta = (s, o) => {
      o.set(ara(y.X, s), ara(y.Y, s), ara(y.Z, s));
      const tas = s < 0 ? s : s > P.uzunluk ? s - P.uzunluk : 0;                       // uçların dışında düz devam
      if (tas) { const a = ara(y.YON, s); o.x -= Math.sin(a) * tas; o.z -= Math.cos(a) * tas; }
      return o;
    };
    P.yon = (s) => ara(y.YON, s);
    const kapiEkle = (s, sekil, ilkSon, ek) => {
      const m = P.nokta(s, new V()), a = P.yon(s), nn = new V(-Math.sin(a), 0, -Math.cos(a));
      const kose = sekil === 'kemer' ? kemerKose(p.ri) : cokgenKose(sekil, p.ri);
      const k = { s, merkez: m, n: nn, sag: new V(nn.z, 0, -nn.x), tip: 'cokgen', sekil, kose, w: p.ri, h: p.ri, cr: .12, ilkSon };
      if (sekil === 'kemer') { k.kalin = .85; k.derin = .45; }                          // taş kemer: ağzın çevresinde dolu taş
      P.kapilar.push(Object.assign(k, ek));
    };
    if (p.yol === 'sinus') {
      const N = p.sekiller.length;
      for (let i = 0; i < N; i++) kapiEkle(y.sdBul(i * p.dalga / 6) * YOL_ADIM, p.sekiller[i], i === 0 || i === N - 1, { derece: i * 60 });
    } else {
      const son = P.uzunluk - 22, ar = (son - p.ilk) / (p.kapi - 1);
      for (let i = 0; i < p.kapi; i++) kapiEkle(p.ilk + i * ar, p.sekiller[i % p.sekiller.length], i === 0 || i === p.kapi - 1);
    }
    if (p.koridor) P.koridor = Object.assign({}, p.koridor);
  }
  if (P.koridor && P.koridor.tur === 'tunel') { P.koridor.s0 = P.koridor.bas; P.koridor.s1 = P.uzunluk - P.koridor.son; }
  // kapıların arasındaki ışıklar: yolu gösterir (yardımlı ve yarı yardımlı kademede)
  for (let i = 0; i < P.kapilar.length - 1; i++) {
    const a = P.kapilar[i].s, b = P.kapilar[i + 1].s, m = Math.max(2, Math.round((b - a) / 5));
    for (let j = 1; j < m; j++) { const s = a + (b - a) * j / m; P.isiklar.push({ s, p: P.nokta(s, new V()) }); }
  }
  return P;
}
// yolun, p noktasına en yakın yeri. Yakın çevrede aranır; dron yoldan uzaklaşınca arada bir bütün yol taranır.
const _yk = { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } };
function yolYakin(P, p, s0, genis) {
  let en = Infinity, sE = s0; const R = genis ? P.uzunluk : 9, bas = Math.max(P.bas, s0 - R), son = Math.min(P.uzunluk + 20, s0 + R);
  const bak = (s) => { P.nokta(s, _yk); const d = (p.x - _yk.x) ** 2 + (p.z - _yk.z) ** 2 + (p.y - _yk.y) ** 2; if (d < en) { en = d; sE = s; } };
  for (let s = bas; s <= son; s += genis ? 2 : 1) bak(s);
  const m = sE; for (let s = m - .75; s <= m + .76; s += .25) bak(s);
  return { s: sE, d: Math.sqrt(en) };
}

if (typeof module !== 'undefined') module.exports = { PARKURLAR, PARKUR_SIRA, parkurHazirla, yolYakin, cokgenKose, kemerKose, agizda, kenarUzak, icAci, KAPI_W, KAPI_H, CUBUK };
