/* Maket İstanbul — İFTAR TOPU (Aralık 2026, sahibin seçtiği dört yeni zaman yolculuğundan biri)
   Bugünkü haritada Tophane sahilindeki altın halkaya konan oyuncuya "İftar topunu duymak ister misin?" sorulur.
   Evet derse 1870 Ramazanı'na ışınlanır. Dron Tophane'deki toptan uzak bir gözcü yerine (Sarayburnu, Kız Kulesi,
   Üsküdar ya da Kadıköy) konur. Akşam ezanı vakti top atılır: ışık hemen görünür, ses ise havada saniyede
   330-340 metre yol aldığı için birkaç saniye sonra gelir. Oyuncu ışığı görünce kronometreyi başlatır, sesi duyunca
   durdurur ve yol = hız × süre ile topun uzaklığını hesaplar. Sesin gecikmesi oyunda gerçekten uygulanır.
   Kaynaklar: Küre Ansiklopedisi, "Ramazan Topu" (ikincil kaynak: 19. yüzyıl İstanbul'unda atış yerleri arasında
   Tophane, Selimiye, Seraskerlik kapısı; geleneğin Mısır'da başladığı anlatısı rivayettir).
   Ses hızı: kuru havada yaklaşık 331 + 0,6 × sıcaklık (°C) m/sn (fizik ders kitaplarındaki yaklaşık formül).
   1287 yılının Ramazan ayı tablo hesabıyla 25 Kasım - 24 Aralık 1870'e denk gelir (bir gün oynayabilir).
   Ana betik bağlantıları: IST bloğu → IFTAR.her(dt, p), tuş H ve oyun kolu A → IFTAR.dugmeA(). */
