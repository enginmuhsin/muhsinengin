/* Akıllı tahta modu ve oyun kolu (gamepad) düğmeleri.
   Benzetme: uçuş sırasında ekran bir kumanda masasına döner; masada yalnızca kollar ve birkaç büyük düğme
   kalır, geri kalan her şey camın altına alınır: dokununca açılmaz, kaymaz, yakınlaşmaz.
   index.html'deki genel değişkenleri (durum, uc, kollar, dokunmatik, bildir, baslat, menuyeDon ...) kullanır. */
(() => {
  'use strict';
  const ANAHTAR = 'ucus-tahta';
  const body = document.body, hud = $('hud');

  /* ---------- 1. Her dokunmatik ekranda: istenmeyen tarayıcı davranışlarını kapat ---------- */
  const yaziAlani = (t) => t && t.closest && t.closest('input,textarea,[contenteditable="true"]');
  // uzun basınca açılan menü (kopyala/paylaş/resmi kaydet), metin seçimi, sürükleme: uçuş sayfasında gereksiz
  document.addEventListener('contextmenu', (e) => { if (!yaziAlani(e.target)) e.preventDefault(); });
  document.addEventListener('selectstart', (e) => { if (!yaziAlani(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => e.preventDefault());
  // iOS/Safari iki parmak yakınlaştırma
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  const css = document.createElement('style');
  css.textContent = `
button,.cip,.gorev-k{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body.ucuyor,body.ucuyor #hud,body.ucuyor #hud *{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;overscroll-behavior:none}
body.ucuyor{overscroll-behavior:none}
/* fener paneli sağ kolun üstünde kalsın, kolla çakışmasın */
body.dokun #fenerP{bottom:calc(var(--kolW,150px) + 70px + env(safe-area-inset-bottom,0px))}
body.tahta #fenerP{bottom:calc(clamp(190px,24vmin,300px) + 80px + env(safe-area-inset-bottom,0px))}
/* tahta modu: büyük kollar, büyük ve aralıklı düğmeler */
body.tahta .kol{--kolW:clamp(190px,24vmin,300px)}
body.tahta .kol small{font-size:13px;bottom:-22px}
body.tahta .dugmeler{gap:14px}
body.tahta .dugmeler button{min-height:54px;padding:0 18px;font-size:17px}
body.tahta #kolTasi{width:64px;height:84px;font-size:26px;bottom:calc(var(--kolW,200px) / 2 + 10px)}
body.tahta #telem{font-size:14px;top:calc(82px + env(safe-area-inset-top,0px))}
body.tahta #ok{top:calc(200px + env(safe-area-inset-top,0px))}
body.tahta #gorevP .hedef{font-size:17px}
#tahtaNot{font-size:12.5px;color:var(--soluk);margin:4px 0 0;line-height:1.45}
#kolDurum{font-size:12.5px;margin:6px 0 0;line-height:1.45;color:var(--soluk)}
#kolDurum b{color:var(--iyi,#3ddc97)}
`;
  document.head.append(css);

  // uçuş başlayınca kilitle, menüye dönünce aç (HUD görünür = uçuş)
  const vp = document.querySelector('meta[name="viewport"]'), vp0 = vp && vp.content;
  function ucusKilidi() {
    const ucuyor = !hud.hidden;
    body.classList.toggle('ucuyor', ucuyor);
    // uçarken parmak yakınlaştırması tamamen kapalı; menüde erişilebilirlik için yine açık
    if (vp) vp.content = ucuyor ? vp0 + ', maximum-scale=1, user-scalable=no' : vp0;
    if (ucuyor) { const s = window.getSelection && getSelection(); if (s) s.removeAllRanges(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  }
  new MutationObserver(ucusKilidi).observe(hud, { attributes: true, attributeFilter: ['hidden'] });
  ucusKilidi();

  /* ---------- 2. Avuç ve yanlış dokunuş koruması ----------
     Akıllı tahtada çocuk kola dokunurken avucu, bileği ya da öbür eli ekrana değer; bu temaslar
     düğmelere basılmış gibi görünür. Bir kol tutulurken, kola yakın düğme/panel dokunuşlarını
     ve çok geniş temasları (avuç) yok sayarız. */
  let engelliTik = 0;
  const kolEl = () => [$('kolSol'), $('kolSag')];
  document.addEventListener('pointerdown', (e) => {
    if (hud.hidden || e.pointerType === 'mouse') return;
    if (e.target.closest && e.target.closest('.kol,#kolTasi')) return;
    const avuc = Math.max(e.width || 0, e.height || 0) > 90;   // parmak ucu ~20-40 px, avuç çok daha geniş
    let yakin = false;
    for (const el of kolEl()) {
      if (!el || el.hidden || !el.offsetWidth) continue;
      const k = kollar[el.id === 'kolTasi' ? '' : el.id];
      if (!k || !k.aktif) continue;   // yalnızca şu an tutulan kolun çevresi korunur
      const r = el.getBoundingClientRect(), pay = r.width * 0.7;
      if (e.clientX > r.left - pay && e.clientX < r.right + pay && e.clientY > r.top - pay && e.clientY < r.bottom + pay) yakin = true;
    }
    if (avuc || yakin) { e.preventDefault(); e.stopPropagation(); engelliTik = performance.now(); }
  }, true);
  // engellenen dokunuşun ardından gelen "click" de düğmeye ulaşmasın
  document.addEventListener('click', (e) => {
    if (performance.now() - engelliTik < 700 && !hud.hidden) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- 3. Tahta modu ---------- */
  const kayit = oku(ANAHTAR);
  // seçim yapılmadıysa: büyük dokunmatik ekran = tahta
  let tahta = kayit ? !!kayit.acik : (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) >= 900 && Math.max(screen.width, screen.height) >= 1400);
  if (new URLSearchParams(location.search).get('tahta') === '1') tahta = true;

  function tahtaUygula() {
    body.classList.toggle('tahta', tahta);
    // bazı tahtalar dokunuşu fare gibi gönderir ve kendini dokunmatik tanıtmaz: tahta modunda kollar her zaman görünür
    if (tahta && !dokunmatik) { dokunmatik = true; dokunmatikAyarla(); } else kolDuzenUygula();
    document.querySelectorAll('[data-tahta]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.tahta === '1') === tahta)));
  }

  // menüye "Ekran" seçimi: Zaman satırının altına
  const zamanSatir = document.querySelector('[data-zaman]') && document.querySelector('[data-zaman]').closest('.secim');
  if (zamanSatir) {
    const s = document.createElement('div');
    s.className = 'secim'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Ekran');
    s.innerHTML = '<span>Ekran</span><button class="cip" type="button" data-tahta="0">Bilgisayar · tablet</button><button class="cip" type="button" data-tahta="1">Akıllı tahta</button>';
    const not = document.createElement('p'); not.id = 'tahtaNot';
    not.textContent = 'Akıllı tahta: büyük kollar, uçuş başlayınca tam ekran, avuç ve yanlış dokunuş koruması. Menü düğmesi iki dokunuşla çalışır.';
    const kd = document.createElement('p'); kd.id = 'kolDurum';
    zamanSatir.after(s, not, kd);
    s.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tahta]'); if (!b) return;
      tahta = b.dataset.tahta === '1'; yaz(ANAHTAR, { acik: tahta }); tahtaUygula();
    });
  }
  tahtaUygula();

  // tahta modunda "Uçuşa başla" ekranı tam ekrana alır (tarayıcı çubukları, sistem menüsü kenarları ve adres çubuğu yanlışlıkla açılmasın)
  const tamIste = () => {
    if (!tahta || document.fullscreenElement || document.webkitFullscreenElement) return;
    const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (f) try { const p = f.call(d); if (p && p.catch) p.catch(() => {}); } catch (er) { /* */ }
  };
  ['basla', 'sTekrar'].forEach((id) => { const b = $(id); if (b) b.addEventListener('click', tamIste, true); });

  /* ---------- 4. Oyun kolu (PS / Xbox tipi USB ya da Bluetooth) ----------
     Çubuklar zaten index.html'de okunuyor (Mode 2: sol çubuk gaz + dönüş, sağ çubuk eğim).
     Burada düğmeler, bağlanma bildirimi ve titreşim var. Standart düzen (Xbox adlarıyla, PS karşılığı):
     A/✕ = oto kalkış · iniş, Y/△ = kamera, Start/Options = uçuşa başla / yeniden dene (sonuçta A/✕ de),
     B/○ = sonuç ekranında menü, Back/Share 1 sn basılı = menüye dön. LB/RB ve yön tuşları gece fenerinde. */
  const once = {};
  let kolAdi = '', menuBasili = 0, sonHak = null, sonDustu = false;
  const kolBul = () => (navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null);
  const kisaAd = (id) => (/xbox|xinput|045e/i.test(id) ? 'Xbox tipi kol' : /054c|playstation|dualshock|dualsense|wireless controller/i.test(id) ? 'PlayStation kolu' : 'Oyun kolu');
  function kolDurumYaz() {
    const kd = $('kolDurum'); if (!kd) return;
    const g = kolBul();
    if (!g) { kd.innerHTML = 'Oyun kolu: takılı değil. USB ya da Bluetooth kolu tahtaya bağlayıp herhangi bir tuşuna bas; tarayıcı kolu ilk tuşta tanır.'; return; }
    kd.innerHTML = `Oyun kolu: <b>${kisaAd(g.id)} hazır</b>. Sol çubuk gaz + dönüş, sağ çubuk eğim. A oto kalkış, B fren, Y kamera, Start ya da A uçuşa başla. Back'e kısa basınca bütün tuşların listesi açılır.` +
      (g.mapping !== 'standard' ? ' Bu kol standart tanınmadı: çubuklar ters ya da karışık gelirse başka bir USB girişi ya da Xbox/PS uyumlu kol dene.' : '');
  }
  addEventListener('gamepadconnected', (e) => {
    kolAdi = kisaAd(e.gamepad.id); kolDurumYaz();
    bildir(`${kolAdi} bağlandı 🎮`, 1600);
    // gerçek kumandadaki gibi kısa bir titreşimle "tanıdım" de
    titret(0.15, 0.3, 120);
  });
  addEventListener('gamepaddisconnected', () => { kolDurumYaz(); bildir('Oyun kolu çıkarıldı', 1400); });
  kolDurumYaz();

  function titret(zayif, guclu, ms) {
    const g = window.IKI && IKI.aktif ? IKI.kol1() : kolBul(); const v = g && g.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, weakMagnitude: zayif, strongMagnitude: guclu }).catch(() => {});
  }

  /* Tuş haritası (Aralık 2026, öğretmenin aldığı Xbox 360 tipi kablolu kol için; PS kollarında aynı yerdeki tuşlar):
     Sol çubuk: yüksel/alçal + dön · Sağ çubuk: ileri/geri, sağa/sola
     A: oto kalkış / iniş · B: fren (dron olduğu yerde durur), basılı tut: dışarı çık · X: gece fener aç/kapa, gündüz müzik açık/kısık/kapalı
     Y: kamera · LT: hassas (yavaş) uçuş · RT: tam hız · LB/RB: gece fener dar/geniş, gündüz önceki/sonraki müzik
     Yön tuşları: gece fener yönü, gündüz yukarı/aşağı kamera uzak/yakın, sol/sağ bilgi kartı ve sade ekran
     Start: uçuş defteri (serbest uçuşta, uçuş bekler) · Back: kısa bas tuş listesi, 1 sn basılı tut menü
     Sol çubuğa bas (L3) 1 sn: başlangıca dön · Sağ çubuğa bas (R3): kamerayı ortala
     Ortadaki Guide tuşu tarayıcıya çoğu zaman gelmez, görev verilmedi. */
  const basiliT = {};
  function uzunBas(g, i, sure, is, ipucu) {   // tuş sure saniye basılı tutulunca bir kez çalışır
    const b = !!(g.buttons[i] && g.buttons[i].pressed);
    if (!b) { const t = basiliT[i]; basiliT[i] = 0; return t && t > 0 ? 'kisa' : null; }
    if (!basiliT[i]) { basiliT[i] = performance.now(); if (ipucu) bildir(ipucu, 900); return null; }
    if (basiliT[i] > 0 && performance.now() - basiliT[i] > sure * 1000) { basiliT[i] = -1; is(); }
    return null;
  }
  function tusListesi(goster) {
    let p = $('kolListe');
    if (!p) {
      p = document.createElement('div'); p.id = 'kolListe'; p.hidden = true;
      p.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;max-width:min(560px,92vw);background:rgba(10,17,18,.93);color:#f2efe6;padding:16px 20px;font:14px/1.5 system-ui,sans-serif;pointer-events:auto';
      p.innerHTML = `<b style="font-size:16px">Oyun kolu tuşları</b><table style="margin-top:8px;border-collapse:collapse">${[
        ['Sol çubuk', 'Yüksel, alçal, sağa sola dön'], ['Sağ çubuk', 'İleri, geri, yana kay'],
        ['A', 'Otomatik kalkış ya da iniş. Galata Kulesi balkonunda: Hazerfen gibi kanatla uç'], ['B', 'Fren: dron olduğu yerde durur. Basılı tut: dışarı çık'],
        ['X', 'Gece: fener aç/kapa · Gündüz: müzik açık/kısık/kapalı'], ['Y', 'Kamera: takip, FPV, pilot gözü'],
        ['LT / RT', 'Basılı tut: hassas yavaş uçuş / tam hız'], ['LB / RB', 'Gece: fener dar/geniş · Gündüz: önceki/sonraki müzik'],
        ['Yön tuşları', 'Gece: fener yönü · Gündüz: ↑↓ kamera uzak/yakın, ← bilgi kartı, → sade ekran'],
        ['Start', 'Uçuş defteri (uçuş bekler)'], ['Back', 'Bu liste · 1 sn basılı tut: menü'],
        ['Sol çubuğa bas', '1 sn basılı tut: başlangıca dön'], ['Sağ çubuğa bas', 'Kamerayı ortala'],
      ].map(([a, b]) => `<tr><td style="padding:2px 14px 2px 0;white-space:nowrap;color:#ffcf5a">${a}</td><td>${b}</td></tr>`).join('')}</table>
      <small style="display:block;margin-top:8px;opacity:.75">Kapatmak için Back'e ya da B'ye bas. Kolu bırakınca dron Maket İstanbul'da olduğu yerde asılı kalır.</small>`;
      document.body.append(p);
      p.addEventListener('click', () => { p.hidden = true; });
    }
    p.hidden = goster === undefined ? !p.hidden : !goster;
    return !p.hidden;
  }
  let listeGosterildi = false;

  function dugmeler() {
    // iki pilot modunda uçuş düğmeleri yalnız 1. pilotun kolundan (2. pilotun A'sı kendi dronunu kaldırır, iki-pilot.js)
    const g = durum === 'ucus' && window.IKI && IKI.aktif ? IKI.kol1() : kolBul();
    if (g && g.mapping === 'standard') {
      const bas = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
      const yeni = (i) => { const b = bas(i), y = b && !once[i]; once[i] = b; return y; };
      const A = yeni(0), X = yeni(2), Y = yeni(3), S = yeni(9), LB = yeni(4), RB = yeni(5), R3 = yeni(11);
      const DU = yeni(12), DD = yeni(13), DL = yeni(14), DR = yeni(15);
      const gece = typeof geceAcik !== 'undefined' && geceAcik;
      const liste = $('kolListe') && !$('kolListe').hidden;
      if (window.KARNE && KARNE.acik && KARNE.acik()) {
        // Pilot Karnesi açık: kolu karne.js okur (yön tuşları gezinir, A basar, B kapatır)
        for (const i of [1, 8, 10]) basiliT[i] = 0;
      } else if (durum === 'ucus' && window.IHA && !IHA.aktif && IHA.kartAcik && IHA.kartAcik()) {
        // İHA hangar kartı açık: yön tuşu ↑ ↓ araç seçer, A seçileni kaldırır
        if (DU) IHA.kartSec(-1); if (DD) IHA.kartSec(1); if (A) IHA.dugmeA();
        for (const i of [1, 8, 10]) basiliT[i] = 0;
      } else if (durum === 'ucus' && window.IHA && IHA.aktif) {
        // İHA uçarken kolun bütün tuşları iha.js'te (uçak kumandası)
        for (const i of [1, 8, 10]) basiliT[i] = 0;
      } else if (durum === 'ucus') {
        if (!listeGosterildi && !(typeof dokunmatik !== 'undefined' && dokunmatik)) { listeGosterildi = true; bildir('Oyun kolu: tuş listesi için Back\'e kısa bas', 2600); }
        if (A) { if (!(window.IHA && IHA.dugmeA()) && !(window.MIHRIMAH && MIHRIMAH.dugmeA()) && !(window.TAKIYUDDIN && TAKIYUDDIN.mesgul() && TAKIYUDDIN.dugmeA()) && !(window.HAZERFEN && HAZERFEN.dugmeA()) && !(window.LAGARI && LAGARI.dugmeA()) && !(window.LEONARDO && LEONARDO.dugmeA()) && !(window.YANGIN && YANGIN.dugmeA()) && !(window.IFTAR && IFTAR.dugmeA()) && !(window.MAHYACI && MAHYACI.dugmeA()) && !(window.TAKIYUDDIN && TAKIYUDDIN.dugmeA())) otoDugme(); }   // Galata balkonu: Hazerfen; Sarayburnu rampası: Lagari
        if (Y) { if (!(window.MIHRIMAH && MIHRIMAH.durbun())) kameraDegis(); }   // Mihrimah hizası bakışında Y: dürbün
        // B: kısa bas fren, 0,8 sn basılı tut dışarı çık
        const b = uzunBas(g, 1, 0.8, () => { if (typeof disariCik === 'function') disariCik(); });
        if (b === 'kisa') { if (liste) tusListesi(false); else if (uc && !uc.yerde) { uc.fren = 1.2; bildir('Fren', 600); } }
        if (bas(1) && basiliT[1] > 0 && performance.now() - basiliT[1] > 250 && !once.bIpucu) { once.bIpucu = true; bildir('Dışarı çıkmak için B basılı…', 700); }
        if (!bas(1)) once.bIpucu = false;
        if (X) { if (gece) { if (window.FENER) FENER.ac(); } else if (window.GEZINTI && GEZINTI.muzikKademeDegis) bildir('Müzik: ' + GEZINTI.muzikKademeDegis(), 900); }
        if (!gece) {
          if ((LB || RB) && window.GEZINTI && GEZINTI.muzikSonraki) bildir('Müzik: ' + GEZINTI.muzikSonraki(RB ? 1 : -1), 1200);
          if (DU) kameraUzak(1.25);
          if (DD) kameraUzak(0.8);
          if (DL) { const kk = $('kasifKart'); if (kk && !kk.hidden) kk.classList.toggle('kucuk'); else bildir('Şu an açık bilgi kartı yok', 800); }
          if (DR) { const e = $('bEkran'); if (e) e.click(); }
        }
        if (R3) kameraUzak(null);
        uzunBas(g, 10, 1, () => { if (typeof baslangicaDon === 'function') baslangicaDon(); }, 'Başlangıca dönmek için basılı tut…');
        if (S) { if (typeof defterAc === 'function' && $('bDefter') && !$('bDefter').hidden) defterAc(); else bildir('Uçuş defteri serbest uçuşta açılır', 1000); }
        // Back: kısa bas tuş listesi, 1 sn basılı menü
        const k = uzunBas(g, 8, 1, () => { menuyeDon(); tusListesi(false); }, 'Menü için Back basılı tut…');
        if (k === 'kisa') tusListesi();
      } else if (durum === 'menu') {
        if (S || A) baslat();
        if (yeni(8)) tusListesi();
      } else if (durum === 'sonuc') {
        if ($('sDevam') && !$('sDevam').hidden && (S || A)) { if (typeof ucusaDevam === 'function') ucusaDevam(); }
        else if (S || A) baslat();
        if (yeni(1)) menuyeDon();
      }
      if (durum !== 'ucus') { for (const i of [1, 8, 10]) basiliT[i] = 0; }
    }
    // çarpınca titreşim: koruma hakkı gidince hafif, dron kırılınca güçlü
    if (durum === 'ucus' && uc) {
      if (sonHak !== null && uc.hak < sonHak) titret(0.5, 0.4, 220);
      if (uc.dustu && !sonDustu) titret(0.8, 1, 500);
      sonHak = uc.hak; sonDustu = !!uc.dustu;
    } else { sonHak = null; sonDustu = false; }
    requestAnimationFrame(dugmeler);
  }
  requestAnimationFrame(dugmeler);
})();
