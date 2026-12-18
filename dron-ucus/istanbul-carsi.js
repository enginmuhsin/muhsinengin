/* Kapalıçarşı: içinde uçulan, dolaşılan çarşı (18 Ara 2026)
   Öğretmen: "Kapalı çarşıya da bir el at, detaylandır; gerçek bir kalabalık ve ticaret olsun."
   Dışı: kurşun kaplı kubbeler ve sokakları örten tonozlar; sokak ağzında kapılar.
   İçi: taş döşeli sokaklar, boyalı tonoz, asma lambalar, kemerli dükkânlar (halıcı, bakırcı, kuyumcu, çinici, lambacı, baharatçı, şalcı, derici),
   tezgâhlar, esnaf, pazarlık eden müşteriler, tepsiyle çay taşıyan çaycı, sırtında yük taşıyan hamal.
   Yerleşim yerel birimde (yapının ölçeği 0,15): x −120…120, z −100…100. Sokak adları gerçek sokaklardan; yerleri sadeleştirildi. */
(function () {
  'use strict';
  const PI = Math.PI;
  const C = {};
  const X0 = -120, X1 = 120, Z0 = -100, Z1 = 100, H = 9;   // dış sınır, blok saçağı (tonoz bu yükseklikte başlar)
  // sokaklar: [ad, eksen ('x' doğu-batı boyunca, 'z' kuzey-güney boyunca), sabit koordinat, genişlik, dükkân türleri]
  const SOKAK = [
    ['Kalpakçılar Caddesi', 'x', 0, 9, [2, 2, 2, 3]],        // kuyumcular çarşının ana caddesi
    ['Halıcılar Sokağı', 'x', -50, 7, [0, 0, 6, 7]],
    ['Kazazlar Sokağı', 'x', 50, 7, [1, 4, 6, 3]],
    ['Kuyumcular Caddesi', 'z', 0, 8, [2, 3, 2, 4]],
    ['Yağlıkçılar Caddesi', 'z', -60, 7, [6, 6, 7, 0]],
    ['Takkeciler Sokağı', 'z', 60, 7, [4, 1, 5, 3]],
  ];
  const TUR = ['halı', 'bakır', 'kuyumcu', 'çini', 'lamba', 'baharat', 'şal', 'deri'];
  const DUK_L = 6;   // bir dükkânın cephesi (yerel birim)
  C.SOKAK = SOKAK;

  // yerel düzen: sokak dikdörtgenleri ve bloklar
  const kesitX = [X0], kesitZ = [Z0];
  for (const s of SOKAK) (s[1] === 'z' ? kesitX : kesitZ).push(s[2] - s[3] / 2, s[2] + s[3] / 2);
  kesitX.push(X1); kesitZ.push(Z1); kesitX.sort((a, b) => a - b); kesitZ.sort((a, b) => a - b);
  const BLOK = [];   // [x0, x1, z0, z1]
  for (let i = 0; i < kesitX.length; i += 2) for (let j = 0; j < kesitZ.length; j += 2) BLOK.push([kesitX[i], kesitX[i + 1], kesitZ[j], kesitZ[j + 1]]);
  const sokakDik = (s) => (s[1] === 'x' ? [X0, X1, s[2] - s[3] / 2, s[2] + s[3] / 2] : [s[2] - s[3] / 2, s[2] + s[3] / 2, Z0, Z1]);
  // kapılar: her sokağın iki ucu (dört büyük kapı: Beyazıt, Nuruosmaniye, Mahmutpaşa, Fesçiler yönleri)
  const KAPI = [];
  for (const s of SOKAK) for (const u of [-1, 1]) {
    const buyuk = s[2] === 0;
    if (s[1] === 'x') KAPI.push({ x: u > 0 ? X1 : X0, z: s[2], nx: u, nz: 0, w: s[3], buyuk });
    else KAPI.push({ x: s[2], z: u > 0 ? Z1 : Z0, nx: 0, nz: u, w: s[3], buyuk });
  }
  C.KAPI = KAPI;
  const hsh = (k) => { let h = (k * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

  /* ---------- dış kabuk: IST_YAPILAR'ın kurucusu çağırır (birleştirilir, her zaman görünür) ---------- */
  C.dis = function (M, kutu, kubbe) {
    const g = new THREE.Group(), kati = [];
    for (const [x0, x1, z0, z1] of BLOK) {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      kutu(g, w, H, d, cx, 0, cz, M.krem);
      kutu(g, w + 0.6, 0.5, d + 0.6, cx, H - 0.5, cz, M.tas);   // saçak silmesi
      const nx = Math.max(1, Math.round(w / 13)), nz = Math.max(1, Math.round(d / 13));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) kubbe(g, Math.min(w / nx, d / nz) * 0.36, x0 + (i + 0.5) * w / nx, H, z0 + (j + 0.5) * d / nz, M.kursun, 0.62, 10);
      kati.push([w, H, d, cx, cz]);
    }
    // sokak tonozları: kurşun kaplı yarım silindir
    for (const s of SOKAK) {
      const [x0, x1, z0, z1] = sokakDik(s), r = s[3] / 2 + 0.5, L = s[1] === 'x' ? x1 - x0 : z1 - z0;
      const geo = new THREE.CylinderGeometry(r, r, L, 14, 1, true, s[1] === 'x' ? 0 : PI / 2, PI);
      const m = new THREE.Mesh(geo, M.kursun);
      if (s[1] === 'x') { m.rotation.z = PI / 2; m.position.set(0, H, s[2]); } else { m.rotation.x = PI / 2; m.position.set(s[2], H, 0); }
      g.add(m);
      // tonozun iki yanı: blok saçağıyla arasındaki boşluğu kapatan duvar parçası yok, tonoz doğrudan saçağa oturur
    }
    // sokak kesişimleri: küçük kubbe
    for (const a of SOKAK) for (const b of SOKAK) if (a[1] === 'x' && b[1] === 'z') kubbe(g, Math.max(a[3], b[3]) / 2 + 1.9, b[2], H + 0.2, a[2], M.kursun, 0.95, 16);
    // kapılar: iki ayak, üstte alınlık ve sivri kemer kubbeciği (açıklık H yüksekliğe kadar açık)
    for (const k of KAPI) {
      const yan = k.w / 2 + 2.2, ya = k.buyuk ? 15 : 12.5, dx = -k.nz, dz = k.nx;
      for (const u of [-1, 1]) { kutu(g, 4.4, ya, 4.4, k.x + dx * yan * u + k.nx * 1.2, 0, k.z + dz * yan * u + k.nz * 1.2, M.tas); kati.push([4.4, ya, 4.4, k.x + dx * yan * u + k.nx * 1.2, k.z + dz * yan * u + k.nz * 1.2]); }
      const gw = k.w + 4.4 * 2 + 0.4;
      kutu(g, k.nx ? 4 : gw, ya - H, k.nx ? gw : 4, k.x + k.nx * 1.2, H, k.z + k.nz * 1.2, M.tas);   // kapı alınlığı
      kutu(g, k.nx ? 4.2 : k.w * 0.6, 1.2, k.nx ? k.w * 0.6 : 4.2, k.x + k.nx * 1.3, H + 1.6, k.z + k.nz * 1.3, M.koyu);   // kitabe
      if (k.buyuk) kubbe(g, 2.6, k.x + k.nx * 1.2, ya, k.z + k.nz * 1.2, M.kursun, 1, 10);
    }
    // İç Bedesten (Cevahir Bedesteni): Kalpakçılar ile Kuyumcular kesişiminin kuzeydoğusundaki blokta, daha yüksek gövde ve 3×5 kubbe
    { const b = BLOK.find((q) => q[0] > 0 && q[0] < 10 && q[2] < 0 && q[3] > -10);
      if (b) { const cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2; kutu(g, 30, H + 3, 22, cx, 0, cz, M.tas); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) kubbe(g, 2.7, cx - 12 + i * 6, H + 3, cz - 7 + j * 7, M.kursun, 0.8, 10); kati.push([30, H + 3, 22, cx, cz]); } }
    return { g, kati };
  };

  /* ---------- dokular ---------- */
  function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ciz(x, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  const rr = (s) => { let t = s; return () => (t = (t * 16807) % 2147483647) / 2147483647; };
  // 8 dükkân yan yana (her biri 128×128): taş kemer, tabela, içerisi türüne göre, önde tezgâh
  function dukkanAtlas(gece) {
    return tuval(1024, 128, (x) => {
      const r = rr(4242);
      x.fillStyle = gece ? '#000' : '#cdbf9f'; x.fillRect(0, 0, 1024, 128);
      for (let k = 0; k < 8; k++) {
        const X = k * 128;
        if (gece) {   // vitrin ışığı
          x.fillStyle = k === 2 ? '#fff4d0' : k === 4 ? '#ffd890' : '#ffe2b0'; x.fillRect(X + 14, 30, 100, 80);
          x.fillStyle = '#ffe9c0'; x.fillRect(X + 20, 8, 88, 14);
          continue;
        }
        // taş kemer ve ayaklar
        x.fillStyle = '#e4d6b8'; x.fillRect(X, 0, 12, 128); x.fillRect(X + 116, 0, 12, 128);
        x.fillStyle = '#b8a888'; x.fillRect(X + 11, 0, 2, 128); x.fillRect(X + 115, 0, 2, 128);
        for (let q = 0; q < 128; q += 16) { x.fillStyle = 'rgba(90,70,40,0.18)'; x.fillRect(X, q, 12, 1); x.fillRect(X + 116, q, 12, 1); }
        // iç karanlık ve arka duvar
        x.fillStyle = '#3a2a1e'; x.fillRect(X + 13, 26, 102, 102);
        // tabela (okunmaz harfler, marka yok)
        x.fillStyle = ['#7a1f1f', '#2b4a2f', '#1d2f55', '#5a3a14'][k % 4]; x.fillRect(X + 18, 6, 92, 18);
        x.fillStyle = '#e8c86a'; for (let q = 0; q < 8; q++) x.fillRect(X + 26 + q * 10, 11, 6, 8);
        const raf = (y) => { x.fillStyle = '#6b4a2e'; x.fillRect(X + 14, y, 100, 3); };
        if (k === 0) {   // halı: asılı halılar
          for (let q = 0; q < 4; q++) { const hx = X + 16 + q * 25, c1 = ['#8e1f24', '#1f2f62', '#9a3b1d', '#6b1830'][q], c2 = ['#e3c27a', '#d9b46a', '#f0dcae', '#c9a24c'][q];
            x.fillStyle = c1; x.fillRect(hx, 30, 22, 70); x.fillStyle = c2; x.fillRect(hx + 2, 32, 18, 2); x.fillRect(hx + 2, 96, 18, 2);
            x.strokeStyle = c2; x.lineWidth = 1.5; x.beginPath(); x.moveTo(hx + 11, 42); x.lineTo(hx + 19, 65); x.lineTo(hx + 11, 88); x.lineTo(hx + 3, 65); x.closePath(); x.stroke(); }
        } else if (k === 1) {   // bakır: raflarda tepsi, cezve, güğüm
          for (let y = 36; y < 100; y += 22) { raf(y + 14); for (let q = 0; q < 6; q++) { const gr = x.createRadialGradient(X + 22 + q * 16, y + 6, 1, X + 22 + q * 16, y + 6, 8); gr.addColorStop(0, '#f3b27a'); gr.addColorStop(1, '#8a4a22'); x.fillStyle = gr; x.beginPath(); x.ellipse(X + 22 + q * 16, y + 7, 7, 7, 0, 0, PI * 2); x.fill(); } }
        } else if (k === 2) {   // kuyumcu: aydınlık camekân, siyah kadife üstünde altın
          x.fillStyle = '#f4eee0'; x.fillRect(X + 14, 28, 100, 70); x.fillStyle = '#141414'; x.fillRect(X + 18, 34, 92, 58);
          for (let y = 40; y < 90; y += 12) for (let q = 0; q < 9; q++) { x.fillStyle = r() < 0.2 ? '#e8e8f0' : '#e6b93a'; x.beginPath(); x.arc(X + 24 + q * 10, y + 2, 3, 0, PI * 2); x.fill(); }
          x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(X + 18, 34, 92, 6);
        } else if (k === 3) {   // çini: duvarda tabaklar
          x.fillStyle = '#efe9dc'; x.fillRect(X + 14, 28, 100, 76);
          for (let y = 38; y < 100; y += 20) for (let q = 0; q < 5; q++) { const cx = X + 26 + q * 19; x.fillStyle = '#f8f6f0'; x.beginPath(); x.arc(cx, y, 8, 0, PI * 2); x.fill(); x.strokeStyle = ['#1f4fa0', '#1f7a6a', '#b23a2a'][(q + y) % 3]; x.lineWidth = 2; x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(cx, y, 3, 0, PI * 2); x.fill(); }
        } else if (k === 4) {   // lamba: tavandan sarkan renkli mozaik lambalar
          for (let q = 0; q < 14; q++) { const cx = X + 20 + (q % 7) * 14, cy = 40 + ((q / 7) | 0) * 26 + (q % 2) * 6, c = ['#e63946', '#2a9df4', '#f4a261', '#7bd389', '#c77dff', '#ffd166'][q % 6];
            x.fillStyle = '#2a1a10'; x.fillRect(cx, 26, 1, cy - 26); const gr = x.createRadialGradient(cx, cy, 1, cx, cy, 7); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(0.5, c); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 6, 0, PI * 2); x.fill(); }
        } else if (k === 5) {   // baharat: kavanoz rafları, önde tepeleme kaseler
          for (let y = 32; y < 70; y += 18) { raf(y + 12); for (let q = 0; q < 8; q++) { x.fillStyle = ['#b5402a', '#d9a21b', '#7a4a1e', '#6b8e23', '#c2702a'][(q + y) % 5]; x.fillRect(X + 18 + q * 12, y, 8, 11); } }
          for (let q = 0; q < 6; q++) { x.fillStyle = ['#c0392b', '#e1a614', '#6b3d1d', '#7d9a2e', '#d35400', '#a83232'][q]; x.beginPath(); x.ellipse(X + 22 + q * 16, 98, 7, 6, 0, PI, 0); x.fill(); }
        } else if (k === 6) {   // şal, kumaş: sarkan renkli şeritler
          for (let q = 0; q < 12; q++) { x.fillStyle = ['#c1121f', '#0b6e4f', '#f2c14e', '#3d5a80', '#9d4edd', '#e76f51'][q % 6]; x.fillRect(X + 16 + q * 8, 28, 7, 50 + (q * 13) % 25); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(X + 16 + q * 8, 40, 7, 2); }
        } else {   // deri: duvarda çantalar, ceketler
          x.fillStyle = '#4a3324'; x.fillRect(X + 14, 28, 100, 76);
          for (let q = 0; q < 8; q++) { const cx = X + 22 + (q % 4) * 24, cy = 40 + ((q / 4) | 0) * 30; x.fillStyle = ['#8b5a2b', '#5c3a1e', '#a0522d', '#3b2414'][q % 4]; x.fillRect(cx - 8, cy, 16, 18); x.strokeStyle = '#2a1a0e'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, 5, PI, 0); x.stroke(); }
        }
        // ön tezgâh ve sergi
        x.fillStyle = '#5a3b22'; x.fillRect(X + 13, 104, 102, 24); x.fillStyle = '#7a5434'; x.fillRect(X + 13, 104, 102, 3);
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(X + 13, 26, 102, 4);
      }
    });
  }
  // dükkânların üstü: kireç sıva, kırmızı-hardal bordür, küçük kemerli pencereler
  const ustDoku = () => tuval(128, 64, (x) => {
    x.fillStyle = '#efe4cc'; x.fillRect(0, 0, 128, 64);
    x.fillStyle = '#9b3b2a'; x.fillRect(0, 58, 128, 3); x.fillStyle = '#c8962e'; x.fillRect(0, 54, 128, 3);
    for (const cx of [32, 96]) { x.fillStyle = '#3c3a36'; x.fillRect(cx - 8, 20, 16, 22); x.beginPath(); x.arc(cx, 20, 8, PI, 0); x.fill(); x.strokeStyle = '#b09a74'; x.lineWidth = 2; x.strokeRect(cx - 9, 19, 18, 24); }
  });
  // tonozun içi: krem boya, kuşak kemerleri (her 6 birimde bir), kenarlarda kırmızı-lacivert desenli bordür
  const tonozDoku = () => tuval(128, 128, (x) => {
    x.fillStyle = '#f1e7d0'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#c9a96a'; x.fillRect(0, 0, 128, 10); x.fillStyle = '#8f2d22'; x.fillRect(0, 3, 128, 3);   // kuşak kemeri
    for (const y of [0, 118]) { x.fillStyle = '#26406b'; x.fillRect(y ? 118 : 0, 0, 10, 128); for (let q = 0; q < 128; q += 12) { x.fillStyle = '#e6c46a'; x.beginPath(); x.arc((y ? 123 : 5), q + 6, 3, 0, PI * 2); x.fill(); } }
    for (let q = 20; q < 110; q += 30) { x.strokeStyle = '#b0533f'; x.lineWidth = 2; x.beginPath(); x.ellipse(64, q + 10, 14, 8, 0, 0, PI * 2); x.stroke(); x.fillStyle = '#3a6a9a'; x.beginPath(); x.arc(64, q + 10, 3, 0, PI * 2); x.fill(); }
  });
  const zeminDoku = () => tuval(128, 128, (x) => {
    const r = rr(99); x.fillStyle = '#8f877a'; x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const o = j % 2 ? 16 : 0, v = 0.8 + r() * 0.25; x.fillStyle = `rgb(${(178 * v) | 0},${(168 * v) | 0},${(150 * v) | 0})`; x.fillRect(((i * 32 + o) % 128) + 1, j * 32 + 1, 30, 30); }
  });

  /* ---------- iç mekân: yalnız yakındayken görünür ---------- */
  let I = null, KUT = null, YR = null, ic = null, s = 0.15, zaman = 0, lambalar = null;
  const DUKKAN_ON = [];   // esnafın duracağı yerler (dünya): [x, z, yaw, tür]
  C.kur = function (I_, sahne, KUTULAR) {
    I = I_; KUT = KUTULAR; const Y = window.IST_YAPILAR; if (!Y || !Y.YER.kapalicarsi || (I.DONEM && I.DONEM < 1461)) return;
    YR = Y.YER.kapalicarsi; s = YR.olcek;
    ic = new THREE.Group(); ic.position.set(YR.x, YR.taban, YR.z); ic.rotation.y = YR.aci; ic.scale.setScalar(s); ic.visible = false; sahne.add(ic);
    const ofset = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
    const atlas = dukkanAtlas(false);
    const mDuk = new THREE.MeshBasicMaterial(Object.assign({ map: atlas }, ofset));
    const ustT = ustDoku(); ustT.wrapS = THREE.RepeatWrapping; const mUst = new THREE.MeshBasicMaterial(Object.assign({ map: ustT }, ofset));
    const tonT = tonozDoku(); tonT.wrapS = tonT.wrapT = THREE.RepeatWrapping; const mTon = new THREE.MeshBasicMaterial({ map: tonT, side: THREE.BackSide });
    const zT = zeminDoku(); zT.wrapS = zT.wrapT = THREE.RepeatWrapping; const mZem = new THREE.MeshBasicMaterial(Object.assign({ map: zT }, ofset));
    // dükkân cepheleri: her blok yüzü bir sokağa bakıyorsa
    const dp = [], du = [], up = [], uu = [];
    const dortgen = (P, U, a, b, y0, y1, u0, u1, v0, v1) => {   // a,b: [x,z] yerel; dışa bakan yüz (sokak tarafı) a→b sırası ile
      P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
      U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    };
    let say = 0;
    for (const [x0, x1, z0, z1] of BLOK) {
      const yuz = [   // [a, b, dış normal, sokak]
        [[x0, z1], [x1, z1], 0, 1], [[x1, z0], [x0, z0], 0, -1], [[x1, z1], [x1, z0], 1, 0], [[x0, z0], [x0, z1], -1, 0],
      ];
      for (const [a, b, nx, nz] of yuz) {
        const mx = (a[0] + b[0]) / 2 + nx * 2, mz = (a[1] + b[1]) / 2 + nz * 2;
        if (mx < X0 || mx > X1 || mz < Z0 || mz > Z1) continue;   // dış cephe
        const so = SOKAK.find((q) => { const [sx0, sx1, sz0, sz1] = sokakDik(q); return mx > sx0 && mx < sx1 && mz > sz0 && mz < sz1; });
        if (!so) continue;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / DUK_L)), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, o = 0.12;
        const A = [a[0] + nx * o, a[1] + nz * o], B = [b[0] + nx * o, b[1] + nz * o];
        for (let i = 0; i < n; i++) {
          const p = [A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n], q = [A[0] + (B[0] - A[0]) * (i + 1) / n, A[1] + (B[1] - A[1]) * (i + 1) / n];
          const tur = so[4][(hsh(say * 7 + 3) * so[4].length) | 0];
          dortgen(dp, du, p, q, 0.05, 5.4, tur / 8 + 0.0005, (tur + 1) / 8 - 0.0005, 0, 1);
          // esnaf ve tezgâh yeri: dükkânın önü
          const lx = (p[0] + q[0]) / 2 + nx * 1.1, lz = (p[1] + q[1]) / 2 + nz * 1.1;
          DUKKAN_ON.push([lx, lz, Math.atan2(nx, nz), tur, so[0]]);
          say++;
        }
        dortgen(up, uu, A, B, 5.4, H, 0, L / DUK_L, 0, 1);
        void tx; void tz;
      }
    }
    const ag = (P, U, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeBoundingSphere(); const me = new THREE.Mesh(g, m); ic.add(me); return me; };
    ag(dp, du, mDuk); ag(up, uu, mUst);
    // zemin ve tonoz
    for (const so of SOKAK) {
      const [x0, x1, z0, z1] = sokakDik(so), Lx = x1 - x0, Lz = z1 - z0, w = so[3], L = so[1] === 'x' ? Lx : Lz;
      const zg = new THREE.PlaneGeometry(Lx, Lz); zg.rotateX(-PI / 2); const uv = zg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Lx / 6, uv.getY(i) * Lz / 6);
      const zm = new THREE.Mesh(zg, mZem); zm.position.set((x0 + x1) / 2, so[1] === 'x' ? 0.04 : 0.06, (z0 + z1) / 2); ic.add(zm);
      const tg = new THREE.CylinderGeometry(w / 2, w / 2, L, 16, 1, true, so[1] === 'x' ? 0 : PI / 2, PI);
      const tu = tg.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setXY(i, tu.getX(i), tu.getY(i) * L / 6);
      const tm = new THREE.Mesh(tg, mTon);
      if (so[1] === 'x') { tm.rotation.z = PI / 2; tm.position.set(0, H, so[2]); } else { tm.rotation.x = PI / 2; tm.position.set(so[2], H, 0); }
      ic.add(tm);
      // tonozun dibi ile dükkân üstü arasında kalan iki yan şerit (sokak dar ise boşluk kalmasın)
    }
    // kesişimlerde içten boyalı kubbe (yarıçapı tonoz kesişiminin köşelerini örter)
    const kubbeM = new THREE.MeshBasicMaterial({ map: tonT, side: THREE.BackSide });
    for (const a of SOKAK) for (const b of SOKAK) if (a[1] === 'x' && b[1] === 'z') { const r = Math.max(a[3], b[3]) / 2 + 1.35; const k = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 8, 0, PI * 2, 0, PI / 2), kubbeM); k.position.set(b[2], H + 0.2, a[2]); k.scale.y = 0.95; ic.add(k); }
    // asma lambalar: sokak ortasında her 8 birimde bir; Takkeciler'de renkli mozaik lambalar
    const lamba = [];
    for (const so of SOKAK) { const L = so[1] === 'x' ? X1 - X0 : Z1 - Z0; for (let t = 4; t < L - 4; t += 8) { const u = (so[1] === 'x' ? X0 : Z0) + t; const x = so[1] === 'x' ? u : so[2], z = so[1] === 'x' ? so[2] : u; if (SOKAK.some((q) => q !== so && q[1] !== so[1] && Math.abs((so[1] === 'x' ? x : z) - q[2]) < q[3])) continue; lamba.push([x, H + 0.6, z, so[0] === 'Takkeciler Sokağı']); } }
    const lg = new THREE.SphereGeometry(0.55, 10, 8), zg2 = new THREE.CylinderGeometry(0.04, 0.04, 1, 4);
    lambalar = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), lamba.length);
    const zincir = new THREE.InstancedMesh(zg2, new THREE.MeshBasicMaterial({ color: '#2b241d' }), lamba.length);
    const o3 = new THREE.Object3D(), RENK = ['#ff5b5b', '#4fb0ff', '#ffb04a', '#7be08a', '#c98bff', '#ffe066'];
    lamba.forEach(([x, y, z, renkli], i) => {
      o3.position.set(x, y, z); o3.scale.set(1, 1.2, 1); o3.rotation.set(0, 0, 0); o3.updateMatrix(); lambalar.setMatrixAt(i, o3.matrix);
      lambalar.setColorAt(i, new THREE.Color(renkli ? RENK[i % 6] : '#ffe6b0'));
      const top = H + 3; o3.position.set(x, (y + top) / 2, z); o3.scale.set(1, top - y, 1); o3.updateMatrix(); zincir.setMatrixAt(i, o3.matrix);
    });
    ic.add(lambalar, zincir);
    // tezgâhlar ve sokağa taşan sergiler (her üç dükkândan birinin önünde)
    const tez = DUKKAN_ON.filter((d, i) => hsh(i * 13 + 1) < 0.34);
    const tg2 = new THREE.BoxGeometry(2.6, 1.0, 0.9); tg2.translate(0, 0.5, 0);
    const tm2 = new THREE.InstancedMesh(tg2, new THREE.MeshBasicMaterial({ color: '#ffffff' }), tez.length);
    const ust = new THREE.BoxGeometry(2.4, 0.35, 0.75); ust.translate(0, 1.15, 0);
    const malT = tuval(128, 32, (x) => { const r = rr(7); x.fillStyle = '#d8cbb0'; x.fillRect(0, 0, 128, 32); for (let q = 0; q < 60; q++) { x.fillStyle = ['#c0392b', '#e1a614', '#2d5fa8', '#7d4dd6', '#e6b93a', '#1f7a6a', '#b5652a', '#f4f1ea'][(r() * 8) | 0]; const px = r() * 124, py = r() * 28; x.beginPath(); x.ellipse(px + 2, py + 2, 2 + r() * 3, 2 + r() * 2, 0, 0, PI * 2); x.fill(); } });
    const um2 = new THREE.InstancedMesh(ust, new THREE.MeshBasicMaterial({ color: '#ffffff', map: malT }), tez.length);
    const MAL = ['#8e1f24', '#c06a32', '#e6b93a', '#2d5fa8', '#d65a7a', '#c0392b', '#7d4dd6', '#7a4a22'];
    tez.forEach(([x, z, yaw, tur], i) => { const ox = Math.sin(yaw) * 0.1, oz = Math.cos(yaw) * 0.1; o3.position.set(x + ox, 0.05, z + oz); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); tm2.setMatrixAt(i, o3.matrix); um2.setMatrixAt(i, o3.matrix); tm2.setColorAt(i, new THREE.Color('#5a3b22')); um2.setColorAt(i, new THREE.Color(MAL[tur]).lerp(new THREE.Color('#ffffff'), 0.72)); });
    ic.add(tm2, um2);
    // dükkân önüne asılmış halılar ve şallar (dikey ince levha), yalnız halıcı ve şalcılarda
    const asi = DUKKAN_ON.filter((d) => d[3] === 0 || d[3] === 6);
    const ag2 = new THREE.PlaneGeometry(1.3, 2.6); ag2.translate(0, 3.6, 0);
    const haliT = tuval(32, 64, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 64); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, 32, 4); x.fillRect(0, 60, 32, 4); x.fillRect(0, 0, 3, 64); x.fillRect(29, 0, 3, 64); x.fillStyle = 'rgba(255,235,180,0.9)'; x.fillRect(4, 5, 24, 2); x.fillRect(4, 57, 24, 2); x.beginPath(); x.moveTo(16, 12); x.lineTo(26, 32); x.lineTo(16, 52); x.lineTo(6, 32); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,0.4)'; x.beginPath(); x.moveTo(16, 20); x.lineTo(21, 32); x.lineTo(16, 44); x.lineTo(11, 32); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,0.8)'; for (let q = 0; q < 6; q++) x.fillRect(5 + q * 4, 61, 1, 3); });
    const am = new THREE.InstancedMesh(ag2, new THREE.MeshBasicMaterial({ color: '#ffffff', map: haliT, side: THREE.DoubleSide }), asi.length * 2);
    asi.forEach(([x, z, yaw, tur], i) => { for (const u of [-1, 1]) { const k = i * 2 + (u > 0 ? 1 : 0), c = Math.cos(yaw), sn = Math.sin(yaw); o3.position.set(x - Math.sin(yaw) * 0.95 + c * u * 2.2, 0, z - Math.cos(yaw) * 0.95 - sn * u * 2.2); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); am.setMatrixAt(k, o3.matrix); am.setColorAt(k, new THREE.Color(tur === 0 ? ['#8e1f24', '#1f2f62', '#9a3b1d'][k % 3] : ['#c1121f', '#0b6e4f', '#f2c14e', '#3d5a80'][k % 4])); } });
    ic.add(am);
    // çarpışma: tonoz (sokak tavanı), kapı alınlıkları, çarşının zemini
    const dunya = (lx, lz) => { const c = Math.cos(YR.aci), sn = Math.sin(YR.aci); return [YR.x + (lx * c + lz * sn) * s, YR.z + (-lx * sn + lz * c) * s]; };
    const kutuEkle = (lx, lz, w, d, y0, y1, ad) => { const [wx, wz] = dunya(lx, lz); const b = KUT.length; I.donukKutuTam(KUT, wx, wz, w * s, d * s, YR.aci, YR.taban + y0 * s, YR.taban + y1 * s, ad); for (let j = b; j < KUT.length; j++) KUT[j].yapi = 'kapalicarsi'; };
    for (const so of SOKAK) { const [x0, x1, z0, z1] = sokakDik(so), w = so[3]; kutuEkle((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, H + w / 2 * 0.72, H + w / 2 + 0.6, 'çarşı tonozu'); }
    for (const k of KAPI) kutuEkle(k.x + k.nx * 1.2, k.z + k.nz * 1.2, k.nx ? 4 : k.w + 1, k.nx ? k.w + 1 : 4, H, H + k.w / 2 + 0.6, 'çarşı kapısı');
    kutuEkle(0, 0, X1 - X0, Z1 - Z0, -12, 0.02, 'çarşı zemini');
    // dünya koordinatında dükkân önleri (insan modülü esnafı buraya koyar)
    // esnaf dükkânın eşiğinde (cepheden 0,5 birim), yüzü sokağa; fx, fz: sokağa doğru birim yön (dünya)
    C.DUKKAN = DUKKAN_ON.map(([lx, lz, yaw, tur, sok]) => { const nx = Math.sin(yaw), nz = Math.cos(yaw), [x, z] = dunya(lx - nx * 0.6, lz - nz * 0.6), c = Math.cos(YR.aci), sn = Math.sin(YR.aci), fx = nx * c + nz * sn, fz = -nx * sn + nz * c;
      return { x, z, y: YR.taban + 0.05 * s, fx, fz, yaw: Math.atan2(-fz, fx), tur, sokak: sok }; });
    I.YER.ic_kapalicarsi = { x: YR.x, z: YR.z, yuk: YR.taban + 2 };
    if (I.KARTLAR) I.KARTLAR.push({ id: 'ic_kapalicarsi', gizli: true, r: 1, kosul: (p) => C.icinde(p), ad: 'Kapalıçarşı (iç)', yil: '1461 ve sonrası',
      metin: 'Altmıştan fazla sokak, binlerce dükkân. Sokaklar loncalara göre adlanır: kuyumcular Kalpakçılar\'da, halıcılar Halıcılar\'da, bakırcılar Kazazlar\'da. Ortadaki İç Bedesten, kıymetli malların kilitli sandıklarda saklandığı yerdi. Pazarlık burada bir gelenek: esnaf çay ikram eder, alışveriş sohbetle olur.',
      benzetme: 'Damı olan bir şehir gibi: sokakları, meydanları, çeşmeleri, camisi var. Kubbeler de evlerin çatısı yerine.',
      soru: 'Kapalıçarşı\'da kuyumcuların sıralandığı ana cadde hangisi?', siklar: ['Kalpakçılar Caddesi', 'Halıcılar Sokağı', 'Takkeciler Sokağı'], dogru: 0 });
  };
  // sokakların dünya koordinatında orta çizgileri (kalabalık için)
  C.sokaklar = function () {
    if (!YR) return [];
    const c = Math.cos(YR.aci), sn = Math.sin(YR.aci), dw = (lx, lz) => [YR.x + (lx * c + lz * sn) * s, YR.z + (-lx * sn + lz * c) * s];
    return SOKAK.map((so) => { const a = so[1] === 'x' ? dw(X0 + 6, so[2]) : dw(so[2], Z0 + 6), b = so[1] === 'x' ? dw(X1 - 6, so[2]) : dw(so[2], Z1 - 6); return { ad: so[0], hat: [a, b], gen: so[3] * s * 0.62, y: YR.taban + 0.05 * s, ana: so[2] === 0 }; });
  };
  C.icinde = function (p) {
    if (!YR) return false;
    const c = Math.cos(YR.aci), sn = Math.sin(YR.aci), dx = (p.x - YR.x) / s, dz = (p.z - YR.z) / s, lx = dx * c - dz * sn, lz = dx * sn + dz * c, ly = (p.y - YR.taban) / s;
    if (lx < X0 + 1 || lx > X1 - 1 || lz < Z0 + 1 || lz > Z1 - 1 || ly < -2 || ly > H + 4) return false;
    return SOKAK.some((so) => { const [x0, x1, z0, z1] = sokakDik(so); return lx > x0 && lx < x1 && lz > z0 && lz < z1; });
  };
  // "Dışarı çık": en yakın kapının dışı
  C.cikisBilgi = function (p) {
    if (!C.icinde(p)) return null;
    let en = null, ed = 1e9; const c = Math.cos(YR.aci), sn = Math.sin(YR.aci);
    for (const k of KAPI) { const lx = k.x + k.nx * 14, lz = k.z + k.nz * 14, x = YR.x + (lx * c + lz * sn) * s, z = YR.z + (-lx * sn + lz * c) * s, d = Math.hypot(p.x - x, p.z - z); if (d < ed) { ed = d; en = { x, z }; } }
    return { x: en.x, z: en.z, r: 2.5, taban: I.zemin(en.x, en.z).y, ad: 'Kapalıçarşı' };
  };
  C.adim = function (dt, p) {
    if (!ic) return;
    zaman += dt;
    const d = Math.hypot(p.x - YR.x, p.z - YR.z);
    ic.visible = d < 70 && p.y < YR.taban + 40;
  };
  window.IST_CARSI = C;
})();
