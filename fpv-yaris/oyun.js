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
const trs = (x, b) => Number(x).toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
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
function kollarUygula() {
  const goster = durum === 'ucus' && kollarAcik();
  $('kolSol').hidden = $('kolSag').hidden = !goster;
  document.body.classList.toggle('bitisik', goster && innerWidth >= 1200);
  $('bKollar').textContent = 'Kollar: ' + (kollarAcik() ? 'açık' : 'kapalı');
  const y = ayar.kademe === 'yardimli';
  $('kolSol').querySelector('span').textContent = akroMu() ? 'gaz · dönüş' : 'yükseklik · dönüş';
  $('kolSag').querySelector('span').textContent = y ? 'ilerle · dön' : 'ileri · yana';
  tusPaneli();
}
addEventListener('pointerdown', (e) => { klavyeGezinme = false; if (!dokunmatikVar && (e.pointerType === 'touch' || e.pointerType === 'pen')) { dokunmatikVar = true; kollarUygula(); } }, { passive: true });
addEventListener('touchstart', () => { if (!dokunmatikVar) { dokunmatikVar = true; kollarUygula(); } }, { passive: true });
addEventListener('resize', () => kollarUygula());
let durum = 'menu', sesAcik = true, klavyeGezinme = false;

/* ---------- 3B sahne ---------- */
const tuval = $('sahne'), osd = $('osd'), og = osd.getContext('2d');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('.giris').textContent = 'Bu tarayıcı 3B görüntüyü açamıyor (WebGL kapalı ya da desteklenmiyor). Başka bir tarayıcı ya da cihaz dene.'; throw e; }
renderer.outputEncoding = THREE.sRGBEncoding;
const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(100, 1, 0.08, 1500);
const isiklar = { gok: new THREE.HemisphereLight('#ffffff', '#666666', .8), gunes: new THREE.DirectionalLight('#ffffff', 1) }; sahne.add(isiklar.gok, isiklar.gunes);

let P = null, D = null, uc = null, fz = null;
function parkurKur(ad) {
  if (P && P.ad === ad) return;
  if (D) D.yokEt(); P = parkurHazirla(ad); D = dunyaKur(P, sahne, isiklar, renderer.capabilities.getMaxAnisotropy()); D.sifirla(); D.yardimGoster(true); menuS = 0;
}

