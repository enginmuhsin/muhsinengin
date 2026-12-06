/* Kâşif Defteri · Haftanın Mahyası (ortak/mahya.js)
   Öğrenci simülatördeki mahyayı okur, Sezar Çarkı'yla haftanın anahtarıyla şifreler ve buraya yazar.
   Doğru cevap kodda düz yazılmaz: girilen metin çözülüp sözle karşılaştırılır. Çözülen haftalar yalnız bu tarayıcıda tutulur. */
(function () {
  'use strict';
  var M = window.MAHYA; if (!M) return;
  var $ = function (id) { return document.getElementById(id); };
  var ANAHTAR = 'me.kasif.mahya';
  var m = M.aktif(), k = M.anahtar(m);
  var harfler = function (s) { return Array.from(M.sezar(s, 0)).filter(function (h) { return M.ALF.indexOf(h) >= 0; }).join(''); };
  var oku = function () { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { return {}; } };
  function kart() {
    var c = $('mahyaKart'); c.textContent = ''; c.hidden = false;
    var b = document.createElement('b'); b.textContent = m.ust + ' ' + m.alt;
    var p = document.createElement('p'); p.textContent = m.anlam || '';
    var s = document.createElement('small'); s.textContent = m.kaynak;
    c.append(b, p, s);
  }
  $('mahyaGorev').hidden = false;
  $('mahyaAnahtar').textContent = String(k);
  if (oku()[m.id]) { kart(); $('mahyaSonuc').className = 'geri-bildirim olumlu'; $('mahyaSonuc').textContent = 'Bu haftanın mahyasını çözdün. Yeni söz gelecek Pazar asılır.'; }
  $('mahyaGonder').onclick = function () {
    var g = harfler($('mahyaGiris').value), sonuc = $('mahyaSonuc');
    var dogru = harfler(m.ust + m.alt);
    if (!g) { sonuc.className = 'geri-bildirim olumsuz'; sonuc.textContent = 'Önce şifreli sözü yaz.'; return; }
    if (harfler(M.sezar(g, -k)) === dogru) {
      var st = oku(); st[m.id] = Date.now(); try { localStorage.setItem(ANAHTAR, JSON.stringify(st)); } catch (e) {}
      sonuc.className = 'geri-bildirim olumlu'; sonuc.textContent = 'Doğru! Haftanın mahyası defterine işlendi.'; kart();
    } else if (g === dogru) {
      sonuc.className = 'geri-bildirim olumsuz'; sonuc.textContent = 'Sözü doğru okumuşsun ama şifrelememişsin. Sezar Çarkı\'nda ' + k + ' anahtarıyla "şifrele" yönünü seç.';
    } else {
      sonuc.className = 'geri-bildirim olumsuz'; sonuc.textContent = 'Olmadı. Mahyadaki iki satırı yeniden oku, anahtarın ' + k + ' olduğundan emin ol.';
    }
  };
  $('mahyaGiris').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('mahyaGonder').click(); });
})();
