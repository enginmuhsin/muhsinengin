/* Maket İstanbul — HALİÇ KÖPRÜLERİ (16 Ara 2026, sahibin Haliç denetimi isteği)
   Kullanıcı: "Haliç'te Yeni Cami'nin önünde tamamlanmamış bir köprü var; Beyazıt doğrultusunda Haliç'e düşmüş bir köprü
   ayağı var; bazı arabalar suyun içinden karşıya geçiyor. Köprüleri mükemmel bir şekilde halletmeni, detaylandırmanı ve
   hizmete açmanı istiyorum."
   Bulgular: eski Atatürk Köprüsü 280 m batıya kaymıştı, kuzey ucu suyun ortasında bitiyordu; Metro Köprüsü 300 m doğudaydı,
   iki ucu da karaya inmeden havada kalıyordu; Galata Köprüsü tramvay hattından 10° sapıktı, tramvay suyun üstünden gidiyordu.
   Bu dosya üç köprüyü gerçek yerlerinde, iki kıyıya bağlanmış olarak kurar:
   - Galata Köprüsü (1994): Eminönü–Karaköy. Ortada T1 tramvayı, iki yanda ikişer şerit, kaldırımlarda olta balıkçıları,
     alt katta lokantalar, ortadaki açılır açıklıkta dört küçük kule. Eksen: T1 hattının köprü üstündeki gerçek çizgisi.
   - Atatürk Köprüsü (1940): Unkapanı–Azapkapı. Alçak, dubalar üstünde, ortasında dönen açıklık; iki yönde ikişer şerit.
     Eksen: OpenStreetMap'te köprüye çıkan tek yönlü iki caddenin uçları (© OpenStreetMap katkıcıları, ODbL 1.0).
   - Haliç Metro Köprüsü (2014): M2 hattı. Eğik askılı, iki tek direk, kablolar ortada tek düzlemde; Haliç istasyonu
     köprünün üstünde; iki yanda viyadükle tünel ağzına iner. Üstünden M2 trenleri geçer, istasyonda durur.
     Merkez: Wikipedia (41.0227, 28.9662); ana açıklık 180 m, direkler sudan ≈65 m, köprü toplam 936 m.
   Ölçek: yatayda gerçek (1 birim = 10 m), yükseklik haritanın geri kalanı gibi 1,5 kat abartılı.
   Bağlantılar: istanbul-yapilar.js → IST_HALIC.kur(I, sahne, KUTULAR); istanbul.js adım → IST_HALIC.adim(dt);
   tramvay köprü üstünde I.kopruYuzey'den yükseklik alır; balıkçılar I.GALATA'dan yer alır (istanbul-insan.js). */
