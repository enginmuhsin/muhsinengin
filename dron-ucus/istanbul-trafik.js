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
    for (const y of yollar) for (let g = 0; g < 4; g++) { const q = y.p.map((a) => a.slice()); for (let i = 1; i < q.length - 1; i++) { y.p[i][0] = (q[i - 1][0] + q[i][0] * 2 + q[i + 1][0]) / 4; y.p[i][1] = (q[i - 1][1] + q[i][1] * 2 + q[i + 1][1]) / 4; } }
    // suya düşen noktalarda yolu böl (Haliç bulgusu, 16 Ara 2026): eskiden su noktaları yalnızca siliniyordu, yol da iki
    // kıyı arasında koyun üstünden dümdüz atlıyordu (Hasköy). Kopan iki uç ayrı yol olur, araç koyun ucunda döner.
    { const bolunmus = [];
      for (const y of yollar) { let run = []; for (const q of y.p) { if (I.suMu(q[0], q[1])) { if (run.length) bolunmus.push({ p: run, yog: y.yog }); run = []; } else run.push(q); } if (run.length) bolunmus.push({ p: run, yog: y.yog }); }
      yollar.length = 0; yollar.push(...bolunmus); }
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
        // 21 Ara 2026 denetimi (Haydarpaşa'da yolun üstünde ev): noktalar seyrek olunca daireler arasında boşluk kalıyor,
        // oraya OSM evi dikiliyordu. İki nokta arası da 3 birimde bir boş bırakılır.
        if (i) { const q = y.p[i - 1], uz = Math.hypot(px - q[0], pz - q[1]), m = Math.ceil(uz / 3); for (let k = 1; k < m; k++) I.bosBirak(q[0] + (px - q[0]) * k / m, q[1] + (pz - q[1]) * k / m, 4.6); }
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
  // Öğretmen isteği (15 Ara 2026): araçlar binaların yanında büyük duruyordu, "bire yakın" his istendi.
  // Gövdeler 0,6 ile küçültülür: binek ≈ 0,69 maket m (simge yapıların 1:6,7 ölçeğinde 4,6 m), otobüs ≈ 1,8.
  const AK = 0.6;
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
  /* Havada giden araba düzeltmesi (öğretmen, 17 Ara 2026: "karaköyde arabalar havadan uçuyor"): araç iki şerit noktası
     arasında dümdüz gider. Noktalar seyrekse ve arada çukur varsa (iki tepe arası, kıyı rıhtımı) araba çukurun üstünden
     havada geçer. Köprü olmayan şeritte uzun aralıklara ara noktalar eklenir, her biri yerin hemen üstüne oturtulur.
     Benzetme: ipi iki çividen gerince ip çukurun üstünde havada kalır; araya çivi çakınca ip yere yatar. */
  function yereYatir(p) {
    const Y = (x, z) => { const r = I.zemin(x, z); return Math.max(r.su ? 0.4 : r.y, 0.4) + 0.1; };
    const o = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(L / 1.25);   // 21 Ara: 2,5'ten 1,25'e (dar vadide yol havada kalıyordu)
      for (let k = 1; k < n; k++) {
        const u = k / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, dz = a[1] + (b[1] - a[1]) * u;
        o.push([x, Math.min(dz, Math.max(Y(x, z), dz - 3)), z]);   // yalnız aşağı çekilir (tepede yola gömülmez); en çok 30 m
      }
      o.push(b);
    }
    return o;
  }
  // 21 Ara 2026 denetimi ("yol çok dik", 26 bulgu): arazi ızgarası 50 m'lik; yamaçta iki ızgara noktası arasında yol
  // basamak gibi kırılıyor, araç bir anda %60-100 eğimle tırmanıyordu. Şeridin yükseklik dizisi yumuşatılır: art arda iki
  // nokta arasındaki eğim maketteki sınırı (gerçekte %34, dikey abartıyla %51) aşmasın. Yol yerden en çok 2,5 m kalkar, en çok 7,5 m gömülür (araç havada görünmesin).
  function egimSinirla(p) {
    const S = 0.34 * (I.DIKEY || 1), PAY = 0.25, n = p.length; if (n < 3) return p;
    const y0 = p.map((q) => q[1]), y = y0.slice(), d = [];
    for (let i = 1; i < n; i++) d.push(Math.max(0.05, Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])));
    for (let it = 0; it < 60; it++) {
      let fazla = false;
      for (let i = 1; i < n; i++) {
        const lim = S * d[i - 1], f = y[i] - y[i - 1];
        if (Math.abs(f) > lim) { const e = (Math.abs(f) - lim) / 2 * Math.sign(f); y[i] -= e; y[i - 1] += e; fazla = true; }
      }
      for (let i = 0; i < n; i++) y[i] = Math.min(y0[i] + PAY, Math.max(y0[i] - PAY * 3, y[i]));   // yarma (yola gömülme) dolgudan üç kat serbest: araç havada görünmesin
      if (!fazla) break;
    }
    return p.map((q, i) => [q[0], y[i], q[2], ...q.slice(3)]);
  }
  function serit(p) { const kum = [0]; for (let i = 1; i < p.length; i++) kum.push(kum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); return { p, kum, L: kum[kum.length - 1], v: 5 }; }
  // bağlantı şeridi suyun üstünden geçmesin (Haliç bulgusu, 16 Ara 2026): kıyıda kopan iki yol ucunu dümdüz birleştiren
  // kısa şerit, aracı koyun içinden geçiriyordu. Köprü tablası üstündeki iki şerit arasındaki bağlantı serbest.
  // 21 Ara 2026: deniz çokgeni (suMu) dereleri ve kıyının ince girintilerini görmüyordu; zeminin kendi su bilgisine bakılır
  const suGecer = (A, B, kopru) => { if (kopru) return false; const d = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.ceil(d / 0.8); for (let k = 1; k < n; k++) if (I.zemin(A[0] + (B[0] - A[0]) * k / n, A[2] + (B[2] - A[2]) * k / n).su) return true; return false; };
  // 21 Ara 2026 denetimi ("araba havada", Kandilli): otoyol viyadüğü yerden 15-20 m yüksekte geçerken altındaki caddenin
  // ucu ona görünmez bir bağlantıyla bağlanıyordu; araba havaya tırmanıp viyadüğe çıkıyordu. Köprü/viyadük şeridi ile
  // zemin şeridi arasında bağlantı, ancak ikisi aynı yükseklikte (5 m içinde) buluşuyorsa kurulur.
  const sicrar = (A, B, ak, bk) => { if (!!ak === !!bk) return false; const K = ak ? A : B; return Math.abs(B[1] - A[1]) > 0.5 || K[1] - I.zemin(K[0], K[2]).y > 0.6; };   // viyadüğün ortasına (yerden 6 m+) cadde bağlanmaz
  // uzun düz bağlantı (köprü/otoyol ucu, 60 m'ye kadar) yolu yerden 6 m+ yüksekten geçiyorsa kurulmaz (Galata Köprüsü
  // başında 370 m'lik bağlantı Eminönü'nün üstünden havada gidiyordu)
  const havadan = (A, B) => { const d = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.ceil(d / 1.5);
    for (let k = 1; k < n; k++) { const u = k / n, x = A[0] + (B[0] - A[0]) * u, z = A[2] + (B[2] - A[2]) * u, r = I.zemin(x, z), kb = I.kopruYuzey ? I.kopruYuzey(x, z) : null;
      if (A[1] + (B[1] - A[1]) * u - Math.max(r.su ? 0.4 : r.y, kb == null ? -1e9 : kb) > 0.6) return true; }
    return false; };
  // 28 Ara 2026 (havadaki arabalar): iki otoyol ucu arasındaki uzun bağlantı dümdüz bir çizgiydi; Çamlıca'nın güneyinde 420 m boyunca
  // yerden 14 m yüksekte, altında yol olmadan geçiyordu. İki ucu da yerdeyse bağlantı araziye yatar ve altına asfalt serilir (bagYolCiz).
  const BAG_YOL = [];
  function bagla(A, B, kopru) {
    if (!kopru) return yereYatir([A, B]);
    const yerde = (q) => q[1] - I.zemin(q[0], q[2]).y < 0.6;
    if (Math.hypot(B[0] - A[0], B[2] - A[2]) < 3 || !yerde(A) || !yerde(B)) return [A, B];
    const p = yereYatir([A, B]); BAG_YOL.push(p); return p;
  }
  function bagYolCiz(sahne) {
    const P = [], ix = [], G2 = 0.75, cizili = [];
    for (const p of BAG_YOL) {
      const O = p[0], S = p[p.length - 1]; if (cizili.some(([a, b]) => Math.hypot(a[0] - O[0], a[2] - O[2]) + Math.hypot(b[0] - S[0], b[2] - S[2]) < 2)) continue; cizili.push([O, S]);   // yan yana iki şeride tek yol
      const l = Math.hypot(S[0] - O[0], S[2] - O[2]) || 1, nx = -(S[2] - O[2]) / l * G2, nz = (S[0] - O[0]) / l * G2;
      p.forEach(([x, y, z], i) => { const n = P.length / 3; for (const k of [-1, 1]) P.push(x + nx * k, Math.max(y - 0.03, I.zemin(x + nx * k, z + nz * k).y + 0.05), z + nz * k); if (i) ix.push(n - 2, n - 1, n, n - 1, n + 1, n); });
    }
    if (!ix.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#4a4d52', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; sahne.add(m);
  }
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
          if (Math.abs(q[1] - E[1]) > Math.max(0.6, d * 0.25) || sicrar(E, q, a.kopru, b.kopru)) continue;   // üst üste iki yol (köprü altı): araç yukarı aşağı sıçramasın
          const dB = yon(b.p[i], b.p[Math.min(b.p.length - 1, i + 1)]); if (dA[0] * dB[0] + dA[1] * dB[1] < -0.3) continue;   // geri dönüş değil
          // kısır döngü düzeltmesi (14 Ara 2026): yanımızdaki paralel şeride geri atlamasın. Eskiden iki şeritli tek yönlü
          // yolun şeritleri birbirinin sonuna bağlanıyordu: araç şeridin sonunda yan şeride 4 m geri atlıyor, onun sonunda
          // da ilk şeride geri dönüyordu; böylece aynı 4 metrede sonsuza dek dönüyordu. Bağlanılan nokta arkamızda olmasın,
          // ve bağlandığımız şerit tam bizim bittiğimiz yerde bitiyorsa (kardeş şerit) oraya geçilmesin.
          if ((q[0] - E[0]) * dA[0] + (q[2] - E[2]) * dA[1] < -1.5) continue;
          const bE = uc(b.p, -1); if (b.L - b.kum[i] < 8 && Math.hypot(bE[0] - E[0], bE[2] - E[2]) < 5) continue;
          if (d > 0.5 && suGecer(E, q, a.kopru && b.kopru)) continue;
          const eski = aday.get(b); if (!eski || d < eski.dd) aday.set(b, { s: b, i, dd: d, duz: dA[0] * dB[0] + dA[1] * dB[1] });
        }
      }
      a.devam = [];
      for (const c of aday.values()) {
        const hedef = c.s.p[c.i];
        if (c.dd < 0.5) a.devam.push({ s: c.s, d: c.s.kum[c.i], duz: c.duz });
        else { const k = serit(bagla(E, hedef, a.kopru || c.s.kopru)); k.v = a.v; k.devam = [{ s: c.s, d: c.s.kum[c.i], duz: 1 }]; k.baglanti = true; a.devam.push({ s: k, d: 0, duz: c.duz }); baglanti++; }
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
          if (Math.abs(q[1] - E[1]) > Math.max(1.5, d * 0.08) || sicrar(E, q, a.kopru, b.kopru)) continue;   // köprü altından üstüne atlamasın
          if (suGecer(E, q, a.kopru && b.kopru) || (!(a.kopru && b.kopru) && havadan(E, q))) continue;
          if (!en || d < en.d) en = { b, i, d };
        }
      }
      if (en) { const k = serit(bagla(E, en.b.p[en.i], a.kopru || en.b.kopru)); k.v = a.v; k.devam = [{ s: en.b, d: en.b.kum[en.i], duz: 1 }]; k.baglanti = true; a.devam.push({ s: k, d: 0, duz: 1 }); baglanti++; }
    }
    // Sapaklar (14 Ara 2026): eskiden araç yalnız şeridin sonunda başka şeride geçebiliyordu. Ana cadde kavşakta bitmeden
    // devam ediyorsa ondan yan sokağa hiç girilemiyordu; yan sokaktan caddeye çıkılıyor ama girilmiyordu, sokaklar boşalıyordu.
    // Artık bir şeridin başlangıcı başka bir şeridin gövdesine 3,5 m'den yakınsa, o gövdede bir "sapak" var: oradan geçen araç
    // arada bir sokağa döner.
    for (const b of SERIT) {
      if (b.p.length < 2) continue;
      const S = b.p[0], dS = yon(S, b.p[1]), en = new Map();
      for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) {
        const l = G.get(an(S[0] + u * C, S[2] + w * C)); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const a = l[k], j = l[k + 1]; if (a === b || a === b.es || j < 2 || j > a.p.length - 3 || a.kum[j] < 4) continue;
          const q = a.p[j], d = Math.hypot(q[0] - S[0], q[2] - S[2]); if (d > 3.5 || Math.abs(q[1] - S[1]) > 1.5 || sicrar(q, S, a.kopru, b.kopru) || suGecer(q, S, a.kopru && b.kopru)) continue;   // sapak da kıyıda suya, viyadükte havaya girmesin
          const dA = yon(a.p[j], a.p[j + 1]), duz = dA[0] * dS[0] + dA[1] * dS[1]; if (duz < -0.3) continue;
          const e = en.get(a); if (!e || d < e.dd) en.set(a, { j, dd: d, duz });
        }
      }
      for (const [a, c] of en) {
        const k = serit(bagla(a.p[c.j], S, a.kopru || b.kopru)); k.v = a.v; k.devam = [{ s: b, d: 0, duz: 1 }]; k.baglanti = true;
        (a.sapak = a.sapak || []).push({ d: a.kum[c.j], s: k, duz: c.duz });
      }
    }
    for (const a of SERIT) if (a.sapak) a.sapak.sort((x, y) => x.d - y.d);
    // U dönüşü yedeği: eşi (karşı şerit) yoksa, uçta 4,5 m içinde ters yönde giden gerçek bir şerit aranır. Yol parçaları
    // tramvay hattı ya da otoyol yüzünden farklı yerlerden kesilince eşler eşleşemiyor; araç ucunda karşı şeride dönebilsin.
    const tersSerit = (a) => {
      const E = uc(a.p, -1), dA = yon(uc(a.p, -2), E); let en = null;
      for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) {
        const l = G.get(an(E[0] + u * C, E[2] + w * C)); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const b = l[k], i = l[k + 1]; if (b === a || i >= b.p.length - 2) continue;
          const q = b.p[i], d = Math.hypot(q[0] - E[0], q[2] - E[2]); if (d > 4.5 || Math.abs(q[1] - E[1]) > 1.5 || sicrar(E, q, a.kopru, b.kopru) || suGecer(E, q, a.kopru && b.kopru)) continue;
          const dB = yon(b.p[i], b.p[i + 1]); if (dA[0] * dB[0] + dA[1] * dB[1] > -0.6) continue;
          if (!en || d < en.d) en = { b, i, d };
        }
      }
      if (!en) return null;
      const k = serit(bagla(E, en.b.p[en.i], a.kopru || en.b.kopru)); k.v = a.v; k.devam = [{ s: en.b, d: en.b.kum[en.i], duz: 1 }]; k.baglanti = true; return k;
    };
    // devamı olmayanlar: çift yönlüde U dönüşü (eşine ya da karşı şeride), tek yönlüde sanal dönüş şeridi (yalnız yakında, gözün önünde)
    for (const a of SERIT) {
      if (a.es) { a.donus = a.es; continue; }
      const t = tersSerit(a); if (t) { a.donus = t; continue; }
      if (a.devam.length) continue;
      const yana = a.kopru ? 0.3 : 0.55;   // viyadükte dönüş şeridi tablanın kenarından taşmasın (araç boşlukta gidiyordu)
      const p = a.p.slice().reverse(), q = p.map((pt, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1; return [pt[0] - (B[2] - A[2]) / l * yana, pt[1], pt[2] + (B[0] - A[0]) / l * yana]; });
      a.donus = serit(q); a.donus.v = a.v; a.donus.donus = a; a.donus.devam = []; a.cikmaz = true;
    }
    akisKur();
    T.AG = { serit: SERIT.length, baglanti, cikmaz: SERIT.filter((a) => !a.devam.length).length, tekCikmaz: SERIT.filter((a) => a.cikmaz).length, kuyu: SERIT.filter((a) => !a.iyi).length };
  }
  /* ---------- KUYU AYIKLAMA (14 Ara 2026) ----------
     Kullanıcı: "Bazı yerlerde hiç araç trafiği yok, bazı yerlerde kısır döngü."
     Yol ağı tek parça değil: harita kenarında kesilen tek yönlü sokaklar, birkaç metrelik kopuk parçalar var. Araç böyle bir
     parçaya girince çıkamıyor, birkaç metrede gidip gelip duruyor (kısır döngü). Zamanla bütün araçlar bu "kuyulara" dolup
     asıl caddeler boşalıyordu (boş yollar). Su borusu benzetmesi: ana şebekeye geri dönmeyen kör borulara su girer ama çıkmaz.
     Burada şeritlerden bir yön grafiği kurulur; içinde araçların dönüp dolaşabildiği en az 300 m'lik ağlar (güçlü bağlı
     bileşenler) bulunur. Böyle bir ağa ulaşabilen şerit "iyi"dir. Araç kavşakta yalnız iyi şeritlere sapar, araçlar yalnız
     iyi şeritlerde doğar; böylece hiçbir araç kuyuya düşmez. */
  function akisKur() {
    const N = [], id = new Map(), ekle = (s) => { if (s && !id.has(s)) { id.set(s, N.length); N.push(s); } };
    for (const s of SERIT) ekle(s);
    for (let k = 0; k < N.length; k++) { const s = N[k]; for (const c of s.devam || []) ekle(c.s); for (const c of s.sapak || []) ekle(c.s); ekle(s.donus); }
    // Araç bir şeride çoğu zaman başından değil kavşak noktasından girer ve ondan önceki sapaklara hiç uğramaz. Bu yüzden
    // grafın düğümü "şerit + kaçıncı sapaktan sonra girildiği"dir (sapaksız şeridin tek düğümü vardır).
    const bas = new Int32Array(N.length + 1); N.forEach((s, i) => { bas[i + 1] = bas[i] + (s.sapak ? s.sapak.length + 1 : 1); });
    const n = bas[N.length], serOf = new Int32Array(n); N.forEach((s, i) => { for (let j = bas[i]; j < bas[i + 1]; j++) serOf[j] = i; });
    const dugum = (t, e) => { const i = id.get(t); let k = 0; if (t.sapak) while (k < t.sapak.length && t.sapak[k].d <= e + 1e-6) k++; return bas[i] + k; };
    // araç gerçekte nereye gidebilir: şerit sonunda kavşak seçenekleri (yoksa U dönüşü), yolda girişten sonraki sapaklar
    const sonraki = (j) => {
      const s = N[serOf[j]], k = j - bas[serOf[j]], o = s.devam && s.devam.length ? s.devam.map((c) => dugum(c.s, c.d)) : s.donus ? [dugum(s.donus, 0)] : [];
      if (s.sapak) for (let m = k; m < s.sapak.length; m++) o.push(dugum(s.sapak[m].s, 0));
      return o;
    };
    const sira = new Int32Array(n), dip = new Int32Array(n), ustte = new Uint8Array(n), bil = new Int32Array(n), iyi = new Uint8Array(n);
    for (let tur = 0; tur < 6; tur++) {
      const adj = []; for (let j = 0; j < n; j++) adj.push(sonraki(j));
      // Tarjan: güçlü bağlı bileşenler (özyinelemesiz)
      sira.fill(-1); const yigin = []; let say = 0, nb = 0;
      for (let r = 0; r < n; r++) {
        if (sira[r] >= 0) continue;
        const cs = [r, 0]; sira[r] = dip[r] = say++; yigin.push(r); ustte[r] = 1;
        while (cs.length) {
          const v = cs[cs.length - 2], j = cs[cs.length - 1];
          if (j < adj[v].length) {
            cs[cs.length - 1]++; const w = adj[v][j];
            if (sira[w] < 0) { sira[w] = dip[w] = say++; yigin.push(w); ustte[w] = 1; cs.push(w, 0); } else if (ustte[w]) dip[v] = Math.min(dip[v], sira[w]);
          } else {
            cs.length -= 2; if (cs.length) { const u = cs[cs.length - 2]; dip[u] = Math.min(dip[u], dip[v]); }
            if (dip[v] === sira[v]) { let w; do { w = yigin.pop(); ustte[w] = 0; bil[w] = nb; } while (w !== v); nb++; }
          }
        }
      }
      // bileşen uzunluğu (bir şerit bileşende birden çok düğümle bulunsa da bir kez sayılır)
      const bilL = new Float64Array(nb), sayildi = new Int32Array(N.length).fill(-1);
      for (let j = 0; j < n; j++) { const i = serOf[j]; if (!N[i].baglanti && sayildi[i] !== bil[j]) { sayildi[i] = bil[j]; bilL[bil[j]] += N[i].L; } }
      // büyük ağlardan geriye doğru: oraya ulaşabilen her düğüm iyidir
      const ters = []; for (let j = 0; j < n; j++) ters.push([]); adj.forEach((l, v) => l.forEach((w) => ters[w].push(v)));
      const q = []; for (let j = 0; j < n; j++) { iyi[j] = bilL[bil[j]] >= 300 ? 1 : 0; if (iyi[j]) q.push(j); }
      while (q.length) { const v = q.pop(); for (const u of ters[v]) if (!iyi[u]) { iyi[u] = 1; q.push(u); } }
      // kavşak seçenekleri: iyi seçenek varsa yalnız onlar kalır; hiç yoksa ve U dönüşü iyi bir yere çıkıyorsa kavşakta
      // geri dönülür (küçük bir sokak halkasına girip orada dönüp durmak yerine). Bu, ağı değiştirdiği için hesap
      // değişiklik kalmayana dek yinelenir.
      let degisti = false;
      for (const s of N) {
        if (!s.devam || !s.devam.length) continue;
        const iyiler = s.devam.filter((c) => iyi[dugum(c.s, c.d)]);
        if (iyiler.length) { if (iyiler.length < s.devam.length) s.devam = iyiler; }
        else if (s.donus && iyi[dugum(s.donus, 0)]) { s.devam = []; degisti = true; }
      }
      if (!degisti) break;
    }
    N.forEach((s, i) => { s.iyi = !!iyi[bas[i]]; });   // şeridin başından girince iyi mi
    for (const s of N) if (s.sapak) { s.sapak = s.sapak.filter((c) => c.s.iyi); if (!s.sapak.length) s.sapak = null; }   // kuyuya sapılmaz
  }
  // DOGUM: araçların yeniden doğabileceği iyi şeritler; DKUM: uzunluk × yoğunluk birikimi (uzun ve işlek caddeye daha çok araç)
  const DOGUM = [], DKUM = [];
  // gözden uzaktaki bir şeride taşı (kamera 300 m'den yakın değilse); bulunamazsa null.
  // Birkaç aday arasından en boş olanı seçilir: taşınan araçlar boşalmış semtleri doldurur (su terazisi gibi).
  function uzaktaDog(kx, kz) {
    const top = DKUM[DKUM.length - 1];
    let en = null, enD = Infinity;
    // 23 Ara 2026 (sahip: "Boğaz'ın diğer başında yollar, köprüler bomboş"): otoyollar ve kuzey yolları zamanla araç kaybediyordu
    // (6 dakikada %35). Taşınan araç, ilk dağılıma göre en çok araç kaybetmiş yola gider; daha çok aday denenir.
    for (let t = 0, b = 0; t < 24 && b < 8 && top; t++) {
      let lo = 0, hi = DKUM.length - 1; const r = rnd() * top;
      while (lo < hi) { const m = (lo + hi) >> 1; if (DKUM[m] < r) lo = m + 1; else hi = m; }
      const q = DOGUM[lo], m = q.p[(q.p.length / 2) | 0];
      if ((m[0] - kx) ** 2 + (m[2] - kz) ** 2 <= 300 * 300) continue;
      b++; const dl = (q.n || 0) / ((q.n0 || 0) + 0.5);
      if (dl < enD) { en = q; enD = dl; }
    }
    return en && { s: en, d: rnd() * en.L * 0.8 };
  }
  // şeritteki araç sayısı (bağlantı şeridi için vardığı şeridinki): boşsa 3 kat, 10 m'de bir araç varsa ~1, kalabalıksa daha az
  const varis = (s) => (s.baglanti && s.devam.length ? s.devam[0].s : s);
  const bosluk = (s) => { const v = varis(s); return Math.min(3, Math.max(0.25, 1.3 / (0.43 + 10 * (v.n || 0) / Math.max(v.L, 5)))); };
  function gec(a, s) { const e = varis(a.s), y = varis(s); if (e !== y) { e.n--; y.n = (y.n || 0) + 1; } a.s = s; }
  const TASI_SN = 90;
  function sonrakiSerit(a, s, kx, kz) {
    // Dengeleme: ağın bazı bölümleri tek yönlü akar (araç çıkar ama geri gelmez) ve zamanla boşalır. Gözden uzaktaki
    // (250 m'den öte) araç arada bir başka uzak bir caddeye taşınır; böylece araçlar şehre eşit yayılı kalır.
    // Taşınma olasılığı şeritte geçen süreyle orantılıdır (ortalama ~90 s'de bir): şerit başına sabit olsaydı kısa
    // şeritli sık sokaklar (Sultanahmet gibi) araçlarını daha hızlı kaybeder, zamanla boşalırdı.
    // Uzaktaki araç birkaç pikselden küçük olduğu için taşınması fark edilmez.
    const uzak = (a.x - kx) ** 2 + (a.z - kz) ** 2 > 250 * 250;
    if (uzak && (s.cikmaz || rnd() < s.L / Math.max(s.v, 1) / TASI_SN)) { const y = uzaktaDog(kx, kz); if (y) return y; }
    if (s.devam && s.devam.length) {
      // düz gitmeye biraz daha meyilli: kavşakta çoğu araç caddeyi izler
      // ve boş sokağa daha meyilli: sürücü kalabalık caddeden kaçar; böylece araçlar ağa eşit yayılır, bir yer boşalıp
      // bir yer tıkanmaz (dronun hemen çevresinde araç taşınamadığı için dengeyi bu seçim kurar)
      const w = s.devam.map((c) => (0.4 + Math.max(0, c.duz)) * bosluk(c.s));
      let top = 0; for (const x of w) top += x;
      let r = rnd() * top; for (let k = 0; k < w.length; k++) { r -= w[k]; if (r <= 0) return s.devam[k]; }
      return s.devam[0];
    }
    return s.donus ? { s: s.donus, d: 0 } : { s, d: 0 };
  }
  // 22 Ara 2026 (sahip: "birbirlerinin içerisinden geçmesinler"): bazı sokaklar haritada iki ayrı yol olarak üst üste çizilmiş;
  // ters yönde giden iki şerit aynı çizgide olunca karşılıklı arabalar iç içe geçiyordu (86 yerde 3 m'den uzun). Böyle yerlerde iki
  // şerit de kendi sağına kaydırılır: aralarında en az bir araba genişliği (0,34 birim) kalır. Köprü tablaları ayrı çizildiği için dokunulmaz.
  function tersAyir(Y) {
    const ARALIK = 0.34, H = 2, G = new Map(), hk = (i, j) => i + ',' + j;
    Y.forEach((y, n) => { if (y.kopru) return; const p = y.pts; for (let j = 0; j < p.length - 1; j++) {
      const a = p[j], b = p[j + 1], x0 = Math.floor(Math.min(a[0], b[0]) / H), x1 = Math.floor(Math.max(a[0], b[0]) / H), z0 = Math.floor(Math.min(a[2], b[2]) / H), z1 = Math.floor(Math.max(a[2], b[2]) / H);
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) continue;
      for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) { const K = hk(i, k); if (!G.has(K)) G.set(K, []); G.get(K).push(n, j); } } });
    const yon = (p, j) => { const a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    Y.forEach((y, n) => { if (y.kopru) return; const p = y.pts, kay = new Float32Array(p.length);
      for (let j = 0; j < p.length; j++) {
        const [x, yy, z] = p[j], [ux, uz] = yon(p, j), L = G.get(hk(Math.floor(x / H), Math.floor(z / H))); if (!L) continue;
        for (let m = 0; m < L.length; m += 2) { if (L[m] === n) continue; const q = Y[L[m]].pts, a = q[L[m + 1]], b = q[L[m + 1] + 1];
          if (Math.abs(a[1] - yy) > 0.6) continue;
          const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue;
          const l = Math.sqrt(l2); if ((ux * dx + uz * dz) / l > -0.7) continue;   // yalnız ters yönde giden şerit
          const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l2)), d = Math.hypot(a[0] + u * dx - x, a[2] + u * dz - z);
          if (d < ARALIK) kay[j] = Math.max(kay[j], (ARALIK - d) / 2 + 0.01);
        } }
      let var_ = false; for (const k of kay) if (k) { var_ = true; break; } if (!var_) return;
      const yum = kay.map((_, j) => Math.max(kay[j], kay[j - 1] || 0, kay[j + 1] || 0));   // komşu noktalar da kaysın: şerit kırılmasın
      y.pts = p.map((q, j) => { if (!yum[j]) return q; const [ux, uz] = yon(p, j), n = [q[0] - uz * yum[j], q[1], q[2] + ux * yum[j]];
        return binada(n) && !binada(q) ? q : n; });   // kayan nokta bir evin ya da yapının içine düşecekse o nokta yerinde kalır
    });
  }
  let BG = null;
  function binada(q) {   // denetimin "yolun üstünde bina" ölçüsüyle aynı: evlerde kutunun içindeki eşkenar dörtgen, yapılarda kutu
    if (!BG) { BG = new Map(); const koy = (c, tur) => { if (c.x1 - c.x0 > 60 || c.z1 - c.z0 > 60) return; for (let i = Math.floor(c.x0 / 4); i <= Math.floor(c.x1 / 4); i++) for (let k = Math.floor(c.z0 / 4); k <= Math.floor(c.z1 / 4); k++) { const K = i * 100003 + k; if (!BG.has(K)) BG.set(K, []); BG.get(K).push([c, tur]); } };
      for (const c of I.EVLER || []) if (c.ad === 'ev' || c.ad === 'cami') koy(c, 1); for (const c of I.KUTULAR || []) if (!c.gemi && !/iskele/i.test(c.ad || '')) koy(c, 0); }
    const [x, y, z] = q, L = BG.get(Math.floor(x / 4) * 100003 + Math.floor(z / 4)); if (!L) return false;
    for (const [c, ev] of L) { if (!(c.y0 < y + 0.25 && c.ust > y + 0.08)) continue;
      if (ev) { const hx = (c.x1 - c.x0) / 2 - 0.15, hz = (c.z1 - c.z0) / 2 - 0.15; if (hx > 0 && hz > 0 && Math.abs(x - (c.x0 + c.x1) / 2) / hx + Math.abs(z - (c.z0 + c.z1) / 2) / hz <= 1) return true; }
      else if (x > c.x0 + 0.04 && x < c.x1 - 0.04 && z > c.z0 + 0.04 && z < c.z1 - 0.04) return true; }
    return false;
  }
  T.kur = function (I_, sahne) {
    I = I_; T.SERIT = SERIT;
    if (window.IST_OTOYOL) I.YOLLAR = IST_OTOYOL.ayikla(I.YOLLAR || []);
    I.YOLLAR = tramvayAyikla(I.YOLLAR || []);
    tersAyir(I.YOLLAR);
    for (const y of I.YOLLAR || []) {
      const p = y.kopru ? y.pts : egimSinirla(yereYatir(y.pts)); if (p.length < 2) continue;
      const kum = [0]; for (let i = 1; i < p.length; i++) kum.push(kum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
      const L = kum[kum.length - 1]; if (L < 1.5) continue;
      const v = y.kopru ? 5 + rnd() * 3 : 4 + rnd() * 3;
      const s = { p, kum, L, v, kopru: !!y.kopru, yog: y.yog };
      SERIT.push(s);
    }
    agKur(); bagYolCiz(sahne);
    // araçlar: yalnız iyi (ağa bağlı) şeritlerde doğar; kuyulara düşen pay iyi şeritlere dağıtılır, toplam araç sayısı aynı kalır
    const ara0 = (s) => (s.kopru ? 6.5 : 10) / s.yog, uzun = SERIT.filter((s) => s.L >= 20);   // kısa bağlantı şeritlerinde araç doğmaz
    const pay = (l) => l.reduce((t, s) => t + s.L / ara0(s), 0), olcek = pay(uzun.filter((s) => s.iyi)) / (pay(uzun) || 1) || 1;
    for (const s of uzun) {
      if (!s.iyi) continue;
      const ara = ara0(s) * olcek;
      for (let d = rnd() * ara; d < s.L - 2; d += ara * (0.7 + rnd() * 0.6)) {
        const otobus = !s.kopru && rnd() < 0.07 || s.kopru && rnd() < 0.05;
        const taksi = !otobus && rnd() < 0.22;
        s.n = (s.n || 0) + 1;
        ARAC.push({ s, d, i: 0, tip: otobus ? 'otobus' : 'araba', renk: otobus ? (rnd() < 0.5 ? '#2f6db5' : '#d7402f') : taksi ? '#f2c21b' : RENK[(rnd() * RENK.length) | 0] });
      }
    }
    let dk = 0; for (const s of uzun) if (s.iyi) { s.n0 = s.n || 0; DOGUM.push(s); DKUM.push(dk += s.L * s.yog); }   // n0: ilk dağılım (dengeleme buna döner)
    T.MESH = {};
    for (const [ad, t] of Object.entries(TIP)) {
      const liste = ARAC.filter((a) => a.tip === ad); if (!liste.length) continue;
      const m = new THREE.InstancedMesh(aracGeo(t.L, t.W, t.H, t.kabin).scale(AK, AK, AK), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }), liste.length);
      const f = new THREE.InstancedMesh(farGeo(t.L, t.W, t.H).scale(AK, AK, AK), new THREE.MeshBasicMaterial({ vertexColors: true }), liste.length);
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
  /* Arabaya konma (öğretmen, 16 Ara 2026: "Çocuklar arabalara iniş yapabilmek istiyor"):
     Dron yolun üstünde, bir arabanın tavanı hizasında alçaktan beklerken altından geçen araba onu "yakalar":
     dron tavanın ortasına çekilir ve araba onu taşır. Taksi ve otobüs korna çalar. Benzetme: durakta otobüse binmek gibi;
     sen yerinde bekle, araç gelip seni alsın. Kalkmak için yükselmek yeter. */
  const tur = (a) => (a.tip === 'otobus' ? 'otobus' : a.renk === '#f2c21b' ? 'taksi' : 'otomobil');
  T.tur = tur; T.ARAC = ARAC; T.TIP = TIP; T.AK = AK;
  T.binilen = null;
  const SOZ = {
    taksi: 'Taksinin tepesine kondun! Sürücü korna çaldı: bip bip. Kalkmak için yüksel.',
    otobus: 'Otobüsün tavanına kondun! Yolcular camdan sana el sallıyor. Kalkmak için yüksel.',
    otomobil: 'Bir arabanın tavanına kondun: seni taşıyor! Kalkmak için yüksel.',
  };
  T.SOZ = SOZ;   // istanbul-tasit.js iniş cümleleri
  function binis(p, once) {
    if (typeof uc === 'undefined' || !uc || uc.dustu || typeof durum === 'undefined' || durum !== 'ucus') { T.binilen = null; return; }
    const ayak = typeof fz !== 'undefined' && fz ? fz.ayak : 0.05;
    const a = T.binilen;
    if (a && once) {   // taşı: dronun arabaya göre yeri korunur
      const [ox, oy, oz, oyaw] = once, c = Math.cos(oyaw), s = Math.sin(oyaw), dx = p.x - ox, dz = p.z - oz;
      const lx = dx * c - dz * s, lz = dx * s + dz * c, t = TIP[a.tip];
      const h = p.y - (oy + (t.H + 0.08) * AK + ayak);
      if (Math.hypot(a.x - ox, a.z - oz) < 2 && Math.abs(lx) < t.L * AK / 2 + 0.05 && Math.abs(lz) < t.W * AK / 2 + 0.12 && h > -0.1 && h < 0.25) {
        const c2 = Math.cos(a.yaw), s2 = Math.sin(a.yaw);
        p.x = a.x + lx * c2 + lz * s2; p.z = a.z - lx * s2 + lz * c2; p.y += a.y - oy; uc.yaw += a.yaw - oyaw;
        if (uc._son) uc._son.copy(p);   // araçla taşınmak ışınlanma sayılmasın
        return;
      }
      T.binilen = null;
    }
    if (uc.hiz.y > 0.6) return;   // yükselen dron yakalanmaz
    for (const b of ARAC) {
      if (Math.abs(b.x - p.x) > 2 || Math.abs(b.z - p.z) > 2 || Math.abs(b.y - p.y) > 2) continue;
      const t = TIP[b.tip], c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = p.x - b.x, dz = p.z - b.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c, ust = b.y + (t.H + 0.08) * AK + ayak, h = p.y - ust;
      const yL = t.L * AK / 2, yW = t.W * AK / 2;
      if (Math.abs(lx) < yL + 0.1 && Math.abs(lz) < yW + 0.25 && h > -0.07 && h < 0.18) {
        const nlx = Math.max(-yL * 0.7, Math.min(yL * 0.7, lx));   // mıknatıs: tavanın orta çizgisine çek
        p.x = b.x + nlx * c; p.z = b.z - nlx * s; if (h < 0) p.y = ust;
        if (uc._son) uc._son.copy(p);
        T.binilen = b;
        const k = tur(b);
        if (window.ISTANBUL_SES && ISTANBUL_SES.korna && k !== 'otomobil') ISTANBUL_SES.korna(b.x, b.y, b.z, k === 'otobus');
        if (typeof bildir === 'function') bildir(SOZ[k], 3200);
        return;
      }
    }
  }
  const DOLU = [], YENI = [], ARA = 0.3;   // YENI: bu karede şeride yeni giren araçlar (aynı anda iki araç aynı noktaya girmesin)
  function girdi(a, s) { if (!s._y) s._y = []; if (!s._y.length) YENI.push(s); s._y.push(a); }   // dolu şeritler (bu karede) ve iki araç arasındaki en az boşluk (birim)
  const boy = (a) => TIP[a.tip].L * AK;
  const HG = new Map(), YAKIN2 = 200 * 200;
  function onde(a, b) {   // b, a'nın burnunun hemen önünde mi (gövdeleri birazdan çakışacak mı)
    const fx = Math.cos(a.yaw), fz = -Math.sin(a.yaw), dx = b.x - a.x, dz = b.z - a.z, ileri = dx * fx + dz * fz;
    return ileri > 0 && ileri < (boy(a) + boy(b)) / 2 + 1.2 && Math.abs(dx * fz - dz * fx) < (TIP[a.tip].W + TIP[b.tip].W) / 2 * AK + 0.3;
  }
  function kesisen(a) {
    const i0 = Math.floor(a.x / 2), j0 = Math.floor(a.z / 2);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const h = HG.get((i0 + di) * 100003 + j0 + dj); if (!h) continue;
      for (const b of h) {
        if (b === a || b.s === a.s || Math.abs(b.y - a.y) > 0.5 || !onde(a, b)) continue;
        if (onde(b, a) && (a.tip > b.tip || (a.tip === b.tip && a.k < b.k)) && !(b.kv >= 4)) continue;   // karşılıklı: sırası önce gelen geçer
        return true;
      }
    }
    return false;
  }
  function bosMu(s, d, a) {   // şeridin d noktasında araç sığacak yer var mı (önceki karenin dizilişine göre)
    for (const L of [s._a, s._y]) if (L) for (const b of L) if (b !== a && b.s === s && Math.abs(b.d - d) < (boy(a) + boy(b)) / 2 + ARA + 0.2) return false;
    return true;
  }
  // Dengeleme (23 Ara 2026, sahip: "Boğaz'ın diğer başında yollar, köprüler bomboş"): otoyollardan şehre inen araç geri
  // dönmüyordu; benzetimde 6 dakikada otoyollar ve Boğaz'ın kuzeyi araçlarının üçte birini kaybediyordu. Yarım saniyede bir,
  // gözden uzaktaki (3 km'den öte) ilk dağılımına göre kalabalık bir yoldaki birkaç araç, en çok araç kaybetmiş bir yola
  // (1,2 km'den öte) taşınır. Araçlar birkaç pikselden küçük olduğu için fark edilmez; şehir ilk dağılımına döner.
  let dengeT = 0;
  function dengele(kx, kz) {
    const UZ2 = 300 * 300, uzak = (x, z) => (x - kx) ** 2 + (z - kz) ** 2 > UZ2, hedefUzak = (x, z) => (x - kx) ** 2 + (z - kz) ** 2 > 120 * 120;   // 1,2 km ötede araç birkaç pikseldir: yeni gelinen bölge de dolar
    for (let k = 0; k < 60; k++) {
      const a = ARAC[(rnd() * ARAC.length) | 0], s = a.s;
      if (!s || s.baglanti || a.x == null || !uzak(a.x, a.z) || !(s.n0 >= 0) || (s.n || 0) <= s.n0) continue;
      let en = null, enA = 0;
      for (let t = 0; t < 16; t++) { const q = DOGUM[(rnd() * DOGUM.length) | 0], m = q.p[(q.p.length / 2) | 0]; if (!hedefUzak(m[0], m[2])) continue; const ac = q.n0 - (q.n || 0); if (ac > enA) { enA = ac; en = q; } }
      if (!en) continue;
      const d = rnd() * en.L * 0.8; if (!bosMu(en, d, a)) continue;
      gec(a, en); a.d = d; a.i = 0; a.v = 0; a.dur = 0; a.sec = null; a.bekle = 0; girdi(a, en);
    }
  }
  T.adim = function (dt, p, KUTULAR) {
    if (!ARAC.length) return;
    dt = dt > 0 ? Math.min(dt, 0.25) : 0;   // süre eksi ya da bozuk gelirse araçlar yerinde durur (28 Ara 2026, aşağıdaki nota bak)
    const once = T.binilen ? [T.binilen.x, T.binilen.y, T.binilen.z, T.binilen.yaw] : null;
    const kam = I.ctx && I.ctx.kamera, kx = kam ? kam.position.x : p.x, kz = kam ? kam.position.z : p.z;
    dengeT -= dt; if (dengeT <= 0) { dengeT = 0.5; dengele(kx, kz); }
    for (const M of Object.values(T.MESH)) M.n = 0;
    const bati = window.KANAL && KANAL.dogu ? KANAL.dogu : -Infinity;
    /* Takip mesafesi (sahip, 22 Ara 2026: "kara ve deniz taşıtları mantıklı hareket etsin, birbirlerinin içinden geçmesinler").
       Benzetme ölçtü: her şeritte bütün araçlar aynı hızla gittiği için kavşakta ya da sapakta dolu bir şeride giren araç öndekinin
       içinde kalıyor, ikisi şerit bitene dek iç içe gidiyordu (9.617 araçta her an ~230 çift). Artık her araç öndekine bakar:
       aradaki boşluk daralınca yavaşlar, gerekirse durur; dolu şeride sapmaz, şerit sonunda boş bir yol seçer ya da bekler. */
    for (const s of DOLU) s._a.length = 0; DOLU.length = 0;
    for (const s of YENI) s._y.length = 0; YENI.length = 0;
    for (const a of ARAC) { const s = a.s; if (!s._a) s._a = []; if (!s._a.length) DOLU.push(s); s._a.push(a); }
    for (const s of DOLU) { if (s._a.length > 1) s._a.sort((u, v) => u.d - v.d); s._a.forEach((a, k) => { a._k = k; }); }
    // kavşakta yol verme: dronun çevresindeki (200 birim) araç, önünden başka şeritteki bir araç geçerken bekler; ikisi birbirinin
    // önündeyse sırası önce gelen geçer. 4 saniyeden uzun bekleyen yoluna devam eder (kilitlenme olmasın).
    HG.clear();
    for (const a of ARAC) { if (a.x == null || (a.x - kx) ** 2 + (a.z - kz) ** 2 > YAKIN2) continue; const k = Math.floor(a.x / 2) * 100003 + Math.floor(a.z / 2); let h = HG.get(k); if (!h) HG.set(k, h = []); h.push(a); }
    for (const a of ARAC) {
      let s = a.s; const d0 = a.d, on = s._a && s._a[a._k + 1];
      let hedef = s.v;
      if (on && on.s === s) hedef = Math.min(s.v, Math.max(0, on.d - d0 - (boy(a) + boy(on)) / 2 - ARA) / 0.8);
      // şeridin sonuna yaklaşınca gideceği yolu şimdiden seçer; o yolun başı doluysa kavşağa girmeden durur
      if (s.L - d0 < 3 + boy(a)) {
        if (!a.sec || a.secS !== s) { a.sec = sonrakiSerit(a, s, kx, kz); a.secS = s; }
        if ((a.bekle || 0) < 5 && !bosMu(a.sec.s, a.sec.d, a)) { hedef = Math.min(hedef, Math.max(0, s.L - boy(a) / 2 - 0.35 - d0) / 0.8); if (hedef < 0.05) a.bekle = (a.bekle || 0) + dt; }
        if (!(on && on.s === s)) {   // öndeki araç az önce sonraki şeride geçtiyse onu orada da izler (şerit sınırında arkadan bindirmesin)
          let en = null; for (const L of [a.sec.s._a, a.sec.s._y]) if (L) for (const b of L) if (b !== a && b.s === a.sec.s && b.d >= a.sec.d - 0.01 && (!en || b.d < en.d)) en = b;
          if (en) hedef = Math.min(hedef, Math.max(0, s.L - d0 + en.d - a.sec.d - (boy(a) + boy(en)) / 2 - ARA) / 0.8);
        }
      }
      if (hedef > 0 && a.x != null && (a.x - kx) ** 2 + (a.z - kz) ** 2 <= YAKIN2 && (a.kv || 0) < 4) {
        if (kesisen(a)) { hedef = 0; a.kv = (a.kv || 0) + dt; } else a.kv = 0;
      } else if (!(hedef > 0)) a.kv = 0;
      // 23 Ara 2026 (sahip: "Boğaz'ın diğer başında yollar, köprüler bomboş"): kavşakta iki kuyruk birbirini beklerse
      // (öndeki araç sonraki şeritte duruyor, o da bunun boşalmasını bekliyor) kilitlenme hiç çözülmüyordu; 10 dakikada
      // duran araç 32'den 1.088'e çıkıyor, uzak yollar boşalıyordu. Kuyruğun başındaki araç 8 saniyeden uzun durursa:
      // gözden uzaktaysa (250 m'den öte) başka bir boş yola taşınır, yakındaysa yavaşça yoluna devam eder.
      // Kuyruk bir sokak çevresinde halka olmuşsa (her aracın önünde bir araç) baş araç yoktur: 20 saniyeden uzun duran her araç
      // için aynı çözüm uygulanır; yakında olan 3 saniye öndekinin içinden geçebilir (halka çözülsün diye).
      const bas = !(on && on.s === s && on.d - d0 < (boy(a) + boy(on)) / 2 + ARA + 0.3);
      if (((a.dur || 0) > 8 && bas) || (a.dur || 0) > 20) {
        if (a.x != null && (a.x - kx) ** 2 + (a.z - kz) ** 2 > 250 * 250) {
          const y = uzaktaDog(kx, kz);
          if (y && bosMu(y.s, y.d, a)) { gec(a, y.s); s = y.s; a.d = y.d; a.i = 0; a.v = 0; a.dur = 0; a.sec = null; a.bekle = 0; girdi(a, s); hedef = 0; }
        } else { a.hay = 3; a.bekle = 5; a.kv = 4; a.dur = 0; }
      }
      if (a.hay > 0) { a.hay -= dt; hedef = Math.max(hedef, Math.min(s.v, 1.5)); }
      if (a.v == null) a.v = s.v;
      a.v += Math.max(-14 * dt, Math.min(4 * dt, hedef - a.v));
      a.dur = a.v < 0.05 ? (a.dur || 0) + dt : 0;
      a.d += a.v * dt;
      if (on && on.s === s && !(a.hay > 0)) a.d = Math.min(a.d, Math.max(d0, on.d - (boy(a) + boy(on)) / 2 - ARA * 0.5));
      if (s.sapak && a.d < s.L) for (const c of s.sapak) if (c.d > d0 && c.d <= a.d) { if (rnd() < Math.min(0.8, (0.15 + 0.15 * Math.max(0, c.duz)) * bosluk(c.s)) && bosMu(c.s, 0, a)) { gec(a, c.s); s = c.s; a.d -= c.d; a.i = 0; girdi(a, s); } break; }
      for (let g = 0; g < 4 && a.d >= s.L; g++) {
        let c = g === 0 && a.sec && a.secS === s ? a.sec : sonrakiSerit(a, s, kx, kz); a.sec = null;
        if (!bosMu(c.s, c.d, a)) { const c2 = sonrakiSerit(a, s, kx, kz); if (bosMu(c2.s, c2.d, a)) c = c2; else if ((a.bekle = (a.bekle || 0) + dt) < 5) { a.d = Math.max(d0, s.L - boy(a) / 2 - 0.35); a.v = 0; break; } }   // kavşağın girişinde bekler, kavşağın içinde değil
        a.bekle = 0;
        const fazla = Math.min(a.d - s.L, 1); gec(a, c.s); s = c.s; a.d = c.d + fazla; a.i = 0; girdi(a, s);
      }
      /* 28 Ara 2026 (sahip: "gökyüzünde, bayağı yukarıda arabalar, trafik var"; 17 ve 23 Aralık'ta da görmüştü): ilk karede süre eksi
         gelince araçlar şeridin başından yüzlerce birim geriye düşüyor, konumları da ilk parçanın doğrultusunda uzatılarak hesaplanıyordu.
         Yokuş aşağı başlayan her sokakta bu uzantı göğe çıkar: arabalar havada, yollar boş. Araç artık şeridinin dışına çıkamaz:
         uzaklık [0, L], parça içi oran [0, 1] arasında. Benzetme: tren rayın başından geriye kaçamaz, tampona dayanır. */
      if (!(a.d >= 0)) { a.d = 0; a.v = 0; }
      if (a.d >= s.L) a.d = Math.max(0, s.L - 0.01);
      if (!(s.kum[a.i] <= a.d)) a.i = 0;
      while (a.i < s.kum.length - 2 && s.kum[a.i + 1] < a.d) a.i++;
      const i = a.i, u = Math.max(0, Math.min(1, (a.d - s.kum[i]) / ((s.kum[i + 1] - s.kum[i]) || 1))), A = s.p[i], B = s.p[i + 1];
      a.x = A[0] + (B[0] - A[0]) * u; a.y = A[1] + (B[1] - A[1]) * u; a.z = A[2] + (B[2] - A[2]) * u;
      a.yaw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]);
      // yalnız yakındaki araçlar çizilir: uzaktakiler zaten bir pikselden küçük (kasma düzeltmesi)
      const dx = a.x - kx, dz = a.z - kz; if (dx * dx + dz * dz > GOR2) continue;
      if (a.x < bati) continue;   // Kanal İstanbul bağlıyken haritanın batısındaki yol ve araçlar kanal.js'te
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
      I.donukKutu(KUTULAR, a.x, a.z, t.L * AK, t.W * AK, a.yaw, a.y, a.y + (t.H + 0.08) * AK, tur(a));
      for (let j = bas; j < KUTULAR.length; j++) KUTULAR[j].arac = true;
    }
    binis(p, once);
  };
  /* Çizilen trafiğin sınaması (28 Ara 2026): araç listesine değil ekran kartına giden konumlara bakar. Çizilen her araç kendi
     şeridinin çizgisi üstünde mi? Eski denetimler aracın şeritteki yerine baktığı için havadaki arabaları görmüyordu.
     Dönen: { cizilen, sapan, enUzak, enYuksek }; sapan 0 olmalı. testler/dron-ucus/trafik.test.mjs ve araclar/konsol-tarama.cjs kullanır. */
  T.cizimDenetle = function () {
    const r = { cizilen: 0, sapan: 0, enUzak: 0, enYuksek: -Infinity };
    for (const M of Object.values(T.MESH || {})) {
      const e = M.m.instanceMatrix.array;
      for (let j = 0; j < M.m.count; j++) {
        const x = e[j * 16 + 12], y = e[j * 16 + 13], z = e[j * 16 + 14], p = M.liste[M.renk[j]].s.p; let en = Infinity;
        for (let i = 0; i + 1 < p.length && en > 1e-4; i++) {
          const A = p[i], B = p[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l2 = dx * dx + dy * dy + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / l2));
          en = Math.min(en, Math.hypot(x - A[0] - dx * u, y - A[1] - dy * u, z - A[2] - dz * u));
        }
        r.cizilen++; if (!(en < 0.05)) r.sapan++; if (!(en <= r.enUzak)) r.enUzak = en; if (y > r.enYuksek) r.enYuksek = y;
      }
    }
    return r;
  };
  window.IST_TRAFIK = T;
})();