/* ---------- Uçuş ---------- */
function ucusBaslat() {
  secimYaz(); fz = dronHazirla(ayar.sablon); parkurKur(parkurAdi()); D.sifirla(); D.yardimGoster(ayar.kademe !== 'tam');
  const n = (oku('fpvYaris.ucus') || {}); n[ayar.kademe] = (n[ayar.kademe] || 0) + 1; yazK('fpvYaris.ucus', n); acemi = n[ayar.kademe] <= 4;
  uc = ucusKur(P, fz, { kademe: ayar.kademe, mod: ayar.mod, ilk: n[ayar.kademe] <= 2 }, olay); uc.isikSon = 0; D.odul.kur(odulKur(uc)); akis.length = 0; puanGoster = 0;
  girdi.gaz = girdi.tirman = girdi.yaw = girdi.pitch = girdi.roll = 0; for (const k in yum) yum[k] = 0; birikim = 0; gazKoluOrta = false; flas = 0; karart = 0;
  durum = 'ucus'; document.body.classList.add('ucusta'); $('menu').hidden = true; $('sonuc').hidden = true; $('ust').hidden = false; $('turtle').hidden = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  kollarUygula(); boyut(); sesBaslat();
}
let flas = 0, karart = 0, acemi = true;
const YON_YAZI = { '-1': 'solda: ←', 0: 'karşıda: ↑', 1: 'sağda: →' };
// ekranın yanında akan kısa kazanç yazıları
const akis = []; let puanGoster = 0;
const KAZANC = { altin: 'Altın', elmas: 'Elmas', hazine: 'Hazine', yildiz: 'Kayan yıldız', soru: 'Doğru yanıt', zaman: 'Süre bölümü' };
function akisEkle(yazi, renk) { akis.push({ yazi, renk, t: performance.now() }); if (akis.length > 4) akis.shift(); }
function odulAlindi(v) {
  const u = uc, tur = v.tur; if (v.p) D.odul.parilti(tur, v.p, u.hiz);
  if (tur === 'altin') { bip(7, 784 * Math.pow(2, Math.min(12, v.seri) / 12)); if (akis.length && akis[akis.length - 1].altin && performance.now() - akis[akis.length - 1].t < 900) { const a = akis[akis.length - 1]; a.altin++; a.yazi = `+${a.altin * PUAN.altin} Altın`; a.t = performance.now(); } else { akisEkle(`+${PUAN.altin} Altın`, '#ffd23c'); akis[akis.length - 1].altin = 1; } return; }
  if (tur === 'turbo') { bip(8); bildir('TURBO!', 900); return; }
  if (tur === 'miknatis') { bip(9); bildir('Mıknatıs: altınlar sana gelir', 1500); return; }
  bip(tur === 'hazine' ? 2 : 9); akisEkle(`+${binlik(v.puan)} ${KAZANC[tur]}`, { elmas: '#8fe6ff', hazine: '#ffb04a', yildiz: '#ffe27a', soru: '#7dffb0', zaman: '#7dffb0' }[tur]);
  if (tur === 'hazine') bildir(`Hazineyi buldun: ${HAZINE[P.taban]}`, 2200); else if (tur === 'soru') bildir(`Doğru! ${v.s.m} = ${v.s.d}`.replace(/^(Doğru! Hangisi asal sayı) = /, 'Doğru! Asal olan: ').replace('Asal olan: ', ''), 1500); else if (tur === 'zaman') bildir(`Yetiştin! ${trs(v.kalan, 1)} s kala`, 1600);
}
function olay(ad, v) {
  const u = uc;
  if (ad === 'odul') return odulAlindi(v);
  if (ad === 'yanlis') { bip(6); return bildir(v.m.startsWith('Hangisi') ? `${v.d} asal, ${v.y} değil` : `${v.m} = ${v.d}`, 2200); }
  if (ad === 'soru' || ad === 'sorukacti') return;
  if (ad === 'zaman') { bip(5); return bildir(`${ZAMAN_AD[P.taban]}! Üç kapıyı ${trs(v.T, 0)} saniyede geç`, 1900); }
  if (ad === 'zamanbitti') return bildir('Süre doldu, uçuşa devam', 1100);
  if (ad === 'yildizgeldi') { bip(9); return bildir('Kayan yıldız! Peşinden git, yakala', 1800); }
  if (ad === 'yildizgitti') return;
  if (ad === 'kapi') {
    flas = 1; bip(u.bitti ? 2 : 1);
    if (u.bitti) { bildir('BİTİŞ!', 1200); setTimeout(() => { if (uc === u) sonuc(true); }, 900); }
    else if (u.sira === 1) bildir('Başla!', 700);
    else bildir(`${u.sira - 1}/${P.kapilar.length - 2}`, 500);
  } else if (ad === 'gerisar') { karart = 1; bip(5); bildir({ uzak: 'Parkurdan uzaklaştın, geri dönüyoruz', takildi: 'Araya sıkıştın, geri sarıyoruz' }[v] || 'Kapı kaçtı, geri sarıyoruz', 1100); }
  else if (ad === 'alindi') bildir(`Tekrar dene · kapı ${dokunmatikVar && kollarAcik() ? { '-1': 'solda', 0: 'karşıda', 1: 'sağda' }[v] : YON_YAZI[v]}`, 2200);
  else if (ad === 'kacti') bildir(`Kapıyı kaçırdın · geri dön ya da ${dokunmatikVar && kollarAcik() ? '"Son kapı"ya dokun' : 'R ile son kapıya geç'}`, 2600);
  else if (ad === 'surt') bip(6);
  else if (ad === 'hak') { flas = -1; bip(5); bildir(v > 0 ? `Çarptın · ${v} koruma hakkın kaldı` : 'Koruma hakkın bitti', 1500); }
  else if (ad === 'hakbitti') { karart = .8; bildir(`${u.basladi ? 'Son kapıdan devam (+5 s)' : 'Baştan alıyoruz'} · haklar yenilendi`, 2200); }
  else if (ad === 'takildi' || ad === 'uzaklasti') { karart = .8; bildir(`${ad === 'takildi' ? 'Araya sıkıştın' : 'Parkurdan çok uzaklaştın'} · ${u.basladi ? 'son kapıdan devam (+3 s)' : 'baştan alıyoruz'}`, 2200); }
  else if (ad === 'devrildi') { $('turtle').hidden = false; bildir('Ters düştün. Kaplumbağa modu ile çevir (T)', 2400); }
  else if (ad === 'carp') { sesSus(); bip(4); setTimeout(() => { if (uc === u) sonuc(false); }, 1400); }   // bu arada yeni uçuş başladıysa eski sonucu gösterme
}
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

