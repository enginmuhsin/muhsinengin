/* Maket İstanbul — YANGIN KULESİNDE NÖBET (Aralık 2026, sahibin "zaman yolculuğu" isteğinin beşinci olayı)
   Bugünkü haritada Beyazıt Kulesi'nin seyir balkonuna konan oyuncuya "Yangın kulesinde nöbet tutmak ister misin?" sorulur.
   Evet derse 1850'ye ışınlanır ve balkonda nöbetçi olur. Şehrin bir semtinden duman yükselir.
   Görev: 1) dronun burnunu dumana çevirip semti bulmak (pusula), 2) sepet katına çıkıp semtin işareti kadar sepet indirmek
   (gece fener yakmak), 3) Galata Kulesi'nin işareti tekrarladığını görmek. Sonra tulumbacılar yangını söndürür.
   Kaynaklar: TDV İslâm Ansiklopedisi, "Beyazıt Yangın Kulesi" (ahşap kuleler 1749'dan, taş kule 1828, Senekerim Balyan;
   85 m, nöbet katı 50 m; 1849'da üç taş kat; nöbet, işaret, sepet ve sancak katları);
   İBB İtfaiye Daire Başkanlığı, "Yangın Kuleleri" (Beyazıt: gündüz sepet indirilir, gece renkli fener yakılır, sepetlerin ya da
   fenerlerin sayısı ve rengi semti gösterir; 1923'e kadar 20 itfaiyeci; Galata 1717'den beri yangın gözetler: İstanbul yakası
   kırmızı, Beyoğlu sarı bayrak (gece beyaz fener), Anadolu yeşil; Anadolu yakasında İcadiye kulesi 7 top atışıyla duyururdu).
   Hangi sayının hangi semti gösterdiği kaynaklarda yazmaz: maketteki sayılar örnektir ve kartlarda böyle yazar.
   Ana betik bağlantıları: IST bloğu → YANGIN.her(dt, p), tuş H ve oyun kolu A → YANGIN.dugmeA(). */
