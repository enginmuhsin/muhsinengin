/* =====================================================================
   İSTANBUL HARİTASI — Uçuş Simülatörü (Aralık 2026)
   Kullanıcı isteği: "Simülatöre şehir haritaları ekleyelim, ilk yer İstanbul olsun;
   bütün Boğaz'ı uçarak gözlemleyelim: köprüler, saraylar, camiler…"

   Maket İstanbul: Miniatürk gibi.
     • Harita 1:10 ölçekli: Boğaz'ın 31 km'si burada ~3,1 km; uçtan uca birkaç dakika.
     • Simge yapılar haritadan 2,5 kat büyük (≈1:4) çizilir; uzaktan tanınsınlar diye.
     • Tepeler 1,5 kat abartılı (dikey), deniz y = 0.
   Kıyı çizgisi elle, enlem/boylam noktalarından çizildi (maket hassasiyetinde; harita
   verisi kopyalanmadı). Bütün yapılar kodla, basit geometrilerle kurulur: telifli
   model, doku ya da marka yok.

   Koordinat: x doğu, z güney (kuzey = −z; kamera başlangıçta kuzeye, Boğaz'a bakar).
   Başlangıç pedi (0, 0) Sarayburnu'nda, Gülhane Parkı'nın deniz tarafında.

   Adres: dron-ucus/?harita=istanbul. Ana betikten ÖNCE yüklenir; ISTANBUL.kur()
   yalnızca o adreste, ev haritası (BİLSEM, kasaba, şehir) yerine çağrılır.
   Yapılar istanbul-yapilar.js'te (IST_YAPILAR), kartlar ve görev burada.
   ===================================================================== */