(function () {
  'use strict';
  const H = {};
  let I = null;
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  /* ---------------- malzemeler ---------------- */
  let M = null;
  function malz() {
    if (M) return M;
    const S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
    M = {
      beton: S('#cbc8bf'), betonKoyu: S('#99968e'), asfalt: S('#4a4d52', { roughness: 0.95 }), kaldirim: S('#b9b3a7'),
      korkuluk: S('#4d6763', { metalness: 0.3, roughness: 0.5 }), celik: S('#6d787e', { metalness: 0.4, roughness: 0.5 }),
      krem: S('#ddd3bd'), cati: S('#69727a'), tente: S('#a8352b'), beyaz: S('#eef0f2', { roughness: 0.45 }), kablo: S('#dfe3e6', { roughness: 0.35 }),
      lamba: S('#fff1c9', { emissive: '#ffd98a', emissiveIntensity: 0.9 }), lokanta: S('#e6b468', { emissive: '#9a5a22', emissiveIntensity: 0.4, roughness: 0.4 }),
      ray: S('#5b5f63', { metalness: 0.6, roughness: 0.4 }), koyu: S('#16191c', { roughness: 1 }), cizgi: S('#e8e4da'), sari: S('#d9b23a'),
      pencere: S('#2c3440', { roughness: 0.3 }), kirmizi: S('#c4262e', { roughness: 0.5 }), duba: S('#56606a', { metalness: 0.3, roughness: 0.6 }),
      camEkran: new THREE.MeshStandardMaterial({ color: '#bcd7e6', transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide }),
    };
    return M;
  }

  /* ---------------- eksen ve yardımcılar ---------------- */
  // yerel çerçeve: t köprü boyunca, n sağa (gidiş yönünün sağı), y yukarı
  function Eksen(A, B) {
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    return {
      A, L, ux, uz, nx: -uz, nz: ux, aci: Math.atan2(-uz, ux),
      at: (t, n) => [A[0] + ux * t - uz * n, A[1] + uz * t + ux * n],
      yerel: (x, z) => { const ex = x - A[0], ez = z - A[1]; return [ex * ux + ez * uz, -ex * uz + ez * ux]; },
    };
  }
  function kutuE(g, E, m, t0, t1, n0, n1, y0, y1) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(t1 - t0, Math.max(0.01, y1 - y0), n1 - n0), m);
    const [x, z] = E.at((t0 + t1) / 2, (n0 + n1) / 2); k.position.set(x, (y0 + y1) / 2, z); k.rotation.y = E.aci; g.add(k); return k;
  }
  function silE(g, E, m, t, n, r, y0, y1, seg) {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(0.01, y1 - y0), seg || 8), m);
    const [x, z] = E.at(t, n); k.position.set(x, (y0 + y1) / 2, z); g.add(k); return k;
  }
  // iki nokta arasında ince silindir (çizgi yazılımla çizilen ekranda kaybolabiliyor)
  function kablo(g, m, a, b, r) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 4), m);
    k.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(k); return k;
  }
  // eğimli tabla: t boyunca örneklenen, üstü ust(t), altı alt(t) olan kapalı prizma
  function prizma(g, E, m, ts, ust, alt, n0, n1) {
    const pos = [], P = (t, n, y) => { const [x, z] = E.at(t, n); return [x, y, z]; };
    const dort = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i + 1 < ts.length; i++) {
      const t0 = ts[i], t1 = ts[i + 1], u0 = ust(t0), u1 = ust(t1), a0 = alt(t0), a1 = alt(t1);
      dort(P(t0, n0, u0), P(t0, n1, u0), P(t1, n1, u1), P(t1, n0, u1));
      dort(P(t0, n0, a0), P(t1, n0, a1), P(t1, n1, a1), P(t0, n1, a0));
      dort(P(t0, n1, a0), P(t1, n1, a1), P(t1, n1, u1), P(t0, n1, u0));
      dort(P(t0, n0, a0), P(t0, n0, u0), P(t1, n0, u1), P(t1, n0, a1));
    }
    const a = ts[0], b = ts[ts.length - 1];
    dort(P(a, n0, alt(a)), P(a, n1, alt(a)), P(a, n1, ust(a)), P(a, n0, ust(a)));
    dort(P(b, n0, alt(b)), P(b, n0, ust(b)), P(b, n1, ust(b)), P(b, n1, alt(b)));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, m); g.add(mesh); return mesh;
  }
  const adimlar = (t0, t1, d) => { const r = []; const n = Math.max(1, Math.ceil((t1 - t0) / d)); for (let i = 0; i <= n; i++) r.push(t0 + (t1 - t0) * i / n); return r; };
  // trafik şeridi: köprü ekseni boyunca, n kaymasıyla; ileri = A'dan B'ye
  function serit(E, yf, n, t0, t1, ileri) {
    const pts = adimlar(t0, t1, 2).map((t) => { const [x, z] = E.at(t, n); return [x, yf(t) + 0.02, z]; });
    return ileri ? pts : pts.reverse();
  }
  // çarpışma: t boyunca kısa kutular (tablaya inilebilir); yapi etiketi altında OSM binası dikilmesin
  function tablaKutu(KUTULAR, E, yf, t0, t1, n0, n1, kalin, yapi, ad) {
    for (const t of adimlar(t0, t1, 2.5).slice(0, -1)) {
      const t2 = Math.min(t1, t + 2.5), tm = (t + t2) / 2, ust = Math.max(yf(t), yf(t2)) + 0.02, [x, z] = E.at(tm, (n0 + n1) / 2);
      const bas = KUTULAR.length;
      I.donukKutu(KUTULAR, x, z, t2 - t, n1 - n0, E.aci, ust - kalin, ust, ad || 'kopru');
      for (let j = bas; j < KUTULAR.length; j++) KUTULAR[j].yapi = yapi;
    }
  }
  function sabitKutu(KUTULAR, E, t0, t1, n0, n1, y0, y1, yapi, ad) {
    const [x, z] = E.at((t0 + t1) / 2, (n0 + n1) / 2), bas = KUTULAR.length;
    I.donukKutu(KUTULAR, x, z, t1 - t0, n1 - n0, E.aci, y0, y1, ad || yapi);
    for (let j = bas; j < KUTULAR.length; j++) KUTULAR[j].yapi = yapi;
  }
  function lambaDirek(g, E, yf, t, n, h, kol) {
    const y = yf(t);
    silE(g, E, M.korkuluk, t, n, 0.035, y, y + h, 6);
    kutuE(g, E, M.korkuluk, t - 0.03, t + 0.03, Math.min(n, n - kol), Math.max(n, n - kol), y + h - 0.03, y + h + 0.01);
    kutuE(g, E, M.lamba, t - 0.08, t + 0.08, n - kol - 0.07, n - kol + 0.07, y + h - 0.1, y + h - 0.02);
  }
  function korkulukHat(g, E, yf, t0, t1, n, h) {
    const ts = adimlar(t0, t1, 1);
    prizma(g, E, M.korkuluk, ts, (t) => yf(t) + h, (t) => yf(t) + h - 0.04, n - 0.025, n + 0.025);
    prizma(g, E, M.korkuluk, ts, (t) => yf(t) + h * 0.45, (t) => yf(t) + h * 0.45 - 0.025, n - 0.02, n + 0.02);
    for (const t of adimlar(t0, t1, 1.2)) { const y = yf(t); kutuE(g, E, M.korkuluk, t - 0.025, t + 0.025, n - 0.025, n + 0.025, y, y + h); }
  }
  const SERITLER = [];
  function seritEkle(pts, yog) { const y = { pts, yog, kopru: true, halic: true }; I.YOLLAR.push(y); SERITLER.push(y); }

  /* ======================= GALATA KÖPRÜSÜ ======================= */
  const G = { GY: 1.4 };
  function galataYuk(t) {
    if (t <= -1.5) return 0.84;
    if (t < 5) return 0.84 + (G.GY - 0.84) * smooth((t + 1.5) / 6.5);
    if (t <= 39.5) return G.GY;
    if (t < 46.8) return G.GY + (0.42 - G.GY) * smooth((t - 39.5) / 7.3);
    return 0.42;
  }
  function galata(sahne, KUTULAR) {
    const E = Eksen([-101.8, -27.5], [-80.0, -67.4]);   // Eminönü → Karaköy (T1 hattı)
    G.E = E; const yf = galataYuk, T0 = -2, T1 = 47.5, Y = 0.35;
    const g = new THREE.Group(), ts = adimlar(T0, T1, 0.75);
    // gövde ve yüzey: tabla, asfalt (iki yön), kaldırımlar, tramvay ile yol arasında bordür
    prizma(g, E, M.beton, ts, (t) => yf(t) - 0.005, (t) => yf(t) - Y, -3.05, 3.05);
    for (const s of [-1, 1]) {
      prizma(g, E, M.asfalt, ts, (t) => yf(t) + 0.012, (t) => yf(t) - 0.02, s > 0 ? 0.8 : -2.05, s > 0 ? 2.05 : -0.8);
      prizma(g, E, M.kaldirim, ts, (t) => yf(t) + 0.05, (t) => yf(t) - 0.02, s > 0 ? 2.05 : -3.0, s > 0 ? 3.0 : -2.05);
      prizma(g, E, M.kaldirim, ts, (t) => yf(t) + 0.06, (t) => yf(t) - 0.02, s > 0 ? 0.74 : -0.8, s > 0 ? 0.8 : -0.74);
      // şerit ayırıcı kesik çizgi
      for (const t of adimlar(T0 + 1, T1 - 1, 1.6)) { const y = yf(t); kutuE(g, E, M.cizgi, t, t + 0.7, s * 1.42 - 0.02, s * 1.42 + 0.02, y + 0.012, y + 0.02); }
      korkulukHat(g, E, yf, T0 + 0.5, T1 - 0.5, s * 3.0, 0.22);
      // fener direkleri: kaldırımın yol tarafında, karşılıklı
      for (const t of adimlar(1, 44, 3.6)) lambaDirek(g, E, yf, t, s * 2.12, 0.95, s * 0.35);
    }
    // açılır açıklık (ortada, gemilerin geçtiği yer): iki yanında kule, tablada derz
    const A0 = 19.6, A1 = 26.4;
    for (const t of [A0, A1]) {
      kutuE(g, E, M.koyu, t - 0.04, t + 0.04, -3.0, 3.0, G.GY + 0.005, G.GY + 0.02);
      for (const s of [-1, 1]) {
        const n = s * 3.35, tk = t + (t === A0 ? -0.55 : 0.55);
        kutuE(g, E, M.krem, tk - 0.5, tk + 0.5, n - 0.5, n + 0.5, 0.15, G.GY + 1.25);
        kutuE(g, E, M.pencere, tk - 0.51, tk + 0.51, n - 0.3, n + 0.3, G.GY + 0.55, G.GY + 0.95);
        kutuE(g, E, M.pencere, tk - 0.3, tk + 0.3, n - 0.51, n + 0.51, G.GY + 0.55, G.GY + 0.95);
        const [x, z] = E.at(tk, n), c = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.6, 4), M.cati); c.position.set(x, G.GY + 1.55, z); c.rotation.y = E.aci + Math.PI / 4; g.add(c);
        sabitKutu(KUTULAR, E, tk - 0.5, tk + 0.5, n - 0.5, n + 0.5, 0.15, G.GY + 1.6, 'galataKopru');
      }
      // açıklık ayağı: kalın, suya oturan
      kutuE(g, E, M.betonKoyu, t - 1.1, t + 1.1, -3.6, 3.6, -0.6, G.GY - Y);
    }
    // alt kat: iki yanda lokantalar (cam cephe, tente), önlerinde dar gezinti yolu
    for (const s of [-1, 1]) for (const [a, b] of [[5.5, A0 - 1.2], [A1 + 1.2, 39.5]]) {
      const n0 = s > 0 ? 1.25 : -2.85, n1 = s > 0 ? 2.85 : -1.25, yu = G.GY - Y;
      kutuE(g, E, M.krem, a, b, n0, n1, 0.28, yu);
      kutuE(g, E, M.lokanta, a + 0.2, b - 0.2, s > 0 ? n1 : n0 - 0.02, s > 0 ? n1 + 0.02 : n0, 0.42, yu - 0.12);
      for (const t of adimlar(a + 0.6, b - 0.6, 1.4)) kutuE(g, E, M.krem, t - 0.05, t + 0.05, s > 0 ? n1 : n0 - 0.03, s > 0 ? n1 + 0.03 : n0, 0.42, yu - 0.12);
      kutuE(g, E, M.tente, a, b, s > 0 ? n1 : n0 - 0.45, s > 0 ? n1 + 0.45 : n0, yu - 0.1, yu - 0.04);
      kutuE(g, E, M.kaldirim, a, b, s > 0 ? n1 : n0 - 0.55, s > 0 ? n1 + 0.55 : n0, 0.16, 0.28);
      sabitKutu(KUTULAR, E, a, b, n0, n1, 0.15, yu, 'galataKopru');
    }
    // ayaklar (dubalı köprü: suya oturan kalın ayaklar)
    for (const t of adimlar(2, 43.5, 5.2)) if (Math.abs(t - (A0 + A1) / 2) > 5) kutuE(g, E, M.betonKoyu, t - 0.45, t + 0.45, -2.6, 2.6, -0.6, 0.28);
    sahne.add(I.birlestir(g, true));
    tablaKutu(KUTULAR, E, yf, T0, T1, -3.05, 3.05, 0.4, 'galataKopru');
    // trafik: Eminönü'den Karaköy'e sağdan iki şerit, dönüşte iki şerit (OSM caddelerinin uçlarına değer)
    for (const n of [1.15, 1.7]) seritEkle(serit(E, yf, n, -0.8, 46.3, true), 1.0);
    for (const n of [-1.15, -1.7]) seritEkle(serit(E, yf, n, -0.8, 46.3, false), 1.0);
    I.GALATA = { A: E.at(0, 0), B: E.at(E.L, 0), E, yuk: yf, kaldirim: 2.45, balikci: 2.82, duz: [5.5, 39] };
  }

  /* ======================= ATATÜRK KÖPRÜSÜ ======================= */
  const AT = {};
  function ataturkYuk(t) { const L = AT.E.L, x = 2 * t / L - 1; return t <= 0 || t >= L ? 0.44 : 0.44 + 0.5 * Math.pow(Math.max(0, 1 - x * x), 0.5); }
  function ataturk(sahne, KUTULAR) {
    const E = Eksen([-180.05, -79.85], [-136.75, -106.45]);   // Unkapanı → Azapkapı
    AT.E = E; const yf = ataturkYuk, L = E.L, T0 = -1, T1 = L + 1, Y = 0.3;
    const g = new THREE.Group(), ts = adimlar(T0, T1, 1);
    prizma(g, E, M.celik, ts, (t) => yf(t) - 0.005, (t) => yf(t) - Y, -1.5, 1.5);
    prizma(g, E, M.asfalt, ts, (t) => yf(t) + 0.012, (t) => yf(t) - 0.02, -1.15, 1.15);
    prizma(g, E, M.beton, ts, (t) => yf(t) + 0.06, (t) => yf(t) - 0.02, -0.05, 0.05);   // orta ayırıcı
    for (const s of [-1, 1]) {
      prizma(g, E, M.kaldirim, ts, (t) => yf(t) + 0.05, (t) => yf(t) - 0.02, s > 0 ? 1.15 : -1.48, s > 0 ? 1.48 : -1.15);
      for (const t of adimlar(T0 + 1, T1 - 1, 1.6)) { const y = yf(t); kutuE(g, E, M.cizgi, t, t + 0.7, s * 0.58 - 0.02, s * 0.58 + 0.02, y + 0.012, y + 0.02); }
      korkulukHat(g, E, yf, T0 + 0.3, T1 - 0.3, s * 1.48, 0.2);
      for (const t of adimlar(2 + (s > 0 ? 0 : 2.4), L - 2, 4.8)) lambaDirek(g, E, yf, t, s * 1.3, 0.85, s * 0.3);
    }
    // dubalar ve üstlerindeki ayaklar
    for (const t of adimlar(3, L - 3, 6.2)) {
      kutuE(g, E, M.duba, t - 1.4, t + 1.4, -1.9, 1.9, -0.35, 0.16);
      for (const n of [-1.1, 1.1]) kutuE(g, E, M.celik, t - 0.18, t + 0.18, n - 0.18, n + 0.18, 0.16, yf(t) - Y);
    }
    // ortada dönen açıklık: derzler ve kumanda kulübesi
    const tm = L / 2;
    for (const t of [tm - 4, tm + 4]) kutuE(g, E, M.koyu, t - 0.04, t + 0.04, -1.5, 1.5, yf(t) + 0.005, yf(t) + 0.02);
    kutuE(g, E, M.duba, tm - 1.6, tm + 1.6, -2.3, 2.3, -0.35, 0.18);
    kutuE(g, E, M.krem, tm - 0.45, tm + 0.45, 1.55, 2.25, 0.18, yf(tm) + 0.55);
    kutuE(g, E, M.pencere, tm - 0.46, tm + 0.46, 1.65, 2.15, yf(tm) + 0.15, yf(tm) + 0.4);
    kutuE(g, E, M.cati, tm - 0.55, tm + 0.55, 1.48, 2.32, yf(tm) + 0.55, yf(tm) + 0.62);
    sabitKutu(KUTULAR, E, tm - 0.45, tm + 0.45, 1.55, 2.25, 0.18, yf(tm) + 0.62, 'ataturkKopru');
    // köprü başları: kıyıya oturan taş ayak
    for (const t of [0, L]) kutuE(g, E, M.betonKoyu, t - 1.2, t + 1.2, -1.6, 1.6, -0.5, yf(t) - Y);
    sahne.add(I.birlestir(g, true));
    tablaKutu(KUTULAR, E, yf, T0, T1, -1.5, 1.5, 0.35, 'ataturkKopru');
    // trafik: OSM'deki tek yönlü iki caddenin uçlarına (Unkapanı ve Azapkapı)
    for (const n of [0.3, 0.85]) seritEkle(serit(E, yf, n, -0.3, L + 0.3, true), 1.0);
    for (const n of [-0.3, -0.85]) seritEkle(serit(E, yf, n, -0.3, L + 0.3, false), 1.0);
  }

  /* ======================= HALİÇ METRO KÖPRÜSÜ ======================= */
  const MT = { YD: 2.1, AGIZ_G: -58, AGIZ_K: 46, IST: 6.5, DIREK: 9, TREN: [] };
  function metro(sahne, KUTULAR) {
    const C = [-149.5, -76.6], u = [0.8521, -0.5234];   // Wikipedia merkezi; eksen Atatürk Köprüsü'ne koşut
    const E = Eksen([C[0], C[1]], [C[0] + u[0], C[1] + u[1]]);   // t = 0 istasyonun ortası
    MT.E = E; const YD = MT.YD, yf = () => YD, T0 = MT.AGIZ_G, T1 = MT.AGIZ_K, KAL = 0.45;
    const zem = (t) => { const [x, z] = E.at(t, 0); const g = I.zemin(x, z); return g.su ? 0 : g.y; };
    const g = new THREE.Group();
    // tabla: viyadükte 16 m, istasyonda platformlarla genişler
    prizma(g, E, M.beyaz, adimlar(T0, T1, 2), () => YD, (t) => Math.min(YD - KAL, Math.max(zem(t) - 0.3, YD - KAL)), -0.8, 0.8);
    kutuE(g, E, M.beyaz, -MT.IST, MT.IST, -1.8, -0.8, YD - KAL, YD);
    kutuE(g, E, M.beyaz, -MT.IST, MT.IST, 0.8, 1.8, YD - KAL, YD);
    // raylar (iki hat) ve ortada kablo bağlantı şeridi
    for (const h of [-0.45, 0.45]) for (const r of [-0.07, 0.07]) kutuE(g, E, M.ray, T0 - 4, T1 + 4, h + r - 0.012, h + r + 0.012, YD, YD + 0.035);
    kutuE(g, E, M.betonKoyu, T0, T1, -0.12, 0.12, YD, YD + 0.06);
    // korkuluk duvarı (viyadük kenarı)
    for (const s of [-1, 1]) for (const [a, b] of [[T0, -MT.IST], [MT.IST, T1]]) kutuE(g, E, M.beton, a, b, s * 0.8 - 0.04, s * 0.8 + 0.04, YD, YD + 0.14);
    // direkler: tek düzlemde, ortada; sudan ≈ 9,7 birim (65 m × 1,5)
    const DH = 9.75;
    for (const s of [-1, 1]) {
      const t = s * MT.DIREK;
      kutuE(g, E, M.beyaz, t - 0.3, t + 0.3, -0.2, 0.2, YD - KAL, YD + 3);           // direğin alt gövdesi
      kutuE(g, E, M.beyaz, t - 0.22, t + 0.22, -0.15, 0.15, YD + 3, DH);             // incelen üst gövde
      silE(g, E, M.beyaz, t, 0, 0.62, -0.6, YD - KAL, 16);                          // sudaki ayak
      kutuE(g, E, M.lamba, t - 0.06, t + 0.06, -0.06, 0.06, DH, DH + 0.12);   // uçak ikaz feneri
      sabitKutu(KUTULAR, E, t - 0.32, t + 0.32, -0.22, 0.22, YD, DH, 'halicMetro', 'kopruDirek');
      // harp kablolar: her yanda 9 kablo, direğin üst yarısından tablanın ortasına
      for (let i = 1; i <= 9; i++) for (const yon of [-1, 1]) {
        const ty = t + yon * (1.0 + i * 1.25); if (Math.abs(ty) < MT.IST + 0.3 && yon * s < 0) continue;   // istasyon çatısının içine kablo inmesin
        const [x0, z0] = E.at(t, 0), [x1, z1] = E.at(ty, 0);
        kablo(g, M.kablo, [x0, YD + 1.6 + i * 0.68, z0], [x1, YD + 0.06, z1], 0.028);
      }
    }
    // ayaklar: kıyıda, dönen açıklıkta (Unkapanı yanı) ve karada viyadük boyunca
    for (const t of [-23, 23]) kutuE(g, E, M.beyaz, t - 0.5, t + 0.5, -0.6, 0.6, -0.6, YD - KAL);
    silE(g, E, M.beyaz, -17, 0, 0.95, -0.6, YD - KAL, 16);   // dönen açıklığın ekseni
    for (const t of [-20.5, -13.5]) kutuE(g, E, M.koyu, t - 0.04, t + 0.04, -0.8, 0.8, YD - 0.005, YD + 0.01);
    // karadaki ayaklar: alttan geçen caddelerin (t ≈ −33,5 ve 36,5) üstüne basmayacak yerlerde
    for (const t of [-52, -46, -40, -28.5, 29, 41.5]) {
      const z0 = zem(t); if (YD - KAL - z0 < 0.25) continue;
      silE(g, E, M.beyaz, t, 0, 0.3, z0 - 0.3, YD - KAL, 10);
    }
    // Haliç istasyonu: peronlar, cam rüzgârlık, panjurlu çatı
    const IS = MT.IST;
    for (const s of [-1, 1]) {
      kutuE(g, E, M.kaldirim, -IS, IS, s > 0 ? 0.64 : -1.8, s > 0 ? 1.8 : -0.64, YD, YD + 0.12);
      kutuE(g, E, M.sari, -IS, IS, s > 0 ? 0.64 : -0.72, s > 0 ? 0.72 : -0.64, YD + 0.12, YD + 0.125);
      kutuE(g, E, M.camEkran, -IS, IS, s * 1.8 - 0.01, s * 1.8 + 0.01, YD + 0.12, YD + 0.75);
      for (const t of adimlar(-IS + 0.5, IS - 0.5, 2.4)) kutuE(g, E, M.beyaz, t - 0.06, t + 0.06, s * 1.6 - 0.06, s * 1.6 + 0.06, YD + 0.12, YD + 1.0);
    }
    kutuE(g, E, M.beyaz, -IS - 0.2, IS + 0.2, -1.9, 1.9, YD + 1.0, YD + 1.05);
    for (const t of adimlar(-IS, IS, 0.55)) kutuE(g, E, M.beyaz, t - 0.05, t + 0.05, -1.9, 1.9, YD + 1.05, YD + 1.25);
    sabitKutu(KUTULAR, E, -IS - 0.2, IS + 0.2, -1.9, 1.9, YD + 0.98, YD + 1.25, 'halicMetro', 'kopruCati');
    // tünel ağızları: iki uçta beton giriş yapısı
    for (const [t, yon] of [[T0, -1], [T1, 1]]) {
      const a = Math.min(t, t + yon * 5), b = Math.max(t, t + yon * 5), z0 = zem(t + yon * 2.5);
      kutuE(g, E, M.betonKoyu, a, b, -1.15, 1.15, z0 - 1.2, YD + 1.25);
      kutuE(g, E, M.koyu, t - 0.06, t + 0.06, -0.85, 0.85, YD, YD + 0.85);
      kutuE(g, E, M.beton, t - yon * 0.08 - 0.08, t - yon * 0.08 + 0.08, -1.25, 1.25, YD + 0.85, YD + 1.35);
      sabitKutu(KUTULAR, E, a, b, -1.15, 1.15, z0 - 1.2, YD + 1.25, 'halicMetro', 'tunelAgzi');
    }
    sahne.add(I.birlestir(g, true));
    tablaKutu(KUTULAR, E, yf, T0, T1, -0.8, 0.8, 0.45, 'halicMetro');
    tablaKutu(KUTULAR, E, yf, -IS, IS, -1.8, 1.8, 0.45, 'halicMetro');
    // viyadüğün ve tünel ağızlarının altında bina dikilmesin: taban, tablanın izdüşümüne (iki yanda 0,4 pay) değiyorsa (istanbul-osm.js binaYok)
    const onceki = I.binaEngel;
    I.binaEngel = (p) => {
      if (onceki && onceki(p)) return true;
      let t0 = 1e9, t1 = -1e9, n0 = 1e9, n1 = -1e9;
      for (const q of p) { const [t, n] = E.yerel(q[0], q[1]); t0 = Math.min(t0, t); t1 = Math.max(t1, t); n0 = Math.min(n0, n); n1 = Math.max(n1, n); }
      if (t1 < T0 - 5 || t0 > T1 + 5) return false;
      const w = (t1 > -IS && t0 < IS) ? 2.2 : 1.3;
      return n1 > -w && n0 < w;
    };
    trenKur(sahne);
  }
  // M2 treni: dört vagon, beyaz gövde, kırmızı şerit, koyu cam bandı
  function trenKur(sahne) {
    const VL = 2.0, VW = 0.28, VH = 0.34, ARA = 0.06;
    const govde = new THREE.BoxGeometry(VL, VH, VW), cam = new THREE.BoxGeometry(VL * 0.96, VH * 0.32, VW + 0.01), serit_ = new THREE.BoxGeometry(VL * 0.98, VH * 0.1, VW + 0.012);
    const mB = new THREE.MeshStandardMaterial({ color: '#f1f2f3', roughness: 0.4, metalness: 0.2 });
    for (const [n, yon, faz] of [[0.45, 1, 0], [-0.45, -1, 0.5]]) {
      const tren = { n, yon, vagon: [], faz, s: 0, v: 0, bekle: 0, durdu: false, gizli: 0 };
      for (let k = 0; k < 4; k++) {
        const v = new THREE.Group();
        const b = new THREE.Mesh(govde, mB); b.position.y = VH / 2; v.add(b);
        const c = new THREE.Mesh(cam, M.pencere); c.position.y = VH * 0.62; v.add(c);
        const r = new THREE.Mesh(serit_, M.kirmizi); r.position.y = VH * 0.3; v.add(r);
        v.rotation.y = MT.E.aci; v.visible = false; sahne.add(v); tren.vagon.push(v);
      }
      tren.VL = VL + ARA; MT.TREN.push(tren);
      trenBasla(tren, faz);
    }
  }
  const T_BAS = () => MT.AGIZ_G - 6, T_SON = () => MT.AGIZ_K + 6, V = 2.6, IVME = 0.7;
  function trenBasla(tren, faz) {
    // yon +1: Unkapanı'dan Azapkapı'ya (s artar), yon −1: tersi; s tren ortasının yolculuk yönündeki konumu
    tren.s = (faz || 0) * (T_SON() - T_BAS()); tren.v = V; tren.bekle = 0; tren.durdu = tren.s > (0 - T_BAS()); tren.gizli = 0;
  }
  H.adim = function (dt) {
    if (!MT.TREN.length) return;
    dt = Math.min(dt, 0.1);
    const yolBoy = T_SON() - T_BAS(), istS = 0 - T_BAS();
    for (const tr of MT.TREN) {
      if (tr.gizli > 0) { tr.gizli -= dt; if (tr.gizli <= 0) { tr.s = 0; tr.v = V; tr.durdu = false; } }
      else if (tr.bekle > 0) { tr.bekle -= dt; if (tr.bekle <= 0) tr.durdu = true; }
      else {
        let hedef = V;
        if (!tr.durdu) { const d = istS - tr.s; hedef = Math.max(0.25, Math.min(V, Math.sqrt(2 * IVME * Math.max(0, d)))); if (d <= 0.03) { tr.s = istS; tr.v = 0; tr.bekle = 9; } }
        if (tr.bekle <= 0) { tr.v = tr.v < hedef ? Math.min(hedef, tr.v + IVME * dt) : hedef; tr.s += tr.v * dt; }
        if (tr.s > yolBoy) tr.gizli = 7;   // tünelde: bir süre sonra karşı uçtan yeniden
      }
      const tc = tr.yon > 0 ? T_BAS() + tr.s : T_SON() - tr.s;
      tr.vagon.forEach((v, k) => {
        const t = tc + tr.yon * (1.5 - k) * tr.VL, [x, z] = MT.E.at(t, tr.n);
        v.visible = tr.gizli <= 0 && t > MT.AGIZ_G + 0.9 && t < MT.AGIZ_K - 0.9;
        v.position.set(x, MT.YD + 0.04, z);
      });
    }
  };

  /* ======================= kurulum ======================= */
  H.kur = function (I_, sahne, KUTULAR) {
    I = I_; malz(); I.YOLLAR = I.YOLLAR || [];
    if (I.varMi('galataKoprusu')) galata(sahne, KUTULAR);
    if (I.varMi('ataturkKoprusu')) ataturk(sahne, KUTULAR);
    if (I.varMi('halicMetroKoprusu')) metro(sahne, KUTULAR);
    // tablası olan köprülerin üst yüzü (tramvay ve yayalar için): köprüde değilse null
    I.kopruYuzey = (x, z) => {
      if (G.E) { const [t, n] = G.E.yerel(x, z); if (Math.abs(n) < 3.05 && t > -1.5 && t < 47) return galataYuk(t); }
      if (AT.E) { const [t, n] = AT.E.yerel(x, z); if (Math.abs(n) < 1.5 && t > -1 && t < AT.E.L + 1) return ataturkYuk(t); }
      return null;
    };
  };
  H.SERITLER = SERITLER;
  H.MT = MT;
  window.IST_HALIC = H;
})();
