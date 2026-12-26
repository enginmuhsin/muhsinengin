/* =====================================================================
   FPV PARKURU — ortak/fpv-parkur.js
   Ana sayfadaki ikinci pencere: bir FPV yarış dronunun gözünden, matematik simgeleri ve geometrik
   cisimlerle dolu bir dünyada kıvrılan bir parkurda yolculuk. Kütüphanesiz, Canvas 2D.

   Sahne (kamera parkurun eğrisini izler, virajda yatar):
     - Zemin: sitenin kareli defter kâğıdı; çizgiler ufuktaki kaçış noktasına koşar.
     - Parkur: iki turuncu şerit ve yan dikmeler.
     - Kapılar: düzgün çokgenler (üçgen, kare, beşgen, altıgen, sekizgen) ve çember; her birinin üstünde
       iç açısı yazar (60°, 90°, 108°, 120°, 135°; çemberde π). Geçilen kapı sayılır.
     - Yanlarda dönen Platon cisimleri (dörtyüzlü, küp, sekizyüzlü, onikiyüzlü, yirmiyüzlü) ve süzülen simgeler.
     - Ufukta y = sin x tepeleri ve içine düzgün altıgen çizilmiş "birim çember" güneşi (koyu temada ay).
     - Önde iki yarış dronu (ortak/filo.js varsa); üstte gözlük ekranı (OSD): pil, süre, kapı, hız.
     - Kenarlar, isim üstündeki manzara gibi defterin karelerinde çözülür.
   Başarım: saniyede en çok 30 kare; pencere ekranda değilse ya da sekme gizliyse çizim durur;
   "hareketi azalt" açıksa tek kare çizilir. Piksel yoğunluğu en çok 1,5.

   Kullanım: <canvas id="parkur"></canvas> ve <script src="ortak/fpv-parkur.js" defer></script>
   ===================================================================== */
