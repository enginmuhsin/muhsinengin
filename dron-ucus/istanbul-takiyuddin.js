/* Maket İstanbul — TAKİYÜDDİN (Aralık 2026, sahibin "zaman yolculuğu" isteğinin üçüncü olayı; sahip "ölçüm görevi"ni seçti)
   Bugünkü Taksim'de, rasathanenin yaklaşık yerine gelen oyuncuya "Takiyüddin'e yardım etmek ister misin?" sorulur.
   Evet derse Kasım 1577 gecesine ışınlanır: Tophane sırtında yeni biten rasathane, gökte kuyruğu uzun bir kuyruklu yıldız.
   Görev: rasathanenin terasından kadranla iki şeyin yönünü ölçmek (kuyruklu yıldızın başı ve Üsküdar'daki Mihrimah Sultan
   Camii'nin minaresinde yanan kandil), sonra Galata Kulesi'ne uçup aynı ikisini yeniden ölçmek. Kandilin yönü değişir,
   kuyruklu yıldızınki değişmez: yakın şeyler yer değiştirince kayar, çok uzak şeyler kaymaz (paralaks). İki ölçüm ve
   aradaki uzaklıkla üçgen kurulur ve kandilin uzaklığı hesaplanır.
   Kaynaklar: TDV İslâm Ansiklopedisi, "Takıyyüddin er-Râsıd"; R. G. Hoşbaş ve A. Pırtı, "Biri Doğuda Diğeri Batıda, İki Rasathane,
   İki Rasıt ve Bir Kuyrukluyıldız", AKÜ FEMÜBİD 19 (2019). Rasathanenin tam yeri ve görünüşü bilinmez; maketteki yaklaşıktır.
   Kuyruklu yıldız gökte sonsuz uzakta durur (kamerayla birlikte taşınır), bu yüzden onun yönü hiç kaymaz.
   Ana betik bağlantıları HAZERFEN/LAGARI ile aynıdır: ölçüm bakışı açıkken kanatOyunu() → TAKIYUDDIN.adim / kamera / bitir. */
