/* =====================================================================
   MAKET İSTANBUL: Kız Kulesi (2021–2023 onarımından sonraki bugünkü hâli)
   Öğretmen (28 Ara 2026): "Kuleyi aslına benzet"
   Eski model beş kutudan ibaretti. Bu dosya fotoğraftan ÖLÇÜLEREK yazıldı: 2023–2025 arası yedi fotoğrafın kamerası birlikte çözüldü
   (demet dengelemesi, artık hata ≈1 piksel), adacığın planı havadan çekilmiş iki kareyle doğrulandı. Yön (81°, uzun cephe Üsküdar'a)
   ve rıhtımın köşeleri OpenStreetMap ile de örtüşüyor. Ölçüler ±%3–5.
   Bakılan fotoğraflar (siteye konmadı; Wikimedia Commons): Diego Delso 2024, HuseynAZE99 2023, Mike Peel 2025, Anastasiya Lvova 2024,
   Wiki leylek 2024 (gece) (hepsi CC BY-SA 4.0), flowcomm 2024 (CC BY 2.0), Bapenop 2024 (CC0). Onarım bilgisi: Şantiye dergisi, basın.

   Bilinen yanlış: "kiremit çatı". Kulenin çatısı bugün kurşun kaplı, dilimli bir kubbedir; kiremit yalnız doğudaki giriş yapısındadır,
   mazgalların kapakları tuğladır.

   Yerel eksen (gerçek METRE, başlangıç adacığın ortası): −z Üsküdar (81°), +z Sarayburnu yönü, +x güney, −x kuzey. y = 0 deniz.
   Kodun içinde kule ekseni 0,0'dır (KX, KZ kadar kaydırılır) ve yükseklikler rıhtım parapetinin üstünden ölçülmüştür (SU eklenir).

   Fotoğraftan ölçülemeyen, TAHMİN olan yerler: deniz yüzeyinin parapete göre yüksekliği (±0,3 m), avlunun içi (seğirdim yolu ve merdiven
   havadan göründüğü kadar), iskelenin ucundaki basamaklar. 1832'den önceki sade kare kule (eski dönemler) yaklaşıktır.
   ===================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, O = {};
  const SU = 1.85, KX = 1.0, KZ = -3.6;             // parapet üstünün denizden yüksekliği; kule ekseninin adacık ortasına göre yeri
  const ZEM = -0.95, DISZ = -1.1;                   // iç platform ve dış rıhtım döşemesi
  const H = 3.43;                                   // kulenin yarı eni
  O.KULE = { x: KX, z: KZ };                        // kule ekseni (yerel metre)
  O.TEPE = 39 + SU; O.SEYIR = 23.5 + SU;            // alemin ucu; üst gezintinin döşemesi
  O.MALZ = ['kkTas', 'kkResim', 'kkKursun', 'kkKiremit', 'kkKorkuluk', 'kkBeton', 'kkKaya'];

  /* ---------- toplayıcı: bütün parçalar malzeme başına tek ağda birikir; her üçgenin gece ışığı da yanında yazılır ----------
     ışık: [tür, taban, boy, çarpan] (istanbul-isik.js, aIsik): 0 taş cephe, 6 beyaz ahşap, 1 kubbe, 2 direk, 5 döşeme, 4 + 1500 karanlık */
  const OLC = { kkTas: 1 / 5, kkBeton: 1 / 6, kkKaya: 1 / 8 };   // yinelenen dokular: 1 m'nin doku payı
  let T = null;
  function Toplayici(tam) {
    const kova = new Map(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3(); let ust = new THREE.Matrix4();
    return {
      tam, isik: [0, 0, 8, 1000], seg: (n) => (tam ? n : Math.max(5, Math.round(n * 0.6))),
      icinde(m, fn) { const e = ust; ust = e.clone().multiply(m); fn(); ust = e; },
      ek(geo, ad, m, karo, duz) {
        const M4 = m ? ust.clone().multiply(m) : ust, g = geo.index ? geo.toNonIndexed() : geo;
        if (!g.attributes.normal) g.computeVertexNormals();
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ters = M4.determinant() < 0, s = OLC[ad];
        _n3.getNormalMatrix(M4);
        if (!kova.has(ad)) kova.set(ad, { P: [], N: [], U: [], I: [] });
        const k = kova.get(ad), kr = ad === 'kkResim' ? karoAl(karo) : null, [it, ia, ih, iw] = T.isik;
        const ay = (a, b) => Math.abs(p.getX(a) - p.getX(b)) < 1e-6 && Math.abs(p.getY(a) - p.getY(b)) < 1e-6 && Math.abs(p.getZ(a) - p.getZ(b)) < 1e-6;
        for (let i = 0; i < p.count; i += 3) if (!ay(i, i + 1) && !ay(i + 1, i + 2) && !ay(i, i + 2)) {
          _v.set(n.getX(i) + n.getX(i + 1) + n.getX(i + 2), n.getY(i) + n.getY(i + 1) + n.getY(i + 2), n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)).applyMatrix3(_n3);
          const ax = Math.abs(_v.x), a2 = Math.abs(_v.y), az = Math.abs(_v.z), eks = a2 > ax && a2 > az ? 1 : ax > az ? 0 : 2;
          for (const j of ters ? [0, 2, 1] : [0, 1, 2]) {
            const q = i + j;
            _v.fromBufferAttribute(p, q).applyMatrix4(M4); const x = _v.x, y = _v.y, z = _v.z; k.P.push(x, y, z);
            _v.fromBufferAttribute(n, q).applyMatrix3(_n3).normalize(); k.N.push(_v.x, _v.y, _v.z);
            if (kr) { if (duz || !u) k.U.push(kr.cu, kr.cv); else k.U.push(kr.u0 + (kr.u1 - kr.u0) * u.getX(q), kr.v0 + (kr.v1 - kr.v0) * u.getY(q)); }
            else if (s) k.U.push((eks === 0 ? z : x) * s, (eks === 1 ? z : y) * s);
            else k.U.push(u ? u.getX(q) : 0, u ? u.getY(q) : 0);
            k.I.push(it, Math.round(ia * 10), Math.round(ih * 10), iw);
          }
        }
        if (g !== geo) g.dispose(); geo.dispose();
      },
      bitir(grup, M) {
        let n = 0; const ag = {};
        for (const [ad, k] of kova) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.U, 2));
          const m = new THREE.Mesh(g, M[ad]); m.name = ad; grup.add(m); n += k.P.length / 9; ag[ad] = new Int16Array(k.I);
        }
        return { n, ag };
      },
    };
  }
  const yer = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
  const agac = (P, U) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
  const isikla = (t, fn) => { const e = T.isik; T.isik = t; fn(); T.isik = e; };
  const KARANLIK = [4, 0, 1, 1500];

  /* ---------- parça biçimleri ---------- */
  const kutuAra = (x0, x1, y0, y1, z0, z1, ad, karo, duz = true) => T.ek(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), ad, yer((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), karo, duz);
  const sil = (r1, r2, y0, y1, x, z, ad, seg = 8, karo, acik) => T.ek(new THREE.CylinderGeometry(r1, r2, y1 - y0, T.seg(seg), 1, !!acik), ad, yer(x, (y0 + y1) / 2, z), karo, true);
  // dörtgen: sol alt, sağ alt, sağ üst, sol üst (dışarıdan bakınca); uv karo içinde ya da verilen aralıkta
  const levha = (a, b, c, d, ad, karo, uv = [0, 1, 0, 1]) => { const [u0, u1, v0, v1] = uv || [0, 1, 0, 1]; T.ek(agac([...a, ...b, ...c, ...a, ...c, ...d], [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1]), ad, null, karo, uv === 0); };
  const ucgen = (a, b, c, ad, karo) => T.ek(agac([...a, ...b, ...c]), ad, null, karo, true);
  // iki nokta arasında ince çubuk (demir, boru)
  function cubuk(a, b, r, ad, karo, seg = 5) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); T.ek(new THREE.CylinderGeometry(r, r, L, T.tam ? seg : 4, 1, true), ad, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L)), new THREE.Vector3(1, 1, 1)), karo, true); }
  function torna(pr, x, y, z, ad, seg = 12) { const g = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(p[0], p[1])), T.seg(seg)); T.ek(g, ad, yer(x, y, z), null, true); }
  // dikey düzlem: A'dan B'ye (dışarıdan bakınca soldan sağa) x ekseni, y yukarı, z dışarı
  const duzlem = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1]; return yer(A[0], 0, A[1], Math.atan2(-dz, dx)); };
  const cokgen = (P, delik) => { const s = new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], p[1]))); for (const d of delik || []) s.holes.push(new THREE.Path(d.map((p) => new THREE.Vector2(p[0], p[1])))); return new THREE.ShapeGeometry(s); };
  // kemerli açıklığın çizgisi (sol alt → sağ alt), x0 orta, w en, y0 taban, y1 kemer tepesi
  function kemer(x0, w, y0, y1, n) { const r = w / 2, f = Math.min(r, (y1 - y0) * 0.8), L = [[x0 - r, y0]]; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; L.push([x0 + Math.cos(a) * r, y1 - f + Math.sin(a) * f]); } L.push([x0 + r, y0]); return L; }
  // girinti: çizginin (L) kenarlarını içeri uzatır, dibini kapatır
  function girinti(L, d, yan, yanK, dip, dipK, kapali) {
    const n = L.length, m = kapali ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = L[i], b = L[(i + 1) % n]; levha([a[0], a[1], 0], [a[0], a[1], -d], [b[0], b[1], -d], [b[0], b[1], 0], yan, yanK, yan === 'kkResim' ? 0 : [0, 1, 0, 1]); }
    isikla(KARANLIK, () => T.ek(cokgen(L), dip, yer(0, 0, -d), dipK, true));
  }
  // tuğla kemer halkası (duvardan bir parmak taşar)
  function halka(x0, w, y0, y1, t, n) {
    const a = kemer(x0, w, y0, y1, n), b = kemer(x0, w + 2 * t, y0, y1 + t, n), P = [], U = [], e = 0.035;
    for (let i = 1; i < a.length - 2; i++) { const [p, q, r, s] = [a[i], a[i + 1], b[i + 1], b[i]], u0 = (i - 1) / (a.length - 3), u1 = i / (a.length - 3); P.push(p[0], p[1], e, q[0], q[1], e, r[0], r[1], e, p[0], p[1], e, r[0], r[1], e, s[0], s[1], e); U.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); }
    T.ek(agac(P, U), 'kkResim', null, w > 1 ? 'kemer' : 'kemerDar');
  }

  /* ---------- sekizgen parçalar: köşeleri kulenin köşelerine ve yüz ortalarına bakar ---------- */
  const K8 = PI / 4, kos = (r, i, y) => [Math.cos(i * K8) * r, y, Math.sin(i * K8) * r];
  const prizma8 = (r0, r1, y0, y1, ad, karo, uv) => { for (let i = 0; i < 8; i++) levha(kos(r0, i + 1, y0), kos(r0, i, y0), kos(r1, i, y1), kos(r1, i + 1, y1), ad, karo, uv); };
  const doseme8 = (r, y, ad, karo, ters) => { for (let i = 0; i < 8; i++) { const a = [0, y, 0], b = kos(r, i + 1, y), c = kos(r, i, y); ters ? ucgen(a, c, b, ad, karo) : ucgen(a, b, c, ad, karo); } };
  const yuz8 = (i, ap, fn) => { const a = (i + 0.5) * K8; T.icinde(yer(Math.cos(a) * ap, 0, Math.sin(a) * ap, Math.atan2(Math.cos(a), Math.sin(a))), fn); };
  function korkuluk(r, y, h, n) {   // demir korkuluk: her yüzde dökme desen, köşelerde dikme, üstte küpeşte
    isikla([5, y + SU, 3, 700], () => { for (let i = 0; i < 8; i++) {
      levha(kos(r, i + 1, y), kos(r, i, y), kos(r, i, y + h), kos(r, i + 1, y + h), 'kkKorkuluk', null, [0, n, 0, 1]);
      const a = kos(r, i, 0); kutuAra(a[0] - 0.05, a[0] + 0.05, y - 0.05, y + h + 0.1, a[2] - 0.05, a[2] + 0.05, 'kkResim', 'demir'); cubuk(kos(r, i, y + h), kos(r, i + 1, y + h), 0.035, 'kkResim', 'demir', 4);
    } });
  }

  /* ---------- kare taş kule ---------- */
  // yüzler: dışarıdan bakınca sağa doğru s. doğu: s kuzeye, kuzey: s batıya, batı: s güneye, güney: s doğuya
  const YUZ = [
    { ry: PI, pencere: -1.33, yarik: [[-0.9, 9.3, 10.3], [-0.4, 6.7, 7.4]] },          // doğu (Üsküdar)
    { ry: -PI / 2, pencere: 1.0, yarik: [], kapi: 1.25 },                              // kuzey (avlu)
    { ry: 0, pencere: 1.2, yarik: [[-0.17, 6.9, 7.5]] },                               // batı
    { ry: PI / 2, pencere: -1.05, yarik: [[-1.35, 9.5, 10.2], [-1.0, 3.0, 3.3]] },     // güney
  ];
  function kule(eski) {
    const n = T.tam ? 8 : 5, ust = eski ? [[H, 14.6], [-H, 14.6]] : [[H, 13.5], [0, 12.0], [-H, 13.5]];
    isikla([0, ZEM + SU, 17, 1150], () => {
      for (const Y of YUZ) T.icinde(yer(0, 0, 0, Y.ry).multiply(yer(0, 0, H)), () => {
        const del = [], ic = [];
        const pen = kemer(Y.pencere, 0.62, 11.15, 12.08, n); del.push(pen); ic.push([pen, 0.55]);
        for (const [s, a, b] of Y.yarik) { const q = [[s - 0.08, a], [s - 0.08, b], [s + 0.08, b], [s + 0.08, a]]; del.push(q); ic.push([q, 0.4]); }
        if (Y.kapi != null) for (const [a, b] of [[3.4, 5.6], [-0.9, 1.5]]) { const q = kemer(Y.kapi, 1.0, a, b, n); del.push(q); ic.push([q, 0.7]); }
        T.ek(cokgen([[-H, ZEM - 0.6], [H, ZEM - 0.6], ...ust], del.map((d) => d.slice().reverse())), 'kkTas');
        for (const [q, d] of ic) girinti(q, d, 'kkResim', 'tasGolge', 'kkResim', 'koyu', true);
        halka(Y.pencere, 0.62, 11.15, 12.08, 0.12, n);
      });
    });
    if (eski) {   // 1832'den önce: dilimli kubbe ve fener katı yok; dişli taş kenar, kurşun kaplı sivri külah (yaklaşık)
      isikla([0, ZEM + SU, 17, 1000], () => { for (let q = 0; q < 4; q++) T.icinde(yer(0, 0, 0, q * PI / 2), () => { for (const s of [-2.9, -0.97, 0.97, 2.9]) kutuAra(s - 0.52, s + 0.52, 14.6, 15.5, H - 0.7, H, 'kkTas'); }); });
      for (let i = 0; i < 4; i++) { const r = 3.1 * Math.SQRT2, a = (i + 0.5) * PI / 2, b = a + PI / 2; T.ek(agac([Math.cos(b) * r, 14.5, Math.sin(b) * r, Math.cos(a) * r, 14.5, Math.sin(a) * r, 0, 21, 0], [0, 0, 8, 0, 4, 7]), 'kkKursun'); }
      kutuAra(-H, H, 14.3, 14.6, -H, H, 'kkTas'); torna(ALEM.map(([r, y]) => [r * 0.6, y * 0.35]), 0, 20.9, 0, 'altin', 8); return;
    }
    // beyaz ahşap konsol: karenin yüz ortasından sekizgen balkona açılan sekiz eğik yüz
    isikla([6, 11.4 + SU, 6, 1050], () => {
      const r = 5.12, y = 13.6;
      for (let q = 0; q < 4; q++) { const a = q * 2, t = [Math.cos(a * K8) * H, 12.0, Math.sin(a * K8) * H], v = kos(r, a, y);
        for (const s of [-1, 1]) { const k = [Math.cos((a + s) * K8) * H * Math.SQRT2, 13.5, Math.sin((a + s) * K8) * H * Math.SQRT2], w = kos(r, a + s, y); s > 0 ? levha(k, t, v, w, 'kkResim', 'lambri') : levha(t, k, w, v, 'kkResim', 'lambri'); } }
      prizma8(5.12, 5.16, 13.6, 13.8, 'kkResim', 'beyaz', 0); prizma8(5.16, 5.3, 13.8, 13.92, 'kkResim', 'beyaz', 0); prizma8(5.3, 5.3, 13.92, 14.02, 'kkResim', 'beyaz', 0);
    });
    isikla([5, 14 + SU, 4, 700], () => { prizma8(5.36, 5.36, 14.0, 14.2, 'kkResim', 'kursun', 0); doseme8(5.36, 14.2, 'kkResim', 'beton'); doseme8(5.36, 14.0, 'kkResim', 'beyaz', true); });
    korkuluk(5.26, 14.2, 1.1, 4);
  }

  /* ---------- fener katı, kurşun kubbe, üst gezinti, direk ve alem ---------- */
  const ALEM = [[0.3, 0], [0.46, 0.22], [0.48, 0.42], [0.36, 0.62], [0.16, 0.76], [0.2, 0.9], [0.3, 1.05], [0.26, 1.5], [0.19, 2.05], [0.2, 2.15], [0.08, 2.22], [0.15, 2.4], [0.13, 2.9], [0.08, 3.5], [0.14, 3.66], [0.09, 3.85], [0, 4.1]];
  function fenerKati() {
    const R = 3.7, ap = R * Math.cos(K8 / 2), w = R * Math.sin(K8 / 2), Y0 = 14.2, Y1 = 17.95;
    isikla([6, 14.2 + SU, 5, 1100], () => {
      for (let i = 0; i < 8; i++) yuz8(i, ap, () => {
        const p = [[-0.62, 15.1], [-0.62, 17.2], [0.62, 17.2], [0.62, 15.1]];
        T.ek(uvli(cokgen([[-w, Y0], [w, Y0], [w, Y1], [-w, Y1]], [p]), -w, w, Y0, Y1), 'kkResim', null, 'lambriInce');
        for (let k = 0; k < 4; k++) { const a = p[k], b = p[(k + 1) % 4]; levha([a[0], a[1], -0.14], [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -0.14], 'kkResim', 'beyaz', 0); }
        levha([-0.62, 15.1, -0.14], [0.62, 15.1, -0.14], [0.62, 17.2, -0.14], [-0.62, 17.2, -0.14], 'kkResim', 'fenerPencere');
        for (const s of [-1, 1]) { kutuAra(s > 0 ? 0.62 : -0.8, s > 0 ? 0.8 : -0.62, 14.9, 17.38, 0, 0.07, 'kkResim', 'beyaz'); kutuAra(s > 0 ? w - 0.46 : -w - 0.035, s > 0 ? w + 0.035 : -w + 0.46, Y0, Y1, 0, 0.09, 'kkResim', 'beyaz'); kutuAra(s > 0 ? w - 0.5 : -w - 0.06, s > 0 ? w + 0.06 : -w + 0.5, Y1 - 0.24, Y1 - 0.06, 0, 0.15, 'kkResim', 'beyaz'); }
        kutuAra(-0.62, 0.62, 17.2, 17.38, 0, 0.07, 'kkResim', 'beyaz'); kutuAra(-0.86, 0.86, 14.8, 14.92, 0, 0.12, 'kkResim', 'beyaz');
      });
      const pr = [[3.72, 17.9], [3.84, 18.0], [3.84, 18.14], [3.92, 18.28], [4.06, 18.42], [4.14, 18.5], [4.14, 18.6]];
      for (let i = 0; i < pr.length - 1; i++) prizma8(pr[i][0], pr[i + 1][0], pr[i][1], pr[i + 1][1], 'kkResim', 'beyaz', 0);
    });
    isikla([1, 18.6 + SU, 4.6, 1000], kubbe);
    // üst gezinti: beyaz konsol, demir korkuluk
    isikla([6, 22.6 + SU, 3, 1000], () => { prizma8(1.62, 1.7, 22.95, 23.1, 'kkResim', 'beyaz', 0); prizma8(1.7, 2.24, 23.1, 23.32, 'kkResim', 'beyaz', 0); prizma8(2.24, 2.24, 23.32, 23.4, 'kkResim', 'beyaz', 0); });
    isikla([5, 23.4 + SU, 3, 700], () => { prizma8(2.3, 2.3, 23.38, 23.52, 'kkResim', 'kursun', 0); doseme8(2.3, 23.52, 'kkResim', 'beton'); doseme8(2.3, 23.38, 'kkResim', 'beyaz', true); });
    korkuluk(2.22, 23.52, 1.1, 2);
    isikla([2, 23.5 + SU, 100, 1000], () => {
      kutuAra(-0.6, 0.6, 23.52, 25.0, -0.6, 0.6, 'kkResim', 'beyaz'); kutuAra(-0.68, 0.68, 25.0, 25.1, -0.68, 0.68, 'kkResim', 'beyaz'); T.ek(new THREE.CylinderGeometry(0.16, 0.94, 0.6, 4, 1).rotateY(PI / 4), 'kkResim', yer(0, 25.4, 0), 'beyaz', true);
      sil(0.13, 0.2, 25.6, 34.1, 0, 0, 'kkResim', 10, 'beyaz'); sil(0.3, 0.13, 34.1, 34.7, 0, 0, 'kkResim', 10, 'beyaz'); sil(0.42, 0.42, 34.7, 34.86, 0, 0, 'kkResim', 10, 'beyaz');
      torna(ALEM, 0, 34.86, 0, 'altin', 14);
      if (T.yeni) cubuk([0.5, 35.4, 0.1], [0.5, 39.6, 0.1], 0.03, 'kkResim', 'beton', 4);   // paratoner (2023)
    });
  }
  const uvli = (g, x0, x1, y0, y1) => { const p = g.attributes.position, u = []; for (let i = 0; i < p.count; i++) u.push((p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g; };
  function kubbe() {   // sekiz dilim, saçakta genişleyen çan kesit; her dilimde dört kurşun şerit yukarı doğru daralır
    const P = [[4.2, 18.56], [4.2, 18.64], [3.86, 18.74], [3.66, 18.9], [3.62, 19.2], [3.54, 19.6], [3.38, 20.05], [3.12, 20.5], [2.8, 20.9], [2.42, 21.32], [2.1, 21.72], [1.9, 22.1], [1.76, 22.55], [1.68, 23.0]];
    const n = T.tam ? 4 : 2; let v = 0; const V = P.map((q, i) => (i ? (v += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) / 1.05) : 0));
    for (let d = 0; d < 8; d++) {
      const X = [], U = [], ix = [];
      P.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const b = (i / n - 0.5) * K8, f = Math.cos(K8 / 2) / Math.cos(b), R = r * (f + (1 - f) * (j < 2 ? 0.1 : 0.35)), a = (d + 0.5) * K8 + b; X.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(4 * i / n, V[j]); } });
      for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); T.ek(g, 'kkKursun');
    }
    for (let i = 0; i < 8; i += 2) yuz8(i, 0, () => {   // dört küçük kubbe penceresi (yuvarlak başlı, kurşun kaplı)
      const z = 2.5, r = 0.37; T.ek(uvli(cokgen(kemer(0, r * 2, 21.4, 22.45, 8), [[[-0.24, 21.52], [-0.24, 22.02], [0.24, 22.02], [0.24, 21.52]]]), -0.5, 0.5, 21.4, 22.5), 'kkKursun', yer(0, 0, z));
      const L = kemer(0, r * 2, 21.4, 22.45, T.tam ? 8 : 5); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1]; levha([b[0], b[1], z], [b[0], b[1], 1.2], [a[0], a[1], 1.2], [a[0], a[1], z], 'kkKursun', null, [0.2, 0.8, k * 0.2, k * 0.2 + 0.2]); }
      isikla(KARANLIK, () => levha([-0.24, 21.52, z - 0.08], [0.24, 21.52, z - 0.08], [0.24, 22.02, z - 0.08], [-0.24, 22.02, z - 0.08], 'kkResim', 'koyu', 0));
    });
  }

  /* ---------- mazgallı sur: taş duvar, tuğla kapaklar, dipte kemerli gözler, içeride ahşap seğirdim yolu ---------- */
  const UY = 5.6, AY = 4.7, KAL = 1.1;
  const KD = [-14.26, -3.29], KB = [-14.26, 11.14], GB = [3.06, 12.47], GD = [3.06, H - 0.3], DB = [-H + 0.3, -3.29];
  const SUR = [
    { a: KB, b: GB, ara: [[3.0, 3.85], [4.9, 5.5], [6.5, 7.2], [8.2, 8.85], [9.9, 10.55], [11.6, 12.15], [13.3, 13.85], [14.9, 15.45]], delik: [[3.6, 3.75, 4.25], [6.8, 3.75, 4.25], [10.9, 3.8, 4.3], [14.85, 3.85, 4.3]], goz: [[4.2, 1.5, 0.8, 1], [10.4, 1.5, 0.8, 1], [13.7, 1.55, 0.8, 0]] },
    { a: KD, b: KB, ara: [[1.0, 1.6], [2.6, 3.3], [4.2, 5.1], [6.0, 6.8], [7.8, 8.5], [9.5, 10.1]], delik: [[4.0, 3.55, 3.95], [6.9, 3.55, 3.95], [10.2, 3.6, 4.0]], goz: [[3.27, 1.3, 0.55, 0], [7.3, 1.2, 0.6, 0], [10.95, 1.6, 0.75, 0]] },
    { a: GB, b: GD, ara: [[2.0, 2.7], [3.85, 4.55], [5.65, 6.35], [7.55, 8.25]], delik: [[3.7, 4.0, 4.4]], goz: [[2.75, 1.1, 1.0, 0]], kapi: [7.17, 8.07, 2.05] },
    { a: DB, b: KD, ara: [[0.92, 1.62], [2.55, 3.25], [4.18, 4.88], [5.81, 6.51], [7.44, 8.14], [9.07, 9.77]], delik: [], goz: [] },
  ];
  function sur() {
    const n = T.tam ? 8 : 5;
    isikla([0, ZEM + SU, 8, 950], () => { for (const S of SUR) {
      const L = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]);
      T.icinde(duzlem(S.a, S.b), () => {
        const ust = [[0, UY]]; for (const [a, b] of S.ara) ust.push([a, UY], [a, AY], [b, AY], [b, UY]); ust.push([L, UY]);
        const alt = [[0, ZEM - 0.6]], gz = S.goz.map((g) => [kemer(g[0], g[1], ZEM, g[2], n), g]); if (S.kapi) gz.push([[[S.kapi[0], ZEM], [S.kapi[0], S.kapi[2]], [S.kapi[1], S.kapi[2]], [S.kapi[1], ZEM]], null]);
        alt[0][1] = ZEM; for (const [q] of gz) alt.push(...q); alt.push([L, ZEM]);
        const del = S.delik.map(([s, a, b]) => [[s - 0.2, a], [s - 0.2, b], [s + 0.2, b], [s + 0.2, a]]), dis = [...alt, ...ust.slice().reverse()];
        T.ek(cokgen(dis, del.map((d) => d.slice().reverse())), 'kkTas');
        T.ek(cokgen([[0.4, ZEM], [L - 0.4, ZEM], [L - 0.4, UY], ...ust.slice(1, -1).reverse(), [0.4, UY]]), 'kkTas', yer(0, 0, -KAL, 0, 1, 1, -1));   // avlu yüzü
        for (const d of del) girinti(d, 0.6, 'kkResim', 'tasGolge', 'kkResim', 'koyu', true);
        for (const [q, g] of gz) {
          girinti(q, 0.75, 'kkResim', g ? 'tuglaOrta' : 'tasGolge', 'kkResim', g ? 'tuglaKoyu' : 'kapiKoyu', false);
          if (g) { halka(g[0], g[1], ZEM, g[2], 0.26, n); if (g[3]) isikla(KARANLIK, () => T.icinde(yer(g[0] - 0.1, 0, 0), () => {   // tunç top
            T.ek(new THREE.CylinderGeometry(0.17, 0.24, 1.3, T.seg(10)).rotateX(PI / 2), 'kkResim', yer(0, -0.25, -0.1), 'tunc', true); T.ek(new THREE.CylinderGeometry(0.21, 0.21, 0.12, T.seg(10)).rotateX(PI / 2), 'kkResim', yer(0, -0.25, 0.5), 'tunc', true); })); }
        }
        for (const [a, b] of S.ara) { levha([a, AY, 0], [a, AY, -KAL], [a, UY, -KAL], [a, UY, 0], 'kkTas'); levha([b, AY, -KAL], [b, AY, 0], [b, UY, 0], [b, UY, -KAL], 'kkTas'); levha([a, AY, 0], [b, AY, 0], [b, AY, -KAL], [a, AY, -KAL], 'kkResim', 'kapak', [0, 0.15, 0, 1]); }
        // tuğla kapaklar: beşik biçimli, iki yana taşar
        const dolu = []; let s0 = 0; for (const [a, b] of S.ara) { dolu.push([s0, a]); s0 = b; } dolu.push([s0, L]);
        for (const [a0, b0] of dolu) { const a = a0 - (a0 ? 0.08 : 0), b = b0 + (b0 < L ? 0.08 : 0), f = 0.1, r = -KAL - 0.1, o = -KAL / 2, y0 = UY - 0.05, y1 = UY + 0.08, y2 = 6.15, u = Math.min(1, (b - a) / 4.4);
          levha([a, y0, f], [b, y0, f], [b, y1, f], [a, y1, f], 'kkResim', 'tugla', 0); levha([b, y0, r], [a, y0, r], [a, y1, r], [b, y1, r], 'kkResim', 'tugla', 0);
          levha([a, y1, f], [b, y1, f], [b, y2, o], [a, y2, o], 'kkResim', 'kapak', [0, u, 0, 1]); levha([b, y1, r], [a, y1, r], [a, y2, o], [b, y2, o], 'kkResim', 'kapak', [0, u, 0, 1]);
          for (const [s, x] of [[-1, a], [1, b]]) { const A = [x, y0, r], B = [x, y0, f], C = [x, y1, f], D = [x, y2, o], E = [x, y1, r]; if (s < 0) { levha(A, B, C, E, 'kkResim', 'tugla', 0); ucgen(E, C, D, 'kkResim', 'tugla'); } else { levha(B, A, E, C, 'kkResim', 'tugla', 0); ucgen(C, E, D, 'kkResim', 'tugla'); } }
          levha([a, y0, r], [b, y0, r], [b, y0, f], [a, y0, f], 'kkResim', 'tugla', 0); }
      });
    } });
    // avlu: seğirdim yolu, kule kapısının önündeki sahanlık ve merdiven
    isikla([5, ZEM + SU, 6, 600], () => {
      const y = 3.45, ah = (x0, x1, y0, y1, z0, z1) => kutuAra(x0, x1, y0, y1, z0, z1, 'kkResim', 'tahta', false);
      ah(-13.1, 1.9, y - 0.16, y, 9.0, 10.6); ah(0.4, 1.95, y - 0.16, y, 3.5, 9.0); ah(-13.1, -3.5, y - 0.16, y, -2.2, -0.9); ah(-4.6, -H, y - 0.16, y, -0.9, 2.6); ah(-4.6, -H, 2.6, 2.76, 2.6, 3.6);
      for (const [x, z] of [[-12.8, 9.05], [-9, 9.05], [-5.2, 9.05], [-1.4, 9.05], [0.5, 6.4], [-12.8, -0.95], [-8.4, -0.95], [-4.6, 2.5]]) ah(x - 0.09, x + 0.09, ZEM, y, z - 0.09, z + 0.09);
      const kr = (a, b) => { cubuk([a[0], y + 1, a[1]], [b[0], y + 1, b[1]], 0.035, 'kkResim', 'demir', 4); if (T.tam) for (let i = 0, m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, z = a[1] + (b[1] - a[1]) * i / m; cubuk([x, y, z], [x, y + 1, z], 0.025, 'kkResim', 'demir', 4); } };
      kr([-13.1, 9.02], [0.4, 9.02]); kr([0.4, 9.02], [0.4, 3.5]); kr([-13.1, -0.92], [-4.6, -0.92]);
      const N = 12; for (let i = 0; i < N; i++) { const f = i / N; kutuAra(-0.9 + 0, 0.4, ZEM + (y - ZEM) * f, ZEM + (y - ZEM) * f + 0.12, 8.6 - (1 - f) * 0 - (N - 1 - i) * 0.36, 8.96 - (N - 1 - i) * 0.36, 'kkResim', 'ahsap'); }
    });
  }

  /* ---------- doğudaki giriş yapısı: beyaz ahşap kaplama, kiremit çatı, ortada alınlıklı kapı, 3 + 3 pencere ---------- */
  const X0 = -14.15, X1 = 3.97, Z0 = -8.51, Z1 = -3.35, SAC = 3.22, MAH = 4.5, MZ = -6;
  function giris() {
    isikla([0, ZEM + SU, 5.5, 950], () => {
      const cat = (z) => MAH - (Math.abs(z - MZ) / 2.95) * 1.28;   // çatının altı
      // doğu cephesi (dışarıdan bakınca sağ = kuzey)
      T.icinde(duzlem([X1, Z0], [X0, Z0]), () => {
        const L = X1 - X0, s = (v) => v + X1;   // v (kuzeye metre) → cephede yer
        levha([0, ZEM, 0], [L, ZEM, 0], [L, SAC + 0.1, 0], [0, SAC + 0.1, 0], 'kkResim', 'tahtaBeyaz');
        for (const [a, b, t] of [[-3.3, -2.35, 1], [-1.95, -0.75, 0], [-0.4, 0.9, 1], [9.15, 10.1, 0], [10.75, 11.75, 1], [12.05, 13.35, 0]]) pencere(s((a + b) / 2), t);
        // kapı: beyaz söve, koyu ahşap kanatlar, üstünde yuvarlak arma
        const d = s(5.25); kutuAra(d - 1.02, d + 1.02, ZEM, 2.4, 0, 0.1, 'kkResim', 'beyaz'); levha([d - 0.78, ZEM, 0.11], [d + 0.78, ZEM, 0.11], [d + 0.78, 2.15, 0.11], [d - 0.78, 2.15, 0.11], 'kkResim', 'kapi');
        T.ek(new THREE.CircleGeometry(0.28, T.seg(16)), 'kkResim', yer(d, 2.72, 0.06), 'arma');
      });
      // kuzey ve güney kalkan duvarları
      for (const [ku, xx] of [[1, X0], [0, X1]]) T.icinde(ku ? duzlem([xx, Z0], [xx, Z1]) : duzlem([xx, Z1], [xx, Z0]), () => {
        const W = Z1 - Z0, m = ku ? MZ - Z0 : Z1 - MZ, g = cokgen([[0, ZEM], [W, ZEM], [W, cat(ku ? Z1 : Z0)], [m, MAH - 0.05], [0, cat(ku ? Z0 : Z1)]]); T.ek(uvli(g, 0, W, ZEM, SAC + 0.1 + 1.6), 'kkResim', null, 'tahtaBeyaz');
        if (ku) { pencere(8.51 - 6.62, 1); pencere(8.51 - 5.17, 0); }
      });
      levha([X0, ZEM, Z1], [X1, ZEM, Z1], [X1, SAC, Z1], [X0, SAC, Z1], 'kkResim', 'tahtaBeyaz');
    });
    isikla([5, ZEM + SU, 6, 800], () => {
      const a = -14.8, b = 4.8, yS = 3.14, k = 0.14, zD = -8.98, zB = -3.0;
      cati([b, yS, zD], [a, yS, zD], [a, MAH, MZ], [b, MAH, MZ]); cati([a, yS + 0.06, zB], [b, yS + 0.06, zB], [b, MAH, MZ], [a, MAH, MZ]);
      // saçak altı ve beyaz alın tahtaları
      for (const [x, s] of [[a, -1], [b, 1]]) for (const [z, y] of [[zD, yS], [zB, yS + 0.06]]) { const A = [x, y - k, z], B = [x, MAH - k, MZ], C = [x, MAH, MZ], D = [x, y, z]; ((z < MZ) === (s < 0)) ? levha(A, B, C, D, 'kkResim', 'beyaz', 0) : levha(B, A, D, C, 'kkResim', 'beyaz', 0); }
      levha([b, yS - k, zD], [a, yS - k, zD], [a, yS, zD], [b, yS, zD], 'kkResim', 'beyaz', 0); levha([a, yS - k, zD], [b, yS - k, zD], [b, MAH - k, MZ], [a, MAH - k, MZ], 'kkResim', 'beyaz', 0); levha([b, yS + 0.06 - k, zB], [a, yS + 0.06 - k, zB], [a, MAH - k, MZ], [b, MAH - k, MZ], 'kkResim', 'beyaz', 0);
      T.ek(new THREE.CylinderGeometry(0.11, 0.11, b - a, 6, 1).rotateZ(PI / 2), 'kkResim', yer((a + b) / 2, MAH + 0.01, MZ), 'mahya', true);
      // kapı saçağı: üçgen alınlık, iki koyu dikme
      const m = -5.15, u = 2.05, zU = -11.05, yE = 3.2, yA = 4.3;
      cati([m - u, yE, zU], [m - u, yE, -6.4], [m, yA, -6.4], [m, yA, zU], 1); cati([m + u, yE, -6.4], [m + u, yE, zU], [m, yA, zU], [m, yA, -6.4], 1);
      T.ek(new THREE.CylinderGeometry(0.1, 0.1, 4.6, 6, 1).rotateX(PI / 2), 'kkResim', yer(m, yA + 0.01, -8.7), 'mahya', true);
      T.icinde(duzlem([m + u, zU + 0.06], [m - u, zU + 0.06]), () => { ucgen([0.1, yE - 0.02, 0], [2 * u - 0.1, yE - 0.02, 0], [u, yA - 0.05, 0], 'kkResim', 'beyaz'); for (const s of [0, 1]) { const P = [[0, yE - k], [u, yA - k], [u, yA + 0.02], [0, yE + 0.02]].map(([x, y]) => [s ? 2 * u - x : x, y]); T.ek(cokgen(P), 'kkResim', yer(0, 0, 0.07, 0, 1, 1, 1), 'beyaz', true); } });
      levha([m - u, yE - 0.1, zU + 0.05], [m + u, yE - 0.1, zU + 0.05], [m + u, yE - 0.1, Z0], [m - u, yE - 0.1, Z0], 'kkResim', 'beyaz', 0); kutuAra(m - u, m + u, yE - 0.28, yE - 0.08, zU + 0.12, zU + 0.3, 'kkResim', 'beyaz');
      for (const s of [-1, 1]) sil(0.13, 0.13, ZEM, yE - 0.25, m + s * 1.7, zU + 0.45, 'kkResim', 8, 'griMavi');
      if (T.tam) for (const [x, z] of [[X0 - 0.06, Z0 - 0.06], [X1 + 0.06, Z0 - 0.06], [X0 - 0.06, Z1 + 0.02]]) sil(0.055, 0.055, ZEM, yS - 0.1, x, z, 'kkResim', 6, 'griMavi');   // yağmur boruları
    });
    function pencere(x, t) {   // ahşap panjurlu pencere: söve, denizlik, küçük üçgen alınlık (duvarın yerel düzleminde)
      const w = 0.5, y0 = 0.82, y1 = 2.6; kutuAra(x - w - 0.09, x + w + 0.09, y0 - 0.09, y1 + 0.09, 0, 0.05, 'kkResim', 'ahsap'); levha([x - w, y0, 0.06], [x + w, y0, 0.06], [x + w, y1, 0.06], [x - w, y1, 0.06], 'kkResim', t ? 'panjurAcik' : 'panjur');
      for (const s of [-1, 1]) { const A = [x + s * 0.72, y1 + 0.1], B = [x, y1 + 0.42], C = [x, y1 + 0.52], D = [x + s * 0.72, y1 + 0.2]; T.ek(cokgen([A, B, C, D]), 'kkResim', yer(0, 0, 0.1), 'ahsap', true); levha([D[0], D[1], s > 0 ? 0.1 : 0], [D[0], D[1], s > 0 ? 0 : 0.1], [C[0], C[1], s > 0 ? 0 : 0.1], [C[0], C[1], s > 0 ? 0.1 : 0], 'kkResim', 'ahsap', 0); }
      kutuAra(x - 0.72, x + 0.72, y1 + 0.08, y1 + 0.15, 0, 0.1, 'kkResim', 'ahsap');
    }
  }
  function cati(a, b, c, d, tek) {   // kiremit yüzey: a, b saçak (soldan sağa), c, d mahya; doku saçak boyunca ve eğim boyunca metreyle
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), E = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); void tek; levha(a, b, c, d, 'kkKiremit', null, [0, L / 1.2, 0, E / 1.2]);
  }

  /* ---------- kuzeybatıdaki küçük kırmızı beyaz fener ---------- */
  function kucukFener() {
    T.icinde(yer(-21.0, 0, 19.9, 0.75), () => {
      const a = 1.73, b = 0.93, y0 = -0.85, y1 = 5.24; kutuAra(-1.95, 1.95, -2.2, y0, -1.95, 1.95, 'kkBeton');
      isikla([6, ZEM + SU, 7, 800], () => {
        for (let q = 0; q < 4; q++) T.icinde(yer(0, 0, 0, q * PI / 2), () => levha([-a, y0, a], [a, y0, a], [b, y1, b], [-b, y1, b], 'kkResim', q === 1 ? 'fenerKapi' : 'fenerYuz'));
        levha([-b, y1, b], [b, y1, b], [b, y1, -b], [-b, y1, -b], 'kkResim', 'beyaz', 0);
        // tepedeki boru kafes ve kırmızı lamba
        const c = b * 0.95, e = 0.72, y2 = 6.6, r = 0.045, K = (s, y, i) => [[s, y, s], [s, y, -s], [-s, y, -s], [-s, y, s]][i % 4];
        for (let i = 0; i < 4; i++) { cubuk(K(c, y1, i), K(e, y2, i), r, 'kkResim', 'beyaz'); cubuk(K(e, y2, i), K(e, y2, i + 1), r, 'kkResim', 'beyaz'); const m = K(c * 0.95, 5.85, i), m2 = K(c * 0.95, 5.85, i + 1); cubuk(m, m2, r * 0.8, 'kkResim', 'beyaz'); if (T.tam) cubuk(K(c, y1, i), [(m[0] + m2[0]) / 2, 5.85, (m[2] + m2[2]) / 2], r * 0.7, 'kkResim', 'beyaz'); }
        cubuk([0, y1, 0], [0, 7.0, 0], 0.06, 'kkResim', 'beyaz'); cubuk([-e, y2, 0], [e, y2, 0], 0.04, 'kkResim', 'beyaz');
        sil(0.15, 0.17, 7.0, 7.45, 0, 0, 'kkResim', 8, 'kirmizi');
      });
    });
  }

  /* ---------- adacık: iç platform, alçak parapet, dış rıhtım, doğu iskelesi, taş dolgu ---------- */
  const uv = (L) => L.map(([u, v]) => [-v, -u]);   // ölçü çerçevesi (u Üsküdar'a, v kuzeye) → yerel (x, z)
  const PAR = uv([[15.0, 8.4], [13.0, 13.6], [10.2, 19.6], [-17.0, 19.1], [-20.2, 17.0], [-23.3, -9.9], [-18.0, -14.6], [15.9, -15.0], [15.3, 3.0]]);   // parapetin dış yüzü; [15.3,3]–[15,8.4] arası kapı
  const RIH = uv([[19.7, -20.0], [19.6, 2.4], [27.2, 3.1], [26.4, 7.9], [16.3, 8.3], [10.8, 21.5], [-17.0, 20.3], [-21.6, 17.6], [-24.3, -9.0], [-23.7, -14.9], [-20.4, -20.0]]);
  const TASU = uv([[19.7, -20.0], [19.6, 2.4], [27.2, 3.1], [26.6, 8.8], [22.6, 12.4], [18.6, 17.2], [14.9, 23.7], [11.2, 25.8], [1, 26.3], [-12.8, 27], [-24.5, 27], [-28.6, 22], [-29.7, 10], [-31.4, -7], [-31, -13.2], [-26.2, -20.0], [-20.4, -20.0]]);
  const ESK = uv([[19.5, -8], [20.5, 4], [18.5, 14], [13, 22.5], [0, 25], [-14, 25.5], [-25, 24], [-29, 12], [-30, -6], [-25.5, -16], [-10, -20], [8, -19.5]]);
  const alan = (P) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  function yassi(P, y, ad, karo) {   // yatay çokgen (yukarı bakar)
    const s = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))); T.ek(new THREE.ShapeGeometry(s).rotateX(-PI / 2), ad, yer(0, y, 0), karo, true);
  }
  const kenar = (P, y0, y1, ad, karo) => { const yon = alan(P) > 0 ? 1 : -1; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], [p, q] = yon > 0 ? [b, a] : [a, b]; levha([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], ad, karo, karo ? 0 : undefined); } };
  function adacik(yeni) {
    const R = (() => { let t = 2411; return () => (t = (t * 16807) % 2147483647) / 2147483647; })();
    isikla([5, ZEM + SU, 5, 420], () => {
      if (yeni) { yassi(RIH, DISZ, 'kkBeton'); kenar(RIH, DISZ - 0.32, DISZ, 'kkBeton'); }
      yassi(PAR, ZEM, yeni ? 'kkBeton' : 'kkKaya'); kenar(PAR, -1.8, ZEM, yeni ? 'kkBeton' : 'kkTas');
    });
    isikla(KARANLIK, () => { if (yeni) kenar(RIH, -3.2, DISZ - 0.32, 'kkResim', 'islak'); });
    if (yeni) { parapet(); iskele(); }
    // taş dolgu: rıhtımla su arasında eğimli moloz, üstünde iri kaya sıraları
    const D = yeni ? TASU : ESK, Q = yeni ? RIH : PAR, ox = -1, oz = 4;
    const isin = (P, a) => { let en = 0; const dx = Math.cos(a), dz = Math.sin(a); for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], de = dx * ez - dz * ex; if (Math.abs(de) < 1e-9) continue; const px = p[0] - ox, pz = p[1] - oz, t = (px * ez - pz * ex) / de, s = (px * dz - pz * dx) / de; if (t > 0 && s >= 0 && s <= 1) en = Math.max(en, t); } return en; };
    const N = T.tam ? 120 : 72, y0 = yeni ? DISZ - 0.12 : ZEM - 0.1, y1 = -1.98, nk = (a, r, y) => [ox + Math.cos(a) * r, y, oz + Math.sin(a) * r];
    isikla(KARANLIK, () => {
      for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, a0 = isin(Q, a), a1 = isin(D, a), b0 = isin(Q, b), b1 = isin(D, b); if (a1 - a0 < 0.4 && b1 - b0 < 0.4) continue; levha(nk(b, b1, y1), nk(a, a1, y1), nk(a, a0 - 0.2, y0), nk(b, b0 - 0.2, y0), 'kkKaya'); }
      const sira = T.tam ? [[0.6, 0.85, 0.82], [1.6, 1.0, 0.78], [2.6, 1.35, 0.7], [3.7, 2.2, 0.58]] : [[0.8, 1.45, 1.15], [2.2, 2.0, 1.0]];
      for (const [ic, ad, by] of sira) for (let a = R() * 0.05; a < 2 * PI;) {
        const r1 = isin(D, a), r0 = isin(Q, a); const r = r1 - ic - (R() - 0.5) * 0.6; a += ad * (0.75 + R() * 0.5) / Math.max(12, r1);
        if (r - 0.9 < r0) continue; const f = (r1 - r) / Math.max(1, r1 - r0), y = y1 + (y0 - y1) * f + 0.16, s = by * (0.75 + R() * 0.6), g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, U = [];
        for (let i = 0; i < p.count; i++) U.push(p.getX(i) * 0.48 + 0.5, p.getY(i) * 0.48 + 0.5); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        T.ek(g, 'kkResim', new THREE.Matrix4().compose(new THREE.Vector3(...nk(a, r, y)), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), new THREE.Vector3(s * (0.9 + R() * 0.4), s * (0.55 + R() * 0.25), s * (0.8 + R() * 0.4))), ic < 0.6 && R() < 0.5 ? 'kayaYosun' : R() < 0.4 ? 'kayaAcik' : 'kaya');
      }
    });
    if (!yeni) isikla(KARANLIK, () => { for (let i = 0; i < 9; i++) kutuAra(-4.6, -2.6, -1.05, -0.95, -16.4 - i * 0.62, -15.86 - i * 0.62, 'kkResim', 'ahsap'); for (const x of [-4.5, -2.7]) for (const z of [-17, -19, -21.2]) sil(0.13, 0.13, -3, -0.6, x, z, 'kkResim', 6, 'ahsap'); });   // ahşap iskele
  }
  function parapet() {   // bej duvar; 2,95 m'de bir beyaz dolap, aralarında ahşap oturma yeri
    isikla([5, ZEM + SU, 3, 900], () => { for (let i = 0; i < PAR.length - 1; i++) {
      const a = PAR[i], b = PAR[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      T.icinde(duzlem(a, b), () => {   // z dışarı
        const n = Math.max(1, Math.round(L / 2.95)), p = L / n;
        kutuAra(0, L, ZEM - 0.1, 0, -0.14, 0, 'kkResim', 'bej');
        for (let k = 0; k < n; k++) { const m = (k + 0.5) * p; kutuAra(m - 0.63, m + 0.63, ZEM, 0.01, -1.05, 0.015, 'kkResim', 'beyaz'); if (p > 1.9) { const e = Math.min(p - 1.26, 1.7) ; kutuAra(m + 0.63, m + 0.63 + e, ZEM, -0.5, -0.95, -0.14, 'kkResim', 'bank', false); } }
      });
    } });
  }
  function iskele() {   // iskelenin ucundaki iki küçük basamak takımı; rıhtım kenarındaki babalar
    isikla(KARANLIK, () => {
      for (const v of [4.2, 6.4]) { const x = -v, z = -25.6; for (let i = 0; i < 3; i++) kutuAra(x - 0.45, x + 0.45, DISZ + i * 0.28, DISZ + 0.08 + i * 0.28, z + 0.5 - i * 0.32, z + 0.82 - i * 0.32, 'kkResim', 'demir'); for (const s of [-0.45, 0.45]) { cubuk([x + s, DISZ, z + 0.8], [x + s, DISZ + 1.0, z + 0.8], 0.035, 'kkResim', 'demir', 4); cubuk([x + s, DISZ + 1.0, z + 0.8], [x + s, DISZ + 1.7, z - 0.2], 0.035, 'kkResim', 'demir', 4); cubuk([x + s, DISZ, z - 0.2], [x + s, DISZ + 1.7, z - 0.2], 0.035, 'kkResim', 'demir', 4); } }
      if (T.tam) for (const [u, v] of [[19.2, -17], [19.2, -12], [19.2, -7], [19.2, -2], [14, -19.5], [8, -19.5], [2, -19.5], [-4, -19.5], [-10, -19.5], [-16, -19.5], [26.4, 3.6], [25.9, 7.4]]) { sil(0.13, 0.16, DISZ, DISZ + 0.35, -v, -u, 'kkResim', 7, 'demir'); sil(0.2, 0.2, DISZ + 0.35, DISZ + 0.42, -v, -u, 'kkResim', 7, 'demir'); }
    });
  }

  /* ---------- resim atlası (tek çizim çağrısı): düz renkler, pencere, kapı, panjur, tuğla kapak ---------- */
  const GEN = 1024, YUK = 512;
  const KARO = {
    fenerPencere: [0, 0, 124, 210], panjur: [130, 0, 100, 178], panjurAcik: [236, 0, 100, 178], kapi: [342, 0, 104, 206], lambri: [452, 0, 60, 210], lambriInce: [518, 0, 60, 220], tahtaBeyaz: [584, 0, 60, 330], fenerYuz: [650, 0, 150, 262], fenerKapi: [806, 0, 150, 262],
    kapak: [0, 230, 440, 62], tahta: [0, 300, 128, 64], bank: [134, 300, 128, 48], kemer: [268, 300, 220, 30], kemerDar: [268, 336, 110, 26], kaya: [0, 372, 128, 128], kayaAcik: [134, 372, 128, 128], kayaYosun: [268, 372, 128, 128], arma: [402, 372, 64, 64],
  };
  const DUZ = { beyaz: '#f3f1ea', bej: '#d8cdbb', beton: '#cbc5ba', koyu: '#1c1a18', demir: '#5d6164', ahsap: '#8a5a33', tugla: '#a4634b', tuglaKoyu: '#4a352a', kapiKoyu: '#33281f', kirmizi: '#c9202a', tunc: '#4f7a68', griMavi: '#66717c', kursun: '#5f656c', mahya: '#a04a32', islak: '#4a4b42', tuglaOrta: '#7a5040', tasGolge: '#7b6d60' };
  Object.keys(DUZ).forEach((k, i) => { KARO[k] = [650 + (i % 8) * 24, 280 + Math.floor(i / 8) * 24, 18, 18]; });
  const _kr = {};
  function karoAl(ad) {
    if (_kr[ad]) return _kr[ad]; const [x, y, w, h] = KARO[ad], p = 1.2;
    return (_kr[ad] = { u0: (x + p) / GEN, u1: (x + w - p) / GEN, v0: 1 - (y + h - p) / YUK, v1: 1 - (y + p) / YUK, cu: (x + w / 2) / GEN, cv: 1 - (y + h / 2) / YUK });
  }
  function resimCiz(x) {
    let t = 9173; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    const karo = (ad, fn) => { const [a, b, w, h] = KARO[ad]; x.save(); x.beginPath(); x.rect(a - 2, b - 2, w + 4, h + 4); x.clip(); x.translate(a, b); fn(w, h); x.restore(); };
    for (const [ad, c] of Object.entries(DUZ)) karo(ad, (w, h) => { x.fillStyle = c; x.fillRect(-3, -3, w + 6, h + 6); });
    const zem = (w, h, c) => { x.fillStyle = c; x.fillRect(-3, -3, w + 6, h + 6); };
    const cam = (X, Y, w, h) => { const g = x.createLinearGradient(X, Y, X + w * 0.6, Y + h); g.addColorStop(0, '#3d4850'); g.addColorStop(0.5, '#23292e'); g.addColorStop(1, '#2d353b'); x.fillStyle = g; x.fillRect(X, Y, w, h); };
    const cerc = (X, Y, w, h, q, a, b) => { x.lineWidth = q; x.strokeStyle = b; x.strokeRect(X + q / 2 + 0.8, Y + q / 2 + 0.8, w - q, h - q); x.strokeStyle = a; x.strokeRect(X + q / 2, Y + q / 2, w - q, h - q); };
    // fener katı penceresi: üstte iki camlı vasistas, altta 2 × 3 göz; kestane rengi ahşap
    karo('fenerPencere', (w, h) => { zem(w, h, '#9c6b41'); const k = 10, y = h * 0.235; for (const s of [0, 1]) { const X = k + s * (w - k) / 2, W = (w - 3 * k) / 2; cam(X, k, W, y - k); for (let i = 0; i < 3; i++) { const Y = y + k * 0.9 + i * (h - y - k * 1.4) / 3; cam(X, Y, W, (h - y - k * 1.4) / 3 - 5); } } x.fillStyle = '#b98553'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); x.fillRect(0, y + 1, w, 3); x.fillStyle = '#6a4224'; x.fillRect(w - 3, 0, 3, h); x.fillRect(0, h - 4, w, 4); x.fillRect(w / 2 - 1, y, 2, h - y); });
    const kanat = (X, w, h) => { x.fillStyle = '#8c5c36'; x.fillRect(X, 0, w, h); cerc(X + 1, 1, w - 2, h - 2, 6, '#9a6a42', '#5f3d22'); for (let Y = 12; Y < h - 12; Y += 6) { x.fillStyle = '#6f4728'; x.fillRect(X + 9, Y, w - 18, 2.4); x.fillStyle = '#a27148'; x.fillRect(X + 9, Y + 2.4, w - 18, 1.2); } x.fillStyle = '#8c5c36'; x.fillRect(X + 8, h * 0.5 - 4, w - 16, 8); };
    karo('panjur', (w, h) => { zem(w, h, '#8c5c36'); kanat(0, w / 2, h); kanat(w / 2, w / 2, h); });
    karo('panjurAcik', (w, h) => { zem(w, h, '#7c5130'); kanat(-w * 0.12, w * 0.36, h); kanat(w * 0.76, w * 0.36, h); cam(w * 0.26, 8, w * 0.48, h - 16); x.strokeStyle = '#8f6038'; x.lineWidth = 5; x.strokeRect(w * 0.27, 8, w * 0.46, h - 16); x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 8); x.lineTo(w / 2, h - 8); for (const q of [0.3, 0.55, 0.78]) { x.moveTo(w * 0.27, h * q); x.lineTo(w * 0.73, h * q); } x.stroke(); });
    karo('kapi', (w, h) => { zem(w, h, '#5a3a24'); for (const s of [0, 1]) { const X = s * w / 2; x.fillStyle = '#6d472c'; x.fillRect(X + 2, 2, w / 2 - 4, h - 4); cam(X + 10, 12, w / 2 - 20, h * 0.42); x.fillStyle = '#5a3a22'; x.fillRect(X + 10, h * 0.55, w / 2 - 20, h * 0.36); cerc(X + 10, h * 0.55, w / 2 - 20, h * 0.36, 2.5, '#85593a', '#3e2716'); } x.fillStyle = '#2c1c10'; x.fillRect(w / 2 - 1.2, 0, 2.4, h); });
    const tahta = (ad, n, a, b, c) => karo(ad, (w, h) => { zem(w, h, a); for (let i = 0; i < n; i++) { const Y = i * h / n; x.fillStyle = `rgba(${r() < 0.5 ? '120,116,104' : '255,255,252'},${0.02 + r() * 0.03})`; x.fillRect(-3, Y, w + 6, h / n); x.fillStyle = c; x.fillRect(-3, Y + h / n - 1.6, w + 6, 1.6); x.fillStyle = b; x.fillRect(-3, Y, w + 6, 1.1); } });
    tahta('lambri', 13, '#eeece5', 'rgba(255,255,255,0.5)', 'rgba(110,110,104,0.2)'); tahta('lambriInce', 26, '#f1efe8', 'rgba(255,255,255,0.5)', 'rgba(120,120,112,0.13)'); tahta('tahtaBeyaz', 34, '#eeebe2', 'rgba(255,255,255,0.5)', 'rgba(116,112,102,0.17)');
    // küçük fenerin yüzü: beyaz sac, kırmızı kuşak, altta menfezler (biri lacivert kapılı)
    for (const ad of ['fenerYuz', 'fenerKapi']) karo(ad, (w, h) => { zem(w, h, '#eeefec'); const Y = (z) => h * (1 - (z + 0.85) / 6.09); x.fillStyle = '#c8232c'; x.fillRect(-3, Y(4.2), w + 6, Y(3.1) - Y(4.2)); x.fillStyle = 'rgba(90,92,92,0.3)'; for (const z of [0.55, 3.0, 4.3]) x.fillRect(-3, Y(z), w + 6, 1.2);
      if (ad === 'fenerYuz') { for (let z = 0.62; z < 2.0; z += 0.11) { x.fillStyle = 'rgba(80,84,86,0.55)'; x.fillRect(4, Y(z), w - 8, 1.7); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(4, Y(z) + 1.7, w - 8, 1.5); } x.fillStyle = '#eeefec'; x.fillRect(w / 2 - 2, Y(2.0), 4, Y(0.6) - Y(2.0)); } else { x.fillStyle = '#3a5088'; x.fillRect(w * 0.31, Y(1.35), w * 0.38, h - Y(1.35)); cerc(w * 0.31, Y(1.35), w * 0.38, h - Y(1.35), 3, '#5068a0', '#33477a'); }
      const g = x.createLinearGradient(0, h * 0.8, 0, h); g.addColorStop(0, 'rgba(120,110,90,0)'); g.addColorStop(1, 'rgba(120,110,90,0.28)'); x.fillStyle = g; x.fillRect(-3, h * 0.8, w + 6, h * 0.2 + 4); });
    // mazgal kapağı: iri kırmızı kahve tuğlalar, açık derz (4,4 m × 0,8 m)
    karo('kapak', (w, h) => { zem(w, h, '#cdb09b'); const R = ['#a3604a', '#ad6c56', '#96543e', '#ab7560', '#9e5c46', '#b47b64']; for (let i = 0; i < 2; i++) for (let X = -(i * 15); X < w; X += 32) { x.fillStyle = R[Math.floor(r() * R.length)]; x.fillRect(X + 1, i * h / 2 + 1.5, 30, h / 2 - 3); x.fillStyle = `rgba(60,30,18,${r() * 0.18})`; x.fillRect(X + 1, i * h / 2 + 1.5 + r() * 14, 30, 8); } });
    for (const [ad, n] of [['kemer', 22], ['kemerDar', 11]]) karo(ad, (w, h) => { zem(w, h, '#d3b9a2'); for (let i = 0; i < n; i++) { x.fillStyle = ['#a8674f', '#b57a62', '#9c5b45', '#ba8670', '#c29a83'][Math.floor(r() * 5)]; x.fillRect(i * w / n + 1.4, 1, w / n - 2.8, h - 2); } });
    karo('tahta', (w, h) => { zem(w, h, '#a07a55'); for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,44,24' : '222,184,142'},${0.08 + r() * 0.16})`; x.fillRect(i * 8, -3, 7, h + 6); x.fillStyle = 'rgba(50,30,16,0.5)'; x.fillRect(i * 8 + 7, -3, 1, h + 6); } });
    karo('bank', (w, h) => { zem(w, h, '#b08a62'); for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(90,58,30,${0.05 + r() * 0.15})`; x.fillRect(-3, i * 8, w + 6, 7); x.fillStyle = 'rgba(60,38,20,0.55)'; x.fillRect(-3, i * 8 + 7, w + 6, 1); } });
    const kaya = (ad, a, b, c) => karo(ad, (w, h) => { zem(w, h, a); for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? b + (0.06 + r() * 0.16) + ')' : c + (0.05 + r() * 0.12) + ')'; x.beginPath(); x.ellipse(r() * w, r() * h, 1.5 + r() * 9, 1 + r() * 5, r() * 3, 0, 7); x.fill(); } });
    kaya('kaya', '#62625e', 'rgba(26,28,28,', 'rgba(196,192,180,'); kaya('kayaAcik', '#8b877e', 'rgba(48,46,42,', 'rgba(232,226,212,'); kaya('kayaYosun', '#5a5c4e', 'rgba(28,30,22,', 'rgba(128,146,44,');
    karo('kayaYosun', (w, h) => { for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${118 + r() * 40 | 0},${142 + r() * 30 | 0},36,${0.2 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * w, r() * h * 0.62, 5 + r() * 14, 3 + r() * 8, 0, 0, 7); x.fill(); } });
    karo('arma', (w, h) => { zem(w, h, '#d9b45a'); x.fillStyle = '#4e5a49'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.4, 0, 7); x.fill(); x.strokeStyle = '#efd58a'; x.lineWidth = 3; x.stroke(); });
  }
  // moloz taş örgü (5 m × 5 m, dikişsiz): krem pembe harç, birbirine sokulmuş gri, krem ve kahve taşlar, aralarda ince tuğla kırıkları
  function molozCiz(x, w, h) {
    let t = 60013; const r = () => (t = (t * 16807) % 2147483647) / 2147483647, m = w / 5;
    x.fillStyle = '#dccab8'; x.fillRect(0, 0, w, h);
    const TAS = ['#dfcebc', '#d9c8b6', '#d2c0ad', '#cfc5ba', '#c2bbb2', '#e6d9ca', '#d8c4af', '#b4aea7', '#dcc9b4', '#c6b49f', '#ece1d4', '#a39e99', '#cbb39b', '#b8b0a6'], TUG = ['#b06a50', '#bb7a61', '#a15f48', '#c48f78'];
    const cok = (cx, cy, a, b, c, g) => { const n = 6 + Math.floor(r() * 4), P = [], us = 3 + r() * 3; for (let i = 0; i < n; i++) { const q = (i + 0.2 + r() * 0.5) / n * 2 * PI, k = Math.pow(Math.pow(Math.abs(Math.cos(q)), us) + Math.pow(Math.abs(Math.sin(q)), us), -1 / us), e = 0.9 + r() * 0.16; P.push([Math.cos(q) * a * k * e, Math.sin(q) * b * k * e]); }
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const X = cx + ox, Y = cy + oy; if (X + a * 1.3 < 0 || X - a * 1.3 > w || Y + b * 1.3 < 0 || Y - b * 1.3 > h) continue; const yol = (d) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X + p[0] + d * 0.6, Y + p[1] + d)); x.closePath(); }; if (g) { x.fillStyle = 'rgba(112,84,62,0.42)'; yol(m * 0.012); x.fill(); } x.fillStyle = c; yol(0); x.fill(); } };
    let y = 0; const sira = []; while (y < h - 0.5) { const q = Math.min(h - y, m * (0.12 + r() * 0.12)); sira.push([y, h - y - q < m * 0.08 ? h - y : q]); y += sira[sira.length - 1][1]; }
    for (const [Y, q] of sira) { const b0 = r() * m * 0.3, son = b0 + w; let X = b0; while (X < son - m * 0.04) { let W = m * (0.1 + r() * r() * 0.44); if (son - X - W < m * 0.09) W = son - X;
      if (r() < 0.06) { const n = q > m * 0.17 ? 2 : 1; for (let i = 0; i < n; i++) cok(X + W / 2, Y + q * (i + 0.5) / n, W * 0.46, m * (0.014 + r() * 0.01), TUG[Math.floor(r() * 4)], false); X += W; continue; }
      const c = TAS[Math.floor(Math.pow(r(), 1.25) * TAS.length)], iki = q > m * 0.17 && r() < 0.26; if (iki) { const k = 0.35 + r() * 0.3; cok(X + W / 2, Y + q * k / 2, W * 0.49, q * k * 0.47, c, true); cok(X + W / 2, Y + q * (1 + k) / 2, W * 0.48, q * (1 - k) * 0.47, TAS[Math.floor(r() * TAS.length)], true); } else cok(X + W / 2, Y + q / 2 + (r() - 0.5) * q * 0.16, W * 0.49, q * (0.45 + r() * 0.06), c, true);
      if (r() < 0.13) cok(X + W * (0.3 + r() * 0.4), Y + q * 0.99, W * 0.3, m * 0.012, TUG[Math.floor(r() * 4)], false); X += W; } }
    for (let i = 0; i < 90; i++) { const X = r() * w, Y = r() * h, R = m * (0.2 + r() * 0.5), g = x.createRadialGradient(X, Y, 0, X, Y, R), k = r() < 0.5; g.addColorStop(0, k ? `rgba(110,92,76,${0.05 + r() * 0.08})` : `rgba(248,232,214,${0.06 + r() * 0.12})`); g.addColorStop(1, 'rgba(200,180,160,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 5200; i++) { x.fillStyle = r() < 0.55 ? `rgba(84,66,52,${0.05 + r() * 0.15})` : `rgba(255,248,238,${0.06 + r() * 0.16})`; x.fillRect(r() * w, r() * h, 0.6 + r() * m * 0.034, 0.6 + r() * m * 0.016); }
  }
  // demir korkuluk (1,02 m'lik parça): iç içe halkalar, çapraz çubuklar, sekiz kollu yıldızlar
  function korkulukCiz(x, w, h) {
    x.clearRect(0, 0, w, h); x.strokeStyle = '#6c7175'; x.lineCap = 'round'; const c = (f, q) => { x.lineWidth = q; x.beginPath(); f(); x.stroke(); };
    c(() => { for (const y of [0.05, 0.93]) { x.moveTo(0, h * y); x.lineTo(w, h * y); } }, h * 0.045);
    for (let i = 0; i < 2; i++) { const X = w * (i + 0.5) / 2, R = w * 0.25; c(() => { x.arc(X, h * 0.49, R * 0.8, 0, 7); }, h * 0.028); c(() => { for (let q = 0; q < 4; q++) { const a = q * PI / 4; x.moveTo(X - Math.cos(a) * R * 0.8, h * 0.49 - Math.sin(a) * R * 0.8); x.lineTo(X + Math.cos(a) * R * 0.8, h * 0.49 + Math.sin(a) * R * 0.8); } }, h * 0.02);
      c(() => { for (const s of [-1, 1]) { x.moveTo(X + s * R, h * 0.05); x.quadraticCurveTo(X + s * R * 0.2, h * 0.22, X + s * R, h * 0.49); x.quadraticCurveTo(X + s * R * 0.2, h * 0.76, X + s * R, h * 0.93); x.moveTo(X + s * R, h * 0.05); x.lineTo(X + s * R, h * 0.93); } }, h * 0.024); c(() => { x.arc(X, h * 0.49, R * 0.2, 0, 7); }, h * 0.03); }
  }

  /* ---------- malzemeler ---------- */
  O.malzKur = function (M, A) {   // M: istanbul-yapilar.js malzemeleri; A: { tuval, tam }
    const S = (o) => new THREE.MeshStandardMaterial(o), k = A.tam ? 2 : 1;
    const tas = A.tuval(512 * k, 512 * k, molozCiz), res = A.tuval(GEN * k, YUK * k, (x) => { x.scale(k, k); x.fillStyle = '#d8d2c6'; x.fillRect(0, 0, GEN, YUK); resimCiz(x); });
    const kur = A.tuval(64, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#9ba0a5'); g.addColorStop(0.07, '#8b9095'); g.addColorStop(0.13, '#646a70'); g.addColorStop(0.5, '#6f757b'); g.addColorStop(0.86, '#656b71'); g.addColorStop(0.94, '#3d4247'); g.addColorStop(1, '#9ba0a5'); x.fillStyle = g; x.fillRect(0, 0, w, h); let t = 77; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { x.fillStyle = r() < 0.55 ? `rgba(196,190,178,${0.04 + r() * 0.12})` : `rgba(38,42,48,${0.04 + r() * 0.1})`; x.fillRect(r() * w, r() * h, 1 + r() * 7, 6 + r() * 34); } x.fillStyle = 'rgba(36,40,46,0.34)'; x.fillRect(0, h - 2, w, 2); x.fillStyle = 'rgba(200,204,208,0.2)'; x.fillRect(0, 0, w, 1.5); });
    const kir = A.tuval(128, 128, (x, w, h) => { let t = 501; const r = () => (t = (t * 16807) % 2147483647) / 2147483647, R = ['#b4593c', '#a94e33', '#bf6646', '#9f4730', '#b86044']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * 32, Y = j * 32, g = x.createLinearGradient(X, 0, X + 32, 0), c = R[Math.floor(r() * 5)]; g.addColorStop(0, '#5e2a1a'); g.addColorStop(0.16, '#7c3a26'); g.addColorStop(0.36, c); g.addColorStop(0.62, '#cf7d5c'); g.addColorStop(0.88, c); g.addColorStop(1, '#6a3020'); x.fillStyle = g; x.fillRect(X, Y, 32, 32); x.fillStyle = 'rgba(58,24,14,0.62)'; x.fillRect(X, Y + 28, 32, 4); x.fillStyle = `rgba(30,16,10,${r() * 0.16})`; x.fillRect(X, Y, 32, 32); } });
    const bet = A.tuval(256, 256, (x, w, h) => { x.fillStyle = '#d6d0c4'; x.fillRect(0, 0, w, h); let t = 91; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = r() < 0.5 ? `rgba(120,112,98,${r() * 0.1})` : `rgba(255,252,244,${r() * 0.16})`; x.fillRect(i * w / 6, j * h / 6, w / 6, h / 6); } for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? `rgba(110,102,90,${0.03 + r() * 0.08})` : `rgba(255,253,248,${0.04 + r() * 0.1})`; x.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 6); } x.fillStyle = 'rgba(110,102,90,0.34)'; for (let i = 0; i < 6; i++) { x.fillRect(0, i * h / 6, w, 0.9); x.fillRect(i * w / 6, 0, 0.9, h); } });
    const kay = A.tuval(256 * k, 256 * k, (x, w, h) => {   // döşeli iri moloz (hücreli)
      let t = 303; const r = () => (t = (t * 16807) % 2147483647) / 2147483647, N = 8, C = [], id = x.getImageData(0, 0, w, h), D = id.data; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) C.push([(i + 0.15 + r() * 0.7) / N, (j + 0.15 + r() * 0.7) / N, 0.62 + r() * 0.5, r()]);
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { let a = 9, b = 9, c = null; const px = X / w, py = y / h, ci = Math.floor(px * N), cj = Math.floor(py * N); for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const q = C[((ci + di + N) % N) * N + (cj + dj + N) % N]; let dx = Math.abs(px - q[0]), dy = Math.abs(py - q[1]); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; c = q; } else if (d < b) b = d; }
        const e = Math.min(1, (b - a) * N * 3.2), v = (0.36 + 0.64 * e) * c[2] * (0.94 + r() * 0.12), o = (y * w + X) * 4; D[o] = Math.min(255, 146 * v + c[3] * 14); D[o + 1] = Math.min(255, 142 * v + c[3] * 8); D[o + 2] = Math.min(255, 133 * v); D[o + 3] = 255; }
      x.putImageData(id, 0, 0); });
    const kor = A.tuval(128, 128, korkulukCiz);
    for (const d of [tas, res, kur, kir, bet, kay, kor]) d.anisotropy = 4;
    M.kkTas = S({ color: '#ffffff', roughness: 0.95, map: tas }); M.kkResim = S({ color: '#ffffff', roughness: 0.78, map: res }); M.kkKursun = S({ color: '#ffffff', roughness: 0.52, metalness: 0.2, map: kur });
    M.kkKiremit = S({ color: '#ffffff', roughness: 0.86, map: kir }); M.kkBeton = S({ color: '#ffffff', roughness: 0.94, map: bet }); M.kkKaya = S({ color: '#ffffff', roughness: 0.97, map: kay });
    M.kkKorkuluk = S({ color: '#ffffff', roughness: 0.6, map: kor, alphaTest: 0.32, side: THREE.DoubleSide });
    // çevre ışığının yerden gelen payı çimen yeşilidir; kulenin altı deniz ve açık renk rıhtım: konsolun altı ve gölgeli beyaz yüzler yeşile çalmasın
    M.kkTas.color.setRGB(1.035, 0.975, 1.02); M.kkResim.color.setRGB(1.04, 0.965, 1.07); M.kkBeton.color.setRGB(1.03, 0.98, 1.03); M.kkKursun.color.setRGB(1.12, 1.07, 1.1);
  };
  O.GECE = [['kkTas', 0.3], ['kkResim', 0.28], ['kkKursun', 0.18], ['kkKiremit', 0.16], ['kkKorkuluk', 0.16], ['kkBeton', 0.12]];
  // gece aydınlatmasında (istanbul-isik.js) kulesi, suru ve kubbesiyle suya düşen yansıma
  const kaba = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1, w: x1 - x0, d: z1 - z0, h: y1 - y0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, t: 0 });

  /* ---------- yapı ---------- */
  O.yapi = function (M, tam, donem) {
    const g = new THREE.Group(), yeni = !donem, eski = donem && donem < 1832;   // 1832: II. Mahmud onarımı (dilimli kubbe ve bayrak direği)
    T = Toplayici(tam); T.yeni = yeni;
    T.icinde(yer(KX, SU, KZ), () => { kule(eski); if (!eski) { fenerKati(); giris(); } sur(); if (yeni) kucukFener(); adacik(yeni); });
    const { n, ag } = T.bitir(g, M); T = null;
    let bayrak = null;
    if (!eski) {   // direkte Türk bayrağı: hafif dalgalı
      const doku = typeof bayrakDokusu === 'function' ? bayrakDokusu() : null, bg = new THREE.PlaneGeometry(2.85, 1.9, 12, 2), p = bg.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.425) / 2.85; p.setZ(i, Math.sin(u * 7.2) * 0.17 * u); p.setY(i, p.getY(i) - u * u * 0.28); } bg.translate(1.425, 0, 0); bg.computeVertexNormals();
      bayrak = new THREE.Mesh(bg, new THREE.MeshStandardMaterial(doku ? { map: doku, emissiveMap: doku, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.9 } : { color: '#e30a17', emissive: '#e30a17', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.9 }));
      bayrak.position.set(KX + 0.12, SU + 32.0, KZ + 0.1); bayrak.rotation.y = -0.5; bayrak.userData.ayri = true; g.add(bayrak);
    }
    g.userData.isik = { ag, kaba: [kaba(KX - H, KX + H, 0, 15.4, KZ - H, KZ + H), kaba(-13.3, 4.1, 0, 7.9, -6.9, 8.9)], kubbe: eski ? null : { t: 1, w: 7.4, d: 7.4, h: 4.6, cx: KX, cz: KZ, y0: 18.6 + SU, y1: 23.2 + SU }, tepe: 15.4 };
    /* çarpışma: [en, üst, derinlik, x, z, alt] (yerel metre). Kule, balkon, kubbe basamakları, direk; dört sur (avlu boş: dron içine inebilir); giriş yapısı;
       küçük fener; parapet, rıhtım, iskele ve taş dolgu */
    const kati = [], k = (x0, x1, z0, z1, y0, y1) => kati.push([x1 - x0, y1 + SU, z1 - z0, (x0 + x1) / 2 + KX, (z0 + z1) / 2 + KZ, y0 + SU]), kk = (r, y0, y1) => k(-r, r, -r, r, y0, y1);
    kk(H, -3, 13.6);
    if (eski) { kk(H, 13.6, 15.5); kk(2.3, 15.5, 17); kk(1.3, 17, 19.2); kk(0.5, 19.2, 21); } else { kk(4.2, 12.9, 13.6); kk(4.95, 13.6, 14.2); kk(3.5, 14.2, 18.7); kk(3.5, 18.7, 20.0); kk(2.9, 20, 20.9); kk(2.2, 20.9, 21.8); kk(1.65, 21.8, 23.2); kk(2.15, 23.2, 23.52); kk(0.62, 23.52, 25.6); kk(0.22, 25.6, 34.7); kk(0.45, 34.7, 36.8); kk(0.18, 36.8, 39); }
    k(-14.26, -13.1, -3.29, 11.3, -3, 6.1); k(-14.26, -6, 10.1, 11.7, -3, 6.1); k(-6, 3.1, 10.8, 12.45, -3, 6.1); k(1.95, 3.06, 3.4, 11.2, -3, 6.1); k(-13.3, -3.3, -3.29, -2.2, -3, 6.1); k(-13.1, 1.9, 9.0, 10.9, 3.2, 3.45);
    if (!eski) { k(-14.8, 4.8, -8.98, -3.29, -3, 3.3); k(-14.8, 4.8, -7.7, -4.3, 3.3, 3.9); k(-14.8, 4.8, -6.6, -5.4, 3.9, 4.5); k(-7.2, -3.1, -11.05, -8.9, 3.0, 3.5); k(-6.2, -4.1, -11.05, -8.9, 3.5, 4.2); }
    if (yeni) {
      k(-22.6, -19.4, 18.3, 21.5, -3, 2.4); k(-22.1, -19.9, 18.8, 21, 2.4, 5.3); k(-21.8, -20.2, 19.1, 20.7, 5.3, 7.4);
      k(-2.4, 20, -19.7, 20.4, -3, DISZ); k(-8.3, -2.4, -16.4, 24, -3, DISZ); k(-21, -8.3, -12, 21.5, -3, DISZ); k(-7.9, -3.1, -27.2, -16.4, -3, DISZ);
      k(-3, 15, -15.9, -14.8, -1.1, 0); k(14, 15, -15.9, 18, -1.1, 0); k(-19.6, -18.2, -10.4, 17, -1.1, 0); k(-17, -5, 20.4, 22.2, -1.1, 0); k(-5, 10, 21.6, 23.6, -1.1, 0); k(-13.6, -8.4, -15, -13, -1.1, 0);
    } else k(-19, 15, -15.5, 21, -3, ZEM);
    const D = yeni ? TASU : ESK; k(Math.min(...D.map((p) => p[0])) + 2, Math.max(...D.map((p) => p[0])) - 2, Math.min(...D.map((p) => p[1])) + (yeni ? 8 : 3), Math.max(...D.map((p) => p[1])) - 2, -3, -1.6);
    return { g, ucgen: n, kati, bayrak, bayrakGece: 0.6, tekAg: true, iz: [[-15.3 + KX, 5 + KX, -9 + KZ, 12.6 + KZ]] };
  };
  window.IST_KIZKULESI = O;
})();
