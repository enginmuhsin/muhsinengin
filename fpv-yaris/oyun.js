/* =====================================================================
   FPV YARIŞ GÖZLÜĞÜ — sayfa (fpv-yaris/oyun.js)
   Menü, girdiler (klavye, kumanda, dokunmatik), gözlük kamerası, OSD, ses, sonuç ekranı, kayıtlar.
   Sıra: hesap.js (dron laboratuvarı) → parkurlar.js → ucus.js → oduller.js → dunyalar.js → odul-cizim.js → kitap.js → oyun.js

   Kayıtlar yalnız ziyaretçinin tarayıcısında durur (localStorage):
     fpvYaris.<parkur>.<dron>            en iyi süre, Tam bağımsız kademe (ilk günden beri aynı anahtar)
     fpvYaris.<parkur>.<dron>.<kademe>   en iyi süre, yardimli ve yari
     fpvYaris.yildiz.<kademe>            { parkur: yıldız }
     fpvYaris.kitap                      rekor kitabı (kitap.js)
     fpvYaris.secim, fpvYaris.kollar     son seçimler; ayna hâlinin parkur adı '-ayna' ile biter
   ===================================================================== */
'use strict';
const $ = (id) => document.getElementById(id);
const _bicim = {}, trs = (x, b) => (_bicim[b] || (_bicim[b] = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b }))).format(x);   // biçimleyici bir kez kurulur: gözlük yazısı saniyede 20 kez yenileniyor
const oku = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const yazK = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const ayar = { sablon: 'yaris5', parkur: 'matematik', kademe: 'yardimli', mod: 'aci', video: 'dijital', tilt: 25, ekGecikme: 0, kollar: 'oto', ayna: false, gozluk: 'beyaz' };
{ const k = oku('fpvYaris.kollar'); if (k === 'oto' || k === 'acik' || k === 'kapali') ayar.kollar = k;
  const s = oku('fpvYaris.secim') || {}; if (KADEME[s.kademe]) ayar.kademe = s.kademe; if (PARKURLAR[s.parkur]) ayar.parkur = s.parkur; if (SABLONLAR[s.sablon]) ayar.sablon = s.sablon; if (s.mod === 'akro') ayar.mod = 'akro'; ayar.ayna = s.ayna === true; if (typeof s.gozluk === 'string') ayar.gozluk = s.gozluk; }
const secimYaz = () => yazK('fpvYaris.secim', { kademe: ayar.kademe, parkur: ayar.parkur, sablon: ayar.sablon, mod: ayar.mod, ayna: ayar.ayna, gozluk: ayar.gozluk });
const yildizlariOku = (kademe) => (oku('fpvYaris.yildiz') || {})[kademe] || {};
const parkurAdi = () => (ayar.ayna && aynaAcik(ayar.parkur) ? ayar.parkur + AYNA : ayar.parkur);   // kilitliyse normal hâli
// gözlük yazısının rengi: gümüş ve altın, o kupayı kazanınca açılır
const GOZLUK = { beyaz: ['Beyaz', '#f4f7ff'], gumus: ['Gümüş', '#a9d4ff', 'yari'], altin: ['Altın', '#ffd35a', 'tam'] };
const gozlukAcik = (k) => !!GOZLUK[k] && (!GOZLUK[k][2] || kupaSay(GOZLUK[k][2]) > 0);
const osdRenk = () => GOZLUK[gozlukAcik(ayar.gozluk) ? ayar.gozluk : 'beyaz'][1];
const rekorAnahtar = (parkur, sablon, kademe) => `fpvYaris.${parkur}.${sablon}` + (kademe === 'tam' ? '' : '.' + kademe);
const akroMu = () => ayar.kademe === 'tam' && ayar.mod === 'akro';

/* Ekran kolları. Akıllı tahtaların çoğu kendini "fare" olarak tanıttığı için (pointer: coarse yanlış çıkar)
   dokunmatiği birkaç yoldan anlarız; yine de görünmezse menüden "Her zaman göster" seçilebilir. */
let dokunmatikVar = matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
const kollarAcik = () => ayar.kollar === 'acik' || (ayar.kollar === 'oto' && dokunmatikVar);
let ustSol = 0;                                                              // üst düğmelerin sol kenarı (px)
function kollarUygula() {
  const goster = durum === 'ucus' && kollarAcik();
  const genis = innerWidth >= 1200; $('kolSol').hidden = $('kolSag').hidden = !goster; $('alanSol').hidden = $('alanSag').hidden = !goster || genis;
  document.body.classList.toggle('bitisik', goster && genis); if (!goster) kolBirak.forEach((f) => f());
  $('bKollar').textContent = 'Kollar: ' + (kollarAcik() ? 'açık' : 'kapalı');
  const y = ayar.kademe === 'yardimli';
  $('kolSol').querySelector('span').textContent = akroMu() ? 'gaz · dönüş' : 'yükseklik · dönüş';
  $('kolSag').querySelector('span').textContent = y ? 'ilerle · dön' : 'ileri · yana';
  tusPaneli(); ustSol = $('ust').hidden ? 0 : $('ust').getBoundingClientRect().left;
}
addEventListener('pointerdown', (e) => { klavyeGezinme = false; if (!dokunmatikVar && (e.pointerType === 'touch' || e.pointerType === 'pen')) { dokunmatikVar = true; kollarUygula(); } }, { passive: true });
addEventListener('touchstart', () => { if (!dokunmatikVar) { dokunmatikVar = true; kollarUygula(); } }, { passive: true });
addEventListener('resize', () => kollarUygula());
let durum = 'menu', sesAcik = true, klavyeGezinme = false;

/* ---------- 3B sahne ---------- */
const tuval = $('sahne'), osd = $('osd'), og = osd.getContext('2d');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('.giris').textContent = 'Bu tarayıcı 3B görüntüyü açamıyor (WebGL kapalı ya da desteklenmiyor). Başka bir tarayıcı ya da cihaz dene.'; throw e; }
renderer.outputEncoding = THREE.sRGBEncoding; renderer.debug.checkShaderErrors = false;
const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(100, 1, 0.08, 1500);
const isiklar = { gok: new THREE.HemisphereLight('#ffffff', '#666666', .8), gunes: new THREE.DirectionalLight('#ffffff', 1) }; sahne.add(isiklar.gok, isiklar.gunes);

let P = null, D = null, uc = null, fz = null;
function parkurKur(ad) {
  if (P && P.ad === ad) return;
  if (D) D.yokEt(); P = parkurHazirla(ad); D = dunyaKur(P, sahne, isiklar, renderer.capabilities.getMaxAnisotropy()); D.sifirla(); D.yardimGoster(true); menuS = 0;
  renderer.compile(sahne, kamera);                                             // gölgelendiriciler şimdi derlensin: uçarken yeni bir şey görününce takılma olmasın
}