(function () {
  'use strict';
  const Y = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1850;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() >= 1828 && DONEM() <= 1922;   // taş kule 1828; 1923'e kadar kulede itfaiyeciler nöbet tuttu
  const gece = () => typeof geceAcik !== 'undefined' && !!geceAcik;

  /* ---------------- semtler (enlem, boylam), yaka ve maketteki sepet sayısı (örnek) ---------------- */
  const SEMTLER = [
    { ad: 'Cibali', de: 'de', ll: [41.0262, 28.9585], yaka: 'ist', sepet: 1 },
    { ad: 'Fener', de: 'de', ll: [41.0298, 28.9508], yaka: 'ist', sepet: 2 },
    { ad: 'Aksaray', de: 'da', ll: [41.0112, 28.9505], yaka: 'ist', sepet: 3 },
    { ad: 'Kumkapı', de: 'da', ll: [41.0052, 28.9655], yaka: 'ist', sepet: 4 },
    { ad: 'Hocapaşa', de: 'da', ll: [41.0140, 28.9752], yaka: 'ist', sepet: 5 },
    { ad: 'Kasımpaşa', de: 'da', ll: [41.0345, 28.9665], yaka: 'beyoglu', sepet: 6 },
    { ad: 'Üsküdar', de: 'da', ll: [41.0255, 29.0175], yaka: 'anadolu', sepet: 7 },
  ];
  const YAKA = {
    ist: { ad: 'İstanbul yakası', gunduz: 'kırmızı bayrak', gece: 'kırmızı fener', renk: '#d4302a', geceRenk: '#ff4a3a' },
    beyoglu: { ad: 'Beyoğlu', gunduz: 'sarı bayrak', gece: 'beyaz fener', renk: '#e8c020', geceRenk: '#fffbe8' },
    anadolu: { ad: 'Anadolu yakası', gunduz: 'yeşil bayrak', gece: 'yeşil fener', renk: '#2f9a45', geceRenk: '#5cff7a' },
  };

  /* ---------------- yer ---------------- */
  let BX = 0, BZ = 0, BO = 0.25, BT = 0, BALKON = 0, GX = 0, GZ = 0, GT = 0, GO = 0.25, KN = [0, -1], KD = [1, 0], yerTamam = false;
  function yerKur() {
    if (yerTamam) return true;
    const ist = I(), YR = window.IST_YAPILAR && IST_YAPILAR.YER;
    if (!ist || !ist.P || !YR || !YR.beyazit || YR.beyazit.x == null) return false;
    const b = YR.beyazit; BX = b.x; BZ = b.z; BO = b.olcek || 0.25; BT = b.taban || 0; BALKON = BT + 52.8 * BO;
    const g = YR.galata; if (g && g.x != null) { GX = g.x; GZ = g.z; GT = g.taban || 0; GO = g.olcek || 0.25; }
    const a = ist.P(41.0118, 28.9638), n = ist.P(41.0218, 28.9638), e = ist.P(41.0118, 28.9738);
    const ln = Math.hypot(n[0] - a[0], n[1] - a[1]), le = Math.hypot(e[0] - a[0], e[1] - a[1]);
    KN = [(n[0] - a[0]) / ln, (n[1] - a[1]) / ln]; KD = [(e[0] - a[0]) / le, (e[1] - a[1]) / le];
    for (const s of SEMTLER) { const p = ist.P(...s.ll); s.x = p[0]; s.z = p[1]; }
    yerTamam = true; return true;
  }
  // pusula açısı (kuzeyden saat yönünde, derece) ve yön adı
  function aci(dx, dz) { let d = Math.atan2(dx * KD[0] + dz * KD[1], dx * KN[0] + dz * KN[1]) * 180 / PI; if (d < 0) d += 360; return d; }
  const YONLER = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
  const yonAdi = (d) => YONLER[Math.round(d / 45) % 8];
  function burunAci() { return typeof uc !== 'undefined' && uc ? aci(-Math.sin(uc.yaw), -Math.cos(uc.yaw)) : 0; }
  function farkAci(a, b) { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }

  /* ---------------- görünüş ---------------- */
  let kule = null, sepetler = [], kolUc = [], galataDirek = null, bayrak = null, fener = null, gIsik = null, duman = null, isaret = null, hedefIsik = null;
  const KOL_Y = 63, KOL_R = 9;   // sepet kollarının yerel yüksekliği ve ucunun yarıçapı (metre, kule ölçeğinde)
  function kuleEkleri() {   // Beyazıt Kulesi'nin sepet katına sekiz kol, her kolun ucunda bir sepet (ve gece feneri)
    const g = new THREE.Group(); g.position.set(BX, BT, BZ); g.scale.setScalar(BO);
    const ahsap = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.9 });
    const sepetM = new THREE.MeshStandardMaterial({ color: '#b98a45', roughness: 0.95 });
    const ipM = new THREE.LineBasicMaterial({ color: '#3a2a18' });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2, c = Math.cos(a), s = Math.sin(a);
      const kol = new THREE.Mesh(new THREE.BoxGeometry(KOL_R - 3.2, 0.6, 0.6), ahsap);
      kol.position.set(c * (KOL_R + 3.2) / 2, KOL_Y, s * (KOL_R + 3.2) / 2); kol.rotation.y = -a; g.add(kol);
      const ux = c * KOL_R, uz = s * KOL_R; kolUc.push([ux, uz]);
      // sepet: yerel ölçekte 5 m çapında (uzaktan görünsün diye abartılı); ipin ucunda iner
      const sp = new THREE.Group();
      const govde = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.8, 3.6, 12, 1, true), sepetM); govde.material.side = THREE.DoubleSide; sp.add(govde);
      const dip = new THREE.Mesh(new THREE.CircleGeometry(1.8, 12), sepetM); dip.rotation.x = PI / 2; dip.position.y = -1.8; sp.add(dip);
      for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(new THREE.TorusGeometry(1.9 + k * 0.3, 0.12, 4, 16), ahsap); h.rotation.x = PI / 2; h.position.y = -1.3 + k * 1.3; sp.add(h); }
      const lamba = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff4a3a' })); lamba.visible = false; sp.add(lamba);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.25, depthWrite: false })); halo.visible = false; sp.add(halo);
      sp.position.set(ux, KOL_Y - 2.4, uz); sp.visible = false; g.add(sp);
      const ip = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ux, KOL_Y, uz), new THREE.Vector3(ux, KOL_Y - 2.4, uz)]), ipM);
      ip.visible = false; g.add(ip);
      sepetler.push({ sp, ip, lamba, halo, govde, inis: 0, hedef: 0 });
    }
    return g;
  }
  function galataEkleri() {   // Galata Kulesi'nin külahının tepesine bayrak direği; bayrak (gündüz) ya da fener (gece)
    const g = new THREE.Group(); g.position.set(GX, GT, GZ); g.scale.setScalar(GO);
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 30, 6), new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 0.9 }));
    direk.position.set(0, 67 + 15, 0); g.add(direk);
    const ucgen = new THREE.BufferGeometry();
    ucgen.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -14, 0, 26, -7, 0], 3)); ucgen.computeVertexNormals();
    bayrak = new THREE.Mesh(ucgen, new THREE.MeshStandardMaterial({ color: '#d4302a', roughness: 0.8, side: THREE.DoubleSide, emissive: '#000000' }));
    bayrak.position.set(0.5, 67 + 29.5, 0); bayrak.visible = false; g.add(bayrak);
    fener = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff4a3a' }));
    fener.position.set(0, 67 + 32, 0); fener.visible = false; g.add(fener);
    gIsik = new THREE.Mesh(new THREE.CylinderGeometry(10, 18, 240, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd25e', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    gIsik.position.set(0, 67 + 140, 0); gIsik.visible = false; g.add(gIsik);
    galataDirek = g; return g;
  }
  function dumanYap() {   // yükselen duman bulutları ve dibinde alevler
    const g = new THREE.Group(), puf = [];
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#5a5550', transparent: true, opacity: 0.6, depthWrite: false }));
      m.userData.t = i / 22; m.userData.ox = (Math.random() - 0.5) * 2.4; m.userData.oz = (Math.random() - 0.5) * 2.4; g.add(m); puf.push(m);
    }
    const alevM = new THREE.MeshBasicMaterial({ color: '#ff7a1e', transparent: true, opacity: 0.9 });
    const alev = [];
    for (let i = 0; i < 6; i++) {
      const a = new THREE.Mesh(new THREE.ConeGeometry(1.0, 4, 7), alevM);
      const r = Math.random() * 2.4, t = Math.random() * PI * 2; a.position.set(Math.cos(t) * r, 2, Math.sin(t) * r); g.add(a); alev.push(a);
    }
    const parilti = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff8a30', transparent: true, opacity: 0.18, depthWrite: false }));
    parilti.position.y = 1.2; g.add(parilti);
    g.userData = { puf, alev, alevM, parilti, guc: 1 };
    return g;
  }
  function dumanAdim(dt) {
    if (!duman || !duman.visible) return;
    const u = duman.userData, t0 = performance.now() / 1000, gc = gece();
    for (const m of u.puf) {
      m.userData.t += dt / 9; if (m.userData.t > 1) m.userData.t -= 1;
      const t = m.userData.t, r = 1.4 + t * 7;
      m.position.set(m.userData.ox + t * 12, 2 + t * 46, m.userData.oz + t * 4);   // rüzgâr kuzeyden: duman güneydoğuya yatar
      m.scale.setScalar(r * (0.4 + 0.6 * u.guc));
      m.material.opacity = (t < 0.1 ? t * 6 : 0.6 * (1 - t)) * u.guc * (gc ? 0.55 : 1);
      m.material.color.set(gc ? '#9a8f86' : '#4e4944');
    }
    for (let i = 0; i < u.alev.length; i++) { const a = u.alev[i]; a.scale.set(1, (0.7 + 0.45 * Math.sin(t0 * 9 + i * 1.7)) * u.guc, 1); a.visible = u.guc > 0.05; }
    u.alevM.opacity = 0.9 * u.guc; u.parilti.material.opacity = (gc ? 0.45 : 0.18) * u.guc; u.parilti.scale.setScalar(gc ? 1.8 : 1);
  }
  function isaretYap() {   // bugünkü haritada: Beyazıt Kulesi balkonunda altın halka
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(7.4 * BO, 0.08, 8, 48), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; g.add(h);
    const isik = new THREE.Mesh(new THREE.CylinderGeometry(7.4 * BO, 7.4 * BO, 3, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    isik.position.y = 1.5; g.add(isik); g.userData.isik = isik;
    return g;
  }
  function gorselKur() {
    if (kule || isaret) return true;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !yerKur()) return false;
    if (BURADA()) {
      kule = kuleEkleri(); sh.add(kule);
      if (GX || GZ) sh.add(galataEkleri());
      duman = dumanYap(); duman.visible = false; sh.add(duman);
      hedefIsik = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.2 * BO * 4, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd25e', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
      hedefIsik.position.set(BX, BT + KOL_Y * BO, BZ); hedefIsik.scale.set(KOL_R * BO / 1.2 + 0.3, 1, KOL_R * BO / 1.2 + 0.3); hedefIsik.visible = false; sh.add(hedefIsik);
    } else {
      isaret = isaretYap(); isaret.position.set(BX, BALKON + 0.02, BZ); sh.add(isaret);
    }
    return true;
  }
  function sepetGoster(n, hemen) {   // n sepet indir (gece fener yak); 0: hepsini kaldır
    const gc = gece(), renk = semt ? YAKA[semt.yaka].geceRenk : '#ff4a3a';
    sepetler.forEach((s, i) => {
      s.hedef = i < n ? 1 : 0; if (hemen) s.inis = s.hedef;
      s.lamba.visible = s.halo.visible = gc && i < n; s.govde.visible = !gc;
      s.lamba.material.color.set(renk); s.halo.material.color.set(renk);
    });
  }
  function sepetAdim(dt) {
    for (let i = 0; i < sepetler.length; i++) {
      const s = sepetler[i], [ux, uz] = kolUc[i];
      s.inis += Math.sign(s.hedef - s.inis) * Math.min(Math.abs(s.hedef - s.inis), dt / 1.6);
      const boy = 2.4 + 7 * s.inis;   // ip boyu: sepet kolun altından aşağı iner
      s.sp.visible = s.ip.visible = s.inis > 0.01;
      s.sp.position.set(ux, KOL_Y - boy, uz);
      const a = s.ip.geometry.attributes.position; a.setXYZ(1, ux, KOL_Y - boy + 1.8, uz); a.needsUpdate = true;
    }
  }
  function galataGoster(v) {
    if (!galataDirek) return;
    const k = semt ? YAKA[semt.yaka] : YAKA.ist, gc = gece();
    bayrak.visible = v && !gc; fener.visible = v && gc; gIsik.visible = v;
    bayrak.material.color.set(k.renk); fener.material.color.set(k.geceRenk);
  }

  /* ---------------- görev ---------------- */
  // adim: null | 'bul' (burnu dumana çevir) | 'sec' (semti seç) | 'sepet' (sepet katına çık) | 'galata' (Galata'nın cevabına bak) | 'sondur' | 'bitti'
  let adim = null, semt = null, bekle = 0, sure = 0, sonT = 0, yanlis = 0;
  Y.sor = false;
  Y.mesgul = () => !!adim && adim !== 'bitti';
  Y._durum = () => ({ adim, semt: semt && semt.ad, bekle, BX, BZ, BT, BO, BALKON, GX, GZ, GT, GO, KN, KD, dx: duman && duman.position.x, dz: duman && duman.position.z, dy: duman && duman.position.y });
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function balkonda(p) {   // dron seyir balkonunda (kulenin dışında, halkanın üstünde) ya da hemen üstünde
    if (!p) return false;
    const r = Math.hypot(p.x - BX, p.z - BZ) / BO;
    return r > 3.4 && r < 9.2 && p.y > BALKON - 0.6 && p.y < BALKON + 4.5;
  }
  function kuledeMi(p) { return p && Math.hypot(p.x - BX, p.z - BZ) / BO < 16 && p.y > BALKON - 1.5; }

  Y.her = function (dt, p) {
    if (!kule && !isaret && I() && I().P && !gorselKur()) return;
    if (isaret) isaret.userData.isik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 420);
    if (kule) { sepetAdim(dt); dumanAdim(dt); if (BURADA()) gorevAdim(dt, p); }
    if (gIsik && gIsik.visible) gIsik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 300);
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.LEONARDO && LEONARDO.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('ykKart'); if (!kart) return;
    const kartlar = kart.hidden && $('ykSonuc').hidden && $('ykSecim').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    let sor = false;
    if (bos && kartlar && yavas() && balkonda(p) && (adim === null || adim === 'bitti')) sor = true;
    if (sor !== Y.sor) { Y.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const s = $('ykSor'); if (!s) return;
    s.hidden = !v;
    if (v) $('ykSorYazi').textContent = !BURADA() ? 'Yangın kulesinde nöbet tutmak ister misin?' : 'Nöbete başla';
  }
  Y.kartAc = function () { sorGoster(false); Y.sor = false; $('ykKart').hidden = false; };
  Y.kartKapat = function () { $('ykKart').hidden = true; };
  Y.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'yangin'); };
  // dronu Beyazıt Kulesi'nin seyir balkonuna, şehre bakarak koy
  Y.balkonaKoy = function (msg) {
    if (typeof dronuKoy !== 'function' || !yerKur()) return;
    const r = 6.4 * BO, x = BX + KN[0] * -r, z = BZ + KN[1] * -r;   // balkonun güney yanı, güneye (Marmara'ya) bakar
    dronuKoy(x, BALKON + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, Math.atan2(KN[0], KN[1]), msg || '');
  };
  Y.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus' || !kule) return;
    const uygun = SEMTLER.filter((s) => { const z = I().zemin ? I().zemin(s.x, s.z) : null; return !z || z.y > 0.15; });
    let s; do { s = uygun[Math.floor(Math.random() * uygun.length)]; } while (uygun.length > 1 && semt && s === semt);
    semt = s; adim = 'bul'; bekle = 0; sure = 0; yanlis = 0; sonT = 0;
    const gy = I().zemin ? I().zemin(s.x, s.z).y : 0;
    duman.position.set(s.x, gy, s.z); duman.userData.guc = 1; duman.visible = true;
    sepetGoster(0, true); galataGoster(false);
    $('ykSonuc').hidden = true; $('ykKart').hidden = true; $('ykSecim').hidden = true; $('ykHud').hidden = false; sorGoster(false); Y.sor = false;
    if (typeof bildir === 'function') bildir('Şehrin bir yerinden duman yükseliyor! Balkonda dön ve dronun burnunu dumana çevir.', 3400);
  };
  Y.dugmeA = function () {   // H / oyun kolu A
    if (!$('ykSonuc').hidden) { $('ykSonuc').hidden = true; return true; }
    if (!$('ykKart').hidden) { Y.isinlan(); return true; }
    if (Y.sor) { if (!BURADA()) Y.kartAc(); else Y.basla(); return true; }
    return false;
  };
  function secimAc() {
    const digerleri = SEMTLER.filter((s) => s !== semt).sort(() => Math.random() - 0.5).slice(0, 2);
    const secenek = [semt, ...digerleri].sort(() => Math.random() - 0.5);
    const kutu = $('ykSecenek'); kutu.innerHTML = '';
    for (const s of secenek) {
      const b = document.createElement('button'); b.type = 'button';
      const d = aci(s.x - BX, s.z - BZ);
      b.textContent = s.ad + ' (' + yonAdi(d) + ')';
      b.addEventListener('click', () => secildi(s));
      kutu.appendChild(b);
    }
    $('ykSecimYazi').textContent = 'Duman ' + Math.round(aci(semt.x - BX, semt.z - BZ)) + '° yönünde, yani ' + yonAdi(aci(semt.x - BX, semt.z - BZ)) + ' tarafında. Hangi semtten yükseliyor?';
    $('ykSecimUyari').textContent = '';
    $('ykSecim').hidden = false;
  }
  function secildi(s) {
    if (s !== semt) {
      yanlis++;
      $('ykSecimUyari').textContent = s.ad + ' kuleden ' + Math.round(aci(s.x - BX, s.z - BZ)) + '° yönünde; duman başka yerde. Bir daha bak.';
      return;
    }
    $('ykSecim').hidden = true; adim = 'sepet'; bekle = 0; hedefIsik.visible = true;
    const n = semt.sepet, gc = gece();
    if (typeof bildir === 'function') bildir('Yangın ' + semt.ad + '\'' + semt.de + '! Sepet katına çık (altın ışık) ve ' + n + (gc ? ' fener yak.' : ' sepet indir.'), 3600);
  }
  function gorevAdim(dt, p) {
    const hud = $('ykHudMetin');
    if (hedefIsik) { hedefIsik.visible = adim === 'sepet'; if (hedefIsik.visible) hedefIsik.material.opacity = 0.1 + 0.06 * Math.sin(performance.now() / 300); }
    if (!adim || adim === 'bitti') return;
    sure += dt;
    if (adim === 'bul') {
      if (!p) return;
      const hedef = aci(semt.x - p.x, semt.z - p.z), burun = burunAci(), f = farkAci(hedef, burun);
      const kulede = kuledeMi(p), dogru = kulede && f < 9;
      bekle = dogru ? bekle + dt : Math.max(0, bekle - dt * 2);
      if (bekle >= 1.5) { bekle = 0; adim = 'sec'; hud.textContent = 'Dumanı buldun!'; secimAc(); return; }
      if (!kulede) hud.textContent = 'Kuleye dön: nöbetçi şehri balkondan gözler';
      else if (dogru) hud.textContent = 'Duman tam karşında: kıpırdamadan tut… %' + Math.round(bekle / 1.5 * 100);
      else hud.textContent = 'Burnun ' + Math.round(burun) + '° (' + yonAdi(burun) + '). Dönerek dumanı ara' + (sure > 25 ? ' · ipucu: ' + yonAdi(hedef) + ' tarafına bak' : '');
      return;
    }
    if (adim === 'sec') { hud.textContent = 'Semti seç'; return; }
    if (adim === 'sepet') {
      if (!p) return;
      const r = Math.hypot(p.x - BX, p.z - BZ) / BO, h = (p.y - BT) / BO;
      const ust = r > 3.2 && r < 14 && h > KOL_Y - 7 && h < KOL_Y + 6;
      bekle = ust && yavas() ? bekle + dt : Math.max(0, bekle - dt * 2);
      const n = semt.sepet, gc = gece();
      if (bekle >= 1.2) {
        bekle = 0; sepetGoster(n, false); adim = 'galata'; sure = 0;
        galataGoster(true);
        const k = YAKA[semt.yaka];
        if (typeof bildir === 'function') bildir((gc ? n + ' fener yandı.' : n + ' sepet iniyor.') + ' Galata Kulesi işareti gördü ve ' + (gc ? k.gece : k.gunduz) + ' çekti. Burnunu Galata\'ya çevir!', 4200);
        return;
      }
      if (ust) hud.textContent = (gc ? 'Fenerleri yak' : 'Sepetleri indir') + ': kıpırdamadan bekle… %' + Math.round(bekle / 1.2 * 100);
      else hud.textContent = 'Sepet katına çık: balkonun biraz yukarısında, altın ışığın içinde dur';
      return;
    }
    if (adim === 'galata') {
      if (!p) return;
      const hedef = aci(GX - p.x, GZ - p.z), f = farkAci(hedef, burunAci()), k = YAKA[semt.yaka];
      bekle = f < 8 ? bekle + dt : Math.max(0, bekle - dt * 2);
      if (bekle >= 1.2) {
        bekle = 0; adim = 'sondur'; sonT = 0;
        if (typeof bildir === 'function') bildir('Tulumbacılar yola çıktı: ' + semt.ad + ' yangınına koşuyorlar.', 3400);
        return;
      }
      hud.textContent = f < 8 ? 'Galata\'da ' + (gece() ? k.gece : k.gunduz) + ' görünüyor… %' + Math.round(bekle / 1.2 * 100) : 'Galata Kulesi ' + Math.round(hedef) + '° (' + yonAdi(hedef) + '): burnunu ona çevir';
      return;
    }
    if (adim === 'sondur') {
      sonT += dt; const u = Math.min(1, sonT / 10);
      duman.userData.guc = 1 - u;
      hud.textContent = 'Tulumbacılar yangını söndürüyor… %' + Math.round(u * 100);
      if (u >= 1) { duman.visible = false; adim = 'bitti'; $('ykHud').hidden = true; sepetGoster(0, false); galataGoster(false); sonucGoster(); }
    }
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Kaynaklar: TDV İslâm Ansiklopedisi, "Beyazıt Yangın Kulesi"; İBB İtfaiye Daire Başkanlığı, "Yangın Kuleleri".';
  const NOT = 'Maket: hangi sepet sayısının hangi semti gösterdiği kaynaklarda yazmıyor; buradaki sayılar örnek. Sepetler, fenerler ve bayrak uzaktan görünsün diye büyük çizildi. Yangın bu oyunun parçası. Kulenin bugünkü görünüşü 1849\'daki eklerle oluştu; 1850\'de tepedeki bayrak direği yoktu (1889\'da kondu).';
  const v = (x, n = 0) => x.toFixed(n).replace('.', ',');
  function sonucGoster() {
    if (window.IHA) IHA.basari('zaman:yangin', 'Yangın kulesi nöbeti');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const d = Math.hypot(semt.x - BX, semt.z - BZ) * (I().OLCEK || 10), a = aci(semt.x - BX, semt.z - BZ), k = YAKA[semt.yaka], gc = gece();
    $('ykSonMetin').innerHTML = `
<p>Yangın söndü! ${semt.ad} yangınını ilk sen gördün, işareti sen verdin, Galata da tekrarladı.</p>
<table class="yk-tablo"><tbody>
<tr><td>Yangının yeri</td><td>${semt.ad}</td></tr>
<tr><td>Kuleden uzaklık</td><td>≈ ${v(d / 1000, 1)} km</td></tr>
<tr><td>Pusula yönü</td><td>${Math.round(a)}° (${yonAdi(a)})</td></tr>
<tr><td>Beyazıt'ın işareti</td><td>${semt.sepet} ${gc ? 'fener' : 'sepet'}</td></tr>
<tr><td>Galata'nın işareti</td><td>${gc ? k.gece : k.gunduz} (${k.ad})</td></tr></tbody></table>
<p class="yk-ara"><b>Bekçi ne kadar uzağı görür?</b> Göz yerden h kadar yüksekse ufka kadar olan uzaklık, dik üçgende Pisagor'la bulunur: (R + h)² = R² + d², buradan d ≈ √(2·R·h). Dünyanın yarıçapı R ≈ 6371 km. Nöbet katı yerden 50 m, tepeyle birlikte denizden yaklaşık 100 m: d ≈ √(2 · 6371 · 0,1) ≈ ${v(Math.sqrt(2 * 6371 * 0.1), 1)} km. Adalar bu uzaklığın içinde kalır.</p>
<p class="yk-benz"><b>Kuleler neden işaret verirdi?</b> Telefon yoktu. Sepet ve fener, uzaktan tek bakışta okunan kısa bir mesajdı: bugünkü trafik ışıkları gibi, kelimesiz ama herkesin anladığı bir dil.</p>
<details class="yk-detay"><summary>Kuleler ve yangınlar</summary>
<p>Ahşap evlerin çok olduğu İstanbul'da yangın en büyük korkuydu. Beyazıt'ta 1749'dan sonra ahşap gözetleme kuleleri yapıldı; bunlar da yandı. II. Mahmud 1828'de bugünkü taş kuleyi yaptırdı (mimar Senekerim Balyan). Kule 85 m; nöbet katı 50 m yükseklikte. 1849'da tepesine üç taş kat eklendi. 1923'e kadar kulede 20 itfaiyeci nöbet tuttu; kule bugün de itfaiyenin gözetleme kulesidir.</p>
<p>Gündüz sepet indirilir, gece renkli fener yakılırdı; sayıları ve renkleri yangının semtini gösterirdi. Galata Kulesi 1717'den beri yangın gözetlerdi: İstanbul yakası için kırmızı, Beyoğlu için sarı, Anadolu yakası için yeşil üçgen bayrak çekilirdi; gece kırmızı, beyaz ve yeşil fener. Anadolu yakasındaki İcadiye kulesi yangını 7 top atışıyla duyururdu. Yangına tulumbalarıyla koşan tulumbacıların ocağı 1720'de kuruldu.</p>
<p class="yk-not">${NOT}</p></details>`;
    $('ykSonKaynak').textContent = KAYNAK;
    $('ykSonuc').hidden = false;
  }
  Y._sonuc = sonucGoster;
  Y._sec = () => { if (adim === 'sec') secildi(semt); };   // deneme için: doğru semti seç

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#ykSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(30,12,8,.9);color:#fff;border-left:4px solid #d9572e;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#ykSor button,#ykKart button,#ykSonuc button,#ykSecim button{padding:9px 14px;background:#e0703e;color:#1f0a04;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#ykKart button.ikinci,#ykSonuc button.ikinci{background:#2a1612;color:#fbe9dc;border:1px solid #5a3428}
#ykKart,#ykSonuc,#ykSecim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#1e110c;color:#fbe9dc;border-left:4px solid #d9572e;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#ykSecim{top:auto;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}
#ykKart h3,#ykSonuc h3,#ykSecim h3{margin:0 0 6px;font-size:19px}
#ykKart p,#ykSonuc p,#ykSecim p{margin:0 0 9px}
#ykSecenek{display:flex;flex-direction:column;gap:8px}
#ykSecimUyari{color:#ffb08a;min-height:1em}
.yk-benz{color:#f5c49a}
.yk-ara{color:#efdccf;font-size:13.5px}
.yk-not,.yk-kaynak{font-size:12.5px;opacity:.72}
.yk-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.yk-tablo td{padding:3px 6px;border-bottom:1px solid #4a2a20}
.yk-tablo td:last-child{text-align:right}
.yk-detay summary{cursor:pointer;color:#f5c49a;font-weight:700;margin:2px 0 8px}
.yk-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#ykHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 24px);background:rgba(30,12,8,.86);color:#fff;padding:8px 14px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:none;text-align:center}
@media (max-width:520px),(max-height:560px){#ykHud{font-size:12.5px;padding:6px 10px}#ykSor{font-size:13.5px}#ykSecim{bottom:calc(90px + env(safe-area-inset-bottom,0px));font-size:13.5px}}
#ykSor[hidden],#ykKart[hidden],#ykSonuc[hidden],#ykHud[hidden],#ykSecim[hidden]{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="ykSor" hidden role="dialog" aria-label="Yangın kulesi"><span id="ykSorYazi">Yangın kulesinde nöbet tutmak ister misin?</span><button type="button" id="ykSorEvet">Evet (H)</button></div>`);
    yap(`<div id="ykKart" hidden role="dialog" aria-labelledby="ykKartBas">
<h3 id="ykKartBas">Yangın kulesinde nöbet (1850)</h3>
<p>Eski İstanbul'un evleri çoğunlukla ahşaptı; bir kıvılcım bütün bir mahalleyi yakabilirdi. Bu yüzden Beyazıt Kulesi'nde gece gündüz nöbetçiler şehri gözlerdi. Dumanı görünce gündüz sepet indirir, gece fener yakarlardı; Galata Kulesi de işareti tekrarlardı.</p>
<p><b>Görevin:</b> 1850'ye git ve balkonda nöbet tut. Duman görünce burnunu ona çevir, semti bul, sepet katına çıkıp işareti ver, sonra Galata'nın cevabına bak.</p>
<p class="yk-not">${KAYNAK}</p>
<div class="yk-dugmeler"><button type="button" id="ykIsin">1850'ye ışınlan</button><button type="button" class="ikinci" id="ykVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="ykSecim" hidden role="dialog" aria-labelledby="ykSecimBas"><h3 id="ykSecimBas">Duman nerede?</h3><p id="ykSecimYazi"></p><div id="ykSecenek"></div><p id="ykSecimUyari"></p></div>`);
    yap(`<div id="ykHud" hidden><span id="ykHudMetin"></span></div>`);
    yap(`<div id="ykSonuc" hidden role="dialog" aria-labelledby="ykSonBas"><h3 id="ykSonBas">Yangın kulesi</h3><div id="ykSonMetin"></div><p class="yk-kaynak" id="ykSonKaynak"></p><div class="yk-dugmeler"><button type="button" id="ykTekrar">Yeni nöbet</button><button type="button" class="ikinci" id="ykDevam">Uçmaya devam</button><button type="button" class="ikinci" id="ykBugun">Bugüne dön</button></div></div>`);
    $('ykSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); Y.dugmeA(); });
    $('ykIsin').addEventListener('click', () => Y.isinlan());
    $('ykVazgec').addEventListener('click', () => Y.kartKapat());
    $('ykTekrar').addEventListener('click', () => { $('ykSonuc').hidden = true; Y.balkonaKoy('Beyazıt Kulesi balkonundasın.'); Y.basla(); });
    $('ykDevam').addEventListener('click', () => { $('ykSonuc').hidden = true; });
    $('ykBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'beyazit'); });
    if (window.OYKU) {   // telefonda kaydırılır, ✕ ile kapanır
      OYKU.sar($('ykKart'), () => Y.kartKapat(), 500);
      OYKU.sar($('ykSonuc'), () => { $('ykSonuc').hidden = true; }, 500);
      OYKU.sar($('ykSecim'), () => { $('ykSecim').hidden = true; if (adim === 'sec') { adim = 'bul'; bekle = 0; } }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.YANGIN = Y;
})();
