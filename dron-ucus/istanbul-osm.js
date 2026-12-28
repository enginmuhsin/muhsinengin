/* =====================================================================
   MAKET İSTANBUL — AYRINTILI BÖLGELER (Aralık 2026)
   Kullanıcı isteği: "öğrenci ve velilerin wow diyeceği gerçekçilik; kıyı, cadde, binalar birebir."

   Veri: © OpenStreetMap katkıcıları (ODbL 1.0). istanbul-osm-veri.js içinde, 0,01°'lik parçalar
   hâlinde çekilip sadeleştirilmiş bina tabanları, yollar, parklar, raylar ve ağaçlar var.
   Bölgeler (istanbul.js I.BOLGELER): Tarihi Yarımada ve Eminönü, Karaköy–Galata,
   Beşiktaş–Ortaköy–Üsküdar. Bu bölgelerde yordamsal evlerin yerine gerçek binalar çizilir.

   Ölçek: harita 1:10 (taban gerçek boyutta küçültülür), yükseklik 1,5 kat (tepelerle aynı abartı).
   Sokaklar ve parklar arazinin üstüne tek bir tuval dokusu olarak boyanır (az çizim çağrısı).
   Kademe: 'tam' (okul bilgisayarı) ince arazi + gölge + uzak görüş; 'hafif' (tablet, tahta) daha
   kaba arazi, küçük doku, yakın binalar.
   ===================================================================== */