(function () {
  'use strict';
  const I = {};
  const PI = Math.PI;
  I.OLCEK = 10;        // harita: 1 maket metresi = 10 gerçek metre
  I.YAPI = 2.5;        // simge yapılar haritaya göre 2,5 kat büyük (≈1:4)
  I.DIKEY = 1.5;       // tepeler: dikeyde 1,5 kat abartı
  // ?harita=kanal: Kanal İstanbul maketi (kanal.js). Aynı motor, aynı ölçek; sahnesi ayrı kurulur, kalkış yeri kanal kıyısı.
  I.KANAL = /[?&]harita=kanal\b/.test(location.search) && !!window.KANAL;
  const KM = I.KANAL ? KANAL.merkez() : null;
  const LAT0 = KM ? KM[0] : 41.0158, LON0 = KM ? KM[1] : 28.9840;   // başlangıç pedi: Sarayburnu parkı
  const MX = 111320 * Math.cos(41.0158 * PI / 180) / I.OLCEK, MZ = 110950 / I.OLCEK;
  I.P = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
  I.etkin = I.KANAL || new URLSearchParams(location.search).get('harita') === 'istanbul';
  // zaman yolculuğu (istanbul-donem.js): ?donem=1632 → harita o yıla göre kurulur; 0 = bugün
  I.DONEM = I.etkin && !I.KANAL && window.IST_DONEM ? IST_DONEM.yil : 0;
  I.varMi = (id) => !window.IST_DONEM || IST_DONEM.var(id);
  // Ayrıntı kademesi: okul bilgisayarında 'tam', tablet ve dokunmatik tahtada 'hafif' (?kalite=tam|hafif ile seçilebilir)
  {
    const q = new URLSearchParams(location.search).get('kalite');
    const dokunmatik = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    const zayif = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
    I.KADEME = q === 'tam' || q === 'hafif' ? q : dokunmatik || zayif ? 'hafif' : 'tam';
  }
  // Ayrıntılı bölgeler: OpenStreetMap'ten gerçek bina tabanları, sokaklar, parklar (istanbul-osm.js)
  const BOLGE_LL = window.IST_BOLGELER || [   // [boylam0, boylam1, enlem0, enlem1, ad] (veri dosyası Boğaz şeritlerini de getirir)
    [28.925, 28.99, 41.00, 41.03, 'Tarihi Yarımada ve Eminönü'],
    [28.96, 28.99, 41.03, 41.04, 'Karaköy ve Galata'],
    [28.99, 29.04, 41.02, 41.06, 'Beşiktaş, Ortaköy ve Üsküdar'],
  ];
  I.BOLGELER = [];
  I.bolgede = (x, z) => { for (const b of I.BOLGELER) if (x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1) return b; return null; };

  /* ---------- kıyı çizgileri (enlem, boylam), güneyden kuzeye ---------- */
  // Avrupa yakası: Marmara kıyısı → Sarayburnu → (Haliç ağzı atlanır) → Karaköy → Boğaz → Rumeli Feneri → Karadeniz
  const AVRUPA = [
    [40.9985, 28.925], [41.0000, 28.940], [41.0018, 28.952], [41.0022, 28.963], [41.0028, 28.972],
    [41.0034, 28.9790], [41.0048, 28.9832], [41.0078, 28.9857], [41.0110, 28.9868], [41.0145, 28.9870], [41.0168, 28.9852],
    [41.0178, 28.9810], [41.0180, 28.9768],                                 // Sirkeci–Eminönü
    '|',                                                                     // Haliç ağzı: kıyı değil
    [41.0214, 28.9748], [41.0228, 28.9792], [41.0262, 28.9838], [41.0298, 28.9886], [41.0333, 28.9932],
    [41.0372, 28.9978], [41.0393, 29.0032], [41.0412, 29.0085], [41.0428, 29.0135], [41.0440, 29.0180],
    [41.0458, 29.0235], [41.0470, 29.0268], [41.0488, 29.0315], [41.0525, 29.0338], [41.0565, 29.0362],
    [41.0612, 29.0402], [41.0660, 29.0440], [41.0705, 29.0468], [41.0738, 29.0446], [41.0768, 29.0432],
    [41.0800, 29.0462], [41.0828, 29.0520], [41.0850, 29.0558], [41.0893, 29.0568], [41.0935, 29.0552],
    [41.0985, 29.0545], [41.1045, 29.0556], [41.1100, 29.0582], [41.1118, 29.0560], [41.1130, 29.0520],
    [41.1150, 29.0525], [41.1165, 29.0590], [41.1195, 29.0650], [41.1225, 29.0712], [41.1262, 29.0700],
    [41.1310, 29.0655], [41.1365, 29.0605], [41.1400, 29.0570], [41.1450, 29.0525], [41.1500, 29.0480],
    [41.1545, 29.0440], [41.1580, 29.0430], [41.1620, 29.0478], [41.1665, 29.0548], [41.1720, 29.0620],
    [41.1780, 29.0690], [41.1820, 29.0742], [41.1880, 29.0830], [41.1950, 29.0950], [41.2000, 29.1050],
    [41.2060, 29.1065], [41.2115, 29.1072], [41.2200, 29.1085], [41.2280, 29.1100], [41.2345, 29.1112],
    [41.2385, 29.0990], [41.2420, 29.0820], [41.2450, 29.0600], [41.2475, 29.0300], [41.2490, 28.990], [41.2500, 28.925],
  ];
  // Asya yakası: Moda → Kadıköy → Haydarpaşa → Üsküdar → Boğaz → Anadolu Feneri → Karadeniz
  const ASYA = [
    [40.9780, 29.0270], [40.9830, 29.0230], [40.9890, 29.0205], [40.9935, 29.0170], [40.9968, 29.0158],
    [40.9990, 29.0100], [41.0025, 29.0108], [41.0060, 29.0125], [41.0105, 29.0105], [41.0150, 29.0085],
    [41.0195, 29.0072], [41.0225, 29.0088], [41.0250, 29.0118], [41.0270, 29.0148], [41.0300, 29.0195],
    [41.0335, 29.0258], [41.0365, 29.0305], [41.0395, 29.0350], [41.0425, 29.0400], [41.0450, 29.0438],
    [41.0480, 29.0485], [41.0510, 29.0515], [41.0545, 29.0515], [41.0575, 29.0525], [41.0615, 29.0565],
    [41.0655, 29.0598], [41.0700, 29.0605], [41.0738, 29.0598], [41.0775, 29.0625], [41.0815, 29.0665],
    [41.0850, 29.0672], [41.0890, 29.0668], [41.0935, 29.0670], [41.0985, 29.0668], [41.1035, 29.0715],
    [41.1075, 29.0790], [41.1100, 29.0840], [41.1140, 29.0895], [41.1185, 29.0925], [41.1250, 29.0945],
    [41.1320, 29.0955], [41.1390, 29.0930], [41.1460, 29.0890], [41.1540, 29.0870], [41.1620, 29.0875],
    [41.1700, 29.0880], [41.1770, 29.0885], [41.1830, 29.0920], [41.1900, 29.1010], [41.1960, 29.1120],
    [41.2010, 29.1210], [41.2045, 29.1265], [41.2090, 29.1340], [41.2135, 29.1420], [41.2178, 29.1495],
    [41.2200, 29.1600], [41.2225, 29.1750], [41.2250, 29.1950],
  ];
  // Haliç: güney kıyısı (Eminönü → Ayvansaray), kuzey kıyısı (Karaköy → Hasköy)
  const HALIC_G = [[41.0176, 28.9775], [41.0178, 28.9720], [41.0200, 28.9665], [41.0228, 28.9615], [41.0262, 28.9570],
    [41.0295, 28.9530], [41.0330, 28.9490], [41.0368, 28.9455], [41.0410, 28.9410], [41.0450, 28.9365], [41.0490, 28.9330]];
  const HALIC_K = [[41.0218, 28.9760], [41.0222, 28.9710], [41.0245, 28.9665], [41.0275, 28.9622], [41.0305, 28.9585],
    [41.0340, 28.9548], [41.0378, 28.9510], [41.0418, 28.9465], [41.0455, 28.9420], [41.0495, 28.9378], [41.0520, 28.9345]];

  /* ---------- poligonlar ve kıyı kenarları (maket metresi) ---------- */
  const KUTU = { lat0: 40.972, lat1: 41.258, lon0: 28.925, lon1: 29.195 };
  I.KUTU = KUTU;
  const p = (a) => I.P(a[0], a[1]);
  let DENIZ = [], HALIC = [], KENAR = [], ADALAR = [];   // KENAR: kıyı doğru parçaları [x0, z0, x1, z1]
  // Gerçek kıyı (istanbul-kiyi.js, OpenStreetMap): varsa elle çizilen kıyının yerine geçer
  const OSM_KIYI = window.IST_KIYI && window.IST_KIYI.length >= 2 ? window.IST_KIYI : null;
  I.gercekKiyi = !!OSM_KIYI;
  I.LL = (x, z) => [LAT0 - z / MZ, LON0 + x / MX];   // maket → enlem, boylam
  function poligonlar() {
    if (OSM_KIYI) {
      const av = OSM_KIYI[0], as = OSM_KIYI[1];
      let zMin = 1e9, zMax = -1e9;
      for (const c of OSM_KIYI) for (const q of c) { if (q[1] < zMin) zMin = q[1]; if (q[1] > zMax) zMax = q[1]; }
      zMin -= 300; zMax += 300;
      // deniz: Avrupa (Marmara → Haliç → Boğaz → Karadeniz), üst kenar, Asya (Karadeniz → Marmara), alt kenar
      DENIZ = [...av, [av[av.length - 1][0], zMin], [as[0][0], zMin], ...as, [as[as.length - 1][0], zMax], [av[0][0], zMax]];
      HALIC = [];
      ADALAR = OSM_KIYI.slice(2);
      KENAR = [];
      for (const c of OSM_KIYI) for (let i = 0; i + 1 < c.length; i++) KENAR.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]]);
      for (const c of ADALAR) KENAR.push([c[c.length - 1][0], c[c.length - 1][1], c[0][0], c[0][1]]);
      I.KIYI_ZINCIR = OSM_KIYI; I.DENIZ_POL = DENIZ;
      // eski yardımcılar (trafik, yalılar) için kıyıların enlem-boylam hâli (≈20 m sadeleştirilmiş)
      const ll = (c) => sade(c, 2).map((q) => I.LL(q[0], q[1]));
      AVRUPA.length = 0; AVRUPA.push(...ll(av)); ASYA.length = 0; ASYA.push(...ll(as).reverse());
      HALIC_G.length = 0; HALIC_K.length = 0;
    } else {
      const av = [], kiy = [[]];
      for (const a of AVRUPA) { if (a === '|') { kiy.push([]); continue; } const q = p(a); av.push(q); kiy[kiy.length - 1].push(q); }
      const as = ASYA.map(p);
      kiy.push(as);
      // deniz: Avrupa kıyısı (güney→kuzey), haritanın üst kenarı, Asya kıyısı (kuzey→güney), alt kenar
      DENIZ = [p([KUTU.lat0, KUTU.lon0]), ...av, p([KUTU.lat1, KUTU.lon0]), p([KUTU.lat1, KUTU.lon1]), ...as.slice().reverse(), p([KUTU.lat0, 29.0300]), p([KUTU.lat0, KUTU.lon0])];
      const g = HALIC_G.map(p), k = HALIC_K.map(p);
      // ağız tarafı biraz denize taşar: Haliç ile deniz arasında boşluk kalmasın
      const ag = [p([41.0190, 28.9790]), p([41.0205, 28.9785])];
      HALIC = [ag[0], ...g, ...k.slice().reverse(), ag[1]];
      kiy.push(g, k);
      KENAR = [];
      for (const c of kiy) for (let i = 0; i + 1 < c.length; i++) KENAR.push([c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]]);
    }
    dizinKur();
  }
  function sade(c, tol) {   // Douglas–Peucker
    if (c.length < 3) return c.slice();
    const tut = new Uint8Array(c.length); tut[0] = tut[c.length - 1] = 1;
    const yig = [[0, c.length - 1]];
    while (yig.length) {
      const [a, b] = yig.pop(); const A = c[a], B = c[b], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1e-9;
      let en = -1, ei = 0;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((c[i][0] - A[0]) * dz - (c[i][1] - A[1]) * dx) / L; if (d > en) { en = d; ei = i; } }
      if (en > tol) { tut[ei] = 1; yig.push([a, ei], [ei, b]); }
    }
    return c.filter((q, i) => tut[i]);
  }
  I.sade = sade;
  // hız dizinleri: deniz poligonunun kenarları z şeritlerinde, kıyı kenarları 16 m'lik hücrelerde
  const SERIT_H = 8, HUCRE = 16;
  let SERITLER = null, SERIT_Z0 = 0, KIYI_IZ = null;
  function dizinKur() {
    const pols = [DENIZ, HALIC, ...ADALAR].filter((q) => q.length > 2);
    let z0 = 1e9, z1 = -1e9;
    for (const pol of pols) for (const q of pol) { if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; }
    SERIT_Z0 = z0; const n = Math.ceil((z1 - z0) / SERIT_H) + 1;
    SERITLER = pols.map(() => Array.from({ length: n }, () => []));
    pols.forEach((pol, pi) => {
      for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
        const a = pol[j], b = pol[i], s0 = Math.floor((Math.min(a[1], b[1]) - z0) / SERIT_H), s1 = Math.floor((Math.max(a[1], b[1]) - z0) / SERIT_H);
        for (let s = s0; s <= s1; s++) SERITLER[pi][s].push([a[0], a[1], b[0], b[1]]);
      }
    });
    I._pols = pols;
    KIYI_IZ = new Map();
    KENAR.forEach((e, ei) => {
      const i0 = Math.floor(Math.min(e[0], e[2]) / HUCRE), i1 = Math.floor(Math.max(e[0], e[2]) / HUCRE);
      const j0 = Math.floor(Math.min(e[1], e[3]) / HUCRE), j1 = Math.floor(Math.max(e[1], e[3]) / HUCRE);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 100003 + j; let l = KIYI_IZ.get(k); if (!l) KIYI_IZ.set(k, l = []); l.push(ei); }
    });
  }
  function icindeHizli(pi, x, z) {
    const s = Math.floor((z - SERIT_Z0) / SERIT_H), L = SERITLER[pi][s]; if (!L) return false;
    let ic = false;
    for (const e of L) if ((e[1] > z) !== (e[3] > z) && x < (e[2] - e[0]) * (z - e[1]) / (e[3] - e[1]) + e[0]) ic = !ic;
    return ic;
  }
  function icinde(pol, x, z) {
    let ic = false;
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
      const xi = pol[i][0], zi = pol[i][1], xj = pol[j][0], zj = pol[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ic = !ic;
    }
    return ic;
  }
  I.suMu = (x, z) => {
    if (!SERITLER) return icinde(DENIZ, x, z) || icinde(HALIC, x, z);
    if (icindeHizli(0, x, z)) { for (let k = I._pols.length - ADALAR.length; k < I._pols.length; k++) if (icindeHizli(k, x, z)) return false; return true; }
    return HALIC.length > 2 && icindeHizli(1, x, z);
  };
  // en yakın kıyı kenarı: hücreleri halka halka tara (en çok 320 m; daha uzaksa 320 döner)
  function enYakinKenar(x, z, sinir = 320) {
    const ci = Math.floor(x / HUCRE), cj = Math.floor(z / HUCRE);
    let e2 = sinir * sinir, en = -1, et = 0;
    const R = Math.ceil(sinir / HUCRE);
    const gor = new Set();
    for (let r = 0; r <= R; r++) {
      if (en >= 0 && (r - 1) * HUCRE > Math.sqrt(e2)) break;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        const l = KIYI_IZ.get(i * 100003 + j); if (!l) continue;
        for (const ei of l) {
          if (gor.has(ei)) continue; gor.add(ei);
          const s = KENAR[ei], dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz;
          let t = ((x - s[0]) * dx + (z - s[1]) * dz) / (L || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - s[0] - t * dx, ez = z - s[1] - t * dz, d = ex * ex + ez * ez; if (d < e2) { e2 = d; en = ei; et = t; }
        }
      }
    }
    return { d: Math.sqrt(e2), ei: en, t: et };
  }
  function kiyiUzak(x, z) {   // en yakın kıyıya uzaklık (maket m)
    if (KIYI_IZ) return enYakinKenar(x, z).d;
    let e = 1e9;
    for (const s of KENAR) {
      const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz;
      let t = ((x - s[0]) * dx + (z - s[1]) * dz) / (L || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - s[0] - t * dx, ez = z - s[1] - t * dz, d = ex * ex + ez * ez; if (d < e) e = d;
    }
    return Math.sqrt(e);
  }
  I.kiyiUzak = kiyiUzak;
  // en yakın kıyı noktası, kıyının yönü (tx, tz) ve denize bakan normal (nx, nz)
  I.kiyiNokta = function (x, z) {
    let e = 1e18, en = null;
    if (KIYI_IZ) {
      const r = enYakinKenar(x, z, 2000);
      if (r.ei >= 0) { const s = KENAR[r.ei], dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz) || 1; en = { x: s[0] + r.t * dx, z: s[1] + r.t * dz, tx: dx / l, tz: dz / l }; }
    }
    if (!en) for (const s of KENAR) {
      const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz;
      let t = ((x - s[0]) * dx + (z - s[1]) * dz) / (L || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = s[0] + t * dx, qz = s[1] + t * dz, d = (x - qx) ** 2 + (z - qz) ** 2;
      if (d < e) { e = d; const l = Math.sqrt(L) || 1; en = { x: qx, z: qz, tx: dx / l, tz: dz / l }; }
    }
    let nx = en.tz, nz = -en.tx;
    if (!I.suMu(en.x + nx * 4, en.z + nz * 4)) { nx = -nx; nz = -nz; }
    en.nx = nx; en.nz = nz; return en;
  };
  // döndürülmüş dikdörtgeni (w: yerel x, d: yerel z, θ: rotation.y) uzun ekseni boyunca karelere bölüp kutu olarak ekler
  // kiremit çatı (dört yana eğik): basamaklı üç kutuyla yaklaşık; çatıya inen dron çatının içine gömülmesin
  I.catiKutu = function (KUTULAR, cx, cz, w, d, th, ust, yuk, ad) {
    for (const [k, f] of [[0.8, 0.28], [0.55, 0.52], [0.3, 0.76]]) I.donukKutu(KUTULAR, cx, cz, w * k, d * k, th, ust - 0.05, ust + yuk * f, ad);
  };
  // tam kaplama: dönük dikdörtgeni ızgaraya böler, her hücreyi tam kapsayan kutu ekler (köşelerde boşluk kalmaz).
  // Simge yapıların çatıları için: eski bölme köşeleri açıkta bırakıyor, çatı köşesine inen dron çatının içine gömülüyordu.
  I.donukKutuTam = function (KUTULAR, cx, cz, w, d, th, y0, ust, ad) {
    const c = Math.cos(th), s = Math.sin(th), cs = Math.max(1.5, Math.sqrt(w * d / 60));
    const nx = Math.max(1, Math.ceil(w / cs)), nz = Math.max(1, Math.ceil(d / cs)), ax = w / nx, az = d / nz;
    const hx = (ax * Math.abs(c) + az * Math.abs(s)) / 2, hz = (ax * Math.abs(s) + az * Math.abs(c)) / 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = -w / 2 + ax * (i + 0.5), lz = -d / 2 + az * (j + 0.5);
      const x = cx + lx * c + lz * s, z = cz - lx * s + lz * c;
      KUTULAR.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y0, ust, ad });
    }
  };
  I.donukKutu = function (KUTULAR, cx, cz, w, d, th, y0, ust, ad) {
    const c = Math.cos(th), s = Math.sin(th);
    const uzunX = w >= d, L = uzunX ? w : d, k = Math.max(1, uzunX ? d : w), n = Math.max(1, Math.round(L / k)), adim = L / n;
    const h = (Math.max(k, adim) / 2) * (Math.abs(c) + Math.abs(s)) * 0.75;   // dönük karenin kabaca kapsayan kutusu
    for (let i = 0; i < n; i++) {
      const t = -L / 2 + adim * (i + 0.5), lx = uzunX ? t : 0, lz = uzunX ? 0 : t;
      const x = cx + lx * c + lz * s, z = cz - lx * s + lz * c;
      KUTULAR.push({ x0: x - h, x1: x + h, z0: z - h, z1: z + h, y0, ust, ad });
    }
  };

  /* ---------- tepeler (gerçek metre) ---------- */
  const TEPE = [   // [enlem, boylam, yükseklik (m), yayılım (km)]
    [41.0270, 29.0690, 230, 1.4],   // Büyük Çamlıca
    [41.0170, 29.0720, 170, 1.0],   // Küçük Çamlıca
    [41.0120, 28.9600, 45, 1.6],    // Tarihi Yarımada'nın tepeleri
    [41.0080, 28.9750, 30, 0.6],    // Sultanahmet sırtı
    [41.0350, 28.9800, 70, 1.2],    // Beyoğlu–Taksim
    [41.0560, 29.0080, 95, 1.8],    // Nişantaşı–Etiler sırtı
    [41.0820, 29.0280, 110, 2.0],   // Levent–Etiler
    [41.1150, 29.0300, 130, 2.6],   // Maslak–İstinye sırtı
    [41.1650, 29.0200, 150, 3.5],   // Belgrad ormanı kenarı
    [41.2050, 29.0600, 160, 3.2],   // kuzey ormanları
    [41.0650, 29.0900, 140, 2.2],   // Kandilli–Ümraniye sırtı
    [41.1100, 29.1050, 160, 2.4],   // Kanlıca–Çubuklu sırtı
    [41.1450, 29.1250, 210, 3.0],   // Beykoz: Yuşa Tepesi yöresi
    [41.1900, 29.1450, 180, 3.0],   // Anadolu Kavağı–Poyrazköy
  ];
  const TEPE_M = TEPE.map(([la, lo, h, s]) => { const q = I.P(la, lo); return [q[0], q[1], h, s * 1000 / I.OLCEK]; });
  function tepeYuk(x, z) {   // gerçek metre
    let h = 35;
    for (const [tx, tz, th, s] of TEPE_M) { const d2 = ((x - tx) ** 2 + (z - tz) ** 2) / (s * s); if (d2 < 9) h = Math.max(h, th * Math.exp(-d2)); }
    h += 12 * Math.sin(x * 0.031 + 1.3) * Math.sin(z * 0.027) + 6 * Math.sin(x * 0.083 + z * 0.061);
    return Math.max(8, h);
  }
  // kara yüksekliği (maket metresi): kıyıda 0,4 m'lik rıhtım, içeri doğru tepeye yumuşak yükseliş
  function yukseklik(x, z, su, d, duzsuz) {
    if (su) return -Math.min(6, 0.6 + d * 0.08);
    const r = d * I.OLCEK;   // gerçek metre
    const k = r < 30 ? 0 : Math.min(1, (r - 30) / 900);
    const yum = k * k * (3 - 2 * k);
    let h = 0.4 + yum * tepeYuk(x, z) / I.OLCEK * I.DIKEY;
    if (duzsuz) return h;
    // Düzlükler: her yapının iç dairesi tam kendi taban yüksekliğinde, dışında doğal araziye yumuşak geçiş.
    // Eskiden düzlükler sırayla uygulanıyordu; yan yana iki yapıda (Ayasofya ile Sultanahmet gibi) sonraki yapının
    // geçiş halkası öncekinin düz yerini kendi yüksekliğine çekiyordu: Ayasofya'nın zemini tabanından 1 m aşağıda,
    // Kapalıçarşı'nın yanı 1,6 m yukarıda kalıyordu (bina havada ya da toprağa gömülü). Artık ağırlıklı ortalama:
    // iç dairede ağırlık sonsuza gider, orada başka düzlük söz hakkı bulamaz.
    let wMax = 0, sw = 0, sh = 0;
    for (const D of DUZ) {
      const dd = Math.hypot(x - D[0], z - D[1]); if (dd >= D[3]) continue;
      const t = dd < D[2] ? 0 : (dd - D[2]) / (D[3] - D[2]); let w = 1 - t * t * (3 - 2 * t);
      if (D[5] && w > 0) w *= D[5](x, z, d);   // kıyı payı: düzlük sahil yoluna taşmasın
      if (w <= 0) continue;
      const v = w / ((1 - w) * (1 - w) + 1e-9);
      if (w > wMax) wMax = w; sw += v; sh += v * D[4];
    }
    return sw ? h * (1 - wMax) + wMax * sh / sw : h;
  }
  // düzlükler: yapıların oturduğu yerler [x, z, iç yarıçap, dış yarıçap, yükseklik, kıyı payı (isteğe bağlı): (x, z, kıyı uzaklığı) → 0..1]
  const DUZ = [];
  I.yukseklik = (x, z, su, d) => yukseklik(x, z, su, d);
  I.dogalYuk = (x, z) => yukseklik(x, z, I.suMu(x, z), kiyiUzak(x, z), true);
  I.duzle = (x, z, ic, dis, y, kiyi) => DUZ.push([x, z, ic, dis, y, kiyi]);

  /* ---------- yükseklik ızgarası ---------- */
  const H = { x0: 0, z0: 0, adim: 5, nx: 0, nz: 0, y: null, d: null, su: null };
  I.HIZ = H;   // su ve kıyı uzaklığı ızgarası (gemi rotaları kullanır)
  // çizilen arazi ızgarası (10 m): zemin yüksekliği de aynı ızgaradan okunur, dron arazinin içine gömülmesin
  let AD = 2;
  I.zemin = function (x, z, yy) {   // üçgen içi doğrusal; deniz = 0 ('deniz'); y: yer altı (sarnıç) sorgusu için
    if (I.yerAlti) { const r = I.yerAlti(x, z, yy); if (r) return r; }
    if (I.bolgeZemin) { const b = I.bolgeZemin(x, z); if (b) return b; }
    if (window.KANAL && KANAL.hazir && (I.KANAL || x < KANAL.dogu)) return KANAL.zemin(x, z) || { y: 0, su: true };   // Kanal İstanbul bölgesi (kanal.js)
    const fx = (x - H.x0) / (H.adim * AD), fz = (z - H.z0) / (H.adim * AD);
    if (fx < 0 || fz < 0 || fx >= (H.nx - 1) / AD - 1 || fz >= (H.nz - 1) / AD - 1) return { y: 0, su: true };
    const i = (fx | 0) * AD, j = (fz | 0) * AD, u = fx - (fx | 0), v = fz - (fz | 0), n = H.nx;
    const a = H.y[j * n + i], b = H.y[j * n + i + AD], c = H.y[(j + AD) * n + i], d = H.y[(j + AD) * n + i + AD];
    // çizilen ağdaki üçgenlerle aynı bölme (köşegen b–c): sorgu, ekrandaki yüzeyle birebir aynı yüksekliği verir
    const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    return y <= 0.02 ? { y: 0, su: true } : { y, su: false };
  };
  I.uzak = function (x, z) {   // ızgaradan kıyı uzaklığı (yaklaşık)
    const i = Math.round((x - H.x0) / H.adim), j = Math.round((z - H.z0) / H.adim);
    if (i < 0 || j < 0 || i >= H.nx || j >= H.nz) return 999;
    return H.d[j * H.nx + i];
  };

  /* ---------- yardımcılar ---------- */
  let tohum = 20261206; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  I.rnd = rnd;
  const malzOnbellek = {};
  I.malz = (renk, o = {}) => {
    const k = renk + JSON.stringify(o);
    return malzOnbellek[k] || (malzOnbellek[k] = new THREE.MeshStandardMaterial(Object.assign({ color: renk, roughness: 0.85 }, o)));
  };
  // bir gruptaki ağları malzemeye göre tek ağda birleştirir (akıllı tahtada çizim çağrısı az olsun)
  I.birlestir = function (grup, golge = true) {
    grup.updateMatrixWorld(true);
    const kova = new Map();
    grup.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.ayri) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (!kova.has(o.material)) kova.set(o.material, []);
      kova.get(o.material).push(g);
    });
    const sonuc = new THREE.Group();
    for (const [m, gs] of kova) {
      let n = 0; for (const g of gs) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = m.map ? new Float32Array(n * 2) : null; let o = 0;
      for (const g of gs) {
        P.set(g.attributes.position.array, o * 3); if (!g.attributes.normal) g.computeVertexNormals(); N.set(g.attributes.normal.array, o * 3);
        if (UV && g.attributes.uv) UV.set(g.attributes.uv.array, o * 2);
        o += g.attributes.position.count; g.dispose();
      }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      if (UV) bg.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
      bg.computeBoundingSphere();
      const mesh = new THREE.Mesh(bg, m); mesh.castShadow = golge; mesh.receiveShadow = true; sonuc.add(mesh);
    }
    grup.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.userData.ayri) { const c = o.clone(); o.getWorldPosition(c.position); o.getWorldQuaternion(c.quaternion); o.getWorldScale(c.scale); sonuc.add(c); } });
    return sonuc;
  };

  /* ---------- arazi ve deniz ---------- */
  function araziKur(sahne) {
    const a = I.P(KUTU.lat1, KUTU.lon0), b = I.P(KUTU.lat0, KUTU.lon1);
    H.x0 = a[0]; H.z0 = a[1]; H.nx = Math.ceil((b[0] - a[0]) / H.adim) + 1; H.nz = Math.ceil((b[1] - a[1]) / H.adim) + 1;
    AD = I.KADEME === 'tam' ? 1 : 2;   // çizilen arazi: tam kademede 5 m'lik, hafifte 10 m'lik ızgara
    // ayrıntılı bölgeler çizim ızgarasına oturtulur (kenarlarda boşluk ya da çakışma kalmasın)
    for (const b of I.BOLGELER) {
      const A = H.adim * 2, sn = (v, o) => o + Math.round((v - o) / A) * A;
      b.x0 = sn(b.x0, H.x0); b.x1 = sn(b.x1, H.x0); b.z0 = sn(b.z0, H.z0); b.z1 = sn(b.z1, H.z0);
    }
    const N = H.nx * H.nz; H.y = new Float32Array(N); H.d = new Float32Array(N); H.su = new Uint8Array(N);
    // kıyı uzaklığı: önce kaba ızgara (her 4. nokta), sonra kıyıya yakın yerlerde tam hesap
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nx; i++) {
      const x = H.x0 + i * H.adim, z = H.z0 + j * H.adim, k = j * H.nx + i;
      H.su[k] = I.suMu(x, z) ? 1 : 0;
    }
    const kaba = 4;
    for (let j = 0; j < H.nz; j += kaba) for (let i = 0; i < H.nx; i += kaba) H.d[j * H.nx + i] = kiyiUzak(H.x0 + i * H.adim, H.z0 + j * H.adim);
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nx; i++) {
      const k = j * H.nx + i;
      if (i % kaba === 0 && j % kaba === 0) continue;
      const i0 = Math.min(H.nx - 1, Math.floor(i / kaba) * kaba), j0 = Math.min(H.nz - 1, Math.floor(j / kaba) * kaba);
      const kd = H.d[j0 * H.nx + i0];
      H.d[k] = kd > 40 ? kd : kiyiUzak(H.x0 + i * H.adim, H.z0 + j * H.adim);
    }
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nx; i++) {
      const k = j * H.nx + i; H.y[k] = yukseklik(H.x0 + i * H.adim, H.z0 + j * H.adim, H.su[k], H.d[k]);
    }
    // geometri: ızgarayı 2 kat seyrelterek çiz (10 m); kıyı yine yükseklik ızgarasından gelir
    const ad = AD, gx = Math.floor((H.nx - 1) / ad) + 1, gz = Math.floor((H.nz - 1) / ad) + 1;
    const pos = new Float32Array(gx * gz * 3), renk = new Float32Array(gx * gz * 3), idx = [];
    const c = new THREE.Color();
    // gerçek harita dokusu (istanbul-harita.webp: OSM orman, park, yol; 1 piksel = 10 m)
    const SEHIR = !!(window.IST_OSM && IST_OSM.sehirHazir && IST_OSM.sehirHazir());
    if (SEHIR) I.HARITA_DOKU = { x0: a[0], z0: a[1], x1: a[0] + Math.ceil(b[0] - a[0]), z1: a[1] + Math.ceil(b[1] - a[1]) };
    const uvs = SEHIR && !I.DONEM ? new Float32Array(gx * gz * 2) : null;   // zaman yolculuğu: bugünün harita dokusu (yollar, mahalleler) çizilmez
    for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
      const k = (j * ad) * H.nx + i * ad, x = H.x0 + i * ad * H.adim, z = H.z0 + j * ad * H.adim, y = H.y[k], v = j * gx + i;
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
      const d = H.d[k] * I.OLCEK, ky = kentYogun(x, z), orman = ormanMi(x, z, H.d[k]);
      if (uvs) { const T = I.HARITA_DOKU; uvs[v * 2] = (x - T.x0) / (T.x1 - T.x0); uvs[v * 2 + 1] = 1 - (z - T.z0) / (T.z1 - T.z0); }
      if (H.su[k]) c.set('#2e5b6e');
      else if (I.DONEM) {   // o yılın arazisi: kıyıda toprak, yerleşimde toprak sokak, dışarıda tarla, bağ, koru
        const ye = IST_DONEM.yerlesim(I, x, z), t = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 3) * Math.sin(z * 0.09 - x * 0.03);
        if (d < 25) c.set('#b5a58a');
        else if (orman) c.setRGB(0.20 + 0.04 * Math.sin(x * 0.2), 0.36 + 0.05 * Math.sin(z * 0.17), 0.18);
        else if (ye >= 0.5) c.setRGB(0.60 + 0.03 * t, 0.54 + 0.02 * t, 0.43);
        else if (t > 0.35) c.setRGB(0.58, 0.52, 0.36);   // sürülmüş tarla
        else c.setRGB(0.40 + 0.05 * t, 0.53 + 0.04 * t, 0.29);
      }
      else if (uvs) c.set(d < 25 ? '#ece6da' : '#ffffff');   // renk dokudan gelir
      else if (d < 25) c.set('#b9b2a3');                        // rıhtım, sahil yolu
      else if (orman) c.setRGB(0.20 + 0.04 * Math.sin(x * 0.2), 0.36 + 0.05 * Math.sin(z * 0.17), 0.18);
      else if (ky > 0.15) c.setRGB(0.58 + 0.04 * Math.sin(x * 0.7), 0.56, 0.52);   // kent dokusu: sokaklar, avlular
      else c.setRGB(0.42, 0.55, 0.30);
      c.convertSRGBToLinear(); renk.set([c.r, c.g, c.b], v * 3);   // köşe renkleri doğrusal uzayda
      if (i < gx - 1 && j < gz - 1 && !I.bolgede(x + ad * H.adim / 2, z + ad * H.adim / 2)) idx.push(v, v + gx, v + 1, v + 1, v + gx, v + gx + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const araziM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    if (uvs) {
      araziM.color.set('#cdc6b8');   // doku yüklenene kadar kent rengi
      new THREE.TextureLoader().load('istanbul-harita.webp', (t) => { t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; I.haritaDoku = t; araziM.map = t; araziM.color.set('#ffffff'); araziM.needsUpdate = true; });
    }
    const arazi = new THREE.Mesh(g, araziM);
    arazi.receiveShadow = true; sahne.add(arazi);
    if (I.BOLGELER.length) IST_OSM.zeminKur(I, sahne);   // ayrıntılı bölgelerin ince arazisi ve sokak dokusu
    denizKur(sahne, a, b);
    // haritanın dışı: uzak kıyılar (sis içinde ufuk çizgisi)
    I.HARITA_KUTU = { x0: a[0], x1: b[0], z0: a[1], z1: b[1], ufuk: SEHIR };   // otoyollar haritanın kenarından ufka uzar
    if (SEHIR) { IST_OSM.ufukKur(I, sahne, { x0: a[0], x1: b[0], z0: a[1], z1: b[1] }); return; }   // ufukta dağ değil metropol
    const ufukM = I.malz('#7d93a6', { flatShading: true });
    for (let i = 0; i < 18; i++) {
      const t = i / 18, yan = i % 2 ? b[0] + 500 : a[0] - 500, z = a[1] + (b[1] - a[1]) * t;
      const m = new THREE.Mesh(new THREE.ConeGeometry(500 + (i % 3) * 120, 50 + (i % 4) * 18, 5), ufukM); m.position.set(yan, 10, z); sahne.add(m);
    }
  }

  function denizKur(sahne, a, b) {   // a, b: haritanın kuzeybatı ve güneydoğu köşesi
    // deniz: hafif dalgalı doku, yarı mat
    const dc = document.createElement('canvas'); dc.width = dc.height = 256; const x = dc.getContext('2d');
    x.fillStyle = '#3f7f96'; x.fillRect(0, 0, 256, 256);
    { const r = ((t) => () => (t = (t * 16807) % 2147483647) / 2147483647)(91);   // kendi tohumu: şehrin yerleşimi değişmesin
      for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const k = r() < 0.5; g.addColorStop(0, k ? 'rgba(20,60,85,0.16)' : 'rgba(120,190,205,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.save(); x.translate(r() * 256, r() * 256); x.scale(18 + r() * 40, 6 + r() * 14); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, PI * 2); x.fill(); x.restore(); }   // akıntı lekeleri: düz mavi yerine canlı su
      for (let i = 0; i < 260; i++) { const y = r() * 256, x0 = r() * 256, L = 8 + r() * 22; x.strokeStyle = `rgba(16,48,66,${0.08 + r() * 0.1})`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(x0, y + 1.4); x.quadraticCurveTo(x0 + L / 2, y + 2.6, x0 + L, y + 1.4); x.stroke(); }   // dalga gölgeleri
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${200 + rnd() * 55},${230 + rnd() * 25},255,${0.05 + rnd() * 0.1})`; x.fillRect(rnd() * 256, rnd() * 256, 6 + rnd() * 14, 1.5); }
    const dd = new THREE.CanvasTexture(dc); dd.wrapS = dd.wrapT = THREE.RepeatWrapping; dd.repeat.set(160, 220); dd.encoding = THREE.sRGBEncoding;
    // deniz opak: yarı saydamken alttaki harita dokusunun çizgileri (vapur hatları, sınırlar) suyun içinde beliren çizgiler gibi görünüyordu
    // 24×28 parçaya bölünür: 60 km'lik tek dörtgende derinlik hesabı şaşıyor, su alçak rıhtım ve kayaların üstüne taşıyordu
    // (28 Ara 2026 ölçümü: 0,06 yükseklikteki levha 260 bakışın 91'inde örtülüyordu, bölününce 0)
    const deniz = new THREE.Mesh(new THREE.PlaneGeometry(b[0] - a[0] + 4000, b[1] - a[1] + 4000, 24, 28), new THREE.MeshStandardMaterial({ map: dd, color: '#ffffff', roughness: 0.35, metalness: 0.1, transparent: false }));
    deniz.rotation.x = -PI / 2; deniz.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); deniz.renderOrder = 1; sahne.add(deniz); I.denizAg = deniz;
    I.denizDoku = dd;
    denizParlat(deniz.material);
  }

  /* Kanal İstanbul bağlanınca (kanal.js): deniz düzlemi kutu.x1'den ikiye ayrılır; batıdaki parça kendi kıyı rengiyle çizilir,
     dalga dokusu iki parçada kesintisiz sürer. */
  I.denizBati = function (kutu, bolge) {
    const D = I.denizAg, q = D.geometry.parameters, W = q.width, B = q.height, x0 = D.position.x - W / 2, x1 = x0 + W, z0 = D.position.z - B / 2, z1 = z0 + B;
    const levha = (a, b, c, d, nx, nz) => {
      const P = [], U = [], N = [], X = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = a + (b - a) * i / nx, z = c + (d - c) * j / nz; P.push(x, 0, z); N.push(0, 1, 0); U.push((x - x0) / W, 1 - (z - z0) / B); if (i < nx && j < nz) { const v = j * (nx + 1) + i; X.push(v, v + nx + 1, v + 1, v + 1, v + nx + 1, v + nx + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); return g;
    };
    const m = D.material.clone(); m.map = D.material.map; denizParlat(m, bolge);
    const bati = new THREE.Mesh(levha(kutu.x0, kutu.x1, kutu.z0, kutu.z1, 20, 28), m); bati.renderOrder = 1; D.parent.add(bati);
    D.geometry = levha(kutu.x1, x1, z0, z1, 20, 28); D.rotation.set(0, 0, 0); D.position.set(0, 0, 0);
  };

  /* deniz: kıyıda sığ turkuaz, açıkta lacivert; güneş yansıması (dalgalı parıltı) ve yatık bakışta gökyüzü yansıması.
     Kıyı rengi bir kez hesaplanan küçük bir dokudan gelir; parıltı tek düzlemde birkaç sinüs: telefonda hafif. */
  function denizParlat(m, bolge) {   // bolge: Kanal İstanbul bağlanınca batı denizinin kendi kıyı rengi (H yerine)
    const h = bolge || H; let kd = null;
    if (h.d && h.nx > 1) {
      const sx = Math.max(1, Math.ceil(h.nx / 512)), W = Math.ceil(h.nx / sx), Hh = Math.ceil(h.nz / sx);
      const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), im = x.createImageData(W, Hh);
      for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
        const k = Math.min(h.nz - 1, j * sx) * h.nx + Math.min(h.nx - 1, i * sx), o = (j * W + i) * 4, d = h.d[k];
        const t = Math.min(1, Math.max(0, d / 28));   // 0…280 m: sığdan derine
        // sığ: turkuaz, derin: lacivert; alfa = karışım gücü
        im.data[o] = 70 + (24 - 70) * t; im.data[o + 1] = 168 + (70 - 168) * t; im.data[o + 2] = 168 + (110 - 168) * t;
        im.data[o + 3] = h.su[k] ? 255 * (0.6 * (1 - t) + 0.14 * t) : 150;
      }
      x.putImageData(im, 0, 0);
      kd = new THREE.CanvasTexture(c); kd.encoding = THREE.sRGBEncoding; if (I.KANAL || bolge) kd.flipY = false; kd.wrapS = kd.wrapT = THREE.ClampToEdgeWrapping;
    }
    const U = bolge ? Object.assign({}, I.denizU, { dzKiyi: { value: kd }, dzKiyiVar: { value: 1 }, dzKutu: { value: new THREE.Vector4(h.x0, h.z0, (h.nx - 1) * h.adim, (h.nz - 1) * h.adim) } }) : (I.denizU = {
      dzZaman: { value: 0 }, dzGunes: { value: new THREE.Vector3(0.45, 0.8, 0.3).normalize() },
      dzGunesRenk: { value: new THREE.Color('#fff4d6') }, dzGok: { value: new THREE.Color('#c9dced') }, dzParla: { value: 1 },
      dzKiyi: { value: kd }, dzKiyiVar: { value: kd ? 1 : 0 },
      dzKutu: { value: new THREE.Vector4(h.x0, h.z0, (h.nx - 1) * h.adim, (h.nz - 1) * h.adim) },
    });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 dzDP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  dzDP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 dzDP; uniform float dzZaman; uniform vec3 dzGunes; uniform vec3 dzGunesRenk; uniform vec3 dzGok; uniform float dzParla; uniform sampler2D dzKiyi; uniform float dzKiyiVar; uniform vec4 dzKutu;\n'
        + sh.fragmentShader
          .replace('#include <map_fragment>', '#include <map_fragment>\n  if (dzKiyiVar > 0.5) { vec4 kr = texture2D(dzKiyi, clamp((dzDP.xz - dzKutu.xy) / dzKutu.zw, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, kr.rgb, kr.a); }')
          .replace('#include <fog_fragment>', [
            'if (dzParla > 0.0) {',
            '  vec3 V = normalize(cameraPosition - dzDP); float uz = length(cameraPosition - dzDP); vec2 p = dzDP.xz; float t = dzZaman;',
            '  float g = 1.0 / (1.0 + uz * 0.012);',   // uzakta dalga söner: titreşim olmasın
            '  vec2 e = vec2(sin(p.x * 6.0 + t * 1.6) + sin(p.x * 2.3 - p.y * 3.1 + t * 1.1) * 1.4 + sin((p.x + p.y) * 13.0 + t * 2.7) * 0.5,',
            '                cos(p.y * 5.3 - t * 1.3) + sin(p.y * 2.7 + p.x * 1.9 + t * 0.9) * 1.4 + cos((p.x - p.y) * 11.0 - t * 2.3) * 0.5);',
            '  vec3 N = normalize(vec3(e.x * 0.045 * g, 1.0, e.y * 0.045 * g));',
            '  float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, dzGok, fr * 0.6);',
            '  float s = max(dot(reflect(-V, N), dzGunes), 0.0);',
            '  gl_FragColor.rgb += dzGunesRenk * (pow(s, 220.0) * 1.8 + pow(s, 20.0) * 0.16 + pow(s, 4.0) * 0.05);',
            '}',
            '#include <fog_fragment>'].join('\n'));
    };
    m.customProgramCacheKey = () => 'denizParilti';
  }

  // kentin yoğunluğu (0…1): güney yoğun, kuzey seyrek; Boğaz köyleri kıyıda
  function kentYogun(x, z) {
    const lat = LAT0 - z / MZ;
    const d = I.uzak(x, z) * I.OLCEK;
    if (lat < 41.06) return 1;
    if (lat < 41.12) return 0.7 - Math.min(0.3, d / 8000);
    if (lat < 41.185) return Math.max(0, 0.55 - d / 1800);
    return Math.max(0, 0.35 - d / 900);
  }
  function ormanMi(x, z, d) {
    const lat = LAT0 - z / MZ;
    if (PARKLAR.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2])) return true;
    return lat > 41.13 && kentYogun(x, z) < 0.12 && d * I.OLCEK > 250;
  }
  const PARKLAR = [];   // [x, z, yarıçap] — ağaçlık alanlar (koru, saray bahçesi)
  const parkEkle = (lat, lon, r) => { const q = I.P(lat, lon); PARKLAR.push([q[0], q[1], r]); };
  parkEkle(41.0135, 28.9815, 22);   // Gülhane Parkı
  parkEkle(41.0490, 29.0120, 45);   // Yıldız Parkı
  parkEkle(41.1075, 29.0505, 40);   // Emirgan Korusu
  parkEkle(41.0345, 29.0315, 30);   // Fethi Paşa Korusu
  parkEkle(41.0630, 29.0400, 22);   // Arnavutköy sırtı
  parkEkle(41.0860, 29.0610, 14);   // Göksu
  parkEkle(41.1330, 29.0750, 30);   // Tarabya sırtı
  parkEkle(41.1050, 29.0770, 35);   // Mihrabat Korusu

  /* ---------- kent dokusu: binalar, yalılar, ağaçlar ---------- */
  // boş bırakılacak daireler (simge yapı çevresi, köprü ayakları, yollar): 20 m'lik ızgarada tutulur, sorgu hızlı kalır
  const BOS_IZ = new Map(), BOS_H = 20;
  const bosKaydet = (q, x, z, r) => {
    for (let i = Math.floor((x - r) / BOS_H); i <= Math.floor((x + r) / BOS_H); i++) for (let j = Math.floor((z - r) / BOS_H); j <= Math.floor((z + r) / BOS_H); j++) {
      const k = i * 100003 + j; let l = BOS_IZ.get(k); if (!l) BOS_IZ.set(k, l = []); l.push(q);
    }
    return q;
  };
  I.bosBirak = (x, z, r) => bosKaydet([x, z, r], x, z, r);   // döner: daire (yarıçapı sonradan daraltılabilir)
  // döndürülmüş dikdörtgen boşluk (cami ve çevresi): merkez, yön (c = cos, sn = sin; yerel → dünya: x + lx·c + lz·sn, z − lx·sn + lz·c), yarı ölçüler
  I.bosDortgen = (x, z, c, sn, hx, hz) => bosKaydet({ x, z, c, sn, hx, hz }, x, z, Math.hypot(hx, hz));
  const dortgende = (q, x, z) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.sn) < q.hx && Math.abs(dx * q.sn + dz * q.c) < q.hz; };
  I.bosDortgende = (x, z) => { const l = BOS_IZ.get(Math.floor(x / BOS_H) * 100003 + Math.floor(z / BOS_H)); return !!l && l.some((q) => !q.length && dortgende(q, x, z)); };
  I.bosMu = (x, z, k = 1) => { const l = BOS_IZ.get(Math.floor(x / BOS_H) * 100003 + Math.floor(z / BOS_H)); return !!l && l.some((q) => q.length ? Math.hypot(x - q[0], z - q[1]) < q[2] * k : k > 0 && dortgende(q, x, z)); };
  const EVLER = [];  // çarpışma: { x0, x1, z0, z1, y0, ust }
  I.EVLER = EVLER;
  const AGACLAR = [];
  function kentKur(sahne) {
    if (window.IST_OSM && IST_OSM.sehirHazir && IST_OSM.sehirHazir()) {
      IST_OSM.sehirKur(I, sahne, EVLER);   // gerçek konumlu binalar, camiler, gökdelenler; ufuk silueti
      agaclarKur(sahne);
      return;
    }
    const kat = (I.YAPI / I.OLCEK) * 3.1 * 4;   // bir kat ≈ 3,1 m (gerçek) × ölçek ... maket
    const bloklar = [];
    const ADIM = 11;
    for (let z = H.z0 + 20; z < H.z0 + H.nz * H.adim - 20; z += ADIM) for (let x = H.x0 + 20; x < H.x0 + H.nx * H.adim - 20; x += ADIM) {
      const jx = x + (rnd() - 0.5) * 6, jz = z + (rnd() - 0.5) * 6;
      const d = I.uzak(jx, jz) * I.OLCEK; if (d < 35) continue;
      const zy = I.zemin(jx, jz); if (zy.su) continue;
      const ky = kentYogun(jx, jz); if (rnd() > ky) continue;
      if (I.bolgede(jx, jz)) continue;   // ayrıntılı bölgede gerçek binalar var
      if (ormanMi(jx, jz, d / I.OLCEK)) continue;
      if (I.bosMu(jx, jz)) continue;
      if (Math.hypot(jx, jz) < 30) continue;   // başlangıç pedi
      // eğim: tepenin yamacında temel gömülür
      const y0 = Math.min(zy.y, I.zemin(jx + 3, jz).y, I.zemin(jx - 3, jz).y, I.zemin(jx, jz + 3).y, I.zemin(jx, jz - 3).y) - 0.3;
      const lat = LAT0 - jz / MZ;
      const katS = lat < 41.07 ? 3 + Math.floor(rnd() * 5) : 2 + Math.floor(rnd() * 3);
      const w = 4 + rnd() * 4, dd = 4 + rnd() * 4, h = katS * 0.62 + (zy.y - y0);
      const aci = (rnd() - 0.5) * 0.5;
      // simge yapının kendi kutusuna giren blok dikilmez (Selimiye Kışlası'nın içinde bir blok duruyordu)
      if (window.IST_OSM && IST_OSM.yapiyaGirer) { const ca = Math.cos(aci), sa = Math.sin(aci); if (IST_OSM.yapiyaGirer([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [jx + u * w / 2 * ca + v * dd / 2 * sa, jz - u * w / 2 * sa + v * dd / 2 * ca]))) continue; }
      bloklar.push({ x: jx, z: jz, y0, w, d: dd, h, aci, cati: rnd() < (lat < 41.07 ? 0.45 : 0.75) });
    }
    // mahalle camileri: şehre serpiştirilmiş küçük kubbeler ve minareler (silüetin imzası)
    const camiler = [];
    for (const b of bloklar) {
      if (camiler.length >= 80 || rnd() > 0.05) continue;
      if (camiler.some((c) => Math.hypot(c.x - b.x, c.z - b.z) < 75)) continue;
      // köprü yolu, yapı ya da kablo üstünde kalmasın (minare tabliyeyi delmesin)
      if (I.ctx && I.ctx.KUTULAR.some((k) => k.x1 > b.x - 9 && k.x0 < b.x + 9 && k.z1 > b.z - 9 && k.z0 < b.z + 9)) continue;
      camiler.push({ x: b.x, z: b.z, y0: b.y0, aci: b.aci, s: 0.85 + rnd() * 0.4 });
    }
    for (let i = bloklar.length - 1; i >= 0; i--) if (camiler.some((c) => Math.hypot(c.x - bloklar[i].x, c.z - bloklar[i].z) < 9 * c.s)) bloklar.splice(i, 1);
    camilerKur(sahne, camiler);
    const renkler = ['#e8dcc4', '#f1e7d3', '#d9c4a5', '#e9d2c0', '#d8d6d0', '#efe4cf', '#cdb99a', '#e5cfb4', '#f3efe6', '#c9b8a6'];
    const n = bloklar.length;
    const evM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: pencereDoku(), emissive: '#ffc874', emissiveMap: pencereIsik(), emissiveIntensity: 0 });
    if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([evM, 1.1]);   // gece: pencerelerin bir kısmı yanar
    const govde = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), evM, n);
    const catiN = bloklar.filter((b) => b.cati).length;
    const catiG = new THREE.ConeGeometry(0.72, 1, 4); catiG.rotateY(PI / 4);
    const cati = new THREE.InstancedMesh(catiG, new THREE.MeshStandardMaterial({ color: '#b5553a', roughness: 0.8, flatShading: true }), catiN);
    const o = new THREE.Object3D(), c = new THREE.Color(); let ci = 0;
    bloklar.forEach((b, i) => {
      o.position.set(b.x, b.y0 + b.h / 2, b.z); o.rotation.set(0, b.aci, 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); govde.setMatrixAt(i, o.matrix);
      govde.setColorAt(i, c.set(renkler[(rnd() * renkler.length) | 0]).convertSRGBToLinear());
      if (b.cati) { o.position.set(b.x, b.y0 + b.h + 0.6, b.z); o.scale.set(b.w, 1.2, b.d); o.updateMatrix(); cati.setMatrixAt(ci, o.matrix); cati.setColorAt(ci, c.setHSL(0.03 + rnd() * 0.03, 0.55, 0.42 + rnd() * 0.1).convertSRGBToLinear()); ci++; }
      const r = Math.max(b.w, b.d) / 2;   // dönük kutu: çarpışmada biraz küçük alınır
      EVLER.push({ x0: b.x - r * 0.8, x1: b.x + r * 0.8, z0: b.z - r * 0.8, z1: b.z + r * 0.8, y0: b.y0, ust: b.y0 + b.h + (b.cati ? 0.5 : 0), ad: 'ev' });
    });
    govde.castShadow = false; govde.receiveShadow = true; sahne.add(govde, cati);
    I.binaSayisi = n;
    yalilarKur(sahne);
    agaclarKur(sahne);
  }
  function pencereIsik() {   // gece ışığı: yeni cephe dokusuyla aynı yerde, pencerelerin yaklaşık yarısı yanık, bazısında perde
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
    const yan = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (yan[j * 4 + i]) {
      const X = i * 32, Y = j * 32, sic = (i * 7 + j * 3) % 5;
      const gr = x.createLinearGradient(0, Y + 8, 0, Y + 24); gr.addColorStop(0, sic === 0 ? '#cfe2ff' : '#ffe0a8'); gr.addColorStop(1, sic === 0 ? '#9fb8e8' : '#ffc070');
      x.fillStyle = gr; x.fillRect(X + 10, Y + 8, 12, 16);
      if ((i + j) % 2) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(X + 10, Y + 8, 3, 16); x.fillRect(X + 19, Y + 8, 3, 16); }   // perde
      x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(X + 15, Y + 8, 2, 16); x.fillRect(X + 10, Y + 14, 12, 1);   // kayıt
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; return d;
  }
  function pencereIsikEski() {   // yalı dokusu için eski 4×4 düzen
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64);
    const yan = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (yan[j * 4 + i]) { x.fillStyle = (i + j) % 3 ? '#ffd08a' : '#fff1c9'; x.fillRect(i * 16 + 4, j * 16 + 5, 8, 8); }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; return d;
  }
  function camilerKur(sahne, camiler) {
    const n = camiler.length; if (!n) return;
    const tasM = I.malz('#e9e4d8'), kursunM = I.malz('#6c777e'), gece = I.ctx && I.ctx.isikMalz;
    const govdeG = new THREE.BoxGeometry(1, 1, 1);
    const kubbeG = new THREE.SphereGeometry(1, 14, 7, 0, PI * 2, 0, PI / 2);
    const kasnakG = new THREE.CylinderGeometry(1, 1, 1, 12);
    const minareG = new THREE.CylinderGeometry(0.3, 0.36, 1, 8);
    const serefeG = new THREE.CylinderGeometry(0.62, 0.5, 0.3, 10);
    const kulahG = new THREE.ConeGeometry(0.36, 1, 8);
    const parca = (G, M) => { const m = new THREE.InstancedMesh(G, M, n); sahne.add(m); return m; };
    const gov = parca(govdeG, tasM), kas = parca(kasnakG, tasM), kub = parca(kubbeG, kursunM), min = parca(minareG, tasM), ser = parca(serefeG, gece || tasM), kul = parca(kulahG, kursunM);
    gov.receiveShadow = true;
    const o = new THREE.Object3D();
    const koy = (m, i, x, y, z, sx, sy, sz, aci) => { o.position.set(x, y, z); o.rotation.set(0, aci, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
    camiler.forEach((c, i) => {
      const s = c.s, W = 7 * s, Hb = 3.2 * s, R = 2.9 * s, y = c.y0;
      koy(gov, i, c.x, y + Hb / 2, c.z, W, Hb, W, c.aci);
      koy(kas, i, c.x, y + Hb + 0.4 * s, c.z, R, 0.8 * s, R, 0);
      koy(kub, i, c.x, y + Hb + 0.8 * s, c.z, R, R * 0.95, R, 0);
      // minare: köşede, gövdenin yanında
      const ox = Math.cos(c.aci) * (W / 2 + 0.6) + Math.sin(c.aci) * (W / 2 - 0.6), oz = -Math.sin(c.aci) * (W / 2 + 0.6) + Math.cos(c.aci) * (W / 2 - 0.6);
      const mx = c.x + ox, mz = c.z + oz, Hm = 11 * s;
      koy(min, i, mx, y + Hm / 2, mz, s, Hm, s, 0);
      koy(ser, i, mx, y + Hm * 0.78, mz, s, s, s, 0);
      koy(kul, i, mx, y + Hm + 0.9 * s, mz, s, 1.8 * s, s, 0);
      const r = W / 2 * 0.85;
      EVLER.push({ x0: c.x - r, x1: c.x + r, z0: c.z - r, z1: c.z + r, y0: y, ust: y + Hb + 0.8 * s + R * 0.95, ad: 'cami' });
      EVLER.push({ x0: mx - 0.5, x1: mx + 0.5, z0: mz - 0.5, z1: mz + 0.5, y0: y, ust: y + Hm + 2.7 * s, ad: 'serefe' });
    });
    I.mahalleCamiSayisi = n; I.mahalleCamiler = camiler;
  }
  I.pencereDoku = () => pencereDoku(); I.pencereIsik = () => pencereIsik();
  function pencereDoku() {   // cephe: sıva, kat silmeleri, söveli pencereler, denizlik, cam yansıması, perde, ara ara balkon (18 Ara 2026)
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
    let t = 77; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;   // şehrin tohumuna dokunmasın
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);   // taban beyaz: duvar rengi köşe rengiyle çarpılır, kararmasın
    for (let k = 0; k < 90; k++) { x.fillStyle = 'rgba(' + (r() < 0.5 ? '255,255,255' : '120,110,100') + ',0.06)'; x.fillRect((r() * 128) | 0, (r() * 128) | 0, 2 + r() * 6, 1 + r() * 3); }   // sıva lekeleri
    for (let j = 0; j < 4; j++) { const Y = j * 32; x.fillStyle = '#e2dfda'; x.fillRect(0, Y + 30, 128, 2); }   // kat silmesi
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 6, 5);   // çatıların kullandığı boş köşe hep beyaz
    const balkon = [0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0], perde = [1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const X = i * 32, Y = j * 32, k = j * 4 + i;
      x.fillStyle = '#cfcac4'; x.fillRect(X + 7, Y + 5, 18, 22); x.fillStyle = '#ffffff'; x.fillRect(X + 8, Y + 6, 16, 20);   // söve
      x.fillStyle = '#9a958f'; x.fillRect(X + 9, Y + 7, 14, 18);   // pervaz gölgesi
      const gr = x.createLinearGradient(0, Y + 8, 0, Y + 24); gr.addColorStop(0, '#7f97ad'); gr.addColorStop(0.45, '#3d4f62'); gr.addColorStop(1, '#26303b');
      x.fillStyle = gr; x.fillRect(X + 10, Y + 8, 12, 16);   // cam: üstte gök yansıması
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.moveTo(X + 10, Y + 15); x.lineTo(X + 16, Y + 8); x.lineTo(X + 19, Y + 8); x.lineTo(X + 10, Y + 19); x.fill();   // parıltı
      if (perde[k]) { x.fillStyle = 'rgba(236,226,206,0.85)'; x.fillRect(X + 10, Y + 8, 3, 16); x.fillRect(X + 19, Y + 8, 3, 16); }
      x.fillStyle = '#f4f4f4'; x.fillRect(X + 15, Y + 8, 2, 16); x.fillRect(X + 10, Y + 14, 12, 1);   // kayıt
      x.fillStyle = '#ffffff'; x.fillRect(X + 7, Y + 25, 18, 2); x.fillStyle = '#b9b5b0'; x.fillRect(X + 7, Y + 27, 18, 1);   // denizlik
      if (balkon[k]) {   // balkon döşemesi ve korkuluk
        x.fillStyle = '#8f8a84'; x.fillRect(X + 3, Y + 27, 26, 2);
        x.fillStyle = 'rgba(55,58,62,0.9)'; x.fillRect(X + 3, Y + 18, 26, 1); x.fillRect(X + 3, Y + 18, 1, 9); x.fillRect(X + 28, Y + 18, 1, 9);
        for (let q = X + 6; q < X + 28; q += 3) x.fillRect(q, Y + 19, 1, 8);
      }
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 4; return d;
  }
  // yalılar: Boğaz kıyısında, suya bakan ahşap konaklar (iki-üç katlı, kırma çatılı, renkli)
  const YALI_BOLGE = [   // [başlangıç enlemi, bitiş enlemi, yaka]
    [41.0490, 41.0720, 'A'], [41.0770, 41.0840, 'A'], [41.0940, 41.1110, 'A'], [41.1170, 41.1560, 'A'], [41.1600, 41.1800, 'A'],
    [41.0330, 41.0420, 'S'], [41.0460, 41.0810, 'S'], [41.0850, 41.1080, 'S'], [41.1120, 41.1420, 'S'], [41.1500, 41.1760, 'S'],
  ];
  function yalilarKur(sahne) {
    const yer = [];
    const kiyi = (yaka) => (yaka === 'A' ? AVRUPA.filter((a) => a !== '|') : ASYA);
    for (const [l0, l1, yaka] of YALI_BOLGE) {
      const c = kiyi(yaka);
      for (let i = 0; i + 1 < c.length; i++) {
        const A = c[i], B = c[i + 1]; if (A[0] < l0 || A[0] > l1) continue;
        const a = I.P(A[0], A[1]), b = I.P(B[0], B[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
        for (let s = 3; s < L - 3; s += 7 + rnd() * 5) {
          let nx = tz, nz = -tx;   // içeri yönü: su olmayan taraf
          const px = a[0] + tx * s, pz = a[1] + tz * s;
          if (I.suMu(px + nx * 6, pz + nz * 6)) { nx = -nx; nz = -nz; }
          const x = px + nx * 4.2, z = pz + nz * 4.2;
          if (I.suMu(x, z) || I.bosMu(x, z) || I.bolgede(x, z)) continue;
          yer.push({ x, z, aci: Math.atan2(nx, nz), w: 4.5 + rnd() * 3, d: 3.2 + rnd() * 1.4, h: 1.6 + ((rnd() * 2) | 0) * 0.8 });
        }
      }
    }
    const n = yer.length;
    const renk = ['#8a3b2e', '#e9e1cf', '#c98a5b', '#f0d8a8', '#7a5a43', '#d9c3a0', '#a4b6b0', '#e8c9c2'];
    const yM = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9, map: yaliDoku(), emissive: '#ffc874', emissiveMap: pencereIsikEski(), emissiveIntensity: 0 });
    if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([yM, 0.9]);
    const gov = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), yM, n);
    const catiG = new THREE.ConeGeometry(0.74, 1, 4); catiG.rotateY(PI / 4);
    const cat = new THREE.InstancedMesh(catiG, I.malz('#7b3a2a', { flatShading: true }), n);
    const o = new THREE.Object3D(), c = new THREE.Color();
    yer.forEach((y, i) => {
      o.position.set(y.x, 0.4 + y.h / 2, y.z); o.rotation.set(0, y.aci, 0); o.scale.set(y.w, y.h, y.d); o.updateMatrix(); gov.setMatrixAt(i, o.matrix); gov.setColorAt(i, c.set(renk[(rnd() * renk.length) | 0]).convertSRGBToLinear());
      o.position.y = 0.4 + y.h + 0.45; o.scale.set(y.w, 0.9, y.d); o.updateMatrix(); cat.setMatrixAt(i, o.matrix);
      const r = Math.max(y.w, y.d) / 2 * 0.8;
      EVLER.push({ x0: y.x - r, x1: y.x + r, z0: y.z - r, z1: y.z + r, y0: 0, ust: 0.4 + y.h + 0.4, ad: 'yali' });
    });
    gov.receiveShadow = true; cat.castShadow = false; sahne.add(gov, cat);
    I.yaliSayisi = n;
  }
  function yaliDoku() {   // ahşap cephe: dikey tahtalar, kafesli pencereler, cumba
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 32);
    x.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 64; i += 3) x.fillRect(i, 0, 1, 32);
    x.fillStyle = 'rgba(35,40,45,0.6)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 16 + 4, 5, 7, 9); x.fillRect(i * 16 + 4, 19, 7, 9); }
    x.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 16 + 7, 5, 1, 9); x.fillRect(i * 16 + 7, 19, 1, 9); }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; return d;
  }
  function agaclarKur(sahne) {
    // ayrıntılı bölgelerin dışı: orman/park maskesinin hücrelerine (100 m) türlere göre ağaç; uzaktan görüldüğü için iri
    const yer = [], AG = window.IST_AGAC;
    const SINIR = I.KADEME === 'tam' ? 45000 : 14000;
    if (I.HARITA_DOKU && AG) {
      const HD = I.HARITA_DOKU;
      for (let z = H.z0; z < H.z0 + H.nz * H.adim; z += 10) for (let x = H.x0; x < H.x0 + H.nx * H.adim; x += 10) {
        const mk = IST_OSM.maske(x + 5, z + 5); if (!mk) continue;
        const n = mk === 2 ? 4 : 1.3;
        for (let k = 0; k < n; k++) {
          if (k + 1 > n && rnd() > n % 1) break;
          const px = x + rnd() * 10, pz = z + rnd() * 10;
          if (I.bolgede(px, pz) || I.bosMu(px, pz, 0.8)) continue;
          const zy = I.zemin(px, pz); if (zy.su) continue;
          const kuzey = pz < -1400;   // Belgrad ormanı ve Karadeniz yakası: daha çok meşe ve çam
          yer.push({ x: px, z: pz, y: zy.y, s: 0.7 + rnd() * 0.6, tur: AG.sec(mk === 2 ? (kuzey ? 'orman' : 'koru') : 'sokak') });
        }
      }
    }
    // kent içine seyrek ağaç
    for (let i = 0; i < 30000 && yer.length < SINIR; i++) {
      const x = H.x0 + rnd() * H.nx * H.adim, z = H.z0 + rnd() * H.nz * H.adim;
      const zy = I.zemin(x, z); if (zy.su) continue;
      const d = I.uzak(x, z); if (d * I.OLCEK < 30) continue;
      if (rnd() > 0.12 || I.bosMu(x, z, 0.8) || Math.hypot(x, z) < 14 || I.bolgede(x, z)) continue;
      yer.push({ x, z, y: zy.y, s: 0.7 + rnd() * 0.6, tur: AG ? AG.sec('sokak') : 0 });
    }
    for (let i = yer.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = yer[i]; yer[i] = yer[j]; yer[j] = t; }
    if (yer.length > SINIR) yer.length = SINIR;
    if (AG) { AG.kur(I, sahne, yer, AGACLAR, I.KADEME === 'tam'); return; }
  }

  /* ---------- şarj pedleri: iskelelerin yanında; inince batarya dolar ---------- */
  I.PEDLER = [];
  const PED_YER = [
    ['Sarayburnu', 41.0158, 28.9840], ['Beşiktaş', 41.0418, 29.0055], ['Bebek', 41.0775, 29.0418], ['Emirgan', 41.1060, 29.0535],
    ['Sarıyer', 41.1675, 29.0525], ['Rumeli Feneri', 41.2320, 29.1080], ['Üsküdar', 41.0262, 29.0172], ['Kandilli', 41.0742, 29.0625],
    ['Kanlıca', 41.0995, 29.0690], ['Beykoz', 41.1330, 29.0985], ['Anadolu Kavağı', 41.1770, 29.0915], ['Kadıköy', 40.9905, 29.0235],
  ];
  function pedlerKur(sahne) {
    const pedM = I.malz('#2f3640'), cizgi = new THREE.MeshBasicMaterial({ color: '#3ddc97' });
    for (const [ad, la, lo] of PED_YER) {
      let [x, z] = I.P(la, lo);
      if (ad === 'Sarayburnu') { x = 0; z = 0; } else {
        // kıyıdan 6 m içeri: kuru yerde dur
        for (let k = 0; k < 30 && (I.suMu(x, z) || kiyiUzak(x, z) < 5); k++) {
          let en = null; for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const ax = x + Math.cos(a * PI / 4) * 3, az = z + Math.sin(a * PI / 4) * 3; const dd = I.suMu(ax, az) ? -1 : kiyiUzak(ax, az); if (!en || dd > en[2]) en = [ax, az, dd]; }
          x = en[0]; z = en[1];
        }
      }
      const y = ad === 'Sarayburnu' ? 0.05 : I.dogalYuk(x, z);
      I.duzle(x, z, ad === 'Sarayburnu' ? 14 : 8, ad === 'Sarayburnu' ? 30 : 20, y);
      I.bosBirak(x, z, 9);
      if (ad !== 'Sarayburnu') {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.16, 32), pedM); m.position.set(x, y + 0.08, z); m.receiveShadow = true; sahne.add(m);
        const h = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.08, 6, 40), cizgi); h.rotation.x = PI / 2; h.position.set(x, y + 0.18, z); sahne.add(h);
        const s = I.yaziKart('⚡ ' + ad, '#3ddc97'); s.position.set(x, y + 0.2, z); s.rotation.x = -PI / 2; s.scale.set(3.4, 0.85, 1); sahne.add(s);
      }
      I.PEDLER.push({ ad, x, z, y: ad === 'Sarayburnu' ? 0.05 : y + 0.16, r: 2.4 });
    }
  }
  I.yaziKart = function (metin, renk) {   // yere yatırılmış yazı (ped adı)
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, 512, 128);
    x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = renk; x.fillText(metin, 256, 66);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding;
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false }));
  };

  /* ---------- isim etiketleri: yaklaşınca yapının üstünde belirir ---------- */
  const ETIKET = [];
  function etiketYap(metin) {
    const c = document.createElement('canvas'); const x = c.getContext('2d'); x.font = 'bold 44px system-ui, sans-serif';
    const w = Math.ceil(x.measureText(metin).width) + 44; c.width = w; c.height = 72;
    x.font = 'bold 44px system-ui, sans-serif';
    x.fillStyle = 'rgba(12,20,21,0.82)'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, 72, 18) : x.rect(0, 0, w, 72); x.fill();
    x.fillStyle = '#ffb04a'; x.fillRect(0, 0, 8, 72);
    x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.fillText(metin, 26, 38);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: d, depthTest: false, transparent: true, fog: false }));
    s.userData.oran = w / 72; s.renderOrder = 5; return s;
  }

  /* ---------- KÂŞİF KARTLARI: tarih, benzetme, küçük soru ---------- */
  // y: kartın yerleştiği yapının adı (IST_YAPILAR'daki anahtar); konum yapıdan gelir
  I.KARTLAR = [
    { id: 'bogaz', ad: 'İstanbul Boğazı', yil: 'Karadeniz ile Marmara arası', r: 60,
      metin: 'Boğaz yaklaşık 31 km uzunluğunda; en dar yeri Rumeli Hisarı ile Anadolu Hisarı arası, 700 metre kadar. Bu maket 1:10 ölçekli: Boğaz burada 3 km.',
      benzetme: 'Boğaz iki katlı bir nehir gibi: üstte az tuzlu Karadeniz suyu güneye, altta daha tuzlu ve ağır Marmara suyu kuzeye akar.',
      soru: 'Boğaz\'ın en dar yeri yaklaşık kaç metre?', siklar: ['700 m', '7 km', '70 m'], dogru: 0 },
    { id: 'ayasofya', ad: 'Ayasofya', yil: '537', r: 45,
      metin: 'Bizans imparatoru Justinianus yaptırdı; 537\'de açıldı. 1453\'te Fatih Sultan Mehmed camiye çevirdi, minareler sonradan eklendi. 1934\'te müze oldu, 2020\'den beri yeniden cami.',
      benzetme: 'Kubbe, tabanındaki 40 pencerenin ışık şeridi üstünde havada duruyormuş gibi görünür: ışıktan bir taç gibi.',
      soru: 'Ayasofya yaklaşık kaç yaşında?', siklar: ['500 yıl', '1500 yıl', '150 yıl'], dogru: 1 },
    { id: 'sultanahmet', ad: 'Sultanahmet Camii', yil: '1609–1617', r: 45,
      metin: 'Sultan I. Ahmed yaptırdı, mimarı Sedefkâr Mehmed Ağa. İçindeki binlerce mavi tonlu İznik çinisi yüzünden dünyada "Mavi Cami" diye de bilinir.',
      benzetme: 'Kubbeler bir şelale gibi basamak basamak iner: önce yarım kubbeler, sonra küçük kubbeler, en altta duvarlar.',
      soru: 'Sultanahmet Camii\'nin kaç minaresi var?', siklar: ['4', '2', '6'], dogru: 2 },
    { id: 'ayairini', ad: 'Aya İrini', yil: '548', r: 12,
      metin: 'Topkapı Sarayı\'nın ilk avlusunda, Ayasofya\'nın hemen kuzeyinde duran Bizans kilisesi. Justinianus 548\'de yeniden yaptırdı. Fetihten sonra camiye çevrilmedi; uzun süre cephanelik, sonra müze oldu. Bugün içi gezilebilir ve konserlere ev sahipliği yapar. İçeri batıdaki kapılardan girebilirsin.',
      benzetme: 'Ayasofya\'nın sade giyinmiş küçük kardeşi gibi: aynı dönemde, aynı imparatorun emriyle yapıldı ama içinde altın mozaik yerine düz sıva var.',
      soru: 'Aya İrini hangi sarayın avlusunda kalır?', siklar: ['Topkapı Sarayı', 'Dolmabahçe Sarayı', 'Çırağan Sarayı'], dogru: 0 },
    { id: 'topkapi', ad: 'Topkapı Sarayı', yil: '1460\'lar–1478', r: 55,
      metin: 'Fatih Sultan Mehmed yaptırdı. Yaklaşık 400 yıl Osmanlı padişahlarının evi ve devletin yönetim merkezi oldu. 1924\'ten beri müze.',
      benzetme: 'Saray tek bir bina değil, iç içe avlulardan oluşan küçük bir şehir: her kapıdan geçtikçe daha özel bir avluya girilir.',
      soru: 'Topkapı Sarayı\'nı kim yaptırdı?', siklar: ['Kanuni', 'Fatih', 'Abdülmecid'], dogru: 1 },
    { id: 'suleymaniye', ad: 'Süleymaniye Camii', yil: '1550–1557', r: 50,
      metin: 'Kanuni Sultan Süleyman yaptırdı, mimarı Mimar Sinan. Caminin çevresinde medreseler, hastane (darüşşifa), aşevi (imaret) ve hamamdan oluşan bir külliye var.',
      benzetme: 'Külliye bir mahalle gibi: ortada cami, çevresinde okul, hastane ve aşevi. Sinan kandillerin isini bir odada toplatıp mürekkep yaptırdı diye anlatılır.',
      soru: 'Süleymaniye\'nin mimarı kim?', siklar: ['Mimar Sinan', 'Sedefkâr Mehmed Ağa', 'Balyan ailesi'], dogru: 0 },
    { id: 'yenicami', ad: 'Yeni Cami', yil: '1597–1665', r: 40,
      metin: 'Safiye Sultan başlattı, yarım kaldı; 60 yıldan uzun süre sonra Turhan Hatice Sultan tamamlattı. Eminönü meydanında, Galata Köprüsü\'nün başında.',
      benzetme: '"Yeni" adı sizi yanıltmasın: 360 yaşında. Adı, yapıldığı yıllarda yeni olduğundan kalmış.',
      soru: 'Yeni Cami kaç yılda bitti?', siklar: ['6 yıl', '68 yıl', '1 yıl'], dogru: 1 },
    { id: 'galata', ad: 'Galata Kulesi', yil: '1348', r: 35,
      metin: 'Cenevizliler yaptı. Yangın gözetleme kulesi olarak da kullanıldı. Evliya Çelebi\'nin anlattığına göre 17. yüzyılda Hezarfen Ahmed Çelebi, taktığı kanatlarla bu kuleden atlayıp Üsküdar\'a süzüldü.',
      benzetme: 'Hezarfen\'in uçuşu bir planör uçuşu gibiydi: motor yok, yükseklikten aldığı enerjiyle süzüldü. Senin dronun ise pervanelerle havada kalıyor.',
      soru: 'Hezarfen hangi yakaya süzüldü?', siklar: ['Üsküdar (Asya)', 'Eminönü', 'Sarıyer'], dogru: 0 },
    { id: 'kizkulesi', ad: 'Kız Kulesi', yil: 'Bizans\'tan bugüne', r: 30,
      metin: 'Küçük bir adacığın üstünde. Yüzyıllar boyunca gözetleme yeri ve deniz feneri oldu; bugünkü yapı büyük ölçüde 18. ve 19. yüzyıl onarımlarından kalma.',
      benzetme: 'Fener, gemiler için gece yanan bir trafik ışığı gibi: "Buradayım, dikkat et" der.',
      soru: 'Kız Kulesi uzun yıllar ne olarak kullanıldı?', siklar: ['Deniz feneri', 'Köprü ayağı', 'Saat kulesi'], dogru: 0 },
    { id: 'dolmabahce', ad: 'Dolmabahçe Sarayı', yil: '1843–1856', r: 55,
      metin: 'Sultan Abdülmecid yaptırdı, mimarları Balyan ailesinden. Padişahlar Topkapı\'dan buraya taşındı. Atatürk 10 Kasım 1938\'de burada vefat etti; odasındaki saat 9.05\'i gösterir.',
      benzetme: 'Adı haritadan geliyor: burası eskiden küçük bir koydu, deniz doldurularak bahçe yapıldı. "Dolma bahçe" yani doldurulmuş bahçe.',
      soru: 'Sarayın adı nereden geliyor?', siklar: ['Doldurulmuş deniz', 'Dolma yemeği', 'Dolu bir bahçe'], dogru: 0 },
    { id: 'ciragan', ad: 'Çırağan Sarayı', yil: '1863–1871', r: 45,
      metin: 'Sultan Abdülaziz yaptırdı. 1910\'da Meclis binası olarak kullanılırken yandı, uzun yıllar harabe kaldı, sonra onarıldı.',
      benzetme: 'Adı "çırağ" yani meşale, kandil sözcüğünden: burada eskiden geceleri kandillerle şenlikler yapılırdı.',
      soru: '"Çırağ" ne demek?', siklar: ['Meşale, kandil', 'Çırak', 'Bahçe'], dogru: 0 },
    { id: 'ortakoy', ad: 'Ortaköy Camii', yil: '1854–1856', r: 35,
      metin: 'Sultan Abdülmecid yaptırdı; mimarı Nigoğos Balyan. Asıl adı Büyük Mecidiye Camii. Barok ve rokoko süslemeli neo-barok bir yapı: cephelerde duvara gömülü yivli sütunlar, iki sıra büyük kemerli pencere, kara tarafında iki katlı hünkâr kasrı, ince gövdeli iki minare. Minarelerin ucunda klasik camilerdeki kurşun külah yok: basamak basamak incelen taş bir uç var.',
      benzetme: 'Tek kubbeli ve yüksek pencereli: içi bir fener gibi aydınlıktır, deniz ışığı duvarlarda oynar.',
      soru: 'Ortaköy Camii\'nin asıl adı?', siklar: ['Büyük Mecidiye', 'Yeni Cami', 'Nusretiye'], dogru: 0 },
    { id: 'kopru1', ad: '15 Temmuz Şehitler Köprüsü', yil: '1973', r: 70,
      metin: 'Boğaz\'ın ilk köprüsü; Avrupa ile Asya\'yı ilk kez karadan bağladı. Ana açıklığı 1074 metre. 2016\'dan beri adı 15 Temmuz Şehitler Köprüsü.',
      benzetme: 'Asma köprü bir çamaşır ipi gibi: kalın kablolar iki kuleye asılır, yol da kablolardan sarkan ince askılara. Yükü kuleler ve karadaki beton ankrajlar taşır.',
      soru: 'Asma köprüde yolu ne taşır?', siklar: ['Denizdeki ayaklar', 'Kablolar ve askılar', 'Balonlar'], dogru: 1 },
    { id: 'kopru2', ad: 'Fatih Sultan Mehmet Köprüsü', yil: '1988', r: 70,
      metin: 'Boğaz\'ın ikinci köprüsü; ana açıklığı 1090 metre. Fatih\'in 1452\'de Rumeli Hisarı\'nı yaptırdığı dar yerin hemen kuzeyinde.',
      benzetme: 'İki hisar ile köprü yan yana: biri 570 yıl önce Boğaz\'ı kapatmak için, öteki bugün iki yakayı birleştirmek için yapıldı.',
      soru: 'Hangisi daha eski?', siklar: ['FSM Köprüsü', 'Rumeli Hisarı', 'İkisi aynı yaşta'], dogru: 1 },
    { id: 'kopru3', ad: 'Yavuz Sultan Selim Köprüsü', yil: '2016', r: 80,
      metin: 'Boğaz\'ın Karadeniz ağzındaki üçüncü köprü. Hem asma hem eğik askılı (karma) bir köprü; kuleleri 300 metreyi aşar. Üstünden demiryolu geçebilecek biçimde tasarlandı.',
      benzetme: 'Eğik askılar kuleden yelpaze gibi açılır; yolu doğrudan kuleye bağlar. Ortadaki kısım ise klasik asma köprü gibi kablodan sarkar.',
      soru: 'Bu köprünün türü?', siklar: ['Kemer', 'Karma (asma + eğik askılı)', 'Yüzer köprü'], dogru: 1 },
    { id: 'rumelihisari', ad: 'Rumeli Hisarı', yil: '1452', r: 50,
      metin: 'Fatih Sultan Mehmed, İstanbul\'un fethinden önce Boğaz\'ın en dar yerine yaptırdı; yaklaşık 4,5 ayda bitti. Üç büyük kulesi Saruca Paşa, Halil Paşa ve Zağanos Paşa\'nın adıyla anılır.',
      benzetme: 'Karşısındaki Anadolu Hisarı ile birlikte bir kapının iki kanadı gibi: Boğaz\'dan geçen gemiler iki hisarın arasından geçmek zorundaydı.',
      soru: 'Rumeli Hisarı kaç ayda yapıldı?', siklar: ['4,5 ay', '4,5 yıl', '45 gün'], dogru: 0 },
    { id: 'anadoluhisari', ad: 'Anadolu Hisarı', yil: '1390\'lar', r: 40,
      metin: 'Yıldırım Bayezid yaptırdı; Rumeli Hisarı\'ndan yaklaşık 60 yıl önce. Göksu Deresi\'nin denize döküldüğü yerde.',
      benzetme: 'Satrançta önce bir taş sürüp yer tutmak gibi: dedenin koyduğu taşın karşısına torun ikinci taşı koydu.',
      soru: 'Anadolu Hisarı\'nı kim yaptırdı?', siklar: ['Fatih', 'Yıldırım Bayezid', 'Abdülaziz'], dogru: 1 },
    { id: 'beylerbeyi', ad: 'Beylerbeyi Sarayı', yil: '1861–1865', r: 45,
      metin: 'Sultan Abdülaziz yaptırdı. Yazlık saray ve yabancı konukları ağırlama yeri olarak kullanıldı. Deniz kıyısında iki küçük köşkü var.',
      benzetme: 'Bir misafirhane gibi: devletin önemli konukları yazın burada ağırlanırdı.',
      soru: 'Beylerbeyi Sarayı hangi yakada?', siklar: ['Avrupa', 'Asya (Anadolu)', 'Adalar'], dogru: 1 },
    { id: 'kuleli', ad: 'Kuleli Askerî Lisesi', yil: '1845', r: 40,
      metin: 'Çengelköy kıyısında, iki kuleli büyük yapı. 1845\'ten beri askerî okul olarak bilinir; Boğaz\'ın en tanınan siluetlerinden.',
      benzetme: 'İki kulesi iki nöbetçi gibi Boğaz\'ı izler.',
      soru: 'Kuleli hangi semtte?', siklar: ['Çengelköy', 'Bebek', 'Karaköy'], dogru: 0 },
    { id: 'haydarpasa', ad: 'Haydarpaşa Garı', yil: '1908', r: 45,
      metin: 'Anadolu ve Bağdat demiryolunun başlangıç istasyonu olarak yapıldı. Deniz kıyısındaki dolgu zemine oturduğu için altına uzun ahşap kazıklar çakıldığı anlatılır.',
      benzetme: 'Anadolu\'dan gelen trenlerin İstanbul\'a açılan kapısı: yolcu trenden iner, vapura biner, karşıya geçer.',
      soru: 'Haydarpaşa ne yapısı?', siklar: ['Tren garı', 'Saray', 'Kale'], dogru: 0 },
    // 2. aşama
    { id: 'vapurlar', ad: 'Boğaz vapurları', yil: '1851\'den beri', r: 30,
      metin: 'İstanbul\'da düzenli vapur seferleri 1851\'de kurulan Şirket-i Hayriye ile başladı. Bugün de vapurlar iki yaka arasında her gün on binlerce yolcu taşır. Bu maketteki vapurlar da gerçek hatlarda iskeleden iskeleye gidiyor.',
      benzetme: 'Vapur, denizin otobüsü gibi: durakları iskeleler. İstersen güvertesine in, vapurla birlikte karşıya geç.',
      soru: 'Düzenli vapur seferleri hangi yüzyılda başladı?', siklar: ['19. yüzyıl', '15. yüzyıl', '21. yüzyıl'], dogru: 0 },
    { id: 'halic', ad: 'Haliç', yil: '1453', r: 45,
      metin: 'Boynuz biçimli bu koya Altın Boynuz da denir. 1453\'te Bizans, Haliç\'in ağzını kalın bir zincirle kapattı. Fatih Sultan Mehmed de gemilerini yağlanmış kızaklar üstünde karadan, Galata\'nın arkasındaki tepelerden yürüterek Haliç\'e indirdi.',
      benzetme: 'Kapı kilitliyse duvardan atla: zincir denizi kapatınca gemiler karadan yürüdü.',
      soru: 'Fatih\'in gemileri Haliç\'e nasıl girdi?', siklar: ['Zinciri kırarak', 'Karadan yürütülerek', 'Denizin altından'], dogru: 1 },
    { id: 'hipodrom', ad: 'Hipodrom ve Dikilitaş', yil: 'MÖ 1450 / MS 390', r: 30,
      metin: 'Bizans\'ın araba yarışı alanıydı. Ortadaki Dikilitaş Mısır\'da yaklaşık 3500 yıl önce yapıldı; imparator Theodosius 390\'da buraya diktirdi. Yanında tunç Yılanlı Sütun ve taş örgü Örme Dikilitaş, kuzey ucunda Alman Çeşmesi var.',
      benzetme: 'Hipodrom, Bizans\'ın stadyumu gibiydi: Dikilitaş da yarış pistinin ortasındaki dönüş direği hizasında duruyordu.',
      soru: 'Dikilitaş nereden getirildi?', siklar: ['Mısır', 'Roma', 'Bursa'], dogru: 0 },
    { id: 'kapalicarsi', ad: 'Kapalıçarşı', yil: '1460\'lar', r: 35,
      metin: 'Fatih Sultan Mehmed döneminde iki kubbeli bedestenle başladı, yüzyıllar içinde büyüyüp 60\'tan fazla sokağı ve binlerce dükkânı olan dünyanın en eski kapalı çarşılarından biri oldu.',
      benzetme: 'Çatısı olan bir şehir gibi: yağmur yağsa da alışveriş sürer. Bugünkü alışveriş merkezlerinin dedesi.',
      soru: 'Kapalıçarşı\'nın çatısında ne var?', siklar: ['Kubbeler', 'Cam kule', 'Bahçe'], dogru: 0 },
    { id: 'beyazit', ad: 'Beyazıt Kulesi', yil: '1828', r: 30,
      metin: 'Sultan II. Mahmud yaptırdı. Şehrin tepelerinden birinde yangın gözetleme kulesiydi: bekçiler yangın görünce gündüz sepetler, gece fenerlerle hangi semtte olduğunu haber verirdi. Bugün İstanbul Üniversitesi\'nin bahçesinde.',
      benzetme: 'Eski İstanbul\'un itfaiye radarı gibi: ahşap evlerin çok olduğu şehirde yangını erken görmek hayat kurtarırdı.',
      soru: 'Kule ne için yapıldı?', siklar: ['Yangın gözetlemek', 'Su depolamak', 'Saat göstermek'], dogru: 0 },
    { id: 'camlica', ad: 'Büyük Çamlıca Camii', yil: '2019', r: 40,
      metin: 'Çamlıca Tepesi\'nde, Asya yakasında; Türkiye\'nin en büyük camisi. Ana kubbesi 72 metre, altı minaresi var. Klasik Osmanlı mimarisinin kubbe ve yarım kubbe düzenini bugünün yapı teknikleriyle sürdürür.',
      benzetme: 'Tepedeki cami, uzaktan bakınca şehrin üstüne konmuş bir taç gibi görünür.',
      soru: 'Büyük Çamlıca Camii\'nin kaç minaresi var?', siklar: ['6', '4', '2'], dogru: 0 },
    { id: 'camlicakule', ad: 'Çamlıca Kulesi', yil: '2021', r: 30,
      metin: 'İstanbul\'un en yüksek yapısı: anteniyle yerden 369 metre, deniz seviyesinden 587 metre. Radyo ve televizyon yayınlarını şehre dağıtır; ortasında seyir terasları ve restoranlar var. İçine girip seyir katına çıkabilir, en tepeye de inebilirsin.',
      benzetme: 'Tepedeki onlarca anten yerine tek bir dev anten: dağınık musluklar yerine tek bir büyük çeşme gibi.',
      soru: 'Çamlıca Kulesi deniz seviyesinden yaklaşık kaç metre yükselir?', siklar: ['587 metre', '87 metre', '5870 metre'], dogru: 0 },
    { id: 'bozdogan', ad: 'Bozdoğan Kemeri', yil: '4. yüzyıl', r: 45,
      metin: 'Roma imparatoru Valens döneminde bitirilen su kemeri. Şehrin dışındaki kaynaklardan gelen suyu vadinin üstünden geçirip şehre ulaştırıyordu; Osmanlı döneminde de onarılıp kullanıldı.',
      benzetme: 'Bir köprü ama üstünden insan değil su geçer. Pompa yok: su, hafif eğimli kanalda yerçekimiyle akar.',
      soru: 'Kemerin üstünden ne geçerdi?', siklar: ['Su', 'Tren', 'Kervan'], dogru: 0 },
    { id: 'fatih', ad: 'Fatih Camii', yil: '1463–1470 (yeniden 1771)', r: 40,
      metin: 'Fatih Sultan Mehmed fethin ardından yaptırdı; çevresinde medreseler, hastane, aşevi ve kütüphaneden oluşan büyük bir külliye kurdu. 1766 depreminde yıkıldı, bugünkü cami yeniden yapılan yapıdır. Fatih\'in türbesi de buradadır.',
      benzetme: 'Külliye, fethedilen şehrin yeni mahalle merkezi gibiydi: okulu, hastanesi, aşevi bir arada.',
      soru: 'İlk Fatih Camii neden yıkıldı?', siklar: ['Deprem', 'Sel', 'Savaş'], dogru: 0 },
    { id: 'yavuzselim', ad: 'Yavuz Sultan Selim Camii', yil: '1522', r: 35,
      metin: 'Kanuni Sultan Süleyman, babası Yavuz Sultan Selim adına tamamlattı. Haliç\'e bakan tepede, tek ve büyük kubbesiyle sade bir cami.',
      benzetme: 'Tek kubbe, tek bir büyük şemsiye gibi bütün harimi örter.',
      soru: 'Camiyi kim tamamlattı?', siklar: ['Kanuni', 'Fatih', 'II. Mahmud'], dogru: 0 },
    { id: 'sehzade', ad: 'Şehzade Mehmed Camii', yil: '1548', r: 38,
      metin: 'Kanuni Sultan Süleyman, genç yaşta ölen oğlu Şehzade Mehmed için Mimar Sinan\'a yaptırdı. Sinan\'ın ilk büyük selâtin camisi; kendisi "çıraklık eserim" der. Avlusu harimi kadar geniştir, iki minaresi çift şerefelidir.',
      benzetme: 'Çıraklık eseri, bir ustanın ilk büyük sınavı gibi: Sinan burada öğrendiklerini sonra Süleymaniye ve Selimiye\'de büyüttü.',
      soru: 'Şehzade Camii kimin anısına yapıldı?', siklar: ['Şehzade Mehmed', 'Fatih Sultan Mehmed', 'Yavuz Sultan Selim'], dogru: 0 },
    { id: 'beyazitcami', ad: 'Beyazıt Camii', yil: '1506', r: 38,
      metin: 'Sultan II. Bayezid yaptırdı; İstanbul\'da ayakta duran en eski sultan camisidir. Beyazıt Meydanı\'na bakar; minareleri iki yandaki kanatların uçlarında, birbirinden çok uzakta durur. Avlusundaki güvercinler yüzünden "Güvercinli Cami" diye de bilinir.',
      benzetme: 'İki uzak minare, meydana açılmış iki kol gibi: aradaki cami de meydanı kucaklar.',
      soru: 'Beyazıt Camii\'nin halk arasındaki adlarından biri nedir?', siklar: ['Güvercinli Cami', 'Mavi Cami', 'İskele Camii'], dogru: 0 },
    { id: 'nuruosmaniye', ad: 'Nuruosmaniye Camii', yil: '1755', r: 32,
      metin: 'Kapalıçarşı\'nın hemen yanında, İstanbul\'un ilk barok camisi. I. Mahmud başlattı, III. Osman bitirdi. Avlusu at nalı biçimindedir, tek büyük kubbesi şehrin en büyüklerindendir.',
      benzetme: 'Çarşıdan çıkıp avluya girmek, kalabalık bir sokaktan sessiz bir bahçeye adım atmak gibi.',
      soru: 'Nuruosmaniye Camii hangi çarşının yanındadır?', siklar: ['Kapalıçarşı', 'Mısır Çarşısı', 'Arasta Çarşısı'], dogru: 0 },
    { id: 'laleli', ad: 'Laleli Camii', yil: '1763', r: 26,
      metin: 'Sultan III. Mustafa\'nın yaptırdığı barok cami, Ordu Caddesi\'nin kıyısında yüksek bir sekinin üstündedir. Sekinin altındaki dükkânlar ve çarşı caminin giderlerini karşılamak için yapıldı.',
      benzetme: 'Alt katı dükkân, üst katı ibadet yeri: bina kendi masrafını kendi çıkarır.',
      soru: 'Laleli Camii\'ni hangi padişah yaptırmıştır?', siklar: ['III. Mustafa', 'II. Bayezid', 'IV. Murad'], dogru: 0 },
    { id: 'mihrimah', ad: 'Mihrimah Sultan Camii (Üsküdar)', yil: '1548', r: 30,
      metin: 'Kanuni\'nin kızı Mihrimah Sultan için Mimar Sinan yaptı. Üsküdar iskelesinin hemen önünde olduğu için İskele Camii de denir. Önündeki geniş son cemaat yeri yolculara gölge olurdu.',
      benzetme: 'İskeledeki bekleme salonu gibi: vapur bekleyenler revakın altında dinlenirdi.',
      soru: 'Halk arasındaki adı ne?', siklar: ['İskele Camii', 'Mavi Cami', 'Yeni Cami'], dogru: 0 },
    { id: 'semsipasa', ad: 'Şemsi Paşa Camii', yil: '1580', r: 25,
      metin: 'Mimar Sinan\'ın Üsküdar kıyısındaki küçük ve zarif eseri; deniz kenarında, medresesiyle birlikte. Kubbesine kuşların konmadığı rivayet edilir; bunun kıyıdaki rüzgârla ilgili olduğu düşünülür.',
      benzetme: 'Büyük usta küçük işi de özenle yapar: Sinan\'ın cep boyu bir şaheseri.',
      soru: 'Şemsi Paşa Camii nerede?', siklar: ['Üsküdar kıyısında', 'Sarıyer\'de', 'Eminönü\'nde'], dogru: 0 },
    { id: 'yenivalide', ad: 'Yeni Valide Camii (Üsküdar)', yil: '1710', r: 28,
      metin: 'Sultan III. Ahmed, annesi Gülnuş Emetullah Sultan için yaptırdı. Ağaçlı avlusunda sekizgen bir şadırvan, avlunun köşesinde mermer bir çeşme ve Gülnuş Sultan\'ın üstü açık, tunç kafesli türbesi vardır.',
      benzetme: 'Avlusu bir bahçe gibi: çınarların gölgesinde şadırvan, köşede çeşme, cami bahçenin ortasında.',
      soru: 'Bu camiyi kim yaptırdı?', siklar: ['III. Ahmed', 'Kanuni', 'Fatih'], dogru: 0 },
    { id: 'atikvalide', ad: 'Atik Valide Camii', yil: '1571–1586', r: 32,
      metin: 'Mimar Sinan\'ın Üsküdar\'daki büyük külliyesi; Nurbanu Sultan için yapıldı, 1571\'de başlanıp 1586\'da bitti. Geniş, revaklı bir avlusu ve iki minaresi vardır.',
      benzetme: 'Bir külliye küçük bir mahalle gibidir: cami ortada, okulu ve öbür binaları çevresinde.',
      soru: 'Atik Valide Camii\'ni kim yaptı?', siklar: ['Mimar Sinan', 'Balyan ailesi', 'Mimar Kemaleddin'], dogru: 0 },
    { id: 'cinili', ad: 'Çinili Camii', yil: '1640', r: 22,
      metin: 'Kösem Sultan yaptırdı. Duvarla çevrili avlusunda üstü örtülü bir şadırvan vardır; çevresinde medrese, sıbyan mektebi ve hamam bulunur. Adını içindeki çinilerden alır.',
      benzetme: 'Küçük bir mücevher kutusu gibi: dışı sade, içi mavi çinilerle parlar.',
      soru: 'Camiye adını veren nedir?', siklar: ['Çinileri', 'Minaresi', 'Saati'], dogru: 0 },
    { id: 'nusretiye', ad: 'Nusretiye Camii', yil: '1826', r: 28,
      metin: 'Sultan II. Mahmud yaptırdı; mimarı Krikor Balyan. Adı "zafer" anlamına gelen nusret sözcüğünden. Batı etkili barok süslemeleri ve çok ince minareleriyle tanınır.',
      benzetme: 'Minareleri o kadar ince ki iki kalem gibi göğe uzanır.',
      soru: '"Nusret" ne demek?', siklar: ['Zafer', 'Deniz', 'Işık'], dogru: 0 },
    { id: 'kilicalipasa', ad: 'Kılıç Ali Paşa Camii', yil: '1580', r: 30,
      metin: 'Osmanlı donanmasının komutanı (Kaptan-ı Derya) Kılıç Ali Paşa için Mimar Sinan yaptı. Tophane kıyısında, külliyesinde hamam ve çeşme de var. Planı küçük bir Ayasofya\'yı andırır.',
      benzetme: 'Bir denizcinin camisi: denize bakan kıyıda, donanmanın tersanesine yakın.',
      soru: 'Kılıç Ali Paşa\'nın görevi neydi?', siklar: ['Donanma komutanı', 'Mimar', 'Tüccar'], dogru: 0 },
    { id: 'kucukayasofya', ad: 'Küçük Ayasofya Camii', yil: '536', r: 30,
      metin: 'Sultanahmet\'in güneyinde, denize inen yokuşta. Justinianus döneminde kilise olarak yapıldı, 1500\'lerin başında camiye çevrildi. Avlusunu medrese odaları çevreler.',
      benzetme: 'Mahallenin en yaşlısı ama en sessizi: büyük komşularının gölgesinde kalmış bir dede gibi.',
      soru: 'Küçük Ayasofya, Ayasofya\'dan önce mi sonra mı yapıldı?', siklar: ['Önce', 'Sonra', 'Aynı gün'], dogru: 0 },
    { id: 'mihrimahedirnekapi', ad: 'Mihrimah Sultan Camii (Edirnekapı)', yil: '1560\'lar', r: 30,
      metin: 'Surların Edirnekapı\'sının hemen içinde, İstanbul\'un en yüksek tepesinde. Mimar Sinan, Kanuni\'nin kızı Mihrimah Sultan için yaptı. Üsküdar\'da da Mihrimah Sultan adına yapılmış bir Sinan camisi vardır.',
      benzetme: 'Şehrin çatı katı: yarımadanın en yüksek yerinde, uzaktan bile kubbesi seçilir.',
      soru: 'Cami hangi surun kapısının yanındadır?', siklar: ['Edirnekapı', 'Yedikule', 'Ayvansaray'], dogru: 0 },
    { id: 'rustempasa', ad: 'Rüstem Paşa Camii', yil: '1563', r: 26,
      metin: 'Eminönü\'nde, Mısır Çarşısı\'nın birkaç sokak batısında, Hasırcılar Çarşısı\'nda. Mimar Sinan, Kanuni\'nin sadrazamı ve damadı Rüstem Paşa için yaptı. Cami, altında dükkânlar olan yüksek bir sekinin üstündedir; dükkânların kirası caminin giderini karşılardı.',
      benzetme: 'Çarşının ortasında saklı bir çini kutusu: dışarısı kalabalık, içerisi çiçek bahçesi.',
      soru: 'Rüstem Paşa kimin damadıydı?', siklar: ['Kanuni Sultan Süleyman', 'Fatih Sultan Mehmed', 'II. Abdülhamid'], dogru: 0 },
    { id: 'selimiye', ad: 'Selimiye Kışlası', yil: '1800 / 1828', r: 35,
      metin: 'III. Selim önce ahşap olarak yaptırdı, II. Mahmud taştan yeniden kurdurdu. Dört köşesinde kuleleri olan kocaman bir kare. Kırım Savaşı yıllarında hastane olarak kullanıldı; hemşireliğin öncüsü Florence Nightingale burada çalıştı.',
      benzetme: 'İçinde avlusu olan dev bir kare kutu: köşelerindeki dört kule kutunun köşe bentleri gibi.',
      soru: 'Kışla Kırım Savaşı\'nda ne olarak kullanıldı?', siklar: ['Hastane', 'Okul', 'Liman'], dogru: 0 },
    { id: 'kucuksu', ad: 'Küçüksu Kasrı', yil: '1857', r: 25,
      metin: 'Sultan Abdülmecid için Nigoğos Balyan yaptı; padişahların kısa süreli dinlenme ve av köşküydü. Göksu ve Küçüksu derelerinin Boğaz\'a döküldüğü çayırlara eskiden "Anadolu\'nun tatlı suları" denirdi.',
      benzetme: 'Büyük saray bir ev ise kasır onun yazlık kulübesi gibi: kısa bir mola için.',
      soru: 'Kasır ne için kullanılırdı?', siklar: ['Dinlenme ve av', 'Tersane', 'Okul'], dogru: 0 },
    { id: 'hidiv', ad: 'Hidiv Kasrı', yil: '1907', r: 28,
      metin: 'Mısır Hidivi Abbas Hilmi Paşa\'nın yazlık köşkü; Çubuklu sırtlarında, korunun içinde. Art nouveau üslubunda, yuvarlak bir kulesi var.',
      benzetme: 'Tepedeki kule, köşkün Boğaz\'a bakan dürbünü gibi.',
      soru: 'Köşk kimin için yapıldı?', siklar: ['Mısır Hidivi', 'Bizans imparatoru', 'Mimar Sinan'], dogru: 0 },
    { id: 'yoros', ad: 'Yoros Kalesi', yil: 'Bizans / 14. yüzyıl', r: 40,
      metin: 'Anadolu Kavağı\'nın üstündeki tepede yıkık bir kale. Bizans döneminden kalır, 14. yüzyılda Cenevizliler de kullandı, sonra Osmanlılar aldı. Boğaz\'ın Karadeniz ağzını gözetler.',
      benzetme: 'Boğaz\'ın kuzey kapısındaki nöbetçi kulübesi: Karadeniz\'den gelen gemiyi ilk o görür.',
      soru: 'Kale neyi gözetler?', siklar: ['Karadeniz ağzını', 'Haliç\'i', 'Marmara\'yı'], dogru: 0 },
    { id: 'rumelifeneri', ad: 'Rumeli Feneri', yil: '1856', r: 30,
      metin: 'Boğaz\'ın Karadeniz girişinin Avrupa yakasındaki deniz feneri; Kırım Savaşı yıllarında yapıldı. Karşısındaki Anadolu Feneri ile birlikte gece gemilere Boğaz\'ın kapısını gösterir.',
      benzetme: 'İki fener, karanlıkta açık duran bir kapının iki yanındaki lambalar gibi.',
      soru: 'Rumeli Feneri hangi yakada?', siklar: ['Avrupa', 'Asya', 'Adalar'], dogru: 0 },
    { id: 'anadolufeneri', ad: 'Anadolu Feneri', yil: '1856', r: 30,
      metin: 'Boğaz\'ın Karadeniz ağzında, Asya yakasındaki fener. Rumeli Feneri ile aynı yıllarda yapıldı; gemiler iki fenerin ışığına bakarak Boğaz\'a güvenle girer.',
      benzetme: 'Uçak pisti ışıkları gibi: gemiye "tam buradan gir" der.',
      soru: 'Fenerler neye yardım eder?', siklar: ['Gemilerin yolunu bulmasına', 'Saat göstermeye', 'Su taşımaya'], dogru: 0 },
  ];
  const KART_ANAHTAR = 'dronSim.istanbul.kartlar';
  const getir = () => { try { return JSON.parse(localStorage.getItem(KART_ANAHTAR)) || {}; } catch (e) { return {}; } };
  const sakla = (v) => { try { localStorage.setItem(KART_ANAHTAR, JSON.stringify(v)); } catch (e) {} };
  I.toplanan = getir();   // { id: { gordu: true, dogru: bool } }

  /* ---------- kart paneli ---------- */
  const css = document.createElement('style');
  css.textContent = `
#kasifKart{pointer-events:auto;position:absolute;right:max(12px,env(safe-area-inset-right));top:72px;width:min(380px,calc(100% - 24px));background:var(--gece,#0c1415);border-left:4px solid #ffb04a;border-radius:4px;padding:12px 14px 12px;z-index:9;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:14px;line-height:1.5}
#kasifKart[hidden]{display:none}
#kasifKart .kk-ust{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding-right:22px;flex-wrap:wrap}
#kasifKart h3{margin:0;font-size:18px}
#kasifKart .kk-yil{color:#ffb04a;font-weight:700;font-size:13px;white-space:nowrap}
#kasifKart p{margin:6px 0 0}
#kasifKart .kk-benz{color:#cfe0ee;font-style:italic}
#kasifKart .kk-soru{margin-top:8px;font-weight:700}
#kasifKart .kk-sik{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
#kasifKart .kk-sik button{flex:1 1 auto;min-height:36px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font:600 13.5px/1.2 inherit;padding:6px 10px;cursor:pointer}
#kasifKart .kk-sik button.dogru{background:#2f8f5b;border-color:#3ddc97}
#kasifKart .kk-sik button.yanlis{background:#8f2f2f;border-color:#ff6b6b}
#kasifKart .kk-kapat{position:absolute;right:6px;top:4px;background:none;border:0;color:#9fb0b8;font-size:20px;cursor:pointer;padding:4px 8px}
#kasifKart .kk-alt{margin-top:6px;font-size:12px;color:#9fb0b8}
@media (max-width:760px){#kasifKart{top:auto;bottom:200px;font-size:13px;max-height:calc(100% - 270px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));min-height:0;overflow:auto;overscroll-behavior:contain}#kasifKart .kk-benz{display:none}}
#kasifKart .kk-ac{display:none}
#kasifKart.kucuk{width:auto;max-width:min(300px,calc(100% - 24px));padding:6px 10px;font-size:13px;opacity:.94}
#kasifKart.kucuk>p,#kasifKart.kucuk .kk-sik{display:none}
#kasifKart.kucuk h3{font-size:15px}
#kasifKart.kucuk .kk-ac{display:block;margin-top:4px;background:none;border:0;color:#ffb04a;font:700 13px/1.2 inherit;padding:4px 0;cursor:pointer;text-decoration:underline}
@media (max-width:760px),(max-height:560px){#kasifKart.kucuk{top:auto;bottom:calc(170px + env(safe-area-inset-bottom,0px))}}
@media (orientation:landscape) and (max-height:560px){#kasifKart{top:56px;bottom:auto;max-height:calc(100% - 70px);overflow:auto}#kasifKart.kucuk{top:56px;bottom:auto;right:50%;transform:translateX(50%)}}

`;
  document.head.append(css);
  let panel = null, acikKart = null, kapatilan = {};
  function panelYap() {
    panel = document.createElement('div'); panel.id = 'kasifKart'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-live', 'polite');
    (document.getElementById('hud') || document.body).append(panel);
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !acikKart) return;
      if (b.classList.contains('kk-kapat')) { kapatilan[acikKart.id] = true; kartKapat(); return; }
      if (b.classList.contains('kk-ac')) { panel.classList.remove('kucuk'); return; }
      const i = +b.dataset.i; if (Number.isNaN(i)) return;
      const k = acikKart, kayit = I.toplanan[k.id] || {};
      if (kayit.cevap != null) return;
      kayit.cevap = i; kayit.dogru = i === k.dogru; I.toplanan[k.id] = kayit; sakla(I.toplanan);
      panel.querySelectorAll('.kk-sik button').forEach((x) => { const j = +x.dataset.i; if (j === k.dogru) x.classList.add('dogru'); else if (j === i) x.classList.add('yanlis'); });
      panel.querySelector('.kk-alt').textContent = kayit.dogru ? 'Doğru! Kart defterine yıldızla eklendi.' : 'Doğru cevap yeşil olan. Kart yine de defterinde.';
      if (I.kartDegisti) I.kartDegisti();
    });
  }
  function kartAc(k) {
    if (!panel) panelYap();
    acikKart = k;
    const kayit = I.toplanan[k.id] || {};
    panel.innerHTML = `<button class="kk-kapat" type="button" aria-label="Kartı kapat">×</button>
      <div class="kk-ust"><h3>${k.ad}</h3><span class="kk-yil">${k.yil}</span></div>
      <p>${k.metin}</p><p class="kk-benz">${k.benzetme}</p>
      <p class="kk-soru">${k.soru}</p>
      <div class="kk-sik">${k.siklar.map((s, i) => `<button type="button" data-i="${i}" class="${kayit.cevap != null ? (i === k.dogru ? 'dogru' : i === kayit.cevap ? 'yanlis' : '') : ''}">${s}</button>`).join('')}</div>
      <button class="kk-ac" type="button">Oku${kayit.cevap != null ? '' : ' ve soruyu cevapla'} ›</button>
      <p class="kk-alt">${kayit.cevap != null ? (kayit.dogru ? 'Bu kartı yıldızla topladın.' : 'Bu kart defterinde.') : 'Uçmaya devam edebilirsin; kart uzaklaşınca kapanır.'}</p>`;
    panel.classList.toggle('kucuk', document.body.classList.contains('sade'));
    panel.hidden = false;
    if (!kayit.gordu) { kayit.gordu = true; I.toplanan[k.id] = kayit; sakla(I.toplanan); if (I.kartDegisti) I.kartDegisti(k); }
  }
  function kartKapat() { if (panel) panel.hidden = true; acikKart = null; }
  I.kartKapat = kartKapat;

  /* ---------- KUR ---------- */
  I.kur = function (ctx) {
    const { sahne, KUTULAR } = ctx;
    I.ctx = ctx;
    // gece yanan ışıklar (fener odaları, kule ışıkları): gündüz sönük
    ctx.isikMalz = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd36b', emissiveIntensity: 0.05 }); ctx.isikMalz.userData.gunduz = 0.05;
    if (ctx.GECE) ctx.GECE.malz.push([ctx.isikMalz, 2.5]);
    if (I.KANAL) return KANAL.kurTek(I, sahne, KUTULAR, (g) => { Object.assign(H, g); AD = 1; }, denizKur);   // Kanal İstanbul'un kendi maketi
    poligonlar();
    if (window.IST_OSM && IST_OSM.hazir() && OSM_KIYI) {
      I.BOLGELER = BOLGE_LL.map(([lo0, lo1, la0, la1, ad]) => { const a = I.P(la1, lo0), b = I.P(la0, lo1); return { x0: a[0], z0: a[1], x1: b[0], z1: b[1], ad }; });
      I.BOLGELER[0].x0 = Math.max(I.BOLGELER[0].x0, I.P(41, KUTU.lon0)[0] + 20);   // haritanın batı kenarı
    }
    const Y = window.IST_YAPILAR;
    if (Y) Y.yerAyir(I);            // yapıların yerleri: düzlük ve boş alan
    if (window.IST_IC) IST_IC.yerAyir(I);   // içine girilebilen yapılar: yer altı sarnıcının ağzı
    if (window.TAKIYUDDIN && TAKIYUDDIN.yerAyir) TAKIYUDDIN.yerAyir(I);   // 1577: rasathanenin düzlüğü ve boş alanı
    if (window.LEONARDO && LEONARDO.yerAyir) LEONARDO.yerAyir(I);   // 1502: Leonardo köprüsünün iki ucu ve çarpışma kutuları
    if (window.IFTAR && IFTAR.yerAyir) IFTAR.yerAyir(I);   // 1870: Tophane'deki iftar topunun düzlüğü
    if (window.SURRE && SURRE.yerAyir) SURRE.yerAyir(I);   // 1845: surre kafilesinin yolu açık kalsın
    if (window.IHA && IHA.yerAyir) IHA.yerAyir(I);   // İHA meydanı: pist düzlüğü, ev ve ağaç dikilmesin (iha.js)
    pedlerKur(sahne);               // ped düzlüklerini de arazi kurulmadan önce kaydet
    araziKur(sahne);
    I.sinir = { x0: H.x0 + 40, x1: H.x0 + (H.nx - 1) * H.adim - 40, z0: H.z0 + 40, z1: H.z0 + (H.nz - 1) * H.adim - 40 };
    if (Y) Y.kur(I, sahne, KUTULAR);
    if (window.IHA && IHA.kur) IHA.kur(I, sahne, KUTULAR);   // İHA meydanı: pist, apron, hangarlar, kule
    // şarj pedleri 16 cm yüksek: üstüne inen dron pedin içine gömülmesin (artı biçimli iki kutu daireyi kaplar)
    for (const q of I.PEDLER) if (q.ad !== 'Sarayburnu') for (const [hx, hz] of [[2.25, 1.0], [1.0, 2.25], [1.75, 1.75]]) KUTULAR.push({ x0: q.x - hx, x1: q.x + hx, z0: q.z - hz, z1: q.z + hz, y0: q.y - 0.6, ust: q.y, ad: 'ped' });
    I.KIYI = { AVRUPA, ASYA, HALIC_G, HALIC_K };
    const BUGUN = !I.DONEM;   // dönem perdesinde (1632) araba, tramvay, otoyol, vapur yok
    if (window.IST_TRAFIK && BUGUN) IST_TRAFIK.yolKur(I, sahne);   // sahil yolları: binalar yolun üstüne dikilmesin
    if (window.IST_OTOYOL && BUGUN && IST_OTOYOL.hazirla) IST_OTOYOL.hazirla(I);   // otoyol uzatmaları: önce yer ayrılır, sonra şehir
    kentKur(sahne);
    I.KUTULAR = KUTULAR;
    if (I.BOLGELER.length) IST_OSM.kur(I, sahne, EVLER, AGACLAR);   // gerçek binalar, camiler, ağaçlar, cadde trafiği
    if (window.IST_OSM && IST_OSM.tunelAgizKur && BUGUN) I.TUNEL_AGZI = IST_OSM.tunelAgizKur(I, sahne);   // Beylerbeyi tüneli: taş kemerli ağızlar
    if (window.IST_OTOYOL && BUGUN) IST_OTOYOL.kur(I, sahne, KUTULAR);   // otoyollar: köprüleri haritanın kenarına bağlar
    if (window.IST_TRAFIK && BUGUN) IST_TRAFIK.kur(I, sahne);      // arabalar, otobüsler, taksiler
    if (window.IST_TRAMVAY && BUGUN) IST_TRAMVAY.kur(I, sahne, KUTULAR);   // T1 tramvayı: raylar, duraklar, araçlar
    if (window.IST_DENIZ) IST_DENIZ.kur(I, sahne);   // vapurlar, gemiler, tekneler, martılar
    if (window.IST_SURPRIZ) IST_SURPRIZ.kur(I, sahne);   // gizli keşifler
    if (window.IST_IC) IST_IC.kur(I, sahne, KUTULAR);    // içine girilebilen camiler ve sarnıç
    if (window.IST_CARSI) try { IST_CARSI.kur(I, sahne, KUTULAR); } catch (e) { console.warn('Kapalıçarşı içi', e); }   // içinde dolaşılan çarşı
    if (window.IST_IBADET && BUGUN) IST_IBADET.kur(I, sahne, KUTULAR);   // Ayasofya ve Yeni Cami: ibadete açık düzen (güvenlik, cemaat, vakitler)
    if (window.IST_SEYIR) IST_SEYIR.kur(I, sahne, KUTULAR);   // gizli seyir noktaları (yalnız kilidi açık cihazda)
    // isim etiketleri ve kart konumları
    for (const k of I.KARTLAR) {
      const y = I.YER[k.id]; if (!y) continue;
      k.x = y.x; k.z = y.z; k.yuk = y.yuk || 15;
      if (k.gizli) continue;
      const e = etiketYap(k.ad); e.position.set(y.x, y.yuk + 4, y.z); e.visible = false; sahne.add(e); ETIKET.push({ e, k });
    }
    if (window.IST_INSAN) IST_INSAN.kur(I, sahne);   // kalabalık, balıkçılar, seyyar satıcılar, balık-ekmek tekneleri, güvercinler
    if (window.IST_ISIK) try { IST_ISIK.kur(I, sahne); } catch (e) { console.warn('gece ışığı', e); }   // sarayların, köşklerin, camilerin gece aydınlatması ve sudaki yansıması
    if (window.IST_GECE) IST_GECE.kur(I, sahne);   // gece: pencereler, sokak lambaları, şerefeler (en sonda: ışıklar toplandıktan sonra)
    I.yakinlar = [];   // dronun çevresindeki ev ve ağaçlar (ana betiğin çarpışma dizilerine eklenir)
  };
  I.YER = {};   // yapı adı → { x, z, yuk } (IST_YAPILAR doldurur)

  // her kare: yakındaki evleri ve ağaçları çarpışma dizilerine koy, etiketleri ve kartları yönet
  let yakT = 0, ciz = 0;

  /* ---------- PARÇALAMA: hareketsiz çoklu (instanced) nesneleri 250'lik karelere böl ----------
     three r128 çoklu nesnenin tek parçasının sınır küresine bakarak ekrandan ayıklar; bu yüzden
     bütün şehre yayılmış ağaç, kubbe, pencere gibi kümeler her karede (gölge geçişinde de) baştan
     sona çiziliyordu. Kümeyi kareler hâlinde alt kümelere bölünce yalnız görünen kareler çizilir;
     küçük nesneler (ağaç, direk) uzakta hiç çizilmez. Kütüphane dolabını raflara ayırmak gibi:
     aradığın rafa bakarsın, bütün dolabı boşaltmazsın. */
  // Harita verisi sonradan da yüklendiği için sahne birkaç saniyede bir taranır: ilk görüldüğünde sürümü not edilen
  // küme, bir sonraki taramada hâlâ değişmemişse hareketsiz sayılır ve parçalanır.
  const PAR = { sahne: null, gor: new Map(), parca: [], t: 0, sayT: 0 };
  I.parcaSayi = 0;
  I.parcaAday = function (sahne) { PAR.sahne = window.PARCA_YOK ? null : sahne; PAR.t = 0; };
  const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
  function parcala(o) {
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const gr = g.boundingSphere.radius + g.boundingSphere.center.length();
    const n = o.count, A = o.instanceMatrix.array, X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, smax = 0;
    for (let i = 0; i < n; i++) {
      const b = i * 16; X[i] = A[b + 12]; Y[i] = A[b + 13]; Z[i] = A[b + 14];
      const sc = Math.max(Math.hypot(A[b], A[b + 1], A[b + 2]), Math.hypot(A[b + 4], A[b + 5], A[b + 6]), Math.hypot(A[b + 8], A[b + 9], A[b + 10]));
      if (sc > smax) smax = sc;
      if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Z[i] < z0) z0 = Z[i]; if (Z[i] > z1) z1 = Z[i];
    }
    const r = gr * smax; if (!(r > 0) || !Number.isFinite(x0)) return false;
    const ucgen = (g.index ? g.index.count : g.attributes.position.count) / 3 * n;
    const yayilim = Math.max(x1 - x0, z1 - z0);   // şehrin bir ucundan öbürüne yayılmış küme her durumda bölünür
    const C = (ucgen > 40000 && (o.castShadow || r < 4)) || yayilim > 1500 ? 600 : 1e9, kume = new Map();
    for (let i = 0; i < n; i++) { const k = Math.floor((X[i] - x0) / C) + ',' + Math.floor((Z[i] - z0) / C); let a = kume.get(k); if (!a) kume.set(k, a = []); a.push(i); }
    const renk = o.instanceColor;
    // küçük nesne uzakta çizilmez (ağaç 2 birim: ~800'de kaybolur; büyük yapı hep çizilir)
    const uzak = r < 4 && C < 1e9 ? 300 + r * 250 : Infinity;
    if (kume.size === 1 && uzak === Infinity) {   // tek kare: yalnız sınır küresini düzelt
      const gk = new THREE.BufferGeometry(); for (const ad in g.attributes) gk.setAttribute(ad, g.attributes[ad]); gk.setIndex(g.index); for (const gr2 of g.groups) gk.addGroup(gr2.start, gr2.count, gr2.materialIndex);
      let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += X[i]; cy += Y[i]; cz += Z[i]; } cx /= n; cy /= n; cz /= n;
      let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(X[i] - cx, Y[i] - cy, Z[i] - cz));
      gk.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), R + r); gk.boundingBox = null;
      o.geometry = gk; o.frustumCulled = true; return true;
    }
    for (const a of kume.values()) {
      const gk = new THREE.BufferGeometry(); for (const ad in g.attributes) gk.setAttribute(ad, g.attributes[ad]); gk.setIndex(g.index); for (const gr2 of g.groups) gk.addGroup(gr2.start, gr2.count, gr2.materialIndex);
      const m = new THREE.InstancedMesh(gk, o.material, a.length);
      let cx = 0, cy = 0, cz = 0;
      a.forEach((i, j) => { _m.fromArray(A, i * 16); m.setMatrixAt(j, _m); cx += X[i]; cy += Y[i]; cz += Z[i]; if (renk) { m.setColorAt(j, new THREE.Color().fromArray(renk.array, i * 3)); } });
      cx /= a.length; cy /= a.length; cz /= a.length;
      let R = 0; for (const i of a) R = Math.max(R, Math.hypot(X[i] - cx, Y[i] - cy, Z[i] - cz));
      gk.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), R + r);
      m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.name = o.name;
      m.customDepthMaterial = o.customDepthMaterial; m.customDistanceMaterial = o.customDistanceMaterial;
      m.userData.parca = true; m.frustumCulled = true; m.matrixAutoUpdate = false;
      o.add(m);   // asıl kümenin çocuğu: başka betikler asıl kümeyi gizleyince parçalar da gizlenir
      if (uzak < Infinity) PAR.parca.push({ m, c: new THREE.Vector3(cx, cy, cz), R: R + r, uzak });
    }
    o.updateMatrixWorld(true);
    o.layers.set(31);   // asıl küme artık çizilmez (ne kamerada ne gölgede), yalnız çocukları çizilir
    return true;
  }
  I.parcaAdim = function (dt, p) {
    const simdi = performance.now();   // gerçek saat: yavaş cihazda da aynı aralıkla
    if (PAR.sahne && simdi - PAR.t > 2500) {
      PAR.t = simdi;
      // gizli olanlar da işlenir (uzak ağaç parçaları, iç mekânlar): parçalar asıl kümeyle birlikte gizlenip görünür
      PAR.sahne.traverse((o) => {
        if (!o.isInstancedMesh || o.userData.dinamik || o.userData.parca || o.userData.parcalandi || !o.count) return;
        const v = PAR.gor.get(o);
        if (v === undefined) { PAR.gor.set(o, o.instanceMatrix.version); return; }
        if (v !== o.instanceMatrix.version) { o.userData.dinamik = true; PAR.gor.delete(o); return; }
        o.userData.parcalandi = true; PAR.gor.delete(o);
        try { if (parcala(o)) I.parcaSayi++; } catch (e) { console.warn('parçalama', e); }
      });
    }
    PAR.sayT -= dt; if (PAR.sayT > 0 || !PAR.parca.length) return; PAR.sayT = 0.25;
    for (const q of PAR.parca) { _v.copy(q.c).applyMatrix4(q.m.matrixWorld); q.m.visible = _v.distanceTo(p) - q.R < q.uzak; }
  };
  /* ---------- KANAL İSTANBUL'A UÇUŞ ----------
     Kanalın verisi (yaklaşık 4 MB; hafif kademede 2,6 MB) yalnız bir İHA batıya yönelince ya da düğmeye basılınca iner;
     o yöne gitmeyen için harita ve yük aynı kalır. Kurulum kare aralarına bölünür (kanal.js, K.baglan). */
  I.KANAL_YER = [-2224.5, -988.3];   // Sazlıdere Köprüsü (kanalın İHA meydanına bakan orta noktası)
  I.kanalDurum = 'yok';   // yok → iniyor → kuruluyor → hazir | hata
  I.kanalYukle = function () {
    if (I.KANAL || I.DONEM || I.kanalDurum !== 'yok') return; I.kanalDurum = 'iniyor'; const t0 = performance.now(); I.kanalSure = {};
    const al = (ad) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = ad; e.async = true; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
    al('kanal-veri.js').then(() => al('kanal.js')).then(() => {
      I.kanalSure.inis = performance.now() - t0; I.kanalDurum = 'kuruluyor';
      KANAL.baglan(I, I.ctx.sahne, I.KUTULAR, typeof renderer !== 'undefined' ? renderer : null, I.ctx.kamera, () => { I.kanalSure.toplam = performance.now() - t0; I.kanalDurum = 'hazir'; if (window.IHA && IHA.izgaraYenile) IHA.izgaraYenile(); if (I.kanalHazir) I.kanalHazir(); });
    }).catch(() => { I.kanalDurum = 'yok'; I.kanalBekle = performance.now() + 15000; });
  };
  let kanalX = null;
  function kanalBak(dt, p) {   // İHA batıya yöneldi mi
    if (I.kanalDurum !== 'yok' || !(window.IHA && IHA.aktif)) { kanalX = p.x; return; }
    const v = kanalX === null || !(dt > 0) ? 0 : (p.x - kanalX) / dt; kanalX = p.x;
    if (p.x < 420 && v < -8 && !(performance.now() < (I.kanalBekle || 0)) && !(navigator.connection && navigator.connection.saveData)) I.kanalYukle();
  }
  I.adim = function (dt, p, KUTULAR, agaclar, ucusta) {
    I.parcaAdim(dt, p);
    if (window.KANAL) KANAL.adim(dt, p); if (!I.KANAL && !I.DONEM) kanalBak(dt, p);
    if (I.kanalLevha) I.kanalLevha(!!(typeof durum !== 'undefined' && durum === 'ucus' && (I.KANAL || (window.KANAL && KANAL.hazir && p.x < KANAL.dogu))));
    if (I.denizDoku) { ciz += dt; I.denizDoku.offset.set(ciz * 0.004, ciz * 0.002); }
    if (window.IST_DENIZ && !I.KANAL) IST_DENIZ.adim(dt, p, KUTULAR);
    if (window.IST_TRAFIK && !I.DONEM && !I.KANAL) IST_TRAFIK.adim(dt, p, KUTULAR);
    if (window.IST_TRAMVAY && !I.DONEM) IST_TRAMVAY.adim(dt, p, KUTULAR);
    if (window.IST_TASIT && !I.DONEM) IST_TASIT.adim(dt, p);   // içine girilen tramvay, vapur, gemi (taşıtlar yürüdükten sonra)
    if (window.IST_DENETIM && !I.DONEM) IST_DENETIM.adim(dt, p);   // denetim filosu: hava, kara, deniz araçları şehri tarar
    if (window.IST_HALIC) IST_HALIC.adim(dt);   // Haliç Metro Köprüsü'nden geçen M2 trenleri
    if (window.IST_INSAN) IST_INSAN.adim(dt, p, KUTULAR);
    if (window.IST_YAPILAR && !I.KANAL && IST_YAPILAR.isikAdim) IST_YAPILAR.isikAdim(performance.now() / 1000);   // köprü ışık gösterisi
    if (I.BOLGELER.length) IST_OSM.adim(dt, p);
    if (window.IST_SURPRIZ) IST_SURPRIZ.adim(dt, p);
    if (window.IST_IC) IST_IC.adim(dt, p);
    if (window.IST_CARSI) IST_CARSI.adim(dt, p);
    if (window.IST_IBADET) IST_IBADET.adim(dt, p);
    if (window.IST_SEYIR) IST_SEYIR.adim(dt, p);
    yakT -= dt;
    if (yakT <= 0) {
      yakT = 0.2;
      for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].gecici) KUTULAR.splice(i, 1);
      for (const e of EVLER) if (e.x1 > p.x - 40 && e.x0 < p.x + 40 && e.z1 > p.z - 40 && e.z0 < p.z + 40) KUTULAR.push(Object.assign({ gecici: true }, e));
      if (window.KANAL && KANAL.hazir) KANAL.yakinKutu(p, KUTULAR);
      agaclar.length = 0;
      if (!(window.IST_IC && IST_IC.yerAltinda(p))) for (const a of AGACLAR) if (Math.abs(a.x - p.x) < 30 && Math.abs(a.z - p.z) < 30) agaclar.push(a);
    }
    // etiketler: 220 m içinde görünür, uzaklıkla ölçeklenir
    const iceride = !!((window.IST_IC && IST_IC.icMekan(p)) || (window.IST_SEYIR && IST_SEYIR.icMekan(p)));   // iç mekânda isim etiketleri gizlenir
    for (const { e, k } of ETIKET) {
      const d = Math.hypot(p.x - k.x, p.z - k.z);
      e.visible = d < 260 && !iceride;
      if (e.visible) { const s = Math.max(2.2, d * 0.045); e.scale.set(s * e.userData.oran * 0.45, s * 0.45, 1); }
    }
    if (!ucusta) { if (acikKart) kartKapat(); return; }
    // kart: yarıçapın içine girince açılır, 1,6 katı dışına çıkınca kapanır
    if (acikKart) {
      if (acikKart.kosul ? !acikKart.kosul(p, true) : Math.hypot(p.x - acikKart.x, p.z - acikKart.z) > acikKart.r * 1.6) { delete kapatilan[acikKart.id]; kartKapat(); }
    } else {
      for (const k of I.KARTLAR) {
        if (k.x == null || kapatilan[k.id]) { if (k.x != null && kapatilan[k.id] && (k.kosul ? !k.kosul(p, true) : Math.hypot(p.x - k.x, p.z - k.z) > k.r * 1.6)) delete kapatilan[k.id]; continue; }
        if (k.kosul ? k.kosul(p) : Math.hypot(p.x - k.x, p.z - k.z) < k.r && p.y < k.yuk + 60) { kartAc(k); break; }
      }
    }
  };
  I.kartEkle = function (k, sahne, tek) {   // Kanal İstanbul'un kartları (kanal.js); bağlı makette Boğaz keşfinin sayısına girmez
    if (I.KARTLAR.some((o) => o.id === k.id)) return; if (!tek) k.gizli = true; I.KARTLAR.push(k);
    const e = etiketYap(k.ad); e.position.set(k.x, k.yuk + 4, k.z); e.visible = false; sahne.add(e); ETIKET.push({ e, k });
  };
  // şarj pedindeyken batarya dolar (iskele başında şarj istasyonu)
  I.pedde = function (p) {
    for (const q of I.PEDLER) if (Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.y < q.y + 0.8) return q;
    return null;
  };
  I.anaKartSayisi = () => I.KARTLAR.filter((k) => !k.gizli).length;   // gizli (sürpriz) kartlar sayılmaz
  I.enYakinKart = function (p) {   // görev paneli: henüz görülmemiş en yakın yer
    let en = null;
    for (const k of I.KARTLAR) { if (k.gizli || k.x == null || (I.toplanan[k.id] && I.toplanan[k.id].gordu)) continue; const d = Math.hypot(p.x - k.x, p.z - k.z); if (!en || d < en.d) en = { k, d }; }
    return en;
  };
  I.yon = function (dx, dz) {   // 8 yön (x doğu, z güney)
    const a = (Math.atan2(dx, -dz) * 180 / PI + 360) % 360;
    return ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'][Math.round(a / 45) % 8];
  };

  /* ---------- GÖREV: Boğaz keşfi (EK_GOREVLER kancasıyla) ---------- */
  const say = (x, b = 0) => Number(x).toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
  const bogaz = {
    kart: { ad: 'Boğaz keşfi', kisa: 'Maket İstanbul\'da Sarayburnu\'ndan Karadeniz\'e uç. Köprülere, saraylara, camilere, hisarlara yaklaş; her yerde bir Kâşif kartı açılır. Şarj pedlerine inip bataryanı doldur.', ders: 'Tarih, harita ve ölçek' },
    kur(g) { g.ruzgarHiz = 1.5; g.baslangic = Object.keys(I.toplanan).filter((k) => I.toplanan[k].gordu).length; g.mesafe = 0; g.yeni = 0; return null; },
    basla(g) {
      I.kartDegisti = (k) => { if (k) { g.yeni++; } };
      setTimeout(() => { if (gorevD === g) bildir('Maket İstanbul 1:10 · Kuzey önünde: Boğaz. T: otomatik kalkış', 3200); }, 400);
    },
    adim(g, dt) {
      if (typeof uc === 'undefined' || !uc) return; const u = uc;
      if (g.onceki) g.mesafe += Math.hypot(u.poz.x - g.onceki.x, u.poz.z - g.onceki.z);
      g.onceki = { x: u.poz.x, z: u.poz.z };
      const n = I.KARTLAR.filter((k) => !k.gizli && I.toplanan[k.id] && I.toplanan[k.id].gordu).length;
      if (n >= I.anaKartSayisi() && !g.tamam) { g.tamam = true; setTimeout(() => { if (gorevD === g && !g.bitti) bitir(true); }, 1500); }
    },
    hud(g) {
      const u = typeof uc !== 'undefined' ? uc : null; const n = I.KARTLAR.filter((k) => !k.gizli && I.toplanan[k.id] && I.toplanan[k.id].gordu).length;
      const yil = I.KARTLAR.filter((k) => !k.gizli && I.toplanan[k.id] && I.toplanan[k.id].dogru).length;
      const en = u ? I.enYakinKart(u.poz) : null;
      const ped = u && I.pedde(u.poz);
      const hedef = ped && u.yerde ? `${ped.ad} şarj pedindesin: batarya doluyor.` : en ? `En yakın keşfedilmemiş yer: <b>${en.k.ad}</b>, ${say(en.d * I.OLCEK / 1000, 1)} km (maket ${say(en.d)} m) ${I.yon(en.k.x - u.poz.x, en.k.z - u.poz.z)}.` : 'Bütün kartları topladın!';
      return { hedef, ek: `Kâşif kartı <b>${n}/${I.anaKartSayisi()}</b> · ★ ${yil} · Uçulan ${say(g.mesafe * I.OLCEK / 1000, 1)} km (gerçek)` };
    },
    bitir(g, olcum) {
      const n = I.KARTLAR.filter((k) => !k.gizli && I.toplanan[k.id] && I.toplanan[k.id].gordu).length;
      const yil = I.KARTLAR.filter((k) => !k.gizli && I.toplanan[k.id] && I.toplanan[k.id].dogru).length;
      olcum.push(['Kâşif kartı', `${n}/${I.anaKartSayisi()}`], ['Doğru cevap', '★ ' + yil], ['Uçulan yol', `${say(g.mesafe, 0)} m maket = ${say(g.mesafe * I.OLCEK / 1000, 1)} km gerçek`]);
      return {
        baslik: n >= I.anaKartSayisi() ? 'Boğaz\'ın kâşifi oldun!' : 'Keşif kaydedildi',
        metin: `Bu uçuşta <b>${g.yeni}</b> yeni yer keşfettin; defterinde toplam <b>${n}</b> kart var. Maket 1:10 ölçekli: haritada uçtuğun her 1 metre gerçekte 10 metre. Yapılar uzaktan tanınsın diye haritadan 2,5 kat büyük çizildi; Miniatürk\'teki gibi.`,
        formul: `gerçek uzunluk = maket uzunluğu × 10   ·   ${say(g.mesafe, 0)} m × 10 = ${say(g.mesafe * 10, 0)} m`,
      };
    },
    kapat() { kartKapat(); I.kartDegisti = null; },
  };
  window.EK_GOREVLER = window.EK_GOREVLER || {};
  window.EK_GOREVLER.bogaz = bogaz;

  window.ISTANBUL = I;
})();
