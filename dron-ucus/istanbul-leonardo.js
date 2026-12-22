/* Maket İstanbul — LEONARDO'NUN HALİÇ KÖPRÜSÜ (Aralık 2026, sahibin "zaman yolculuğu" isteğinin dördüncü olayı)
   Bugünkü haritada Haliç'in Azapkapı kıyısına gelen oyuncuya "Leonardo'nun köprüsünü görmek ister misin?" sorulur.
   Evet derse 1502'ye ışınlanır. Orada, Leonardo da Vinci'nin II. Bayezid'e önerdiği tek kemerli taş köprü
   onun çizimine göre kurulmuş durur; yalnız kemerin en üstündeki kilit taşı eksiktir ve kemer ahşap kalıp
   iskelesinin üstündedir. Görev: dronun taşıdığı kilit taşını yerine koymak (kemer kapanır, iskele sökülür),
   sonra Haliç'e giren yelkenliyle birlikte kemerin altından geçmek.
   Köprü hiç yapılmadı: bu bir "yapılsaydı" denemesidir ve kartlarda açıkça böyle yazar.
   Kaynaklar: Leonardo'nun Paris'teki L defteri, y. 66r (Institut de France; leonardo-online, Max Planck Bilim Tarihi Enstitüsü);
   mektubun Türkçe tercümesi Topkapı Sarayı Müzesi Arşivi E. 6184 (1952'de F. Babinger çizimle eşleştirdi);
   K. Bast ve J. Ochsendorf, MIT 2019 (1:500 ölçekli harçsız model). Ölçüler: açıklık 400 kol, sudan yükseklik 70 kol,
   uzunluk 600 kol, genişlik 40 kol (1 Floransa kolu ≈ 0,5836 m; kaynaklar toplam uzunlukta ayrışır).
   Maket: boy ve genişlik gerçek ölçekte (1 birim = 10 m); yükseklik, haritadaki tepeler gibi 1,5 kat abartılı.
   Tam yeri bilinmez; maketteki yer Haliç'in Galata ile tarihî yarımada arasındaki dar bir yeri (Azapkapı önü, bugünkü Haliç Metro Köprüsü'nün ≈ 300 m doğusu).
   Ana betik bağlantıları: IST bloğu → LEONARDO.her(dt, p), tuş H ve oyun kolu A → LEONARDO.dugmeA(),
   istanbul.js I.kur → LEONARDO.yerAyir(I). */
