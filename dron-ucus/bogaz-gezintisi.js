/* Boğaz gezintisi: yalnız izlenen, müzikli seyir (?harita=istanbul&gezinti=bogaz).
   Kullanıcı, 28 Ara 2026: açılış sayfasındaki üçüncü görsele tıklayan "direkt Maket İstanbul'da gezinti açsın", "hem Boğaz'ı hem TCG
   Anadolu'yu hem oradaki güzellikleri güzel müzik eşliğinde incelesin. Sadece gezinti, başka bir şey değil."
   - Menü, görev, gösterge ve kart yok: sayfa yüklenince rehber dron (Hezarfen) kendiliğinden yola çıkar, biz arkasından izleriz.
   - Rota sinema çekimi gibi elle çizildi: Kız Kulesi, Dolmabahçe, TCG Anadolu, Ortaköy, üç köprü, hisarlar, Kuleli, Beylerbeyi, Kız Kulesi.
     Her noktanın kendi hızı var; süre = yol / hız toplamıdır (yaklaşık 5,5 dakika) ve yavaş cihazda uzamaz: gerçek saatle ilerler.
   - TCG Anadolu hareketlidir: o bölümün noktaları geminin kendi eksenindedir, gemi nereye giderse dron yanında gider.
   - Gök İstanbul'un o anki saati ve havasıyla açılır; izleyen üstteki saat düğmesinden zamanı değiştirebilir (bogaz-gokyuzu.js).
   - Yalnız bu adresle açılınca yüklenir (index.html); simülatörün kendisine ve oradaki Gezinti düğmesine dokunmaz.
   Bağlantılar: istanbul-gezinti.js → GEZINTI.film (adim, kamera, poz, her, parca); index.html → yukleKapat, sesGuncelle. */
