/* Maket İstanbul — SURRE ALAYI (Aralık 2026, sahibin seçtiği dört zaman yolculuğundan biri)
   Bugünkü haritada Topkapı Sarayı'nın Bâb-ı Hümâyun kapısının önündeki altın halkaya konan oyuncuya
   "Surre alayını izlemek ister misin?" sorulur. Evet derse 1845 Temmuzu'na (Hicrî 1261, Receb ayı) ışınlanır.
   Kafile saraydan çıkar, Alay Köşkü'nün önünden Sirkeci İskelesi'ne yürür, kayıklarla Üsküdar'a geçer.
   Görev: kafileye havadan eşlik etmek. Dron develeri ürkütmeyecek kadar yüksekte, kafileyi gözden
   kaçırmayacak kadar yakında kalır; eşlik puanı bu banttaki sürenin payıdır. Üsküdar'da iki soru:
   kayık geçişinin süresi (yol = hız × süre) ve Mekke yolunun kaç gün süreceği (varsayımlı bir hesap).
   Kaynak: TDV İslâm Ansiklopedisi, "Surre" maddesi (Receb'in 12'si civarı saraydan çıkış; 1864'ten sonra
   Beşiktaş'tan, 1908'den sonra Haydarpaşa'dan gönderildi; gönderim 1915'e kadar sürdü).
   Saygı: kutsal emanetlerin ve hediyelerin içi gösterilmez; mahmil uzaktan, sade bir biçimde çizilir.
   Tarih: 1261'in 12 Receb'i tablo hesabıyla 17 Temmuz 1845 (bir gün oynayabilir).
   Ana betik bağlantıları: IST bloğu → SURRE.her(dt, p), tuş H ve oyun kolu A → SURRE.dugmeA(),
   istanbul.js → SURRE.yerAyir(I), istanbul-donem.js → amaç 'surre' ve dönüş 'topkapi'. */