(function () {
  'use strict';
  const T = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI, DER = PI / 180;
  const YIL = 1577;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() >= 1577 && DONEM() <= 1579;   // rasathane 1577'de bitti, 22 Ocak 1580'de yıkıldı

  /* ---------------- yerler ---------------- */
  // rasathane: Tophane sırtı, bugünkü Taksim yakını (kaynak: Fransız Sarayı'nın bulunduğu yer); yeri yaklaşık
  const RLAT = 41.0351, RLON = 28.9840;
  let RX = 0, RZ = 0, RY = 0, yerTamam = false, kutuKoyuldu = false;
  const TERAS = 0.35;   // taş sekinin yüksekliği (birim; 1 birim = 10 m)
  function yerKur() {
    const ist = I(); if (!ist || !ist.P || yerTamam) return;
    const r = ist.P(RLAT, RLON); RX = r[0]; RZ = r[1]; RY = ist.zemin(RX, RZ).y;
    yerTamam = true;
  }
  // rasathane yalnız 1577–1579'da: arazi kurulmadan önce yerini düzle, çevresinde ev ve ağaç olmasın (istanbul.js I.kur çağırır)
  T.ACIK = 60;   // kandile bakış şeridinin boyu (birim)
  T.yerAyir = function (ist) {
    if (!BURADA() || !ist || !ist.P) return;
    const r = ist.P(RLAT, RLON), y = ist.dogalYuk ? ist.dogalYuk(r[0], r[1]) : 0;
    if (ist.duzle) ist.duzle(r[0], r[1], 4.5, 10, y);
    const K = ist.ctx && ist.ctx.KUTULAR;
    if (K) {   // seki ve kütüphane (çarpışma); çevresi ağaçsız (OSM ağaçları yapi işaretli kutulardan uzak durur)
      K.push({ x0: r[0] - 2.8, x1: r[0] + 2.8, z0: r[1] - 1.5, z1: r[1] + 2.7, y0: y - 0.5, ust: y + TERAS, ad: 'Takiyüddin Rasathanesi', yapi: 'takiyuddin' });
      K.push({ x0: r[0] - 2.7, x1: r[0] + 0.7, z0: r[1] - 2.95, z1: r[1] - 1.45, y0: y, ust: y + TERAS + 1.25, ad: 'Rasathane kütüphanesi', yapi: 'takiyuddin' });
      K.push({ x0: r[0] + 1.25, x1: r[0] + 2.75, z0: r[1] - 2.6, z1: r[1] - 1.4, y0: y, ust: y + TERAS + 0.9, ad: 'Rasathane alet evi', yapi: 'takiyuddin' });
      K.push({ x0: r[0] - 6, x1: r[0] + 6, z0: r[1] - 5, z1: r[1] + 6, y0: y - 0.5, ust: y - 0.05, ad: 'Rasathane bahçesi', yapi: 'takiyuddin' });
      kutuKoyuldu = true;
    }
    if (!ist.bosDortgen) return;
    ist.bosDortgen(r[0], r[1] + 0.2, 1, 0, 5, 5);
    // 1577'de Taksim sırtı şehrin dışında, bağ ve bahçe: rasathaneden Üsküdar'a bakış açık kalsın (evler kandili kapatmasın)
    const k = kandilYeri(), dx = k.x - r[0], dz = k.z - r[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, B = Math.min(T.ACIK, L * 0.6);
    ist.bosDortgen(r[0] + ux * B / 2, r[1] + uz * B / 2, ux, -uz, B / 2, 2.2);
    // Taksim Camii (2021) 1577'de yok
    const tc = ist.P(41.0370, 28.9841); ist.bosDortgen(tc[0], tc[1], 1, 0, 3.4, 3.4);
  };
  function galata() {
    const y = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER.galata;
    if (y && y.x != null) return { x: y.x, z: y.z, y: y.taban + 48.2 * y.olcek };
    return { x: -82.31, z: -108.73, y: 9.55 };
  }
  function kandilYeri() {   // Üsküdar Mihrimah Sultan Camii: Galata'ya bakan minarenin üst şerefesi (Ramazan gecesi kandiller yanıyor)
    if (kandilYeri.k) return kandilYeri.k;
    const y = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER.mihrimah;
    if (y && y.x != null) {
      // minareler yerelde (±13, 13), boy 44, iki şerefe: üst şerefe 0,70·44 + 0,05·44 (istanbul-yapilar.js minare())
      const c = Math.cos(y.aci), sn = Math.sin(y.aci), s = y.olcek;
      let en = null;
      for (const lx of [-13, 13]) {
        const lz = 13, x = y.x + (lx * c + lz * sn) * s, z = y.z + (-lx * sn + lz * c) * s;
        if (!en || x < en.x) en = { x, z, y: y.taban + 44 * 0.75 * s + 0.15 };
      }
      return (kandilYeri.k = en);
    }
    const p = I().P(41.02667, 29.01611); return { x: p[0], z: p[1], y: 5 };
  }

  /* ---------------- gök: kuyruklu yıldız ---------------- */
  // Kasım 1577 akşamı: güneybatıda, Yay burcunda, ufkun biraz üstünde; kuyruk Güneş'in ters yönüne, yukarı ve sola uzanır (yaklaşık)
  const KUY = { az: 233, alt: 15, kuyAz: 205, kuyAlt: 40 };
  function yon(az, alt) { return new THREE.Vector3(Math.sin(az * DER) * Math.cos(alt * DER), Math.sin(alt * DER), -Math.cos(az * DER) * Math.cos(alt * DER)); }
  function acilar(v) {   // vektör → {az (kuzeyden saat yönünde, 0–360), alt}
    const h = Math.hypot(v.x, v.z);
    let az = Math.atan2(v.x, -v.z) / DER; if (az < 0) az += 360;
    return { az, alt: Math.atan2(v.y, h) / DER };
  }
  function dokuYap(f) { const c = document.createElement('canvas'); c.width = c.height = 64; f(c.getContext('2d'), c); return new THREE.CanvasTexture(c); }
  let gok = null;
  function gokKur() {
    if (gok || typeof sahne === 'undefined') return;
    gok = new THREE.Group(); gok.renderOrder = 2;
    const R = 760, bas = yon(KUY.az, KUY.alt).multiplyScalar(R), son = yon(KUY.kuyAz, KUY.kuyAlt).multiplyScalar(R);
    const parilti = dokuYap((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(220,235,255,.85)'); g.addColorStop(0.55, 'rgba(160,190,255,.25)'); g.addColorStop(1, 'rgba(120,150,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    const basS = new THREE.Sprite(new THREE.SpriteMaterial({ map: parilti, transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending }));
    basS.position.copy(bas); basS.scale.setScalar(26); gok.add(basS);
    // kuyruklar: biri geniş ve sarımsı (toz), biri ince ve mavimsi (gaz); baştan uca saydamlaşan şerit
    const serit = (uc, gen0, gen1, renk, op) => {
      const d = uc.clone().sub(bas), dik = d.clone().cross(bas).normalize();
      const N = 14, pos = [], uv = [], ix = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, egri = Math.sin(t * PI) * 0.06 * d.length();
        const m = bas.clone().addScaledVector(d, t).addScaledVector(dik, egri * (op > 0.5 ? 0.2 : 1)).normalize().multiplyScalar(R);
        const w = gen0 + (gen1 - gen0) * t;
        pos.push(m.x + dik.x * w, m.y + dik.y * w, m.z + dik.z * w, m.x - dik.x * w, m.y - dik.y * w, m.z - dik.z * w);
        uv.push(0, t, 1, t);
        if (i < N) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = new THREE.ShaderMaterial({
        uniforms: { renk: { value: new THREE.Color(renk) }, op: { value: op } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'varying vec2 vU; uniform vec3 renk; uniform float op; void main(){ float k = 1.0 - abs(vU.x * 2.0 - 1.0); float a = pow(k, 1.6) * pow(1.0 - vU.y, 1.4) * op; gl_FragColor = vec4(renk * a, a); }',
        transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; gok.add(ms);
    };
    serit(son, 5, 58, '#ffe9b8', 0.55);
    serit(yon(KUY.kuyAz + 4, KUY.kuyAlt + 3).multiplyScalar(R), 3, 22, '#a9c8ff', 0.75);
    gok.traverse((o) => { o.frustumCulled = false; o.renderOrder = 2; });
    gok.visible = false; sahne.add(gok);
  }

  /* ---------------- görünüş: rasathane ---------------- */
  function malz(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0.05 }, o || {})); }
  let ras = null, isaret = null, kandil = null, hedefIsik = null, rasit = null;
  function kutuEkle(g, en, boy, der, x, y, z, m) { const k = new THREE.Mesh(new THREE.BoxGeometry(en, boy, der), m); k.position.set(x, y + boy / 2, z); g.add(k); return k; }
  function rasathaneYap() {
    // Şehinşahname minyatüründeki rasathaneden esinlenerek: taş seki üstünde aletler, arkada kütüphane ve rasıtların binası, yanda alet evi
    const g = new THREE.Group();
    const tas = malz('#cbbfa6'), tas2 = malz('#b7a98c'), kursun = malz('#8f99a1', { metalness: 0.3, roughness: 0.5 }), ahsap = malz('#6e4c2e'), pirinc = malz('#c9a24a', { metalness: 0.65, roughness: 0.35 }), koyu = malz('#3a3430');
    kutuEkle(g, 5.6, TERAS, 4.2, 0, 0, 0.6, tas2);   // seki
    // ana bina: kütüphane ve rasıtların odaları (iki kat, kurşun örtülü kubbeler)
    kutuEkle(g, 3.4, 1.25, 1.5, -1.0, TERAS, -2.2, tas);
    for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, PI * 2, 0, PI / 2), kursun); k.position.set(-2.3 + i * 0.86, TERAS + 1.25, -2.2); g.add(k); }
    const isikli = new THREE.MeshBasicMaterial({ color: '#f0c47a' });   // kütüphanede kandil ışığı
    for (let i = 0; i < 6; i++) for (const yk of [0.3, 0.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.04), (i + (yk > 0.5 ? 1 : 0)) % 3 ? isikli : koyu); p.position.set(-2.4 + i * 0.56, TERAS + yk, -1.43); g.add(p); }
    // alet evi (küçük bina)
    kutuEkle(g, 1.5, 0.9, 1.2, 2.0, TERAS, -2.0, tas);
    const cati = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.45, 4), kursun); cati.rotation.y = PI / 4; cati.scale.set(1, 1, 0.8); cati.position.set(2.0, TERAS + 1.12, -2.0); g.add(cati);
    // halkalı küre (zâtü'l-halak): iç içe halkalar, ayak üstünde
    const kure = new THREE.Group(); kure.position.set(-1.3, TERAS + 0.55, -0.2);
    for (const [rx, ry, r] of [[0, 0, 0.42], [PI / 2, 0, 0.42], [PI / 2, PI / 2, 0.38], [0.72, 0, 0.36]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 6, 40), pirinc); h.rotation.set(rx, ry, 0); kure.add(h); }
    g.add(kure); kutuEkle(g, 0.1, 0.2, 0.1, -1.3, TERAS, -0.2, ahsap);
    // duvar kadranı (meridyen doğrultusunda taş duvar, üstünde pirinç çeyrek yay)
    kutuEkle(g, 0.12, 0.95, 1.1, -2.4, TERAS, 0.5, tas);
    const yay = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 6, 30, PI / 2), pirinc); yay.rotation.y = PI / 2; yay.position.set(-2.33, TERAS + 0.05, 1.0); g.add(yay);
    const alidat = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.92, 0.03), pirinc); alidat.position.set(-2.32, TERAS + 0.5, 0.75); alidat.rotation.x = 0.55; g.add(alidat);
    // paralaks cetveli (uzun ahşap cetvel)
    kutuEkle(g, 0.06, 1.3, 0.06, 2.3, TERAS, 0.2, ahsap);
    const cet = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.2, 0.05), ahsap); cet.position.set(2.3, TERAS + 1.0, -0.15); cet.rotation.x = 0.6; g.add(cet);
    // Takiyüddin: kadranın yanında, sarıklı
    rasit = new THREE.Group();
    const ent = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.42, 10), malz('#2f4f6a')); ent.position.y = 0.21; rasit.add(ent);
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), malz('#d8a985')); bas.position.y = 0.49; rasit.add(bas);
    const sarik = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), malz('#f3efe4')); sarik.scale.set(1, 0.75, 1); sarik.position.y = 0.56; rasit.add(sarik);
    rasit.position.set(0.9, TERAS, 1.3); rasit.rotation.y = -2.4; g.add(rasit);
    // fener (teras köşesi, gece sıcak ışık)
    const fen = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcf87' })); fen.position.set(-2.6, TERAS + 0.5, 2.6); g.add(fen);
    return g;
  }
  function isaretYap() {   // bugünkü haritada: rasathanenin yaklaşık yerinde turuncu ışık sütunu
    const g = new THREE.Group();
    const isik = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    isik.position.y = 13; g.add(isik); g.userData.isik = isik;
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffb04a' })); h.rotation.x = PI / 2; h.position.y = 0.15; g.add(h);
    return g;
  }
  function kandilYap() {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dokuYap((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.3, 'rgba(255,190,90,.8)'); g.addColorStop(1, 'rgba(255,150,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, sizeAttenuation: false,
    }));
    s.scale.setScalar(0.028); return s;   // uzaktan da seçilsin: ekranda hep aynı boyda
  }
  function gorselKur() {
    if (ras || isaret) return;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !I() || !I().P) return;
    yerKur();
    if (BURADA()) {
      ras = rasathaneYap(); ras.position.set(RX, RY, RZ); sh.add(ras);
      if (typeof KUTULAR !== 'undefined' && !kutuKoyuldu) {
        KUTULAR.push({ x0: RX - 2.8, x1: RX + 2.8, z0: RZ - 1.5, z1: RZ + 2.7, y0: RY - 0.5, ust: RY + TERAS, ad: 'Takiyüddin Rasathanesi' });
        KUTULAR.push({ x0: RX - 2.7, x1: RX + 0.7, z0: RZ - 2.95, z1: RZ - 1.45, y0: RY, ust: RY + TERAS + 1.25, ad: 'Rasathane kütüphanesi' });
      }
      const k = kandilYeri(); kandil = kandilYap(); kandil.position.set(k.x, k.y, k.z); sh.add(kandil);
      gokKur();
      const G = galata();
      hedefIsik = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.0, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
      hedefIsik.position.set(G.x, G.y + 15, G.z); hedefIsik.visible = false; sh.add(hedefIsik);
    } else {
      isaret = isaretYap(); isaret.position.set(RX, RY, RZ); sh.add(isaret);
    }
  }

  /* ---------------- görev durumu ---------------- */
  // adim: null | 'rasathane' (terasta ölç) | 'galata' (Galata'ya uç ve ölç) | 'bitti'
  const OLCUM = { rasathane: {}, galata: {} };
  let adim = null, istasyon = null, sira = 0, bakis = { az: 233, alt: 12 }, basili = 0, kamP = null;
  const HEDEF = ['yildiz', 'kandil'];
  const HEDEF_AD = { yildiz: 'kuyruklu yıldızın başı', kandil: 'Mihrimah Sultan Camii minaresindeki kandil' };
  T.sor = false;
  T.mesgul = () => !!adim && adim !== 'bitti';
  function istasyonNokta(ad) {
    if (ad === 'rasathane') return new THREE.Vector3(RX + 0.4, RY + TERAS + 0.28, RZ + 2.3);
    return uc ? uc.poz.clone().add(new THREE.Vector3(0, 0.3, 0)) : new THREE.Vector3();   // kule balkonunda korkuluğun üstünden bak
  }
  function hedefYon(h, P) {   // istasyon P'den hedefe birim vektör
    if (h === 'yildiz') return yon(KUY.az, KUY.alt);
    const k = kandilYeri(); return new THREE.Vector3(k.x - P.x, k.y - P.y, k.z - P.z).normalize();
  }
  function yakinRas(p) { return p && Math.hypot(p.x - RX, p.z - RZ) < 4.2 && p.y < RY + 10; }
  function yakinGalata(p) { const G = galata(); return p && Math.hypot(p.x - G.x, p.z - G.z) < 3.4 && p.y > G.y - 0.8 && p.y < G.y + 5; }
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }

  T.her = function (dt, p) {
    if (!ras && !isaret && I() && I().P) gorselKur();
    if (BURADA() && typeof geceAcik !== 'undefined' && !geceAcik && typeof zamanUygula === 'function') zamanUygula(true);   // Kasım 1577 gecesi
    if (gok) { gok.visible = BURADA() && (typeof geceAcik === 'undefined' || geceAcik); if (typeof kamera !== 'undefined') gok.position.copy(kamera.position); }
    if (isaret) { isaret.userData.isik.material.opacity = 0.1 + 0.06 * Math.sin(performance.now() / 420); }
    if (kandil) kandil.material.opacity = 0.8 + 0.2 * Math.sin(performance.now() / 160);
    if (hedefIsik) hedefIsik.visible = adim === 'galata';
    if (T.aktif) { T.sor = false; sorGoster(false); return; }
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('tkKart'); if (!kart) return;
    const kartlar = kart.hidden && $('tkSonuc').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    let sor = false;
    if (bos && kartlar && yavas()) {
      if (!BURADA()) sor = yakinRas(p);
      else if (adim === 'rasathane' || adim === null) sor = yakinRas(p);
      else if (adim === 'galata') sor = yakinGalata(p);
    }
    if (sor !== T.sor) { T.sor = sor; sorGoster(sor); }
    if (adim === 'galata') gorevHud(p);
  };
  function sorGoster(v) {
    const s = $('tkSor'); if (!s) return;
    s.hidden = !v;
    if (v) $('tkSorYazi').textContent = !BURADA() ? 'Takiyüddin\'e yardım etmek ister misin?' : adim === 'galata' ? 'Galata Kulesi\'ndesin: yeniden ölç' : 'Kadranla ölçmeye başla';
  }
  T.kartAc = function () { if (T.aktif) return; sorGoster(false); T.sor = false; $('tkKart').hidden = false; };
  T.kartKapat = function () { $('tkKart').hidden = true; };
  T.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'takiyuddin'); };
  T.terasaKoy = function (msg) {
    if (typeof dronuKoy !== 'function') return;
    yerKur();
    const x = RX + 0.4, z = RZ + 2.3;
    dronuKoy(x, (BURADA() ? RY + TERAS : (typeof zeminY === 'function' ? zeminY(x, z, RY + 20) : RY)) + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, KUY.az * DER - PI, msg || '');
  };
  // görevi başlat (1577'de): ilk istasyon rasathane terası
  T.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    OLCUM.rasathane = {}; OLCUM.galata = {}; adim = 'rasathane';
    $('tkSonuc').hidden = true; $('tkKart').hidden = true;
    bakisAc('rasathane');
  };
  function bakisAc(ad) {
    if (typeof uc === 'undefined' || !uc) return;
    istasyon = { ad, P: istasyonNokta(ad) };
    sira = HEDEF.findIndex((h) => !OLCUM[ad][h]); if (sira < 0) sira = 0;
    bakis = { az: ad === 'rasathane' ? 200 : 150, alt: 8 };
    uc.hiz.set(0, 0, 0); uc.gaz = 0;
    T.aktif = true; kamP = null;
    $('tkBakis').hidden = false; $('tkHud').hidden = true; sorGoster(false);
    document.body.classList.add('hazerfen', 'takiyuddin');
    bakisYaz();
  }
  function bakisKapat() {
    T.aktif = false; istasyon = null;
    $('tkBakis').hidden = true;
    document.body.classList.remove('hazerfen', 'takiyuddin');
  }
  T.bitir = function () {   // çıkış tuşu: ölçüm bakışını kapat (görev kalır)
    if (!T.aktif) return;
    bakisKapat();
    if (adim === 'galata') $('tkHud').hidden = false;
  };
  T.dugmeA = function () {   // H / oyun kolu A
    if (T.aktif) { kaydet(); return true; }
    if (!$('tkSonuc').hidden) { $('tkSonuc').hidden = true; return true; }
    if (!$('tkKart').hidden) { T.isinlan(); return true; }
    if (T.sor) {
      if (!BURADA()) T.kartAc();
      else if (adim === 'galata') bakisAc('galata');
      else T.basla();
      return true;
    }
    return false;
  };
  function sapma(h) {   // bakış ile hedef arasındaki açı (derece)
    const d = yon(bakis.az, bakis.alt), v = hedefYon(h, istasyon.P);
    return Math.acos(Math.max(-1, Math.min(1, d.dot(v)))) / DER;
  }
  function kaydet() {
    if (!istasyon) return;
    const h = HEDEF[sira];
    if (sapma(h) > 0.6) { if (typeof bildir === 'function') bildir('Artı işaretini ' + HEDEF_AD[h] + ' üstüne getir.', 1600); return; }
    const a = acilar(hedefYon(h, istasyon.P));
    OLCUM[istasyon.ad][h] = { az: Math.round(a.az * 10) / 10, alt: Math.round(a.alt * 10) / 10, P: istasyon.P.clone() };
    if (typeof bildir === 'function') bildir('Kaydedildi: yön ' + virgul(a.az) + '°, yükseklik ' + virgul(a.alt) + '°', 1800);
    sira = HEDEF.findIndex((x) => !OLCUM[istasyon.ad][x]);
    if (sira >= 0) { bakisYaz(); return; }
    if (istasyon.ad === 'rasathane') {
      bakisKapat(); adim = 'galata'; $('tkHud').hidden = false;
      if (typeof bildir === 'function') bildir('İki ölçüm tamam. Şimdi Galata Kulesi\'nin balkonuna uç (sarı ışık).', 3200);
    } else { bakisKapat(); adim = 'bitti'; $('tkHud').hidden = true; sonucGoster(); }
  }
  const virgul = (x, n = 1) => x.toFixed(n).replace('.', ',');

  T.adim = function (dt) {
    if (!istasyon) return;
    const g = typeof girdi !== 'undefined' ? girdi : { pitch: 0, roll: 0, yaw: 0 };
    const yatay = Math.max(-1, Math.min(1, (g.roll || 0) + (g.yaw || 0))), dikey = g.pitch || 0;
    basili = Math.abs(yatay) > 0.05 || Math.abs(dikey) > 0.05 ? basili + dt : 0;
    const hiz = 3 + 32 * Math.min(1, basili / 1.6);   // önce yavaş (ince ayar), basılı tuttukça hızlanır
    bakis.az = (bakis.az + yatay * hiz * dt + 360) % 360;
    bakis.alt = Math.max(-25, Math.min(80, bakis.alt + dikey * hiz * dt));
    if (uc) { uc.hiz.set(0, 0, 0); uc.gaz = 0; }
    bakisYaz();
  };
  T.kamera = function () {
    if (!istasyon) return;
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    kamera.position.copy(istasyon.P);
    const d = yon(bakis.az, bakis.alt);
    kamera.lookAt(istasyon.P.x + d.x, istasyon.P.y + d.y, istasyon.P.z + d.z);
    kamera.fov = 46; kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  T.figurPoz = () => null;

  /* ---------------- gösterge ---------------- */
  function bakisYaz() {
    if (!istasyon) return;
    const h = HEDEF[sira], s = sapma(h), v = acilar(hedefYon(h, istasyon.P));
    $('tkYon').textContent = virgul(bakis.az) + '°';
    $('tkYuk').textContent = virgul(bakis.alt) + '°';
    $('tkHedef').textContent = (istasyon.ad === 'rasathane' ? 'Rasathane terası' : 'Galata Kulesi') + ' · ' + (sira + 1) + '/2: ' + HEDEF_AD[h];
    let ipucu;
    if (s <= 0.6) ipucu = 'Hedefte! Kaydetmek için H ya da A.';
    else {
      let daz = v.az - bakis.az; if (daz > 180) daz -= 360; if (daz < -180) daz += 360;
      const dalt = v.alt - bakis.alt;
      if (Math.abs(daz) > Math.abs(dalt)) ipucu = (daz > 0 ? 'Sağa dön (→)' : 'Sola dön (←)'); else ipucu = (dalt > 0 ? 'Yukarı bak (↑)' : 'Aşağı bak (↓)');
      if (s < 4) ipucu += ': çok yaklaştın, kısa kısa bas.';
    }
    $('tkIpucu').textContent = ipucu;
    $('tkArti').classList.toggle('hedefte', s <= 0.6);
  }
  function gorevHud(p) {
    const G = galata(), m = Math.round(Math.hypot(p.x - G.x, p.z - G.z) * 10);
    $('tkHudMetin').textContent = 'Galata Kulesi\'nin balkonuna uç (sarı ışık): ' + (m > 1000 ? virgul(m / 1000, 2) + ' km' : m + ' m');
  }

  /* ---------------- sonuç: üçgen ve paralaks ---------------- */
  const KAYNAK = 'Kaynaklar: TDV İslâm Ansiklopedisi, "Takıyyüddin er-Râsıd"; R. G. Hoşbaş ve A. Pırtı, "Biri Doğuda Diğeri Batıda, İki Rasathane, İki Rasıt ve Bir Kuyrukluyıldız" (AKÜ FEMÜBİD, 2019). Rasathanenin maketteki yeri ve görünüşü yaklaşıktır; kuyruklu yıldızın gökteki yeri de yaklaşıktır.';
  const YIKILIS = 'Rasathanenin sonu: Takiyüddin kuyruklu yıldızı doğu seferi için hayra yormuştu. Sonraki yıllarda rasathanenin karşıtları çoğaldı; 22 Ocak 1580\'de Şeyhülislâm Kadızâde Ahmed Şemseddin Efendi\'nin fetvası ve III. Murad\'ın emriyle aletleriyle birlikte yıktırıldı. Yıkımı Kaptan-ı Derya Kılıç Ali Paşa yaptırdı. Tarihçiler asıl nedenin saraydaki siyasi çekişmeler olduğunu söyler. Takiyüddin\'in gözlemleri ve kitapları ise bugüne ulaştı.';
  function farkAz(a, b) { let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
  T.hesap = function () {   // sonuç sayıları (test için de)
    const A = OLCUM.rasathane, B = OLCUM.galata; if (!A.kandil || !B.kandil || !A.yildiz || !B.yildiz) return null;
    const PA = A.kandil.P, PB = B.kandil.P;
    const taban = Math.hypot(PB.x - PA.x, PB.z - PA.z) * 10;   // metre
    const abYon = acilar(new THREE.Vector3(PB.x - PA.x, 0, PB.z - PA.z)).az, baYon = (abYon + 180) % 360;
    const a = Math.abs(farkAz(abYon, A.kandil.az)), b = Math.abs(farkAz(baYon, B.kandil.az));
    const kayma = Math.abs(farkAz(A.kandil.az, B.kandil.az)), c = 180 - a - b;
    const uzak = taban * Math.sin(b * DER) / Math.sin(c * DER);
    const k = kandilYeri(), gercek = Math.hypot(k.x - PA.x, k.z - PA.z) * 10;
    const yKayma = Math.abs(farkAz(A.yildiz.az, B.yildiz.az)), yAlt = Math.abs(A.yildiz.alt - B.yildiz.alt);
    const enAz = taban / Math.tan(0.1 * DER);
    return { taban, a, b, c, kayma, uzak, gercek, yKayma, yAlt, enAz };
  };
  function km(m) { return m >= 1000 ? virgul(m / 1000, m >= 100000 ? 0 : 2) + ' km' : Math.round(m) + ' m'; }
  function sonucGoster() {
    if (window.IHA) IHA.basari('zaman:takiyuddin', 'Takiyüddin rasathanesi (1577)');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const A = OLCUM.rasathane, B = OLCUM.galata, h = T.hesap(); if (!h) return;
    const satir = (ad, x) => `<tr><td>${ad}</td><td>${virgul(x.az)}°</td><td>${virgul(x.alt)}°</td></tr>`;
    $('tkSonMetin').innerHTML = `
<table class="tk-tablo"><thead><tr><th></th><th>Yön</th><th>Yükseklik</th></tr></thead><tbody>
<tr class="tk-ara"><td colspan="3">Kuyruklu yıldızın başı</td></tr>${satir('Rasathane', A.yildiz)}${satir('Galata Kulesi', B.yildiz)}
<tr class="tk-ara"><td colspan="3">Mihrimah Sultan Camii kandili</td></tr>${satir('Rasathane', A.kandil)}${satir('Galata Kulesi', B.kandil)}
</tbody></table>
<p>Rasathane ile Galata Kulesi arası (taban) <b>${km(h.taban)}</b>. Bu kadar yer değiştirince kandilin yönü <b>${virgul(h.kayma)}°</b> kaydı, kuyruklu yıldızınki <b>${virgul(h.yKayma)}°</b>.</p>
<p><b>Üçgen:</b> Rasathanede tabanla kandil arasındaki açı ${virgul(h.a)}°, Galata'da ${virgul(h.b)}°. Üçüncü açı 180° − ${virgul(h.a)}° − ${virgul(h.b)}° = <b>${virgul(h.c)}°</b>; bu, kandilin yönündeki kaymanın ta kendisi. Sinüs kuralıyla kandil rasathaneden <b>${km(h.uzak)}</b> uzakta çıkar (haritada ${km(h.gercek)}).</p>
<p><b>Kuyruklu yıldız:</b> Yönü hiç kaymadı. Kadran 0,1°'ye kadar okunuyor; yön 0,1° kaysaydı bile kuyruklu yıldız en az ${km(h.enAz)} uzakta olurdu. Demek ki bulutların ve havanın içinde değil, çok daha uzakta. Aynı yıllarda Danimarka'da Tycho Brahe de paralaksla bu kuyruklu yıldızın Ay'dan da uzakta olduğunu gösterdi.</p>
<p class="tk-benz">Başparmağını gözünün önüne tut, bir sol gözünü bir sağ gözünü kapat: parmak zıplar, uzaktaki dağ yerinden kıpırdamaz. Kandil parmak, kuyruklu yıldız dağ.</p>
<p class="tk-yikilis">${YIKILIS}</p>`;
    $('tkSonKaynak').textContent = KAYNAK;
    $('tkSonuc').hidden = false;
  }
  T._durum = () => ({ adim, istasyon: istasyon && istasyon.ad, sira, bakis, OLCUM, RX, RZ, RY, aktif: T.aktif });
  T._hedefAci = (h) => istasyon ? acilar(hedefYon(h, istasyon.P)) : null;
  T._bak = (az, alt) => { bakis.az = az; bakis.alt = alt; bakisYaz(); };

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#tkSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(10,16,30,.9);color:#fff;border-left:4px solid #8fb4ff;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#tkSor button,#tkKart button,#tkSonuc button{padding:9px 14px;background:#8fb4ff;color:#0b1430;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#tkKart button.ikinci,#tkSonuc button.ikinci{background:#16203a;color:#fff;border:1px solid #2c3b61}
#tkKart,#tkSonuc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0b1224;color:#fff;border-left:4px solid #8fb4ff;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#tkKart h3,#tkSonuc h3{margin:0 0 6px;font-size:19px}
#tkKart p,#tkSonuc p{margin:0 0 9px}
.tk-benz{color:#c9dbff}
.tk-yikilis{color:#e9cf9a;border-left:2px solid #c9963f;padding-left:8px;font-size:13.5px}
.tk-kaynak{font-size:12.5px;opacity:.7}
.tk-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.tk-tablo td,.tk-tablo th{padding:3px 6px;text-align:right;border-bottom:1px solid #1f2b4a}
.tk-tablo td:first-child,.tk-tablo th:first-child{text-align:left}
.tk-tablo .tk-ara td{text-align:left;color:#8fb4ff;font-weight:700;padding-top:7px}
.tk-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#tkBakis{position:absolute;inset:0;z-index:12;pointer-events:none}
#tkArti{position:absolute;left:50%;top:50%;width:46px;height:46px;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.75);border-radius:50%}
#tkArti::before,#tkArti::after{content:'';position:absolute;background:rgba(255,255,255,.85)}
#tkArti::before{left:50%;top:-14px;bottom:-14px;width:2px;transform:translateX(-50%)}
#tkArti::after{top:50%;left:-14px;right:-14px;height:2px;transform:translateY(-50%)}
#tkArti.hedefte{border-color:#7dff9a}#tkArti.hedefte::before,#tkArti.hedefte::after{background:#7dff9a}
#tkPano{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));background:rgba(10,16,30,.85);color:#fff;padding:8px 14px;border-radius:3px;text-align:center;font:600 14px/1.35 inherit;min-width:min(420px,calc(100% - 24px))}
#tkPano .tk-olcu{display:flex;gap:18px;justify-content:center;font-size:20px;font-variant-numeric:tabular-nums}
#tkPano small{display:block;font-weight:400;opacity:.75;font-size:12px}
#tkIpucu{color:#c9dbff;font-size:13.5px}
#tkDokun{position:absolute;left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(28px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;pointer-events:auto}
#tkDokun button{min-width:128px;padding:13px 18px;background:#8fb4ff;color:#0b1430;border:0;font:700 16px/1.2 inherit;cursor:pointer;border-radius:4px;box-shadow:0 6px 18px rgba(0,0,0,.4);touch-action:manipulation}
#tkDokun button.ikinci{background:rgba(10,16,30,.85);color:#fff;border:1px solid #2c3b61;font-size:14px;padding:10px 14px}
@media (max-height:560px),(max-width:520px){#tkPano{font-size:12.5px;padding:6px 10px}#tkPano .tk-olcu{font-size:17px}#tkPano>small:last-child{display:none}}
#tkHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));background:rgba(10,16,30,.85);color:#fff;padding:8px 14px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:none}
#tkSor[hidden],#tkKart[hidden],#tkSonuc[hidden],#tkBakis[hidden],#tkHud[hidden],#tkKart [hidden]{display:none}
body.takiyuddin #donemRozet{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="tkSor" hidden role="dialog" aria-label="Takiyüddin"><span id="tkSorYazi">Takiyüddin'e yardım etmek ister misin?</span><button type="button" id="tkSorEvet">Evet (H)</button></div>`);
    yap(`<div id="tkKart" hidden role="dialog" aria-labelledby="tkKartBas">
<h3 id="tkKartBas">Takiyüddin Rasathanesi (1577)</h3>
<p>Burası, Osmanlı'nın baş müneccimi Takiyüddin'in III. Murad'ın izniyle kurduğu İstanbul Rasathanesi'nin yaklaşık yeri. Tophane sırtındaki rasathanede bir kütüphane ve o güne kadar görülmemiş büyüklükte aletler vardı: halkalı küre, duvar kadranı, paralaks cetveli. Takiyüddin'in gözlem saati saniyeyi bile gösterebiliyordu.</p>
<p>Kasım 1577'de, Ramazan ayında, gökte kuyruğu uzun bir kuyruklu yıldız belirdi. Şehinşahname'ye göre 40 gün gökte kaldı ve Yay burcunda göründü.</p>
<p><b>Görevin:</b> 1577 gecesine git, rasathanenin terasından kadranla kuyruklu yıldızın ve Üsküdar'daki bir minare kandilinin yönünü ölç. Sonra Galata Kulesi'ne uçup ikisini yeniden ölç. Hangisinin yönü kayacak?</p>
<p class="tk-benz">Başparmağını gözünün önüne tutup bir gözünü, sonra öbürünü kapat: parmak zıplar, uzaktaki dağ zıplamaz. Gökbilimciler buna paralaks der.</p>
<p class="tk-kaynak">${KAYNAK}</p>
<div class="tk-dugmeler"><button type="button" id="tkIsin">1577'ye ışınlan</button><button type="button" class="ikinci" id="tkVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="tkBakis" hidden><div id="tkArti"></div><div id="tkPano"><small id="tkHedef"></small><div class="tk-olcu"><span><small>Yön</small><span id="tkYon">–</span></span><span><small>Yükseklik</small><span id="tkYuk">–</span></span></div><div id="tkIpucu"></div><small>← → yön, ↑ ↓ yükseklik · H / A: kaydet · çıkış: bakışı kapat</small></div><div id="tkDokun"><button type="button" id="tkKaydet">Kaydet</button><button type="button" class="ikinci" id="tkBakisKapat">Bakışı kapat</button></div></div>`);
    yap(`<div id="tkHud" hidden><span id="tkHudMetin"></span></div>`);
    yap(`<div id="tkSonuc" hidden role="dialog" aria-labelledby="tkSonBas"><h3 id="tkSonBas">Paralaksı buldun!</h3><div id="tkSonMetin"></div><p class="tk-kaynak" id="tkSonKaynak"></p><div class="tk-dugmeler"><button type="button" id="tkTekrar">Yeniden ölç</button><button type="button" class="ikinci" id="tkDevam">Uçmaya devam</button><button type="button" class="ikinci" id="tkBugun">Bugüne dön</button></div></div>`);
    $('tkSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); T.dugmeA(); });
    $('tkIsin').addEventListener('click', () => T.isinlan());
    $('tkVazgec').addEventListener('click', () => T.kartKapat());
    $('tkTekrar').addEventListener('click', () => { $('tkSonuc').hidden = true; T.terasaKoy('Rasathane terasındasın.'); T.basla(); });
    $('tkDevam').addEventListener('click', () => { $('tkSonuc').hidden = true; });
    $('tkBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'taksim'); });
    $('tkKaydet').addEventListener('click', (e) => { e.currentTarget.blur(); if (T.aktif) kaydet(); });   // dokunmatik ekranda H tuşu yok
    $('tkBakisKapat').addEventListener('click', (e) => { e.currentTarget.blur(); T.bitir(); });
    if (window.OYKU) { OYKU.sar($('tkKart'), () => T.kartKapat(), 500); OYKU.sar($('tkSonuc'), () => { $('tkSonuc').hidden = true; }, 500); }   // telefonda kaydırılır, ✕ ile kapanır
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.TAKIYUDDIN = T;
})();
