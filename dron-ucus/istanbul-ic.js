/* =====================================================================
   Maket İstanbul: içine girilebilen yapılar
   - Sultanahmet, Ayasofya ve Süleymaniye: yan kapılardan (Ayasofya'da
     son cemaat yerinden) içeri uçulur. İçeride halı, çini, kalem işi,
     pencere sıraları, kubbe kasnağı, fil ayakları, mahfiller, mihrap,
     minber ve alçak asılı avizeler var. Kubbenin içine kadar çıkılabilir.
   - Yerebatan Sarnıcı: sokaktaki ağızdan yerin altına inilir; 336 sütun,
     su, sazan balıkları, ahşap yürüme yolu ve iki Medusa başı.
   Çizim yerel metrelerle yapılır, simge yapının ölçeği ve açısıyla dünyaya
   taşınır. Çarpışma kutuları yalnız dron yakındayken listeye eklenir.
   ===================================================================== */
(function () {
  'use strict';
  const IC = {}, PI = Math.PI;
  let I = null, Y = null, KUT = null;
  const BINALAR = [];
  const KAPI_A = [], KAPI_B = [];   // dış duvarda delinen kapılar (dünya: merkez + açı, yarı boyutlar)
  let S = null;                     // sarnıç
  const tam = () => I.KADEME !== 'hafif';

  /* ---------------- doku yardımcıları ---------------- */
  let tohum = 11;
  const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  function tuval(w, h, ciz, tekrar = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    ciz(c.getContext('2d'), w, h);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 4;
    if (tekrar) d.wrapS = d.wrapT = THREE.RepeatWrapping;
    return d;
  }
  const basic = (o) => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, o));
  // Arapça yazılar için sistem yazı tipleri: Windows (Sakkal Majalla, Traditional Arabic), Android (Noto Naskh), Apple (Geeza Pro)
  const ARAP_YAZI = '"Sakkal Majalla", "Traditional Arabic", "Arabic Typesetting", Amiri, "Noto Naskh Arabic", "Geeza Pro", "Al Nile", "Times New Roman", serif';
  // hat levhalarının yazısı: isim ve altındaki dua (gerçek levhalardaki gibi)
  const LEVHA_YAZI = [['الله', 'جل جلاله'], ['محمد', 'صلى الله عليه وسلم'], ['أبو بكر', 'رضي الله عنه'], ['عمر', 'رضي الله عنه'],
    ['عثمان', 'رضي الله عنه'], ['علي', 'رضي الله عنه'], ['حسن', 'رضي الله عنه'], ['حسين', 'رضي الله عنه']];
  const LEVHA_M = [];
  function levhaMalz(i) {
    if (LEVHA_M[i]) return LEVHA_M[i];
    const [ad, dua] = LEVHA_YAZI[i];
    const d = tuval(256, 256, (gc) => {
      gc.fillStyle = '#c9a548'; gc.beginPath(); gc.arc(128, 128, 127, 0, PI * 2); gc.fill();
      gc.fillStyle = '#1f4d32'; gc.beginPath(); gc.arc(128, 128, 112, 0, PI * 2); gc.fill();
      gc.strokeStyle = '#e1c36a'; gc.lineWidth = 3; gc.beginPath(); gc.arc(128, 128, 104, 0, PI * 2); gc.stroke();
      gc.fillStyle = '#e1c36a';
      for (let k = 0; k < 24; k++) { const a = k / 24 * PI * 2; gc.beginPath(); gc.arc(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118, 3, 0, PI * 2); gc.fill(); }
      gc.textAlign = 'center'; gc.textBaseline = 'middle'; if ('direction' in gc) gc.direction = 'rtl';
      gc.font = '700 ' + (ad.length > 4 ? 64 : 84) + 'px ' + ARAP_YAZI; gc.fillText(ad, 128, 112, 168);
      gc.font = '600 24px ' + ARAP_YAZI; gc.fillText(dua, 128, 182, 140);
    }, false);
    return (LEVHA_M[i] = basic({ map: d, transparent: true, alphaTest: 0.4 }));
  }

  // İznik çinisi: beyaz zemin, kobalt mavisi ve firuze rozet, ortada mercan kırmızısı
  function cini(g, x, y, s, alt) {
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
    g.fillStyle = '#f3f4ef'; g.fillRect(x, y, s, s);
    const cx = x + s / 2, cy = y + s / 2;
    g.fillStyle = alt ? '#2f9a96' : '#1f56a8';
    for (let k = 0; k < 8; k++) { g.save(); g.translate(cx, cy); g.rotate(k * PI / 4); g.beginPath(); g.ellipse(0, -s * 0.2, s * 0.07, s * 0.17, 0, 0, PI * 2); g.fill(); g.restore(); }
    g.fillStyle = '#c23b2e'; g.beginPath(); g.arc(cx, cy, s * 0.08, 0, PI * 2); g.fill();
    g.fillStyle = alt ? '#1f56a8' : '#2f9a96';
    for (const [a, b] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) { g.beginPath(); g.arc(a, b, s * 0.17, 0, PI * 2); g.fill(); }
    g.fillStyle = '#c23b2e';
    for (const [a, b] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) { g.beginPath(); g.arc(a, b, s * 0.05, 0, PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(30,60,110,.35)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    g.restore();
  }
  // kalem işi kuşak: halkalar, rumi yapraklar, altın çizgiler
  function kalem(g, x, y, w, h, zemin, r1, r2) {
    g.fillStyle = zemin; g.fillRect(x, y, w, h);
    const s = h;
    for (let i = 0; i * s < w + s; i++) {
      const cx = x + i * s + s / 2, cy = y + h / 2;
      g.strokeStyle = r1; g.lineWidth = Math.max(1, h * 0.07);
      g.beginPath(); g.arc(cx, cy, s * 0.3, 0, PI * 2); g.stroke();
      g.fillStyle = r2; g.beginPath(); g.arc(cx, cy, s * 0.12, 0, PI * 2); g.fill();
      g.fillStyle = r1;
      for (let k = 0; k < 4; k++) { g.save(); g.translate(cx + s / 2, cy); g.rotate(k * PI / 2 + PI / 4); g.beginPath(); g.ellipse(0, -s * 0.16, s * 0.05, s * 0.12, 0, 0, PI * 2); g.fill(); g.restore(); }
    }
    g.fillStyle = '#c9a548'; g.fillRect(x, y, w, Math.max(1, h * 0.08)); g.fillRect(x, y + h - Math.max(1, h * 0.08), w, Math.max(1, h * 0.08));
  }
  // pencere: taş çerçeve, aydınlık cam, kafes; renkli: vitray benekleri
  function pencere(g, x, y, w, h, kemerli, renkli) {
    const yol = () => {
      g.beginPath();
      if (kemerli) { const r = w / 2; g.moveTo(x, y + h); g.lineTo(x, y + r); g.quadraticCurveTo(x, y + r * 0.2, x + w / 2, y); g.quadraticCurveTo(x + w, y + r * 0.2, x + w, y + r); g.lineTo(x + w, y + h); }
      else g.rect(x, y, w, h);
      g.closePath();
    };
    g.save();
    g.lineWidth = Math.max(2, w * 0.2); g.strokeStyle = '#f4efe5'; yol(); g.stroke();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#d6ebf2');
    g.fillStyle = gr; yol(); g.fill();
    yol(); g.clip();
    if (renkli) {
      const R = ['#d23c3c', '#2e7bd6', '#e8c13a', '#3aa35a', '#fff6d0', '#8f4bc4'];
      const a = Math.max(3, w * 0.16);
      for (let j = y; j < y + h; j += a) for (let i = x; i < x + w; i += a) { g.fillStyle = R[(rnd() * R.length) | 0]; g.beginPath(); g.arc(i + a / 2, j + a / 2, a * 0.34, 0, PI * 2); g.fill(); }
    }
    g.strokeStyle = 'rgba(80,70,50,.55)'; g.lineWidth = Math.max(1, w * 0.03);
    for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + h); g.stroke(); }
    for (let j = y + h / 4; j < y + h; j += h / 4) { g.beginPath(); g.moveTo(x, j); g.lineTo(x + w, j); g.stroke(); }
    g.restore();
  }
  // damarlı mermer levha (kitap açılımı gibi aynalı)
  function mermer(g, x, y, w, h, renk) {
    g.fillStyle = renk; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let yan = 0; yan < 2; yan++) {
      g.save(); if (yan) { g.translate(x * 2 + w, 0); g.scale(-1, 1); }
      for (let k = 0; k < 7; k++) {
        g.strokeStyle = `rgba(${60 + rnd() * 40},${70 + rnd() * 40},${60 + rnd() * 30},${0.18 + rnd() * 0.2})`; g.lineWidth = 0.6 + rnd() * 1.6;
        g.beginPath(); let px = x + w / 2, py = y + rnd() * h; g.moveTo(px, py);
        for (let s = 0; s < 4; s++) { const nx = px - w * 0.15 * rnd(), ny = py + (rnd() - 0.5) * h * 0.3; g.quadraticCurveTo(px - w * 0.08, py + (rnd() - 0.5) * h * 0.2, nx, ny); px = nx; py = ny; }
        g.stroke();
      }
      g.restore();
    }
    g.restore();
    g.strokeStyle = 'rgba(60,50,40,.35)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  }

  // duvar dokusu: bir pencere aralığı (B m) genişliğinde, duvarın tüm yüksekliği (H m)
  function duvarDoku(stil, H, B) {
    const cw = tam() ? 256 : 128, ch = Math.min(tam() ? 1024 : 512, Math.round(cw * H / B));
    return tuval(cw, ch, (g) => {
      const X = (m) => m / B * cw, Yp = (m) => (1 - m / H) * ch, Hp = (m) => m / H * ch;
      if (stil === 'ayasofya') {
        g.fillStyle = '#c4a356'; g.fillRect(0, 0, cw, ch);   // altın mozaik
        for (let i = 0; i < cw * ch / 30; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,236,160,${0.3 * rnd()})` : `rgba(110,80,25,${0.25 * rnd()})`; g.fillRect(rnd() * cw, rnd() * ch, 2, 2); }
        mermer(g, X(0.15), Yp(11), X(B / 2 - 0.3), Hp(10.4), '#cfcbc0'); mermer(g, X(B / 2 + 0.15), Yp(11), X(B / 2 - 0.3), Hp(10.4), '#cfcbc0');
        g.fillStyle = '#3c5a49'; g.fillRect(0, Yp(11.7), cw, Hp(0.7));
        g.fillStyle = '#7d1f24'; g.fillRect(0, Yp(0.6), cw, Hp(0.6));
        pencere(g, X(B * 0.32), Yp(9.5), X(B * 0.36), Hp(5.5), true, false);
        pencere(g, X(B * 0.12), Yp(H - 1.5), X(B * 0.3), Hp(H - 1.5 - 13.5), true, false);
        pencere(g, X(B * 0.58), Yp(H - 1.5), X(B * 0.3), Hp(H - 1.5 - 13.5), true, false);
        return;
      }
      if (stil === 'pembe') {   // Ortaköy: kırmızı ve beyaz damarlı pembe taş taklidi sıva; bölme başına iki sıra büyük yuvarlak kemerli pencere (TDV)
        g.fillStyle = '#e6c3b8'; g.fillRect(0, 0, cw, ch);
        for (let k = 0; k < cw * ch / 900; k++) {
          const beyaz = rnd() < 0.45; g.strokeStyle = beyaz ? `rgba(255,248,240,${0.35 + rnd() * 0.3})` : `rgba(160,52,52,${0.18 + rnd() * 0.22})`; g.lineWidth = 0.5 + rnd() * 1.4;
          let px = rnd() * cw, py = rnd() * ch; g.beginPath(); g.moveTo(px, py);
          for (let q = 0; q < 3; q++) { const nx = px + (rnd() - 0.3) * cw * 0.25, ny = py + (rnd() - 0.5) * cw * 0.2; g.quadraticCurveTo((px + nx) / 2 + (rnd() - 0.5) * 10, (py + ny) / 2, nx, ny); px = nx; py = ny; }
          g.stroke();
        }
        g.fillStyle = '#f4ede2';
        g.fillRect(0, 0, X(0.35), ch); g.fillRect(cw - X(0.35), 0, X(0.35), ch);   // bölmeler arası beyaz pilastr
        g.fillRect(0, Yp(H * 0.47), cw, Hp(0.5)); g.fillRect(0, Yp(H - 0.2), cw, Hp(0.8)); g.fillRect(0, Yp(1.1), cw, Hp(1.1));   // kat silmesi, saçak, süpürgelik
        g.fillStyle = '#c9a548'; g.fillRect(0, Yp(H * 0.47 + 0.55), cw, Hp(0.08)); g.fillRect(0, Yp(H - 1.05), cw, Hp(0.08));
        pencere(g, X(B * 0.26), Yp(H * 0.44), X(B * 0.48), Hp(H * 0.44 - 1.8), true, false);
        pencere(g, X(B * 0.27), Yp(H - 1.4), X(B * 0.46), Hp(H - 1.4 - H * 0.53), true, false);
        return;
      }
      if (stil === 'irini') {   // Aya İrini: badanasız, sade sıva; altta taş kaide, ince tuğla izleri, sıra sıra yuvarlak kemerli pencere
        g.fillStyle = '#dccbb0'; g.fillRect(0, 0, cw, ch);
        for (let i = 0; i < cw * ch / 40; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,246,228,${0.25 * rnd()})` : `rgba(120,84,52,${0.16 * rnd()})`; g.fillRect(rnd() * cw, rnd() * ch, 2 + rnd() * 3, 2); }
        g.strokeStyle = 'rgba(150,80,52,.13)'; g.lineWidth = 1;
        for (let m = 0.35; m < H; m += 0.35) { g.beginPath(); g.moveTo(0, Yp(m)); g.lineTo(cw, Yp(m)); g.stroke(); }   // sıvanın altından seçilen tuğla sıraları
        g.fillStyle = '#b8a88c'; g.fillRect(0, Yp(1.2), cw, Hp(1.2)); g.fillStyle = 'rgba(70,55,40,.35)'; g.fillRect(0, Yp(1.25), cw, Hp(0.08));
        g.fillStyle = '#c9b796'; g.fillRect(0, 0, X(0.3), ch); g.fillRect(cw - X(0.3), 0, X(0.3), ch);   // bölmeler arası düz pilastr
        const sira = H >= 20 ? [[3, 7], [11.4, 15.8], [17.6, 20.6]] : [[H * 0.2, H * 0.45], [H * 0.58, H * 0.84]];
        for (const [y0, y1] of sira) {
          const w = y1 - y0 > 3.5 ? 0.34 : 0.28;
          g.fillStyle = 'rgba(120,90,60,.25)'; g.fillRect(X(B * (0.5 - w / 2) - 0.25), Yp(y1 + 0.3), X(B * w + 0.5), Hp(y1 - y0 + 0.3));
          pencere(g, X(B * (0.5 - w / 2)), Yp(y1), X(B * w), Hp(y1 - y0), true, false);
        }
        if (H >= 20) { g.fillStyle = '#a89878'; g.fillRect(0, Yp(9.6), cw, Hp(0.6)); }   // galeri katı silmesi
        g.fillStyle = '#a89878'; g.fillRect(0, Yp(H - 0.1), cw, Hp(0.6));
        return;
      }
      if (stil === 'saray') {   // pembe-krem mermer, altın yaldızlı pilastrlar, perdeli yüksek pencereler
        g.fillStyle = '#f0e2d2'; g.fillRect(0, 0, cw, ch);
        mermer(g, X(0.2), Yp(H * 0.42), X(B - 0.4), Hp(H * 0.42 - 1.2), '#ead3c4');
        g.fillStyle = '#c9a548';
        for (const xm of [0.15, B - 0.45]) { g.fillRect(X(xm), 0, X(0.3), ch); }
        g.fillRect(0, Yp(H * 0.45), cw, Hp(0.35)); g.fillRect(0, Yp(H - 0.6), cw, Hp(0.6)); g.fillRect(0, Yp(1.2), cw, Hp(0.25));
        g.fillStyle = '#b88f6a'; g.fillRect(0, Yp(1), cw, Hp(1));
        pencere(g, X(B * 0.3), Yp(H * 0.4), X(B * 0.4), Hp(H * 0.4 - 2.2), true, false);
        pencere(g, X(B * 0.33), Yp(H * 0.85), X(B * 0.34), Hp(H * 0.85 - H * 0.52), true, false);
        g.fillStyle = '#9b1c25';   // perdeler
        for (const [x0, sg] of [[X(B * 0.24), 1], [X(B * 0.76), -1]]) { g.beginPath(); g.moveTo(x0, Yp(H * 0.42)); g.quadraticCurveTo(x0 + sg * X(B * 0.1), Yp(H * 0.25), x0 + sg * X(B * 0.03), Yp(2)); g.lineTo(x0 - sg * X(B * 0.03), Yp(2)); g.closePath(); g.fill(); }
        g.fillStyle = '#c9a548'; g.fillRect(X(B * 0.2), Yp(H * 0.43), X(B * 0.6), Hp(0.4));
        return;
      }
      g.fillStyle = '#ece5d5'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(120,100,70,.16)'; g.lineWidth = 1;
      for (let m = 0.6; m < H; m += 0.6) { g.beginPath(); g.moveTo(0, Yp(m)); g.lineTo(cw, Yp(m)); g.stroke(); }
      for (let m = 0; m < H; m += 1.2) for (let k = 0; k < B; k += 1.6) { const x = X(k + ((m / 1.2) % 2) * 0.8); g.beginPath(); g.moveTo(x, Yp(m)); g.lineTo(x, Yp(m + 0.6)); g.stroke(); }
      mermer(g, 0, Yp(1.4), cw, Hp(1.4), '#ddd7ca');
      const ciniUst = stil === 'cini' ? 11 : stil === 'kible' ? 7.5 : 0;
      if (ciniUst) {
        const s = cw / 8;
        for (let y = Yp(ciniUst), j = 0; y < Yp(1.4) - 1; y += s, j++) for (let x = 0, i = 0; x < cw; x += s, i++) cini(g, x, y, s, (i + j) % 2);
        g.fillStyle = '#1d3f7a'; g.fillRect(0, Yp(ciniUst + 0.9), cw, Hp(0.9));   // lacivert kuşak (beyaz rumi kıvrımlar)
        g.strokeStyle = '#eef2f6'; g.lineWidth = Math.max(1, Hp(0.08));
        for (let x = 0; x < cw; x += X(0.9)) { g.beginPath(); g.arc(x + X(0.45), Yp(ciniUst + 0.45), Hp(0.25), PI, PI * 2.6); g.stroke(); }
      }
      kalem(g, 0, Yp(H * 0.48 + 0.6), cw, Hp(0.6), '#efe4cc', '#a33a2c', '#1f4f8f');
      kalem(g, 0, Yp(H - 0.3), cw, Hp(0.9), '#efe4cc', '#1f4f8f', '#a33a2c');
      pencere(g, X(B * 0.34), Yp(6.2), X(B * 0.32), Hp(3.6), false, false);
      if (ciniUst && ciniUst > 7) { g.fillStyle = '#1f56a8'; g.beginPath(); g.arc(X(B / 2), Yp(7.6), X(B * 0.17), PI, 0); g.fill(); }
      pencere(g, X(B * 0.13), Yp(H * 0.78), X(B * 0.26), Hp(H * 0.2), true, true);
      pencere(g, X(B * 0.61), Yp(H * 0.78), X(B * 0.26), Hp(H * 0.2), true, true);
      // yuvarlak üst pencere (gül pencere)
      const r = X(B * 0.11), cx = X(B / 2), cy = Yp(H * 0.88);
      g.fillStyle = '#f4efe5'; g.beginPath(); g.arc(cx, cy, r * 1.35, 0, PI * 2); g.fill();
      const R = ['#d23c3c', '#2e7bd6', '#e8c13a', '#3aa35a'];
      for (let k = 0; k < 8; k++) { g.fillStyle = R[k % 4]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, k * PI / 4, (k + 1) * PI / 4); g.fill(); }
      g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(cx, cy, r * 0.35, 0, PI * 2); g.fill();
    });
  }
  // halı: saf saf secde yerleri (kemerler kıbleye, yani dokunun üstüne bakar); 4 m × 4,8 m
  function haliDoku(r1, r2, r3) {
    const n = tam() ? 256 : 128;
    return tuval(n, n, (g) => {
      g.fillStyle = r1; g.fillRect(0, 0, n, n);
      const s = n / 4;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * s, y = j * s;
        g.beginPath(); g.moveTo(x + s * 0.1, y + s * 0.95); g.lineTo(x + s * 0.1, y + s * 0.38);
        g.quadraticCurveTo(x + s * 0.1, y + s * 0.12, x + s / 2, y + s * 0.06); g.quadraticCurveTo(x + s * 0.9, y + s * 0.12, x + s * 0.9, y + s * 0.38);
        g.lineTo(x + s * 0.9, y + s * 0.95); g.closePath();
        g.fillStyle = r2; g.fill(); g.strokeStyle = r3; g.lineWidth = Math.max(1, s * 0.04); g.stroke();
        g.fillStyle = r3; g.beginPath(); g.arc(x + s / 2, y + s * 0.4, s * 0.06, 0, PI * 2); g.fill();
        g.fillRect(x + s * 0.3, y + s * 0.7, s * 0.4, s * 0.03);
      }
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let j = 1; j <= 4; j++) g.fillRect(0, j * s - 2, n, 2);
    });
  }
  // taş döşeme: düzensiz boyda kireçtaşı ve mermer levhalar (8 m × 8 m)
  function tasZemin() {
    const n = tam() ? 256 : 128;
    return tuval(n, n, (g) => {
      g.fillStyle = '#9d9280'; g.fillRect(0, 0, n, n);
      const s = n / 8;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const t = 214 - rnd() * 34 | 0; g.fillStyle = `rgb(${t},${t - 8},${t - 22})`; g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(90,80,60,${0.12 * rnd()})`; g.fillRect(i * s + rnd() * s, j * s + rnd() * s, 3, 2); }
      }
    });
  }
  // apsisin yarım kubbesi: altın zemin üstünde siyah çizgili büyük haç (8. yüzyıl, ikonakırıcılık dönemi; figür yok)
  function apsisDoku() {
    const w = tam() ? 512 : 256, h = w / 2;
    return tuval(w, h, (g) => {
      g.fillStyle = '#c9a659'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < w * h / 20; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,236,160,${0.3 * rnd()})` : `rgba(110,80,25,${0.25 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      const cx = w / 2, u = h / 20;
      g.lineWidth = Math.max(2, u * 0.45); g.strokeStyle = '#1b1712'; g.lineJoin = 'round';
      // uçları genişleyen haç ve üç basamaklı kaide
      g.beginPath();
      g.moveTo(cx - u * 0.6, u * 2.2); g.lineTo(cx - u * 1.1, u * 1.2); g.lineTo(cx + u * 1.1, u * 1.2); g.lineTo(cx + u * 0.6, u * 2.2);   // üst kol
      g.lineTo(cx + u * 0.6, u * 5.4); g.lineTo(cx + u * 3.6, u * 4.9); g.lineTo(cx + u * 3.6, u * 7.1); g.lineTo(cx + u * 0.6, u * 6.6);   // sağ kol
      g.lineTo(cx + u * 0.6, u * 13); g.lineTo(cx + u * 1.3, u * 14.2); g.lineTo(cx - u * 1.3, u * 14.2); g.lineTo(cx - u * 0.6, u * 13);   // gövde
      g.lineTo(cx - u * 0.6, u * 6.6); g.lineTo(cx - u * 3.6, u * 7.1); g.lineTo(cx - u * 3.6, u * 4.9); g.lineTo(cx - u * 0.6, u * 5.4); g.closePath();
      g.fillStyle = 'rgba(40,30,20,.12)'; g.fill(); g.stroke();
      for (let k = 0; k < 3; k++) { const yw = u * (1.6 + k * 1.1), y = u * (14.2 + k * 1.2); g.strokeRect(cx - yw, y, yw * 2, u * 1.2); }
      g.fillStyle = '#7d1f24'; g.fillRect(0, h - u * 0.7, w, u * 0.7);   // eteğinde kırmızı kuşak
    }, false);
  }
  function haliSaray() {
    const n = tam() ? 512 : 256;
    return tuval(n, n, (g) => {
      g.fillStyle = '#8e1c24'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < n * 3; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '220,170,90' : '40,30,70'},${0.15 + rnd() * 0.2})`; g.fillRect(rnd() * n, rnd() * n, 3, 3); }
      const b = n * 0.08;
      g.fillStyle = '#1e2a55'; g.fillRect(0, 0, n, b); g.fillRect(0, n - b, n, b); g.fillRect(0, 0, b, n); g.fillRect(n - b, 0, b, n);
      g.strokeStyle = '#d9b45a'; g.lineWidth = n * 0.008; g.strokeRect(b * 0.5, b * 0.5, n - b, n - b); g.strokeRect(b, b, n - 2 * b, n - 2 * b);
      for (let k = 0; k < 40; k++) { const t = k / 40; for (const [x, y] of [[t * n, b / 2], [t * n, n - b / 2], [b / 2, t * n], [n - b / 2, t * n]]) { g.fillStyle = k % 2 ? '#d9b45a' : '#b8323a'; g.beginPath(); g.arc(x, y, b * 0.18, 0, PI * 2); g.fill(); } }
      const c = n / 2;
      g.fillStyle = '#1e2a55'; g.beginPath(); g.ellipse(c, c, n * 0.2, n * 0.27, 0, 0, PI * 2); g.fill();
      g.strokeStyle = '#d9b45a'; g.lineWidth = n * 0.01; g.stroke();
      g.fillStyle = '#d9b45a'; for (let k = 0; k < 12; k++) { g.save(); g.translate(c, c); g.rotate(k * PI / 6); g.beginPath(); g.ellipse(0, -n * 0.1, n * 0.025, n * 0.07, 0, 0, PI * 2); g.fill(); g.restore(); }
      g.fillStyle = '#b8323a'; g.beginPath(); g.arc(c, c, n * 0.05, 0, PI * 2); g.fill();
      for (const [x, y] of [[b * 2.2, b * 2.2], [n - b * 2.2, b * 2.2], [b * 2.2, n - b * 2.2], [n - b * 2.2, n - b * 2.2]]) { g.fillStyle = '#1e2a55'; g.beginPath(); g.arc(x, y, n * 0.07, 0, PI * 2); g.fill(); g.strokeStyle = '#d9b45a'; g.stroke(); }
    }, false);
  }
  // tavan: kalem işi kafes; kubbe deliği saydam (alphaTest)
  function tavanDoku(oda, stil) {
    const n = tam() ? 512 : 256, W = oda.x1 - oda.x0, D = oda.z1 - oda.z0;
    return tuval(n, n, (g) => {
      const aya = stil === 'ayasofya', saray = stil === 'saray';
      if (stil === 'irini') {   // tonozların düz sıvası: kenar kuşağı ve kubbe ağzının taş halkası
        g.fillStyle = '#d9c8ab'; g.fillRect(0, 0, n, n);
        for (let i = 0; i < n * n / 60; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,246,228,${0.25 * rnd()})` : `rgba(120,84,52,${0.15 * rnd()})`; g.fillRect(rnd() * n, rnd() * n, 3, 2); }
        const gr = g.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,.3)');
        g.fillStyle = gr; g.fillRect(0, 0, n, n);
        g.fillStyle = '#a89878'; const kb = n * 0.015; g.fillRect(0, 0, n, kb); g.fillRect(0, n - kb, n, kb); g.fillRect(0, 0, kb, n); g.fillRect(n - kb, 0, kb, n);
        if (oda.R) {
          const cx = ((oda.merkezX || 0) - oda.x0) / W * n, cy = (1 - ((oda.merkezZ || 0) - oda.z0) / D) * n, rx = oda.R / W * n, ry = oda.R / D * n;
          g.strokeStyle = '#a89878'; g.lineWidth = n * 0.02; g.beginPath(); g.ellipse(cx, cy, rx * 1.04, ry * 1.04, 0, 0, PI * 2); g.stroke();
          g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(cx, cy, rx * 0.995, ry * 0.995, 0, 0, PI * 2); g.fill();
          g.globalCompositeOperation = 'source-over';
        }
        return;
      }
      g.fillStyle = aya ? '#c4a356' : saray ? '#f1e6d4' : '#efe6d2'; g.fillRect(0, 0, n, n);
      if (aya) for (let i = 0; i < n * n / 25; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,236,160,${0.3 * rnd()})` : `rgba(110,80,25,${0.25 * rnd()})`; g.fillRect(rnd() * n, rnd() * n, 2, 2); }
      const k = n / 12;
      g.strokeStyle = aya ? 'rgba(120,60,30,.55)' : saray ? 'rgba(201,165,72,.9)' : 'rgba(31,79,143,.55)'; g.lineWidth = Math.max(1, n / 256);
      for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k, n); g.stroke(); g.beginPath(); g.moveTo(0, i * k); g.lineTo(n, i * k); g.stroke(); }
      for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
        const cx = (i + 0.5) * k, cy = (j + 0.5) * k;
        g.fillStyle = aya ? '#7a2a22' : saray ? ((i + j) % 2 ? '#c9a548' : '#b7c9d6') : ((i + j) % 2 ? '#a33a2c' : '#1f4f8f');
        g.beginPath(); for (let t = 0; t < 16; t++) { const r = t % 2 ? k * 0.14 : k * 0.3, a = t * PI / 8; g[t ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill();
      }
      // köşelere doğru gölge (pandantif derinliği)
      const gr = g.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,25,10,.35)');
      g.fillStyle = gr; g.fillRect(0, 0, n, n);
      g.fillStyle = aya ? '#7d1f24' : '#1f4f8f'; const kb = n * 0.012; g.fillRect(0, 0, n, kb); g.fillRect(0, n - kb, n, kb); g.fillRect(0, 0, kb, n); g.fillRect(n - kb, 0, kb, n);
      if (oda.R) {
        const cx = ((oda.merkezX || 0) - oda.x0) / W * n, cy = (1 - ((oda.merkezZ || 0) - oda.z0) / D) * n, rx = oda.R / W * n, ry = oda.R / D * n;
        g.strokeStyle = '#c9a548'; g.lineWidth = n * 0.025; g.beginPath(); g.ellipse(cx, cy, rx * 1.04, ry * 1.04, 0, 0, PI * 2); g.stroke();
        g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(cx, cy, rx * 0.995, ry * 0.995, 0, 0, PI * 2); g.fill();
        g.globalCompositeOperation = 'source-over';
      }
    }, false);
  }
  // kasnak: bir pencere aralığı; alt kısım (pandantif) düz bezemeli
  function kasnakDoku(t, pandantif) {
    const cw = tam() ? 128 : 64, ch = cw * 2;
    return tuval(cw, ch, (g) => {
      g.fillStyle = t.zemin; g.fillRect(0, 0, cw, ch);
      const ust = ch * (1 - pandantif);   // pencere bandı yüksekliği (px)
      if (t.sade) {   // süssüz kasnak: sıva, kemerli pencere, altta taş silme
        for (let i = 0; i < cw * ch / 40; i++) { g.fillStyle = `rgba(120,84,52,${0.14 * rnd()})`; g.fillRect(rnd() * cw, rnd() * ch, 2, 2); }
        pencere(g, cw * 0.24, ust * 0.14, cw * 0.52, ust * 0.76, true, false);
        g.fillStyle = t.koyu; g.fillRect(0, ch - ch * 0.05, cw, ch * 0.05);
        return;
      }
      if (pandantif > 0) { kalem(g, 0, ust, cw, ch * 0.05, t.zemin, t.rib, t.merkez); g.fillStyle = t.koyu; g.fillRect(0, ch - ch * 0.04, cw, ch * 0.04); }
      if (t.sagir) { g.strokeStyle = t.altin; g.lineWidth = cw * 0.03; g.strokeRect(cw * 0.2, ust * 0.16, cw * 0.6, ust * 0.68); g.strokeStyle = t.rib; g.lineWidth = cw * 0.012; g.strokeRect(cw * 0.27, ust * 0.23, cw * 0.46, ust * 0.54); }   // sağır (penceresiz) kasnak: çerçeveli pano
      else pencere(g, cw * 0.22, ust * 0.12, cw * 0.56, ust * 0.8, true, false);
      g.fillStyle = t.rib; g.fillRect(0, 0, cw * 0.06, ust); g.fillRect(cw * 0.94, 0, cw * 0.06, ust);
    });
  }
  // kubbe içi: bir dilim; tepede madalyon, kaburgalar, eteğinde kuşak
  function kubbeDoku(t) {
    const cw = tam() ? 256 : 128, ch = cw * 2;
    return tuval(cw, ch, (g) => {
      g.fillStyle = t.zemin; g.fillRect(0, 0, cw, ch);
      if (t.sade) {   // Aya İrini: kubbenin içi düz sıva; tepede küçük bir halka, eteğinde taş silme
        for (let i = 0; i < cw * ch / 30; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,246,228,${0.25 * rnd()})` : `rgba(120,84,52,${0.15 * rnd()})`; g.fillRect(rnd() * cw, rnd() * ch, 3, 2); }
        const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(255,250,235,.25)'); gr.addColorStop(1, 'rgba(70,50,30,.25)');
        g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
        g.fillStyle = t.rib; g.fillRect(0, ch * 0.06, cw, ch * 0.015);
        g.fillStyle = t.koyu; g.fillRect(0, ch * 0.95, cw, ch * 0.05);
        return;
      }
      if (t.mozaik) for (let i = 0; i < cw * ch / 25; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,236,160,${0.3 * rnd()})` : `rgba(110,80,25,${0.25 * rnd()})`; g.fillRect(rnd() * cw, rnd() * ch, 2, 2); }
      // dilimin ortasında rumi motif zinciri
      for (let y = ch * 0.2; y < ch * 0.86; y += cw * 0.3) {
        g.strokeStyle = t.rib; g.lineWidth = cw * 0.025;
        g.beginPath(); g.ellipse(cw / 2, y, cw * 0.22, cw * 0.12, 0, 0, PI * 2); g.stroke();
        g.fillStyle = t.merkez; g.beginPath(); g.arc(cw / 2, y, cw * 0.06, 0, PI * 2); g.fill();
      }
      // kaburgalar (dilim kenarları)
      g.fillStyle = t.rib; g.fillRect(0, 0, cw * 0.05, ch); g.fillRect(cw * 0.95, 0, cw * 0.05, ch);
      // tepe madalyonu ve halkalar
      g.fillStyle = t.merkez; g.fillRect(0, 0, cw, ch * 0.12);
      g.fillStyle = t.altin; g.fillRect(0, ch * 0.12, cw, ch * 0.02); g.fillRect(0, ch * 0.17, cw, ch * 0.012);
      kalem(g, 0, ch * 0.88, cw, ch * 0.08, t.zemin, t.rib, t.merkez);
      g.fillStyle = t.koyu; g.fillRect(0, ch * 0.96, cw, ch * 0.04);
    });
  }
  function isikNoktasi() {
    return tuval(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.25, 'rgba(255,214,130,.85)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }, false);
  }

  /* ---------------- dünya ↔ yerel ---------------- */
  function donus(b, lx, lz) { const c = b.c, s = b.s; return [b.x + (lx * c + lz * s) * b.o, b.z + (-lx * s + lz * c) * b.o]; }
  function yerel(b, wx, wz) { const dx = (wx - b.x) / b.o, dz = (wz - b.z) / b.o; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; }
  // yerel dikdörtgen (dönük) → dünyada onu saran kutu
  function kutu(b, lx, lz, hx, hz, y0, y1, ad, ek) {
    const [x, z] = donus(b, lx, lz), ac = Math.abs(b.c), as = Math.abs(b.s);
    const wx = (hx * ac + hz * as) * b.o, wz = (hx * as + hz * ac) * b.o;
    const k = Object.assign({ x0: x - wx, x1: x + wx, z0: z - wz, z1: z + wz, y0: b.taban + y0 * b.o, ust: b.taban + y1 * b.o, ad: ad || 'cami', icYapi: b.id }, ek);
    b.kut.push(k); return k;
  }
  // yerel dikdörtgeni ≈0,45 m'lik hücrelere böl (dönük yapıda kutular duvara yapışık kalsın)
  function alan(b, x0, x1, z0, z1, y0, y1, ad, haric, ek) {
    const hc = 0.45 / b.o, nx = Math.max(1, Math.ceil((x1 - x0) / hc)), nz = Math.max(1, Math.ceil((z1 - z0) / hc));
    const sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const lx = x0 + sx * (i + 0.5), lz = z0 + sz * (j + 0.5);
      if (haric && haric(lx, lz)) continue;
      kutu(b, lx, lz, sx / 2, sz / 2, y0, y1, ad, ek);
    }
  }
  // yerel doğru boyunca ince kutu zinciri (duvar, korkuluk, halka)
  function hat(b, ax, az, bx, bz, y0, y1, ad, atla) {
    const L = Math.hypot(bx - ax, bz - az), adim = 0.26 / b.o, n = Math.max(1, Math.ceil(L / adim)), h = 0.15 / b.o;
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = t * L;
      let a = y0;
      if (atla) { const r = atla(s); if (r === false) continue; if (typeof r === 'number') a = r; }
      kutu(b, ax + (bx - ax) * t, az + (bz - az) * t, h, h, a, y1, ad);
    }
  }
  function halka(b, cx, cz, r, y0, y1, ad) {
    const n = Math.max(12, Math.ceil(2 * PI * r * b.o / 0.26));
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; kutu(b, cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.15 / b.o, 0.15 / b.o, y0, y1, ad); }
  }

  /* ---------------- geometri toplayıcı (aynı malzemeli dörtgenler tek ağ) ---------------- */
  function Toplayici() { return { p: [], u: [] }; }
  function dortgen(T, A, B, C, D, uvA, uvB, uvC, uvD) {   // A-B-C-D saat yönünün tersi
    T.p.push(...A, ...B, ...C, ...A, ...C, ...D); T.u.push(...uvA, ...uvB, ...uvC, ...uvA, ...uvC, ...uvD);
  }
  function agYap(T, m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.u, 2));
    return new THREE.Mesh(g, m);
  }

  /* klasikCami (avluAc) camilerinin iç tarifi: W harimin dış ölçüsü, h duvar yüksekliği, R dış kubbe yarıçapı (istanbul-yapilar.js ile aynı).
     Duvar 0,9 kalın; ana kapı avludan (+z), yan kapılar ±x duvarında W·0,22'de (dış yüzdeki haremlik kapısıyla aynı yer).
     Arka mahfilin boyu 12'nin katı: sütunları ana kapının iki yanına (x = ±3) düşer. Yeni camiler bu kalıpla eklenir. */
  function klasikTarif(o) {
    const W = o.W, ic = W / 2 - 0.9, kz = W * 0.22, [kw, kh] = o.kapi, [yw, yh] = o.yan;
    const kb = o.h + (o.yarim ? o.R * 0.35 : 0) + o.R * 0.35, L = 12 * Math.floor((2 * ic - 6) / 12);
    return Object.assign({
      ad: o.ad, kaldir: [0, 1], stil: 'sinan', B: 8, kible: 'kible',
      odalar: [{ x0: -ic, x1: ic, z0: -ic, z1: ic, H: o.h, R: Math.min(o.R * 0.97, ic - 0.6), kasnak: kb - o.h - 0.4, pandantif: 0.55, oran: 1.0, pencere: o.pencere || 24, kubbe: o.kubbe,
        kapilar: [{ duvar: '+z', t: 0, w: kw, h: kh }, { duvar: '+x', t: kz, w: yw, h: yh }, { duvar: '-x', t: kz, w: yw, h: yh }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: ic, n1: W / 2 + 2.6, w: kw, h: kh, dis: 0 },   // son cemaat yerinden harime ana kapı (dış ucu taçkapının ahşap kanadını da açar)
        { eksen: 'x', t: kz, n0: ic, n1: W / 2 + 2.6, w: yw, h: yh, dis: 0 }, { eksen: 'x', t: kz, n0: -(W / 2 + 0.7), n1: -ic, w: yw, h: yh, dis: -1 }],
      avlu: true,
      fil: o.yarim ? [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * o.R * 1.1, sz * o.R * 1.1, o.filR || 2.2])) : undefined,
      galeri: [[-L / 2, L / 2, ic - 3.7, ic, o.galH || 6]],
      mihrap: { x: 0, a: 0 }, minber: { x: o.minber || 5, a: 0 }, mahfil: o.mahfil || [-ic * 0.6, -2], avize: o.avize || [ic * 0.55, 4.5],
    }, o.ek);
  }

  // Ortaköy'de harimin önünde revak değil, hünkâr kasrının altındaki kapalı giriş holü var; yan kapı yok. Avludan merdivenle çıkılıp taçkapıdan hole,
  // oradan harime girilir (ölçüler istanbul-ortakoy.js'te; harim ve kapısı klasikTarif'teki yerinde kalır).
  function ortakoyGiris() {
    const T = window.IST_ORTAKOY; if (!T) return {};
    const h = T.HOL, ic = 9.1, HK = [4, 6];
    const harim = { x0: -ic, x1: ic, z0: -ic, z1: ic, H: 16, R: 8.5, kasnak: 2.75, pandantif: 0.55, oran: 1.0, pencere: 20, kubbe: { zemin: '#f2eee6', rib: '#b08a3a', merkez: '#3c6a86', altin: '#c9a548', koyu: '#4a3a2a', sagir: true },
      kapilar: [{ duvar: '+z', t: 0, w: HK[0], h: HK[1] }] };
    return {
      odalar: [harim, { x0: -h.x, x1: h.x, z0: h.z0, z1: h.z1, H: h.H, hali: 'tas', kapilar: [{ duvar: '-z', t: 0, w: HK[0], h: HK[1] }, { duvar: '+z', t: 0, w: T.KAPI.w, h: T.KAPI.h }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: ic + 0.05, n1: h.z0 - 0.05, w: HK[0], h: HK[1], dis: 0 }, { eksen: 'z', t: 0, n0: h.z1 + 0.05, n1: T.DIS_Z + 0.03, w: T.KAPI.w, h: T.KAPI.h, dis: 0 }],
      avlu: false, yuksek: true, kabukTam: true, ekKutu: T.ekKutu,
    };
  }

  /* ---------------- cami tarifleri (yerel metre; −z kıble) ---------------- */
  const TARIF = {
    camlica: {
      ad: 'Büyük Çamlıca Camii', kaldir: [0, 1], stil: 'cini', B: 8, kible: 'cini',
      odalar: [{ x0: -33.8, x1: 33.8, z0: -33.8, z1: 33.8, H: 30, R: 16.4, kasnak: 22, pandantif: 0.55, oran: 1.0, pencere: 32, kubbe: { zemin: '#f3f1ea', rib: '#1e5d7a', merkez: '#1a4a66', altin: '#c9a548', koyu: '#2c6f6a' },
        kapilar: [{ duvar: '+x', t: 20, w: 10, h: 13 }, { duvar: '-x', t: 20, w: 10, h: 13 }] }],
      gecitler: [{ eksen: 'x', t: 20, n0: 33.8, n1: 35.3, w: 10, h: 13, dis: 1 }, { eksen: 'x', t: 20, n0: -35.3, n1: -33.8, w: 10, h: 13, dis: -1 }],
      fil: [[-16, -16, 3], [16, -16, 3], [-16, 16, 3], [16, 16, 3]],
      galeri: [[28, 33.8, -28, 8, 11], [-33.8, -28, -28, 8, 11], [-27, 27, 28, 33.8, 11]],
      hali: ['#1f6a6a', '#267a78', '#d7b25a'],
      mihrap: { x: 0, a: 0 }, minber: { x: 7, a: 0 }, mahfil: [-17, -3], avize: [12, 6.5],
    },
    sultanahmet: {
      ad: 'Sultanahmet Camii', kaldir: [0, 2], stil: 'cini', B: 8, kible: 'cini',
      odalar: [{ x0: -30.8, x1: 30.8, z0: -30.8, z1: 30.8, H: 24, R: 11.2, kasnak: 7, oran: 1.0, pencere: 28, kubbe: { zemin: '#eef1f2', rib: '#1f4f8f', merkez: '#1d3f7a', altin: '#c9a548', koyu: '#a33a2c' },
        kapilar: [{ duvar: '+x', t: 14.1, w: 3.4, h: 5 }, { duvar: '-x', t: 16, w: 9, h: 12 }, { duvar: '+z', t: 0, w: 5, h: 7 }] }],
      gecitler: [{ eksen: 'x', t: 14.1, n0: 30.8, n1: 33.4, w: 3.4, h: 5, dis: 0 }, { eksen: 'x', t: 16, n0: -32.3, n1: -30.8, w: 9, h: 12, dis: -1 },   // +x: kadınlar kapısı (dışta taçkapısı var)
        { eksen: 'z', t: 0, n0: 30.8, n1: 34.1, w: 5, h: 7, dis: 0 }],   // avludan harime ana kapı (son cemaat yerinin ortasındaki taçkapı)
      avlu: true,
      // yan revakların çatısı ve sütunları (yan kapılar bu sundurmalara açılır)
      ekKutu: [[32, 37, -26, 26, 12.2, 13.3], [-37, -32, -26, 26, 12.2, 13.3]],
      ekSutun: () => Y.SULTANAHMET_REVAK.flatMap((z) => [[36.6, z, 0.6, 12.4], [-36.6, z, 0.6, 12.4]]),
      fil: [[-13, -13, 2.6], [13, -13, 2.6], [-13, 13, 2.6], [13, 13, 2.6]],
      galeri: [[25, 30.8, -26, 6, 10], [-30.8, -25, -26, 6, 10], [-24, 24, 25, 30.8, 10]],
      hali: ['#8e1f27', '#a3262f', '#d7b25a'],
      mihrap: { x: 0, a: 0 }, minber: { x: 6.5, a: 0 }, mahfil: [-15, -3], avize: [9.5, 5.5],
    },
    suleymaniye: {
      ad: 'Süleymaniye Camii', kaldir: [0, 1], stil: 'sinan', B: 8, kible: 'kible',
      odalar: [{ x0: -27.8, x1: 27.8, z0: -27.8, z1: 27.8, H: 25, R: 12.8, kasnak: 14.5, pandantif: 0.55, oran: 1.0, pencere: 32, kubbe: { zemin: '#f1e9d8', rib: '#8e2b22', merkez: '#2a3550', altin: '#c9a548', koyu: '#3a2a22' },
        kapilar: [{ duvar: '+z', t: 0, w: 6, h: 8 }, { duvar: '+x', t: 14, w: 9, h: 12 }, { duvar: '-x', t: 14, w: 9, h: 12 }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: 27.8, n1: 31.6, w: 6, h: 8, dis: 0 },   // son cemaat yerinden harime ana kapı (dış ucu taçkapının ahşap kanadını da açar)
        { eksen: 'x', t: 14, n0: 27.8, n1: 29.3, w: 9, h: 12, dis: 1 }, { eksen: 'x', t: 14, n0: -29.3, n1: -27.8, w: 9, h: 12, dis: -1 }],
      avlu: true,
      fil: [[-14, -14, 2.3], [14, -14, 2.3], [-14, 14, 2.3], [14, 14, 2.3]],
      sutun: [[-14, -4.7, 0.75, '#8a4a44'], [-14, 4.7, 0.75, '#8a4a44'], [14, -4.7, 0.75, '#8a4a44'], [14, 4.7, 0.75, '#8a4a44']],
      galeri: [[22, 27.8, -22, 5, 9], [-27.8, -22, -22, 5, 9], [-18, 18, 23, 27.8, 9]],   // arka mahfil: altı kadınlar bölümü, sütunları ana kapının iki yanında kalır
      hali: ['#9b2a2a', '#b13a33', '#e0c070'],
      mihrap: { x: 0, a: 0 }, minber: { x: 6.5, a: 0 }, mahfil: [-15, 2], avize: [10.5, 5],
    },
    yenicami: {
      ad: 'Yeni Cami', kaldir: [0, 1], stil: 'cini', B: 7, kible: 'cini',
      odalar: [{ x0: -19.6, x1: 19.6, z0: -19.6, z1: 19.6, H: 20, R: 8.4, kasnak: 7, pandantif: 0.55, oran: 1.0, pencere: 24, kubbe: { zemin: '#f2efe6', rib: '#2a5f8a', merkez: '#1d3f6a', altin: '#c9a548', koyu: '#8a2f2a' },
        kapilar: [{ duvar: '+z', t: 0, w: 5, h: 7 }, { duvar: '+x', t: 9, w: 3.4, h: 5 }, { duvar: '-x', t: 9, w: 3.4, h: 5 }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: 19.6, n1: 22.3, w: 5, h: 7, dis: 0 },   // son cemaat yerinden harime ana kapı (dış ucu taçkapının ahşap kanadını da açar)
        { eksen: 'x', t: 9, n0: 19.6, n1: 22.3, w: 3.4, h: 5, dis: 0 }, { eksen: 'x', t: 9, n0: -21.2, n1: -19.6, w: 3.4, h: 5, dis: -1 }],
      avlu: true,
      fil: [[-9.6, -9.6, 1.8], [9.6, -9.6, 1.8], [-9.6, 9.6, 1.8], [9.6, 9.6, 1.8]],
      galeri: [[15.8, 19.6, -15, 4, 7], [-19.6, -15.8, -15, 4, 7], [-18, 18, 15.8, 19.6, 7]],   // arka mahfilin sütunları ana kapının iki yanında kalır
      hali: ['#962a2c', '#a8352f', '#e2c46a'],
      mihrap: { x: 0, a: 0 }, minber: { x: 5, a: 0 }, mahfil: [-11, -1], avize: [7.5, 4.5],
    },
    fatih: {
      ad: 'Fatih Camii', kaldir: [0, 1], stil: 'sinan', B: 8, kible: 'kible',
      odalar: [{ x0: -29.1, x1: 29.1, z0: -29.1, z1: 29.1, H: 24, R: 12.6, kasnak: 9, pandantif: 0.55, oran: 1.0, pencere: 28, kubbe: { zemin: '#f3ecdc', rib: '#8e2b22', merkez: '#2a3550', altin: '#c9a548', koyu: '#3a2a22' },
        kapilar: [{ duvar: '+z', t: 0, w: 6, h: 8 }, { duvar: '+x', t: 13.2, w: 3.6, h: 5.4 }, { duvar: '-x', t: 13.2, w: 3.6, h: 5.4 }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: 29.1, n1: 32.6, w: 6, h: 8, dis: 0 },   // son cemaat yerinden harime ana kapı (dış ucu taçkapının ahşap kanadını da açar)
        { eksen: 'x', t: 13.2, n0: 29.1, n1: 32.6, w: 3.6, h: 5.4, dis: 0 }, { eksen: 'x', t: 13.2, n0: -30.7, n1: -29.1, w: 3.6, h: 5.4, dis: -1 }],
      avlu: true,
      fil: [[-14.3, -14.3, 2.4], [14.3, -14.3, 2.4], [-14.3, 14.3, 2.4], [14.3, 14.3, 2.4]],
      galeri: [[24.5, 29.1, -24, 6, 9], [-29.1, -24.5, -24, 6, 9], [-24, 24, 24.5, 29.1, 9]],   // arka mahfilin sütunları ana kapının iki yanında kalır
      hali: ['#a12a2e', '#b53a35', '#dcbc62'],
      mihrap: { x: 0, a: 0 }, minber: { x: 7, a: 0 }, mahfil: [-16, -3], avize: [10, 5.5],
    },
    yavuzselim: {
      ad: 'Yavuz Sultan Selim Camii', kaldir: [0, 1], stil: 'sinan', B: 8, kible: 'kible',
      odalar: [{ x0: -16.1, x1: 16.1, z0: -16.1, z1: 16.1, H: 20, R: 15, kasnak: 5, pandantif: 0.55, oran: 1.0, pencere: 30, kubbe: { zemin: '#f2ede2', rib: '#7a2a24', merkez: '#24405e', altin: '#c9a548', koyu: '#3a2a22' },
        kapilar: [{ duvar: '+z', t: 0, w: 4.4, h: 6 }, { duvar: '+x', t: 7.48, w: 3, h: 4.2 }, { duvar: '-x', t: 7.48, w: 3, h: 4.2 }] }],
      gecitler: [{ eksen: 'z', t: 0, n0: 16.1, n1: 19.6, w: 4.4, h: 6, dis: 0 },   // son cemaat yerinden harime ana kapı (dış ucu taçkapının ahşap kanadını da açar)
        { eksen: 'x', t: 7.48, n0: 16.1, n1: 19.4, w: 3, h: 4.2, dis: 0 }, { eksen: 'x', t: 7.48, n0: -17.7, n1: -16.1, w: 3, h: 4.2, dis: -1 }],
      avlu: true,
      galeri: [[-12, 12, 12.4, 16.1, 6]],   // tek kubbeli harim: fil ayağı yok; arka mahfilin sütunları ana kapının iki yanında kalır
      hali: ['#9c2a2c', '#b0382f', '#dcbc62'],
      mihrap: { x: 0, a: 0 }, minber: { x: 4.5, a: 0 }, mahfil: [-10, -2], avize: [9, 4.5],
    },
    // Şehzade: dört yarım kubbe, dört sekizgen fil ayağı; içi kırmızı-beyaz kalem işi
    sehzade: klasikTarif({ ad: 'Şehzade Camii', W: 38, h: 20, R: 9.5, yarim: 4, filR: 2.2, kapi: [5, 7], yan: [3.2, 4.6], pencere: 24, minber: 5.5, mahfil: [-13, -2], avize: [9.5, 4.5],
      kubbe: { zemin: '#f3ebdb', rib: '#9a2c24', merkez: '#26405f', altin: '#c9a548', koyu: '#3a2a22' }, ek: { hali: ['#9e2b2d', '#b23a34', '#ddbd63'] } }),
    // Beyazıt: kıble ekseninde iki yarım kubbe; yan nefleri ayıran ikişer granit sütun (fil ayaklarının arasında)
    beyazitcami: klasikTarif({ ad: 'Beyazıt Camii', W: 38, h: 20, R: 8.4, yarim: 2, filR: 2, kapi: [5, 7], yan: [3.2, 4.6], pencere: 20, minber: 5.5, mahfil: [-13, -2], avize: [9, 4.5],
      kubbe: { zemin: '#f1eadb', rib: '#7c3326', merkez: '#2a3a52', altin: '#c9a548', koyu: '#3a2a22' },
      ek: { hali: ['#8f2a30', '#a7383a', '#d9b862'], sutun: [[-9.24, 0, 0.7, '#7b7670'], [9.24, 0, 0.7, '#7b7670']] } }),
    // Nuruosmaniye: tek büyük kubbe dört büyük kemere oturur, ayak yok; barok kalem işi, altın yaldızlı silmeler
    nuruosmaniye: klasikTarif({ ad: 'Nuruosmaniye Camii', W: 32, h: 18, R: 12.9, kapi: [4.6, 6.6], yan: [3, 4.4], pencere: 28, minber: 5, mahfil: [-11, -2], avize: [8.5, 4.5],
      kubbe: { zemin: '#f4efe4', rib: '#b08a3a', merkez: '#33506b', altin: '#d0ab4e', koyu: '#4a3a2a' }, ek: { hali: ['#8c2830', '#a2363a', '#d8b862'] } }),
    // Kılıç Ali Paşa: kubbe kıble ekseninde iki yarım kubbeyle uzar (küçük bir Ayasofya); iki yanda galeriler
    kilicalipasa: klasikTarif({ ad: 'Kılıç Ali Paşa Camii', W: 30, h: 18, R: 6.4, yarim: 2, kapi: [4.4, 6.4], yan: [3, 4.4], pencere: 24, minber: 4.6, mahfil: [-10, -2], avize: [6, 4.2],
      kubbe: { zemin: '#f2ebdd', rib: '#2c5a8a', merkez: '#1f3f6a', altin: '#c9a548', koyu: '#8e2b22' }, ek: { hali: ['#8e1f27', '#a3262f', '#d7b25a'] } }),
    // Küçük Ayasofya: kare gövde içinde sekiz ayağa oturan sekizgen kubbe, iki katlı galeri
    kucukayasofya: klasikTarif({ ad: 'Küçük Ayasofya Camii', W: 30, h: 14, R: 8.5, kapi: [4.2, 6], yan: [3, 4.2], pencere: 16, minber: 4.6, mahfil: [-10, -2], avize: [6.5, 4],
      kubbe: { zemin: '#f1ebe0', rib: '#7a5a3a', merkez: '#2a4a5a', altin: '#c9a548', koyu: '#3a2a22' }, ek: { hali: ['#93282e', '#ab3a36', '#dcbc62'] } }),
    // Mihrimah Sultan (Edirnekapı): tek kubbe dört büyük kemere oturur; kemerlerin altı pencerelerle dolu, içerisi çok aydınlık
    mihrimahedirnekapi: klasikTarif({ ad: 'Mihrimah Sultan Camii (Edirnekapı)', W: 28, h: 22, R: 10, kapi: [4.4, 6.4], yan: [3, 4.4], pencere: 32, minber: 4.6, mahfil: [-9, -2], avize: [7.5, 4.4],
      kubbe: { zemin: '#f4f1ea', rib: '#a03a2e', merkez: '#2a3a5a', altin: '#c9a548', koyu: '#5a2a22' }, ek: { hali: ['#8e1f27', '#a3262f', '#d7b25a'] } }),
    // Rüstem Paşa: kubbe sekiz ayağa oturur; duvarlar, ayaklar ve mihrap İznik çinileriyle kaplı (lale, karanfil, sümbül desenleri)
    rustempasa: klasikTarif({ ad: 'Rüstem Paşa Camii', W: 24, h: 14, R: 7.6, kapi: [4, 6], yan: [2.8, 4.2], pencere: 18, minber: 4.2, mahfil: [-8, -2], avize: [6, 4],
      kubbe: { zemin: '#eef2f2', rib: '#1f6a8a', merkez: '#1a4a6a', altin: '#c9a548', koyu: '#2a7a78' }, ek: { stil: 'cini', kible: 'cini', hali: ['#8c2830', '#a2363a', '#d8b862'] } }),
    // Laleli: kubbe yan duvarlara gömülü sekiz ayağa oturur; renkli mermer kaplamalı barok iç
    laleli: klasikTarif({ ad: 'Laleli Camii', W: 26, h: 16, R: 7.2, kapi: [4, 6], yan: [2.8, 4.2], pencere: 20, minber: 4, mahfil: [-8, -2], avize: [6.5, 4],
      kubbe: { zemin: '#f2ece0', rib: '#8a4a3a', merkez: '#2c4a5e', altin: '#c9a548', koyu: '#3a2a22' }, ek: { hali: ['#93282e', '#ab3a36', '#dcbc62'] } }),
    // Nusretiye: dört büyük kemere oturan kubbe; barok kalem işi, altın yaldızlı silmeler; mihrap beş kenarlı bir çıkıntıda
    nusretiye: klasikTarif({ ad: 'Nusretiye Camii', W: 26, h: 22, R: 10, kapi: [4.2, 6.2], yan: [2.8, 4.4], pencere: 28, minber: 4.2, mahfil: [-8, -2], avize: [7, 4.4],
      kubbe: { zemin: '#f4efe4', rib: '#b08a3a', merkez: '#3a5670', altin: '#d0ab4e', koyu: '#4a3a2a' }, ek: { hali: ['#8c2830', '#a2363a', '#d8b862'] } }),
    // Ortaköy: kare harim tek kubbe; geniş ve yüksek pencereler, içerisi deniz ışığıyla aydınlık
    ortakoy: klasikTarif({ ad: 'Ortaköy Camii', W: 20, h: 16, R: 9, kapi: [4, 6], yan: [2.6, 4.2], pencere: 20, minber: 3.6, mahfil: [-6.4, -5.6, 5], avize: [5, 4],
      kubbe: { zemin: '#f2eee6', rib: '#b08a3a', merkez: '#3c6a86', altin: '#c9a548', koyu: '#4a3a2a' }, ek: Object.assign({ stil: 'pembe', kible: 'pembe', B: 6.07, hali: ['#93282e', '#ab3a36', '#dcbc62'] }, ortakoyGiris()) }),
    // Mihrimah Sultan, Üsküdar: kubbe kıble ve iki yanda yarım kubbelerle genişler; dört ayak
    mihrimah: klasikTarif({ ad: 'Mihrimah Sultan Camii (Üsküdar)', W: 24, h: 15, R: 6, yarim: 3, filR: 1.6, kapi: [4.2, 6.2], yan: [2.8, 4.4], pencere: 20, minber: 4.2, mahfil: [-8, -2], avize: [5.5, 4],
      kubbe: { zemin: '#f2ebdd', rib: '#9a2c24', merkez: '#26405f', altin: '#c9a548', koyu: '#3a2a22' }, ek: { hali: ['#8e1f27', '#a3262f', '#d7b25a'] } }),
    // Şemsi Paşa: küçük tek kubbe, kıyıya bakan pencereler
    semsipasa: klasikTarif({ ad: 'Şemsi Paşa Camii', W: 14, h: 9, R: 4.3, kapi: [3.2, 4.4], yan: [2.2, 3.4], pencere: 12, minber: 2.8, mahfil: [-3.6, -3.4], avize: [3, 3.4],
      kubbe: { zemin: '#f2ece0', rib: '#7a5a3a', merkez: '#2a4a5a', altin: '#c9a548', koyu: '#3a2a22' }, ek: { minber: { x: 2.8, a: 0, f: 0.42 }, galeri: [], hali: ['#93282e', '#ab3a36', '#dcbc62'] } }),
    // Yeni Valide, Üsküdar: sekiz ayağa oturan tek kubbe; kubbe içinde sülüs hat
    yenivalide: klasikTarif({ ad: 'Yeni Valide Camii (Üsküdar)', W: 24, h: 15, R: 7.4, kapi: [4.2, 6.2], yan: [2.8, 4.4], pencere: 20, minber: 4.2, mahfil: [-8, -2], avize: [6, 4],
      kubbe: { zemin: '#f3ede0', rib: '#8a4a3a', merkez: '#2c4a5e', altin: '#c9a548', koyu: '#3a2a22' }, ek: { hali: ['#8c2830', '#a2363a', '#d8b862'] } }),
    // Atik Valide: kubbe yarım kubbelerle genişler; kıble duvarı ve mihrap İznik çinisi, üç yanda galeri
    atikvalide: klasikTarif({ ad: 'Atik Valide Camii', W: 30, h: 16, R: 6.6, yarim: 3, filR: 1.8, kapi: [4.6, 6.6], yan: [3, 4.4], pencere: 24, minber: 4.6, mahfil: [-10, -2], avize: [6, 4.2],
      kubbe: { zemin: '#f2ebdd', rib: '#1f6a8a', merkez: '#1a4a6a', altin: '#c9a548', koyu: '#8e2b22' }, ek: { kible: 'cini', hali: ['#8e1f27', '#a3262f', '#d7b25a'] } }),
    // Çinili Camii: kare harim tek kubbe; duvarlar Kütahya çinisiyle kaplı (mavi, turkuaz, gri)
    cinili: klasikTarif({ ad: 'Çinili Camii', W: 14, h: 10, R: 5, kapi: [3.2, 4.6], yan: [2.2, 3.6], pencere: 12, minber: 2.8, mahfil: [-3.6, -3.4], avize: [3.4, 3.6],
      kubbe: { zemin: '#eef2f2', rib: '#1f6a8a', merkez: '#1a4a6a', altin: '#c9a548', koyu: '#2a7a78' }, ek: { minber: { x: 2.8, a: 0, f: 0.42 }, stil: 'cini', kible: 'cini', galeri: [], hali: ['#8c2830', '#a2363a', '#d8b862'] } }),
    dolmabahce: {
      ad: 'Dolmabahçe Sarayı Muayede Salonu', kaldir: [1], stil: 'saray', B: 7.2, kible: 'saray',
      odalar: [{ x0: -120.8, x1: -66.2, z0: -28.8, z1: 28.8, H: 26, R: 13.4, kasnak: 6, oran: 0.75, pencere: 24, merkezX: -95, kubbe: { zemin: '#efe3c8', rib: '#c9a548', merkez: '#9fbdd0', altin: '#d8b04c', koyu: '#7a5a3a' },
        kapilar: [{ duvar: '-z', t: -101, w: 8, h: 11 }] }],
      gecitler: [{ eksen: 'z', t: -101, n0: -30.4, n1: -28.8, w: 8, h: 11, dis: -1 }],
      sutun: [], sutunH: 11, galeri: [[-120.8, -114, -28.8, 28.8, 11.5], [-73, -66.2, -28.8, 28.8, 11.5]],
      hali: 'saray', kristal: [5.5, 9], mihrap: null, minber: null, mahfil: null, avize: null,
    },
    // oran 0,85 iken iç kubbenin tepesi dış kubbeden 1,9 birim yukarı taşıyordu (dışarıdan iç kabuk görünüyordu); dış kubbe yayvan (0,72)
    ayasofya: {
      ad: 'Ayasofya', kaldir: [0, 1, 2, 3], stil: 'ayasofya', B: 9.6, kible: 'ayasofya',
      odalar: [
        { x0: -34.8, x1: 34.8, z0: -37.8, z1: 37.8, H: 26, R: 15.3, kasnak: 15, pandantif: 0.6, oran: 0.7, pencere: 40, kubbe: { zemin: '#c9a659', rib: '#7d5a22', merkez: '#c9a659', altin: '#efd27a', koyu: '#5a1c1c', mozaik: true },
          kapilar: [{ duvar: '+z', t: 0, w: 8, h: 13 }] },
        { x0: -29.8, x1: 29.8, z0: 40.2, z1: 49.8, H: 22, kapilar: [{ duvar: '-z', t: 0, w: 8, h: 13 }, { duvar: '+z', t: 0, w: 9, h: 11 }] },
      ],
      gecitler: [{ eksen: 'z', t: 0, n0: 37.8, n1: 40.2, w: 8, h: 13, dis: 0 }, { eksen: 'z', t: 0, n0: 49.8, n1: 51.3, w: 9, h: 11, dis: 1 }],
      payanda: [[-21, -13, 12, 20], [13, 21, 12, 20], [-21, -13, -20, -12], [13, 21, -20, -12],          // dört ana ayak
        [-34.8, -25.5, -23, -9], [25.5, 34.8, -23, -9], [-34.8, -25.5, -0.6, 13.4], [25.5, 34.8, -0.6, 13.4]],   // dış payandaların içe taşan kısmı
      sutun: [[-17, -9, 0.6, '#4f6b55'], [-17, -3, 0.6, '#4f6b55'], [-17, 3, 0.6, '#4f6b55'], [-17, 9, 0.6, '#4f6b55'], [17, -9, 0.6, '#4f6b55'], [17, -3, 0.6, '#4f6b55'], [17, 3, 0.6, '#4f6b55'], [17, 9, 0.6, '#4f6b55']],
      galeri: [[17.6, 34.8, -30, 37.8, 12], [-34.8, -17.6, -30, 37.8, 12]],
      levha: [[11, -36.9], [-11, -36.9], [13.5, -12.5], [13.5, 12.5], [-13.5, -12.5], [-13.5, 12.5], [11, 36.9], [-11, 36.9]],   // sıra: LEVHA_YAZI
      hali: ['#2f8f9a', '#3aa1ab', '#e6d38a'], haliAci: 39,
      mihrap: { x: 6, a: -39 }, minber: { x: 15, a: -39 }, mahfil: [-10, 8], avize: [12.5, 6],
    },
    // Aya İrini: bazilika. Nef ve iki yan nef, üstlerinde galeriler; ana kubbe (15 m, 20 pencere) doğuda, batıda basık ikinci kubbe;
    // doğu ucunda apsis ve altı kademeli synthronon (şehirde ayakta kalan tek Bizans örneği). İçi süssüz: duvarlar sade sıva,
    // apsisin yarım kubbesinde altın zemin üstünde büyük haç. Yerel −z doğu; kapılar narteksten (+z) girer.
    ayairini: {
      ad: 'Aya İrini', kaldir: [0, 1, 2, 3, 4], stil: 'irini', B: 8.8, kible: 'irini', kilise: true, hali: 'tas', payandaStil: 'irini',
      odalar: [
        { x0: -16, x1: 16, z0: -16, z1: 16, H: 22, R: 7.5, kasnak: 5, pandantif: 0, oran: 0.93, pencere: 20,
          kubbe: { zemin: '#d9c8ab', rib: '#a89878', merkez: '#a89878', altin: '#a89878', koyu: '#8f826a', sade: true },
          kapilar: [{ duvar: '-z', t: 0, w: 14.4, h: 15 }, { duvar: '+z', t: 0, w: 30, h: 20 }] },
        { x0: -16, x1: 16, z0: 16, z1: 32, H: 22, R: 6.5, kasnak: 0.8, pandantif: 0, oran: 0.5, pencere: 16, merkezZ: 24, atla: ['-z'],
          kubbe: { zemin: '#d9c8ab', rib: '#a89878', merkez: '#a89878', altin: '#a89878', koyu: '#8f826a', sade: true },
          kapilar: [{ duvar: '+z', t: 0, w: 7, h: 9 }, { duvar: '+z', t: -11, w: 6, h: 8 }, { duvar: '+z', t: 11, w: 6, h: 8 }] },
        { x0: -16, x1: 16, z0: 32, z1: 39, H: 11, atla: ['-z'],
          kapilar: [{ duvar: '+z', t: 0, w: 7, h: 9 }, { duvar: '+z', t: -11, w: 6, h: 8 }, { duvar: '+z', t: 11, w: 6, h: 8 }] },
      ],
      gecitler: [{ eksen: 'z', t: 0, n0: 31.6, n1: 32.4, w: 7, h: 9, dis: 0 }, { eksen: 'z', t: -11, n0: 31.6, n1: 32.4, w: 6, h: 8, dis: 0 }, { eksen: 'z', t: 11, n0: 31.6, n1: 32.4, w: 6, h: 8, dis: 0 },
        { eksen: 'z', t: 0, n0: 39, n1: 40.1, w: 7, h: 9, dis: 0 }, { eksen: 'z', t: -11, n0: 39, n1: 40.1, w: 6, h: 8, dis: 0 }, { eksen: 'z', t: 11, n0: 39, n1: 40.1, w: 6, h: 8, dis: 0 }],
      payanda: [[7.5, 10.5, 7.5, 10.5], [-10.5, -7.5, 7.5, 10.5], [7.5, 10.5, -10.5, -7.5], [-10.5, -7.5, -10.5, -7.5]],   // kubbeyi taşıyan dört ayak
      galeri: [[10.5, 16, -16, 28, 9], [-16, -10.5, -16, 28, 9],
        [-16, 16, 28, 32, 9, { kenar: [[-10.5, 28, 10.5, 28]], sutun: [5.25, 15.75] }]],   // batı galerisi: sütunlar orta kapının iki yanında
      apsis: { r: 7.2, H: 15, z: -16, yassi: 0.55 },
      mihrap: null, minber: null, mahfil: null, avize: null,
    },
  };

  /* ---------------- cami iç mekânı ---------------- */
  function camiKur(id, t, sahne) {
    const y = Y.YER[id]; if (!y || y.x == null) return;
    const b = { id, t, x: y.x, z: y.z, taban: y.taban, o: y.olcek, c: Math.cos(y.aci), s: Math.sin(y.aci), kut: [], ekli: false };
    let w = 0; for (const od of t.odalar) w = Math.max(w, Math.abs(od.x0), Math.abs(od.x1), Math.abs(od.z0), Math.abs(od.z1));
    const av = t.avlu && Y.AVLU && Y.AVLU[id] ? Y.avluPlan(...Y.AVLU[id]) : null;
    if (av) for (const [a0, a1, b0, b1] of av.duvar) w = Math.max(w, Math.abs(a0), Math.abs(a1), Math.abs(b0), Math.abs(b1));
    b.r = w * b.o * (av ? 1.1 : 1.45);
    if (t.odalar[0].merkezX) {   // sarayda salon, yapının merkezinde değil: yakınlık salona göre
      const od = t.odalar[0]; b.r = Math.max(od.x1 - od.x0, od.z1 - od.z0) * 0.75 * b.o;
    }
    { const od = t.odalar[0]; [b.mx, b.mz] = donus(b, (od.x0 + od.x1) / 2, (od.z0 + od.z1) / 2); }
    const g = new THREE.Group(); g.position.set(y.x, y.taban, y.z); g.rotation.y = y.aci; g.scale.setScalar(b.o); b.g = g;
    // dış kati kutularını kaldır (salon ve kubbe çekirdeği): yerine duvar, tavan, kubbe zinciri gelir
    for (let i = KUT.length - 1; i >= 0; i--) if (KUT[i].yapi === id && t.kaldir.includes(KUT[i].kati)) KUT.splice(i, 1);

    const mDuvar = basic({ map: duvarDoku(t.stil, t.odalar[0].H, t.B) });
    const mKible = t.kible !== t.stil ? basic({ map: duvarDoku(t.kible, t.odalar[0].H, t.B) }) : mDuvar;
    const mTas = basic({ color: '#cfc6b4' }), mKoyuTas = basic({ color: '#8f8574' }), mBeyaz = basic({ color: '#f0ebe0' });
    const mAltin = basic({ color: '#c9a548' });
    let tepe = 0;
    for (const od of t.odalar) {
      const H = od.H;
      const mOdaDuvar = od.H === t.odalar[0].H ? mDuvar : basic({ map: duvarDoku(t.stil, H, t.B) });
      // duvarlar (kapı boşluklu) ve çarpışma zinciri
      const D = [
        { ad: '-z', a: [od.x0, od.z0], b: [od.x1, od.z0], n: [0, 1] },
        { ad: '+z', a: [od.x1, od.z1], b: [od.x0, od.z1], n: [0, -1] },
        { ad: '-x', a: [od.x0, od.z1], b: [od.x0, od.z0], n: [1, 0] },
        { ad: '+x', a: [od.x1, od.z0], b: [od.x1, od.z1], n: [-1, 0] },
      ];
      const Tk = Toplayici(), Td = Toplayici();
      for (const d of D) {
        if (od.atla && od.atla.includes(d.ad)) continue;   // komşu odayla ortak duvar: öbür oda çizer
        const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]), ux = (d.b[0] - d.a[0]) / L, uz = (d.b[1] - d.a[1]) / L;
        const P = (s) => [d.a[0] + ux * s, d.a[1] + uz * s];
        // kapının duvar üstündeki konumu: '+x'/'-x' duvarında t = z, '±z' duvarında t = x
        const kap = (od.kapilar || []).filter((k) => k.duvar === d.ad).map((k) => {
          const s = d.ad.endsWith('x') ? (k.t - d.a[1]) / uz : (k.t - d.a[0]) / ux;
          return { s0: s - k.w / 2, s1: s + k.w / 2, h: k.h };
        }).sort((p, q) => p.s0 - q.s0);
        const T = (d.ad === '-z' && od === t.odalar[0]) ? Tk : Td;
        const parca = (s0, s1, y0, y1) => {
          const [ax, az] = P(s0), [bx, bz] = P(s1);
          dortgen(T, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [s0 / t.B, y0 / H], [s1 / t.B, y0 / H], [s1 / t.B, y1 / H], [s0 / t.B, y1 / H]);
        };
        let s = 0;
        for (const k of kap) { parca(s, k.s0, 0, H); parca(k.s0, k.s1, k.h, H); s = k.s1; }
        parca(s, L, 0, H);
        // çarpışma: duvar çizgisinin hemen dışında
        const h = 0.15 / b.o, ox = -d.n[0] * h, oz = -d.n[1] * h;
        hat(b, d.a[0] + ox, d.a[1] + oz, d.b[0] + ox, d.b[1] + oz, 0, H + 0.5, 'cami', (q) => {
          for (const k of kap) if (q > k.s0 - h && q < k.s1 + h) return k.h;   // kapının üstü (lento)
          return true;
        });
      }
      if (Tk.p.length) g.add(agYap(Tk, mKible));
      g.add(agYap(Td, mOdaDuvar));
      // zemin: halı
      const W = od.x1 - od.x0, Dd = od.z1 - od.z0;
      const ht = od.hali || t.hali, hd = ht === 'saray' ? haliSaray() : ht === 'tas' ? tasZemin() : haliDoku(...ht);
      if (ht === 'tas') hd.repeat.set(W / 8, Dd / 8); else if (ht !== 'saray') hd.repeat.set(W / 4, Dd / 4.8);
      if (t.haliAci) { hd.center.set(0.5, 0.5); hd.rotation = -t.haliAci * PI / 180; }
      // Halı toprağın yalnız 4–6 cm üstündeydi; uzaktaki zemine yatık bakınca toprak halının içinden yanıp sönüyordu
      // (kullanıcı, 17 Ara 2026: "iç detaylar eklediğin bir çok cami zemini uzaktan bakınca yanıp sönüyor gibi duruyor").
      // Halı, altındaki en yüksek toprağın üstüne oturur ve derinlikte öne çekilir (polygonOffset).
      let ust = 0;
      if (I && I.zemin) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const [wx, wz] = donus(b, od.x0 + W * i / 8, od.z0 + Dd * j / 8); ust = Math.max(ust, (I.zemin(wx, wz).y - b.taban) / b.o); }
      const hy = Math.max(0.22, ust + 0.12);
      const hm = basic({ map: hd, side: THREE.FrontSide }); hm.polygonOffset = !t.yuksek;   // döşemesi topraktan yüksekse çekme gerekmez (ince duvarın dışından görünürdü)
      hm.polygonOffsetFactor = -4; hm.polygonOffsetUnits = -8;
      const hali = new THREE.Mesh(new THREE.PlaneGeometry(W, Dd), hm);
      hali.rotation.x = -PI / 2; hali.position.set((od.x0 + od.x1) / 2, hy, (od.z0 + od.z1) / 2); g.add(hali);
      // tavan (kubbe deliği saydam)
      const tv = new THREE.Mesh(new THREE.PlaneGeometry(W, Dd), basic({ map: tavanDoku(od, t.stil), alphaTest: 0.5, side: THREE.FrontSide }));   // yalnız aşağıdan görünür: dış çatıyla çakışmasın
      tv.rotation.x = PI / 2; tv.position.set((od.x0 + od.x1) / 2, H - 0.08, (od.z0 + od.z1) / 2); g.add(tv);
      // tavan çarpışması: kubbe ağzı açık
      const Rg = od.R ? od.R * 0.8 : 0, mx = od.merkezX || 0, mz = od.merkezZ || 0;
      alan(b, od.x0, od.x1, od.z0, od.z1, H - 1.5, H + 0.3, 'cami', Rg ? (lx, lz) => Math.hypot(lx - mx, lz - mz) < Rg : null);
      tepe = Math.max(tepe, H + 1);
      if (od.R) {
        // kasnak (pencere halkası) ve kubbe
        const kd = kasnakDoku(od.kubbe, od.pandantif || 0); kd.repeat.set(od.pencere, 1);
        const ks = new THREE.Mesh(new THREE.CylinderGeometry(od.R, od.R, od.kasnak, 64, 1, true), basic({ map: kd, side: THREE.BackSide }));
        ks.position.set(mx, H + od.kasnak / 2, mz); g.add(ks);
        const ud = kubbeDoku(od.kubbe); ud.repeat.set(od.pencere / 2, 1);
        const kb = new THREE.Mesh(new THREE.SphereGeometry(od.R, 64, 20, 0, PI * 2, 0, PI / 2), basic({ map: ud, side: THREE.BackSide }));
        kb.scale.y = od.oran; kb.position.set(mx, H + od.kasnak, mz); g.add(kb);
        // kubbe içi çarpışma: daralan halkalar, tepede kapak
        const y0 = H + od.kasnak, Rh = od.R * od.oran;
        halka(b, mx, mz, od.R * 0.96, H, y0 + Rh * 0.22, 'kubbe');   // dış etek: kubbenin kenarına konan dron gömülmesin
        halka(b, mx, mz, od.R * 0.8, H, y0 + Rh * 0.45, 'kubbe');
        halka(b, mx, mz, od.R * 0.56, y0 + Rh * 0.4, y0 + Rh * 0.74, 'kubbe');
        alan(b, mx - od.R * 0.6, mx + od.R * 0.6, mz - od.R * 0.6, mz + od.R * 0.6, y0 + Rh * 0.72, y0 + Rh + 2, 'kubbe', (lx, lz) => Math.hypot(lx - mx, lz - mz) > od.R * 0.64);
        tepe = Math.max(tepe, y0 + Rh);
        b.kubbeTepe = y0 + Rh;
      }
    }
    b.tepe = tepe;
    // dış kabuğun çatı üstündeki parçalarının (kasnak, ağırlık kuleleri, kaideler) aşağı bakan yüzleri içeriden görünmesin
    if (!t.kabukTam) for (const od of t.odalar) {   // kabukTam: kabuğun içeriye sarkan parçası yok, silme altları kesilmesin (Ortaköy)
      const [wx, wz] = donus(b, (od.x0 + od.x1) / 2, (od.z0 + od.z1) / 2);
      KAPI_A.push(new THREE.Vector4(wx, b.taban + (od.H + 7) * b.o, wz, Math.atan2(b.s, b.c)));
      KAPI_B.push(new THREE.Vector4((od.x1 - od.x0) / 2 * b.o, 7.3 * b.o, (od.z1 - od.z0) / 2 * b.o, 1));
    }
    // geçitler: kapı söveleri, lento, dış taç kapı; dış kabuğun kapı kısmı gölgelendiricide delinir
    const mSove = basic({ color: '#9c907b' });
    for (const k of t.gecitler) {
      const nOrt = (k.n0 + k.n1) / 2, nD = k.n1 - k.n0;
      const yer = (al, nm) => k.eksen === 'x' ? [nm, al] : [al, nm];   // eksen x: duvar normali x boyunca
      for (const sg of [-1, 1]) {
        const [px, pz] = yer(k.t + sg * (k.w / 2 + 0.2), nOrt);
        const m = new THREE.Mesh(new THREE.BoxGeometry(k.eksen === 'x' ? nD : 0.4, k.h, k.eksen === 'x' ? 0.4 : nD), mSove); m.position.set(px, k.h / 2, pz); g.add(m);
      }
      const [lx, lz] = yer(k.t, nOrt);
      const ln = new THREE.Mesh(new THREE.BoxGeometry(k.eksen === 'x' ? nD : k.w + 0.8, 0.4, k.eksen === 'x' ? k.w + 0.8 : nD), mSove); ln.position.set(lx, k.h + 0.2, lz); g.add(ln);
      // kesme kutusu (dünya)
      const [wx, wz] = donus(b, lx, lz);
      KAPI_A.push(new THREE.Vector4(wx, b.taban + (k.h / 2) * b.o, wz, Math.atan2(b.s, b.c)));
      KAPI_B.push(new THREE.Vector4((k.eksen === 'x' ? nD / 2 + 0.4 : k.w / 2) * b.o, (k.h / 2) * b.o, (k.eksen === 'x' ? k.w / 2 : nD / 2 + 0.4) * b.o, 0));
      if (k.dis) {   // dışarıdan görünen taç kapı: söveler, kemerli alınlık
        const nd = k.dis > 0 ? k.n1 + 0.35 : k.n0 - 0.35;
        const mDis = new THREE.MeshStandardMaterial({ color: '#d8cfbd', roughness: 0.85 }), mKoyu = new THREE.MeshStandardMaterial({ color: '#6d6252', roughness: 0.9 });
        for (const sg of [-1, 1]) {
          const [px, pz] = yer(k.t + sg * (k.w / 2 + 1), nd);
          const m = new THREE.Mesh(new THREE.BoxGeometry(k.eksen === 'x' ? 0.7 : 2, k.h + 3.5, k.eksen === 'x' ? 2 : 0.7), mDis); m.position.set(px, (k.h + 3.5) / 2, pz); g.add(m);
        }
        const [px, pz] = yer(k.t, nd);
        const al = new THREE.Mesh(new THREE.BoxGeometry(k.eksen === 'x' ? 0.7 : k.w + 4, 3.5, k.eksen === 'x' ? k.w + 4 : 0.7), mDis); al.position.set(px, k.h + 1.75, pz); g.add(al);
        const kv = new THREE.Mesh(new THREE.BoxGeometry(k.eksen === 'x' ? 0.75 : k.w * 0.7, 2.2, k.eksen === 'x' ? k.w * 0.7 : 0.75), mKoyu); kv.position.set(px, k.h + 1.6, pz); g.add(kv);   // mukarnas oyuğu
        g.children.slice(-4).forEach((m) => { m.castShadow = true; });
      }
    }
    // avlu: duvarlar (kapı boşlukları açık, üstünde lento), revak çatıları ve sütunları
    if (av) {
      const H = av.h;
      for (const [a0, a1, b0, b1, Hd] of av.duvar) alan(b, a0, a1, b0, b1, 0, Hd + 0.5, 'cami');
      for (const [a0, a1, b0, b1, y0, Hd] of av.lento) alan(b, a0, a1, b0, b1, y0, Hd + 0.5, 'cami');
      for (const [a0, a1, b0, b1, Hr] of av.revak) alan(b, a0, a1, b0, b1, Hr - 0.9, Hr + 0.2, 'cami');
      for (const [x, z, sr, Hs] of av.sutun) kutu(b, x, z, sr, sr, 0, Hs, 'cami');
      b.avluH = H;
    }
    for (const [x0, x1, z0, z1, y0, y1] of t.ekKutu || []) alan(b, x0, x1, z0, z1, y0, y1, 'cami');
    const ekSutun = typeof t.ekSutun === 'function' ? t.ekSutun() : t.ekSutun || [];
    for (const [x, z, r, h] of ekSutun) kutu(b, x, z, r, r, 0, h, 'cami');
    // fil ayakları
    if (t.fil) {
      const fd = tuval(128, 256, (gc, w, h) => {
        gc.fillStyle = '#ece5d5'; gc.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) { gc.fillStyle = i % 2 ? '#e2d9c6' : '#f1ebde'; gc.fillRect(i * w / 8, 0, w / 8, h); }
        if (t.stil === 'cini') for (let y = h * 0.82, j = 0; y < h; y += w / 8, j++) for (let x = 0, i = 0; x < w; x += w / 8, i++) cini(gc, x, y, w / 8, (i + j) % 2);
        else { gc.fillStyle = '#ddd7ca'; gc.fillRect(0, h * 0.92, w, h * 0.08); }
        kalem(gc, 0, h * 0.06, w, h * 0.04, '#efe4cc', '#a33a2c', '#1f4f8f');
      });
      fd.repeat.set(2, 1);
      const H = t.odalar[0].H;
      for (const [fx, fz, r] of t.fil) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, H, 20, 1, true), basic({ map: fd, side: THREE.FrontSide })); m.position.set(fx, H / 2, fz); g.add(m);
        alan(b, fx - r, fx + r, fz - r, fz + r, 0, H + 1, 'cami');
      }
    }
    // tek parça sütunlar (Süleymaniye'nin dört granit sütunu, Ayasofya'nın yeşil sütunları)
    if (t.sutun) for (const [sx, sz, r, renk] of t.sutun) {
      const hS = t.sutunH || (t.galeri ? t.galeri[0][4] : 12);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, hS, 14), basic({ color: renk, side: THREE.FrontSide })); m.position.set(sx, hS / 2, sz); g.add(m);
      const bs = new THREE.Mesh(new THREE.BoxGeometry(r * 2.6, 1, r * 2.6), mAltin); bs.position.set(sx, hS - 0.5, sz); g.add(bs);
      kutu(b, sx, sz, r, r, 0, hS, 'cami');
    }
    // Ayasofya: ana ayaklar ve içe taşan payandalar
    if (t.payanda) for (const [x0, x1, z0, z1] of t.payanda) {
      const H = t.odalar[0].H, m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), basic({ map: duvarDoku(t.payandaStil || 'ayasofya', H, t.payandaStil ? t.B : 9.6), side: THREE.FrontSide }));
      m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); g.add(m);
      alan(b, x0, x1, z0, z1, 0, H + 1, 'cami');
    }
    // apsis (kiliselerde doğu ucu): yarım silindir duvar, yarım kubbe, basamaklı din adamı oturma sırası (synthronon)
    if (t.apsis) {
      const { r, H: Ha, z: az, yassi } = t.apsis, mSu = basic({ color: '#cfc5b1', side: THREE.DoubleSide });
      const ad = duvarDoku(t.stil, Ha, t.B); ad.repeat.set(Math.max(1, Math.round(PI * r / t.B)), 1);
      const du = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Ha, 32, 1, true, PI / 2, PI), basic({ map: ad, side: THREE.BackSide }));
      du.position.set(0, Ha / 2, az); g.add(du);
      const yk = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, PI, PI, 0, PI / 2), basic({ map: apsisDoku(), side: THREE.BackSide }));
      yk.scale.y = yassi; yk.position.set(0, Ha, az); g.add(yk);
      const zm = new THREE.Mesh(new THREE.CircleGeometry(r, 32, 0, PI), basic({ color: '#bdb29e', side: THREE.FrontSide })); zm.rotation.x = -PI / 2; zm.position.set(0, 0.2, az); g.add(zm);
      // synthronon: altı kademe, en yükseği duvarın dibinde
      const n = 6, bas = 0.55, yuk = 0.45, pr = [[r, 0], [r, n * yuk]];
      for (let i = 0; i < n; i++) { const ri = r - (i + 1) * bas, hi = (n - i) * yuk; pr.push([ri, hi]); if (i < n - 1) pr.push([ri, hi - yuk]); }
      pr.push([r - n * bas, 0]);
      const st = new THREE.Mesh(new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 32, PI / 2, PI), mSu); st.position.set(0, 0.2, az); g.add(st);
      const sh = new THREE.Shape(); pr.forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y)); sh.closePath();
      for (const sg of [1, -1]) { const k = new THREE.Mesh(new THREE.ShapeGeometry(sh), mSu); k.scale.x = sg; k.position.set(0, 0.2, az + 0.01); g.add(k); }
      // çarpışma: yarım daire duvar, yarım kubbe kapağı, basamaklar
      const h = 0.15 / b.o, nn = Math.ceil(PI * r * b.o / 0.26);
      for (let i = 0; i <= nn; i++) { const a = i / nn * PI; kutu(b, Math.cos(a) * (r + h), az - Math.sin(a) * (r + h), h, h, 0, Ha + r * yassi + 0.5, 'cami'); }
      alan(b, -r, r, az - r, az, Ha + r * yassi * 0.75, Ha + r * yassi + 1, 'kubbe', (lx, lz) => Math.hypot(lx, lz - az) > r);
      for (let q = 0; q < 3; q++) {
        const r0 = r - (q + 1) * 2 * bas, hq = (n - 2 * q) * yuk + 0.2;
        alan(b, -r, r, az - r, az, 0, hq, 'mobilya', (lx, lz) => { const d = Math.hypot(lx, lz - az); return lz > az || d < r0 || d > r; });
      }
      // gövdenin doğu duvarı apsisin ağzında delinir (apsisin içinden salona bakınca görünmesin)
      const [wx, wz] = donus(b, 0, az);
      KAPI_A.push(new THREE.Vector4(wx, b.taban + Ha / 2 * b.o, wz, Math.atan2(b.s, b.c)));
      KAPI_B.push(new THREE.Vector4(r * b.o, Ha / 2 * b.o, 0.6 * b.o, 0));
      b.apsis = t.apsis;
    }
    // mahfiller / galeriler: taş döşeme, korkuluk, altında sütunlar (üstüne konulabilir)
    if (t.galeri) {
      const kd = tuval(256, 64, (gc, w, h) => {
        const sade = t.stil === 'ayasofya' || t.stil === 'irini';
        gc.fillStyle = sade ? '#d8d2c4' : '#efe8da'; gc.fillRect(0, 0, w, h);
        gc.strokeStyle = sade ? '#6d6455' : '#8e2b22'; gc.lineWidth = 3;
        for (let i = 0; i < 4; i++) { const x = i * w / 4; gc.strokeRect(x + 6, 10, w / 4 - 12, h - 20); gc.beginPath(); gc.moveTo(x + 6, 10); gc.lineTo(x + w / 4 - 6, h - 10); gc.moveTo(x + w / 4 - 6, 10); gc.lineTo(x + 6, h - 10); gc.stroke(); }
        gc.fillStyle = '#c9a548'; gc.fillRect(0, 0, w, 5); gc.fillRect(0, h - 5, w, 5);
      });
      for (const [x0, x1, z0, z1, gy, ozel] of t.galeri) {
        const dm = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.8, z1 - z0), mTas); dm.position.set((x0 + x1) / 2, gy - 0.4, (z0 + z1) / 2); g.add(dm);
        alan(b, x0, x1, z0, z1, gy - 2.6, gy, 'mahfil');
        // açık kenarlar (salona bakan): korkuluk + sütunlar
        const W = t.odalar[0];
        const kenarlar = ozel ? ozel.kenar : [];
        if (!ozel) {
        if (x0 > W.x0 + 0.5) kenarlar.push([x0, z0, x0, z1]); if (x1 < W.x1 - 0.5) kenarlar.push([x1, z0, x1, z1]);
        if (z0 > W.z0 + 0.5) kenarlar.push([x0, z0, x1, z0]); if (z1 < W.z1 - 0.5 && z1 < 37) kenarlar.push([x0, z1, x1, z1]);
        }
        for (const [ax, az, bx, bz] of kenarlar) {
          const L = Math.hypot(bx - ax, bz - az);
          const kd2 = kd.clone(); kd2.needsUpdate = true; kd2.repeat.set(L / 6, 1);
          const kk = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.1), basic({ map: kd2 }));
          kk.position.set((ax + bx) / 2, gy + 0.55, (az + bz) / 2); kk.rotation.y = ax === bx ? PI / 2 : 0; g.add(kk);
          hat(b, ax, az, bx, bz, gy, gy + 1.1, 'mahfil');
          const adimlar = ozel && ozel.sutun ? ozel.sutun : []; if (!ozel || !ozel.sutun) for (let s = 3; s < L - 1; s += 6) adimlar.push(s);
          if (!t.sutun || t.stil !== 'ayasofya') for (const s of adimlar) {
            const cx = ax + (bx - ax) * s / L, cz = az + (bz - az) * s / L;
            const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, gy - 0.8, 10), mBeyaz); sm.position.set(cx, (gy - 0.8) / 2, cz); g.add(sm);
            kutu(b, cx, cz, 0.5, 0.5, 0, gy, 'cami');
          }
        }
      }
    }
    // hat levhaları: yeşil zemin, altın çerçeve, altın yazı. Osmanlı camilerinde en çok görülen takım: Allah, Muhammed ve
    // dört halife (Ebubekir, Ömer, Osman, Ali); Ayasofya'da bunlara Hasan ve Hüseyin eklenir (sekiz büyük levha).
    // Bir okulun koridorundaki "Atatürk köşesi" gibi: hangi okula girersen gir, aynı köşeyi tanırsın.
    if (t.kible && t.stil !== 'saray' && !t.kilise) {
      const od = t.odalar[0], xs = od.x1 - od.x0, zs = od.z1 - od.z0;
      const r = Math.max(1.6, Math.min(3.2, xs * 0.055)), y = od.H * 0.6, xk = xs * 0.3;
      // [x, z, y, yarıçap, dönüş, levha sırası]; kıbleye bakınca sağ taraf +x (Arapça sağdan okunur: Allah sağda)
      const yerler = t.levha ? t.levha.map(([lx, lz], i) => [lx, lz, 17, 3.75, Math.atan2(0 - lx, (Math.abs(lz) > 30 ? lz * 0.5 : 0) - lz), i]) : [
        [xk, od.z0 + 0.3, y, r, 0, 0], [-xk, od.z0 + 0.3, y, r, 0, 1],
        [od.x1 - 0.3, -zs * 0.28, y, r, -PI / 2, 2], [od.x1 - 0.3, zs * 0.02, y, r, -PI / 2, 3],
        [od.x0 + 0.3, -zs * 0.28, y, r, PI / 2, 4], [od.x0 + 0.3, zs * 0.02, y, r, PI / 2, 5]];
      for (const [lx, lz, ly, lr, ry, i] of yerler) {
        const m = new THREE.Mesh(new THREE.CircleGeometry(lr, 40), levhaMalz(i));
        m.position.set(lx, ly, lz); m.rotation.y = ry; g.add(m);
      }
    }
    // mihrap: kıble duvarında mermer çerçeveli niş (Ayasofya'da kıbleye doğru döndürülmüş)
    if (t.mihrap) {
      const od = t.odalar[0], mh = t.mihrap, a = mh.a * PI / 180;
      const grp = new THREE.Group(); grp.position.set(mh.x, 0.2, od.z0 + 0.45); grp.rotation.y = a; g.add(grp);
      const nd = tuval(256, 512, (gc, w, h) => {
        gc.fillStyle = '#f2ede2'; gc.fillRect(0, 0, w, h);
        gc.fillStyle = '#c9a548'; gc.fillRect(0, 0, w, 12); gc.fillRect(0, 0, 12, h); gc.fillRect(w - 12, 0, 12, h);
        gc.fillStyle = '#d9cfba'; gc.beginPath(); gc.moveTo(w * 0.18, h); gc.lineTo(w * 0.18, h * 0.42); gc.quadraticCurveTo(w * 0.18, h * 0.2, w / 2, h * 0.12); gc.quadraticCurveTo(w * 0.82, h * 0.2, w * 0.82, h * 0.42); gc.lineTo(w * 0.82, h); gc.fill();
        gc.strokeStyle = '#a3874a'; gc.lineWidth = 4;
        for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - (r > 2 ? 1 : 0); i++) { const y = h * (0.2 + r * 0.05), x = w * (0.26 + i * 0.12); gc.beginPath(); gc.arc(x, y, w * 0.05, PI, 0); gc.stroke(); }   // mukarnas
        // niş üstündeki ayet kuşağı: Âl-i İmrân 37 "Zekeriyya mihraba her girişinde…" (Osmanlı mihraplarında en çok yazılan ayet)
        gc.fillStyle = '#1f56a8'; gc.fillRect(w * 0.05, h * 0.025, w * 0.9, h * 0.07);
        gc.fillStyle = '#f1d98a'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; if ('direction' in gc) gc.direction = 'rtl';
        gc.font = '700 24px ' + ARAP_YAZI; gc.fillText('كلما دخل عليها زكريا المحراب', w / 2, h * 0.06, w * 0.84);
      }, false);
      const cer = new THREE.Mesh(new THREE.BoxGeometry(6, 10, 0.8), mBeyaz); cer.position.set(0, 5, 0); grp.add(cer);
      const ns = new THREE.Mesh(new THREE.PlaneGeometry(5, 9), basic({ map: nd, side: THREE.FrontSide })); ns.position.set(0, 4.6, 0.42); grp.add(ns);
      const [wx, wz] = [mh.x, od.z0 + 0.45];
      kutu(b, wx, wz, 3.2, 0.6, 0, 10.2, 'mobilya');
      // şamdanlar
      for (const sg of [-1, 1]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 3.2, 8), mAltin); s.position.set(sg * 4, 1.6, 0.8); grp.add(s); }
    }
    // minber: mermer merdiven, yan aynalıklar, külahlı köşk
    if (t.minber) {
      const od = t.odalar[0], mn = t.minber, a = mn.a * PI / 180;
      const grp = new THREE.Group(); grp.position.set(mn.x, 0.2, od.z0 + 1); grp.rotation.y = a; g.add(grp);
      const f = mn.f || 1; grp.scale.setScalar(f);   // f: küçük camilerde minber orantılı küçülür (Şemsi Paşa, Çinili)
      const n = 11, L = 12, Hm = 7;
      for (let i = 0; i < n; i++) {   // basamaklar: köşk duvara yakın, kapı salona bakar
        const zz = L - (i + 0.5) * L / n, hh = (i + 1) * Hm / n;
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.4, hh, L / n), mBeyaz); st.position.set(0, hh / 2, zz); grp.add(st);
      }
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, 2.6); sh.lineTo(1.2, Hm + 1.2); sh.lineTo(0, Hm + 1.2); sh.closePath();
      const yg = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
      for (const sg of [-1, 1]) { const m = new THREE.Mesh(yg, mTas); m.rotation.y = -PI / 2; m.position.x = sg > 0 ? 0.95 : -0.7; grp.add(m); }
      for (const [px, pz] of [[-0.7, 0.2], [0.7, 0.2], [-0.7, 1.4], [0.7, 1.4]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), mTas); m.position.set(px, Hm + 1.6, pz); grp.add(m); }
      const kul = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 8), mKoyuTas); kul.position.set(0, Hm + 3.2 + 2.1, 0.8); kul.rotation.y = PI / 8; grp.add(kul);
      const alem = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mAltin); alem.position.set(0, Hm + 7.6, 0.8); grp.add(alem);
      const kapi = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.4, 0.5), mTas); kapi.position.set(0, 2.2, L + 0.2); grp.add(kapi);
      // çarpışma: merdivenin üç kademesi ve köşk
      for (let q = 0; q < 3; q++) {
        const z0 = (L - (q + 1) * L / 3) * f, z1 = (L - q * L / 3) * f, hq = (q + 1) * Hm / 3 * f;
        const cz = (z0 + z1) / 2, [wx, wz] = [mn.x + Math.sin(a) * cz, od.z0 + 1 + Math.cos(a) * cz];
        kutu(b, wx, wz, 1.0 * f, (z1 - z0) / 2 + 0.3 * f, 0, hq + 0.2, 'minber');
      }
      kutu(b, mn.x + Math.sin(a) * 0.8 * f, od.z0 + 1 + Math.cos(a) * 0.8 * f, 1.2 * f, 1.2 * f, 0, (Hm + 7.8) * f, 'minber');
    }
    // müezzin mahfili: sütunlar üstünde korkuluklu yükselti
    if (t.mahfil) {
      const [mx, mz, mw = 7] = t.mahfil, my = 3.2, mo = mw / 7;   // mw: küçük harimde dar mahfil (duvarın dışına taşmasın)
      const dm = new THREE.Mesh(new THREE.BoxGeometry(mw, 0.5, 4.5), mTas); dm.position.set(mx, my - 0.25, mz); g.add(dm);
      for (const [px, pz] of [[-3.2, -2], [0, -2], [3.2, -2], [-3.2, 2], [0, 2], [3.2, 2]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, my - 0.5, 8), mBeyaz); c.position.set(mx + px * mo, (my - 0.5) / 2, mz + pz); g.add(c); }
      for (const [w, d, px, pz] of [[mw, 0.15, 0, -2.2], [mw, 0.15, 0, 2.2], [0.15, 4.5, -mw / 2, 0], [0.15, 4.5, mw / 2, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), mAltin); r.position.set(mx + px, my + 0.5, mz + pz); g.add(r); }
      alan(b, mx - mw / 2, mx + mw / 2, mz - 2.25, mz + 2.25, my - 2, my, 'mahfil');
    }
    // avize: kubbenin altında alçakta asılı büyük halka, kandiller ve zincirler
    if (t.avize) {
      const [ar, ay] = t.avize, od = t.odalar[0];
      const hl = new THREE.Mesh(new THREE.TorusGeometry(ar, 0.12, 6, 64), basic({ color: '#3a3128' })); hl.rotation.x = PI / 2; hl.position.y = ay; g.add(hl);
      const hl2 = new THREE.Mesh(new THREE.TorusGeometry(ar * 0.55, 0.1, 6, 48), basic({ color: '#3a3128' })); hl2.rotation.x = PI / 2; hl2.position.y = ay + 0.6; g.add(hl2);
      const n1 = tam() ? 120 : 72, n2 = tam() ? 60 : 36, pos = [];
      for (let i = 0; i < n1; i++) { const a = i / n1 * PI * 2; pos.push(Math.cos(a) * ar, ay + 0.25, Math.sin(a) * ar); }
      for (let i = 0; i < n2; i++) { const a = i / n2 * PI * 2; pos.push(Math.cos(a) * ar * 0.55, ay + 0.85, Math.sin(a) * ar * 0.55); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ map: isikNoktasi(), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe2a8' });
      const kandil = new THREE.Points(pg, pm); g.add(kandil); b.kandil = pm;
      const zp = [], ust = od.R ? od.H + od.kasnak : od.H;
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; zp.push(Math.cos(a) * ar, ay, Math.sin(a) * ar, Math.cos(a) * ar * 0.4, ust, Math.sin(a) * ar * 0.4); }
      const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.Float32BufferAttribute(zp, 3));
      g.add(new THREE.LineSegments(zg, new THREE.LineBasicMaterial({ color: '#2a241e', transparent: true, opacity: 0.6 })));
      halka(b, 0, 0, ar, ay - 0.6, ay + 0.6, 'avize');
    }
    // kristal avize (Dolmabahçe): kat kat ışık halkaları, kristal saçaklar
    if (t.kristal) {
      const [ar, ay] = t.kristal, pos = [], dam = [], kmx = t.odalar[0].merkezX || 0;
      const kg = new THREE.Group(); kg.position.x = kmx; g.add(kg);
      const katlar = [[1, 0], [0.82, 1.6], [0.62, 3.0], [0.42, 4.2], [0.24, 5.2]];
      for (const [f, dy] of katlar) {
        const r = ar * f, n = Math.round((tam() ? 90 : 50) * f);
        for (let i = 0; i < n; i++) { const a = i / n * PI * 2; pos.push(Math.cos(a) * r, ay + dy, Math.sin(a) * r); }
        for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2; dam.push(Math.cos(a) * r, ay + dy - 0.2, Math.sin(a) * r, Math.cos(a) * r * 0.97, ay + dy - 1.3, Math.sin(a) * r * 0.97); }
      }
      for (let i = 0; i < 30; i++) pos.push(0, ay - 1.5 + i * 0.25, 0);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ map: isikNoktasi(), size: 0.11, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#fff1cf' });
      kg.add(new THREE.Points(pg, pm)); b.kandil = pm;
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dam, 3));
      kg.add(new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: '#e8f2ff', transparent: true, opacity: 0.55 })));
      for (const [f, dy] of katlar) { const h = new THREE.Mesh(new THREE.TorusGeometry(ar * f, 0.12, 6, 48), basic({ color: '#c9a548' })); h.rotation.x = PI / 2; h.position.y = ay + dy; kg.add(h); }
      const zin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 40, 6), basic({ color: '#8a7442' })); zin.position.y = ay + 25; kg.add(zin);
      alan(b, kmx - ar, kmx + ar, -ar, ar, ay - 1.4, ay + 6, 'avize', (lx, lz) => Math.hypot(lx - kmx, lz) > ar * 0.95);
    }
    sahne.add(g); g.visible = false;
    b.icinde = (p) => {
      const [lx, lz] = yerel(b, p.x, p.z);
      if (p.y < b.taban - 0.3 || p.y > b.taban + b.tepe * b.o) return false;
      for (const od of t.odalar) if (lx > od.x0 && lx < od.x1 && lz > od.z0 && lz < od.z1) return true;
      if (t.apsis && lz < t.apsis.z && Math.hypot(lx, lz - t.apsis.z) < t.apsis.r) return true;
      return false;
    };
    BINALAR.push(b);
    return b;
  }

  /* ---------------- Galata Kulesi: içinden yukarı uçup seyir balkonuna çıkılır ---------------- */
  /* kuleler: gövde boyunca içi boş (ortası açık katlar, döner merdiven), üstte seyir katı ve balkonu, tepeye iniş.
     Yerel metre; zemin kapısı +z yönünde. */
  const KULE = {
    galata: { esik: 3.6, RI: 6.4, RU: 7.0, HG: 47, HU: 53.5, KH: 7, KW: 5, UH: 4.6, UW: 3.6, katlar: [12, 24, 36], BR: 13.45, kapiZ: 10, kapiKes: [8.6, 2.0], ustKes: [7.6, 1.0],
      kes: [7.2, 27, 27.6], tepe: [[8.4, 0, 6], [4.6, 6, 13]], tas: ['#7d705e', 128, 112, 90], ustRenk: '#e9dcc3', merdiven: true, balkonY: 48.2 },
    beyazit: { RI: 3.4, RU: 3.8, HG: 52.8, HU: 56, KH: 5, KW: 3.2, UH: 2.9, UW: 2.9, katlar: [13, 26, 39], BR: 8.45, kapiZ: 5.1, kapiKes: [4.5, 1.0], ustKes: [4.4, 0.6],
      kes: [4.2, 25.6, 25.4], tepe: [[3.6, 0, 8], [2.5, 8, 14]], tas: ['#d9d3c6', 225, 220, 208], ustRenk: '#f2eee6', merdiven: true, kare: 4.5, oyna: 14 },
    camlicakule: { RI: 8.5, RU: 15.2, HG: 148, HU: 158, KH: 8, KW: 6, UH: 6, UW: 5, katlar: [37, 74, 111], BR: 22.5, kapiZ: 30.6, kapiKes: [19.5, 11.5], ustKes: [16.6, 1.6],
      kes: [14.5, 74, 74.5], tepe: [[18.6, 0, 46], [11.8, 46, 63], [3.4, 63, 211]], tas: ['#c9cdd1', 205, 208, 212], ustRenk: '#eef1f3', merdiven: false, oyna: 8,
      dis: [[29.5, 0, 10, true], [14.2, 10, 60], [12.2, 60, 110], [11.2, 110, 140], [13.8, 140, 147]], catilar: [[14.6, 29.4, 8, 10]], asansor: true, koridor: [8.5, 30.6] },
  };
  function kuleKur(sahne, id) {
    const y = Y.YER[id], P = KULE[id]; if (!y || y.x == null || !P) return null;
    const b = { id, x: y.x, z: y.z, mx: y.x, mz: y.z, taban: y.taban, o: y.olcek, c: Math.cos(y.aci), s: Math.sin(y.aci), kut: [], ekli: false };
    b.r = (P.BR + 4) * b.o + 2;
    for (let i = KUT.length - 1; i >= 0; i--) if (KUT[i].yapi === id) KUT.splice(i, 1);
    const g = new THREE.Group(); g.position.set(y.x, y.taban, y.z); g.rotation.y = y.aci; g.scale.setScalar(b.o); b.g = g;
    const { RI, RU, HG, HU, KH, KW, UH, UW } = P, BY = P.balkonY || HG, ES = P.esik || 0;   // ES: kapı eşiği (yüksek giriş merdiveni)
    const tasD = tuval(256, 256, (gc, w, h) => {
      gc.fillStyle = P.tas[0]; gc.fillRect(0, 0, w, h);
      for (let yy = 0, j = 0; yy < h; yy += 14, j++) for (let xx = -(j % 2) * 18; xx < w; xx += 36) { { const v = rnd() * (P.oyna || 28); gc.fillStyle = `rgb(${(P.tas[1] + v) | 0},${(P.tas[2] + v * 0.9) | 0},${(P.tas[3] + v * 0.8) | 0})`; } gc.fillRect(xx + 1, yy + 1, 34, 12); }
      for (let k = 0; k < 2; k++) { const xx = w * (k + 0.5) / 2; gc.fillStyle = '#3a3128'; gc.fillRect(xx - 7, h * 0.3 - 2, 14, h * 0.4 + 4); gc.fillStyle = '#fff3d0'; gc.fillRect(xx - 4, h * 0.3, 8, h * 0.4); }
    });
    tasD.repeat.set(Math.max(2, Math.round(RI * 0.6)), Math.max(3, Math.round(HG / 8)));
    const mTas = basic({ map: tasD, side: THREE.BackSide });
    const kesik = (r, y0, y1, bosluk) => {   // kapı boşluklu silindir duvar
      const a0 = bosluk ? bosluk / 2 : 0;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 40, 1, true, a0, PI * 2 - 2 * a0), mTas); m.position.y = (y0 + y1) / 2; g.add(m);
    };
    kesik(RI, 0, KH, KW / RI); kesik(RI, KH, HG);
    // üst kat: geniş pencereler
    const ustD = tuval(128, 128, (gc, w, h) => { gc.fillStyle = P.ustRenk; gc.fillRect(0, 0, w, h); pencere(gc, w * 0.25, h * 0.12, w * 0.5, h * 0.72, true, false); gc.fillStyle = '#8a6a44'; gc.fillRect(0, h * 0.92, w, h * 0.08); });
    ustD.repeat.set(Math.max(8, Math.round(RU * 1.7)), 1);
    const mUst = basic({ map: ustD, side: THREE.BackSide });
    { const a0 = (UW / RU) / 2; const m = new THREE.Mesh(new THREE.CylinderGeometry(RU, RU, UH, 48, 1, true, a0, PI * 2 - 2 * a0), mUst); m.position.y = HG + UH / 2; g.add(m);
      const m2 = new THREE.Mesh(new THREE.CylinderGeometry(RU, RU, HU - HG - UH, 48, 1, true), basic({ color: P.ustRenk, side: THREE.BackSide })); m2.position.y = HG + UH + (HU - HG - UH) / 2; g.add(m2); }
    // döşemeler: zemin taş, ara katlar ahşap (ortası açık: dron yukarı uçabilsin)
    const ahsap = tuval(128, 128, (gc, w, h) => { for (let i = 0; i < 8; i++) { gc.fillStyle = i % 2 ? '#7a5434' : '#8a603c'; gc.fillRect(0, i * h / 8, w, h / 8); } gc.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 8; i++) { gc.beginPath(); gc.moveTo(0, i * h / 8); gc.lineTo(w, i * h / 8); gc.stroke(); } });
    const mAhsap = basic({ map: ahsap });
    const zm = new THREE.Mesh(new THREE.CircleGeometry(RI, 40), basic({ color: '#6d6252' })); zm.rotation.x = -PI / 2; zm.position.y = 0.25 + ES; g.add(zm);
    if (ES) alan(b, -RI, RI, -RI, RI, ES - 1, ES + 0.25, 'kule', (lx, lz) => Math.hypot(lx, lz) > RI + 0.3);
    const DELIK = Math.max(2.6, RI * 0.5);
    for (const [yy, R] of [...P.katlar.map((k) => [k, RI]), [HG, RU]]) {
      const m = new THREE.Mesh(new THREE.RingGeometry(DELIK, R, 40, 1), mAhsap); m.rotation.x = -PI / 2; m.position.y = yy; g.add(m);
      const ys = new THREE.Mesh(new THREE.TorusGeometry(DELIK, 0.12, 6, 32), basic({ color: '#2b2f33' })); ys.rotation.x = PI / 2; ys.position.y = yy + 1; g.add(ys);
      alan(b, -R, R, -R, R, yy - 1.6, yy, 'kule', (lx, lz) => { const r = Math.hypot(lx, lz); return r < DELIK + 0.6 || r > R + 0.5; });
    }
    const tv = new THREE.Mesh(new THREE.CircleGeometry(RU, 40), basic({ map: ahsap, side: THREE.FrontSide })); tv.rotation.x = PI / 2; tv.position.y = HU - 0.05; g.add(tv);
    if (P.merdiven) {   // duvara yaslanan döner merdiven
      const n = tam() ? 150 : 90, m = new THREE.InstancedMesh(new THREE.BoxGeometry(Math.min(1.9, RI * 0.3), 0.25, 0.9), basic({ color: '#8f8270', side: THREE.FrontSide }), n), o = new THREE.Object3D();
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2 * 4.5 + 0.4, yy = 0.3 + i / n * (HG - 0.6), r = RI - Math.min(1.0, RI * 0.16); o.position.set(Math.sin(a) * r, yy, Math.cos(a) * r); o.rotation.set(0, a + PI / 2, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
      g.add(m);
    }
    if (P.asansor) {   // cam asansör kabinleri ve rayları (kule ortasında)
      const mR = basic({ color: '#7c858d' }), mK = new THREE.MeshBasicMaterial({ color: '#9fd3ef', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
      for (const sx of [-1, 1]) {
        const ray = new THREE.Mesh(new THREE.BoxGeometry(0.3, HG, 0.3), mR); ray.position.set(sx * (RI - 1.2), HG / 2, -RI + 1.6); g.add(ray);
        const kab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 2.6), mK); kab.position.set(sx * (RI - 2.6), sx > 0 ? HG * 0.35 : HG * 0.7, -RI + 2.2); g.add(kab);
        kutu(b, sx * (RI - 2.6), -RI + 2.2, 1.3, 1.3, 0, HG, 'kule');
      }
    }
    // lambalar
    {
      const pos = [], kat = Math.max(4, P.katlar.length + 1);
      for (let k = 0; k < kat; k++) for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + k; pos.push(Math.sin(a) * (RI - 0.3), 5 + k * (HG - 8) / kat, Math.cos(a) * (RI - 0.3)); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; pos.push(Math.sin(a) * (RU - 0.4), HU - 0.6, Math.cos(a) * (RU - 0.4)); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ map: isikNoktasi(), size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd9a0' });
      g.add(new THREE.Points(pg, pm)); b.kandil = pm;
    }
    // kapı söveleri ve (gerekirse) kaide içinden geçen koridor
    const mSove = basic({ color: '#5d5346' });
    const kz = P.koridor ? P.koridor[1] : P.kapiZ - 0.1;
    for (const [r0, r1, yy0, hh, ww] of [[RI, kz, ES, KH, KW], [RU, RU + 1.0, HG, UH, UW]]) {
      for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, hh, r1 - r0), mSove); m.position.set(sg * (ww / 2 + 0.2), yy0 + hh / 2, (r0 + r1) / 2); g.add(m); }
      const l = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.8, 0.4, r1 - r0), mSove); l.position.set(0, yy0 + hh + 0.2, (r0 + r1) / 2); g.add(l);
    }
    if (P.koridor) { const [k0, k1] = P.koridor; for (const sg of [-1, 1]) { const n = Math.ceil((k1 - k0) / 1.5); for (let i = 0; i <= n; i++) kutu(b, sg * (KW / 2 + 0.6), k0 + (k1 - k0) * i / n, 0.5, 0.9, 0, KH + 1, 'kule'); }
      alan(b, -KW / 2 - 0.4, KW / 2 + 0.4, k0, k1, KH, KH + 2, 'kule'); }
    { const mD = new THREE.MeshStandardMaterial({ color: '#cbbd9f', roughness: 0.9 });   // dışarıdan görünen kapı çerçevesi
      for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, KH + 1.5, 0.8), mD); m.position.set(sg * (KW / 2 + 0.6), ES + (KH + 1.5) / 2, P.kapiZ); g.add(m); }
      const l = new THREE.Mesh(new THREE.BoxGeometry(KW + 2.4, 1.5, 0.8), mD); l.position.set(0, ES + KH + 0.75, P.kapiZ); g.add(l);
      if (ES) {   // kullanıcı (7 Ara 2026): "Galata'nın girişi yüksek merdivenli" → taş basamaklar, iki yanda korkuluk duvarı
        const N = 12, BAS = ES / N, DER = 0.75, W = KW + 1.6, mB = new THREE.MeshStandardMaterial({ color: '#9d927e', roughness: 0.95 });
        for (let i = 0; i < N; i++) { const zz = P.kapiZ + 0.4 + (N - 1 - i) * DER + DER / 2, yy = (i + 1) * BAS; const m = new THREE.Mesh(new THREE.BoxGeometry(W, yy, DER), mB); m.position.set(0, yy / 2, zz); g.add(m); kutu(b, 0, zz, W / 2, DER / 2, -0.5, yy, 'kule'); }
        const pl = new THREE.Mesh(new THREE.BoxGeometry(W, ES, 0.8), mB); pl.position.set(0, ES / 2, P.kapiZ); g.add(pl); kutu(b, 0, P.kapiZ, W / 2, 0.4, -0.5, ES, 'kule');
        const Ld = N * DER + 0.8, mK = new THREE.MeshStandardMaterial({ color: '#7a6f5c', roughness: 0.95 });
        for (const sg of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, ES + 1.0, Ld), mK); m.position.set(sg * (W / 2 + 0.25), (ES + 1.0) / 2, P.kapiZ + Ld / 2); m.rotation.x = 0; g.add(m); kutu(b, sg * (W / 2 + 0.25), P.kapiZ + Ld / 2, 0.25, Ld / 2, -0.5, ES + 1.0, 'kule'); }
      } }
    // balkon korkuluğu
    { const mK = basic({ color: '#2b2f33' });
      const h = new THREE.Mesh(new THREE.TorusGeometry(P.BR, 0.08, 6, 96), mK); h.rotation.x = PI / 2; h.position.y = BY + 1.1; g.add(h);
      const n = Math.round(P.BR * 5), dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), mK, n), o = new THREE.Object3D();
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; o.position.set(Math.sin(a) * P.BR, BY + 0.55, Math.cos(a) * P.BR); o.updateMatrix(); dm.setMatrixAt(i, o.matrix); }
      g.add(dm);
      if (id === 'camlicakule') { const ds = new THREE.Mesh(new THREE.RingGeometry(RU, P.BR + 0.2, 48, 1), basic({ color: '#bcb5a8', side: THREE.FrontSide })); ds.rotation.x = -PI / 2; ds.position.y = BY + 0.02; g.add(ds);
        const alt = new THREE.Mesh(new THREE.RingGeometry(RU, P.BR + 0.2, 48, 1), basic({ color: '#9aa1a6', side: THREE.FrontSide })); alt.rotation.x = PI / 2; alt.position.y = BY - 1.2; g.add(alt);
        const kn = new THREE.Mesh(new THREE.CylinderGeometry(P.BR + 0.2, P.BR + 0.2, 1.2, 64, 1, true), basic({ color: '#cfd4d8' })); kn.position.y = BY - 0.6; g.add(kn); }
    }
    // çarpışma: gövde (zemin kapısı boşluklu), üst kat (balkon kapısı boşluklu), balkon, tepe
    const h = 0.15 / b.o;
    const cember = (r, y0, y1, bos, by, alt) => {
      const n = Math.max(24, Math.ceil(2 * PI * r * b.o / 0.26));
      for (let i = 0; i < n; i++) {
        const a = i / n * PI * 2, fark = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        const kapida = bos && fark * r < bos / 2 + h;
        kutu(b, Math.sin(a) * r, Math.cos(a) * r, h, h, kapida ? by : y0, y1, 'kule');
        if (kapida && alt) kutu(b, Math.sin(a) * r, Math.cos(a) * r, h, h, y0, alt, 'kule');
      }
    };
    cember(RI + h, 0, HG, KW, ES + KH, ES); cember(RU + h, HG, HU, UW, HG + UH);
    for (const [r, y0, y1, kapili] of P.dis || []) cember(r, y0, y1, kapili ? KW : 0, KH);   // dış kabuk (gövde içten geniş)
    alan(b, -P.BR - 0.4, P.BR + 0.4, -P.BR - 0.4, P.BR + 0.4, BY - 2.2, BY, 'kule', (lx, lz) => { const r = Math.hypot(lx, lz); return r < RU + 1.4 || r > P.BR + 0.25; });
    cember(P.BR + 0.05, BY, BY + 1.2);
    for (const [r0, r1, y0, y1] of P.catilar || []) alan(b, -r1, r1, -r1, r1, y0, y1, 'kule', (lx, lz) => { const r = Math.hypot(lx, lz); return r < r0 || r > r1; });   // kaide çatısı   // seyir balkonu dronun sığacağı kadar geniş (gerçekte daha dar)
    for (const [R, y0, y1] of P.tepe) alan(b, -R, R, -R, R, HU + y0, HU + y1, 'kule', (lx, lz) => Math.hypot(lx, lz) > R + 0.3);   // tepeye iniş: üstü düz
    // dış kabukta kapılar ve içerideki yatay yüzler
    const ek = (lx, ly, lz, hx, hy, hz, w) => { const [wx, wz] = donus(b, lx, lz); KAPI_A.push(new THREE.Vector4(wx, b.taban + ly * b.o, wz, Math.atan2(b.s, b.c))); KAPI_B.push(new THREE.Vector4(hx * b.o, hy * b.o, hz * b.o, w)); };
    ek(0, ES + KH / 2, P.kapiKes[0], KW / 2, KH / 2, P.kapiKes[1], 0); ek(0, HG + UH / 2 + 0.6, P.ustKes[0], UW / 2, UH / 2, P.ustKes[1], 0); ek(0, P.kes[1], 0, P.kes[0], P.kes[2], 0, 2);
    sahne.add(g); g.visible = false;
    b.tepe = HU;
    b.icinde = (p) => { const [lx, lz] = yerel(b, p.x, p.z), r = Math.hypot(lx, lz); return p.y > b.taban - 0.3 && p.y < b.taban + HU * b.o && r < (p.y > b.taban + HG * b.o ? RU : RI); };
    BINALAR.push(b);
    return b;
  }

  // dış kabuk malzemesine kapı deliği: dünya konumu kapı kutusunun içindeyse çizme
  function kapiKes(m) {
    if (!m || m.userData.kapiKes) return; m.userData.kapiKes = true;
    const N = KAPI_A.length; if (!N) return;
    const eski = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (eski) eski(sh, r);
      sh.uniforms.uKapiA = { value: KAPI_A }; sh.uniforms.uKapiB = { value: KAPI_B };
      sh.vertexShader = 'varying vec3 vKDunya;\nvarying float vKAlt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vKDunya = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vKAlt = normalize(mat3(modelMatrix) * objectNormal).y;');
      // w = 0: kapı (her şey delinir); w = 1: yalnız aşağı bakan yüzler; w = 2: silindir içindeki yatay yüzler
      sh.fragmentShader = `varying vec3 vKDunya;\nvarying float vKAlt;\nuniform vec4 uKapiA[${N}];\nuniform vec4 uKapiB[${N}];\n` + sh.fragmentShader.replace('void main() {',
        `void main() {\n  for (int i = 0; i < ${N}; i++) { vec3 d = vKDunya - uKapiA[i].xyz; float c = cos(uKapiA[i].w), s = sin(uKapiA[i].w); vec3 l = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c); bool ic = uKapiB[i].w > 1.5 ? (length(l.xz) < uKapiB[i].x && abs(l.y) < uKapiB[i].y && abs(vKAlt) > 0.5) : (all(lessThan(abs(l), uKapiB[i].xyz)) && (uKapiB[i].w < 0.5 || vKAlt < -0.5)); if (ic) discard; }`);
    };
    m.customProgramCacheKey = () => 'kapi' + N;
    m.needsUpdate = true;
  }

  /* ---------------- Yerebatan Sarnıcı ---------------- */
  const SARNIC_LL = [41.0088628, 28.9776419], AGIZ_LL = [41.0084795, 28.9783826];
  function sarnicYer() {
    if (!I.BOLGELER || !I.BOLGELER.length) return;
    const [cx, cz] = I.P(...SARNIC_LL), L = 138 * 0.15, W = 65 * 0.15;
    const s = { cx, cz, x0: cx - L / 2, x1: cx + L / 2, z0: cz - W / 2, z1: cz + W / 2, L, W };
    const bl = I.BOLGELER.find((q) => cx > q.x0 && cx < q.x1 && cz > q.z0 && cz < q.z1); if (!bl) return;
    const [ex, ez] = I.P(...AGIZ_LL), A = 2.5;
    const [gx, gz] = I.P(I.KUTU.lat1, I.KUTU.lon0);   // arazi ızgarasının başlangıcı (bölgeler buna 10 m katlarıyla oturur)
    let hx0 = gx + Math.floor((ex - gx) / A) * A, hz0 = gz + Math.floor((ez - gz) / A) * A;
    while (hz0 + A > s.z1 - 0.4) hz0 -= A; while (hx0 + A > s.x1 - 0.4) hx0 -= A;
    s.hx0 = hx0; s.hx1 = hx0 + A; s.hz0 = hz0; s.hz1 = hz0 + A;
    I.DELIKLER = [[s.hx0, s.hx1, s.hz0, s.hz1]];
    S = s;
  }
  function sarnicKur(sahne) {
    const s = S; let gmin = Infinity, gd = -Infinity;
    for (let x = s.x0 - 0.8; x <= s.x1 + 0.8; x += 0.5) for (let z = s.z0 - 0.8; z <= s.z1 + 0.8; z += 0.5) gmin = Math.min(gmin, I.zemin(x, z).y);
    for (const [x, z] of [[s.hx0, s.hz0], [s.hx1, s.hz0], [s.hx0, s.hz1], [s.hx1, s.hz1], [(s.hx0 + s.hx1) / 2, (s.hz0 + s.hz1) / 2]]) gd = Math.max(gd, I.zemin(x, z).y);
    s.tavan = gmin - 0.12; s.kemer = s.tavan - 0.24; s.taban = s.kemer - 1.3; s.gmin = gmin; s.gd = gd; s.su = s.taban + 0.1;
    // zemin sorgusu: ağızdan aşağısı ve yerin altı sarnıç tabanıdır
    I.yerAlti = (x, z, y) => {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return null;
      if (x > s.hx0 && x < s.hx1 && z > s.hz0 && z < s.hz1) return { y: s.taban, su: false };
      if (y != null && y < s.gmin - 0.1) return { y: s.taban, su: false };
      return null;
    };
    const g = new THREE.Group(); s.g = g; sahne.add(g); g.visible = false;
    const kut = []; s.kut = kut; s.ekli = false;
    const K = (x0, x1, z0, z1, y0, ust, ad, ek) => kut.push(Object.assign({ x0, x1, z0, z1, y0, ust, ad: ad || 'ev', icYapi: 'yerebatan' }, ek));
    const delikte = (x, z, p = 0) => x > s.hx0 - p && x < s.hx1 + p && z > s.hz0 - p && z < s.hz1 + p;

    // tuğla duvar dokusu: kör kemerler, yukarı doğru kararır
    const tugla = tuval(256, 128, (gc, w, h) => {
      gc.fillStyle = '#3a251a'; gc.fillRect(0, 0, w, h);
      for (let y = 0, j = 0; y < h; y += 8, j++) for (let x = -(j % 2) * 12; x < w; x += 24) { gc.fillStyle = `rgb(${82 + rnd() * 30},${46 + rnd() * 18},${32 + rnd() * 14})`; gc.fillRect(x + 1, y + 1, 22, 6); }
      gc.strokeStyle = 'rgba(30,18,10,.6)'; gc.lineWidth = 6;
      for (let x = 0; x < w; x += 64) { gc.beginPath(); gc.moveTo(x + 6, h); gc.lineTo(x + 6, h * 0.45); gc.arc(x + 32, h * 0.45, 26, PI, 0); gc.lineTo(x + 58, h); gc.stroke(); }
      const gr = gc.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,6,3,.7)'); gr.addColorStop(0.6, 'rgba(10,6,3,.15)'); gr.addColorStop(1, 'rgba(255,170,80,.15)');
      gc.fillStyle = gr; gc.fillRect(0, 0, w, h);
    });
    const mTugla = basic({ map: tugla });
    const Hs = s.tavan - s.taban;
    const T = Toplayici();
    const duvar = (ax, az, bx, bz, y0, y1) => { const L = Math.hypot(bx - ax, bz - az); dortgen(T, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [0, 0], [L / 1.2, 0], [L / 1.2, 1], [0, 1]); };
    duvar(s.x0, s.z0, s.x1, s.z0, s.taban, s.tavan); duvar(s.x1, s.z1, s.x0, s.z1, s.taban, s.tavan);
    duvar(s.x0, s.z1, s.x0, s.z0, s.taban, s.tavan); duvar(s.x1, s.z0, s.x1, s.z1, s.taban, s.tavan);
    // ağız kuyusu
    const ky = s.gd + 0.02;
    duvar(s.hx0, s.hz0, s.hx1, s.hz0, s.kemer, ky); duvar(s.hx1, s.hz1, s.hx0, s.hz1, s.kemer, ky);
    duvar(s.hx0, s.hz1, s.hx0, s.hz0, s.kemer, ky); duvar(s.hx1, s.hz0, s.hx1, s.hz1, s.kemer, ky);
    g.add(agYap(T, mTugla));
    // taban, su, kapatma tavanı (kuyu ağzı açık)
    const zemin = new THREE.Mesh(new THREE.PlaneGeometry(s.L, s.W), basic({ color: '#2a241e', side: THREE.FrontSide })); zemin.rotation.x = -PI / 2; zemin.position.set(s.cx, s.taban, s.cz); g.add(zemin);
    const dalga = tuval(256, 256, (gc, w, h) => {
      gc.fillStyle = '#1e4a48'; gc.fillRect(0, 0, w, h);
      gc.lineWidth = 1.5;
      for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 18; gc.strokeStyle = `rgba(255,${190 + rnd() * 40},130,${0.05 + rnd() * 0.09})`; gc.beginPath(); gc.arc(x, y, r, PI * (0.1 + rnd() * 0.3), PI * (0.6 + rnd() * 0.3)); gc.stroke(); }
    });
    dalga.repeat.set(s.L / 3, s.W / 3);
    const su = new THREE.Mesh(new THREE.PlaneGeometry(s.L, s.W), basic({ map: dalga, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.FrontSide }));
    su.rotation.x = -PI / 2; su.position.set(s.cx, s.su, s.cz); g.add(su); s.dalga = dalga;
    const mTavan = basic({ color: '#160f0a' });
    for (const [x0, x1, z0, z1] of [[s.x0, s.x1, s.z0, s.hz0], [s.x0, s.x1, s.hz1, s.z1], [s.x0, s.hx0, s.hz0, s.hz1], [s.hx1, s.x1, s.hz0, s.hz1]]) {
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mTavan); m.rotation.x = PI / 2; m.position.set((x0 + x1) / 2, s.tavan, (z0 + z1) / 2); g.add(m);
      K(x0, x1, z0, z1, s.kemer - 0.06, s.gmin - 0.13);   // tavan çarpışması (kalın: zemin sorgusu onu yer sanmasın)
    }
    // dış duvarlar (çarpışma)
    const yu = s.gmin - 0.13;
    K(s.x0 - 0.4, s.x0, s.z0 - 0.4, s.z1 + 0.4, s.taban - 0.3, yu); K(s.x1, s.x1 + 0.4, s.z0 - 0.4, s.z1 + 0.4, s.taban - 0.3, yu);
    K(s.x0, s.x1, s.z0 - 0.4, s.z0, s.taban - 0.3, yu); K(s.x0, s.x1, s.z1, s.z1 + 0.4, s.taban - 0.3, yu);
    // kuyu duvarları: üstte alçak korkuluk (merdiven tarafı, kuzey, açık)
    K(s.hx0 - 0.25, s.hx0, s.hz0, s.hz1, s.kemer, s.gd + 0.12, 'korkuluk'); K(s.hx1, s.hx1 + 0.25, s.hz0, s.hz1, s.kemer, s.gd + 0.12, 'korkuluk');
    K(s.hx0 - 0.25, s.hx1 + 0.25, s.hz1, s.hz1 + 0.25, s.kemer, s.gd + 0.12, 'korkuluk'); K(s.hx0 - 0.25, s.hx1 + 0.25, s.hz0 - 0.25, s.hz0, s.kemer, s.gd - 0.02);

    // sütunlar: 12 sıra × 28 (ağız kuyusunun altındakiler yok)
    const NX = 28, NZ = 12, sx = s.L / NX, sz = s.W / NZ, hc = s.kemer - s.taban;
    const kol = tuval(32, 256, (gc, w, h) => {
      const gr = gc.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3d2f26'); gr.addColorStop(0.55, '#8a6a52'); gr.addColorStop(0.92, '#e8b27a'); gr.addColorStop(1, '#ffd8a0');
      gc.fillStyle = gr; gc.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { gc.fillStyle = `rgba(0,0,0,${rnd() * 0.15})`; gc.fillRect(rnd() * w, rnd() * h, 2, 4); }
    }, false);
    const yerler = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = s.x0 + sx * (i + 0.5), z = s.z0 + sz * (j + 0.5);
      if (delikte(x, z, 0.15)) continue;
      yerler.push([x, z, i, j]);
    }
    s.AGLAYAN = [13, 8]; s.MEDUSA = [[0, 0], [1, 0]];
    const kolG = new THREE.CylinderGeometry(0.052, 0.062, hc, 10, 1, true); kolG.translate(0, hc / 2, 0);
    const kolM = new THREE.InstancedMesh(kolG, basic({ map: kol, side: THREE.FrontSide }), yerler.length);
    const basG = new THREE.BoxGeometry(0.17, 0.08, 0.17), basM = new THREE.InstancedMesh(basG, basic({ color: '#4a3a2e', side: THREE.FrontSide }), yerler.length * 2);
    const o = new THREE.Object3D(), renk = new THREE.Color();
    yerler.forEach(([x, z, i, j], k) => {
      o.position.set(x, s.taban, z); o.rotation.set(0, rnd() * PI, 0); o.scale.set(1, 1, 1); o.updateMatrix(); kolM.setMatrixAt(k, o.matrix);
      const v = 0.82 + rnd() * 0.25; renk.setRGB(v, v * (0.95 + rnd() * 0.08), v * 0.95); kolM.setColorAt(k, renk);
      o.position.set(x, s.kemer - 0.04, z); o.rotation.set(0, 0, 0); o.updateMatrix(); basM.setMatrixAt(k * 2, o.matrix);
      o.position.set(x, s.taban + 0.03, z); o.scale.set(0.9, 0.75, 0.9); o.updateMatrix(); basM.setMatrixAt(k * 2 + 1, o.matrix);
      K(x - 0.07, x + 0.07, z - 0.07, z + 0.07, s.taban - 0.1, s.kemer + 0.05, 'direk');
    });
    g.add(kolM, basM);
    // ağlayan sütun: göz ve damla oymaları, ıslak parıltı
    {
      const [i, j] = s.AGLAYAN, x = s.x0 + sx * (i + 0.5), z = s.z0 + sz * (j + 0.5);
      const ad = tuval(64, 256, (gc, w, h) => {
        gc.fillStyle = '#6b5a4c'; gc.fillRect(0, 0, w, h);
        for (let y = 8; y < h; y += 18) for (let x2 = (y / 18 % 2) * 8; x2 < w; x2 += 16) {
          gc.fillStyle = '#3a2e26'; gc.beginPath(); gc.ellipse(x2 + 4, y, 4, 7, 0, 0, PI * 2); gc.fill();
          gc.fillStyle = 'rgba(255,220,170,.55)'; gc.beginPath(); gc.ellipse(x2 + 3, y - 2, 1.4, 2.4, 0, 0, PI * 2); gc.fill();
        }
        const gr = gc.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(255,190,120,.35)'); gc.fillStyle = gr; gc.fillRect(0, 0, w, h);
      }, false);
      ad.wrapS = THREE.RepeatWrapping; ad.repeat.set(3, 1);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, hc, 12, 1, true), basic({ map: ad, side: THREE.FrontSide })); m.position.set(x, s.taban + hc / 2, z); g.add(m);
      s.aglayan = [x, z];
    }
    // Medusa başları: kuzeybatı köşesinde iki sütun kaidesi (biri yan, biri ters)
    {
      const md = tuval(128, 128, (gc, w) => {
        gc.fillStyle = '#7d7262'; gc.fillRect(0, 0, w, w);
        gc.strokeStyle = '#4a4034'; gc.lineWidth = 3;
        for (let k = 0; k < 14; k++) {   // yılan saçlar
          const a = PI + k / 13 * PI, r0 = 34, r1 = 60;
          gc.beginPath(); gc.moveTo(64 + Math.cos(a) * r0, 70 + Math.sin(a) * r0);
          gc.quadraticCurveTo(64 + Math.cos(a + 0.25) * (r0 + 14), 70 + Math.sin(a + 0.25) * (r0 + 14), 64 + Math.cos(a) * r1, 70 + Math.sin(a) * r1); gc.stroke();
          gc.fillStyle = '#4a4034'; gc.beginPath(); gc.arc(64 + Math.cos(a) * r1, 70 + Math.sin(a) * r1, 3.5, 0, PI * 2); gc.fill();
        }
        for (const sg of [-1, 1]) { gc.beginPath(); gc.moveTo(64 + sg * 30, 70); gc.quadraticCurveTo(64 + sg * 52, 92, 64 + sg * 40, 116); gc.stroke(); }
        const gr = gc.createRadialGradient(60, 66, 6, 64, 74, 40); gr.addColorStop(0, '#b9ae98'); gr.addColorStop(1, '#8a7f6c');
        gc.fillStyle = gr; gc.beginPath(); gc.ellipse(64, 74, 28, 36, 0, 0, PI * 2); gc.fill();
        gc.fillStyle = '#3e352b';
        for (const sg of [-1, 1]) { gc.beginPath(); gc.ellipse(64 + sg * 11, 66, 7, 3.5, 0, 0, PI * 2); gc.fill(); }
        gc.strokeStyle = '#5a4e40'; gc.lineWidth = 2; gc.beginPath(); gc.moveTo(64, 68); gc.lineTo(61, 84); gc.lineTo(66, 85); gc.stroke();
        gc.beginPath(); gc.moveTo(55, 95); gc.quadraticCurveTo(64, 100, 73, 95); gc.stroke();
        gc.beginPath(); gc.moveTo(52, 57); gc.lineTo(60, 55); gc.moveTo(68, 55); gc.lineTo(76, 57); gc.stroke();
      }, false);
      const mm = basic({ map: md, side: THREE.FrontSide }), mY = basic({ color: '#7d7262', side: THREE.FrontSide });
      const haleDoku = tuval(64, 64, (gc, w) => { const gr = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, w, w); }, false);
      s.medusa = [];
      s.MEDUSA.forEach(([i, j], k) => {
        const x = s.x0 + sx * (i + 0.5), z = s.z0 + sz * (j + 0.5);
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), [mm, mm, mY, mY, mm, mm]);
        m.position.set(x, s.taban + 0.21, z);
        if (k === 0) m.rotation.set(0, 0, PI / 2); else m.rotation.set(0, 0, PI);   // biri yan yatık, biri baş aşağı
        g.add(m); s.medusa.push([x, z]);
        K(x - 0.22, x + 0.22, z - 0.22, z + 0.22, s.taban - 0.1, s.taban + 0.42, 'direk');
        // kullanıcı (7 Ara 2026): "Medusa başını göremedim" → sıcak ışıkla aydınlat: tabanda ışık havuzu, arkada hale
        const hale = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: haleDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb066' }));
        hale.rotation.x = -PI / 2; hale.position.set(x, s.taban + 0.012, z); g.add(hale);
        for (const a of [0, PI / 2]) { const h2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: haleDoku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ff9a4a', opacity: 0.55, side: THREE.DoubleSide })); h2.position.set(x, s.taban + 0.3, z); h2.rotation.y = a; g.add(h2); }
      });
      // yol gösterici: merdiven dibinden Medusa'ya yerde turuncu ışık noktaları ve tabela
      if (s.hx0 != null) {
        const bx = (s.hx0 + s.hx1) / 2, bz = (s.hz0 + s.hz1) / 2, [tx, tz] = s.medusa[0];
        const L = Math.hypot(tx - bx, tz - bz), n = Math.max(2, Math.floor(L / 0.7));
        const nm = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 10), new THREE.MeshBasicMaterial({ color: '#ffb36b' }), n);
        for (let i = 1; i <= n; i++) { const u = i / (n + 1); o.position.set(bx + (tx - bx) * u, s.taban + 0.015, bz + (tz - bz) * u); o.rotation.set(-PI / 2, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); nm.setMatrixAt(i - 1, o.matrix); }
        g.add(nm);
        const tb = tuval(256, 96, (gc, w, h) => { gc.fillStyle = '#2b2016'; gc.fillRect(0, 0, w, h); gc.strokeStyle = '#c9a24a'; gc.lineWidth = 4; gc.strokeRect(4, 4, w - 8, h - 8); gc.fillStyle = '#f3dca0'; gc.font = 'bold 40px serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.fillText('MEDUSA  →', w / 2, h / 2 + 2); }, false);
        const yaw = Math.atan2(-(tz - bz), tx - bx), u0 = Math.min(1.4, L * 0.3) / L;
        const px = bx + (tx - bx) * u0, pz = bz + (tz - bz) * u0;
        const dk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), basic({ color: '#3a2e24' })); dk.position.set(px, s.taban + 0.25, pz); g.add(dk);
        const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), basic({ map: tb, side: THREE.FrontSide })); tm.position.set(px - Math.cos(yaw) * 0.02, s.taban + 0.56, pz + Math.sin(yaw) * 0.02); tm.rotation.y = yaw - PI / 2; g.add(tm);
        const ar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.19, 0.02), basic({ color: '#2b2016' })); ar.position.set(px, s.taban + 0.56, pz); ar.rotation.y = yaw - PI / 2; g.add(ar);
      }
    }
    // tonozlar: her açıklıkta kubbemsi kemer (yan yana gelince çapraz tonoz görünür)
    {
      const r = Math.hypot(sx, sz) / 2, caps = [];
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        const x = s.x0 + sx * i, z = s.z0 + sz * j;
        if (delikte(x, z, r * 0.9)) continue;
        caps.push([x, z]);
      }
      const cg = new THREE.SphereGeometry(r, 10, 4, 0, PI * 2, 0, PI / 2);
      const cc = []; const pa = cg.attributes.position;
      for (let i = 0; i < pa.count; i++) { const h = pa.getY(i) / r, v = Math.max(0, 0.62 - h * 0.6); cc.push(0.2 * v + 0.02, 0.095 * v + 0.012, 0.055 * v + 0.008); }
      cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
      const cm = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), caps.length);
      caps.forEach(([x, z], k) => { o.position.set(x, s.kemer, z); o.rotation.set(0, 0, 0); o.scale.set(1, (s.tavan - s.kemer - 0.02) / r, 1); o.updateMatrix(); cm.setMatrixAt(k, o.matrix); });
      g.add(cm);
    }
    // sütun diplerinde sıcak ışık (sarnıcın bilinen görüntüsü)
    {
      const pos = []; for (const [x, z] of yerler) pos.push(x, s.su + 0.02, z);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ map: isikNoktasi(), size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ff9a40', opacity: 0.55 });
      g.add(new THREE.Points(pg, pm));
    }
    // ahşap yürüme yolu: boyuna ana yol, kuyudan iniş kolu, Medusa'ya giden kol (üstüne konulabilir)
    {
      const yy = s.taban + 0.24, mA = basic({ color: '#6e4b2f' }), mK = basic({ color: '#3b2a1c' });
      const hx = s.x0 + sx * Math.round(((s.hx0 + s.hx1) / 2 - s.x0) / sx);   // iki sütun sırasının arası
      const yollar = [[s.x0 + 0.4, s.x1 - 0.4, s.cz - 0.16, s.cz + 0.16], [hx - 0.16, hx + 0.16, s.cz, s.hz0 + 0.3], [s.x0 + sx - 0.16, s.x0 + sx + 0.16, s.z0 + 0.3, s.cz]];
      for (const [x0, x1, z0, z1] of yollar) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.03, z1 - z0), mA); m.position.set((x0 + x1) / 2, yy - 0.015, (z0 + z1) / 2); g.add(m);
        K(x0, x1, z0, z1, yy - 0.05, yy, 'iskele', { yok: true, zemin: true });
        // korkuluk tutamakları
        const uzX = x1 - x0 > z1 - z0;
        for (const sg of [-1, 1]) {
          const r = new THREE.Mesh(new THREE.BoxGeometry(uzX ? x1 - x0 : 0.012, 0.012, uzX ? 0.012 : z1 - z0), mK);
          r.position.set(uzX ? (x0 + x1) / 2 : (sg < 0 ? x0 : x1), yy + 0.1, uzX ? (sg < 0 ? z0 : z1) : (z0 + z1) / 2); g.add(r);
        }
      }
      // kuyudaki merdiven: yerden yürüme yoluna
      const n = 14, z0 = s.hz0 + 0.2, z1 = s.hz1 - 0.15, y0 = s.gd, y1 = yy;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, (z1 - z0) / n + 0.02), mA);
        st.position.set(s.hx0 + 0.35, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t); g.add(st);
      }
      for (const dx of [0.07, 0.63]) {   // merdiven yan kirişleri
        const L = Math.hypot(z1 - z0, y1 - y0), k = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, L), mK);
        k.position.set(s.hx0 + dx, (y0 + y1) / 2 - 0.02, (z0 + z1) / 2); k.rotation.x = Math.atan2(y0 - y1, z1 - z0); g.add(k);
      }
      s.hx = hx;
    }
    // sazan balıkları
    {
      const fg = new THREE.ConeGeometry(0.022, 0.11, 6); fg.rotateZ(-PI / 2);
      const n = tam() ? 18 : 10, fm = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), n);
      s.baliklar = [];
      for (let k = 0; k < n; k++) {
        const b = { cx: s.x0 + 1 + rnd() * (s.L - 2), cz: s.z0 + 0.6 + rnd() * (s.W - 1.2), rx: 0.4 + rnd() * 1.2, rz: 0.2 + rnd() * 0.6, h: rnd() * 6, w: (0.25 + rnd() * 0.3) * (rnd() < 0.5 ? -1 : 1) };
        s.baliklar.push(b); renk.set(k % 3 ? '#e07a2e' : '#9a8f80'); fm.setColorAt(k, renk);
      }
      s.balikM = fm; fm.userData.dinamik = true; g.add(fm);
    }
    // sokaktaki ağız: tabela ve korkuluk
    {
      const mT = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.85 }), mD = new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.6, metalness: 0.4 });
      for (const [x, z] of [[s.hx0 - 0.1, s.hz0 - 0.1], [s.hx1 + 0.1, s.hz0 - 0.1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), mT); p.position.set(x, s.gd + 0.4, z); sahne.add(p); }
      const lev = tuval(512, 96, (gc, w, h) => {
        gc.fillStyle = '#1f3b33'; gc.fillRect(0, 0, w, h); gc.strokeStyle = '#c9a548'; gc.lineWidth = 6; gc.strokeRect(6, 6, w - 12, h - 12);
        gc.fillStyle = '#f2ede2'; gc.font = 'bold 44px sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.fillText('YEREBATAN SARNICI', w / 2, h / 2 + 2);
      }, false);
      const tb = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.47), new THREE.MeshStandardMaterial({ map: lev, roughness: 0.7, side: THREE.DoubleSide }));
      tb.position.set((s.hx0 + s.hx1) / 2, s.gd + 0.92, s.hz0 - 0.1); sahne.add(tb);
      const ust = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 0.18), mT); ust.position.set((s.hx0 + s.hx1) / 2, s.gd + 0.66, s.hz0 - 0.1); sahne.add(ust);
      const kp = []; const ek = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); for (let t = 0; t <= L; t += 0.3) kp.push([x0 + (x1 - x0) * t / L, z0 + (z1 - z0) * t / L]); };
      ek(s.hx0 - 0.1, s.hz0, s.hx0 - 0.1, s.hz1 + 0.1); ek(s.hx1 + 0.1, s.hz0, s.hx1 + 0.1, s.hz1 + 0.1); ek(s.hx0 - 0.1, s.hz1 + 0.1, s.hx1 + 0.1, s.hz1 + 0.1);
      const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.12, 0.025), mD, kp.length);
      kp.forEach(([x, z], k) => { o.position.set(x, s.gd + 0.06, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); dm.setMatrixAt(k, o.matrix); });
      sahne.add(dm);
      for (const [x0, z0, x1, z1] of [[s.hx0 - 0.1, s.hz0, s.hx0 - 0.1, s.hz1 + 0.1], [s.hx1 + 0.1, s.hz0, s.hx1 + 0.1, s.hz1 + 0.1], [s.hx0 - 0.1, s.hz1 + 0.1, s.hx1 + 0.1, s.hz1 + 0.1]]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.025, 0.02, Math.abs(z1 - z0) + 0.025), mD); r.position.set((x0 + x1) / 2, s.gd + 0.12, (z0 + z1) / 2); sahne.add(r);
      }
      K(s.hx0 - 0.1, s.hx1 + 0.1, s.hz0 - 0.18, s.hz0 - 0.02, s.gd + 0.62, s.gd + 1.16, 'pano');   // tabela
      K(s.hx0 - 0.17, s.hx0 - 0.03, s.hz0 - 0.17, s.hz0 - 0.03, s.gd - 0.1, s.gd + 0.8, 'pano'); K(s.hx1 + 0.03, s.hx1 + 0.17, s.hz0 - 0.17, s.hz0 - 0.03, s.gd - 0.1, s.gd + 0.8, 'pano');
      for (const k of kut.slice(-3)) KUT.push(k);   // tabela her zaman çarpışır
      kut.splice(-3, 3);
    }
    s.icinde = (p) => p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 && p.y < s.gmin - 0.05;
    I.YER.ic_yerebatan = { x: s.cx, z: s.cz, yuk: s.gmin };
    I.KARTLAR.push({ id: 'ic_yerebatan', gizli: true, ad: 'Yerebatan Sarnıcı', yil: '532', r: 1, kosul: (p) => s.icinde(p),
      metin: 'Bizans imparatoru I. Justinianus 532\'de yaptırdı. 336 sütun 12 sıra hâlinde dizilir; her biri 9 metre boyunda. Sarnıç 138 × 65 metre, 80.000 metreküp kadar su alabilir. Kuzeybatı köşesinde iki sütunun kaidesi Medusa başıdır: biri yan yatık, biri baş aşağı konmuş. Göz ve damla oymalı bir sütuna da "Ağlayan Sütun" denir.',
      benzetme: 'Apartmanların çatısındaki su deposu gibi, ama yerin altında ve bir futbol sahasından büyük: şehre kuraklıkta su yetsin diye.',
      soru: 'Yerebatan Sarnıcı\'nda kaç sütun vardır?', siklar: ['336', '36', '3.360'], dogru: 0 });
  }

  /* ---------------- iç mekân kartları ---------------- */
  const KART = {
    beyazit: { ad: 'Beyazıt Kulesi (iç)', yil: '85 metre',
      metin: 'Ahşap evlerin çok olduğu eski İstanbul\'da bekçiler bu kulenin tepesinden bütün şehri gözlerdi. Yangın görünce gündüz sepet, gece fener asarak hangi semtte yangın çıktığını haber verirlerdi. Kule 85 metre; içinde yukarı dolanan merdiven var.',
      benzetme: 'Kule, şehrin gözü gibi: yükseğe çıkan bekçi, sokaktan görünmeyen dumanı ilk o görürdü.',
      soru: 'Bekçiler gece yangını nasıl haber verirdi?', siklar: ['Fener asarak', 'Davul çalarak', 'Güvercin uçurarak'], dogru: 0 },
    camlicakule: { ad: 'Çamlıca Kulesi (iç)', yil: '369 metre',
      metin: 'Anteniyle birlikte yerden 369 metre; tepenin kendisi de 218 metre olduğu için deniz seviyesinden 587 metreye ulaşır. Tepede dağınık duran eski anten kulelerinin yerini almak için yapıldı ve 2021\'de açıldı. Seyir terasları yaklaşık 150 metre yükseklikte.',
      benzetme: 'Kulenin başı bir lale gibi açılır; anteni de lalenin sapı gibi göğe uzanır. Yayın sinyalleri ise oradan şehre su gibi yayılır.',
      soru: 'Çamlıca Kulesi anteniyle birlikte yerden yaklaşık kaç metre?', siklar: ['369 metre', '85 metre', '1000 metre'], dogru: 0 },
    camlica: { ad: 'Büyük Çamlıca Camii (iç)', yil: '72 metrelik kubbe',
      metin: 'Türkiye\'nin en büyük camisi; 2019\'da ibadete açıldı. Ana kubbe yerden 72 metre yüksekte, çapı 34 metre. Dört minaresi 107,1 metre: bu sayı 1071 Malazgirt Zaferi\'ni hatırlatır. Avludaki iki minare 90 metre.',
      benzetme: 'Kubbe bir gökyüzü kubbesi gibi: altında on binlerce kişi aynı anda saf tutabilir.',
      soru: 'Dört büyük minarenin 107,1 metre olması neyi hatırlatır?', siklar: ['1071 Malazgirt Zaferi', '1453 İstanbul\'un fethi', '1923 Cumhuriyet'], dogru: 0 },
    sultanahmet: { ad: 'Sultanahmet Camii (iç)', yil: 'İznik çinileri',
      metin: 'İçerisi 20.000\'den fazla el yapımı İznik çinisiyle kaplı; mavi tonlar ağır bastığı için Avrupalılar bu camiye "Mavi Cami" der. 260 kadar pencereden süzülen ışık kubbenin altını aydınlatır. Kubbeyi dört dev "fil ayağı" taşır. Mimarı Sedefkâr Mehmed Ağa, Mimar Sinan\'ın öğrencisiydi.',
      benzetme: 'Fil ayakları bir masanın dört bacağı gibi: kubbenin bütün ağırlığı bu dört ayağa iner, duvarlar da pencerelerle dolabilir.',
      soru: 'Sultanahmet Camii\'ne neden "Mavi Cami" denir?', siklar: ['İçindeki mavi tonlu İznik çinileri yüzünden', 'Kubbesi maviye boyandığı için', 'Denize en yakın cami olduğu için'], dogru: 0 },
    ayasofya: { ad: 'Ayasofya (iç)', yil: '40 pencere',
      metin: 'Ana kubbe yerden 55 metre kadar yüksekte, çapı 31 metreyi aşar. Kubbenin eteğindeki 40 pencere ışığı öyle alır ki kubbe havada duruyormuş gibi görünür; Bizans tarihçisi Prokopios onu "gökten altın bir zincirle asılı" diye anlatmış. Duvarlardaki 8 büyük yuvarlak levhayı 19. yüzyılda hattat Kazasker Mustafa İzzet Efendi yazdı: Allah, Hz. Muhammed, dört halife ile Hz. Hasan ve Hz. Hüseyin\'in adları. Halının sıraları binaya değil kıbleye dönüktür; bu yüzden çapraz durur.',
      benzetme: 'Pencere halkası, kubbenin altına konmuş ışıktan bir yüzük gibi: taşın ağırlığı görünmez olur.',
      soru: 'Ayasofya kubbesinin eteğinde kaç pencere vardır?', siklar: ['40', '4', '400'], dogru: 0 },
    yenicami: { ad: 'Yeni Cami (iç)', yil: '1665',
      metin: 'Eminönü\'nde, Haliç\'in ağzında duran Yeni Cami\'nin yapımı 1597\'de Safiye Sultan\'ın emriyle başladı, Turhan Hatice Sultan döneminde 1665\'te bitti; bu yüzden aradan geçen 68 yıl boyunca halk ona hep "yeni" dedi. İçi İznik çinileriyle süslü; ana kubbeyi dört yarım kubbe ve dört fil ayağı taşır. Avlusunun ortasında şadırvan, yanında Mısır Çarşısı vardır.',
      benzetme: 'Yarım kubbeler ana kubbenin omuzları gibi: ağırlığı dört yana dağıtır, ortadaki büyük kubbe de rahatça havada durur.',
      soru: 'Yeni Cami\'nin yapımı yaklaşık kaç yıl sürmüştür?', siklar: ['68 yıl', '6 yıl', '600 yıl'], dogru: 0 },
    fatih: { ad: 'Fatih Camii (iç)', yil: '1771',
      metin: 'İstanbul\'un fethinden sonra Fatih Sultan Mehmet\'in yaptırdığı ilk büyük külliyenin camisi; ilk yapı 1463–1470 arasında Atik Sinan tarafından inşa edildi. 1766 depreminde yıkıldı, Sultan III. Mustafa döneminde 1771\'de bugünkü haliyle, ana kubbe ve dört yarım kubbeyle yeniden yapıldı. Çevresinde medreseler, şifahane ve aşevinden oluşan büyük bir külliye vardı.',
      benzetme: 'Külliye bir mahallenin kalbi gibi: ortada cami, çevresinde okul, hastane ve aşevi; insanlar ibadet ederken öğrenir, tedavi olur ve doyardı.',
      soru: 'Fatih Camii\'nin bugünkü yapısı hangi yıl tamamlandı?', siklar: ['1771', '1453', '1923'], dogru: 0 },
    yavuzselim: { ad: 'Yavuz Sultan Selim Camii (iç)', yil: '1522',
      metin: 'Kanuni Sultan Süleyman\'ın babası Yavuz Sultan Selim adına yaptırdığı cami, Haliç\'e bakan beşinci tepededir ve 1522\'de tamamlandı. Ana mekânı tek bir büyük kubbe örter; kubbe fil ayaklarına değil, doğrudan dört duvara oturur. İki yanında misafirlerin kaldığı tabhane odaları, bahçesinde de Yavuz Sultan Selim\'in türbesi vardır.',
      benzetme: 'Kubbe kare bir kutunun üstüne kapatılmış dev bir kâse gibi: arada direk olmadığı için içerisi tek, ferah bir salon olur.',
      soru: 'Yavuz Sultan Selim Camii\'ni kim yaptırmıştır?', siklar: ['Kanuni Sultan Süleyman', 'Fatih Sultan Mehmet', 'II. Abdülhamid'], dogru: 0 },
    sehzade: { ad: 'Şehzade Camii (iç)', yil: '1548',
      metin: 'Kanuni Sultan Süleyman, 22 yaşında ölen oğlu Şehzade Mehmed için yaptırdı; 1543\'te başlanan cami 1548\'de bitti. Mimar Sinan bu camiye "çıraklık eserim" der. Ana kubbeyi dört yarım kubbe ve dört fil ayağı taşır: plan iki eksende de aynıdır, yukarıdan bakınca bir yonca yaprağını andırır. Çift şerefeli iki minaresi kabartma süslemeleriyle ünlüdür.',
      benzetme: 'Dört yarım kubbe, ortadaki kubbeyi dört yandan omuzlayan dört kardeş gibi: yük her yöne eşit dağılır, salon da her yönden aynı genişlikte olur.',
      soru: 'Mimar Sinan hangi camiye "çıraklık eserim" demiştir?', siklar: ['Şehzade Camii', 'Selimiye Camii', 'Süleymaniye Camii'], dogru: 0 },
    beyazitcami: { ad: 'Beyazıt Camii (iç)', yil: '1506',
      metin: 'Sultan II. Bayezid\'in yaptırdığı cami 1506\'da tamamlandı; İstanbul\'da bugün ayakta duran en eski sultan camisidir. Ana kubbeyi kıble yönünde ve arkada birer yarım kubbe taşır; iki yanında misafirlerin kaldığı tabhane kanatları vardır, minareler bu kanatların uçlarında, birbirinden 80 metre kadar uzaktadır. Halk ona "Güvercinli Cami" de der: avlusu yüzyıllardır güvercinlerle doludur.',
      benzetme: 'Uzak duran iki minare, caminin iki yana açılmış kolları gibi: aradaki kanatlarla birlikte meydanı kucaklar.',
      soru: 'Beyazıt Camii\'ni hangi padişah yaptırmıştır?', siklar: ['II. Bayezid', 'Kanuni Sultan Süleyman', 'Fatih Sultan Mehmet'], dogru: 0 },
    nuruosmaniye: { ad: 'Nuruosmaniye Camii (iç)', yil: '1755',
      metin: 'Sultan I. Mahmud başlattı, kardeşi III. Osman 1755\'te bitirdi; caminin adı ondan gelir: "Osman\'ın nuru". İstanbul\'un ilk barok camisidir. 25 metreyi aşan tek kubbe dört büyük kemere oturur, salonda tek bir ayak bile yoktur. Yüzlerce pencereden giren ışık içeriyi aydınlatır; Kapalıçarşı\'nın kapılarından biri caminin avlusuna açılır.',
      benzetme: 'Kubbe dört kemerin üstünde, dört ayaklı bir masanın tablası gibi durur: masanın ortasında ayak olmadığı için altı bomboştur.',
      soru: 'Nuruosmaniye Camii hangi mimari üslubun İstanbul\'daki ilk camisidir?', siklar: ['Barok', 'Selçuklu', 'Gotik'], dogru: 0 },
    laleli: { ad: 'Laleli Camii (iç)', yil: '1763',
      metin: 'Sultan III. Mustafa yaptırdı, 1763\'te tamamlandı; mimarı Mehmed Tahir Ağa\'dır. Cami, altında dükkânlar ve büyük bir çarşı bulunan yüksek bir sekinin üstündedir: dükkânların kirası caminin giderlerini karşılardı. Kubbe yan duvarlara gömülü sekiz ayağa oturur, duvarlar renkli mermerlerle kaplıdır.',
      benzetme: 'Cami, alt katı dükkân üst katı ev olan bir bina gibi: alttaki çarşı, üstteki caminin masraflarını öder.',
      soru: 'Laleli Camii\'nin altında ne vardır?', siklar: ['Dükkânlar ve çarşı', 'Bir sarnıç', 'Tren istasyonu'], dogru: 0 },
    kilicalipasa: { ad: 'Kılıç Ali Paşa Camii (iç)', yil: '1580',
      metin: 'Mimar Sinan, donanma komutanı (Kaptan-ı Derya) Kılıç Ali Paşa için yaptı. Ortadaki kubbe, kıble yönünde ve kapı yönünde birer yarım kubbeyle uzar; bu plan Ayasofya\'yı küçültülmüş gibi andırır. Mihrabın çevresi İznik çinileriyle kaplıdır.',
      benzetme: 'Büyük bir binanın maketini yapmak gibi: Sinan, Ayasofya\'nın planını alıp daha küçük ölçüde yeniden kurdu.',
      soru: 'Kılıç Ali Paşa Camii\'nin planı hangi yapıyı andırır?', siklar: ['Ayasofya', 'Galata Kulesi', 'Topkapı Sarayı'], dogru: 0 },
    ayairini: { ad: 'Aya İrini (iç)', yil: '548',
      metin: 'İstanbul\'un ilk kiliselerinden biri; adı "İlahi Barış" demektir. Konstantin döneminde yapıldı, 532\'deki Nika ayaklanmasında yandı, İmparator Justinianus 548\'de bugünkü haliyle yeniden yaptırdı. 15 metrelik ana kubbede 20 pencere var. Doğudaki apsiste basamak basamak yükselen din adamı sıraları (synthronon) şehirde ayakta kalan tek örnektir; yarım kubbedeki büyük haç 8. yüzyıldan kalma. Fetihten sonra camiye çevrilmedi: yeniçerilerin cephaneliği, sonra müze oldu. Bugün müze ve konser salonu.',
      benzetme: 'Ayasofya\'nın küçük kız kardeşi gibi: aynı imparator, aynı yüzyıl, ama süs yerine sadelik; içerisi sesin çok güzel yankılandığı bir salon olduğu için bugün konserler burada verilir.',
      soru: 'Aya İrini fetihten sonra uzun süre ne olarak kullanıldı?', siklar: ['Cephanelik ve müze', 'Cami', 'Hamam'], dogru: 0 },
    kucukayasofya: { ad: 'Küçük Ayasofya Camii (iç)', yil: '536',
      metin: 'İmparator Justinianus döneminde, Ayasofya\'dan kısa süre önce kilise olarak yapıldı. 1500\'lerin başında, II. Bayezid döneminde Kapıağası Hüseyin Ağa camiye çevirdi. Kubbe sekiz ayağa oturur, iki katlı galeriler salonu çevreler.',
      benzetme: 'Ablası değil küçük kardeşi gibi anılır ama aslında Ayasofya\'dan önce yapılmıştır: adı boyundan gelir, yaşından değil.',
      soru: 'Küçük Ayasofya ilk yapıldığında neydi?', siklar: ['Kilise', 'Saray', 'Hamam'], dogru: 0 },
    mihrimahedirnekapi: { ad: 'Mihrimah Sultan Camii, Edirnekapı (iç)', yil: '1560\'lar',
      metin: 'Mimar Sinan, Kanuni Sultan Süleyman\'ın kızı Mihrimah Sultan için yaptı. Tek büyük kubbe dört kemere oturur, kemerlerin altındaki duvarlar sıra sıra pencerelerle doludur; bu yüzden içerisi gün boyu ışıkla dolar.',
      benzetme: 'Duvarları camdan bir fener gibi: taş bir kubbenin altında güneş her yönden içeri girer.',
      soru: 'Bu camiyi kimin için Mimar Sinan yaptı?', siklar: ['Mihrimah Sultan', 'Hürrem Sultan', 'Kösem Sultan'], dogru: 0 },
    rustempasa: { ad: 'Rüstem Paşa Camii (iç)', yil: '1563',
      metin: 'Mimar Sinan, sadrazam Rüstem Paşa için yaptı. İç duvarlar, ayaklar ve mihrap İznik çinileriyle kaplıdır: lale, karanfil, sümbül ve gül desenleri. İstanbul\'da bu kadar çok çini kullanılan cami azdır.',
      benzetme: 'Bir çiçek bahçesinin içinde namaz kılmak gibi: çiçekler toprakta değil, duvarlardaki çinilerde açar.',
      soru: 'Rüstem Paşa Camii en çok neyiyle ünlüdür?', siklar: ['İznik çinileri', 'Altı minaresi', 'Saat kulesi'], dogru: 0 },
    nusretiye: { ad: 'Nusretiye Camii (iç)', yil: '1826',
      metin: 'Sultan II. Mahmud yaptırdı, mimarı Krikor Balyan. Kubbe dört büyük kemere oturur. Duvarları beş sıra pencere deler, mihrap ise yarım kubbeli bir çıkıntının içindedir. Hatları Mustafa Râkım, Mehmed Hâşim ve Recâi Şâkir yazmıştır.',
      benzetme: 'Osmanlı mimarisi burada Avrupa\'nın barok süslemesiyle buluşur: eski bir dilin yeni kelimeler öğrenmesi gibi.',
      soru: 'Nusretiye Camii\'nin mimarı kim?', siklar: ['Krikor Balyan', 'Mimar Sinan', 'Sedefkâr Mehmed Ağa'], dogru: 0 },
    ortakoy: { ad: 'Ortaköy Camii (iç)', yil: '1854–1856',
      metin: 'Sultan Abdülmecid yaptırdı, mimarı Nigoğos Balyan. Kare harimi tek kubbe örter. Duvarlar kırmızı ve beyaz damarlı pembe taş taklidi sıvayla kaplı. Mermer mihrap Empire üslubunda, mermer minber pembe taşlarla süslü. Duvardaki dört halife (çehâryâr) levhalarını ve minberin üstündeki kelime-i tevhidi Sultan Abdülmecid, diğer levhaları Ali Haydar Bey yazdı.',
      benzetme: 'Geniş ve yüksek pencereleri yüzünden içerisi bir fener gibidir: Boğaz\'ın ışığı duvarlarda dolaşır.',
      soru: 'Ortaköy Camii\'ndeki bazı hat levhalarını kim yazdı?', siklar: ['Sultan Abdülmecid', 'Mimar Sinan', 'Fatih Sultan Mehmed'], dogru: 0 },
    mihrimah: { ad: 'Mihrimah Sultan Camii, Üsküdar (iç)', yil: '1548',
      metin: 'Mimar Sinan\'ın ilk büyük işlerinden. Ortadaki kubbe kıble yönünde ve iki yanda yarım kubbelerle genişler. Caminin önünde iskeleye bakan geniş bir son cemaat yeri ve büyük bir şadırvan vardır.',
      benzetme: 'Yarım kubbeler bir çadırın yan kanatları gibi: ortadaki büyük kubbenin altını üç yöne doğru açar.',
      soru: 'Üsküdar\'daki bu camiye halk arasında ne denir?', siklar: ['İskele Camii', 'Çinili Camii', 'Mavi Cami'], dogru: 0 },
    semsipasa: { ad: 'Şemsi Paşa Camii (iç)', yil: '1580',
      metin: 'Mimar Sinan, Şemsi Paşa için yaptı. Tek kubbeli küçük bir camidir. Medresesiyle aynı avluyu paylaşır ve deniz kıyısına yaslanır.',
      benzetme: 'Küçük ama özenli: büyük bir ustanın cep defterine çizdiği bir eskiz gibi.',
      soru: 'Şemsi Paşa Camii\'nin mimarı kim?', siklar: ['Mimar Sinan', 'Krikor Balyan', 'Sedefkâr Mehmed Ağa'], dogru: 0 },
    yenivalide: { ad: 'Yeni Valide Camii, Üsküdar (iç)', yil: '1710',
      metin: 'Sultan III. Ahmed, annesi Gülnuş Emetullah Sultan için yaptırdı. Tek kubbe sekiz ayağa oturur. Kubbenin içindeki sülüs hattı Hezarfen Mehmed Efendi yazmıştır.',
      benzetme: 'Kubbedeki yazı kuşağı bir taç gibi: yukarı bakan herkes onu görür.',
      soru: 'Bu camiyi III. Ahmed kimin için yaptırdı?', siklar: ['Annesi Gülnuş Sultan', 'Kızı', 'Veziri'], dogru: 0 },
    atikvalide: { ad: 'Atik Valide Camii (iç)', yil: '1586',
      metin: 'Mimar Sinan, Sultan III. Murad\'ın annesi Nurbanu Sultan için yaptı. Kubbe yarım kubbelere oturur, üç yanda galeriler vardır. Kıble duvarı ve mihrap İznik çinileriyle kaplıdır.',
      benzetme: '"Atik" eski demektir: Üsküdar\'da daha sonra Yeni Valide yapılınca bu camiye eski valide camisi dendi.',
      soru: '"Atik" ne demek?', siklar: ['Eski', 'Büyük', 'Çinili'], dogru: 0 },
    cinili: { ad: 'Çinili Camii (iç)', yil: '1640',
      metin: 'Sultan IV. Murad ile Sultan İbrahim\'in annesi Kösem Sultan yaptırdı. Kare harimi tek kubbe örter. İç duvarlar mavi, turkuaz ve gri tonlarda Kütahya çinileriyle kaplıdır.',
      benzetme: 'Adını süsünden alır: içeri girince duvarlar çiçek desenli mavi bir kumaşla kaplanmış gibi görünür.',
      soru: 'Çinili Camii\'nin çinileri nereden gelir?', siklar: ['Kütahya', 'Venedik', 'Çin'], dogru: 0 },
    dolmabahce: { ad: 'Dolmabahçe Sarayı Muayede Salonu', yil: '4,5 ton avize',
      metin: 'Sarayın bayramlaşma ve tören salonu. Kubbenin ortasından sarkan kristal avize 4,5 ton ağırlığında ve 750 ışıklıdır; İngiltere Kraliçesi Victoria\'nın hediyesi olduğu anlatılır. Yerdeki Hereke halısı 124 metrekareyle dünyanın en büyük el dokuması halılarından biridir. Saray 1843–1856 arasında Sultan Abdülmecid için Balyan ailesinden mimarlarca yapıldı.',
      benzetme: 'Avize bir gökyüzü gibi: 750 ışığı bir arada yanınca salona gün ışığı doluyor. Ağırlığı ise üç otomobilin toplamı kadar.',
      soru: 'Muayede Salonu\'nun avizesi yaklaşık kaç ton?', siklar: ['4,5 ton', '450 kilogram', '45 ton'], dogru: 0 },
    galata: { ad: 'Galata Kulesi (iç)', yil: 'Hezarfen',
      metin: 'Cenevizliler 1348\'de yaptı; külahıyla birlikte 67 metre kadar. Evliya Çelebi\'nin Seyahatname\'sinde anlatıldığına göre 17. yüzyılda Hezarfen Ahmed Çelebi kollarına taktığı kanatlarla bu kuleden atlayıp Boğaz\'ın üstünden süzülerek Üsküdar\'a indi. Yukarı uç, seyir balkonuna çık: aynı manzara seni bekliyor.',
      benzetme: 'Hezarfen\'in kanatları bugünkü planör gibi: motoru yok, havada süzülerek alçalır. Senin dronun ise pervaneleriyle havayı aşağı iterek yükselir.',
      soru: 'Anlatılana göre Hezarfen Ahmed Çelebi Galata Kulesi\'nden nereye süzüldü?', siklar: ['Üsküdar\'a', 'Eminönü\'ne', 'Bebek\'e'], dogru: 0 },
    suleymaniye: { ad: 'Süleymaniye Camii (iç)', yil: 'Kalfalık eseri',
      metin: 'Mimar Sinan bu camiye "kalfalık eserim" demiştir (Şehzade çıraklık, Selimiye ustalık eseri). Ana kubbe 53 metre yükseklikte, çapı 26 metreden fazla. Kubbeyi dört fil ayağı ve iki yanda ikişer tek parça granit sütun taşır. Sesin her köşeye ulaşması için kubbeye içi boş küpler yerleştirildiği, kandillerin isinin bir odada toplanıp mürekkep yapıldığı anlatılır.',
      benzetme: 'Kubbedeki küpler, bir gitarın gövdesi gibi sesi büyütür: imamın sesi en arka safa kadar ulaşır.',
      soru: 'Mimar Sinan Süleymaniye için ne demiştir?', siklar: ['Kalfalık eserim', 'Çıraklık eserim', 'Ustalık eserim'], dogru: 0 },
  };

  /* ---------------- dışa açılan işlevler ---------------- */
  IC.yerAyir = function (I_) { I = I_; try { sarnicYer(); } catch (e) { console.warn('sarnıç yeri', e); S = null; I.DELIKLER = null; } };
  IC.kur = function (I_, sahne, KUTULAR) {
    I = I_; KUT = KUTULAR; Y = window.IST_YAPILAR; if (!Y) return;
    for (const id of ['sultanahmet', 'ayasofya', 'suleymaniye', 'yenicami', 'fatih', 'yavuzselim', 'sehzade', 'beyazitcami', 'nuruosmaniye', 'laleli', 'kilicalipasa', 'kucukayasofya', 'ayairini', 'mihrimahedirnekapi', 'rustempasa', 'nusretiye', 'ortakoy', 'mihrimah', 'semsipasa', 'yenivalide', 'atikvalide', 'cinili', 'dolmabahce', 'camlica']) {
      const b = camiKur(id, TARIF[id], sahne); if (!b) continue;
      const k = KART[id];
      I.YER['ic_' + id] = { x: b.mx, z: b.mz, yuk: b.taban + 4 };
      I.KARTLAR.push(Object.assign({ id: 'ic_' + id, gizli: true, r: 1, kosul: (p) => b.icinde(p) }, k));
    }
    for (const id of ['galata', 'beyazit', 'camlicakule']) {
      const kb = kuleKur(sahne, id);
      if (kb && KART[id]) { I.YER['ic_' + id] = { x: kb.x, z: kb.z, yuk: kb.taban + 4 }; I.KARTLAR.push(Object.assign({ id: 'ic_' + id, gizli: true, r: 1, kosul: (p) => kb.icinde(p) }, KART[id])); }
    }
    // dış kabukta kapı delikleri
    while (KAPI_A.length < 24 && KAPI_A.length) { KAPI_A.push(new THREE.Vector4(0, -1e5, 0, 0)); KAPI_B.push(new THREE.Vector4(0, 0, 0, 0)); }
    if (Y.M) for (const k of ['camiDuvar', 'nis', 'ahsap', 'ayasofya', 'ayasofyaCephe', 'ayasofyaKasnak', 'kasnak', 'mermer', 'tas', 'tasKoyu', 'beyaz', 'kursun', 'altin', 'tugla', 'sarayCephe', 'galata', 'cam', 'krem', ...((window.IST_ORTAKOY || {}).KES || [])]) kapiKes(Y.M[k]);
    if (S) sarnicKur(sahne);
  };
  IC.icMekan = function (p) {
    if (window.IST_CARSI && IST_CARSI.icinde(p)) return true;   // Kapalıçarşı sokakları
    if (S && S.icinde && S.icinde(p)) return true;
    for (const b of BINALAR) if (b.icinde(p)) return true;
    return false;
  };
  // "Dışarı çık" için: dron hangi mekânın içindeyse onun merkezi, yarıçapı ve taban yüksekliği (index.html güvenli yeri arar)
  IC.cikisBilgi = function (p) {
    const kc = window.IST_CARSI && IST_CARSI.cikisBilgi(p); if (kc) return kc;
    if (S && S.icinde && (S.icinde(p) || IC.yerAltinda(p))) return { x: (S.hx0 + S.hx1) / 2, z: (S.hz0 + S.hz1) / 2, r: 2, taban: S.gd, ad: 'Yerebatan Sarnıcı' };
    for (const b of BINALAR) if (b.icinde(p)) return { x: b.mx, z: b.mz, r: Math.max(3, b.r * 0.55), taban: b.taban, ad: KART[b.id] && KART[b.id].ad };
    return null;
  };
  IC.yerAltinda = (p) => !!(S && S.icinde && (S.icinde(p) || (p.x > S.hx0 && p.x < S.hx1 && p.z > S.hz0 && p.z < S.hz1 && p.y < S.gd)));
  function ekleCikar(o, yakin) {
    if (yakin === o.ekli) return;
    o.ekli = yakin;
    if (yakin) for (const k of o.kut) KUT.push(k);
    else { const set = new Set(o.kut); for (let i = KUT.length - 1; i >= 0; i--) if (set.has(KUT[i])) KUT.splice(i, 1); }
  }
  let zaman = 0;
  IC.adim = function (dt, p) {
    if (!KUT) return;
    zaman += dt;
    for (const b of BINALAR) {
      const d = Math.hypot(p.x - b.mx, p.z - b.mz);
      ekleCikar(b, d < b.r + 4);
      b.g.visible = d < b.r + 60;
      if (b.kandil && b.g.visible) b.kandil.opacity = 0.85 + Math.sin(zaman * 7.3 + b.x) * 0.05 + Math.sin(zaman * 3.1) * 0.05;
    }
    if (S && S.g) {
      const d = Math.max(Math.abs(p.x - S.cx) - S.L / 2, Math.abs(p.z - S.cz) - S.W / 2, 0);
      ekleCikar(S, d < 4);
      S.g.visible = d < 30 && (p.y < S.gd + 25);
      if (S.g.visible) {
        S.dalga.offset.set(zaman * 0.01, Math.sin(zaman * 0.3) * 0.02);
        const o = new THREE.Object3D();
        S.baliklar.forEach((f, k) => {
          const a = f.h + zaman * f.w, x = f.cx + Math.cos(a) * f.rx, z = f.cz + Math.sin(a) * f.rz;
          const cx = Math.min(S.x1 - 0.2, Math.max(S.x0 + 0.2, x)), cz = Math.min(S.z1 - 0.2, Math.max(S.z0 + 0.2, z));
          const vx = -Math.sin(a) * f.rx * f.w, vz = Math.cos(a) * f.rz * f.w;
          o.position.set(cx, S.taban + 0.05, cz); o.rotation.set(0, Math.atan2(-vz, vx), Math.sin(zaman * 6 + k) * 0.1);
          o.updateMatrix(); S.balikM.setMatrixAt(k, o.matrix);
        });
        S.balikM.instanceMatrix.needsUpdate = true;
      }
    }
  };
  IC.BINALAR = BINALAR; IC.sarnic = () => S; IC.TARIF = TARIF;
  IC.yardim = { donus, yerel, kutu, alan, tuval, basic, tam };   // ibadet düzeni (istanbul-ibadet.js) aynı ölçü ve çarpışma araçlarını kullanır
  window.IST_IC = IC;
})();
