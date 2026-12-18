/* Maket İstanbul uygulaması (telefona kurulabilen web uygulaması, PWA).
   Yalnız ?harita=istanbul ile açılınca çalışır. Uygulama tanımı istanbul.webmanifest; sayfanın başındaki küçük betik
   adı, simgeyi ve tanımı Maket İstanbul'unkiyle değiştirir.
   - Tarayıcıda açıkken menüde "Telefona kur" düğmesi görünür: Android/Chrome'da kurulum penceresini açar,
     iPhone'da Safari'nin "Ana Ekrana Ekle" adımını yazar.
   - Ana ekrandaki simgeden açılınca (uygulama içinde) harita seçimi gizlenir: uygulama doğrudan Maket İstanbul'dur. */
(function () {
  if (!/[?&]harita=istanbul\b/.test(location.search)) return;
  var uygulamada = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  function hazir(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  if (uygulamada) {
    hazir(function () { document.body.classList.add('uygulama'); var h = document.getElementById('haritaSec'); if (h) h.hidden = true; });
    return;
  }
  var istem = null;   // Chrome'un ertelenmiş kurulum isteği (beforeinstallprompt)
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); istem = e; });
  hazir(function () {
    var kutu = document.getElementById('kurKutu'), dugme = document.getElementById('bKur'), not = document.getElementById('kurNot');
    if (!kutu || !dugme || !not) return;
    kutu.hidden = false;
    addEventListener('appinstalled', function () { dugme.hidden = true; not.textContent = 'Kuruldu. Ana ekrandaki Maket İstanbul simgesinden açabilirsin.'; });
    dugme.addEventListener('click', function () {
      if (istem) { istem.prompt(); istem.userChoice.then(function () { istem = null; }); return; }
      not.textContent = ios
        ? 'Safari\'de alttaki Paylaş düğmesine (kare ve yukarı ok) dokun, sonra "Ana Ekrana Ekle"yi seç.'
        : 'Tarayıcının menüsünü (⋮) aç, "Ana ekrana ekle" ya da "Uygulamayı yükle"yi seç.';
    });
  });
})();
