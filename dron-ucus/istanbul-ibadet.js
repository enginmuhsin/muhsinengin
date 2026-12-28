/* =====================================================================
   MAKET İSTANBUL: tarihi camilerin ibadet düzeni (Ayasofya-i Kebir, Yeni Cami, Fatih, Yavuz Selim, Süleymaniye, ...)
   Öğretmen isteği (14 Ara 2026): "Ayasofya en önemlisi. Ayasofyanın içine girilsin ve ibadete açılmış
   halde olsun. Girişte güvenlik ve sadece namaz kılan Müslümanlar içeri girebilsin. Müze gibi durmasın.
   Ramazan yaklaşıyor, oralarda Ramazan etkinlikleri yapacağız."
   Seçilen düzen ("ikisi birlikte", 14 Ara 2026):
   - Girişte güvenlik noktası: X-ışını bandı, kapı dedektörleri, görevliler, tabela, sırada bekleyenler.
   - İçeride saygı modu: dron yavaşlar ve sesi kısılır, cemaatin yakınına ve mihrabın önüne girilmez.
   - Namaz vaktinde güvenlik ziyaretçiyi (dronu) kapıda bekletir; cemaat saf saf namaz kılar.
   Vakitler İstanbul için Diyanet usulüyle hesaplanır (cemaat.js çekirdeği). Namaz Hanefî usulünce,
   duruşlar Kahramankazan camisindekilerle aynıdır. Deneme: ?harita=istanbul&saat=12:20 (öğle), &gun=cuma
   Yerel ölçü: her caminin iç tarifiyle aynı (1 birim ≈ 1 m; dünya = yerel × caminin ölçeği). Kıble mihraba doğru.
   Her cami aşağıdaki CAMILER tablosunda tarif edilir; düzen (güvenlik, saflar, kafes, ayakkabılık) aynı kurallarla kurulur.
   Kullanıcı isteği: "her camide bu şekilde özen ve düzen istiyorum".
   ===================================================================== */
