/* Maket İstanbul uygulaması (telefona kurulabilen web uygulaması, PWA).
   Uygulamanın kendi adresi muhsinengin.com/istanbul/ (kabuk: istanbul/index.html); simülatörü tam ekran çerçevede açar.
   Kendi kapsamı olduğu için telefona daha önce kurulmuş Dron Uçuş uygulamasıyla (kapsamı /dron-ucus/) karışmaz.
   Menünün en üstündeki "Telefona kur" kartı:
   - kabuğun içinde (tarayıcıda): kabuğun yakaladığı kurulum penceresini açar; pencere yoksa Android/iPhone için adımları yazar;
   - kabuğun dışında (/dron-ucus/ doğrudan açılmışsa): kabuğa, muhsinengin.com/istanbul/ adresine götürür;
   - başka bir uygulamanın (Dron Uçuş) içinde açılmışsa: Maket İstanbul'u tarayıcıda açmayı önerir.
   Maket İstanbul uygulamasının içinde kart gizlenir, harita seçimi de gizlenir. */
(function () {
  var ist = /[?&]harita=istanbul\b/.test(location.search);
  var kabuk = null;
  try { if (window.parent !== window && parent.location.pathname.indexOf('/istanbul') === 0 && parent.maketKur) kabuk = parent; } catch (e) {}
  var uygulamada = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  function hazir(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  if (uygulamada && kabuk) {
    if (ist) hazir(function () { document.body.classList.add('uygulama'); var h = document.getElementById('haritaSec'); if (h) h.hidden = true; });
    return;
  }
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /android/i.test(navigator.userAgent);
  var adimlar = ios
    ? 'Safari\'de alttaki Paylaş düğmesine (kare ve yukarı ok) dokun, sonra "Ana Ekrana Ekle"yi seç.'
    : android
      ? 'Chrome\'da sağ üstteki ⋮ menüsünü aç, "Uygulamayı yükle" ya da "Ana ekrana ekle"ye dokun. Sayfayı WhatsApp ya da Gmail içinden açtıysan önce "Chrome\'da aç" de.'
      : 'Tarayıcının menüsünü aç, "Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç.';
  hazir(function () {
    var kutu = document.getElementById('kurKutu'), dugme = document.getElementById('bKur'), not = document.getElementById('kurNot');
    if (!kutu || !dugme || !not) return;
    kutu.hidden = false;
    if (uygulamada) {
      not.textContent = 'Şu an Dron Uçuş uygulamasının içindesin. Maket İstanbul ayrı bir uygulama: tarayıcıda muhsinengin.com/istanbul adresini açıp oradan kur.';
      dugme.textContent = 'Tarayıcıda aç';
      dugme.addEventListener('click', function () { window.open('https://muhsinengin.com/istanbul/', '_blank'); });
      return;
    }
    if (!kabuk) {
      dugme.textContent = ist ? 'Telefona kur' : 'İstanbul\'u kur';
      dugme.addEventListener('click', function () { (window.top || window).location.href = '/istanbul/'; });
      return;
    }
    window.maketKuruldu = function () { dugme.hidden = true; not.textContent = 'Kuruldu. Ana ekrandaki Maket İstanbul simgesinden açabilirsin.'; };
    dugme.addEventListener('click', function () {
      kabuk.maketKur().then(function (sonuc) {
        if (sonuc === 'yok') not.textContent = adimlar;
        else if (sonuc === 'dismissed') not.textContent = 'Kurulum kapatıldı. İstediğinde yeniden dokunabilirsin; olmazsa: ' + adimlar;
      });
    });
  });
})();