(function () {
  'use strict';
  const O = {};
  const PI = Math.PI;
  let I = null, VERI = null;
  const KAT = 3.2 * 0.15;
  // gerçek yükseklik (m) → maket yüksekliği. Alçak yapılar 0,15 (yatay 1:10'un 1,5 katı); 40 m'den sonra kat kat
  // artar, 120 m üstü gökdelenler 0,2'ye çıkar. Kullanıcı isteği (15 Ara): "yüksek olması gereken binaları maketinde de yüksek yap".
  const binaH = (hr) => hr * (0.15 + 0.05 * Math.min(1, Math.max(0, (hr - 40) / 80)));
  const GN = window.IST_GECE || null;   // gece ışıkları (istanbul-gece.js)
  let GKAT = 1;                         // pencere ışığı yoğunluğu (tablette az)   // bir kat (3,2 m) maket yüksekliği: 1:10 × 1,5

  O.hazir = () => !!window.IST_OSM_VERI;

  /* ---------- zaman yolculuğu (istanbul-donem.js): o yılın yerleşimi ----------
     Bina, bina sırasına bağlı sabit bir sayıyla seçilir: zemin dokusundaki gölgesi, ağaç boşluğu ve kendisi aynı kararı verir. */
  const DH = (i) => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
  const donemTut = (i, x, z) => !I.DONEM || DH(i) < IST_DONEM.yerlesim(I, x, z);
  const yolTut = (y) => {
    if (!I.DONEM) return true;
    if (y._tut == null) { const q = y.p[y.p.length >> 1]; y._tut = y.sinif <= 2 || IST_DONEM.yerlesim(I, q[0], q[1]) > (y.sinif <= 3 ? 0.1 : 0.3); }
    return y._tut;
  };
  const binaTut = (bn, bi) => { if (!I.DONEM) return true; if (bn._tut == null) { const [cx, cz] = merkez(bn.p); bn._tut = bn.tur !== 7 && donemTut(bi, cx, cz); } return bn._tut; };

  /* ---------- veri çözme ---------- */
  function coz() {
    if (VERI) return VERI;
    const s = atob(window.IST_OSM_VERI), u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    const h = new Int32Array(u8.buffer, 0, 8), a = new Int16Array(u8.buffer, 32, (u8.length - 32) >> 1);
    let i = 0;
    const oku = (nh) => {
      const n = a[i], bas = a.slice(i + 1, i + nh); i += nh;
      const p = new Array(n);
      for (let k = 0; k < n; k++) p[k] = [a[i + 2 * k] / 10, a[i + 2 * k + 1] / 10];
      i += 2 * n; return { bas, p };
    };
    const V = { bina: [], yol: [], alan: [], ray: [], agac: [] };
    for (let k = 0; k < h[2]; k++) { const r = oku(3); V.bina.push({ tur: r.bas[0], h: r.bas[1], p: r.p }); }
    for (let k = 0; k < h[3]; k++) { const r = oku(2); V.yol.push({ sinif: r.bas[0] & 7, tek: !!(r.bas[0] & 8), p: r.p }); }
    for (let k = 0; k < h[4]; k++) { const r = oku(2); V.alan.push({ tur: r.bas[0], p: r.p }); }
    for (let k = 0; k < h[5]; k++) { const r = oku(2); V.ray.push({ tur: r.bas[0], p: r.p }); }
    for (let k = 0; k < h[6]; k++) { V.agac.push([a[i] / 10, a[i + 1] / 10]); i += 2; }
    window.IST_OSM_VERI = '1';   // büyük metni bellekten bırak
    O.hazir = () => true;
    return (VERI = V);
  }

  let tohum = 777; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const alanHesap = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
  const merkez = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
  function icinde(pol, x, z) {
    let ic = false;
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
      const xi = pol[i][0], zi = pol[i][1], xj = pol[j][0], zj = pol[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ic = !ic;
    }
    return ic;
  }

  /* =====================================================================
     ARAZİ: bölge başına ince ızgara + boyanmış sokak dokusu
     ===================================================================== */
  const IZ = [];   // { b, x0, z0, st, nx, nz, y }
  const KIYI_DOLGU = 2.0;   // sahil caddesi altında doldurulan suyun kıyıya en çok uzaklığı (20 m)
  O.zeminKur = function (I_, sahne) {
    I = I_; const V = coz(); GKAT = I.KADEME === 'tam' ? 1 : 0.45; if (GN) GN.SINIR = I.KADEME === 'tam' ? 260000 : 90000;   // pencere ışığı tavanı: açılış hızlı, eski bilgisayar kasmasın
    const tam = I.KADEME === 'tam';
    const st = tam ? 1.25 : 2.5;
    /* Kıyı yolu dolgusu (öğretmen, 17 Ara 2026: "beyler beyi sarayı tarafındaki sahil yolları parçalı denize giren var"):
       kıyı çizgisi verisi kaba (20 m'lik adımlar), OSM'deki sahil caddesi ise suyun tam kenarından geçer. Cadde boyası
       suyun altına düşen yerlerde yol parça parça görünüyor, araç şeridi de orada kopuyordu. Ana caddelerin altındaki
       kıyıya yakın (20 m'den yakın) su hücreleri rıhtım gibi doldurulur: yol karada kalır, şerit kopmaz.
       Benzetme: sahil yolu yapılırken kıyıya taş dökülüp dolgu yapılması gibi. */
    const DOLGU = new Set(), dolguAn = (i, j) => i * 100003 + j;
    const DOLGU_ST = st;
    for (const yl of V.yol) {
      if (yl.sinif > 2) continue;
      const r = YOL[yl.sinif][0] / 2 + 0.45;
      for (let i = 0; i + 1 < yl.p.length; i++) {
        const a = yl.p[i], c = yl.p[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / (st * 0.5)));
        for (let k = 0; k <= n; k++) {
          const x = a[0] + (c[0] - a[0]) * k / n, z = a[1] + (c[1] - a[1]) * k / n;
          // kıyıya yakın mı: yolun çevresinde (yarım genişlik + bir hücre) su var mı. Kıyıdaki ızgara üçgeni kara ile su
          // köşesi arasında eğildiği için yol, kıyı çizgisinin bir hücre içerisindeyse de suya batar.
          const rr = r + st; let yakin = I.suMu(x, z);
          for (let q = 0; q < 8 && !yakin; q++) yakin = I.suMu(x + Math.cos(q * 0.785) * rr, z + Math.sin(q * 0.785) * rr);
          if (!yakin || I.kiyiUzak(x, z) > KIYI_DOLGU) continue;
          const i0 = Math.floor((x - rr) / DOLGU_ST), i1 = Math.ceil((x + rr) / DOLGU_ST), j0 = Math.floor((z - rr) / DOLGU_ST), j1 = Math.ceil((z + rr) / DOLGU_ST);
          for (let ii = i0; ii <= i1; ii++) for (let jj = j0; jj <= j1; jj++) if (Math.hypot(ii * DOLGU_ST - x, jj * DOLGU_ST - z) <= rr) DOLGU.add(dolguAn(ii, jj));
        }
      }
    }
    I.KIYI_DOLGU = DOLGU.size;
    for (const b of I.BOLGELER) {
      const nx = Math.round((b.x1 - b.x0) / st) + 1, nz = Math.round((b.z1 - b.z0) / st) + 1;
      const y = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = b.x0 + i * st, z = b.z0 + j * st;
        let h;
        // kenar: kaba araziyle dikişsiz. Ama suda kenar 0'da kalırsa su yüzeyiyle çakışıp Boğaz'da yanıp sönen
        // düz çizgiler çiziyordu (kullanıcı, 7 Ara 2026): suyun altındaki kenar da su altına iner.
        if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) { const zg = I.zemin(x, z); h = zg.su ? -1.5 : zg.y; }
        else {
          const su = I.suMu(x, z), d = I.kiyiUzak(x, z);
          h = su ? -Math.min(6, 1.5 + d * 0.08) : I.yukseklik(x, z, false, d);   // kıyıda su hızla derinleşir: kıyı çizgisi keskin kalsın
          if (su && DOLGU.has(dolguAn(Math.round(x / DOLGU_ST), Math.round(z / DOLGU_ST)))) h = 0.42;   // sahil yolu dolgusu
        }
        y[j * nx + i] = h;
      }
      IZ.push({ b, x0: b.x0, z0: b.z0, st, nx, nz, y });
    }
    // zemin sorgusu: önce ince ızgara
    I.bolgeZemin = function (x, z) {
      for (const g of IZ) {
        const fx = (x - g.x0) / g.st, fz = (z - g.z0) / g.st;
        if (fx < 0 || fz < 0 || fx >= g.nx - 1 || fz >= g.nz - 1) continue;
        const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, n = g.nx;
        const a = g.y[j * n + i], b = g.y[j * n + i + 1], c = g.y[(j + 1) * n + i], d = g.y[(j + 1) * n + i + 1];
        const h = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);   // ağın üçgenleriyle aynı
        return h <= 0.02 ? { y: 0, su: true } : { y: h, su: false };
      }
      return null;
    };
    const delikte = (x, z) => !!(I.DELIKLER && I.DELIKLER.some((d) => x > d[0] && x < d[1] && z > d[2] && z < d[3]));   // yer altına inen ağızlar
    for (const g of IZ) {
      const doku = sokakDokusu(g.b, V, tam);
      const pos = new Float32Array(g.nx * g.nz * 3), uv = new Float32Array(g.nx * g.nz * 2), idx = [];
      const W = g.b.x1 - g.b.x0, D = g.b.z1 - g.b.z0;
      for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
        const v = j * g.nx + i, x = g.x0 + i * g.st, z = g.z0 + j * g.st;
        pos[v * 3] = x; pos[v * 3 + 1] = g.y[v]; pos[v * 3 + 2] = z;
        uv[v * 2] = (x - g.x0) / W; uv[v * 2 + 1] = 1 - (z - g.z0) / D;
        if (i < g.nx - 1 && j < g.nz - 1 && !delikte(x + g.st / 2, z + g.st / 2)) idx.push(v, v + g.nx, v + 1, v + 1, v + g.nx, v + g.nx + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: doku, roughness: 0.95 }));
      m.receiveShadow = true; sahne.add(m);
    }
  };

  // tuvale bölgenin haritasını çiz: zemin, deniz, parklar, sokaklar, tramvay, rıhtım, bina gölgeleri
  const ALAN_RENK = { 1: '#7da85c', 2: '#557f43', 3: '#8ea47a', 4: '#d8ccb6', 5: '#9d9c98', 6: '#5f9b4f', 7: '#4b8aa2' };
  const YOL = {   // sınıf: [genişlik (maket m), dolgu, kenar]
    1: [2.2, '#4d5055', '#9b958a'], 2: [1.45, '#55585d', '#a29c90'], 3: [0.85, '#5f6266', '#aaa497'],
    4: [0.55, '#6e7073', null], 5: [1.0, '#d4c6ab', null], 6: [0.3, '#c6b48f', null],
  };
  function sokakDokusu(b, V, tam) {
    const W = b.x1 - b.x0, D = b.z1 - b.z0;
    const pxm = Math.min(tam ? 5 : 2.5, (tam ? 4096 : 2048) / Math.max(W, D));   // piksel / maket metresi
    const c = document.createElement('canvas'); c.width = Math.ceil(W * pxm); c.height = Math.ceil(D * pxm);
    const x = c.getContext('2d');
    x.setTransform(pxm, 0, 0, pxm, -b.x0 * pxm, -b.z0 * pxm);
    const kutuda = (p) => p.some((q) => q[0] > b.x0 - 5 && q[0] < b.x1 + 5 && q[1] > b.z0 - 5 && q[1] < b.z1 + 5);
    const yolCiz = (p) => { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); };
    const polCiz = (p) => { x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); x.closePath(); };
    // kent zemini: taş, beton, avlu; hafif lekeli
    x.fillStyle = '#c4bba9'; x.fillRect(b.x0, b.z0, W, D);
    for (let i = 0; i < W * D * 0.25; i++) {
      const t = rnd(); x.fillStyle = t < 0.5 ? 'rgba(90,80,65,0.07)' : 'rgba(255,250,240,0.08)';
      x.fillRect(b.x0 + rnd() * W, b.z0 + rnd() * D, 0.6 + rnd() * 2.5, 0.6 + rnd() * 2.5);
    }
    // zaman yolculuğu: yerleşimin dışı bağ, bahçe, tarla (yamalı yeşil ve toprak)
    if (I.DONEM) for (let z = b.z0; z < b.z1; z += 3) for (let xx = b.x0; xx < b.x1; xx += 3) {
      const k = 1 - IST_DONEM.yerlesim(I, xx + 1.5, z + 1.5); if (k <= 0.05) continue;
      const t = DH(Math.floor(xx / 9) * 7919 + Math.floor(z / 7));
      x.fillStyle = t < 0.55 ? `rgba(118,150,80,${0.85 * k})` : t < 0.8 ? `rgba(150,160,92,${0.85 * k})` : `rgba(160,130,90,${0.8 * k})`;
      x.fillRect(xx, z, 3.05, 3.05);
    }
    // deniz (kıyı altı koyu, sığlık açık)
    const zin = I.KIYI_ZINCIR;
    if (zin) {
      x.fillStyle = '#2c5566'; x.beginPath(); polCiz(I.DENIZ_POL); x.fill('evenodd');
      x.fillStyle = '#c4bba9'; for (const ada of zin.slice(2)) { x.beginPath(); polCiz(ada); x.fill(); }
      // sahil yolu dolgusu (zeminKur): doldurulan su hücreleri dokuda da kara rengi olsun
      x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#c4bba9';
      for (const yl of V.yol) {
        if (yl.sinif > 2 || !kutuda(yl.p)) continue;
        const rr = YOL[yl.sinif][0] / 2 + 0.45 + (tam ? 1.25 : 2.5); x.lineWidth = rr * 2;
        let acik = false;
        for (let i = 0; i + 1 < yl.p.length; i++) {
          const a = yl.p[i], c = yl.p[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.6));
          for (let k = 0; k <= n; k++) {
            const px = a[0] + (c[0] - a[0]) * k / n, pz = a[1] + (c[1] - a[1]) * k / n;
            let dol = I.suMu(px, pz); for (let q = 0; q < 8 && !dol; q++) dol = I.suMu(px + Math.cos(q * 0.785) * rr, pz + Math.sin(q * 0.785) * rr);
            dol = dol && I.kiyiUzak(px, pz) <= KIYI_DOLGU;
            if (dol && !acik) { x.beginPath(); x.moveTo(px, pz); acik = true; } else if (dol) x.lineTo(px, pz); else if (acik) { x.lineTo(px, pz); x.stroke(); acik = false; }
          }
        }
        if (acik) x.stroke();
      }
    }
    // alanlar: büyükten küçüğe (iç içe olanlarda küçük üstte kalsın)
    const alanlar = V.alan.filter((a) => kutuda(a.p)).sort((a, b2) => Math.abs(alanHesap(b2.p)) - Math.abs(alanHesap(a.p)));
    for (const a of alanlar) {
      x.fillStyle = I.DONEM && a.tur === 5 ? '#b8ab8e' : ALAN_RENK[a.tur] || '#c4bba9'; x.beginPath(); polCiz(a.p); x.fill();   // otopark, beton saha: dönemde toprak
      if (a.tur === 1 || a.tur === 6) { x.strokeStyle = 'rgba(40,70,30,0.25)'; x.lineWidth = 0.15; x.stroke(); }
    }
    // saray bahçeleri: simge yapının çevresi çimen (binalar ayrıca çizilmiyor)
    for (const [cx, cz, r, id] of I.YAPI_DAIRE || []) {
      if (!/^(topkapi|dolmabahce|beylerbeyi|ciragan|kucuksu|hidiv|selimiye)$/.test(id)) continue;
      if (window.IST_YAPILAR && IST_YAPILAR.cevreli && IST_YAPILAR.cevreli(id)) continue;   // bu sarayın bahçesi sonradan kendi ayak izine göre boyanır
      const g = x.createRadialGradient(cx, cz, r * 0.5, cx, cz, r); g.addColorStop(0, '#86ad63'); g.addColorStop(0.8, '#8db36a'); g.addColorStop(1, 'rgba(141,179,106,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cz, r, 0, Math.PI * 2); x.fill();
    }
    // yollar: önce kaldırım kenarı, sonra asfalt; küçükten büyüğe (ana cadde üstte)
    yolBoya(x, V.yol.filter((y) => kutuda(y.p) && yolTut(y)));
    // tramvay ve tren rayları
    for (const r of V.ray) if (kutuda(r.p) && !I.DONEM) {
      x.strokeStyle = '#6d675f'; x.lineWidth = r.tur === 1 ? 0.55 : 0.8; yolCiz(r.p); x.stroke();
      x.strokeStyle = '#3b3936'; x.lineWidth = 0.05;
      for (const o of r.tur === 1 ? [-0.14, 0.14] : [-0.3, -0.12, 0.12, 0.3]) { yolCiz(kaydir(r.p, o)); x.stroke(); }
    }
    // rıhtım: kıyı boyunca açık taş kenar
    if (zin) { x.strokeStyle = '#d2c8b4'; x.lineWidth = 0.4; for (const k of zin) { yolCiz(k.length && k[0] === k[k.length - 1] ? k : k); x.stroke(); } }
    // bina gölgeleri (öğleden sonra güneşi): binaların tabanında yumuşak koyuluk
    x.fillStyle = 'rgba(40,35,30,0.28)';
    for (let bi = 0; bi < V.bina.length; bi++) {
      const bn = V.bina[bi], p = bn.p; if (!kutuda(p) || p.length < 3 || !binaTut(bn, bi)) continue;
      if (I.bosMu(p[0][0], p[0][1], 0.9) || (I.binaEngel && I.binaEngel(p))) continue;   // simge yapı alanında bina dikilmiyor: gölgesi de olmasın
      x.beginPath(); x.moveTo(p[0][0] + 0.35, p[0][1] + 0.25); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] + 0.35, p[i][1] + 0.25); x.closePath(); x.fill();
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 8;
    DOKULAR.push({ b, x, d });   // cami çevresi sonradan bu tuvale boyanır (camiCevresiBoya)
    return d;
  }
  const DOKULAR = [];
  /* 28 Ara 2026 (sahip: "binayı da düzelt", Topkapı surlarının önü): ana cadde her yerde 22 m genişlikte çiziliyordu, binaların
     tabanı ise gerçek yerinde. Sahil yolunda gerçek yol 10 m kadar; bu yüzden asfalt binaların altına 2-5 m giriyordu. Yarımada'yı
     çevreleyen sahil yolunda asfaltın iki kenarı artık en yakın duvara göre ayrı ayrı çekiliyor: bina yerinde kalır, önünde kaldırım kalır.
     Benzetme: duvara dayanan halının kenarını kıvırmak. */
  const YOL_PAY = 0.3, YOL_ENAZ = 0.35, DH_ = 4;   // duvarla asfalt arası 3 m; asfaltın bir yanı en az 3,5 m
  let DUVARLAR = null;   // ızgara: hücre → [ax, az, bx, bz, taban]
  // Bu noktaya bina dikilmeyecek mi? Topkapı'nın geniş boş dairesi harita boyandıktan sonra avlularının dikdörtgenlerine iner ve
  // surun dışındaki binalar geri gelir (camiCevresi); burada o son hâle göre karar verilir.
  function bosKalir(p, cx, cz) {
    if (I.binaEngel && I.binaEngel(p)) return true;
    if (!I.bosMu(cx, cz)) return false;
    const D = (I.YAPI_DAIRE || []).filter((d) => Math.hypot(d[0] - cx, d[1] - cz) < d[2]), Y = window.IST_YAPILAR;
    if (!D.length || !Y || !Y.topkapiAvlusunda || !Y.cevreli('topkapi') || D.some((d) => d[3] !== 'topkapi')) return true;
    return Y.topkapiAvlusunda(cx, cz) || p.some((q) => Y.topkapiAvlusunda(q[0], q[1]));
  }
  function duvarlar() {
    if (DUVARLAR) return DUVARLAR; DUVARLAR = new Map(); const B0 = I.BOLGELER[0];
    coz().bina.forEach((bn, bi) => {
      const p = bn.p; if (p.length < 3 || bn.tur === 7) return; const [cx, cz] = merkez(p);   // 7: sundurma, duvarı yok
      if (cx < B0.x0 || cx > B0.x1 || cz < B0.z0 || cz > B0.z1 || !binaTut(bn, bi)) return;
      if (bosKalir(p, cx, cz)) return;   // simge yapı alanı: bu bina dikilmiyor
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[j], b = p[i], k = [a[0], a[1], b[0], b[1], p];
        for (let u = Math.floor(Math.min(a[0], b[0]) / DH_); u <= Math.floor(Math.max(a[0], b[0]) / DH_); u++) for (let v = Math.floor(Math.min(a[1], b[1]) / DH_); v <= Math.floor(Math.max(a[1], b[1]) / DH_); v++) { const q = u * 100003 + v; let l = DUVARLAR.get(q); if (!l) DUVARLAR.set(q, l = []); l.push(k); }
      }
    });
    return DUVARLAR;
  }
  // yarımada sahil yolu mu: ana cadde, eski şehir bölgesinde, noktalarının çoğu denize 170 m'den yakın
  function sahilYolu(y) {
    if (y._sahil == null) { const B0 = I.BOLGELER[0]; let n = 0; if (y.sinif === 1 && !I.DONEM) for (const q of y.p) if (q[0] > B0.x0 && q[0] < B0.x1 && q[1] > B0.z0 && q[1] < B0.z1 && I.kiyiUzak(q[0], q[1]) < 17) n++; y._sahil = n * 2 > y.p.length; }
    return y._sahil;
  }
  // yolu 5 m'de bir örnekler; her örnekte sağ (n yönü) ve sol yarım genişlik: { x, z, nx, nz, sag, sol, dSag, dSol }
  function yolKenari(y) {
    if (y._kenar) return y._kenar; const hw = YOL[y.sinif][0] / 2, D = duvarlar(), P = [], R = hw + 0.45;
    y.p.forEach((a, i) => { const b = y.p[i + 1]; if (!b) { P.push(a); return; } const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
    return (y._kenar = P.map(([x, z], i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      let dSag = R, dSol = R;
      for (let u = Math.floor((x - R) / DH_); u <= Math.floor((x + R) / DH_); u++) for (let v = Math.floor((z - R) / DH_); v <= Math.floor((z + R) / DH_); v++) for (const k of D.get(u * 100003 + v) || []) {
        const ex = k[2] - k[0], ez = k[3] - k[1], t = Math.max(0, Math.min(1, ((x - k[0]) * ex + (z - k[1]) * ez) / (ex * ex + ez * ez || 1))), qx = k[0] + ex * t - x, qz = k[1] + ez * t - z, d = Math.hypot(qx, qz);
        if (d >= R) continue;
        const ic = O.icinde(k[4], x, z), yan = (qx * nx + qz * nz) * (ic ? -1 : 1);   // yolun ortası binanın içindeyse duvar öbür yanda sayılır
        if (yan >= 0) dSag = Math.min(dSag, ic ? 0 : d); else dSol = Math.min(dSol, ic ? 0 : d);
      }
      const g = (d) => Math.max(YOL_ENAZ, Math.min(hw, d - YOL_PAY));
      return { x, z, nx, nz, sag: g(dSag), sol: g(dSol), dSag, dSol };
    }));
  }
  // sahil yolunu değişen genişlikle boyar; ek: kaldırım payı
  function sahilYoluBoya(x, y, ek) {
    const K = yolKenari(y), w = (g, d) => ek ? Math.max(g, Math.min(g + ek, d - 0.03)) : g;
    x.beginPath(); K.forEach((q, i) => { const s = w(q.sag, q.dSag); x[i ? 'lineTo' : 'moveTo'](q.x + q.nx * s, q.z + q.nz * s); }); for (let i = K.length - 1; i >= 0; i--) { const q = K[i], s = w(q.sol, q.dSol); x.lineTo(q.x - q.nx * s, q.z - q.nz * s); } x.closePath(); x.fill();
    for (const q of K) { x.beginPath(); x.arc(q.x, q.z, Math.min(w(q.sag, q.dSag), w(q.sol, q.dSol)), 0, PI * 2); x.fill(); }   // dönemeç ve uçlar yuvarlak
  }
  O.yolKenari = (y) => (sahilYolu(y) ? yolKenari(y) : null);   // sınama için
  function yolBoya(x, yollar) {
    const yolCiz = (p) => { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); };
    x.lineCap = 'round'; x.lineJoin = 'round';
    const D = I && I.DONEM ? IST_DONEM.YOL : null;   // dönem: dar, toprak ve kaldırım taşı yollar, şerit çizgisi yok
    for (const s of [6, 5, 4, 3, 2, 1]) {
      let [w, dolgu, kenar] = YOL[s];
      if (D) { w *= s <= 2 ? 0.5 : s <= 4 ? 0.7 : 0.85; dolgu = D.dolgu[s - 1]; kenar = s <= 3 ? D.kenar : null; }
      const liste = yollar.filter((y) => y.sinif === s);
      const dar = (y) => !D && s === 1 && sahilYolu(y);
      if (kenar) { x.strokeStyle = x.fillStyle = kenar; x.lineWidth = w + 0.45; for (const y of liste) { if (dar(y)) { sahilYoluBoya(x, y, 0.225); continue; } yolCiz(y.p); x.stroke(); } }
      x.strokeStyle = x.fillStyle = dolgu; x.lineWidth = w; for (const y of liste) { if (dar(y)) { sahilYoluBoya(x, y, 0); continue; } yolCiz(y.p); x.stroke(); }
    }
    if (D) return;
    // şerit çizgileri: ana caddelerde kesik beyaz
    x.setLineDash([0.9, 1.1]); x.strokeStyle = 'rgba(235,232,220,0.85)'; x.lineWidth = 0.07;
    for (const y of yollar) if (y.sinif <= 2) {
      if (y.tek && sahilYolu(y)) { for (const o of [0.5, -0.5]) { yolCiz(yolKenari(y).map((q) => { const s = o > 0 ? q.sag : -q.sol; return [q.x + q.nx * s * 0.5, q.z + q.nz * s * 0.5]; })); x.stroke(); } }
      else if (y.tek) { for (const o of [-0.25, 0.25]) { yolCiz(kaydir(y.p, o * YOL[y.sinif][0])); x.stroke(); } }
      else { yolCiz(y.p); x.stroke(); }
    }
    x.setLineDash([]);
  }

  /* ---------- cami çevresi: bahçe, kapı önü meydanı, sokağa bağlanan yaya yolu (istanbul-yapilar.js camiCevresi) ---------- */
  // en yakın sokak noktası (cadde, sokak, yaya yolu; patika ve servis yolu değil): { x, z, d } ya da null
  O.yakinSokak = function (x0, z0, enCok) {
    const V = coz(); let en = null, enD = enCok;
    for (const y of V.yol) {
      if (y.sinif > 5) continue;
      const p = y.p;
      for (let i = 0; i + 1 < p.length; i++) {
        const ax = p[i][0], az = p[i][1], bx = p[i + 1][0], bz = p[i + 1][1];
        if (Math.min(ax, bx) > x0 + enD || Math.max(ax, bx) < x0 - enD || Math.min(az, bz) > z0 + enD || Math.max(az, bz) < z0 - enD) continue;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x0 - ax) * dx + (z0 - az) * dz) / L2));
        const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x0, qz - z0);
        if (d < enD && !(I && I.bosDortgende && I.bosDortgende(qx, qz))) { enD = d; en = { x: qx, z: qz, d }; }
      }
    }
    return en;
  };
  // döndürülmüş dikdörtgenin köşeleri (c, sn: yapının yönü)
  const dortKose = (q, c, sn) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q.x + a * q.hx * c + b * q.hz * sn, q.z - a * q.hx * sn + b * q.hz * c]);
  O.dortKose = dortKose;
  O.camiCevresiBoya = function (I_, liste) {
    I = I_; const V = coz();
    for (const T of DOKULAR) {
      const { b, x } = T; let degisti = false;
      for (const E of liste) {
        const BH = E.bahceler || [E.bahce], AY = E.ayaklar || [E.ayak];   // avlulu sarayda her avlu ayrı
        const kose = BH.flatMap((q) => dortKose(q, E.c, E.sn)).concat(dortKose(E.meydan, E.c, E.sn));
        if (!kose.some((q) => q[0] > b.x0 && q[0] < b.x1 && q[1] > b.z0 && q[1] < b.z1)) continue;
        degisti = true;
        const yol = (k) => { x.moveTo(k[0][0], k[0][1]); for (let i = 1; i < 4; i++) x.lineTo(k[i][0], k[i][1]); x.closePath(); };
        x.save();
        x.beginPath(); for (const q of BH) yol(dortKose(q, E.c, E.sn)); yol(dortKose(E.meydan, E.c, E.sn));
        if (E.yol) { const [ax, az, bx, bz] = E.yol, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; yol(dortKose({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: 0.9, hz: L / 2 + 0.3 }, uz, ux)); }
        x.clip('nonzero');
        // bahçe: çimen, kenarlarda koyulaşan (ağaç gölgesi); ayak izi taş döşeme; önde meydan ve yaya yolu taş
        x.fillStyle = E.tas ? '#cfc8b8' : '#8fb46a'; x.beginPath(); for (const q of BH) yol(dortKose(q, E.c, E.sn)); x.fill();
        x.strokeStyle = 'rgba(60,90,40,0.25)'; x.lineWidth = 0.6; x.stroke();
        x.fillStyle = '#d8cfbc'; x.beginPath(); for (const q of AY) yol(dortKose({ x: q.x, z: q.z, hx: q.hx + 0.6, hz: q.hz + 0.6 }, E.c, E.sn)); x.fill();
        x.beginPath(); yol(dortKose(E.meydan, E.c, E.sn)); x.fill();
        // meydanın taş döşemesi: ince derz ızgarası
        x.strokeStyle = 'rgba(120,105,85,0.18)'; x.lineWidth = 0.05;
        { const M = E.meydan; for (let a = -M.hx; a <= M.hx; a += 0.8) { const p = [[a, -M.hz], [a, M.hz]].map(([u, v]) => [M.x + u * E.c + v * E.sn, M.z - u * E.sn + v * E.c]); x.beginPath(); x.moveTo(p[0][0], p[0][1]); x.lineTo(p[1][0], p[1][1]); x.stroke(); }
          for (let v = -M.hz; v <= M.hz; v += 0.8) { const p = [[-M.hx, v], [M.hx, v]].map(([u, w]) => [M.x + u * E.c + w * E.sn, M.z - u * E.sn + w * E.c]); x.beginPath(); x.moveTo(p[0][0], p[0][1]); x.lineTo(p[1][0], p[1][1]); x.stroke(); } }
        if (E.yol) { const [ax, az, bx, bz] = E.yol; x.lineCap = 'round'; x.strokeStyle = '#a99d86'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ax, az); x.lineTo(bx, bz); x.stroke(); x.strokeStyle = '#d8cfbc'; x.lineWidth = 1.2; x.stroke(); }
        // sokaklar bahçenin üstünden geçmeye devam eder (gerçek yollar), deniz de denizdir
        yolBoya(x, V.yol.filter((y) => y.p.some((q) => Math.hypot(q[0] - E.bahce.x, q[1] - E.bahce.z) < Math.hypot(E.bahce.hx, E.bahce.hz) + 30)));
        if (I.DENIZ_POL) { x.fillStyle = '#2c5566'; x.beginPath(); for (const pp of [I.DENIZ_POL]) { x.moveTo(pp[0][0], pp[0][1]); for (let i = 1; i < pp.length; i++) x.lineTo(pp[i][0], pp[i][1]); x.closePath(); } x.fill('evenodd'); }
        x.restore();
      }
      // geri gelen evlerin gölgesi (eski boş daire içindeydiler, ilk boyamada atlanmışlardı)
      if (degisti) {
        x.fillStyle = 'rgba(40,35,30,0.28)';
        for (const bn of V.bina) {
          const p = bn.p, [cx, cz] = merkez(p);
          if (cx < b.x0 - 5 || cx > b.x1 + 5 || cz < b.z0 - 5 || cz > b.z1 + 5) continue;
          if (!liste.some((E) => E.eski && Math.hypot(p[0][0] - E.eski[0], p[0][1] - E.eski[1]) < E.eski[2] * 0.9)) continue;
          if (binaYok(p)) continue;
          x.beginPath(); x.moveTo(p[0][0] + 0.35, p[0][1] + 0.25); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] + 0.35, p[i][1] + 0.25); x.closePath(); x.fill();
        }
        T.d.needsUpdate = true;
      }
    }
  };
  // bina dikilmeyecek yer: merkezi boş alanda (simge yapı, köprü ayağı), bir köşesi ya da kenar ortası cami bahçesinde,
  // ya da bir simge yapının kendi kutusuna giriyor (Kız Kulesi'nin içinde, Selimiye Kışlası'nın üstünde, Hipodrom'da duran evler vardı)
  let YK = null; const YK_H = 4;
  function yapiKutulari() {
    YK = new Map();
    for (const k of I.KUTULAR || (I.ctx && I.ctx.KUTULAR) || []) {
      if (!k.yapi) continue;
      for (let i = Math.floor(k.x0 / YK_H); i <= Math.floor(k.x1 / YK_H); i++) for (let j = Math.floor(k.z0 / YK_H); j <= Math.floor(k.z1 / YK_H); j++) { const a = i * 100003 + j; let l = YK.get(a); if (!l) YK.set(a, l = []); l.push(k); }
    }
  }
  function yapiyaGirer(p) {
    if (!YK) { if (!I.KUTULAR && !(I.ctx && I.ctx.KUTULAR)) return false; yapiKutulari(); }
    if (!YK.size) return false;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    const gor = new Set();
    for (let i = Math.floor(x0 / YK_H); i <= Math.floor(x1 / YK_H); i++) for (let j = Math.floor(z0 / YK_H); j <= Math.floor(z1 / YK_H); j++) {
      for (const k of YK.get(i * 100003 + j) || []) {
        if (gor.has(k)) continue; gor.add(k);
        if (k.x1 < x0 || k.x0 > x1 || k.z1 < z0 || k.z0 > z1) continue;
        if (p.some((q) => q[0] > k.x0 && q[0] < k.x1 && q[1] > k.z0 && q[1] < k.z1)) return true;
        if (icinde(p, (k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2)) return true;
      }
    }
    return false;
  }
  O.yapiyaGirer = (p) => yapiyaGirer(p);
  // 22 Ara 2026: tarihi yapıların gerçek bina izleri (OSM: cami, kilise, tarihi yapı; 300 m² üstü). Konum denetimi, simge
  // yapıların maketteki izini bunlarla karşılaştırır. Kıyı çizgisi de aynı kaynaktan geldiği için ikisi birbiriyle tutarlıdır.
  let IZLER = null;
  O.izler = function () {
    if (IZLER) return IZLER;
    if (!O.hazir()) return [];
    IZLER = [];
    for (const bn of coz().bina) {
      if (bn.tur !== 2 && bn.tur !== 3 && bn.tur !== 9) continue;
      const A = Math.abs(alanHesap(bn.p)); if (A < 3) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of bn.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const [x, z] = merkez(bn.p);
      IZLER.push({ tur: bn.tur, p: bn.p, A, x, z, x0, x1, z0, z1 });
    }
    return IZLER;
  };
  O.icinde = (p, x, z) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) ic = !ic; } return ic; };
  function binaYok(p) {
    const [cx, cz] = merkez(p); if (I.bosMu(cx, cz)) return true;
    if (I.binaEngel && I.binaEngel(p)) return true;   // ör. Haliç Metro viyadüğünün altı (istanbul-halic.js)
    if (I.bosDortgende) for (let i = 0, j = p.length - 1; i < p.length; j = i++) for (const t of [0, 0.25, 0.5, 0.75]) if (I.bosDortgende(p[i][0] + (p[j][0] - p[i][0]) * t, p[i][1] + (p[j][1] - p[i][1]) * t)) return true;
    return yapiyaGirer(p);
  }
  function kaydir(p, o) {   // çizgiyi sağa/sola kaydır
    return p.map((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
      return [q[0] - tz * o, q[1] + tx * o];
    });
  }

  /* =====================================================================
     BİNALAR: duvar (pencereli doku) + çatı (düz ya da kiremitli), camilere kubbe ve minare
     ===================================================================== */
  const PARCA = 64;           // parça boyu (maket m): görünürlük ve çizim çağrısı dengesi
  const PARCALAR = [];        // { m, x, z }
  const DUVAR = ['#efe3cc', '#e8d6b8', '#dcc6a6', '#f2e9da', '#e4cdb7', '#d9d2c4', '#efdcc0', '#cdb79b', '#e9e0d0', '#f1d9b5', '#d8c0a8', '#c9c3b8'];
  const DUVAR_YENI = ['#d8d6d1', '#c9ccce', '#e6e2da', '#bfc4c8', '#dcd3c3', '#eeeeea'];
  // zemin kat dükkânları: yol kenarındaki duvarlarda camekân, tente, tabela (marka yok, yalnız renk ve harf lekeleri). 4 dükkân yan yana, 256×64
  const DUKKAN = [   // [tabela, tente 1, tente 2, vitrin malları]
    ['#b3262e', '#c8303a', '#f1ece2', ['#e9c46a', '#d1495b', '#edae49', '#8d6a4f']],   // fırın, pastane
    ['#1f6f50', '#2a8a62', '#f1ece2', ['#6a994e', '#a7c957', '#f2e8cf', '#bc4749']],   // manav, bakkal
    ['#20456e', '#2f5f93', '#e8edf2', ['#cdd7e2', '#8ea9c9', '#f4f4f4', '#3a5a80']],   // eczane, optik
    ['#7a4a1c', '#a8652a', '#f3dfb8', ['#c9a227', '#8b5e34', '#e8d5b0', '#6f4518']],   // kuyumcu, çaycı
  ];
  function dukkanDoku(gece) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    let t = 913; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    x.fillStyle = gece ? '#000' : '#d9d4cc'; x.fillRect(0, 0, 256, 64);
    DUKKAN.forEach(([tb, t1, t2, mal], k) => {
      const X = k * 64;
      if (!gece) {
        x.fillStyle = '#bdb6ab'; x.fillRect(X, 0, 4, 64); x.fillRect(X + 60, 0, 4, 64);   // ayak
        x.fillStyle = tb; x.fillRect(X + 4, 2, 56, 12);   // tabela
        x.fillStyle = 'rgba(255,255,255,0.85)'; for (let q = 0; q < 5; q++) x.fillRect(X + 12 + q * 8, 5, 5, 6);   // harfler (okunmaz)
        for (let q = 0; q < 7; q++) { x.fillStyle = q % 2 ? t2 : t1; x.fillRect(X + 4 + q * 8, 14, 8, 7); x.beginPath(); x.arc(X + 8 + q * 8, 21, 4, 0, Math.PI); x.fill(); }   // çizgili tente, dalgalı kenar
        const gr = x.createLinearGradient(0, 24, 0, 60); gr.addColorStop(0, '#2a3138'); gr.addColorStop(1, '#4a535b'); x.fillStyle = gr; x.fillRect(X + 6, 25, 36, 35);   // vitrin camı
        for (let raf = 0; raf < 3; raf++) { x.fillStyle = 'rgba(200,190,170,0.6)'; x.fillRect(X + 7, 33 + raf * 9, 34, 1); for (let q = 0; q < 6; q++) { x.fillStyle = mal[(q + raf + k) % 4]; x.fillRect(X + 8 + q * 5.5, 28 + raf * 9 + r() * 2, 4, 4); } }
        x.fillStyle = 'rgba(255,255,255,0.14)'; x.beginPath(); x.moveTo(X + 6, 44); x.lineTo(X + 22, 25); x.lineTo(X + 28, 25); x.lineTo(X + 6, 52); x.fill();
        x.fillStyle = '#3b2f28'; x.fillRect(X + 45, 26, 13, 34); x.fillStyle = '#5c6770'; x.fillRect(X + 47, 28, 9, 18); x.fillStyle = '#d8c07a'; x.fillRect(X + 54, 46, 2, 2);   // kapı
        x.fillStyle = '#8c857b'; x.fillRect(X + 4, 60, 56, 4);   // denizlik taşı
      } else {
        x.fillStyle = tb; x.fillRect(X + 4, 2, 56, 12); x.fillStyle = '#fff6dc'; for (let q = 0; q < 5; q++) x.fillRect(X + 12 + q * 8, 5, 5, 6);
        if (k !== 3) { x.fillStyle = '#ffe2a8'; x.fillRect(X + 6, 25, 36, 35); x.fillStyle = '#ffd48a'; x.fillRect(X + 47, 28, 9, 18); }   // biri kapalı: kepenk
      }
    });
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.wrapS = THREE.RepeatWrapping; d.anisotropy = 4; return d;
  }
  // Sarayburnu–Ahırkapı: 11 m yüksek deniz surunun hemen arkasındaki üç adsız bina (OSM 1338593491, 1338593488 ve İncili Köşk
  // kalıntısının güneyindeki). Haritada boyları yok, rastgele 3–5 kat çıkıyordu; surun üstünden görünmedikleri için 2 kat sayılır.
  const SUR_ARKASI = [[29.3, 36.9], [27.2, 59.8], [24.6, 68.5]];
  const DUK_U = 0.85;   // bir dükkânın genişliği (maket m)
  let EVLER_SON = null;   // trafik şeritleri binalardan kaçınsın diye (trafikYollari)
  O.kur = function (I_, sahne, EVLER, AGACLAR) {
    I = I_; const V = coz(), tam = I.KADEME === 'tam'; EVLER_SON = EVLER;
    const kova = new Map();   // parça anahtarı → dizi
    const kovaAl = (x, z) => {
      const k = Math.floor(x / PARCA) * 1000 + Math.floor(z / PARCA);
      let b = kova.get(k); if (!b) kova.set(k, b = { p: [], n: [], uv: [], c: [], x: (Math.floor(x / PARCA) + 0.5) * PARCA, z: (Math.floor(z / PARCA) + 0.5) * PARCA }); return b;
    };
    const dkova = new Map();   // zemin kat dükkânları ayrı malzemeyle
    const dkovaAl = (x, z) => {
      const k = Math.floor(x / PARCA) * 1000 + Math.floor(z / PARCA);
      let b = dkova.get(k); if (!b) dkova.set(k, b = { p: [], n: [], uv: [], c: [], x: (Math.floor(x / PARCA) + 0.5) * PARCA, z: (Math.floor(z / PARCA) + 0.5) * PARCA }); return b;
    };
    // yol kenarı ızgarası (1 maket m): duvarın önü yolsa zemin katı dükkân olur
    const YG = (() => {
      if (I.DONEM) return null;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const b of I.BOLGELER) { x0 = Math.min(x0, b.x0); z0 = Math.min(z0, b.z0); x1 = Math.max(x1, b.x1); z1 = Math.max(z1, b.z1); }
      const W = Math.ceil(x1 - x0) + 1, H = Math.ceil(z1 - z0) + 1; if (W * H > 2.4e7) return null;
      const a = new Uint8Array(W * H);
      for (const y of V.yol) { if (y.sinif < 1 || y.sinif > 5) continue; const r = YOL[y.sinif][0] / 2 + 0.9, p = y.p;
        for (let i = 0; i + 1 < p.length; i++) { const A = p[i], B = p[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
          for (let s = 0; s <= L; s += 0.7) { const cx = A[0] + (B[0] - A[0]) * s / (L || 1), cz = A[1] + (B[1] - A[1]) * s / (L || 1);
            for (let dz = -r; dz <= r; dz += 0.7) for (let dx = -r; dx <= r; dx += 0.7) { if (dx * dx + dz * dz > r * r) continue; const gi = Math.floor(cx + dx - x0), gj = Math.floor(cz + dz - z0); if (gi >= 0 && gj >= 0 && gi < W && gj < H) a[gj * W + gi] = 1; } } } }
      return (x, z) => { const gi = Math.floor(x - x0), gj = Math.floor(z - z0); return gi >= 0 && gj >= 0 && gi < W && gj < H && a[gj * W + gi] === 1; };
    })();
    const hsh = (k) => { let h = (k * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
    let dukSayi = 0;
    const cl = new THREE.Color();
    const renk = (hex) => cl.set(hex).convertSRGBToLinear();
    const BEYAZ = new THREE.Color(1, 1, 1);
    const v3 = new THREE.Vector3(), w3 = new THREE.Vector3(), n3 = new THREE.Vector3();
    // üçgen ekle: istenen normale göre sarım düzeltilir
    function ucgen(B, a, b, c, nx, ny, nz, uva, uvb, uvc, col) {
      v3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); w3.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); n3.crossVectors(v3, w3);
      if (n3.x * nx + n3.y * ny + n3.z * nz < 0) { const t = b; b = c; c = t; const u = uvb; uvb = uvc; uvc = u; }
      B.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      B.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      B.uv.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
      B.c.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
    }
    const BOS_UV = [1 / 64, 1 - 1 / 64];
    const YALI = ['#f3ead8', '#ead6b6', '#dcb894', '#b9573f', '#c8735a', '#f6f1e7', '#e2c9a2', '#9c4a36'];   // krem, hardal, aşı boyası (yalı kırmızısı)   // pencere dokusunun boş köşesi: çatılar düz renk
    const kubbe = [], minare = [];
    let sayi = 0;
    V.bina.forEach((bn, bi) => {
      const p = bn.p, n = p.length; if (n < 3) return;
      const [cx, cz] = merkez(p);
      const bolge = I.bolgede(cx, cz); if (!bolge) return;
      if (binaYok(p) || I.suMu(cx, cz)) return;   // simge yapıların, köprü ayaklarının, cami bahçelerinin yeri
      if (!binaTut(bn, bi)) return;               // zaman yolculuğu: o yıl burası bağ, bahçe
      const A = Math.abs(alanHesap(p));                   // maket m² (1 = 100 m²)
      tohum = 1000 + bi * 7;
      const DN = I.DONEM && bn.tur !== 2, han = DN && A > 12;   // dönem evi; büyük taban: kârgir han, medrese
      // yükseklik (gerçek m): etiket varsa o, yoksa türe ve semte göre
      const tarihi = bolge === I.BOLGELER[0];
      // Boğaz kıyısı: köy dokusu alçak; suyun kıyısındaki küçük yapılar yalı (2–3 kat, kırma çatı, yalı renkleri)
      const bogaz = !!(bolge.ad && bolge.ad.startsWith('Boğaz'));
      const yali = bogaz && !bn.h && A < 9 && bn.tur !== 2 && bn.tur !== 4 && bn.tur !== 5 && bn.tur !== 9 && bn.tur !== 7 && I.kiyiUzak(cx, cz) < 4;
      let hr = bn.h, kat = 0;
      if (!hr && !DN && SUR_ARKASI.some((q) => Math.hypot(q[0] - cx, q[1] - cz) < 1)) hr = 6.4;
      if (DN) { hr = 0; kat = han ? 2 : A < 0.5 ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 2); }   // 1–3 katlı ahşap konak
      else if (!hr) {
        if (bn.tur === 6) kat = 2;
        else if (bn.tur === 2) hr = 7 + Math.sqrt(A * 100) * 0.12;
        else if (bn.tur === 3) hr = 12;
        else if (bn.tur === 8) hr = 12;
        else if (bn.tur === 9) hr = 9;
        else if (bn.tur === 7) hr = 4;
        else if (bn.tur === 5) kat = 4;
        else if (bn.tur === 4) kat = 4 + Math.floor(rnd() * 4);
        else kat = yali ? 2 + Math.floor(rnd() * 2) : A < 0.5 ? 2 + Math.floor(rnd() * 2) : tarihi ? 3 + Math.floor(rnd() * 3) : bogaz ? 2 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 4);
        if (kat) hr = kat * 3.2;
      }
      const Hm = Math.max(0.5, binaH(hr));
      let gmin = 1e9, gmax = -1e9;
      for (const q of p) { const g = I.zemin(q[0], q[1]).y; if (g < gmin) gmin = g; if (g > gmax) gmax = g; }
      const y0 = (bn.tur === 7 ? gmax + Hm - 0.12 : gmin - 0.15), ust = gmax + Hm;
      const B = kovaAl(cx, cz);
      // duvar rengi
      const tas = bn.tur === 2 || bn.tur === 9;
      const dr = DN ? renk(han ? ['#d9cfb8', '#cfc3a8', '#e0d6c0'][(rnd() * 3) | 0] : IST_DONEM.DUVAR[(rnd() * IST_DONEM.DUVAR.length) | 0]).clone() : yali ? renk(YALI[(rnd() * YALI.length) | 0]).clone() : tas ? renk(['#e7dfcf', '#ddd3c0', '#efe8da'][(rnd() * 3) | 0]) : renk((bn.tur === 4 || bn.tur === 5 ? DUVAR_YENI : DUVAR)[(rnd() * (bn.tur === 4 || bn.tur === 5 ? DUVAR_YENI.length : DUVAR.length)) | 0]).clone();
      const dukBina = YG && !DN && !yali && !tas && bn.tur !== 3 && bn.tur !== 6 && bn.tur !== 7 && bn.tur !== 8 && Hm >= KAT * 2.2, dukOran = bogaz ? 0.5 : 0.85;
      // duvarlar
      let cevre = 0;
      const pencereU = tas ? 2.8 : 1.4;   // 4 pencere aralığı
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue;
        const nx = dz / L, nz = -dx / L;   // dış normal (saat yönü tersine taban)
        const u0 = cevre / pencereU, u1 = (cevre + L) / pencereU; cevre += L;
        const vA = (ust - y0) / (KAT * 4);
        ucgen(B, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], ust, b[1]], nx, 0, nz, [u0, 1 - vA], [u1, 1 - vA], [u1, 1], dr);
        ucgen(B, [a[0], y0, a[1]], [b[0], ust, b[1]], [a[0], ust, a[1]], nx, 0, nz, [u0, 1 - vA], [u1, 1], [u0, 1], dr);
        if (dukBina && L > 0.45) {   // zemin kat dükkânı: yola bakan duvara, duvardan 3 cm önde
          const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
          if (YG(mx + nx * 0.9, mz + nz * 0.9) && !YG(mx - nx * 0.6, mz - nz * 0.6) && hsh(bi * 31 + i) < dukOran) {
            const ga = I.zemin(a[0], a[1]).y, gb = I.zemin(b[0], b[1]).y, o = 0.03, h = KAT * 0.9, DB = dkovaAl(cx, cz), du = (bi % 4) * DUK_U;
            const A0 = [a[0] + nx * o, Math.max(y0, ga - 0.06), a[1] + nz * o], B0 = [b[0] + nx * o, Math.max(y0, gb - 0.06), b[1] + nz * o];
            const A1 = [A0[0], Math.min(ust - 0.05, ga + h), A0[2]], B1 = [B0[0], Math.min(ust - 0.05, gb + h), B0[2]];
            const s0 = (du + (cevre - L)) / DUK_U, s1 = (du + cevre) / DUK_U, ta = Math.min(1, (A1[1] - A0[1]) / h), tb = Math.min(1, (B1[1] - B0[1]) / h);   // kısa duvarda tabela üstte kalsın
            ucgen(DB, A0, B0, B1, nx, 0, nz, [s0, 1 - ta], [s1, 1 - tb], [s1, 1], BEYAZ);
            ucgen(DB, A0, B1, A1, nx, 0, nz, [s0, 1 - ta], [s1, 1], [s0, 1], BEYAZ);
            dukSayi++;
          }
        }
        // gece: bu duvardaki yanan pencereler (ışık noktası)
        if (GN && bn.tur !== 7) { const nk = Math.max(1, Math.floor((ust - y0 - 0.15) / KAT)), np = Math.floor(L / 0.7), ol = (yali ? 0.35 : 0.08) * GKAT * (DN ? 0.35 : 1);   // dönemde kandil ışığı: seyrek
          for (let k = 0; k < nk; k++) for (let j = 0; j < np; j++) if (rnd() < ol) { const u = (j + 0.5) / np; GN.ekle('pencere', a[0] + dx * u + nx * 0.04, y0 + 0.2 + (k + 0.5) * KAT, a[1] + dz * u + nz * 0.04, GN.pencereRengi(rnd)); } }
      }
      if (window.IST_ISIK && !I.DONEM) IST_ISIK.bina(I, bn.tur, yali, p, y0, ust, cx, cz, A, dr, pencereU, KAT * 4);   // gece: kıyıdaki yalı, köşk ve camiler (istanbul-isik.js)
      // çatı
      let disbukey = n <= 8;
      if (disbukey) for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0) { disbukey = false; break; }
      }
      const kiremit = DN ? disbukey && !han && rnd() < 0.92 : disbukey && !tas && bn.tur !== 4 && bn.tur !== 5 && bn.tur !== 7 && rnd() < (yali ? 0.92 : A < 4 ? (tarihi || bogaz ? 0.6 : 0.45) : 0.15);
      if (kiremit) {
        const rc = cl.setHSL(0.025 + rnd() * 0.025, 0.5, 0.38 + rnd() * 0.1).convertSRGBToLinear().clone();
        const yuk = Math.min(0.7, 0.3 * Math.sqrt(A)), tepe = [cx, ust + yuk, cz];
        for (let i = 0; i < n; i++) {
          const a = p[i], b = p[(i + 1) % n];
          const A3 = [a[0], ust, a[1]], B3 = [b[0], ust, b[1]];
          v3.set(B3[0] - A3[0], 0, B3[2] - A3[2]); w3.set(tepe[0] - A3[0], tepe[1] - A3[1], tepe[2] - A3[2]); n3.crossVectors(v3, w3).normalize();
          if (n3.y < 0) n3.negate();
          ucgen(B, A3, B3, tepe, n3.x, n3.y, n3.z, BOS_UV, BOS_UV, BOS_UV, rc);
        }
      } else {
        const rc = renk(DN ? (han && rnd() < 0.3 ? ['#8d9196', '#9a9ea2'] : ['#9a5a3e', '#8a4e36', '#7c6a58'])[(rnd() * 2) | 0] : ['#a7a29a', '#938f88', '#b8b2a7', '#9c9890', '#aaa49a'][(rnd() * 5) | 0]).clone();   // dönem: kurşun kaplı han, düz kiremit
        const v2 = p.map((q) => new THREE.Vector2(q[0], q[1]));
        let tri; try { tri = THREE.ShapeUtils.triangulateShape(v2, []); } catch (e) { tri = []; }
        for (const t of tri) ucgen(B, [p[t[0]][0], ust, p[t[0]][1]], [p[t[1]][0], ust, p[t[1]][1]], [p[t[2]][0], ust, p[t[2]][1]], 0, 1, 0, BOS_UV, BOS_UV, BOS_UV, rc);
        if (bn.tur === 7) for (const t of tri) ucgen(B, [p[t[0]][0], y0, p[t[0]][1]], [p[t[1]][0], y0, p[t[1]][1]], [p[t[2]][0], y0, p[t[2]][1]], 0, -1, 0, BOS_UV, BOS_UV, BOS_UV, rc);
        // sundurma (yalnız çatı: benzinlik, pazar yeri, peron saçağı): 21 Ara 2026 denetimi 78'ini "evin altı boş" saydı; gerçekte
        // direkler üstünde durur. Köşelerine yerden çatıya ince direk dikilir; denetim onu ev saymaz ('sundurma').
        if (bn.tur === 7) for (const q0 of p.length <= 8 ? p : dikdortgenKose(dikdortgen(p))) {
          const q = [q0[0] + (cx - q0[0]) * 0.08, q0[1] + (cz - q0[1]) * 0.08];
          const g = I.zemin(q[0], q[1]), gy = g.su ? 0 : g.y, e = 0.05, cr = renk('#8e8a84').clone();
          for (const [ax, az, bx, bz] of [[-e, -e, e, -e], [e, -e, e, e], [e, e, -e, e], [-e, e, -e, -e]]) {
            const nx = Math.sign(az + bz) === 0 ? Math.sign(ax) : 0, nz = Math.sign(ax + bx) === 0 ? Math.sign(az) : 0;
            ucgen(B, [q[0] + ax, gy, q[1] + az], [q[0] + bx, gy, q[1] + bz], [q[0] + bx, y0, q[1] + bz], nx, 0, nz, BOS_UV, BOS_UV, BOS_UV, cr);
            ucgen(B, [q[0] + ax, gy, q[1] + az], [q[0] + bx, y0, q[1] + bz], [q[0] + ax, y0, q[1] + az], nx, 0, nz, BOS_UV, BOS_UV, BOS_UV, cr);
          }
        }
      }
      // cami: kubbe ve (büyükse) minare
      let tavan = ust;
      if (bn.tur === 2 && A >= 0.45) {
        const r = Math.min(3.2, 0.42 * Math.sqrt(A));
        kubbe.push([cx, ust - r * 0.05, cz, r]); tavan = ust + r;
        if (A >= 0.9) {
          let en = p[0], ed = 0; for (const q of p) { const d = Math.hypot(q[0] - cx, q[1] - cz); if (d > ed) { ed = d; en = q; } }
          const mx = en[0] + (cx - en[0]) * 0.12, mz = en[1] + (cz - en[1]) * 0.12, mh = Math.max(3, Hm + r * 2.3 + 1.2);
          minare.push([mx, gmin, mz, mh + (ust - gmin) - Hm, Math.min(0.16, 0.07 + r * 0.025)]);
          EVLER.push({ x0: mx - 0.25, x1: mx + 0.25, z0: mz - 0.25, z1: mz + 0.25, y0: gmin, ust: gmin + mh + (ust - gmin) - Hm, ad: 'minare' });
        }
      }
      // çarpışma: dönük dikdörtgen (en küçük alanlı) parçalara bölünür
      const ob = dikdortgen(p);
      I.donukKutu(EVLER, ob.x, ob.z, ob.w * 0.92, ob.d * 0.92, ob.aci, y0, tavan, bn.tur === 2 ? 'cami' : bn.tur === 7 ? 'sundurma' : 'ev');
      if (kiremit) I.catiKutu(EVLER, ob.x, ob.z, ob.w * 0.92, ob.d * 0.92, ob.aci, ust, Math.min(0.7, 0.3 * Math.sqrt(A)), 'cati');
      sayi++;
    });
    // ağları kur
    const malz = new THREE.MeshStandardMaterial({ vertexColors: true, map: I.pencereDoku(), roughness: 0.88, emissive: '#ffc874', emissiveMap: I.pencereIsik(), emissiveIntensity: 0 });
    malz.map.wrapS = malz.map.wrapT = THREE.RepeatWrapping; malz.emissiveMap.wrapS = malz.emissiveMap.wrapT = THREE.RepeatWrapping;
    malz.map.anisotropy = 4;
    if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([malz, 1.0]);
    for (const B of kova.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, malz); m.castShadow = tam; m.receiveShadow = true; sahne.add(m);
      PARCALAR.push({ m, x: B.x, z: B.z });
    }
    if (dkova.size) {
      const dm = new THREE.MeshStandardMaterial({ map: dukkanDoku(false), roughness: 0.7, emissive: '#ffd08a', emissiveMap: dukkanDoku(true), emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([dm, 1.0]);
      for (const B of dkova.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, dm); m.receiveShadow = true; sahne.add(m); PARCALAR.push({ m, x: B.x, z: B.z });
      }
    }
    O.dukkanSayisi = dukSayi;
    camiKur(sahne, kubbe, minare);
    agacKur(sahne, V, AGACLAR, tam);
    trafikYollari(V);
    O.binaSayisi = sayi; O.camiSayisi = kubbe.length;
    I.osmBinaSayisi = sayi;
  };

  // en küçük alanlı döndürülmüş dikdörtgen (kenar yönlerini dener)
  function dikdortgenKose(o) { const c = Math.cos(o.aci), s = Math.sin(o.aci); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o.x + u * o.w / 2 * c + v * o.d / 2 * s, o.z - u * o.w / 2 * s + v * o.d / 2 * c]); }
  function dikdortgen(p) {
    let en = null;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]; let ux = b[0] - a[0], uz = b[1] - a[1]; const L = Math.hypot(ux, uz); if (L < 1e-3) continue; ux /= L; uz /= L;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const q of p) { const u = q[0] * ux + q[1] * uz, v = -q[0] * uz + q[1] * ux; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const s = (u1 - u0) * (v1 - v0);
      if (!en || s < en.s) { const um = (u0 + u1) / 2, vm = (v0 + v1) / 2; en = { s, x: um * ux - vm * uz, z: um * uz + vm * ux, w: u1 - u0, d: v1 - v0, aci: Math.atan2(-uz, ux) }; }
    }
    return en;
  }

  function camiKur(sahne, kubbe, minare) {
    if (window.IST_ISIK) IST_ISIK.camiler(I, kubbe, minare);   // gece: kıyı camileri
    const o = new THREE.Object3D();
    if (kubbe.length) {
      const km = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#8f989e', roughness: 0.55, metalness: 0.25 }), kubbe.length);
      const alem = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#c9a44a', metalness: 0.7, roughness: 0.35 }), kubbe.length);
      kubbe.forEach(([x, y, z, r], i) => {
        o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(r, r * 0.9, r); o.updateMatrix(); km.setMatrixAt(i, o.matrix);
        o.position.set(x, y + r * 0.9 + 0.2, z); o.scale.setScalar(Math.max(0.8, r * 0.6)); o.updateMatrix(); alem.setMatrixAt(i, o.matrix);
      });
      km.castShadow = I.KADEME === 'tam'; km.receiveShadow = true; sahne.add(km, alem);
      if (I.ctx && I.ctx.GECE) { km.material.emissive.set('#ffcf8a'); I.ctx.GECE.malz.push([km.material, 0.22]); }   // gece: kubbeler aydınlatılmış
    }
    if (minare.length) {
      const tasM = new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.8 });
      const gov = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.1, 1, 10), tasM, minare.length);
      const ser = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 1, 12), tasM, minare.length);
      const kul = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 10), new THREE.MeshStandardMaterial({ color: '#7f8a92', roughness: 0.5, metalness: 0.3 }), minare.length);
      minare.forEach(([x, y, z, h, r], i) => {
        o.rotation.set(0, 0, 0);
        o.position.set(x, y + h / 2, z); o.scale.set(r, h, r); o.updateMatrix(); gov.setMatrixAt(i, o.matrix);
        o.position.set(x, y + h * 0.78, z); o.scale.set(r * 1.7, 0.12, r * 1.7); o.updateMatrix(); ser.setMatrixAt(i, o.matrix);
        o.position.set(x, y + h + r * 2.2, z); o.scale.set(r * 1.05, r * 4.4, r * 1.05); o.updateMatrix(); kul.setMatrixAt(i, o.matrix);
      });
      gov.castShadow = I.KADEME === 'tam'; sahne.add(gov, ser, kul);
      // gece: şerefede beyaz ışık halkası, minare gövdesi ve kubbe hafif aydınlatılmış
      if (GN) for (const [x, y, z, h, r] of minare) for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; GN.ekle('serefe', x + Math.cos(a) * r * 1.8, y + h * 0.78 + 0.08, z + Math.sin(a) * r * 1.8, k % 2 ? '#fff6e0' : '#e9fff2'); }
      if (I.ctx && I.ctx.GECE) { tasM.emissive.set('#ffd9a0'); I.ctx.GECE.malz.push([tasM, 0.32]); }
    }
  }

  /* ---------- ağaçlar: OSM ağaçları, parklar/korular/mezarlıklar ve boş arsalar (avlu, bahçe, yol kenarı) ----------
     Doluluk ızgarası (0,6 m): binalar, dolgu kutuları, yollar, raylar, meydan/otopark/saha/su alanları. Boş hücrelere
     bağlama göre tür seçilerek ağaç dikilir: Tarihi Yarımada'da çınar ağırlıklı, Boğaz'da fıstık çamı, sedir, erguvan. */
  function agacKur(sahne, V, AGACLAR, tam) {
    const AG = window.IST_AGAC; if (!AG) return;
    const yer = [];
    const HC = 0.6;
    let gx0 = 1e9, gz0 = 1e9, gx1 = -1e9, gz1 = -1e9;
    for (const b of I.BOLGELER) { gx0 = Math.min(gx0, b.x0); gz0 = Math.min(gz0, b.z0); gx1 = Math.max(gx1, b.x1); gz1 = Math.max(gz1, b.z1); }
    const GW = Math.ceil((gx1 - gx0) / HC) + 1, GH = Math.ceil((gz1 - gz0) / HC) + 1;
    const dolu = new Uint8Array(GW * GH);
    const kutuDoldur = (x0, z0, x1, z1) => {
      const i0 = Math.max(0, Math.floor((x0 - gx0) / HC)), i1 = Math.min(GW - 1, Math.floor((x1 - gx0) / HC));
      const j0 = Math.max(0, Math.floor((z0 - gz0) / HC)), j1 = Math.min(GH - 1, Math.floor((z1 - gz0) / HC));
      for (let j = j0; j <= j1; j++) dolu.fill(1, j * GW + i0, j * GW + i1 + 1);
    };
    const polDoldur = (p, pay) => {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      if ((x1 - x0) * (z1 - z0) < 6) { kutuDoldur(x0 - pay, z0 - pay, x1 + pay, z1 + pay); return; }
      for (let z = z0 - pay; z <= z1 + pay; z += HC) for (let x = x0 - pay; x <= x1 + pay; x += HC) if (icinde(p, x, z)) kutuDoldur(x - pay, z - pay, x + pay, z + pay);
    };
    const cizgiDoldur = (p, r) => {
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = 0; t <= L; t += HC * 0.8) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L; kutuDoldur(x - r, z - r, x + r, z + r); }
      }
    };
    const bos = (x, z) => { const i = Math.floor((x - gx0) / HC), j = Math.floor((z - gz0) / HC); return i >= 0 && j >= 0 && i < GW && j < GH && !dolu[j * GW + i]; };
    // cami bahçesine düşen (dikilmeyen) binaların yeri ağaçlanabilir; caminin kendisi, kapı önü meydanı ve yaya yolu ağaçsız
    V.bina.forEach((bn, bi) => { if (bn.p.length >= 3 && binaTut(bn, bi) && !(I.bosDortgende && bn.p.some((q) => I.bosDortgende(q[0], q[1])))) polDoldur(bn.p, 0.45); });
    for (const E of I.CAMI_CEVRE || []) {
      const dDoldur = (q, c, sn) => { for (let a = -q.hx; a <= q.hx; a += HC * 0.7) for (let b2 = -q.hz; b2 <= q.hz; b2 += HC * 0.7) { const x = q.x + a * c + b2 * sn, z = q.z - a * sn + b2 * c; kutuDoldur(x - 0.4, z - 0.4, x + 0.4, z + 0.4); } };
      for (const q of E.ayaklar || [E.ayak]) dDoldur({ x: q.x, z: q.z, hx: q.hx + 0.3, hz: q.hz + 0.3 }, E.c, E.sn); dDoldur(E.meydan, E.c, E.sn); if (E.tas) dDoldur(E.bahce, E.c, E.sn);
      if (E.yol) { const [ax, az, bx, bz] = E.yol, L = Math.hypot(bx - ax, bz - az); dDoldur({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: 0.8, hz: L / 2 }, (bz - az) / L, (bx - ax) / L); }
    }
    for (const y of V.yol) if (yolTut(y)) cizgiDoldur(y.p, (YOL[y.sinif] ? YOL[y.sinif][0] : 0.6) * (I.DONEM ? 0.6 : 1) / 2 + 0.25);
    if (!I.DONEM) for (const r of V.ray) cizgiDoldur(r.p, 0.7);
    if (window.IST_TRAMVAY && !I.DONEM) cizgiDoldur(IST_TRAMVAY.HAT, 1.15);   // T1 çift hat ve duraklar
    for (const a of V.alan) if (a.tur >= 4) polDoldur(a.p, 0.3);
    { const S = sehirCoz(); const [a16, a8, n] = S.ic;   // OSM'de çizilmemiş binalar için dolgu kutuları
      for (let k = 0; k < n; k++) { if (!(a8[k * 4 + 2] & 16) || (I.DONEM && DH(50000 + k) >= IST_DONEM.yerlesim(I, a16[k * 4] / 10, a16[k * 4 + 1] / 10))) continue; const x = a16[k * 4] / 10, z = a16[k * 4 + 1] / 10, r = Math.max(a16[k * 4 + 2], a16[k * 4 + 3]) / 10 + 0.4; if (x > gx0 && x < gx1 && z > gz0 && z < gz1) kutuDoldur(x - r, z - r, x + r, z + r); } }
    // simge yapılar: dairesel boşluk yerine yapının kendi kutuları (saray avluları, cami bahçeleri ağaçlansın)
    for (const k of I.KUTULAR || []) if (k.yapi || k.kati) kutuDoldur(k.x0 - 0.5, k.z0 - 0.5, k.x1 + 0.5, k.z1 + 0.5);
    const baglam = (x, z, tur) => {
      const b = I.bolgede(x, z), ad = b ? b.ad : '';
      if (tur === 3) return 'mezarlik';
      if (ad.startsWith('Tarihi')) return tur === 2 ? 'koru' : 'yarimada';
      if (ad.startsWith('Boğaz')) return tur ? 'koru' : 'sokak';
      return tur === 2 ? 'orman' : tur === 1 ? 'koru' : 'sokak';
    };
    const ekle = (x, z, s, tur, isaretle) => {
      const b = I.bolgede(x, z); if (!b) return false;
      const g = I.zemin(x, z); if (g.su) return false;
      if (I.agacYok && I.agacYok(x, z)) return false;   // zaman yolculuğunda açık kalması gereken yol (ör. surre kafilesi, 1845)
      yer.push({ x, z, y: g.y, s, tur, bogaz: b && b.ad.startsWith('Boğaz') });
      if (isaretle) kutuDoldur(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
      return true;
    };
    // 1) OSM'de tek tek çizilmiş ağaçlar
    for (const [x, z] of V.agac) if (bos(x, z)) ekle(x, z, 0.3 + rnd() * 0.15, AG.sec(baglam(x, z, 0)), true);
    // 2) park, koru, mezarlık: büyük parklar ormanlık (Gülhane, Yıldız, Emirgan gibi)
    for (const a of V.alan) {
      if (a.tur !== 1 && a.tur !== 2 && a.tur !== 3) continue;
      const A = Math.abs(alanHesap(a.p));
      const yog = a.tur === 2 ? 1.5 : a.tur === 3 ? 0.9 : A > 120 ? 1.15 : A > 25 ? 0.7 : 0.35;
      const n = Math.min(9000, Math.round(A * yog));
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of a.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const [cx, cz] = merkez(a.p), bg = baglam(cx, cz, a.tur);
      for (let k = 0, t = 0; k < n && t < n * 4; t++) {
        const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
        if (!icinde(a.p, x, z) || !bos(x, z)) continue; k++;
        ekle(x, z, 0.3 + rnd() * 0.2, AG.sec(bg), true);
      }
    }
    const camiAgac = [];
    // 2b) cami bahçeleri: caminin çevresinde çınar sıraları; kıble duvarının arkasında (hazire) serviler
    for (const E of I.CAMI_CEVRE || []) {
      const A0 = E.ayak, M = E.meydan, mY = (x, z) => { const dx = x - M.x, dz = z - M.z; return Math.abs(dx * E.c - dz * E.sn) < M.hx + 0.4 && Math.abs(dx * E.sn + dz * E.c) < M.hz + 0.4; };
      if (E.agaclar) { for (const [x, z, b] of E.agaclar) if (!(I.kiyiUzak && I.kiyiUzak(x, z) < 0.6) && ekle(x, z, b, AG.sec('sokak'), true)) camiAgac.push(yer.pop()); continue; }   // Ortaköy rıhtımı: ağaçlar yalnız bilinen yerlerinde
      if (E.ayaklar) continue;   // avlulu saray: ağaçlarını kendisi diker (selvi ve çınar sıraları modelde)
      const pay = E.bahce.hx - A0.hx;
      for (const o of pay > 2.6 ? [1.1, pay - 0.9] : [pay / 2]) {
        const hx = A0.hx + o, hz = A0.hz + o;
        for (const [u0, v0, u1, v1, arka] of [[-hx, -hz, hx, -hz, true], [hx, -hz, hx, hz], [hx, hz, -hx, hz], [-hx, hz, -hx, -hz]]) {
          const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 1.7));
          for (let i = 0; i <= n; i++) {
            const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n, x = A0.x + u * E.c + v * E.sn, z = A0.z - u * E.sn + v * E.c;
            if (!bos(x, z) || mY(x, z) || (I.kiyiUzak && I.kiyiUzak(x, z) < 0.8)) continue;
            if (ekle(x, z, 0.3 + rnd() * 0.16, AG.sec(E.tur === 'saray' ? 'koru' : arka ? 'mezarlik' : 'yarimada'), true)) camiAgac.push(yer.pop());   // ağaç sınırında elenmesin
          }
        }
      }
    }
    // 3) boş arsalar: avlular, bahçeler, yol kenarları
    const ADIM = 1.25;
    for (const b of I.BOLGELER) {
      const tarihi = b.ad.startsWith('Tarihi'), bogaz = b.ad.startsWith('Boğaz');
      const olas0 = bogaz ? 0.5 : tarihi ? 0.42 : 0.34;
      const saray = (I.YAPI_DAIRE || []).filter((d) => /^(topkapi|dolmabahce|beylerbeyi|ciragan|kucuksu|hidiv|selimiye)$/.test(d[3]) && !(window.IST_YAPILAR && IST_YAPILAR.cevreli && IST_YAPILAR.cevreli(d[3])));
      for (let z = b.z0 + ADIM / 2; z < b.z1; z += ADIM) for (let x = b.x0 + ADIM / 2; x < b.x1; x += ADIM) {
        const bahce = saray.some((d) => Math.hypot(x - d[0], z - d[1]) < d[2]), camiB = !bahce && I.bosDortgende && I.bosDortgende(x, z);
        const olas = I.DONEM ? Math.max(olas0, 0.6 * (1 - IST_DONEM.yerlesim(I, x, z))) : olas0;   // dönem: yerleşim dışı bağ, bahçe, koru
        if (rnd() > (bahce ? 0.75 : camiB ? 0.6 : olas)) continue;
        const jx = x + (rnd() - 0.5) * ADIM * 0.8, jz = z + (rnd() - 0.5) * ADIM * 0.8;
        if (!bos(jx, jz) || !bos(jx + 0.6, jz) || !bos(jx - 0.6, jz) || !bos(jx, jz + 0.6) || !bos(jx, jz - 0.6)) continue;
        if (I.kiyiUzak && I.kiyiUzak(jx, jz) < 0.8) continue;
        ekle(jx, jz, 0.26 + rnd() * 0.18, AG.sec(bogaz && rnd() < 0.6 ? 'koru' : baglam(jx, jz, 0)), true);
      }
    }
    const SINIR = tam ? 70000 : 22000;
    if (yer.length > SINIR) { for (let i = yer.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = yer[i]; yer[i] = yer[j]; yer[j] = t; } yer.length = SINIR; }
    for (const a of camiAgac) yer.push(a);
    AG.kur(I, sahne, yer, AGACLAR, tam);
    O.agacSayisi = yer.length;
  }

  /* ---------- cadde trafiği: ana caddelerin şeritleri (istanbul-trafik.js araçları) ---------- */
  function trafikYollari(V) {
    I.YOLLAR = I.YOLLAR || [];
    // binaların çarpışma kutuları (denetimin baktığı biçimde: kutunun içindeki eşkenar dörtgen, duvardan 1,5 m içeri)
    const BH = 3, BI = new Map();
    for (const c of EVLER_SON || []) { if (c.ad !== 'ev' && c.ad !== 'cami') continue; for (let i = Math.floor(c.x0 / BH); i <= Math.floor(c.x1 / BH); i++) for (let j = Math.floor(c.z0 / BH); j <= Math.floor(c.z1 / BH); j++) { const k = i * 100003 + j; let l = BI.get(k); if (!l) BI.set(k, l = []); l.push(c); } }
    const binaya = (L) => { let n = 0; for (const q of L) { const l = BI.get(Math.floor(q[0] / BH) * 100003 + Math.floor(q[2] / BH)); if (!l) continue;
      for (const c of l) { const hx = (c.x1 - c.x0) / 2 - 0.1, hz = (c.z1 - c.z0) / 2 - 0.1; if (hx <= 0 || hz <= 0) continue; if (Math.abs(q[0] - (c.x0 + c.x1) / 2) / hx + Math.abs(q[2] - (c.z0 + c.z1) / 2) / hz <= 1 && c.y0 < q[1] + 0.25 && c.ust > q[1] + 0.08) { n++; break; } } } return n; };
    if (I.DONEM) return;   // zaman yolculuğu: sokak lambası ve araç yok
    // gece: bütün cadde ve sokaklarda lamba direkleri (iki yanda, sınıfa göre aralık)
    if (GN) for (const y of V.yol) {
      const ar = y.sinif <= 2 ? 3.2 : y.sinif <= 4 ? 4.5 : 6, w = (YOL[y.sinif] ? YOL[y.sinif][0] : 0.6) / 2 + 0.15;
      let kalan = rnd() * ar;
      for (let i = 0; i + 1 < y.p.length; i++) {
        const a = y.p[i], b = y.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
        const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
        for (let s = kalan; s < L; s += ar) {
          const sg = ((s * 7.3) | 0) % 2 ? 1 : -1, x = a[0] + tx * s - tz * w * sg, z = a[1] + tz * s + tx * w * sg;
          if (!I.bolgede(x, z) || I.zemin(x, z).su) continue;
          GN.ekle('lamba', x, I.zemin(x, z).y + 0.55, z, GN.lambaRengi(rnd));
        }
        kalan = (kalan - L) % ar; if (kalan < 0) kalan += ar;
      }
    }
    let toplam = 0;
    for (const y of V.yol) {
      if (y.sinif > 2) continue;
      // 10 m aralıkla örnekle (21 Ara 2026: 20 m'lik aralıkta iki nokta arası dar sokakta binanın köşesinden geçebiliyordu); simge yapı alanına girince kes
      const ADIM = 1, runs = [[]];
      for (let i = 0; i + 1 < y.p.length; i++) {
        const a = y.p[i], b = y.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < L; s += ADIM) {
          const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L;
          if (!I.bolgede(x, z) || I.zemin(x, z).su) { if (runs[runs.length - 1].length) runs.push([]); continue; }
          if (I.bosMu(x, z)) { if (I.tunelde && I.tunelde(x, z)) { runs[runs.length - 1].push([x, z, 1]); continue; } if (runs[runs.length - 1].length) runs.push([]); continue; }
          runs[runs.length - 1].push([x, z]);
        }
      }
      const w = YOL[y.sinif][0], yog = (y.sinif === 1 ? 1.1 : 0.6) * (I.KADEME === 'tam' ? 1 : 0.4);   // tablette daha az araç
      for (const r of runs) {
        if (r.length < 2) continue;   // kısa bağlantı yolları da kalsın: yol ağı kopmasın (araç yalnız 20 m+ şeritte doğar)
        const derin = tunelDerin(r, ADIM);
        // sahil yolunda asfalt duvarın önünde daralıyorsa şerit de orada içeri gelir: araba kaldırıma çıkmaz (araba yarı genişliği 1 m + pay)
        const kn = sahilYolu(y) ? yolKenari(y) : null, dar = kn && r.map((q) => { let en = null, ed = 1e9; for (const k of kn) { const d = Math.hypot(k.x - q[0], k.z - q[1]); if (d < ed) { ed = d; en = k; } } return en; });
        const pts = (o) => (dar ? r.map((q, i) => kaydir(r.slice(Math.max(0, i - 1), i + 2), Math.sign(o) * Math.min(Math.abs(o), Math.max(0.12, (o > 0 ? dar[i].sag : dar[i].sol) - 0.14)))[i ? 1 : 0]) : kaydir(r.map((q) => [q[0], q[1]]), o)).map(([x, z], i) => [x, I.zemin(x, z).y + 0.04 - derin[i], z]);
        tunelAgzi(r, derin, w);
        // şerit, kıyıda yolun ortasından yana kayınca suya düşebilir (denetim, 17 Ara 2026: "Araba suda"): orada bölünür
        const ekle = (l, yg) => { for (const q of kuruBol(l)) I.YOLLAR.push({ pts: q, yog: yg }); };
        // 21 Ara 2026 denetimi ("yolun üstünde bina", 127 şerit): şerit orta çizgiden w/4 yana kayıyordu; eski şehrin dar
        // caddelerinde bu, binanın içi demek. Şerit, iki yönde de binaya değmeyen en geniş aralıkla çizilir (dar sokakta ortaya yaklaşır).
        let o = w / 4, enaz = Infinity;
        for (const k of [4, 5, 6.5, 9, 14, 30]) { const h = binaya(pts(w / k)) + binaya(pts(-w / k)); if (h < enaz) { enaz = h; o = w / k; } if (!h) break; }
        // en dar aralık da binaya değiyorsa şerit orada bölünür: araç binanın içinden geçmez, o noktada döner
        const bol = (L) => { if (!enaz) return [L]; const R = [[]]; for (const q of L) { if (binaya([q])) { if (R[R.length - 1].length) R.push([]); continue; } R[R.length - 1].push(q); } return R.filter((r) => r.length >= 2); };
        if (y.tek) { for (const l of bol(pts(-o))) ekle(l, yog * 0.7); for (const l of bol(pts(o))) ekle(l, yog * 0.7); }
        // 22 Ara 2026 (sahip: "birbirlerinin içinden geçmesinler"): şerit binalar yüzünden ortaya 0,2 birimden (2 m) çok yaklaşıyorsa
        // iki yönlü araçlar yan yana sığmaz, karşılıklı gelen arabalar iç içe geçerdi: bu dar sokak tek yön olur (yön sırayla değişir)
        else if (o < 0.2) { const l0 = pts(0); for (const l of bol(toplam / ADIM % 2 < 1 ? l0 : l0.reverse())) ekle(l, yog * 0.7); }
        else { for (const l of bol(pts(o))) ekle(l, yog); for (const l of bol(pts(-o).reverse())) ekle(l, yog); }
        toplam += r.length * ADIM;
      }
    }
    O.caddeUzunluk = toplam;
  }


  /* =====================================================================
     BÜTÜN ŞEHİR (LOD): haritanın geri kalanı ve ufuk için gerçek konumlu bina kutuları
     istanbul-sehir-veri.js: her bina = (merkez, en, boy, yön, yükseklik, tür). Ayrıntılı bölgelerin
     dışında; ufuk halkası (harita dışı) metropolün silueti olsun diye.
     ===================================================================== */
  let SEHIR = null;
  O.sehirHazir = () => !!window.IST_SEHIR_VERI;
  function sehirCoz() {
    if (SEHIR) return SEHIR;
    const s = atob(window.IST_SEHIR_VERI), u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    window.IST_SEHIR_VERI = '1';
    const h = new Int32Array(u8.buffer, 0, 8), nI = h[2], nD = h[3], nT = h[4], tB = h[5];
    let o = 32;
    const ic16 = new Int16Array(u8.buffer, o, nI * 4); o += nI * 8;
    const dis16 = new Int16Array(u8.buffer, o, nD * 4); o += nD * 8;
    const t16 = new Int16Array(u8.buffer, o, tB / 2); o += tB;
    const ic8 = new Uint8Array(u8.buffer, o, nI * 4); o += nI * 4;
    const dis8 = new Uint8Array(u8.buffer, o, nD * 4); o += nD * 4;
    const maske = new Uint8Array(u8.buffer, o, h[6] * h[7]);
    const yollar = []; let i = 0;
    for (let k = 0; k < nT; k++) { const n = t16[i], f = t16[i + 1]; i += 2; const p = []; for (let q = 0; q < n; q++) p.push([t16[i + 2 * q] / 10, t16[i + 2 * q + 1] / 10]); i += 2 * n; yollar.push({ sinif: f & 7, tek: !!(f & 8), p }); }
    O.sehirHazir = () => true;
    return (SEHIR = { ic: [ic16, ic8, nI], dis: [dis16, dis8, nD], yollar, maske, mw: h[6], mh: h[7] });
  }
  // orman/park maskesi (10 m'lik hücre): 2 orman, 1 park-çim, 0 kent
  O.maske = function (x, z) {
    const S = sehirCoz(), H = I.HARITA_DOKU; if (!H) return 0;
    const i = Math.floor((x - H.x0) / 10), j = Math.floor((z - H.z0) / 10);
    if (i < 0 || j < 0 || i >= S.mw || j >= S.mh) return 0;
    return S.maske[j * S.mw + i];
  };
  // kutular: duvarlara dünya ölçüsünde pencere (kutu ölçeği gölgelendiricide hesaplanır)
  // cam giydirme: ince dikmeler, kat bantları; gece ofis ışıkları
  function camDoku(gece) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = gece ? '#000' : '#ffffff'; x.fillRect(0, 0, 64, 64);
    if (gece) { let t = 99; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (r() < 0.38) { x.fillStyle = r() < 0.7 ? '#fff4d6' : '#d6ecff'; x.fillRect(i * 8 + 1, j * 8 + 2, 7, 5); } }
    else {
      const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      x.fillStyle = 'rgba(20,30,40,0.35)'; for (let j = 0; j < 8; j++) x.fillRect(0, j * 8, 64, 2);   // kat döşemesi bandı
      x.fillStyle = 'rgba(230,240,250,0.35)'; for (let i = 0; i < 8; i++) x.fillRect(i * 8, 0, 1, 64);  // dikmeler
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.wrapS = d.wrapT = THREE.RepeatWrapping; return d;
  }
  function kutuMalz(gece, cam) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: false, map: cam ? camDoku(false) : I.pencereDoku(), roughness: cam ? 0.25 : 0.88, metalness: cam ? 0.45 : 0, emissive: '#ffc874', emissiveMap: cam ? camDoku(true) : I.pencereIsik(), emissiveIntensity: 0 });
    m.map.wrapS = m.map.wrapT = m.emissiveMap.wrapS = m.emissiveMap.wrapT = THREE.RepeatWrapping;
    const pu = cam ? 1.2 : 1.4, pv = cam ? 4.3 : KAT * 4;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
        vec3 olc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        float uu = abs(normal.x) > 0.5 ? position.z * olc.z : position.x * olc.x;
        vUv = abs(normal.y) > 0.5 ? vec2(1.0 / 64.0, 1.0 - 1.0 / 64.0) : vec2(uu / ${pu.toFixed(2)}, position.y * olc.y / ${pv.toFixed(3)});
        #endif`);
    };
    if (gece) gece.malz.push([m, cam ? 0.8 : 1.0]);
    return m;
  }
  const KENT_RENK = ['#e8dcc4', '#f1e7d3', '#d9c4a5', '#e9d2c0', '#d8d6d0', '#efe4cf', '#cdb99a', '#e5cfb4', '#f3efe6', '#c9b8a6', '#dcd6cc', '#e6e1d8'];
  const CAM_RENK = ['#7fa6c4', '#5d86a6', '#9dbdd0', '#6c8ea8', '#4f7394', '#a9c4d6', '#88a9a3', '#b9c9d6'];
  // Araç geçen yolların orta çizgileri: kutu binalar (dış semtler ve ayrıntılı bölgedeki dolgu) bu yolların üstüne dikilmez.
  // Denetim (16 Ara 2026): Etiler (Akmerkez) ve Ataşehir'de araçlar binaların içinden geçiyordu; yol verisi sadeleştirilmiş,
  // bina kutusu ise gerçek tabandan çıkıyor. Yolun bir şeridi kutuya 3,5 m'den derin giriyorsa kutu atlanır.
  // şeridi suya ya da deniz seviyesindeki kıyı çizgisine değdiği yerlerde böler: araç suda yürümesin
  // Tünel (17 Ara 2026): tünel içindeki noktalar (q[2] = 1) yerin altına iner; ağızdan içeri rampa (eğim 0,16), en çok 0,6 birim (6 m).
  // Arabalar ağızdaki taş kemerden girip toprağın altında kaybolur, öbür ağızdan çıkar; şerit kesilmediği için yol ağı kopmaz.
  const TUNEL_DIP = 0.6, TUNEL_EGIM = 0.16;
  function tunelDerin(r, adim) {
    const n = r.length, d = new Array(n).fill(0);
    if (!r.some((q) => q[2] === 1)) return d;
    let son = -1e9;
    for (let i = 0; i < n; i++) { if (r[i][2] !== 1) son = i; else d[i] = (i - son) * adim; }
    son = 1e9;
    for (let i = n - 1; i >= 0; i--) { if (r[i][2] !== 1) son = i; else d[i] = Math.min(d[i], (son - i) * adim); }
    return d.map((u) => Math.min(TUNEL_DIP, u * TUNEL_EGIM));
  }
  const AGIZ = [];   // tünel ağızları: { x, z, yaw, w, y } (yapilar değil, burada dikilir; aynı ağız iki şeritten bir kez)
  function tunelAgzi(r, derin, w) {
    for (let i = 1; i < r.length; i++) {
      const gir = r[i][2] === 1 && r[i - 1][2] !== 1, cik = r[i][2] !== 1 && r[i - 1][2] === 1;
      if (!gir && !cik) continue;
      const a = r[i - 1], b = r[i], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      if (AGIZ.some((q) => Math.hypot(q.x - x, q.z - z) < w * 2)) continue;
      AGIZ.push({ x, z, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), w, y: I.zemin(x, z).y, ic: gir ? 1 : -1 });
    }
  }
  O.tunelAgizKur = function (I_, sahne) {   // taş kemerli ağız: iki ayak, üstte kemer taşı ve korkuluk, içi karanlık
    I = I_; if (!AGIZ.length) return 0;
    const tas = new THREE.MeshStandardMaterial({ color: '#b9ad97', roughness: 0.9 }), kara = new THREE.MeshBasicMaterial({ color: '#0d0d0f' });
    for (const a of AGIZ) {
      const g = new THREE.Group(), W = a.w + 0.7, H = 0.62, K = 0.5;
      const kutu = (sx, sy, sz, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); k.position.set(x, y, z); g.add(k); };
      kutu(K, H + 0.25, 0.3, 0, (H + 0.25) / 2 - 0.25, -(W / 2 + 0.1), tas);   // ayaklar (yerel z: yol genişliği)
      kutu(K, H + 0.25, 0.3, 0, (H + 0.25) / 2 - 0.25, W / 2 + 0.1, tas);
      kutu(K, 0.22, W + 0.5, 0, H + 0.11, 0, tas);                              // kemer taşı
      kutu(K * 0.8, 0.08, W + 0.6, 0, H + 0.26, 0, tas);                        // korkuluk silmesi
      kutu(0.05, H + 0.25, W, a.ic * (K / 2 + 0.03), (H + 0.25) / 2 - 0.25, 0, kara);  // karanlık iç (tünelin içeri tarafında)
      kutu(K * 1.2, H + 0.5, W + 1.2, a.ic * (K / 2 + 0.65), (H + 0.5) / 2 - 0.3, 0, tas);  // ağzın arkası: toprak set (iç taraf kapalı görünsün)
      g.position.set(a.x, a.y, a.z); g.rotation.y = a.yaw;
      sahne.add(g);
    }
    return AGIZ.length;
  };
  function kuruBol(l) {
    const o = []; let c = [];
    // iki nokta arası da sınanır (21 Ara denetimi, Çengelköy: noktalar karada ama aradaki kıvrımda araba suya giriyordu)
    const kuru = (x, z) => { const r = I.zemin(x, z); return !(r.su || r.y < 0.1); };
    for (let i = 0; i < l.length; i++) {
      const q = l[i], p = l[i - 1];
      let ok = kuru(q[0], q[2]);
      if (ok && p) for (let k = 1; k < 4 && ok; k++) ok = kuru(p[0] + (q[0] - p[0]) * k / 4, p[2] + (q[2] - p[2]) * k / 4);
      if (!ok) { if (c.length > 1) o.push(c); c = kuru(q[0], q[2]) ? [q] : []; } else c.push(q);
    }
    if (c.length > 1) o.push(c); return o;
  }
  function yolIzi(S) {
    const H = 4, iz = new Map();
    // ayrıntılı bölgede araçlar OSM caddelerinde (sınıf 1–2) gider; dolgu kutuları onların da üstüne dikilmesin
    const V = O.hazir() ? coz() : null, ic = V ? V.yol.filter((y) => y.sinif <= 2).map((y) => ({ hw: YOL[y.sinif][0] / 2, p: y.p })) : [];
    const oto = window.IST_OTOYOL && IST_OTOYOL.UZUN ? IST_OTOYOL.UZUN.flatMap((h) => { const R = [[]]; for (const q of h) { if (q[2]) { if (R[R.length - 1].length) R.push([]); continue; } R[R.length - 1].push([q[0], q[1]]); } return R.filter((r) => r.length > 1).map((p) => ({ hw: 1.6, p })); }) : [];   // otoyollar: üstüne ev dikilmesin (21 Ara denetimi)
    for (const y of [...S.yollar.map((y) => ({ hw: y.sinif === 1 ? 1.4 : 1.0, p: y.p })), ...ic, ...(I.EK_YOL || []).map((p) => ({ hw: 1.6, p })), ...oto]) {
      const hw = y.hw;   // yolun yarım genişliği; trafik şeridi orta çizgiden hw/2 açıkta
      for (let i = 0; i + 1 < y.p.length; i++) {
        const a = y.p[i], b = y.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 0.5));
        for (let k = 0; k <= m; k++) {
          const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m, key = Math.floor(x / H) * 100003 + Math.floor(z / H);
          let l = iz.get(key); if (!l) iz.set(key, l = []); l.push(x, z, hw);
        }
      }
    }
    return (x, z, w, d, aci) => {   // döner: yol bu dönmüş kutunun içinden geçiyor mu
      const ca = Math.cos(aci), sa = Math.sin(aci), R = Math.hypot(w, d) / 2 + 1.5;
      for (let i = Math.floor((x - R) / H); i <= Math.floor((x + R) / H); i++) for (let j = Math.floor((z - R) / H); j <= Math.floor((z + R) / H); j++) {
        const l = iz.get(i * 100003 + j); if (!l) continue;
        for (let q = 0; q < l.length; q += 3) {
          const dx = l[q] - x, dz = l[q + 1] - z, u = dx * ca + dz * sa, v = -dx * sa + dz * ca, e = l[q + 2] * 0.5 - 0.05;   // 21 Ara: pay 3,5 m'den 0,5 m'ye (denetim: "yolun üstünde bina", şerit duvarın içinden geçiyordu)
          if (Math.abs(u) < w / 2 + e && Math.abs(v) < d / 2 + e) return true;
        }
      }
      return false;
    };
  }
  O.sehirKur = function (I_, sahne, EVLER) {
    I = I_; const S = sehirCoz(), tam = I.KADEME === 'tam';
    const PAR = 192, kova = new Map();
    const yoldaMi = I.DONEM ? null : yolIzi(S);   // zaman yolculuğunda bu yollar yok
    O.yolaGirenBina = 0;
    const kubbe = [], minare = [];
    const ekle = (dizi, ufuk) => {
      const [a16, a8, n] = dizi;
      const sinir = ufuk ? (tam ? n : Math.min(n, 12000)) : (tam ? n : Math.min(n, 45000));
      for (let k = 0; k < sinir; k++) {
        const x = a16[k * 4] / 10, z = a16[k * 4 + 1] / 10, w = a16[k * 4 + 2] / 10, d = a16[k * 4 + 3] / 10;
        const aci = a8[k * 4] / 255 * PI, hr = a8[k * 4 + 1], bay = a8[k * 4 + 2], dolgu = bay & 16, tur = (bay >> 1) & 7, cati = bay & 1;
        // dolgu: OSM'de binası çizilmemiş yerleşim yerleri için yaklaşık kutu (ayrıntılı bölgelerde de)
        if (!ufuk && (I.bosMu(x, z, 0.9) || (!dolgu && I.bolgede(x, z)))) continue;
        if (I.DONEM && (ufuk || DH(50000 + k) >= IST_DONEM.yerlesim(I, x, z))) continue;   // zaman yolculuğu: yerleşim dışı boş, ufukta metropol yok
        if (!ufuk) {   // simge yapının kutusuna ya da cami bahçesine giren kutu dikilmez (Selimiye Kışlası'nın içinde bir blok duruyordu)
          const ca = Math.cos(aci), sa = Math.sin(aci), kose = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * ca - v * d / 2 * sa, z + u * w / 2 * sa + v * d / 2 * ca]);
          if (binaYok(kose)) continue;
          // 21 Ara 2026 denetimi (Haydarpaşa: sahil yolunun üstünde blok): merkezi yoldan uzak, köşesi yolun içinde kalan kutu da dikilmez
          if (kose.some(([qx, qz]) => I.bosMu(qx, qz, 0.6))) continue;
          if (yoldaMi && yoldaMi(x, z, w, d, aci)) { O.yolaGirenBina++; continue; }
        }
        let y, yb;
        if (ufuk) { y = 0.4; yb = y - 0.3; }
        else {
          const g = I.zemin(x, z); if (g.su) continue; y = g.y;
          // yamaçta bina: taban en alçak köşeye iner, altı boş kalmaz (denetim: "Evin altı boş")
          const ca = Math.cos(aci), sa = Math.sin(aci); let gm = y;
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const r = I.zemin(x + u * w * 0.6 * ca - v * d * 0.6 * sa, z + u * w * 0.6 * sa + v * d * 0.6 * ca); const gy = r.su ? 0 : r.y; if (gy < gm) gm = gy; }   // 0,6: çarpışma kutusunun köşeleri de (21 Ara denetimi)
          yb = Math.max(gm, y - 8) - 0.3;
        }
        tohum = 50000 + k * 13 + (ufuk ? 7 : 0);
        const DN = I.DONEM && tur !== 5;
        const Hm = DN ? binaH(3.2 * (w * d < 0.5 ? 1 + ((k * 7) % 2) : 2 + ((k * 7) % 2))) : Math.max(0.45, binaH(w * d < 0.4 && hr > 50 ? 25 : hr));   // ince direk ya da anten etiketli küçük tabanlar gökyüzüne çizgi çekmesin; dönem: 1–3 kat
        const kule = !DN && hr >= 45, cam = !DN && (hr >= 60 || (tur === 1 && hr >= 30));
        const key = Math.floor(x / PAR) * 1000 + Math.floor(z / PAR) + (cam ? 0.5 : 0);
        let b = kova.get(key); if (!b) kova.set(key, b = { l: [], cam, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y1: 0 });
        const renk = DN ? IST_DONEM.DUVAR[(rnd() * IST_DONEM.DUVAR.length) | 0] : cam ? CAM_RENK[(rnd() * CAM_RENK.length) | 0] : tur === 2 ? '#c9c6bf' : tur === 5 || tur === 6 ? '#e7dfcf' : KENT_RENK[(rnd() * KENT_RENK.length) | 0];
        b.l.push([x, yb, z, w, d, Hm + (y - yb), aci, renk, DN ? w * d < 8 : cati && !kule]);
        if (GN) {   // gece: kutunun dört yüzünde yanan pencereler (uzaktan şehir ışıltısı)
          const c = Math.cos(aci), sn = Math.sin(aci), nk = Math.max(1, Math.floor(Hm / KAT)), ol = (ufuk ? 0.003 : 0.015) * GKAT * (DN ? 0.35 : 1);
          for (let f = 0; f < 4; f++) { const yanX = f < 2, L = yanX ? d : w, sg = f % 2 ? 1 : -1, np = Math.max(1, Math.floor(L * 2 / 0.9));
            for (let k = 0; k < nk; k++) for (let j = 0; j < np; j++) if (rnd() < ol) { const u = ((j + 0.5) / np - 0.5) * 2 * L * 0.5;
              const lx = yanX ? sg * (w * 0.5 + 0.04) : u, lz = yanX ? u : sg * (d * 0.5 + 0.04);
              GN.ekle('pencere', x + lx * c + lz * sn, y + 0.2 + (k + 0.5) * KAT, z - lx * sn + lz * c, GN.pencereRengi(rnd)); } } }
        b.x0 = Math.min(b.x0, x - w); b.x1 = Math.max(b.x1, x + w); b.z0 = Math.min(b.z0, z - d); b.z1 = Math.max(b.z1, z + d); b.y1 = Math.max(b.y1, y + Hm);
        if (tur === 5 && w * d > 0.5) {
          const r = Math.min(3, 0.42 * Math.sqrt(w * d));
          kubbe.push([x, y + Hm - r * 0.05, z, r]);
          if (w * d > 0.9) {
            const c = Math.cos(aci), s = Math.sin(aci), lx = w * 0.42, lz = d * 0.42;
            const mx = x + lx * c + lz * s, mz = z - lx * s + lz * c, mh = Math.max(3, Hm + r * 2.3 + 1.2);
            minare.push([mx, y, mz, mh, Math.min(0.16, 0.07 + r * 0.025)]);
            if (!ufuk) EVLER.push({ x0: mx - 0.25, x1: mx + 0.25, z0: mz - 0.25, z1: mz + 0.25, y0: y, ust: y + mh, ad: 'minare' });
          }
        }
        if (!ufuk) I.donukKutu(EVLER, x, z, w * 0.9, d * 0.9, aci, yb, y + Hm + (tur === 5 ? Math.min(3, 0.42 * Math.sqrt(w * d)) : 0), tur === 5 ? 'cami' : 'ev');
        if (!ufuk && (DN ? w * d < 8 : cati && !kule)) I.catiKutu(EVLER, x, z, w * 0.9, d * 0.9, aci, y + Hm, Math.min(0.7, 0.25 * Math.sqrt(w * d)) + 0.05, 'cati');
      }
    };
    ekle(S.ic, false);
    ekle(S.dis, true);
    const kutuG = new THREE.BoxGeometry(1, 1, 1);
    kutuG.translate(0, 0.5, 0);
    const catiG = new THREE.ConeGeometry(0.72, 1, 4); catiG.rotateY(PI / 4); catiG.translate(0, 0.5, 0);
    const mK = kutuMalz(I.ctx && I.ctx.GECE, false), mC = kutuMalz(I.ctx && I.ctx.GECE, true);
    const mCati = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true });
    const o = new THREE.Object3D(), c = new THREE.Color();
    let toplam = 0;
    for (const b of kova.values()) {
      const n = b.l.length; toplam += n;
      const g = kutuG.clone(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((b.x0 + b.x1) / 2, b.y1 / 2, (b.z0 + b.z1) / 2), Math.hypot(b.x1 - b.x0, b.z1 - b.z0, b.y1) / 2 + 2);
      const m = new THREE.InstancedMesh(g, b.cam ? mC : mK, n);
      const catilar = b.l.filter((q) => q[8]);
      const gc = catiG.clone(); gc.boundingSphere = g.boundingSphere.clone();
      const mc = catilar.length ? new THREE.InstancedMesh(gc, mCati, catilar.length) : null;
      let ci = 0;
      b.l.forEach(([x, y, z, w, d, h, aci, renk, cati], i) => {
        o.position.set(x, y, z); o.rotation.set(0, aci, 0); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c.set(renk).convertSRGBToLinear());
        if (cati) {
          o.position.set(x, y + h, z); o.scale.set(w, Math.min(0.7, 0.25 * Math.sqrt(w * d)) + 0.05, d); o.updateMatrix(); mc.setMatrixAt(ci, o.matrix);
          mc.setColorAt(ci++, c.setHSL(0.025 + rnd() * 0.025, 0.5, 0.38 + rnd() * 0.1).convertSRGBToLinear());
        }
      });
      m.receiveShadow = true; m.castShadow = tam; sahne.add(m);
      PARCALAR.push({ m, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, lod: true });
      if (mc) { sahne.add(mc); PARCALAR.push({ m: mc, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, lod: true }); }
    }
    camiKur(sahne, kubbe, minare);
    // ana yolların trafiği (otoyollar, sahil yolları, bulvarlar)
    I.YOLLAR = I.YOLLAR || [];
    if (!I.DONEM) for (const y of S.yollar) {
      const runs = [[]];
      for (let i = 0; i + 1 < y.p.length; i++) {
        const a = y.p[i], bq = y.p[i + 1], L = Math.hypot(bq[0] - a[0], bq[1] - a[1]);
        for (let s = 0; s < L; s += 3) {
          const x = a[0] + (bq[0] - a[0]) * s / L, z = a[1] + (bq[1] - a[1]) * s / L;
          const g = I.zemin(x, z);
          if (g.su) { if (runs[runs.length - 1].length) runs.push([]); continue; }
          if (I.bosMu(x, z, 0.6) || yapiyaGirer([[x, z]])) { if (I.tunelde && I.tunelde(x, z)) { runs[runs.length - 1].push([x, z, g.y, 1]); continue; } if (runs[runs.length - 1].length) runs.push([]); continue; }   // simge yapının kutusuna giren şerit kesilir (21 Ara: Çamlıca Camii)
          runs[runs.length - 1].push([x, z, g.y]);
        }
      }
      const w = y.sinif === 1 ? 2.8 : 2.0;
      const yg = I.KADEME === 'tam' ? 0.8 : 0.3;
      for (const r of runs) {
        if (r.length < 2) continue;   // kısa bağlantı yolları da kalsın: yol ağı kopmasın (araç yalnız 20 m+ şeritte doğar)
        const derin = tunelDerin(r.map((q) => [q[0], q[1], q[3]]), 3);
        const pts = (of) => kaydir(r.map((q) => [q[0], q[1]]), of).map(([x, z], i) => [x, r[i][2] + 0.06 - derin[i], z]);
        tunelAgzi(r.map((q) => [q[0], q[1], q[3]]), derin, w);
        // şerit, kıyıda yolun ortasından yana kayınca suya düşebilir (denetim, 17 Ara 2026: "Araba suda"):
        // suya ya da kıyı çizgisine (deniz seviyesi) değen noktada şerit bölünür, araç orada döner
        if (y.tek) for (const l of kuruBol(pts(0))) I.YOLLAR.push({ pts: l, yog: yg });
        else { for (const l of kuruBol(pts(w / 4))) I.YOLLAR.push({ pts: l, yog: yg }); for (const l of kuruBol(pts(-w / 4).reverse())) I.YOLLAR.push({ pts: l, yog: yg }); }
      }
    }
    O.lodSayisi = toplam;
    I.binaSayisi = (I.binaSayisi || 0) + toplam;
  };

  // ufuk zemini: haritanın dışında kalan kara (kaba ızgara), kıyı gerçek poligondan
  // ufuk zemininin yüksekliği (ızgara köşelerinden çift doğrusal): ufka uzanan otoyol bu yüzeye oturur
  const UF = { A: 20, X0: -2800, X1: 2500, Z0: -2900, Z1: 1150 };
  const ufukKose = (x, z) => I.suMu(x, z) ? -4 : 0.35 + 2 * Math.max(0, Math.sin(x * 0.004) * Math.sin(z * 0.005));
  O.ufukY = function (I_, x, z) {
    I = I || I_;
    if (x < UF.X0 || x > UF.X1 - UF.A || z < UF.Z0 || z > UF.Z1 - UF.A) return null;
    const i = Math.floor((x - UF.X0) / UF.A), j = Math.floor((z - UF.Z0) / UF.A), x0 = UF.X0 + i * UF.A, z0 = UF.Z0 + j * UF.A, u = (x - x0) / UF.A, v = (z - z0) / UF.A;
    const a = ufukKose(x0, z0), b = ufukKose(x0 + UF.A, z0), c = ufukKose(x0, z0 + UF.A), d = ufukKose(x0 + UF.A, z0 + UF.A);
    if (a < 0 || b < 0 || c < 0 || d < 0) return null;   // kıyı hücresi: yol orada biter
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);   // ızgara üçgenleriyle aynı bölünme
  };
  O.ufukKur = function (I_, sahne, kutu) {
    I = I_;
    const A = UF.A, X0 = UF.X0, X1 = UF.X1, Z0 = UF.Z0, Z1 = UF.Z1;
    const nx = Math.round((X1 - X0) / A) + 1, nz = Math.round((Z1 - Z0) / A) + 1;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
    const c = new THREE.Color();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, x = X0 + i * A, z = Z0 + j * A, su = I.suMu(x, z);
      pos[v * 3] = x; pos[v * 3 + 1] = su ? -4 : 0.35 + 2 * Math.max(0, Math.sin(x * 0.004) * Math.sin(z * 0.005)); pos[v * 3 + 2] = z;
      if (su) c.set('#2e5b6e'); else { const n = Math.sin(x * 0.013) * Math.sin(z * 0.011) + 0.5 * Math.sin(x * 0.041 + z * 0.037); if (I.DONEM) c.setRGB(0.42 + 0.05 * n, 0.52 + 0.05 * n, 0.32); else c.setRGB(0.66 + 0.04 * n, 0.64 + 0.06 * n, 0.58 + 0.02 * n); }   // dönem: ufukta kent değil kır
      c.convertSRGBToLinear(); col.set([c.r, c.g, c.b], v * 3);
      const ic = x + A > kutu.x0 && x < kutu.x1 && z + A > kutu.z0 && z < kutu.z1;   // haritanın kendisi ayrı çizilir
      if (i < nx - 1 && j < nz - 1 && !ic) idx.push(v, v + nx, v + 1, v + 1, v + nx, v + nx + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    sahne.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  };

  /* ---------- her kare: uzak parçaları gizle (hafif kademe) ---------- */
  let gT = 0;
  O.adim = function (dt, p) {
    gT -= dt; if (gT > 0) return; gT = 0.5;
    // tam kademede de sis duvarının (1900) ötesi çizilmez; ayrıntılı parçalar 950'de, kaba parçalar 2000'de biter
    const R = I.KADEME === 'tam' ? 950 : 420, R2 = R * R, RL = I.KADEME === 'tam' ? 2000 : 900, RL2 = RL * RL;
    for (const q of PARCALAR) q.m.visible = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (q.lod ? RL2 : R2);
    if (window.IST_AGAC) IST_AGAC.adim(I, 0.5, p);
  };

  window.IST_OSM = O;
})();
