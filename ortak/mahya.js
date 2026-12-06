/* =====================================================================
   HAFTANIN MAHYASI — ortak/mahya.js
   Simülatördeki selatin camiinin minareleri arasında asılı mahyanın sözü her hafta değişir.
   Aynı söz Kâşif Defteri'ndeki "Haftanın Mahyası" etkinliğinde şifrelenir.

   Öğretmen kuralı (Aralık 2026): "Ayet, hadis ve Yunus Emre gibi manevi kişilerin sözleriyle
   devam edelim ama benim onayım olmadan yayınlama. Her hafta yeni bir mahya olsun."
     → Listeye eklenen her söz onay: false ile başlar. Yalnız onay: true olanlar sitede görünür.
     → baslangic günü (Pazar) gelince söz kendiliğinden asılır; o hafta için onaylı söz yoksa
       bir önceki onaylı söz asılı kalır.

   Mahya ölçüsü: her satır en çok 22 karakter (boşluk dahil), yalnız büyük harf ve şu işaretler:
   boşluk . , ' - ? !   (cami.js'teki ampul harf kalıbında olmayan karakter çizilmez)
   ust: uzun minareler arasındaki üst mahya · alt: kısa minareler arasındaki alt mahya
   ===================================================================== */
(function () {
  'use strict';
  var LISTE = [
    { id: 'yunus-ilim', baslangic: '2026-11-15', onay: true, tur: 'Yunus Emre',
      ust: 'İLİM İLİM BİLMEKTİR', alt: 'İLİM KENDİN BİLMEKTİR',
      kaynak: 'Yunus Emre, Divan',
      anlam: 'İlim, çok şey ezberlemek değil, önce kendini tanımaktır.' },

    // ---- öğretmen onayı bekleyenler (onay: true yapılmadan sitede görünmez) ----
    { id: 'ayet-ilmimi-artir', baslangic: '2026-12-13', onay: false, tur: 'Ayet',
      ust: 'RABBİM', alt: 'İLMİMİ ARTIR',
      kaynak: 'Kur\'an-ı Kerim, Tâhâ 20/114',
      anlam: 'Bilgimi çoğalt diye dua etmek: öğrenmenin sonu yoktur.' },
    { id: 'hadis-kolaylastirin', baslangic: '2026-12-20', onay: false, tur: 'Hadis',
      ust: 'KOLAYLAŞTIRIN', alt: 'ZORLAŞTIRMAYIN',
      kaynak: 'Buhârî, İlim 11',
      anlam: 'İnsanlara işlerini kolaylaştır, onları zora sokma; müjdele, kaçırma.' },
    { id: 'yunus-sevelim', baslangic: '2026-12-27', onay: false, tur: 'Yunus Emre',
      ust: 'SEVELİM SEVİLELİM', alt: 'DÜNYA KİMSEYE KALMAZ',
      kaynak: 'Yunus Emre, "Gelin tanış olalım" şiiri',
      anlam: 'Dünya geçicidir; kalıcı olan sevgi ve dostluktur.' },
    { id: 'ayet-bilenler', baslangic: '2027-01-03', onay: false, tur: 'Ayet',
      ust: 'BİLENLERLE BİLMEYENLER', alt: 'HİÇ BİR OLUR MU?',
      kaynak: 'Kur\'an-ı Kerim, Zümer 39/9',
      anlam: 'Bilgi insanı değiştirir: bilen ile bilmeyen aynı değildir.' },
    { id: 'hadis-merhamet', baslangic: '2027-01-10', onay: false, tur: 'Hadis',
      ust: 'MERHAMET ETMEYENE', alt: 'MERHAMET OLUNMAZ',
      kaynak: 'Buhârî, Edeb 18; Müslim, Fezâil 65',
      anlam: 'Merhamet karşılıklıdır: acıyan acınır.' },
    { id: 'ayet-kolaylik', baslangic: '2027-01-17', onay: false, tur: 'Ayet',
      ust: 'ZORLUKLA BERABER', alt: 'BİR KOLAYLIK VARDIR',
      kaynak: 'Kur\'an-ı Kerim, İnşirâh 94/5',
      anlam: 'Her zorluğun içinde bir çıkış yolu saklıdır; pes etme.' },
    { id: 'hadis-temizlik', baslangic: '2027-01-24', onay: false, tur: 'Hadis',
      ust: 'TEMİZLİK', alt: 'İMANIN YARISIDIR',
      kaynak: 'Müslim, Tahâret 1',
      anlam: 'Temizlik inancın önemli bir parçasıdır: beden, çevre ve kalp temizliği.' },
    { id: 'yunus-sen-sana', baslangic: '2027-01-31', onay: false, tur: 'Yunus Emre',
      ust: 'SEN SANA NE SANIRSAN', alt: 'AYRUĞA DA ONU SAN',
      kaynak: 'Yunus Emre, Divan',
      anlam: 'Kendin için ne istiyorsan başkası (ayruk) için de onu iste.' },
    { id: 'gelenek-ramazan', baslangic: '2027-02-07', onay: false, tur: 'Geleneksel mahya',
      ust: 'HOŞ GELDİN', alt: 'YA ŞEHR-İ RAMAZAN',
      kaynak: 'Ramazan mahyalarının geleneksel sözü',
      anlam: '"Hoş geldin ey Ramazan ayı": caminin kapısı da bu akşam açılıyor.' }
  ];

  var gun = function (d) { var t = d || new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  // Önizleme: adrese ?mahya=<id> eklenirse (onaylı olmasa da) o söz gösterilir. Yalnız öğretmenin denemesi içindir.
  function onizleme() { try { var q = new URLSearchParams(location.search).get('mahya'); return q ? LISTE.filter(function (m) { return m.id === q; })[0] || null : null; } catch (e) { return null; } }
  function aktif(tarih) {
    var o = onizleme(); if (o) return o;
    var bugun = gun(tarih), secilen = LISTE[0];
    LISTE.forEach(function (m) { if (m.onay && m.baslangic <= bugun && m.baslangic >= secilen.baslangic) secilen = m; });
    return secilen;
  }

  // Sezar (Türk alfabesi, 29 harf): Şifre Dairesi'yle aynı sıralama
  var ALF = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  function buyuk(s) { return String(s || '').normalize('NFC').replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase(); }
  function sezar(metin, k) {
    return Array.from(buyuk(metin)).map(function (h) { var i = ALF.indexOf(h); return i < 0 ? h : ALF[((i + k) % 29 + 29) % 29]; }).join('');
  }
  // haftanın anahtarı: sözün başladığı günün ayın kaçıncı günü olduğu (3–28 aralığına getirilir), herkes için aynı
  function anahtar(m) { var d = Number((m || aktif()).baslangic.slice(8, 10)); return (d % 26) + 3; }

  window.MAHYA = { LISTE: LISTE, aktif: aktif, sezar: sezar, anahtar: anahtar, ALF: ALF };
})();