/* ---------- Uçuş ---------- */
function ucusBaslat() {
  secimYaz(); fz = dronHazirla(ayar.sablon); parkurKur(parkurAdi()); D.sifirla(); D.yardimGoster(ayar.kademe !== 'tam');
  const n = (oku('fpvYaris.ucus') || {}); n[ayar.kademe] = (n[ayar.kademe] || 0) + 1; yazK('fpvYaris.ucus', n); acemi = n[ayar.kademe] <= 4;
  uc = ucusKur(P, fz, { kademe: ayar.kademe, mod: ayar.mod, ilk: n[ayar.kademe] <= 2 }, olay); uc.isikSon = 0; D.odul.azHareket = azHareket; D.odul.kur(odulKur(uc)); akis.length = 0; puanGoster = 0;
  kolBirak.forEach((f) => f()); if (akroMu()) kollar.kolSol.y = -1; kolBirak[0]();
  girdi.gaz = girdi.tirman = girdi.yaw = girdi.pitch = girdi.roll = 0; for (const k in yum) yum[k] = 0; birikim = 0; gazKoluOrta = false; flas = 0; karart = 0;
  durum = 'ucus'; document.body.classList.add('ucusta'); document.body.classList.toggle('ucustam', ayar.kademe === 'tam'); $('menu').hidden = true; $('sonuc').hidden = true; $('ust').hidden = false; $('turtle').hidden = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  kollarUygula(); boyut(); sesBaslat();
}
let flas = 0, karart = 0, acemi = true;
const YON_YAZI = { '-1': 'solda: ←', 0: 'karşıda: ↑', 1: 'sağda: →' };
// ekranın yanında akan kısa kazanç yazıları
const akis = []; let puanGoster = 0;
const KAZANC = { altin: 'Altın', elmas: 'Elmas', hazine: 'Hazine', yildiz: 'Kayan yıldız', soru: 'Doğru yanıt', zaman: 'Süre bölümü' };
function akisEkle(yazi, renk) { akis.push({ yazi, renk, t: performance.now() }); if (akis.length > 4) akis.shift(); }
const soruYaz = (q) => (q.m.startsWith('Hangisi') ? `${q.d} asal sayı` : `${q.m} = ${q.d}`);
const carpanYaz = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return `${n} = ${i} × ${n / i}`; return String(n); };   // asal değilse neden: 51 = 3 × 17
function odulAlindi(v) {
  const u = uc, tur = v.tur, a = akis[akis.length - 1]; if (v.p) D.odul.parilti(tur, v.p, u.hiz);
  if (tur === 'altin') {                                                       // art arda alınan altınlar tek satırda birikir, sesi incelir
    bip(7, 784 * Math.pow(2, Math.min(12, v.seri) / 12));
    if (a && a.altin && performance.now() - a.t < 900) { a.altin++; a.yazi = `+${a.altin * PUAN.altin} Altın`; a.t = performance.now(); } else { akisEkle(`+${PUAN.altin} Altın`, '#ffd23c'); akis[akis.length - 1].altin = 1; } return;
  }
  titret(tur === 'hazine' ? [30, 40, 60] : 18);
  if (tur === 'turbo') { bip(8); return bildir('TURBO!', 900); }
  if (tur === 'miknatis') { bip(9); return bildir('Mıknatıs: altınlar sana gelir', 1500); }
  bip(tur === 'hazine' ? 10 : 9); akisEkle(`+${binlik(v.puan)} ${KAZANC[tur]}`, { elmas: '#8fe6ff', hazine: '#ffb04a', yildiz: '#ffe27a', soru: '#7dffb0', zaman: '#7dffb0' }[tur]);
  if (tur === 'hazine') bildir(`Hazineyi buldun: ${HAZINE[P.taban]}`, 2200);
  else if (tur === 'soru') bildir(`Doğru! ${soruYaz(v.s)}`, 1500);
  else if (tur === 'zaman') bildir(`Yetiştin! ${trs(v.kalan, 1)} s kala`, 1600);
}
function olay(ad, v) {
  const u = uc;
  if (ad === 'odul') return odulAlindi(v);
  if (ad === 'yanlis') { bip(6); return bildir(v.m.startsWith('Hangisi') ? `${carpanYaz(+v.y)}, asal olan ${v.d}` : `${v.m} = ${v.d}`, 2200); }
  if (ad === 'soru' || ad === 'sorukacti') return;
  if (ad === 'zaman') { bip(5); return bildir(`${ZAMAN_AD[P.taban]}! Üç kapıyı ${trs(v.T, 0)} saniyede geç`, 1900); }
  if (ad === 'zamanbitti') return bildir('Süre doldu, uçuşa devam', 1100);
  if (ad === 'yildizgeldi') { bip(9); return bildir('Kayan yıldız! Peşinden git, yakala', 1800); }
  if (ad === 'yildizgitti') return;
  if (ad === 'kapi') {
    flas = 1; bip(u.bitti ? 10 : 1); titret(u.bitti ? [40, 50, 90] : 12);
    if (u.bitti) { bildir('BİTİŞ!', 1200); setTimeout(() => { if (uc === u) sonuc(true); }, 900); }
    else if (u.sira === 1) bildir('Başla!', 700);
    else if (!u.od.soru.some((q) => q.durum === 1) && !(u.od.sure && u.od.sure.durum === 1)) bildir(`${u.sira - 1}/${P.kapilar.length - 2}`, 500);
  } else if (ad === 'gerisar') { karart = 1; bip(5); bildir({ uzak: 'Parkurdan uzaklaştın, geri dönüyoruz', takildi: 'Araya sıkıştın, geri sarıyoruz' }[v] || 'Kapı kaçtı, geri sarıyoruz', 1100); }
  else if (ad === 'alindi') bildir(`Tekrar dene · kapı ${dokunmatikVar && kollarAcik() ? { '-1': 'solda', 0: 'karşıda', 1: 'sağda' }[v] : YON_YAZI[v]}`, 2200);
  else if (ad === 'kacti') bildir(`Kapıyı kaçırdın · geri dön ya da ${dokunmatikVar && kollarAcik() ? '"Son kapı"ya dokun' : 'R ile son kapıya geç'}`, 2600);
  else if (ad === 'surt') bip(6);
  else if (ad === 'hak') { flas = -1; bip(5); titret(60); bildir(v > 0 ? `Çarptın · ${v} koruma hakkın kaldı` : 'Koruma hakkın bitti', 1500); }
  else if (ad === 'hakbitti') { karart = .8; bildir(`${u.basladi ? 'Son kapıdan devam (+5 s)' : 'Baştan alıyoruz'} · haklar yenilendi`, 2200); }
  else if (ad === 'takildi' || ad === 'uzaklasti') { karart = .8; bildir(`${ad === 'takildi' ? 'Araya sıkıştın' : 'Parkurdan çok uzaklaştın'} · ${u.basladi ? 'son kapıdan devam (+3 s)' : 'baştan alıyoruz'}`, 2200); }
  else if (ad === 'devrildi') { $('turtle').hidden = false; bildir('Ters düştün. Kaplumbağa modu ile çevir (T)', 2400); }
  else if (ad === 'carp') { sesSus(); bip(4); titret(120); setTimeout(() => { if (uc === u) sonuc(false); }, 1400); }   // bu arada yeni uçuş başladıysa eski sonucu gösterme
}
// telefonda kısa titreşim; ses kapalıysa titreşim de yok
const titret = (d) => { if (sesAcik && dokunmatikVar && navigator.vibrate) try { navigator.vibrate(d); } catch (e) {} };
// Betaflight "turtle mode": motorlar ters döner, dron kendi kendini çevirir
function kaplumbaga() { const u = uc; if (!u || !u.ters || u.kirik) return; u.cevirme = 0.9; $('turtle').hidden = true; bip(3); }
function sonKapi() { const u = uc; if (!u || !sonKapiyaDon(u)) return; $('turtle').hidden = true; bildir(u.basladi ? 'Son kapıya dönüldü (+3 s ceza)' : 'Başlangıca dönüldü', 1500); }

/* ---------- Girdiler ---------- */
const girdi = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }, tus = {}, yum = { pitch: 0, roll: 0, yaw: 0, tirman: 0 };
let gazKoluOrta = false;
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Tab') klavyeGezinme = true;
  tus[e.code] = true;
  // Enter uçuşu başlatır; Tab ile gezip bir düğmenin üstüne gelenlerde Enter o düğmeye basar
  if (!$('kitap').hidden) { if (e.code === 'Escape') { e.preventDefault(); kitapKapat(); } return; }
  if (e.code === 'Enter' && durum === 'menu' && !(klavyeGezinme && e.target.closest && e.target.closest('button,a,input'))) { e.preventDefault(); ucusBaslat(); return; }
  if (e.code === 'Escape' && durum !== 'menu') menuyeDon();
  if (e.code === 'KeyT' && durum === 'ucus') kaplumbaga();
  if (e.code === 'KeyR' && durum === 'ucus' && !e.repeat) sonKapi();
  if (durum === 'ucus' && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
  tusYak(e.code, true);
});
addEventListener('keyup', (e) => { tus[e.code] = false; tusYak(e.code, false); });
// pencere odağını yitirince "bırakıldı" bilgisi gelmez; tuş basılı kalmış gibi dönüp durmasın
const tuslariBirak = () => { for (const k in tus) { tus[k] = false; tusYak(k, false); } };
addEventListener('blur', tuslariBirak); document.addEventListener('visibilitychange', () => { if (document.hidden) tuslariBirak(); });

/* Dokunmatik kollar. Telefonda kol sabit durmaz: ekranın alt yarısında parmağın değdiği yer kolun ortası olur, parmak
   uzağa kayarsa kol da peşinden gelir. Bakmadan tutulur ve ters yöne geçmek için parmağı ortaya kadar geri taşımak gerekmez.
   Akıllı tahtada (bitisik) iki kol yerinde durur. */
