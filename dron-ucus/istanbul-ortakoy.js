/* =====================================================================
   MAKET İSTANBUL: Ortaköy Camii (Büyük Mecidiye, 1854–1856, Nigoğos Balyan)
   Öğretmen (28 Ara 2026): "Minareler sivri uçlu değil de farklı bir yapıda ... iki şırınga gibi duruyor ... diğer kısımlarını da
   incelemeni istiyorum ... Birebir aynısını istiyorum. Üzerinde dur."
   Eski model yazılı kaynaktan kurulmuştu; bu dosya fotoğraftan ÖLÇÜLEREK yazıldı. Üç fotoğrafın kamerası birlikte çözüldü
   (deniz cephesi, batı köşesi, meydan), parçaların yeri ve boyu bu kameralardan okundu. Ölçek dayanağı: harimin iç açıklığı
   12,25 m (TDV İslâm Ansiklopedisi), dış genişlik ≈18,5 m. Ölçüler ±%3–5, gözle okunduğu için.
   Bakılan fotoğraflar (siteye konmadı): Joseolgon 2026 (CC BY 4.0), R. Prazeres DSCF5636 ve DSCF5547 (CC BY-SA 4.0),
   J. Franganillo 2025 (CC BY 4.0), SALT kartpostalı, Columbia Üniversitesi İstanbul belgeleme projesi.

   Yerel eksen (gerçek METRE): harimin merkezi 0,0; −z deniz (kıble), +z kara (avlu), +x güneybatı (hünkâr girişi), −x meydan.
   y = 0 deniz cephesinin kaidesi; harimin döşemesi 1,3 m, avlu zemini −0,55 m. Bütün yapı K katsayısıyla harita birimine çevrilir
   (öbür camiler gibi gerçeğin ≈2,4 katı; içi gezilen salon bu kabuğun içine sığar).

   Fotoğraftan ölçülemeyen, TAHMİN olan yerler: kuzeydoğu kanadının ağaç arkasında kalan son pencereleri, kasır çatılarının eğimi,
   avluya bakan iç yüzlerdeki pencerelerin tam yeri, çitin orta kapısı. Kitabe ve tuğra boş bırakıldı (uydurma yazı konmaz).
   ===================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, O = {};
  const K = 1.189, DOSEME = 1.3, ZEMIN = -0.55;
  O.K = K;
  O.KAT = (DOSEME - ZEMIN) * K;                    // harim döşemesinin avlu zemininden yüksekliği (harita birimi)
  O.KAPI = { w: 3.0, h: 4.0 };                     // taçkapı açıklığı (birim). Asıl kapı 1,83 × 2,83 m; dron geçsin diye 2,5 × 3,4 m
  O.HOL = { x: 6.6, z0: 11.2, z1: 20.0, H: 7.4 };  // taçkapı ile harim arasındaki giriş holü (birim)
  O.DIS_Z = 20.93;                                 // taçkapı duvarının dış yüzü (birim)
  O.MALZ = ['okTas', 'okTrav', 'okYiv', 'okPembe', 'okBeyaz', 'okKusak', 'okKursun', 'okAltin', 'okResim', 'okSebeke', 'okKoyu', 'okDoseme'];

  O.KES = ['okTas', 'okResim', 'okBeyaz', 'okSebeke', 'okPembe', 'okKursun', 'okKoyu'];   // kapı deliği açılan (istanbul-ic.js kapiKes) malzemeler

  /* ---------- toplayıcı: bütün parçalar malzeme başına tek ağda birikir ---------- */
  function Toplayici(tam) {
    const kova = new Map(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
    let ust = new THREE.Matrix4();
    const T = {
      tam, seg: (n) => (tam ? n : Math.max(5, Math.round(n * 0.6))),
      // grup dönüşümü içinde çiz
      icinde(m, fn) { const e = ust; ust = e.clone().multiply(m); fn(); ust = e; },
      ek(geo, ad, m) {
        const M4 = m ? ust.clone().multiply(m) : ust, g = geo.index ? geo.toNonIndexed() : geo;
        if (!g.attributes.normal) g.computeVertexNormals();
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ters = M4.determinant() < 0;
        _n3.getNormalMatrix(M4);
        if (!kova.has(ad)) kova.set(ad, { P: [], N: [], U: [] });
        const k = kova.get(ad), oz = ad === 'okResim' || ad === 'okSebeke' || ad === 'okKursun' || ad === 'okYiv';
        const ay = (a, b) => Math.abs(p.getX(a) - p.getX(b)) < 1e-6 && Math.abs(p.getY(a) - p.getY(b)) < 1e-6 && Math.abs(p.getZ(a) - p.getZ(b)) < 1e-6;
        for (let i = 0; i < p.count; i += 3) if (!ay(i, i + 1) && !ay(i + 1, i + 2) && !ay(i, i + 2)) {
          // doku izdüşümü üçgenin tamamı için tek eksenden: köşe köşe seçilirse yuvarlak gövdede 45°'de dikey bir leke oluşuyor
          _v.set(n.getX(i) + n.getX(i + 1) + n.getX(i + 2), n.getY(i) + n.getY(i + 1) + n.getY(i + 2), n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)).applyMatrix3(_n3); const ax = Math.abs(_v.x), ay2 = Math.abs(_v.y), az = Math.abs(_v.z), eks = ay2 > ax && ay2 > az ? 1 : ax > az ? 0 : 2;
          for (const j of ters ? [0, 2, 1] : [0, 1, 2]) {
          const q = i + j;
          _v.fromBufferAttribute(p, q).applyMatrix4(M4); const x = _v.x, y = _v.y, z = _v.z; k.P.push(x, y, z);
          _v.fromBufferAttribute(n, q).applyMatrix3(_n3).normalize(); k.N.push(_v.x, _v.y, _v.z);
          if (oz && u) k.U.push(u.getX(q), u.getY(q));
          else { const s = ad === 'okTrav' ? 1 / 6.5 : 1 / 13; k.U.push((eks === 0 ? z : x) * s, (eks === 1 ? z : y) * s); }
          }
        }
        if (g !== geo) g.dispose(); geo.dispose();
      },
      bitir(grup, M) {
        let n = 0;
        for (const [ad, k] of kova) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.U, 2));
          const m = new THREE.Mesh(g, M[ad]); m.name = ad; grup.add(m); n += k.P.length / 9;
        }
        return n;
      },
    };
    return T;
  }
  const yer = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
  const agac = (P, U) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };

  /* ---------- parça biçimleri ---------- */
  let T = null;
  const kutu = (w, h, d, x, y, z, ad, ry) => T.ek(new THREE.BoxGeometry(w, h, d), ad, yer(x, y + h / 2, z, ry || 0));
  const kutuAra = (x0, x1, y0, y1, z0, z1, ad) => kutu(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, ad);
  const sil = (r1, r2, h, x, y, z, ad, seg = 14, acik) => T.ek(new THREE.CylinderGeometry(r1, r2, h, T.seg(seg), 1, !!acik), ad, yer(x, y + h / 2, z));
  // torna: [[r, y], ...] aşağıdan yukarı; keskin köşelerde nokta ikiye ayrılır (silme kenarı yuvarlanmasın)
  function torna(pr, x, y, z, ad, seg = 16, dalga) {
    const q = [];
    pr.forEach((p, i) => {
      const a = pr[i - 1], b = pr[i + 1], v = new THREE.Vector2(Math.max(0, p[0]), p[1]); q.push(v);
      if (a && b) { let d = Math.abs(Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])); if (d > PI) d = 2 * PI - d; if (d > 0.6) q.push(v.clone()); }
    });
    const g = new THREE.LatheGeometry(q, T.seg(seg));
    if (dalga) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), Y = p.getY(i), f = dalga(Math.atan2(X, Z), Y); p.setX(i, X * f); p.setZ(i, Z * f); } }
    T.ek(g, ad, yer(x, y, z));
  }
  // çelenk (örgü) bilezik: boncuk boncuk kabaran halka; R işlev olabilir (sekizgen şerefe için)
  function celenk(R, r, n, x, y, z, ad, seg) {
    const tu = n * 2, g = new THREE.TorusGeometry(1, 0.0001, T.tam ? 6 : 4, tu), p = g.attributes.position, ra = T.tam ? 6 : 4, P = [];
    const nokta = (i, j) => { const a = i / tu * 2 * PI, b = j / ra * 2 * PI, rr = r * (0.55 + 0.62 * Math.abs(Math.sin(a * n / 2))), RR = (typeof R === 'function' ? R(a) : R) + Math.cos(b) * rr; return [Math.sin(a) * RR, Math.sin(b) * rr, Math.cos(a) * RR]; };
    for (let i = 0; i < tu; i++) for (let j = 0; j < ra; j++) { const A = nokta(i, j), B = nokta(i + 1, j), C = nokta(i + 1, j + 1), D = nokta(i, j + 1); P.push(...A, ...B, ...C, ...A, ...C, ...D); }
    g.dispose(); void p; T.ek(agac(P), ad, yer(x, y, z));
  }
  // silme: [[dışa, y], ...] kesiti plan yolunca süpürülür, köşeler gönye. Yol: dış yüz (dz, −dx) yönünde kalacak sırada
  function silme(pr, yol, kapali, ad) {
    const n = yol.length, P = [], uz = (i) => yol[(i + n) % n], sg = kapali ? n : n - 1;
    const nor = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
    const of = yol.map((p, i) => {
      const n1 = kapali || i > 0 ? nor(uz(i - 1), p) : null, n2 = kapali || i < n - 1 ? nor(p, uz(i + 1)) : null;
      if (!n1) return n2; if (!n2) return n1; const k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return k < 0.05 ? n1 : [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
    });
    for (let s = 0; s < sg; s++) {
      const a = s, b = (s + 1) % n;
      for (let i = 0; i < pr.length - 1; i++) {
        const N = (k, j) => [yol[k][0] + of[k][0] * pr[j][0], pr[j][1], yol[k][1] + of[k][1] * pr[j][0]];
        const A = N(a, i), A2 = N(a, i + 1), B = N(b, i), B2 = N(b, i + 1); P.push(...A, ...A2, ...B, ...B, ...A2, ...B2);
      }
    }
    T.ek(agac(P), ad);
  }
  // kemerli açıklığın dış çizgisi: w genişlik, h toplam yükseklik, f kemer oku (yarım daire: w/2), t dışa pay
  function kemerYol(w, h, f, seg, t = 0) {
    const R = (w * w / 4 + f * f) / (2 * f), cy = h - R, a = Math.asin(Math.min(1, w / 2 / R)), L = [[-w / 2 - t, 0]];
    const y0 = h - f, RR = R + t; if (f >= w / 2 - 1e-6) L.push([-w / 2 - t, y0]);
    for (let i = 0; i <= seg; i++) { const b = -a + 2 * a * i / seg; L.push([Math.sin(b) * RR, cy + Math.cos(b) * RR]); }
    if (f >= w / 2 - 1e-6) L.push([w / 2 + t, y0]); L.push([w / 2 + t, 0]);
    return L;
  }
  // kemer çerçevesi (söve + kemer taşı): duvardan d kadar taşan bant
  function cerceve(w, h, f, t, d, x, y, z, ad, seg = 12, ry) {
    seg = T.seg(seg); const a = kemerYol(w, h, f, seg), b = kemerYol(w, h, f, seg, t), P = [];
    for (let i = 0; i < a.length - 1; i++) {
      const [ax, ay] = a[i], [bx, by] = a[i + 1], [cx, cy] = b[i], [ex, ey] = b[i + 1];
      P.push(ax, ay, d, bx, by, d, cx, cy, d, cx, cy, d, bx, by, d, ex, ey, d);            // ön yüz
      P.push(cx, cy, d, ex, ey, d, cx, cy, 0, cx, cy, 0, ex, ey, d, ex, ey, 0);            // dış kalınlık
      P.push(ax, ay, 0, bx, by, 0, ax, ay, d, ax, ay, d, bx, by, 0, bx, by, d);            // iç kalınlık
    }
    T.ek(agac(P), ad, yer(x, y, z, ry || 0));
  }
  // halka dilimi (büyük kemer): önden görünen bant, üst ve alt yüzleri; malzemeler ayrı verilebilir
  function yay(cy, r0, r1, z0, z1, a0, a1, seg, on, ust, alt) {
    seg = T.seg(seg); const F = [], U = [], D = [], n = (r, a, z) => [Math.sin(a) * r, cy + Math.cos(a) * r, z];
    for (let i = 0; i < seg; i++) {
      const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg;
      F.push(...n(r0, b, z1), ...n(r1, b, z1), ...n(r0, a, z1), ...n(r0, a, z1), ...n(r1, b, z1), ...n(r1, a, z1));
      U.push(...n(r1, a, z1), ...n(r1, b, z1), ...n(r1, a, z0), ...n(r1, a, z0), ...n(r1, b, z1), ...n(r1, b, z0));
      D.push(...n(r0, a, z0), ...n(r0, b, z0), ...n(r0, a, z1), ...n(r0, a, z1), ...n(r0, b, z0), ...n(r0, b, z1));
    }
    if (on) T.ek(agac(F), on); if (alt) T.ek(agac(D), alt);
    if (ust) { const uv = []; for (let i = 0; i < seg; i++) uv.push(0, i, 0, i + 1, 1, i, 1, i, 0, i + 1, 1, i + 1); T.ek(agac(U, uv), ust); }
  }

  /* ---------- resim atlası: kabartma, pencere ve kafesler tek dokuda (tek çizim çağrısı) ----------
     Karo: ad → [x, y, w, h] (1024'lük tuval; tam kademede iki kat çözünürlük). Çizim işlevi 0..w, 0..h içinde çalışır. */
  const KARO = {
    ustPencere: [0, 0, 160, 400], altPencere: [164, 0, 160, 372], ayakUst: [328, 0, 128, 392], ayakAlt: [460, 0, 128, 404], kuleOn: [592, 0, 132, 264], kasirUst: [746, 0, 90, 200], kasirAlt: [840, 0, 90, 200],
    kapiKanat: [934, 0, 86, 116], pencereKafes: [934, 120, 86, 112], aralik: [592, 268, 44, 240], aralikUst: [640, 268, 44, 200], ahsapKapi: [688, 268, 70, 150], rozetBlok: [762, 268, 60, 60], rozetKasnak: [826, 268, 100, 92],
    dis: [930, 268, 40, 40], petekKapi: [974, 268, 46, 110], buyukRozet: [762, 380, 170, 170], yelpaze: [0, 408, 300, 130], yarimAlinlik: [304, 408, 150, 78], serefe: [458, 412, 130, 116], timpanUcgen: [0, 544, 220, 100], kitabe: [224, 544, 190, 60], tac: [418, 544, 190, 80],
    tekneYan: [612, 544, 140, 60], sagirPencere: [0, 650, 160, 372], timpan: [166, 650, 420, 120], yaprak: [600, 650, 72, 150],
  };
  function resimCiz(x, k) {
    const cizgi = (r, w) => { x.strokeStyle = r; x.lineWidth = w; };
    const karo = (ad, fn) => { const [a, b, w, h] = KARO[ad]; x.save(); x.beginPath(); x.rect(a - 1, b - 1, w + 2, h + 2); x.clip(); x.translate(a, b); fn(w, h); x.restore(); };
    let t = 4711; const rnd = () => (t = (t * 16807) % 2147483647) / 2147483647;
    const TAS = '#e0d5be', ACIK = '#f1ead9', GOLGE = 'rgba(92,76,52,', ISIK = 'rgba(255,250,236,';
    const tas = (w, h, r = TAS) => { x.fillStyle = r; x.fillRect(-2, -2, w + 4, h + 4); for (let i = 0; i < w * h / 60; i++) { x.fillStyle = rnd() < 0.55 ? GOLGE + (0.03 + rnd() * 0.06) + ')' : ISIK + (0.05 + rnd() * 0.08) + ')'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 2); } };
    // kabartma çizgi: koyu gölge altta-sağda, açık ışık üstte-solda
    const kab = (yol, w = 2.4) => { x.save(); x.translate(0.9, 1.1); cizgi(GOLGE + '0.62)', w + 0.7); x.beginPath(); yol(); x.stroke(); x.restore(); cizgi('#f6f0e2', w); x.beginPath(); yol(); x.stroke(); };
    const oyuk = (X, Y, w, h) => { x.fillStyle = GOLGE + '0.16)'; x.fillRect(X, Y, w, h); x.fillStyle = GOLGE + '0.45)'; x.fillRect(X, Y, w, 2); x.fillRect(X, Y, 2, h); x.fillStyle = ISIK + '0.55)'; x.fillRect(X, Y + h - 2, w, 2); x.fillRect(X + w - 2, Y, 2, h); };
    const daire = (a, b, r) => { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); };
    const cicek = (cx, cy, r, n) => {
      x.fillStyle = GOLGE + '0.16)'; x.beginPath(); x.arc(cx + r * 0.03, cy + r * 0.05, r * 1.02, 0, 7); x.fill();
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + PI / n, q = r * Math.min(0.4, 2.05 / n), u = r * 0.42; x.save(); x.translate(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58); x.rotate(a);
        x.fillStyle = GOLGE + '0.55)'; x.beginPath(); x.ellipse(0, 0, u * 1.04, q * 1.05, 0, 0, 7); x.fill();
        const g = x.createRadialGradient(u * 0.25, 0, q * 0.1, 0, 0, u); g.addColorStop(0, '#fbf6ea'); g.addColorStop(0.6, '#eadfc9'); g.addColorStop(1, '#c3b595'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, u * 0.97, q * 0.92, 0, 0, 7); x.fill();
        x.strokeStyle = GOLGE + '0.35)'; x.lineWidth = Math.max(0.8, r * 0.03); x.beginPath(); x.moveTo(-u * 0.6, 0); x.lineTo(u * 0.5, 0); x.stroke(); x.restore(); }
      x.fillStyle = GOLGE + '0.6)'; x.beginPath(); x.arc(cx, cy, r * 0.25, 0, 7); x.fill(); x.fillStyle = '#f3ecdc'; x.beginPath(); x.arc(cx, cy, r * 0.19, 0, 7); x.fill();
    };
    const cam = (w, h, a = '#39444d', b = '#1b2127') => { const g = x.createLinearGradient(0, 0, w * 0.5, h); g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, '#2a3138'); x.fillStyle = g; x.fillRect(-2, -2, w + 4, h + 4); };

    // üst pencere: krem-sarı demir çubuklar; iki dar kenar, üç geniş göz, gözlerin başı kemerli; tepede halka içinde altı köşeli yıldız
    karo('ustPencere', (w, h) => {
      cam(w, h); const r = w / 2, C = '#d8cd98', D = '#857b50', V = [0.115, 0.375, 0.635, 0.885], y0 = w * 0.55, H = h - 2;
      x.fillStyle = 'rgba(196,186,156,0.2)'; x.fillRect(w * 0.42, h * 0.72, w * 0.1, h * 0.28); x.fillStyle = 'rgba(150,170,190,0.14)'; x.fillRect(w * 0.64, h * 0.3, w * 0.24, h * 0.4);
      const cz = (f, q) => { cizgi(D, q + 1.6); x.beginPath(); f(); x.stroke(); cizgi(C, q); x.beginPath(); f(); x.stroke(); };
      cz(() => { x.arc(r, r, r - 2.5, PI, 0); x.lineTo(w - 2.5, H); x.moveTo(2.5, r); x.lineTo(2.5, H); for (const a of V) { x.moveTo(w * a, y0); x.lineTo(w * a, H); } x.moveTo(0, H - 2); x.lineTo(w, H - 2); }, 5);
      cz(() => { for (let i = 0; i < 4; i++) { const y = w * (0.88 + i * 0.43); x.moveTo(0, y); x.lineTo(w, y); } }, 4.6);
      cz(() => { for (let i = 0; i < 3; i++) { const a = V[i] * w, b = V[i + 1] * w; x.moveTo(a, y0); x.arc((a + b) / 2, y0, (b - a) / 2, PI, 0); } }, 4.6);
      cz(() => { x.moveTo(w * V[0], y0); x.bezierCurveTo(w * 0.12, w * 0.3, w * 0.28, w * 0.13, r, w * 0.13); x.bezierCurveTo(w * 0.72, w * 0.13, w * 0.88, w * 0.3, w * V[3], y0); x.moveTo(r, 0); x.lineTo(r, w * 0.24); for (const q of [-1, 1]) { x.moveTo(r + q * w * 0.09, w * 0.29); x.lineTo(r + q * w * 0.24, w * 0.17); } }, 4.2);
      cz(() => { daire(r, w * 0.33, w * 0.095); daire(w * 0.14, w * 0.19, w * 0.045); daire(w * 0.86, w * 0.19, w * 0.045); }, 4.2);
      x.fillStyle = C; for (let q = 0; q < 2; q++) { x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + q * PI / 3 + PI / 6; x[i ? 'lineTo' : 'moveTo'](r + Math.cos(a) * w * 0.075, w * 0.33 + Math.sin(a) * w * 0.075); } x.fill(); } x.fillStyle = '#232a31'; x.beginPath(); x.arc(r, w * 0.33, w * 0.03, 0, 7); x.fill();
      cizgi(C, 4); x.strokeRect(w * 0.42, w * 2.19, w * 0.17, w * 0.17);
    });
    // alt pencere kafesi: kıvrımlı demir dantel (krem boya)
    const kafes = (w, h, zemin) => {
      cam(w, h, zemin[0], zemin[1]); const C = '#e9e0c8', D = '#6f654f', W = w / 100, y0 = 2 * W;
      const cz = (f, q) => { x.save(); x.lineCap = 'round'; x.translate(0.6 * W, 0.9 * W); cizgi(D, q * W * 1.2); x.beginPath(); f(); x.stroke(); x.restore(); x.lineCap = 'round'; cizgi(C, q * W * 1.2); x.beginPath(); f(); x.stroke(); };
      // sarmal: (a, b) merkezli, sx yönüne kıvrılan ince spiral
      const sar = (a, b, r, sx, sy) => { for (let i = 0; i <= 14; i++) { const t2 = i / 14 * 2.6 * PI, q = r * (1 - i / 17), X = a + sx * Math.cos(t2) * q, Y = b + sy * Math.sin(t2) * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } };
      cz(() => { for (const a of [0.03, 0.19, 0.81, 0.97]) { x.moveTo(w * a, y0); x.lineTo(w * a, h); } x.moveTo(0, h - 2 * W); x.lineTo(w, h - 2 * W); }, 3);
      const Y0 = y0, H = h - Y0 - 2 * W, m = Y0 + H / 2, cx = w / 2, bx = w * 0.27;
      // orta: iç içe geçen iki baklava zinciri, göbekte dört yapraklı halka, uçlarda kalp kıvrımlar
      cz(() => { const n = 4, ad = H * 0.62 / n, u = m - H * 0.31; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { x.moveTo(cx - s * bx * 0.9, u + i * ad); x.lineTo(cx + s * bx * 0.9, u + (i + 1) * ad); } for (const s of [-1, 1]) { x.moveTo(cx + s * bx, u); x.lineTo(cx + s * bx, u + H * 0.62); } }, 2.7);
      cz(() => { daire(cx, m, bx * 0.62); }, 3); x.fillStyle = zemin[1]; x.beginPath(); x.arc(cx, m, bx * 0.5, 0, 7); x.fill(); cz(() => { for (let q = 0; q < 4; q++) { const a = q * PI / 2; daire(cx + Math.cos(a) * bx * 0.26, m + Math.sin(a) * bx * 0.26, bx * 0.23); } }, 2.2);
      for (const sy of [-1, 1]) cz(() => { const e = m + sy * H * 0.405; for (const sx of [-1, 1]) { sar(cx + sx * bx * 0.45, e, bx * 0.4, sx, sy); sar(cx + sx * bx * 0.5, e - sy * H * 0.062, bx * 0.3, -sx, -sy); x.moveTo(cx, e + sy * H * 0.07); x.lineTo(cx + sx * bx * 0.85, e + sy * H * 0.01); } x.moveTo(cx, m + sy * H * 0.31); x.lineTo(cx, m + sy * H * 0.49); }, 2.4);
      const nk = Math.max(4, Math.round(H / (w * 0.2))); for (const a of [0.11, 0.89]) cz(() => { for (let i = 0; i < nk; i++) { const cy = Y0 + H * (i + 0.5) / nk, q = H / nk; if (i % 2) daire(w * a, cy, w * 0.052); else { x.moveTo(w * a, cy - q * 0.46); x.lineTo(w * (a + 0.055), cy); x.lineTo(w * a, cy + q * 0.46); x.lineTo(w * (a - 0.055), cy); x.closePath(); } } }, 2);
    };
    /* alt pencerelerin dökme demir şebekesi: 2026 fotoğrafından çizildi (genişlik 100 birim; ortası, altı üstüyle aynalı). Ortada altı yapraklı
       gül, çevresinde birbirine geçen iki kuşak, yanlarda çift sarmal, üstte ve altta kıvrımlar; kenarda uzun altıgen zinciri, kemerde dal kıvrımları */
    karo('altPencere', (w, h) => {
      cam(w, h, '#34383a', '#1a1d1f'); const W = w / 100, C = '#ebe3cd', D = '#5f5744', H = h / W, o = 48, a0 = 62, a1 = H - 12, m = (a0 + a1) / 2;
      const cz = (f, q) => { x.lineJoin = 'round'; x.lineCap = 'round'; for (const [k, r] of [[1.1, D], [0, C]]) { x.save(); x.scale(W, W); x.translate(k * 0.7, k); cizgi(r, q); x.beginPath(); f(); x.stroke(); x.restore(); } };
      const sar = (a, b, r, sx, sy, t0 = 0, tur = 2.7) => { for (let i = 0; i <= 18; i++) { const t2 = t0 + i / 18 * tur * PI, q = r * (1 - i / 21), X = a + sx * Math.cos(t2) * q, Y = b + sy * Math.sin(t2) * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } };
      const alti = (x0, x1, y0, y1, dik) => { if (dik) { const c = (x0 + x1) / 2, q = (x1 - x0) * 0.5; x.moveTo(c, y0); x.lineTo(x1, y0 + q); x.lineTo(x1, y1 - q); x.lineTo(c, y1); x.lineTo(x0, y1 - q); x.lineTo(x0, y0 + q); x.closePath(); } else { const c = (y0 + y1) / 2, q = (y1 - y0) * 0.6; x.moveTo(x0, c); x.lineTo(x0 + q, y0); x.lineTo(x1 - q, y0); x.lineTo(x1, c); x.lineTo(x1 - q, y1); x.lineTo(x0 + q, y1); x.closePath(); } };
      // çerçeve ve kuşaklar
      cz(() => { x.moveTo(1.5, H); x.lineTo(1.5, o); x.arc(50, 50, 48.5, PI, 0); x.lineTo(98.5, H); x.moveTo(13.5, H); x.lineTo(13.5, o); x.moveTo(86.5, H); x.lineTo(86.5, o); x.moveTo(13.5, 50); x.arc(50, 50, 36.5, PI, 0); for (const y of [o, a0, a1, H - 1.5]) { x.moveTo(1.5, y); x.lineTo(98.5, y); } }, 3);
      cz(() => { for (const y of [o + 2.8, a1 + 2.4]) for (const q of [16, 52]) alti(q, q + 32, y, y + (y < 100 ? 8.6 : 6.4)); const n = 6, k = (a1 - o) / n; for (const q of [3.6, 88.6]) for (let i = 0; i < n; i++) alti(q, q + 7.8, o + i * k + 1.5, o + (i + 1) * k - 1.5, true); }, 1.9);
      // kemer: dışta altıgen halka, içte dal kıvrımları
      cz(() => { for (let i = 0; i < 6; i++) { const a = PI + (i + 0.08) / 6 * PI, b = PI + (i + 0.92) / 6 * PI, c = (a + b) / 2, P = (t2, r) => [50 + Math.cos(t2) * r, 50 + Math.sin(t2) * r]; x.moveTo(...P(a, 42.5)); x.lineTo(...P(a + 0.09, 45.6)); x.arc(50, 50, 45.6, a + 0.09, b - 0.09); x.lineTo(...P(b, 42.5)); x.lineTo(...P(b - 0.09, 39.4)); x.arc(50, 50, 39.4, b - 0.09, a + 0.09, true); x.closePath(); } }, 1.8);
      cz(() => { x.moveTo(50, 49); x.lineTo(50, 15); for (const q of [-1, 1]) { sar(50 + q * 27, 42.5, 6, q, -1); sar(50 + q * 23.5, 29, 5.6, q, -1); sar(50 + q * 14, 20.5, 5.4, q, -1); sar(50 + q * 5.6, 18, 3.6, -q, -1); x.moveTo(50, 48); x.quadraticCurveTo(50 + q * 14, 47, 50 + q * 21, 42.5); x.moveTo(50 + q * 3, 46); x.quadraticCurveTo(50 + q * 14, 40, 50 + q * 18, 30); x.moveTo(50, 40); x.quadraticCurveTo(50 + q * 8, 32, 50 + q * 8.8, 21); x.moveTo(50, 46); x.quadraticCurveTo(50 + q * 9, 41, 50 + q * 5, 31); x.quadraticCurveTo(50 + q * 2, 38, 50, 46); } }, 1.9);
      // göbek gülü ve çevresindeki iki kuşak
      cz(() => { for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), t2 = Math.sin(a); x.moveTo(50 + c * 4, m + t2 * 4); x.ellipse(50 + c * 9.2, m + t2 * 9.2, 5.4, 4, a, PI, 3 * PI); } }, 1.9);
      cz(() => { x.moveTo(50 + 16.5, m); x.arc(50, m, 16.5, 0, 2 * PI); for (const u of [-1, 1]) for (const q of [-1, 1]) { x.moveTo(50 + q * 19.5, m); x.bezierCurveTo(50 + q * 19.5, m + u * 15, 50 + q * 6, m + u * 17, 50, m + u * 20); x.quadraticCurveTo(50 - q * 7, m + u * 24, 50 - q * 3.5, m + u * 31); } }, 2.4);
      for (const u of [-1, 1]) {
        cz(() => { for (const q of [-1, 1]) {
          sar(50 + q * 5.6, m + u * 29, 4, -q, u); x.moveTo(50 + q * 9.5, m + u * 27); x.quadraticCurveTo(50 + q * 15, m + u * 24, 50 + q * 23, m + u * 30); sar(50 + q * 21, m + u * 32, 3, q, -u, 0, 1.6);
          x.moveTo(50 + q * 26.5, m + u * 18); x.lineTo(50 + q * 26.5, m + u * 56); x.moveTo(50 + q * 16.5, m + u * 33); x.lineTo(50 + q * 16.5, m + u * 56);
          sar(50 + q * 27, m + u * 6.8, 6, -q, u, 0, 2.5); x.moveTo(50 + q * 21, m + u * 1); x.quadraticCurveTo(50 + q * 21, m + u * 15, 50 + q * 31, m + u * 15); x.quadraticCurveTo(50 + q * 35, m + u * 17, 50 + q * 34, m + u * 20);
          // üst ve alt kıvrımlar
          sar(50 + q * 27.5, m + u * 67.5, 7.6, -q, u); sar(50 + q * 14.5, m + u * 66.5, 4.6, q, u); x.moveTo(50 + q * 34, m + u * 60); x.quadraticCurveTo(50 + q * 35, m + u * 55, 50 + q * 28, m + u * 56); x.lineTo(50 + q * 10, m + u * 56); x.quadraticCurveTo(50 + q * 5, m + u * 57, 50 + q * 4, m + u * 62);
          x.moveTo(50 + q * 10, m + u * 62); x.quadraticCurveTo(50 + q * 5, m + u * 70, 50, m + u * 72);
          // orta sütunçe
          x.moveTo(50 + q * 6.5, m + u * 57); x.lineTo(50 + q * 6.5, m + u * 36); x.moveTo(50 - q * 5, m + u * 54); x.lineTo(50 + q * 5, m + u * 41); x.moveTo(50 + q * 6.5, m + u * 36); x.quadraticCurveTo(50 + q * 2, m + u * 36, 50, m + u * 40);
        } x.moveTo(50, m + u * 63); x.lineTo(50, m + u * 75); }, 2.1);
      }
    });
    karo('kasirAlt', (w, h) => kafes(w, h, ['#b3a182', '#85765d'])); karo('pencereKafes', (w, h) => kafes(w, h, ['#1d1f20', '#0f1011']));
    // sağır (kör) pencere: kıble ortası, mihrap arkası
    karo('sagirPencere', (w, h) => { tas(w, h, '#d9cdb2'); for (let y = 0; y < h; y += 34) { x.fillStyle = GOLGE + '0.13)'; x.fillRect(0, y, w, 1.2); for (let X = (y / 34 % 2) * 30; X < w; X += 62) x.fillRect(X, y, 1.2, 34); } const g = x.createLinearGradient(0, 0, 0, w * 0.5); g.addColorStop(0, GOLGE + '0.35)'); g.addColorStop(1, GOLGE + '0)'); x.fillStyle = g; x.fillRect(0, 0, w, w * 0.5); });
    // kasır üst pencere: kahverengi ahşap kanat, üç sıra ikişer cam
    karo('kasirUst', (w, h) => { cam(w, h, '#4d565b', '#20262a'); x.fillStyle = 'rgba(215,212,200,0.35)'; x.fillRect(w * 0.08, h * 0.28, w * 0.2, h * 0.7); cizgi('#5b2f18', 9); x.strokeRect(2, 2, w - 4, h - 4); cizgi('#6d3a1e', 6); for (const y of [0.36, 0.69]) { x.beginPath(); x.moveTo(0, h * y); x.lineTo(w, h * y); x.stroke(); } cizgi('#6d3a1e', 3.6); for (const a of [0.36, 0.64]) { x.beginPath(); x.moveTo(w * a, 0); x.lineTo(w * a, h); x.stroke(); } });
    karo('ahsapKapi', (w, h) => { x.fillStyle = '#5a2d17'; x.fillRect(0, 0, w, h); for (const a of [0, 0.5]) for (const [y, q] of [[0.04, 0.26], [0.34, 0.28], [0.66, 0.3]]) { x.fillStyle = '#6f3b20'; x.fillRect(w * (a + 0.07), h * y, w * 0.36, h * q); cizgi('#3a1b0c', 2); x.strokeRect(w * (a + 0.07), h * y, w * 0.36, h * q); } x.fillStyle = '#2c1508'; x.fillRect(w / 2 - 1.5, 0, 3, h); });
    // köşe ayağı, üst kat: üç kuşak arası iki kafesli pano ve altta yıldızlı küçük pano
    karo('ayakUst', (w, h) => {
      tas(w, h); for (const a of [0.02, 0.86]) { x.fillStyle = ISIK + '0.35)'; x.fillRect(w * a, 0, w * 0.12, h); x.fillStyle = GOLGE + '0.4)'; x.fillRect(w * a + (a < 0.5 ? w * 0.12 : -2), 0, 2, h); }
      const pano = (y, H) => { oyuk(w * 0.26, y, w * 0.48, H); }, cx = w / 2;
      pano(h * 0.045, h * 0.56); const u0 = h * 0.06, u1 = h * 0.585, W = w * 0.2;
      kab(() => { for (let i = 0; i < 4; i++) { const y = u0 + (u1 - u0) * (0.32 + i * 0.09), q = (u1 - u0) * 0.09; for (const o of [0, 0.5]) for (const z of [-1, 1]) { x.moveTo(cx - W * z, y + q * o); x.lineTo(cx + W * z, y + q * (o + 1)); } } }, 1.3);
      const sar = (a, b, r, sx, sy) => { for (let i = 0; i <= 12; i++) { const t2 = i / 12 * 2.5 * PI, q = r * (1 - i / 15), X = a + sx * Math.cos(t2) * q, Y = b + sy * Math.sin(t2) * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } };
      for (const [yy, s] of [[u0 + (u1 - u0) * 0.16, 1], [u0 + (u1 - u0) * 0.84, -1]]) { kab(() => { for (const q of [-1, 1]) { sar(cx + q * W * 0.46, yy - s * 13, W * 0.42, q, s); sar(cx + q * W * 0.5, yy + s * 10, W * 0.4, q, -s); x.moveTo(cx, yy - s * 24); x.quadraticCurveTo(cx + q * W, yy - s * 26, cx + q * W * 0.95, yy - s * 6); x.moveTo(cx, yy + s * 27); x.lineTo(cx + q * W * 0.95, yy + s * 14); } daire(cx, yy, W * 0.2); }, 1.8); }
      pano(h * 0.76, h * 0.17); const sy = h * 0.845; kab(() => { for (let q = 0; q < 2; q++) for (let i = 0; i <= 3; i++) { const a = i * 2 * PI / 3 + q * PI / 3 + PI / 6, X = cx + Math.cos(a) * W * 0.8, Y = sy + Math.sin(a) * W * 0.8; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } daire(cx, sy, W * 0.95); daire(cx, sy, W * 0.28); }, 2);
    });
    // köşe ayağı, alt kat: üstte yarım ay, ortada halka, altta yay (hafif kabartma)
    karo('ayakAlt', (w, h) => {
      tas(w, h, '#e5dac4'); for (const a of [0.02, 0.86]) { x.fillStyle = ISIK + '0.32)'; x.fillRect(w * a, 0, w * 0.12, h); x.fillStyle = GOLGE + '0.34)'; x.fillRect(w * a + (a < 0.5 ? w * 0.12 : -2), 0, 2, h); }
      const cx = w / 2; kab(() => { x.moveTo(cx - w * 0.2, h * 0.07); x.lineTo(cx + w * 0.2, h * 0.07); x.moveTo(cx + w * 0.17, h * 0.1); x.arc(cx, h * 0.1, w * 0.17, 0, PI); x.lineTo(cx + w * 0.17, h * 0.1); x.moveTo(cx + w * 0.17, h * 0.88); x.arc(cx, h * 0.88, w * 0.17, 0, PI, true); x.lineTo(cx + w * 0.17, h * 0.88); }, 2);
      kab(() => { daire(cx, h * 0.48, w * 0.19); daire(cx, h * 0.48, w * 0.14); }, 1.8);
      for (let y = 0; y < h; y += 26) { x.fillStyle = GOLGE + '0.12)'; x.fillRect(0, y, w, 1); }
    });
    karo('aralik', (w, h) => { tas(w, h, '#ddd1b8'); for (const y of [0.1, 0.5, 0.9]) for (const s of [0, 9, 18]) kab(() => { const cy = h * y, H = 26 - s; x.moveTo(w / 2, cy - H); x.lineTo(w * 0.14 + s * 0.3, cy); x.lineTo(w / 2, cy + H); x.lineTo(w * 0.86 - s * 0.3, cy); x.closePath(); }, 1.6); });
    karo('aralikUst', (w, h) => { tas(w, h, '#cdbfa1'); for (const [a, b] of [[0.03, 0.25], [0.36, 0.29], [0.72, 0.25]]) oyuk(w * 0.18, h * a, w * 0.64, h * b); });
    // köşe kulesinin yüzü: madalyon, defne çelengi, istiridye
    karo('kuleOn', (w, h) => {   // 1,3 × 2,6 m: yukarıda madalyon (y 19,98), altında defne çelengi ve istiridye
      tas(w, h); const cx = w / 2, U = w / 1.3, my = h - 1.74 * U; oyuk(w * 0.14, my - U * 0.5, w * 0.72, h - my + U * 0.42);
      kab(() => { daire(cx, my, U * 0.48); }, 3); for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI; kab(() => { daire(cx + Math.cos(a) * U * 0.43, my + Math.sin(a) * U * 0.43, 2.4); }, 1.4); } cicek(cx, my, U * 0.25, 10);
      for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 9; i++) { const a = PI * (0.06 + i * 0.11), q = U * (0.56 + r2 * 0.08); x.fillStyle = GOLGE + '0.6)'; x.beginPath(); x.ellipse(cx + Math.cos(a) * q + 1, my + U * 0.12 + Math.sin(a) * q + 1.4, 8, 4.4, a + PI / 2, 0, 7); x.fill(); x.fillStyle = r2 % 2 ? '#e9dfc9' : '#f5efe1'; x.beginPath(); x.ellipse(cx + Math.cos(a) * q, my + U * 0.12 + Math.sin(a) * q, 7, 3.6, a + PI / 2, 0, 7); x.fill(); }
      const iy = h - U * 0.22; x.fillStyle = GOLGE + '0.35)'; x.beginPath(); x.arc(cx, iy, U * 0.32, PI, 0); x.fill(); for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) / 9 * PI; kab(() => { x.moveTo(cx + Math.cos(a) * U * 0.08, iy + Math.sin(a) * U * 0.08); x.lineTo(cx + Math.cos(a) * U * 0.28, iy + Math.sin(a) * U * 0.28); }, 4.4); } kab(() => { x.arc(cx, iy, U * 0.33, PI, 0); }, 2.4);
    });
    karo('yarimAlinlik', (w, h) => { tas(w, h, '#d6cab0'); x.fillStyle = GOLGE + '0.32)'; x.beginPath(); x.arc(w / 2, h, w * 0.33, PI, 0); x.fill(); kab(() => { x.arc(w / 2, h, w * 0.33, PI, 0); }, 3); for (let i = 0; i < 17; i++) { const a = PI + (i + 0.5) / 17 * PI; kab(() => { x.moveTo(w / 2 + Math.cos(a) * w * 0.37, h + Math.sin(a) * w * 0.37); x.lineTo(w / 2 + Math.cos(a) * w * 0.46, h + Math.sin(a) * w * 0.46); }, 3); } });
    karo('rozetBlok', (w, h) => { tas(w, h); oyuk(4, 4, w - 8, h - 8); cicek(w / 2, h / 2, w * 0.36, 8); });
    karo('rozetKasnak', (w, h) => { tas(w, h, '#d8ccb2'); x.fillStyle = GOLGE + '0.3)'; x.fillRect(0, 0, w, h * 0.16); cicek(w / 2, h * 0.57, w * 0.4, 8); });
    karo('buyukRozet', (w, h) => { tas(w, h, '#cfc2a6'); oyuk(4, 4, w - 8, h - 8); const c = w / 2; kab(() => { daire(c, c, w * 0.42); daire(c, c, w * 0.3); }, 4); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; kab(() => { daire(c + Math.cos(a) * w * 0.36, c + Math.sin(a) * w * 0.36, 4); }, 1.8); } cicek(c, c, w * 0.27, 8); });
    karo('timpanUcgen', (w, h) => { tas(w, h, '#c6b99c'); x.save(); x.beginPath(); x.moveTo(w * 0.1, h * 0.9); x.lineTo(w * 0.92, h * 0.9); x.lineTo(w * 0.92, h * 0.12); x.closePath(); x.fillStyle = GOLGE + '0.25)'; x.fill(); x.clip(); kab(() => { for (let i = -10; i < 22; i++) { x.moveTo(i * 17, 0); x.lineTo(i * 17 + h, h); x.moveTo(i * 17, h); x.lineTo(i * 17 + h, 0); } }, 2.4); x.restore(); kab(() => { x.moveTo(w * 0.1, h * 0.9); x.lineTo(w * 0.92, h * 0.9); x.lineTo(w * 0.92, h * 0.12); x.closePath(); }, 3); });
    karo('dis', (w, h) => { x.fillStyle = '#8f8166'; x.fillRect(-2, -2, w + 4, h + 4); x.fillStyle = '#dfd4bd'; x.fillRect(w * 0.22, -2, w * 0.56, h * 0.74); x.fillStyle = ISIK + '0.6)'; x.fillRect(w * 0.22, 0, 3, h * 0.74); });
    // avlu yelpaze penceresi: koyu cam, kahverengi ışınsal kayıtlar
    karo('yelpaze', (w, h) => { cam(w, h, '#3c4a50', '#161b1e'); const cx = w / 2; cizgi('#4a2513', 7); x.beginPath(); x.moveTo(0, h - 3); x.lineTo(w, h - 3); x.stroke(); cizgi('#5b3019', 4); x.beginPath(); for (let i = 1; i < 8; i++) { const a = PI + i / 8 * PI; x.moveTo(cx + Math.cos(a) * w * 0.12, h + Math.sin(a) * w * 0.12); x.lineTo(cx + Math.cos(a) * w * 0.38, h + Math.sin(a) * w * 0.32); } x.stroke(); x.beginPath(); x.arc(cx, h, w * 0.12, PI, 0); x.stroke(); for (let i = 0; i < 8; i++) { const a = PI + (i + 0.5) / 8 * PI; x.beginPath(); x.arc(cx + Math.cos(a) * w * 0.385, h + Math.sin(a) * w * 0.325, w * 0.07, a - PI / 2, a + PI / 2); x.stroke(); } });
    // şerefe korkuluğu: kemerli pano, altı delikli rozet
    karo('serefe', (w, h) => { tas(w, h, '#cfc8b8'); const cx = w / 2, cy = h * 0.56; kab(() => { x.moveTo(6, h - 5); x.lineTo(6, h * 0.24); x.quadraticCurveTo(cx, -h * 0.06, w - 6, h * 0.24); x.lineTo(w - 6, h - 5); }, 3.4); kab(() => { daire(cx, cy, h * 0.33); }, 2); x.fillStyle = '#d5cdbb'; x.beginPath(); x.arc(cx, cy, h * 0.27, 0, 7); x.fill(); for (let i = 0; i < 7; i++) { const a = i / 6 * 2 * PI + PI / 6, r = i < 6 ? h * 0.17 : 0, X = cx + Math.cos(a) * r, Y = cy + Math.sin(a) * r; x.fillStyle = '#efe9db'; x.beginPath(); x.arc(X, Y, h * 0.082, 0, 7); x.fill(); x.fillStyle = '#201f1c'; x.beginPath(); x.arc(X, Y, h * (i < 6 ? 0.062 : 0.045), 0, 7); x.fill(); } });
    karo('petekKapi', (w, h) => { tas(w, h, '#b5ad99'); x.fillStyle = '#d2cab6'; x.beginPath(); x.moveTo(2, h); x.lineTo(2, w * 0.5); x.arc(w / 2, w * 0.5, w / 2 - 2, PI, 0); x.lineTo(w - 2, h); x.fill(); x.fillStyle = '#17191a'; x.beginPath(); x.moveTo(8, h); x.lineTo(8, w * 0.52); x.arc(w / 2, w * 0.52, w / 2 - 8, PI, 0); x.lineTo(w - 8, h); x.fill(); });
    // sahanlık altındaki çift kanatlı demir kapı
    karo('kapiKanat', (w, h) => { x.fillStyle = '#101211'; x.fillRect(0, 0, w, h); const C = '#cdb67c'; cizgi(C, 4); x.strokeRect(2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); for (const y of [1 / 3, 2 / 3]) { x.moveTo(0, h * y); x.lineTo(w, h * y); } x.stroke(); cizgi(C, 2); for (const a of [0.26, 0.74]) for (let i = 0; i < 3; i++) { const cy = h * (i + 0.5) / 3; x.beginPath(); daire(w * a, cy, w * 0.18); daire(w * a, cy, w * 0.05); for (let q = 0; q < 12; q++) { const b = q / 12 * 2 * PI; x.moveTo(w * a, cy); x.lineTo(w * a + Math.cos(b) * w * 0.18, cy + Math.sin(b) * w * 0.18); } x.stroke(); } });
    // kitabe levhası: koyu yeşil zemin, altın çerçeve; yazısı fotoğraftan okunamadığı için BOŞ (uydurma yazı konmaz)
    karo('kitabe', (w, h) => { x.fillStyle = '#16382c'; x.fillRect(0, 0, w, h); cizgi('#c9a548', 3.4); x.strokeRect(4, 4, w - 8, h - 8); cizgi('#a98a3c', 1.4); x.beginPath(); x.moveTo(w / 2, 5); x.lineTo(w / 2, h - 5); x.moveTo(5, h / 2); x.lineTo(w - 5, h / 2); x.stroke(); });
    // kapı tacı: beyaz mermer kıvrımlar, ortada yeşil zeminli altın çerçeveli beyzî madalyon (tuğra yeri boş)
    karo('tac', (w, h) => { x.fillStyle = '#e9e6de'; x.fillRect(0, 0, w, h); const cx = w / 2; for (const s of [-1, 1]) for (const [a, b, r] of [[0.13, 0.82, 0.1], [0.25, 0.64, 0.11], [0.36, 0.86, 0.08], [0.42, 0.72, 0.07]]) kab(() => { const X = cx + s * w * a, Y = h * b; for (let q = 0; q <= 16; q++) { const t2 = q / 16 * 3.4 * PI, rr = w * r * (1 - q / 18); const px = X + s * Math.cos(t2) * rr, py = Y - Math.sin(t2) * rr; q ? x.lineTo(px, py) : x.moveTo(px, py); } }, 2.6); x.fillStyle = '#143c2e'; x.beginPath(); x.ellipse(cx, h * 0.6, w * 0.12, h * 0.27, 0, 0, 7); x.fill(); cizgi('#cfab4c', 4); x.stroke(); });
    // alınlık zemini: kemerin gölgesinde kalan koyu taş (yukarı doğru koyulaşır)
    karo('timpan', (w, h) => { tas(w, h, '#cbbfa5'); for (let y = 0; y < h; y += 14) { x.fillStyle = GOLGE + '0.1)'; x.fillRect(0, y, w, 1); } for (let i = 26; i > 0; i--) { x.strokeStyle = GOLGE + '0.022)'; x.lineWidth = i * 2.6; x.beginPath(); for (let k2 = 0; k2 <= 30; k2++) { const a = -0.92 + 1.84 * k2 / 30, X = w / 2 + Math.sin(a) * w * 0.63, Y = h * 1.83 - Math.cos(a) * h * 1.83; k2 ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } });
    // altın yaldızlı akantus yaprağı: orta damar, dilimlerin koyu araları
    karo('yaprak', (w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6e430c'); g.addColorStop(0.28, '#cf9a33'); g.addColorStop(0.5, '#f7cf6c'); g.addColorStop(0.72, '#bf8527'); g.addColorStop(1, '#5e3808'); x.fillStyle = g; x.fillRect(-2, -2, w + 4, h + 4);
      for (let i = 0; i < 7; i++) for (const q of [-1, 1]) { const y = h * (0.98 - i * 0.135), X = w / 2; cizgi('rgba(74,40,4,0.75)', 3.4); x.beginPath(); x.moveTo(X + q * 5, y); x.quadraticCurveTo(X + q * w * 0.3, y - h * 0.04, X + q * w * 0.52, y - h * 0.15); x.stroke(); cizgi('rgba(255,236,170,0.85)', 1.6); x.beginPath(); x.moveTo(X + q * 5, y - 5); x.quadraticCurveTo(X + q * w * 0.3, y - h * 0.04 - 6, X + q * w * 0.5, y - h * 0.15 - 6); x.stroke(); }
      cizgi('rgba(255,240,180,0.95)', 3); x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, h * 0.12); x.stroke(); const g2 = x.createLinearGradient(0, 0, 0, h * 0.2); g2.addColorStop(0, 'rgba(70,36,2,0.85)'); g2.addColorStop(1, 'rgba(70,36,2,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h * 0.2); });
    karo('tekneYan', (w, h) => { tas(w, h); oyuk(5, 5, w - 10, h - 10); });
  }
  // demir işleri: korkuluk ve çit (delikli doku)
  const SEBEKE = { korkuluk: [0, 0, 128, 256], cit: [128, 0, 256, 256], kanat: [384, 0, 128, 256] };
  function sebekeCiz(x, w, h) {
    x.clearRect(0, 0, w, h); const C = '#e9dcb4', D = '#a8996c';
    const cz = (f, q) => { x.lineCap = 'round'; x.strokeStyle = D; x.lineWidth = q + 3; x.beginPath(); f(); x.stroke(); x.strokeStyle = C; x.lineWidth = q; x.beginPath(); f(); x.stroke(); };
    // korkuluk: iki dökme demir babalı bölüm (her karoda 2 baba)
    for (const cx of [32, 96]) { x.fillStyle = C; x.fillRect(cx - 17, 14, 34, 9); x.fillRect(cx - 19, 236, 38, 20); cz(() => { x.ellipse(cx, 58, 13, 28, 0, 0, 7); }, 8); cz(() => { x.ellipse(cx, 126, 15, 34, 0, 0, 7); }, 8); cz(() => { x.ellipse(cx, 196, 13, 30, 0, 0, 7); }, 8); cz(() => { x.moveTo(cx, 98); x.lineTo(cx, 156); x.moveTo(cx - 10, 126); x.lineTo(cx + 10, 126); }, 6); }
    x.fillStyle = C; x.fillRect(0, 0, 128, 14); x.fillStyle = D; x.fillRect(0, 13, 128, 3);
    // çit: sivri uçlu çubuklar, üstte halkalı kuşak
    x.save(); x.translate(128, 0); for (let i = 0; i < 8; i++) { const cx = 16 + i * 32; cz(() => { x.moveTo(cx, 30); x.lineTo(cx, 256); }, 7); x.fillStyle = C; x.beginPath(); x.moveTo(cx - 8, 30); x.lineTo(cx, 2); x.lineTo(cx + 8, 30); x.fill(); cz(() => { x.moveTo(cx + 16, 150); x.lineTo(cx + 16, 256); }, 5); cz(() => { x.ellipse(cx + 16, 66, 10, 15, 0, 0, 7); }, 5); }
    x.fillStyle = C; for (const y of [84, 108, 232]) x.fillRect(0, y, 256, 8); for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(8 + i * 16, 100, 4, 0, 7); x.fill(); } x.restore();
    x.save(); x.translate(384, 0); for (let i = 0; i < 6; i++) { const cx = 14 + i * 20; cz(() => { x.moveTo(cx, 26); x.lineTo(cx, 256); }, 5); x.fillStyle = C; x.beginPath(); x.moveTo(cx - 6, 28); x.lineTo(cx, 4); x.lineTo(cx + 6, 28); x.fill(); } x.fillStyle = C; for (const y of [60, 84, 150, 236]) x.fillRect(0, y, 128, 8); x.fillRect(0, 40, 9, 216); x.fillRect(119, 40, 9, 216); cz(() => { x.moveTo(6, 156); x.lineTo(122, 238); x.moveTo(6, 238); x.lineTo(122, 156); }, 5); x.restore();
  }
  const karoUV = (geo, T0, B) => { const uv = geo.attributes.uv, [a, b, w, h] = T0; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + 0.8 + uv.getX(i) * (w - 1.6)) / B, 1 - (b + 0.8 + (1 - uv.getY(i)) * (h - 1.6)) / B); return geo; };
  // atlastan düz levha (merkez x, taban y)
  const levha = (ad, w, h, x, y, z, ry) => T.ek(karoUV(new THREE.PlaneGeometry(w, h), KARO[ad], 1024), 'okResim', yer(x, y + h / 2, z, ry || 0));
  // atlastan kemerli levha (pencere camı)
  function kemerLevha(ad, w, h, f, x, y, z, ry, seg = 12) {
    const L = kemerYol(w, h, f, T.seg(seg)), P = [], U = [], c = [0, h * 0.45], uv = (q) => [q[0] / w + 0.5, q[1] / h];
    for (let i = 0; i < L.length; i++) { const a = L[(i + 1) % L.length], b = L[i]; for (const q of [c, a, b]) { P.push(q[0], q[1], 0); U.push(...uv(q)); } }
    T.ek(karoUV(agac(P, U), KARO[ad], 1024), 'okResim', yer(x, y, z, ry || 0));
  }
  // demir işi levhası: eğimli de olabilir (merdiven korkuluğu); a, b taban uçları, h yükseklik, n karo tekrarı
  function demir(ad, a, b, h, n) {
    const [tx, ty, tw, th] = SEBEKE[ad], P = [], U = [];
    for (let i = 0; i < n; i++) {
      const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], A = p(i / n), B = p((i + 1) / n), u0 = (tx + 0.5) / 512, u1 = (tx + tw - 0.5) / 512, v0 = 1 - (ty + th - 0.5) / 256, v1 = 1 - (ty + 0.5) / 256;
      P.push(...A, ...B, B[0], B[1] + h, B[2], ...A, B[0], B[1] + h, B[2], A[0], A[1] + h, A[2]); U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    T.ek(agac(P, U), 'okSebeke');
  }

  /* ================= MİNARE =================
     Ucu klasik minare gibi sivri kurşun külah DEĞİL: baştan sona taş. Silindir petek iki çelenk bilezikle biter; yapraklı alçak omuz,
     ince disk ve boyun, altı geniş uzun taş koni, yine disk ve boyun, küçük taş koni, en üstte ince altın alem.
     Öğretmenin "şırınga" dediği bu dizi: petek gövde, bilezikli omuz pistonun halkası, koniler iğnenin yuvası, alem iğne. */
  const M_ = { x: 7.85, z: 19.18, taban: 9.75, serefe: 32.97 };
  function minare() {
    const S = M_.serefe, tr = 'okTrav', seg = 24;
    // kaide: kasır çatısının üstünde kare tabla, yuvarlak kaval silme
    kutu(2.75, 0.55, 2.75, 0, M_.taban - 0.4, 0, tr);
    torna([[1.3, 10.1], [1.3, 10.35], [1.24, 10.4], [1.33, 10.5], [1.36, 10.68], [1.3, 10.84], [1.17, 10.9], [1.13, 11.1], [1.03, 11.35], [0.985, 11.7]], 0, 0, 0, tr, seg);
    torna([[0.985, 11.7], [0.925, 25], [0.885, 30.6], [0.9, 30.66], [0.96, 30.7], [0.985, 30.8], [0.96, 30.92], [0.9, 30.95]], 0, 0, 0, tr, seg);
    // şerefe altı: çan biçimli geçiş, yumurta dizisi, tabla
    torna([[0.9, 30.95], [0.885, 31.05], [0.9, 31.45], [0.97, 31.8], [1.1, 32.08], [1.22, 32.2]], 0, 0, 0, tr, seg);
    celenk(1.2, 0.105, 26, 0, 32.26, 0, tr, 52);
    torna([[1.22, 32.32], [1.34, 32.46], [1.44, 32.58]], 0, 0, 0, tr, 16);
    torna([[0.905, 30.94], [0.93, 30.96], [0.93, 31.02], [0.9, 31.04]], 0, 0, 0, 'okAltin', seg);
    const kose = 1.63, ap = kose * Math.cos(PI / 8), R8 = (e) => (a) => { const q = (((a + PI / 8) % (PI / 4)) + PI / 4) % (PI / 4) - PI / 8; return (ap + e) / Math.cos(q); };
    // sekizgen tabla ve çelenk silme
    { const yol = []; for (let i = 0; i < 8; i++) { const a = -(i + 0.5) * PI / 4; yol.push([Math.sin(a) * kose, Math.cos(a) * kose]); } yol.reverse(); const y2 = yol.slice().reverse();
      silme([[-0.3, 32.56], [0.02, 32.6], [0.06, 32.7], [0.1, 32.72], [0.1, 32.8], [-0.05, 32.97], [-1.2, 32.97]], y2, true, tr); }
    celenk(R8(0.1), 0.085, 40, 0, 32.86, 0, tr, 64);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + PI / 8, orta = a + PI / 8;
      T.icinde(yer(0, 0, 0, a), () => {
        // köşe babası: küçük plaster, başlığı ve top süsü
        kutu(0.3, 0.1, 0.28, 0, S, kose - 0.05, tr); kutu(0.23, 0.72, 0.22, 0, S + 0.1, kose - 0.06, tr); kutu(0.34, 0.12, 0.32, 0, S + 0.8, kose - 0.05, tr);
        T.ek(new THREE.SphereGeometry(0.105, 7, 5), tr, yer(0, S + 0.33, kose + 0.05)); T.ek(new THREE.SphereGeometry(0.075, 6, 4), tr, yer(0, S + 0.62, kose + 0.05));
        // S kıvrımlı konsol
        const sh = new THREE.Shape(); sh.moveTo(0.88, 31.2); sh.bezierCurveTo(0.98, 31.5, 1.0, 31.62, 1.16, 31.8); sh.bezierCurveTo(1.36, 31.98, 1.62, 32.1, 1.62, 32.38); sh.bezierCurveTo(1.62, 32.56, 1.5, 32.62, 1.4, 32.6); sh.lineTo(1.0, 32.6); sh.lineTo(0.84, 31.2);
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: T.tam ? 5 : 3 }); g.rotateY(-PI / 2); g.translate(0.12, 0, 0); T.ek(g, tr);
        const c = new THREE.CylinderGeometry(0.15, 0.15, 0.32, T.seg(10)); c.rotateZ(PI / 2); T.ek(c, tr, yer(0, 32.42, 1.5)); const c2 = new THREE.CylinderGeometry(0.09, 0.09, 0.29, T.seg(8)); c2.rotateZ(PI / 2); T.ek(c2, tr, yer(0, 31.5, 1.02));
        yaprak(0.15, 0.42, 0.9, 30.97);                       // konsolun altındaki kısa akantus
      });
      T.icinde(yer(0, 0, 0, orta), () => {
        // korkuluk panosu: iki baba arasında, üstü kemerli, altı delikli rozet (dışı ve içi)
        const w = 1.02, n = 6, P = [], U = [], ust = (u) => 0.82 + 0.17 * (1 - u * u), yy = (u) => ap + 0.02 + 0.05 * (1 - u * u);
        for (let k = 0; k < n; k++) { const u = -1 + 2 * k / n, v = -1 + 2 * (k + 1) / n, X = u * w / 2, V = v * w / 2; P.push(X, 0, yy(u), V, 0, yy(v), V, ust(v), yy(v), X, 0, yy(u), V, ust(v), yy(v), X, ust(u), yy(u)); const a0 = (u + 1) / 2, a1 = (v + 1) / 2, h = 0.99; U.push(a0, 0, a1, 0, a1, ust(v) / h, a0, 0, a1, ust(v) / h, a0, ust(u) / h); }
        T.ek(karoUV(agac(P, U), KARO.serefe, 1024), 'okResim', yer(0, S, 0));
        const Q = []; for (let k = 0; k < n; k++) { const u = -1 + 2 * k / n, v = -1 + 2 * (k + 1) / n, X = u * w / 2, V = v * w / 2, i0 = yy(u) - 0.1, i1 = yy(v) - 0.1; Q.push(V, 0, i1, X, 0, i0, V, ust(v), i1, V, ust(v), i1, X, 0, i0, X, ust(u), i0); Q.push(X, ust(u), yy(u) + 0.03, V, ust(v), yy(v) + 0.03, V, ust(v) + 0.02, i1 - 0.03, X, ust(u), yy(u) + 0.03, V, ust(v) + 0.02, i1 - 0.03, X, ust(u) + 0.02, i0 - 0.03); }
        T.ek(agac(Q), tr, yer(0, S, 0));
        yaprak(0.22, 0.86, 0.9, 30.97);                      // konsollar arasındaki uzun akantus
      });
    }
    for (const [a, y] of [[PI, 26.3], [0, 26.3], [PI / 2, 19.5], [-PI / 2, 19.5]]) T.icinde(yer(0, 0, 0, a), () => levha('petekKapi', 0.13, 0.7, 0, y, 0.95));
    // petek: kapısı balkona açılır; iki çelenk bilezik, arasında düz taş
    const P0 = 0.835;
    torna([[0.9, S], [0.9, S + 0.12], [P0 + 0.005, S + 0.2], [0.82, 40.1], [0.86, 40.16]], 0, 0, 0, tr, seg);
    celenk(0.86, 0.1, 26, 0, 40.27, 0, tr, 64); torna([[0.86, 40.16], [0.79, 40.2], [0.79, 40.33], [0.86, 40.36], [0.8, 40.42], [0.8, 40.96], [0.85, 41.0]], 0, 0, 0, tr, seg);
    celenk(0.845, 0.095, 26, 0, 41.08, 0, tr, 64);
    for (const a of [PI, 0]) T.icinde(yer(0, 0, 0, a), () => kemerLevha('petekKapi', 0.68, 1.95, 0.34, 0, S + 0.1, P0 + 0.03));
    // yapraklı alçak omuz
    torna([[0.85, 41.0], [0.78, 41.03], [0.78, 41.12], [0.84, 41.14], [0.7, 41.17], [0.645, 41.2], [0.635, 41.3], [0.59, 41.44], [0.51, 41.58], [0.42, 41.67], [0.4, 41.69]], 0, 0, 0, tr, 48, (a, y) => 1 + 0.07 * Math.cos(a * 12) * Math.max(0, Math.min(1, (y - 41.16) * 8)) * Math.max(0, Math.min(1, (41.69 - y) * 8)));
    // disk ve boyun → büyük taş koni → disk ve boyun → küçük taş koni
    torna([[0.4, 41.69], [0.36, 41.76], [0.29, 41.88], [0.3, 41.94], [0.37, 41.99], [0.3, 42.06], [0.24, 42.14], [0.26, 42.24], [0.36, 42.33], [0.455, 42.39], [0.455, 42.43], [0.43, 42.62], [0.362, 43.72], [0.345, 43.82], [0.3, 43.87], [0.23, 43.88], [0.17, 43.99], [0.19, 44.09], [0.262, 44.14], [0.2, 44.21], [0.165, 44.29], [0.2, 44.4], [0.29, 44.47], [0.292, 44.51], [0.275, 44.62], [0.228, 45.16], [0.2, 45.22], [0.1, 45.23]], 0, 0, 0, tr, 20);
    // alem: altın halkalar, top, ince boğumlar, hilal
    torna([[0.17, 45.2], [0.185, 45.24], [0.13, 45.29], [0.17, 45.34], [0.12, 45.39], [0.185, 45.47], [0.165, 45.56], [0.07, 45.66], [0.055, 45.74], [0.095, 45.79], [0.05, 45.84], [0.085, 45.9], [0.045, 45.95], [0.075, 46.01], [0.035, 46.06], [0.03, 46.2]], 0, 0, 0, 'okAltin', 10);
    hilal(0, 46.38, 0, 0.19, 0.035);
  }
  // hilal: ağzı yukarı açık
  function hilal(x, y, z, r, t) { const g = new THREE.TorusGeometry(r, t, 5, T.seg(14), PI * 1.55); g.rotateZ(-PI * 0.275 - PI); T.ek(g, 'okAltin', yer(x, y, z)); }
  // altın yaldızlı akantus yaprağı: gövdeye yatar, ucu dışa kıvrılır; kenarı dilimli
  function yaprak(w, h, r, y) {
    const n = T.tam ? 7 : 5, P = [], U = [], en = [0.62, 0.98, 0.74, 1, 0.76, 0.96, 0.7, 0.42];
    const p = (i, s) => { const t = i / n, g = w * en[Math.min(7, Math.round(t * 7))], dis = r + 0.03 + 0.05 * Math.sin(t * PI) + (t > 0.7 ? (t - 0.7) * 0.7 : 0) - Math.abs(s) * 0.03; return [[s * g, y + h * t - (t > 0.95 ? 0.04 : 0), dis], [0.5 + s * 0.48, t]]; };
    for (let i = 0; i < n; i++) for (const [a, b] of [[-1, 0], [0, 1]]) { const A = p(i, a), B = p(i, b), C = p(i + 1, b), D = p(i + 1, a); for (const q of [A, B, C, A, C, D]) { P.push(...q[0]); U.push(...q[1]); } if (i === n - 1) for (const q of [A, C, B, A, D, C]) { P.push(...q[0]); U.push(...q[1]); } }
    T.ek(karoUV(agac(P, U), KARO.yaprak, 1024), 'okResim');
  }

  /* ================= HARİM =================
     Üç eş cephe: köşe ayakları arasında tek büyük basık kemer, iki katlı dörder gömme sütun, üç üst ve üç alt pencere. */
  const DV = 8.05, SN = 8.78, AY = 9.25, AI = 7.1, SX = [1.97, 5.95], PX = [-3.96, 0, 3.96];   // duvar yüzü, sütun önü, ayak yüzü, ayak iç kenarı
  function cepheYolu(sutunlu) { // yerel cephe planı: +u'dan −u'ya (dış yüz +n)
    const L = [[AY, AY], [AI, AY], [AI, DV]];
    if (sutunlu) for (const s of [5.95, 1.97, -1.97, -5.95]) L.push([s + 0.47, DV], [s + 0.47, SN], [s - 0.47, SN], [s - 0.47, DV]);
    L.push([-AI, DV], [-AI, AY]); return L;
  }
  const donUV = (k, u, n) => (k === 0 ? [u, n] : k === 1 ? [-n, u] : k === 2 ? [-u, -n] : [n, -u]);   // 0: +z, 1: −x, 2: −z, 3: +x
  const YON = [0, -PI / 2, PI, PI / 2];
  function harim() {
    const t = 'okTas';
    // gövde ve köşe ayakları (kara cephesi kasrın içinde kalır; deniz tarafı suya kadar iner)
    kutu(DV * 2, 16.47 + 3, DV * 2, 0, -3, 0, t);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kutuAra(sx > 0 ? AI : -AY, sx > 0 ? AY : -AI, -3, 16.45, sz > 0 ? AI : -AY, sz > 0 ? AY : -AI, t);
    const alt = [1, 2, 3].flatMap((k) => cepheYolu(true).map(([u, n]) => donUV(k, u, n))).concat([[AY, AY]]);
    const ust = [0, 1, 2, 3].flatMap((k) => cepheYolu(true).map(([u, n]) => donUV(k, u, n)));
    const ustD = [0, 1, 2, 3].flatMap((k) => cepheYolu(false).map(([u, n]) => donUV(k, u, n)));
    const altD = [1, 2, 3].flatMap((k) => cepheYolu(false).map(([u, n]) => donUV(k, u, n))).concat([[AY, AY]]);
    silme([[0.16, -3], [0.16, 0.28], [0.06, 0.36], [0.06, 1.22], [0.18, 1.3], [0.18, 1.42], [0.02, 1.52], [-0.4, 1.52]], alt, false, t);                                     // kaide
    silme([[-0.1, 8.4], [0.05, 8.42], [0.08, 8.62], [0.12, 8.64], [0.2, 8.8], [0.24, 8.84], [0.42, 8.92], [0.45, 9.08], [0.3, 9.14], [0.1, 9.34], [-0.5, 9.36]], alt, false, t);   // kat silmesi
    silme([[-0.2, 7.62], [0.05, 7.64], [0.1, 7.74], [0.03, 7.84], [-0.2, 7.86]], altD, false, t);
    silme([[-0.4, 14.95], [0.05, 14.97], [0.12, 15.08], [0.04, 15.16], [-0.5, 15.18]], ust, true, t);
    silme([[-0.5, 15.95], [0.04, 15.98], [0.08, 16.1], [0.2, 16.16], [0.34, 16.22], [0.38, 16.38], [0.32, 16.46], [-1.2, 16.5]], ust, true, t);                              // üst saçak
    // ara kuşaklar: ayakları ve sütun aralarını dolaşır, pencere açıklıklarında kesilir
    for (const [a, b] of [[13.2, 13.55], [10.98, 11.3]]) for (let k = 0; k < 4; k++) {
      const pr = [[-0.1, a], [0.09, a + 0.03], [0.14, a + 0.13], [0.14, b - 0.06], [-0.1, b]], y = (L) => silme(pr, L.map(([u, n]) => donUV(k, u, n)), false, t);
      y([[5.22, DV], [AI, DV], [AI, AY], [AY, AY]].reverse()); y([[-AY, AY], [-AI, AY], [-AI, DV], [-5.22, DV]].reverse()); for (const s of [-1, 1]) y([[s * 1.98 + 0.72, DV], [s * 1.98 - 0.72, DV]]);
    }
    for (let k = 0; k < 4; k++) T.icinde(yer(0, 0, 0, YON[k]), () => cephe(k));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.icinde(yer(sx * 8.18, 0, sz * 8.18), kule);
    ortu();
  }
  function cephe(k) {
    const t = 'okTas', kara = k === 0;
    // köşe ayaklarının panoları
    for (const s of [-1, 1]) { levha('ayakUst', 1.92, 5.55, s * 8.18, 9.38, AY + 0.012); if (!kara) levha('ayakAlt', 1.92, 6.05, s * 8.18, 1.54, AY + 0.012); }
    for (const u of [-5.95, -1.97, 1.97, 5.95]) {
      const orta = Math.abs(u) < 3;
      if (!kara) {   // alt sütun: altı düz, üstü yivli
        kutu(0.94, 1.5 + 3, 0.74, u, -3, 8.41, t); torna([[0.46, 1.5], [0.46, 1.62], [0.39, 1.66], [0.42, 1.74], [0.37, 1.82]], u, 0, 8.37, t, 10);
        sil(0.36, 0.365, 2.75, u, 1.8, 8.37, t, 16, true); T.ek(yivUV(new THREE.CylinderGeometry(0.335, 0.36, 3.15, T.seg(16), 1, true), 18, 3.15), 'okYiv', yer(u, 4.55 + 1.575, 8.37));
        torna([[0.34, 7.66], [0.42, 7.7], [0.42, 7.78], [0.35, 7.84], [0.36, 8.02], [0.46, 8.12]], u, 0, 8.37, t, 14); kutu(0.96, 0.36, 0.74, u, 8.08, 8.42, t);
      }
      // üst sütun: baştan başa yivli, akantuslu başlık, üstünde rozetli blok
      kutu(0.9, 0.26, 0.72, u, 9.34, 8.41, t); torna([[0.42, 9.6], [0.42, 9.7], [0.36, 9.76], [0.38, 9.84], [0.33, 9.9]], u, 0, 8.37, t, 10);
      T.ek(yivUV(new THREE.CylinderGeometry(0.3, 0.335, 4.2, T.seg(16), 1, true), 18, 4.2), 'okYiv', yer(u, 9.9 + 2.1, 8.37));
      torna([[0.3, 14.1], [0.36, 14.13], [0.36, 14.2], [0.3, 14.24], [0.33, 14.42], [0.45, 14.48], [0.36, 14.51], [0.4, 14.68], [0.56, 14.82]], u, 0, 8.37, t, T.tam ? 16 : 27, (a, y) => 1 + (y > 14.22 ? 0.09 * Math.cos(a * 8) : 0));
      kutu(1.0, 0.16, 0.8, u, 14.82, 8.4, t); kutu(0.86, 1.1, 0.72, u, 14.95, 8.4, t); levha('rozetBlok', 0.7, 0.7, u, 15.2, 8.772);
      if (orta) {    // tepelik (urna): iki orta sütunun üstünde, alınlığın önünde
        kutu(0.86, 0.22, 0.7, u, 16.46, 8.42, t);
        torna([[0.34, 16.68], [0.26, 16.78], [0.2, 16.86], [0.3, 16.92], [0.44, 17.1], [0.45, 17.32], [0.33, 17.46], [0.2, 17.52], [0.17, 17.62], [0.24, 17.72], [0.3, 17.86], [0.2, 18.02], [0.11, 18.12], [0.17, 18.24], [0.1, 18.36], [0.15, 18.5], [0.05, 18.68], [0, 18.72]], u, 0, 8.46, t, 14, (a, y) => 1 + (y > 16.9 && y < 17.45 ? 0.05 * Math.cos(a * 9) : 0));
      }
    }
    // friz konsolları (her açıklıkta dört) ve panoları
    for (const m of PX) for (const o of [-1.05, -0.35, 0.35, 1.05]) { kutu(0.2, 0.52, 0.3, m + o, 15.4, 8.16, t); kutu(0.24, 0.12, 0.4, m + o, 15.84, 8.18, t); }
    // pencereler
    for (const u of PX) {
      kemerLevha('ustPencere', 2.0, 5.07, 1.0, u, 9.46, DV + 0.02); cerceve(2.0, 5.07, 1.0, 0.27, 0.16, u, 9.46, DV, t);
      for (const s of [-1, 1]) levha('aralikUst', 0.42, 4.6, u + s * 1.5, 9.5, DV + 0.012);
      if (kara) continue;
      const sagir = k === 2 && u === 0;
      kemerLevha(sagir ? 'sagirPencere' : 'altPencere', 2.0, 4.68, 1.0, u, 2.11, DV + 0.02); cerceve(2.0, 4.68, 1.0, 0.24, 0.14, u, 2.11, DV, t); if (!sagir) kutu(2.5, 0.22, 0.28, u, 1.89, DV + 0.1, t);
      T.ek(new THREE.TorusGeometry(0.2, 0.035, 3, T.seg(14)), t, yer(u, 7.32, DV + 0.02)); T.ek(new THREE.TorusGeometry(0.17, 0.03, 3, T.seg(12)), t, yer(u, 8.12, DV + 0.02));
      for (const s of [-1, 1]) levha('aralik', 0.4, 5.9, u + s * 1.5, 1.62, DV + 0.012);
    }
    for (const s of [-1, 1]) { levha('aralikUst', 0.5, 5.4, s * 6.77, 9.45, DV + 0.012); if (!kara) levha('aralik', 0.5, 5.9, s * 6.77, 1.62, DV + 0.012); }
    // büyük kemer: basık yay (okuma: kiriş ±7,0 m, tepe 19,83 m), içte diş sırası, sırtı kurşun
    const R = 8.97, cy = 10.86, a = Math.asin(7.02 / R);
    yay(cy, R - 0.17, R, 8.4, 9.02, -a, a, 40, t, 'okKursun', t); yay(cy, R - 0.47, R - 0.17, 8.1, 8.88, -a, a, 40, t, null, t);
    yay(cy, R - 0.03, R + 0.09, 7.0, 9.1, -a, a, 40, 'okKoyu', 'okKursun', 'okKoyu');                                     // kurşun etek kenarı
    { const n = 46, P = [], U = [], r = R - 0.5; for (let i = 0; i < n; i++) { const b = -a * 0.985 + 2 * a * 0.985 * i / n, c = b + 2 * a * 0.985 / n, q = (g, rr, z) => [Math.sin(g) * rr, cy + Math.cos(g) * rr, z]; P.push(...q(b, r - 0.24, 8.32), ...q(c, r - 0.24, 8.32), ...q(c, r + 0.06, 8.52), ...q(b, r - 0.24, 8.32), ...q(c, r + 0.06, 8.52), ...q(b, r + 0.06, 8.52)); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } T.ek(karoUV(agac(P, U), KARO.dis, 1024), 'okResim'); }
    // alınlık (timpan)
    { const sh = new THREE.Shape(), r = R - 0.4, b = Math.acos((16.4 - cy) / r); sh.moveTo(-Math.sin(b) * r, 16.4); sh.lineTo(Math.sin(b) * r, 16.4); for (let i = 1; i <= 24; i++) { const g = b - 2 * b * i / 24; sh.lineTo(Math.sin(g) * r, cy + Math.cos(g) * r); } const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 13.6 + 0.5, (p.getY(i) - 16.4) / 3.1); T.ek(karoUV(g, KARO.timpan, 1024), 'okResim', yer(0, 0, DV + 0.03)); }
    levha('buyukRozet', 1.95, 1.95, 0, 16.85, DV + 0.06); for (const s of [-1, 1]) { kutu(0.12, 2.3, 0.1, s * 1.42, 16.5, DV + 0.06, t); T.icinde(yer(0, 0, 0, 0, s, 1, 1), () => levha('timpanUcgen', 2.5, 1.15, -3.95, 16.62, DV + 0.05)); }
  }
  // yivli gövde: doku çevrede n yiv, boyda taş sırası
  const yivUV = (g, n, h) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n / 6, uv.getY(i) * h / 4); return g; };
  // çapraz tonoz: iki yarım silindirin kesişmesi; dört yüzünde yarım daire alınlık
  function capraz(r, L, y, karo, yz = L / 2 - 0.06) {
    for (let k = 0; k < 2; k++) { const g = new THREE.CylinderGeometry(r, r, L, T.seg(16), 1, true, 0, PI); g.rotateZ(PI / 2); T.ek(g, 'okTas', yer(0, y, 0, k * PI / 2)); }
    for (let k = 0; k < 4; k++) T.icinde(yer(0, 0, 0, k * PI / 2), () => {
      const g = new THREE.CircleGeometry(r - 0.02, T.seg(16), 0, PI), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / r);
      if (karo) T.ek(karoUV(g, KARO[karo], 1024), 'okResim', yer(0, y, yz)); else T.ek(g, 'okTas', yer(0, y, yz));
      yay(y, r * 0.78, r + 0.04, yz - 0.05, L / 2 + 0.05, -PI / 2, PI / 2, 12, 'okTas', 'okTas', 'okTas');
    });
  }
  // köşe kulesi (ağırlık kulesi): yarım daire alınlıklı kaide, madalyonlu gövde, köşe sütunceleri, dilimli taş tepelik, altın alem
  function kule() {
    const t = 'okTas';
    capraz(1.0, 2.3, 16.5, 'yarimAlinlik');
    kutu(1.86, 0.55, 1.86, 0, 17.3, 0, t); kutu(1.68, 0.4, 1.68, 0, 17.85, 0, t); kutu(1.42, 2.3, 1.42, 0, 18.2, 0, t);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) torna([[0.2, 18.2], [0.2, 18.32], [0.13, 18.4], [0.19, 18.56], [0.21, 18.74], [0.13, 18.92], [0.12, 19.0], [0.12, 19.78], [0.17, 19.84], [0.2, 19.98], [0.2, 20.1]], sx * 0.76, 0, sz * 0.76, t, 7);
    kutu(1.8, 0.1, 1.8, 0, 18.14, 0, t);
    // üst tonozlar: dört yüzde öne taşan yarım daire saçak (ortası madalyonu örtmesin diye tonoz yalnız uçlarda)
    kutu(1.44, 0.72, 1.44, 0, 20.24, 0, t);
    for (let k = 0; k < 4; k++) T.icinde(yer(0, 0, 0, k * PI / 2), () => { yay(20.2, 0.66, 0.88, 0.62, 1.04, -PI / 2, PI / 2, 12, t, t, t); });
    for (let k = 0; k < 4; k++) T.icinde(yer(0, 0, 0, k * PI / 2), () => {
      kemerLevha('kuleOn', 1.3, 2.6, 0.65, 0, 18.24, 0.745, 0, 10);
      T.ek(new THREE.TorusGeometry(0.36, 0.055, 4, T.seg(14)), t, yer(0, 19.98, 0.76)); T.ek(new THREE.SphereGeometry(0.2, 8, 3, 0, PI * 2, 0, PI / 2).rotateX(PI / 2), t, yer(0, 19.98, 0.74, 0, 1, 1, 0.55));
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kutu(0.44, 0.5, 0.44, sx * 0.88, 20.02, sz * 0.88, t); T.ek(new THREE.CylinderGeometry(0.12, 0.3, 0.3, 4).rotateY(PI / 4), t, yer(sx * 0.88, 20.67, sz * 0.88)); }   // omuzlar
    torna([[0.8, 20.95], [0.72, 21.1], [0.5, 21.2], [0.42, 21.26], [0.5, 21.34], [0.6, 21.42], [0.6, 21.52], [0.44, 21.62], [0.34, 21.72], [0.3, 21.86], [0.36, 21.94], [0.26, 22.04], [0.12, 22.12]], 0, 0, 0, t, 18, (a, y) => 1 + (y > 21.28 && y < 21.8 ? 0.06 * Math.cos(a * 8) : 0));
    torna([[0.17, 22.08], [0.18, 22.12], [0.11, 22.2], [0.19, 22.34], [0.18, 22.48], [0.08, 22.66], [0.06, 22.76], [0.09, 22.82], [0.04, 22.9], [0.03, 23.06]], 0, 0, 0, 'okAltin', 10); hilal(0, 23.22, 0, 0.15, 0.03);
  }
  /* örtü: kemerlerle kasnak arasını kapatan kurşun etek, penceresiz kasnak (kıvrımlı payandalar + çiçek rozetleri), basık kubbe */
  function ortu() {
    const t = 'okTas';
    // kurşun etek: kesiti fotoğraftaki siluetten; kare plana (|x|,|z| ≤ 8,7) kırpılır
    const pr = [[7.45, 20.12], [8.0, 20.0], [8.6, 19.72], [9.2, 19.25], [9.8, 18.55], [10.4, 17.55], [10.9, 16.5]], yuk = (r) => { for (let i = 1; i < pr.length; i++) if (r <= pr[i][0]) { const u = (r - pr[i - 1][0]) / (pr[i][0] - pr[i - 1][0]); return pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * u; } return 16.5; };
    const n = T.tam ? 72 : 48, mm = T.tam ? 6 : 4, P = [], U = [];
    const nk = (i, j) => { const a = i / n * 2 * PI, e = Math.min(8.75 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), 10.9), r = 7.4 + (e - 7.4) * j / mm; return [[Math.sin(a) * r, yuk(r), Math.cos(a) * r], [i / n * 48, (r - 7.4) / 4]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < mm; j++) { const A = nk(i, j), B = nk(i + 1, j), C = nk(i + 1, j + 1), D = nk(i, j + 1); for (const q of [A, D, B, B, D, C]) { P.push(...q[0]); U.push(...q[1]); } }
    T.ek(agac(P, U), 'okKursun');
    // kasnak
    torna([[7.62, 19.9], [7.62, 20.26], [7.5, 20.34], [7.34, 20.4], [7.34, 21.62], [7.42, 21.66], [7.46, 21.76], [7.62, 21.82], [7.68, 21.98], [7.6, 22.02]], 0, 0, 0, t, 48);
    torna([[7.62, 21.98], [7.74, 22.02], [7.74, 22.08], [7.3, 22.2], [7.05, 22.24]], 0, 0, 0, 'okKoyu', 48);
    for (let i = 0; i < 24; i++) T.icinde(yer(0, 0, 0, i * PI / 12), () => {
      const sh = new THREE.Shape(); sh.moveTo(7.3, 20.3); sh.lineTo(7.82, 20.3); sh.bezierCurveTo(7.98, 20.34, 7.98, 20.68, 7.8, 20.74); sh.bezierCurveTo(7.6, 20.82, 7.58, 21.1, 7.6, 21.3); sh.lineTo(7.7, 21.62); sh.lineTo(7.3, 21.62);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.52, bevelEnabled: false, curveSegments: 3 }); g.rotateY(-PI / 2); g.translate(0.26, 0, 0); T.ek(g, t);
      const c = new THREE.CylinderGeometry(0.2, 0.2, 0.62, T.seg(9)); c.rotateZ(PI / 2); T.ek(c, t, yer(0, 20.52, 7.76)); kutu(0.66, 0.36, 0.42, 0, 21.62, 7.6, t);
      T.icinde(yer(0, 0, 0, PI / 24), () => levha('rozetKasnak', 1.2, 1.12, 0, 20.44, 7.36));
    });
    // kubbe: yarım küre değil, basık küre kapağı (taban yarıçapı 7,1 m, yükseklik 4,95 m)
    const Rk = 7.57, yk = 19.7, a1 = Math.acos((22.24 - yk) / Rk), sg = T.tam ? 64 : 40, hh = T.tam ? 14 : 9;
    const kg = new THREE.SphereGeometry(Rk, sg, hh, 0, 2 * PI, 0, a1), uv = kg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 3); T.ek(kg, 'okKursun', yer(0, yk, 0));
    // büyük alem: dilimli etek, boğum, armudî gövde, topuz ve hilal
    torna([[0.97, 27.16], [0.96, 27.24], [0.8, 27.36], [0.52, 27.5], [0.36, 27.6], [0.34, 27.7], [0.46, 27.8], [0.46, 27.92], [0.32, 28.02], [0.3, 28.14], [0.46, 28.3], [0.54, 28.5], [0.5, 28.72], [0.38, 29.05], [0.24, 29.4], [0.15, 29.62], [0.2, 29.7], [0.1, 29.78], [0.08, 29.98], [0.14, 30.06], [0.06, 30.14], [0.05, 30.24]], 0, 0, 0, 'okAltin', 24, (a, y) => 1 + (y < 27.56 ? 0.05 * Math.cos(a * 14) : y > 28.2 && y < 29.2 ? 0.05 * Math.cos(a * 8) : 0));
    hilal(0, 30.5, 0, 0.27, 0.045); T.ek(new THREE.SphereGeometry(0.13, 8, 6), 'okAltin', yer(0, 30.42, 0));
  }

  /* ================= HÜNKÂR KASRI =================
     Harimin kara tarafında U biçimli iki katlı kütle: iki kanat ve taçkapının olduğu bağlantı bölümü. Dış yüzler pembe sıva; batı kanadının
     güneybatı yüzü beyaz taş. Batı kanadında altı revaklı hünkâr salonu dışa taşar. */
  const KX0 = 6.1, KXI = 7.4, KX1 = 14.72, KZ0 = 9.2, KZS = 21.7, KZ1 = 27.7, KZB = 17.6, SA = { x: 17.1, z0: 14.7, z1: 21.9 };
  // duvar yüzü: pencere, pilastır ve kuşak; yerel u (sağa), dış +n. L genişlik; ps pilastır merkezleri; uw üst, aw alt pencere merkezleri
  function kasirYuz(L, duvar, ps, uw, aw, o = {}) {
    const b = 'okBeyaz', y0 = o.y0 != null ? o.y0 : -3;
    if (duvar === 'okPembe') { const P = []; const q = (x0, x1, a, c) => P.push(x0, a, 0.02, x1, a, 0.02, x1, c, 0.02, x0, a, 0.02, x1, c, 0.02, x0, c, 0.02); q(-L / 2, L / 2, y0, 8.3); T.ek(agac(P), 'okPembe'); }
    for (const p of ps) { kutu(0.56, 8.3 - 1.4, 0.1, p, 1.4, 0.05, b); kutu(0.66, 0.14, 0.16, p, 4.42, 0.06, b); }
    for (const [liste, y, h, ad] of [[uw, 5.72, 2.08, 'kasirUst'], [aw, 2.05, 2.12, 'kasirAlt']]) for (const u of liste) {
      kemerLevha(ad, 0.94, h, 0.24, u, y, 0.05, 0, 8); cerceve(0.94, h, 0.24, 0.19, 0.12, u, y, 0.02, b, 8); kutu(1.4, 0.12, 0.2, u, y - 0.12, 0.06, b);
    }
    if (o.alinlik) uw.forEach((u, i) => alinlik(u, 8.12, i % 2 ? 1 : 0));
  }
  function alinlik(u, y, yuvarlak) {   // hünkâr salonu pencerelerinin üstündeki küçük üçgen ve yay alınlıklar
    const sh = new THREE.Shape(); sh.moveTo(-0.66, 0); sh.lineTo(0.66, 0); if (yuvarlak) for (let i = 1; i <= 8; i++) { const a = PI * i / 8; sh.lineTo(Math.cos(a) * 0.66, Math.sin(a) * 0.4); } else sh.lineTo(0, 0.42);
    T.ek(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), 'okTas', yer(u, y, 0));
  }
  const SILME_UST = [[-0.1, 8.24], [0.06, 8.28], [0.1, 8.4], [0.22, 8.46], [0.42, 8.52], [0.46, 8.68], [0.3, 8.74], [0.06, 8.8]];
  function kasir() {
    const b = 'okBeyaz', p = 'okPembe';
    // kütleler (yerden)
    for (const q of [-1, 1]) for (const [a, z0, z1] of [[KX0, KZ0, KZS], [KXI, KZS, KZ1]]) kutuAra(q > 0 ? a : -KX1, q > 0 ? KX1 : -a, -3, 9.6, z0, z1, p);
    // bağlantı bölümü: taçkapının açıklığı boş kalır (iç mekân oradan başlar)
    const kw = O.KAPI.w / K / 2 + 0.26, kh = DOSEME + O.KAPI.h / K + 0.24;   // duvardaki boşluk kapıdan biraz geniş: söve ve lentoyu iç mekân (istanbul-ic.js) kurar
    for (const s of [-1, 1]) kutuAra(s > 0 ? kw : -KX0 - 0.1, s > 0 ? KX0 + 0.1 : -kw, -3, 9.6, KZB - 0.7, KZB, p); kutuAra(-kw, kw, kh, 9.6, KZB - 0.7, KZB, p); kutuAra(-kw, kw, -3, DOSEME - 0.08, KZB - 0.7, KZB, 'okTas');
    // plan yolu: dış yüz (dz, −dx) yönünde. U biçiminin dış çevresi, salon çıkıntısı dahil
    const dis = [[-AY, KZ0], [-KX1, KZ0], [-KX1, KZ1], [-KXI, KZ1], [-KXI, KZS], [-KX0, KZS], [-KX0, KZB], [KX0, KZB], [KX0, KZS], [KXI, KZS], [KXI, KZ1], [KX1, KZ1], [KX1, SA.z1], [SA.x, SA.z1], [SA.x, SA.z0], [KX1, SA.z0], [KX1, KZ0], [AY, KZ0]].reverse();
    const duz = [[-AY, KZ0], [-KX1, KZ0], [-KX1, KZ1], [-KXI, KZ1], [-KXI, KZS], [-KX0, KZS], [-KX0, KZB], [KX0, KZB], [KX0, KZS], [KXI, KZS], [KXI, KZ1], [KX1, KZ1], [KX1, KZ0], [AY, KZ0]].reverse();
    silme(SILME_UST, dis, false, 'okTas');
    silme([[-0.1, 5.22], [0.05, 5.24], [0.08, 5.32], [0.18, 5.36], [0.2, 5.52], [-0.1, 5.58]], dis, false, 'okKusak');                        // sarı taş kuşak
    silme([[-0.1, 4.5], [0.05, 4.52], [0.1, 4.62], [0.1, 4.72], [-0.1, 4.78]], duz, false, b);                                           // alt kat silmesi
    silme([[0.14, -3], [0.14, 1.16], [0.2, 1.22], [0.2, 1.36], [-0.1, 1.44]], duz, false, 'okTas');                                      // kaide
    // korkuluk duvarı (parapet): beyaz kasalar arasında pembe panolar, üstte harpuşta
    silme([[-0.05, 8.78], [0.02, 8.8], [0.02, 9.62], [0.14, 9.66], [0.14, 9.76], [-0.4, 9.82]], duz, false, b);
    const parapet = (x0, z0, x1, z1, n) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), ad = L / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = ad - 0.72; if (w < 0.3) continue; T.ek(new THREE.PlaneGeometry(w, 0.5), p, new THREE.Matrix4().makeTranslation(x0 + dx * t, 9.22, z0 + dz * t).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.035))); } };
    parapet(-KX1, KZ1, -KXI, KZ1, 4); parapet(KXI, KZ1, KX1, KZ1, 4); parapet(-KX0, KZB, KX0, KZB, 6); parapet(-KX0, KZS, -KX0, KZB, 2); parapet(KX0, KZB, KX0, KZS, 2); parapet(-KXI, KZ1, -KXI, KZS, 3); parapet(KXI, KZS, KXI, KZ1, 3); parapet(-KX1, KZ0, -KX1, KZ1, 8); parapet(-AY, KZ0, -KX1, KZ0, 3); 
    // yüzler
    const yuz = (x, z, ry, fn) => T.icinde(yer(x, 0, z, ry), fn), KM = (KXI + KX1) / 2;
    for (const s of [-1, 1]) { const u = [8.98, 11.1, 13.25].map((v) => s * (v - KM)); yuz(s * KM, KZ1, 0, () => kasirYuz(KX1 - KXI, p, [-3.36, 3.36], u, u)); }                                 // kuzeybatı uçları
    yuz(-(KX1 + AY) / 2, KZ0, PI, () => kasirYuz(KX1 - AY, p, [2.45], [-1.62, 0, 1.62], [-1.62, 0, 1.62]));                             // meydan kanadının deniz yüzü
    yuz((KX1 + AY) / 2, KZ0, PI, () => kasirYuz(KX1 - AY, 'okTas', [-2.45], [-1.62, 0, 1.62], [-1.62, 0, 1.62]));
    { const m = (KZ0 + KZ1) / 2, z = (v) => v - m; yuz(-KX1, m, -PI / 2, () => kasirYuz(KZ1 - KZ0, p, [z(9.48), z(14.8), z(16.0), z(24.0), z(27.42)], [10.6, 12.1, 13.6, 17.8, 20.0, 22.3, 25.66].map(z), [10.6, 12.1, 13.6, 17.8, 20.0, 22.3, 25.66].map(z))); }   // meydan yüzü (24 m'den sonrası TAHMİN: ağaç arkası)
    // batı kanadı güneybatı yüzü: beyaz taş; kuzey bölümünde üç pencere, salonun güneyinde geri çekik üç pencere
    yuz(KX1, (KZ1 + SA.z1) / 2, PI / 2, () => { const u = [26.4, 24.7, 23.1].map((v) => (KZ1 + SA.z1) / 2 - v); T.ek(agac([-2.9, 1.4, 0.02, 2.9, 1.4, 0.02, 2.9, 8.3, 0.02, -2.9, 1.4, 0.02, 2.9, 8.3, 0.02, -2.9, 8.3, 0.02]), b); kasirYuz(5.8, b, [-2.62], u, u); });
    yuz(KX1, (KZ0 + SA.z0) / 2, PI / 2, () => { T.ek(agac([-2.75, 1.4, 0.02, 2.75, 1.4, 0.02, 2.75, 8.3, 0.02, -2.75, 1.4, 0.02, 2.75, 8.3, 0.02, -2.75, 8.3, 0.02]), b); kasirYuz(5.5, b, [2.47], [-1.5, 0, 1.4], [-1.5, 0, 1.4]); });
    // avluya bakan iç yüzler: önde birer pencere, z = 21,7'den sonra geri çekik bölüm (oradaki son pencere TAHMİN)
    for (const s of [-1, 1]) {
      const c = (KZB + KZS) / 2, c2 = (KZS + KZ1) / 2;
      yuz(s * KX0, c, -s * PI / 2, () => { const u = [s * (20.75 - c)]; kasirYuz(KZS - KZB, p, [s * (19.5 - c), s * (21.42 - c)], u, u); });
      yuz(s * KXI, c2, -s * PI / 2, () => { const u = [22.9, 24.7, 26.4].map((v) => s * (v - c2)); kasirYuz(KZ1 - KZS, p, [s * (27.42 - c2)], u, u); });
      yuz(s * (KX0 + KXI) / 2, KZS, 0, () => kasirYuz(KXI - KX0, p, [-s * 0.38], [], []));
    }
    salon(); tackapi(); cati(); avlu();
  }
  function salon() {
    const b = 'okBeyaz', t = 'okTas', zm = (SA.z0 + SA.z1) / 2, L = SA.z1 - SA.z0;
    kutuAra(KX1 - 0.1, SA.x, 5.5, 9.6, SA.z0, SA.z1, b);
    T.icinde(yer(SA.x, 0, zm, PI / 2), () => kasirYuz(L, b, [-L / 2 + 0.37, L / 2 - 0.37], [-2.0, 0, 2.0], [], { alinlik: true }));
    T.icinde(yer((KX1 + SA.x) / 2, 0, SA.z1, 0), () => kasirYuz(2.4, b, [], [0], [], { alinlik: true })); T.icinde(yer((KX1 + SA.x) / 2, 0, SA.z0, PI), () => kasirYuz(2.4, b, [], [0], [], { alinlik: true }));
    silme([[0.02, 8.78], [0.02, 9.5], [0.22, 9.56], [0.26, 9.7], [-0.3, 9.86]], [[KX1, SA.z0], [SA.x, SA.z0], [SA.x, SA.z1], [KX1, SA.z1]], false, t);
    // revak: köşede kare ayak, üç yuvarlak sütun, üstünde kiriş; arkada ahşap hünkâr kapısı
    silme([[0.02, 4.86], [0.02, 5.2], [0.1, 5.24]], [[KX1, SA.z0], [SA.x, SA.z0], [SA.x, SA.z1], [KX1, SA.z1]], false, t); kutuAra(KX1, SA.x - 0.02, 4.86, 5.52, SA.z0 + 0.02, SA.z1 - 0.02, t);
    kutu(0.92, 3.6, 0.92, SA.x - 0.5, DOSEME, SA.z1 - 0.52, t); kutu(1.06, 0.2, 1.06, SA.x - 0.5, 4.66, SA.z1 - 0.52, t); kutu(1.02, 0.2, 1.02, SA.x - 0.5, DOSEME, SA.z1 - 0.52, t);
    for (const z of [19.75, 17.55, 15.3]) { torna([[0.52, 1.3], [0.52, 1.46], [0.42, 1.52], [0.45, 1.6], [0.38, 1.68], [0.33, 4.4], [0.38, 4.44], [0.38, 4.52], [0.34, 4.56], [0.36, 4.68], [0.5, 4.78]], SA.x - 0.5, 0, z, t, 14); kutu(1.0, 0.12, 1.0, SA.x - 0.5, 4.76, z, t); }
    levha('ahsapKapi', 1.5, 3.0, KX1 + 0.05, DOSEME, 19.0, PI / 2); T.icinde(yer(KX1, 0, 19.0, PI / 2), () => { kutu(0.26, 3.2, 0.12, -0.9, DOSEME, 0.06, b); kutu(0.26, 3.2, 0.12, 0.9, DOSEME, 0.06, b); kutu(2.2, 0.26, 0.2, 0, DOSEME + 3.05, 0.08, b); });
    for (const z of [21.0, 16.6]) T.icinde(yer(KX1, 0, z, PI / 2), () => { kemerLevha('kasirAlt', 0.94, 2.12, 0.24, 0, 2.05, 0.05, 0, 8); cerceve(0.94, 2.12, 0.24, 0.19, 0.12, 0, 2.05, 0.02, b, 8); });
    // seki ve basamaklar (kuzeybatıdan çıkılır)
    kutuAra(KX1, 17.75, -3, DOSEME - 0.12, 12.6, 22.4, t); kutuAra(KX1, 17.85, DOSEME - 0.12, DOSEME, 12.5, 22.5, b);
    for (let i = 0; i < 5; i++) kutuAra(KX1, 16.95, -3, DOSEME - 0.185 * (i + 1), 22.4, 22.4 + 0.36 * (i + 1), b);
    for (let i = 0; i < 4; i++) kutuAra(KX1, 17.5 + i * 0.36, -3, DOSEME - 0.185 * (i + 6), 22.4, 25.0 + 0.38 * i, b);
  }
  // taçkapı duvarı: üç yelpaze pencere, beyaz halkalar, iki yanda taş panolar, ortada mermer kapı
  function tackapi() {
    const b = 'okBeyaz', t = 'okTas', kw = O.KAPI.w / K / 2, kh = O.KAPI.h / K;
    T.icinde(yer(0, 0, KZB), () => {
      for (const u of [-4.24, 0, 4.24]) {
        kemerLevha('yelpaze', 2.9, 1.23, 1.23, u, 5.7, 0.05, 0, 14); cerceve(2.9, 1.24, 1.23, 0.36, 0.14, u, 5.7, 0.02, b, 14);
        T.ek(new THREE.TorusGeometry(0.4, 0.07, 4, T.seg(18)), b, yer(u, 7.86, 0.03));
      }
      for (const s of [-1, 1]) {
        const c = s * 4.13;   // taş pano: konsollu silme, kafesli pencere
        kutu(3.12, 4.0, 0.1, c, DOSEME, 0.05, t); kutu(3.24, 0.34, 0.42, c, 5.28, 0.2, t); kutu(3.0, 0.14, 0.26, c, 5.14, 0.13, t);
        for (const o of [-1.3, 1.3]) { kutu(0.32, 1.2, 0.3, c + o, 3.95, 0.15, t); kutu(0.3, 2.65, 0.16, c + o, DOSEME, 0.08, t); T.ek(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 8).rotateZ(PI / 2), t, yer(c + o, 3.95, 0.24)); }
        levha('pencereKafes', 1.68, 2.3, c, 1.8, 0.115); kutu(2.1, 0.16, 0.2, c, 4.12, 0.08, t); kutu(0.2, 2.5, 0.18, c - 0.94, 1.66, 0.08, t); kutu(0.2, 2.5, 0.18, c + 0.94, 1.66, 0.08, t);
        kutu(0.72, 3.95, 0.22, s * 2.2, DOSEME, 0.1, t); kutu(0.86, 0.26, 0.34, s * 2.2, 5.24, 0.15, t);             // plaster
        sil(0.06, 0.06, 6.9, s * 2.28, 1.4, 0.4, 'okKoyu', 7); kutu(0.36, 0.44, 0.34, s * 2.28, 7.9, 0.3, 'okKoyu'); sil(0.06, 0.06, 6.9, s * 5.82, 1.4, 0.16, 'okKoyu', 7); kutu(0.36, 0.44, 0.34, s * 5.8, 7.9, 0.18, 'okKoyu');   // yağmur olukları
        kutu(0.36, kh + 0.75, 0.3, s * (kw + 0.2), DOSEME, 0.15, b); kutu(0.3, 1.0, 0.36, s * (kw + 0.2), DOSEME + kh - 0.3, 0.2, b);
      }
      kutu(kw * 2 + 0.7, 0.14, 0.32, 0, DOSEME + kh + 0.03, 0.16, b); levha('kitabe', kw * 2 + 0.1, 0.62, 0, DOSEME + kh + 0.14, 0.2); kutu(kw * 2 + 1.0, 0.24, 0.46, 0, 5.46, 0.2, b);
      // kapı tacı: kıvrımlı mermer alınlık
      const sh = new THREE.Shape(); sh.moveTo(-1.18, 0); sh.lineTo(1.18, 0); sh.bezierCurveTo(1.2, 0.3, 0.92, 0.34, 0.82, 0.26); sh.bezierCurveTo(0.8, 0.6, 0.5, 0.66, 0.42, 0.62); sh.bezierCurveTo(0.34, 0.86, 0.14, 0.86, 0, 1.0); sh.bezierCurveTo(-0.14, 0.86, -0.34, 0.86, -0.42, 0.62); sh.bezierCurveTo(-0.5, 0.66, -0.8, 0.6, -0.82, 0.26); sh.bezierCurveTo(-0.92, 0.34, -1.2, 0.3, -1.18, 0);
      const g = new THREE.ShapeGeometry(sh, 6), pz = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pz.count; i++) uv.setXY(i, pz.getX(i) / 2.4 + 0.5, pz.getY(i)); T.ek(karoUV(g, KARO.tac, 1024), 'okResim', yer(0, 5.7, 0.34));
      T.ek(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 5 }), b, yer(0, 5.7, 0.2));
    });
  }
  function cati() {   // kasır çatıları: korkuluk duvarının arkasında alçak, dört yana eğik kurşun örtü (eğimi TAHMİN)
    const kirma = (x0, x1, z0, z1, y, h) => {
      const w = x1 - x0, d = z1 - z0, m = Math.min(w, d) / 2, A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1], E = w > d ? [x0 + m, y + h, z0 + m] : [x0 + m, y + h, z0 + m], F = w > d ? [x1 - m, y + h, z0 + m] : [x0 + m, y + h, z1 - m];
      const P = [], U = [], uc = (a, b, c) => { for (const q of [a, b, c]) { P.push(...q); U.push((Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? q[0] : q[2]) / 0.6, q[1] / 2); } };
      if (w > d) { uc(D, C, F); uc(D, F, E); uc(B, A, E); uc(B, E, F); uc(A, D, E); uc(C, B, F); } else { uc(D, C, F); uc(B, A, E); uc(A, D, F); uc(A, F, E); uc(C, B, E); uc(C, E, F); }
      T.ek(agac(P, U), 'okKursun');
    };
    for (const q of [-1, 1]) { kirma(q > 0 ? KX0 + 0.3 : -KX1 + 0.3, q > 0 ? KX1 - 0.3 : -KX0 - 0.3, KZ0 + 0.1, KZS - 0.05, 9.68, 1.1); kirma(q > 0 ? KXI + 0.3 : -KX1 + 0.3, q > 0 ? KX1 - 0.3 : -KXI - 0.3, KZS - 3, KZ1 - 0.3, 9.68, 0.95); } kirma(KX1 - 2.5, SA.x + 0.25, SA.z0 - 0.25, SA.z1 + 0.25, 9.8, 0.8);
    { const y = 9.72, q = [[-KX0 - 0.4, KZ0], [KX0 + 0.4, KZ0], [KX0 + 0.4, KZB - 0.2], [-KX0 - 0.4, KZB - 0.2]]; T.ek(agac([q[3][0], y, q[3][1], q[2][0], y, q[2][1], q[1][0], y + 0.5, q[1][1], q[3][0], y, q[3][1], q[1][0], y + 0.5, q[1][1], q[0][0], y + 0.5, q[0][1]], [0, 0, 20, 0, 20, 3, 0, 0, 20, 3, 0, 3]), 'okKursun'); }
  }
  // avlu: sahanlık, iki kollu merdiven, krem dökme demir korkuluk, altta demir kapı; dışta taş babalı demir çit
  const CIT = 28.6, CK = 2.0, 
    // rıhtım parçaları (dışbükey): güneybatı yanı, deniz önü, meydan köşesi. Kenarı kıyı çizgisini izler (istanbul-kiyi.js, bu yapının ölçeğinde)
    RIHTIM = [[[9.2, 27.4], [20.6, 27.4], [20.6, -9.5], [9.2, -9.5]], [[20.6, -9.2], [20.6, -9.5], [17.5, -12.6], [6, -12.6], [6, -9.2]], [[6, -9.2], [6, -12.6], [-0.8, -18.6], [-7.5, -22], [-26.5, -17], [-26.5, -9.4], [-13, -9.2]]];
  O.CIT = CIT * K; O.CITKAPI = CK * K;
  // merdivenin iki kenarı (t: 0 altta, 1 sahanlıkta): dışta teras duvarının eğrisi, içte korkuluk; ortadaki her basamak bu ikisinin arasında döner
  const MD = (t) => { const u = 1 - t; return [u * u * 6.1 + 2 * u * t * 5.5 + t * t * 1.9, u * u * 20.95 + 2 * u * t * 18.55 + t * t * 18.55]; }, MI = (t) => [3.87 - 2.0 * t, 20.95 - 0.8 * t];
  O.MERDIVEN = [0, 0.35, 0.7, 1].map((t) => { const a = MD(t), b = MI(t); return [+((a[0] + b[0]) / 2 * K).toFixed(2), +((a[1] + b[1]) / 2 * K).toFixed(2)]; });   // merdivenin orta hattı (birim, alttan üste): cemaat buradan yürür
  function duzey(cok, y, y0, ad, s) {   // yatay çokgen levha: üst yüzü ve dış kenarları (cok: [x, z] sırası; s −1 ise aynalı)
    const P = [], q = cok.map(([x, z]) => [x * s, z]); if (s < 0) q.reverse();
    let A = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A > 0) q.reverse();
    for (let i = 1; i < q.length - 1; i++) P.push(q[0][0], y, q[0][1], q[i][0], y, q[i][1], q[i + 1][0], y, q[i + 1][1]);
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; P.push(a[0], y0, a[1], b[0], y0, b[1], a[0], y, a[1], a[0], y, a[1], b[0], y0, b[1], b[0], y, b[1]); }
    T.ek(agac(P), ad);
  }
  function avlu() {
    const t = 'okTas', b = 'okBeyaz', LX = 1.87, LZ = 20.1, d = DOSEME, N = 10;
    kutuAra(-LX, LX, -3, d - 0.1, KZB, LZ, t); kutuAra(-LX - 0.05, LX + 0.05, d - 0.1, d - 0.02, KZB, LZ + 0.06, b);
    kutuAra(-1.72, 1.72, d - 0.3, d - 0.03, 7.5, 9.6, b); kutuAra(-1.3, 1.3, d - 0.3, d - 0.03, 16.6, KZB + 0.02, b);   // harim kapısının ve taçkapının eşiği
    levha('kapiKanat', 1.23, 1.64, 0, ZEMIN + 0.02, LZ + 0.03); for (const s of [-1, 1]) kutu(0.16, 1.7, 0.1, s * 0.7, ZEMIN, LZ + 0.04, b); kutu(1.56, 0.14, 0.12, 0, ZEMIN + 1.66, LZ + 0.05, b);
    demir('korkuluk', [-LX, d, LZ], [LX, d, LZ], 0.92, 7);
    for (const s of [-1, 1]) {
      // teras: taçkapı duvarı boyunca, ön kenarı merdivenin dış eğrisi
      const kenar = []; for (let i = 0; i <= N; i++) kenar.push(MD(i / N));
      duzey([[LX, KZB], ...kenar.slice().reverse(), [KX0, KZB]], d - 0.1, -3, t, s); duzey([[LX, KZB], ...kenar.slice().reverse().map(([x, z]) => [x, z + 0.04]), [KX0, KZB]], d - 0.02, d - 0.1, b, s);
      for (let i = 0; i < N; i++) demir('korkuluk', [s * kenar[i][0], d, kenar[i][1]], [s * kenar[i + 1][0], d, kenar[i + 1][1]], 0.92, 1);
      for (let i = 0; i < N - 1; i++) { const y = ZEMIN + 0.185 * (i + 1), t0 = i / (N - 1), t1 = (i + 1.25) / (N - 1), D0 = MD(Math.min(1, t0)), D1 = MD(Math.min(1, t1)), I0 = MI(Math.min(1, t0)), I1 = MI(Math.min(1, t1)), c = [D0, I0, I1, D1]; duzey(c, y - 0.05, -3, t, s); duzey([[D0[0] + 0.02, D0[1] + 0.05], [I0[0] - 0.03, I0[1] + 0.05], I1, D1], y, y - 0.05, b, s); }
      const uc = [s * 3.87, ZEMIN + 0.05, 20.99]; demir('korkuluk', uc, [s * LX, d, LZ], 0.92, 5); torna([[0.13, 0], [0.13, 0.14], [0.09, 0.18], [0.1, 0.9], [0.14, 0.95], [0.11, 1.05], [0, 1.12]], uc[0], ZEMIN, uc[2], 'okKusak', 8);
      // dış çit: alçak taş duvar, taş babalar, sivri uçlu krem demir parmaklık
      const xs = [CK, 4.4, 7.1, 9.8, 12.45, 14.95]; for (const x of [CK + 0.2, ...xs.slice(1)]) { kutu(0.46, 3.3, 0.46, s * x, ZEMIN - 1, CIT, b); kutu(0.58, 0.14, 0.58, s * x, ZEMIN + 2.3, CIT, b); T.ek(new THREE.ConeGeometry(0.4, 0.2, 4).rotateY(PI / 4), b, yer(s * x, ZEMIN + 2.54, CIT)); }
      kutuAra(s > 0 ? CK : -14.95, s > 0 ? 14.95 : -CK, ZEMIN - 2, ZEMIN + 0.45, CIT - 0.16, CIT + 0.16, t);
      for (let i = 0; i < xs.length - 1; i++) demir('cit', [s * xs[i], ZEMIN + 0.45, CIT], [s * xs[i + 1], ZEMIN + 0.45, CIT], 1.95, 1);
      demir('kanat', [s * CK, ZEMIN + 0.05, CIT], [s * (CK + 0.3), ZEMIN + 0.05, CIT - 1.8], 2.3, 1);   // açık duran kapı kanatları (orta kapının yeri TAHMİN)
    }
    // rıhtım: caminin deniz ve güneybatı yanını saran taş set; üstü avlu düzeyinde, yüzü sudan dik yükselir
    for (const c of RIHTIM) { const z = ZEMIN + 0.02; duzey(c, z - 0.5, -3.4, t, 1); duzey(c.map(([x, y]) => [x + Math.sign(x) * 0.08, y - 0.08]), z - 0.01, z - 0.5, b, 1); duzey(c, z, z - 0.01, 'okDoseme', 1); }
    // avlu ve ön meydan döşemesi
    T.ek(new THREE.PlaneGeometry(KXI * 2, CIT - KZB + 0.6).rotateX(-PI / 2), 'okDoseme', yer(0, ZEMIN + 0.03, (CIT + KZB) / 2 + 0.3)); T.ek(new THREE.PlaneGeometry(29.6, CIT - KZ1 + 0.2).rotateX(-PI / 2), 'okDoseme', yer(0, ZEMIN + 0.035, (CIT + KZ1) / 2));
  }

  /* ---------- malzemeler ---------- */
  O.malzKur = function (M, A) {   // M: istanbul-yapilar.js malzemeleri; A: { tuval, tasCiz, tam }
    const S = (o) => new THREE.MeshStandardMaterial(o), kat = A.tam ? 2 : 1;
    const R = (t) => () => (t = (t * 16807) % 2147483647) / 2147483647;
    // cephe taşı: açık krem kireçtaşı; sıralar ince, derz belli belirsiz, kornişlerin altında akıntı izi
    const tasOr = (x, w, h, zemin, sira, blok, oyna, derz) => {
      const r = R(4243), H = h / sira; x.fillStyle = zemin; x.fillRect(0, 0, w, h);
      for (let i = 0; i < sira; i++) for (let X = -r() * blok; X < w;) { const bw = blok * (0.55 + r() * 0.9), k = r(); x.fillStyle = k < 0.5 ? 'rgba(120,98,66,' + k * oyna + ')' : 'rgba(255,253,246,' + (k - 0.5) * oyna * 1.6 + ')'; x.fillRect(X, i * H, bw, H); x.fillStyle = 'rgba(98,80,54,' + derz + ')'; x.fillRect(X, i * H, 1, H); X += bw; } 
      for (let i = 0; i < sira; i++) { x.fillStyle = 'rgba(98,80,54,' + derz + ')'; x.fillRect(0, i * H, w, 1); x.fillStyle = 'rgba(255,253,246,' + derz * 1.2 + ')'; x.fillRect(0, i * H + 1, w, 1); }
      return r;
    };
    const tas = A.tuval(512, 512, (x, w, h) => { const r = tasOr(x, w, h, '#e6decf', 30, 52, 0.13, 0.13); for (let i = 0; i < 1500; i++) { x.fillStyle = r() < 0.6 ? 'rgba(110,92,64,' + (0.02 + r() * 0.05) + ')' : 'rgba(255,253,246,' + (0.05 + r() * 0.1) + ')'; x.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); } for (let i = 0; i < 34; i++) { const X = r() * w, W = 3 + r() * 13, Y = r() * h, g = x.createLinearGradient(0, Y, 0, Y + 130); g.addColorStop(0, 'rgba(96,82,60,' + (0.05 + r() * 0.07) + ')'); g.addColorStop(1, 'rgba(96,82,60,0)'); x.fillStyle = g; x.fillRect(X, Y, W, 130); } });
    // minare taşı: yatay damarlı gri-bej traverten, 27 cm'lik sıralar
    const trav = A.tuval(512, 512, (x, w, h) => { const r = tasOr(x, w, h, '#d5cfc1', 24, 74, 0.2, 0.2); for (let i = 0; i < 1900; i++) { const k = r(); x.fillStyle = k < 0.55 ? 'rgba(92,82,66,' + (0.05 + r() * 0.17) + ')' : k < 0.62 ? 'rgba(52,46,38,0.34)' : 'rgba(252,249,241,' + (0.06 + r() * 0.16) + ')'; x.fillRect(r() * w, r() * h, k < 0.62 && k >= 0.55 ? 3 + r() * 14 : 8 + r() * 60, 0.8 + r() * 1.6); } });
    const yiv = A.tuval(192, 256, (x, w, h) => { for (let i = 0; i < 6; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, '#ebe4d6'); g.addColorStop(0.16, '#cbc2af'); g.addColorStop(0.3, '#a0967f'); g.addColorStop(0.55, '#c8bfab'); g.addColorStop(0.86, '#e5decf'); g.addColorStop(1, '#ebe4d6'); x.fillStyle = g; x.fillRect(i * 32, 0, 32, h); } for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(80,64,40,0.16)'; x.fillRect(0, y, w, 1.4); } });
    const kur = A.tuval(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#b3bcc4'); g.addColorStop(0.5, '#c0c9d0'); g.addColorStop(1, '#aeb8c0'); x.fillStyle = g; x.fillRect(0, 0, w, h); let t = 31; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { x.fillStyle = r() < 0.5 ? 'rgba(240,245,248,' + (0.05 + r() * 0.1) + ')' : 'rgba(70,82,92,' + (0.03 + r() * 0.08) + ')'; x.fillRect(r() * w, r() * h, 1 + r() * 4, 4 + r() * 22); } for (const y of [0, 128]) { x.fillStyle = 'rgba(60,72,82,0.3)'; x.fillRect(0, y, w, 2); } x.fillStyle = 'rgba(66,78,88,0.62)'; x.fillRect(0, 0, 4, h); x.fillStyle = 'rgba(245,250,252,0.6)'; x.fillRect(4, 0, 4, h); });
    const pem = A.tuval(128, 128, (x, w, h) => { x.fillStyle = '#efcdb8'; x.fillRect(0, 0, w, h); let t = 57; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(170,110,84,' + (0.02 + r() * 0.05) + ')' : 'rgba(255,236,220,' + (0.03 + r() * 0.06) + ')'; x.beginPath(); x.arc(r() * w, r() * h, 3 + r() * 12, 0, 7); x.fill(); } });
    const res = A.tuval(1024 * kat, 1024 * kat, (x) => { x.scale(kat, kat); x.fillStyle = '#d3c6ab'; x.fillRect(0, 0, 1024, 1024); resimCiz(x); });
    const seb = A.tuval(512, 256, sebekeCiz);
    for (const d of [tas, trav, yiv, kur, res, seb]) d.anisotropy = 4;
    M.okTas = S({ color: '#eadfd6', roughness: 0.86, map: tas }); M.okTrav = S({ color: '#e5dbd8', roughness: 0.88, map: trav }); M.okYiv = S({ color: '#ecdfd6', roughness: 0.86, map: yiv });
    M.okPembe = S({ color: '#ffffff', roughness: 0.92, map: pem }); M.okBeyaz = S({ color: '#dfd6d2', roughness: 0.84, map: tas }); M.okKusak = S({ color: '#cdb07d', roughness: 0.85 }); M.okKursun = S({ color: '#ffffff', roughness: 0.6, metalness: 0.12, map: kur });
    M.okAltin = S({ color: '#e6b545', roughness: 0.38, metalness: 0.35 }); M.okResim = S({ color: '#eee4de', roughness: 0.8, map: res, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    M.okSebeke = S({ color: '#ffffff', roughness: 0.6, map: seb, alphaTest: 0.45, side: THREE.DoubleSide }); M.okKoyu = S({ color: '#5d646a', roughness: 0.7 });
    M.okDoseme = S({ color: '#dcd1c8', roughness: 0.88, map: tas, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  };
  // gece ışığında malzemelerin payı (camiler gibi projektörle aydınlatılır; pencereler dokunun koyuluğuyla karanlık kalır)
  O.GECE = [['okTas', 0.32], ['okTrav', 0.3], ['okYiv', 0.32], ['okPembe', 0.24], ['okBeyaz', 0.28], ['okKusak', 0.24], ['okKursun', 0.16], ['okAltin', 0.4], ['okResim', 0.32], ['okSebeke', 0.2]];

  /* ---------- kur ---------- */
  O.yapi = function (M, tam) {
    const g = new THREE.Group(), ic = new THREE.Group(); ic.scale.setScalar(K); ic.position.y = -DOSEME * K; g.add(ic);
    T = Toplayici(tam);
    harim(); kasir(); for (const s of [-1, 1]) T.icinde(yer(s * M_.x, 0, M_.z), minare);
    const ucgen = T.bitir(ic, M); T = null;
    const u = (v) => v * K, y = (v) => (v - DOSEME) * K, alt = y(ZEMIN);
    // gece: şerefe ışığı
    for (const s of [-1, 1]) { const im = new THREE.Object3D(); im.position.set(u(s * M_.x), y(M_.serefe + 0.7), u(M_.z)); im.userData.serefe = u(1.72); g.add(im); }
    const KM = (KX0 + KX1) / 2;
    return {
      g, ucgen, kat: O.KAT,
      // çarpışma: [0] harim ve [1] kubbe çekirdeği iç mekân kurulunca kalkar; kanatlar dolu
      kati: [[u(AY * 2), y(17.4), u(AY * 2), 0, 0], [u(15), y(27.1), u(15), 0, 0], [u(KX1 - KX0), y(9.9), u(KZ1 - KZ0), u(KM), u((KZ0 + KZ1) / 2)], [u(KX1 - KX0), y(9.9), u(KZ1 - KZ0), -u(KM), u((KZ0 + KZ1) / 2)]],
      // yere basan ayak izi (konum denetimi): harim, kanatlar, hünkâr sekisi, avlu
      iz: [[-9.4, 9.4, -9.4, 9.4], [-KX1, -KX0, KZ0, KZ1], [KX0, KX1, KZ0, KZ1], [KX1, 17.8, 12.5, 25], [-KX0, KX0, KZ0, KZB]].map((r) => r.map(u)),
      kapilar: [{ lx: 0, lz: u(CIT) + 0.6, yaw: 0, tur: 'avlu' }], alt,
      // çevre: taş rıhtım; bahçe payı ve kapı önü meydanı (harita birimi); ağaçlar yalnız meydan yanında (2025 fotoğrafındaki genç ağaçlar)
      cevre: [1.6, 4.5], agaclar: [[-13.2, 1.5, 0.3], [-13.4, 5.4, 0.34], [-17.6, 14, 0.36], [-17.8, 19.5, 0.32], [-17.6, 25, 0.38]].map(([x, z, b]) => [u(x), u(z), b]),
    };
  };
  // iç mekânla birlikte eklenen ince çarpışma parçaları (birim): [x0, x1, z0, z1, y0, y1]
  O.ekKutu = (() => {
    const u = (v) => v * K, y = (v) => (v - DOSEME) * K, z = ZEMIN, L = [];
    const k = (x0, x1, z0, z1, y0, y1) => L.push([u(x0), u(x1), u(z0), u(z1), y(y0), y(y1)]);
    k(-9.2, 9.2, -9.2, KZB, z - 0.3, DOSEME);                                  // harim ve hol döşemesinin altı: dron döşemeden aşağı inmesin
    k(-KX0, KX0, KZB, 18.6, z - 0.3, DOSEME); k(-1.9, 1.9, 18.6, 20.1, z - 0.3, DOSEME);                 // sahanlık
    for (const s of [-1, 1]) for (const [a, b, h] of [[1.9, 3.0, 0.7], [3.0, 4.3, 0.25], [4.3, 6.1, -0.2]]) k(s > 0 ? a : -b, s > 0 ? b : -a, 18.6, 20.6, z - 0.3, h);   // basamaklar
    k(-KX0, KX0, 10.4, KZB, 7.6, 9.9);                                         // bağlantı bölümünün çatısı
    k(KX1, SA.x, SA.z0, SA.z1, 4.9, 10); k(KX1, 17.8, 12.5, 22.5, z - 0.3, DOSEME); k(16.1, 17.1, SA.z1 - 1, SA.z1, DOSEME, 4.9);   // hünkâr salonu, seki, köşe ayağı
    for (const zz of [19.75, 17.55, 15.3]) k(16.2, 17.0, zz - 0.4, zz + 0.4, DOSEME, 4.9);
for (const [x0, x1, z0, z1] of [[-26.5, 0, -18, -9.2], [0, 20, -12.6, -9.2], [9.4, 20.6, -9.2, 9.2], [KX1, 20.6, 9.2, 27.4]]) k(x0, x1, z0, z1, -3.4, z + 0.02);   // rıhtım
    for (const s of [-1, 1]) { k(s > 0 ? CK : -15, s > 0 ? 15 : -CK, CIT - 0.2, CIT + 0.2, z - 0.3, 1.85); }   // çit
    return L;
  })();
  // dışarıdaki bir noktanın yürüme yüksekliği (birim, harim döşemesine göre): avlu, merdiven, sahanlık
  O.yuruYuk = function (lx, lz) {
    const x = Math.abs(lx) / K, z = lz / K, alt = -O.KAT;
    if (z < 18.4) return 0; if (z > 21.0) return alt;
    if (x < 1.9 && z < 20.15) return 0;
    let en = 1e9, t = 0; for (let i = 0; i <= 12; i++) { const a = MD(i / 12), b = MI(i / 12), dx = x - (a[0] + b[0]) / 2, dz = z - (a[1] + b[1]) / 2, q = dx * dx + dz * dz; if (q < en) { en = q; t = i / 12; } }
    return alt * (1 - t);
  };
  window.IST_ORTAKOY = O;
})();