(function () {
  'use strict';
  const L = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1502;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() >= 1500 && DONEM() <= 1512;   // mektup 1502 ya da 1503; köprü o yılların "yapılsaydı" hâli

  /* ---------------- ölçüler (birim = 10 m) ---------------- */
  const KOL = 0.5836;                       // Floransa kolu (braccio), metre
  const kolB = (k) => k * KOL / 10;         // kol → maket birimi
  const ABARTI = 1.5;                       // yükseklik abartısı (I.DIKEY ile aynı)
  const S = kolB(400) / 2;                  // kemer açıklığının yarısı ≈ 11,67
  const E = kolB(600) / 2;                  // köprünün yarı boyu ≈ 17,5
  const W0 = kolB(40);                      // tepedeki genişlik ≈ 2,33
  const WU = 6;                             // uçlardaki açılmış (kırlangıç kuyruğu) genişlik
  const HD = kolB(70) * ABARTI;             // tepede güverte yüksekliği ≈ 6,13
  const KAL = 0.68;                         // kilit taşının (tepedeki kemerin) kalınlığı
  const HI = HD - KAL;                      // kemerin iç yüzünün tepesi ≈ 5,45
  const BOS = 0.45;                         // kilit taşı boşluğunun yarısı

  /* ---------------- yer ---------------- */
  // eksen: güneyde Unkapanı kıyısı (A), kuzeyde Azapkapı kıyısı (B); su A'dan itibaren ≈ 30,8 birim
  const ALL = [41.0196, 28.9697], BLL = [41.0236, 28.9705], MERKEZ_T = 15.2;
  let CX = 0, CZ = 0, ux = 0, uz = -1, nx = 1, nz = 0, yS = 0.5, yN = 0.5, yerTamam = false, kutuKoyuldu = false;
  function yerKur() {
    const ist = I(); if (!ist || !ist.P || yerTamam) return;
    const A = ist.P(...ALL), B = ist.P(...BLL), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz);
    ux = dx / l; uz = dz / l; nx = -uz; nz = ux;
    CX = A[0] + ux * MERKEZ_T; CZ = A[1] + uz * MERKEZ_T;
    const uc = (sg) => [CX + ux * E * sg, CZ + uz * E * sg];
    const g = ist.dogalYuk || ((x, z) => ist.zemin(x, z).y);
    const a = uc(-1), b = uc(1);
    yS = Math.max(0.2, g(a[0], a[1])); yN = Math.max(0.2, g(b[0], b[1]));
    yerTamam = true;
  }
  const dunya = (s, n, y) => ({ x: CX + ux * s + nx * n, y, z: CZ + uz * s + nz * n });
  const yerel = (p) => { const dx = p.x - CX, dz = p.z - CZ; return { s: dx * ux + dz * uz, n: dx * nx + dz * nz }; };
  // kesit: güverte üstü (yt), alt (yb), genişlik (w)
  function taban(s) { return yS + (yN - yS) * (s + E) / (2 * E); }
  function yt(s) { const b = taban(s), k = Math.max(0, 1 - (s / E) * (s / E)); return b + (HD - b) * Math.pow(k, 0.85); }
  function yi(s) { return Math.abs(s) < S ? HI * (1 - (s / S) * (s / S)) : -0.7; }
  function yb(s) { const a = Math.abs(s); if (a < S) return yi(s); return a > E - 2.2 ? taban(s) - 1.2 : -0.7; }
  function w(s) { const a = Math.abs(s); return a <= S ? W0 : W0 + (WU - W0) * Math.pow((a - S) / (E - S), 1.6); }
  L.olcu = { S, E, W0, HD, HI, KOL };

  // yeri düzle, evleri ve ağaçları kaldır (istanbul.js I.kur, arazi kurulmadan önce)
  L.yerAyir = function (ist) {
    if (!BURADA() || !ist || !ist.P) return;
    yerTamam = false; yerKur();
    for (const sg of [-1, 1]) {
      const p = dunya(E * sg - sg * 1.5, 0, 0);
      if (ist.duzle) ist.duzle(p.x, p.z, 3.5, 7, sg < 0 ? yS : yN);
    }
    if (ist.bosDortgen) ist.bosDortgen(CX, CZ, ux, -uz, E + 3, 4.5);
    const K = ist.ctx && ist.ctx.KUTULAR;
    if (K) { kutular(K, false); kutuKoyuldu = true; }
  };
  function kutular(K, tas) {   // çarpışma: güverte dilimleri (kemerin altından geçilir); tas: yalnız kilit taşının dilimi
    const ad = 'Leonardo köprüsü';
    const dilim = (s0, s1) => {
      const sm = (s0 + s1) / 2, ww = Math.max(w(s0), w(s1)), c = dunya(sm, 0, 0);
      const hx = Math.abs(ux) * (s1 - s0) / 2 + Math.abs(nx) * ww / 2, hz = Math.abs(uz) * (s1 - s0) / 2 + Math.abs(nz) * ww / 2;
      K.push({ x0: c.x - hx, x1: c.x + hx, z0: c.z - hz, z1: c.z + hz, y0: Math.min(yb(s0), yb(s1)), ust: yt(sm) + 0.02, ad, yapi: 'leonardo' });
    };
    if (tas) { dilim(-BOS, BOS); return; }
    const N = 22;
    for (const sg of [-1, 1]) for (let i = 0; i < N; i++) {
      const a = BOS + (E - BOS) * i / N, b = BOS + (E - BOS) * (i + 1) / N;
      sg < 0 ? dilim(-b, -a) : dilim(a, b);
    }
  }

  /* ---------------- görünüş ---------------- */
  function dokuTas() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#d6c6a0'; x.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) {
      const o = (r % 2) * 32, h = 30 + Math.sin(r * 7 + k * 3) * 10;
      x.fillStyle = `hsl(${40 + (k * 13 + r * 7) % 9}, ${26 + (k + r) % 3 * 4}%, ${70 + ((k * 5 + r * 3) % 7) - 3}%)`;
      x.fillRect(k * 64 + o + 2, r * 32 + 2, 60, 28);
      x.globalAlpha = 0.18; x.fillStyle = '#8a7a58'; x.fillRect(k * 64 + o + 2, r * 32 + 2 + h * 0.6, 60, 3); x.globalAlpha = 1;
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  // s0…s1 arasında kapalı bir taş gövde (yerel: x = s, z = n); kesit işlevleri top(s), bot(s), gen(s), kay (yanal kayma)
  function govde(s0, s1, top, bot, gen, kay, N) {
    const pos = [], uv = [], ix = [];
    const yuz = (a, b, c, d, ua, va, ub, vb, uc2, vc, ud, vd) => {
      const o = pos.length / 3; pos.push(...a, ...b, ...c, ...d); uv.push(ua, va, ub, vb, uc2, vc, ud, vd); ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    const kes = (s) => { const g = gen(s) / 2, k = kay || 0; return { s, t: top(s), b: bot(s), l: k - g, r: k + g }; };
    let p = kes(s0);
    for (let i = 1; i <= N; i++) {
      const q = kes(s0 + (s1 - s0) * i / N);
      yuz([p.s, p.t, p.l], [p.s, p.t, p.r], [q.s, q.t, q.r], [q.s, q.t, q.l], p.s * 0.6, p.l * 0.6, p.s * 0.6, p.r * 0.6, q.s * 0.6, q.r * 0.6, q.s * 0.6, q.l * 0.6);   // üst
      yuz([p.s, p.b, p.r], [p.s, p.b, p.l], [q.s, q.b, q.l], [q.s, q.b, q.r], p.s * 0.6, p.r * 0.6, p.s * 0.6, p.l * 0.6, q.s * 0.6, q.l * 0.6, q.s * 0.6, q.r * 0.6);   // alt
      yuz([p.s, p.b, p.l], [p.s, p.t, p.l], [q.s, q.t, q.l], [q.s, q.b, q.l], p.s * 0.5, p.b, p.s * 0.5, p.t, q.s * 0.5, q.t, q.s * 0.5, q.b);   // sol yan
      yuz([q.s, q.b, q.r], [q.s, q.t, q.r], [p.s, p.t, p.r], [p.s, p.b, p.r], q.s * 0.5, q.b, q.s * 0.5, q.t, p.s * 0.5, p.t, p.s * 0.5, p.b);   // sağ yan
      p = q;
    }
    const uc = (k, ters) => {
      const a = [k.s, k.b, k.l], b = [k.s, k.t, k.l], c = [k.s, k.t, k.r], d = [k.s, k.b, k.r];
      ters ? yuz(d, c, b, a, k.r * 0.5, k.b, k.r * 0.5, k.t, k.l * 0.5, k.t, k.l * 0.5, k.b) : yuz(a, b, c, d, k.l * 0.5, k.b, k.l * 0.5, k.t, k.r * 0.5, k.t, k.r * 0.5, k.b);
    };
    uc(kes(s0), true); uc(kes(s1), false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    g.computeVertexNormals(); return g;
  }
  let kopru = null, kilit = null, kilitYer = null, iskele = null, isaret = null, isikTepe = null, gemi = null, ip = null, MT = null;
  function kopruYap() {
    const g = new THREE.Group();
    MT = { tas: new THREE.MeshStandardMaterial({ map: dokuTas(), color: '#efe4c9', roughness: 0.9, metalness: 0.02 }) };
    MT.korkuluk = new THREE.MeshStandardMaterial({ map: MT.tas.map, color: '#e6d8b6', roughness: 0.9 });
    // iki yarı: kilit taşının boşluğu ortada; korkuluklar güverte kenarını izler
    for (const [a, b] of [[-E, -BOS], [BOS, E]]) {
      const n = Math.max(6, Math.round(Math.abs(b - a) * 2.4));
      g.add(new THREE.Mesh(govde(a, b, yt, yb, w, 0, n), MT.tas));
      for (const sg of [-1, 1]) g.add(new THREE.Mesh(govdeKenar(a, b, sg, n), MT.korkuluk));
    }
    // kemerin alnında ince silme (kemerin çizgisini belli eder)
    for (const sg of [-1, 1]) {
      const sil = govde(-S + 0.05, S - 0.05, (s) => yi(s) + 0.22, (s) => yi(s) - 0.02, () => 0.08, sg * (W0 / 2 + 0.03), 40);
      g.add(new THREE.Mesh(sil, MT.korkuluk));
    }
    // temeller: kemer ayaklarının suya bastığı yerde geniş taş topuklar
    for (const sg of [-1, 1]) {
      const t = govde(sg * S - 1.1, sg * S + 1.1, () => 0.35, () => -0.8, (s) => w(s) + 0.6, 0, 3);
      g.add(new THREE.Mesh(t, MT.tas));
    }
    return g;
  }
  function govdeKenar(a, b, sg, n) {   // güverte kenarını izleyen korkuluk
    const pos = [], uv = [], ix = [];
    const yuz = (p, q, r, t) => { const o = pos.length / 3; pos.push(...p, ...q, ...r, ...t); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const kes = (s) => { const e = sg * (w(s) / 2 - 0.07); return { s, t: yt(s) + 0.26, b: yt(s) - 0.02, l: e - 0.07, r: e + 0.07 }; };
    let p = kes(a);
    for (let i = 1; i <= n; i++) {
      const q = kes(a + (b - a) * i / n);
      yuz([p.s, p.t, p.l], [p.s, p.t, p.r], [q.s, q.t, q.r], [q.s, q.t, q.l]);
      yuz([p.s, p.b, p.l], [p.s, p.t, p.l], [q.s, q.t, q.l], [q.s, q.b, q.l]);
      yuz([q.s, q.b, q.r], [q.s, q.t, q.r], [p.s, p.t, p.r], [p.s, p.b, p.r]);
      p = q;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    g.computeVertexNormals(); return g;
  }
  function kilitYap() {   // kilit taşı: kemerin tepesindeki kama biçimli taş, iki yanında korkuluk parçası
    const g = new THREE.Group();
    g.add(new THREE.Mesh(govde(-BOS, BOS, (s) => yt(s) - HD, (s) => yi(s) - HD, w, 0, 2), MT.tas));
    for (const sg of [-1, 1]) g.add(new THREE.Mesh(govde(-BOS, BOS, (s) => yt(s) - HD + 0.26, (s) => yt(s) - HD - 0.02, () => 0.14, sg * (W0 / 2 - 0.07), 2), MT.korkuluk));
    return g;   // yerel y: tepe 0 (güverte), konumu HD'ye konunca yerine oturur
  }
  function iskeleYap() {   // ahşap kalıp iskelesi: direkler, kemer biçimli kalıp kirişleri, çaprazlar
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: 0.95, transparent: true, opacity: 1 });
    const cubuk = (x0, y0, z0, x1, y1, z1, k) => {
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz);
      const c = new THREE.Mesh(new THREE.BoxGeometry(k, l, k), m);
      c.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l)); g.add(c);
    };
    const ZZ = [-W0 / 2 + 0.25, W0 / 2 - 0.25];
    const ADIM = 1.6, N = Math.floor((S - 0.4) / ADIM);
    for (const z of ZZ) {
      for (let i = -N; i <= N; i++) { const s = i * ADIM; cubuk(s, -0.6, z, s, yi(s) - 0.08, z, 0.14); }
      for (let i = -N; i < N; i++) { const a = i * ADIM, b = a + ADIM; cubuk(a, yi(a) - 0.12, z, b, yi(b) - 0.12, z, 0.12); cubuk(a, 0.4, z, b, Math.min(yi(a), yi(b)) - 0.4, z, 0.07); }
      cubuk(-S + 0.3, 0.5, z, S - 0.3, 0.5, z, 0.1);   // alt kuşak
    }
    for (let i = -N; i <= N; i += 2) { const s = i * ADIM; cubuk(s, yi(s) - 0.15, ZZ[0], s, yi(s) - 0.15, ZZ[1], 0.08); }
    g.userData.m = m; return g;
  }
  function isaretYap() {   // bugünkü haritada: Azapkapı kıyısında altın ışık sütunu
    const g = new THREE.Group();
    const isik = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    isik.position.y = 13; g.add(isik); g.userData.isik = isik;
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; h.position.y = 0.15; g.add(h);
    return g;
  }
  function gemiYap() {   // 16. yüzyıl başı yelkenlisi (karaka): yüksek kıç ve baş kasarası, üç direk; kemerin altından direği indirmeden geçer
    const g = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const kutu = (a, b, c, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, y, z); g.add(k); return k; };
    const govdeM = M('#5a3c25'), yel = new THREE.MeshStandardMaterial({ color: '#f1e8d2', roughness: 0.9, side: THREE.DoubleSide });
    kutu(3.4, 0.55, 1.0, 0, 0.1, 0, govdeM);
    kutu(3.0, 0.1, 0.96, 0, 0.42, 0, M('#8a6a45'));
    kutu(0.9, 0.55, 1.0, -1.35, 0.62, 0, govdeM); kutu(0.95, 0.06, 1.04, -1.35, 0.92, 0, M('#c9a24a'));   // kıç kasarası
    kutu(0.6, 0.4, 0.9, 1.45, 0.55, 0, govdeM);   // baş kasarası
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 4), govdeM); p.rotation.z = -PI / 2; p.position.set(2.0, 0.35, 0); g.add(p);   // pruva
    for (const [x, h, kare] of [[0.9, 3.4, true], [0, 4.1, true], [-1.1, 2.6, false]]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 6), M('#6b4a30')); d.position.set(x, 0.45 + h / 2, 0); g.add(d);
      if (kare) for (const [y, en] of [[0.45 + h * 0.42, 1.1], [0.45 + h * 0.76, 0.75]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.06, en * 0.9), yel); s.scale.set(1, 1, 1); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, h * 0.26, en), yel); sp.position.set(x + 0.06, y, 0); g.add(sp); }
      else { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([x + 0.05, 0.9, 0, x - 0.9, 0.9, 0, x + 0.05, 0.45 + h * 0.95, 0], 3)); t.computeVertexNormals(); g.add(new THREE.Mesh(t, yel)); }
    }
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.4), M('#c0262b')); bay.position.set(0, 0.45 + 4.1 + 0.15, 0.2); g.add(bay);
    g.userData.ust = 0.45 + 4.1 + 0.26;   // direk tepesi (kemerin iç tepesi HI ≈ 5,45)
    return g;
  }
  function gorselKur() {
    if (kopru || isaret) return;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !I() || !I().P) return;
    yerKur();
    const aci = Math.atan2(-uz, ux);
    if (BURADA()) {
      kopru = kopruYap(); kopru.position.set(CX, 0, CZ); kopru.rotation.y = aci; sh.add(kopru);
      kilit = kilitYap(); kilitYer = dunya(0, 0, HD); kilit.rotation.y = aci; sh.add(kilit);
      iskele = iskeleYap(); kopru.add(iskele);
      isikTepe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd25e', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      isikTepe.position.set(kilitYer.x, HD + 8, kilitYer.z); isikTepe.visible = false; sh.add(isikTepe);
      ip = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), new THREE.LineBasicMaterial({ color: '#3a2c1c' }));
      ip.frustumCulled = false; ip.visible = false; sh.add(ip);
      gemi = gemiYap(); gemi.visible = false; sh.add(gemi);
      if (typeof KUTULAR !== 'undefined' && !kutuKoyuldu) { kutular(KUTULAR, false); kutuKoyuldu = true; }
      tasYerinde(false);
    } else {
      const m = dunya(E + 1.2, 0, 0);
      isaret = isaretYap(); isaret.position.set(m.x, Math.max(0.1, I().zemin(m.x, m.z).y), m.z); sh.add(isaret);
    }
  }
  let tasKutu = false;
  function tasYerinde(v) {   // kilit taşını yerine koy ya da dronun altına as
    if (!kilit) return;
    if (v) { kilit.position.set(kilitYer.x, kilitYer.y, kilitYer.z); if (!tasKutu && typeof KUTULAR !== 'undefined') { kutular(KUTULAR, true); tasKutu = true; } }
    else if (tasKutu && typeof KUTULAR !== 'undefined') { for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].yapi === 'leonardo' && Math.abs(KUTULAR[i].ust - HD - 0.02) < 1e-6 && Math.abs((KUTULAR[i].x0 + KUTULAR[i].x1) / 2 - kilitYer.x) < 1e-6) KUTULAR.splice(i, 1); tasKutu = false; }
  }

  /* ---------------- görev ---------------- */
  // adim: null | 'tas' (kilit taşını taşı ve yerine koy) | 'iskele' (iskele sökülüyor) | 'gemi' (kemerin altından geç) | 'bitti'
  let adim = null, bekle = 0, dusme = null, iskeleT = 0, gemiN = -36, oncekiN = null, sure = 0;
  L.sor = false;
  L.mesgul = () => !!adim && adim !== 'bitti';
  L._durum = () => ({ adim, bekle, gemiN, CX, CZ, ux, uz, yS, yN, tasKutu });
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function yakinIsaret(p) { const m = dunya(E + 1.2, 0, 0); return p && Math.hypot(p.x - m.x, p.z - m.z) < 4.5 && p.y < Math.max(yN, 1) + 12; }
  function yakinKopru(p) { if (!p) return false; const q = yerel(p); return Math.abs(q.s) < E + 3 && Math.abs(q.n) < 8 && p.y < HD + 12; }

  L.her = function (dt, p) {
    if (!kopru && !isaret && I() && I().P) gorselKur();
    if (isaret) isaret.userData.isik.material.opacity = 0.1 + 0.06 * Math.sin(performance.now() / 420);
    if (BURADA() && kopru) gorevAdim(dt, p);
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('leoKart'); if (!kart) return;
    const kartlar = kart.hidden && $('leoSonuc').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    let sor = false;
    if (bos && kartlar && yavas()) {
      if (!BURADA()) sor = yakinIsaret(p);
      else if (adim === null || adim === 'bitti') sor = yakinKopru(p);
    }
    if (sor !== L.sor) { L.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const s = $('leoSor'); if (!s) return;
    s.hidden = !v;
    if (v) $('leoSorYazi').textContent = !BURADA() ? 'Leonardo\'nun köprüsünü görmek ister misin?' : 'Kilit taşı görevine başla';
  }
  L.kartAc = function () { sorGoster(false); L.sor = false; $('leoKart').hidden = false; };
  L.kartKapat = function () { $('leoKart').hidden = true; };
  L.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'leonardo'); };
  // dronu köprünün kuzey (Azapkapı) ucuna, kemere bakarak koy
  L.ucaKoy = function (msg) {
    if (typeof dronuKoy !== 'function') return;
    yerKur();
    const q = dunya(E + (BURADA() ? 1.6 : 1.2), BURADA() ? 0 : -2.6, 0);
    const y = typeof zeminY === 'function' ? zeminY(q.x, q.z, (BURADA() ? yN : 3) + 20) : yN;
    dronuKoy(q.x, y + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, q.z, Math.atan2(ux, uz), msg || '');
  };
  L.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus' || !kopru) return;
    adim = 'tas'; bekle = 0; dusme = null; iskeleT = 0; gemiN = -36; oncekiN = null; sure = 0;
    tasYerinde(false); iskele.visible = true; iskele.userData.m.opacity = 1; gemi.visible = false;
    $('leoSonuc').hidden = true; $('leoKart').hidden = true; $('leoHud').hidden = false; sorGoster(false); L.sor = false;
    if (typeof bildir === 'function') bildir('Kilit taşı dronunda asılı. Kemerin tepesindeki boşluğa uç (altın ışık).', 3200);
  };
  L.dugmeA = function () {   // H / oyun kolu A
    if (!$('leoSonuc').hidden) { $('leoSonuc').hidden = true; return true; }
    if (!$('leoKart').hidden) { L.isinlan(); return true; }
    if (L.sor) { if (!BURADA()) L.kartAc(); else L.basla(); return true; }
    return false;
  };
  function tasAs(p) {   // taş dronun altında, iple asılı
    const y = p.y - 1.0;
    kilit.position.set(p.x, y, p.z);
    const a = ip.geometry.attributes.position; a.setXYZ(0, p.x, p.y - 0.1, p.z); a.setXYZ(1, p.x, y + 0.02, p.z); a.needsUpdate = true;
  }
  function gorevAdim(dt, p) {
    const hud = $('leoHudMetin');
    if (isikTepe) isikTepe.visible = adim === 'tas';
    if (isikTepe && isikTepe.visible) isikTepe.material.opacity = 0.12 + 0.06 * Math.sin(performance.now() / 300);
    ip.visible = adim === 'tas' && !dusme;
    if (adim === 'tas') {
      if (dusme) {   // taş boşluğa iniyor
        dusme.t += dt; const u = Math.min(1, dusme.t / 0.8), e = u * u;
        kilit.position.set(dusme.x + (kilitYer.x - dusme.x) * u, dusme.y + (kilitYer.y - dusme.y) * e, dusme.z + (kilitYer.z - dusme.z) * u);
        if (u >= 1) {
          dusme = null; tasYerinde(true); adim = 'iskele'; iskeleT = 0;
          if (typeof bildir === 'function') bildir('Kilit taşı yerinde! Kemer kapandı: artık taşlar birbirini sıkıştırıyor. İskele sökülüyor…', 3600);
        }
        hud.textContent = 'Kilit taşı iniyor…';
        return;
      }
      if (!p) return;
      tasAs(p);
      const q = yerel(p), ust = Math.abs(q.s) < 1.3 && Math.abs(q.n) < 1.6 && p.y > HD - 0.4 && p.y < HD + 3.2;
      bekle = ust && yavas() ? bekle + dt : Math.max(0, bekle - dt * 2);
      if (bekle >= 1.2) { dusme = { t: 0, x: kilit.position.x, y: kilit.position.y, z: kilit.position.z }; bekle = 0; return; }
      if (ust) hud.textContent = 'Boşluğun üstündesin: kıpırdamadan bekle… %' + Math.round(bekle / 1.2 * 100);
      else { const m = Math.round(Math.hypot(p.x - kilitYer.x, p.z - kilitYer.z) * 10), dy = Math.round((HD + 1 - p.y) * 10); hud.textContent = 'Kemerin tepesindeki boşluğa uç: ' + m + ' m' + (dy > 15 ? ', ' + dy + ' m yüksel' : ''); }
      return;
    }
    if (adim === 'iskele') {
      iskeleT += dt; const u = Math.min(1, iskeleT / 2.4);
      iskele.userData.m.opacity = 1 - u; iskele.visible = u < 1;
      hud.textContent = 'İskele sökülüyor: kemer kendi ağırlığıyla duruyor';
      if (u >= 1) { adim = 'gemi'; gemiN = -36; gemi.visible = true; oncekiN = null; if (typeof bildir === 'function') bildir('Haliç\'e bir yelkenli giriyor. Onunla birlikte kemerin altından geç!', 3400); }
      return;
    }
    if (adim === 'gemi' || adim === 'bitti') {
      gemiN += dt * 1.5;
      if (gemiN > 40) { gemiN = 40; gemi.visible = false; }
      const g = dunya(0, gemiN, 0); gemi.position.set(g.x, 0.02 + Math.sin(performance.now() / 700) * 0.03, g.z);
      gemi.rotation.y = Math.atan2(-nz, nx); gemi.rotation.x = Math.sin(performance.now() / 900) * 0.02;
    }
    if (adim === 'gemi' && p) {
      sure += dt;
      const q = yerel(p), alt = Math.abs(q.s) < S - 0.6 && p.y < yi(q.s) - 0.15;
      if (oncekiN !== null && alt && Math.sign(q.n) !== Math.sign(oncekiN) && Math.abs(q.n - oncekiN) < 2) { adim = 'bitti'; $('leoHud').hidden = true; sonucGoster(p); return; }
      oncekiN = alt ? q.n : (Math.abs(q.n) > 1.5 ? q.n : null);
      const d = Math.round(Math.hypot(p.x - CX, p.z - CZ) * 10);
      hud.textContent = alt ? 'Kemerin altındasın: geç!' : 'Kemerin altından geç (gemi geliyor) · ' + d + ' m';
    }
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Kaynaklar: Leonardo\'nun L defteri, y. 66r (Institut de France, Paris; leonardo-online, Max Planck Bilim Tarihi Enstitüsü); mektubun Türkçe tercümesi, Topkapı Sarayı Müzesi Arşivi E. 6184; K. Bast ve J. Ochsendorf, MIT (2019).';
  const NOT = 'Maket: köprünün boyu ve genişliği gerçek ölçekte, yüksekliği haritadaki tepeler gibi 1,5 kat abartılı. Köprünün tam yeri bilinmiyor; maketteki yer Haliç\'in dar bir yeri. Kilit taşı, iskele ve gemi bu oyunun parçası; Leonardo\'nun belgelerinde yok.';
  const v = (x, n = 0) => x.toFixed(n).replace('.', ',');
  function sonucGoster() {
    if (window.IHA) IHA.basari('zaman:leonardo', 'Leonardo köprüsü (1502)');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const m = (k) => v(k * KOL);
    $('leoSonMetin').innerHTML = `
<p>Kemer ayakta! Kilit taşı oturunca taşlar birbirini sıkıştırdı, iskele söküldü ve gemi direğini indirmeden altından geçti.</p>
<table class="leo-tablo"><thead><tr><th>Leonardo'nun ölçüsü</th><th>Kol</th><th>Metre</th></tr></thead><tbody>
<tr><td>Kemerin açıklığı</td><td>400</td><td>≈ ${m(400)}</td></tr>
<tr><td>Sudan yükseklik</td><td>70</td><td>≈ ${m(70)}</td></tr>
<tr><td>Uzunluk</td><td>600</td><td>≈ ${m(600)}</td></tr>
<tr><td>Genişlik</td><td>40</td><td>≈ ${m(40)}</td></tr></tbody></table>
<p class="leo-ara">Hesap: 1 Floransa kolu ≈ 0,58 m, öyleyse 400 × 0,58 ≈ ${m(400)} m. Kemerin biçimi bir parabole benzer: ortadan s metre uzakta kemerin yüksekliği yaklaşık y = ${m(70)} · (1 − (s / ${v(200 * KOL)})²).</p>
<p class="leo-benz"><b>Kemerin sırrı:</b> Her taş komşusunu yana ve aşağı iter; en üstteki kilit taşı hepsini sıkıştırır, yük kemer boyunca ayaklara iner. Ayaklar dışa doğru itildiği için Leonardo köprünün iki ucunu kırlangıç kuyruğu gibi açtı. Sallanan metroda ayaklarını açarak duran yolcu gibi.</p>
<details class="leo-detay"><summary>Sonra ne oldu?</summary>
<p>II. Bayezid öneriyi kabul etmedi; nedenini bilmiyoruz. Köprü hiç yapılmadı. Mektubun Türkçe tercümesi Topkapı Sarayı arşivinde kaldı ve 1952'de Franz Babinger onu Leonardo'nun defterindeki çizimle eşleştirdi.</p>
<p>2001'de Norveç'in Ås kasabasında ressam Vebjørn Sand, bu tasarımdan esinlenen 109 m'lik ahşap bir yaya köprüsü yaptırdı. 2019'da MIT'de Karly Bast ve John Ochsendorf, köprünün 1:500 ölçekli modelini 126 parça 3B baskı taştan harçsız kurdu; kilit taşı konunca model ayakta durdu.</p>
<p class="leo-not">${NOT}</p></details>`;
    $('leoSonKaynak').textContent = KAYNAK;
    $('leoSonuc').hidden = false;
  }
  L._sonuc = sonucGoster;

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#leoSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(28,20,10,.9);color:#fff;border-left:4px solid #d9a441;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#leoSor button,#leoKart button,#leoSonuc button{padding:9px 14px;background:#d9a441;color:#1f1505;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#leoKart button.ikinci,#leoSonuc button.ikinci{background:#2a2014;color:#fbf1dc;border:1px solid #5a4528}
#leoKart,#leoSonuc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#1d160d;color:#fbf1dc;border-left:4px solid #d9a441;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#leoKart h3,#leoSonuc h3{margin:0 0 6px;font-size:19px}
#leoKart p,#leoSonuc p{margin:0 0 9px}
.leo-benz{color:#f2d58e}
.leo-ara{color:#e9dcc0;font-size:13.5px}
.leo-not,.leo-kaynak{font-size:12.5px;opacity:.72}
.leo-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.leo-tablo td,.leo-tablo th{padding:3px 6px;text-align:right;border-bottom:1px solid #4a3a22}
.leo-tablo td:first-child,.leo-tablo th:first-child{text-align:left}
.leo-detay summary{cursor:pointer;color:#f2d58e;font-weight:700;margin:2px 0 8px}
.leo-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#leoHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 24px);background:rgba(28,20,10,.86);color:#fff;padding:8px 14px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:none;text-align:center}
@media (max-width:520px),(max-height:560px){#leoHud{font-size:12.5px;padding:6px 10px}#leoSor{font-size:13.5px}}
#leoSor[hidden],#leoKart[hidden],#leoSonuc[hidden],#leoHud[hidden]{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="leoSor" hidden role="dialog" aria-label="Leonardo"><span id="leoSorYazi">Leonardo'nun köprüsünü görmek ister misin?</span><button type="button" id="leoSorEvet">Evet (H)</button></div>`);
    yap(`<div id="leoKart" hidden role="dialog" aria-labelledby="leoKartBas">
<h3 id="leoKartBas">Leonardo'nun Haliç köprüsü (1502)</h3>
<p>1502 ya da 1503'te Leonardo da Vinci, Sultan II. Bayezid'e bir mektup yazdı ve Haliç'in üstüne, Galata ile İstanbul arasına tek kemerli bir taş köprü önerdi. Kemerin altından yelkenli bir gemi geçebilecekti; yapılsaydı zamanının en uzun tek açıklıklı köprüsü olacaktı. Sultan öneriyi kabul etmedi, köprü hiç yapılmadı.</p>
<p><b>Görevin:</b> 1502'ye git. Köprü Leonardo'nun çizimine göre kurulmuş, yalnız kemerin tepesindeki kilit taşı eksik. Taşı yerine koy, sonra Haliç'e giren gemiyle birlikte kemerin altından geç.</p>
<p class="leo-not">Bu bir "yapılsaydı" denemesi. ${KAYNAK}</p>
<div class="leo-dugmeler"><button type="button" id="leoIsin">1502'ye ışınlan</button><button type="button" class="ikinci" id="leoVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="leoHud" hidden><span id="leoHudMetin"></span></div>`);
    yap(`<div id="leoSonuc" hidden role="dialog" aria-labelledby="leoSonBas"><h3 id="leoSonBas">Leonardo'nun köprüsü</h3><div id="leoSonMetin"></div><p class="leo-kaynak" id="leoSonKaynak"></p><div class="leo-dugmeler"><button type="button" id="leoTekrar">Yeniden dene</button><button type="button" class="ikinci" id="leoDevam">Uçmaya devam</button><button type="button" class="ikinci" id="leoBugun">Bugüne dön</button></div></div>`);
    $('leoSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); L.dugmeA(); });
    $('leoIsin').addEventListener('click', () => L.isinlan());
    $('leoVazgec').addEventListener('click', () => L.kartKapat());
    $('leoTekrar').addEventListener('click', () => { $('leoSonuc').hidden = true; L.ucaKoy('Köprünün Azapkapı ucundasın.'); L.basla(); });
    $('leoDevam').addEventListener('click', () => { $('leoSonuc').hidden = true; });
    $('leoBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'azapkapi'); });
    if (window.OYKU) { OYKU.sar($('leoKart'), () => L.kartKapat(), 500); OYKU.sar($('leoSonuc'), () => { $('leoSonuc').hidden = true; }, 500); }   // telefonda kaydırılır, ✕ ile kapanır
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.LEONARDO = L;
})();