const kollar = { kolSol: { x: 0, y: -1, aktif: false }, kolSag: { x: 0, y: 0, aktif: false } }, KOL_R = 50;
function kolKur(id, alanId) {
  const el = $(id), top = el.querySelector('i'), alan = $(alanId), k = kollar[id]; let mx = 0, my = 0, R = KOL_R, gezer = false, no = null;
  const ciz = () => { top.style.transform = `translate(${k.x * (gezer ? 34 : 40)}px,${-k.y * (gezer ? 34 : 40)}px)`; };
  const guncelle = (e) => {
    let x = (e.clientX - mx) / R, y = (my - e.clientY) / R;
    if (gezer) { if (Math.abs(x) > 1) { mx += (x - Math.sign(x)) * R; x = Math.sign(x); } if (Math.abs(y) > 1) { my -= (y - Math.sign(y)) * R; y = Math.sign(y); } yerles(); }
    k.x = sinirla(x, -1, 1); k.y = sinirla(y, -1, 1); ciz();
  };
  const yerles = () => { const b = el.offsetWidth / 2 || 66; el.style.left = sinirla(mx - b, 0, Math.max(0, innerWidth - 2 * b)) + 'px'; el.style.top = sinirla(my - b, 0, Math.max(0, innerHeight - 2 * b)) + 'px'; el.style.right = el.style.bottom = 'auto'; };
  const eve = () => { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; };
  const bas = (e, g) => {
    if (k.aktif) return; k.aktif = true; no = e.pointerId; gezer = g; e.currentTarget.setPointerCapture(e.pointerId); el.classList.add('tut');
    if (g) { R = KOL_R; mx = e.clientX; my = e.clientY + (id === 'kolSol' && akroMu() ? k.y * R : 0); yerles(); } else { const r = el.getBoundingClientRect(); R = r.width / 2 || 66; mx = r.left + r.width / 2; my = r.top + r.height / 2; }
    guncelle(e); if (e.cancelable) e.preventDefault();
  };
  const birak = (e) => {
    if (e && no !== null && e.pointerId !== undefined && e.pointerId !== no) return;
    k.aktif = false; no = null; k.x = 0; el.classList.remove('tut'); if (!(id === 'kolSol' && akroMu())) k.y = 0;   // akroda gaz kolu yaylı değil
    gezer = false; eve(); ciz();
  };
  for (const [e, g] of [[el, false], [alan, true]]) {
    e.addEventListener('pointerdown', (o) => bas(o, g)); e.addEventListener('pointermove', (o) => { if (k.aktif && o.pointerId === no) guncelle(o); });
    for (const b of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(b, birak);
  }
  return birak;
}
const kolBirak = [kolKur('kolSol', 'alanSol'), kolKur('kolSag', 'alanSag')];
// orta bölgede ince, uçta tam: küçük düzeltmeler titremeden yapılır
const kolEgri = (x, us, bos = .1) => { const a = Math.abs(x); return a <= bos ? 0 : Math.sign(x) * Math.pow((a - bos) / (1 - bos), us); };

function girdiOku(dt) {
  const k = (a, b) => (tus[a] || tus[b] ? 1 : 0), yard = ayar.kademe === 'yardimli', akro = akroMu(), R = KADEME[ayar.kademe].tus;
  const p = k('ArrowUp', 'KeyI') - k('ArrowDown', 'KeyK'), ok = k('ArrowRight', 'KeyL') - k('ArrowLeft', 'KeyJ'), c = k('KeyW') - k('KeyS'), ad = k('KeyD') - k('KeyA');
  const y = yard ? Math.sign(ad + ok) : ad, r = yard ? 0 : ok;                  // yardımlıda ← → de burnu çevirir
  yum.pitch = tusYumusat(yum.pitch, p, R.pitch, dt); yum.roll = tusYumusat(yum.roll, r, R.roll, dt); yum.yaw = tusYumusat(yum.yaw, y, R.yaw, dt); yum.tirman = tusYumusat(yum.tirman, c, R.tirman, dt);
  girdi.pitch = yum.pitch; girdi.roll = yum.roll; girdi.yaw = yum.yaw; girdi.tirman = yum.tirman;
  if (akro) girdi.gaz = sinirla(girdi.gaz + c * dt * 0.6, 0, 1);
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
  if (gp && gp.axes.length >= 4) {
    const ol = (v) => (Math.abs(v) < 0.06 ? 0 : v), ax = gp.axes.map(ol);
    if (Math.abs(ax[1]) < .15) gazKoluOrta = true;
    if (ax.some((v) => v !== 0)) {
      if (yard) {
        girdi.yaw = sinirla(ax[0] + ax[2], -1, 1); girdi.pitch = -ax[3];
        girdi.tirman = gazKoluOrta ? -ax[1] : 0;                                // yaysız gaz kolu en altta duruyorsa "alçal" sayma
      } else {
        girdi.yaw = ax[0]; girdi.roll = ax[2]; girdi.pitch = -ax[3];
        if (akro) girdi.gaz = (-gp.axes[1] + 1) / 2; else girdi.tirman = -ax[1];
      }
    }
  }
  const L = kollar.kolSol, S = kollar.kolSag;
  if (!$('kolSol').hidden) {
    const m = Math.min(1, Math.hypot(S.x, S.y)), a = der(Math.abs(Math.atan2(S.x, S.y)));   // a: kolun "ileri"den kaç derece yana yattığı
    if (yard) {
      if (L.aktif) { girdi.tirman = kolEgri(L.y, 1.2, .2); girdi.yaw = kolEgri(L.x, 1.3, .14); }
      if (S.aktif) {                                                             // başparmak çember çizer: yana yatarken ileri itiş azalmasın
        girdi.yaw = kolEgri(S.x, ...KADEME.yardimli.kol); girdi.pitch = a < 65 ? m : a < 100 ? m * (100 - a) / 35 : a > 130 ? S.y : 0;
      }
    } else if (ayar.kademe === 'yari') {
      if (L.aktif) { girdi.yaw = kolEgri(L.x, ...KADEME.yari.kol); girdi.tirman = kolEgri(L.y, 1.15, .16); }
      if (S.aktif) { girdi.roll = kolEgri(S.x, 1.25, .14); girdi.pitch = kolEgri(S.y, 1, .06); }
    } else {
      if (L.aktif) girdi.yaw = L.x; if (akro) { if (L.aktif || L.y > -1) girdi.gaz = (L.y + 1) / 2; } else if (L.aktif) girdi.tirman = Math.abs(L.y) < .18 ? 0 : L.y;
      if (S.aktif) { girdi.roll = S.x; girdi.pitch = S.y; }
    }
  }
}

/* ---------- Tuş düzeni (menüde ve uçuşta) ---------- */
const TUSLAR = {
  yardimli: [[['↑', 'ArrowUp']], 'ilerle', [['←', 'ArrowLeft'], ['→', 'ArrowRight']], 'dön', [['↓', 'ArrowDown']], 'geri', [['W', 'KeyW'], ['S', 'KeyS']], 'yüksel, alçal (istersen)', [['R', 'KeyR']], 'son kapı'],
  yari: [[['W', 'KeyW'], ['S', 'KeyS']], 'yüksel, alçal', [['A', 'KeyA'], ['D', 'KeyD']], 'dön', [['↑', 'ArrowUp'], ['↓', 'ArrowDown']], 'ileri, geri', [['←', 'ArrowLeft'], ['→', 'ArrowRight']], 'yana kay', [['R', 'KeyR']], 'son kapı'],
  tam: [[['W', 'KeyW'], ['S', 'KeyS']], 'gaz', [['A', 'KeyA'], ['D', 'KeyD']], 'burnu çevir', [['↑', 'ArrowUp'], ['↓', 'ArrowDown']], 'ileri, geri eğ', [['←', 'ArrowLeft'], ['→', 'ArrowRight']], 'yana eğ', [['T', 'KeyT']], 'kaplumbağa', [['R', 'KeyR']], 'son kapı'],
};
const tusHtml = (kademe) => { const L = TUSLAR[kademe]; let s = ''; for (let i = 0; i < L.length; i += 2) s += `<div><span class="sira">${L[i].map(([y, k]) => `<kbd data-k="${k}">${y}</kbd>`).join('')}</span>${L[i + 1]}</div>`; return s; };
const KOL_YAZI = {
  yardimli: '<span><b>Sağ kol:</b> ileri it, dron ilerler; yana it, döner. Tek başına yeter.</span><span><b>Sol kol:</b> istersen yükseklik.</span>',
  yari: '<span><b>Sol kol:</b> yukarı aşağı yükseklik, yana dönüş.</span><span><b>Sağ kol:</b> ileri, geri ve yana kayma.</span>',
  tam: '<span><b>Sol kol:</b> gaz ve burnu çevirme.</span><span><b>Sağ kol:</b> ileri, geri ve yana eğme.</span>',
};
let tusGoster = oku('fpvYaris.tusGoster') !== false;
function tusPaneli() { const e = $('ucusTus'); e.hidden = !(durum === 'ucus' && tusGoster && !kollarAcik() && innerWidth > 700); if (!e.hidden) e.innerHTML = tusHtml(ayar.kademe); $('bTus').textContent = 'Tuşlar: ' + (tusGoster ? 'açık' : 'kapalı'); $('bTus').hidden = kollarAcik(); }
function tusYak(kod, bas) { document.querySelectorAll(`.tusluk kbd[data-k="${kod}"]`).forEach((e) => e.classList.toggle('bas', bas)); }

/* ---------- Görüntü: gecikme, gözlük kamerası ----------
   Yardımlı ve yarı yardımlı kademede kamera, çekim dronlarındaki gibi ufku düz tutmaya çalışır.
   Tam bağımsızda kamera gövdeye sabittir ve "kamera açısı" kadar yukarı bakar. */
const KAM = { yardimli: { fov: 82, egim: -3, ileri: .1, yan: .42 }, yari: { fov: 90, egim: -1, ileri: .35, yan: .55 }, tam: { fov: 100 } };
function kameraGuncelle() {
  const u = uc, simdi = u.zaman;
  u.gecmis.push({ t: simdi, p: u.poz.clone(), q: u.q.clone() });
  const gecikme = (ayar.video === 'analog' ? 8 : 28) + ayar.ekGecikme, hedefT = simdi - gecikme / 1000;
  while (u.gecmis.length > 2 && u.gecmis[1].t <= hedefT) u.gecmis.shift();
  const k = u.gecmis[0], K = KAM[ayar.kademe];
  if (ayar.kademe === 'tam') {
    kamera.position.copy(k.p).add(_v.set(0, 0.03, -fz.kol * 0.4).applyQuaternion(k.q));
    kamera.quaternion.copy(k.q).multiply(_q2.setFromAxisAngle(EKSEN_X, rad(ayar.tilt)));
  } else {
    _e.setFromQuaternion(k.q, 'YXZ'); kamera.position.copy(k.p); kamera.position.y += .05;
    kamera.quaternion.setFromEuler(_e.set(rad(K.egim) + _e.x * K.ileri, _e.y, _e.z * K.yan, 'YXZ'));
  }
}
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches; let acilma = 0;   // hızlandıkça görüş alanı biraz açılır (yalnız destekli kademelerde)
const gorusAcisi = () => { const f = durum === 'menu' ? 82 : KAM[ayar.kademe].fov; return (W / H < 1 ? f + 15 : f) + acilma; };
function gorusGuncelle(dt) {
  const u = uc, h = azHareket || ayar.kademe === 'tam' || u.kirik ? 0 : sinirla((u.hiz.length() - 7) / 9, 0, 1) * 9 + (u.turbo > 0 ? 7 : 0); acilma += (h - acilma) * Math.min(1, dt * 3);
  const f = gorusAcisi(); if (Math.abs(f - kamera.fov) > .04) { kamera.fov = f; kamera.updateProjectionMatrix(); }
}
function boyut() {
  W = innerWidth; H = innerHeight; const d = devicePixelRatio || 1; dpr = Math.min(d, dokunmatikVar ? 1.5 : 2);
  renderer.setPixelRatio(Math.min(d, dokunmatikVar ? 1.5 : 1.75) * kalite); renderer.setSize(W, H, false); kamera.aspect = W / H; acilma = 0; kamera.fov = gorusAcisi(); kamera.updateProjectionMatrix();
  const w = Math.round(W * dpr), h = Math.round(H * dpr); if (osd.width !== w || osd.height !== h) { osd.width = w; osd.height = h; } osdT = -1;
}
/* Akıcılık: 1,5 saniye boyunca kare hızı düşükse çözünürlüğü bir basamak indir (telefon, yavaş bilgisayar, akıllı tahta).
   İndirmek işe yaramıyorsa (yavaşlığın nedeni ekran kartı değilse) eski netliğe dönülür. Bulunan basamak saklanır; her açılışta bir üstü yeniden denenir. */
let kalite = sinirla((+oku('fpvYaris.kalite') || 1) * 1.2, .5, 1), olcT = 0, olcN = 0, olcOnce = null, olcKilit = false;
function kaliteOlc(dt) {
  if (dt > .4) return; olcT += dt; olcN++; if (olcT < 1.5) return; const hiz = olcN / olcT; olcT = olcN = 0; if (olcKilit) return;
  if (olcOnce && hiz < olcOnce.hiz * 1.07 && hiz < 45) { kalite = olcOnce.kalite; olcKilit = true; } else if (hiz < 45 && kalite > .5) { olcOnce = { hiz, kalite }; kalite = Math.max(.5, kalite * (hiz < 24 ? .62 : .8)); } else { olcOnce = null; return; }
  yazK('fpvYaris.kalite', +kalite.toFixed(2)); boyut();
}

/* ---------- OSD (gözlük üstü yazılar) ---------- */
let W = 0, H = 0, dpr = 1, bildirimYazi = '', bildirimSon = 0;
function bildir(m, ms) { bildirimYazi = m; bildirimSon = performance.now() + (ms || 1200); }
const gurultu = document.createElement('canvas'); gurultu.width = 160; gurultu.height = 90;
const gg = gurultu.getContext('2d'), gImg = gg.createImageData(160, 90);
// Tam ekran perdeler tuvale her karede boyanmaz, sayfa katmanı olarak durur (telefonda çok daha ucuz): mercek kenarı, renk parlaması, geri sarma karartması
// metin genişliği pahalı bir ölçüm: aynı yazı aynı boyda bir kez ölçülür
const _gen = new Map(), genislik = (s, font) => { const a = font + '|' + s; let w = _gen.get(a); if (w === undefined) { og.font = font; w = og.measureText(s).width; if (_gen.size > 300) _gen.clear(); _gen.set(a, w); } return w; };
const sigdir = (s, b, F, en) => { while (b > 12 && genislik(s, F(b)) > en) b--; return b; };   // yazıyı en çok 'en' piksele sığdıran boy
let osdT = -1, perdeF = null, perdeK = null;
function perdeler() {
  const f = Math.abs(flas) > .02 ? Math.round(flas * 40) / 40 : 0, k = karart > .01 ? Math.round(Math.min(.92, karart) * 50) / 50 : 0;
  if (f !== perdeF) { const e = $('flas'); perdeF = f; e.style.setProperty('--r', f > 0 ? '90,255,170' : '255,80,70'); e.style.opacity = Math.abs(f); }
  if (k !== perdeK) { perdeK = k; $('karart').style.opacity = k; }
}
// ilk uçuşlarda adım adım ipucu: o anda gereken tek tuşu söyler
function ipucu() {
  const u = uc; if (ayar.kademe === 'yari' && u.kacti && !u.bitti && !u.kirik) return kollarAcik() ? 'Kapı geride kaldı: "Son kapı"ya dokun' : 'Kapı geride kaldı: R ile son kapıya dön';
  if (!acemi || ayar.kademe === 'tam' || u.bitti || u.kirik || u.sayac > 0 || u.geriSar > 0 || u.sira > 4) return '';
  const el = kollarAcik(), yon = kapiYonu(u), v = u.hiz.length();
  if (ayar.kademe === 'yardimli') {
    if (u.poz.y < 1.2) return 'Kalkıyoruz…';
    if (yon) return el ? `Kapı ${yon < 0 ? 'solda: sağ kolu sola' : 'sağda: sağ kolu sağa'} yatır` : `Kapı ${yon < 0 ? 'solda: ←' : 'sağda: →'} tuşuna bas`;
    if (v < 3) return el ? 'Sağ kolu ileri it: dron ilerler' : '↑ basılı tut: dron ilerler';
    return u.sira === 0 ? 'Işıkları izle, halkanın içinden geç' : '';
  }
  const k = P.kapilar[u.sira], dy = k ? k.merkez.y - u.poz.y : 0;
  if (Math.abs(dy) > 1 && k) return el ? `Sol kolu ${dy > 0 ? 'yukarı' : 'aşağı'} it: kapı ${dy > 0 ? 'yukarıda' : 'aşağıda'}` : dy > 0 ? 'W: kapı yüksekliğine çık' : 'S: kapı aşağıda, alçal';
  if (yon) return el ? `Kapı ${yon < 0 ? 'solda' : 'sağda'}: sol kolla dön` : `Kapı ${yon < 0 ? 'solda: A' : 'sağda: D'} · dönerken ↑'yı bırak`;
  return v < 3 ? (el ? 'Sağ kolu ileri it' : '↑ ile ilerle, virajdan önce bırak') : '';
}
function osdCiz() {
  // yazılar saniyede yaklaşık 20 kez yenilenir; akıcılık 3B görüntüye kalsın
  const sim = performance.now(); if (osdT > 0 && sim - osdT < 45) return; osdT = sim;
  og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, W, H);
  const u = uc, f = fz; if (!u) return;
  const analog = ayar.video === 'analog', tam = ayar.kademe === 'tam';
  // gövde parçaları görüş alanında: kanallı dronlarda alt köşelerde kanal, yarışçıda üstte pervane uçları
  if (tam && (f.tip === 'cine' || f.tip === 'whoop')) {
    og.fillStyle = 'rgba(15,18,22,.85)';
    for (const s of [-1, 1]) { og.beginPath(); og.ellipse(W / 2 + s * W * 0.52, H * 1.08, W * 0.2, H * 0.22, 0, 0, Math.PI * 2); og.fill(); }
  } else if (tam && f.tip === 'yaris' && u.gaz > 0.05) {
    og.strokeStyle = 'rgba(255,140,40,.1)'; og.lineWidth = 5;
    for (const s of [-1, 1]) { og.beginPath(); og.arc(W / 2 + s * W * 0.46, -H * 0.06, W * 0.12, 0, Math.PI); og.stroke(); }
  }
  // analog kar ve tarama çizgileri
  if (analog || u.statik) {
    const d = gImg.data, yog = u.statik ? 0.9 : 0.12 + Math.min(0.3, u.poz.distanceTo(P.kapilar[0].merkez) / 2500);
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() < yog ? 90 + Math.random() * 120 : 0; }
    gg.putImageData(gImg, 0, 0); og.imageSmoothingEnabled = false; og.drawImage(gurultu, 0, 0, W, H);
    og.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 3) og.fillRect(0, y, W, 1);
    if (u.statik) u.statik = Math.max(0.6, u.statik);
  }
  // yazılar: gölge bulanıklığı yerine koyu kenar çizgisi (telefonda ucuz)
  const fs = Math.max(13, Math.min(20, W / 60)), renkO = osdRenk(), font = `700 ${fs}px ui-monospace, Consolas, monospace`;
  og.font = font; og.textBaseline = 'top'; og.lineJoin = 'round'; og.lineWidth = 3.5; og.strokeStyle = 'rgba(6,10,18,.72)';
  const yaz = (s, x, y, hiz, renk) => { og.textAlign = hiz || 'left'; og.strokeText(s, x, y); og.fillStyle = renk || renkO; og.fillText(s, x, y); };
  const k = 16, V = u.Vh * f.t.hucre, dusuk = u.Vh < 3.5, dar = W < 700, od = u.od, carpan = CARPAN[ayar.kademe], simdi = performance.now();
  const ks = dar ? k + 46 : k;                                                 // dik telefonda sol yazılar da düğmelerin altına iner
  yaz(`${trs(V, 1)}V  %${Math.round(Math.max(0, u.soc) * 100)}`, k, ks, 'left', dusuk && (u.zaman * 3 % 1 < 0.5) ? '#ff6a5e' : undefined);
  const ad = tam ? (ayar.mod === 'akro' ? 'AKRO' : 'AÇI') : KADEME[ayar.kademe].ad.toLocaleUpperCase('tr-TR'); yaz(`${ad} ×${carpan}`, k, ks + fs * 1.3);
  if (ayar.kademe === 'yari') yaz('KORUMA ' + '■'.repeat(Math.max(0, u.hak)) + '□'.repeat(Math.max(0, KADEME.yari.hak - u.hak)), k, ks + fs * 2.6, 'left', u.hak < 2 ? '#ff9a7a' : '#bfe6ff');
  // sağ üst: düğmelerin altında süre, kapı, puan; altında kazanç yazıları akar
  const sure = u.basladi ? u.sure : 0, ky = k + 44, hedefP = u.bitti ? puanHesapla(u).toplam : puanHesapla(u).ara * carpan; puanGoster += (hedefP - puanGoster) * .3; if (Math.abs(hedefP - puanGoster) < 3) puanGoster = hedefP;
  yaz(`${String(Math.floor(sure / 60)).padStart(2, '0')}:${trs(sure % 60, 2).padStart(5, '0')}`, W - k, ky, 'right');
  yaz(`KAPI ${Math.max(0, Math.min(u.sira - 1, P.kapilar.length - 2))}/${P.kapilar.length - 2}`, W - k, ky + fs * 1.3, 'right', '#ffd27a');
  og.font = `800 ${fs * 1.35}px ui-monospace, Consolas, monospace`; yaz(binlik(puanGoster), W - k, ky + fs * 2.7, 'right', '#fff3b0'); og.font = font;
  { let y = ky + fs * 4.5 + (dar ? 104 : 0); for (let i = akis.length - 1; i >= 0; i--) { const a = akis[i], q = (simdi - a.t) / 1500; if (q > 1) { akis.splice(i, 1); continue; } og.globalAlpha = q > .7 ? (1 - q) / .3 : 1; yaz(a.yazi, W - k, y, 'right', a.renk); y += fs * 1.3; } og.globalAlpha = 1; }
  const kx = kollarAcik() && W < 1200 ? 168 : k;                                // dokunmatik kolların altında kalmasın
  const irt = `İRT ${trs(Math.max(0, u.poz.y), 1)}m`, hizY = `${Math.round(u.hiz.length() * 3.6)} km/sa`, hr = u.turbo > 0 ? '#5fe4ff' : undefined;
  if (W - 2 * kx < 230) { yaz(irt, W / 2, H - k - fs * 2.3, 'center'); yaz(hizY, W / 2, H - k - fs, 'center', hr); } else { yaz(irt, kx, H - k - fs); yaz(hizY, W - kx, H - k - fs, 'right', hr); }
  if (!dar && tam) yaz(`GAZ %${Math.round(u.gaz * 100)}`, W / 2, H - k - fs, 'center');
  if (!analog) { og.fillStyle = '#ff3b3b'; og.beginPath(); og.arc(W - k - fs * 6.2, ky + fs * 0.55, fs * 0.28, 0, 7); og.fill(); }
  // nişangâh
  og.strokeStyle = renkO; og.globalAlpha = .85; og.lineWidth = 2; og.beginPath();
  og.moveTo(W / 2 - 18, H / 2); og.lineTo(W / 2 - 6, H / 2); og.moveTo(W / 2 + 6, H / 2); og.lineTo(W / 2 + 18, H / 2); og.moveTo(W / 2, H / 2 - 6); og.lineTo(W / 2, H / 2 - 12); og.stroke(); og.globalAlpha = 1; og.lineWidth = 3.5; og.strokeStyle = 'rgba(6,10,18,.72)';
  // sıradaki kapıya ok (ekran dışındaysa)
  const hk = P.kapilar[u.sira];
  if (hk && !u.kirik) {
    const p = _bak.copy(hk.merkez).project(kamera), arkada = p.z > 1;
    if (arkada || Math.abs(p.x) > 0.9 || Math.abs(p.y) > 0.9) {
      let ax = arkada ? -p.x : p.x, ay = arkada ? -p.y : p.y; const m = Math.max(Math.abs(ax), Math.abs(ay)) || 1; ax /= m; ay /= m;
      const x = W / 2 + ax * (W / 2 - 60), y = H / 2 - ay * (H / 2 - 60), a = Math.atan2(-ay, ax), b = tam ? 1 : 1.7;
      og.save(); og.translate(x, y); og.rotate(a); og.scale(b, b); og.fillStyle = '#ffb04a'; og.beginPath(); og.moveTo(16, 0); og.lineTo(-10, -11); og.lineTo(-10, 11); og.closePath(); og.fill(); og.restore();
    }
  }
  if (u.sayac > 0) { og.font = `800 ${fs * 4}px Bricolage, Arial`; yaz(String(Math.ceil(u.sayac - 0.2)) === '0' ? 'KALK!' : String(Math.max(1, Math.ceil(u.sayac - 0.2))), W / 2, H * 0.32, 'center', '#ffb04a'); }
  const FS = (b) => `700 ${b}px Onest, Arial`, serit = (s, y, px, renk, zem) => { const b = sigdir(s, px, FS, W - 40), w = genislik(s, FS(b)); og.font = FS(b); og.fillStyle = zem; og.fillRect(W / 2 - w / 2 - 14, y - 6, w + 28, b + 14); yaz(s, W / 2, y, 'center', renk); return b + 20; };
  // üst orta: önce soru, sonra süre bölümü, sonra bildirim ya da ipucu; hangisi varsa sırayla alt alta
  // yatık telefonda kutular en üste, sol yazılarla düğmelerin arasına sığar: ufuk ve halkalar açık kalsın
  const kisa = !dar && H < 480, sol = k + genislik(`${ad} ×${carpan}`, font) + 14, sag = ustSol > sol + 160 ? ustSol - 12 : W - 390, bx = kisa ? (sol + sag) / 2 : W / 2, bw = kisa ? sag - sol : W - 40;
  let y0 = dar ? ky + fs * 4.6 : kisa ? 10 : W < 1000 ? 66 : Math.max(20, H * .06); const orta = Math.max(kisa ? 66 : y0, H * .2);
  const soru = od.soru.find((q) => q.durum === 1);
  if (soru && !u.kirik && !(u.geriSar > 0)) y0 += soruKutusu(soru, y0, fs * (dar ? 1.35 : 1.6), yaz, bx, bw);
  if (od.sure && od.sure.durum === 1 && !u.kirik) y0 += sureKutusu(u, od.sure, y0, fs, yaz, bx, bw);
  if (od.miknatis > 0 || u.turbo > 0) { const q = u.turbo > 0 ? ['TURBO', u.turbo / 2.2, '#19d3ff'] : ['MIKNATIS', od.miknatis / 9, '#ff7a8c'], w = 120, x = W / 2 - w / 2, y = H - k - (dar ? 200 : $('ucusTus').hidden ? fs * 2.9 : fs * 1.5 + 96); og.font = font; yaz(q[0], W / 2, y - fs * 1.25, 'center', q[2]); og.fillStyle = 'rgba(8,12,20,.6)'; og.fillRect(x, y, w, 7); og.fillStyle = q[2]; og.fillRect(x, y, w * Math.max(0, q[1]), 7); }
  const yb = Math.max(orta, y0 + 6);
  if (simdi < bildirimSon) serit(bildirimYazi, yb, fs * 1.25, '#ffe1b0', 'rgba(8,12,20,.5)');
  else { const s = ipucu(); if (s) serit(s, yb, fs * 1.25, '#ffffff', 'rgba(20,46,110,.72)'); }
  if (u.statik && u.kirik) { og.font = `800 ${fs * 2}px ui-monospace, monospace`; yaz(analog ? 'SİNYAL YOK' : 'BAĞLANTI KESİLDİ', W / 2, H / 2 - fs, 'center', '#ffffff'); }
}
// Soru: üstte işlem, altında sol (mavi) ve sağ (turuncu) halkanın yanıtı. Döndürdüğü sayı kapladığı yükseklik.
function soruKutusu(q, y, px, yaz, x0, en) {
  const F = (b) => `800 ${b}px Bricolage, Onest, Arial`; let s = q.m.endsWith('toplamı') || /[a-zıüşö]$/.test(q.m) ? q.m + '?' : q.m + ' = ?'; const b = sigdir(s, px, F, en - 24);
  const c = px * .95, a = '◀ ' + q.yanit[0], z = q.yanit[1] + ' ▶'; let w = genislik(s, F(b)); const wa = genislik(a, F(c)), wz = genislik(z, F(c)), ar = 26; w = Math.max(w, 2 * Math.max(wa, wz) + ar) + 24;
  const h = b + c + 26; og.fillStyle = 'rgba(8,12,20,.66)'; og.fillRect(x0 - w / 2, y, w, h); og.font = F(b); yaz(s, x0, y + 8, 'center', '#ffffff'); og.font = F(c); yaz(a, x0 - ar / 2, y + b + 14, 'right', '#8fb7ff'); yaz(z, x0 + ar / 2, y + b + 14, 'left', '#ffb45e'); return h + 8;
}
// Süre bölümü: kalan yol ÷ kalan süre = gereken en az hız
function sureKutusu(u, z, y, fs, yaz, x0, en) {
  const yol = Math.max(0, P.kapilar[P.zaman.son].s - u.s), kalan = Math.max(.05, z.kalan), g = yol / kalan * 3.6, yeter = u.hiz.length() * 3.6 >= g, w = Math.min(en, fs * 21), x = x0 - w / 2, r = kalan < 2.5 ? '#ff8a6a' : '#7dffb0';
  og.fillStyle = 'rgba(8,12,20,.66)'; og.fillRect(x, y, w, fs * 2.9); og.fillStyle = r; og.fillRect(x, y + fs * 2.9 - 5, w * Math.min(1, z.kalan / z.T), 5);
  og.font = `700 ${fs * 1.05}px ui-monospace, Consolas, monospace`; yaz(`${trs(yol, 0)} m ÷ ${trs(kalan, 1)} s`, x0, y + 5, 'center', '#ffffff'); yaz(g > 90 ? 'süre bitiyor' : `en az ${trs(g, 0)} km/sa`, x0, y + 5 + fs * 1.2, 'center', yeter ? '#7dffb0' : '#ffb45e'); return fs * 2.9 + 8;
}

