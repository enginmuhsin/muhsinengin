/* Maket İstanbul — MİHRİMAH HİZASI (Aralık 2026, sahibin seçtiği dört zaman yolculuğunun sonuncusu)
   Bugünkü haritada Üsküdar İskelesi'nde, Mihrimah Sultan Camii'nin önündeki altın halkaya konan oyuncuya
   "Mihrimah hizasını görmek ister misin?" sorulur. Evet derse Mart 1573'e ışınlanır.
   Anlatı (rivayet): Mihrimah "güneş ve ay" demektir. Mimar Sinan, Kanuni'nin kızı Mihrimah Sultan için biri Üsküdar'da,
   biri Edirnekapı'da iki cami yaptı. Anlatıya göre yılın belli bir gününde güneş Edirnekapı'daki caminin tek minaresinin
   ardında batarken ay Üsküdar'daki caminin üstünden doğar. Anlatının farklı biçimleri var (21 Mart, ekinoks günleri);
   hiçbiri bir belgeye dayanmıyor.
   Görev: efsaneyi ölçerek sınamak. Üsküdar'dan kadranla (1) Edirnekapı minaresinin ucunun yönünü, (2) güneş minarenin ucu
   hizasına inince güneşin yönünü ölçersin. Güneşin battığı yer bu günlerde her gün yaklaşık yarım derece kuzeye kayar;
   aradaki farkı bu kaymaya bölünce güneşin kaç gün sonra minarenin ardından geçeceği çıkar. O güne gidip dürbünle izlersin.
   Sonra aynı akşamı Edirnekapı minaresinden izler, dolunayın doğduğu yeri Üsküdar'la karşılaştırırsın.
   Gök hesabı gerçektir: güneş ve ayın yeri, Astronomical Almanac'ın düşük duyarlıklı formülleriyle (güneş ≈0,01°,
   ay ≈0,3°) 1573 yılı için hesaplanır. Tarihler bugünkü takvimle (Gregoryen) yazılır; 1573'te Avrupa'da Jülyen takvimi
   (10 gün geride), Osmanlı'da Hicri takvim kullanılıyordu. Saatler yerel güneş saatidir. Maket düz bir dünya olduğu için
   ışığın havada kırılması ve Dünya'nın eğriliği hesaba katılmaz; minare ve tepeler maketteki boylarıyla ölçülür.
   1573: Edirnekapı'daki cami yaklaşık 1570'te bitmişti; Mihrimah Sultan 1578'e kadar yaşadı. O yılın 27-28 Mart akşamları
   dolunay günleriydi.
   Ana betik bağlantıları TAKIYUDDIN ile aynıdır: bakış açıkken kanatOyunu() → MIHRIMAH.adim / kamera / bitir;
   IST bloğu → MIHRIMAH.her(dt, p), tuş H ve oyun kolu A → MIHRIMAH.dugmeA(), Z → MIHRIMAH.durbun(). */
