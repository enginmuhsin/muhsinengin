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
  var samsung = /SamsungBrowser/i.test(navigator.userAgent);
  var adimlar = ios
    ? 'Kurulum için:\n1. Sayfayı Safari\'de aç.\n2. Alttaki Paylaş düğmesine (kare ve yukarı ok) dokun.\n3. "Ana Ekrana Ekle"yi seç.'
    : samsung
      ? 'Kurulum için:\n1. Alttaki ≡ menüsüne dokun.\n2. "Sayfayı ekle" ya da "Ana ekrana ekle"yi seç.\nOlmazsa sayfayı Chrome\'da aç ve ⋮ → "Uygulamayı yükle"yi seç.'
      : android
        ? 'Kurulum penceresi açılmadı. Elle kurmak için:\n1. Sayfa başka bir uygulamanın içinde açıldıysa (üstte ince bir çubuk varsa) sağ üstteki menüden "Chrome\'da aç"ı seç.\n2. Chrome\'da sağ üstteki ⋮ menüsüne dokun.\n3. "Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç.'
        : 'Tarayıcının menüsünü aç, "Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç.';
  // Android'de sayfayı doğrudan Chrome'da açan adres (başka bir uygulamanın içindeki küçük tarayıcıda kurulum olmaz).
  var chromeAdresi = 'intent://muhsinengin.com/istanbul/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fmuhsinengin.com%2Fistanbul%2F;end';
  function yaz(not, metin) { not.style.whiteSpace = 'pre-line'; not.textContent = metin; }
  hazir(function () {
    var kutu = document.getElementById('kurKutu'), dugme = document.getElementById('bKur'), not = document.getElementById('kurNot');
    if (!kutu || !dugme || !not) return;
    kutu.hidden = false;
    if (uygulamada) {
      yaz(not, 'Şu an Dron Uçuş uygulamasının içindesin. Maket İstanbul ayrı bir uygulama: Chrome\'da açıp oradan kur.');
      dugme.textContent = android ? 'Chrome\'da aç' : 'Tarayıcıda aç';
      dugme.addEventListener('click', function () {
        if (android && !samsung) location.href = chromeAdresi;
        else window.open('https://muhsinengin.com/istanbul/', '_blank');
      });
      return;
    }
    if (!kabuk) {
      dugme.textContent = ist ? 'Telefona kur' : 'İstanbul\'u kur';
      dugme.addEventListener('click', function () { (window.top || window).location.href = '/istanbul/'; });
      return;
    }
    if (!kabuk.maketKurulabilir()) yaz(not, 'Telefonuna simgesiyle kur, dokununca tam ekran açılsın. Kurulum düğmesi sayfaya biraz dokunduktan sonra hazır olabilir.');
    window.maketKurulumHazir = function () { yaz(not, 'Hazır: Telefona kur\'a dokun, açılan pencerede "Yükle"yi seç.'); };
    window.maketKuruldu = function () { dugme.hidden = true; yaz(not, 'Kuruldu. Ana ekrandaki Maket İstanbul simgesinden açabilirsin.'); };
    dugme.addEventListener('click', function () {
      kabuk.maketKur().then(function (sonuc) {
        if (sonuc === 'yok') yaz(not, adimlar);
        else if (sonuc === 'dismissed') yaz(not, 'Kurulum kapatıldı. İstediğinde yeniden dokunabilirsin.\n' + adimlar);
      });
    });
  });
})();
