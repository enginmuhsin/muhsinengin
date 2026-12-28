/* =====================================================================
   BOĞAZ GEZİNTİSİ — ortak/bogaz-gezinti.js
   Ana sayfadaki üçüncü pencere: Maket İstanbul'daki müzikli Boğaz gezintisinin küçük bir canlı resmi. Kütüphanesiz, Canvas 2D.
   Tıklayan dron-ucus/?harita=istanbul&gezinti=bogaz adresine gider ve gezinti kendiliğinden başlar.

   Sahne (bir dronun arkasından, Boğaz'ın ortasından ileri süzülürüz; 320 birimlik tur kendini yineler):
     - Kız Kulesi, kıyıda uzun beyaz bir saray, vapur, TCG Anadolu, iki minareli kıyı camisi, asma köprü (altından geçilir),
       kuleli kışla, hisar; aralarında yalılar, yamaçta evler ve ağaçlar.
     - Renkler İstanbul'un o anki saatine göre: güneşin yüksekliği hesaplanır; gece yapılar ve köprü ışıklanır, suya yansır.
     - Yapılar çizimdir, fotoğraf ya da simülatörden alınmış görüntü değildir; modeller değişince bu resim eskimez.
     - Kenarlar öbür iki pencere gibi defterin 24 piksellik karelerinde çözülür; çerçeve görünmez.
   Başarım: saniyede en çok 30 kare; pencere ekranda değilse ya da sekme gizliyse çizim durur; "hareketi azalt" açıksa tek kare
   çizilir. Piksel yoğunluğu en çok 1,5; dar ekranda ev ve ağaç sayısı azalır. Ağ isteği yapmaz.

   Kullanım: <canvas id="bogaz"></canvas> ve <script src="ortak/bogaz-gezinti.js" defer></script> (ortak/filo.js varsa öndeki dron da çizilir)
   ===================================================================== */