/* ---------- Ses: motor uğultusu + kapı bip ---------- */
let ses = null;
function sesBaslat() {
  if (!sesAcik) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ses) {
      const c = new AC(), k = c.createGain(), f = c.createBiquadFilter(); k.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 1800;
      const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
      o1.connect(f); o2.connect(f); f.connect(k); k.connect(c.destination); o1.start(); o2.start();
      // rüzgâr: süzgeçten geçen hışırtı, hızla yükselir
      const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), q = n.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
      const rz = c.createBufferSource(), rs = c.createBiquadFilter(), rk = c.createGain(); rz.buffer = n; rz.loop = true; rs.type = 'bandpass'; rs.Q.value = .7; rs.frequency.value = 500; rk.gain.value = 0; rz.connect(rs); rs.connect(rk); rk.connect(c.destination); rz.start();
      ses = { c, k, o1, o2, rk, rs };
    }
    ses.c.resume();
  } catch (e) {}
}
function sesGuncelle() {
  if (!ses || !uc) return;
  const g = uc.kirik ? 0 : uc.gaz, fr = 90 + 520 * g * (5 / Math.max(2, fz.t.pervaneCap));
  ses.o1.frequency.setTargetAtTime(fr, ses.c.currentTime, 0.04); ses.o2.frequency.setTargetAtTime(fr * 1.5, ses.c.currentTime, 0.04);
  const v = uc.kirik ? 0 : uc.hiz.length(), acik = sesAcik && durum === 'ucus';
  ses.k.gain.setTargetAtTime(acik ? 0.022 + 0.05 * g : 0, ses.c.currentTime, 0.08);
  ses.rs.frequency.setTargetAtTime(280 + 70 * v, ses.c.currentTime, .12); ses.rk.gain.setTargetAtTime(acik ? Math.min(.16, .00045 * v * v) + (uc.turbo > 0 ? .06 : 0) : 0, ses.c.currentTime, .12);
}
function sesSus() { if (ses) for (const q of [ses.k, ses.rk]) q.gain.setTargetAtTime(0, ses.c.currentTime, 0.05); }
// 1 kapı, 2 bitiş, 3 kaplumbağa, 4 çarpma, 5 geri sarma ya da hak, 6 sürtme, 7 ışık ve altın (art arda toplandıkça incelir), 8 turbo, 9 elmas ve doğru yanıt, 10 hazine ve bitiş
function bip(tur, frekans) {
  if (!ses || !sesAcik) return;
  if (tur >= 9) return (tur === 9 ? [1047, 1568] : [784, 988, 1175, 1568]).forEach((f, i) => nota(f, i * .085, .22, .1, 'triangle'));
  const c = ses.c, t = c.currentTime, o = c.createOscillator(), k = c.createGain(), uzun = tur === 4 ? 0.5 : tur === 7 ? .09 : tur === 8 ? .36 : 0.14;
  o.type = tur === 4 ? 'sawtooth' : 'sine';
  o.frequency.value = frekans || { 1: 990, 2: 1320, 3: 440, 4: 120, 5: 330, 6: 180, 8: 260 }[tur]; if (tur === 8) o.frequency.exponentialRampToValueAtTime(1100, t + .32);
  k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(tur === 7 ? .05 : 0.12, t + 0.01); k.gain.exponentialRampToValueAtTime(0.0001, t + uzun);
  o.connect(k); k.connect(c.destination); o.start(t); o.stop(t + 0.6);
}