const kollar = { kolSol: { x: 0, y: -1, aktif: false }, kolSag: { x: 0, y: 0, aktif: false } };
function kolKur(id) {
  const el = $(id), top = el.querySelector('i'), k = kollar[id];
  const guncelle = (e) => {
    const r = el.getBoundingClientRect(), x = sinirla((e.clientX - r.left) / r.width * 2 - 1, -1, 1), y = sinirla(-((e.clientY - r.top) / r.height * 2 - 1), -1, 1);
    k.x = x; k.y = y; top.style.transform = `translate(${x * 40}px,${-y * 40}px)`;
  };
  el.addEventListener('pointerdown', (e) => { k.aktif = true; el.setPointerCapture(e.pointerId); guncelle(e); });
  el.addEventListener('pointermove', (e) => { if (k.aktif) guncelle(e); });
  const birak = () => {
    k.aktif = false; k.x = 0;
    if (!(id === 'kolSol' && akroMu())) k.y = 0;                               // akroda gaz kolu yaylı değil
    top.style.transform = `translate(0px,${-k.y * 40}px)`;
  };
  el.addEventListener('pointerup', birak); el.addEventListener('pointercancel', birak);
}
kolKur('kolSol'); kolKur('kolSag');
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
    if (L.aktif || L.x) girdi.yaw = L.x;
    if (akro) { if (L.aktif || L.y > -1) girdi.gaz = (L.y + 1) / 2; } else if (L.aktif) girdi.tirman = Math.abs(L.y) < .18 ? 0 : L.y;
    if (S.aktif || S.x || S.y) {
      if (yard) { girdi.pitch = S.y; if (S.x || !L.aktif) girdi.yaw = Math.abs(S.x) < .1 ? 0 : S.x; } else { girdi.roll = S.x; girdi.pitch = S.y; }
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
function boyut() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * kalite); renderer.setSize(W, H, false); kamera.aspect = W / H;
  const f = durum === 'menu' ? 82 : KAM[ayar.kademe].fov; kamera.fov = W / H < 1 ? f + 15 : f; kamera.updateProjectionMatrix();
  const w = Math.round(W * dpr), h = Math.round(H * dpr); if (osd.width !== w || osd.height !== h) { osd.width = w; osd.height = h; }
}
// Akıcılık: iki saniye boyunca kare hızı düşükse çözünürlüğü bir basamak indir (yavaş bilgisayar, akıllı tahta)
let kalite = 1, olcT = 0, olcN = 0;
function kaliteOlc(dt) {
  olcT += dt; olcN++; if (olcT < 2) return; const hiz = olcN / olcT; olcT = olcN = 0;
  if (hiz < 38 && kalite > .5) { kalite = Math.max(.5, kalite * (hiz < 22 ? .65 : .8)); boyut(); }
}

