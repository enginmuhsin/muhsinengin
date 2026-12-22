/* Maket İstanbul — HAZERFEN (Aralık 2026, sahibin fikri)
   Galata Kulesi'nin seyir balkonuna konan oyuncuya "Hazerfen olmak ister misin?" sorulur.
   Evet derse dron bırakılır, Hezarfen Ahmed Çelebi gibi kanat takılır ve kuleden Üsküdar'a,
   Doğancılar'a süzülünür. Motor yok: yükseklik ve lodos rüzgârı ne verirse o.
   Kaynak: Evliya Çelebi, Seyahatname I (uçuşun tek kaydı; tarihçiler rivayet olarak anar).
   Ana betik bağlantıları: dongu → HAZERFEN.adim(dt) (dron fiziği yerine), kameraGuncelle → HAZERFEN.kamera(dt),
   IST bloğu → HAZERFEN.her(dt, p), tuş H ve oyun kolu A → HAZERFEN.dugmeA(). */
(function () {
  'use strict';
  const H = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;

  /* ---------------- yer ve rüzgâr ---------------- */
  let GX = -82.31, GZ = -108.73, BALKON = 9.55, DX = 247.11, DZ = -34.17, DY = 1.85, L = 337.8, ux = 0.975, uz = 0.221;
  function yerKur() {
    const ist = I(); if (!ist) return;
    const y = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER.galata;
    if (y && y.x != null) { GX = y.x; GZ = y.z; BALKON = y.taban + 48.2 * y.olcek; }
    const d = ist.P(41.01888, 29.01342); DX = d[0]; DZ = d[1]; DY = ist.zemin(DX, DZ).y;
    L = Math.hypot(DX - GX, DZ - GZ); ux = (DX - GX) / L; uz = (DZ - GZ) / L;
  }
  // lodos: güneybatıdan eser, kuzeydoğuya iter (harita: x doğu, -z kuzey)
  const RUZ = { x: 0.3 * Math.SQRT1_2, z: -0.3 * Math.SQRT1_2 };
  const KALDIR = 0.5, GENIS = 22;   // koridor ortasında yukarı akış (birim/sn) ve genişlik
  function koridor(x, z) {           // t: Galata→Doğancılar ilerleme (0–1), d: koridor çizgisine yan uzaklık
    const rx = x - GX, rz = z - GZ, t = (rx * ux + rz * uz) / L, d = -rx * uz + rz * ux;
    return { t, d };
  }
  function lodos(x, z) {
    const { t, d } = koridor(x, z);
    const rampa = Math.max(0, Math.min(1, (t + 0.02) / 0.06, (1.04 - t) / 0.08));
    return KALDIR * Math.exp(-(d / GENIS) * (d / GENIS)) * rampa;
  }

  /* ---------------- süzülme fiziği (motorsuz, enerji korunumlu basit model) ----------------
     Hız ile yükseklik takas edilir: burun inince hızlanır, kalkınca yavaşlar (kızakla yokuştan kaymak gibi).
     Her an bir miktar alçalma (sink) vardır; lodos koridoru bunu karşılar. Çok yavaşlarsan kanat tutunamaz (stall). */
  const V0 = 8, VS = 4.2, GK = 6, BATMA = 0.62;
  function batma(V) { const r = V / V0; return BATMA * (0.5 * r * r + 0.5 / (r * r)); }
  function fizik(s, g, dt) {   // s: {x,y,z,V,gam,psi,phi}; g: {pitch, roll, yaw}
    const stall = s.V < VS;
    let gt = g.pitch ? -0.34 * g.pitch : Math.max(-0.15, Math.min(0.1, 0.5 * (s.V - V0) / V0));   // kendi hâlinde hızı V0'a çeker
    if (stall) gt = Math.min(gt, -0.3);
    s.gam += (gt - s.gam) * Math.min(1, dt * 2.5);
    const bt = Math.max(-1, Math.min(1, g.roll + g.yaw * 0.7)) * 0.55;
    s.phi += (bt - s.phi) * Math.min(1, dt * 3);
    s.psi -= Math.tan(s.phi) * 5.5 / Math.max(3, s.V) * dt;
    s.V += (-GK * Math.sin(s.gam) - (s.V > V0 ? 0.35 * (s.V - V0) : 0)) * dt;
    s.V = Math.max(2.5, s.V);
    const egim = 1 / Math.cos(s.phi);
    const vy = s.V * Math.sin(s.gam) - batma(s.V) * egim - (stall ? (VS - s.V) * 1.4 : 0) + lodos(s.x, s.z);
    const yat = s.V * Math.cos(s.gam);
    s.x += (-Math.sin(s.psi) * yat + RUZ.x) * dt;
    s.z += (-Math.cos(s.psi) * yat + RUZ.z) * dt;
    s.y += vy * dt; s.vy = vy;
    return s;
  }
  H._fizik = fizik; H._lodos = lodos;

  /* ---------------- çarpma / iniş ---------------- */
  function zeminH(x, z, y) {
    if (typeof zeminY === 'function') return zeminY(x, z, y);
    return I().zemin(x, z).y;
  }
  function duvar(x, z, y) {   // bir yapının yan yüzüne çarptı mı (zeminY yalnız ayağın altını görür)
    if (typeof KUTULAR === 'undefined') return null;
    for (const k of KUTULAR) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y > k.y0 && y < k.ust - 0.15) return k;
    return null;
  }

  /* ---------------- görünüş: Hezarfen, kanatlar, lodos şeritleri, Doğancılar işareti ---------------- */
  let adam = null, kanatlar = [], serit = null, hedef = null, martilar = [];
  function malz(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, metalness: 0.05 }, o || {})); }
  function adamYap() {
    const g = new THREE.Group();   // yüzüstü uçan adam; burun -z
    const govde = new THREE.Group(); g.add(govde);
    const kaftan = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.24, 10), malz('#8e2f2a'));
    kaftan.rotation.x = PI / 2; govde.add(kaftan);
    const kusak = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 16), malz('#d9a63c')); kusak.position.z = -0.01; govde.add(kusak);
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), malz('#d8a985')); bas.position.set(0, 0.012, -0.15); govde.add(bas);
    const sakal = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.035, 8), malz('#3b2a20')); sakal.position.set(0, -0.012, -0.175); sakal.rotation.x = -PI / 2 - 0.4; govde.add(sakal);
    const kavuk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.06, 12), malz('#f3efe4')); kavuk.position.set(0, 0.03, -0.185); kavuk.rotation.x = -PI / 2 + 0.35; govde.add(kavuk);
    const sarik = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), malz('#e9e2d0')); sarik.position.set(0, 0.022, -0.168); sarik.rotation.x = 0.35; govde.add(sarik);
    for (const sx of [-1, 1]) {   // bacaklar ve çizmeler
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.13, 6), malz('#2d3f5c')); b.rotation.x = PI / 2; b.position.set(sx * 0.022, -0.005, 0.17); govde.add(b);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.03), malz('#c9a24a')); c.position.set(sx * 0.022, -0.012, 0.24); govde.add(c);
    }
    // kanatlar: ahşap çıta iskelet + kartal tüyü gibi dizilmiş uzun tüyler (kol kanadın ön çıtasını tutar)
    const tuy1 = malz('#e7dcc6', { side: THREE.DoubleSide }), tuy2 = malz('#8a6a46', { side: THREE.DoubleSide }), cita = malz('#5a3d22');
    for (const sx of [-1, 1]) {
      const k = new THREE.Group(); k.position.set(sx * 0.045, 0.01, -0.06);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), cita); c.rotation.z = PI / 2; c.position.x = sx * 0.25; k.add(c);
      const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 6), malz('#8e2f2a')); kol.rotation.z = PI / 2; kol.position.set(sx * 0.05, 0, 0); k.add(kol);
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9, boy = 0.12 + 0.07 * Math.sin(u * PI) + (i > 6 ? 0.04 : 0);
        const t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, boy), i % 3 === 2 ? tuy2 : tuy1);
        t.rotation.x = -PI / 2; t.rotation.z = sx * (0.06 + u * 0.35);
        t.position.set(sx * (0.03 + u * 0.47), -0.002 * i, boy / 2 - 0.005); k.add(t);
      }
      g.add(k); kanatlar.push({ k, sx });
    }
    g.rotation.order = 'YXZ';
    g.scale.setScalar(1.15);
    return g;
  }
  function seritYap() {   // lodos koridorunu gösteren, rüzgârla akan altın ince şeritler (yatay dörtgenler)
    const N = 120, pos = new Float32Array(N * 12), idx = [], veri = [];
    for (let i = 0; i < N; i++) { veri.push({ t: Math.random(), d: (Math.random() - 0.5) * GENIS * 1.4, h: 2.5 + Math.random() * 8, v: 0.8 + Math.random() * 0.6 }); const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.userData.veri = veri; return m;
  }
  function seritAdim(dt) {
    if (!serit) return;
    const a = serit.geometry.attributes.position.array, v = serit.userData.veri, U = 2.6, W = 0.11;
    for (let i = 0; i < v.length; i++) {
      const s = v[i]; s.t += dt * 0.012 * s.v; if (s.t > 1.03) s.t -= 1.06;
      const x = GX + ux * s.t * L - uz * s.d, z = GZ + uz * s.t * L + ux * s.d, y = s.h + Math.sin(s.t * 40 + i) * 0.3, o = i * 12;
      const px = -uz * W, pz = ux * W;
      a[o] = x - px; a[o + 1] = y; a[o + 2] = z - pz; a[o + 3] = x + px; a[o + 4] = y; a[o + 5] = z + pz;
      a[o + 6] = x + ux * U - px; a[o + 7] = y + 0.02; a[o + 8] = z + uz * U - pz; a[o + 9] = x + ux * U + px; a[o + 10] = y + 0.02; a[o + 11] = z + uz * U + pz;
    }
    serit.geometry.attributes.position.needsUpdate = true;
  }
  function hedefYap() {   // Doğancılar: yerde halka, sancak, gökyüzüne uzanan ışık sütunu
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 8, 48), new THREE.MeshBasicMaterial({ color: '#f2c14e' })); h.rotation.x = PI / 2; h.position.y = 0.08; g.add(h);
    const ic = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40), new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.18, depthWrite: false })); ic.rotation.x = -PI / 2; ic.position.y = 0.05; g.add(ic);
    const isik = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); isik.position.y = 15; g.add(isik);
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), malz('#5a3d22')); direk.position.set(2.2, 1.5, 0); g.add(direk);
    const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ color: '#c0262d', side: THREE.DoubleSide })); bayrak.position.set(2.8, 2.6, 0); g.add(bayrak);
    g.userData = { isik, bayrak };
    return g;
  }
  function martiYap() {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#f4f4f0', side: THREE.DoubleSide });
    for (const sx of [-1, 1]) { const k = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.07), m); k.position.x = sx * 0.13; k.rotation.z = sx * 0.25; g.add(k); }
    g.userData = { t: Math.random() * 6, r: 3 + Math.random() * 4, h: 5 + Math.random() * 5, c: 0.15 + Math.random() * 0.75 };
    return g;
  }
  function gorselKur() {
    if (adam) return;
    const sh = typeof sahne !== 'undefined' ? sahne : null;
    if (!sh) return;
    adam = adamYap(); serit = seritYap(); hedef = hedefYap();
    hedef.position.set(DX, DY, DZ);
    for (let i = 0; i < 7; i++) { const m = martiYap(); martilar.push(m); sh.add(m); }
    sh.add(adam); sh.add(serit); sh.add(hedef);
    gorunur(false);
  }
  function gorunur(v) {
    if (!adam) return;
    adam.visible = v; serit.visible = v; hedef.visible = v; martilar.forEach((m) => { m.visible = v; });
  }

  /* ---------------- durum ---------------- */
  const s = { x: 0, y: 0, z: 0, V: 0, gam: 0, psi: 0, phi: 0, vy: 0 };
  let faz = null, sure = 0, kanatT = 0, ilkKare = true, enCok = 0;   // faz: 'ucus' | 'bitti'
  const kamP = new THREE.Vector3(), kamH = new THREE.Vector3();
  H.sor = false;

  function yakinMi(p) {   // dron Galata'nın seyir balkonunda (ya da hemen üstünde) yavaş mı?
    if (!p || typeof uc === 'undefined' || !uc || uc.dustu) return false;
    const r = Math.hypot(p.x - GX, p.z - GZ);
    return r < 3.2 && p.y > BALKON - 0.6 && p.y < BALKON + 4.5 && uc.hiz.length() < 3;
  }
  H.her = function (dt, p) {
    if (!adam && I() && I().P) { yerKur(); gorselKur(); }
    if (H.aktif) { H.sor = false; return; }
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('hzKart'); if (!kart) return;
    const sor = bos && yakinMi(p) && kart.hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());   // yıl kartı açıkken soru çıkmasın
    if (sor !== H.sor) { H.sor = sor; $('hzSor').hidden = !sor; }
  };
  H.kartAc = function () {
    if (H.aktif) return;
    $('hzSor').hidden = true; $('hzKart').hidden = false; H.sor = false;
  };
  H.kartKapat = function () { $('hzKart').hidden = true; };
  // zaman yolculuğu: bugünkü haritadan Hazerfen'in yaşadığı 1632 İstanbul'una geç (sayfa o yılın haritasıyla yeniden açılır)
  const DONEM = () => !!(window.IST_DONEM && IST_DONEM.yil);
  H.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(1632, 'hazerfen'); else H.baslat(); };
  // dronu Galata Kulesi balkonuna koy (zaman geçişinden sonra uçuş buradan başlar)
  H.balkonaKoy = function (msg) {
    if (typeof dronuKoy !== 'function') return;
    yerKur();
    dronuKoy(GX + ux * 1.55, BALKON + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, GZ + uz * 1.55, Math.atan2(-ux, -uz), msg || '');
  };
  H.baslat = function () {
    if (typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    if (window.LAGARI && LAGARI.aktif) return;
    yerKur(); gorselKur();
    $('hzKart').hidden = true; $('hzSonuc').hidden = true; $('hzSor').hidden = true; $('hzHud').hidden = false;
    // balkonun Doğancılar'a bakan kenarından atlar
    s.x = GX + ux * 2.9; s.z = GZ + uz * 2.9; s.y = BALKON + 0.25;
    s.V = 6.2; s.gam = -0.18; s.phi = 0; s.psi = Math.atan2(-ux, -uz); s.vy = 0;
    faz = 'ucus'; sure = 0; ilkKare = true; enCok = 0; H.aktif = true;
    gorunur(true);
    document.body.classList.add('hazerfen');
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0;
    if (typeof bildir === 'function') bildir('Kanatlar takıldı: lodosa bırak kendini!', 2200);
  };
  H.bitir = function (sessiz) {
    if (!H.aktif) return;
    H.aktif = false; faz = null;
    gorunur(false);
    $('hzHud').hidden = true; $('hzSonuc').hidden = true;
    document.body.classList.remove('hazerfen');
    if (sessiz || typeof dronuKoy !== 'function') return;
    // dron yine Galata balkonunda bekliyor
    const yaw = Math.atan2(-ux, -uz);
    dronuKoy(GX + ux * 1.55, BALKON + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, GZ + uz * 1.55, yaw, 'Dronuna döndün: Galata Kulesi balkonundasın.');
  };
  function dronuTasi() {   // görünmez dron Hazerfen'le gider: etiketler, ses ve şehir parçaları doğru yerde yüklenir
    uc.poz.set(s.x, s.y, s.z); if (uc._son) uc._son.copy(uc.poz); if (uc.onceki) uc.onceki.copy(uc.poz);
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0; uc.yaw = s.psi;
  }
  H.adim = function (dt) {
    if (faz === 'ucus') {
      const g = typeof girdi !== 'undefined' ? girdi : { pitch: 0, roll: 0, yaw: 0 };
      fizik(s, g, dt); sure += dt;
      const { t } = koridor(s.x, s.z); enCok = Math.max(enCok, t);
      // çarpma ve iniş (ilk 0,7 sn kulenin kendisi sayılmaz)
      if (sure > 0.7) {
        const yer = zeminH(s.x, s.z, s.y + 0.1), du = duvar(s.x, s.z, s.y);
        if (du) son('bina');
        else if (s.y <= yer + 0.02) { s.y = yer; son(yer <= 0.05 && I().zemin(s.x, s.z).su ? 'deniz' : 'kara'); }
        else if (s.y < -2) son('deniz');
      }
      if (Math.hypot(s.x - GX, s.z - GZ) > L * 1.6) son('kayip');
    }
    dronuTasi();
    gorselAdim(dt);
    if (faz === 'ucus') hudYaz();
  };

  function gorselAdim(dt) {
    if (!adam) return;
    kanatT += dt;
    adam.position.set(s.x, s.y, s.z);
    adam.rotation.set(-s.gam * 0.9 + (faz === 'ucus' ? 0 : -0.2), s.psi, -s.phi);
    const cirp = faz === 'ucus' && sure < 1.4 ? Math.sin(kanatT * 11) * 0.5 * (1.4 - sure) : 0;   // atlarken birkaç kanat çırpışı
    const esne = Math.sin(kanatT * 2.2) * 0.04 + Math.min(0.12, Math.max(-0.05, s.vy * -0.05));
    for (const { k, sx } of kanatlar) k.rotation.z = sx * (cirp + esne + 0.06);
    seritAdim(dt);
    if (hedef) { const yak = Math.min(1, Math.max(0, (Math.hypot(DX - s.x, DZ - s.z) - 8) / 30)); hedef.userData.isik.material.opacity = (0.12 + 0.06 * Math.sin(kanatT * 2.4)) * yak; hedef.userData.isik.visible = yak > 0.02; hedef.userData.bayrak.rotation.y = Math.sin(kanatT * 3) * 0.3; }
    for (const m of martilar) {   // martılar koridor boyunca dolanır
      const d = m.userData; d.t += dt * 0.6;
      const cx = GX + ux * d.c * L, cz = GZ + uz * d.c * L;
      m.position.set(cx + Math.cos(d.t) * d.r, d.h + Math.sin(d.t * 1.7) * 0.4, cz + Math.sin(d.t) * d.r);
      m.rotation.set(0, -d.t, 0.35);
      m.children.forEach((k, i) => { k.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(kanatT * 7 + d.t) * 0.35); });
    }
  }
  H.kamera = function (dt) {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const fx = -Math.sin(s.psi), fz2 = -Math.cos(s.psi);
    const hedefP = new THREE.Vector3(s.x - fx * 1.35, s.y + 0.42, s.z - fz2 * 1.35);
    const yer = zeminH(hedefP.x, hedefP.z, hedefP.y + 0.5); hedefP.y = Math.max(hedefP.y, yer + 0.35);
    const bak = new THREE.Vector3(s.x + fx * 5, s.y - 0.25 + Math.sin(s.gam) * 3, s.z + fz2 * 5);
    if (faz === 'bitti') { hedefP.set(s.x - fx * 3.2 + 1.6, s.y + 2.2, s.z - fz2 * 3.2); bak.set(s.x, s.y + 0.1, s.z); }
    const k = ilkKare ? 1 : 1 - Math.exp(-dt * 3.5), k2 = ilkKare ? 1 : 1 - Math.exp(-dt * 5);
    kamP.lerp(hedefP, k); kamH.lerp(bak, k2); ilkKare = false;
    kamera.position.copy(kamP); kamera.lookAt(kamH);
    kamera.fov = 66 + Math.min(10, Math.max(0, s.V - V0) * 1.5);
    kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  H.figurPoz = () => (H.aktif && adam ? adam.position : null);

  /* ---------------- gösterge ve sonuç ---------------- */
  function hudYaz() {
    const kalan = Math.max(0, Math.hypot(DX - s.x, DZ - s.z) * 10);
    const yer = zeminH(s.x, s.z, s.y + 0.1);
    $('hzKalan').textContent = kalan > 1000 ? (kalan / 1000).toFixed(2).replace('.', ',') + ' km' : Math.round(kalan) + ' m';
    $('hzYuk').textContent = Math.max(0, Math.round((s.y - yer) * 10)) + ' m';
    $('hzHiz').style.width = Math.max(4, Math.min(100, (s.V - 2.5) / 11 * 100)) + '%';
    $('hzHiz').classList.toggle('dikkat', s.V < VS + 0.6);
    const lo = lodos(s.x, s.z) / KALDIR;
    $('hzLodos').style.width = Math.round(lo * 100) + '%';
    const { d } = koridor(s.x, s.z);
    $('hzIpucu').textContent = s.V < VS ? 'Çok yavaşladın: burnu indir (↑), kanat tutunsun!' :
      lo < 0.35 ? (d < 0 ? 'Lodos koridorundan çıktın: biraz sağa dön (→).' : 'Lodos koridorundan çıktın: biraz sola dön (←).') :
      kalan < 260 && s.y - yer > 2.2 ? 'Doğancılar göründü: burnu indir, alçal.' : '';
  }
  const KAYNAK = 'Kaynak: Evliya Çelebi, Seyahatname, 1. cilt. Bu uçuşu anlatan tek kaynak budur; tarihçiler onu bir rivayet olarak anar.';
  function son(tur) {
    if (faz !== 'ucus') return;
    faz = 'bitti';
    $('hzHud').hidden = true;
    const kalan = Math.hypot(DX - s.x, DZ - s.z), km = (Math.max(0, enCok) * L / 100).toFixed(2).replace('.', ',');
    const asya = tur === 'kara' && koridor(s.x, s.z).t > 0.82;
    let bas, metin, ok = false;
    if (tur === 'kara' && kalan < 11) {
      ok = true; bas = 'Doğancılar\'a indin!';
      metin = `Tıpkı rivayetteki gibi Galata'dan Üsküdar'a ${km} km süzüldün (${Math.round(sure)} sn). Evliya Çelebi'ye göre IV. Murad bu uçuşu Sarayburnu'ndaki Sinan Paşa Köşkü'nden izledi, Hezarfen'e bir kese altın verdi. Sonra "Bu âdem pek havf edilecek bir âdemdir, her ne murad edinse elinden gelir, böyle kimselerin bekası câiz değil" (bu adamdan çok korkulur, ne isterse yapabilir, böylelerinin burada kalması doğru değil) diyerek onu Cezayir'e gönderdi.`;
    } else if (asya) {
      ok = true; bas = 'Üsküdar\'a ulaştın!';
      metin = `Boğaz'ı kanatla geçtin: ${km} km, ${Math.round(sure)} sn. Doğancılar Meydanı ${Math.round(kalan * 10)} m ötede kaldı. Bir dahakine sarı ışık sütununu hedefle, tam meydana in.`;
    } else if (tur === 'deniz') {
      bas = 'Boğaz\'a düştün!';
      metin = `${km} km süzüldün, Doğancılar'a ${Math.round(kalan * 10)} m vardı. Altın şeritli lodos koridorunun ortasında kal; burnu fazla kaldırırsan yavaşlar, hızla düşersin.`;
    } else if (tur === 'bina') {
      bas = 'Bir yapıya çarptın!';
      metin = `Kanatlar bir duvara takıldı. Kuleden atlarken burnu biraz indirip hız al, sonra binaların üstünden Boğaz'a süzül.`;
    } else if (tur === 'kayip') {
      bas = 'Rotadan çok uzaklaştın';
      metin = 'Lodos seni Üsküdar\'dan uzağa götürdü. Doğancılar\'daki sarı ışık sütununa doğru dümen kır.';
    } else {
      bas = 'Erken yere indin';
      metin = `Doğancılar'a ${Math.round(kalan * 10)} m kala yere değdin. Burnu düz tut, lodos koridorunda kal; yükseklik senin yakıtın.`;
    }
    $('hzSonBas').textContent = bas;
    $('hzSonMetin').textContent = metin;
    $('hzSonKaynak').textContent = ok ? KAYNAK : '';
    $('hzSonuc').classList.toggle('iyi', ok);
    if (ok && window.IHA) IHA.basari('zaman:hazerfen', 'Hazerfen uçuşu (1632)');   // İHA pilot belgesi
    $('hzSonuc').hidden = false;
    if (tur === 'deniz' && typeof bildir === 'function') bildir('Şap! Kanatlar ıslandı.', 1600);
  }
  H.sonuc = () => (faz === 'bitti' ? $('hzSonBas').textContent : null);

  H.dugmeA = function () {   // oyun kolu A / tuş H: soruyu aç → atla → tekrar uç
    if (H.aktif) { if (faz === 'bitti') { H.baslat(); return true; } return true; }
    if (!$('hzKart').hidden) { if (DONEM()) H.baslat(); else H.isinlan(); return true; }
    if (H.sor) { H.kartAc(); return true; }
    return false;
  };

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#hzSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(12,20,21,.88);color:#fff;border-left:4px solid #f2c14e;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#hzSor button,#hzKart button,#hzSonuc button{padding:9px 14px;background:#f2c14e;color:#1b1406;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#hzKart button.ikinci,#hzSonuc button.ikinci{background:#18292b;color:#fff;border:1px solid #2c4547}
#hzKart,#hzSonuc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0c1415;color:#fff;border-left:4px solid #f2c14e;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#hzKart h3,#hzSonuc h3{margin:0 0 6px;font-size:19px}
#hzKart p,#hzSonuc p{margin:0 0 9px}
#hzKart .hz-benz{color:#f2d58e}
#hzKart .hz-donem{color:#e9cf9a;border-left:2px solid #c9963f;padding-left:8px}
#hzKart [hidden],#hzSonuc button[hidden]{display:none}
#hzKart .hz-kaynak,#hzSonuc .hz-kaynak{font-size:12.5px;opacity:.7}
#hzKart ul{margin:0 0 10px;padding-left:18px}
.hz-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#hzHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));display:grid;grid-template-columns:auto auto auto auto;gap:4px 14px;align-items:center;background:rgba(12,20,21,.8);color:#fff;padding:8px 14px;z-index:12;font:600 14px/1.25 inherit;border-radius:3px;pointer-events:none}
#hzHud small{display:block;font-weight:400;opacity:.7;font-size:11.5px}
#hzHud .hz-cubuk{width:86px;height:6px;background:#2c4547;position:relative}
#hzHud .hz-cubuk i{position:absolute;left:0;top:0;bottom:0;background:#f2c14e;width:0}
#hzHud .hz-cubuk i.dikkat{background:#e0533f}
#hzIpucu{grid-column:1/-1;text-align:center;color:#f2d58e;font-size:13px;min-height:0}
#hzIpucu:empty{display:none}
#hzSor[hidden],#hzKart[hidden],#hzSonuc[hidden],#hzHud[hidden]{display:none}
body.hazerfen #gazG,body.hazerfen #kolSol,body.hazerfen #kolTasi,body.hazerfen #kasifKart,body.hazerfen #gorevP,body.hazerfen #fizikP,body.hazerfen #telem,body.hazerfen #ok,body.hazerfen #bOto,body.hazerfen #bKamera,body.hazerfen #bCik,body.hazerfen #gezCubuk,body.hazerfen #gezSec{display:none!important}
@media (max-width:700px){#hzHud{grid-template-columns:auto auto;font-size:13px}#hzKart,#hzSonuc{font-size:13.5px}}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="hzSor" hidden role="dialog" aria-label="Hazerfen olmak ister misin?"><span>Hazerfen olmak ister misin?</span><button type="button" id="hzSorEvet">Evet (H)</button></div>`);
    yap(`<div id="hzKart" hidden role="dialog" aria-labelledby="hzKartBas">
<h3 id="hzKartBas">Hezarfen Ahmed Çelebi</h3>
<p>Evliya Çelebi'nin anlattığına göre 1600'lerde, IV. Murad zamanında, Hezarfen Ahmed Çelebi önce Okmeydanı'nda kartal kanatlarıyla denemeler yaptı. Sonra lodos eserken Galata Kulesi'nden atladı, Boğaz'ı süzülerek geçti ve Üsküdar'da Doğancılar Meydanı'na indi.</p>
<p class="hz-benz">Motor yok: Hezarfen yükseklikten ve rüzgârdan aldığını harcar, tıpkı kızakla tepeden kayan bir çocuğun yokuşu harcaması gibi. Lodos da onu yukarı iten görünmez bir el gibidir.</p>
<ul>
<li><b>↑ / sağ çubuk ileri:</b> burnu indir, hızlan.</li>
<li><b>↓ / sağ çubuk geri:</b> burnu kaldır, yavaşla (çok yavaşlarsan düşersin).</li>
<li><b>← → / A D:</b> sola, sağa dön.</li>
<li>Altın şeritler lodos koridorunu gösterir; içinde kalırsan rüzgâr seni taşır. Lodos seni kuzeye de iter, karşıdan karşıya kürek çeker gibi biraz sağa tut.</li>
</ul>
<p class="hz-kaynak">${KAYNAK}</p>
<p class="hz-donem" id="hzDonemYazi">İstersen Hezarfen'in yaşadığı 1632 İstanbul'una ışınlanırsın: köprüsüz Boğaz, ahşap evler, kayıklar. Uçuştan sonra "Bugüne dön" ile geri gelirsin.</p>
<div class="hz-dugmeler"><button type="button" id="hzIsin">1632'ye ışınlan ve atla</button><button type="button" class="ikinci" id="hzAtla">Burada atla</button><button type="button" class="ikinci" id="hzVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="hzHud" hidden><div><small>Doğancılar'a</small><span id="hzKalan">–</span></div><div><small>Yükseklik</small><span id="hzYuk">–</span></div><div><small>Hız</small><div class="hz-cubuk"><i id="hzHiz"></i></div></div><div><small>Lodos</small><div class="hz-cubuk"><i id="hzLodos"></i></div></div><div id="hzIpucu"></div></div>`);
    yap(`<div id="hzSonuc" hidden role="dialog" aria-labelledby="hzSonBas"><h3 id="hzSonBas"></h3><p id="hzSonMetin"></p><p class="hz-kaynak" id="hzSonKaynak"></p><div class="hz-dugmeler"><button type="button" id="hzTekrar">Tekrar uç</button><button type="button" class="ikinci" id="hzDrona">Drona dön</button><button type="button" class="ikinci" id="hzBugun" hidden>Bugüne dön</button></div></div>`);
    $('hzSorEvet').addEventListener('click', () => H.kartAc());
    $('hzAtla').addEventListener('click', () => H.baslat());
    $('hzIsin').addEventListener('click', () => H.isinlan());
    $('hzBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'galata'); });
    if (DONEM()) {   // 1632'deyiz: ışınlanma yok, atlama ana düğme; sonuçta bugüne dönüş
      $('hzIsin').hidden = true; $('hzDonemYazi').hidden = true;
      $('hzAtla').classList.remove('ikinci'); $('hzAtla').textContent = 'Kanatları tak ve atla';
      $('hzBugun').hidden = false;
    }
    $('hzVazgec').addEventListener('click', () => H.kartKapat());
    $('hzTekrar').addEventListener('click', () => H.baslat());
    $('hzDrona').addEventListener('click', () => H.bitir());
    if (window.OYKU) { OYKU.sar($('hzKart'), () => H.kartKapat(), 460); OYKU.sar($('hzSonuc'), () => H.bitir(), 460); }   // telefonda kaydırılır, ✕ ile kapanır
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  H._durum = () => ({ s, faz, sure, GX, GZ, BALKON, DX, DZ, DY, L });
  window.HAZERFEN = H;
})();