(function () {
  'use strict';
  const A = {}, PI = Math.PI, rad = PI / 180;
  const KONUM = { lat: 41.0086, lng: 28.9802, tz: 3 };
  const SL = 1.2;   // figür: gerçek 1 m = 1,2 yerel birim (şehirdeki insanlarla aynı boy, ≈0,38)
  let I = null, Yd = null, CK = null, sahne = null;
  let panel = null, panelKapali = '';   // ezan/namaz bilgi paneli: tek, en yakın caminin
  let tohum = 7310; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;

  /* ---------------- camiler ----------------
     ZG: güvenlik hattı (yerel z, dış kapının önü; görevliler +z'ye, dışarıya bakar).
     kapiBlok: [zAlt, |x| üst]: namaz vaktinde dronun bekletildiği şerit (zAlt..ZG+3,4).
     harimKapi: namaz vaktinde dronun bekletildiği harim kapıları (avlulu camilerde avlu duvarı aşılabilir).
     saf: saf yerlerinin sınırları; engel: dikdörtgen [x0,x1,z0,z1] (ayaklar, sütunlar).
     giris: dış kapıdan harime yürüyüş yolu ({yan: true}: kişinin tarafına göre x işaret değiştirir, şadırvanın iki yanından dolanmak için). */
  /* klasikCami (avluAc) camilerinin ibadet düzeni: istanbul-ic.js klasikTarif ile aynı ölçüler (W, ana kapı, yan kapı, avlu ön kapısı).
     Avlu W·0,505–W·1,355 arasında, ön kapı W·1,355'te; şadırvanın yarıçapı W/22·1,2, yürüyüş yolu onun iki yanından dolanır.
     engel 'oto': fil ayakları, tek parça sütunlar ve mahfil sütunları iç tariften alınır. */
  function klasik(o) {
    const W = o.W, ic = W / 2 - 0.9, kz = W * 0.22, gz = W * 1.355, [kw, kh] = o.kapi, [yw, yh] = o.yan;
    const kafesZ = ic - (o.kafes || 5.5), gx = +(W / 22 * 1.2 + 2.5).toFixed(2), r2 = (v) => +v.toFixed(2);
    const a0 = kw / 2 + 4.4, a1 = Math.min(ic - 3, a0 + 11), ax = r2((a0 + a1) / 2), k = ic / 16.1, kzO = (kafesZ + 0.8 + ic - 0.7) / 2;
    return Object.assign({
      ad: o.ad, uzunAd: o.uzunAd || o.ad, tabela: o.tabela,
      KAT: { erkek: 3.2, kadin: 3 }, maks: o.maks || 200,
      ZG: r2(gz + 2.8), kapiBlok: [r2(gz - 0.7), o.on + 0.5], disZ: W / 2,
      harimKapi: [{ x: 0, z: W / 2 - 0.45, nx: 0, nz: 1, w: kw, h: kh }, { x: W / 2 - 0.45, z: kz, nx: 1, nz: 0, w: yw, h: yh }, { x: -(W / 2 - 0.45), z: kz, nx: -1, nz: 0, w: yw, h: yh }],
      saf: { xMax: r2(ic - 0.9), erkekZ: r2(kafesZ - 1), kadinZ: [r2(kafesZ + 0.8), r2(ic - 0.7)], engel: 'oto', serit: [kw / 2, W >= 50 ? 6 : 4], d0: o.d0 || 7.2, araKadin: r2(ic - 1.1) },
      kafes: { z: r2(kafesZ), x: r2(ic - 0.5), bosluk: kw / 2 + 0.2 },
      giris: [{ x: 0, z: r2(gz - 1) }, { x: gx, z: r2(W * 1.12), yan: true }, { x: gx, z: r2(W * 0.735), yan: true }, { x: 0, z: W / 2 + 3.5 }, { x: 0, z: r2(ic - 2) }],
      ayakkabilik: [{ x0: a0, x1: a1, z: W / 2 + 0.45, yuz: 1 }, { x0: -a1, x1: -a0, z: W / 2 + 0.45, yuz: 1 }],
      ayakTabela: [{ x: -ax, y: 3.2, z: W / 2 + 0.22, ry: 0 }, { x: ax, y: 3.2, z: W / 2 + 0.22, ry: 0 }],
      pano: [{ x: -ax, y: 5.4, z: W / 2 + 0.22, ry: 0 }, { x: ax, y: 5.4, z: W / 2 + 0.22, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: r2(-6 * k), z: r2(4 * k) }, { rol: 'okuyan', x: r2(7 * k), z: r2(-6 * k) }, { rol: 'nafile', x: r2(3 * k), z: r2(-9 * k), rek: 2 }, { rol: 'nafile', x: r2(-4 * k), z: r2(-2 * k), rek: 4 },
        { rol: 'tesbih', x: r2(11 * k), z: r2(2 * k) }, { rol: 'okuyan', x: r2(-8 * k), z: r2(kzO), kadin: true }, { rol: 'nafile', x: r2(7 * k), z: r2(kzO + 0.4), rek: 2, kadin: true },
      ],
      ozelKapi: ['selam', 'avlu'],
    }, o.ek);
  }
  /* Ortaköy: avlu harimden 1,85 m aşağıda. Cemaat çit kapısından girer, iki kollu merdivenin kendi tarafındaki kolundan sahanlığa çıkar,
     taçkapıdan giriş holüne, oradan harime geçer. Güvenlik çitin dışında, avlu düzeyinde; ayakkabılık ve vakit panosu holde. */
  function ortakoyDuzen() {
    const T = window.IST_ORTAKOY; if (!T) return {};
    const r2 = (v) => +v.toFixed(2), cit = T.CIT, h = T.HOL, zd = h.z0 + 0.5;
    return {
      alt: -T.KAT, yuk: T.yuruYuk, ZG: r2(cit + 3), kapiBlok: [r2(cit - 0.7), T.CITKAPI + 0.5], disZ: T.DIS_Z,
      harimKapi: [{ x: 0, z: T.DIS_Z, nx: 0, nz: 1, w: T.KAPI.w, h: T.KAPI.h }],
      giris: [{ x: 0, z: r2(cit - 0.4) }, ...T.MERDIVEN.map(([x, z]) => ({ x, z, yan: true })), { x: 0, z: T.DIS_Z + 1.2 }, { x: 0, z: 10.2 }, { x: 0, z: 7.1 }],
      ayakkabilik: [{ x0: 2.7, x1: 6.2, z: zd, yuz: 1 }, { x0: -6.2, x1: -2.7, z: zd, yuz: 1 }],
      ayakTabela: [{ x: -4.45, y: 3.05, z: h.z0 + 0.06, ry: 0, o: 0.46 }, { x: 4.45, y: 3.05, z: h.z0 + 0.06, ry: 0, o: 0.46 }],
      pano: [{ x: -4.4, y: 5.1, z: h.z0 + 0.16, ry: 0, o: 0.56 }, { x: 4.4, y: 5.1, z: h.z0 + 0.16, ry: 0, o: 0.56 }],
      ozelKapi: ['avlu'],
    };
  }
  // iç tariften saf engelleri: fil ayakları yerleşimde ayrıca eklenir; burada tek parça sütunlar ve mahfillerin salona bakan kenarındaki sütunlar (istanbul-ic.js ile aynı kural)
  function otoEngel(t) {
    const W = t.odalar[0], out = [];
    for (const [x0, x1, z0, z1] of t.galeri || []) {
      const ke = [];
      if (x0 > W.x0 + 0.5) ke.push([x0, z0, x0, z1]); if (x1 < W.x1 - 0.5) ke.push([x1, z0, x1, z1]);
      if (z0 > W.z0 + 0.5) ke.push([x0, z0, x1, z0]); if (z1 < W.z1 - 0.5 && z1 < 37) ke.push([x0, z1, x1, z1]);
      for (const [ax, az, bx, bz] of ke) { const L = Math.hypot(bx - ax, bz - az); for (let q = 3; q < L - 1; q += 6) { const cx = ax + (bx - ax) * q / L, cz = az + (bz - az) * q / L; out.push([cx - 0.45, cx + 0.45, cz - 0.45, cz + 0.45]); } }
    }
    for (const [x, z, r] of t.sutun || []) out.push([x - r, x + r, z - r, z + r]);
    return out;
  }

  const CAMILER = {
    ayasofya: {
      ad: 'Ayasofya', uzunAd: 'Ayasofya-i Kebir Camii', tabela: ['AYASOFYA-İ KEBİR', 'CAMİ-İ ŞERİFİ'],
      KAT: { erkek: 4.2, kadin: 4 }, maks: 260,
      ZG: 53.0, kapiBlok: [50.2, 6.5], harimKapi: [], disZ: 50,
      saf: { xMax: 15.6, erkekZ: 24.6, kadinZ: [27.4, 36.4], engel: 'payanda', serit: [2.2, 20], d0: 7.2, araKadin: 35 },
      kafes: { z: 26.2, x: 15.8, bosluk: 2.6 },
      giris: [{ x: 0, z: 49 }, { x: 0, z: 36.6 }],
      ayakkabilik: [{ x0: 6.2, x1: 22.2, z: 49.25, yuz: -1 }, { x0: -22.2, x1: -6.2, z: 49.25, yuz: -1 }],
      ayakTabela: [{ x: -14.2, y: 3.4, z: 49.68, ry: PI }, { x: 14.2, y: 3.4, z: 49.68, ry: PI }],
      pano: [{ x: -10.5, y: 5.2, z: 40.37, ry: 0 }, { x: 10.5, y: 5.2, z: 40.37, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: -6.5, z: 18.5 }, { rol: 'okuyan', x: 9.5, z: -4 }, { rol: 'okuyan', x: -12, z: -22, kadin: false },
        { rol: 'nafile', x: 2.5, z: -12, rek: 2 }, { rol: 'nafile', x: -4, z: 2, rek: 4 }, { rol: 'nafile', x: 4, z: 31, rek: 2, kadin: true },
        { rol: 'tesbih', x: 11, z: 9 }, { rol: 'okuyan', x: -5, z: 33, kadin: true },
      ],
      ozelKapi: ['selam'],
    },
    yenicami: {
      ad: 'Yeni Cami', uzunAd: 'Yeni Valide Camii (Yeni Cami)', tabela: ['YENİ VALİDE CAMİİ', 'CAMİ-İ ŞERİFİ'],
      KAT: { erkek: 2.6, kadin: 2.4 }, maks: 200,
      ZG: 61.8, kapiBlok: [57.5, 6.5], disZ: 20.5,
      harimKapi: [{ x: 0, z: 20.5, nx: 0, nz: 1, w: 5, h: 7 }, { x: 20.5, z: 9, nx: 1, nz: 0, w: 3.4, h: 5 }, { x: -20.5, z: 9, nx: -1, nz: 0, w: 3.4, h: 5 }],
      saf: { xMax: 18.6, erkekZ: 9.6, kadinZ: [12.4, 18.9], engel: [[-3.45, -2.55, 15.35, 16.25], [2.55, 3.45, 15.35, 16.25], [-9.45, -8.55, 15.35, 16.25], [8.55, 9.45, 15.35, 16.25], [-15.45, -14.55, 15.35, 16.25], [14.55, 15.45, 15.35, 16.25]],
        serit: [2.2, 4], d0: 7.2, araKadin: 18.4 },
      kafes: { z: 11.7, x: 19.4, bosluk: 2.6 },
      giris: [{ x: 0, z: 57 }, { x: 5, z: 46, yan: true }, { x: 5, z: 34, yan: true }, { x: 0, z: 25 }, { x: 0, z: 17.5 }],
      ayakkabilik: [{ x0: 7.2, x1: 16, z: 20.95, yuz: 1 }, { x0: -16, x1: -7.2, z: 20.95, yuz: 1 }],
      ayakTabela: [{ x: -11.6, y: 3.4, z: 20.72, ry: 0 }, { x: 11.6, y: 3.4, z: 20.72, ry: 0 }],
      pano: [{ x: -11.6, y: 5.8, z: 20.72, ry: 0 }, { x: 11.6, y: 5.8, z: 20.72, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: -6, z: 4 }, { rol: 'okuyan', x: 8, z: -6 }, { rol: 'nafile', x: 3, z: -10, rek: 2 }, { rol: 'nafile', x: -5, z: -4, rek: 4 },
        { rol: 'tesbih', x: 13, z: 2 }, { rol: 'okuyan', x: -8, z: 14.6, kadin: true }, { rol: 'nafile', x: 6, z: 17.6, rek: 2, kadin: true },
      ],
      ozelKapi: ['selam', 'avlu'],
    },
    fatih: {
      ad: 'Fatih Camii', uzunAd: 'Fatih Camii', tabela: ['FATİH CAMİİ', 'CAMİ-İ ŞERİFİ'],
      KAT: { erkek: 3.2, kadin: 3 }, maks: 240,
      ZG: 84.1, kapiBlok: [80.6, 7.5], disZ: 30,
      harimKapi: [{ x: 0, z: 29.6, nx: 0, nz: 1, w: 6, h: 8 }, { x: 29.6, z: 13.2, nx: 1, nz: 0, w: 3.6, h: 5.4 }, { x: -29.6, z: 13.2, nx: -1, nz: 0, w: 3.6, h: 5.4 }],
      saf: { xMax: 28.2, erkekZ: 20, kadinZ: [22.6, 28.4], engel: [[-3.45, -2.55, 24.05, 24.95], [2.55, 3.45, 24.05, 24.95], [-9.45, -8.55, 24.05, 24.95], [8.55, 9.45, 24.05, 24.95], [-15.45, -14.55, 24.05, 24.95], [14.55, 15.45, 24.05, 24.95], [-21.45, -20.55, 24.05, 24.95], [20.55, 21.45, 24.05, 24.95], [-24.95, -24.05, -21.45, -20.55], [24.05, 24.95, -21.45, -20.55], [-24.95, -24.05, -15.45, -14.55], [24.05, 24.95, -15.45, -14.55], [-24.95, -24.05, -9.45, -8.55], [24.05, 24.95, -9.45, -8.55], [-24.95, -24.05, -3.45, -2.55], [24.05, 24.95, -3.45, -2.55], [-24.95, -24.05, 2.55, 3.45], [24.05, 24.95, 2.55, 3.45]],
        serit: [2.6, 6], d0: 7.2, araKadin: 28 },
      kafes: { z: 21.7, x: 28.6, bosluk: 2.8 },
      giris: [{ x: 0, z: 79 }, { x: 6, z: 68, yan: true }, { x: 6, z: 44, yan: true }, { x: 0, z: 34 }, { x: 0, z: 27 }],
      ayakkabilik: [{ x0: 8.2, x1: 19, z: 30.45, yuz: 1 }, { x0: -19, x1: -8.2, z: 30.45, yuz: 1 }],
      ayakTabela: [{ x: -13.6, y: 3.4, z: 30.22, ry: 0 }, { x: 13.6, y: 3.4, z: 30.22, ry: 0 }],
      pano: [{ x: -13.6, y: 5.8, z: 30.22, ry: 0 }, { x: 13.6, y: 5.8, z: 30.22, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: -8, z: 6 }, { rol: 'okuyan', x: 10, z: -8 }, { rol: 'nafile', x: 4, z: -12, rek: 2 }, { rol: 'nafile', x: -6, z: -2, rek: 4 },
        { rol: 'tesbih', x: 18, z: 4 }, { rol: 'okuyan', x: -10, z: 23.6, kadin: true }, { rol: 'nafile', x: 8, z: 26.6, rek: 2, kadin: true },
      ],
      ozelKapi: ['selam', 'avlu'],
    },
    yavuzselim: {
      ad: 'Yavuz Selim Camii', uzunAd: 'Yavuz Sultan Selim Camii', tabela: ['YAVUZ SULTAN SELİM CAMİİ', 'CAMİ-İ ŞERİFİ'],
      KAT: { erkek: 3.2, kadin: 3 }, maks: 200,
      ZG: 48.9, kapiBlok: [45.4, 5.5], disZ: 17,
      harimKapi: [{ x: 0, z: 16.55, nx: 0, nz: 1, w: 4.4, h: 6 }, { x: 16.55, z: 7.48, nx: 1, nz: 0, w: 3, h: 4.2 }, { x: -16.55, z: 7.48, nx: -1, nz: 0, w: 3, h: 4.2 }],
      saf: { xMax: 15.2, erkekZ: 9.6, kadinZ: [11.4, 15.4], engel: [[-3.45, -2.55, 11.95, 12.85], [2.55, 3.45, 11.95, 12.85], [-9.45, -8.55, 11.95, 12.85], [8.55, 9.45, 11.95, 12.85]],
        serit: [2.2, 4], d0: 7.2, araKadin: 15 },
      kafes: { z: 10.6, x: 15.6, bosluk: 2.4 },
      giris: [{ x: 0, z: 45 }, { x: 4.2, z: 38, yan: true }, { x: 4.2, z: 25, yan: true }, { x: 0, z: 20.5 }, { x: 0, z: 14 }],
      ayakkabilik: [{ x0: 6.6, x1: 13, z: 17.45, yuz: 1 }, { x0: -13, x1: -6.6, z: 17.45, yuz: 1 }],
      ayakTabela: [{ x: -9.8, y: 3.2, z: 17.22, ry: 0 }, { x: 9.8, y: 3.2, z: 17.22, ry: 0 }],
      pano: [{ x: -9.8, y: 5.4, z: 17.22, ry: 0 }, { x: 9.8, y: 5.4, z: 17.22, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: -6, z: 4 }, { rol: 'okuyan', x: 7, z: -6 }, { rol: 'nafile', x: 3, z: -9, rek: 2 }, { rol: 'nafile', x: -4, z: -2, rek: 4 },
        { rol: 'tesbih', x: 11, z: 2 }, { rol: 'okuyan', x: -8, z: 13.6, kadin: true }, { rol: 'nafile', x: 7, z: 14.2, rek: 2, kadin: true },
      ],
      ozelKapi: ['selam', 'avlu'],
    },
    suleymaniye: {
      ad: 'Süleymaniye Camii', uzunAd: 'Süleymaniye Camii', tabela: ['SÜLEYMANİYE CAMİİ', 'CAMİ-İ ŞERİFİ'],
      KAT: { erkek: 3.2, kadin: 3 }, maks: 260,
      ZG: 77.8, kapiBlok: [74.3, 7.5], disZ: 29,
      harimKapi: [{ x: 0, z: 28.4, nx: 0, nz: 1, w: 6, h: 8 }, { x: 28.4, z: 14, nx: 1, nz: 0, w: 9, h: 12 }, { x: -28.4, z: 14, nx: -1, nz: 0, w: 9, h: 12 }],
      saf: { xMax: 26.6, erkekZ: 20.6, kadinZ: [22.4, 27.2], engel: [[-14.75, -13.25, -5.45, -3.95], [-14.75, -13.25, 3.95, 5.45], [13.25, 14.75, -5.45, -3.95], [13.25, 14.75, 3.95, 5.45], [-22.45, -21.55, -19.45, -18.55], [-22.45, -21.55, -13.45, -12.55], [-22.45, -21.55, -7.45, -6.55], [-22.45, -21.55, -1.45, -0.55], [21.55, 22.45, -19.45, -18.55], [21.55, 22.45, -13.45, -12.55], [21.55, 22.45, -7.45, -6.55], [21.55, 22.45, -1.45, -0.55], [24.55, 25.45, -22.45, -21.55], [24.55, 25.45, 4.55, 5.45], [-25.25, -24.35, -22.45, -21.55], [-25.25, -24.35, 4.55, 5.45], [-15.45, -14.55, 22.55, 23.45], [-9.45, -8.55, 22.55, 23.45], [-3.45, -2.55, 22.55, 23.45], [2.55, 3.45, 22.55, 23.45], [8.55, 9.45, 22.55, 23.45], [14.55, 15.45, 22.55, 23.45], [-18.45, -17.55, 25.55, 26.45], [17.55, 18.45, 25.55, 26.45]],
        serit: [3, 6], d0: 7.2, araKadin: 27 },
      kafes: { z: 21.5, x: 27, bosluk: 3 },
      giris: [{ x: 0, z: 74 }, { x: 6.5, z: 63, yan: true }, { x: 6.5, z: 41, yan: true }, { x: 0, z: 33 }, { x: 0, z: 26 }],
      ayakkabilik: [{ x0: 8.2, x1: 20, z: 29.45, yuz: 1 }, { x0: -20, x1: -8.2, z: 29.45, yuz: 1 }],
      ayakTabela: [{ x: -14, y: 3.4, z: 29.22, ry: 0 }, { x: 14, y: 3.4, z: 29.22, ry: 0 }],
      pano: [{ x: -14, y: 5.8, z: 29.22, ry: 0 }, { x: 14, y: 5.8, z: 29.22, ry: 0 }],
      tek: [
        { rol: 'okuyan', x: -8, z: 8 }, { rol: 'okuyan', x: 9, z: -9 }, { rol: 'nafile', x: 4, z: -12, rek: 2 }, { rol: 'nafile', x: -6, z: 0, rek: 4 },
        { rol: 'tesbih', x: 19, z: 10 }, { rol: 'okuyan', x: -10, z: 25, kadin: true }, { rol: 'nafile', x: 8, z: 25.6, rek: 2, kadin: true },
      ],
      ozelKapi: ['selam', 'avlu'],
    },
    sehzade: klasik({ ad: 'Şehzade Camii', uzunAd: 'Şehzade Mehmed Camii', tabela: ['ŞEHZADE MEHMED CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 38, kapi: [5, 7], yan: [3.2, 4.6], on: 5.6, maks: 220 }),
    beyazitcami: klasik({ ad: 'Beyazıt Camii', uzunAd: 'Beyazıt Camii', tabela: ['SULTAN BEYAZID CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 38, kapi: [5, 7], yan: [3.2, 4.6], on: 5.6, maks: 220 }),
    nuruosmaniye: klasik({ ad: 'Nuruosmaniye Camii', tabela: ['NURUOSMANİYE CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 32, kapi: [4.6, 6.6], yan: [3, 4.4], on: 5.4, maks: 180 }),
    laleli: klasik({ ad: 'Laleli Camii', tabela: ['LALELİ CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 26, kapi: [4, 6], yan: [2.8, 4.2], on: 4.6, maks: 130 }),
    kilicalipasa: klasik({ ad: 'Kılıç Ali Paşa Camii', tabela: ['KILIÇ ALİ PAŞA CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 30, kapi: [4.4, 6.4], yan: [3, 4.4], on: 4.6, maks: 150 }),
    kucukayasofya: klasik({ ad: 'Küçük Ayasofya Camii', tabela: ['KÜÇÜK AYASOFYA CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 30, kapi: [4.2, 6], yan: [3, 4.2], on: 4.6, maks: 150 }),
    mihrimahedirnekapi: klasik({ ad: 'Mihrimah Sultan Camii', tabela: ['MİHRİMAH SULTAN CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 28, kapi: [4.4, 6.4], yan: [3, 4.4], on: 4.6, maks: 140 }),
    rustempasa: klasik({ ad: 'Rüstem Paşa Camii', tabela: ['RÜSTEM PAŞA CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 24, kapi: [4, 6], yan: [2.8, 4.2], on: 4.2, maks: 110 }),
    nusretiye: klasik({ ad: 'Nusretiye Camii', tabela: ['NUSRETİYE CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 26, kapi: [4.2, 6.2], yan: [2.8, 4.4], on: 4.6, maks: 130 }),
    ortakoy: klasik({ ad: 'Ortaköy Camii', uzunAd: 'Büyük Mecidiye Camii (Ortaköy)', tabela: ['BÜYÜK MECİDİYE CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 20, kapi: [4, 6], yan: [2.6, 4.2], on: 4.2, maks: 90, d0: 6.6, ek: ortakoyDuzen() }),   // küçük harim: ilk saf imamın hemen arkasından
    mihrimah: klasik({ ad: 'Mihrimah Sultan Camii', uzunAd: 'Mihrimah Sultan Camii (Üsküdar)', tabela: ['MİHRİMAH SULTAN CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 24, kapi: [4.2, 6.2], yan: [2.8, 4.4], on: 4.4, maks: 110 }),
    semsipasa: klasik({ ad: 'Şemsi Paşa Camii', tabela: ['ŞEMSİ PAŞA CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 14, kapi: [3.2, 4.4], yan: [2.2, 3.4], on: 3.4, maks: 40, d0: 6, kafes: 2.6, ek: { minberL: 5 } }),
    yenivalide: klasik({ ad: 'Yeni Valide Camii', uzunAd: 'Yeni Valide Camii (Üsküdar)', tabela: ['YENİ VALİDE CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 24, kapi: [4.2, 6.2], yan: [2.8, 4.4], on: 4.4, maks: 110 }),
    atikvalide: klasik({ ad: 'Atik Valide Camii', tabela: ['ATİK VALİDE CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 30, kapi: [4.6, 6.6], yan: [3, 4.4], on: 4.6, maks: 150 }),
    cinili: klasik({ ad: 'Çinili Camii', tabela: ['ÇİNİLİ CAMİİ', 'CAMİ-İ ŞERİFİ'], W: 14, kapi: [3.2, 4.6], yan: [2.2, 3.6], on: 3.4, maks: 40, d0: 6, kafes: 2.6, ek: { minberL: 5 } }),
  };

  /* ---------------- vakitler (İstanbul, bütün camiler için ortak) ---------------- */
  let _vGun = '', _v = null;
  function vakitler() { const s = CK.simdi(), k = s.y + '-' + s.m + '-' + s.d; if (k !== _vGun) { _vGun = k; _v = CK.vakitHesapla(s.y, s.m, s.d, KONUM); } return _v; }

  function Cami(id, C) {
  const m = { id, C };
  let b = null, T = null, cizici = null;
  /* ---------------- yerel ↔ dünya ---------------- */
  const dunya = (lx, lz) => [b.x + (lx * b.c + lz * b.s) * b.o, b.z + (-lx * b.s + lz * b.c) * b.o];
  const yerel = (wx, wz) => { const dx = (wx - b.x) / b.o, dz = (wz - b.z) / b.o; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const yon = (fx, fz) => Math.atan2(fx * b.c + fz * b.s, -fx * b.s + fz * b.c);   // yerel bakış yönünden dünya yaw'ı (figürün önü +z)
  const tabanY = (ly) => b.taban + ly * b.o;
  const ALT = C.alt || 0;   // avlu, harim döşemesinden aşağıdaysa güvenlik noktasının yüksekliği

  /* ---------------- vakitler ---------------- */
  const EZAN_VAKTI = { sabah: 'imsak', ogle: 'ogle', ikindi: 'ikindi', aksam: 'aksam', yatsi: 'yatsi' };
  // büyük camiler kalabalıktır: cemaat sayıları şehir camisinin birkaç katı (saf yerleri yettiği kadar)
  const KAT = C.KAT;
  const saat = (dk) => String(Math.floor(dk / 60) % 24).padStart(2, '0') + ':' + String(Math.round(dk % 60)).padStart(2, '0');

  function etkinlikBul() {
    const v = vakitler(), s = CK.simdi();
    for (const ad of ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']) {
      const cuma = ad === 'ogle' && s.hg === 5, ad2 = cuma ? 'cuma' : ad;
      const E = v[EZAN_VAKTI[ad]] * 60, pl = CK.PLAN[ad2], K = E + pl.kamet * 60;
      const farzSure = CK.programSure(CK.namazProgrami(CK.FARZ[ad2]));
      const farzBas = K + 30, farzSon = farzBas + farzSure, bit = farzSon + 250 + 420;
      if (s.sn > E - 300 && s.sn < bit) return { ad: ad2, E, K, farzBas, farzSon, bit, pl, kapaliBas: K - 180, kapaliSon: farzSon + 250 };
    }
    return null;
  }
  function sonrakiVakit() {
    const v = vakitler(), dk = CK.simdi().sn / 60;
    const sira = [['İmsak', v.imsak], ['Güneş', v.gunes], ['Öğle', v.ogle], ['İkindi', v.ikindi], ['Akşam', v.aksam], ['Yatsı', v.yatsi]];
    for (const [ad, t] of sira) if (t > dk) return { ad, t, kalan: t - dk };
    return { ad: 'İmsak', t: v.imsak, kalan: v.imsak + 1440 - dk };
  }

  /* ---------------- yerleşim: mihrap, saflar, kadınlar bölümü ---------------- */
  let L = null;   // yerel yerleşim
  function yerlesim() {
    const t = T, od = t.odalar[0], a = t.mihrap.a * rad;
    const n = [Math.sin(a), Math.cos(a)];          // mihraptan salona doğru (cemaatin arkası)
    const f = [-n[0], -n[1]];                      // kıble: cemaatin baktığı yön
    const g = [n[1], -n[0]];                       // saf boyunca
    const M = [t.mihrap.x, od.z0 + 0.45];
    const nok = (o, d, s) => [o[0] + n[0] * d + g[0] * s, o[1] + n[1] * d + g[1] * s];
    const imam = nok(M, 3.2, 0);
    const mn = [t.minber.x, od.z0 + 1], mnU = [mn[0] + n[0] * (C.minberL || 12), mn[1] + n[1] * (C.minberL || 12)]   // minberin önündeki boş yol (küçük camilerde kısa);
    const mf = t.minber.f || 1, hatip = { x: mn[0] + n[0] * 1.64 * mf, z: mn[1] + n[1] * 1.64 * mf, y: 0.2 + 6.36 * mf };
    const [mfx, mfz] = t.mahfil;
    const ayak = C.saf.engel === 'payanda' ? t.payanda.slice(0, 4) : (C.saf.engel === 'oto' ? otoEngel(t) : C.saf.engel).concat((t.fil || []).map(([x, z, r]) => [x - r, x + r, z - r, z + r]));
    const SF = C.saf;
    const parcaUzak = (x, z, p, q) => { const vx = q[0] - p[0], vz = q[1] - p[1], u = Math.max(0, Math.min(1, ((x - p[0]) * vx + (z - p[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(x - p[0] - vx * u, z - p[1] - vz * u); };
    const bos = (x, z, kadin) => {
      if (Math.abs(x) > SF.xMax || z < od.z0 + 1.2) return false;
      if (kadin ? (z < SF.kadinZ[0] || z > SF.kadinZ[1]) : z > SF.erkekZ) return false;
      for (const [x0, x1, z0, z1] of ayak) if (x > x0 - 0.9 && x < x1 + 0.9 && z > z0 - 0.9 && z < z1 + 0.9) return false;
      if (parcaUzak(x, z, mn, mnU) < 2.1) return false;
      if (Math.abs(x - mfx) < 4.4 && Math.abs(z - mfz) < 3.1) return false;
      if (Math.hypot(x - imam[0], z - imam[1]) < 3.4) return false;
      if (Math.abs(x) < SF.serit[0] && z > SF.serit[1]) return false;   // kapıdan giriş yolu açık kalır
      return true;
    };
    const RG = 1.25 * SL, SP = 0.64 * SL;
    const saf = (d0, kadin) => {
      const yerler = [];
      for (let j = 0; j < 60; j++) {
        const sira = [];
        const xm = kadin ? 0 : imam[0] * 0.5;   // saf ortadan iki yana dolar (nefin ortası)
        for (let i = -70; i <= 70; i++) { const [x, z] = nok(M, d0 + j * RG, i * SP); if (bos(x, z, kadin)) sira.push({ x, z, j, i: Math.abs(x - xm) }); }
        if (sira.length < 8) continue;   // köşede kalan kısa saf parçaları kullanılmaz
        sira.sort((p, q) => p.i - q.i);
        for (const s of sira) yerler.push(s);
      }
      if (kadin) yerler.sort((p, q) => (Math.abs(p.x) > 10) - (Math.abs(q.x) > 10) || p.j - q.j || p.i - q.i);   // kadınlar bölümü ortadan dolar
      return yerler;
    };
    // kadınlar bölümü: arkada, ahşap kafesli paravanın ardında (kafes saflara paralel değil, salona dik durur)
    L = { n, f, g, M, imam: { x: imam[0], z: imam[1] }, hatip, muezzin: { x: mfx, z: mfz, y: 3.2 }, erkek: saf(SF.d0, false), kadin: saf(SF.d0, true),
      giris: C.giris, kafesZ: C.kafes.z };
    // vakit dışında camide tek tük kişiler: Kur'an okuyan, nafile kılan, tesbih çeken
    L.tek = C.tek;
  }

  /* ---------------- yapılar: güvenlik noktası, ayakkabılık, vakit panosu, kafes, rahleler ---------------- */
  const G = { bariyer: null, pano: null, panoT: -1, kapali: false };
  function kutuM(w, h, d, x, y, z, m, grp, ry) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y + h / 2, z); if (ry) k.rotation.y = ry; grp.add(k); return k; }
  function yazili(w, h, ciz) { return Yd.tuval(w, h, ciz, false); }
  function yapilarKur() {
    const t = T, basic = Yd.basic;
    const g = new THREE.Group(); g.position.set(b.x, b.taban, b.z); g.rotation.y = Math.atan2(b.s, b.c); g.scale.setScalar(b.o);
    sahne.add(g); G.g = g;
    // yön denetimi: grubun yerel +z'si dünyada dunya(0,1)-dunya(0,0) yönünde olmalı
    const mGri = basic({ color: '#9aa2a8' }), mKoyu = basic({ color: '#2b3138' }), mCelik = basic({ color: '#c7ccd1' }), mBeyaz = basic({ color: '#eeeae2' });
    const mAhsap = basic({ color: '#7a5436' }), mAhsapK = basic({ color: '#5a3c26' }), mKirmizi = basic({ color: '#a3222b' });
    /* --- güvenlik noktası: dış kapı (z 51,3) ile şadırvan (z 62) arasında --- */
    const zG = ZG, gd = new THREE.Group(); gd.position.y = ALT; g.add(gd);
    const kY = (...a) => { a[a.length - 3] += ALT; a[a.length - 2] += ALT; return a; };   // çarpışma kutusunun alt ve üst yüksekliği
    { const g = gd;
    for (const sx of [-3.3, 3.3]) {   // kapı dedektörleri (geçiş ortadan, dron için geniş)
      for (const px of [-0.8, 0.8]) { kutuM(0.32, 2.7, 0.7, sx + px, 0, zG, mCelik, g); Yd.kutu(b, ...kY(sx + px, zG, 0.16, 0.35, 0, 2.7, 'guvenlik')); }
      kutuM(1.95, 0.35, 0.7, sx, 2.7, zG, mCelik, g); Yd.kutu(b, ...kY(sx, zG, 0.98, 0.35, 2.7, 3.05, 'guvenlik'));
      kutuM(0.5, 0.18, 0.05, sx, 2.78, zG + 0.36, basic({ color: '#2fbf5a' }), g);   // yeşil ışık
    }
    // X-ışını bandı ve masası
    const zX = zG + 0.6;   // bant kapıya paralel uzanır
    kutuM(4.2, 1.5, 1.7, 9.4, 0, zX, mGri, g); kutuM(1.0, 0.9, 1.2, 9.4 - 1.65, 0.35, zX, mKoyu, g); kutuM(1.0, 0.9, 1.2, 9.4 + 1.65, 0.35, zX, mKoyu, g);
    kutuM(2.4, 0.1, 1.3, 9.4 - 3.3, 0.95, zX, mGri, g); kutuM(0.9, 0.7, 0.2, 9.9, 1.5, zX + 0.75, mKoyu, g);   // sepet masası ve ekran
    Yd.alan(b, ...kY(4.6, 11.5, zX - 0.85, zX + 0.85, 0, 1.5, 'guvenlik'));
    // güvenlik kulübesi
    kutuM(3.2, 2.9, 3.0, -8.6, 0, zG, basic({ color: '#e4e0d6' }), g); kutuM(3.6, 0.25, 3.4, -8.6, 2.9, zG, mKoyu, g);
    kutuM(2.0, 1.0, 0.05, -8.6, 1.3, zG + 1.53, basic({ color: '#8fb3c9' }), g);
    const kt = yazili(256, 48, (c, w, h) => { c.fillStyle = '#1f3a5a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GÜVENLİK', w / 2, h / 2 + 1); });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), basic({ map: kt, side: THREE.FrontSide })); m.position.set(-8.6, 2.5, zG + 1.53); g.add(m); }
    Yd.alan(b, ...kY(-10.2, -7, zG - 1.5, zG + 1.5, 0, 3.15, 'guvenlik'));
    // tabela
    const tb = yazili(512, 300, (c, w, h) => {
      c.fillStyle = '#14324a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a548'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#e8c766'; c.textAlign = 'center'; c.font = 'bold 34px serif'; c.fillText(C.tabela[0], w / 2, 66); c.fillText(C.tabela[1], w / 2, 108);
      c.fillStyle = '#f4ead2'; c.font = '600 25px sans-serif';
      c.fillText('İbadete açıktır', w / 2, 160); c.fillText('Namaz vakitlerinde ziyaretçi alınmaz', w / 2, 200);
      c.font = '22px sans-serif'; c.fillText('Lütfen sessiz olunuz, cemaati rahatsız etmeyiniz', w / 2, 244);
    });
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.05), basic({ map: tb, side: THREE.FrontSide })); p.position.set(-14.5, 2.9, zG + 1.2); g.add(p);
      kutuM(5.4, 3.25, 0.12, -14.5, 1.27, zG + 1.12, mKoyu, g); for (const sx of [-2.4, 2.4]) kutuM(0.18, 1.3, 0.18, -14.5 + sx, 0, zG + 1.1, mKoyu, g);
      Yd.alan(b, ...kY(-17.3, -11.7, zG + 0.9, zG + 1.35, 0, 4.5, 'guvenlik')); }
    // namaz vaktinde geçişi kapatan şerit bariyer
    const br = new THREE.Group(); br.position.set(0, 0, zG + 1.4); g.add(br); G.bariyer = br;
    for (const sx of [-2.4, 0, 2.4]) { kutuM(0.16, 1.05, 0.16, sx, 0, 0, mKoyu, br); kutuM(0.36, 0.06, 0.36, sx, 0, 0, mKoyu, br); }
    kutuM(4.8, 0.14, 0.04, 0, 0.88, 0, mKirmizi, br);
    }
    /* --- ayakkabılık: son cemaat yerinin (narteks) dış duvarı boyunca, kapının iki yanında --- */
    const ay = yazili(512, 128, (c, w, h) => {
      c.fillStyle = '#6e4a2e'; c.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) {
        const x = 4 + i * 32, y = 4 + r * 31; c.fillStyle = '#3a2516'; c.fillRect(x, y, 28, 27);
        if ((i * 7 + r * 3) % 5 !== 0) { c.fillStyle = ['#1d1d1f', '#4a3424', '#6b6f75', '#2a3348', '#8a6a48'][(i + r * 2) % 5]; c.fillRect(x + 3, y + 15, 10, 9); c.fillRect(x + 15, y + 15, 10, 9); }
      }
    });
    for (const { x0, x1, z: zc, yuz } of C.ayakkabilik) {
      const yz = [mAhsap, mAhsap, mAhsapK, mAhsap, mAhsap, mAhsap]; yz[yuz > 0 ? 4 : 5] = basic({ map: ay });
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 2.6, 0.9), yz);
      m.position.set((x0 + x1) / 2, 1.3, zc); g.add(m);   // ön yüzü cemaatin geldiği yana bakar
      Yd.alan(b, x0, x1, zc - 0.45, zc + 0.45, 0, 2.6, 'ayakkabilik');
    }
    // ayakkabılık tabelası ve vakit panosu (narteksin iç duvarında, iç kapının iki yanı)
    const at = yazili(512, 96, (c, w, h) => { c.fillStyle = '#f2ede2'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3c26'; c.textAlign = 'center'; c.textBaseline = 'middle'; const y = 'Lütfen ayakkabılarınızı çıkarınız'; let f = 36; do { c.font = 'bold ' + f + 'px sans-serif'; } while (c.measureText(y).width > w - 36 && --f > 16); c.fillText(y, w / 2, h / 2); });
    for (const q of C.ayakTabela) { const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), basic({ map: at, side: THREE.FrontSide })); p.position.set(q.x, q.y, q.z); p.rotation.y = q.ry; p.scale.setScalar(q.o || 1); g.add(p); }
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 256;
    const ptx = new THREE.CanvasTexture(pc); ptx.encoding = THREE.sRGBEncoding; G.pano = { c: pc, tx: ptx };
    for (const q of C.pano) {
      const pg = new THREE.Group(); pg.position.set(q.x, q.y, q.z); pg.rotation.y = q.ry; pg.scale.setScalar(q.o || 1); g.add(pg);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), basic({ map: ptx, side: THREE.FrontSide })); pg.add(p);
      kutuM(6.7, 3.5, 0.18, 0, -1.75, -0.12, mKoyu, pg);
    }
    panoCiz();
    /* --- kadınlar bölümü kafesi: ahşap paravan, ortası geçit --- */
    const kf = yazili(128, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.strokeStyle = '#6a4630'; c.lineWidth = 5;
      for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(i * 12, 0); c.lineTo(i * 12 + 64, h); c.stroke(); c.beginPath(); c.moveTo(i * 12 + 64, 0); c.lineTo(i * 12, h); c.stroke(); }
      c.fillStyle = '#5a3c26'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6);
    });
    kf.wrapS = THREE.RepeatWrapping;
    for (const [x0, x1] of [[-C.kafes.x, -C.kafes.bosluk], [C.kafes.bosluk, C.kafes.x]]) {
      const tx = kf.clone(); tx.needsUpdate = true; tx.repeat.set((x1 - x0) / 2.2, 1);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 2.4), basic({ map: tx, transparent: true, alphaTest: 0.4 })); p.position.set((x0 + x1) / 2, 1.42, L.kafesZ); g.add(p);
      kutuM(x1 - x0, 0.14, 0.14, (x0 + x1) / 2, 2.55, L.kafesZ, mAhsapK, g);
      Yd.alan(b, x0, x1, L.kafesZ - 0.1, L.kafesZ + 0.1, 0, 2.7, 'kafes');
    }
    /* --- rahleler ve Mushaflar (Kur'an okuyanların önünde) --- */
    const mMushaf = basic({ color: '#1f5a3a' });
    for (const k of L.tek) if (k.rol === 'okuyan') {
      const [x, z] = [k.x + L.f[0] * 0.75, k.z + L.f[1] * 0.75], ry = Math.atan2(L.f[0], L.f[1]);
      const r = new THREE.Group(); r.position.set(x, 0.22, z); r.rotation.y = ry; g.add(r);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.62), mAhsap); p.position.set(0, 0.42, s * 0.12); p.rotation.x = s * 0.62; r.add(p); }
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.5), mMushaf); m.position.set(0, 0.5, 0); m.rotation.x = -0.25; r.add(m);
    }
    g.visible = false;
  }
  function panoCiz() {
    if (!G.pano) return;
    const c = G.pano.c.getContext('2d'), w = 512, h = 256, v = vakitler(), sn = sonrakiVakit();
    c.fillStyle = '#0d1a14'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a548'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#e8c766'; c.textAlign = 'center'; c.font = 'bold 26px sans-serif'; c.fillText('İSTANBUL NAMAZ VAKİTLERİ', w / 2, 40);
    const sira = [['İmsak', v.imsak], ['Güneş', v.gunes], ['Öğle', v.ogle], ['İkindi', v.ikindi], ['Akşam', v.aksam], ['Yatsı', v.yatsi]];
    sira.forEach(([ad, t], i) => {
      const x = 52 + (i % 3) * 164, y = 92 + Math.floor(i / 3) * 70, sec = ad === sn.ad;
      c.fillStyle = sec ? '#e8c766' : '#cfd8d2'; c.font = '600 20px sans-serif'; c.fillText(ad, x + 30, y);
      c.font = (sec ? 'bold ' : '') + '32px monospace'; c.fillStyle = sec ? '#ffe9a6' : '#8ff0b0'; c.fillText(saat(t), x + 30, y + 34);
    });
    const kal = Math.max(0, Math.round(sn.kalan)), sa = Math.floor(kal / 60), dk = kal % 60;
    c.fillStyle = '#f4ead2'; c.font = '600 22px sans-serif';
    c.fillText(`${sn.ad} vaktine kalan: ${sa ? sa + ' sa ' : ''}${dk} dk  ·  Saat ${saat(CK.simdi().sn / 60)}`, w / 2, 236);
    G.pano.tx.needsUpdate = true;
  }

  /* ---------------- kişiler ---------------- */
  const ZG = C.ZG;   // güvenlik hattı (yerel z)
  const S = () => SL * b.o;   // gerçek metreden dünya ölçeğine
  let gorevliler = [], sira = [], tekler = [], etk = null, kisiler = [];
  function gorevliYap(renk) { const k = CK.kisiYap('erkek'); k.bsl = 'sac'; k.renk.bsl = '#1c1a18'; k.renk.ust = renk; k.renk.alt = '#1d2129'; k.renk.corap = '#141414'; return k; }
  function sabitKisiler() {
    CK.tohum(55001);
    const zG = ZG, disa = [0, 1];
    gorevliler = [
      { k: gorevliYap('#22324a'), x: -5.4, z: zG + 0.6, f: disa, rol: 'kapi' },
      { k: gorevliYap('#22324a'), x: 5.6, z: zG + 1.9, f: disa, rol: 'kapi2' },
      { k: gorevliYap('#2b3a2e'), x: 9.6, z: zG + 2.1, f: [0, -1], rol: 'xray' },
    ];
    // sırada bekleyenler: iki dedektörün önünde iki sıra (orta geçit dron için açık); namaz vaktinde sıra uzar
    sira = [];
    for (let i = 0; i < 10; i++) {
      const kadin = i % 2 === 1, k = CK.kisiYap(kadin ? 'kadin' : i === 6 ? 'cocuk' : 'erkek');
      const j = Math.floor(i / 2), sx = kadin ? 1 : -1;   // sıra şadırvanın iki yanından dolanır
      sira.push({ k, x: sx * (3.3 + j * 1.05) + (rnd() - 0.5) * 0.25, z: zG + 1.5 + j * 0.8 + rnd() * 0.2, f: [-sx * 0.6, -0.8], ac: i < 4 });
    }
    tekler = L.tek.map((q) => { const k = CK.kisiYap(q.kadin ? 'kadin' : 'erkek'); return Object.assign({ k, prog: q.rek ? CK.namazProgrami(q.rek, !!q.kadin, true) : null, faz: rnd() * 300 }, q); });
  }
  function etkinlikKur(e) {
    CK.tohum(4000 + Math.floor(e.E) + CK.simdi().d * 13);
    kisiler = [];
    const pl = e.pl, imamP = CK.namazProgrami(CK.FARZ[e.ad], false), kadinP = CK.namazProgrami(CK.FARZ[e.ad], true);
    e.imamP = imamP; e.kadinP = kadinP;
    kisiler.push({ k: CK.kisiYap('imam'), rol: 'imam' });
    kisiler.push({ k: CK.kisiYap('muezzin'), rol: 'muezzin' });
    const nE = Math.min(L.erkek.length, Math.round((pl.erkek + pl.cocuk) * KAT.erkek)), nK = Math.min(L.kadin.length, Math.round(pl.kadin * KAT.kadin + 4));
    const gelisBas = e.E - 240, gelisSon = e.K - 50;
    for (let i = 0; i < nE; i++) {
      const y = L.erkek[i], cocuk = rnd() < pl.cocuk / (pl.erkek + pl.cocuk);
      kisiler.push({ k: CK.kisiYap(cocuk ? 'cocuk' : 'erkek'), rol: 'cemaat', yer: y, gel: gelisBas + Math.pow(rnd(), 0.8) * (gelisSon - gelisBas) + y.j * 4, gec: 0.15 + rnd() * 0.35, hiz: 1.0 + rnd() * 0.3,
        onceS: rnd() < 0.85, sonraS: rnd() < 0.6, erken: rnd() < 0.12, cik: rnd() * 150 });
    }
    for (let i = 0; i < nK; i++) {
      const y = L.kadin[i];
      kisiler.push({ k: CK.kisiYap('kadin'), rol: 'cemaat', kadin: true, yer: y, gel: gelisBas + rnd() * (gelisSon - gelisBas), gec: 0.2 + rnd() * 0.3, hiz: 0.95 + rnd() * 0.25,
        onceS: rnd() < 0.85, sonraS: rnd() < 0.5, erken: rnd() < 0.12, cik: rnd() * 150 });
    }
    for (const q of kisiler) if (q.yer) q.yer.gel = q.gel;
  }
  // giriş yolu: iç kapıdan orta nefe, oradan yerine (iki doğru parça)
  function yol(q) {
    if (q.yol) return q.yol;
    const y = q.yer, ara = { x: Math.max(-1.2, Math.min(1.2, y.x * 0.1)), z: q.kadin ? Math.min(C.saf.araKadin, y.z + 1) : Math.max(y.z, -30) };
    const yan = y.x < 0 ? -1 : 1;   // şadırvanı kendi tarafından dolanır
    q.yol = L.giris.map((g) => ({ x: g.yan ? g.x * yan : g.x, z: g.z })).concat([{ x: ara.x, z: ara.z }, { x: y.x, z: y.z }]);
    q.yolU = 0; for (let i = 1; i < q.yol.length; i++) q.yolU += Math.hypot(q.yol[i].x - q.yol[i - 1].x, q.yol[i].z - q.yol[i - 1].z);
    return q.yol;
  }
  function yolda(Y, s) {   // s: yol üzerinde yerel uzaklık
    for (let i = 1; i < Y.length; i++) {
      const a = Y[i - 1], c = Y[i], l = Math.hypot(c.x - a.x, c.z - a.z);
      if (s <= l || i === Y.length - 1) { const u = l ? Math.min(1, s / l) : 1; return { x: a.x + (c.x - a.x) * u, z: a.z + (c.z - a.z) * u, fx: (c.x - a.x) / (l || 1), fz: (c.z - a.z) / (l || 1) }; }
      s -= l;
    }
  }
  const yolY = (w) => (C.yuk && w.z > C.disZ ? C.yuk(w.x, w.z) : 0.22);   // yürüyenin bastığı yer: içeride halının üstü, dışarıda sahanlık, merdiven, avlu
  const _q = Object.assign({}, CKP('AYAKTA'));
  function CKP(ad) { return window.CEMAAT_CEKIRDEK ? CEMAAT_CEKIRDEK.P[ad] : {}; }
  // bir kişinin şu anki hâli: { x, z, ly, fx, fz, poz, yurur } ya da null (görünmez)
  function durum(q, e, t) {
    const P = CK.P, f = L.f;
    if (q.rol === 'imam') {
      if (e.ad === 'cuma' && t > e.K - 15 * 60 && t < e.K - 20) return { x: L.hatip.x, z: L.hatip.z, ly: L.hatip.y, fx: -f[0], fz: -f[1], poz: P.HUTBE };   // hatip minberde, cemaate dönük
      if (t < e.E - 60 || t > e.farzSon + 262) return null;
      const r = { x: L.imam.x, z: L.imam.z, ly: 0.22, fx: f[0], fz: f[1] };
      if (t < e.K) r.poz = P.OTUR; else if (t < e.farzBas) r.poz = P.AYAKTA;
      else if (t < e.farzSon) r.poz = CK.programPozu(e.imamP, t - e.farzBas, _q);
      else { const tt = t - e.farzSon; r.poz = tt > 200 && tt < 245 ? P.DUA : P.OTUR; }
      return r;
    }
    if (q.rol === 'muezzin') {
      if (t < e.E - 60 || t > e.farzSon + 262) return null;
      const r = { x: L.muezzin.x, z: L.muezzin.z, ly: L.muezzin.y, fx: f[0], fz: f[1] }, ez = CK.ezanSure(e.ad === 'cuma' ? 'ogle' : e.ad);
      if (t < e.E + ez) r.poz = t > e.E ? P.EZAN : P.AYAKTA;
      else if (t < e.K) r.poz = P.OTUR; else if (t < e.K + 28) r.poz = P.EZAN;
      else if (t < e.farzSon) r.poz = CK.programPozu(e.imamP, t - e.farzBas - 0.6, _q);
      else { const tt = t - e.farzSon; r.poz = tt > 200 && tt < 245 ? P.DUA : P.OTUR; }
      return r;
    }
    // cemaat
    const Y = yol(q), v = q.hiz * SL, varis = q.gel + q.yolU / v;
    if (t < q.gel) return null;
    if (t < varis) { const w = yolda(Y, (t - q.gel) * v); return { x: w.x, z: w.z, ly: yolY(w), fx: w.fx, fz: w.fz, poz: CK.yurumePozu(t - q.gel, q.hiz), yurur: true }; }
    const r = { x: q.yer.x, z: q.yer.z, ly: 0.22, fx: f[0], fz: f[1] }, pl = e.pl, ez = CK.ezanSure(e.ad === 'cuma' ? 'ogle' : e.ad);
    if (t < e.K) {
      if (q.onceS && pl.onceS) {
        if (!q.onceP) { q.onceP = CK.namazProgrami(pl.onceS, !!q.kadin, true); q.onceT = Math.max(varis + 4, e.E + ez + rnd() * 25); }
        const son = q.onceT + CK.programSure(q.onceP);
        if (t >= q.onceT && t < son && son < e.K + 8) { r.poz = CK.programPozu(q.onceP, t - q.onceT, _q); return r; }
      }
      r.poz = P.OTUR; return r;
    }
    if (t < e.farzBas + q.gec) { r.poz = t < e.K + 3 ? CK.karistir(P.OTUR, P.AYAKTA, CK.yumusak(Math.min(1, (t - e.K) / 2.5)), _q) : P.AYAKTA; return r; }
    const fp = q.kadin ? e.kadinP : e.imamP;
    if (t < e.farzSon + q.gec) { r.poz = CK.programPozu(fp, t - e.farzBas - q.gec, _q); return r; }
    let cikis = e.farzSon + (q.erken ? 20 : 250) + q.gec + (q.erken ? 0 : q.cik * 0.15);
    if (t < cikis) { const tt = t - e.farzSon; r.poz = tt > 200 && tt < 245 && !q.erken ? P.DUA : P.OTUR; return r; }
    if (q.sonraS && pl.sonraS && !q.erken) {
      if (!q.sonP) q.sonP = CK.namazProgrami(pl.sonraS, !!q.kadin, true);
      const sS = CK.programSure(q.sonP) + 2;
      if (t < cikis + sS) { r.poz = CK.programPozu(q.sonP, t - cikis - 2, _q); return r; }
      cikis += sS;
    }
    cikis += q.cik;
    if (t < cikis) { r.poz = P.OTUR; return r; }
    const ct = t - cikis, s = ct * v;
    if (s > q.yolU) return null;
    const w = yolda(Y.slice().reverse(), s);
    return { x: w.x, z: w.z, ly: yolY(w), fx: w.fx, fz: w.fz, poz: CK.yurumePozu(ct, q.hiz), yurur: true };
  }
  function tekDurum(q, sn) {
    const P = CK.P, f = L.f, r = { x: q.x, z: q.z, ly: 0.22, fx: f[0], fz: f[1] };
    if (q.rol === 'okuyan') { r.poz = Object.assign(_q, P.OTUR, { hd: 34, to: 8, uaL: 30, faL: 70, abL: 10, ywL: 30, uaR: 30, faR: 70, abR: 10, ywR: 30 }); return r; }
    if (q.rol === 'tesbih') { r.poz = Object.assign(_q, P.OTUR, { hd: 18, uaR: 22, faR: 88, abR: 6, ywR: 20 }); r.poz.faR += Math.sin(sn * 2.1) * 6; return r; }
    const dong = CK.programSure(q.prog) + 240, t = (sn + q.faz) % dong;
    r.poz = t > CK.programSure(q.prog) ? P.OTUR : CK.programPozu(q.prog, t, _q);
    return r;
  }

  /* ---------------- her kare ---------------- */
  const liste = [], aktifler = [];
  let sayac = 0, uzakSay = 0, panoZ = 0;
  m.kapali = false; m.sessiz = false; m.etkinlik = null; m.d = 1e9;
  function ekle(q, d, disari) {
    if (!d) return;
    const [x, z] = dunya(d.x, d.z);
    const y = disari ? I.zemin(x, z).y : tabanY(d.ly);
    // yürürken poz nesnesi paylaşılır: bir kopya alınır
    liste.push({ k: q.k, x, y, z, yaw: yon(d.fx, d.fz), poz: d.yurur ? Object.assign({}, d.poz) : Object.assign({}, d.poz), s: S(), yurur: d.yurur });
    aktifler.push({ x: d.x, z: d.z, ly: d.ly, h: 1.75 * q.k.olcek * SL });
  }
  m.adim = function (dt, p, panelSende) {
    if (!b || !cizici) return;
    sayac++;
    const d = Math.hypot(p.x - b.mx, p.z - b.mz), yakin = d < b.r + 70; m.d = d;
    G.g.visible = d < b.r + 60;
    const s = CK.simdi(), e = etkinlikBul();
    if (e && (!etk || etk.E !== e.E || etk.ad !== e.ad)) { etk = e; etkinlikKur(etk); }
    if (!e && etk) { etk = null; kisiler = []; }
    m.etkinlik = etk;
    m.kapali = !!(etk && s.sn > etk.kapaliBas && s.sn < etk.kapaliSon);
    G.bariyer.visible = m.kapali;
    const [lx, lz] = yerel(p.x, p.z), ly = (p.y - b.taban) / b.o;
    const ic = b.icinde(p);
    const ezanda = !!(etk && s.sn >= etk.E && s.sn < etk.E + CK.ezanSure(etk.ad === 'cuma' ? 'ogle' : etk.ad));
    m.sessiz = ic || (ezanda && d < b.r + 40) || (m.kapali && d < b.r + 12);
    if (panelSende) panelGuncelle(etk, s.sn, d, ic, lz);
    if (!yakin) { cizici.gorunur(false); aktifler.length = 0; return; }
    cizici.gorunur(true);
    if (G.g.visible && s.sn - panoZ > 1) { panoZ = s.sn; panoCiz(); }
    // uzaktayken seyrek güncellenir
    if (!ic && d > b.r + 15 && (++uzakSay % 4)) return;
    liste.length = 0; aktifler.length = 0;
    const P = CK.P;
    for (const q of gorevliler) {
      const r = { x: q.x, z: q.z, ly: ALT, fx: q.f[0], fz: q.f[1], poz: P.AYAKTA };
      if (q.rol === 'kapi' && m.kapali && Math.hypot(lx, lz - ZG - 3) < 14) r.poz = Object.assign({}, P.AYAKTA, { uaR: 70, faR: 150, abR: 14, ywR: -10, hd: 0 });   // eliyle "bekleyin" der
      ekle(q, r, true);
    }
    for (const q of sira) if (m.kapali || q.ac) ekle(q, { x: q.x, z: q.z, ly: ALT, fx: q.f[0], fz: q.f[1], poz: Object.assign({}, P.AYAKTA, { hy: Math.sin(s.sn * 0.3 + q.z) * 20 }) }, true);
    if (etk) for (const q of kisiler) ekle(q, durum(q, etk, s.sn), false);
    else { const v = vakitler(), dk = s.sn / 60, gece = dk < v.imsak - 30 || dk > v.yatsi + 90; for (const q of tekler) if (!gece || q.rol === 'okuyan') ekle(q, tekDurum(q, s.sn), false); }
    cizici.ciz(liste);
  };

  /* ---------------- dron: saygı modu, mihrap önü, cemaate yaklaşmama, namazda kapıda bekleme ---------------- */
  m.saygi = (p) => !!(b && b.icinde(p));
  let _uyari = -1e9, _icUyari = -1e9, iceride = false;
  function it(p, hiz, nlx, nlz, pay) {   // yerel yönde (nlx, nlz) dünya ölçüsünde pay kadar it, içe doğru hızı sil
    const wx = nlx * b.c + nlz * b.s, wz = -nlx * b.s + nlz * b.c;
    p.x += wx * pay; p.z += wz * pay;
    const vn = hiz.x * wx + hiz.z * wz; if (vn < 0) { hiz.x -= vn * wx * 1.2; hiz.z -= vn * wz * 1.2; }
  }
  // harim kapısının önü (avlulu camilerde): namaz vaktinde içeri girilmez
  function harimBlok(p, hiz, lx, lz, ly, rL) {
    for (const k of C.harimKapi || []) {
      const u = (lx - k.x) * k.nx + (lz - k.z) * k.nz, v = (lx - k.x) * -k.nz + (lz - k.z) * k.nx;   // u: kapıdan dışarı doğru, v: kapı boyunca
      if (u > -0.6 && u < 4 + rL && Math.abs(v) < k.w / 2 + 1.5 && ly < k.h + 3) { it(p, hiz, k.nx, k.nz, Math.min((4 + rL - u) * b.o, 0.25)); return true; }
    }
    return false;
  }
  m.carp = function (p, hiz, rD, bildir, zaman) {
    if (!b) return;
    const d = Math.hypot(p.x - b.mx, p.z - b.mz); if (d > b.r + 8) { iceride = false; return; }
    const [lx, lz] = yerel(p.x, p.z), ly = (p.y - b.taban) / b.o, rL = rD / b.o;
    const ic = b.icinde(p);
    if (ic && !iceride && zaman - _icUyari > 20) { _icUyari = zaman; bildir(C.uzunAd + ' bir ibadet yeri. Saygı modu açık: dron yavaş ve sessiz uçar, cemaatin yakınına ve mihrabın önüne girilmez.', 4200); }
    iceride = ic;
    // 1) namaz vakti: güvenlik geçişi kapalı, dron dışarıda bekler
    const kapida = m.kapali && lz > C.kapiBlok[0] && lz < ZG + 3.4 && Math.abs(lx) < C.kapiBlok[1] && ly < 14;
    if (kapida) { const pay = (ZG + 3.4 + rL - lz) * b.o; it(p, hiz, 0, 1, Math.min(pay, 0.25)); }
    if (kapida || (m.kapali && !ic && harimBlok(p, hiz, lx, lz, ly, rL))) {
      if (zaman - _uyari > 6) {
        _uyari = zaman; const e = m.etkinlik, kalan = Math.max(1, Math.ceil((e.kapaliSon - CK.simdi().sn) / 60));
        bildir(`${CK.NAMAZ_AD[e.ad]} namazı vakti: cemaat namazda. ${kapida ? 'Güvenlik görevlisi kapıda bekletiyor' : 'Harimin kapısı ziyaretçilere kapalı'}; yaklaşık ${kalan} dakika sonra girebilirsin.`, 3800);
      }
    }
    if (!ic && lz < C.disZ) return;
    // 2) mihrabın önü ve imamın yeri her zaman kapalı
    { const cx = L.M[0] + L.n[0] * 2.4, cz = L.M[1] + L.n[1] * 2.4, dx = lx - cx, dz = lz - cz, r = Math.hypot(dx, dz) || 1e-6, R = 4.4 + rL;
      if (r < R && ly < 12) { it(p, hiz, dx / r, dz / r, (R - r) * b.o * 0.6); uyar(bildir, zaman, 'Mihrabın önüne girilmez: imamın ve cemaatin namaz kıldığı yer.'); } }
    // 3) insanlara yaklaşılmaz (namaz kılanlar, Kur'an okuyanlar, görevliler)
    let sx = 0, sz = 0, en = 0;
    for (const a of aktifler) {
      const dx = lx - a.x, dz = lz - a.z, r = Math.hypot(dx, dz) || 1e-6, R = 1.7 + rL;
      if (r > R || ly > a.ly + a.h + 2.2) continue;
      sx += dx / r * (R - r); sz += dz / r * (R - r); en = Math.max(en, R - r);
    }
    if (en > 0) { const l = Math.hypot(sx, sz) || 1; it(p, hiz, sx / l, sz / l, Math.min(l, en * 1.5) * b.o * 0.6); uyar(bildir, zaman, 'İnsanlara yaklaşma: dron namaz kılanların yakınından ve üstünden uçmaz.'); }
  };
  function uyar(bildir, zaman, m) { if (zaman - _uyari > 7) { _uyari = zaman; bildir(m, 2800); } }

  /* ---------------- ezan ve namaz bilgisi (yakındayken) ---------------- */
  function panelGuncelle(e, t, d, ic, lz) {
    let bas = '', s = '', a = '', anahtar = '';
    if (e && d < b.r + 60) {
      const ad = e.ad === 'cuma' ? 'ogle' : e.ad, ez = CK.ezanSure(ad), satir = CK.EZAN.filter((x) => !x[2] || x[2] === ad);
      if (t >= e.E && t < e.E + ez) { const i = Math.min(satir.length - 1, Math.floor((t - e.E) / CK.EZAN_SATIR)); bas = `${C.ad} · ${CK.NAMAZ_AD[e.ad]} ezanı okunuyor`; s = satir[i][0]; a = satir[i][1]; anahtar = 'e' + e.E; }
      else if (e.ad === 'cuma' && t > e.K - 15 * 60 && t < e.K - 20) { bas = C.ad + ' · Cuma hutbesi'; s = 'Hatip minberde, cemaat sessizce dinler'; a = 'Hutbe sırasında konuşulmaz, dron uçurulmaz'; anahtar = 'h' + e.K; }
      else if (t >= e.K && t < e.K + 28) { bas = C.ad + ' · Kamet getiriliyor'; s = 'Kad kâmeti\'s-salâh'; a = 'Namaz başlıyor: cemaat saf tutar'; anahtar = 'k' + e.K; }
      else if (t > e.kapaliBas && t < e.kapaliSon && (ic || d < b.r + 14)) {
        const kalan = Math.max(1, Math.ceil((e.kapaliSon - t) / 60));
        bas = `${C.ad} · ${CK.NAMAZ_AD[e.ad]} namazı`; s = t < e.farzBas ? 'Cemaat saf tutuyor' : t < e.farzSon ? 'Cemaatle namaz kılınıyor' : 'Tesbihat ve dua';
        a = ic ? 'Saygı modu: sessiz ol, cemaatin yakınına girme' : `Ziyaretçi girişi yaklaşık ${kalan} dakika sonra açılır`; anahtar = 'n' + e.K + (ic ? 'i' : 'd');
      }
    }
    if (!panel && bas) {
      panel = document.createElement('div'); panel.setAttribute('role', 'status'); panel.setAttribute('aria-live', 'polite');
      panel.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:40;max-width:min(560px,92vw);padding:10px 40px 12px 18px;border-radius:12px;background:rgba(10,24,36,.86);color:#f4ead2;font:500 15px/1.4 Onest,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);text-align:center;display:none';
      panel.innerHTML = '<div class="ib-b" style="font-weight:700;color:#e8c766;letter-spacing:.04em;font-size:13px;text-transform:uppercase"></div><div class="ib-s" style="font-size:19px;font-weight:700;margin-top:2px"></div><div class="ib-a" style="opacity:.85"></div><button aria-label="Kapat" style="position:absolute;right:8px;top:6px;background:none;border:0;color:#f4ead2;font-size:20px;cursor:pointer">×</button>';
      panel.querySelector('button').onclick = () => { panelKapali = panel.dataset.k || 'x'; panel.style.display = 'none'; };
      document.body.appendChild(panel);
    }
    if (!panel) return;
    if (bas && panelKapali !== anahtar) {
      panel.dataset.k = anahtar; panel.style.display = 'block';
      panel.querySelector('.ib-b').textContent = bas; panel.querySelector('.ib-s').textContent = s; panel.querySelector('.ib-a').textContent = a;
    } else panel.style.display = 'none';
  }

  /* ---------------- kurulum ---------------- */
  m.kur = function (IC) {
    b = IC.BINALAR.find((q) => q.id === id); T = IC.TARIF && IC.TARIF[id];
    if (!b || !T) { b = null; return false; }
    yerlesim(); yapilarKur(); sabitKisiler();
    cizici = CK.figurCizici(sahne, C.maks); cizici.gorunur(false);
    // şehir kalabalığı bu caminin kapılarına kendi görevlisini koymasın: güvenlik noktası burada
    for (const k of I.CAMI_KAPI || []) if (k.id === id && C.ozelKapi.includes(k.tur)) k.ozel = true;
    m.L = L; m.b = b;
    m._test = { durum, etkinlikBul, vakitler, yerel, dunya, aktifler, liste, G, kisiler: () => kisiler };
    return true;
  };
  return m;
  }

  /* ---------------- bütün camiler ---------------- */
  const camiler = [];
  A.kapali = false; A.sessiz = false; A.etkinlik = null;
  A.adim = function (dt, p) {
    if (!camiler.length) return;
    let en = null; for (const m of camiler) if (!en || m.d < en.d) en = m;   // panel en yakın caminin
    let ss = false;
    for (const m of camiler) { m.adim(dt, p, m === en); ss = ss || m.sessiz; }
    for (const m of camiler) if (m.d < en.d) en = m;
    A.sessiz = ss; A.kapali = en.kapali; A.etkinlik = en.etkinlik;
  };
  A.saygi = (p) => camiler.some((m) => m.saygi(p));
  A.carp = function (p, hiz, rD, bildir, zaman) { for (const m of camiler) m.carp(p, hiz, rD, bildir, zaman); };
  A.kur = function (I_, sahne_, KUTULAR) {
    I = I_; sahne = sahne_; CK = window.CEMAAT_CEKIRDEK; const IC = window.IST_IC;
    if (!CK || !IC || !IC.yardim || !window.THREE) return;
    Yd = IC.yardim;
    for (const id in CAMILER) { const m = Cami(id, CAMILER[id]); if (m.kur(IC)) camiler.push(m); }
    A.camiler = camiler;
    const ay = camiler.find((m) => m.id === 'ayasofya');
    if (ay) { A.L = ay.L; A.b = ay.b; A._test = ay._test; }
  };
  A.cami = (id) => camiler.find((m) => m.id === id);
  window.IST_IBADET = A;
})();
