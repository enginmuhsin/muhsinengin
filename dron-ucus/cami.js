/* =====================================================================
   SELATİN CAMİİ — Uçuş Simülatörü (şehir merkezi, Gençlik Parkı'nın batısı)
   Öğretmen isteği (Kasım 2026): "Şehre Ayasofya ya da Süleymaniye gibi büyük, bütün
   detayları olan bir cami ekle. Minareleri arasında mahya olsun; mahyada
   'İLİM İLİM BİLMEKTİR, İLİM KENDİN BİLMEKTİR' yazsın."  (Yunus Emre)

   Klasik Osmanlı selatin camisi planı (Süleymaniye örnek alındı, ölçek küçültüldü):
     • harim (ibadet mekânı): 24 × 24 m, merkezî kubbe Ø12,8 m, kasnağında 24 pencere
     • kıble ekseninde iki yarım kubbe, köşelerde eksedra kubbecikleri,
       yan galerilerde küçük kubbe dizileri, dört ağırlık kulesi (kubbecikli)
     • taş cephe: sıra sıra sivri kemerli pencereler, alt sırada dikdörtgen pencereler,
       payandalar, kurşun kaplı kubbeler, altın âlemler
     • avlu (21 × 24 m): üç yanında kubbeli revaklar, harim önünde son cemaat yeri,
       ortada sekizgen şadırvan, doğu duvarında taçkapı (dronla içinden geçilebilir)
     • 4 minare: harime bitişik ikisi 3 şerefeli (38 m), avlu köşelerindeki ikisi 2 şerefeli (31 m)
     • iki mahya: üstte (uzun minareler arasında) "İLİM İLİM BİLMEKTİR",
       altta (kısa minareler arasında) "İLİM KENDİN BİLMEKTİR" — doğudan, avlu kapısından okunur
     • bahçe duvarı, servi ağaçları; gece taş cephe ve şerefeler projektörle aydınlanır

   Yüzlerce parça malzemeye göre birkaç ağda birleştirilir (az çizim çağrısı).
   Gövde, kubbeler, revaklar, minareler KUTULAR/DIREKLER'e eklenir: çarpılır, kubbeye,
   revak çatısına, şadırvan çatısına inilebilir. Ana betikten ÖNCE yüklenir;
   SEHIR.kur() çağırır (şehir bloğu ayrılır).
   ===================================================================== */