function nota(f, gec, uzun, ses0, tip) { const c = ses.c, t = c.currentTime + gec, o = c.createOscillator(), k = c.createGain(); o.type = tip; o.frequency.value = f; k.gain.setValueAtTime(.0001, t); k.gain.exponentialRampToValueAtTime(ses0, t + .012); k.gain.exponentialRampToValueAtTime(.0001, t + uzun); o.connect(k); k.connect(c.destination); o.start(t); o.stop(t + uzun + .05); }

/* ---------- Sonuç ---------- */
const yildizYaz = (n) => '★'.repeat(n) + `<i>${'★'.repeat(3 - n)}</i>`;
function sonuc(basarili) {
  if (durum !== 'ucus') return;
  durum = 'sonuc'; sesSus(); kollarUygula();
  const u = uc, f = fz, tam = ayar.kademe === 'tam', ort = u.hizSay ? u.hizTop / u.hizSay : 0, egim = u.hizSay ? u.egimTop / u.hizSay : 0;
  const anahtar = rekorAnahtar(P.ad, ayar.sablon, ayar.kademe), rekor = oku(anahtar), puan = puanHesapla(u); let kz = null;
  let baslik, metin, formul; const olcum = [], dugme = [];
  const siraNo = PARKUR_SIRA.indexOf(ayar.parkur), sonraki = PARKUR_SIRA[siraNo + 1], ustKademe = KADEME_SIRA[KADEME_SIRA.indexOf(ayar.kademe) + 1];
  $('sYildiz').hidden = !basarili;
  if (basarili) {
    const yeni = !rekor || u.sure < rekor; if (yeni) yazK(anahtar, u.sure);
    kz = ucusIsle(u, puan.toplam, P.ad, ayar.sablon);                          // yıldızlar yazılmadan önce: yeni kupa böyle anlaşılır
    const n = yildizHesapla(u), Y = oku('fpvYaris.yildiz') || {}, K = Y[ayar.kademe] = Y[ayar.kademe] || {}, hedef = hedefSure(P, ayar.kademe); K[P.ad] = Math.max(K[P.ad] || 0, n); yazK('fpvYaris.yildiz', Y);
    const temiz = u.kacanSay + u.donusSay === 0; $('sYildizlar').innerHTML = yildizYaz(n); $('sYildizNot').innerHTML = [[true, 'Parkuru bitirdin'], [temiz, temiz ? 'Hiç kapı kaçırmadın' : `Kapı kaçırmadan bitir (bu uçuşta ${u.kacanSay + u.donusSay} kez geri dönüldü)`], [u.sure <= hedef, `Hedef süre ${trs(hedef, 0)} s${u.sure <= hedef ? ', altında kaldın' : ''}`]].map(([v, s]) => `<li${v ? ' class="ol"' : ''}>${v ? '★' : '☆'} ${s}</li>`).join('');
    baslik = yeni && rekor ? 'Yeni rekor!' : 'Parkur tamam';
    olcum.push(['Süre', trs(u.sure, 2) + ' s'], ['Ortalama hız', trs(ort * 3.6, 0) + ' km/sa'], ['En yüksek hız', trs(u.maksHiz * 3.6, 0) + ' km/sa']);
    olcum.push(['Altın', `${u.od.say.altin}/${u.od.var.altin}`], ['Elmas', `${u.od.say.elmas}/${u.od.var.elmas}`], ['Doğru yanıt', `${u.od.say.soru}/${u.od.var.soru}`]);
    if (u.temasSay) olcum.push(['Sürtünme', u.temasSay + ' kez']);
    const bitenler = Object.keys(K).filter((q) => !aynaMi(q)).length, gec = (ayar.video === 'analog' ? 8 : 28) + ayar.ekGecikme, iyi = rekor && !yeni ? `En iyin <b>${trs(rekor, 2)} s</b>. ` : '';
    if (tam) {
      metin = `${iyi}Uçuş boyunca dron ortalama <b>${trs(der(egim), 0)}°</b> eğikti; kameran <b>${ayar.tilt}°</b> yukarı bakıyordu. Bu iki açı birbirine ne kadar yakınsa, hızlanırken ufuk ekranda o kadar düz kalır. Gözlükte gördüğün görüntü <b>${gec} ms</b> eskiydi: ortalama hızınla dron sen görmeden <b>${trs(ort * gec / 1000 * 100, 0)} cm</b> yol aldı.`;
      formul = `yatay itki = T·sin θ   ·   gecikme yolu = v·Δt = ${trs(ort, 1)} m/s × ${trs(gec / 1000, 3)} s ≈ ${trs(ort * gec / 1000, 2)} m`;
    } else {
      const yol = P.kapilar[P.kapilar.length - 1].s - P.kapilar[0].s;
      metin = iyi + (ustKademe && bitenler >= 2 && n >= 2 ? `Bu kademede ${bitenler} parkur bitirdin. ${ayar.kademe === 'yardimli' ? 'Sıradaki adım <b>Yarı yardımlı</b>: yükseklik de sana geçer.' : 'Hazır hissediyorsan <b>Tam bağımsız</b> kademede yardımlar kapanır; orada fren de sende.'}` : ayar.kademe === 'yardimli' ? 'Dron virajda kendiliğinden yavaşladı, çünkü aynı dönüş hızında daha yavaş giden daha dar bir çember çizer.' : `Virajdan önce ${kollarAcik() ? 'sağ kolu gevşetirsen' : "↑'yı bırakırsan"} çember daralır; dron kapıya daha düz girer.`);
      formul = `ortalama hız = yol / süre ≈ ${trs(yol, 0)} m / ${trs(u.sure, 1)} s ≈ ${trs(yol / u.sure, 1)} m/s   ·   dönüş yarıçapı r = v / ω`;
    }
    if (sonraki) dugme.push(['sonraki', `Sıradaki: ${PARKURLAR[sonraki].ad}`]);
    if (kz.yeniAyna) dugme.unshift(['ayna', 'Ayna hâlini uç']);
    if (ustKademe && bitenler >= 2) dugme.push(['ust', `${KADEME[ustKademe].ad} dene`]);
    dugme.push(['tekrar', 'Tekrar uç'], ['menu', 'Menü']);
  } else {
    const E = 0.5 * f.m * (u.carpV || 0) ** 2;
    baslik = { yer: 'Yere çakıldın', agac: 'Ağaca çarptın', kapi: 'Kapıya çarptın', batarya: 'Batarya bitti', kaya: 'Kayaya çarptın', kule: 'Kuleye çarptın', kopru: 'Köprüye çarptın' }[u.carpNe] || 'Düştün';
    olcum.push(['Çarpma hızı', trs(u.carpV || 0, 1) + ' m/s'], ['Kapı', `${Math.max(0, u.sira - 1)}/${P.kapilar.length - 2}`], ['Süre', trs(u.sure, 1) + ' s']);
    metin = u.carpNe === 'batarya'
      ? 'Bataryanın güvenle kullanılabilir kısmı bitti. Yarışta tam gaz akım çeker: gerilim düşer, itki gerilimin karesiyle azalır.'
      : `${f.T.koruma > 1 ? 'Kanallı gövde hafif sürtünmeleri affeder, ama bu darbe sınırın üstündeydi. ' : 'Yarış gövdesinde pervane koruması yok: bir engele hızlı değmek pervaneyi kırar. '}Engelin yanından geçerken yavaşlamak darbe enerjisini hızın karesiyle azaltır. Hafif düşüşlerde dron ters kalırsa <b>kaplumbağa modu</b> (T) motorları ters çevirip dronu doğrultur; gerçek yarışlarda da böyle yapılır.`;
    formul = u.carpNe === 'batarya' ? 'T ∝ V²' : `E = ½·m·v² = ½ · ${trs(f.m, 3)} kg · (${trs(u.carpV || 0, 1)} m/s)² ≈ ${trs(E, 1)} J`;
    dugme.push(['tekrar', 'Tekrar uç']); if (tam) dugme.push(['alt', 'Yarı yardımlı dene']); dugme.push(['menu', 'Menü']);
  }
  puanYaz(puan, kz);
  $('sUst').textContent = `${P.p.ad} · ${KADEME[ayar.kademe].ad} · ${SABLONLAR[ayar.sablon].ad}`;
  $('sBaslik').textContent = baslik;
  $('sOlcum').innerHTML = olcum.map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('');
  $('sMetin').innerHTML = metin; $('sFormul').textContent = formul;
  $('sDugmeler').innerHTML = dugme.map(([k, y]) => `<button type="button" data-sonuc="${k}">${y}</button>`).join('');
  $('sonuc').hidden = false; $('sonuc').firstElementChild.scrollTop = 0; $('turtle').hidden = true; $('sDugmeler').firstElementChild.focus({ preventScroll: true });
}
// Puan dökümü: (ara toplam) × kademe çarpanı + bitirme ödülü. Yarım kalan uçuşun puanı da görünür ama kitaba yazılmaz.
function puanYaz(p, kz) {
  const kd = ayar.kademe, isaret = [];
  $('sPuan').innerHTML = `<b>${binlik(p.toplam)}</b> puan${kz ? (kz.yeniEn ? (kz.eskiPuan ? ` <em>en iyin (önceki ${binlik(kz.eskiPuan)})</em>` : ' <em>rekor kitabına yazıldı</em>') : ` <small>bu parkurda en iyin ${binlik(kz.eskiPuan)}</small>`) : ' <small>parkuru bitirince rekor kitabına yazılır</small>'}`;
  if (kz) {
    if (kz.yeniKupa) isaret.push([kupaCiz(kd, true, 26), `<b>${KUPA[kd]}</b> kazandın: ${P.p.ad}`]);
    if (kz.yeniAyna) isaret.push(['⇄', `<b>Ayna hâli açıldı:</b> aynı parkur, sağı solu ters`]);
    if (kz.yeniKupa && kd !== 'yardimli' && kupaSay(kd) === 1) isaret.push(['▣', `<b>${kd === 'tam' ? 'Altın' : 'Gümüş'} gözlük yazısı</b> açıldı: menüde Ayarlar`]);
    if (kz.yeniHazine) isaret.push(['◆', `<b>${HAZINE[P.taban]}</b> koleksiyonuna eklendi`]);
    if (kz.yeniRutbe) isaret.push(['★', `Yeni rütben: <b>${kz.rutbe.ad}</b>`]);
    if (kz.sira && kitapOku().ilk10.length > 1) isaret.push([String(kz.sira), kz.sira === 1 ? 'Bütün uçuşlarının <b>en yüksek puanı</b>' : `En iyi on uçuşunda <b>${kz.sira}. sıra</b>`]);
  }
  $('sKazanc').innerHTML = isaret.map(([a, b]) => `<li><i>${a}</i><span>${b}</span></li>`).join(''); $('sKazanc').hidden = !isaret.length;
  $('sDokum').innerHTML = `<table>${p.satir.map((q) => `<tr><th scope="row">${q.ad}</th><td>${q.n} × ${q.p}</td><td>${binlik(q.t)}</td></tr>`).join('')}<tr class="ara"><th scope="row">Ara toplam</th><td></td><td>${binlik(p.ara)}</td></tr>${p.carpan > 1 ? `<tr><th scope="row">${KADEME[kd].ad} çarpanı</th><td>× ${p.carpan}</td><td>${binlik(p.ara * p.carpan)}</td></tr>` : ''}${p.bitis ? `<tr><th scope="row">Parkuru bitirme ödülü</th><td></td><td>+ ${binlik(p.bitis)}</td></tr>` : ''}<tr class="top"><th scope="row">Toplam</th><td></td><td>${binlik(p.toplam)}</td></tr></table>`;
}
function sonucDugme(k) {
  if (k === 'menu') return menuyeDon();
  if (k === 'sonraki') ayar.parkur = PARKUR_SIRA[PARKUR_SIRA.indexOf(ayar.parkur) + 1];
  if (k === 'ust') ayar.kademe = KADEME_SIRA[KADEME_SIRA.indexOf(ayar.kademe) + 1];
  if (k === 'alt') ayar.kademe = 'yari';
  if (k === 'ayna') ayar.ayna = true;
  ucusBaslat();
}
function menuyeDon() {
  durum = 'menu'; document.body.classList.remove('ucusta'); sesSus(); uc = null; $('menu').hidden = false; $('sonuc').hidden = true; $('ust').hidden = true; $('turtle').hidden = true;
  D.sifirla(); D.yardimGoster(true); kollarUygula(); menuDoldur(); boyut();
}

