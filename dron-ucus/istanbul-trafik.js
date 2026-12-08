/* Maket İstanbul: araç trafiği.
   Kullanıcı: "köprülerde hiç hareket yok, şehre hareket ekle; araç trafiği İstanbul'un karakteridir."
   Sahil yolları (Kennedy Caddesi, Boğaz'ın iki yakası, Haliç kıyıları) kıyı çizgisinden içeride çizilir;
   köprü tablalarının şeritlerini istanbul-yapilar.js I.YOLLAR'a ekler. Arabalar, taksiler, otobüsler
   şeritlerde sağdan akar; gece farlar ve stop lambaları yanar. Hepsi kodla çizilir, marka yok. */
(function () {
  'use strict';
  const T = {}, PI = Math.PI;
  let I = null;
  const rnd = (() => { let t = 4242; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; })();
  // sahil yolu bölümleri: [kıyı, en düşük enlem, en yüksek enlem, yoğunluk]
  const BOLUM = [
    ['AVRUPA', 40.99, 41.0215, 1.0],    // Kennedy Caddesi (Marmara kıyısı) ve Sirkeci
    ['AVRUPA', 41.0215, 41.175, 0.8],   // Karaköy–Beşiktaş–Ortaköy–Bebek–Sarıyer
    ['ASYA', 40.99, 41.14, 0.7],        // Haydarpaşa–Üsküdar–Beylerbeyi–Beykoz
    ['HALIC_G', 40, 42, 0.8], ['HALIC_K', 40, 42, 0.6],
  ];
  const ICERI = 7.5, GEN = 2.6;

  T.yolKur = function (I_, sahne) {
    I = I_;
    I.YOLLAR = I.YOLLAR || [];
    const DAIRE = I.YAPI_DAIRE || [];
    const yollar = [];
    for (const [ad, l0, l1, yog] of BOLUM) {
      const kiyi = I.KIYI[ad];
      // '|' ile bölünmüş parçalar
      const parcalar = [[]];
      for (const k of kiyi) { if (k === '|') parcalar.push([]); else parcalar[parcalar.length - 1].push(k); }
      for (const par of parcalar) {
        const ornek = [];
        for (let i = 0; i + 1 < par.length; i++) {
          const a = I.P(par[i][0], par[i][1]), b = I.P(par[i + 1][0], par[i + 1][1]);
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue;
          const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
          for (let s = 0; s < L; s += 4) {
            const lat = par[i][0] + (par[i + 1][0] - par[i][0]) * s / L;
            if (lat < l0 || lat > l1) { ornek.push(null); continue; }
            let nx = tz, nz = -tx;
            const px = a[0] + tx * s, pz = a[1] + tz * s;
            if (I.suMu(px + nx * 6, pz + nz * 6)) { nx = -nx; nz = -nz; }   // içeri yönü
            let x = px + nx * ICERI, z = pz + nz * ICERI;
            if (I.bolgede && I.bolgede(x, z)) { ornek.push(null); continue; }   // ayrıntılı bölgede gerçek caddeler var (istanbul-osm.js)
            // simge yapıların arkasından dolaş (Dolmabahçe, Çırağan gibi saraylar yolla deniz arasında kalır)
            for (let k = 0; k < 30 && DAIRE.some((d) => Math.hypot(x - d[0], z - d[1]) < d[2] + 2); k++) { x += nx * 2; z += nz * 2; }
            ornek.push([x, z]);
          }
        }
        // ardışık parçalara böl, yumuşat
        let run = [];
        const bitir = () => { if (run.length > 6) yollar.push({ p: run, yog }); run = []; };
        for (const o of ornek) {
          if (!o) { bitir(); continue; }
          if (run.length && Math.hypot(o[0] - run[run.length - 1][0], o[1] - run[run.length - 1][1]) > 14) bitir();
          run.push(o);
        }
        bitir();
      }
    }
    for (const y of yollar) {
      for (let g = 0; g < 4; g++) { const q = y.p.map((a) => a.slice()); for (let i = 1; i < q.length - 1; i++) { y.p[i][0] = (q[i - 1][0] + q[i][0] * 2 + q[i + 1][0]) / 4; y.p[i][1] = (q[i - 1][1] + q[i][1] * 2 + q[i + 1][1]) / 4; } }
      // suya düşen ya da çok dik yerdeki noktaları ayıkla
      y.p = y.p.filter(([x, z]) => !I.suMu(x, z));
    }
    // çizim: asfalt şerit + orta kesik çizgi
    const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#55585d'; x.fillRect(0, 0, 16, 64);
    x.fillStyle = '#d9d9d2'; x.fillRect(7, 0, 2, 32); x.fillRect(0, 0, 1, 64); x.fillRect(15, 0, 1, 64);
    const doku = new THREE.CanvasTexture(c); doku.wrapT = THREE.RepeatWrapping; doku.encoding = THREE.sRGBEncoding;
    const malz = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const poz = [], uv = [], ind = [];
    const yuk = (x, z) => I.zemin(x, z).y;
    for (const y of yollar) {
      if (y.p.length < 4) continue;
      const b = poz.length / 3; let v = 0;
      y.y = [];
      for (let i = 0; i < y.p.length; i++) {
        const a = y.p[Math.max(0, i - 1)], d = y.p[Math.min(y.p.length - 1, i + 1)];
        let tx = d[0] - a[0], tz = d[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        const nx = -tz, nz = tx, [px, pz] = y.p[i];
        const h = Math.max(yuk(px, pz), yuk(px + nx * GEN / 2, pz + nz * GEN / 2), yuk(px - nx * GEN / 2, pz - nz * GEN / 2), 0.4) + 0.1;
        y.y.push(h);
        if (i) v += Math.hypot(px - y.p[i - 1][0], pz - y.p[i - 1][1]) / 4;
        poz.push(px + nx * GEN / 2, h, pz + nz * GEN / 2, px - nx * GEN / 2, h, pz - nz * GEN / 2); uv.push(1, v, 0, v);
        if (i) { const k = b + i * 2; ind.push(k - 2, k - 1, k, k - 1, k + 1, k); }
        I.bosBirak(px, pz, 4.6);
      }
      // şeritler: sağdan akış (gidiş yönünün sağı = (−tz, tx))
      const serit = (o) => y.p.map(([px, pz], i) => {
        const a = y.p[Math.max(0, i - 1)], d = y.p[Math.min(y.p.length - 1, i + 1)];
        let tx = d[0] - a[0], tz = d[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        return [px - tz * o, y.y[i], pz + tx * o];
      });
      I.YOLLAR.push({ pts: serit(0.65), yog: y.yog }, { pts: serit(-0.65).reverse(), yog: y.yog });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
    const m = new THREE.Mesh(g, malz); m.receiveShadow = true; sahne.add(m);
    T.yolUzunluk = Math.round(yollar.reduce((t, y) => t + y.p.length * 4, 0));
  };

  /* ---------- araçlar ---------- */
  // tek geometri, köşe renkli: gövde beyaz (örnek rengiyle boyanır), camlar koyu
  function aracGeo(L, W, H, kabin) {
    const parcalar = [];
    const kutu = (w, h, d, x, y, z, renk) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y + h / 2, z); const c = new THREE.Color(renk); const n = b.attributes.position.count, col = []; for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); parcalar.push(b.toNonIndexed()); };
    if (kabin) { kutu(L, H * 0.5, W, 0, 0.08, 0, '#ffffff'); kutu(L * 0.52, H * 0.38, W * 0.92, -L * 0.06, 0.08 + H * 0.5, 0, '#2c3440'); kutu(L * 0.5, 0.03, W * 0.9, -L * 0.06, 0.08 + H * 0.88, 0, '#ffffff'); }
    else { kutu(L, H, W, 0, 0.08, 0, '#ffffff'); kutu(L * 0.96, H * 0.3, W * 1.02, -L * 0.01, 0.08 + H * 0.48, 0, '#2c3440'); kutu(L * 0.02, H * 0.35, W * 0.9, L / 2, 0.08 + H * 0.45, 0, '#2c3440'); }
    // tekerler
    for (const sx of [-0.32, 0.32]) for (const sz of [-1, 1]) kutu(L * 0.16, 0.16, 0.06, sx * L, 0, sz * W * 0.48, '#1a1a1a');
    const g = new THREE.BufferGeometry(); let n = 0; parcalar.forEach((p) => (n += p.attributes.position.count));
    const pz = new Float32Array(n * 3), no = new Float32Array(n * 3), co = new Float32Array(n * 3); let o = 0;
    for (const p of parcalar) { pz.set(p.attributes.position.array, o * 3); no.set(p.attributes.normal.array, o * 3); co.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    g.setAttribute('position', new THREE.BufferAttribute(pz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3));
    return g;
  }
  function farGeo(L, W, H) {   // önde iki beyaz far, arkada iki kırmızı stop
    const ps = [], cs = [];
    const kutu = (x, y, z, r) => { const b = new THREE.BoxGeometry(0.05, 0.08, 0.12).toNonIndexed(); b.translate(x, y, z); ps.push(...b.attributes.position.array); const c = new THREE.Color(r); for (let i = 0; i < b.attributes.position.count; i++) cs.push(c.r, c.g, c.b); };
    for (const sz of [-1, 1]) { kutu(L / 2 + 0.02, 0.08 + H * 0.3, sz * W * 0.32, '#fff6d8'); kutu(-L / 2 - 0.02, 0.08 + H * 0.3, sz * W * 0.32, '#ff2020'); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); return g;
  }
  const TIP = {
    araba: { L: 1.15, W: 0.5, H: 0.5, kabin: true },
    otobus: { L: 3.0, W: 0.62, H: 0.85, kabin: false },
  };
  const RENK = ['#f4f4f2', '#f4f4f2', '#c8ccd0', '#8d9399', '#2a2d31', '#1d2a44', '#7a1f22', '#355c8a', '#5d6b4c', '#b9a27d'];
  const ARAC = [], SERIT = [];
  // tramvay hattıyla boylu boyunca çakışan şerit parçalarını çıkar (hemzemin geçitler kalır)
  function tramvayAyikla(yollar) {
    const H = window.IST_TRAMVAY && IST_TRAMVAY.HAT; if (!H) return yollar;
    const G = new Map(), C = 8, an = (x, z) => ((x / C) | 0) * 100003 + ((z / C) | 0);
    for (let i = 0; i + 1 < H.length; i++) for (let t = 0; t <= 1; t += 0.25) { const x = H[i][0] + (H[i + 1][0] - H[i][0]) * t, z = H[i][1] + (H[i + 1][1] - H[i][1]) * t, k = an(x, z); if (!G.has(k)) G.set(k, []); G.get(k).push(i); }
    const yakin = (x, z) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of G.get(an(x + a * C, z + b * C)) || []) {
        const A = H[i], B = H[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / l2));
        if (Math.hypot(x - A[0] - dx * u, z - A[1] - dz * u) < 1.25) return true;
      }
      return false;
    };
    const cik = [];
    for (const y of yollar) {
      if (y.kopru) { cik.push(y); continue; }
      const ic = y.pts.map((q) => yakin(q[0], q[2]));
      // tek tük noktalar (kesişme) kalır; ardışık 3+ nokta çakışıyorsa o bölüm atılır
      const at = ic.map((v, i) => v && ((ic[i - 1] && ic[i - 2]) || (ic[i - 1] && ic[i + 1]) || (ic[i + 1] && ic[i + 2])));
      let par = [];
      for (let i = 0; i < y.pts.length; i++) { if (at[i]) { if (par.length > 1) cik.push(Object.assign({}, y, { pts: par })); par = []; } else par.push(y.pts[i]); }
      if (par.length > 1) cik.push(par.length === y.pts.length ? y : Object.assign({}, y, { pts: par }));
    }
    return cik;
  }
  /* ---------- YOL AĞI (müfettiş bulgusu, 8 Ara 2026) ----------
     Eskiden her araç kendi yol parçasında gidip gelirdi: parça bitince, yol devam etse bile U dönüşü.
     Oyuncak trenin rayının iki ucuna tampon koymak gibi. Artık her şeridin sonunda "devam" listesi var:
     aynı yerden başlayan ya da gövdesi oradan geçen (T kavşağı) şeritler. Araç kavşakta birini seçer.
     Aradaki birkaç metrelik dikiş açığını kısa bir bağlantı şeridi kapatır. Devamı olmayan çift yönlü yolda
     U dönüşü (çıkmaz sokak gerçekten öyle), tek yönlü çıkmazda araç uzaktaysa başka bir caddede yeniden doğar. */
  function serit(p) { const kum = [0]; for (let i = 1; i < p.length; i++) kum.push(kum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); return { p, kum, L: kum[kum.length - 1], v: 5 }; }
  function agKur() {
    const C = 6, G = new Map(), an = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C);
    const yon = (A, B) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    for (const s of SERIT) for (let i = 0; i < s.p.length; i++) { const q = s.p[i], k = an(q[0], q[2]); let l = G.get(k); if (!l) G.set(k, l = []); l.push(s, i); }
    const uc = (p, i) => p[i < 0 ? p.length + i : i];
    // eş (karşı şerit): biri bittiği yerde öbürü başlar ve tersi
    for (const a of SERIT) {
      if (a.es !== undefined) continue; a.es = null;
      const A0 = a.p[0], A1 = uc(a.p, -1);
      for (const b of SERIT) { if (b === a || b.es) continue; const B0 = b.p[0], B1 = uc(b.p, -1); if (Math.hypot(B0[0] - A1[0], B0[2] - A1[2]) + Math.hypot(B1[0] - A0[0], B1[2] - A0[2]) < 4) { a.es = b; b.es = a; break; } }
    }
    let baglanti = 0;
    for (const a of SERIT) {
      const E = uc(a.p, -1), dA = yon(uc(a.p, -2), E), aday = new Map();
      for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) {
        const l = G.get(an(E[0] + u * C, E[2] + w * C)); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const b = l[k], i = l[k + 1]; if (b === a || b === a.es) continue;
          if (i >= b.p.length - 2 && b.L > 3) continue;   // b'nin son noktası: oraya girersek hemen biter
          const q = b.p[i], d = Math.hypot(q[0] - E[0], q[2] - E[2]); if (d > 5) continue;
          const dB = yon(b.p[i], b.p[Math.min(b.p.length - 1, i + 1)]); if (dA[0] * dB[0] + dA[1] * dB[1] < -0.3) continue;   // geri dönüş değil
          const eski = aday.get(b); if (!eski || d < eski.dd) aday.set(b, { s: b, i, dd: d, duz: dA[0] * dB[0] + dA[1] * dB[1] });
        }
      }
      a.devam = [];
      for (const c of aday.values()) {
        const hedef = c.s.p[c.i];
        if (c.dd < 0.5) a.devam.push({ s: c.s, d: c.s.kum[c.i], duz: c.duz });
        else { const k = serit([E, hedef]); k.v = a.v; k.devam = [{ s: c.s, d: c.s.kum[c.i], duz: 1 }]; k.baglanti = true; a.devam.push({ s: k, d: 0, duz: c.duz }); baglanti++; }
      }
    }
    // ikinci tur: hâlâ devamı olmayan uçlar biraz daha uzağa bakar (otoyol ucu 60 m, cadde 12 m): ileri yönde en yakın şerit
    for (const a of SERIT) {
      if (a.devam.length || a.baglanti) continue;
      const E = uc(a.p, -1), dA = yon(uc(a.p, -2), E), R = a.kopru ? 60 : 12, n = Math.ceil(R / C);
      let en = null;
      for (let u = -n; u <= n; u++) for (let w = -n; w <= n; w++) {
        const l = G.get(an(E[0] + u * C, E[2] + w * C)); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const b = l[k], i = l[k + 1]; if (b === a || b === a.es || i >= b.p.length - 2) continue;
          const q = b.p[i], dx = q[0] - E[0], dz = q[2] - E[2], d = Math.hypot(dx, dz); if (d > R || d < 0.01) continue;
          if ((dx * dA[0] + dz * dA[1]) / d < 0.2) continue;   // önümüzde olsun
          const dB = yon(b.p[i], b.p[i + 1]); if (dA[0] * dB[0] + dA[1] * dB[1] < -0.2) continue;
          if (Math.abs(q[1] - E[1]) > Math.max(1.5, d * 0.08)) continue;   // köprü altından üstüne atlamasın
          if (!en || d < en.d) en = { b, i, d };
        }
      }
      if (en) { const k = serit([E, en.b.p[en.i]]); k.v = a.v; k.devam = [{ s: en.b, d: en.b.kum[en.i], duz: 1 }]; k.baglanti = true; a.devam.push({ s: k, d: 0, duz: 1 }); baglanti++; }
    }
    // devamı olmayanlar: çift yönlüde U dönüşü (eşine), tek yönlüde sanal dönüş şeridi (yalnız yakında, gözün önünde)
    for (const a of SERIT) {
      if (a.devam.length) continue;
      if (a.es) { a.donus = a.es; continue; }
      const p = a.p.slice().reverse(), q = p.map((pt, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1; return [pt[0] - (B[2] - A[2]) / l * 0.55, pt[1], pt[2] + (B[0] - A[0]) / l * 0.55]; });
      a.donus = serit(q); a.donus.v = a.v; a.donus.donus = a; a.donus.devam = []; a.cikmaz = true;
    }
    T.AG = { serit: SERIT.length, baglanti, cikmaz: SERIT.filter((a) => !a.devam.length).length, tekCikmaz: SERIT.filter((a) => a.cikmaz).length };
  }
  const DOGUM = [];
  function sonrakiSerit(a, s, kx, kz) {
    if (s.devam && s.devam.length) {
      // düz gitmeye biraz daha meyilli: kavşakta çoğu araç caddeyi izler
      let top = 0; for (const c of s.devam) top += 0.4 + Math.max(0, c.duz);
      let r = rnd() * top; for (const c of s.devam) { r -= 0.4 + Math.max(0, c.duz); if (r <= 0) return c; }
      return s.devam[0];
    }
    if (s.cikmaz) {
      // tek yönlü çıkmaz: araç gözden uzaktaysa başka bir caddede yeniden doğar (ters yöne gitmesin)
      if ((a.x - kx) ** 2 + (a.z - kz) ** 2 > 220 * 220) {
        if (!DOGUM.length) for (const q of SERIT) if (q.L >= 20 && !q.kopru === !s.kopru) DOGUM.push(q);
        for (let t = 0; t < 6 && DOGUM.length; t++) { const q = DOGUM[(rnd() * DOGUM.length) | 0], m = q.p[(q.p.length / 2) | 0]; if ((m[0] - kx) ** 2 + (m[2] - kz) ** 2 > 260 * 260) return { s: q, d: rnd() * q.L * 0.8 }; }
      }
    }
    return s.donus ? { s: s.donus, d: 0 } : { s, d: 0 };
  }
  T.kur = function (I_, sahne) {
    I = I_; T.SERIT = SERIT;
    if (window.IST_OTOYOL) I.YOLLAR = IST_OTOYOL.ayikla(I.YOLLAR || []);
    I.YOLLAR = tramvayAyikla(I.YOLLAR || []);
    for (const y of I.YOLLAR || []) {
      const p = y.pts; if (p.length < 2) continue;
      const kum = [0]; for (let i = 1; i < p.length; i++) kum.push(kum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
      const L = kum[kum.length - 1]; if (L < 1.5) continue;
      const v = y.kopru ? 5 + rnd() * 3 : 4 + rnd() * 3;
      const s = { p, kum, L, v, kopru: !!y.kopru };
      SERIT.push(s);
      if (L < 20) continue;   // kısa bağlantı şeritlerinde araç doğmaz, yalnız geçilir
      const ara = (y.kopru ? 6.5 : 10) / y.yog;
      for (let d = rnd() * ara; d < L - 2; d += ara * (0.7 + rnd() * 0.6)) {
        const otobus = !y.kopru && rnd() < 0.07 || y.kopru && rnd() < 0.05;
        const taksi = !otobus && rnd() < 0.22;
        ARAC.push({ s, d, i: 0, tip: otobus ? 'otobus' : 'araba', renk: otobus ? (rnd() < 0.5 ? '#2f6db5' : '#d7402f') : taksi ? '#f2c21b' : RENK[(rnd() * RENK.length) | 0] });
      }
    }
    agKur();
    T.MESH = {};
    for (const [ad, t] of Object.entries(TIP)) {
      const liste = ARAC.filter((a) => a.tip === ad); if (!liste.length) continue;
      const m = new THREE.InstancedMesh(aracGeo(t.L, t.W, t.H, t.kabin), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }), liste.length);
      const f = new THREE.InstancedMesh(farGeo(t.L, t.W, t.H), new THREE.MeshBasicMaterial({ vertexColors: true }), liste.length);
      m.frustumCulled = false; f.frustumCulled = false; f.visible = false;
      const c = new THREE.Color();
      liste.forEach((a, k) => { a.k = k; m.setColorAt(k, c.set(a.renk).convertSRGBToLinear()); });
      const rk = Float32Array.from(m.instanceColor.array), renk = new Int32Array(liste.length).fill(-1);
      for (let k = 0; k < liste.length; k++) renk[k] = k;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = f.count = 0;
      sahne.add(m, f);
      if (I.ctx && I.ctx.GECE) I.ctx.GECE.nesne.push(f);
      T.MESH[ad] = { m, f, liste, rk, renk, n: 0 };
    }
    T.aracSayisi = ARAC.length;
  };
  const _o = new THREE.Object3D();
  const GOR2 = 650 * 650;
  T.adim = function (dt, p, KUTULAR) {
    if (!ARAC.length) return;
    const kam = I.ctx && I.ctx.kamera, kx = kam ? kam.position.x : p.x, kz = kam ? kam.position.z : p.z;
    for (const M of Object.values(T.MESH)) M.n = 0;
    for (const a of ARAC) {
      let s = a.s; a.d += s.v * dt;
      for (let g = 0; g < 4 && a.d >= s.L; g++) { const fazla = Math.min(a.d - s.L, 1), c = sonrakiSerit(a, s, kx, kz); a.s = s = c.s; a.d = c.d + fazla; a.i = 0; }
      if (a.d >= s.L) a.d = s.L - 0.01;
      while (a.i < s.kum.length - 2 && s.kum[a.i + 1] < a.d) a.i++;
      const i = a.i, u = (a.d - s.kum[i]) / ((s.kum[i + 1] - s.kum[i]) || 1), A = s.p[i], B = s.p[i + 1];
      a.x = A[0] + (B[0] - A[0]) * u; a.y = A[1] + (B[1] - A[1]) * u; a.z = A[2] + (B[2] - A[2]) * u;
      a.yaw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]);
      // yalnız yakındaki araçlar çizilir: uzaktakiler zaten bir pikselden küçük (kasma düzeltmesi)
      const dx = a.x - kx, dz = a.z - kz; if (dx * dx + dz * dz > GOR2) continue;
      const M = T.MESH[a.tip], j = M.n++, e = M.m.instanceMatrix.array, ef = M.f.instanceMatrix.array, b = j * 16, c = Math.cos(a.yaw), sn = Math.sin(a.yaw);
      e[b] = c; e[b + 1] = 0; e[b + 2] = -sn; e[b + 3] = 0; e[b + 4] = 0; e[b + 5] = 1; e[b + 6] = 0; e[b + 7] = 0;
      e[b + 8] = sn; e[b + 9] = 0; e[b + 10] = c; e[b + 11] = 0; e[b + 12] = a.x; e[b + 13] = a.y; e[b + 14] = a.z; e[b + 15] = 1;
      for (let q = 0; q < 16; q++) ef[b + q] = e[b + q];
      if (M.renk[j] !== a.k) { M.renk[j] = a.k; const ca = M.m.instanceColor.array; ca[j * 3] = M.rk[a.k * 3]; ca[j * 3 + 1] = M.rk[a.k * 3 + 1]; ca[j * 3 + 2] = M.rk[a.k * 3 + 2]; M.renkDegisti = true; }
    }
    for (const M of Object.values(T.MESH)) {
      M.m.count = M.f.count = M.n;
      M.m.instanceMatrix.updateRange.count = M.f.instanceMatrix.updateRange.count = M.n * 16;
      M.m.instanceMatrix.needsUpdate = true; M.f.instanceMatrix.needsUpdate = true;
      if (M.renkDegisti) { M.m.instanceColor.needsUpdate = true; M.renkDegisti = false; }
    }
    // çarpışma: dronun yakınındaki araçlar
    for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].arac) KUTULAR.splice(i, 1);
    for (const a of ARAC) {
      if (Math.abs(a.x - p.x) > 8 || Math.abs(a.z - p.z) > 8 || Math.abs(a.y - p.y) > 6) continue;
      const t = TIP[a.tip], bas = KUTULAR.length;
      I.donukKutu(KUTULAR, a.x, a.z, t.L, t.W, a.yaw, a.y, a.y + t.H + 0.08, 'araba');
      for (let j = bas; j < KUTULAR.length; j++) KUTULAR[j].arac = true;
    }
  };
  window.IST_TRAFIK = T;
})();