(function () {
  'use strict';
  const tv = document.getElementById('bogaz'); if (!tv) return;
  const g = tv.getContext('2d'); if (!g) return;
  const az = matchMedia('(prefers-reduced-motion: reduce)');
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, TUR = 320, HIZ = 5.2, YAKIN = .6;
  let W = 0, H = 0, oran = 1, f = 1, y0 = 0, t = 0, s = 0, son = 0, gorunur = true, dar = false, CAM = 80, kis = 0;   // CAM: pencerelerin çizildiği uzaklık; kis: yavaş cihazda ayrıntı kısma basamağı (0-2)
  const tohum = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const sinir = (u, a, b) => (u < a ? a : u > b ? b : u), yumus = (u) => { u = sinir(u, 0, 1); return u * u * (3 - 2 * u); };
  const mod = (a, n) => ((a % n) + n) % n;

  /* ---------- Renkler: güneşin yüksekliğine göre (derece) ---------- */
  const hex = (c) => { const n = parseInt(c.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgb = (c, a) => (a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const css = (ad, yedek) => (getComputedStyle(document.documentElement).getPropertyValue(ad).trim() || yedek);
  const GOK = [
    [-11, { g0: '#050a18', g1: '#0e1836', g2: '#223054', d0: '#1c2a4c', d1: '#081022', pus: '#1b2646' }, [.36, .41, .6], 1, 1],
    [-4, { g0: '#18255a', g1: '#5c5088', g2: '#e08e72', d0: '#7d6480', d1: '#172044', pus: '#775f7d' }, [.6, .54, .7], .95, .35],
    [2, { g0: '#4b6fb4', g1: '#e7a78c', g2: '#ffc880', d0: '#e2ad90', d1: '#2c5180', pus: '#f0bd98' }, [1, .85, .74], .45, 0],
    [11, { g0: '#6ba2e2', g1: '#c3daf1', g2: '#fcebd0', d0: '#aecbdc', d1: '#2a6d9c', pus: '#e9e2d6' }, [1.02, .97, .9], 0, 0],
    [32, { g0: '#5a9de8', g1: '#a6ccf3', g2: '#e2f0fa', d0: '#a0cbe2', d1: '#1f6da2', pus: '#d9e9f5' }, [1.02, 1.01, 1], 0, 0],
  ].map(([e, r, ton, isik, yildiz]) => { const o = { e, ton, isik, yildiz }; for (const k in r) o[k] = hex(r[k]); return o; });
  function gunes(ms) {   // güneşin İstanbul'daki yüksekliği (derece): Astronomical Almanac'ın düşük duyarlıklı formülü
    const d = ms / 864e5 + 2440587.5 - 2451545, R = PI / 180, a = (357.529 + .98560028 * d) * R, lam = (280.459 + .98564736 * d + 1.915 * sin(a) + .02 * sin(2 * a)) * R, eg = 23.439 * R;
    const dek = Math.asin(sin(eg) * sin(lam)), sag = Math.atan2(cos(eg) * sin(lam), cos(lam)), sa = ((18.697374558 + 24.06570982441908 * d) * 15 + 29.03) * R - sag, en = 41.05 * R;
    return Math.asin(sin(en) * sin(dek) + cos(en) * cos(dek) * cos(sa)) / R;
  }
  let P = null, ders = null, evre = .5, elle = null;
  function renkler() {
    const ms = elle == null ? Date.now() : elle, e = gunes(ms); evre = mod((ms / 864e5 - Date.UTC(2000, 0, 6, 18, 14) / 864e5) / 29.530588853, 1);
    let i = 0; while (i < GOK.length - 2 && GOK[i + 1].e < e) i++;
    const A = GOK[i], B = GOK[i + 1], k = yumus((e - A.e) / (B.e - A.e)); P = { e, ton: mix(A.ton, B.ton, k), isik: A.isik + (B.isik - A.isik) * k, yildiz: A.yildiz + (B.yildiz - A.yildiz) * k };
    for (const ad of ['g0', 'g1', 'g2', 'd0', 'd1', 'pus']) P[ad] = mix(A[ad], B[ad], k);
    ders = { kare: hex(css('--kare', '#dde5ef')), kalin: hex(css('--kare-kalin', '#c9d5e4')) };
  }

  /* ---------- Kıyı çizgisi ve yol (z boyunca TUR'da yinelenir) ---------- */
  const w1 = TAU / TUR;
  const kiyi = (z, yan) => 12.5 + 2.2 * sin(z * w1 * 5 + yan * 1.7) + 1.3 * sin(z * w1 * 9 + yan);
  const sirt = (z, yan) => 5.2 + 2 * sin(z * w1 * 4 + yan * 2.2) + 1.1 * sin(z * w1 * 11 + yan * .7);
  const yolX = (z) => -1.6 + 2.4 * sin(z * w1 * 3 + .9);
  let kx = 0, ky = 0, kz = 0, kc = 1, kn = 0, kyaw = 0;
  // kameranın hafifçe döndüğü yerler: [z, x]
  const BAKIS = [[22, -5.5], [78, -13], [136, 5], [160, -11.5], [232, 13], [274, -13]];
  function kamera() {
    kz = s; kx = yolX(s); ky = 3.9 + .35 * sin(t * .5);
    let a = Math.atan((yolX(s + 1) - yolX(s - 1)) / 2);
    for (const [z, x] of BAKIS) { const d = mod(z - s + 60, TUR) - 60; if (d > 6 && d < 46) a += .42 * yumus((46 - d) / 14) * yumus((d - 6) / 10) * Math.atan2(x - kx, d); }
    kyaw += (a - kyaw) * (son ? .05 : 1); kc = cos(kyaw); kn = sin(kyaw);
  }
  const kam = (X, Y, Z) => { const dx = X - kx, dz = Z - kz; return [dx * kc - dz * kn, Y - ky, dx * kn + dz * kc]; };
  const izd = (p) => [W / 2 + p[0] * f / p[2], y0 - p[1] * f / p[2]];
  // dünya uzayında çokgen: yakın düzlemde kırpılır, doldurulur
  function cok(N, renk, cizgi) {
    let q = N.map((p) => kam(p[0], p[1], p[2])), o = [], dis = 0;
    for (const p of q) if (p[2] < YAKIN) dis++;
    if (dis === q.length) return;
    if (dis) { for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a[2] >= YAKIN) o.push(a); if ((a[2] >= YAKIN) !== (b[2] >= YAKIN)) { const k = (YAKIN - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, YAKIN]); } } q = o; }
    let x0 = 1e9, x1 = -1e9, ya = 1e9, yb = -1e9, uz = 1e9; const E = q.map((p) => { const e = izd(p); if (e[0] < x0) x0 = e[0]; if (e[0] > x1) x1 = e[0]; if (e[1] < ya) ya = e[1]; if (e[1] > yb) yb = e[1]; if (p[2] < uz) uz = p[2]; return e; });
    if (x1 < 0 || x0 > W || yb < 0 || ya > H || x1 - x0 < .25 || yb - ya < .25) return;   // ekran dışı ya da görünmeyecek kadar küçük
    g.beginPath(); g.moveTo(E[0][0], E[0][1]); for (let i = 1; i < E.length; i++) g.lineTo(E[i][0], E[i][1]);
    g.closePath(); g.fillStyle = renk; g.fill(); if (cizgi && uz < 34) { g.strokeStyle = renk; g.lineWidth = .6; g.stroke(); }   // yakındaki yüzler arasında ince aralık kalmasın
  }
  function hat(a, b, kal, renk) {   // dünya uzayında kalınlığı olan çizgi
    let p = kam(...a), q = kam(...b); if (p[2] < YAKIN && q[2] < YAKIN) return;
    if (p[2] < YAKIN) { const k = (YAKIN - p[2]) / (q[2] - p[2]); p = p.map((v, i) => v + (q[i] - v) * k); } else if (q[2] < YAKIN) { const k = (YAKIN - q[2]) / (p[2] - q[2]); q = q.map((v, i) => v + (p[i] - v) * k); }
    const A = izd(p), B = izd(q); g.strokeStyle = renk; g.lineWidth = Math.max(.5, kal * f / ((p[2] + q[2]) / 2)); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
  }
  // yüzey rengi: malzeme × ortam ışığı × yüzün ışığa duruşu, uzakta pusa karışır; isi: gece projektör ışığı (0-1)
  const sisi = (d) => 1 - Math.exp(-Math.pow(d / 118, 1.7)), SICAK = [255, 206, 138];
  function boya(c, yuz, d, isi) {
    const T = P.ton, r = [Math.min(255, c[0] * T[0] * yuz), Math.min(255, c[1] * T[1] * yuz), Math.min(255, c[2] * T[2] * yuz)];
    const a = isi ? mix(r, [SICAK[0] * c[0] / 255, SICAK[1] * c[1] / 255, SICAK[2] * c[2] / 255], isi * P.isik * (.62 + .38 * yuz)) : r;
    return rgb(mix(a, P.pus, sisi(d)));
  }
  const uzaklik = (x, z) => Math.max(0, (x - kx) * kn + (z - kz) * kc);
  const camRenk = (yanik) => (yanik ? mix([58, 74, 100], [255, 214, 140], P.isik) : [70, 88, 116]);

  /* ---------- Yapı parçaları ----------
     kutu: x,z merkez; en (x), boy (z), y..y+yuk. Yalnız kameraya bakan yüzler çizilir. */
  function kutu(x, z, en, boy, y, yuk, renk, isi, ust) {
    const a = x - en / 2, b = x + en / 2, c = z - boy / 2, e = z + boy / 2, Y = y + yuk, d = uzaklik(x, z);
    if (kz < c) cok([[a, y, c], [b, y, c], [b, Y, c], [a, Y, c]], boya(renk, .82, d, isi), 1);
    if (kx > b) cok([[b, y, c], [b, y, e], [b, Y, e], [b, Y, c]], boya(renk, 1, d, isi), 1); else if (kx < a) cok([[a, y, e], [a, y, c], [a, Y, c], [a, Y, e]], boya(renk, .93, d, isi), 1);
    if (ust !== 0 && ky > Y) cok([[a, Y, c], [b, Y, c], [b, Y, e], [a, Y, e]], boya(ust || renk, 1.02, d, isi ? isi * .3 : 0), 1);
  }
  function cati(x, z, en, boy, y, yuk, renk) {   // kırma çatı
    const p = .12, a = x - en / 2 - p, b = x + en / 2 + p, c = z - boy / 2 - p, e = z + boy / 2 + p, i = Math.min(en, boy) / 2 * .92, d = uzaklik(x, z);
    const m1 = boy > en ? [x, y + yuk, c + i] : [a + i, y + yuk, z], m2 = boy > en ? [x, y + yuk, e - i] : [b - i, y + yuk, z];
    const Y = boy > en;
    if (kx > x) cok(Y ? [[b, y, c], [b, y, e], m2, m1] : [[b, y, c], [b, y, e], m2], boya(renk, 1, d), 1); else cok(Y ? [[a, y, c], [a, y, e], m2, m1] : [[a, y, c], [a, y, e], m1], boya(renk, .9, d), 1);
    if (kz < c + i) cok(Y ? [[a, y, c], [b, y, c], m1] : [[a, y, c], [b, y, c], m2, m1], boya(renk, .76, d), 1);
  }
  // suya bakan yüzde pencere sırası (yan: yapının bulunduğu kıyı −1 / +1; yüz x düzlemindedir)
  function pencere(yx, z1, z2, n, y, yuk, pay, kemer, yanik) {
    const d = uzaklik(yx, (z1 + z2) / 2); if (d > CAM) return;
    const ad = (z2 - z1) / n, c = boya(camRenk(yanik), 1, d * .7, 0), cy = yanik && P.isik > .3 ? rgb(mix(camRenk(true), P.pus, sisi(d) * .6)) : c;
    for (let i = 0; i < n; i++) { const m = z1 + (i + .5) * ad, w = ad * pay / 2; if (m < kz) continue;
      cok(kemer ? [[yx, y, m - w], [yx, y, m + w], [yx, y + yuk * .72, m + w], [yx, y + yuk * .94, m + w * .6], [yx, y + yuk, m], [yx, y + yuk * .94, m - w * .6], [yx, y + yuk * .72, m - w]] : [[yx, y, m - w], [yx, y, m + w], [yx, y + yuk, m + w], [yx, y + yuk, m - w]], cy); }
  }
  function onPencere(z, x1, x2, n, y, yuk, pay, kemer, yanik) {   // kameraya bakan yüzde
    const d = uzaklik((x1 + x2) / 2, z); if (d > CAM || z < kz) return;
    const ad = (x2 - x1) / n, cy = yanik && P.isik > .3 ? rgb(mix(camRenk(true), P.pus, sisi(d) * .6)) : boya(camRenk(yanik), .9, d * .7, 0);
    for (let i = 0; i < n; i++) { const m = x1 + (i + .5) * ad, w = ad * pay / 2; cok(kemer ? [[m - w, y, z], [m + w, y, z], [m + w, y + yuk * .72, z], [m + w * .6, y + yuk * .94, z], [m, y + yuk, z], [m - w * .6, y + yuk * .94, z], [m - w, y + yuk * .72, z]] : [[m - w, y, z], [m + w, y, z], [m + w, y + yuk, z], [m - w, y + yuk, z]], cy); }
  }
  // dik silindir (minare, kule): ekranda dikdörtgen, soldan sağa gölgeli; alt ve üst yarıçap ayrı
  function kule(x, z, r1, r2, y, yuk, renk, isi) {
    const p = kam(x, y, z); if (p[2] < YAKIN + r1) return null; const k = f / p[2], a = izd(p), ust = a[1] - yuk * k, d = p[2], e1 = r1 * k, e2 = r2 * k;
    const gr = g.createLinearGradient(a[0] - e1, 0, a[0] + e1, 0); gr.addColorStop(0, boya(renk, .8, d, isi)); gr.addColorStop(.6, boya(renk, 1.03, d, isi)); gr.addColorStop(1, boya(renk, .74, d, isi));
    g.fillStyle = gr; g.beginPath(); g.moveTo(a[0] - e1, a[1]); g.lineTo(a[0] - e2, ust); g.lineTo(a[0] + e2, ust); g.lineTo(a[0] + e1, a[1]); g.closePath(); g.fill();
    return { x: a[0], alt: a[1], ust, k, d };
  }
  function kulah(q, r, yuk, renk, kay) { const y = q.ust - (kay || 0) * q.k; g.fillStyle = boya(renk, .95, q.d, .25); g.beginPath(); g.moveTo(q.x - r * q.k, y); g.lineTo(q.x, y - yuk * q.k); g.lineTo(q.x + r * q.k, y); g.closePath(); g.fill(); }
  function sogan(q) {   // barok minare başlığı: sivri külah değil, kısa ve kıvrımlı taş başlık
    const k = q.k, y = q.ust, X = q.x; g.fillStyle = boya(BEYAZ, .97, q.d, 1); g.beginPath(); g.moveTo(X - .24 * k, y); g.bezierCurveTo(X - .42 * k, y - .22 * k, X - .3 * k, y - .5 * k, X - .1 * k, y - .62 * k); g.lineTo(X - .05 * k, y - .86 * k); g.lineTo(X + .05 * k, y - .86 * k); g.lineTo(X + .1 * k, y - .62 * k); g.bezierCurveTo(X + .3 * k, y - .5 * k, X + .42 * k, y - .22 * k, X + .24 * k, y); g.closePath(); g.fill();
    g.strokeStyle = boya([214, 172, 84], 1, q.d, .5); g.lineWidth = Math.max(.5, .05 * k); g.beginPath(); g.moveTo(X, y - .84 * k); g.lineTo(X, y - 1.35 * k); g.stroke();
  }
  function kubbe(x, z, r, y, renk, bas, isi) {
    const p = kam(x, y, z); if (p[2] < YAKIN + r) return; const k = f / p[2], a = izd(p), R = r * k, B = R * (bas || .92);
    const gr = g.createRadialGradient(a[0] + R * .3, a[1] - B * .7, R * .08, a[0], a[1] - B * .3, R * 1.25); gr.addColorStop(0, boya(renk, 1.28, p[2], isi)); gr.addColorStop(1, boya(renk, .72, p[2], isi));
    g.fillStyle = gr; g.beginPath(); g.ellipse(a[0], a[1], R, B, 0, PI, TAU); g.closePath(); g.fill();
    g.strokeStyle = boya([214, 172, 84], 1, p[2], .4); g.lineWidth = Math.max(.6, .07 * k); g.beginPath(); g.moveTo(a[0], a[1] - B); g.lineTo(a[0], a[1] - B - .75 * k); g.stroke();
  }
  // suda ışık: yapının altına inen sıcak yansıma (gece ve alacakaranlıkta)
  function yansima(x, z, en, guc, renk) {
    if (P.isik < .15) return; const p = kam(x, 0, z); if (p[2] < 2) return; const a = izd(p), w = en * f / p[2], h = Math.min(H * .5, 2.6 * f / p[2] + 14);
    const gr = g.createLinearGradient(0, a[1], 0, a[1] + h); const c = renk || SICAK, k = guc * P.isik * (1 - sisi(p[2])); gr.addColorStop(0, rgb(c, .5 * k)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr;
    for (let i = 0; i < 5; i++) { const kay = sin(t * 1.4 + i * 2.1 + x) * w * .03, ww = w * (.24 - .02 * i); g.fillRect(a[0] - w / 2 + i * w * .2 + kay, a[1], ww, h * (.7 + .3 * tohum(i + z))); }
  }
  const BEYAZ = [240, 236, 226], KURSUN = [112, 124, 138], KIREMIT = [184, 92, 66], TAS = [206, 190, 160], GRI = [138, 147, 156];

  /* ---------- Anıt yapılar: [z, derinlik, çiz(z)] ---------- */
  function bayrak(x, y, z, b) {
    hat([x, y, z], [x, y + b * 1.7, z], .06, boya([90, 90, 96], 1, uzaklik(x, z)));
    const n = 5, U = [], A = []; for (let i = 0; i <= n; i++) { const u = i / n, d = sin(t * 5 - u * 4 + x) * .09 * b * u; U.push([x + u * b * 1.4, y + b * 1.7 + d, z]); A.unshift([x + u * b * 1.4, y + b * .8 + d, z]); }
    cok(U.concat(A), boya([214, 26, 38], 1.04, uzaklik(x, z), .5));
    const p = kam(x + b * .6, y + b * 1.25, z); if (p[2] > 1) { const q = izd(p), r = .23 * b * f / p[2]; if (r > 1) { g.fillStyle = boya([255, 255, 255], 1, p[2], .3); g.beginPath(); g.arc(q[0], q[1], r, 0, TAU); g.fill(); g.fillStyle = boya([214, 26, 38], 1.04, p[2], .5); g.beginPath(); g.arc(q[0] + r * .28, q[1], r * .8, 0, TAU); g.fill(); g.fillStyle = boya([255, 255, 255], 1, p[2], .3); g.beginPath(); g.arc(q[0] + r * .95, q[1], r * .33, 0, TAU); g.fill(); } }
  }
  function kizKulesi(z) {   // 1 birim ≈ 6 m; oranlar simülatördeki ölçülmüş modelden (dron-ucus/istanbul-kizkulesi.js, 28 Ara 2026)
    // kuzeye bakıyoruz: uzun kenar Boğaz boyunca (Üsküdar'a bakar), kule güneydoğu köşede, bize yakın; giriş yapısı sağda (doğu)
    const x = -5.1, zk = z - .6, TASK = [218, 200, 180], KAPAK = [168, 108, 88], DEMIR = [98, 104, 110]; yansima(x, zk, 3, .8);
    const N = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 3.1 + .4 * tohum(i + 3); N.push([x - .5 + cos(a) * r * 1.1, .16, z + .3 + sin(a) * r * 1.06]); }
    cok(N.map((p) => [x + (p[0] - x) * 1.07, 0, z + (p[2] - z) * 1.07]), boya([98, 98, 92], .8, uzaklik(x, z)));
    cok(N, boya([128, 124, 114], 1, uzaklik(x, z))); kutu(x - .4, z + .1, 5.6, 5, .1, .16, [226, 218, 204], .7);
    // kuzeybatı köşede kırmızı beyaz küçük fener
    const kf = kule(x - 3.1, z + 2.9, .3, .16, .2, 1, BEYAZ, .9); if (kf) { g.fillStyle = boya([200, 36, 44], 1, kf.d, .6); g.fillRect(kf.x - .22 * kf.k, kf.ust + .2 * kf.k, .44 * kf.k, .2 * kf.k); }
    // mazgallı taş sur, tuğla kapaklar
    const sx = x - .73, sz = zk + .94; kutu(sx, sz, 2.55, 2.89, .26, .95, TASK, .9, [150, 140, 126]);
    for (let i = 7; i >= 0; i--) { const u = i / 7 * 2.5 - 1.25; kutu(sx + 1.2, sz + u, .16, .22, 1.21, .17, TASK, .9, KAPAK); }
    for (let i = 0; i < 6; i++) kutu(sx - 1.15 + i * .38, sz - 1.37, .22, .16, 1.21, .17, TASK, .9, KAPAK);
    // taş kule, beyaz konsol, ahşap fener katı, kurşun kubbe, üst gezinti, direk
    kutu(x, zk, 1.15, 1.15, .26, 2.3, TASK, 1); onPencere(zk - .58, x - .3, x - .1, 1, 2.05, .2, .7, 1, 1); pencere(x + .58, zk - .35, zk - .15, 1, 2.05, .2, .7, 1, 1);
    kutu(x, zk, 1.4, 1.4, 2.5, .12, BEYAZ, 1); kutu(x, zk, 1.7, 1.7, 2.62, .1, BEYAZ, 1); kutu(x, zk, 1.72, 1.72, 2.72, .05, DEMIR, .3, 0);
    const q = kule(x, zk, .63, .63, 2.77, .72, BEYAZ, 1);
    if (q) { g.fillStyle = boya(camRenk(1), 1, q.d * .5); for (const k of [-.42, -.06, .32]) g.fillRect(q.x + k * q.k, q.alt - .58 * q.k, .16 * q.k, .36 * q.k); }
    kubbe(x, zk, .68, 3.49, KURSUN, .98, .3); kule(x, zk, .32, .28, 3.98, .24, KURSUN, .3); kutu(x, zk, .72, .72, 4.2, .07, DEMIR, .4); kule(x, zk, .1, .1, 4.27, .26, BEYAZ, 1);
    const uz = uzaklik(x, zk); hat([x, 4.5, zk], [x, 6.05, zk], .06, boya(BEYAZ, 1, uz, 1)); hat([x, 6.05, zk], [x, 6.72, zk], .07, boya([222, 176, 78], 1, uz, .6)); bayrak(x, 5.05, zk, .42);
    // doğudaki giriş yapısı: beyaz ahşap, kiremit çatı
    kutu(x + 1, zk + .85, .86, 3.02, .26, .68, BEYAZ, .85, 0); cati(x + 1, zk + .85, .9, 3.1, .94, .26, KIREMIT); pencere(x + 1.44, zk - .5, zk + .25, 3, .5, .3, .55, 0, 1); pencere(x + 1.44, zk + 1.45, zk + 2.2, 3, .5, .3, .55, 0, 1); onPencere(zk - .67, x + .7, x + 1.3, 1, .4, .36, .4, 0, 0);
  }
  function saray(z) {   // kıyı boyunca uzun, ortası yüksek beyaz saray
    const yan = -1, x = yan * (kiyi(z, yan) + 2.9), y = .36, yx = x + 1.6;
    for (const k of [14, 7]) yansima(x + 2.2, z + k - 7, 7, .55);
    for (const [k, b] of [[10.6, 9], [-10.6, 9]]) { kutu(x, z + k, 3.2, b, y, 2.5, BEYAZ, .95, 0); cati(x, z + k, 3.2, b, y + 2.5, .55, KURSUN); }
    for (const k of [10.6, -10.6]) { pencere(yx + .01, z + k - 4.3, z + k + 4.3, 9, y + .3, .85, .42, 1, 1); pencere(yx + .01, z + k - 4.3, z + k + 4.3, 9, y + 1.45, .8, .42, 1, 1); }
    onPencere(z - 15.11, x - 1.4, x + 1.4, 3, y + .3, .85, .42, 1, 1); onPencere(z - 15.11, x - 1.4, x + 1.4, 3, y + 1.45, .8, .42, 1, 1);
    kutu(x - .1, z, 3.9, 12, y, 3.6, BEYAZ, 1, 0); cati(x - .1, z, 3.9, 12, y + 3.6, .9, KURSUN); kubbe(x - .1, z, 1.5, y + 4.1, KURSUN, .7, .4);
    pencere(yx + .27, z - 5.7, z + 5.7, 9, y + .35, 1.25, .46, 1, 1); pencere(yx + .27, z - 5.7, z + 5.7, 9, y + 2, 1.1, .46, 1, 1);
    // rıhtım kapısı
    const d = uzaklik(x + 3.4, z); for (const k of [-1.1, 1.1]) kutu(x + 3.2, z + k, .5, .5, .36, 1.9, BEYAZ, 1); kutu(x + 3.2, z, .5, 2.7, 2.26, .35, BEYAZ, 1); if (d > 3) hat([x + 3.5, .5, z - 14], [x + 3.5, .5, z + 14], .1, boya(BEYAZ, 1, d, .6));
  }
  function cami(z) {   // rıhtımda tek kubbeli, iki ince minareli cami
    const x = -(kiyi(z, -1) + .4), y = .45; yansima(x + 1, z, 5.5, 1);
    kutu(x - .4, z, 6.4, 7.6, 0, .45, TAS, .5); kutu(x - 2.6, z + .3, 2.4, 6, y, 2, BEYAZ, .9, 0); cati(x - 2.6, z + .3, 2.4, 6, y + 2, .35, KURSUN);
    for (const k of [2.75, -2.55]) { const q = kule(x - 1.2, z + k, .27, .22, y, 7.2, BEYAZ, 1); if (q) { g.fillStyle = boya(BEYAZ, .86, q.d, 1); for (const h of [4.6, 6.1]) { const yy = q.alt - h * q.k, e = .42 * q.k; g.beginPath(); g.moveTo(q.x - e, yy - .22 * q.k); g.lineTo(q.x + e, yy - .22 * q.k); g.lineTo(q.x + e * .6, yy + .14 * q.k); g.lineTo(q.x - e * .6, yy + .14 * q.k); g.closePath(); g.fill(); } sogan(q); } }
    kutu(x + .6, z, 3.9, 3.9, y, 3.7, BEYAZ, 1, 0); kutu(x + .6, z, 4.15, 4.15, y + 3.55, .2, BEYAZ, 1);
    pencere(x + 2.56, z - 1.75, z + 1.75, 3, y + .45, 1.5, .62, 1, 1); pencere(x + 2.56, z - 1.75, z + 1.75, 3, y + 2.15, 1.15, .62, 1, 1);
    onPencere(z - 1.96, x - 1.15, x + 2.35, 3, y + .45, 1.5, .62, 1, 1); onPencere(z - 1.96, x - 1.15, x + 2.35, 3, y + 2.15, 1.15, .62, 1, 1);
    for (const a of [-1.75, 1.75]) for (const b of [1.75, -1.75]) { const q = kule(x + .6 + a, z + b, .26, .24, y + 3.7, .55, BEYAZ, 1); if (q) kulah(q, .3, .4, KURSUN); }
    kule(x + .6, z, 1.72, 1.72, y + 3.7, .5, BEYAZ, 1); kubbe(x + .6, z, 1.78, y + 4.2, KURSUN, .84, .45);
  }
  function kisla(z) {   // iki kuleli uzun yapı
    const x = kiyi(z, 1) + 3.1, y = .36; yansima(x - 2, z, 9, .5);
    kutu(x, z, 3.2, 17, y, 2.7, [236, 226, 204], .75, 0); cati(x, z, 3.2, 17, y + 2.7, .7, KIREMIT);
    for (const h of [.35, 1.55]) pencere(x - 1.61, z - 8.2, z + 8.2, 14, y + h, .8, .4, 0, 1);
    for (const k of [9.2, -9.2]) { const q = kule(x - .6, z + k, 1.15, 1.1, y, 4.6, [240, 230, 208], .9); if (q) { kulah(q, 1.35, 3.1, [92, 108, 122]); g.fillStyle = boya(camRenk(1), 1, q.d * .5); for (const h of [1.1, 2.4, 3.7]) g.fillRect(q.x - .14 * q.k, q.alt - (h + .5) * q.k, .28 * q.k, .55 * q.k); } }
  }
  function hisar(z) {   // yamaçta üç yuvarlak kule ve mazgallı surlar
    const x0 = -kiyi(z, -1) - 1.6, d = uzaklik(x0, z), yer = [[x0, .4, z - 6, 1.25, 4.4], [x0 - .3, .4, z + 7, 1.35, 4.8], [x0 - 9, 3.6, z + 1, 1.7, 5.6]]; yansima(x0 + 1.4, z - 2, 6, .45);
    const sur = (a, b) => { const n = 9, U = [], A = []; for (let i = 0; i < n; i++) { const u = i / n, v = (i + .5) / n, p = (k, yk) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + yk, a[2] + (b[2] - a[2]) * k]; U.push(p(u, 2.5), p(v, 2.5), p(v, 2.15), p((i + 1) / n, 2.15)); } A.push([b[0], b[1] - .6, b[2]], [a[0], a[1] - .6, a[2]]); cok(U.concat(A), boya(TAS, .88, d, .7)); };
    const kul = ([x, y, zz, r, h]) => { const q = kule(x, zz, r, r * .95, y - .5, h + .5, TAS, .85); if (!q) return; g.fillStyle = boya(TAS, 1, q.d, .85); const n = 7, w = 2 * r * q.k / n; for (let i = 0; i < n; i += 2) g.fillRect(q.x - r * q.k + i * w, q.ust - .4 * q.k, w, .42 * q.k); g.fillStyle = boya([70, 62, 54], 1, q.d); for (const k of [.35, .62]) g.fillRect(q.x - .08 * q.k, q.ust + h * k * q.k, .16 * q.k, .4 * q.k); };
    kul(yer[2]); sur(yer[1], yer[2]); kul(yer[1]); sur(yer[0], yer[1]); sur(yer[2], yer[0]); kul(yer[0]);
    bayrak(yer[2][0], yer[2][1] + yer[2][4], yer[2][2], 1);
  }
  function tcg(z) {   // TCG Anadolu: düz güverte, başta rampa, sancakta ada; pruva ileride (+z), hız çizgisi kıçta
    const x = 5.2, B = 2.05, y = 1.95, d = uzaklik(x, z), k0 = z - 11, b0 = z + 11, bas = z + 6.2;
    // dümen suyu
    g.globalAlpha = .55 * (1 - sisi(d)); for (const a of [-1, 1]) cok([[x + a * 1.2, .02, k0], [x + a * 1.9, .02, k0], [x + a * 3.6, .02, k0 - 13], [x + a * 2.4, .02, k0 - 13]], rgb(mix([255, 255, 255], P.d0, .3 + .5 * P.isik))); g.globalAlpha = 1;
    const alt = [[x - B * .72, k0 + .3], [x - B * .74, bas], [x, b0 - .6], [x + B * .74, bas], [x + B * .72, k0 + .3]], ust = [[x - B, k0], [x - B, bas], [x - B * .42, b0], [x + B * .42, b0], [x + B, bas], [x + B, k0]];
    const G = [146, 154, 162];
    if (kx < x) cok([[alt[0][0], 0, alt[0][1]], [alt[1][0], 0, alt[1][1]], [alt[2][0], 0, alt[2][1]], [ust[2][0], y + .75, ust[2][1]], [ust[1][0], y, ust[1][1]], [ust[0][0], y, ust[0][1]]], boya(G, .9, d, .35), 1);
    else cok([[alt[4][0], 0, alt[4][1]], [alt[3][0], 0, alt[3][1]], [alt[2][0], 0, alt[2][1]], [ust[3][0], y + .75, ust[3][1]], [ust[4][0], y, ust[4][1]], [ust[5][0], y, ust[5][1]]], boya(G, .9, d, .35), 1);
    // su kesimi
    if (kx < x) cok([[alt[0][0], 0, alt[0][1]], [alt[1][0], 0, alt[1][1]], [alt[2][0], 0, alt[2][1]], [alt[2][0], .22, alt[2][1]], [alt[1][0] - .04, .22, alt[1][1]], [alt[0][0] - .04, .22, alt[0][1]]], boya([48, 40, 44], .9, d));
    if (kz < k0) { cok([[alt[0][0], 0, alt[0][1]], [alt[4][0], 0, alt[4][1]], [ust[5][0], y, k0], [ust[0][0], y, k0]], boya(G, .76, d, .35), 1); cok([[x - 1.05, .35, k0 + .1], [x + 1.05, .35, k0 + .1], [x + 1.05, 1.35, k0 + .05], [x - 1.05, 1.35, k0 + .05]], boya([74, 80, 88], .8, d)); }
    if (ky > y) {
      const GV = [88, 95, 103]; cok([[ust[0][0], y, k0], [ust[5][0], y, k0], [ust[4][0], y, bas], [ust[1][0], y, bas]], boya(GV, 1.05, d, .22), 1);
      cok([[ust[1][0], y, bas], [ust[4][0], y, bas], [ust[3][0], y + .75, b0], [ust[2][0], y + .75, b0]], boya(GV, 1.16, d, .22), 1);
      const cz = boya([236, 238, 240], 1, d, .3); hat([x - .75, y + .02, k0 + .6], [x - .75, y + .02, bas], .07, cz); hat([x - .75, y + .03, bas], [x - .4, y + .74, b0 - .3], .07, cz);
      for (let i = 0; i < 5; i++) hat([x - 1.75, y + .02, k0 + 2 + i * 3], [x + .3, y + .02, k0 + 2 + i * 3], .05, cz);
      // güvertedeki insansız uçaklar
      for (const k of [-8.6, -5.6]) { const c = boya([198, 204, 210], 1, d, .3), zz = z + k; cok([[x - 1.5, y + .22, zz], [x + .35, y + .22, zz + .1], [x + .35, y + .22, zz - .12], [x - 1.5, y + .22, zz - .18]], c); cok([[x - .7, y + .24, zz + .75], [x - .45, y + .24, zz + .75], [x - .48, y + .24, zz - .8], [x - .66, y + .24, zz - .8]], c); }
    }
    const A = x + 1.35; kutu(A, z - .4, .95, 7.6, y, 1.05, G, .45); kutu(A, z + 1.2, .85, 2.6, y + 1.05, .7, G, .45); kutu(A, z - 2.7, .8, 1.5, y + 1.05, .8, [120, 128, 136], .4);
    pencere(A - .43, z, z + 2.4, 6, y + 1.35, .2, .7, 0, 1); pencere(A - .48, z - 4, z + 3.2, 12, y + .55, .16, .55, 0, 1);
    hat([A, y + 1.75, z + .9], [A, y + 4.1, z + .9], .11, boya([112, 120, 128], .9, d)); hat([A - .5, y + 3.2, z + .9], [A + .5, y + 3.2, z + .9], .07, boya([112, 120, 128], .9, d)); bayrak(A, y + 3.2, z + .2, .75);
    if (P.isik > .3) for (let i = 0; i < 9; i++) { const p = kam(x - B, y + .06, k0 + 1 + i * 2); if (p[2] > 1) { const q = izd(p); g.fillStyle = rgb([190, 226, 255], .85 * P.isik * (1 - sisi(p[2]))); g.beginPath(); g.arc(q[0], q[1], Math.max(.7, .07 * f / p[2]), 0, TAU); g.fill(); } }
    yansima(x - .8, k0, 3.6, .35, [190, 214, 255]);
  }
  function vapur(z, x) {   // karşıdan gelen şehir hatları vapuru
    const d = uzaklik(x, z), b = [246, 244, 238]; g.globalAlpha = .5 * (1 - sisi(d)); cok([[x - .5, .02, z - 3.4], [x + .5, .02, z - 3.4], [x + 1.5, .02, z - 1.5], [x - 1.5, .02, z - 1.5]], '#fff'); g.globalAlpha = 1; yansima(x, z - 3, 2, .6);
    const pr = z - 3.9; cok([[x - .95, 0, z + 3], [x - .95, 0, z - 2], [x, 0, pr + .5], [x, .75, pr], [x - 1.1, .7, z - 2], [x - 1.1, .7, z + 3]], boya([36, 42, 52], 1, d), 1); cok([[x + .95, 0, z + 3], [x + .95, 0, z - 2], [x, 0, pr + .5], [x, .75, pr], [x + 1.1, .7, z - 2], [x + 1.1, .7, z + 3]], boya([36, 42, 52], .8, d), 1);
    cok([[x - 1.1, .7, z + 3], [x - 1.1, .7, z - 2], [x, .75, pr], [x + 1.1, .7, z - 2], [x + 1.1, .7, z + 3]], boya([196, 160, 112], 1, d)); kutu(x, z + .5, 1.8, 4.6, .7, .72, b, .7); onPencere(z - 1.81, x - .85, x + .85, 5, .88, .36, .7, 0, 1); pencere(x + (kx > x ? .91 : -.91), z - 1.7, z + 2.7, 8, .88, .36, .7, 0, 1);
    kutu(x, z + .8, 1.5, 3.6, 1.42, .6, b, .7); onPencere(z - 1.01, x - .7, x + .7, 4, 1.56, .3, .7, 0, 1); kutu(x, z - .4, .9, .7, 2.02, .45, b, .6);
    const q = kule(x, z + 1.3, .27, .27, 2.02, 1, [222, 170, 52], .5); if (q) { g.fillStyle = boya([30, 30, 34], 1, q.d); g.fillRect(q.x - .28 * q.k, q.ust, .56 * q.k, .24 * q.k); }
  }
  function kopru(z) {   // asma köprü: önce uzak kablo, sonra tabliye, sonra yakın kablo
    const K = 15.5, T = 17, Y = 9.2, BY = [226, 230, 234], d = uzaklik(0, z), kab = (x) => Y + 1 + (T - Y - 1) * Math.pow(x / K, 2), isikR = mix([120, 130, 255], [255, 92, 120], .5 + .5 * sin(t * .5));
    for (const zz of [z + .9, z - .9]) {
      if (zz < z) { cok([[-70, Y, z - 1], [70, Y, z - 1], [70, Y - .55, z - 1], [-70, Y - .55, z - 1]], boya(BY, .92, d, .3)); if (ky < Y) cok([[-70, Y - .55, z - 1], [70, Y - .55, z - 1], [70, Y - .55, z + 1], [-70, Y - .55, z + 1]], boya(BY, .62, d, .15)); }
      const c = P.isik > .3 ? rgb(mix(mix([226, 230, 234], isikR, P.isik * .8), P.pus, sisi(d) * .8)) : boya(BY, .95, d);
      let o = null; const A = d > 60 || dar ? 16 : 26; for (let i = 0; i <= A; i++) { const x = -K + i / A * 2 * K, p = [x, kab(x), zz]; if (o) hat(o, p, .16, c); o = p; if (i > 0 && i < A) hat(p, [x, Y, zz], .045, c); }
      hat([-K, T, zz], [-52, Y + .4, zz], .16, c); hat([K, T, zz], [52, Y + .4, zz], .16, c);
      for (const a of [-K, K]) kutu(a, zz, .7, .55, 0, T + .4, BY, .55, 0);
    }
    for (const a of [-K, K]) for (const h of [6.2, 12.6, 16.4]) kutu(a, z, .62, 1.6, h, .5, BY, .55, 0);
    for (const a of [-1, 1]) for (let i = 1; i < 7; i++) kutu(a * (K + i * 6), z, .5, .9, 0, Y - .55, BY, .3, 0);
    if (P.isik > .3) yansima(0, z, 26, .28, isikR);
  }
  const ANIT = [[22, 0, kizKulesi], [78, -1, saray], [104, 0, (z) => vapur(z, -6.2)], [136, 0, tcg], [164, -1, cami], [190, 0, kopru], [232, 1, kisla], [274, -1, hisar], [300, 0, (z) => vapur(z, 4.6)]];
  const DOLU = [[-1, 60, 96], [-1, 158, 170], [1, 219, 245], [-1, 264, 284], [-1, 187, 193], [1, 187, 193]];
  const dolu = (z, yan) => DOLU.some(([y, a, b]) => y === yan && z > a && z < b);

  /* ---------- Kıyı dilimi: rıhtım, yamaç, yalılar, evler, ağaçlar ---------- */
  const DIL = 5, YALI = [[238, 232, 218], [178, 74, 58], [226, 206, 160], [206, 214, 218], [222, 170, 132], [240, 236, 228]], EV = [[222, 206, 180], [232, 222, 204], [208, 190, 164], [226, 196, 164], [214, 214, 208]];
  const YESIL = [[74, 112, 66], [92, 128, 74], [60, 96, 62], [104, 132, 78]], ERGUVAN = [196, 98, 146];
  function agac(x, y, z, r, n) {
    const p = kam(x, y + r, z); if (p[2] < 1.2) return; const q = izd(p), k = f / p[2], R = r * k; if (R < .5) return;
    const c = tohum(n + .3) > .93 ? ERGUVAN : YESIL[n % 4]; g.fillStyle = boya(c, .82, p[2]); g.beginPath(); g.arc(q[0], q[1], R, 0, TAU); g.fill();
    if (R > 3) { g.fillStyle = boya(c, 1.12, p[2]); g.beginPath(); g.arc(q[0] + R * .22, q[1] - R * .26, R * .62, 0, TAU); g.fill(); }
  }
  function ev(x, y, z, en, boy, yuk, c, ct, n, yakin) {
    const dz = uzaklik(x, z); if (dz > 58) {   // uzak ev: kameraya ve suya bakan yüz, tek çatı
      const a = x - en / 2, b = x + en / 2, k = z - boy / 2, m = z + boy / 2, Y = y + yuk, i = x > 0 ? a : b; cok([[a, y, k], [b, y, k], [b, Y, k], [a, Y, k]], boya(c, .84, dz)); cok([[i, y, k], [i, y, m], [i, Y, m], [i, Y, k]], boya(c, 1, dz)); cok([[a, Y, k], [b, Y, k], [i, Y, m], [x, Y + en * .28, z]], boya(ct, .95, dz));
    } else {
    kutu(x, z, en, boy, y, yuk, c, 0, 0); cati(x, z, en, boy, y + yuk, en * .28, ct); }
    if (yakin) { const yx = x > 0 ? x - en / 2 - .01 : x + en / 2 + .01, kat = yuk > 1.7 ? 2 : 1; for (let k = 0; k < kat; k++) { pencere(yx, z - boy / 2 + .15, z + boy / 2 - .15, 4, y + .3 + k * .95, .5, .42, 0, tohum(n * 3.1 + k) > .35); onPencere(z - boy / 2 - .01, x - en / 2 + .1, x + en / 2 - .1, 3, y + .3 + k * .95, .5, .4, 0, tohum(n * 5.7 + k) > .4); } }
    else if (P.isik > .3) { const p = kam(x > 0 ? x - en / 2 : x + en / 2, y + yuk * .5, z - boy / 2); if (p[2] > 1) { const q = izd(p); g.fillStyle = rgb([255, 214, 140], .8 * P.isik * (1 - sisi(p[2]) * .7)); const b = Math.max(1, .2 * f / p[2]); g.fillRect(q[0] - b * 1.5, q[1], b, b); if (n % 3) g.fillRect(q[0] + b * .8, q[1] - b, b, b); } }
  }
  function dilim(i, yan) {
    const z = i * DIL, e = z + DIL, m = mod(z, TUR), n = Math.round(m / DIL) * 7 + (yan > 0 ? 500 : 0), K = kiyi(m, yan), Q = kiyi(m + DIL, yan), S = sirt(m, yan), V = sirt(m + DIL, yan), d = uzaklik(yan * K, z + DIL / 2);
    const X = (k) => yan * k;
    cok([[X(K + 13), .4 + S * .55, z], [X(Q + 13), .4 + V * .55, e], [X(Q + 40), V * 1.9, e], [X(K + 40), S * 1.9, z]], boya([104, 128, 84], .95, d + 8), 1);
    cok([[X(K + 4), .38, z], [X(Q + 4), .38, e], [X(Q + 13), .4 + V * .55, e], [X(K + 13), .4 + S * .55, z]], boya([128, 146, 96], 1, d), 1);
    cok([[X(K), .36, z], [X(Q), .36, e], [X(Q + 4), .38, e], [X(K + 4), .38, z]], boya([202, 192, 172], 1, d), 1);
    cok([[X(K), 0, z], [X(Q), 0, e], [X(Q), .36, e], [X(K), .36, z]], boya([150, 142, 126], .85, d, .2), 1);
    const yer = (a) => (a < 4 ? .37 : a < 13 ? .38 + (a - 4) / 9 * S * .55 : S * .55 + (a - 13) / 27 * S * 1.35), dl = dolu(m + DIL / 2, yan), L = [];
    const uz = d > 62, sira = uz ? [[27, 2.6, 2.1], [18, 2.5, 2], [10, 2.4, 1.7]] : [[31, 2.6, 2.3], [23, 2.6, 2.2], [16, 2.5, 2], [9.6, 2.4, 1.7]];
    sira.forEach(([a, en, yuk], k) => { const q = n + k * 31, aa = a + 1.6 * tohum(q), zz = z + DIL * (.25 + .5 * tohum(q + 1)); if (tohum(q + 2) > (kis > 1 ? .45 : dar ? .62 : .8) || (dl && a < 12)) return; L.push([zz, () => ev(X(K + aa), yer(aa) - .3, zz, en, 2.4 + tohum(q + 3), yuk + .3 + tohum(q + 4) * .8, EV[q % 5], KIREMIT, q, false)]); });
    for (let k = 0; k < (dar || uz ? 3 : 6); k++) { const q = n + 700 + k * 17, a = 6.5 + 28 * tohum(q), zz = z + DIL * tohum(q + 1); if (dl && a < 11) continue; L.push([zz, () => agac(X(K + a), yer(a) - .1, zz, .7 + .55 * tohum(q + 2), q)]); }
    if (!dl) { const q = n + 90, b = 3.1 + .9 * tohum(q), zz = z + DIL / 2, c = YALI[Math.floor(tohum(q + 5) * 6)]; L.push([zz, () => { ev(X(K + 2.4), .36, zz, 2.7, b, 1.9 + .5 * tohum(q + 1), c, tohum(q + 2) > .5 ? KIREMIT : [120, 104, 92], q, d < Math.min(46, CAM)); if (tohum(q + 6) > .6) yansima(X(K), zz, 1.6, .45); }]); if (tohum(q + 7) > .5) L.push([z + .2, () => agac(X(K + 1.6), .3, z + .2, .55, q + 9)]); }
    return L;
  }

  /* ---------- Boyut ---------- */
  function kur() {
    const r = tv.getBoundingClientRect(); oran = Math.min(devicePixelRatio || 1, 1.5); W = r.width; H = r.height; if (!W || !H) return;
    tv.width = Math.round(W * oran); tv.height = Math.round(H * oran); f = Math.max(W * .62, H * 1.35); y0 = H * .47; dar = W < 480; ayrinti(); renkler();
  }

  const ayrinti = () => { CAM = kis ? 36 : dar ? 52 : 80; };

  /* ---------- Gök ---------- */
  function gok() {
    const gr = g.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, rgb(P.g0)); gr.addColorStop(.58, rgb(P.g1)); gr.addColorStop(1, rgb(P.g2)); g.fillStyle = gr; g.fillRect(0, 0, W, y0 + 2);
    if (P.yildiz > .02) { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.globalAlpha = P.yildiz * (.3 + .5 * tohum(i + 7)) * (.65 + .35 * sin(t * 2 + i)); g.fillRect(mod(tohum(i) * W * 1.4 - kyaw * f, W * 1.4) - W * .2, tohum(i + 99) * y0 * .8, 1.3, 1.3); } g.globalAlpha = 1; }
    const gx = W * .6 - kyaw * f;
    if (P.e > -5) {   // güneş: alçaldıkça büyür, kızarır
      const al = yumus((14 - P.e) / 14), gy = y0 - sinir(P.e / 42, -.06, 1) * y0 * .82 - 2, r = H * (.034 + .026 * al), ic = mix([255, 250, 232], [255, 206, 130], al), R = r * (6 + 5 * al);
      const h = g.createRadialGradient(gx, gy, r * .4, gx, gy, R); h.addColorStop(0, rgb(ic, .75)); h.addColorStop(.35, rgb(ic, .22)); h.addColorStop(1, rgb(ic, 0)); g.fillStyle = h; g.fillRect(gx - R, gy - R, R * 2, Math.min(R * 2, y0 - gy + R)); g.fillStyle = rgb(ic); g.beginPath(); g.arc(gx, gy, r, 0, TAU); g.fill();
    }
    if (P.isik > .8) {   // ay: gerçek evresinde
      const mx = W * .74 - kyaw * f, my = H * .2, r = H * .042, cs = cos(TAU * evre), sg = evre < .5 ? 1 : -1, pr = (1 - cs) / 2, h = g.createRadialGradient(mx, my, r * .6, mx, my, r * 5); h.addColorStop(0, `rgba(214,222,248,${.3 * pr})`); h.addColorStop(1, 'rgba(214,222,248,0)'); g.fillStyle = h; g.fillRect(mx - r * 5, my - r * 5, r * 10, r * 10);
      g.fillStyle = '#f6f0dc'; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = -PI / 2 + i / 20 * PI; g.lineTo(mx + sg * r * cos(a), my + r * sin(a)); } for (let i = 20; i >= 0; i--) { const a = -PI / 2 + i / 20 * PI; g.lineTo(mx + sg * r * cs * cos(a), my + r * sin(a)); } g.closePath(); g.fill();
    }
    for (let i = 0; i < 5; i++) {   // bulutlar
      const x = mod(tohum(i + 40) * W * 1.7 + t * (1.6 + i * .3) - kyaw * f * .9, W * 1.7) - W * .35, y = y0 * (.2 + .42 * tohum(i + 50)), b = H * (.05 + .05 * tohum(i + 60)), c = mix(mix(P.g2, [255, 255, 255], .6 * (1 - P.isik)), P.g1, P.isik * .55);
      g.fillStyle = rgb(c, .5 - .24 * P.isik); g.beginPath(); for (let k = 0; k < 5; k++) { const bx = x + (k - 2) * b * .95, br = b * (.55 + .4 * sin(1.3 + k * 1.35)); g.moveTo(bx + br * 1.5, y); g.ellipse(bx, y, Math.max(1, br * 1.5), Math.max(1, br * .62), 0, 0, TAU); } g.fill();
    }
    // ufukta iki yakanın sırtları ve şehrin silueti (kuleler, minareler)
    for (const [yk, hz, fr, k] of [[.085, .75, 5, .62], [.055, .9, 8, .4]]) {
      const c = rgb(mix(mix(P.pus, P.ton[0] < .7 ? [18, 24, 48] : [122, 146, 176], .55 - k * .35), P.g2, .18)); g.fillStyle = c; g.beginPath(); g.moveTo(0, y0 + 2); const kay = kyaw * f * hz;
      for (let x = 0; x <= W + 6; x += 6) { const a = (x + kay) / W; g.lineTo(x, y0 - H * yk * (.55 + .32 * sin(a * fr) + .16 * sin(a * fr * 2.7 + 1))); } g.lineTo(W, y0 + 2); g.closePath(); g.fill();
      if (k > .5) for (let i = 0; i < 26; i++) { const x = mod(tohum(i + 200) * W * 1.6 - kay, W * 1.6) - W * .3, a = (x + kay) / W, ty = y0 - H * yk * (.5 + .32 * sin(a * fr) + .16 * sin(a * fr * 2.7 + 1)), q = tohum(i + 230); if (q > .72) { g.fillRect(x, ty - H * .055, 1.3, H * .06); g.fillRect(x + H * .035, ty - H * .055, 1.3, H * .06); g.beginPath(); g.arc(x + H * .018, ty - H * .004, H * .015, PI, TAU); g.fill(); } else g.fillRect(x, ty - H * (.02 + .05 * q), H * .016, H * .1); }
    }
  }
  function deniz() {
    const gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, rgb(P.d0)); gr.addColorStop(.35, rgb(mix(P.d0, P.d1, .62))); gr.addColorStop(1, rgb(P.d1)); g.fillStyle = gr; g.fillRect(0, y0, W, H - y0);
    const gx = W * (P.isik > .8 ? .74 : .6) - kyaw * f, al = P.isik > .8 ? .5 : P.e < 14 ? 1 : .5;   // güneşin ya da ayın su yolu
    const n = dar ? 130 : 240, isik = P.isik > .8 ? [206, 216, 246] : mix([255, 255, 255], [255, 214, 150], yumus((14 - P.e) / 14)), koyu = mix(P.d1, [0, 0, 0], .25);
    for (let i = 0; i < n; i++) {   // dalga çizgileri: su yüzeyinde sabit noktalar, titreşerek parlar
      const z = kz + 1.6 + mod(tohum(i) * 90 - kz, 90), p = kam(kx + (tohum(i + 300) - .5) * (z - kz) * 2.1 + 1.6 * sin(i), 0, z); if (p[2] < 1.2) continue; const q = izd(p); if (q[1] > H + 2 || q[0] < -40 || q[0] > W + 40) continue;
      const k = f / p[2], b = sinir((.35 + .75 * tohum(i + 77)) * k, 2, 74), yol = Math.exp(-Math.pow((q[0] - gx) / (W * .085 + (q[1] - y0) * .35), 2)) * al, tit = .5 + .5 * sin(t * (1.6 + tohum(i + 9)) + i * 1.9);
      const a = (.09 + .1 * tit) + yol * .75 * tit; g.fillStyle = i % 3 || yol > .3 ? rgb(isik, a * (P.isik > .8 ? .55 : 1)) : rgb(koyu, .16); g.fillRect(q[0] - b / 2, q[1], b, sinir(.035 * k, .8, 3.2));
    }
  }
  function marti() { for (let i = 0; i < 5; i++) { const u = mod(t * (.028 + .006 * i) + i * .23, 1), x = W * (1.05 - 1.15 * u), y = y0 * (.62 + .16 * sin(i * 2.4 + t * .5)) - i * H * .018, b = H * (.018 + .006 * (i % 3)), k = sin(t * 6.5 + i * 1.7) * .55; g.strokeStyle = rgb(mix([255, 255, 255], P.pus, P.isik * .55), .95); g.lineWidth = Math.max(1, b * .2); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - b, y - b * k); g.quadraticCurveTo(x - b * .4, y - b * .35, x, y); g.quadraticCurveTo(x + b * .4, y - b * .35, x + b, y - b * k); g.stroke(); } g.lineCap = 'butt'; }

  /* ---------- Bir kare ---------- */
  function kare() {
    if (!W || !H || !P) return;
    kamera(); g.setTransform(oran, 0, 0, oran, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    gok(); deniz();
    // bütün cisimler uzaktan yakına: kıyı dilimleri önce kendi içinde toprağını, sonra yapılarını verir
    const UZ = kis > 1 ? 84 : kis || dar ? 108 : 140, i0 = Math.floor((kz - 8) / DIL), i1 = Math.floor((kz + UZ) / DIL), isler = [];
    for (const [z, , ciz] of ANIT) { const d = mod(z - kz + 24, TUR) - 24; if (d < UZ && d > -22) isler.push([kz + d, ciz]); }
    isler.sort((a, b) => b[0] - a[0]); let n = 0;
    // toprak dilimleri yapılardan önce: yapılar hep toprağın üstünde
    const L = []; for (let i = i1; i >= i0; i--) for (const yan of [-1, 1]) L.push(...dilim(i, yan));
    L.sort((a, b) => b[0] - a[0]);
    for (const [z, ciz] of L) { while (n < isler.length && isler[n][0] > z) { isler[n][1](isler[n][0]); n++; } ciz(); } while (n < isler.length) { isler[n][1](isler[n][0]); n++; }
    marti();
    // rehber dron: gezintideki gibi önde, solda
    if (window.Filo) window.Filo.ciz(g, 'gezgin', { x: W * .3 + 7 * sin(t * .7), y: H * .66 + 4 * sin(t * 1.3), olcek: Math.min(H * .1, W * .055), yaw: PI + .1 * sin(t * .6) + (kyaw - Math.atan((yolX(s + 1) - yolX(s - 1)) / 2)) * .6, pitch: .1, roll: .06 * sin(t * .7 + 1), t: t * 1.2, kamPitch: .24, isik: [-.3, .9, .4], ton: P.ton.map((v) => Math.min(1, .3 + v * .75)), gece: P.isik, logo: null });
    kenarCoz();
  }

  /* ---------- Kenarlar defterin karelerinde çözülür (öbür iki pencereyle aynı yöntem) ---------- */
  function kenarCoz() {
    const kr = tv.getBoundingClientRect(), K = 24, ox = mod(kr.left + scrollX, K), oy = mod(kr.top + scrollY, K), i0 = Math.round((kr.left + scrollX - ox) / K), j0 = Math.round((kr.top + scrollY - oy) / K), hucre = [];
    for (let j = 0, y = -oy; y < H; j++, y += K) for (let i = 0, x = -ox; x < W; i++, x += K) {
      const cx = x + K / 2, cy = y + K / 2, e = Math.max(0, Math.min(1, Math.min(cx, W - cx) / (W * .16), cy / (H * .3), (H - cy) / (H * .26))); if (e >= 1) continue;
      const gi = i0 + i, gj = j0 + j, gur = Math.abs((Math.sin(gi * 127.1 + gj * 311.7) * 43758.5453) % 1), k = 1 - e;
      hucre.push({ x, y, e, gi, gj, sil: (e < .1 || gur < k * k * 1.15) ? 1 : Math.min(.92, Math.pow(k, 1.3) * .85) });
    }
    g.globalCompositeOperation = 'destination-out'; for (const c of hucre) if (c.sil > .02) { g.fillStyle = `rgba(0,0,0,${c.sil})`; g.fillRect(c.x, c.y, K, K); }
    g.globalCompositeOperation = 'source-over'; g.lineWidth = 1;
    for (const c of hucre) { if (c.sil >= 1) continue; g.globalAlpha = (1 - c.e) * .9; g.strokeStyle = rgb(c.gi % 5 === 0 ? ders.kalin : ders.kare); g.beginPath(); g.moveTo(c.x + .5, c.y); g.lineTo(c.x + .5, c.y + K); g.stroke(); g.strokeStyle = rgb(c.gj % 5 === 0 ? ders.kalin : ders.kare); g.beginPath(); g.moveTo(c.x, c.y + .5); g.lineTo(c.x + K, c.y + .5); g.stroke(); }
    g.globalAlpha = 1;
  }

  /* ---------- Döngü ---------- */
  let ara = 0, tazele = 0, yuk = 0;
  function dongu(zm) {
    const dt = Math.min(.05, (zm - (son || zm)) / 1000); son = zm;
    if (gorunur && !document.hidden && !az.matches) { t += dt; s += dt * HIZ; ara += dt; tazele += dt; if (tazele > 60) { tazele = 0; renkler(); } if (ara >= (kis ? 1 / 24 : 1 / 31)) {
        ara = 0; const t0 = performance.now(); kare(); yuk += (performance.now() - t0 - yuk) * .06;   // çizim uzun sürüyorsa ayrıntıyı kıs: sayfanın kaydırması takılmasın
        if (yuk > 13 && kis < 2) { kis++; yuk = 6; ayrinti(); }
      } }
    requestAnimationFrame(dongu);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { gorunur = e[0].isIntersecting; }).observe(tv);
  new ResizeObserver(() => { kur(); kare(); }).observe(tv);
  const tema = () => { renkler(); kare(); };
  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);
  window.__bogazSahne = (o) => { if (o.saat != null) elle = o.saat; if (o.s != null) s = o.s; if (o.t != null) t = o.t; son = 0; renkler(); kare(); };   // test ve sunum için: belli bir saat ve yer
  t = 2; s = 107; kur(); kare();   // ilk kare: TCG Anadolu, cami ve köprü bir arada
  requestAnimationFrame(dongu);
})();
