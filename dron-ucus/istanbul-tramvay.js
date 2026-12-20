/* Maket İstanbul: T1 tramvayı (Kabataş – Pazartekke; haritanın batı kenarına kadar).
   Kullanıcı isteği (7 Ara 2026): "T1 tramvayını ekle." Güzergâh ve durak sırası OpenStreetMap'ten
   (© OpenStreetMap katkıcıları, ODbL 1.0); çift hat, duraklarda peron, sundurma ve tabela.
   Araçlar özgün tasarım (marka yok): beş modüllü, beyaz gövde, kırmızı şerit. Sağdan işler,
   duraklarda yavaşlar, bekler, uç duraklarda döner. Tramvayın tavanına inen dron onunla birlikte gider.
   Ölçek: araçlar trafikteki gibi ≈1:4 (gerçekte 33 m'lik tramvay burada 8,3 maket metresi). */
(function () {
  'use strict';
  const PI = Math.PI;
  const R = {};
  // OSM T1 güzergâhı, maket koordinatı [x, z] (Kabataş → batı)
  R.HAT = [[75.1,-210.3],[72.8,-207.2],[68.7,-201.7],[67.2,-199.9],[63.2,-194.8],[60.9,-191.8],[57.8,-188.4],[51.3,-181.8],[49.3,-179.4],[48.7,-178.5],[47.9,-177.4],[45.8,-174.5],[43.1,-170.2],[42.6,-169.3],[41.6,-167.5],[40.2,-164.4],[39.1,-162.0],[37.9,-159.3],[37.0,-157.6],[35.8,-155.6],[34.9,-154.4],[33.4,-152.5],[31.7,-150.8],[29.7,-149.1],[28.3,-148.1],[26.8,-147.1],[25.3,-146.3],[22.2,-144.9],[4.8,-138.1],[3.0,-137.3],[2.1,-137.0],[-14.6,-130.2],[-15.8,-129.7],[-24.9,-125.6],[-27.5,-124.3],[-28.7,-123.6],[-31.3,-122.1],[-35.7,-119.3],[-36.7,-118.6],[-47.8,-111.5],[-55.4,-104.6],[-63.9,-96.4],[-72.3,-87.5],[-73.4,-86.1],[-74.1,-85.0],[-74.5,-84.0],[-74.9,-82.6],[-75.6,-76.2],[-76.2,-74.3],[-76.9,-72.8],[-77.7,-71.3],[-80.0,-67.4],[-101.8,-27.5],[-102.5,-25.3],[-102.6,-24.1],[-102.3,-22.9],[-101.9,-21.9],[-101.4,-21.2],[-100.6,-20.4],[-99.4,-19.7],[-98.0,-19.2],[-96.4,-19.0],[-90.6,-18.3],[-86.7,-17.9],[-84.5,-17.6],[-83.3,-17.4],[-82.2,-17.1],[-81.0,-16.7],[-65.0,-7.6],[-64.0,-6.5],[-63.5,-5.2],[-63.6,-3.8],[-65.2,-0.4],[-66.7,3.0],[-68.6,7.1],[-69.8,9.5],[-70.0,10.4],[-69.6,11.8],[-69.0,12.6],[-68.0,13.6],[-62.0,17.4],[-56.2,25.6],[-52.0,31.3],[-46.8,36.4],[-46.4,37.7],[-47.0,40.4],[-47.7,43.6],[-49.7,52.4],[-49.9,53.4],[-49.7,54.3],[-49.2,55.0],[-45.4,58.2],[-44.7,58.9],[-44.6,61.1],[-44.8,61.9],[-44.8,63.0],[-46.2,80.7],[-46.6,82.1],[-46.9,83.0],[-47.2,83.7],[-47.6,84.5],[-48.0,85.3],[-49.0,86.6],[-50.2,87.5],[-51.7,87.9],[-52.5,88.1],[-53.4,88.1],[-54.6,88.0],[-63.8,86.4],[-66.0,86.0],[-67.9,85.8],[-71.3,85.3],[-74.4,84.9],[-80.8,84.3],[-84.7,83.9],[-88.6,83.5],[-97.4,82.5],[-104.2,81.8],[-108.0,81.4],[-111.3,81.1],[-122.5,79.9],[-126.5,79.5],[-131.8,78.0],[-133.9,77.4],[-138.7,76.7],[-140.9,75.9],[-141.9,75.5],[-145.8,74.5],[-148.5,73.9],[-152.3,73.4],[-154.8,72.7],[-159.3,71.9],[-171.9,70.7],[-174.2,70.4],[-176.5,69.9],[-178.9,69.4],[-181.5,69.0],[-184.5,68.7],[-189.3,68.6],[-199.3,68.7],[-204.0,68.7],[-206.7,68.6],[-211.0,68.5],[-214.1,68.6],[-223.2,68.9],[-224.6,68.9],[-238.9,68.8],[-240.0,68.8],[-246.2,68.5],[-253.0,68.7],[-255.4,68.7],[-257.9,68.7],[-260.1,68.8],[-261.2,68.9],[-266.4,69.1],[-271.6,68.7],[-283.2,67.6],[-288.1,67.4],[-293.6,67.1],[-296.4,66.9],[-301.8,66.4],[-307.1,65.2],[-310.1,64.4],[-313.7,63.3],[-320.1,61.3],[-322.4,60.3],[-323.4,60.0],[-324.4,59.7],[-325.8,59.2],[-340.0,54.0],[-343.5,52.8],[-359.7,47.2],[-361.4,46.5],[-362.8,45.7],[-365.5,44.1],[-369.4,41.8],[-371.0,41.1],[-373.0,40.2],[-380.8,36.3],[-381.9,35.5],[-384.7,33.3],[-389.6,29.1],[-400.4,21.9],[-422.3,7.8],[-425.6,5.8],[-428.5,4.0],[-429.2,3.5],[-444.3,-6.2],[-445.4,-6.9],[-446.3,-7.4],[-472.1,-23.8],[-472.9,-24.3],[-474.6,-25.4],[-477.2,-27.1]];
  const DURAK = [['Kabataş', 3.8], ['Fındıklı', 46.3], ['Tophane', 143.5], ['Karaköy', 214.8], ['Eminönü', 283.0], ['Sirkeci', 327.5], ['Gülhane', 370.5],
    ['Sultanahmet', 442.9], ['Çemberlitaş', 479.8], ['Beyazıt – Kapalıçarşı', 518.4], ['Aksaray', 626.1], ['Yusufpaşa', 687.4], ['Haseki', 718.9],
    ['Fındıkzade', 742.7], ['Çapa – Şehremini', 814.1], ['Pazartekke', 873.0]];
  const ARA = 0.42;              // hat ekseninden her yolun uzaklığı (iki yol arası ≈3,4 m × 1:4)
  const RAY = 0.11;              // ray açıklığının yarısı
  const MOD = 1.62, BOS = 0.06, NMOD = 5, GEN = 0.62, YUK = 0.82;
  const VMAX = 4.2, IVME = 1.1, BEKLE = 6, UC_BEKLE = 10;
  let I = null, kum = [], P = [], N = 0, L = 0;
  const TRAM = [];

  // eksen üzerinde s uzunluğundaki nokta ve teğet
  function nokta(s, o, cik) {
    s = Math.max(0, Math.min(L, s));
    let lo = 0, hi = N - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (kum[m] <= s) lo = m; else hi = m; }
    const a = P[lo], b = P[hi], u = (s - kum[lo]) / ((kum[hi] - kum[lo]) || 1);
    const tx = (b[0] - a[0]) / ((kum[hi] - kum[lo]) || 1), tz = (b[1] - a[1]) / ((kum[hi] - kum[lo]) || 1);
    cik[0] = a[0] + (b[0] - a[0]) * u - tz * o; cik[1] = a[2] + (b[2] - a[2]) * u; cik[2] = a[1] + (b[1] - a[1]) * u + tx * o;
    return cik;
  }

  function renkli(parcalar, geo, renk) {
    const g = geo.toNonIndexed(), c = new THREE.Color(renk), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parcalar.push(g);
  }
  function birlestir(parcalar) {
    let n = 0; parcalar.forEach((p) => (n += p.attributes.position.count));
    const pz = new Float32Array(n * 3), no = new Float32Array(n * 3), co = new Float32Array(n * 3); let o = 0;
    for (const p of parcalar) { pz.set(p.attributes.position.array, o * 3); no.set(p.attributes.normal.array, o * 3); co.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3));
    return g;
  }
  const kutu = (ps, w, h, d, x, y, z, renk) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y + h / 2, z); renkli(ps, b, renk); };
  // bir modül: yerel +x ileri. alt etek koyu, beyaz gövde, kırmızı bel şeridi, koyu pencere bandı, tavanda cihaz kutusu
  function modulGeo() {
    const ps = [], W = GEN, H = YUK;
    kutu(ps, MOD * 0.98, 0.1, W * 0.9, 0, 0.02, 0, '#2a2a2a');
    kutu(ps, MOD, H * 0.36, W, 0, 0.1, 0, '#f3f3f0');
    kutu(ps, MOD * 1.001, 0.07, W * 1.004, 0, 0.1 + H * 0.24, 0, '#c8202a');
    kutu(ps, MOD * 0.94, H * 0.36, W * 1.006, 0, 0.1 + H * 0.36, 0, '#26303a');
    for (let k = -2; k <= 2; k++) kutu(ps, 0.035, H * 0.36, W * 1.01, k * MOD * 0.21, 0.1 + H * 0.36, 0, '#f3f3f0');
    kutu(ps, MOD, H * 0.18, W, 0, 0.1 + H * 0.72, 0, '#f3f3f0');
    kutu(ps, MOD * 0.5, 0.08, W * 0.6, 0, 0.1 + H * 0.9, 0, '#9aa0a6');
    // kapılar (iki yanda)
    for (const sz of [-1, 1]) kutu(ps, 0.28, H * 0.66, 0.012, MOD * 0.22, 0.12, sz * W * 0.503, '#5d6670');
    return birlestir(ps);
  }
  // burun: öne doğru eğik cam, farlar (yerel +x ileri)
  function burunGeo() {
    const ps = [], W = GEN, H = YUK;
    const b = new THREE.BoxGeometry(0.34, H * 0.9, W * 0.96);
    const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { p.setZ(i, p.getZ(i) * 0.86); if (p.getY(i) > 0) p.setX(i, p.getX(i) - 0.1); }
    b.computeVertexNormals(); b.translate(0.17, 0.1 + H * 0.45, 0); renkli(ps, b, '#f3f3f0');
    const c = new THREE.BoxGeometry(0.2, H * 0.34, W * 0.8); c.translate(0.2, 0.1 + H * 0.56, 0); renkli(ps, c, '#1d252d');
    const s = new THREE.BoxGeometry(0.33, 0.07, W * 0.84); s.translate(0.17, 0.1 + H * 0.24, 0); renkli(ps, s, '#c8202a');
    for (const sz of [-1, 1]) { const f = new THREE.BoxGeometry(0.04, 0.06, 0.1); f.translate(0.33, 0.1 + H * 0.16, sz * W * 0.3); renkli(ps, f, '#fff3c8'); }
    return birlestir(ps);
  }
  function tabelaDoku(ad) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#0f3d6e'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#c8202a'; x.fillRect(0, 0, 44, 64);
    x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.textBaseline = 'middle'; x.fillText('T1', 6, 33);
    let f = 30; x.font = 'bold ' + f + 'px sans-serif'; while (x.measureText(ad).width > 200 && f > 12) { f -= 2; x.font = 'bold ' + f + 'px sans-serif'; }
    x.fillText(ad, 52, 33);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  R.kur = function (I_, sahne, KUTULAR) {
    I = I_;
    // eksen: 1 m'de bir örnek, yükseklik: kara → zemin, deniz → Galata Köprüsü tablası
    const ham = R.HAT; P = [];
    for (let i = 0; i + 1 < ham.length; i++) {
      const a = ham[i], b = ham[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 1.0));
      for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 0]);
    }
    P.push([ham[ham.length - 1][0], ham[ham.length - 1][1], 0]);
    N = P.length;
    // köprü üstünde tablanın kendi yüksekliği (istanbul-halic.js): rampalar dahil, ray tablanın üstünde kalır
    for (const q of P) { const z = I.zemin(q[0], q[1]), kb = I.kopruYuzey ? I.kopruYuzey(q[0], q[1]) : null; q[2] = kb != null ? kb + 0.02 : z.su ? 1.65 : z.y; q.su = z.su || kb != null; }
    // köprü başlarında rampa: kıyıya yakın kara noktaları tablaya yumuşakça bağlanır
    for (let it = 0; it < 3; it++) for (let i = 1; i < N - 1; i++) if (!P[i].su) P[i][2] = Math.max(P[i][2], (P[i - 1][2] + P[i + 1][2]) / 2 - 0.02);
    const Y = P.map((q) => q[2]);
    for (let i = 2; i < N - 2; i++) P[i][2] = (Y[i - 2] + Y[i - 1] + Y[i] + Y[i + 1] + Y[i + 2]) / 5;
    kum = [0]; for (let i = 1; i < N; i++) kum.push(kum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    L = kum[N - 1];

    // yol yatağı (taş) ve raylar: eksene paralel şeritler
    const serit = (o, gen, dy, renk) => {
      const pos = [], idx = [], c = [0, 0, 0], d = [0, 0, 0];
      for (let i = 0; i < N; i++) {
        const s = kum[i]; nokta(s, o - gen / 2, c); nokta(s, o + gen / 2, d);
        pos.push(c[0], c[1] + dy, c[2], d[0], d[1] + dy, d[2]);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: renk, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.receiveShadow = true; sahne.add(m); return m;
    };
    serit(0, ARA * 2 + 0.62, 0.035, '#8b8579');                  // iki yolun taş yatağı
    for (const o of [-ARA, ARA]) { serit(o, 0.34, 0.045, '#6f6a62'); for (const r of [-RAY, RAY]) serit(o + r, 0.03, 0.06, '#c9ccd0'); }
    // orta direkler ve katener teli (her 9 m'de bir)
    { const ps = [], c = [0, 0, 0], d = [0, 0, 0];
      for (let s = 4; s < L - 2; s += 9) {
        nokta(s, 0, c); kutu(ps, 0.05, 1.45, 0.05, c[0], c[1], c[2], '#55595e');
        const ileri = nokta(s + 1, 0, [0, 0, 0]), yaw = Math.atan2(-(ileri[2] - c[2]), ileri[0] - c[0]);
        const k = new THREE.BoxGeometry(0.03, 0.03, ARA * 2 + 0.2); k.rotateY(yaw); k.translate(c[0], c[1] + 1.4, c[2]); renkli(ps, k, '#55595e');
      }
      for (const o of [-ARA, ARA]) for (let s = 0; s < L - 1; s += 3) { nokta(s, o, c); nokta(Math.min(L, s + 3), o, d); const dx = d[0] - c[0], dy = d[1] - c[1], dz = d[2] - c[2], u = Math.hypot(dx, dy, dz); if (u < 0.01) continue; const t = new THREE.BoxGeometry(u, 0.012, 0.012); t.rotateZ(Math.atan2(dy, Math.hypot(dx, dz))); t.rotateY(Math.atan2(-dz, dx)); t.translate((c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 1.28, (c[2] + d[2]) / 2); renkli(ps, t, '#33363a'); }
      const m = new THREE.Mesh(birlestir(ps), new THREE.MeshLambertMaterial({ vertexColors: true })); sahne.add(m);
    }
    // duraklar: iki yanda peron, sundurma, tabela
    R.DURAK = [];
    const pm = [], c = [0, 0, 0];
    const tabelalar = [];
    for (const [ad, s0] of DURAK) {
      const s = Math.max(5, Math.min(L - 5, s0));
      const a = nokta(s - 4.5, 0, [0, 0, 0]), b = nokta(s + 4.5, 0, [0, 0, 0]);
      const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), PL = Math.hypot(b[0] - a[0], b[2] - a[2]);
      nokta(s, 0, c);
      for (const sg of [-1, 1]) {
        const ox = -Math.sin(yaw) * 0, nx = Math.sin(yaw), nz = Math.cos(yaw);   // sağ normal: (sin yaw, cos yaw)
        const o = sg * (ARA + 0.62);
        const px = c[0] + nx * o + ox, pz = c[2] + nz * o, py = c[1];
        const g1 = new THREE.BoxGeometry(PL, 0.13, 0.44); g1.rotateY(yaw); g1.translate(px, py + 0.065, pz); renkli(pm, g1, '#bdb7aa');
        const g2 = new THREE.BoxGeometry(PL, 0.012, 0.05); g2.rotateY(yaw); g2.translate(px - nx * sg * 0.19, py + 0.135, pz - nz * sg * 0.19); renkli(pm, g2, '#e8c22a');
        // sundurma: ortada 3,5 m'lik cam çatı, iki direk
        for (const t of [-1.4, 1.4]) { const d = new THREE.BoxGeometry(0.04, 0.85, 0.04); d.translate(px + Math.cos(yaw) * t + nx * sg * 0.15, py + 0.13 + 0.425, pz - Math.sin(yaw) * t + nz * sg * 0.15); renkli(pm, d, '#4a4f55'); }
        const r = new THREE.BoxGeometry(3.6, 0.04, 0.5); r.rotateY(yaw); r.translate(px + nx * sg * 0.05, py + 0.99, pz + nz * sg * 0.05); renkli(pm, r, '#7fa6b8');
        const kp = new THREE.BoxGeometry(1.2, 0.5, 0.03); kp.rotateY(yaw); kp.translate(px + nx * sg * 0.2, py + 0.4, pz + nz * sg * 0.2); renkli(pm, kp, '#a9c4cf');
        // çarpışma: peron (iniş yüzeyi) ve sundurma çatısı
        I.donukKutu(KUTULAR, px, pz, PL, 0.44, yaw, py - 0.2, py + 0.13, 'peron');
        I.donukKutu(KUTULAR, px + nx * sg * 0.05, pz + nz * sg * 0.05, 3.6, 0.5, yaw, py + 0.95, py + 1.01, 'durak');
        tabelalar.push([ad, px + nx * sg * 0.05, py + 1.12, pz + nz * sg * 0.05, yaw]);
      }
      R.DURAK.push({ ad, s, x: c[0], z: c[2], y: c[1] });
    }
    sahne.add(new THREE.Mesh(birlestir(pm), new THREE.MeshLambertMaterial({ vertexColors: true })));
    const tGeo = new THREE.PlaneGeometry(1.4, 0.35);
    for (const [ad, x, y, z, yaw] of tabelalar) {
      const mat = new THREE.MeshBasicMaterial({ map: tabelaDoku(ad) });
      for (const ek of [0, PI]) { const m = new THREE.Mesh(tGeo, mat); m.position.set(x, y, z); m.rotation.y = yaw + ek; sahne.add(m); }
    }
    // tramvaylar: hat boyunca eşit aralıklı; yarısı batıya (yön +1), yarısı doğuya (yön −1)
    const SAYI = 12, boy = NMOD * MOD + (NMOD - 1) * BOS;
    for (let k = 0; k < SAYI; k++) {
      const yon = k % 2 ? -1 : 1, s = ((k + 0.5) / SAYI) * (L - 20) + 10;
      TRAM.push({ s, yon, v: VMAX * 0.6, bekle: 0, sonDurak: -1, x: 0, y: 0, z: 0, yaw: 0, boy });
    }
    const n = TRAM.length * NMOD;
    R.modul = new THREE.InstancedMesh(modulGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }), n);
    R.burun = new THREE.InstancedMesh(burunGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15 }), TRAM.length * 2);
    R.modul.frustumCulled = false; R.burun.frustumCulled = false;
    R.modul.castShadow = true;
    sahne.add(R.modul, R.burun);
    // keşif kartı: Sultanahmet durağı
    const st = R.DURAK.find((d) => d.ad === 'Sultanahmet');
    if (st && I.YER && I.KARTLAR && !I.KARTLAR.some((k) => k.id === 'tramvay')) {
      I.YER.tramvay = { x: st.x, z: st.z, yuk: st.y + 3 };
      I.KARTLAR.push({ id: 'tramvay', ad: 'T1 Tramvayı', yil: '1871 · 1992', r: 18,
        metin: 'İstanbul\'da ilk tramvayı 1871\'de atlar çekti; elektrikli tramvay 1914\'te geldi, 1960\'larda raylar söküldü. Bugünkü T1 hattı 1992\'de açıldı: Kabataş\'tan Galata Köprüsü\'nü geçip Sultanahmet ve Beyazıt\'tan Bağcılar\'a gider. Tavanına inersen seni de götürür.',
        benzetme: 'Tramvay rayları şehrin içinden geçen bir fermuar gibi: iki yakayı, köprünün üstünden birbirine diker.',
        soru: 'İstanbul\'daki ilk tramvayları ne çekiyordu?', siklar: ['Atlar', 'Buhar makinesi', 'Elektrik'], dogru: 0 });
    }
    R.uzunluk = L;
  };

  const _o = new THREE.Object3D(), _a = [0, 0, 0], _b = [0, 0, 0];
  function yerlestir(t, k) {
    // ön modülün başı t.s'de (yöne göre); modüller geriye dizilir; yol sağda
    const o = t.yon > 0 ? ARA : -ARA;
    for (let m = 0; m < NMOD; m++) {
      const bas = t.s - t.yon * m * (MOD + BOS), son = bas - t.yon * MOD;
      nokta(bas, o, _a); nokta(son, o, _b);
      const cx = (_a[0] + _b[0]) / 2, cy = (_a[1] + _b[1]) / 2, cz = (_a[2] + _b[2]) / 2, yaw = Math.atan2(-(_a[2] - _b[2]), _a[0] - _b[0]);
      (t.mod || (t.mod = []))[m] = { x: cx, y: cy, z: cz, yaw };   // içine girilen tramvay (istanbul-tasit.js) modülleri buradan izler
      const sc = t.acik ? 0 : 1;   // içine girilen tramvayın yerine ayrıntılı, içi açık modeli çizilir
      _o.position.set(cx, cy, cz); _o.rotation.set(0, yaw, 0); _o.scale.set(sc, sc, sc); _o.updateMatrix();
      R.modul.setMatrixAt(k * NMOD + m, _o.matrix);
      if (m === 0) { t.x = cx; t.y = cy; t.z = cz; t.yaw = yaw; t.ax = _a[0]; t.az = _a[2]; _o.position.set(_a[0], _a[1], _a[2]); _o.updateMatrix(); R.burun.setMatrixAt(k * 2, _o.matrix); }
      if (m === NMOD - 1) { t.bx = _b[0]; t.bz = _b[2]; _o.position.set(_b[0], _b[1], _b[2]); _o.rotation.set(0, yaw + PI, 0); _o.updateMatrix(); R.burun.setMatrixAt(k * 2 + 1, _o.matrix); }
    }
  }
  // tramvayın gövdesi boyunca örnekler (çarpışma ve taşıma için)
  function ornekler(t, cb) {
    const o = t.yon > 0 ? ARA : -ARA;
    for (let m = 0; m < NMOD; m++) {
      const bas = t.s - t.yon * m * (MOD + BOS), son = bas - t.yon * MOD;
      nokta(bas, o, _a); nokta(son, o, _b);
      cb((_a[0] + _b[0]) / 2, (_a[1] + _b[1]) / 2, (_a[2] + _b[2]) / 2, Math.atan2(-(_a[2] - _b[2]), _a[0] - _b[0]));
    }
  }
  let kurulu = false;
  R.adim = function (dt, p, KUTULAR) {
    if (!R.modul) return;
    dt = Math.min(dt, 0.1);
    const once = TRAM.map((t) => { const l = []; ornekler(t, (x, y, z, yaw) => l.push([x, y, z, yaw])); return l; });
    TRAM.forEach((t, k) => {
      if (t.bekle > 0) { t.bekle -= dt; if (t.bekle <= 0 && t.donecek) { t.donecek = false; t.yon = -t.yon; t.s = t.yon > 0 ? Math.min(L - 1, R.DURAK[0].s + t.boy) : Math.max(1, R.DURAK[R.DURAK.length - 1].s - t.boy); } }
      else {
        // sıradaki durak (yöne göre)
        let hedef = null;
        for (const d of R.DURAK) { const ileri = (d.s - t.s) * t.yon; if (ileri > 0.05 && (!hedef || ileri < hedef.ileri)) hedef = { d, ileri }; }
        const uc = t.yon > 0 ? L - 2 - t.s : t.s - 2;   // hat sonu
        const kalan = Math.min(hedef ? hedef.ileri : 1e9, uc);
        // öndeki tramvaya yaklaşma
        let on = 1e9;
        for (const u of TRAM) if (u !== t && u.yon === t.yon) { const ara = (u.s - t.s) * t.yon - u.boy - 1.5; if (ara > -u.boy && ara < on) on = ara; }
        const vh = Math.min(VMAX, Math.sqrt(2 * IVME * Math.max(0, kalan)) + 0.25, Math.max(0, Math.sqrt(2 * IVME * Math.max(0, on))));
        t.v += Math.max(-IVME * 2 * dt, Math.min(IVME * dt, vh - t.v));
        t.v = Math.max(0, t.v);
        t.s += t.yon * t.v * dt;
        if (kalan - t.v * dt <= 0.06) {
          const sonDurak = hedef && (hedef.d === R.DURAK[0] || hedef.d === R.DURAK[R.DURAK.length - 1]);
          if (hedef && hedef.ileri <= uc && !sonDurak) { t.s = hedef.d.s; t.v = 0; t.bekle = BEKLE + Math.random() * 3; }
          else if (sonDurak) { t.s = hedef.d.s; t.v = 0; t.bekle = UC_BEKLE; t.donecek = true; }
          else { t.v = 0; t.bekle = UC_BEKLE; t.donecek = true; }
        }
      }
      t.s = t.yon > 0 ? Math.max(t.boy + 0.5, Math.min(L - 0.5, t.s)) : Math.max(0.5, Math.min(L - t.boy - 0.5, t.s));
      yerlestir(t, k);
    });
    R.modul.instanceMatrix.needsUpdate = true; R.burun.instanceMatrix.needsUpdate = true;
    kurulu = true;
    // çarpışma: dronun yakınındaki tramvaylar (tavanına inilebilir)
    for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].tramvay) KUTULAR.splice(i, 1);
    if (!p) return;
    TRAM.forEach((t, k) => {
      if (t.acik || Math.abs(t.x - p.x) > 14 || Math.abs(t.z - p.z) > 14 || Math.abs(t.y - p.y) > 6) return;
      ornekler(t, (x, y, z, yaw) => {
        const bas = KUTULAR.length;
        I.donukKutu(KUTULAR, x, z, MOD, GEN, yaw, y + 0.02, y + 0.1 + YUK * 0.9, 'tramvay');
        for (let j = bas; j < KUTULAR.length; j++) { KUTULAR[j].tramvay = true; KUTULAR[j].arac = false; }
      });
    });
    // tavandaki dron tramvayla birlikte gider
    R.uzerinde = null;
    if (typeof uc !== 'undefined' && uc && uc.yerde && !uc.dustu) {
      TRAM.forEach((t, k) => {
        if (R.uzerinde || t.acik) return;
        const l0 = once[k]; let m = 0;
        ornekler(t, (x, y, z, yaw) => {
          if (R.uzerinde) { m++; return; }
          const [ox, oy, oz, oyaw] = l0[m]; m++;
          const c = Math.cos(oyaw), s = Math.sin(oyaw), dx = p.x - ox, dz = p.z - oz;
          const lx = dx * c - dz * s, lz = dx * s + dz * c;
          if (Math.abs(lx) < MOD * 0.5 && Math.abs(lz) < GEN * 0.5 && p.y > oy + YUK * 0.6 && p.y < oy + YUK + 0.6) {
            const c2 = Math.cos(yaw), s2 = Math.sin(yaw);
            p.x = x + lx * c2 + lz * s2; p.z = z - lx * s2 + lz * c2; p.y += y - oy; uc.yaw += yaw - oyaw;
            if (uc._son) uc._son.copy(p);
            R.uzerinde = t;
          }
        });
      });
    }
  };
  R.TRAM = TRAM;
  Object.assign(R, { MOD, BOS, NMOD, GEN, YUK, burunGeo });
  // sıradaki durak (durakta duruyorsa o durak)
  R.sonrakiDurak = function (t) {
    let en = null;
    for (const d of R.DURAK || []) { const ileri = (d.s - t.s) * t.yon; if (ileri > -0.2 && (!en || ileri < en.ileri)) en = { d, ileri }; }
    return en ? en.d : null;
  };
  R.kapiAcik = (t) => t.bekle > 0 && t.v < 0.01;
  window.IST_TRAMVAY = R;
})();