/* ---------- OSD (gözlük üstü yazılar) ---------- */
let W = 0, H = 0, dpr = 1, bildirimYazi = '', bildirimSon = 0;
function bildir(m, ms) { bildirimYazi = m; bildirimSon = performance.now() + (ms || 1200); }
const gurultu = document.createElement('canvas'); gurultu.width = 160; gurultu.height = 90;
const gg = gurultu.getContext('2d'), gImg = gg.createImageData(160, 90);
let merceg = null, mercegK = '';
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
  // kenar karartması (gözlük merceği)
  const mk = W + 'x' + H + tam; if (mk !== mercegK) { mercegK = mk; merceg = og.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75); merceg.addColorStop(0, 'rgba(0,0,0,0)'); merceg.addColorStop(1, tam ? 'rgba(0,0,0,.55)' : 'rgba(0,0,0,.34)'); }
  og.fillStyle = merceg; og.fillRect(0, 0, W, H);
  // kapı geçişi (yeşil) ve çarpma (kırmızı) parlaması; geri sarmada perde
  if (Math.abs(flas) > .02) { const q = Math.abs(flas), g = og.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.max(W, H) * .62), r = flas > 0 ? '90,255,170' : '255,80,70'; g.addColorStop(0, `rgba(${r},0)`); g.addColorStop(1, `rgba(${r},${.55 * q})`); og.fillStyle = g; og.fillRect(0, 0, W, H); }
  if (karart > .01) { og.fillStyle = `rgba(8,12,20,${Math.min(.92, karart)})`; og.fillRect(0, 0, W, H); }
  // yazılar
  const fs = Math.max(13, Math.min(20, W / 60));
  og.font = `700 ${fs}px ui-monospace, Consolas, monospace`; og.textBaseline = 'top';
  og.shadowColor = 'rgba(0,0,0,.8)'; og.shadowBlur = 3;
  og.lineJoin = 'round'; og.lineWidth = 3.5; og.strokeStyle = 'rgba(6,10,18,.6)';
  const yaz = (s, x, y, hiz, renk) => { og.textAlign = hiz || 'left'; og.strokeText(s, x, y); og.fillStyle = renk || '#f4f7ff'; og.fillText(s, x, y); };
  const k = 16, V = u.Vh * f.t.hucre, dusuk = u.Vh < 3.5, dar = W < 700;
  yaz(`${trs(V, 1)}V  ${f.t.hucre}S`, k, k, 'left', dusuk && (u.zaman * 3 % 1 < 0.5) ? '#ff6a5e' : undefined);
  yaz(`%${Math.round(Math.max(0, u.soc) * 100)}`, k, k + fs * 1.3);
  if (ayar.kademe === 'yari') yaz('KORUMA ' + '■'.repeat(Math.max(0, u.hak)) + '□'.repeat(Math.max(0, KADEME.yari.hak - u.hak)), k, k + fs * 2.6, 'left', u.hak < 2 ? '#ff9a7a' : '#bfe6ff');
  const ad = tam ? (ayar.mod === 'akro' ? 'AKRO' : 'AÇI') : KADEME[ayar.kademe].ad.toLocaleUpperCase('tr-TR'); if (dar) yaz(ad, k, k + fs * (ayar.kademe === 'yari' ? 3.9 : 2.6)); else yaz(ad, W / 2, k, 'center');
  const sure = u.basladi ? u.sure : 0, ky = k + 44;   // sağ üst: düğmelerin altında
  yaz(`${String(Math.floor(sure / 60)).padStart(2, '0')}:${trs(sure % 60, 2).padStart(5, '0')}`, W - k, ky, 'right');
  yaz(`KAPI ${Math.max(0, Math.min(u.sira - 1, P.kapilar.length - 2))}/${P.kapilar.length - 2}`, W - k, ky + fs * 1.3, 'right', '#ffd27a');
  if (!tam) yaz(`✦ ${u.isik}/${P.isiklar.length}`, W - k, ky + fs * 2.6, 'right', '#fff3b0');
  const kx = kollarAcik() && W < 1200 ? 168 : k;                                // dokunmatik kolların altında kalmasın
  yaz(`İRT ${trs(Math.max(0, u.poz.y), 1)}m`, kx, H - k - fs);
  yaz(`${Math.round(u.hiz.length() * 3.6)} km/sa`, W - kx, H - k - fs, 'right');
  if (!dar) yaz(`GAZ %${Math.round(u.gaz * 100)}`, W / 2, H - k - fs, 'center');
  if (!analog) { og.fillStyle = '#ff3b3b'; og.beginPath(); og.arc(W - k - fs * 6.2, ky + fs * 0.55, fs * 0.28, 0, 7); og.fill(); }
  // nişangâh
  og.strokeStyle = 'rgba(244,247,255,.85)'; og.lineWidth = 2; og.beginPath();
  og.moveTo(W / 2 - 18, H / 2); og.lineTo(W / 2 - 6, H / 2); og.moveTo(W / 2 + 6, H / 2); og.lineTo(W / 2 + 18, H / 2); og.moveTo(W / 2, H / 2 - 6); og.lineTo(W / 2, H / 2 - 12); og.stroke(); og.lineWidth = 3.5; og.strokeStyle = 'rgba(6,10,18,.6)';
  // sıradaki kapıya ok (ekran dışındaysa)
  const hk = P.kapilar[u.sira];
  if (hk && !u.kirik) {
    const p = hk.merkez.clone().project(kamera), arkada = p.z > 1;
    if (arkada || Math.abs(p.x) > 0.9 || Math.abs(p.y) > 0.9) {
      let ax = arkada ? -p.x : p.x, ay = arkada ? -p.y : p.y; const m = Math.max(Math.abs(ax), Math.abs(ay)) || 1; ax /= m; ay /= m;
      const x = W / 2 + ax * (W / 2 - 60), y = H / 2 - ay * (H / 2 - 60), a = Math.atan2(-ay, ax), b = tam ? 1 : 1.7;
      og.save(); og.translate(x, y); og.rotate(a); og.scale(b, b); og.fillStyle = '#ffb04a'; og.beginPath(); og.moveTo(16, 0); og.lineTo(-10, -11); og.lineTo(-10, 11); og.closePath(); og.fill(); og.restore();
    }
  }
  if (u.sayac > 0) { og.font = `800 ${fs * 4}px Bricolage, Arial`; yaz(String(Math.ceil(u.sayac - 0.2)) === '0' ? 'KALK!' : String(Math.max(1, Math.ceil(u.sayac - 0.2))), W / 2, H * 0.32, 'center', '#ffb04a'); }
  const serit = (s, y, px, renk, zem) => { let b = px; og.font = `700 ${b}px Onest, Arial`; while (b > 12 && og.measureText(s).width > W - 40) og.font = `700 ${--b}px Onest, Arial`; const w = og.measureText(s).width; og.shadowBlur = 0; og.fillStyle = zem; og.fillRect(W / 2 - w / 2 - 14, y - 6, w + 28, b + 14); og.shadowBlur = 3; yaz(s, W / 2, y, 'center', renk); };
  if (performance.now() < bildirimSon) serit(bildirimYazi, H * 0.2, fs * 1.25, '#ffe1b0', 'rgba(8,12,20,.45)');
  else { const s = ipucu(); if (s) serit(s, H * 0.2, fs * 1.25, '#ffffff', 'rgba(20,46,110,.72)'); }
  if (u.statik && u.kirik) { og.font = `800 ${fs * 2}px ui-monospace, monospace`; yaz(analog ? 'SİNYAL YOK' : 'BAĞLANTI KESİLDİ', W / 2, H / 2 - fs, 'center', '#ffffff'); }
  og.shadowBlur = 0;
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
      ses = { c, k, o1, o2 };
    }
    ses.c.resume();
  } catch (e) {}
}
function sesGuncelle() {
  if (!ses || !uc) return;
  const g = uc.kirik ? 0 : uc.gaz, fr = 90 + 520 * g * (5 / Math.max(2, fz.t.pervaneCap));
  ses.o1.frequency.setTargetAtTime(fr, ses.c.currentTime, 0.04); ses.o2.frequency.setTargetAtTime(fr * 1.5, ses.c.currentTime, 0.04);
  ses.k.gain.setTargetAtTime(sesAcik && durum === 'ucus' ? 0.025 + 0.06 * g : 0, ses.c.currentTime, 0.08);
}
function sesSus() { if (ses) ses.k.gain.setTargetAtTime(0, ses.c.currentTime, 0.05); }
// 1 kapı, 2 bitiş, 3 kaplumbağa, 4 çarpma, 5 geri sarma ya da hak, 6 sürtme, 7 ışık (ardı ardına toplandıkça incelir)
function bip(tur, frekans) {
  if (!ses || !sesAcik) return;
  const c = ses.c, t = c.currentTime, o = c.createOscillator(), k = c.createGain(), uzun = tur === 4 ? 0.5 : tur === 7 ? .09 : 0.14;
  o.type = tur === 4 ? 'sawtooth' : 'sine';
  o.frequency.value = frekans || { 1: 990, 2: 1320, 3: 440, 4: 120, 5: 330, 6: 180 }[tur];
  k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(tur === 7 ? .05 : 0.12, t + 0.01); k.gain.exponentialRampToValueAtTime(0.0001, t + uzun);
  o.connect(k); k.connect(c.destination); o.start(t); o.stop(t + 0.6);
}

