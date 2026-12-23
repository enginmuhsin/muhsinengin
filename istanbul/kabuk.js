/* Maket İstanbul kabuğu (/istanbul/).
   - Simülatörü (../dron-ucus/?harita=istanbul) tam ekran çerçevede açar; adres çubuğundaki ?donem= gibi ekler aynen geçer.
   - Telefona kurulum isteğini (beforeinstallprompt) burada yakalar; çerçevedeki "Telefona kur" düğmesi maketKur() ile ister.
   - Kabuk sayfasını çevrimdışı için önbelleğe alan küçük bir servis çalışanı kaydeder (sw.js). */
(function () {
  var sahne = document.getElementById('sahne');
  var q = new URLSearchParams(location.search);
  q.set('harita', 'istanbul');
  sahne.src = '../dron-ucus/?' + q.toString() + location.hash;
  // Çerçeve açılamazsa (sunucu çerçeveyi engellerse) eski yönteme dön: simülatörü doğrudan aç.
  var hedef = sahne.src;
  sahne.addEventListener('load', function () {
    var acildi = false;
    try { acildi = sahne.contentWindow.location.pathname.indexOf('/dron-ucus/') === 0; } catch (e) {}
    if (!acildi) { location.replace(hedef); return; }
    try { sahne.contentWindow.focus(); } catch (e) {}
  }, { once: true });
  sahne.addEventListener('load', function () { try { sahne.contentWindow.focus(); } catch (e) {} });
  addEventListener('pointerdown', function () { try { sahne.contentWindow.focus(); } catch (e) {} });

  var istem = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); istem = e; });
  // Çerçevedeki düğme çağırır. Söz döner: 'accepted', 'dismissed' ya da 'yok' (tarayıcı kurulum penceresi sunmadı).
  window.maketKur = function () {
    if (!istem) return Promise.resolve('yok');
    var e = istem; istem = null;
    e.prompt();
    return e.userChoice.then(function (r) { return r.outcome; }, function () { return 'yok'; });
  };
  window.maketKurulabilir = function () { return !!istem; };
  addEventListener('appinstalled', function () { try { sahne.contentWindow.maketKuruldu && sahne.contentWindow.maketKuruldu(); } catch (e) {} });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