(function () {
  'use strict';
  const M = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI, DER = PI / 180;
  const YIL = 1573;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() === YIL;

  /* ---------------- gök hesabı (gerçek) ---------------- */
  const ENLEM = 41.027, SAAT_BOY = 29.0;   // saat: İstanbul'un yerel güneş saati (UT + 29°/15)
  const BOY_U = 29.015, BOY_E = 28.936;    // Üsküdar ve Edirnekapı gözcülerinin boylamı
  function jd(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  const JD0 = jd(YIL, 3, 0);   // "0 Mart" 00:00 UT (Gregoryen takvim)
  const anJD = (gun, saat) => JD0 + gun + (saat - SAAT_BOY / 15) / 24;
  const egiklik = (J) => 23.439291 - 0.0130042 * (J - 2451545) / 36525;
  function ekvatoral(l, b, e) {
    l *= DER; b *= DER; e *= DER;
    const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
    const de = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
    return [ra / DER, de / DER];
  }
  function gunesEk(J) {
    const n = J - 2451545, L = 280.460 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * DER;
    return ekvatoral(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), 0, egiklik(J));
  }
  function ayEk(J) {
    const T = (J - 2451545) / 36525, s = (a, b) => Math.sin((a + b * T) * DER), c = (a, b) => Math.cos((a + b * T) * DER);
    const l = 218.32 + 481267.881 * T + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03);
    const b = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21);
    const p = 0.9508 + 0.0518 * c(135.0, 477198.87) + 0.0095 * c(259.3, -413335.36) + 0.0078 * c(235.7, 890534.22) + 0.0028 * c(269.9, 954397.74);
    const [ra, de] = ekvatoral(l, b, egiklik(J)); return [ra, de, p];
  }
  function ufuk(ra, de, J, lon) {   // → { alt, az } derece; az kuzeyden saat yönünde
    const gmst = ((280.46061837 + 360.98564736629 * (J - 2451545)) % 360 + 360) % 360;
    const H = (gmst + lon - ra) * DER, la = ENLEM * DER, d = de * DER;
    const alt = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H));
    let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(d) * Math.cos(la)) / DER + 180;
    return { alt: alt / DER, az: (az + 360) % 360 };
  }
  M.gunesAA = (gun, saat, lon = BOY_U) => { const J = anJD(gun, saat), [r, d] = gunesEk(J); return ufuk(r, d, J, lon); };
  M.ayAA = (gun, saat, lon = BOY_E) => {   // yüzeydeki gözcüye göre (ayın paralaksı düşülür)
    const J = anJD(gun, saat), [r, d, p] = ayEk(J), a = ufuk(r, d, J, lon);
    a.alt -= p * Math.cos(a.alt * DER); return a;
  };
  M.ayYasi = (gun, saat) => { const S = 29.530588861; return ((anJD(gun, saat) - 2451550.09766) % S + S) % S; };
  // güneşin verilen yüksekliğe indiği saat (akşam; 16:30–19:30 arasında ikiye bölerek)
  function saatBul(gun, alt) {
    let a = 16.5, b = 19.5;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (M.gunesAA(gun, m).alt > alt) a = m; else b = m; }
    return (a + b) / 2;
  }
  const azYuk = (gun, alt) => M.gunesAA(gun, saatBul(gun, alt)).az;
  M.saatBul = saatBul;

  /* ---------------- yönler ---------------- */
  // maket: kuzey -z, doğu +x (istanbul.js P())
  const yon = (az, alt) => new THREE.Vector3(Math.sin(az * DER) * Math.cos(alt * DER), Math.sin(alt * DER), -Math.cos(az * DER) * Math.cos(alt * DER));
  function acilar(v) { const h = Math.hypot(v.x, v.z); let az = Math.atan2(v.x, -v.z) / DER; if (az < 0) az += 360; return { az, alt: Math.atan2(v.y, h) / DER }; }
  const farkAz = (a, b) => { let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  const virgul = (x, n = 1) => (Math.round(x * 10 ** n) / 10 ** n).toFixed(n).replace('.', ',');
  const saatYaz = (s) => { const dk = Math.round(s * 60); return Math.floor(dk / 60) + ':' + String(dk % 60).padStart(2, '0'); };

  /* ---------------- yerler ---------------- */
  const HALKA_LL = [41.0268, 29.0148];   // Üsküdar İskelesi, Mihrimah Sultan Camii'nin önü
  let HX = 0, HZ = 0, HY = 0, yerTamam = false;
  function camiNokta(id, lx, lz, H, oran) {   // caminin yerel (lx, lz) noktasında, H boylu minarenin oran yüksekliği
    const y = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER[id];
    if (!y || y.x == null) return null;
    const c = Math.cos(y.aci), sn = Math.sin(y.aci), s = y.olcek;
    return new THREE.Vector3(y.x + (lx * c + lz * sn) * s, y.taban + H * oran * s, y.z + (-lx * sn + lz * c) * s);
  }
  const minareUst = () => camiNokta('mihrimahedirnekapi', 15, 15, 46, 1.03);    // âlemin ucu (istanbul-yapilar.js minare())
  const minareGovde = () => camiNokta('mihrimahedirnekapi', 15, 15, 46, 0.3);   // gövdenin evlerin üstünde kalan kısmı
  const uskudarMinare = () => {   // Üsküdar'daki iki minarenin ortası (yerel ±13, 13; boy 44)
    const a = camiNokta('mihrimah', -13, 13, 44, 1), b = camiNokta('mihrimah', 13, 13, 44, 1);
    return a && b ? a.add(b).multiplyScalar(0.5) : null;
  };
  function yerKur() {
    if (yerTamam) return true;
    const ist = I(); if (!ist || !ist.P || !ist.zemin) return false;
    const h = ist.P(...HALKA_LL); HX = h[0]; HZ = h[1]; HY = ist.zemin(HX, HZ).y;
    yerTamam = true; return true;
  }
  const istasyonU = () => new THREE.Vector3(HX, HY + 1.6, HZ);   // Üsküdar: iskelenin 16 m üstünden bakış
  function istasyonE() {   // Edirnekapı: caminin önünde, Üsküdar yanında, minarenin şerefesi hizasında (kubbe bakışı kapatmasın)
    const y = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER.mihrimahedirnekapi, s = camiNokta('mihrimahedirnekapi', 15, 15, 46, 0.76);
    if (!y || !s) return new THREE.Vector3();
    const u = uskudarMinare(), d = u ? new THREE.Vector3(u.x - y.x, 0, u.z - y.z).normalize() : new THREE.Vector3(1, 0, 0);
    return new THREE.Vector3(y.x + d.x * 6, s.y, y.z + d.z * 6);
  }

  /* ---------------- gök cisimleri ---------------- */
  const UZAK = 850;   // gökyüzü küresinin (900) içinde; arazi sonradan çizilir ve önündeyse örter
  let gok = null, gunesD = null, gunesH = null, ayD = null, ayH = null;
  function doku(w, f) { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); return t; }
  function gokKur() {
    if (gok || typeof sahne === 'undefined' || typeof THREE === 'undefined') return;
    gok = new THREE.Group();
    const hale = doku(64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.18, 'rgba(255,235,200,.5)'); g.addColorStop(0.5, 'rgba(255,200,140,.12)'); g.addColorStop(1, 'rgba(255,180,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    const ayDoku = doku(128, (x, w) => {   // dolunay: açık gri teker, koyu "denizler"
      x.fillStyle = '#f1ede2'; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 2 * PI); x.fill();
      x.fillStyle = 'rgba(120,118,112,.38)';
      for (const [cx, cy, r] of [[0.38, 0.33, 0.13], [0.55, 0.30, 0.10], [0.62, 0.45, 0.12], [0.42, 0.52, 0.09], [0.33, 0.62, 0.07], [0.58, 0.64, 0.06], [0.70, 0.34, 0.06]]) { x.beginPath(); x.arc(cx * w, cy * w, r * w, 0, 2 * PI); x.fill(); }
      const g = x.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 2 * PI); x.fill();
    });
    const disk = (r, malz) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), malz); m.renderOrder = -0.9; m.frustumCulled = false; return m; };
    // gerçek boyut: güneş 0,53°, ay 0,52° çapında
    gunesD = disk(UZAK * Math.tan(0.2665 * DER), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false, depthWrite: false }));
    ayD = disk(UZAK * Math.tan(0.26 * DER), new THREE.MeshBasicMaterial({ map: ayDoku, transparent: true, fog: false, depthWrite: false }));
    ayD.renderOrder = -0.9;
    const haleYap = (s, renk, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: hale, color: renk, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(s); sp.frustumCulled = false; return sp; };
    gunesH = haleYap(46, '#ffb070', 0.75); ayH = haleYap(22, '#d9e2ff', 0.35);
    gok.add(gunesD, ayD, gunesH, ayH);
    gok.visible = false; sahne.add(gok);
  }

  /* ---------------- gökyüzü saati ---------------- */
  // gun: Mart'ın günü (1573), saat: yerel güneş saati. kosu: gerçek saniyede kaç dakika ilerler.
  const G = { gun: 21, saat: 17.9, kosu: 0 };
  M.G = G;
  let altUst = 1.4, altGovde = 0.9;   // Üsküdar istasyonundan minarenin ucu ve gövdesinin görünen yüksekliği (derece)
  function gokAdim(dt) {
    if (!gok) return;
    G.saat += G.kosu * dt / 60;
    const kp = typeof kamera !== 'undefined' ? kamera.position : null; if (!kp) return;
    gok.visible = true; gok.position.copy(kp);
    const g = M.gunesAA(G.gun, G.saat), gy = yon(g.az, g.alt);
    const a = M.ayAA(G.gun, G.saat, adim === 'ay' ? BOY_E : BOY_U), ay = yon(a.az, a.alt);
    gunesD.position.copy(gy).multiplyScalar(UZAK); gunesD.lookAt(kp); gunesD.visible = g.alt > -1;
    gunesH.position.copy(gy).multiplyScalar(UZAK * 0.99); gunesH.visible = g.alt > -1.5;
    ayD.position.copy(ay).multiplyScalar(UZAK); ayD.lookAt(kp); ayD.visible = a.alt > -1;
    ayH.position.copy(ay).multiplyScalar(UZAK * 0.99); ayH.visible = a.alt > -1;
    // ufka yakın güneş kızıl ve sönük, ay turuncumsu (ışık havada daha uzun yol alır)
    const k = Math.max(0, Math.min(1, g.alt / 8));
    gunesD.material.color.setRGB(1, 0.62 + 0.33 * k, 0.32 + 0.5 * k);
    gunesH.material.opacity = 0.45 + 0.3 * k;
    const ka = Math.max(0, Math.min(1, a.alt / 10));
    ayD.material.color.setRGB(1, 0.8 + 0.2 * ka, 0.62 + 0.38 * ka);
    // sahnenin ışığı ve gökyüzü güneşe uyar (gölgeler bozulmasın diye ışık en az 4° yükseklikten gelir)
    if (typeof GUNES_OFS !== 'undefined') GUNES_OFS.copy(yon(g.az, Math.max(4, g.alt))).multiplyScalar(90);
    if (typeof gokMat !== 'undefined' && gokMat) {
      const U = gokMat.uniforms;
      U.gunesYon.value.copy(gy); U.gunesRenk.value.setRGB(0, 0, 0); U.parla.value = 0;   // makete ait büyük güneş teker gizlenir; gerçek boyutlu teker çizilir
      U.dokuVar.value = 0;   // gökyüzü fotoğrafındaki güneş başka yerde: düz renk geçişli gökyüzü
    }
    const DU = window.ISTANBUL && ISTANBUL.denizU; if (DU) DU.dzGunes.value.copy(gy);
  }
  function zamanAyarla() {   // 1573 akşamı: gün batımı ışığı; güneş batınca gece
    if (typeof zamanUygula !== 'function' || typeof ayar === 'undefined') return;
    const g = M.gunesAA(G.gun, G.saat);
    if (g.alt < -3) { if (!geceAcik) zamanUygula(true); }
    else if (geceAcik || ayar.zaman !== 'gunbatimi') { ayar.zaman = 'gunbatimi'; zamanUygula(); }
  }

  /* ---------------- işaret (bugünkü harita) ---------------- */
  let isaret = null;
  function isaretYap() {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; g.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    s.position.y = 1.2; g.add(s); g.userData.isik = s;
    return g;
  }
  function gorselKur() {
    if (isaret || gok) return true;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !yerKur()) return false;
    isaret = isaretYap(); isaret.position.set(HX, HY + 0.03, HZ); sh.add(isaret);
    if (BURADA()) { gokKur(); olcuKur(); }
    return true;
  }
  // istasyondan minarenin görünen yüksekliği; hiza hesabı da buna göre yapılır
  function olcuKur() {
    const P = istasyonU(), u = minareUst(), gv = minareGovde();
    if (!u || !gv) return;
    altUst = acilar(u.clone().sub(P)).alt; altGovde = acilar(gv.clone().sub(P)).alt;
    G.gun = 21; G.saat = saatBul(21, altUst + 3);
  }

  /* ---------------- görev ---------------- */
  // adim: null | 'minare' | 'gunes' | 'hesap' | 'hiza' | 'ay' | 'bitti'
  let adim = null, istasyon = null, bakis = { az: 270, alt: 2 }, basili = 0, durbun = false, oto = false;
  const OLC = {};
  let H = null;   // hesap: { fark, kayma, n, gun }
  let hizaOldu = false, hizaSaat = 0, bekle = 0, ayGoruldu = 0;
  M.sor = false;
  M.mesgul = () => !!adim && adim !== 'bitti';
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function halkada(p) { return p && Math.hypot(p.x - HX, p.z - HZ) < 2.6 && p.y < HY + 4; }
  function hedefYon(h) {
    const P = istasyon.P;
    if (h === 'minare') { const u = minareUst(); return u.sub(P).normalize(); }
    if (h === 'gunes') { const g = M.gunesAA(G.gun, G.saat); return yon(g.az, g.alt); }
    if (h === 'uskudar') { const u = uskudarMinare(); return u.sub(P).normalize(); }
    const a = M.ayAA(G.gun, G.saat); return yon(a.az, a.alt);
  }
  const HEDEF_AD = { minare: 'Edirnekapı\'daki Mihrimah Sultan Camii\'nin minaresinin ucu', gunes: 'güneşin ortası', uskudar: 'Üsküdar\'daki Mihrimah Sultan Camii', ay: 'ay' };

  M.her = function (dt, p) {
    if (!isaret && !gok && I() && I().P && !gorselKur()) return;
    if (isaret) { isaret.userData.isik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 420); isaret.visible = !M.aktif; }
    if (BURADA()) { zamanAyarla(); gokAdim(M.aktif ? 0 : dt); }   // bakış açıkken saat adim()'da ilerler
    if (M.aktif) { M.sor = false; sorGoster(false); return; }
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.LEONARDO && LEONARDO.mesgul()) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul()) && !(window.SURRE && SURRE.mesgul && SURRE.mesgul());
    const kart = $('mhKart'); if (!kart) return;
    const kartlar = kart.hidden && $('mhSonuc').hidden && $('mhSecim').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    const sor = !!(bos && kartlar && yavas() && halkada(p) && (adim === null || adim === 'bitti'));
    if (sor !== M.sor) { M.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const s = $('mhSor'); if (!s) return;
    s.hidden = !v;
    if (v) $('mhSorYazi').textContent = BURADA() ? 'Gün batımını kadranla ölçmeye başla' : 'Mihrimah hizasını görmek ister misin?';
  }
  M.kartAc = function () { sorGoster(false); M.sor = false; $('mhKart').hidden = false; };
  M.kartKapat = function () { $('mhKart').hidden = true; };
  M.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'mihrimah'); };
  M.halkayaKoy = function (msg) {
    if (typeof dronuKoy !== 'function' || !yerKur()) return;
    const x = HX + 1.2, z = HZ;   // halkanın doğusu, burun batıya (Edirnekapı'ya) dönük
    const h = typeof zeminY === 'function' ? zeminY(x, z, HY + 20) : HY;
    dronuKoy(x, h + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, z, PI / 2, msg || '');
  };
  M.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    gorselKur(); olcuKur();
    for (const k of Object.keys(OLC)) delete OLC[k];
    H = null; hizaOldu = false; ayGoruldu = 0;
    G.gun = 21; G.saat = saatBul(21, altUst + 3); G.kosu = 0;
    adim = 'minare';
    $('mhSonuc').hidden = true; $('mhKart').hidden = true; $('mhSecim').hidden = true;
    bakisAc(istasyonU(), { az: 268, alt: 1.5 });
    if (typeof bildir === 'function') bildir('21 Mart 1573, akşamüstü. Önce Edirnekapı minaresinin ucunun yönünü ölç (dürbün: Z).', 4200);
  };
  function bakisAc(P, b) {
    if (typeof uc === 'undefined' || !uc) return;
    istasyon = { P }; bakis = { az: b.az, alt: b.alt };
    uc.hiz.set(0, 0, 0); uc.gaz = 0;
    M.aktif = true;
    $('mhBakis').hidden = false; sorGoster(false);
    document.body.classList.add('hazerfen', 'mihrimah');
    bakisYaz();
  }
  function bakisKapat() {
    M.aktif = false; istasyon = null; oto = false;
    $('mhBakis').hidden = true;
    document.body.classList.remove('hazerfen', 'mihrimah');
  }
  M.bitir = function () {   // çıkış tuşu: bakışı kapat, görevden çık
    if (!M.aktif) return;
    bakisKapat(); G.kosu = 0;
    if (adim && adim !== 'bitti') { adim = null; if (typeof bildir === 'function') bildir('Ölçümü bıraktın. Halkaya dönüp H ile yeniden başlayabilirsin.', 2600); }
    M.halkayaKoy('');
  };
  M.durbun = function () { if (!M.aktif) return false; durbun = !durbun; bakisYaz(); return true; };
  M.dugmeA = function () {   // H / oyun kolu A
    if (M.aktif) { kaydet(); return true; }
    if (!$('mhSonuc').hidden) { $('mhSonuc').hidden = true; return true; }
    if (!$('mhKart').hidden) { M.isinlan(); return true; }
    if (M.sor) { if (!BURADA()) M.kartAc(); else M.basla(); return true; }
    return false;
  };
  function sapma(h) { const d = yon(bakis.az, bakis.alt), v = hedefYon(h); return Math.acos(Math.max(-1, Math.min(1, d.dot(v)))) / DER; }
  const TOL = () => (durbun ? 0.25 : 0.6);
  function kaydet() {
    if (!istasyon) return;
    if (adim === 'minare') {
      if (sapma('minare') > TOL()) { if (typeof bildir === 'function') bildir('Artı işaretini minarenin ucuna getir. Dürbün (Z) işini kolaylaştırır.', 2000); return; }
      const a = acilar(hedefYon('minare'));
      OLC.minare = { az: a.az, alt: a.alt };
      if (typeof bildir === 'function') bildir('Kaydedildi: minare ' + virgul(a.az) + '°. Şimdi güneşi izle: minarenin ucu hizasına inince saat duracak.', 3600);
      adim = 'gunes'; G.kosu = 1; bakisYaz(); return;
    }
    if (adim === 'gunes') {
      if (G.kosu > 0) { if (typeof bildir === 'function') bildir('Güneş daha minarenin ucu hizasına inmedi. Bekle.', 1600); return; }
      if (sapma('gunes') > TOL() + 0.15) { if (typeof bildir === 'function') bildir('Artı işaretini güneşin ortasına getir.', 1600); return; }
      const g = M.gunesAA(G.gun, G.saat);
      OLC.gunes = { az: g.az, alt: g.alt, saat: G.saat };
      bakisKapat(); adim = 'hesap'; secimAc(); return;
    }
    if (adim === 'hiza' || adim === 'ay') return;   // izleme: kaydedilecek bir şey yok
  }

  // hesap: fark ÷ günlük kayma = gün. Günlük kayma maketin kendi gök hesabından (aynı yükseklikte ertesi güne bakarak).
  M.hesap = function () {
    if (!OLC.minare || !OLC.gunes) return null;
    const fark = farkAz(OLC.gunes.az, OLC.minare.az);
    const kayma = azYuk(22, altUst) - azYuk(21, altUst);
    let n = Math.max(1, Math.round(fark / kayma));
    // seçilen günde güneş gerçekten minarenin ardından geçiyor mu? (uç: âlem, alt: gövde; güneşin yarıçapı payı)
    const gecer = (d) => { const u = azYuk(d, altUst), a = azYuk(d, altGovde), r = 0.27, m = OLC.minare.az; return farkAz(u - r, m) >= 0 && farkAz(m, a + r) >= 0; };
    if (!gecer(21 + n)) { if (gecer(22 + n)) n++; else if (n > 1 && gecer(20 + n)) n--; }
    return { fark, kayma, n, gun: 21 + n, oran: fark / kayma };
  };
  function secimAc() {
    H = M.hesap(); if (!H) return;
    const yanl1 = Math.max(1, Math.round(H.fark * H.kayma)), yanl2 = Math.max(1, Math.round(H.fark));
    const sec = [{ n: H.n, d: true, y: virgul(H.fark) + ' ÷ ' + virgul(H.kayma, 2) }, { n: yanl1, d: false, y: virgul(H.fark) + ' × ' + virgul(H.kayma, 2) }, { n: yanl2, d: false, y: 'her gün 1° kayar sanmak' }];
    const goruldu = new Set();   // aynı sayı iki kez çıkmasın
    for (const o of sec) { while (goruldu.has(o.n)) o.n += o.d ? 0 : 2; goruldu.add(o.n); }
    sec.sort(() => Math.random() - 0.5);
    const kutu = $('mhSecenek'); kutu.innerHTML = '';
    for (const o of sec) {
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = o.n + ' gün sonra (' + o.y + ')';
      b.addEventListener('click', () => secildi(o));
      kutu.appendChild(b);
    }
    $('mhSecimYazi').innerHTML = `Minarenin ucu <b>${virgul(OLC.minare.az)}°</b>, güneş o yükseklikteyken <b>${virgul(OLC.gunes.az)}°</b>: güneş minarenin <b>${virgul(H.fark)}°</b> solunda (güneyinde). Bu günlerde güneşin battığı yer her gün yaklaşık <b>${virgul(H.kayma, 2)}°</b> sağa (kuzeye) kayar. Güneş kaç gün sonra minarenin ardından geçer?`;
    $('mhSecimUyari').textContent = '';
    $('mhSecim').hidden = false;
  }
  function secildi(o) {
    if (!o.d) { $('mhSecimUyari').textContent = 'Bir daha düşün: her gün ' + virgul(H.kayma, 2) + '° kayıyor. ' + virgul(H.fark) + '° yolu kaç günde alır? (gün = yol ÷ günlük kayma)'; return; }
    $('mhSecim').hidden = true; hizaBasla();
  }
  function hizaBasla() {
    adim = 'hiza'; hizaOldu = false; bekle = 0;
    G.gun = H.gun; G.saat = saatBul(G.gun, altUst + 1.3); G.kosu = 0.45;
    durbun = true; oto = true;
    const m = OLC.minare; bakisAc(istasyonU(), { az: m.az, alt: (altUst + altGovde) / 2 });
    if (typeof bildir === 'function') bildir(H.gun + ' Mart 1573, akşam. Dürbün minarede: güneşi izle.', 3600);
  }
  // güneşin ortasının minare çizgisine (âlem–gövde) açısal uzaklığı (derece)
  function minareUzak() {
    const P = istasyon.P, u = minareUst().sub(P).normalize(), a = minareGovde().sub(P).normalize(), s = hedefYon('gunes');
    const d = u.clone().sub(a), t = Math.max(0, Math.min(1, s.clone().sub(a).dot(d) / d.lengthSq()));
    const q = a.clone().addScaledVector(d, t).normalize();
    return Math.acos(Math.max(-1, Math.min(1, q.dot(s)))) / DER;
  }
  function ayDogusu(gun, bas) {   // ayın Edirnekapı'dan doğduğu saat (yükseklik 0'ı geçtiği an), bas saatinden 3 saat önce başlayarak
    let s0 = bas - 3, onceki = M.ayAA(gun, s0).alt;
    for (let i = 0; i < 720; i++) { s0 += 1 / 120; const y = M.ayAA(gun, s0).alt; if (onceki < 0 && y >= 0) break; onceki = y; }
    return s0;
  }
  let ayBitis = 0;
  function ayBasla() {
    adim = 'ay'; ayGoruldu = 0; bekle = 0;
    if (!hizaSaat) hizaSaat = saatBul(G.gun, (altUst + altGovde) / 2);
    const dog = ayDogusu(G.gun, hizaSaat);
    G.saat = Math.min(dog, hizaSaat) - 3 / 60; ayBitis = Math.max(hizaSaat, dog + 0.2);
    G.kosu = Math.max(1, (ayBitis - G.saat) * 60 / 11);   // ay doğuşundan hiza anına ~11 saniyede
    durbun = false; oto = false;
    const P = istasyonE(), u = uskudarMinare();
    bakisAc(P, { az: u ? acilar(u.clone().sub(P)).az : 92.5, alt: 4 });
    $('mhAyDugme').hidden = true;
    if (typeof bildir === 'function') bildir('Aynı akşam, Edirnekapı\'da caminin önünde, minarenin şerefesi hizasındasın. Doğuya, Üsküdar\'a bak: ay nereden doğacak?', 4200);
  }
  M.ayBasla = ayBasla;

  M.adim = function (dt) {
    if (!istasyon) return;
    const g = typeof girdi !== 'undefined' ? girdi : { pitch: 0, roll: 0, yaw: 0 };
    const yatay = Math.max(-1, Math.min(1, (g.roll || 0) + (g.yaw || 0))), dikey = g.pitch || 0;
    const el = Math.abs(yatay) > 0.05 || Math.abs(dikey) > 0.05;
    basili = el ? basili + dt : 0;
    if (el) oto = false;   // oyuncu kendisi bakarsa dürbün minareyi izlemeyi bırakır
    const hiz = (durbun ? 0.35 : 3) + (durbun ? 3 : 32) * Math.min(1, basili / 1.6);   // önce yavaş (ince ayar), basılı tuttukça hızlanır
    bakis.az = (bakis.az + yatay * hiz * dt + 360) % 360;
    bakis.alt = Math.max(-10, Math.min(60, bakis.alt + dikey * hiz * dt));
    if (uc) { uc.hiz.set(0, 0, 0); uc.gaz = 0; }
    gokAdim(dt);
    const gn = M.gunesAA(G.gun, G.saat);
    if (adim === 'gunes' && G.kosu > 0 && gn.alt <= altUst) {   // güneş minarenin ucu hizasına indi: saat durur
      G.saat = saatBul(G.gun, altUst); G.kosu = 0;
      if (typeof bildir === 'function') bildir('Saat durdu: güneş minarenin ucu hizasında. Artı işaretini güneşin ortasına getir ve kaydet (H).', 4200);
    }
    if (adim === 'hiza') {
      if (oto) { const m = OLC.minare; bakis.az = m.az; bakis.alt = (altUst + altGovde) / 2; }
      const d = minareUzak();
      if (!hizaOldu && d < 0.27) { hizaOldu = true; hizaSaat = G.saat; if (typeof bildir === 'function') bildir('İşte hiza! Güneş Edirnekapı minaresinin ardından geçiyor.', 4200); }
      if (gn.alt < altGovde - 0.9) {   // güneş tepenin ardına battı
        bekle += dt;
        if (bekle > 1.2 && $('mhAyDugme').hidden) { G.kosu = 0; $('mhAyDugme').hidden = false; if (!hizaOldu) hizaSaat = saatBul(G.gun, (altUst + altGovde) / 2); }
      }
    }
    if (adim === 'ay' && G.saat >= ayBitis) {   // Üsküdar'da güneşin minarenin ardından geçtiği an: saat durur, sonra sonuç
      if (G.kosu > 0) { G.saat = ayBitis; G.kosu = 0; if (typeof bildir === 'function') bildir('Şu an Üsküdar\'dan bakınca güneş bu minarenin ardından geçiyor. Ay nerede?', 4200); }
      bekle += dt;
      if (bekle > 4.5) { adim = 'bitti'; bakisKapat(); sonucGoster(); return; }
    }
    bakisYaz();
  };
  // Edirnekapı'dan verilen yöndeki arazinin görünen yüksekliği (ayın tepelerin ardından çıkışı için)
  function cevreYuk(az) {
    const ist = I(), P = istasyon && istasyon.P; if (!ist || !P) return 0;
    let en = -5; const d = yon(az, 0);
    for (let r = 40; r <= 1600; r += 20) { const x = P.x + d.x * r, z = P.z + d.z * r, h = ist.zemin(x, z).y; en = Math.max(en, Math.atan2(h - P.y, r) / DER); }
    return en;
  }
  M.cevreYuk = cevreYuk;
  M.kamera = function () {
    if (!istasyon) return;
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    kamera.position.copy(istasyon.P);
    const d = yon(bakis.az, bakis.alt);
    kamera.lookAt(istasyon.P.x + d.x, istasyon.P.y + d.y, istasyon.P.z + d.z);
    kamera.fov = durbun ? 3.4 : 46; kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  M.figurPoz = () => null;

  /* ---------------- gösterge ---------------- */
  function bakisYaz() {
    if (!istasyon) return;
    $('mhYon').textContent = virgul(bakis.az) + '°';
    $('mhYuk').textContent = virgul(bakis.alt) + '°';
    $('mhSaat').textContent = G.gun + ' Mart 1573 · ' + saatYaz(G.saat);
    $('mhDurbun').textContent = durbun ? 'Dürbünü kaldır (Z)' : 'Dürbün (Z)';
    $('mhDurbun').setAttribute('aria-pressed', durbun);
    $('mhKaydet').hidden = !(adim === 'minare' || adim === 'gunes');
    let h = null, baslik = '', ipucu = '';
    if (adim === 'minare') { h = 'minare'; baslik = '1/2: Edirnekapı minaresinin ucunun yönü'; }
    else if (adim === 'gunes') { h = 'gunes'; baslik = '2/2: güneşin yönü'; if (G.kosu > 0) ipucu = 'Güneş alçalıyor… Minarenin ucu hizasına inince saat duracak.'; }
    else if (adim === 'hiza') {
      baslik = 'Hiza: ' + G.gun + ' Mart akşamı';
      ipucu = hizaOldu ? 'Güneş minarenin ardından geçti.' : 'Güneş minareye yaklaşıyor…';
    } else if (adim === 'ay') {
      const a = M.ayAA(G.gun, G.saat), u = acilar(hedefYon('uskudar'));
      baslik = 'Edirnekapı\'dan doğuya bakış';
      ipucu = 'Ay ' + (a.alt > cevreYuk(a.az) ? 'göründü: ' : 'tepelerin ardında: ') + 'yön ' + virgul(a.az) + '° · Üsküdar\'daki cami ' + virgul(u.az) + '°';
    }
    if (h) {
      const s = sapma(h), v = acilar(hedefYon(h));
      if (!ipucu) {
        if (s <= TOL()) ipucu = 'Hedefte! Kaydetmek için H ya da A.';
        else {
          const daz = farkAz(bakis.az, v.az), dalt = v.alt - bakis.alt;
          ipucu = Math.abs(daz) > Math.abs(dalt) ? (daz > 0 ? 'Sağa dön (→)' : 'Sola dön (←)') : (dalt > 0 ? 'Yukarı bak (↑)' : 'Aşağı bak (↓)');
          if (s < 3 && !durbun) ipucu += ': yaklaştın, dürbünü aç (Z).';
        }
      }
      $('mhArti').classList.toggle('hedefte', s <= TOL());
    } else $('mhArti').classList.remove('hedefte');
    $('mhHedef').textContent = baslik;
    $('mhIpucu').textContent = ipucu;
    $('mhArti').classList.toggle('ince', durbun);
    $('mhBakis').classList.toggle('durbun-acik', durbun);
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Gök hesabı: Astronomical Almanac\'ın düşük duyarlıklı güneş ve ay formülleri (1573 yılı için). Cami: Edirnekapı Mihrimah Sultan Camii yaklaşık 1563-1570 arasında yapıldı (Vikipedi). Anlatı: yaygın bir rivayet; kaynağı belli değildir.';
  const NOT = (gun) => 'Maket: Tarihler bugünkü takvimle (Gregoryen) yazıldı; 1573\'te Avrupa\'da Jülyen takvimi kullanılıyordu, ' + gun + ' Mart onda ' + (gun - 10) + ' Mart\'tı. Saatler yerel güneş saati. Makette ışığın havada kırılması ve Dünya\'nın eğriliği yok; minare ve tepeler maketteki boylarıyla ölçüldü. Gerçek İstanbul\'da hiza bir iki gün oynayabilir.';
  function sonucGoster() {
    if (window.IHA) IHA.basari('zaman:mihrimah', 'Mihrimah hizası (1573)');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const h = H || M.hesap(); if (!h) return;
    const hs = hizaSaat || saatBul(h.gun, (altUst + altGovde) / 2);
    const a = M.ayAA(h.gun, hs), yas = M.ayYasi(h.gun, hs);
    const P = istasyonE(), u = uskudarMinare(), uAz = u ? acilar(u.clone().sub(P)).az : 92.5;
    const ayFark = farkAz(uAz, a.az), s0 = ayDogusu(h.gun, hs), dogus = M.ayAA(h.gun, s0);
    const evre = yas >= 14.5 && yas <= 15.5 ? 'dolunaydı' : yas > 13 && yas < 14.5 ? 'dolunaya çok yakındı' : yas > 15.5 && yas < 16.5 ? 'dolunaydan yeni çıkmıştı' : yas < 13 ? 'dolunaya ' + virgul(14.8 - yas, 0) + ' gün vardı' : 'dolunay ' + virgul(yas - 14.8, 0) + ' gün önceydi';
    const ayYer = a.alt < 0 ? `daha doğmamıştı; ${saatYaz(s0)} sularında ${virgul(dogus.az)}° yönünde doğdu` : `${virgul(a.az)}° yönünde, ufkun ${virgul(a.alt)}° üstündeydi; ${saatYaz(s0)} sularında ${virgul(dogus.az)}° yönünde doğmuştu`;
    const yakin = a.alt >= 0 && Math.abs(ayFark) < 4 && a.alt < 15;
    $('mhSonMetin').innerHTML = `
<p>Efsaneyi ölçerek sınadın. Güneş <b>${h.gun} Mart 1573</b> akşamı, saat ${saatYaz(hizaSaat || saatBul(h.gun, altUst))} sularında Edirnekapı minaresinin ardından geçti.</p>
<table class="mh-tablo"><tbody>
<tr><td>Minarenin ucu (Üsküdar'dan)</td><td>${virgul(OLC.minare.az)}°</td></tr>
<tr><td>21 Mart'ta güneş, aynı yükseklikte</td><td>${virgul(OLC.gunes.az)}°</td></tr>
<tr><td>Fark</td><td>${virgul(h.fark)}°</td></tr>
<tr><td>Günlük kayma</td><td>${virgul(h.kayma, 2)}°</td></tr>
<tr><td>Gün: ${virgul(h.fark)} ÷ ${virgul(h.kayma, 2)}</td><td>≈ ${virgul(h.oran)} → ${h.n} gün</td></tr></tbody></table>
<p class="mh-ay"><b>Ay:</b> O akşam ay ${virgul(yas, 0)} günlüktü, ${evre}. Güneş Üsküdar'dan bakınca minarenin ardından geçerken, Edirnekapı'dan bakınca ay ${ayYer}. Üsküdar'daki cami ${virgul(uAz)}° yönünde${yakin ? ': ay caminin hemen üstünde parlıyordu. İki cami aynı akşam biri güneşi, öbürü ayı karşılıyor!' : '.'} Güneş batarken dolunayın karşı ufukta olması rastlantı değil: dolunayda ay, Dünya'nın güneşe göre öbür yanındadır.</p>
<p class="mh-benz"><b>Neden 21 Mart değil?</b> Güneş tam batıda 21 Mart'ta batar, ama Edirnekapı Üsküdar'ın tam batısında değil, ${virgul(farkAz(270, OLC.minare.az))}° kuzeyinde kalıyor. Güneş bu farkı her gün ${virgul(h.kayma, 2)}° kayarak ${h.n} günde kapatıyor. Hiza her yıl aşağı yukarı aynı günlerde tutar; ay kısmı ise ancak dolunayın bu günlere denk geldiği yıllarda olur; 1573 böyle bir yıldı. Bu birkaç yılda bir yaşanır.</p>
<details class="mh-detay"><summary>Mihrimah, güneş ve ay</summary>
<p>Mihrimah Farsça "mihr" (güneş) ve "mâh" (ay) sözcüklerinden gelir. Kanuni Sultan Süleyman ile Hürrem Sultan'ın kızı Mihrimah Sultan için Mimar Sinan 1540'larda Üsküdar'da, 1560'larda Edirnekapı'da birer cami yaptı. Edirnekapı'daki cami şehrin en yüksek tepelerinden birinde durur ve tek minarelidir. Güneşle ayın bu iki camiyle buluştuğu anlatısı çok sevilen bir rivayettir; Sinan'ın camileri bunun için yerleştirdiğini gösteren bir belge yoktur. Sen de ölçerek gördün: geometri hizayı gerçekten kuruyor, ama 21 Mart'ta değil.</p>
<p class="mh-not">${NOT(h.gun)}</p></details>`;
    $('mhSonKaynak').textContent = KAYNAK;
    $('mhSonuc').hidden = false;
  }
  M._durum = () => ({ adim, OLC, H, G: { ...G }, altUst, altGovde, hizaOldu, hizaSaat, bakis: { ...bakis }, durbun, aktif: M.aktif, HX, HZ, HY });
  M._bak = (az, alt) => { bakis.az = az; bakis.alt = alt; bakisYaz(); };
  M._hedef = (h) => istasyon ? acilar(hedefYon(h)) : null;
  M._kaydet = kaydet; M._sec = () => { if (adim === 'hesap') secildi({ d: true }); }; M._sonuc = sonucGoster;

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#mhSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(30,16,10,.92);color:#fff;border-left:4px solid #f0a04a;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#mhSor button,#mhKart button,#mhSonuc button,#mhSecim button,#mhAyDugme{padding:9px 14px;background:#f0a04a;color:#2a1405;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#mhKart button.ikinci,#mhSonuc button.ikinci{background:#2a1810;color:#fbeedd;border:1px solid #6a4528}
#mhKart,#mhSonuc,#mhSecim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#1c110b;color:#fbeedd;border-left:4px solid #f0a04a;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#mhSecim{top:auto;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%)}
#mhKart h3,#mhSonuc h3,#mhSecim h3{margin:0 0 6px;font-size:19px}
#mhKart p,#mhSonuc p,#mhSecim p{margin:0 0 9px}
#mhSecenek{display:flex;flex-direction:column;gap:8px}
#mhSecimUyari{color:#ffcf8a;min-height:1em}
.mh-benz{color:#f6d79a}
.mh-ay{color:#dfe6ff}
.mh-not,.mh-kaynak{font-size:12.5px;opacity:.72}
.mh-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.mh-tablo td{padding:3px 6px;border-bottom:1px solid #4a3020}
.mh-tablo td:last-child{text-align:right}
.mh-detay summary{cursor:pointer;color:#f6d79a;font-weight:700;margin:2px 0 8px}
.mh-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#mhBakis{position:absolute;inset:0;z-index:12;pointer-events:none}
#mhArti{position:absolute;left:50%;top:50%;width:46px;height:46px;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.75);border-radius:50%}
#mhArti::before,#mhArti::after{content:'';position:absolute;background:rgba(255,255,255,.85)}
#mhArti::before{left:50%;top:-14px;bottom:-14px;width:2px;transform:translateX(-50%)}
#mhArti::after{top:50%;left:-14px;right:-14px;height:2px;transform:translateY(-50%)}
#mhArti.ince{width:22px;height:22px;border-width:1px}
#mhArti.ince::before{width:1px;top:-30px;bottom:-30px}#mhArti.ince::after{height:1px;left:-30px;right:-30px}
#mhArti.hedefte{border-color:#7dff9a}#mhArti.hedefte::before,#mhArti.hedefte::after{background:#7dff9a}
body.mihrimah #mhBakis.durbun-acik::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 9999px transparent;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 42vmin,rgba(0,0,0,.88) 44vmin)}
#mhPano{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));background:rgba(30,16,10,.85);color:#fff;padding:8px 14px;border-radius:3px;text-align:center;font:600 14px/1.35 inherit;min-width:min(440px,calc(100% - 24px));z-index:1}
#mhPano .mh-olcu{display:flex;gap:18px;justify-content:center;font-size:20px;font-variant-numeric:tabular-nums}
#mhPano small{display:block;font-weight:400;opacity:.75;font-size:12px}
#mhSaat{font-variant-numeric:tabular-nums;color:#f6d79a}
#mhIpucu{color:#ffe2bd;font-size:13.5px}
#mhDokun{position:absolute;left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(28px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;pointer-events:auto;z-index:1}
#mhDokun button{min-width:128px;padding:13px 18px;background:#f0a04a;color:#2a1405;border:0;font:700 16px/1.2 inherit;cursor:pointer;border-radius:4px;box-shadow:0 6px 18px rgba(0,0,0,.4);touch-action:manipulation}
#mhDokun button.ikinci{background:rgba(30,16,10,.85);color:#fff;border:1px solid #6a4528;font-size:14px;padding:10px 14px}
#mhAyDugme{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(40px + env(safe-area-inset-bottom,0px));pointer-events:auto;font-size:16px;padding:13px 18px;z-index:1}
@media (max-height:560px),(max-width:520px){#mhPano{font-size:12.5px;padding:6px 10px}#mhPano .mh-olcu{font-size:17px}#mhPano>small:last-child{display:none}#mhSecim{bottom:calc(90px + env(safe-area-inset-bottom,0px));font-size:13.5px}}
#mhSor[hidden],#mhKart[hidden],#mhSonuc[hidden],#mhBakis[hidden],#mhSecim[hidden],#mhAyDugme[hidden],#mhKaydet[hidden]{display:none}
body.mihrimah #donemRozet{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="mhSor" hidden role="dialog" aria-label="Mihrimah hizası"><span id="mhSorYazi">Mihrimah hizasını görmek ister misin?</span><button type="button" id="mhSorEvet">Evet (H)</button></div>`);
    yap(`<div id="mhKart" hidden role="dialog" aria-labelledby="mhKartBas">
<h3 id="mhKartBas">Mihrimah hizası (1573)</h3>
<p>Mihrimah "güneş ve ay" demektir. Mimar Sinan, Kanuni Sultan Süleyman'ın kızı Mihrimah Sultan için biri burada, Üsküdar'da, biri Edirnekapı'da iki cami yaptı. Aralarında 6,8 km var.</p>
<p>Bir anlatıya göre 21 Mart'ta güneş Edirnekapı'daki caminin tek minaresinin ardında batarken ay Üsküdar'daki caminin üstünden doğar. Bu bir rivayettir; doğru mu, ölçerek bulacaksın.</p>
<p><b>Görevin:</b> 1573'e git. Üsküdar'dan kadranla önce Edirnekapı minaresinin, sonra batan güneşin yönünü ölç. Güneş hangi gün minarenin ardından geçer, hesapla ve o akşamı dürbünle izle.</p>
<p class="mh-kaynak">${KAYNAK}</p>
<div class="mh-dugmeler"><button type="button" id="mhIsin">1573'e ışınlan</button><button type="button" class="ikinci" id="mhVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="mhSecim" hidden role="dialog" aria-labelledby="mhSecimBas"><h3 id="mhSecimBas">Güneş hangi gün minarenin ardında batar?</h3><p id="mhSecimYazi"></p><div id="mhSecenek"></div><p id="mhSecimUyari"></p></div>`);
    yap(`<div id="mhBakis" hidden><div id="mhArti"></div><div id="mhPano"><small id="mhHedef"></small><div id="mhSaat"></div><div class="mh-olcu"><span><small>Yön</small><span id="mhYon">–</span></span><span><small>Yükseklik</small><span id="mhYuk">–</span></span></div><div id="mhIpucu"></div><small>← → yön, ↑ ↓ yükseklik · Z / Y: dürbün · H / A: kaydet · çıkış: bakışı kapat</small></div><div id="mhDokun"><button type="button" id="mhKaydet">Kaydet</button><button type="button" class="ikinci" id="mhDurbun" aria-pressed="false">Dürbün (Z)</button><button type="button" class="ikinci" id="mhBakisKapat">Bakışı kapat</button></div><button type="button" id="mhAyDugme" hidden>Ay nereden doğacak? Edirnekapı'dan bak</button></div>`);
    yap(`<div id="mhSonuc" hidden role="dialog" aria-labelledby="mhSonBas"><h3 id="mhSonBas">Mihr ü Mâh: güneş ve ay</h3><div id="mhSonMetin"></div><p class="mh-kaynak" id="mhSonKaynak"></p><div class="mh-dugmeler"><button type="button" id="mhTekrar">Yeniden ölç</button><button type="button" class="ikinci" id="mhDevam">Uçmaya devam</button><button type="button" class="ikinci" id="mhBugun">Bugüne dön</button></div></div>`);
    $('mhSorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); M.dugmeA(); });
    $('mhIsin').addEventListener('click', () => M.isinlan());
    $('mhVazgec').addEventListener('click', () => M.kartKapat());
    $('mhTekrar').addEventListener('click', () => { $('mhSonuc').hidden = true; M.halkayaKoy(''); M.basla(); });
    $('mhDevam').addEventListener('click', () => { $('mhSonuc').hidden = true; M.halkayaKoy('Üsküdar İskelesi, 1573 akşamı.'); });
    $('mhBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'uskudar'); });
    $('mhKaydet').addEventListener('click', (e) => { e.currentTarget.blur(); if (M.aktif) kaydet(); });   // dokunmatik ekranda H tuşu yok
    $('mhDurbun').addEventListener('click', (e) => { e.currentTarget.blur(); M.durbun(); });
    $('mhBakisKapat').addEventListener('click', (e) => { e.currentTarget.blur(); M.bitir(); });
    $('mhAyDugme').addEventListener('click', (e) => { e.currentTarget.blur(); ayBasla(); });
    if (window.OYKU) {   // telefonda kaydırılır, ✕ ile kapanır
      OYKU.sar($('mhKart'), () => M.kartKapat(), 500);
      OYKU.sar($('mhSonuc'), () => { $('mhSonuc').hidden = true; }, 500);
      OYKU.sar($('mhSecim'), () => { $('mhSecim').hidden = true; if (adim === 'hesap') adim = null; }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.MIHRIMAH = M;
})();