(function () {
  'use strict';
  const C = {};
  C.blok = { x: -98, z: 128 };        // sehir.js bu noktayı içeren bloğu camiye ayırır

  /* ---- caminin içi (Aralık 2026, öğretmen isteği) ----
     "Caminin içi de gezilebilsin; açılışı Ramazan'a kalsın, o vakte kadar detay ekleriz."
     Kapı C.ACILIS anında kendiliğinden açılır (ilk teravih akşamı). O vakte kadar dış görünüş
     eskisi gibidir ve harim kapısında "Ramazan'da açılacak" levhası durur.
     Öğretmen önizlemesi: adrese ?cami=onizle eklenirse kapı şimdiden açılır.
     Tarihi değiştirmek için yalnızca aşağıdaki satırı düzenle. */
  C.ACILIS = '2027-02-07T18:00:00+03:00';   // 2027 Ramazan: ilk teravih 7 Şubat akşamı, ilk oruç 8 Şubat
  C.acikMi = function () {
    try { const q = new URLSearchParams(location.search).get('cami'); if (q === 'onizle' || q === 'ac') return true; } catch (e) {}
    return Date.now() >= Date.parse(C.ACILIS);
  };
  C.acik = false;
  C.icMekan = () => false;          // C.yap içinde kapı açıksa gerçek tanımıyla değişir
  C.icCarp = null;

  // ---- parçaları malzemeye göre biriktirip tek ağda birleştiren yardımcı ----
  function Yigin() { this.m = new Map(); this._o = new THREE.Object3D(); }
  Yigin.prototype.ekle = function (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const o = this._o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(o.matrix);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g);
  };
  Yigin.prototype.kur = function (grup, golge = true) {
    for (const [mat, liste] of this.m) {
      let n = 0; for (const g of liste) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let k = 0;
      for (const g of liste) { P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); U.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; g.dispose(); }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      bg.computeBoundingSphere();
      const me = new THREE.Mesh(bg, mat); me.castShadow = golge; me.receiveShadow = true; grup.add(me);
    }
  };

  // ---- dokular ----
  function doku(w, h, ciz) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ciz(x, w, h);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return d;
  }
  const TAS = '#e9dfcc', TAS2 = '#d8ccb4', DERZ = 'rgba(120,100,75,0.28)';
  function tasZemin(x, w, h, sira) {
    x.fillStyle = TAS; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${150 + Math.random() * 60},${130 + Math.random() * 50},${100 + Math.random() * 40},0.08)`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1 + Math.random() * 2); }
    x.strokeStyle = DERZ; x.lineWidth = 1;
    for (let y = 0; y < h; y += sira) { x.beginPath(); x.moveTo(0, y + 0.5); x.lineTo(w, y + 0.5); x.stroke(); const o = (y / sira) % 2 ? sira : 0; for (let xx = o; xx < w; xx += sira * 2) { x.beginPath(); x.moveTo(xx + 0.5, y); x.lineTo(xx + 0.5, y + sira); x.stroke(); } }
  }
  // sivri kemerli pencere (alt kenar orta noktası cx,y1; genişlik w, yükseklik h)
  function sivriKemer(x, cx, y1, w, h, dolgu, kenar) {
    const r = w * 0.62, yk = y1 - h + w * 0.55;
    x.beginPath(); x.moveTo(cx - w / 2, y1); x.lineTo(cx - w / 2, yk);
    x.arc(cx - w / 2 + r, yk, r, Math.PI, Math.PI + Math.acos((r - w / 2) / r) * 1.0 + 0.0001, false);
    x.lineTo(cx, y1 - h);
    x.arc(cx + w / 2 - r, yk, r, -Math.acos((r - w / 2) / r), 0, false);
    x.lineTo(cx + w / 2, y1); x.closePath();
    if (kenar) { x.lineWidth = kenar[1]; x.strokeStyle = kenar[0]; x.stroke(); }
    x.fillStyle = dolgu; x.fill();
  }
  function camDolgu(x, cx, y1, w, h) {      // pencere camı: koyu mavi-yeşil, kurşun çubuklar
    sivriKemer(x, cx, y1, w + 10, h + 10, '#cdbfa5', null);                      // söve
    sivriKemer(x, cx, y1, w, h, '#2c3c46', null);
    x.strokeStyle = 'rgba(200,190,160,0.55)'; x.lineWidth = 2;
    for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(cx - w / 2 + (w * i) / 3, y1); x.lineTo(cx - w / 2 + (w * i) / 3, y1 - h + w * 0.4); x.stroke(); }
    for (let j = 1; j < 4; j++) { const yy = y1 - (h * j) / 4.5; x.beginPath(); x.moveTo(cx - w / 2, yy); x.lineTo(cx + w / 2, yy); x.stroke(); }
  }
  // harim cephesi: 1 bölme = 4 m genişlik × 10 m yükseklik; altta dikdörtgen pencere + üstünde kemer alınlığı, üstte iki sivri kemerli pencere
  function cepheDokusu(gece) {
    return doku(256, 640, (x, w, h) => {
      if (gece) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); } else tasZemin(x, w, h, 32);
      const g = (cx, y1, ww, hh) => { if (gece) sivriKemer(x, cx, y1, ww, hh, '#ffcf7a', null); else camDolgu(x, cx, y1, ww, hh); };
      // alt sıra: dikdörtgen pencere (y 1,2..3,4 m) + kemerli alınlık
      if (!gece) { x.fillStyle = '#cdbfa5'; x.fillRect(78, 410, 100, 168); sivriKemer(x, 128, 410, 104, 70, '#cdbfa5', null); sivriKemer(x, 128, 404, 86, 56, '#b7442f', null); }
      if (gece) { x.fillStyle = '#ffcf7a'; x.fillRect(86, 418, 84, 152); }
      else { x.fillStyle = '#2c3c46'; x.fillRect(86, 418, 84, 152); x.strokeStyle = '#3d3d3d'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(86, 430 + i * 24); x.lineTo(170, 430 + i * 24); x.stroke(); } }
      // orta kuşak silmesi
      if (!gece) { x.fillStyle = TAS2; x.fillRect(0, 336, w, 12); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 348, w, 3); }
      // üst sıra: iki sivri kemerli pencere ve üstte yuvarlak (öküzgözü) pencere
      g(84, 300, 52, 130); g(172, 300, 52, 130);
      if (gece) { x.fillStyle = '#ffcf7a'; x.beginPath(); x.arc(128, 110, 20, 0, 7); x.fill(); }
      else { x.fillStyle = '#cdbfa5'; x.beginPath(); x.arc(128, 110, 26, 0, 7); x.fill(); x.fillStyle = '#2c3c46'; x.beginPath(); x.arc(128, 110, 20, 0, 7); x.fill(); }
      // saçak: mukarnaslı korniş
      if (!gece) { x.fillStyle = TAS2; x.fillRect(0, 0, w, 22); for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(i + 2, 22, 12, 8); } }
    });
  }
  function kasnakDokusu(gece) {   // kasnak: 24 kemerli pencere (doku 4 kez sarar: 6 pencere)
    return doku(512, 128, (x, w, h) => {
      if (gece) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); } else tasZemin(x, w, h, 24);
      for (let i = 0; i < 6; i++) { const cx = (i + 0.5) * (w / 6); if (gece) sivriKemer(x, cx, 112, 40, 86, '#ffd88f', null); else camDolgu(x, cx, 112, 40, 86); if (!gece) { x.fillStyle = TAS2; x.fillRect(i * (w / 6) - 6, 0, 12, h); } }
    });
  }
  function kubbeDokusu() {      // kurşun levhalar: meridyen çizgileri
    return doku(512, 256, (x, w, h) => {
      x.fillStyle = '#8d979f'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60},${100 + Math.random() * 60},${110 + Math.random() * 60},0.12)`; x.fillRect(Math.random() * w, Math.random() * h, 6, 3); }
      x.strokeStyle = 'rgba(60,66,72,0.45)'; x.lineWidth = 2;
      for (let i = 0; i < 48; i++) { const xx = (i / 48) * w; x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); }
      for (let j = 1; j < 10; j++) { x.strokeStyle = 'rgba(60,66,72,0.18)'; x.beginPath(); x.moveTo(0, (j / 10) * h); x.lineTo(w, (j / 10) * h); x.stroke(); }
    });
  }
  function revakDokusu() {      // avlu revağı iç yüzü / son cemaat cephesi: sivri kemerler (1 bölme = 3 m)
    return doku(256, 256, (x, w, h) => {
      tasZemin(x, w, h, 32);
      sivriKemer(x, 128, 256, 200, 220, '#cdbfa5', null);
      sivriKemer(x, 128, 256, 180, 205, '#ffffff00', null);
      x.globalCompositeOperation = 'destination-out'; sivriKemer(x, 128, 256, 176, 200, '#000', null); x.globalCompositeOperation = 'source-over';
      // kemer taşları: beyaz-kırmızı (almaşık)
      for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; x.fillStyle = i % 2 ? '#b7442f' : '#efe6d6'; x.beginPath(); x.arc(128, 128, 96, a, a + Math.PI / 10); x.arc(128, 128, 84, a + Math.PI / 10, a, true); x.fill(); }
    });
  }
  function tackapiDokusu() {    // taçkapı: dikdörtgen çerçeve, mukarnas kavsara, kitabe
    return doku(256, 512, (x, w, h) => {
      tasZemin(x, w, h, 32);
      x.fillStyle = '#d3c6ac'; x.fillRect(20, 20, w - 40, h - 20);
      x.fillStyle = TAS; x.fillRect(34, 34, w - 68, h - 34);
      // kitabe
      x.fillStyle = '#1d4a3a'; x.fillRect(48, 48, w - 96, 50); x.fillStyle = '#e8c766'; x.font = '700 22px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('بسم الله الرحمن الرحيم', 128, 74);
      // mukarnas: kademeli küçük nişler
      for (let r = 0; r < 6; r++) for (let i = 0; i <= r + 2; i++) { const cx = 128 + (i - (r + 2) / 2) * 22, y1 = 130 + r * 26 + 22; x.fillStyle = r % 2 ? '#c9b994' : '#dccfb2'; sivriKemer(x, cx, y1, 18, 22, x.fillStyle, ['rgba(0,0,0,0.25)', 1]); }
      // kapı boşluğu (alfa ile delinir)
      x.globalCompositeOperation = 'destination-out'; sivriKemer(x, 128, h, 120, 250, '#000', null); x.globalCompositeOperation = 'source-over';
    });
  }
  function korkulukDokusu() {   // şerefe korkuluğu: delikli taş şebeke
    return doku(256, 64, (x, w, h) => {
      x.fillStyle = TAS; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 8; i++) { const cx = (i + 0.5) * 32; x.beginPath(); x.moveTo(cx, 12); x.lineTo(cx + 10, 32); x.lineTo(cx, 52); x.lineTo(cx - 10, 32); x.closePath(); x.fill(); }
      x.globalCompositeOperation = 'source-over';
    });
  }
  // ---- iç mekân dokuları ----
  function halıDokusu() {       // kırmızı cami halısı: her saf bir sıra; kıble (batı) yönünde tekrar eden seccade kemerleri
    return doku(256, 256, (x, w, h) => {
      x.fillStyle = '#8f1f24'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + Math.random() * 80},20,25,0.12)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.fillStyle = '#c9a24a'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6);
      for (let i = 0; i < 4; i++) {
        const cx = (i + 0.5) * (w / 4);
        sivriKemer(x, cx, h - 16, 44, 200, '#a8302f', ['#d9b25a', 3]);
        x.fillStyle = '#1f3f5a'; x.beginPath(); x.arc(cx, h - 110, 10, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#d9b25a'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, h - 140); x.lineTo(cx + 14, h - 110); x.lineTo(cx, h - 80); x.lineTo(cx - 14, h - 110); x.closePath(); x.stroke();
      }
    });
  }
  function icDuvarDokusu(gece) {   // iç duvar: altta İznik çini kuşağı, üstte sıva ve friz (pencereler gerçek boşluk; 1 bölme = 4 m × 9,3 m)
    return doku(256, 512, (x, w, h) => {
      if (gece) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else {
        x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h);
        // çini kuşağı (alttan 2,4 m)
        const cy = h - 132; x.fillStyle = '#f4f6f8'; x.fillRect(0, cy, w, 132);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const px = i * 64 + 32, py = cy + j * 66 + 33;
          x.fillStyle = '#1d5fa3'; x.beginPath(); x.arc(px, py, 22, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#f4f6f8'; x.beginPath(); x.arc(px, py, 13, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#c0392b'; x.beginPath(); x.arc(px, py, 6, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#2a8a6a'; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; x.beginPath(); x.ellipse(px + Math.cos(a) * 27, py + Math.sin(a) * 27, 6, 3, a, 0, Math.PI * 2); x.fill(); }
        }
        x.fillStyle = '#1d5fa3'; x.fillRect(0, cy - 8, w, 8); x.fillStyle = '#c9a24a'; x.fillRect(0, cy - 12, w, 4);
        // kalem işi friz (tavana yakın)
        x.fillStyle = '#7a2a22'; x.fillRect(0, 18, w, 26);
        for (let i = 0; i < 8; i++) { x.fillStyle = '#d9b25a'; x.beginPath(); x.arc(i * 32 + 16, 31, 7, 0, Math.PI * 2); x.fill(); }
      }
    });
  }
  function kubbeIcDokusu() {    // kubbe içi kalem işi: ortada göbek, çevrede dilimler, eteğe yakın yazı kuşağı
    return doku(1024, 512, (x, w, h) => {
      // doku küreye enlem-boylam olarak sarılır: üst kenar tepe, alt kenar etek
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#20365e'); g.addColorStop(0.5, '#efe6d2'); g.addColorStop(1, '#efe6d2');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#c9a24a'; x.fillRect(0, 0, w, 40);                       // tepe göbeği (altın)
      x.fillStyle = '#7a2a22'; x.fillRect(0, 40, w, 14);
      for (let i = 0; i < 16; i++) {                                          // dilimler: tepeden eteğe uzanan rumi motifler
        const cx = (i + 0.5) * (w / 16);
        x.fillStyle = i % 2 ? '#1d4f8a' : '#7a2a22';
        x.beginPath(); x.moveTo(cx, 60); x.quadraticCurveTo(cx + 26, 200, cx, 330); x.quadraticCurveTo(cx - 26, 200, cx, 60); x.fill();
        x.fillStyle = '#d9b25a'; x.beginPath(); x.arc(cx, 200, 7, 0, Math.PI * 2); x.fill();
      }
      // yazı kuşağı (mahyadaki söz)
      x.fillStyle = '#1d3f2f'; x.fillRect(0, 380, w, 60);
      x.fillStyle = '#e8c766'; x.font = '700 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.translate(w, 0); x.scale(-1, 1);            // kubbe içten (BackSide) görüldüğü için yazı aynalanır
      for (let i = 0; i < 2; i++) x.fillText('İLİM İLİM BİLMEKTİR · İLİM KENDİN BİLMEKTİR ·', (i + 0.5) * (w / 2), 411);
      x.restore();
      x.fillStyle = '#c9a24a'; x.fillRect(0, 374, w, 6); x.fillRect(0, 440, w, 6);
    });
  }
  function mihrapDokusu() {     // mihrap: mermer çerçeve, mukarnas kavsara, niş
    return doku(256, 512, (x, w, h) => {
      x.fillStyle = '#e9e2d4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#c9a24a'; x.fillRect(14, 14, w - 28, h - 14);
      x.fillStyle = '#f2ece0'; x.fillRect(24, 24, w - 48, h - 24);
      x.fillStyle = '#1d3f2f'; x.fillRect(36, 36, w - 72, 34);
      x.fillStyle = '#e8c766'; x.font = '700 18px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MİHRAP', 128, 54);
      sivriKemer(x, 128, h - 10, 150, 380, '#cbbd9e', ['#9c8a66', 3]);
      for (let r = 0; r < 5; r++) for (let i = 0; i <= r + 2; i++) { const cx = 128 + (i - (r + 2) / 2) * 20, y1 = 150 + r * 22 + 18; sivriKemer(x, cx, y1, 16, 18, r % 2 ? '#bfae88' : '#d9ccae', ['rgba(0,0,0,0.25)', 1]); }
      sivriKemer(x, 128, h - 10, 110, 250, '#5a4a36', null);
      x.fillStyle = '#e8c766'; x.beginPath(); x.arc(128, h - 230, 8, 0, Math.PI * 2); x.fill();   // kandil
    });
  }
  function levhaDokusu(satirlar) {   // kapı levhası
    return doku(512, 192, (x, w, h) => {
      x.fillStyle = '#1d3f2f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8c766'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20);
      x.fillStyle = '#f4e3b0'; x.textAlign = 'center'; x.textBaseline = 'middle';
      satirlar.forEach((t, i) => { x.font = i === 0 ? '700 40px serif' : '600 28px serif'; x.fillText(t, w / 2, 52 + i * 48, w - 48); });
    });
  }
  function mermerDokusu() {
    return doku(256, 256, (x, w, h) => {
      x.fillStyle = '#e7e4dd'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(150,150,160,${0.08 + Math.random() * 0.1})`; x.lineWidth = 1 + Math.random(); x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (Math.random() - 0.3) * 40; py += (Math.random() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
      x.strokeStyle = 'rgba(110,100,90,0.35)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h);
    });
  }

  // ---- 5×7 nokta vuruşlu mahya yazısı (yalnızca gereken harfler) ----
  const HARF = {
    // haftalık mahya için bütün Türk alfabesi ve birkaç işaret (5 sütun; 0–1. satır şapka/nokta, 2–8 gövde, 9 çengel)
    'A': ['', '', '01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'Â': ['00100', '01010', '01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'C': ['', '', '01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'Ç': ['', '', '01111', '10000', '10000', '10000', '10000', '10000', '01111', '00100'],
    'F': ['', '', '11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['', '', '01111', '10000', '10000', '10011', '10001', '10001', '01111'],
    'Ğ': ['01110', '', '01111', '10000', '10000', '10011', '10001', '10001', '01111'],
    'H': ['', '', '10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['', '', '01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'Î': ['00100', '01010', '01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['', '', '00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    'O': ['', '', '01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'Ö': ['01010', '', '01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['', '', '11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'S': ['', '', '01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'Ş': ['', '', '01111', '10000', '10000', '01110', '00001', '00001', '11110', '00100'],
    'U': ['', '', '10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'Ü': ['01010', '', '10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'Û': ['00100', '01010', '10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['', '', '10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'Y': ['', '', '10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['', '', '11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '.': ['', '', '', '', '', '', '', '', '00100'],
    ',': ['', '', '', '', '', '', '', '', '00100', '01000'],
    "'": ['', '', '00100', '00100', '', '', '', '', ''],
    '-': ['', '', '', '', '', '01110', '', '', ''],
    '?': ['', '', '01110', '10001', '00001', '00110', '00100', '', '00100'],
    '!': ['', '', '00100', '00100', '00100', '00100', '00100', '', '00100'],
    'İ': ['00100', '', '01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'L': ['', '', '10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['', '', '10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'B': ['', '', '11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'E': ['', '', '11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'K': ['', '', '10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'T': ['', '', '11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'R': ['', '', '11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'N': ['', '', '10001', '11001', '11001', '10101', '10011', '10011', '10001'],
    'D': ['', '', '11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  };
  // metni noktalara çevir: [sütun, satır] (satır 0 = üst, İ'nin noktası)
  function mahyaNoktalari(metin) {
    const N = []; let sut = 0;
    for (const ch of metin) {
      if (ch === ' ') { sut += 3; continue; }
      const h = HARF[ch]; if (!h) continue;
      h.forEach((s, r) => { for (let c = 0; c < s.length; c++) if (s[c] === '1') N.push([sut + c, r]); });
      sut += 6;
    }
    return { N, gen: sut - 1 };
  }
  let isikDoku = null;
  function ampulDokusu() {
    if (isikDoku) return isikDoku;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.45, 'rgba(255,214,120,0.95)'); g.addColorStop(0.7, 'rgba(255,170,60,0.4)'); g.addColorStop(1, 'rgba(255,150,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); isikDoku = new THREE.CanvasTexture(c); return isikDoku;
  }
  // mahya: iki minare (A, B) arasında, x = sabit düzlemde; doğudan (+x) bakana soldan sağa okunur (sağ = -z)
  function mahyaKur(grup, metin, x, zA, zB, yUst) {
    const { N, gen } = mahyaNoktalari(metin);
    const L = Math.abs(zB - zA) - 3.2, dx = Math.min(L / gen, 0.4), dy = 0.36, zBas = (zA + zB) / 2 + gen * dx / 2;   // kısa sözler gerilmez, ortalanır
    const P = [];
    for (const [c, r] of N) P.push(x, yUst - 0.9 - r * dy, zBas - c * dx);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const ampul = new THREE.Points(geo, new THREE.PointsMaterial({ map: ampulDokusu(), size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false, color: '#ffffff' }));
    grup.add(ampul);
    const hale = new THREE.Points(geo, new THREE.PointsMaterial({ map: ampulDokusu(), size: 1.25, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffc46a' }));
    hale.visible = false; GECE.nesne.push(hale); grup.add(hale);
    // taşıyıcı halat: hafif sarkan (zincir eğrisi), ve harflerin asıldığı ince teller
    const H = [], T = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, z = zA + (zB - zA) * t; H.push(x, yUst + 0.15 - 0.55 * (1 - Math.pow(2 * t - 1, 2)), z); }
    for (let c = 0; c <= gen; c += 6) { const z = zBas - c * dx, t = (z - zA) / (zB - zA); T.push(x, yUst + 0.15 - 0.55 * (1 - Math.pow(2 * t - 1, 2)), z, x, yUst - 0.9 - 8 * dy, z); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(H, 3));
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(T, 3));
    const hm = new THREE.LineBasicMaterial({ color: '#5a5048', transparent: true, opacity: 0.6 });
    grup.add(new THREE.Line(hg, hm), new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#5a5048', transparent: true, opacity: 0.25 })));
    return ampul;
  }

  C.yap = function (grup, b) {
    const cz = (b.z0 + b.z1) / 2;
    const HX0 = b.x0 + 0.5, HX1 = HX0 + 24, HC = HX0 + 12, AX1 = HX1 + 21;     // harim [HX0,HX1], avlu [HX1,AX1]
    const ZY = 12;                                                             // yarı genişlik (z)
    const BODY = 10, KARE = 16, KASNAK = 2.4, R = 6.4;                          // harim duvarı, kubbe kaidesi, kasnak, kubbe yarıçapı
    const Y = new Yigin();
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
    // malzemeler (gece taş cephe ve kubbe projektörle sıcak ışık alır)
    const cep = cepheDokusu(false), cepG = cepheDokusu(true);
    const tas = std({ map: cep, emissiveMap: cepG, emissive: '#ffffff', emissiveIntensity: 0 }); GECE.malz.push([tas, 0.85]);
    const duzTasDoku = doku(256, 256, (x, w, h) => tasZemin(x, w, h, 32));
    const duzTas = std({ map: duzTasDoku, emissive: '#ffb860', emissiveIntensity: 0 }); GECE.malz.push([duzTas, 0.16]);
    const kasnakM = std({ map: kasnakDokusu(false), emissiveMap: kasnakDokusu(true), emissive: '#ffffff', emissiveIntensity: 0 }); GECE.malz.push([kasnakM, 1.0]);
    const kd = kubbeDokusu();
    const kursun = std({ map: kd, roughness: 0.45, metalness: 0.55, emissive: '#3a4a60', emissiveIntensity: 0 }); GECE.malz.push([kursun, 0.35]);
    const altin = std({ color: '#e2b23a', roughness: 0.25, metalness: 0.9, emissive: '#7a5a10', emissiveIntensity: 0 }); GECE.malz.push([altin, 0.6]);
    const revakM = std({ map: revakDokusu(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffb860', emissiveIntensity: 0 }); GECE.malz.push([revakM, 0.16]);
    const tackapiM = std({ map: tackapiDokusu(), alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffb860', emissiveIntensity: 0 }); GECE.malz.push([tackapiM, 0.2]);
    const korkulukM = std({ map: korkulukDokusu(), alphaTest: 0.5, side: THREE.DoubleSide });
    const mermer = std({ map: mermerDokusu(), roughness: 0.35 });
    mermer.map.repeat.set(1, 1);
    const sutunM = std({ color: '#efe9de', roughness: 0.4 }), kirmizi = std({ color: '#a33a2a' }), yesil = std({ color: '#1f5a46', roughness: 0.6 });
    const seref = std({ color: '#ffe2a8', emissive: '#ffcf7a', emissiveIntensity: 0 }); seref.userData.gunduz = 0; GECE.malz.push([seref, 1.6]);
    const kutu = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    const KUT = (x0, x1, z0, z1, y0, ust, ad = 'ev') => KUTULAR.push({ x0, x1, z0, z1, y0, ust, ad });

    // geometri kalıpları (bir kez yaratılır, Yığın kopyalar)
    const G = {
      kure: new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      kureK: new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      yarim: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI, 0, Math.PI / 2),      // yarım kubbe (çeyrek küre)
      sil: new THREE.CylinderGeometry(1, 1, 1, 32, 1, true),
      sil4: (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4); return g; })(),
      sil16: new THREE.CylinderGeometry(1, 1, 1, 16, 1, false),
      sil8: new THREE.CylinderGeometry(1, 1, 1, 8, 1, false),
      kon16: new THREE.ConeGeometry(1, 1, 16, 1, true),
      kutu: new THREE.BoxGeometry(1, 1, 1),
    };
    // dokunun dikey tekrarını kutunun boyuna göre ayarlayan duvar: yan yüzler cephe dokusu (4 m × 10 m bölme)
    function duvar(x0, x1, z0, z1, y0, y1, mat, bolme = 4, kat = 10) {
      const w = x1 - x0, d = z1 - z0, h = y1 - y0, geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
      // BoxGeometry yüz sırası: +x, -x, +y, -y, +z, -z (her biri 4 köşe)
      const boy = [d, d, w, w, w, w], yuk = [h, h, d, d, h, h];
      for (let f = 0; f < 6; f++) for (let q = 0; q < 4; q++) { const i = f * 4 + q; uv.setXY(i, uv.getX(i) * boy[f] / bolme, uv.getY(i) * yuk[f] / kat); }
      Y.ekle(geo, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    }
    /* âlem: klasik Osmanlı âlemi (öğretmen isteği: "daha gerçeğe uygun"). Yaka, ince gövde çubuğu, aşağıdan yukarı
       küçülen üç armut biçimli top ve aralarında boğum halkaları; en üstte iki dairenin farkından kesilmiş,
       boynuzları yukarı bakan kalın hilal. Hilalin yüzü kıbleye (batıya) döner. s = ölçek (1 ≈ 2,1 m). */
    const ALEM_G = (() => {
      const R = 0.34, r = 0.31, d = 0.14, yi = (R * R - r * r + d * d) / (2 * d), xi = Math.sqrt(R * R - yi * yi);
      const sh = new THREE.Shape(); sh.moveTo(xi, yi);
      sh.absarc(0, 0, R, Math.atan2(yi, xi), Math.atan2(yi, -xi), true);
      sh.absarc(0, d, r, Math.atan2(yi - d, -xi), Math.atan2(yi - d, xi), false);
      const hilal = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1, curveSegments: 28 });
      hilal.translate(0, 0, -0.0225);
      return { hilal, top: new THREE.SphereGeometry(1, 16, 12), bogum: new THREE.TorusGeometry(1, 0.35, 6, 16), yaka: new THREE.CylinderGeometry(0.5, 1, 1, 16) };
    })();
    function alem(x, y, z, s = 1) {
      Y.ekle(ALEM_G.yaka, altin, x, y + 0.09 * s, z, 0, 0, 0, 0.13 * s, 0.18 * s, 0.13 * s);           // yaka (külaha oturan)
      Y.ekle(G.sil16, altin, x, y + 0.72 * s, z, 0, 0, 0, 0.03 * s, 1.2 * s, 0.03 * s);                // gövde çubuğu
      for (const [h, rr, ry] of [[0.42, 0.16, 0.2], [0.8, 0.125, 0.16], [1.1, 0.09, 0.115]]) {          // armut toplar
        Y.ekle(ALEM_G.top, altin, x, y + h * s, z, 0, 0, 0, rr * s, ry * s, rr * s);
        Y.ekle(ALEM_G.bogum, altin, x, y + (h - ry - 0.02) * s, z, Math.PI / 2, 0, 0, 0.06 * s, 0.06 * s, 0.06 * s);
      }
      Y.ekle(ALEM_G.bogum, altin, x, y + 1.24 * s, z, Math.PI / 2, 0, 0, 0.05 * s, 0.05 * s, 0.05 * s);
      Y.ekle(ALEM_G.hilal, altin, x, y + 1.62 * s, z, 0, Math.PI / 2, 0, s, s, s);                     // hilal (yüzü kıbleye)
    }
    function kubbe(x, y, z, r, kasnakH, kasnakM2, alemS) {   // kasnaklı kubbe
      if (kasnakH > 0) { Y.ekle(r > 3 ? G.sil4 : G.sil, kasnakM2 || duzTas, x, y + kasnakH / 2, z, 0, 0, 0, r * 1.02, kasnakH, r * 1.02); if (r <= 6) Y.ekle(new THREE.CircleGeometry(1, 24), duzTas, x, y + kasnakH, z, -Math.PI / 2, 0, 0, r, r, 1); }
      Y.ekle(r > 3 ? G.kure : G.kureK, kursun, x, y + kasnakH, z, 0, 0, 0, r, r * 0.92, r);
      if (alemS) alem(x, y + kasnakH + r * 0.92 - 0.05, z, alemS);
    }

    /* ===================== HARİM ===================== */
    // zemin, kaide (subasman)
    Y.ekle(G.kutu, duzTas, (HX0 + AX1) / 2, 0.2, cz, 0, 0, 0, AX1 - HX0 + 1.2, 0.4, 2 * ZY + 1.2);
    // ana gövde (yan galeriler dahil) 10 m. Kapı açıksa içi boş: dört duvar, harim kapısı, tavan.
    const ACIK = C.acik = C.acikMi();
    const WT = 1.0, KAPI_Y = 4.6, KAPI_Z = 1.6;             // duvar kalınlığı, harim kapısı yüksekliği ve yarı genişliği
    const KX0 = HC - 6.5, KX1 = HC + 6.5, KT = 0.8;          // merkezî kare ve duvar kalınlığı
    /* Pencereli duvarlar (öğretmen isteği, Aralık 2026): "camları büyük ve geniş yap, dronla etrafını gezerken
       içi görünsün, çocuklar merak etsin." Her cephede gerçek pencere boşlukları ve camlar var: dışarıdan halı,
       avize, mihrap ve kubbenin içi görünür. Kapı Ramazan'a kadar kapalı olduğu için içeri yalnız bakılır. */
    const PY0 = 1.8, PY1 = 7.8;                                          // pencere boşluğunun alt ve üst kotu
    const PEN_X = [[HX0 + 4, 2.0], [HX0 + 9.5, 2.4], [HX0 + 14.5, 2.4], [HX0 + 20, 2.0]];   // kuzey ve güney cephe (payandaların arası)
    const PEN_Z = [[cz - 9.5, 2.0], [cz - 5, 2.0], [cz + 5, 2.0], [cz + 9.5, 2.0]];         // batı ve doğu cephe
    const YZ0 = 0.42, HH0 = BODY - 0.3 - 0.42;
    const icM = std({ map: icDuvarDokusu() });
    // iç yüz kutusu: doku dünya koordinatına göre sarılır (çini kuşağı her parçada aynı kotta kalır)
    function icKutu(x0, x1, z0, z1, y0, y1) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz2 = (z0 + z1) / 2;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i) + cx, y = P.getY(i) + cy, z = P.getZ(i) + cz2, nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
        if (ny > 0.5) U.setXY(i, x / 4, z / 4); else U.setXY(i, (nx > 0.5 ? z : x) / 4, (y - YZ0) / HH0);
      }
      Y.ekle(g, icM, cx, cy, cz2);
    }
    // delikli duvar: eksen boyunca [a0,a1]; dış yarı taş, iç yarı çini/sıva; boşluklar [b0,b1,y0,y1]
    function delikliDuvar(eksen, dis0, dis1, ic0, ic1, a0, a1, bosluklar) {
      const parca = (p0, p1, y0, y1) => {
        if (p1 - p0 < 0.01 || y1 - y0 < 0.01) return;
        const k = (t0, t1) => (eksen === 'x' ? [p0, p1, t0, t1] : [t0, t1, p0, p1]);
        const [ax0, ax1, az0, az1] = k(dis0, dis1); duvar(ax0, ax1, az0, az1, y0, y1, duzTas, 2, 2);
        const [bx0, bx1, bz0, bz1] = k(ic0, ic1); icKutu(bx0, bx1, bz0, bz1, y0, Math.min(y1, BODY - 0.3));
        const [cx0, cx1, cz0, cz1] = k(Math.min(dis0, ic0), Math.max(dis1, ic1)); KUT(cx0, cx1, cz0, cz1, y0 <= 0.4 ? 0 : y0, y1 >= BODY ? BODY + 0.3 : y1, 'cami');
      };
      let p = a0;
      for (const [b0, b1, y0, y1] of bosluklar) { parca(p, b0, 0.4, BODY); parca(b0, b1, 0.4, y0); parca(b0, b1, y1, BODY); p = b1; }
      parca(p, a1, 0.4, BODY);
    }
    const bos = (L) => L.map(([a, w]) => [a - w / 2, a + w / 2, PY0, PY1]);
    const tm = WT / 2;
    delikliDuvar('x', cz - ZY, cz - ZY + tm, cz - ZY + tm, cz - ZY + WT, HX0, HX1, bos(PEN_X));            // güney
    delikliDuvar('x', cz + ZY - tm, cz + ZY, cz + ZY - WT, cz + ZY - tm, HX0, HX1, bos(PEN_X));            // kuzey
    delikliDuvar('z', HX0, HX0 + tm, HX0 + tm, HX0 + WT, cz - ZY + WT, cz + ZY - WT, bos(PEN_Z));          // batı (kıble)
    delikliDuvar('z', HX1 - tm, HX1, HX1 - WT, HX1 - tm, cz - ZY + WT, cz + ZY - WT,
      [...bos(PEN_Z.slice(0, 2)), [cz - KAPI_Z, cz + KAPI_Z, 0.4, KAPI_Y + 0.4], ...bos(PEN_Z.slice(2))]);   // doğu: harim kapısı
    // camlar, kurşun çubuklar ve sivri kemerli söveler (dışta taş, içte sıva)
    {
      const camM = new THREE.MeshStandardMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
      const kursunM = std({ color: '#3b3f44', metalness: 0.5, roughness: 0.5 });
      const sove = (renk, kenar) => std({ map: doku(256, 512, (x, w, h) => {
        x.fillStyle = renk; x.fillRect(0, 0, w, h);
        x.strokeStyle = kenar; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
        x.globalCompositeOperation = 'destination-out'; sivriKemer(x, w / 2, h - 34, w - 68, h - 68, '#000', null); x.globalCompositeOperation = 'source-over';
        sivriKemer(x, w / 2, h - 34, w - 68, h - 68, 'rgba(0,0,0,0)', [kenar, 6]);
      }), alphaTest: 0.5, side: THREE.DoubleSide });
      const soveDis = sove('#ddd1b8', '#b9a888'), soveIc = sove('#efe6d2', '#c9a24a');
      const H = PY1 - PY0, ym = (PY0 + PY1) / 2;
      const pencere = (eksen, t, a, w, disYon) => {        // disYon: dış yüz normalinin işareti
        const ry = eksen === 'x' ? 0 : Math.PI / 2, P = (d, dy = ym) => (eksen === 'x' ? [a, dy, t + d] : [t + d, dy, a]);
        Y.ekle(new THREE.PlaneGeometry(w, H), camM, ...P(0), 0, ry, 0);
        for (const f of [-1 / 3, 1 / 3]) Y.ekle(G.kutu, kursunM, ...(eksen === 'x' ? [a + f * w, ym, t] : [t, ym, a + f * w]), 0, 0, 0, eksen === 'x' ? 0.04 : 0.04, H, 0.04);
        for (let j = 1; j < 5; j++) { const yy = PY0 + (H * j) / 5; Y.ekle(G.kutu, kursunM, ...P(0, yy), 0, 0, 0, eksen === 'x' ? w : 0.04, 0.04, eksen === 'x' ? 0.04 : w); }
        const sw = w + 0.6, sh = H + 0.6;
        Y.ekle(new THREE.PlaneGeometry(sw, sh), soveDis, ...P(disYon * (tm + 0.02)), 0, ry, 0);
        Y.ekle(new THREE.PlaneGeometry(sw, sh), soveIc, ...P(-disYon * (tm + 0.02)), 0, ry, 0);
        const [x0, x1, z0, z1] = eksen === 'x' ? [a - w / 2, a + w / 2, t - 0.05, t + 0.05] : [t - 0.05, t + 0.05, a - w / 2, a + w / 2];
        KUT(x0, x1, z0, z1, PY0, PY1, 'cam');
      };
      for (const [a, w] of PEN_X) { pencere('x', cz - ZY + tm, a, w, -1); pencere('x', cz + ZY - tm, a, w, 1); }
      for (const [a, w] of PEN_Z) { pencere('z', HX0 + tm, a, w, -1); pencere('z', HX1 - tm, a, w, 1); }
    }
    KUT(HX0 + WT, HX1 - WT, cz - ZY + WT, cz + ZY - WT, 0, 0.42, 'harim');               // halılı zemin
    // tavan: merkezî karenin altı açık (kubbeye kadar boşluk), çevresi düz tavan; üstü çatı olarak inilebilir
    for (const [x0, x1, z0, z1] of [[HX0 + WT, HX1 - WT, cz - ZY + WT, cz - 6.5], [HX0 + WT, HX1 - WT, cz + 6.5, cz + ZY - WT], [HX0 + WT, KX0, cz - 6.5, cz + 6.5], [KX1, HX1 - WT, cz - 6.5, cz + 6.5]])
      KUT(x0, x1, z0, z1, BODY - 0.3, BODY + 0.3, 'cami');
    KUT(HX1, AX1, cz - ZY, cz + ZY, 0, 0.42, 'avlu');
    // gövde üstü çatı döşemesi (kurşun) ve saçak silmesi
    for (const [x0, x1, z0, z1] of [[HX0 - 0.3, HX1 + 0.3, cz - ZY - 0.3, cz - 6.5], [HX0 - 0.3, HX1 + 0.3, cz + 6.5, cz + ZY + 0.3], [HX0 - 0.3, KX0, cz - 6.5, cz + 6.5], [KX1, HX1 + 0.3, cz - 6.5, cz + 6.5]])
      Y.ekle(G.kutu, kursun, (x0 + x1) / 2, BODY + 0.15, (z0 + z1) / 2, 0, 0, 0, x1 - x0, 0.3, z1 - z0);
    // payandalar (kuzey ve güney cephe): dışa taşan kalın taş ayaklar
    for (const s of [-1, 1]) for (const px of [HX0 + 2, HC - 6, HC + 6, HX1 - 2]) {
      const z0 = cz + s * ZY, z1 = z0 + s * 1.2;
      duvar(px - 0.7, px + 0.7, Math.min(z0, z1), Math.max(z0, z1), 0.4, BODY - 0.5, duzTas, 2, 2);
      Y.ekle(new THREE.CylinderGeometry(0.05, 1, 1.4, 4, 1), kursun, px, BODY - 0.5 + 0.35, z0 + s * 0.6, 0, Math.PI / 4, 0, 0.75, 0.5, 0.75);
      KUT(px - 0.7, px + 0.7, Math.min(z0, z1), Math.max(z0, z1), 0, BODY - 0.5);
    }
    // merkezî kare (kubbe kaidesi, kemer alınlıkları): 13 × 13 m, 10 → 16 m
    {
      for (const s of [-1, 1]) { const z0 = s < 0 ? cz - 6.5 : cz + 6.5 - KT; duvar(KX0, KX1, z0, z0 + KT, BODY, KARE, tas, 4.33, 10); KUT(KX0, KX1, z0, z0 + KT, BODY - 0.3, KARE, 'cami'); }
      for (const s of [-1, 1]) { const x0 = s < 0 ? KX0 : KX1 - KT; duvar(x0, x0 + KT, cz - 6.5 + KT, cz + 6.5 - KT, BODY, KARE, tas, 4.33, 10); KUT(x0, x0 + KT, cz - 6.5, cz + 6.5, BODY - 0.3, KARE, 'cami'); }
    }
    // kemer alınlıklarındaki büyük pencereler: kuzey ve güney yüzlerde yarım daire kemer (tympanum)
    for (const s of [-1, 1]) {
      Y.ekle(new THREE.CircleGeometry(5.6, 24, 0, Math.PI), kasnakM, HC, BODY + 0.2, cz + s * 6.52, 0, s > 0 ? 0 : Math.PI, 0);
    }
    // kubbe: kasnak (24 pencere) + kurşun kubbe + âlem
    kubbe(HC, KARE, cz, R, KASNAK, kasnakM, 1.6);
    // kasnak payandaları (kubbe eteğinde 24 küçük destek)
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + Math.PI / 24; Y.ekle(G.kutu, duzTas, HC + Math.cos(a) * (R + 0.25), KARE + KASNAK / 2, cz + Math.sin(a) * (R + 0.25), 0, -a, 0, 0.5, KASNAK, 0.4); }
    // çarpışma: kubbeyi kademeli kutularla yaklaşıkla (kubbeye inilebilir)
    {
      const y0 = KARE + KASNAK, rr = R * 0.97;
      KUT(HC - rr * 0.92, HC + rr * 0.92, cz - rr * 0.92, cz + rr * 0.92, KARE, y0, 'ev');
      for (const [a, b2] of [[0, 0.35], [0.35, 0.62], [0.62, 0.82], [0.82, 0.95], [0.95, 1]]) {
        const yh = y0 + R * 0.92 * b2, w = rr * Math.sqrt(1 - a * a) * 0.85;
        KUT(HC - w, HC + w, cz - w, cz + w, y0 + R * 0.92 * a, yh, 'kubbe');
      }
      // kapı açıksa bu kutular yalnız dışarıdan çarpılır/inilir; içeride kubbe kabuğu C.icCarp ile çözülür
      for (let i = KUTULAR.length - 6; i < KUTULAR.length; i++) KUTULAR[i].dis = true;
    }
    // yarım kubbeler: kıble ekseninde (batı ve doğu), merkez karenin kenarına yaslanır
    for (const s of [-1, 1]) {
      const x = HC + s * 6.5;
      Y.ekle(G.yarim, kursun, x, BODY, cz, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 5.8, 5.6, 5.8);
      // yarım kubbenin pencereli eteği
      Y.ekle(new THREE.CylinderGeometry(5.85, 5.85, 0.9, 20, 1, true, s > 0 ? 0 : Math.PI, Math.PI), kasnakM, x, BODY + 0.45, cz, 0, 0, 0);
      for (const [a, b2] of [[0, 0.5], [0.5, 0.85], [0.85, 1]]) { const w = 5.6 * Math.sqrt(1 - a * a) * 0.9, yh = BODY + 5.6 * b2; KUT(s > 0 ? x : x - w, s > 0 ? x + w : x, cz - w, cz + w, BODY + 5.6 * a, yh, 'kubbe'); }
      // eksedra kubbecikleri (yarım kubbenin iki yanında)
      for (const t of [-1, 1]) { const ex = x + s * 3.2, ez = cz + t * 7.6; kubbe(ex, BODY, ez, 2.6, 0.6, kasnakM, 0.6); KUT(ex - 2, ex + 2, ez - 2, ez + 2, BODY, BODY + 2.9, 'kubbe'); }
    }
    // yan galeriler: kuzey ve güneyde 4'er küçük kubbe
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const gx = HX0 + 3 + i * 6, gz = cz + s * 9.4;
      if (Math.abs(gx - HC) < 4) { kubbe(gx, BODY, gz, 2.3, 0.5, kasnakM, 0.55); KUT(gx - 1.8, gx + 1.8, gz - 1.8, gz + 1.8, BODY, BODY + 2.6, 'kubbe'); }
      else { kubbe(gx, BODY, gz, 2.0, 0.4, kasnakM, 0.5); KUT(gx - 1.6, gx + 1.6, gz - 1.6, gz + 1.6, BODY, BODY + 2.2, 'kubbe'); }
    }
    // ağırlık kuleleri: merkez karenin dört köşesinde sekizgen kulecikler ve kubbecikleri
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = HC + sx * 6.5, z = cz + sz * 6.5;
      Y.ekle(G.sil8, duzTas, x, KARE + 1.3, z, 0, Math.PI / 8, 0, 1.25, 2.6, 1.25);
      Y.ekle(G.sil8, kasnakM, x, KARE + 2.9, z, 0, Math.PI / 8, 0, 1.0, 0.6, 1.0);
      kubbe(x, KARE + 3.2, z, 1.0, 0, null, 0.45);
      DIREKLER.push({ x, z, h: KARE + 4.4, R: 1.25 });
    }
    // mihrap duvarı tarafında (batı) çıkıntılı mihrap nişi
    duvar(HX0 - 1.4, HX0, cz - 3, cz + 3, 0.4, 7, duzTas, 2, 2);
    Y.ekle(new THREE.CylinderGeometry(3.1, 3.1, 0.4, 16, 1, false, Math.PI, Math.PI), kursun, HX0 - 0.1, 7.2, cz, 0, 0, 0);
    KUT(HX0 - 1.4, HX0, cz - 3, cz + 3, 0, 7.4, 'cami');

    /* ===================== HARİMİN İÇİ (pencerelerden her zaman görünür; kapı Ramazan'da açılır) ===================== */
    {
      const I0 = HX0 + WT, I1 = HX1 - WT, J0 = cz - ZY + WT, J1 = cz + ZY - WT, YZ = 0.42, YT = BODY - 0.3;   // iç sınırlar, zemin, tavan
      const plan = (L, H, tekrarU, tekrarV) => { const g = new THREE.PlaneGeometry(L, H), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tekrarU, uv.getY(i) * tekrarV); return g; };
      // halı: her saf 1,2 m; seccade kemerleri kıbleye (batıya) bakar
      { const hm = std({ map: halıDokusu(), roughness: 1 }); const g = plan(J1 - J0, I1 - I0, (J1 - J0) / 4.4, (I1 - I0) / 1.2); g.rotateZ(Math.PI / 2); Y.ekle(g, hm, (I0 + I1) / 2, YZ + 0.01, cz, -Math.PI / 2, 0, 0); }
      // düz tavan: kalem işi kare göbekler
      const tavM = std({ map: doku(256, 256, (x, w, h) => {
        x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a2a22'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
        x.fillStyle = '#1d4f8a'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 40 : 80; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.closePath(); x.fill();
        x.fillStyle = '#d9b25a'; x.beginPath(); x.arc(128, 128, 22, 0, Math.PI * 2); x.fill();
      }), side: THREE.DoubleSide });
      for (const [x0, x1, z0, z1] of [[I0, I1, J0, cz - 6.5], [I0, I1, cz + 6.5, J1], [I0, KX0, cz - 6.5, cz + 6.5], [KX1, I1, cz - 6.5, cz + 6.5]])
        Y.ekle(plan(x1 - x0, z1 - z0, (x1 - x0) / 4, (z1 - z0) / 4), tavM, (x0 + x1) / 2, YT - 0.01, (z0 + z1) / 2, Math.PI / 2, 0, 0);
      // fil ayakları: merkezî kareyi taşıyan dört kalın ayak
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = HC + sx * 6.5, z = cz + sz * 6.5;
        duvar(x - 1.25, x + 1.25, z - 1.25, z + 1.25, YZ, YT, duzTas, 2.5, 2.5);
        Y.ekle(G.kutu, icM, x, YZ + 1.2, z, 0, 0, 0, 2.56, 2.4, 2.56);   // ayağın dibinde çini kuşağı
        KUT(x - 1.25, x + 1.25, z - 1.25, z + 1.25, 0, YT, 'duvar');
      }
      // merkezî karenin iç yüzlerinde büyük kemer pencereleri ve köşelerde pandantifler
      for (const s of [-1, 1]) Y.ekle(new THREE.CircleGeometry(5.0, 24, 0, Math.PI), kasnakM, HC, BODY + 0.2, cz + s * (6.5 - KT - 0.02), 0, s > 0 ? Math.PI : 0, 0);
      for (const s of [-1, 1]) Y.ekle(new THREE.CircleGeometry(5.0, 24, 0, Math.PI), kasnakM, HC + s * (6.5 - KT - 0.02), BODY + 0.2, cz, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
      { const sh = new THREE.Shape(); sh.moveTo(-6.5, -6.5); sh.lineTo(6.5, -6.5); sh.lineTo(6.5, 6.5); sh.lineTo(-6.5, 6.5); sh.closePath();
        const delik = new THREE.Path(); delik.absarc(0, 0, R - 0.15, 0, Math.PI * 2, true); sh.holes.push(delik);
        Y.ekle(new THREE.ShapeGeometry(sh, 24), std({ map: duzTasDoku, side: THREE.DoubleSide }), HC, KARE - 0.02, cz, Math.PI / 2, 0, 0); }
      // kasnağın içi (24 pencereden ışık) ve kubbenin içi (kalem işi)
      { const km = std({ map: doku(512, 128, (x, w, h) => { x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) sivriKemer(x, (i + 0.5) * (w / 6), 112, 40, 86, '#fff3d0', ['#b9a888', 4]); }), side: THREE.BackSide, emissive: '#ffe6b0', emissiveIntensity: 0 });
        km.userData.gunduz = 0.35; GECE.malz.push([km, 0.8]);
        const g = new THREE.CylinderGeometry(R - 0.15, R - 0.15, KASNAK, 48, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
        Y.ekle(g, km, HC, KARE + KASNAK / 2, cz); }
      { const dm = std({ map: kubbeIcDokusu(), side: THREE.BackSide, roughness: 0.9 });
        Y.ekle(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), dm, HC, KARE + KASNAK, cz, 0, Math.PI, 0, R - 0.15, (R - 0.15) * 0.92, R - 0.15); }
      // mihrap (batı duvarı ortasında) ve iki yanında şamdanlar
      Y.ekle(new THREE.PlaneGeometry(3.2, 6.4), std({ map: mihrapDokusu() }), I0 + 0.04, YZ + 3.2, cz, 0, Math.PI / 2, 0);
      for (const s of [-1, 1]) { Y.ekle(G.sil16, altin, I0 + 0.6, YZ + 0.9, cz + s * 2.2, 0, 0, 0, 0.08, 1.8, 0.08); Y.ekle(G.sil16, seref, I0 + 0.6, YZ + 1.95, cz + s * 2.2, 0, 0, 0, 0.12, 0.3, 0.12); DIREKLER.push({ x: I0 + 0.6, z: cz + s * 2.2, h: YZ + 2.1, R: 0.15 }); }
      // minber: mihrabın sağında, doğudan batıya yükselen mermer merdiven; tepede külahlı köşk
      {
        const z0 = cz - 5.3, z1 = z0 + 1.3, n = 8, ad = 0.7, yh = 0.55, xB = I0 + 1.2;   // basamak derinliği ve yüksekliği
        for (let i = 0; i < n; i++) {
          const xa = xB + (n - 1 - i) * ad + 1.4, ust = YZ + (i + 1) * yh;
          Y.ekle(G.kutu, mermer, xa + ad / 2, (YZ + ust) / 2, (z0 + z1) / 2, 0, 0, 0, ad, ust - YZ, z1 - z0);
          KUT(xa, xa + ad, z0, z1, 0, ust, 'minber');
        }
        const ust = YZ + n * yh;   // köşk döşemesi
        Y.ekle(G.kutu, mermer, xB + 0.7, (YZ + ust) / 2, (z0 + z1) / 2, 0, 0, 0, 1.4, ust - YZ, z1 - z0); KUT(xB, xB + 1.4, z0, z1, 0, ust, 'minber');
        for (const s of [-1, 1]) {   // korkuluklar (eğimli)
          const L = Math.hypot(n * ad, n * yh), a = Math.atan2(n * yh, n * ad);
          Y.ekle(G.kutu, altin, xB + 1.4 + n * ad / 2, YZ + n * yh / 2 + 0.9, s < 0 ? z0 + 0.05 : z1 - 0.05, 0, 0, a, L, 0.06, 0.06);
        }
        for (const [dx, dz] of [[0.1, 0.1], [1.3, 0.1], [0.1, 1.2], [1.3, 1.2]]) { Y.ekle(G.sil16, sutunM, xB + dx, ust + 1.2, z0 + dz, 0, 0, 0, 0.07, 2.4, 0.07); DIREKLER.push({ x: xB + dx, z: z0 + dz, h: ust + 2.4, R: 0.09 }); }
        Y.ekle(G.kutu, duzTas, xB + 0.7, ust + 2.5, (z0 + z1) / 2, 0, 0, 0, 1.5, 0.2, 1.4);
        Y.ekle(new THREE.ConeGeometry(0.95, 2.6, 8, 1), kursun, xB + 0.7, ust + 3.9, (z0 + z1) / 2, 0, Math.PI / 8, 0); alem(xB + 0.7, ust + 5.15, (z0 + z1) / 2, 0.5);
        KUT(xB, xB + 1.4, z0, z1, ust + 2.4, ust + 3.2, 'minber');
        // giriş kapısı (alt uçta) ve kapı üstü taç
        const xg = xB + 1.4 + n * ad + 0.1;
        for (const s of [-1, 1]) { Y.ekle(G.kutu, mermer, xg, YZ + 1.4, s < 0 ? z0 + 0.1 : z1 - 0.1, 0, 0, 0, 0.2, 2.8, 0.2); KUT(xg - 0.1, xg + 0.1, s < 0 ? z0 : z1 - 0.2, s < 0 ? z0 + 0.2 : z1, 0, YZ + 2.8, 'minber'); }
        Y.ekle(G.kutu, altin, xg, YZ + 2.9, (z0 + z1) / 2, 0, 0, 0, 0.25, 0.25, z1 - z0);
        C.minber = { x: xB + 0.7, z: (z0 + z1) / 2, y: ust };
      }
      // vaaz kürsüsü: mihrabın solunda, ahşap, üstüne inilebilir
      { const kx = I0 + 5.2, kz = cz + 5.6, ah = std({ color: '#6b4428', roughness: 0.7 });
        Y.ekle(G.kutu, ah, kx, YZ + 1.0, kz, 0, 0, 0, 1.6, 2.0, 1.6); Y.ekle(G.kutu, altin, kx, YZ + 2.03, kz, 0, 0, 0, 1.7, 0.06, 1.7);
        KUT(kx - 0.8, kx + 0.8, kz - 0.8, kz + 0.8, 0, YZ + 2.06, 'kursu'); C.kursu = { x: kx, z: kz, y: YZ + 2.06 }; }
      // müezzin mahfili: kapının sağında, dört sütun üstünde yükseltilmiş balkon (altından da geçilir)
      { const mx0 = I1 - 5.2, mx1 = I1, mz0 = cz + 3.4, mz1 = cz + 9.4, my = 2.9;
        Y.ekle(G.kutu, mermer, (mx0 + mx1) / 2, my + 0.15, (mz0 + mz1) / 2, 0, 0, 0, mx1 - mx0, 0.3, mz1 - mz0);
        KUT(mx0, mx1, mz0, mz1, my, my + 0.3, 'mahfil');
        for (const [x, z] of [[mx0 + 0.3, mz0 + 0.3], [mx0 + 0.3, mz1 - 0.3], [mx1 - 0.6, mz0 + 0.3]]) { Y.ekle(G.sil16, sutunM, x, (YZ + my) / 2, z, 0, 0, 0, 0.18, my - YZ, 0.18); DIREKLER.push({ x, z, h: my, R: 0.2 }); }
        const kg = plan(mz1 - mz0, 0.8, (mz1 - mz0) / 4, 1); Y.ekle(kg, korkulukM, mx0 + 0.02, my + 0.7, (mz0 + mz1) / 2, 0, Math.PI / 2, 0);
        const kg2 = plan(mx1 - mx0, 0.8, (mx1 - mx0) / 4, 1); Y.ekle(kg2, korkulukM, (mx0 + mx1) / 2, my + 0.7, mz0 + 0.02, 0, 0, 0);
        C.mahfil = { x: (mx0 + mx1) / 2, z: (mz0 + mz1) / 2, y: my + 0.3 }; }
      // büyük avize: kubbeden sarkan iki halka kandil (içinden geçilebilir; halkaya değme)
      const AVIZE = [{ r: 6.0, y: 4.6 }, { r: 3.2, y: 4.1 }];
      for (const a of AVIZE) {
        Y.ekle(new THREE.TorusGeometry(a.r, 0.07, 6, 96), altin, HC, a.y, cz, Math.PI / 2, 0, 0);
        const n = Math.round(a.r * 8);
        for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; Y.ekle(G.sil8, seref, HC + Math.cos(t) * a.r, a.y + 0.12, cz + Math.sin(t) * a.r, 0, 0, 0, 0.06, 0.22, 0.06); }
        for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2, x = HC + Math.cos(t) * a.r, z = cz + Math.sin(t) * a.r, L = KARE - a.y;
          Y.ekle(G.sil8, altin, x, a.y + L / 2, z, 0, 0, 0, 0.012, L, 0.012); }
      }
      // gece içerisi kandillerle aydınlanır
      { const l = new THREE.PointLight('#ffd9a0', 0, 34, 1.4); l.position.set(HC, 6, cz); l.visible = false; grup.add(l); GECE.isik.push([l, 1.6]); }

      // içeride miyiz? (harim + merkezî kubbe boşluğu)
      const KI0 = KX0 + KT, KI1 = KX1 - KT, KJ0 = cz - 6.5 + KT, KJ1 = cz + 6.5 - KT, YK = KARE + KASNAK;
      C.icMekan = (p) => p.x > I0 + 0.1 && p.x < I1 - 0.1 && p.z > J0 + 0.1 && p.z < J1 - 0.1 &&
        (p.y < YT || (p.x > KI0 && p.x < KI1 && p.z > KJ0 && p.z < KJ1 && p.y < YK + R));
      // iç kabuk: kasnak silindiri, kubbe yarım elipsoidi, avize halkaları. temas(n, pay, ad) ana betikteki işlevdir.
      const _n = new THREE.Vector3();
      C.icCarp = function (p, rD, temas) {
        let enYakin = Infinity;
        const dx = p.x - HC, dz = p.z - cz, dh = Math.hypot(dx, dz) || 1e-6, Ri = R - 0.15;
        if (p.y > KARE && p.y < YK) {                        // kasnak duvarı
          const pay = dh + rD - Ri; enYakin = Math.min(enYakin, -pay);
          if (pay > 0) temas(_n.set(-dx / dh, 0, -dz / dh), pay, 'duvar');
        } else if (p.y >= YK) {                                    // kubbe kabuğu (eliptik)
          const a = Ri, c = Ri * 0.92, ey = p.y - YK, q = Math.hypot(dh / a, ey / c);
          const pay = (q - 1) * Math.min(a, c) + rD; enYakin = Math.min(enYakin, -pay);
          if (pay > 0) temas(_n.set(-dx / (a * a), -ey / (c * c), -dz / (a * a)).normalize(), pay, 'duvar');
        }
        for (const A of AVIZE) {                                   // avize halkası (torus)
          const ey = p.y - A.y; if (Math.abs(ey) > rD + 0.3) continue;
          const kx = HC + dx / dh * A.r, kz = cz + dz / dh * A.r;
          _n.set(p.x - kx, ey, p.z - kz); const d = _n.length() || 1e-6, pay = 0.1 + rD - d;
          enYakin = Math.min(enYakin, -pay);
          if (pay > 0) temas(_n.multiplyScalar(1 / d), pay, 'avize');
        }
        return enYakin;
      };
    }

    /* ===================== AVLU ===================== */
    const AX0 = HX1, IX0 = AX0 + 4, IX1 = AX1 - 3, IZ0 = cz - ZY + 3, IZ1 = cz + ZY - 3;   // açık avlu iç alanı
    // avlu zemini: mermer
    { const g = new THREE.PlaneGeometry(AX1 - AX0, 2 * ZY); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (AX1 - AX0) / 3, uv.getY(i) * (2 * ZY) / 3); Y.ekle(g, mermer, (AX0 + AX1) / 2, 0.42, cz, -Math.PI / 2, 0, 0); }
    // dış duvarlar (kuzey, güney, doğu); doğu duvarında taçkapı boşluğu
    const DT = 0.7, DH = 6;
    for (const s of [-1, 1]) { const z0 = s < 0 ? cz - ZY : cz + ZY - DT, z1 = z0 + DT; duvar(AX0, AX1, z0, z1, 0.4, DH, tas, 4, 10); KUT(AX0, AX1, z0, z1, 0, DH); }
    for (const [z0, z1] of [[cz - ZY, cz - 2], [cz + 2, cz + ZY]]) { duvar(AX1 - DT, AX1, z0, z1, 0.4, DH, tas, 4, 10); KUT(AX1 - DT, AX1, z0, z1, 0, DH); }
    // taçkapı: dışa taşan yüksek portal, sivri kemerli giriş (4 m genişlik, 5 m yükseklik boşluk)
    {
      const x0 = AX1 - DT - 0.3, x1 = AX1 + 1.4, H = 9.5;
      for (const [z0, z1] of [[cz - 3.2, cz - 2], [cz + 2, cz + 3.2]]) { duvar(x0, x1, z0, z1, 0.4, H, duzTas, 2, 2); KUT(x0, x1, z0, z1, 0, H); }
      duvar(x0, x1, cz - 2, cz + 2, 5.2, H, duzTas, 2, 2); KUT(x0, x1, cz - 2, cz + 2, 5.2, H, 'cami');
      const on = new THREE.PlaneGeometry(6.4, H - 0.4); Y.ekle(on, tackapiM, x1 + 0.02, 0.4 + (H - 0.4) / 2, cz, 0, Math.PI / 2, 0);
      Y.ekle(on, tackapiM, x0 - 0.02, 0.4 + (H - 0.4) / 2, cz, 0, -Math.PI / 2, 0);
      Y.ekle(G.kutu, kursun, (x0 + x1) / 2, H + 0.1, cz, 0, 0, 0, x1 - x0 + 0.3, 0.2, 6.7);
      // basamaklar
      for (let i = 0; i < 3; i++) Y.ekle(G.kutu, mermer, x1 + 0.5 + i * 0.4, 0.3 - i * 0.1, cz, 0, 0, 0, 1.2 - i * 0.4 + 0.4, 0.2, 4.2 + i * 0.4);
    }
    // revaklar: kuzey, güney, doğu (3 m derin, 4,6 m'ye kadar sütunlu, kubbeli); batıda son cemaat yeri (4 m, 6,6 m)
    // revak: açık kenarı (acik) avluya bakan, sütunlu, kubbeli galeri. Sütunlar açık kenarda bölme sınırlarında,
    // her bölmenin üstünde bir kubbe; açık kenar beyaz-kırmızı almaşık sivri kemerli (dokuda alfa ile oyulmuş).
    const revak = (x0, x1, z0, z1, H, acik) => {
      const eksX = acik[0] === 'z', L = eksX ? x1 - x0 : z1 - z0, D = eksX ? z1 - z0 : x1 - x0;
      const n = Math.max(1, Math.round(L / 3.2)), bay = L / n, r = Math.min(bay, D) / 2 - 0.08;
      const kx = acik === 'x0' ? x0 : acik === 'x1' ? x1 : 0, kz = acik === 'z0' ? z0 : acik === 'z1' ? z1 : 0;
      Y.ekle(G.kutu, duzTas, (x0 + x1) / 2, H + 0.25, (z0 + z1) / 2, 0, 0, 0, x1 - x0, 0.5, z1 - z0);
      KUT(x0, x1, z0, z1, H, H + 0.5, 'cami');
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * bay, x = eksX ? x0 + t : (x0 + x1) / 2, z = eksX ? (z0 + z1) / 2 : z0 + t;
        kubbe(x, H + 0.5, z, r, 0.3, duzTas, 0.35);
      }
      KUT(x0 + (eksX ? 0 : 0.4), x1 - (eksX ? 0 : 0.4), z0 + (eksX ? 0.4 : 0), z1 - (eksX ? 0.4 : 0), H + 0.5, H + 0.5 + r * 0.8, 'kubbe');
      for (let i = 0; i <= n; i++) {
        const cx2 = eksX ? x0 + i * bay : kx + (acik === 'x0' ? 0.3 : -0.3), cz2 = eksX ? kz + (acik === 'z0' ? 0.3 : -0.3) : z0 + i * bay;
        Y.ekle(G.sil16, sutunM, cx2, 0.4 + (H - 0.4) / 2, cz2, 0, 0, 0, 0.24, H - 0.4, 0.24);
        Y.ekle(G.kutu, duzTas, cx2, H - 0.2, cz2, 0, 0, 0, 0.6, 0.4, 0.6);
        Y.ekle(G.kutu, duzTas, cx2, 0.55, cz2, 0, 0, 0, 0.55, 0.3, 0.55);
        DIREKLER.push({ x: cx2, z: cz2, h: H, R: 0.3 });
      }
      // kemer dizisi (açık kenarın düzleminde, sütunların hemen içinde)
      const g = new THREE.PlaneGeometry(L, H - 0.4), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
      if (eksX) Y.ekle(g, revakM, (x0 + x1) / 2, 0.4 + (H - 0.4) / 2, kz + (acik === 'z0' ? 0.3 : -0.3), 0, 0, 0);
      else Y.ekle(g, revakM, kx + (acik === 'x0' ? 0.3 : -0.3), 0.4 + (H - 0.4) / 2, (z0 + z1) / 2, 0, Math.PI / 2, 0);
    };
    const RZ0 = cz - ZY + DT, RZ1 = cz + ZY - DT, RX1 = AX1 - DT;
    revak(AX0 + 4, IX1, RZ0, IZ0, 4.6, 'z1');            // güney
    revak(AX0 + 4, IX1, IZ1, RZ1, 4.6, 'z0');            // kuzey
    revak(IX1, RX1, IZ0, IZ1, 4.6, 'x0');                // doğu
    revak(AX0, AX0 + 4, RZ0, RZ1, 6.6, 'x1');            // son cemaat yeri (daha yüksek, daha büyük kubbeler)
    // köşe bölmeleri (doğu revağı ile kuzey/güney revaklarının birleştiği kareler)
    for (const [z0, z1] of [[RZ0, IZ0], [IZ1, RZ1]]) {
      Y.ekle(G.kutu, duzTas, (IX1 + RX1) / 2, 4.85, (z0 + z1) / 2, 0, 0, 0, RX1 - IX1, 0.5, z1 - z0);
      KUT(IX1, RX1, z0, z1, 4.6, 5.1, 'cami'); kubbe((IX1 + RX1) / 2, 5.1, (z0 + z1) / 2, Math.min(RX1 - IX1, z1 - z0) / 2 - 0.08, 0.3, duzTas, 0.35);
    }
    // harim kapısı (son cemaat yerinin arkasında): kapalıyken yeşil ahşap kanat ve "Ramazan'da açılacak" levhası
    if (!ACIK) {
      Y.ekle(G.kutu, yesil, HX1 - WT / 2, 0.4 + KAPI_Y / 2, cz, 0, 0, 0, 0.2, KAPI_Y, 2 * KAPI_Z);        // kapalı ahşap kanatlar
      KUT(HX1 - WT, HX1, cz - KAPI_Z, cz + KAPI_Z, 0, KAPI_Y + 0.4, 'cami');
      const lv = std({ map: levhaDokusu(['RAMAZAN\'DA AÇILACAK', 'Caminin içi ilk teravih akşamı', 'ziyarete açılıyor · 7 Şubat 2027']), emissive: '#ffffff', emissiveIntensity: 0 });
      lv.emissiveMap = lv.map; GECE.malz.push([lv, 0.7]);
      Y.ekle(new THREE.PlaneGeometry(3.2, 1.2), lv, HX1 + 0.05, 5.6, cz, 0, Math.PI / 2, 0);
      C.kapi = { x: HX1 + 2, z: cz };
    } else {
      // açık kapı kanatları (içe doğru açılmış) ve söve
      for (const s of [-1, 1]) Y.ekle(G.kutu, yesil, HX1 - WT - 0.75, 0.4 + KAPI_Y / 2, cz + s * (KAPI_Z - 0.06), 0, 0, 0, 1.5, KAPI_Y, 0.08);
      Y.ekle(G.kutu, mermer, HX1 - WT / 2, 0.42 + 0.02, cz, 0, 0, 0, WT, 0.04, 2 * KAPI_Z);
    }
    // şadırvan: sekizgen havuz, musluklar, sütunlu çardak, kurşun saçaklı kubbe ve âlem
    {
      const sx = (IX0 + IX1) / 2, sz = cz;
      Y.ekle(G.sil8, mermer, sx, 0.75, sz, 0, Math.PI / 8, 0, 2.1, 0.7, 2.1);
      Y.ekle(G.sil8, std({ color: '#4d93b6', roughness: 0.1, metalness: 0.3 }), sx, 1.11, sz, 0, Math.PI / 8, 0, 1.75, 0.02, 1.75);
      Y.ekle(G.sil8, mermer, sx, 1.6, sz, 0, Math.PI / 8, 0, 0.9, 1.2, 0.9);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        Y.ekle(G.sil16, sutunM, sx + Math.cos(a) * 2.25, 0.4 + 1.6, sz + Math.sin(a) * 2.25, 0, 0, 0, 0.13, 3.2, 0.13);
        Y.ekle(G.kutu, altin, sx + Math.cos(a) * 0.95, 1.55, sz + Math.sin(a) * 0.95, 0, -a, 0, 0.18, 0.05, 0.05);
      }
      Y.ekle(G.sil8, duzTas, sx, 3.7, sz, 0, Math.PI / 8, 0, 2.7, 0.3, 2.7);
      Y.ekle(new THREE.ConeGeometry(3.2, 0.9, 8, 1, true), kursun, sx, 4.2, sz, 0, Math.PI / 8, 0);
      kubbe(sx, 4.4, sz, 1.4, 0.3, duzTas, 0.5);
      DIREKLER.push({ x: sx, z: sz, h: 3.6, R: 2.3 });
      KUT(sx - 2.3, sx + 2.3, sz - 2.3, sz + 2.3, 3.6, 4.6, 'sadirvan');
      C.sadirvan = { x: sx, z: sz };
    }

    /* ===================== MİNARELER ===================== */
    const minareler = [];
    const minare = (x, z, H, serefeler) => {
      // kaide (kürsü): sekizgen, 4 m
      Y.ekle(G.sil8, duzTas, x, 2.4, z, 0, Math.PI / 8, 0, 1.55, 4, 1.55);
      Y.ekle(new THREE.CylinderGeometry(1.05, 1.55, 1.2, 16, 1), duzTas, x, 5.0, z);           // pabuç
      let y = 5.6;
      for (const ys of serefeler) {
        Y.ekle(G.sil16, duzTas, x, (y + ys) / 2, z, 0, 0, 0, 1.0, ys - y, 1.0);                // gövde (16 yüzlü)
        Y.ekle(new THREE.CylinderGeometry(1.55, 1.0, 0.9, 16, 1), duzTas, x, ys + 0.45, z);    // mukarnaslı şerefe altı
        Y.ekle(G.sil16, duzTas, x, ys + 0.95, z, 0, 0, 0, 1.6, 0.1, 1.6);                      // şerefe döşemesi
        const kg = new THREE.CylinderGeometry(1.6, 1.6, 0.9, 32, 1, true), uv = kg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
        Y.ekle(kg, korkulukM, x, ys + 1.45, z);                                                // korkuluk
        Y.ekle(new THREE.TorusGeometry(1.6, 0.05, 4, 32), seref, x, ys + 1.92, z, Math.PI / 2, 0, 0);   // şerefe kandilleri (gece yanar)
        y = ys + 1.0;
      }
      const petek = y + 2.8;
      Y.ekle(G.sil16, duzTas, x, (y + petek) / 2, z, 0, 0, 0, 0.78, petek - y, 0.78);          // petek
      Y.ekle(G.sil16, duzTas, x, petek + 0.15, z, 0, 0, 0, 0.98, 0.3, 0.98);                  // külah saçağı
      Y.ekle(new THREE.ConeGeometry(0.95, H - petek - 1.5, 16, 1), kursun, x, petek + 0.3 + (H - petek - 1.5) / 2, z);   // külah (kurşun)
      alem(x, H - 1.25, z, 1.0);
      // gövde ince (R 1,05); şerefeler etrafında dolanan dar balkonlara dron inebilir (öğretmen isteği, Aralık 2026)
      DIREKLER.push({ x, z, h: H - 1.2, R: 1.05 });
      KUT(x - 1.6, x + 1.6, z - 1.6, z + 1.6, 0, 4.4);
      for (const ys of serefeler) {
        const yy = ys + 0.9, ic = 1.05, dis = 1.52, yr = 0.95;
        KUT(x + ic, x + dis, z - yr, z + yr, yy, yy + 0.1, 'serefe'); KUT(x - dis, x - ic, z - yr, z + yr, yy, yy + 0.1, 'serefe');
        KUT(x - yr, x + yr, z + ic, z + dis, yy, yy + 0.1, 'serefe'); KUT(x - yr, x + yr, z - dis, z - ic, yy, yy + 0.1, 'serefe');
      }
      // en üst şerefede parlayan iniş işareti (gece de görünür)
      { const ys = serefeler[serefeler.length - 1] + 1.0; for (const [dx, dz] of [[1.28, 0], [-1.28, 0], [0, 1.28], [0, -1.28]]) Y.ekle(new THREE.RingGeometry(0.16, 0.22, 20), seref, x + dx, ys + 0.02, z + dz, -Math.PI / 2, 0, 0); }
      minareler.push({ x, z, H, ust: serefeler[serefeler.length - 1] + 1 });
    };
    minare(HX1, cz - ZY - 2, 38, [17, 23, 28.5]);
    minare(HX1, cz + ZY + 2, 38, [17, 23, 28.5]);
    minare(AX1, cz - ZY - 2, 31, [16, 22]);
    minare(AX1, cz + ZY + 2, 31, [16, 22]);

    /* ===================== BAHÇE ===================== */
    // alçak bahçe duvarı (bloğun kenarında), girişlerde boşluk
    const bt = std({ map: duzTasDoku });
    const bduvar = (x0, x1, z0, z1) => { duvar(x0, x1, z0, z1, 0.15, 1.4, bt, 2, 2); Y.ekle(G.kutu, kursun, (x0 + x1) / 2, 1.45, (z0 + z1) / 2, 0, 0, 0, x1 - x0 + 0.1, 0.1, z1 - z0 + 0.1); KUT(x0, x1, z0, z1, 0, 1.5); };
    const BX0 = b.x0 - 1.5, BX1 = b.x1 + 1.5, BZ0 = b.z0 - 1.5, BZ1 = b.z1 + 1.5;
    bduvar(BX0, BX0 + 0.4, BZ0, BZ1);
    bduvar(BX1 - 0.4, BX1, BZ0, cz - 4); bduvar(BX1 - 0.4, BX1, cz + 4, BZ1);
    for (const [z0, z1] of [[BZ0, BZ0 + 0.4], [BZ1 - 0.4, BZ1]]) { bduvar(BX0, (BX0 + BX1) / 2 - 3, z0, z1); bduvar((BX0 + BX1) / 2 + 3, BX1, z0, z1); }
    // bahçe çimi
    { const g = new THREE.PlaneGeometry(BX1 - BX0 - 0.8, BZ1 - BZ0 - 0.8); Y.ekle(g, std({ color: '#5f8f45', roughness: 1 }), (BX0 + BX1) / 2, 0.165, (BZ0 + BZ1) / 2, -Math.PI / 2, 0, 0); }
    // taş yollar: doğu kapısından taçkapıya
    { const g = new THREE.PlaneGeometry(BX1 - AX1, 4); Y.ekle(g, mermer, (AX1 + BX1) / 2, 0.18, cz, -Math.PI / 2, 0, 0); }
    Y.kur(grup);

    // servi ağaçları (ince uzun koyu yeşil), tek InstancedMesh
    {
      const yer = [];
      for (let x = HX0 + 1; x < AX1; x += 4.2) for (const s of [-1, 1]) { const z = cz + s * (ZY + 4.6); if (minareler.some((m) => Math.hypot(m.x - x, m.z - z) < 3)) continue; if (Math.abs(z - cz) + 0.5 < b.z1 - cz + 1) yer.push([x, z]); }
      for (let z = cz - ZY; z <= cz + ZY; z += 4.5) yer.push([BX0 + 1.6, z]);
      const n = yer.length, o = new THREE.Object3D();
      const tac = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.75, 1, 8, 3), std({ color: '#2b4a2c', flatShading: true }), n);
      yer.forEach(([x, z], i) => { const h = 6 + ((i * 7) % 5) * 0.6; o.position.set(x, 0.15 + h / 2 + 0.4, z); o.scale.set(1, h, 1); o.updateMatrix(); tac.setMatrixAt(i, o.matrix); DIREKLER.push({ x, z, h: h + 0.5, R: 0.6 }); });
      tac.castShadow = true; grup.add(tac);
    }

    // mahyalar: üstte uzun minareler, altta kısa minareler (doğudan, avlu kapısı tarafından okunur)
    const m1 = minareler[0], m2 = minareler[1], m3 = minareler[2], m4 = minareler[3];
    // söz her hafta değişir (ortak/mahya.js; yalnız öğretmenin onayladığı sözler asılır)
    const M = (window.MAHYA && MAHYA.aktif()) || { ust: 'İLİM İLİM BİLMEKTİR', alt: 'İLİM KENDİN BİLMEKTİR', kaynak: 'Yunus Emre' };
    C.mahya = M;
    mahyaKur(grup, M.ust, m1.x, m2.z - 1.0, m1.z + 1.0, m1.ust + 1.6);
    mahyaKur(grup, M.alt, m3.x, m4.z - 1.0, m3.z + 1.0, m3.ust + 1.6);
    // bahçe kapısında "Haftanın mahyası" levhası: söz, kaynağı (Kâşif Defteri'ndeki etkinlik bu sözü sorar)
    {
      const lv = std({ map: levhaDokusu(['HAFTANIN MAHYASI', M.ust + ' ' + M.alt, M.kaynak || '']), emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide });
      lv.emissiveMap = lv.map; GECE.malz.push([lv, 0.7]);
      const gx = b.x1 + 2.6, gz = cz + 5.2;
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.35), lv); lm.position.set(gx, 2.1, gz); lm.rotation.y = Math.PI / 2; grup.add(lm);
      for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), std({ color: '#3a3f47' })); d.position.set(gx - 0.02, 1.4, gz + s * 1.7); grup.add(d); DIREKLER.push({ x: gx, z: gz + s * 1.7, h: 2.8, R: 0.06 }); }
    }

    C.harim = { x0: HX0, x1: HX1, z0: cz - ZY, z1: cz + ZY, cx: HC, cz };
    C.avlu = { x0: IX0, x1: IX1, z0: IZ0, z1: IZ1, x: (IX0 + IX1) / 2, z: cz };
    C.kubbe = { x: HC, z: cz, y: KARE + KASNAK + R * 0.92 };
    C.minareler = minareler;
    C.giris = { x: AX1 + 6, z: cz };
    return C;
  };

  // kapalı kapıya yaklaşan drona bir kez not (10 saniyede bir)
  let _kapiNotu = -1e9;
  C.kapiNotu = function (p, t, bildir) {
    if (C.acik || !C.kapi || t - _kapiNotu < 10) return;
    if (Math.hypot(p.x - C.kapi.x, p.z - C.kapi.z) < 3.5 && p.y < 6) { _kapiNotu = t; bildir('Caminin kapısı Ramazan\'da açılacak: 7 Şubat 2027 akşamı', 2600); }
  };

  // kurtarma görevi için camide saklanma yerleri
  C.saklanma = function () {
    if (!C.avlu) return [];
    const a = C.avlu, Y = [];
    Y.push({ x: a.x + 3.2, z: a.z + 0.4, y: 0.42, tur: 'acik', ad: 'cami avlusunda, şadırvanın yanında' });
    Y.push({ x: a.x0 - 2, z: a.z - 5, y: 0.42, tur: 'acik', ad: 'caminin son cemaat yerinde' });
    Y.push({ x: a.x1 + 1.5, z: a.z + 7.5, y: 0.42, tur: 'alti', ad: 'cami revağının bir köşesinde' });
    Y.push({ x: C.sadirvan.x + 0.5, z: C.sadirvan.z + 0.6, y: 4.6, tur: 'cati', ad: 'şadırvanın kubbesinde' });
    Y.push({ x: C.harim.x0 + 6, z: C.harim.z0 + 1.0, y: 10.3, tur: 'cati', ad: 'caminin çatısında, küçük kubbelerin arasında' });
    return Y;
  };
  window.CAMI = C;
})();