(function () {
  'use strict';
  const tv = document.getElementById('parkur'); if (!tv) return;
  const g = tv.getContext('2d'); if (!g) return;
  const az = matchMedia('(prefers-reduced-motion: reduce)');
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, TAU = PI * 2;
  let W = 0, H = 0, oran = 1, f = 1, t = 0, s = 0, son = 0, gorunur = true, gecilen = 0, flas = 0, sonKapi = -1;
  const HIZ = 7.2;          // birim/sn (1 birim ≈ 1 m; ekranda ~26 km/sa → OSD'de ölçekli gösterilir)
  const KAPI_ARA = 15, BAS_Y = 1.55;

  /* ---------- Parkurun eğrisi: x(z) ve y(z) ---------- */
  const yolX = (z) => 3.2 * sin(z * .045) + 1.6 * sin(z * .113 + 1.3);
  const yolY = (z) => BAS_Y + .35 * sin(z * .07 + .6);
  const egim = (z) => (yolX(z + .5) - yolX(z - .5));                  // dx/dz
  const kivrim = (z) => (yolX(z + 1) - 2 * yolX(z) + yolX(z - 1));      // d²x/dz²

  /* ---------- Kamera: parkurun biraz arkasından, eğriye bakar ---------- */
  let kx = 0, ky = 0, kz = 0, kc = 1, kn = 0, kRoll = 0;
  function kamera() {
    kz = s; kx = yolX(s); ky = yolY(s) + .1 * sin(t * 1.7);
    const yaw = Math.atan(egim(s + 2.5)); kc = cos(yaw); kn = sin(yaw);
    const hedef = Math.max(-.32, Math.min(.32, -kivrim(s + 3) * 9));
    kRoll += (hedef - kRoll) * .08;
  }
  // dünya → kamera uzayı (x sağ, y yukarı, z ileri)
  function kam(X, Y, Z) { const dx = X - kx, dz = Z - kz; return [dx * kc - dz * kn, Y - ky, dx * kn + dz * kc]; }
  const YAKIN = .35;
  const izd = (p) => [W / 2 + p[0] * f / p[2], H * .44 - p[1] * f / p[2]];
  // kamera uzayındaki bir doğru parçasını yakın düzlemde kırp, ekrana iz düşür
  function parca(a, b) {
    if (a[2] < YAKIN && b[2] < YAKIN) return null;
    if (a[2] < YAKIN) { const k = (YAKIN - a[2]) / (b[2] - a[2]); a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, YAKIN]; }
    else if (b[2] < YAKIN) { const k = (YAKIN - b[2]) / (a[2] - b[2]); b = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, YAKIN]; }
    return [izd(a), izd(b)];
  }

  /* ---------- Renkler (sitenin teması) ---------- */
  const css = (ad, yedek) => (getComputedStyle(document.documentElement).getPropertyValue(ad).trim() || yedek);
  const hex = (c) => { const n = parseInt(c.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  let R = null;
  function renkler() {
    const kagit = css('--kagit', '#f5f7fa'), k = hex(kagit), koyu = k[0] + k[1] + k[2] < 300;
    R = {
      koyu,
      gok: koyu ? [hex('#070d1e'), hex('#13204a'), hex('#2a3566')] : [hex('#9cc3ee'), hex('#d5e6f7'), hex('#fbf1e2')],
      zemin: koyu ? [hex('#0e1726'), hex('#0a111d')] : [hex('#eef3f9'), hex('#f7f9fc')],
      kare: hex(css('--kare', '#dde5ef').slice(0, 7)), kalin: hex(css('--kare-kalin', '#c9d5e4').slice(0, 7)),
      izgara: koyu ? hex('#2c4a7a') : hex('#b6c6dc'), izgaraKalin: koyu ? hex('#3d63a0') : hex('#8ea6c8'),
      murekkep: hex(css('--murekkep', '#1d3b8b')), kirmizi: hex(css('--kirmizi', '#c8323b')),
      turuncu: hex(css('--turuncu', '#e08a1e')), yesil: hex(css('--yesil', '#1f8a5b')), kursun: hex(css('--kursun', '#5c6778')),
      pus: koyu ? hex('#26325c') : hex('#f4efe6'), tepe: koyu ? [hex('#1b2650'), hex('#16204a')] : [hex('#c3d3ea'), hex('#aec2e0')],
    };
    R.kapi = [R.turuncu, R.murekkep, R.kirmizi, R.yesil, R.murekkep, R.turuncu];
  }

  /* ---------- Cisimler (birim yarıçaplı köşe listeleri) ---------- */
  const fi = (1 + Math.sqrt(5)) / 2;
  function kenarlar(V) { let en = 1e9; const E = [];
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) en = Math.min(en, Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]));
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]) - en) < 1e-6) E.push([i, j]);
    return E; }
  const olcekle = (V) => { const r = Math.max(...V.map((v) => Math.hypot(...v))); return V.map((v) => v.map((x) => x / r)); };
  const kup = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) kup.push([a, b, c]);
  const onik = kup.slice(); for (const a of [-1, 1]) for (const b of [-1, 1]) { onik.push([0, a / fi, b * fi]); onik.push([a / fi, b * fi, 0]); onik.push([a * fi, 0, b / fi]); }
  const yirmi = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { yirmi.push([0, a, b * fi]); yirmi.push([a, b * fi, 0]); yirmi.push([a * fi, 0, b]); }
  const CISIM = [
    [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
    kup,
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
    onik, yirmi,
  ].map((V) => { const v = olcekle(V); return { V: v, E: kenarlar(v) }; });

  const SIMGE = ['π', '∑', '√2', '∞', 'φ', 'e', 'θ', '∫', 'Δ', 'n!', 'i²=−1', 'a²+b²=c²', '∠', '≈', 'sin x', '%', '÷', '∛', 'log', 'ƒ(x)'];
  const KAPI_N = [3, 4, 5, 6, 8, 0];
  const KAPI_YAZI = { 3: '60°', 4: '90°', 5: '108°', 6: '120°', 8: '135°', 0: 'π' };
  const KAPI_AD = { 3: 'üçgen', 4: 'kare', 5: 'beşgen', 6: 'altıgen', 8: 'sekizgen', 0: 'çember' };
  const tohum = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- Boyut ---------- */
  function kur() {
    const r = tv.getBoundingClientRect(); oran = Math.min(devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height; if (!W || !H) return;
    tv.width = Math.round(W * oran); tv.height = Math.round(H * oran);
    f = Math.max(W, H * 1.25) * .62;
    renkler();
  }

  /* ---------- Bir kare ---------- */
  function kare() {
    if (!W || !H || !R) return;
    kamera();
    g.setTransform(oran, 0, 0, oran, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    // virajda yatış: bütün dünya ekranın ortası çevresinde döner (köşeler boş kalmasın diye taşkın çizilir)
    g.save(); g.translate(W / 2, H * .44); g.rotate(kRoll); g.translate(-W / 2, -H * .44);
    const T = Math.hypot(W, H), y0 = H * .44;
    // Gökyüzü
    const gk = g.createLinearGradient(0, y0 - H * .6, 0, y0); gk.addColorStop(0, rgba(R.gok[0], 1)); gk.addColorStop(.6, rgba(R.gok[1], 1)); gk.addColorStop(1, rgba(R.gok[2], 1));
    g.fillStyle = gk; g.fillRect(-T, y0 - T, W + 2 * T, T + 1);
    const yawK = Math.atan2(kn, kc);
    if (R.koyu) { g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const a = tohum(i) * TAU, x = W / 2 + ((a - yawK * .6) % TAU + TAU) % TAU / TAU * W * 1.6 - W * .3, y = y0 - tohum(i + 99) * H * .55; g.globalAlpha = .25 + .45 * tohum(i + 7) * (.6 + .4 * sin(t * 2 + i)); g.fillRect(x, y, 1.2, 1.2); } g.globalAlpha = 1; }
    // Birim çember güneşi: ufka yakın, kameranın dönüşüyle hafif kayar
    { const gx = W * .7 - yawK * f * .5, gy = y0 - H * .15, r = H * .095;
      const isi = g.createRadialGradient(gx, gy, r * .3, gx, gy, r * 3.2); const ic = R.koyu ? hex('#f4ecd2') : hex('#ffd9a0');
      isi.addColorStop(0, rgba(ic, R.koyu ? .25 : .55)); isi.addColorStop(1, rgba(ic, 0)); g.fillStyle = isi; g.fillRect(gx - r * 3.2, gy - r * 3.2, r * 6.4, r * 6.4);
      g.fillStyle = rgba(R.koyu ? hex('#f3ead2') : hex('#fff4dc'), .95); g.beginPath(); g.arc(gx, gy, r, 0, TAU); g.fill();
      g.strokeStyle = rgba(R.turuncu, .75); g.lineWidth = 1.4; g.beginPath(); g.arc(gx, gy, r, 0, TAU); g.stroke();
      g.strokeStyle = rgba(R.turuncu, .55); g.lineWidth = 1; g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + t * .15; k ? g.lineTo(gx + r * cos(a), gy + r * sin(a)) : g.moveTo(gx + r * cos(a), gy + r * sin(a)); } g.stroke();
      g.globalAlpha = .45; g.beginPath(); g.moveTo(gx - r * 1.25, gy); g.lineTo(gx + r * 1.25, gy); g.moveTo(gx, gy - r * 1.25); g.lineTo(gx, gy + r * 1.25); g.stroke(); g.globalAlpha = 1; }
    // Ufukta sinüs tepeleri (iki sıra, uzak olan soluk)
    [[.09, .55, 0, 1.7], [.06, .9, 1.3, 2.9]].forEach(([yk, hiz, faz, fr], i) => {
      g.fillStyle = rgba(R.tepe[i], 1); g.beginPath(); g.moveTo(-T, y0 + 1);
      for (let x = -T * .2; x <= W + T * .2; x += 6) { const a = (x - W / 2) / f + yawK * hiz; g.lineTo(x, y0 - H * yk * (1.1 + sin(a * fr + faz) + .45 * sin(a * fr * 2.3 + faz * 2))); }
      g.lineTo(W + T, y0 + 1); g.closePath(); g.fill();
    });
    // Zemin: defter kâğıdı
    const zm = g.createLinearGradient(0, y0, 0, H + T * .3); zm.addColorStop(0, rgba(R.zemin[0], 1)); zm.addColorStop(1, rgba(R.zemin[1], 1));
    g.fillStyle = zm; g.fillRect(-T, y0, W + 2 * T, T);
    const UZAK = 70;
    g.lineWidth = 1;
    for (let k = Math.ceil(kz + YAKIN); k < kz + UZAK; k++) {     // enine çizgiler
      const a = kam(kx - 40, 0, k), b = kam(kx + 40, 0, k), p = parca(a, b); if (!p) continue;
      const uz = (k - kz) / UZAK; g.strokeStyle = rgba(k % 5 ? R.izgara : R.izgaraKalin, Math.max(0, 1 - uz) * (k % 5 ? .85 : 1));
      g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke();
    }
    for (let i = Math.floor(kx - 40); i <= kx + 40; i++) {         // boyuna çizgiler, uzaklık bantlarıyla solar
      for (const [z1, z2, al] of [[0, 12, 1], [12, 30, .65], [30, UZAK, .3]]) {
        const p = parca(kam(i, 0, kz + z1), kam(i, 0, kz + z2)); if (!p) continue;
        g.strokeStyle = rgba(i % 5 ? R.izgara : R.izgaraKalin, al * (i % 5 ? .85 : 1)); g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke();
      }
    }
    // Ufuk pusu
    const ps = g.createLinearGradient(0, y0 - H * .1, 0, y0 + H * .12); ps.addColorStop(0, rgba(R.pus, 0)); ps.addColorStop(.5, rgba(R.pus, .75)); ps.addColorStop(1, rgba(R.pus, 0));
    g.fillStyle = ps; g.fillRect(-T, y0 - H * .1, W + 2 * T, H * .22);

    // Uzaktan yakına çizilecek nesneler
    const nesne = [];
    // Parkur şeritleri
    const serit = (yan) => { const pts = []; for (let z = Math.ceil(kz) + .5; z < kz + UZAK; z += 1) pts.push(kam(yolX(z) + yan * 1.5, 0, z)); return pts; };
    for (const yan of [-1, 1]) {
      const pts = serit(yan);
      for (let i = 0; i < pts.length - 1; i++) { const p = parca(pts[i], pts[i + 1]); if (!p) continue; const uz = pts[i][2] / UZAK;
        g.strokeStyle = rgba(R.turuncu, .9 * (1 - uz)); g.lineWidth = Math.max(.8, 3.2 * (1 - uz)); g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke(); }
    }
    // Yan dikmeler (parkur kenarında, her 5 birimde)
    for (let z = Math.ceil(kz / 5) * 5; z < kz + 55; z += 5) for (const yan of [-1, 1]) nesne.push({ z: kam(yolX(z) + yan * 1.9, 0, z)[2], tip: 'dikme', X: yolX(z) + yan * 1.9, Z: z });
    // Kapılar
    for (let n = Math.ceil((kz + .2) / KAPI_ARA); n * KAPI_ARA < kz + UZAK; n++) { const Z = n * KAPI_ARA; nesne.push({ z: kam(yolX(Z), 0, Z)[2], tip: 'kapi', n, Z }); }
    // Cisimler ve simgeler (sabit tohumla yerleşir; kamera ilerledikçe yenileri ufukta belirir)
    for (let n = Math.ceil(kz / 9); n * 9 < kz + UZAK; n++) { const Z = n * 9 + 4, yan = tohum(n) < .5 ? -1 : 1;
      nesne.push({ tip: 'cisim', n, Z, X: yolX(Z) + yan * (4.5 + 3 * tohum(n + 3)), Y: 1.8 + 1.6 * tohum(n + 5), z: 0 }); }
    for (let n = Math.ceil(kz / 3.2); n * 3.2 < kz + 42; n++) { const Z = n * 3.2 + 1.3, yan = tohum(n * 1.7) < .5 ? -1 : 1;
      nesne.push({ tip: 'simge', n, Z, X: yolX(Z) + yan * (3.2 + 4.5 * tohum(n + 11)), Y: .9 + 3.3 * tohum(n + 13), z: 0 }); }
    nesne.forEach((o) => { if (o.tip === 'cisim' || o.tip === 'simge') o.z = kam(o.X, o.Y, o.Z)[2]; });
    // Yarış dronları
    const dronlar = window.Filo ? [{ d: 3.8 + .8 * sin(t * .5), yan: .5 * sin(t * .7 + 1), faz: 0 }, { d: 7.2 + 1.3 * sin(t * .37 + 2), yan: -.55 * sin(t * .55), faz: 1.7 }] : [];
    dronlar.forEach((d) => { const Z = kz + d.d; d.Z = Z; d.X = yolX(Z) + d.yan; d.Y = yolY(Z) + .15 * sin(t * 2 + d.faz) - .05; d.z = kam(d.X, d.Y, Z)[2]; nesne.push(Object.assign({ tip: 'dron' }, d)); });
    nesne.sort((a, b) => b.z - a.z);
    for (const o of nesne) {
      if (o.z < YAKIN) continue;
      const uz = Math.min(1, o.z / UZAK), sis = 1 - uz * uz;
      if (o.tip === 'dikme') {
        const a = kam(o.X, 0, o.Z), b = kam(o.X, .55, o.Z), p = parca(a, b); if (!p) continue;
        g.strokeStyle = rgba(R.kursun, .7 * sis); g.lineWidth = Math.max(.6, 2.4 / o.z * 4); g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke();
        g.fillStyle = rgba(R.turuncu, sis); g.beginPath(); g.arc(p[1][0], p[1][1], Math.max(.8, 6 / o.z), 0, TAU); g.fill();
      } else if (o.tip === 'kapi') kapiCiz(o, sis);
      else if (o.tip === 'cisim') cisimCiz(o, sis);
      else if (o.tip === 'simge') {
        const c = kam(o.X, o.Y + .12 * sin(t * 1.3 + o.n), o.Z), q = izd(c), boy = Math.min(64, 1.05 * f / c[2]);
        if (boy < 7) continue;
        const renk = [R.murekkep, R.kirmizi, R.kursun, R.turuncu][o.n % 4];
        g.globalAlpha = Math.min(1, (boy - 7) / 8) * sis * (R.koyu ? .9 : .8); g.fillStyle = rgba(renk, 1);
        g.font = `${o.n % 3 ? 700 : 500} ${boy.toFixed(1)}px ${o.n % 3 ? 'Bricolage, "Arial Black", sans-serif' : 'Fraunces, Georgia, serif'}`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SIMGE[o.n % SIMGE.length], q[0], q[1]); g.globalAlpha = 1;
      } else if (o.tip === 'dron') dronCiz(o, sis);
    }
    g.restore();

    // Kapı geçişi: sayaç ve kısa parlama
    const kapiNo = Math.floor((kz - .4) / KAPI_ARA);
    if (kapiNo !== sonKapi) { if (sonKapi >= 0 && kapiNo > sonKapi) { gecilen++; flas = 1; } sonKapi = kapiNo; }
    if (flas > .01) { g.fillStyle = `rgba(255,255,255,${flas * .18})`; g.fillRect(0, 0, W, H); flas *= .86; }
    // Gözlük kenarı: köşeler hafif kararır
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .62);
    vg.addColorStop(0, 'rgba(8,12,28,0)'); vg.addColorStop(1, `rgba(8,12,28,${R.koyu ? .5 : .28})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    osd();
    kenarCoz();
  }

  function kapiCiz(o, sis) {
    const N = KAPI_N[o.n % KAPI_N.length], Z = o.Z, cx = yolX(Z), cy = yolY(Z), m = egim(Z), L = Math.hypot(m, 1), rx = 1 / L, rz = -m / L;
    const r = 1.25, adim = N || 40, don = N === 4 ? PI / 4 : N === 3 ? -PI / 2 : PI / 2;
    const P = []; for (let k = 0; k <= adim; k++) { const a = don + k / adim * TAU; P.push(kam(cx + rx * r * cos(a), cy + r * sin(a), Z + rz * r * cos(a))); }
    // ayaklar
    const ayak = (u) => { const pX = cx + rx * r * u, pZ = Z + rz * r * u, y1 = cy - r * (N === 3 ? .5 : .95); return parca(kam(pX, 0, pZ), kam(pX, y1, pZ)); };
    const merkez = kam(cx, cy, Z); if (merkez[2] < YAKIN) return;
    const kal = Math.min(16, Math.max(1, .15 * f / merkez[2])), renk = R.kapi[o.n % R.kapi.length];
    g.globalAlpha = sis; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const u of N === 3 ? [-.55, .55] : [-.75, .75]) { const p = ayak(u); if (!p) continue; g.strokeStyle = rgba(R.kursun, .75); g.lineWidth = Math.max(.6, kal * .35); g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke(); }
    const yol = () => { g.beginPath(); let acik = false; for (let i = 0; i < P.length - 1; i++) { const p = parca(P[i], P[i + 1]); if (!p) { acik = false; continue; } if (!acik) { g.moveTo(p[0][0], p[0][1]); acik = true; } g.lineTo(p[1][0], p[1][1]); } };
    if (R.koyu) { yol(); g.strokeStyle = rgba(renk, .25); g.lineWidth = kal * 2.4; g.stroke(); }
    yol(); g.strokeStyle = rgba(R.koyu ? hex('#0b1020') : hex('#1b2433'), .35); g.lineWidth = kal * 1.25; g.stroke();
    yol(); g.strokeStyle = rgba(renk, 1); g.lineWidth = kal; g.stroke();
    yol(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(.5, kal * .22); g.stroke();
    // iç açı etiketi
    const ust = kam(cx, cy + r + .42, Z), q = izd(ust), boy = Math.min(30, .5 * f / ust[2]);
    if (boy > 5) { g.font = `700 ${boy.toFixed(1)}px Bricolage, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = rgba(renk, 1); g.fillText(KAPI_YAZI[N], q[0], q[1]); }
    g.globalAlpha = 1;
  }

  function cisimCiz(o, sis) {
    const C = CISIM[o.n % CISIM.length], a = t * (.4 + .2 * tohum(o.n)) + o.n, b = t * .27 + o.n * .7, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), r = .95;
    const yY = o.Y + .15 * sin(t * .9 + o.n);
    const P = C.V.map(([x, y, z]) => { [x, z] = [x * ca + z * sa, -x * sa + z * ca]; [y, z] = [y * cb - z * sb, y * sb + z * cb]; return kam(o.X + x * r, yY + y * r, o.Z + z * r); });
    const merkez = kam(o.X, yY, o.Z);
    // zemindeki gölge
    const gz = kam(o.X, 0, o.Z); if (gz[2] > YAKIN) { const q = izd(gz), rr = .8 * f / gz[2]; g.fillStyle = `rgba(20,30,60,${.08 * sis})`; g.beginPath(); g.ellipse(q[0], q[1], rr, rr * .22, 0, 0, TAU); g.fill(); }
    const renk = [R.murekkep, R.kirmizi, R.murekkep, R.murekkep, R.kirmizi][o.n % 5];
    C.E.map(([i, j]) => ({ i, j, z: (P[i][2] + P[j][2]) / 2 })).sort((m, n) => n.z - m.z).forEach(({ i, j, z }) => {
      const p = parca(P[i], P[j]); if (!p) return;
      const on = Math.max(0, Math.min(1, (merkez[2] - z) / r * .5 + .5));
      g.globalAlpha = sis * (.3 + .7 * on); g.strokeStyle = rgba(renk, 1); g.lineWidth = Math.max(.6, (.05 + .03 * on) * f / z);
      g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.stroke();
    });
    g.globalAlpha = 1;
  }

  function dronCiz(o, sis) {
    const c = kam(o.X, o.Y, o.Z); if (c[2] < .8) return;
    const q = izd(c), olcek = .42 * f / c[2];
    const rel = Math.atan(egim(o.Z + 1)) - Math.atan2(kn, kc);
    g.globalAlpha = sis;
    window.Filo.ciz(g, 'yarisci', { x: q[0], y: q[1], olcek, yaw: PI - rel, pitch: .22, roll: -kivrim(o.Z + 2) * 10, t: t * 1.3 + o.faz * 3,
      kamPitch: Math.max(-.2, Math.min(.3, -c[1] / c[2])), isik: [-.3, .9, .4], ton: R.koyu ? [.55, .6, .8] : [1, 1, 1], gece: R.koyu ? .8 : 0, logo: null });
    g.globalAlpha = 1;
  }

  /* ---------- Gözlük ekranı (OSD): Betaflight benzeri, sade ---------- */
  function osd() {
    const boy = Math.max(10, Math.min(13, W / 38)), p = Math.max(26, Math.max(W, H) * .1);
    g.font = `700 ${boy}px ui-monospace, "Cascadia Mono", Consolas, monospace`; g.textBaseline = 'alphabetic';
    const yaz = (s2, x, y, hiza) => { g.textAlign = hiza; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(s2, x + 1, y + 1); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillText(s2, x, y); };
    const sn = Math.floor(t), pil = Math.max(3.5, 4.2 - (t % 240) / 240 * .6);
    yaz(`${(pil * 4).toFixed(1)}V`, p, p + boy, 'left');
    yaz(`${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`, W - p, p + boy, 'right');
    yaz(`KAPI ${gecilen}`, p, H - p, 'left');
    yaz(`${Math.round(HIZ * 3.6 * 2.2 + 4 * sin(t * .8))} km/sa`, W - p, H - p, 'right');
    const sonraki = KAPI_N[(sonKapi + 1) % KAPI_N.length];
    yaz(`sonraki: ${KAPI_AD[sonraki]}`, W / 2, H - p, 'center');
    // nişangâh ve yapay ufuk
    const cx = W / 2, cy = H * .44, u = Math.min(W, H) * .06;
    g.save(); g.translate(cx, cy); g.rotate(kRoll); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-u * 2.6, 0); g.lineTo(-u * 1.4, 0); g.moveTo(u * 1.4, 0); g.lineTo(u * 2.6, 0); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - u * .5, cy); g.lineTo(cx - u * .15, cy); g.moveTo(cx + u * .15, cy); g.lineTo(cx + u * .5, cy); g.moveTo(cx, cy - u * .35); g.lineTo(cx, cy - u * .12); g.stroke();
  }

  /* ---------- Kenarlar defterin karelerinde çözülür (isim üstündeki manzarayla aynı yöntem) ---------- */
  function kenarCoz() {
    const kr = tv.getBoundingClientRect(), K = 24, ox = ((kr.left + scrollX) % K + K) % K, oy = ((kr.top + scrollY) % K + K) % K;
    const i0 = Math.round((kr.left + scrollX - ox) / K), j0 = Math.round((kr.top + scrollY - oy) / K);
    const hucre = [];
    for (let j = 0, y = -oy; y < H; j++, y += K) for (let i = 0, x = -ox; x < W; i++, x += K) {
      const cx = x + K / 2, cy = y + K / 2, e = Math.max(0, Math.min(1, Math.min(cx, W - cx) / (W * .1), Math.min(cy, H - cy) / (H * .1)));
      if (e >= 1) continue;
      const gi = i0 + i, gj = j0 + j, gur = Math.abs((Math.sin(gi * 127.1 + gj * 311.7) * 43758.5453) % 1), k = 1 - e;
      hucre.push({ x, y, e, gi, gj, sil: (e < .1 || gur < k * k * 1.15) ? 1 : Math.min(.92, Math.pow(k, 1.3) * .85) });
    }
    g.globalCompositeOperation = 'destination-out';
    hucre.forEach((c) => { if (c.sil > .02) { g.fillStyle = `rgba(0,0,0,${c.sil})`; g.fillRect(c.x, c.y, K, K); } });
    g.globalCompositeOperation = 'source-over';
    hucre.forEach((c) => {
      if (c.sil >= 1) return;
      g.globalAlpha = (1 - c.e) * .9; g.lineWidth = 1;
      g.strokeStyle = rgba(c.gi % 5 === 0 ? R.kalin : R.kare, 1); g.beginPath(); g.moveTo(c.x + .5, c.y); g.lineTo(c.x + .5, c.y + K); g.stroke();
      g.strokeStyle = rgba(c.gj % 5 === 0 ? R.kalin : R.kare, 1); g.beginPath(); g.moveTo(c.x, c.y + .5); g.lineTo(c.x + K, c.y + .5); g.stroke();
    });
    g.globalAlpha = 1;
  }

  /* ---------- Döngü ---------- */
  let ara = 0;
  function dongu(zm) {
    const dt = Math.min(.05, (zm - (son || zm)) / 1000); son = zm;
    if (gorunur && !document.hidden && !az.matches) {
      t += dt; s += dt * HIZ; ara += dt;
      if (ara >= 1 / 31) { ara = 0; kare(); }
    }
    requestAnimationFrame(dongu);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { gorunur = e[0].isIntersecting; }).observe(tv);
  new ResizeObserver(() => { kur(); kare(); }).observe(tv);
  // tema değişince renkleri yeniden oku
  new MutationObserver(() => { renkler(); kare(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { renkler(); kare(); });
  t = 3; s = 18; kur(); kare();
  // yazı tipleri gelince bir kez daha çiz (hareket kapalıysa tek kare kalır)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kare());
  requestAnimationFrame(dongu);
})();