(function () {
  'use strict';
  const S = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1845;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() === YIL;
  const sim = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const OLCEK = () => (I() && I().OLCEK) || 10;

  /* ---------------- güzergâh (yaklaşık) ---------------- */
  // Bâb-ı Hümâyun önü → Ayasofya'nın doğusundan güneye, Ayasofya Meydanı'ndan batıya, saray surunun dışından (Alemdar Caddesi) kuzeye
  // → Alay Köşkü → yokuş aşağı Sirkeci sahili. 22 Ara 2026: kapı gerçek yerine taşındı; büyütülmüş Ayasofya modeliyle sur arasında
  // (Soğukçeşme) kafileye yer kalmadığı için kafile Ayasofya'nın öbür yanından dolaşır.
  const KARA_LL = [[41.00833, 28.98106], [41.00793, 28.98099], [41.00737, 28.98052], [41.00719, 28.97993], [41.00785, 28.97857], [41.00867, 28.97789], [41.00935, 28.97832], [41.00989, 28.97902], [41.01037, 28.97948], [41.01089, 28.97997], [41.01138, 28.98059], [41.01201, 28.98043], [41.0133, 28.9786], [41.0147, 28.9774], [41.0161, 28.9770], [41.0166, 28.97695]];   // Alay Köşkü'nden sonra Alemdar Caddesi
  const KAYIK_LL = [[41.0175, 28.9772], [41.0200, 28.9880], [41.0240, 29.0030], [41.02734, 29.01138], [41.02752, 29.01353]];   // Sirkeci açığı → Üsküdar İskelesi
  const USKUDAR_LL = [[41.02698, 29.01472], [41.02644, 29.01519], [41.02571, 29.01567], [41.02481, 29.01638], [41.02409, 29.0171]];   // iskeleden Mihrimah Sultan Camii'nin yanından içeri
  const MEKKE_LL = [21.4225, 39.8262];
  let KARA = [], KAYIK = [], USK = [], yerTamam = false, GX = 0, GZ = 0, GY = 0, KN = [0, -1], KD = [1, 0];
  const zem = (x, z) => { const ist = I(); if (typeof zeminY === 'function') return zeminY(x, z); const r = ist.zemin(x, z); return r.su ? 0 : r.y; };
  function yol(LL) {   // enlem-boylam listesi → yoğun nokta dizisi ve birikimli uzunluk
    const ist = I(), p = LL.map((q) => ist.P(q[0], q[1])), o = [];
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1));
      for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    o.push(p[p.length - 1]);
    const kum = [0]; for (let i = 1; i < o.length; i++) kum.push(kum[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
    return { p: o, kum, L: kum[kum.length - 1] };
  }
  function nokta(Y, s) {   // yol üstünde s birimdeki nokta ve yön
    s = Math.max(0, Math.min(Y.L, s));
    let i = 1; while (i < Y.kum.length - 1 && Y.kum[i] < s) i++;
    const a = Y.p[i - 1], b = Y.p[i], L = (Y.kum[i] - Y.kum[i - 1]) || 1, u = (s - Y.kum[i - 1]) / L;
    return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
  function yerKur() {
    if (yerTamam) return true;
    const ist = I(); if (!ist || !ist.P || !ist.zemin) return false;
    KARA = yol(KARA_LL); KAYIK = yol(KAYIK_LL); USK = yol(USKUDAR_LL);
    GX = KARA.p[0][0]; GZ = KARA.p[0][1]; GY = zem(GX, GZ);
    const a = ist.P(41.0118, 28.9638), n = ist.P(41.0218, 28.9638), e = ist.P(41.0118, 28.9738);
    const ln = Math.hypot(n[0] - a[0], n[1] - a[1]), le = Math.hypot(e[0] - a[0], e[1] - a[1]);
    KN = [(n[0] - a[0]) / ln, (n[1] - a[1]) / ln]; KD = [(e[0] - a[0]) / le, (e[1] - a[1]) / le];
    yerTamam = true; return true;
  }
  function aci(dx, dz) { let d = Math.atan2(dx * KD[0] + dz * KD[1], dx * KN[0] + dz * KN[1]) * 180 / PI; if (d < 0) d += 360; return d; }
  const YONLER = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
  const yonAdi = (d) => YONLER[Math.round(d / 45) % 8];
  function buyukDaire(a, b) {   // km
    const r = PI / 180, f1 = a[0] * r, f2 = b[0] * r, dl = (b[1] - a[1]) * r;
    return 6371 * Math.acos(Math.min(1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl)));
  }

  /* ---------------- görünüş ---------------- */
  // Kafile uzaktan seçilsin diye 3 kat büyük çizildi (kartta yazar): 1 m = 0,1 birim × 3
  const B = 3 / 10;
  const M = {};
  function malz() {
    if (M.ten) return;
    const m = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {}));
    Object.assign(M, {
      ten: m('#c99a76'), beyaz: m('#ece6d6'), yesil: m('#2f6b46'), kirmizi: m('#9e2f2a'), lacivert: m('#27365f'), kahve: m('#6b4a2e'),
      deve: m('#b8915e'), at: m('#5b3b25'), atAk: m('#d9d2c4'), altin: m('#d6ad4c', { metalness: 0.6, roughness: 0.35 }), ortu: m('#1f5a3c'),
      sandik: m('#7a4b2a'), kilim: m('#8e3a2c'), ahsap: m('#6e4a2c'), kurek: m('#c2a177'), sancak: m('#b8322c', { side: THREE.DoubleSide }),
    });
  }
  const kutu = (w, h, d, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w * B, h * B, d * B), mat); o.position.set(x * B, y * B, z * B); return o; };
  function insan(govde, fes) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * B, 0.3 * B, 1.15 * B, 8), govde); b.position.y = 0.95 * B; g.add(b);
    const bc = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * B, 0.13 * B, 0.4 * B, 6), govde); bc.position.y = 0.2 * B; g.add(bc);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.14 * B, 10, 8), M.ten); k.position.y = 1.65 * B; g.add(k);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * B, 0.12 * B, 0.18 * B, 8), fes || M.kirmizi); f.position.y = 1.82 * B; g.add(f);
    return g;
  }
  function at(govde) {
    const g = new THREE.Group();
    g.add(kutu(0.55, 0.6, 1.7, M.at, 0, 1.25, 0));
    for (const [x, z] of [[-0.2, 0.65], [0.2, 0.65], [-0.2, -0.65], [0.2, -0.65]]) g.add(kutu(0.14, 1.0, 0.14, M.at, x, 0.5, z));
    const boyun = kutu(0.28, 0.8, 0.3, M.at, 0, 1.75, 0.95); boyun.rotation.x = 0.5; g.add(boyun);
    g.add(kutu(0.24, 0.26, 0.55, M.at, 0, 2.05, 1.25));
    g.add(kutu(0.6, 0.12, 0.7, M.kilim, 0, 1.6, -0.05));
    const s = insan(govde); s.position.set(0, 1.0 * B, -0.05 * B); g.add(s);
    return g;
  }
  function deve(yuk) {   // yuk: 'mahmil' | 'sandik'
    const g = new THREE.Group();
    g.add(kutu(0.7, 0.75, 2.0, M.deve, 0, 1.75, 0));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.45 * B, 10, 6, 0, 2 * PI, 0, PI / 2), M.deve); h.position.set(0, 2.1 * B, 0); h.scale.set(1, 0.9, 1.3); g.add(h);
    for (const [x, z] of [[-0.24, 0.75], [0.24, 0.75], [-0.24, -0.75], [0.24, -0.75]]) g.add(kutu(0.15, 1.45, 0.15, M.deve, x, 0.72, z));
    const boyun = kutu(0.26, 1.0, 0.28, M.deve, 0, 2.15, 1.2); boyun.rotation.x = 0.55; g.add(boyun);
    g.add(kutu(0.26, 0.3, 0.6, M.deve, 0, 2.65, 1.55));
    if (yuk === 'mahmil') {   // mahmil: dört köşeli, örtülü, tepesi sivri bir taht; içi gösterilmez
      g.add(kutu(1.1, 1.3, 1.1, M.ortu, 0, 2.9, 0));
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.8 * B, 0.9 * B, 4), M.ortu); t.rotation.y = PI / 4; t.position.y = 3.98 * B; g.add(t);
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 * B, 8, 6), M.altin); s.position.y = 4.5 * B; g.add(s);
      g.add(kutu(1.14, 0.12, 1.14, M.altin, 0, 3.5, 0));
      g.add(kutu(1.14, 0.12, 1.14, M.altin, 0, 2.3, 0));
    } else {
      for (const x of [-0.55, 0.55]) g.add(kutu(0.4, 0.55, 0.9, M.sandik, x, 1.8, 0));
      g.add(kutu(1.2, 0.1, 1.0, M.kilim, 0, 2.15, 0));
    }
    return g;
  }
  function kayik(uz, mahmil) {   // uz: metre
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.BoxGeometry(1.6 * B, 0.6 * B, uz * B), M.ahsap); govde.position.y = 0.2 * B; g.add(govde);
    for (const s of [-1, 1]) { const u = new THREE.Mesh(new THREE.ConeGeometry(0.8 * B, 1.4 * B, 4), M.ahsap); u.rotation.x = s * PI / 2; u.rotation.y = PI / 4; u.scale.set(1, 1, 0.5); u.position.set(0, 0.2 * B, s * (uz / 2 + 0.6) * B); g.add(u); }
    const n = Math.max(2, Math.floor(uz / 2.2));
    for (let i = 0; i < n; i++) {
      const z = (-uz / 2 + 1.2 + i * (uz - 2.4) / Math.max(1, n - 1));
      const k = insan(M.beyaz, M.kirmizi); k.position.set(0, 0.1 * B, z * B); k.scale.setScalar(0.8); g.add(k);
      for (const s of [-1, 1]) { const r = kutu(1.6, 0.06, 0.12, M.kurek, s * 1.4, 0.55, z); r.rotation.z = s * 0.25; g.add(r); }
    }
    if (mahmil) {
      g.add(kutu(1.1, 1.2, 1.1, M.ortu, 0, 1.1, uz * 0.15));
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.8 * B, 0.8 * B, 4), M.ortu); t.rotation.y = PI / 4; t.position.set(0, 2.1 * B, uz * 0.15 * B); g.add(t);
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.11 * B, 8, 6), M.altin); s.position.set(0, 2.55 * B, uz * 0.15 * B); g.add(s);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * B, 0.03 * B, 3 * B, 5), M.ahsap); d.position.set(0, 1.7 * B, -uz * 0.38 * B); g.add(d);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * B, 0.7 * B), M.sancak); b.position.set(0, 2.8 * B, (-uz * 0.38 - 0.55) * B); b.rotation.y = PI / 2; g.add(b);
    } else for (const z of [-1, 1]) g.add(kutu(0.8, 0.5, 0.8, M.sandik, 0, 0.75, z * uz * 0.15));
    return g;
  }
  // kafile: önden arkaya. a: araz (yol üstünde baştan uzaklık, birim), y: yan kayma (birim)
  const SIRA = [];
  function kafileKur() {
    const ek = (o, a, y, ad) => { SIRA.push({ o, a, y, ad }); return o; };
    let a = 0; const ad = 1.25;   // iki sıra arası (3 kat büyük ölçekte ~4 m)
    ek(at(M.lacivert), a, -0.45); ek(at(M.lacivert), a, 0.45); a += ad * 1.4;
    for (let i = 0; i < 3; i++) { ek(insan(M.lacivert), a, -0.4); ek(insan(M.lacivert), a, 0.4); a += ad * 0.75; }
    ek(at(M.yesil), a, 0, 'emin'); a += ad * 1.4;   // surre emini
    ek(deve('mahmil'), a, 0, 'mahmil'); ek(insan(M.beyaz, M.yesil), a, -0.75); ek(insan(M.beyaz, M.yesil), a, 0.75); a += ad * 1.6;
    for (let i = 0; i < 6; i++) { ek(deve('sandik'), a, 0); if (i % 2 === 0) ek(insan(M.beyaz), a, 0.7); a += ad * 1.5; }
    for (let i = 0; i < 2; i++) { ek(insan(M.yesil), a, -0.4); ek(insan(M.yesil), a, 0.4); a += ad * 0.75; }
    ek(at(M.lacivert), a, -0.45); ek(at(M.lacivert), a, 0.45);
    S.KAFILE_UZ = a;
  }
  let kok = null, kafileG = null, kayiklar = [], halk = null, isaret = null;
  function halkKur(sh) {   // yol boyunca ve Üsküdar sahilinde toplanan halk (sade, tek renk gruplar)
    const yer = [];
    const say = (Y, aralik, yanlar) => { for (let s = 3; s < Y.L - 2; s += aralik) { const n = nokta(Y, s), c = Math.cos(n.yaw), si = Math.sin(n.yaw); for (const y of yanlar) { const x = n.x + c * y, z = n.z - si * y; if (I().zemin(x, z).su) continue; yer.push([x, z, n.yaw + (y > 0 ? -PI / 2 : PI / 2)]); } } };
    say(KARA, 1.6, [-2.4, 2.4, -3.1, 3.1]);
    say(USK, 1.2, [-2.2, 2.2]);
    const n = yer.length; if (!n) return;
    const renk = ['#8e3a2c', '#ece6d6', '#2f6b46', '#27365f', '#6b4a2e', '#b28a3d', '#5c5c66'];
    const govde = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22 * B, 0.32 * B, 1.5 * B, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), n);
    const bas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15 * B, 8, 6), M.ten, n);
    const o = new THREE.Object3D(), c = new THREE.Color();
    yer.forEach(([x, z, yw], i) => {
      const h = zem(x, z), j = ((i * 7919) % 100) / 100;
      o.position.set(x + (j - 0.5) * 0.4, h + 0.75 * B, z + (((i * 104729) % 100) / 100 - 0.5) * 0.4); o.rotation.set(0, yw, 0); o.scale.set(1, 0.85 + j * 0.3, 1); o.updateMatrix(); govde.setMatrixAt(i, o.matrix);
      govde.setColorAt(i, c.set(renk[i % renk.length]));
      o.position.y = h + (1.5 * (0.85 + j * 0.3) + 0.12) * B; o.scale.set(1, 1, 1); o.updateMatrix(); bas.setMatrixAt(i, o.matrix);
    });
    halk = new THREE.Group(); halk.add(govde, bas); sh.add(halk);
  }
  function isaretYap() {   // bugünkü haritada Bâb-ı Hümâyun önünde altın halka
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; g.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    s.position.y = 1.2; g.add(s); g.userData.isik = s;
    return g;
  }
  function gorselKur() {
    if (kok || isaret) return true;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !yerKur()) return false;
    if (!BURADA()) { isaret = isaretYap(); isaret.position.set(GX, GY + 0.03, GZ); sh.add(isaret); return true; }
    malz(); kafileKur();
    kok = new THREE.Group(); sh.add(kok);
    kafileG = new THREE.Group(); for (const u of SIRA) kafileG.add(u.o); kok.add(kafileG);
    kayiklar = [{ o: kayik(14, true), y: 0, a: 0 }, { o: kayik(9), y: -3.2, a: 2.5 }, { o: kayik(9), y: 3.2, a: 2.5 }, { o: kayik(8), y: -1.8, a: 6 }, { o: kayik(8), y: 1.8, a: 6.5 }];
    for (const k of kayiklar) { k.o.visible = false; kok.add(k.o); }
    halkKur(sh);
    kafileYerlestir(0);
    return true;
  }
  function kafileYerlestir(s, Y) {   // s: kafilenin başının yol üstündeki yeri
    Y = Y || KARA; const t = sim();
    for (let i = 0; i < SIRA.length; i++) {
      const u = SIRA[i], n = nokta(Y, s - u.a), c = Math.cos(n.yaw), si = Math.sin(n.yaw);
      const x = n.x + c * u.y, z = n.z - si * u.y, adimda = faz === 'yuru' || faz === 'yuru2';
      u.o.position.set(x, zem(x, z) + (adimda ? Math.abs(Math.sin(t * 5 + i)) * 0.04 : 0), z);
      u.o.rotation.y = n.yaw;
    }
  }
  function kayikYerlestir(s) {
    const t = sim();
    for (const k of kayiklar) {
      const n = nokta(KAYIK, s - k.a), c = Math.cos(n.yaw), si = Math.sin(n.yaw);
      k.o.position.set(n.x + c * k.y, 0.05 + Math.sin(t * 1.3 + k.a) * 0.03, n.z - si * k.y); k.o.rotation.y = n.yaw;
    }
  }
  S.odak = () => { const u = SIRA.find((q) => q.ad === 'mahmil'); if (faz === 'kayik' || faz === 'bin') return kayiklar[0] && kayiklar[0].o.position; return u && u.o.position; };

  /* ---------------- görev ---------------- */
  // faz: null | 'hazir' | 'yuru' (Sirkeci'ye) | 'bin' (kayığa biniş) | 'kayik' | 'yuru2' (Üsküdar) | 'soru1' | 'soru2' | 'bitti'
  let faz = null, s = 0, bekle = 0, icinde = 0, toplam = 0, uyariT = 0, yanlis = 0, yakinUyari = 0;
  const HIZ_KARA = 1.3, HIZ_KAYIK = 4.4;   // birim/sn: gerçekte ~1,1 m/sn yürüyüş ve ~2 m/sn kürek; oyunda zaman ~12 ve ~22 kat hızlı
  const BANT = { yakin: 3, uzak: 26, alcak: 2.5, yuksek: 16 };   // birim (×10 m): yatay en çok 260 m, yükseklik 25-160 m
  S.sor = false;
  S.mesgul = () => !!faz && faz !== 'bitti';
  S._durum = () => ({ faz, s, icinde, toplam, GX, GZ, GY, kara: KARA.L, kayik: KAYIK.L, usk: USK.L, yanlis, kayikKm: kayikKm() });
  const kayikKm = () => (KAYIK.L ? KAYIK.L * OLCEK() / 1000 : 0);
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function halkada(p) { return p && Math.hypot(p.x - GX, p.z - GZ) < 2.6 && p.y < GY + 4; }

  S.her = function (dt, p) {
    if (!kok && !isaret && I() && I().P && !gorselKur()) return;
    if (isaret) isaret.userData.isik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 420);
    if (kok) gorevAdim(dt, p);
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.LEONARDO && LEONARDO.mesgul()) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('srKart'); if (!kart) return;
    const kartlar = kart.hidden && $('srSonuc').hidden && $('srSecim').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    const sor = !!(bos && kartlar && yavas() && halkada(p) && (faz === null || faz === 'bitti'));
    if (sor !== S.sor) { S.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const e = $('srSor'); if (!e) return;
    e.hidden = !v;
    if (v) $('srSorYazi').textContent = BURADA() ? 'Surre kafilesine eşlik et' : 'Surre alayını izlemek ister misin?';
  }
  S.kartAc = function () { sorGoster(false); S.sor = false; $('srKart').hidden = false; };
  S.kartKapat = function () { $('srKart').hidden = true; };
  S.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'surre'); };
  // dronu Bâb-ı Hümâyun önüne koy (bugün halka, 1845'te kafilenin önü); burnu kafilenin gideceği yöne, kuzeye
  S.kapiyaKoy = function (msg) {
    if (typeof dronuKoy !== 'function' || !yerKur()) return;
    const n = nokta(KARA, 4), x = n.x, z = n.z;
    const h = typeof zeminY === 'function' ? zeminY(x, z) : GY;
    dronuKoy(x, h + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, Math.atan2(-(GX - x), -(GZ - z)), msg || '');
  };
  S.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus' || !kok || !yerKur()) return;
    faz = 'hazir'; bekle = 4; s = 0; icinde = 0; toplam = 0; yanlis = 0; yakinUyari = 0;
    kafileG.visible = true; for (const k of kayiklar) k.o.visible = false; kafileYerlestir(0);
    $('srSonuc').hidden = true; $('srKart').hidden = true; $('srSecim').hidden = true; $('srHud').hidden = false; sorGoster(false); S.sor = false;
    if (typeof bildir === 'function') bildir('Kafile saraydan çıkıyor. Havalan ve eşlik et: develeri ürkütmeyecek kadar yüksekte, gözden kaçırmayacak kadar yakında kal.', 5200);
  };
  S.dugmeA = function () {   // H / oyun kolu A
    if (!$('srSonuc').hidden) { $('srSonuc').hidden = true; return true; }
    if (!$('srKart').hidden) { S.isinlan(); return true; }
    if (S.sor) { if (!BURADA()) S.kartAc(); else S.basla(); return true; }
    return false;
  };
  const v = (x, n = 0) => (Math.round(x * 10 ** n) / 10 ** n).toFixed(n).replace('.', ',');
  function bant(p) {   // dronun kafileye göre durumu
    const o = S.odak(); if (!p || !o) return { ic: false, d: 0, h: 0 };
    const d = Math.hypot(p.x - o.x, p.z - o.z), h = p.y - o.y;
    return { d, h, o, ic: d <= BANT.uzak && h >= BANT.alcak && h <= BANT.yuksek, yakin: d < BANT.yakin && h < BANT.alcak };
  }
  function gorevAdim(dt, p) {
    if (!faz || faz === 'bitti' || faz === 'soru1' || faz === 'soru2') return;
    const hud = $('srHudMetin');
    const b = bant(p);
    if (faz !== 'hazir') { toplam += dt; if (b.ic) icinde += dt; }
    if (b.yakin && sim() - yakinUyari > 6) { yakinUyari = sim(); if (typeof bildir === 'function') bildir('Çok yaklaştın: develer ürkebilir. Biraz yüksel.', 2400); }
    const puan = toplam > 0 ? icinde / toplam * 100 : 100;
    const durumYazi = !p ? '' : b.h < BANT.alcak ? 'çok alçaktasın, yüksel' : b.h > BANT.yuksek ? 'çok yüksektesin, alçal' : b.d > BANT.uzak ? 'kafile uzakta: ' + Math.round(b.d * OLCEK()) + ' m, ' + yonAdi(aci(b.o.x - p.x, b.o.z - p.z)) + ' yönünde' : 'eşlik ediyorsun';
    $('srPuan').textContent = 'Eşlik %' + Math.round(puan);
    if (faz === 'hazir') {
      bekle -= dt; hud.textContent = 'Kafile kapıda, birazdan yola çıkacak · ' + durumYazi;
      if (bekle <= 0) { faz = 'yuru'; if (typeof bildir === 'function') bildir('Kafile yola çıktı: Alay Köşkü\'nün önünden Sirkeci\'ye iniyor.', 3200); }
      return;
    }
    if (faz === 'yuru') {
      s += HIZ_KARA * dt; kafileYerlestir(s);
      hud.textContent = 'Saraydan Sirkeci\'ye (zaman 12 kat hızlı) · ' + durumYazi;
      if (s - S.KAFILE_UZ >= KARA.L - 0.5) { faz = 'bin'; bekle = 3.5; if (typeof bildir === 'function') bildir('Sirkeci İskelesi: surre kayıklara yükleniyor.', 3000); }
      return;
    }
    if (faz === 'bin') {
      bekle -= dt; hud.textContent = 'Kayıklara biniliyor · ' + durumYazi;
      if (bekle <= 0) { faz = 'kayik'; s = 0; kafileG.visible = false; for (const k of kayiklar) k.o.visible = true; kayikYerlestir(0); if (typeof bildir === 'function') bildir('Kayıklar Üsküdar\'a doğru açıldı.', 2600); }
      return;
    }
    if (faz === 'kayik') {
      s += HIZ_KAYIK * dt; kayikYerlestir(s);
      hud.textContent = 'Kayıkla Üsküdar\'a (zaman 22 kat hızlı) · ' + durumYazi;
      if (s >= KAYIK.L) { faz = 'yuru2'; s = 0; for (const k of kayiklar) k.o.visible = false; kafileG.visible = true; kafileYerlestir(0, USK); if (typeof bildir === 'function') bildir('Kafile Üsküdar\'a çıktı; halk sahile toplanmış.', 3000); }
      return;
    }
    if (faz === 'yuru2') {
      s += HIZ_KARA * dt; kafileYerlestir(s, USK);
      hud.textContent = 'Üsküdar · ' + durumYazi;
      if (s >= USK.L + 1) { faz = 'soru1'; $('srHud').hidden = true; soru1(); }
    }
  }

  /* ---------------- sorular ---------------- */
  function secenekKur(yazi, secenekler, dogruIs, ipucu) {
    const k = $('srSecenek'); k.innerHTML = '';
    for (const o of secenekler.sort(() => Math.random() - 0.5)) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.y;
      b.addEventListener('click', () => { if (o.d) dogruIs(); else { yanlis++; $('srSecimUyari').textContent = ipucu; } });
      k.appendChild(b);
    }
    $('srSecimYazi').textContent = yazi; $('srSecimUyari').textContent = ''; $('srSecim').hidden = false;
  }
  const KAYIK_HIZ = 6;   // km/sa, varsayım
  function soru1() {
    const d = Math.round(kayikKm() * 10) / 10, dak = d / KAYIK_HIZ * 60;
    $('srSecimBas').textContent = 'Soru 1: Kayıkla geçiş';
    secenekKur(`Kayıkların Sirkeci'den Üsküdar'a izlediği yol makette yaklaşık ${v(d, 1)} km. Kürekçiler saatte ${KAYIK_HIZ} km giderse geçiş kaç dakika sürer?`, [
      { y: `≈ ${v(dak)} dakika  (${v(d, 1)} ÷ ${KAYIK_HIZ} × 60)`, d: true },
      { y: `≈ ${v(KAYIK_HIZ / d * 60)} dakika  (${KAYIK_HIZ} ÷ ${v(d, 1)} × 60)`, d: false },
      { y: `≈ ${v(d * KAYIK_HIZ)} dakika  (${v(d, 1)} × ${KAYIK_HIZ})`, d: false },
    ], () => { faz = 'soru2'; soru2(); }, `Bir daha düşün: süre = yol ÷ hız. ${v(d, 1)} km'yi saatte ${KAYIK_HIZ} km ile kaç saatte alır, kaç dakika eder?`);
  }
  const YOL_KM = 2900, GUNLUK = 30, GUN_HAC = 144;   // varsayım; 12 Receb → 8 Zilhicce tablo takviminde 144 gün
  function soru2() {
    $('srSecimBas').textContent = 'Soru 2: Mekke yolu';
    secenekKur(`Üsküdar'dan Mekke'ye kuş uçuşu yaklaşık ${(Math.round(buyukDaire([41.0262, 29.016], MEKKE_LL) / 50) * 50).toLocaleString('tr-TR')} km; kara yolunun yaklaşık ${YOL_KM.toLocaleString('tr-TR')} km olduğunu varsayalım. Kafile günde ${GUNLUK} km yol alırsa Mekke'ye kaç günde varır?`, [
      { y: `≈ ${v(YOL_KM / GUNLUK)} gün  (${YOL_KM} ÷ ${GUNLUK})`, d: true },
      { y: `≈ ${v(YOL_KM * GUNLUK)} gün  (${YOL_KM} × ${GUNLUK})`, d: false },
      { y: `≈ ${v(GUNLUK / YOL_KM * 100, 1)} gün  (${GUNLUK} ÷ ${YOL_KM} × 100)`, d: false },
    ], () => { $('srSecim').hidden = true; faz = 'bitti'; sonucGoster(); }, `Bir daha düşün: her gün ${GUNLUK} km gidiliyor. ${YOL_KM} km'nin içinde kaç tane ${GUNLUK} km var?`);
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Kaynak: TDV İslâm Ansiklopedisi, "Surre" maddesi. Hicrî-Miladî dönüşüm: tablo hesabı (bir gün oynayabilir).';
  const NOT = 'Maket: 1845 yılı örnek olarak seçildi. Kafilenin yolu, iskelelerin yeri ve kafiledeki atlı, yaya ve deve sayısı yaklaşıktır; kafile uzaktan görünsün diye 3 kat büyük çizildi ve oyunda zaman hızlandırıldı. Kafilenin Üsküdar\'a nasıl geçtiği sadeleştirildi. Kutsal emanetlerin ve hediyelerin içi gösterilmez; mahmil uzaktan, sade bir biçimde çizildi. Mekke yolunun uzunluğu ve günlük yol bir varsayımdır.';
  function sonucGoster() {
    const puan = toplam > 0 ? Math.round(icinde / toplam * 100) : 0, d = kayikKm(), dak = d / KAYIK_HIZ * 60, gun = YOL_KM / GUNLUK;
    if (puan >= 60 && window.IHA) IHA.basari('zaman:surre', 'Surre alayı (1845)');   // İHA pilot belgesi
    const yorum = puan >= 85 ? 'Kafileyi baştan sona gözetledin.' : puan >= 60 ? 'Kafileyi çoğu zaman gözetledin.' : 'Kafile birkaç kez gözünden kaçtı; bir daha denersen yüksekliği ve uzaklığı koru.';
    $('srSonMetin').innerHTML = `
<p>Surre kafilesi Üsküdar'a ulaştı. ${yorum}</p>
<table class="sr-tablo"><tbody>
<tr><td>Eşlik puanı (bantta geçen süre)</td><td>%${puan}</td></tr>
<tr><td>Kayık yolu (makette)</td><td>≈ ${v(d, 1)} km</td></tr>
<tr><td>Saatte ${KAYIK_HIZ} km ile geçiş</td><td>≈ ${v(dak)} dakika</td></tr>
<tr><td>Günde ${GUNLUK} km ile ${YOL_KM.toLocaleString('tr-TR')} km</td><td>≈ ${v(gun)} gün</td></tr></tbody></table>
<p class="sr-benz"><b>Hacca yetişmek:</b> Kafile Receb'in 12'si civarı yola çıkar, Zilhicce'nin ilk günlerindeki hacca yetişmesi gerekirdi. Hicrî takvimde 12 Receb'den 8 Zilhicce'ye yaklaşık ${GUN_HAC} gün vardır. ${v(gun)} günlük yolculuktan sonra kafilenin yolda dinlenmeye ve konaklamaya yaklaşık ${v(GUN_HAC - gun)} günü kalır.</p>
<p class="sr-ara"><b>Takvim:</b> Hicrî yıl Ay'a göre işler ve Miladî yıldan yaklaşık 11 gün kısadır; bu yüzden surrenin yola çıktığı gün her yıl Miladî takvimde biraz geriye kayar. Hicrî 1261 yılının 12 Receb'i, tablo hesabıyla 17 Temmuz 1845'e denk gelir.</p>
<details class="sr-detay"><summary>Surre alayı</summary>
<p>Surre, Osmanlı sultanlarının her yıl Mekke ve Medine'ye, oradaki halka ve hizmet edenlere gönderdiği para ve hediyelerdir. Kafile Receb ayında saraydan büyük bir törenle uğurlanırdı. Kara yoluyla gönderildiği dönemde Üsküdar'a geçilip yola oradan devam edilirdi. 1864'ten sonra surre Beşiktaş'tan vapurla, 1908'den sonra Haydarpaşa'dan trenle gönderildi; gönderim 1915'e kadar sürdü.</p>
<p class="sr-not">${NOT}</p></details>`;
    $('srSonKaynak').textContent = KAYNAK;
    $('srSonuc').hidden = false;
  }
  // 1845'te kafilenin yolu açık kalır: üstünde ev ve ağaç olmaz (istanbul.js I.kur çağırır; şehir kurulmadan önce)
  S.yerAyir = function (ist) {
    if (!BURADA() || !ist || !ist.P || !ist.bosBirak) return;
    const agacsiz = new Set(), an = (x, z) => Math.floor(x) * 100003 + Math.floor(z);
    for (const LL of [KARA_LL, USKUDAR_LL]) {
      const p = LL.map((q) => ist.P(q[0], q[1]));
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
        for (let k = 0; k <= n; k++) {
          const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
          ist.bosBirak(x, z, 4);
          for (let u = -4; u <= 4; u++) for (let w = -4; w <= 4; w++) if (u * u + w * w <= 16) agacsiz.add(an(x + u, z + w));
        }
      }
    }
    // park ağaçları da kafilenin ve halkın üstüne dikilmesin (istanbul-osm.js agacKur bakar)
    const once = ist.agacYok;
    ist.agacYok = (x, z) => agacsiz.has(an(x, z)) || !!(once && once(x, z));
  };
  S._sor = (n) => { const k = $('srSecenek'); if (!k) return; for (const b of k.children) if (b.textContent.includes(n)) { b.click(); return true; } };   // deneme için
  S._sonuc = sonucGoster;

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#srSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(14,30,22,.92);color:#fff;border-left:4px solid #d6ad4c;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#srSor button,#srKart button,#srSonuc button,#srSecim button{padding:9px 14px;background:#d6ad4c;color:#16130a;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#srKart button.ikinci,#srSonuc button.ikinci{background:#16291f;color:#eef0e4;border:1px solid #3d5c49}
#srKart,#srSonuc,#srSecim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0f2119;color:#eef0e4;border-left:4px solid #d6ad4c;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#srSecim{top:auto;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}
#srKart h3,#srSonuc h3,#srSecim h3{margin:0 0 6px;font-size:19px}
#srKart p,#srSonuc p,#srSecim p{margin:0 0 9px}
#srSecenek{display:flex;flex-direction:column;gap:8px}
#srSecimUyari{color:#ffd58a;min-height:1em}
.sr-benz{color:#f0d68e}
.sr-ara{color:#e1e4d6;font-size:13.5px}
.sr-not,.sr-kaynak{font-size:12.5px;opacity:.72}
.sr-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.sr-tablo td{padding:3px 6px;border-bottom:1px solid #2c4a39}
.sr-tablo td:last-child{text-align:right}
.sr-detay summary{cursor:pointer;color:#f0d68e;font-weight:700;margin:2px 0 8px}
.sr-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#srHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 24px);display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;background:rgba(14,30,22,.88);color:#fff;padding:8px 12px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:none;text-align:center}
#srPuan{font:800 16px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums;color:#f0d68e}
@media (max-width:520px),(max-height:560px){#srHud{font-size:12.5px;padding:6px 8px}#srSor{font-size:13.5px}#srSecim{bottom:calc(90px + env(safe-area-inset-bottom,0px));font-size:13.5px}}
#srSor[hidden],#srKart[hidden],#srSonuc[hidden],#srHud[hidden],#srSecim[hidden]{display:none}`;
    document.head.appendChild(st);
    const k = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; k.appendChild(e); return e; };
    yap(`<div id="srSor" hidden role="dialog" aria-label="Surre alayı"><span id="srSorYazi">Surre alayını izlemek ister misin?</span><button type="button" id="srSorEvet">Evet (H)</button></div>`);
    yap(`<div id="srKart" hidden role="dialog" aria-labelledby="srKartBas">
<h3 id="srKartBas">Surre alayı (1845)</h3>
<p>Osmanlı döneminde her yıl Receb ayında Mekke ve Medine'ye gönderilen para ve hediyeler (surre) büyük bir törenle saraydan uğurlanırdı. Kafile Topkapı'dan Sirkeci'ye yürür, kayıklarla Üsküdar'a geçerdi; yol boyunca halk toplanırdı.</p>
<p><b>Görevin:</b> 1845'e git ve kafileye havadan eşlik et. Develeri ürkütmeyecek kadar yüksekte, kafileyi gözden kaçırmayacak kadar yakında kal. Üsküdar'da iki soruyu çöz.</p>
<p class="sr-not">${KAYNAK}</p>
<div class="sr-dugmeler"><button type="button" id="srIsin">1845'e ışınlan</button><button type="button" class="ikinci" id="srVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="srSecim" hidden role="dialog" aria-labelledby="srSecimBas"><h3 id="srSecimBas">Soru</h3><p id="srSecimYazi"></p><div id="srSecenek"></div><p id="srSecimUyari"></p></div>`);
    yap(`<div id="srHud" hidden><span id="srHudMetin"></span><span id="srPuan">Eşlik %100</span></div>`);
    yap(`<div id="srSonuc" hidden role="dialog" aria-labelledby="srSonBas"><h3 id="srSonBas">Surre alayı</h3><div id="srSonMetin"></div><p class="sr-kaynak" id="srSonKaynak"></p><div class="sr-dugmeler"><button type="button" id="srTekrar">Yeniden eşlik et</button><button type="button" class="ikinci" id="srDevam">Uçmaya devam</button><button type="button" class="ikinci" id="srBugun">Bugüne dön</button></div></div>`);
    $('srSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); S.dugmeA(); });
    $('srIsin').addEventListener('click', () => S.isinlan());
    $('srVazgec').addEventListener('click', () => S.kartKapat());
    $('srTekrar').addEventListener('click', () => { $('srSonuc').hidden = true; S.kapiyaKoy('Bâb-ı Hümâyun önündesin.'); S.basla(); });
    $('srDevam').addEventListener('click', () => { $('srSonuc').hidden = true; });
    $('srBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'topkapi'); });
    if (window.OYKU) {   // telefonda kaydırılır, ✕ ile kapanır
      OYKU.sar($('srKart'), () => S.kartKapat(), 500);
      OYKU.sar($('srSonuc'), () => { $('srSonuc').hidden = true; }, 500);
      OYKU.sar($('srSecim'), () => { $('srSecim').hidden = true; if (faz === 'soru1' || faz === 'soru2') faz = 'bitti'; }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.SURRE = S;
})();