/* ---------- Sonuç ---------- */
const yildizYaz = (n) => '★'.repeat(n) + `<i>${'★'.repeat(3 - n)}</i>`;
function sonuc(basarili) {
  if (durum !== 'ucus') return;
  durum = 'sonuc'; sesSus(); kollarUygula();
  const u = uc, f = fz, tam = ayar.kademe === 'tam', ort = u.hizSay ? u.hizTop / u.hizSay : 0, egim = u.hizSay ? u.egimTop / u.hizSay : 0;
  const anahtar = rekorAnahtar(ayar.parkur, ayar.sablon, ayar.kademe), rekor = oku(anahtar);
  let baslik, metin, formul; const olcum = [], dugme = [];
  const siraNo = PARKUR_SIRA.indexOf(ayar.parkur), sonraki = PARKUR_SIRA[siraNo + 1], ustKademe = KADEME_SIRA[KADEME_SIRA.indexOf(ayar.kademe) + 1];
  $('sYildiz').hidden = !basarili;
  if (basarili) {
    const yeni = !rekor || u.sure < rekor; if (yeni) yazK(anahtar, u.sure);
    const n = yildizHesapla(u), Y = oku('fpvYaris.yildiz') || {}, K = Y[ayar.kademe] = Y[ayar.kademe] || {}, hedef = hedefSure(P, ayar.kademe); K[ayar.parkur] = Math.max(K[ayar.parkur] || 0, n); yazK('fpvYaris.yildiz', Y);
    const temiz = u.kacanSay + u.donusSay === 0; $('sYildizlar').innerHTML = yildizYaz(n); $('sYildizNot').innerHTML = [[true, 'Parkuru bitirdin'], [temiz, temiz ? 'Hiç kapı kaçırmadın' : `Kapı kaçırmadan bitir (bu uçuşta ${u.kacanSay + u.donusSay} kez geri dönüldü)`], [u.sure <= hedef, `Hedef süre ${trs(hedef, 0)} s${u.sure <= hedef ? ', altında kaldın' : ''}`]].map(([v, s]) => `<li${v ? ' class="ol"' : ''}>${v ? '★' : '☆'} ${s}</li>`).join('');
    baslik = yeni && rekor ? 'Yeni rekor!' : 'Parkur tamam';
    olcum.push(['Süre', trs(u.sure, 2) + ' s'], ['Ortalama hız', trs(ort * 3.6, 0) + ' km/sa'], ['En yüksek hız', trs(u.maksHiz * 3.6, 0) + ' km/sa']);
    if (!tam) olcum.push(['Toplanan ışık', `${u.isik}/${P.isiklar.length}`]);
    if (u.temasSay) olcum.push(['Sürtünme', u.temasSay + ' kez']);
    const bitenler = Object.keys(K).length, gec = (ayar.video === 'analog' ? 8 : 28) + ayar.ekGecikme, iyi = rekor && !yeni ? `En iyin <b>${trs(rekor, 2)} s</b>. ` : '';
    if (tam) {
      metin = `${iyi}Uçuş boyunca dron ortalama <b>${trs(der(egim), 0)}°</b> eğikti; kameran <b>${ayar.tilt}°</b> yukarı bakıyordu. Bu iki açı birbirine ne kadar yakınsa, hızlanırken ufuk ekranda o kadar düz kalır. Gözlükte gördüğün görüntü <b>${gec} ms</b> eskiydi: ortalama hızınla dron sen görmeden <b>${trs(ort * gec / 1000 * 100, 0)} cm</b> yol aldı.`;
      formul = `yatay itki = T·sin θ   ·   gecikme yolu = v·Δt = ${trs(ort, 1)} m/s × ${trs(gec / 1000, 3)} s ≈ ${trs(ort * gec / 1000, 2)} m`;
    } else {
      const yol = P.kapilar[P.kapilar.length - 1].s - P.kapilar[0].s;
      metin = iyi + (ustKademe && bitenler >= 2 && n >= 2 ? `Bu kademede ${bitenler} parkur bitirdin. ${ayar.kademe === 'yardimli' ? 'Sıradaki adım <b>Yarı yardımlı</b>: yükseklik de sana geçer.' : 'Hazır hissediyorsan <b>Tam bağımsız</b> kademede yardımlar kapanır; orada fren de sende.'}` : ayar.kademe === 'yardimli' ? 'Dron virajda kendiliğinden yavaşladı, çünkü aynı dönüş hızında daha yavaş giden daha dar bir çember çizer.' : 'Virajdan önce ↑\'yı bırakırsan çember daralır; dron kapıya daha düz girer.');
      formul = `ortalama hız = yol / süre ≈ ${trs(yol, 0)} m / ${trs(u.sure, 1)} s ≈ ${trs(yol / u.sure, 1)} m/s   ·   dönüş yarıçapı r = v / ω`;
    }
    if (sonraki) dugme.push(['sonraki', `Sıradaki: ${PARKURLAR[sonraki].ad}`]);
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
  $('sUst').textContent = `${PARKURLAR[ayar.parkur].ad} · ${KADEME[ayar.kademe].ad} · ${SABLONLAR[ayar.sablon].ad}`;
  $('sBaslik').textContent = baslik;
  $('sOlcum').innerHTML = olcum.map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('');
  $('sMetin').innerHTML = metin; $('sFormul').textContent = formul;
  $('sDugmeler').innerHTML = dugme.map(([k, y]) => `<button type="button" data-sonuc="${k}">${y}</button>`).join('');
  $('sonuc').hidden = false; $('turtle').hidden = true; $('sDugmeler').firstElementChild.focus();
}
function sonucDugme(k) {
  if (k === 'menu') return menuyeDon();
  if (k === 'sonraki') ayar.parkur = PARKUR_SIRA[PARKUR_SIRA.indexOf(ayar.parkur) + 1];
  if (k === 'ust') ayar.kademe = KADEME_SIRA[KADEME_SIRA.indexOf(ayar.kademe) + 1];
  if (k === 'alt') ayar.kademe = 'yari';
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
function onerilenKademe() { const y = Object.keys(yildizlariOku('yardimli')).length, a = Object.keys(yildizlariOku('yari')).length; return a >= 3 ? 'tam' : y >= 3 ? 'yari' : 'yardimli'; }
function menuDoldur() {
  const odak = klavyeGezinme && document.activeElement ? Object.entries(document.activeElement.dataset || {})[0] : null;
  const on = onerilenKademe(), ilk = on === 'yardimli' && !Object.keys(yildizlariOku('yardimli')).length;
  $('kademeler').innerHTML = KADEME_SIRA.map((k) => `<button class="kademe" type="button" data-kademe="${k}" aria-pressed="${k === ayar.kademe}"><span class="oneri">${k === on ? (ilk ? 'Buradan başla' : 'Sıradaki adımın') : ''}</span><b>${KADEME[k].ad}</b><span class="guc" title="Uçuş yardımı">${[1, 2, 3].map((i) => `<u class="${i <= KADEME_KART[k][0] ? 'd' : ''}"></u>`).join('')}</span><small>${KADEME_KART[k][1]}</small></button>`).join('');
  $('menuTus').innerHTML = kollarAcik() ? `<div style="align-items:flex-start;font-size:13px">${KOL_YAZI[ayar.kademe]}</div>` : tusHtml(ayar.kademe); $('kademeBilgi').textContent = kollarAcik() ? KADEME_KART[ayar.kademe][2].replace('tuşu bırakınca', 'kolu bırakınca').replace('Kapıyı kaçırırsan R.', 'Kapıyı kaçırırsan "Son kapı"ya dokun.').replace(/ Tuşa kısa .*? verir\./, '') : KADEME_KART[ayar.kademe][2];
  document.body.classList.toggle('dokun', kollarAcik());
  const Y = yildizlariOku(ayar.kademe);
  $('parkurlar').innerHTML = PARKUR_SIRA.map((k) => { const v = PARKURLAR[k], r = oku(rekorAnahtar(k, ayar.sablon, ayar.kademe)), n = Y[k] || 0;
    return `<button class="kart" type="button" data-parkur="${k}" aria-pressed="${k === ayar.parkur}"><img src="gorsel/${k}.webp" alt="" width="104" height="78" loading="lazy"><span class="tur">${v.tur} <span class="zor" aria-label="Zorluk ${v.zorluk} / 4">${'●'.repeat(v.zorluk)}${'○'.repeat(4 - v.zorluk)}</span></span><b>${v.ad}</b><small>${v.kisa}</small>${n || r ? `<small class="rek">${n ? `<span class="yildiz">${yildizYaz(n)}</span> ` : ''}${r ? `En iyi: ${trs(r, 2)} s` : ''}</small>` : ''}</button>`; }).join('');
  $('dronlar').innerHTML = Object.entries(SABLONLAR).map(([k, v]) => `<button class="cip" type="button" data-sablon="${k}" aria-pressed="${k === ayar.sablon}">${v.ad}</button>`).join('');
  const f = dronHazirla(ayar.sablon);
  $('dronBilgi').innerHTML = `<b>${f.T.ad}</b> · ${trs(f.kutle.toplam, 0)} g · itki/ağırlık ${trs(f.TWR, 1)} · en hızlı dönüş ${Math.round(der(f.oranMaks))}°/s. ${f.T.not}`;
  $('tamAyar').hidden = ayar.kademe !== 'tam';
  document.querySelectorAll('[data-mod]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.mod === ayar.mod));
  $('ozet').innerHTML = `<b>${KADEME[ayar.kademe].ad}</b> kademe, <b>${PARKURLAR[ayar.parkur].ad}</b>, ${SABLONLAR[ayar.sablon].ad}`;
  if (odak) { const e = document.querySelector(`[data-${odak[0]}="${odak[1]}"]`); if (e) e.focus(); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sonuc) return sonucDugme(b.dataset.sonuc);
  if (b.dataset.kademe) { ayar.kademe = b.dataset.kademe; secimYaz(); menuDoldur(); }
  if (b.dataset.sablon) { ayar.sablon = b.dataset.sablon; secimYaz(); menuDoldur(); }
  if (b.dataset.parkur) { ayar.parkur = b.dataset.parkur; secimYaz(); menuDoldur(); parkurKur(ayar.parkur); }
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
$('basla').addEventListener('click', ucusBaslat); $('bMenu').addEventListener('click', menuyeDon);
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
  for (let i = 0; i < P.isiklar.length; i++) { const q = P.isiklar[i]; if (q.alindi || Math.abs(q.s - u.s) > 5 || q.p.distanceToSquared(u.poz) > 2.6) continue; D.isikSondur(i); u.isik++; u.dizi = u.zaman - u.isikSon < 1.6 ? Math.min(12, (u.dizi || 0) + 1) : 0; u.isikSon = u.zaman; bip(7, 660 * Math.pow(2, u.dizi / 12)); }
}
function dongu(simdi) {
  const dt = Math.min(0.05, (simdi - son) / 1000); son = simdi; tZaman += dt;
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
      kaliteOlc(dt);
    }
    flas *= Math.exp(-dt * 4.5); if (!(u.geriSar > 0)) karart *= Math.exp(-dt * 5);
    if (!(u.kirik && ayar.video === 'dijital' && u.statik)) kameraGuncelle();   // dijital: çarpınca görüntü donar
    D.guncelle(tZaman, dt, kamera, u); sesGuncelle();
  } else {
    // menü arka planı: parkur boyunca kendi kendine akan uçuş
    menuS += dt * 9; if (menuS > P.uzunluk - 14) menuS = 0;
    P.nokta(menuS, kamera.position); P.nokta(menuS + 8, _bak); kamera.position.y += .25; kamera.lookAt(_bak);
    kamera.rotateZ(sinirla(sar(P.yon(menuS + 5) - P.yon(menuS)) * .7, -.3, .3)); D.menuS = menuS; D.guncelle(tZaman, dt, kamera, null);
  }
  renderer.render(sahne, kamera);
  if (durum !== 'menu') osdCiz(); else if (osd.dolu !== false) og.clearRect(0, 0, osd.width, osd.height); osd.dolu = durum !== 'menu';
  requestAnimationFrame(dongu);
}

{ const h = new URLSearchParams(location.hash.slice(1)); if (SABLONLAR[h.get('dron')]) ayar.sablon = h.get('dron'); if (PARKURLAR[h.get('parkur')]) ayar.parkur = h.get('parkur'); if (KADEME[h.get('kademe')]) ayar.kademe = h.get('kademe'); }
boyut(); menuDoldur(); kollarUygula();
// kapı yazıları sayfanın yazı tipiyle çizilsin: yazı tipi hazır olunca dünyayı kur (en çok 1,2 s bekle)
{ let basladi = false; const basla = () => { if (basladi) return; basladi = true; parkurKur(ayar.parkur); son = performance.now(); requestAnimationFrame(dongu); };
  if (document.fonts && document.fonts.load) { Promise.all([document.fonts.load('800 40px "Bricolage"', 'Aş√60°'), document.fonts.load('600 40px "Fraunces"', 'sin')]).then(basla, basla); setTimeout(basla, 1200); } else basla(); }