(function () {
  'use strict';
  const F = { parca: 'sultanin-yukselisi', sessiz: false };   // tek parça: gezinti ondan uzun sürerse kendi üstüne yumuşakça bağlanıp sürer (28 Ara 2026, öğretmen: "gezintinin başından sonuna kadar ilk çalan parça çalmaya devam etsin")
  window.BOGAZ_GEZI = F;
  const I = () => window.ISTANBUL, D = () => window.IST_DENIZ, GOK = () => window.BOGAZ_GOK;
  const el = (id) => document.getElementById(id);
  const yumus = (u) => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
  const ara = (a, b, k) => a + (b - a) * k;

  /* ---------------- ROTA ----------------
     Nokta: [x (doğu), z (güney), y (yükseklik), hız (birim/sn)]. 1 birim = 10 m (harita 1:10).
     Durak: ad, yıl, bir cümle; bak: kameranın baktığı yer, w: ne kadar o yana döner. gemi: noktalar TCG Anadolu'nun ekseninde
     [boyuna, enine, y, hız] (+boyuna pruva, −enine iskele).
     Zamanlama (birim, yol boyunca; yazılmazsa ZAMAN'daki olağan değer): yaz = yazı ilk noktadan ne kadar önce çıkar, bit = son
     noktadan ne kadar sonra en geç silinir (olağan süresi 8,5 sn, uzun: true ise 11 sn); don = kamera dönmeye ne kadar önce
     başlar, donL = dönüşün boyu; birak = kamera son noktadan ne kadar önce bırakır, birakL = bırakışın boyu.
     Yazı, yapı karedeyken çıkmalı ve okunacak kadar kalmalı. 28 Ara 2026 (öğretmen: "15 Temmuz'u geçti ama FSM'yi gösterdi. 15
     Temmuz da önemli köprü"): yazısı köprünün altından geçildikten sonra çıkıyordu, köprü arkada kalıyordu. Köprüler artık bütün
     açıklıklarıyla görünürken, yaklaşırken tanıtılır. */
  const ZAMAN = { yaz: 16, bit: 14, don: 26, donL: 34, birak: 8, birakL: 22 };
  const GEMI_YER = 0.232;   // gemiyle buluşma yeri (orta hattın oranı): Ortaköy açığı, 15 Temmuz Köprüsü hemen arkada
  const TEPE = { vapur: 4.6, tanker: 8.1, konteyner: 7.4, balikci: 2.2, yelkenli: 5.5, surat: 0.6 };   // teknelerin en yüksek yeri (birim)
  const ROTA = [
    { n: [[36, 118, 19, 9], [84, 50, 14.5, 12], [128, -8, 10.5, 8.5]] },
    { ad: 'Kız Kulesi', yil: 'Bizans\'tan bugüne', yazi: 'Küçük bir adacığın üstünde; yüzyıllar boyunca gözetleme yeri ve deniz feneri oldu.',
      bak: [169.7, -58.7, 5.2], w: 0.97, n: [[150, -38, 8.4, 6], [148.5, -60, 8, 5.2], [150, -90, 9, 7.5]] },
    { n: [[122, -156, 13, 17]] },
    { ad: 'Dolmabahçe Sarayı', yil: '1843–1856', yazi: 'Adı doldurulmuş bahçeden gelir: burası eskiden küçük bir koydu.',
      yaz: 9, bak: [142, -268, 5], w: 0.9, n: [[112, -205, 9, 9], [130, -231, 7.8, 6.8], [152, -250, 7.4, 6.6], [180, -268, 7.8, 7.6]] },
    { ad: 'Çırağan Sarayı', yil: '1863–1871', yazi: 'Adı çırağdan, yani meşaleden gelir: burada geceleri kandillerle şenlik yapılırdı.',
      yaz: 30, birak: 14, birakL: 18, bak: [260, -317, 5], w: 0.88, n: [[226, -282, 7.8, 7.8], [248, -290, 7.4, 6.8], [268, -291, 8.2, 6.6]] },
    { ad: '15 Temmuz Şehitler Köprüsü', yil: '1973', yazi: 'Avrupa ile Asya\'yı ilk kez karadan bağladı. Ana açıklığı 1074 metre.',
      yaz: 9, don: 24, donL: 26, birak: -8, bak: [422, -330, 18], w: 0.95, n: [[277, -287, 10.6, 3.6], [288, -281, 12.4, 3]] },
    { ad: 'TCG Anadolu', yil: 'L-400', yazi: '232 metre boyunda, 32 metre eninde. İHA\'lar baştaki 12 derecelik rampadan havalanır.', uzun: true,
      yaz: 1, don: 12, donL: 22, gemi: true, bak: [2, 0, 4.2], w: 0.94, n: [[-29, -17, 9.2, 4.6], [-14, -12.8, 7.8, 5.6], [1, -11.4, 7.1, 5.2], [14, -11, 7.2, 5.4], [26, -11, 7.6, 6.6]] },
    { ad: 'Ortaköy Camii', yil: '1854–1856', yazi: 'Asıl adı Büyük Mecidiye Camii; denizin ışığı geniş pencerelerinden içeri dolar.', uzun: true,
      yaz: 2, birak: 0, bak: [361, -349, 6.2], w: 0.93, n: [[352, -315, 7.7, 5.8], [368, -326, 7.4, 4.8], [383, -338, 7.5, 5]] },
    { n: [[411, -353, 7.8, 8.6], [444, -378, 9.5, 12], [474, -404, 15, 17], [514, -466, 23, 25]] },
    { ad: 'Fatih Sultan Mehmet Köprüsü', yil: '1988', yazi: 'Boğaz\'ın ikinci köprüsü; hemen yanındaki hisardan beş yüz yıldan fazla sonra yapıldı.',
      yaz: 75, bit: 40, don: 40, donL: 60, birak: 10, birakL: 40, bak: [648, -837, 17], w: 0.6, n: [[548, -560, 28, 28], [562, -650, 24, 20]] },
    { ad: 'Rumeli Hisarı', yil: '1452', yazi: 'Fatih Sultan Mehmed, Boğaz\'ın en dar yerine yaklaşık dört buçuk ayda yaptırdı.',
      don: 42, bak: [603, -766, 6], w: 0.9, n: [[610, -716, 14, 11], [631, -746, 11.5, 7.4], [638, -775, 12.5, 8]] },
    { n: [[645, -808, 20, 10], [653, -840, 24.5, 12], [664, -895, 32, 22], [690, -975, 40, 38], [765, -1110, 47, 47], [822, -1232, 50, 48], [738, -1372, 52, 48], [655, -1490, 54, 48], [694, -1650, 56, 48], [805, -1778, 58, 47], [945, -1918, 58, 40]] },
    { ad: 'Yavuz Sultan Selim Köprüsü', yil: '2016', yazi: 'Kuleleri 300 metreyi aşar. Ötesi Karadeniz: Boğaz burada başlar.', uzun: true,
      yaz: 425, don: 440, donL: 260, bak: [1072, -2077, 34], w: 0.72, n: [[1024, -2004, 46, 24], [1068, -2070, 31, 17], [1108, -2138, 38, 18], [1152, -2186, 46, 19], [1204, -2170, 42, 20], [1196, -2118, 28, 20]] },
    { n: [[1134, -2086, 13, 18], [1088, -2050, 9.4, 20], [1040, -1996, 16, 28], [948, -1900, 38, 44], [806, -1766, 52, 48], [698, -1640, 54, 48], [656, -1500, 52, 48], [734, -1370, 50, 48], [812, -1238, 46, 47], [768, -1112, 40, 43], [690, -985, 27, 32], [656, -900, 13, 19], [655, -838, 9, 13]] },
    { ad: 'Anadolu Hisarı', yil: '1390\'lar', yazi: 'Yıldırım Bayezid yaptırdı. Göksu Deresi\'nin Boğaz\'a kavuştuğu yerde.',
      bak: [697, -734, 5], w: 0.9, n: [[666, -778, 8.8, 8.6], [667, -746, 8, 6.8], [662, -724, 7.8, 6.8]] },
    { ad: 'Küçüksu Kasrı', yil: '1857', yazi: 'Sultan Abdülmecid için yapılan dinlenme ve av köşkü. Mimarı Nigoğos Balyan.',
      yaz: 13, bit: 24, don: 30, birak: -3, bak: [680, -694, 4.5], w: 0.9, n: [[655, -704, 7.6, 5.4], [646, -680, 8.2, 6.6]] },
    { n: [[610, -622, 15, 19], [574, -556, 12, 15]] },
    { ad: 'Kuleli', yil: '1845', yazi: 'Çengelköy kıyısında iki kule: Boğaz\'ın en tanınan siluetlerinden biri.',
      yaz: 5, bak: [592, -474, 6], w: 0.9, n: [[562, -514, 8.8, 8.8], [560, -478, 8, 7], [542, -440, 8.8, 9.2]] },
    { ad: 'Beylerbeyi Sarayı', yil: '1861–1865', yazi: 'Sultan Abdülaziz\'in yazlık sarayı; yabancı konuklar burada ağırlanırdı.',
      bak: [472, -297, 5], w: 0.92, n: [[494, -378, 9.4, 11], [466, -338, 7.8, 7], [445, -310, 7.2, 6], [420, -284, 8, 8]] },
    { n: [[340, -222, 14, 21], [272, -152, 12, 17]] },
    { ad: 'Kız Kulesi', yil: 'Üsküdar açığı', yazi: 'Kulenin arkasında Topkapı Sarayı ve Tarihi Yarımada. Gezinti burada bitiyor.', uzun: true, son: true,
      bak: [166, -57, 6], w: 0.96, n: [[220, -106, 9.6, 7], [201, -85, 8.4, 3.6], [187, -71.5, 7.4, 1]] },
  ];
  F.ROTA = ROTA;

  let yol = null, faz = 'bekle', duraklat = false, sonSaat = 0, rehber = null, sonT = 0;
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();

  /* ---------------- TCG Anadolu ile buluşma ---------------- */
  function hatNokta(s) {   // orta hattın s (0-1) noktası ve yönü; istanbul-deniz.js ortaNokta ile aynı ölçü
    const O = D()._orta(), n = O.length - 1, f = Math.min(n - 0.001, Math.max(0, s * n)), i = Math.floor(f), u = f - i, a = O[i], b = O[i + 1];
    return { x: ara(a[0], b[0], u), z: ara(a[1], b[1], u), yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
  }
  const gemidenDunya = (g, lx, lz) => { const c = Math.cos(g.yaw), s = Math.sin(g.yaw); return [g.x + lx * c + lz * s, g.z - lx * s + lz * c]; };
  const dunyadanGemi = (g, x, z) => { const c = Math.cos(g.yaw), s = Math.sin(g.yaw), dx = x - g.x, dz = z - g.z; return [dx * c - dz * s, dx * s + dz * c]; };
  function gemiyiKoy(sure) {   // gemiyi, dron yanına vardığında GEMI_YER'de olacak biçimde yola çıkar
    const t = D() && D().anadoluT; if (!t) return;
    const O = D()._orta(); let L = 0; for (let i = 1; i < O.length; i++) L += Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1]);
    t.s = GEMI_YER - t.v * sure / L; t.yon = 1; const h = hatNokta(t.s); t.x = h.x; t.z = h.z; t.yaw = h.yaw;
  }

  /* ---------------- YOL: noktalardan eğri, eğri boyunca hız ---------------- */
  function yolKur() {
    const P = [], hiz = [], durak = [], bul = hatNokta(GEMI_YER);
    for (const b of ROTA) {
      const i0 = P.length;
      for (const [x, z, y, v] of b.n) { const q = b.gemi ? gemidenDunya(bul, x, z) : [x, z]; P.push(new THREE.Vector3(q[0], y, q[1])); hiz.push(v); }
      if (b.ad) durak.push({ b, i0, i1: P.length - 1 });
    }
    const egri = new THREE.CatmullRomCurve3(P, false, 'centripetal', 0.5), BOL = 24;
    egri.arcLengthDivisions = (P.length - 1) * BOL;
    const uz = egri.getLengths(), L = uz[uz.length - 1], S = P.map((_, i) => uz[Math.min(uz.length - 1, i * BOL)]);
    for (const d of durak) { d.s0 = S[d.i0]; d.s1 = S[d.i1]; }
    yol = { egri, L, S, hiz, durak, bul, s: 0, t: 0, g: 0, kalk: 0 };
    // süre çizelgesi: hangi yay uzunluğuna kaçıncı saniyede varılır (gemi buluşması ve ilerleme çubuğu için)
    let t = 0; const T = [0], ADIM = 2; for (let s = 0; s < L; s += ADIM) { t += Math.min(ADIM, L - s) / hizAt(s + ADIM / 2); T.push(t); }
    yol.sure = t; yol.saniye = (s) => { const f = Math.max(0, Math.min(T.length - 1.001, s / ADIM)), i = Math.floor(f); return ara(T[i], T[i + 1], f - i); };
    F.yol = yol; return yol;
  }
  function hizAt(s) {
    const S = yol.S; while (yol.g < S.length - 2 && S[yol.g + 1] < s) yol.g++; while (yol.g > 0 && S[yol.g] > s) yol.g--;
    const i = yol.g; return ara(yol.hiz[i], yol.hiz[i + 1], yumus((s - S[i]) / ((S[i + 1] - S[i]) || 1)));
  }

  /* ---------------- HER KARE ---------------- */
  let durakSimdi = null, yaziDurak = null, son = null;
  const zaman = (d, ad) => (d.b[ad] == null ? ZAMAN[ad] : d.b[ad]);
  const bakis = (d) => (faz === 'son' ? +!!d.b.son : Math.min(yumus((yol.s - d.s0 + zaman(d, 'don')) / zaman(d, 'donL')), d.b.son ? 1 : 1 - yumus((yol.s - d.s1 + zaman(d, 'birak')) / zaman(d, 'birakL'))));   // 0: yola bakar, 1: durağa bakar
  F.poz = () => (rehber ? rehber.position : null);
  F.adim = function () {
    const simdi = performance.now(), dt = Math.min(0.25, Math.max(0, (simdi - (sonSaat || simdi)) / 1000)); sonSaat = simdi; sonT = dt;
    if (!yol) return;
    if (faz === 'yol' && !duraklat) { yol.s += hizAt(yol.s) * dt; yol.t += dt; if (yol.s >= yol.L) { yol.s = yol.L; bitti(); } }
    const u = Math.min(1, yol.s / yol.L);
    yol.egri.getPointAt(u, _p); yol.egri.getTangentAt(Math.min(0.9999, u), _t);
    // TCG Anadolu: noktalar geminin gerçek yerine taşınır; bölümün öncesinde ve sonrasında yumuşak geçiş
    const G = yol.durak.find((d) => d.b.gemi), t = D() && D().anadoluT;
    if (G && t) {
      const w = Math.min(yumus((yol.s - G.s0 + 42) / 42), 1 - yumus((yol.s - G.s1) / 46));
      if (w > 0) { const l = dunyadanGemi(yol.bul, _p.x, _p.z), q = gemidenDunya(t, l[0], l[1]); _p.x = ara(_p.x, q[0], w); _p.z = ara(_p.z, q[1], w); }
    }
    // yoldaki teknelerin üstünden geç: yaklaşırken yumuşakça yükselir (alçak geçişlerde en çok 10,2: köprü tabliyesinin altı)
    let kalk = 0;
    if (_p.y < 10.2) for (const q of D().TEKNE) {
      const yuk = TEPE[q.tip]; if (!yuk || q.tip === 'anadolu') continue;
      const c = Math.cos(q.yaw), n = Math.sin(q.yaw), ux = _p.x - q.x, uz = _p.z - q.z; if (ux * ux + uz * uz > 1600) continue;
      const T = D().TIPLER[q.tip], kx = Math.max(0, Math.abs(ux * c - uz * n) - T.L / 2), kz = Math.max(0, Math.abs(ux * n + uz * c) - T.B / 2);
      kalk = Math.max(kalk, (Math.min(10.2, yuk + 1.7) - _p.y) * (1 - yumus((Math.hypot(kx, kz) - 3) / 15)));
    }
    yol.kalk += (kalk - yol.kalk) * Math.min(1, dt * 2.4); _p.y += yol.kalk;
    if (faz === 'son') {   // son sahne: kulenin karşısında ağır ağır süzülür
      if (!duraklat) son.t += dt;
      const a = son.a + 0.5 * Math.sin(son.t * 0.07), R = son.R + 1.5 * Math.sin(son.t * 0.05);
      _p.set(son.x + Math.cos(a) * R, son.y + 0.6 * Math.sin(son.t * 0.11), son.z + Math.sin(a) * R);
    }
    // simülatörün dronu görünmez taşınır (ses, trafik ve gölge doğru yerde kalsın)
    uc.poz.copy(_p); if (uc._son) uc._son.copy(_p); if (uc.onceki) uc.onceki.copy(_p);
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0.5;
    durakSimdi = yaziDurak = null; let enW = 0;   // kamera en çok döndüğü durağa, yazı en son varılan durağa bakar
    for (const d of yol.durak) { const w = bakis(d); if (w > enW) { enW = w; durakSimdi = d; } if (yol.s > d.s0 - zaman(d, 'yaz') && yol.s < d.s1 + zaman(d, 'bit')) yaziDurak = d; }
    // rehber dron: yola bakar, virajda yatar
    const yaw = Math.atan2(-_t.x, -_t.z); let dy = yaw - uc.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); uc.yaw += dy * Math.min(1, dt * 2.6); uc.pitch = -0.1; uc.roll = Math.max(-0.4, Math.min(0.4, -dy * 1.3));
    rehber.position.copy(_p); rehber.rotation.set(uc.pitch * 0.8, uc.yaw, uc.roll, 'YXZ');
    rehber.userData.pervaneler.forEach((p, i) => { p.rotation.y += dt * 40 * (i % 2 ? 1 : -1); });
    rehber.userData.isik.visible = (simdi / 600 | 0) % 2 === 0;
    GOK().adim(dt);
    arayuzKare(dt);
  };

  /* ---------------- KAMERA: bakış yönü yumuşar, yer hep dronun arkasında ---------------- */
  const kam = { yaw: 0, pitch: 0, vy: 0, vp: 0, yat: 0, w: 0, ilk: true };
  F.kamera = function () {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const dt = Math.min(0.1, sonT || 0.016);
    // yol yönü: biraz ileriye bakar, eğimin yarısını alır
    const il = yol.egri.getPointAt(Math.min(1, (yol.s + 12) / yol.L), _v), dy = il.y - yol.egri.getPointAt(Math.min(1, yol.s / yol.L), _w).y;
    const dx = il.x - _w.x, dz = il.z - _w.z, yolYaw = faz === 'son' ? kam.yaw : Math.atan2(-dx, -dz), yolPitch = Math.atan2(dy * 0.45, 12) - 0.13;
    let hy = yolYaw, hp = yolPitch;
    const d = durakSimdi;
    if (d) {   // durağa dön: yaklaşırken artar, geçince azalır
      const b = d.b, t = D() && D().anadoluT; let H = b.bak;
      if (b.gemi && t) { const q = gemidenDunya(t, b.bak[0], b.bak[1]); H = [q[0], q[1], b.bak[2]]; }
      const ux = H[0] - _p.x, uz = H[1] - _p.z, uy = H[2] - (_p.y + 1.6), uh = Math.hypot(ux, uz) || 1;
      const w = b.w * bakis(d);
      const ty = Math.atan2(-ux, -uz); let f = ty - yolYaw; f = Math.atan2(Math.sin(f), Math.cos(f));
      hy = yolYaw + f * w + (innerHeight > innerWidth ? 0.1 : 0.13) * w; hp = ara(yolPitch, Math.atan2(uy, uh), Math.min(1, w));
    }
    // sönümlü yay: ani dönüş yok, en çok saniyede 34 derece
    const yay = (ad, v, hedef, sert) => { let f = hedef - kam[ad]; if (ad === 'yaw') f = Math.atan2(Math.sin(f), Math.cos(f)); const iv = sert * sert * f - 2 * sert * kam[v]; kam[v] = Math.max(-0.6, Math.min(0.6, kam[v] + iv * dt)); kam[ad] += kam[v] * dt; };
    if (kam.ilk) { kam.yaw = hy; kam.pitch = hp; kam.vy = kam.vp = 0; kam.ilk = false; } else for (let k = 0; k < 2; k++) { yay('yaw', 'vy', hy, 1.55); yay('pitch', 'vp', hp, 1.4); }
    kam.yat += (Math.max(-0.07, Math.min(0.07, kam.vy * 0.12)) - kam.yat) * Math.min(1, dt * 1.5);
    const dik = innerHeight > innerWidth, UZ = dik ? 8.4 : 7.2, cp = Math.cos(kam.pitch), fx = -Math.sin(kam.yaw) * cp, fy = Math.sin(kam.pitch), fz = -Math.cos(kam.yaw) * cp;
    const YAN = dik ? 0.3 : 1.7, rx = Math.cos(kam.yaw), rz = -Math.sin(kam.yaw);   // yatay ekranda dron solda durur, bakılan yer ortada açık kalır
    kamera.position.set(_p.x - fx * UZ + rx * YAN, _p.y - fy * UZ + 1.75, _p.z - fz * UZ + rz * YAN);
    kamera.position.y = Math.max(kamera.position.y, I().zemin(kamera.position.x, kamera.position.z).y + 1.6);
    _v.set(kamera.position.x + fx * 10, kamera.position.y + fy * 10, kamera.position.z + fz * 10);
    kamera.up.set(0, 1, 0); kamera.lookAt(_v); kamera.rotateZ(kam.yat);
    kamera.fov = dik ? 72 : 55; kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };

  /* yazı etiketleri ve halkalar gizli kalır: adlar altta yazıyor */
  let etiket = null, etiketT = 0;
  F.her = function () {
    if (!etiket || (etiketT += 1) > 240) { etiket = []; etiketT = 0; sahne.traverse((o) => { if (o.isSprite && o.userData && o.userData.oran !== undefined) etiket.push(o); }); }
    for (const e of etiket) e.visible = false;
  };

  /* ---------------- BAŞLAT / BİTİR ---------------- */
  F.baslat = function () {
    ayar.gorev = 'serbest'; baslat();   // simülatörün sahnesi "uçuşta" sayılsın (deniz, trafik, müzik çalışsın)
    ayar.gorev = 'ilk';                                       // gizli halka gibi serbest uçuş oyunları bu sayfada çalışmasın
    if (!rehber) { rehber = GEZINTI._rehberYap(); sahne.add(rehber); }
    if (window.FENER) FENER.ac(false, true);                  // gece dronun arama feneri suya vurmasın: ışık saraylarda kalsın
    const g53 = window.IST_SURPRIZ && IST_SURPRIZ._gemi && IST_SURPRIZ._gemi(); if (g53) { sahne.remove(g53.m); sahne.remove(g53.kalas); }   // karadan yürüyen gemiler sürprizi serbest uçuşun oyunu
    yolKur(); const G = yol.durak.find((d) => d.b.gemi); if (G) gemiyiKoy(yol.saniye((G.s0 + G.s1) / 2));
    uc.yaw = Math.atan2(-(ROTA[0].n[1][0] - ROTA[0].n[0][0]), -(ROTA[0].n[1][1] - ROTA[0].n[0][1]));
    faz = 'yol'; duraklat = false; sonSaat = 0; kam.ilk = true; son = null; durakYazi = null;
    GEZINTI.film = F; GEZINTI.aktif = true;
    if (el('bgzSon')) el('bgzSon').hidden = true;
    document.body.classList.remove('bgz-bitti'); dugmeYaz(); uyanik();
  };
  function bitti() {
    faz = 'son'; const b = ROTA[ROTA.length - 1].bak, dx = _p.x - b[0], dz = _p.z - b[1];
    son = { t: 0, x: b[0], z: b[1], y: _p.y, a: Math.atan2(dz, dx), R: Math.hypot(dx, dz) };
    document.body.classList.add('bgz-bitti');
    setTimeout(() => { if (faz === 'son' && el('bgzSon')) { el('bgzSon').hidden = false; const d = el('bgzYine'); if (d) d.focus({ preventScroll: true }); } }, 2600);
  }
  F.bitir = function () { };   // gezinti sayfadan çıkınca biter; simülatörün menüsüne dönülmez
  F.durum = () => ({ faz, t: yol ? yol.t : 0, s: yol ? yol.s : 0, durak: durakSimdi && durakSimdi.b.ad, duraklat });
  F.sonParca = () => faz === 'son';   // son sahnede çalan parça bitince yenisi başlamaz

  /* ---------------- ARAYÜZ ---------------- */
  let durakYazi = null, yaziT = 0, gizleT = 0, kilit = null;
  const IK = {
    dur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>', oyna: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
    muzik: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
    sus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M3 3l18 18"/></svg>',
    tam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', ev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  };
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
body.bgz>*:not(#sahne):not(#bgz):not(#yukleme){display:none!important}
#bgz{position:fixed;inset:0;z-index:30;pointer-events:none;color:#fff;font:400 16px/1.5 "Onest","Segoe UI",system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
#bgz [hidden]{display:none!important}
#bgz button,#bgz a{pointer-events:auto;cursor:pointer;color:#fff;text-decoration:none;-webkit-tap-highlight-color:transparent}
#bgz button:focus-visible,#bgz a:focus-visible{outline:2px solid #ffd08a;outline-offset:3px}
#bgz svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
.bgz-ust,.bgz-cubuk{transition:opacity .5s}
.bgz-ust{position:absolute;left:0;right:0;top:0;display:flex;gap:4px;align-items:center;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 34px max(12px,env(safe-area-inset-left));background:linear-gradient(rgba(7,14,28,.5),rgba(7,14,28,0))}
.bgz-ust .bos{flex:1}
.bgz-d{display:grid;place-items:center;min-width:46px;height:46px;padding:0;background:none;border:0;border-radius:50%;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.bgz-ev{display:inline-flex;align-items:center;gap:4px;padding:0 14px 0 4px;font-weight:700;border-radius:23px;white-space:nowrap}
.bgz-d svg{filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
@media(hover:hover){.bgz-d:hover,#bgzSaat:hover{background:rgba(255,255,255,.16)}}
.bgz-saat{position:relative;align-self:flex-start;display:flex;flex-direction:column;align-items:flex-end}
#bgzSaat{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 12px;background:none;border:0;border-radius:23px;font:700 16px/1 "Onest",system-ui,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,.6);white-space:nowrap}
#bgzSaat b{font-variant-numeric:tabular-nums}#bgzSaat span{font-weight:400}#bgzSaat span:empty{display:none}
#bgzSaat i{width:8px;height:8px;margin:-4px 2px 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .2s}
#bgzSaat[aria-expanded=true] i{transform:rotate(-135deg);margin-top:4px}
#bgzKaynak{margin:-8px 14px 0 0;font-size:12px;line-height:1.4;color:#e6ebf5;text-shadow:0 1px 4px rgba(0,0,0,.7);white-space:nowrap}
#bgz #bgzKaynak a{color:#e6ebf5;text-decoration:underline;text-underline-offset:2px}
#bgzZaman{position:absolute;top:calc(100% + 8px);right:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;width:270px;padding:8px;background:rgba(9,17,34,.92);border-radius:14px}
#bgzZaman button{min-height:46px;padding:0 10px;border:1.5px solid rgba(255,255,255,.28);border-radius:9px;background:none;font:700 15px/1.1 "Onest",system-ui,sans-serif}
#bgz #bgzZaman button[aria-pressed=true]{background:#ffd08a;border-color:#ffd08a;color:#1b1406}
.bgz-alt{position:absolute;left:0;right:0;bottom:0;padding:90px max(26px,calc(env(safe-area-inset-right) + 14px)) calc(env(safe-area-inset-bottom) + 28px) max(26px,calc(env(safe-area-inset-left) + 14px));background:linear-gradient(rgba(7,14,28,0),rgba(7,14,28,.62))}
#bgzAtif{position:absolute;z-index:1;left:max(26px,calc(env(safe-area-inset-left) + 14px));bottom:calc(env(safe-area-inset-bottom) + 9px);font-size:12px;line-height:1.3;color:#e6ebf5;text-shadow:0 1px 4px rgba(0,0,0,.8);white-space:nowrap}
#bgz #bgzAtif a{color:#e6ebf5;text-decoration:underline;text-underline-offset:2px}
.bgz-yer{max-width:620px;margin:0 0 14px;opacity:0;transform:translateY(8px);transition:opacity .9s,transform .9s;text-shadow:0 1px 6px rgba(0,0,0,.55)}
.bgz-yer.gor{opacity:1;transform:none}
.bgz-yer h1{margin:0;font:600 clamp(28px,4.6vw,46px)/1.1 "Fraunces",Georgia,serif;letter-spacing:-.01em;text-wrap:balance;color:#fff}
.bgz-yer .yil{display:block;margin:0 0 2px;font:italic 500 clamp(16px,2vw,20px)/1.3 "Fraunces",Georgia,serif;color:#ffd08a}
.bgz-yer p{margin:8px 0 0;max-width:52ch;font-size:clamp(15px,1.7vw,18px);text-wrap:pretty}
.bgz-cubuk{display:flex;align-items:center;gap:12px;margin-left:-10px}
.bgz-yol{position:relative;flex:1;height:2px;background:rgba(255,255,255,.32)}
.bgz-yol i{position:absolute;left:0;top:0;bottom:0;width:0;background:#ffd08a}
.bgz-yol b{position:absolute;top:-3px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:#dfe6ef;transition:background .4s}
.bgz-yol b.gec{background:#ffd08a}
#bgz.sessizce .bgz-ust,#bgz.sessizce .bgz-cubuk{opacity:0}
#bgz.sessizce .bgz-ust *{pointer-events:none}
#bgzSes{position:absolute;left:50%;top:max(70px,calc(env(safe-area-inset-top) + 62px));transform:translateX(-50%);display:flex;align-items:center;gap:10px;min-height:48px;padding:0 20px 0 14px;border:0;border-radius:24px;background:#ffd08a;color:#1b1406;font:700 16px/1 "Onest",system-ui,sans-serif;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.35)}
#bgz #bgzSes{color:#1b1406}
#bgzSon{position:absolute;inset:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:14px;padding:24px max(26px,calc(env(safe-area-inset-right) + 14px)) calc(env(safe-area-inset-bottom) + 46px) max(26px,calc(env(safe-area-inset-left) + 14px));background:linear-gradient(80deg,rgba(7,14,28,.62),rgba(7,14,28,0) 52%);animation:bgzGel 1.2s ease both}
@keyframes bgzGel{from{opacity:0}}
#bgzSon h2{margin:0;font:600 clamp(28px,4.6vw,46px)/1.12 "Fraunces",Georgia,serif;letter-spacing:-.01em;text-wrap:balance;text-shadow:0 1px 6px rgba(0,0,0,.55);max-width:18ch;color:#fff;display:block}
#bgzSon div{display:flex;flex-wrap:wrap;gap:12px}
#bgzSon button,#bgzSon a{display:inline-flex;align-items:center;min-height:50px;padding:0 24px;border:2px solid #ffd08a;border-radius:25px;font:700 17px/1 "Onest",system-ui,sans-serif;background:none}
#bgz #bgzYine{background:#ffd08a;color:#1b1406}
body.bgz-bitti .bgz-cubuk{opacity:0}
body.bgz-bitti #bgzSon:not([hidden])~.x,body.bgz-kapandi .bgz-yer{opacity:0}
#bgzPerde{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
@media(max-width:560px){#bgzAtif{left:20px;font-size:11px}.bgz-alt{padding-left:20px;padding-right:20px}.bgz-ust{padding-left:6px;padding-right:6px;gap:0}.bgz-ev{padding-right:8px}#bgzSaat{padding:0 8px;gap:6px;font-size:15px}#bgzZaman{right:-46px}}
@media(max-height:480px){.bgz-alt{padding-top:46px}.bgz-yer{max-width:42vw;margin-bottom:6px}.bgz-yer h1{font-size:25px}.bgz-yer .yil{font-size:15px}.bgz-yer p{margin-top:4px;font-size:14px;line-height:1.4}}
@media(prefers-reduced-motion:reduce){.bgz-yer{transition:opacity .3s;transform:none}#bgzSon{animation:none}}`;
    document.head.append(st);
    document.body.classList.add('bgz'); document.title = 'Boğaz gezintisi · Maket İstanbul · Muhsin ENGİN';
    const k = document.createElement('div'); k.id = 'bgz';
    k.innerHTML = `<div class="bgz-ust"><a class="bgz-d bgz-ev" href="../">${IK.ev}Ana sayfa</a><span class="bos"></span>
        <div class="bgz-saat"><button type="button" id="bgzSaat" aria-expanded="false" aria-controls="bgzZaman" title="Zamanı değiştir"><b class="num"></b><span></span><i aria-hidden="true"></i></button>
          <small id="bgzKaynak" hidden>Hava: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.tr" target="_blank" rel="noopener noreferrer license">CC BY 4.0</a></small>
          <div id="bgzZaman" role="group" aria-label="Gezintinin zamanı" hidden><button type="button" data-z="simdi">Şu an</button><button type="button" data-z="gunduz">Gündüz</button><button type="button" data-z="gunbatimi">Gün batımı</button><button type="button" data-z="gece">Gece</button></div></div>
        <button class="bgz-d" type="button" id="bgzMuzik"></button><button class="bgz-d" type="button" id="bgzTam" aria-label="Tam ekran" title="Tam ekran" hidden>${IK.tam}</button></div>
      <div class="bgz-alt"><div class="bgz-yer" id="bgzYer" aria-live="polite"><span class="yil"></span><h1></h1><p></p></div>
        <div class="bgz-cubuk"><button class="bgz-d" type="button" id="bgzDur"></button><div class="bgz-yol" id="bgzYol" role="progressbar" aria-label="Gezintinin ilerlemesi" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div>
      <small id="bgzAtif">Harita verisi © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer license">OpenStreetMap katkıcıları</a> (ODbL)</small>
      <button type="button" id="bgzSes" hidden>${IK.muzik}Müziği aç</button>
      <div id="bgzSon" role="dialog" aria-label="Gezinti bitti" hidden><h2>Boğaz gezintisi burada bitti</h2><div><button type="button" id="bgzYine">Yeniden izle</button><a href="../">Ana sayfaya dön</a></div></div>`;
    document.body.append(k);
    el('bgzDur').addEventListener('click', durDegis);
    el('bgzSaat').addEventListener('click', (e) => { zamanAc(el('bgzZaman').hidden); if (e.detail) el('bgzSaat').blur(); });
    el('bgzZaman').addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (!b) return; GOK().sec(b.dataset.z); saatYaz(); zamanAc(false); if (e.detail) b.blur(); else el('bgzSaat').focus({ preventScroll: true }); });   // fareyle seçilince odak düğmede kalmaz: boşluk tuşu duraklatır
    el('bgzMuzik').addEventListener('click', () => { F.sessiz = !F.sessiz; dugmeYaz(); if (!F.sessiz && GEZINTI.filmMuzik) GEZINTI.filmMuzik.dene(); });
    el('bgzYine').addEventListener('click', () => { F.baslat(); if (GEZINTI.filmMuzik) GEZINTI.filmMuzik.bastan(); });
    if (document.fullscreenEnabled || document.webkitFullscreenEnabled) { el('bgzTam').hidden = false; el('bgzTam').addEventListener('click', () => tamEkran()); }
    // sahneye dokunmak düğmeleri gösterir ya da gizler; ilk dokunuş, tarayıcı engellediyse müziği de açar
    addEventListener('pointerdown', (e) => { if (GEZINTI.filmMuzik) GEZINTI.filmMuzik.dene(); if (typeof ses !== 'undefined' && ses && ses.c.state === 'suspended') ses.c.resume(); if (e.target.closest && e.target.closest('#bgz button,#bgz a')) { goster(); return; } if (!el('bgzZaman').hidden) { zamanAc(false); return; } if (k.classList.contains('sessizce')) goster(); else if (e.pointerType === 'touch' && faz === 'yol' && !duraklat) gizleT = 99; }, true);
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') goster(); }, true);
    // simülatörün tuşları (menü, kamera, görev) bu sayfada çalışmaz: yalnız duraklat, müzik, tam ekran
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Tab') { goster(); return; }
      if (e.code === 'Escape' && !el('bgzZaman').hidden) { zamanAc(false); el('bgzSaat').focus({ preventScroll: true }); }
      e.stopImmediatePropagation(); goster();
      if (GEZINTI.filmMuzik) GEZINTI.filmMuzik.dene();
      if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest && e.target.closest('button,a')) return;
      if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); if (!e.repeat) durDegis(); } else if (e.code === 'KeyM') el('bgzMuzik').click(); else if (e.code === 'KeyF') tamEkran();
    }, true);
    addEventListener('visibilitychange', uyanik);
    dugmeYaz();
  }
  function durDegis() { if (faz !== 'yol') return; duraklat = !duraklat; dugmeYaz(); goster(); }
  function zamanAc(ac) { el('bgzZaman').hidden = !ac; el('bgzSaat').setAttribute('aria-expanded', String(ac)); goster(); }
  let saatYazili = '';
  function saatYaz() {   // "13:54 9° az bulutlu"; hava yalnız gerçek saatte yazar (başka saat seçilince o anın havası bilinmez)
    const G = GOK(), v = G.secim() === 'simdi' ? G.yazi() : null, m = G.saatYazi() + '|' + (v ? (v.derece == null ? '' : v.derece + '° ') + (innerWidth < 480 && v.derece != null ? '' : v.ad) : '') + '|' + G.secim();
    if (m === saatYazili) return; saatYazili = m; const [a, b] = m.split('|');
    el('bgzSaat').children[0].textContent = a; el('bgzSaat').children[1].textContent = b; el('bgzSaat').setAttribute('aria-label', 'İstanbul saati ' + a + (b ? ', ' + b : '') + '. Zamanı değiştir');
    el('bgzKaynak').hidden = !G.hava; for (const q of el('bgzZaman').children) q.setAttribute('aria-pressed', String(q.dataset.z === G.secim()));
  }
  function goster() { gizleT = 0; const k = el('bgz'); if (k) k.classList.remove('sessizce'); }
  function dugmeYaz() {
    const d = el('bgzDur'), m = el('bgzMuzik'); if (!d) return;
    d.innerHTML = duraklat ? IK.oyna : IK.dur; d.setAttribute('aria-label', duraklat ? 'Devam et' : 'Duraklat'); d.title = d.getAttribute('aria-label');
    m.innerHTML = F.sessiz ? IK.sus : IK.muzik; m.setAttribute('aria-label', F.sessiz ? 'Müziği aç' : 'Müziği kapat'); m.title = m.getAttribute('aria-label');
  }
  F.sesEngel = (var_) => { const b = el('bgzSes'); if (b) b.hidden = !var_ || F.sessiz; };   // tarayıcı dokunmadan ses başlatmadıysa düğme çıkar
  function uyanik() {   // gezinti sürerken telefonun ekranı kararmasın
    if (document.hidden || !navigator.wakeLock || kilit) return;
    navigator.wakeLock.request('screen').then((k) => { kilit = k; k.addEventListener('release', () => { kilit = null; }); }).catch(() => { });
  }
  function yaz(d) {
    const y = el('bgzYer'); if (!y) return;
    if (!d) { y.classList.remove('gor'); return; }
    y.children[0].textContent = d.yil; y.children[1].textContent = d.ad; y.children[2].textContent = d.yazi; y.classList.add('gor');
  }
  const ACILIS = { ad: 'Boğaz gezintisi', yil: 'Maket İstanbul', get yazi() { const G = GOK(), v = G.yazi(); return `İstanbul'da saat ${G.saatYazi()}${v ? `, hava ${v.ad}${v.derece == null ? '' : `, ${v.derece} derece`}` : ''}. Maket de o saatte.`; } };
  function arayuzKare(dt) {
    if (!el('bgz')) return;
    saatYaz();
    const cz = el('bgzYol');
    if (cz.children.length < 2) for (const d of yol.durak) { const b = document.createElement('b'); b.style.left = (yol.saniye(d.s0) / yol.sure * 100).toFixed(2) + '%'; b.dataset.s = d.s0; cz.append(b); }
    const oran = Math.min(1, yol.saniye(yol.s) / yol.sure); cz.firstChild.style.width = (oran * 100).toFixed(2) + '%'; cz.setAttribute('aria-valuenow', Math.round(oran * 100));
    for (const b of cz.querySelectorAll('b')) b.classList.toggle('gec', yol.s >= +b.dataset.s);
    // yazı: durağa varırken belirir, birkaç saniye kalır, manzarayı kapatmaz
    const d = yol.t < 6.5 ? ACILIS : yaziDurak ? yaziDurak.b : null;
    // iki durak art arda gelirse önce eski yazı solar, yenisi ondan sonra belirir
    if (d !== durakYazi) { yaziT = d && el('bgzYer').classList.contains('gor') ? -0.6 : 0; durakYazi = d; yaz(yaziT < 0 ? null : d); }
    else if (d && !duraklat) { const once = yaziT; yaziT += dt; if (once < 0 && yaziT >= 0) yaz(d); if (yaziT > (d.uzun ? 11 : 8.5)) yaz(null); }
    if (faz === 'yol' && !duraklat) { gizleT += dt; if (gizleT > 3.6 && el('bgzZaman').hidden && !el('bgz').contains(document.activeElement && document.activeElement.matches(':focus-visible') ? document.activeElement : null)) el('bgz').classList.add('sessizce'); }
    if (faz === 'son' && !el('bgzSon').hidden) yaz(null);
  }

  /* ---------------- AÇILIŞ: örtü kalkarken yola çık ---------------- */
  F.perdeKalk = function (ortu) {   // index.html yukleKapat çağırır (ilk kare çizildi)
    for (const ad of ['menuyeDon', 'defterAc', 'disariCik', 'baslangicaDon', 'otoDugme']) window[ad] = () => { };   // oyun kolu gibi yan yollardan simülatör menüsüne çıkılmasın
    F.baslat(); GOK().hemen();
    setTimeout(() => { if (!GOK().hava) GOK().iste(havaGeldi); }, 6000);   // ilk soru yanıtsız kaldıysa bir kez daha
    // gölgelendiriciler ilk karelerde derlenir: örtü birkaç kare sonra yumuşakça açılır
    let n = 0; const bekle = () => { if (++n < 4) { sonSaat = 0; requestAnimationFrame(bekle); return; } if (ortu) { ortu.classList.add('ac'); setTimeout(() => ortu.remove(), 1300); } };
    requestAnimationFrame(bekle);
  };
  const havaGeldi = () => { if (durakYazi === ACILIS) yaz(ACILIS); };
  GOK().iste(havaGeldi);   // hava, harita yüklenirken sorulur; gezinti yanıtı beklemez, gelince gök yumuşakça uyar
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
})();
