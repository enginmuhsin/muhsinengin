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
  const KAT = 3.2 * 0.15;   // bir kat (3,2 m) maket yüksekliği: 1:10 × 1,5

  O.hazir = () => !!window.IST_OSM_VERI;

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
  O.zeminKur = function (I_, sahne) {
    I = I_; const V = coz();
    const tam = I.KADEME === 'tam';
    const st = tam ? 1.25 : 2.5;
    for (const b of I.BOLGELER) {
      const nx = Math.round((b.x1 - b.x0) / st) + 1, nz = Math.round((b.z1 - b.z0) / st) + 1;
      const y = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = b.x0 + i * st, z = b.z0 + j * st;
        let h;
        if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) h = I.zemin(x, z).y;   // kenar: kaba araziyle dikişsiz
        else {
          const su = I.suMu(x, z), d = I.kiyiUzak(x, z);
          h = su ? -Math.min(6, 1.5 + d * 0.08) : I.yukseklik(x, z, false, d);   // kıyıda su hızla derinleşir: kıyı çizgisi keskin kalsın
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
        const h = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
        return h <= 0.02 ? { y: 0, su: true } : { y: h, su: false };
      }
      return null;
    };
    for (const g of IZ) {
      const doku = sokakDokusu(g.b, V, tam);
      const pos = new Float32Array(g.nx * g.nz * 3), uv = new Float32Array(g.nx * g.nz * 2), idx = [];
      const W = g.b.x1 - g.b.x0, D = g.b.z1 - g.b.z0;
      for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
        const v = j * g.nx + i, x = g.x0 + i * g.st, z = g.z0 + j * g.st;
        pos[v * 3] = x; pos[v * 3 + 1] = g.y[v]; pos[v * 3 + 2] = z;
        uv[v * 2] = (x - g.x0) / W; uv[v * 2 + 1] = 1 - (z - g.z0) / D;
        if (i < g.nx - 1 && j < g.nz - 1) idx.push(v, v + g.nx, v + 1, v + 1, v + g.nx, v + g.nx + 1);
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
    // deniz (kıyı altı koyu, sığlık açık)
    const zin = I.KIYI_ZINCIR;
    if (zin) {
      x.fillStyle = '#2c5566'; x.beginPath(); polCiz(I.DENIZ_POL); x.fill('evenodd');
      x.fillStyle = '#c4bba9'; for (const ada of zin.slice(2)) { x.beginPath(); polCiz(ada); x.fill(); }
    }
    // alanlar: büyükten küçüğe (iç içe olanlarda küçük üstte kalsın)
    const alanlar = V.alan.filter((a) => kutuda(a.p)).sort((a, b2) => Math.abs(alanHesap(b2.p)) - Math.abs(alanHesap(a.p)));
    for (const a of alanlar) {
      x.fillStyle = ALAN_RENK[a.tur] || '#c4bba9'; x.beginPath(); polCiz(a.p); x.fill();
      if (a.tur === 1 || a.tur === 6) { x.strokeStyle = 'rgba(40,70,30,0.25)'; x.lineWidth = 0.15; x.stroke(); }
    }
    // yollar: önce kaldırım kenarı, sonra asfalt; küçükten büyüğe (ana cadde üstte)
    x.lineCap = 'round'; x.lineJoin = 'round';
    const yollar = V.yol.filter((y) => kutuda(y.p));
    for (const s of [6, 5, 4, 3, 2, 1]) {
      const [w, dolgu, kenar] = YOL[s];
      const liste = yollar.filter((y) => y.sinif === s);
      if (kenar) { x.strokeStyle = kenar; x.lineWidth = w + 0.45; for (const y of liste) { yolCiz(y.p); x.stroke(); } }
      x.strokeStyle = dolgu; x.lineWidth = w; for (const y of liste) { yolCiz(y.p); x.stroke(); }
    }
    // şerit çizgileri: ana caddelerde kesik beyaz
    x.setLineDash([0.9, 1.1]); x.strokeStyle = 'rgba(235,232,220,0.85)'; x.lineWidth = 0.07;
    for (const y of yollar) if (y.sinif <= 2) {
      if (y.tek) { for (const o of [-0.25, 0.25]) { yolCiz(kaydir(y.p, o * YOL[y.sinif][0])); x.stroke(); } }
      else { yolCiz(y.p); x.stroke(); }
    }
    x.setLineDash([]);
    // tramvay ve tren rayları
    for (const r of V.ray) if (kutuda(r.p)) {
      x.strokeStyle = '#6d675f'; x.lineWidth = r.tur === 1 ? 0.55 : 0.8; yolCiz(r.p); x.stroke();
      x.strokeStyle = '#3b3936'; x.lineWidth = 0.05;
      for (const o of r.tur === 1 ? [-0.14, 0.14] : [-0.3, -0.12, 0.12, 0.3]) { yolCiz(kaydir(r.p, o)); x.stroke(); }
    }
    // rıhtım: kıyı boyunca açık taş kenar
    if (zin) { x.strokeStyle = '#d2c8b4'; x.lineWidth = 0.4; for (const k of zin) { yolCiz(k.length && k[0] === k[k.length - 1] ? k : k); x.stroke(); } }
    // bina gölgeleri (öğleden sonra güneşi): binaların tabanında yumuşak koyuluk
    x.fillStyle = 'rgba(40,35,30,0.28)';
    for (const bn of V.bina) {
      const p = bn.p; if (!kutuda(p)) continue;
      x.beginPath(); x.moveTo(p[0][0] + 0.35, p[0][1] + 0.25); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0] + 0.35, p[i][1] + 0.25); x.closePath(); x.fill();
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 8;
    return d;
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
  O.kur = function (I_, sahne, EVLER, AGACLAR) {
    I = I_; const V = coz(), tam = I.KADEME === 'tam';
    const kova = new Map();   // parça anahtarı → dizi
    const kovaAl = (x, z) => {
      const k = Math.floor(x / PARCA) * 1000 + Math.floor(z / PARCA);
      let b = kova.get(k); if (!b) kova.set(k, b = { p: [], n: [], uv: [], c: [], x: (Math.floor(x / PARCA) + 0.5) * PARCA, z: (Math.floor(z / PARCA) + 0.5) * PARCA }); return b;
    };
    const cl = new THREE.Color();
    const renk = (hex) => cl.set(hex).convertSRGBToLinear();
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
    const BOS_UV = [1 / 64, 1 - 1 / 64];   // pencere dokusunun boş köşesi: çatılar düz renk
    const kubbe = [], minare = [];
    let sayi = 0;
    V.bina.forEach((bn, bi) => {
      const p = bn.p, n = p.length; if (n < 3) return;
      const [cx, cz] = merkez(p);
      const bolge = I.bolgede(cx, cz); if (!bolge) return;
      if (I.bosMu(cx, cz) || I.suMu(cx, cz)) return;   // simge yapıların, köprü ayaklarının yeri
      const A = Math.abs(alanHesap(p));                   // maket m² (1 = 100 m²)
      tohum = 1000 + bi * 7;
      // yükseklik (gerçek m): etiket varsa o, yoksa türe ve semte göre
      const tarihi = bolge === I.BOLGELER[0];
      let hr = bn.h, kat = 0;
      if (!hr) {
        if (bn.tur === 6) kat = 2;
        else if (bn.tur === 2) hr = 7 + Math.sqrt(A * 100) * 0.12;
        else if (bn.tur === 3) hr = 12;
        else if (bn.tur === 8) hr = 12;
        else if (bn.tur === 9) hr = 9;
        else if (bn.tur === 7) hr = 4;
        else if (bn.tur === 5) kat = 4;
        else if (bn.tur === 4) kat = 4 + Math.floor(rnd() * 4);
        else kat = A < 0.5 ? 2 + Math.floor(rnd() * 2) : tarihi ? 3 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 4);
        if (kat) hr = kat * 3.2;
      }
      const Hm = Math.max(0.5, hr * 0.15);
      let gmin = 1e9, gmax = -1e9;
      for (const q of p) { const g = I.zemin(q[0], q[1]).y; if (g < gmin) gmin = g; if (g > gmax) gmax = g; }
      const y0 = (bn.tur === 7 ? gmax + Hm - 0.12 : gmin - 0.15), ust = gmax + Hm;
      const B = kovaAl(cx, cz);
      // duvar rengi
      const tas = bn.tur === 2 || bn.tur === 9;
      const dr = tas ? renk(['#e7dfcf', '#ddd3c0', '#efe8da'][(rnd() * 3) | 0]) : renk((bn.tur === 4 || bn.tur === 5 ? DUVAR_YENI : DUVAR)[(rnd() * (bn.tur === 4 || bn.tur === 5 ? DUVAR_YENI.length : DUVAR.length)) | 0]).clone();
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
      }
      // çatı
      let disbukey = n <= 8;
      if (disbukey) for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0) { disbukey = false; break; }
      }
      const kiremit = disbukey && !tas && bn.tur !== 4 && bn.tur !== 5 && bn.tur !== 7 && rnd() < (A < 4 ? (tarihi ? 0.6 : 0.45) : 0.15);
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
        const rc = renk(['#a7a29a', '#938f88', '#b8b2a7', '#9c9890', '#aaa49a'][(rnd() * 5) | 0]).clone();
        const v2 = p.map((q) => new THREE.Vector2(q[0], q[1]));
        let tri; try { tri = THREE.ShapeUtils.triangulateShape(v2, []); } catch (e) { tri = []; }
        for (const t of tri) ucgen(B, [p[t[0]][0], ust, p[t[0]][1]], [p[t[1]][0], ust, p[t[1]][1]], [p[t[2]][0], ust, p[t[2]][1]], 0, 1, 0, BOS_UV, BOS_UV, BOS_UV, rc);
        if (bn.tur === 7) for (const t of tri) ucgen(B, [p[t[0]][0], y0, p[t[0]][1]], [p[t[1]][0], y0, p[t[1]][1]], [p[t[2]][0], y0, p[t[2]][1]], 0, -1, 0, BOS_UV, BOS_UV, BOS_UV, rc);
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
      I.donukKutu(EVLER, ob.x, ob.z, ob.w * 0.92, ob.d * 0.92, ob.aci, y0, tavan, bn.tur === 2 ? 'cami' : 'ev');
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
    camiKur(sahne, kubbe, minare);
    agacKur(sahne, V, AGACLAR, tam);
    trafikYollari(V);
    O.binaSayisi = sayi; O.camiSayisi = kubbe.length;
    I.osmBinaSayisi = sayi;
  };

  // en küçük alanlı döndürülmüş dikdörtgen (kenar yönlerini dener)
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
    const o = new THREE.Object3D();
    if (kubbe.length) {
      const km = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#8f989e', roughness: 0.55, metalness: 0.25 }), kubbe.length);
      const alem = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#c9a44a', metalness: 0.7, roughness: 0.35 }), kubbe.length);
      kubbe.forEach(([x, y, z, r], i) => {
        o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(r, r * 0.9, r); o.updateMatrix(); km.setMatrixAt(i, o.matrix);
        o.position.set(x, y + r * 0.9 + 0.2, z); o.scale.setScalar(Math.max(0.8, r * 0.6)); o.updateMatrix(); alem.setMatrixAt(i, o.matrix);
      });
      km.castShadow = I.KADEME === 'tam'; km.receiveShadow = true; sahne.add(km, alem);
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
    }
  }

  /* ---------- ağaçlar: OSM ağaçları + parklara, korulara, mezarlıklara serpiştirilenler ---------- */
  function agacKur(sahne, V, AGACLAR, tam) {
    const yer = [];
    const ekle = (x, z, s, tur) => {
      if (!I.bolgede(x, z) || I.bosMu(x, z, 0.8)) return;
      const g = I.zemin(x, z); if (g.su) return;
      yer.push({ x, z, y: g.y, s, tur });
    };
    for (const [x, z] of V.agac) ekle(x, z, 0.3 + rnd() * 0.15, 0);
    const SINIR = tam ? 9000 : 3000;
    for (const a of V.alan) {
      if (a.tur !== 1 && a.tur !== 2 && a.tur !== 3) continue;
      const A = Math.abs(alanHesap(a.p)), yog = a.tur === 2 ? 0.7 : a.tur === 3 ? 0.45 : 0.22;
      const n = Math.min(400, Math.round(A * yog));
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of a.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (let k = 0, t = 0; k < n && t < n * 4; t++) {
        const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
        if (!icinde(a.p, x, z)) continue; k++;
        ekle(x, z, 0.28 + rnd() * 0.2, a.tur === 3 && rnd() < 0.7 ? 1 : 0);   // mezarlıkta selviler
      }
    }
    while (yer.length > SINIR) yer.splice((rnd() * yer.length) | 0, 1);
    const n = yer.length; if (!n) return;
    const tac = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.9 }), n);
    const gov = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 5, 1, true), new THREE.MeshStandardMaterial({ color: '#5d4330' }), n);
    const o = new THREE.Object3D(), c = new THREE.Color();
    yer.forEach((a, i) => {
      o.rotation.set(0, rnd() * 6, 0);
      o.position.set(a.x, a.y + 0.8 * a.s, a.z); o.scale.set(a.s, 1.6 * a.s, a.s); o.updateMatrix(); gov.setMatrixAt(i, o.matrix);
      if (a.tur === 1) { o.position.set(a.x, a.y + 3.4 * a.s, a.z); o.scale.set(0.55 * a.s, 2.6 * a.s, 0.55 * a.s); }   // selvi
      else { o.position.set(a.x, a.y + 3.0 * a.s, a.z); o.scale.set(1.35 * a.s, 1.7 * a.s, 1.35 * a.s); }
      o.updateMatrix(); tac.setMatrixAt(i, o.matrix);
      tac.setColorAt(i, c.setHSL(0.25 + rnd() * 0.07, 0.4, a.tur === 1 ? 0.2 : 0.27 + rnd() * 0.09).convertSRGBToLinear());
      AGACLAR.push({ x: a.x, z: a.z, y: a.y, s: a.s });
    });
    tac.castShadow = false; sahne.add(gov, tac);
    O.agacSayisi = n;
  }

  /* ---------- cadde trafiği: ana caddelerin şeritleri (istanbul-trafik.js araçları) ---------- */
  function trafikYollari(V) {
    I.YOLLAR = I.YOLLAR || [];
    let toplam = 0;
    for (const y of V.yol) {
      if (y.sinif > 2) continue;
      // 2 m aralıkla örnekle; simge yapı alanına girince kes
      const runs = [[]];
      for (let i = 0; i + 1 < y.p.length; i++) {
        const a = y.p[i], b = y.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < L; s += 2) {
          const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L;
          if (!I.bolgede(x, z) || I.bosMu(x, z) || I.zemin(x, z).su) { if (runs[runs.length - 1].length) runs.push([]); continue; }
          runs[runs.length - 1].push([x, z]);
        }
      }
      const w = YOL[y.sinif][0], yog = y.sinif === 1 ? 1.1 : 0.6;
      for (const r of runs) {
        if (r.length < 10) continue;
        const pts = (o) => kaydir(r, o).map(([x, z]) => [x, I.zemin(x, z).y + 0.04, z]);
        if (y.tek) I.YOLLAR.push({ pts: pts(-w / 4), yog: yog * 0.7 }, { pts: pts(w / 4), yog: yog * 0.7 });
        else I.YOLLAR.push({ pts: pts(w / 4), yog }, { pts: pts(-w / 4).reverse(), yog });
        toplam += r.length * 2;
      }
    }
    O.caddeUzunluk = toplam;
  }

  /* ---------- her kare: uzak parçaları gizle (hafif kademe) ---------- */
  let gT = 0;
  O.adim = function (dt, p) {
    gT -= dt; if (gT > 0) return; gT = 0.5;
    const R = I.KADEME === 'tam' ? 1e9 : 420, R2 = R * R;
    for (const q of PARCALAR) q.m.visible = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < R2;
  };

  window.IST_OSM = O;
})();
