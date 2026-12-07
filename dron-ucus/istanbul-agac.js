/* Maket İstanbul ağaçları (IST_AGAC): türlere göre çınar, ıhlamur/kestane, fıstık çamı, sedir, selvi, karaçam, erguvan.
   Ağaçlar 128 m'lik parçalara bölünmüş InstancedMesh'lerle çizilir; uzak parçalar gizlenir (tablette daha yakından).
   Mevsim: sonbaharda çınarların bir kısmı sararır, nisanda Boğaz korularında erguvanlar pembe açar.
   Ölçü: s = 1 iken ağaç yaklaşık 5 birim boyunda; çarpışma ana betikteki koni (1,4s → 5s, taban yarıçapı 1,3s) ile uyumlu. */
(function () {
  const A = {};
  const T = { cinar: 0, ihlamur: 1, fistik: 2, sedir: 3, selvi: 4, karacam: 5, erguvan: 6 };
  A.T = T;
  const PARCA = 128;
  const PARCALAR = [];
  let tohum = 4242; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;

  // türlerin biçimi: taç geometrisi + gövde ölçüleri (s = 1 için)
  function bicimler() {
    const ico1 = new THREE.IcosahedronGeometry(1, 1), ico0 = new THREE.IcosahedronGeometry(1, 0);
    const koni = new THREE.ConeGeometry(1, 1, 7, 1); koni.translate(0, 0.5, 0);
    const sedir = (() => {   // katmanlı sedir: üç koni üst üste
      const g = [];
      for (const [r, y, h] of [[1.0, 0, 0.5], [0.78, 0.3, 0.45], [0.52, 0.58, 0.42]]) { const k = new THREE.ConeGeometry(r, h, 8, 1); k.translate(0, y + h / 2, 0); g.push(k); }
      return birlestir(g);
    })();
    const fistik = (() => {   // fıstık çamı: yassı, birkaç topaklı şemsiye taç
      const g = [];
      for (const [x, z, r] of [[0, 0, 1], [0.55, 0.2, 0.62], [-0.5, 0.3, 0.6], [0.1, -0.55, 0.6]]) { const k = new THREE.IcosahedronGeometry(r, 1); k.scale(1, 0.42, 1); k.translate(x, 0, z); g.push(k); }
      return birlestir(g);
    })();
    const cinar = (() => {   // çınar: geniş, topaklı taç
      const g = [];
      for (const [x, y, z, r] of [[0, 0, 0, 1], [0.6, 0.15, 0.25, 0.7], [-0.55, 0.1, 0.3, 0.72], [0.05, 0.2, -0.6, 0.7], [0, 0.55, 0, 0.62]]) { const k = new THREE.IcosahedronGeometry(r, 1); k.translate(x, y, z); g.push(k); }
      return birlestir(g);
    })();
    return {
      [T.cinar]:   { tac: cinar,  tacPoz: 2.9, tacOl: [1.25, 1.05, 1.25], govH: 2.2, govR: 0.17, gov: '#a89c86' },
      [T.ihlamur]: { tac: ico1,   tacPoz: 2.9, tacOl: [1.15, 1.45, 1.15], govH: 1.8, govR: 0.13, gov: '#5d4330' },
      [T.fistik]:  { tac: fistik, tacPoz: 3.9, tacOl: [1.45, 1.0, 1.45], govH: 3.8, govR: 0.11, gov: '#6b4a32' },
      [T.sedir]:   { tac: sedir,  tacPoz: 0.8, tacOl: [1.25, 4.2, 1.25], govH: 1.0, govR: 0.12, gov: '#4e3a2b' },
      [T.selvi]:   { tac: ico0,   tacPoz: 3.0, tacOl: [0.42, 2.2, 0.42], govH: 1.0, govR: 0.08, gov: '#4e3a2b' },
      [T.karacam]: { tac: koni,   tacPoz: 1.4, tacOl: [1.0, 3.6, 1.0], govH: 1.6, govR: 0.1, gov: '#4e3a2b' },
      [T.erguvan]: { tac: ico1,   tacPoz: 2.3, tacOl: [1.1, 0.9, 1.1], govH: 1.6, govR: 0.1, gov: '#4a3628' },
    };
  }
  function birlestir(gs) {
    gs = gs.map((g) => g.index ? g.toNonIndexed() : g);
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const g of gs) { pos.set(g.attributes.position.array, o * 3); g.computeVertexNormals(); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, o * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, o * 3), 3));
    return g;
  }

  // mevsime göre renk
  function renk(tur, c, ay, bogaz) {
    const h = (a, b, l1, l2, s = 0.42) => c.setHSL(a + rnd() * (b - a), s, l1 + rnd() * (l2 - l1));
    switch (tur) {
      case T.cinar:
        if ((ay >= 9 && ay <= 11 && rnd() < (ay === 10 ? 0.35 : 0.18)) || ((ay === 0 || ay === 1) && rnd() < 0.12)) return h(0.09, 0.14, 0.36, 0.46, 0.55);   // sarı-kahve yapraklar
        return h(0.22, 0.28, 0.3, 0.38, 0.45);
      case T.ihlamur:
        if (ay >= 9 && ay <= 10 && rnd() < 0.2) return h(0.1, 0.15, 0.38, 0.46, 0.55);
        return h(0.23, 0.3, 0.26, 0.34);
      case T.fistik: return h(0.26, 0.31, 0.2, 0.26, 0.35);
      case T.sedir: return h(0.38, 0.45, 0.2, 0.26, 0.25);
      case T.selvi: return h(0.3, 0.36, 0.14, 0.19, 0.35);
      case T.karacam: return h(0.3, 0.36, 0.17, 0.23, 0.35);
      case T.erguvan:
        if (ay === 3 || (ay === 4 && rnd() < 0.5)) return h(0.86, 0.9, 0.55, 0.62, 0.55);   // nisan: erguvan pembesi
        return h(0.24, 0.3, 0.28, 0.35);
    }
    return h(0.25, 0.3, 0.28, 0.34);
  }

  /* liste: [{ x, z, y, s, tur, bogaz }] → sahneye ekle, çarpışma için AGACLAR'a it */
  A.kur = function (I, sahne, liste, AGACLAR, tam) {
    const B = bicimler(), ay = new Date().getMonth();
    const kova = new Map();
    for (const a of liste) {
      const k = Math.floor(a.x / PARCA) * 100003 + Math.floor(a.z / PARCA);
      let b = kova.get(k); if (!b) kova.set(k, b = { x: (Math.floor(a.x / PARCA) + 0.5) * PARCA, z: (Math.floor(a.z / PARCA) + 0.5) * PARCA, t: {} });
      (b.t[a.tur] = b.t[a.tur] || []).push(a);
    }
    const tacM = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.92 });
    const govM = {}; for (const t in B) govM[t] = new THREE.MeshStandardMaterial({ color: B[t].gov, roughness: 1 });
    const govG = new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true); govG.translate(0, 0.5, 0);
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (const b of kova.values()) {
      const grup = new THREE.Group();
      for (const t in b.t) {
        const L = b.t[t], f = B[t], n = L.length;
        const tac = new THREE.InstancedMesh(f.tac, tacM, n), gov = new THREE.InstancedMesh(govG, govM[t], n);
        L.forEach((a, i) => {
          const s = a.s, don = rnd() * 6.283, egim = t == T.fistik ? (rnd() - 0.5) * 0.18 : 0;
          o.rotation.set(egim, don, 0);
          o.position.set(a.x, a.y - 0.05, a.z); o.scale.set(f.govR * s * 2, f.govH * s + 0.1, f.govR * s * 2); o.updateMatrix(); gov.setMatrixAt(i, o.matrix);
          o.rotation.set(0, don, 0);
          o.position.set(a.x + Math.sin(don) * egim * f.govH * s, a.y + f.tacPoz * s, a.z + Math.cos(don) * egim * f.govH * s);
          const v = 0.85 + rnd() * 0.3;
          o.scale.set(f.tacOl[0] * s * v, f.tacOl[1] * s * (0.9 + rnd() * 0.2), f.tacOl[2] * s * v); o.updateMatrix(); tac.setMatrixAt(i, o.matrix);
          tac.setColorAt(i, renk(+t, c, ay, a.bogaz).convertSRGBToLinear());
          AGACLAR.push({ x: a.x, z: a.z, y: a.y, s: a.s });
        });
        tac.castShadow = false; gov.castShadow = false; tac.receiveShadow = tam;
        grup.add(gov, tac);
      }
      sahne.add(grup);
      PARCALAR.push({ m: grup, x: b.x, z: b.z });
    }
    A.sayi = liste.length;
  };

  let gT = 0;
  A.adim = function (I, dt, p) {
    gT -= dt; if (gT > 0) return; gT = 0.5;
    const R = I.KADEME === 'tam' ? 1300 : 480, R2 = R * R;
    for (const q of PARCALAR) q.m.visible = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < R2;
  };

  // bağlama göre tür seçimi
  A.sec = function (baglam, r = rnd()) {
    switch (baglam) {
      case 'yarimada': return r < 0.5 ? T.cinar : r < 0.78 ? T.ihlamur : r < 0.88 ? T.selvi : r < 0.95 ? T.fistik : T.sedir;   // çınarlı tarihi parklar
      case 'koru': return r < 0.28 ? T.fistik : r < 0.46 ? T.cinar : r < 0.6 ? T.sedir : r < 0.7 ? T.erguvan : r < 0.78 ? T.karacam : T.ihlamur;   // Boğaz koruları
      case 'orman': return r < 0.35 ? T.karacam : r < 0.5 ? T.fistik : r < 0.6 ? T.erguvan : T.ihlamur;   // meşe/kestane = ihlamur biçimi
      case 'mezarlik': return r < 0.78 ? T.selvi : r < 0.9 ? T.cinar : T.sedir;
      case 'sokak': return r < 0.45 ? T.cinar : r < 0.8 ? T.ihlamur : r < 0.9 ? T.fistik : T.selvi;
      default: return r < 0.3 ? T.cinar : r < 0.65 ? T.ihlamur : r < 0.8 ? T.fistik : r < 0.9 ? T.sedir : T.selvi;
    }
  };
  A.rnd = rnd;
  window.IST_AGAC = A;
})();