(function () {
  'use strict';
  const F = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1870;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() === YIL;
  const sim = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

  /* ---------------- yerler ---------------- */
  const TOP_LL = [41.0270, 28.9847];   // Tophane sahili, Nusretiye Camii'nin deniz tarafı (maketteki yer yaklaşık)
  const GOZCU = [   // gözcü yerleri: yakından uzağa
    { ad: 'Sarayburnu', ll: [41.0163, 28.9862] },
    { ad: 'Kız Kulesi', ll: [41.02111, 29.00406] },
    { ad: 'Üsküdar İskelesi', ll: [41.0268, 29.0148] },
    { ad: 'Kadıköy sahili', ll: [40.9932, 29.0268] },
  ];
  let TX = 0, TZ = 0, TY = 0, KN = [0, -1], KD = [1, 0], yerTamam = false;
  function yerKur() {
    if (yerTamam) return true;
    const ist = I(); if (!ist || !ist.P || !ist.zemin) return false;
    const t = ist.P(...TOP_LL); TX = t[0]; TZ = t[1]; TY = ist.zemin(TX, TZ).y;
    const a = ist.P(41.0118, 28.9638), n = ist.P(41.0218, 28.9638), e = ist.P(41.0118, 28.9738);
    const ln = Math.hypot(n[0] - a[0], n[1] - a[1]), le = Math.hypot(e[0] - a[0], e[1] - a[1]);
    KN = [(n[0] - a[0]) / ln, (n[1] - a[1]) / ln]; KD = [(e[0] - a[0]) / le, (e[1] - a[1]) / le];
    for (const g of GOZCU) { const p = ist.P(...g.ll); g.x = p[0]; g.z = p[1]; }
    yerTamam = true; return true;
  }
  function aci(dx, dz) { let d = Math.atan2(dx * KD[0] + dz * KD[1], dx * KN[0] + dz * KN[1]) * 180 / PI; if (d < 0) d += 360; return d; }
  const YONLER = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
  const yonAdi = (d) => YONLER[Math.round(d / 45) % 8];
  const burunAci = () => (typeof uc !== 'undefined' && uc ? aci(-Math.sin(uc.yaw), -Math.cos(uc.yaw)) : 0);
  const farkAci = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const OLCEK = () => (I() && I().OLCEK) || 10;

  /* ---------------- görünüş ---------------- */
  // Maketteki top ve siper uzaktan seçilsin diye 3 kat büyük çizildi (kartta yazar).
  const B = 3 / 10;   // 1 m gerçek boy = 0,1 birim; 3 kat büyük
  let batarya = null, namlu = [], parlama = null, hale = null, isik = null, duman = [], isaret = null;
  function bataryaYap() {
    const g = new THREE.Group(); g.position.set(TX, TY, TZ);
    g.rotation.y = Math.atan2(KN[0], KN[1]);   // namlular güneye, denize bakar (yerel -z → dünyada -kuzey)
    const tas = new THREE.MeshStandardMaterial({ color: '#b9ab92', roughness: 0.95 });
    const tunc = new THREE.MeshStandardMaterial({ color: '#7d5a2c', metalness: 0.55, roughness: 0.45 });
    const ahsap = new THREE.MeshStandardMaterial({ color: '#5a3c22', roughness: 0.9 });
    // alçak taş siper (önde) ve döşeme
    const zemin = new THREE.Mesh(new THREE.BoxGeometry(14 * B, 0.4 * B, 8 * B), tas); zemin.position.y = 0.2 * B; g.add(zemin);
    const siper = new THREE.Mesh(new THREE.BoxGeometry(14 * B, 1.2 * B, 1 * B), tas); siper.position.set(0, 0.9 * B, -3.5 * B); g.add(siper);
    for (const sx of [-3, 3]) {   // iki top, ahşap kundak ve tekerlekler
      const k = new THREE.Group(); k.position.set(sx * B, 0.4 * B, 0);
      const kundak = new THREE.Mesh(new THREE.BoxGeometry(1.4 * B, 0.7 * B, 2.6 * B), ahsap); kundak.position.y = 0.55 * B; k.add(kundak);
      for (const tx of [-0.8, 0.8]) for (const tz of [-0.8, 0.8]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * B, 0.45 * B, 0.2 * B, 12), ahsap); t.rotation.z = PI / 2; t.position.set(tx * B, 0.45 * B, tz * B); k.add(t);
      }
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * B, 0.42 * B, 3.2 * B, 14), tunc);
      n.rotation.x = PI / 2 - 0.12; n.position.set(0, 1.15 * B, -0.7 * B); k.add(n);
      const agiz = new THREE.Object3D(); agiz.position.set(0, 1.15 * B + Math.sin(0.12) * 1.6 * B, -0.7 * B - 1.6 * B); k.add(agiz);
      namlu.push(agiz); g.add(k);
    }
    // bayrak direği ve kırmızı bayrak (ay yıldızlı bayrak 1844'ten beri kullanılıyordu)
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * B, 0.1 * B, 9 * B, 6), ahsap); direk.position.set(6 * B, 4.5 * B, 2 * B); g.add(direk);
    const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(3 * B, 2 * B), new THREE.MeshStandardMaterial({ color: '#c8202a', roughness: 0.8, side: THREE.DoubleSide }));
    bayrak.position.set(6 * B + 1.5 * B, 8 * B, 2 * B); g.add(bayrak);
    // topçu: fitili tutan bir asker (basit)
    const er = new THREE.Group(); er.position.set(-1.6 * B, 0.4 * B, 1.2 * B);
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * B, 0.36 * B, 1.3 * B, 8), new THREE.MeshStandardMaterial({ color: '#2a3a6a', roughness: 0.9 })); govde.position.y = 0.95 * B; er.add(govde);
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.22 * B, 10, 8), new THREE.MeshStandardMaterial({ color: '#d9b08c' })); bas.position.y = 1.8 * B; er.add(bas);
    const fes = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * B, 0.2 * B, 0.3 * B, 10), new THREE.MeshStandardMaterial({ color: '#b01e22' })); fes.position.y = 2.05 * B; er.add(fes);
    g.add(er);
    return g;
  }
  function parlamaYap(sh) {
    parlama = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff2b0', fog: false, transparent: true, opacity: 1, depthWrite: false }));
    hale = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff9a3a', fog: false, transparent: true, opacity: 0.35, depthWrite: false }));
    parlama.visible = hale.visible = false; sh.add(parlama, hale);
    isik = new THREE.PointLight('#ffb35a', 0, 90, 1.6); isik.visible = false; sh.add(isik);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#b8b2a8', transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.userData = { t: 9, ox: (Math.random() - 0.5), oz: (Math.random() - 0.5), oy: Math.random() }; sh.add(m); duman.push(m);
    }
  }
  function isaretYap() {   // bugünkü haritada Tophane sahilinde altın halka
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; g.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    s.position.y = 1.2; g.add(s); g.userData.isik = s;
    return g;
  }
  function gorselKur() {
    if (batarya || isaret) return true;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !yerKur()) return false;
    if (BURADA()) { batarya = bataryaYap(); sh.add(batarya); parlamaYap(sh); }
    else { isaret = isaretYap(); isaret.position.set(TX, TY + 0.03, TZ); sh.add(isaret); }
    return true;
  }
  let atesT = -1;   // son atışın anı (sn)
  function atesGoster() {
    atesT = sim();
    const a = namlu[0], v = new THREE.Vector3(); a.getWorldPosition(v);
    parlama.position.copy(v); hale.position.copy(v); isik.position.set(v.x, v.y + 1, v.z);
    for (const m of duman) { m.userData.t = 0; m.userData.ox = (Math.random() - 0.5); m.userData.oz = (Math.random() - 0.5); m.position.copy(v); }
  }
  function atesAdim() {
    if (!parlama) return;
    const t = atesT < 0 ? 99 : sim() - atesT;
    const p = t < 0.5 ? 1 - t / 0.5 : 0;
    parlama.visible = hale.visible = isik.visible = p > 0;
    if (p > 0) { parlama.scale.setScalar(0.5 + 1.2 * (1 - p)); parlama.material.opacity = p; hale.scale.setScalar((3 + 6 * (1 - p)) * Math.max(1, uzaklik() / OLCEK() / 150)); hale.material.opacity = 0.4 * p; isik.intensity = 6 * p; }   // hale uzak gözcü yerlerinden (Kadıköy) de seçilsin
    for (const m of duman) {
      const u = m.userData, s = t + u.oy * 0.4;
      m.visible = t < 14;
      if (!m.visible) continue;
      const r = 0.12 + Math.min(s, 10) * 0.2;   // birim; top 3 kat büyük çizildiği için duman da ona göre
      m.position.set(parlama.position.x + u.ox * 0.8 + s * 0.25, parlama.position.y + 0.15 + s * 0.22 + u.oy * 0.5, parlama.position.z + u.oz * 0.8 - s * 0.3);
      m.scale.setScalar(r); m.material.opacity = Math.max(0, 0.55 * (1 - s / 14)) * (s < 0.2 ? s / 0.2 : 1);
    }
  }

  /* ---------------- görev ---------------- */
  // adim: null | 'bekle' (akşam ezanını bekle) | 'ates' (ışık göründü, ses yolda) | 'hesap' (seçenekler) | 'bitti'
  let adim = null, gozcu = null, sira = 0, sicaklik = 8, bekleT = 0, sesT = 0, sesGeldi = false;
  let kBas = -1, kSon = -1, yanlis = 0, cikti = null;
  F.sor = false;
  F.mesgul = () => !!adim && adim !== 'bitti';
  const sesHizi = (T) => 331.3 + 0.606 * T;
  const uzaklik = () => (gozcu ? Math.hypot(gozcu.x - TX, gozcu.z - TZ) * OLCEK() : 0);   // metre
  F._durum = () => ({ adim, gozcu: gozcu && gozcu.ad, TX, TZ, TY, d: uzaklik(), sicaklik, kBas, kSon, sesGeldi, cikti });
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function halkada(p) { return p && Math.hypot(p.x - TX, p.z - TZ) < 2.6 && p.y < TY + 4; }

  F.her = function (dt, p) {
    if (!batarya && !isaret && I() && I().P && !gorselKur()) return;
    if (isaret) isaret.userData.isik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 420);
    if (batarya) {
      if (typeof geceAcik !== 'undefined' && !geceAcik && typeof zamanUygula === 'function') zamanUygula(true);   // Ramazan akşamı, iftar vakti
      atesAdim(); gorevAdim(dt, p);
    }
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.LEONARDO && LEONARDO.mesgul()) && !(window.YANGIN && YANGIN.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('ifKart'); if (!kart) return;
    const kartlar = kart.hidden && $('ifSonuc').hidden && $('ifSecim').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    const sor = !!(bos && kartlar && yavas() && halkada(p) && (adim === null || adim === 'bitti'));
    if (sor !== F.sor) { F.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const s = $('ifSor'); if (!s) return;
    s.hidden = !v;
    if (v) $('ifSorYazi').textContent = BURADA() ? 'Akşam ezanını bir gözcü yerinden bekle' : 'İftar topunu duymak ister misin?';
  }
  F.kartAc = function () { sorGoster(false); F.sor = false; $('ifKart').hidden = false; };
  F.kartKapat = function () { $('ifKart').hidden = true; };
  F.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'iftar'); };
  // dronu Tophane'deki halkaya (bugün) ya da topun yanına (1870) koy
  F.topaKoy = function (msg) {
    if (typeof dronuKoy !== 'function' || !yerKur()) return;
    const x = TX + KN[0] * 2.4, z = TZ + KN[1] * 2.4;   // halkanın kuzeyi, denize (güneye) bakar
    const h = typeof zeminY === 'function' ? zeminY(x, z) : TY;
    dronuKoy(x, h + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, Math.atan2(KN[0], KN[1]), msg || '');
  };
  function gozcuyeKoy(g) {
    if (typeof dronuKoy !== 'function') return;
    const yer = typeof guvenliYer === 'function' ? guvenliYer(g.x, g.z, 1, typeof zeminY === 'function' ? zeminY(g.x, g.z) : 0) : null;
    const x = yer ? yer.x : g.x, z = yer ? yer.z : g.z, h = yer ? yer.h : (typeof zeminY === 'function' ? zeminY(x, z) : 0);
    g.x = x; g.z = z;   // uzaklık dronun konduğu yerden ölçülsün
    dronuKoy(x, h + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, Math.atan2(-(TX - x), -(TZ - z)), g.ad + ': burnun Tophane\'ye dönük.');
  }
  F.basla = function (g) {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus' || !batarya || !yerKur()) return;
    gozcu = g || GOZCU[sira % GOZCU.length]; sira++;
    const p0 = I().P(...gozcu.ll); gozcu.x = p0[0]; gozcu.z = p0[1];
    gozcuyeKoy(gozcu);
    sicaklik = 4 + Math.round(Math.random() * 8);   // Aralık akşamı, 4-12 °C
    adim = 'bekle'; bekleT = 6 + Math.random() * 5; sesT = 0; sesGeldi = false; kBas = kSon = -1; yanlis = 0; cikti = null; atesT = -1;
    $('ifSonuc').hidden = true; $('ifKart').hidden = true; $('ifSecim').hidden = true; $('ifHud').hidden = false; sorGoster(false); F.sor = false;
    kronoYaz();
    if (typeof bildir === 'function') bildir('Güneş batmak üzere. Gözün Tophane\'de: ışığı görünce kronometreyi başlat, sesi duyunca durdur (H).', 4200);
  };
  function kronoYaz() {
    const b = $('ifKrono'); if (!b) return;
    const k = kBas < 0 ? 0 : (kSon < 0 ? sim() - kBas : kSon - kBas);
    $('ifKronoSure').textContent = k.toFixed(1).replace('.', ',') + ' sn';
    b.textContent = kBas < 0 ? '⏱ Başlat (H)' : kSon < 0 ? '⏱ Durdur (H)' : '⏱ Durdu';
    b.disabled = kSon >= 0;
  }
  F.krono = function () {
    if (adim !== 'bekle' && adim !== 'ates') return false;
    const t = sim();
    if (kBas < 0) {
      if (adim === 'bekle') { if (typeof bildir === 'function') bildir('Top daha atılmadı: ışığı bekle.', 1800); return true; }
      kBas = t; kronoYaz(); return true;
    }
    if (kSon < 0) {
      kSon = t; kronoYaz();
      if (!sesGeldi && typeof bildir === 'function') bildir('Ses daha gelmedi ama kronometreyi durdurdun. Hesap yine de yapılır.', 2400);
      setTimeout(secimAc, sesGeldi ? 300 : Math.max(300, (sesT - sim()) * 1000 + 400));
      return true;
    }
    return false;
  };
  F.dugmeA = function () {   // H / oyun kolu A
    if (!$('ifSonuc').hidden) { $('ifSonuc').hidden = true; return true; }
    if (!$('ifKart').hidden) { F.isinlan(); return true; }
    if (adim === 'bekle' || adim === 'ates') return F.krono();
    if (F.sor) { if (!BURADA()) F.kartAc(); else F.basla(); return true; }
    return false;
  };
  function gorevAdim(dt, p) {
    if (!adim || adim === 'bitti') return;
    const hud = $('ifHudMetin'), t = sim();
    kronoYaz();
    if (adim === 'bekle') {
      bekleT -= dt;
      const hedef = p ? aci(TX - p.x, TZ - p.z) : 0, f = p ? farkAci(hedef, burunAci()) : 0;
      hud.textContent = (f > 30 ? 'Tophane ' + Math.round(hedef) + '° (' + yonAdi(hedef) + '): burnunu ona çevir · ' : 'Gözün Tophane\'de · ') + 'akşam ezanı yaklaşıyor…';
      if (bekleT <= 0) {
        adim = 'ates'; atesGoster();
        const gecikme = uzaklik() / sesHizi(sicaklik);
        sesT = t + gecikme;
        if (window.ISTANBUL_SES && ISTANBUL_SES.top) ISTANBUL_SES.top(TX, TY + 1, TZ, gecikme, uzaklik());
      }
      return;
    }
    if (adim === 'ates') {
      if (!sesGeldi && t >= sesT) {
        sesGeldi = true; gumGoster();
        if (kBas < 0) {   // ışığı kaçırdı
          adim = 'bitti'; $('ifHud').hidden = true;
          if (typeof bildir === 'function') bildir('Gümm! Ama ışığı görünce kronometreyi başlatmadın. "Yeniden dinle" ile bir daha bekle.', 4200);
          kacirdiGoster(); return;
        }
      }
      hud.textContent = kBas < 0 ? 'Işık! Kronometreyi başlat (H)' : sesGeldi ? 'Ses geldi: kronometreyi durdur (H)' : 'Ses yolda… duyunca durdur (H)';
    }
  }
  function gumGoster() {   // ses kapalıysa da görülsün: "Gümm!" yazısı sesin geldiği anda belirir
    const g = $('ifGum'); if (!g) return;
    g.hidden = false; g.classList.remove('oynat'); void g.offsetWidth; g.classList.add('oynat');
    setTimeout(() => { g.hidden = true; }, 1400);
  }
  const v = (x, n = 0) => (Math.round(x * 10 ** n) / 10 ** n).toFixed(n).replace('.', ',');
  function secimAc() {
    if (adim !== 'ates') return;
    adim = 'hesap'; $('ifHud').hidden = true;
    const s = Math.max(0.1, Math.round((kSon - kBas) * 10) / 10), dogru = s * 343;   // kronometrede görünen değer
    const secenek = [
      { m: dogru, d: true, y: v(s, 1) + ' × 343' },
      { m: 343 / s, d: false, y: '343 ÷ ' + v(s, 1) },
      { m: s + 343, d: false, y: v(s, 1) + ' + 343' },
    ].sort(() => Math.random() - 0.5);
    const kutu = $('ifSecenek'); kutu.innerHTML = '';
    for (const o of secenek) {
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = '≈ ' + v(o.m) + ' m  (' + o.y + ')';
      b.addEventListener('click', () => secildi(o, s));
      kutu.appendChild(b);
    }
    $('ifSecimYazi').textContent = 'Kronometren ' + v(s, 1) + ' saniye gösteriyor. Ses havada saniyede yaklaşık 343 metre gider. Tophane buradan ne kadar uzakta?';
    $('ifSecimUyari').textContent = '';
    $('ifSecim').hidden = false;
  }
  function secildi(o, s) {
    if (!o.d) {
      yanlis++;
      $('ifSecimUyari').textContent = 'Bir daha düşün: ses her saniye 343 metre ilerliyor. ' + v(s, 1) + ' saniyede kaç metre gider? (yol = hız × süre)';
      return;
    }
    $('ifSecim').hidden = true; adim = 'bitti'; cikti = s * 343; sonucGoster(s);
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Kaynak: Küre Ansiklopedisi, "Ramazan Topu" (ikincil kaynak). Ses hızı formülü: fizik ders kitaplarındaki yaklaşık değer.';
  const NOT = 'Maket: 1870 yılı örnek olarak seçildi; o yılın Ramazanı tablo hesabıyla 25 Kasım - 24 Aralık arasıydı. Topun Tophane sahilindeki yeri yaklaşıktır; top, siper ve bayrak uzaktan görünsün diye 3 kat büyük çizildi. Akşamın sıcaklığı oyunda rastgele seçilir. Atış yerlerinin ve geleneğin ayrıntısını yalnız ikincil bir kaynaktan okuduk.';
  function sonucGoster(s) {
    if (window.IHA) IHA.basari('zaman:iftar', 'İftar topu (1870)');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const d = uzaklik(), c = sesHizi(sicaklik), olcum = s * 343, fark = (olcum - d) / d * 100, dz = d / c;
    $('ifSonMetin').innerHTML = `
<p>Top atıldı, oruçlar açıldı! ${gozcu.ad} gözcü yerinden topun uzaklığını sesle ölçtün.</p>
<table class="if-tablo"><tbody>
<tr><td>Kronometren</td><td>${v(s, 1)} sn</td></tr>
<tr><td>Senin hesabın (${v(s, 1)} × 343)</td><td>≈ ${v(olcum)} m</td></tr>
<tr><td>Haritadaki gerçek uzaklık</td><td>≈ ${v(d)} m</td></tr>
<tr><td>Fark</td><td>%${v(Math.abs(fark))} ${fark >= 0 ? 'fazla' : 'eksik'}</td></tr></tbody></table>
<p class="if-benz"><b>Işık neden önce geldi?</b> Işık saniyede yaklaşık 300.000 km gider; ${v(d / 1000, 1)} km'yi saniyenin milyonda birkaçında aşar. Ses ise saniyede ancak 330-340 metre gider. Şimşeği hemen görüp gök gürültüsünü sonra duymamız da bu yüzden: şimşekten sonra saydığın her 3 saniye yaklaşık 1 km demektir.</p>
<p class="if-ara"><b>Zor soru: o akşam hava ${sicaklik} °C idi.</b> Soğuk havada ses biraz daha yavaş gider: yaklaşık 331 + 0,6 × ${sicaklik} ≈ ${v(c)} m/sn. Ses bu akşam ${v(dz, 1)} saniyede geldi; 343 ile hesaplayınca uzaklığı biraz fazla bulursun. Kronometreyi geç başlatıp geç durdurursan gecikmen iki yanda birbirini götürür.</p>
<details class="if-detay"><summary>İftar topu</summary>
<p>Saat herkesin cebinde değilken akşam ezanını şehrin her köşesine duyurmanın yolu top atışıydı. 19. yüzyılın İstanbul'unda Ramazan boyunca iftar ve sahur vakitlerinde top atıldığı, atış yerleri arasında Tophane, Selimiye ve Seraskerlik kapısının bulunduğu anlatılır. Geleneğin Mısır'da, bir topun deneme atışının iftar vaktine denk gelmesiyle başladığı anlatısı ise bir rivayettir. Minareler arasında yanan mahyalar da Ramazan gecelerinin süsüydü.</p>
<p class="if-not">${NOT}</p></details>`;
    $('ifSonKaynak').textContent = KAYNAK;
    $('ifSonuc').hidden = false;
  }
  function kacirdiGoster() {
    $('ifSonMetin').innerHTML = '<p>Top atıldı ama kronometreyi ışığı görünce başlatmadın. Işık hemen gelir, ses ise yoldadır: ölçüm ikisinin arasındaki süredir.</p>';
    $('ifSonKaynak').textContent = '';
    $('ifSonuc').hidden = false;
  }
  // 1870'te topun yeri düzlenir, çevresinde ev ve ağaç olmaz; siper ve toplar çarpışma kutusu olur (istanbul.js I.kur çağırır)
  F.yerAyir = function (ist) {
    if (!BURADA() || !ist || !ist.P) return;
    const r = ist.P(...TOP_LL), y = ist.dogalYuk ? ist.dogalYuk(r[0], r[1]) : 0;
    if (ist.duzle) ist.duzle(r[0], r[1], 3.5, 8, y);
    const K = ist.ctx && ist.ctx.KUTULAR;
    if (K) K.push({ x0: r[0] - 2.2, x1: r[0] + 2.2, z0: r[1] - 1.3, z1: r[1] + 1.3, y0: y - 0.3, ust: y + 0.45, ad: 'İftar topu bataryası', yapi: 'iftar' });
    if (ist.bosDortgen) ist.bosDortgen(r[0], r[1], 1, 0, 3.5, 3.5);
  };
  F._sec = () => { if (adim === 'hesap') { const s = Math.round((kSon - kBas) * 10) / 10; secildi({ d: true, m: s * 343 }, s); } };   // deneme için
  F._sonuc = sonucGoster;
  F.GOZCU = GOZCU;

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#ifSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(14,16,34,.92);color:#fff;border-left:4px solid #e3b450;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#ifSor button,#ifKart button,#ifSonuc button,#ifSecim button,#ifKrono{padding:9px 14px;background:#e3b450;color:#1a1404;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#ifKart button.ikinci,#ifSonuc button.ikinci{background:#1c1f38;color:#f2ecd8;border:1px solid #454a78}
#ifKart,#ifSonuc,#ifSecim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#12142a;color:#f2ecd8;border-left:4px solid #e3b450;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#ifSecim{top:auto;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}
#ifKart h3,#ifSonuc h3,#ifSecim h3{margin:0 0 6px;font-size:19px}
#ifKart p,#ifSonuc p,#ifSecim p{margin:0 0 9px}
#ifSecenek{display:flex;flex-direction:column;gap:8px}
#ifSecimUyari{color:#ffcf8a;min-height:1em}
.if-benz{color:#f1d58e}
.if-ara{color:#e4e0d2;font-size:13.5px}
.if-not,.if-kaynak{font-size:12.5px;opacity:.72}
.if-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.if-tablo td{padding:3px 6px;border-bottom:1px solid #2e3360}
.if-tablo td:last-child{text-align:right}
.if-detay summary{cursor:pointer;color:#f1d58e;font-weight:700;margin:2px 0 8px}
.if-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#ifHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 24px);display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;background:rgba(14,16,34,.88);color:#fff;padding:8px 10px 8px 14px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:auto;text-align:center}
#ifKronoSure{font:800 18px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums;min-width:4.5em}
#ifKrono:disabled{opacity:.55;cursor:default}
#ifGum{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;color:#ffe2a0;font:900 clamp(34px,8vw,64px)/1 Georgia,serif;text-shadow:0 0 18px rgba(255,170,60,.8)}
#ifGum.oynat{animation:ifGum 1.3s ease-out forwards}
@keyframes ifGum{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.4)}}
@media (max-width:520px),(max-height:560px){#ifHud{font-size:12.5px;padding:6px 8px}#ifSor{font-size:13.5px}#ifSecim{bottom:calc(90px + env(safe-area-inset-bottom,0px));font-size:13.5px}}
#ifSor[hidden],#ifKart[hidden],#ifSonuc[hidden],#ifHud[hidden],#ifSecim[hidden],#ifGum[hidden]{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="ifSor" hidden role="dialog" aria-label="İftar topu"><span id="ifSorYazi">İftar topunu duymak ister misin?</span><button type="button" id="ifSorEvet">Evet (H)</button></div>`);
    yap(`<div id="ifKart" hidden role="dialog" aria-labelledby="ifKartBas">
<h3 id="ifKartBas">İftar topu (1870 Ramazanı)</h3>
<p>Saat herkesin cebinde değilken Ramazan akşamları iftar vakti top atışıyla duyurulurdu. Tophane'den atılan topun ışığı uzaktan hemen görünür, sesi ise birkaç saniye sonra gelir.</p>
<p><b>Görevin:</b> 1870'e git ve uzak bir gözcü yerinden Tophane'yi izle. Işığı görünce kronometreyi başlat, sesi duyunca durdur. Sonra topun ne kadar uzakta olduğunu hesapla.</p>
<p class="if-not">${KAYNAK}</p>
<div class="if-dugmeler"><button type="button" id="ifIsin">1870'e ışınlan</button><button type="button" class="ikinci" id="ifVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="ifSecim" hidden role="dialog" aria-labelledby="ifSecimBas"><h3 id="ifSecimBas">Top ne kadar uzakta?</h3><p id="ifSecimYazi"></p><div id="ifSecenek"></div><p id="ifSecimUyari"></p></div>`);
    yap(`<div id="ifHud" hidden><span id="ifHudMetin"></span><span id="ifKronoSure">0,0 sn</span><button type="button" id="ifKrono">⏱ Başlat (H)</button></div>`);
    yap(`<div id="ifGum" hidden aria-hidden="true">Gümm!</div>`);
    yap(`<div id="ifSonuc" hidden role="dialog" aria-labelledby="ifSonBas"><h3 id="ifSonBas">İftar topu</h3><div id="ifSonMetin"></div><p class="if-kaynak" id="ifSonKaynak"></p><div class="if-dugmeler"><button type="button" id="ifTekrar">Yeniden dinle</button><button type="button" class="ikinci" id="ifDevam">Uçmaya devam</button><button type="button" class="ikinci" id="ifBugun">Bugüne dön</button></div></div>`);
    $('ifSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); F.dugmeA(); });
    $('ifKrono').addEventListener('click', (e) => { e.currentTarget.blur(); F.krono(); });
    $('ifIsin').addEventListener('click', () => F.isinlan());
    $('ifVazgec').addEventListener('click', () => F.kartKapat());
    $('ifTekrar').addEventListener('click', () => { $('ifSonuc').hidden = true; F.basla(); });
    $('ifDevam').addEventListener('click', () => { $('ifSonuc').hidden = true; });
    $('ifBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'tophane'); });
    if (window.OYKU) {   // telefonda kaydırılır, ✕ ile kapanır
      OYKU.sar($('ifKart'), () => F.kartKapat(), 500);
      OYKU.sar($('ifSonuc'), () => { $('ifSonuc').hidden = true; }, 500);
      OYKU.sar($('ifSecim'), () => { $('ifSecim').hidden = true; if (adim === 'hesap') { adim = 'bitti'; } }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.IFTAR = F;
})();