/* ---------- Menü ---------- */
const KADEME_KART = {
  yardimli: [3, '<i>Sende:</i> yön ve hız.<br><i>Dronda:</i> yükseklik, virajda yavaşlama, kapıya yumuşak hizalanma.', 'Dron burnunun baktığı yere gider, tuşu bırakınca durur. Kapıya çarpsan da kırılmaz; kapı kaçarsa geri sarılır, yeniden denersin. Dönmeyi hep sen yaparsın.'],
  yari: [2, '<i>Sende:</i> yön, hız ve yükseklik.<br><i>Dronda:</i> kaymayı azaltma, bırakınca fren.', 'Dron burnunu biraz geriden izler: virajdan önce yavaşla, erken dön. Üç koruma hakkın var; bitince son kapıdan devam edersin. Kapıyı kaçırırsan R.'],
  tam: [0, '<i>Sende:</i> her şey.<br><i>Dronda:</i> yardım yok. Gerçek yarış uçuşu.', 'Dron eski yönüne kaymayı sürdürür; durdurmak için ters yöne eğmen gerekir. Tuşa kısa dokunuş küçük, uzun basış büyük komut verir. Akro için kumanda ya da oyun kolu önerilir.'],
};
function onerilenKademe() { const say = (k) => Object.keys(yildizlariOku(k)).filter((q) => !aynaMi(q)).length, y = say('yardimli'), a = say('yari'); return a >= 3 ? 'tam' : y >= 3 ? 'yari' : 'yardimli'; }
function menuDoldur() {
  const odak = klavyeGezinme && document.activeElement ? Object.entries(document.activeElement.dataset || {})[0] : null;
  const on = onerilenKademe(), ilk = on === 'yardimli' && !Object.keys(yildizlariOku('yardimli')).length;
  $('kademeler').innerHTML = KADEME_SIRA.map((k) => `<button class="kademe" type="button" data-kademe="${k}" aria-pressed="${k === ayar.kademe}"><span class="oneri">${k === on ? (ilk ? 'Buradan başla' : 'Sıradaki adımın') : ''}</span><b>${KADEME[k].ad}</b><span class="guc" title="Uçuş yardımı">${[1, 2, 3].map((i) => `<u class="${i <= KADEME_KART[k][0] ? 'd' : ''}"></u>`).join('')}</span><small>${KADEME_KART[k][1]}</small><small class="odulu">${kupaCiz(k, true, 18)}<span><b>Puan ×${CARPAN[k]}</b>, bitirene ${KUPA[k].toLocaleLowerCase('tr-TR')} ve +${binlik(BITIS[k])}${k === 'yari' ? ', ayna parkur' : k === 'tam' ? ', altın gözlük yazısı' : ''}</span></small></button>`).join('');
  $('menuTus').innerHTML = kollarAcik() ? `<div style="align-items:flex-start;font-size:13px">${KOL_YAZI[ayar.kademe]}</div>` : tusHtml(ayar.kademe); $('kademeBilgi').textContent = kollarAcik() ? KADEME_KART[ayar.kademe][2].replace('tuşu bırakınca', 'kolu bırakınca').replace('Kapıyı kaçırırsan R.', 'Kapıyı kaçırırsan "Son kapı"ya dokun.').replace(/ Tuşa kısa .*? verir\./, '') : KADEME_KART[ayar.kademe][2];
  document.body.classList.toggle('dokun', kollarAcik());
  const Y = yildizlariOku(ayar.kademe), Kt = kitapOku(), puanT = kitapPuani(Kt), ac = aynaAcik(ayar.parkur);
  $('parkurlar').innerHTML = PARKUR_SIRA.map((k) => { const a = ayar.ayna && aynaAcik(k) ? k + AYNA : k, v = PARKURLAR[k], r = oku(rekorAnahtar(a, ayar.sablon, ayar.kademe)), n = Y[a] || 0, e = Kt.en[a + '.' + ayar.kademe];
    return `<button class="kart" type="button" data-parkur="${k}" aria-pressed="${k === ayar.parkur}"><img src="gorsel/${k}.webp" alt="" width="104" height="78" loading="lazy"${a === k ? '' : ' style="transform:scaleX(-1)"'}><span class="tur">${v.tur} <span class="zor" aria-label="Zorluk ${v.zorluk} / 4">${'●'.repeat(v.zorluk)}${'○'.repeat(4 - v.zorluk)}</span><span class="kupalar">${KADEME_SIRA.filter((q) => kupaVar(k, q)).map((q) => kupaCiz(q, true, 15)).join('')}</span></span><b>${v.ad}${a === k ? '' : ' · ayna'}</b><small>${v.kisa}</small>${n || r ? `<small class="rek">${n ? `<span class="yildiz">${yildizYaz(n)}</span> ` : ''}${[e ? `${binlik(e[0])} puan` : '', r ? `${trs(r, 2)} s` : ''].filter(Boolean).join(' · ')}</small>` : ''}</button>`; }).join('');
  document.querySelectorAll('[data-yon]').forEach((c) => { const q = c.dataset.yon === 'ayna'; c.disabled = q && !ac; c.setAttribute('aria-pressed', q === (ayar.ayna && ac)); });
  $('yonBilgi').innerHTML = ac ? 'Ayna hâlinde parkurun sağı solu yer değiştirir; süresi, puanı ve yıldızları ayrı tutulur.' : `<b>${PARKURLAR[ayar.parkur].ad}</b> parkurunu Yarı yardımlı ya da Tam bağımsız kademede bitirince ayna hâli açılır: sağı solu ters, puanı ayrı.`;
  document.querySelectorAll('[data-gozluk]').forEach((c) => { const q = c.dataset.gozluk, a = gozlukAcik(q); c.disabled = !a; c.setAttribute('aria-pressed', q === (gozlukAcik(ayar.gozluk) ? ayar.gozluk : 'beyaz')); });
  $('kitapAc').innerHTML = `<span>Rekor kitabı</span><b>${rutbeBul(puanT).ad}</b><small>${binlik(puanT)} puan · hazine ${Object.keys(Kt.hazine).length}/${PARKUR_SIRA.length}</small>`;
  $('dronlar').innerHTML = Object.entries(SABLONLAR).map(([k, v]) => `<button class="cip" type="button" data-sablon="${k}" aria-pressed="${k === ayar.sablon}">${v.ad}</button>`).join('');
  const f = dronHazirla(ayar.sablon);
  $('dronBilgi').innerHTML = `<b>${f.T.ad}</b> · ${trs(f.kutle.toplam, 0)} g · itki/ağırlık ${trs(f.TWR, 1)} · en hızlı dönüş ${Math.round(der(f.oranMaks))}°/s. ${f.T.not}`;
  $('tamAyar').hidden = ayar.kademe !== 'tam';
  document.querySelectorAll('[data-mod]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.mod === ayar.mod));
  $('ozet').innerHTML = `<b>${KADEME[ayar.kademe].ad}</b> kademe, <b>${parkurTanim(parkurAdi()).ad}</b>, ${SABLONLAR[ayar.sablon].ad}`;
  if (odak) { const e = document.querySelector(`[data-${odak[0]}="${odak[1]}"]`); if (e) e.focus(); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sonuc) return sonucDugme(b.dataset.sonuc);
  if (b.dataset.kademe) { ayar.kademe = b.dataset.kademe; secimYaz(); menuDoldur(); }
  if (b.dataset.sablon) { ayar.sablon = b.dataset.sablon; secimYaz(); menuDoldur(); }
  if (b.dataset.parkur) { ayar.parkur = b.dataset.parkur; secimYaz(); menuDoldur(); parkurKur(parkurAdi()); }
  if (b.dataset.yon) { ayar.ayna = b.dataset.yon === 'ayna'; secimYaz(); menuDoldur(); parkurKur(parkurAdi()); }
  if (b.dataset.gozluk) { ayar.gozluk = b.dataset.gozluk; secimYaz(); menuDoldur(); }
  if (b.dataset.kollar) {
    ayar.kollar = b.dataset.kollar; yazK('fpvYaris.kollar', ayar.kollar); menuDoldur();
    document.querySelectorAll('[data-kollar]').forEach((c) => c.setAttribute('aria-pressed', c === b)); kollarUygula();
  }
  for (const anahtar of ['mod', 'video', 'gecikme']) if (b.dataset[anahtar] !== undefined) {
    ayar[anahtar === 'gecikme' ? 'ekGecikme' : anahtar] = anahtar === 'gecikme' ? +b.dataset[anahtar] : b.dataset[anahtar];
    document.querySelectorAll(`[data-${anahtar}]`).forEach((c) => c.setAttribute('aria-pressed', c === b)); if (anahtar === 'mod') secimYaz();
  }
});
$('tilt').addEventListener('input', (e) => { ayar.tilt = +e.target.value; $('tiltYaz').textContent = ayar.tilt + '°'; });
$('basla').addEventListener('click', ucusBaslat); $('kitapAc').addEventListener('click', kitapAc); $('kKapat').addEventListener('click', kitapKapat); $('bMenu').addEventListener('click', menuyeDon);
$('turtle').addEventListener('click', kaplumbaga); $('bSon').addEventListener('click', sonKapi);
$('bTus').addEventListener('click', () => { tusGoster = !tusGoster; yazK('fpvYaris.tusGoster', tusGoster); tusPaneli(); $('bTus').blur(); });
$('bKollar').addEventListener('click', () => {
  ayar.kollar = kollarAcik() ? 'kapali' : 'acik'; yazK('fpvYaris.kollar', ayar.kollar);
  document.querySelectorAll('[data-kollar]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.kollar === ayar.kollar)); kollarUygula();
});
document.querySelectorAll('[data-kollar]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.kollar === ayar.kollar));
$('bSes').addEventListener('click', () => { sesAcik = !sesAcik; $('bSes').textContent = 'Ses: ' + (sesAcik ? 'açık' : 'kapalı'); if (sesAcik) sesBaslat(); else sesSus(); });

/* ---------- Döngü ---------- */
let menuS = 0, son = performance.now(), birikim = 0, tZaman = 0;
const _bak = new THREE.Vector3();
addEventListener('resize', boyut);
function isikTopla(u) {
  const o = u.od; if (u.geriSar > 0 || u.kirik || o.on.distanceToSquared(u.poz) > 200) return;
  for (let i = 0; i < P.isiklar.length; i++) {
    const q = P.isiklar[i]; if (q.alindi || Math.abs(q.s - u.s) > 6 || parcaUzak2(o.on, u.poz, q.p) > 2.6) continue;
    D.isikSondur(i); o.say.isik++; u.dizi = u.zaman - u.isikSon < 1.6 ? Math.min(12, (u.dizi || 0) + 1) : 0; u.isikSon = u.zaman; bip(7, 660 * Math.pow(2, u.dizi / 12));
  }
}
function dongu(simdi) {
  // yavaş cihazda da oyun gerçek hızında aksın: 0,1 saniyeye kadar olan kareler olduğu gibi işlenir
  const ham = (simdi - son) / 1000, dt = Math.min(.1, Math.max(0, ham)); son = simdi; tZaman += dt;
  if (durum === 'ucus' || durum === 'sonuc') {
    const u = uc;
    if (durum === 'ucus') {
      girdiOku(dt);
      if (u.cevirme > 0) {   // kaplumbağa: 0,9 s içinde gövdeyi düzle
        u.cevirme -= dt; _e.setFromQuaternion(u.q, 'YXZ'); _q2.setFromEuler(new THREE.Euler(0, _e.y, 0, 'YXZ'));
        u.q.slerp(_q2, Math.min(1, dt * 4)); if (u.cevirme <= 0) { u.ters = false; u.q.copy(_q2); bildir('Dron düzeldi', 900); }
      }
      birikim += dt; while (birikim >= ADIM) { ucusAdim(u, girdi, ADIM); birikim -= ADIM; if (u.kirik) break; }
      if (ayar.kademe !== 'tam') isikTopla(u);
      odulAdim(u, dt); kaliteOlc(ham); gorusGuncelle(dt);
    }
    flas *= Math.exp(-dt * 4.5); if (!(u.geriSar > 0)) karart *= Math.exp(-dt * 5); perdeler();
    if (!(u.kirik && ayar.video === 'dijital' && u.statik)) kameraGuncelle();   // dijital: çarpınca görüntü donar
    D.guncelle(tZaman, dt, kamera, u); sesGuncelle();
  } else {
    // menü arka planı: parkur boyunca kendi kendine akan uçuş
    menuS += dt * 9; if (menuS > P.uzunluk - 14) menuS = 0;
    P.nokta(menuS, kamera.position); P.nokta(menuS + 8, _bak); kamera.position.y += .25; kamera.lookAt(_bak);
    kamera.rotateZ(sinirla(sar(P.yon(menuS + 5) - P.yon(menuS)) * .7, -.3, .3)); D.menuS = menuS; D.guncelle(tZaman, dt, kamera, null);
  }
  renderer.render(sahne, kamera);
  if (durum !== 'menu') osdCiz(); else if (osd.dolu !== false) { og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, osd.width, osd.height); flas = karart = 0; perdeler(); } osd.dolu = durum !== 'menu';
  requestAnimationFrame(dongu);
}

{ const h = new URLSearchParams(location.hash.slice(1)); if (SABLONLAR[h.get('dron')]) ayar.sablon = h.get('dron'); if (PARKURLAR[h.get('parkur')]) ayar.parkur = h.get('parkur'); if (KADEME[h.get('kademe')]) ayar.kademe = h.get('kademe'); }
boyut(); menuDoldur(); kollarUygula();
// kapı yazıları sayfanın yazı tipiyle çizilsin: yazı tipi hazır olunca dünyayı kur (en çok 1,2 s bekle)
{ let basladi = false; const basla = () => { if (basladi) return; basladi = true; parkurKur(parkurAdi()); son = performance.now(); requestAnimationFrame(dongu); };
  if (document.fonts && document.fonts.load) { Promise.all([document.fonts.load('800 40px "Bricolage"', 'Aş√60°'), document.fonts.load('600 40px "Fraunces"', 'sin')]).then(basla, basla); setTimeout(basla, 1200); } else basla(); }
