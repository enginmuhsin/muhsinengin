/* Maket İstanbul kabuğu (/istanbul/).
   - Simülatörü (../dron-ucus/?harita=istanbul) tam ekran çerçevede açar; adres çubuğundaki ?donem= gibi ekler aynen geçer.
   - Telefona kurulum isteğini (beforeinstallprompt) burada yakalar; çerçevedeki "Telefona kur" düğmesi maketKur() ile ister.
   - Kabuk sayfasını çevrimdışı için önbelleğe alan küçük bir servis çalışanı kaydeder (sw.js). */
(function () {
  var sahne = document.getElementById('sahne');
  var q = new URLSearchParams(location.search);
  q.set('harita', 'istanbul');
  // Çerçeve, kabuk sayfası yüklendikten hemen sonra açılır: böylece kabuğun "yüklendi" anı İstanbul verisini
  // (birkaç MB) beklemez; telefonda ilk görüntü hızlı gelir, site kontrolündeki 30 saniyelik sınır da aşılmaz.
  var adres = '../dron-ucus/?' + q.toString() + location.hash;
  // Çerçeve açılamazsa (sunucu çerçeveyi engellerse) eski yönteme dön: simülatörü doğrudan aç.
  function kontrol() {
    var yol = null;
    try { yol = sahne.contentWindow.location.href; } catch (e) {}
    if (yol === 'about:blank') return;              // ilk boş sayfa; asıl yüklemeyi bekle
    sahne.removeEventListener('load', kontrol);
    var acildi = false;
    try { acildi = sahne.contentWindow.location.pathname.indexOf('/dron-ucus/') === 0; } catch (e) {}
    if (!acildi) location.replace(adres);
  }
  function baslat() { sahne.addEventListener('load', kontrol); sahne.src = adres; }
  sahne.addEventListener('load', function () { try { sahne.contentWindow.focus(); } catch (e) {} });
  addEventListener('pointerdown', function () { try { sahne.contentWindow.focus(); } catch (e) {} });

  var istem = null;
  function cerceveyeSoyle(ad) { try { var w = sahne.contentWindow; if (w && typeof w[ad] === 'function') w[ad](); } catch (e) {} }
  // Chrome bu isteği hemen değil, sayfada biraz kalıp dokunduktan sonra verebilir; gelince karttaki yazı güncellenir.
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); istem = e; cerceveyeSoyle('maketKurulumHazir'); });
  // Çerçevedeki düğme çağırır. Söz döner: 'accepted', 'dismissed' ya da 'yok' (tarayıcı kurulum penceresi sunmadı).
  window.maketKur = function () {
    if (!istem) return Promise.resolve('yok');
    var e = istem; istem = null;
    e.prompt();
    return e.userChoice.then(function (r) { return r.outcome; }, function () { return 'yok'; });
  };
  window.maketKurulabilir = function () { return !!istem; };
  addEventListener('appinstalled', function () { cerceveyeSoyle('maketKuruldu'); });

  if (document.readyState === 'complete') baslat(); else addEventListener('load', baslat, { once: true });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
