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
    kd.innerHTML = `Oyun kolu: <b>${kisaAd(g.id)} hazır</b>. Sol çubuk gaz + dönüş, sağ çubuk eğim. A/✕ oto kalkış, Y/△ kamera, Start uçuşa başla.` +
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

  function dugmeler() {
    // iki pilot modunda uçuş düğmeleri yalnız 1. pilotun kolundan (2. pilotun A'sı kendi dronunu kaldırır, iki-pilot.js)
    const g = durum === 'ucus' && window.IKI && IKI.aktif ? IKI.kol1() : kolBul();
    if (g && g.mapping === 'standard') {
      const bas = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
      const yeni = (i) => { const b = bas(i), y = b && !once[i]; once[i] = b; return y; };
      const A = yeni(0), B = yeni(1), Y = yeni(3), S = yeni(9);
      if (durum === 'ucus') {
        if (A) otoDugme();
        if (Y) kameraDegis();
        if (bas(8)) { if (!menuBasili) { menuBasili = performance.now(); bildir('Menü için Back/Share basılı tut…', 900); } else if (performance.now() - menuBasili > 1000) { menuBasili = 0; once[8] = true; menuyeDon(); } }
        else menuBasili = 0;
      } else if (durum === 'menu') {
        if (S) baslat();
      } else if (durum === 'sonuc') {
        if (S || A) baslat();
        if (B) menuyeDon();
      }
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
