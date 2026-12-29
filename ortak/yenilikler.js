/* =====================================================================
   YENİLİKLER — ortak/yenilikler.js
   Sitede yapılan güncellemeleri ziyaretçiye duyurur. Üç yerde çalışır:
     1) /yenilikler/ sayfası  → bütün duyuruların listesi (#yenilikListesi)
     2) Ana sayfa             → son 3 duyuru (#sonYenilikler) ve menüde "yeni" sayısı
     3) Diğer sayfalar        → o sayfayla ilgili, henüz görülmemiş bir duyuru varsa
                                 köşede BİR KEZ küçük bir not çıkar.
   Ziyaretçinin gördüğü duyurular yalnızca kendi tarayıcısına yazılır
   (localStorage). Hiçbir şey sunucuya gönderilmez.

   YENİ DUYURU EKLEMEK: aşağıdaki listenin EN ÜSTÜNE bir satır ekle.
     id      : benzersiz kısa ad (bir kez yazılır, sonra değiştirilmez)
     tarih   : 'YYYY-AA-GG'
     baslik  : kısa başlık
     metin   : bir iki cümle; ne değişti, ziyaretçi ne yapabilir
     adres   : "Git" bağlantısı (site içi yol)
     sayfalar: not hangi sayfalarda çıksın (yol başlangıçları)
     oneri   : true → "Öğrenci önerisiyle" etiketi (görüş kutusundan gelen fikir)
   Sayfa betiği bu dosyayı ortak/gorus-baglanti.js üzerinden yükler; ayrıca eklemeye gerek yok.
   ===================================================================== */
(function () {
  'use strict';

  var YENILIKLER = [
    {
      id: 'kanal-istanbul-gezintisi', tarih: '2026-12-29',
      baslik: 'Kanal İstanbul\'da müzikli gezinti',
      metin: 'Rehber dron Hezarfen, planlanan hattı Marmara\'dan Karadeniz\'e baştan başa geçiyor; sen izliyorsun. Köşedeki küçük harita, hattın İstanbul\'da nerede başlayıp hangi ilçelerden geçtiğini ve nerede bittiğini gösteriyor. Kanal henüz yapılmadı; gördüğün, planın makete çizilmiş hâli.',
      adres: '/dron-ucus/?harita=kanal&gezinti=kanal', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'kanal-istanbul-maketi', tarih: '2026-12-29',
      baslik: 'Planlanan Kanal İstanbul\'un maketi',
      metin: 'Dron simülatörüne Kanal İstanbul maketi eklendi. Menüden aç ya da Maket İstanbul\'da Kızılelma ile batıya uç: kanal, haritadaki yerinde. Kanal henüz yapılmadı; gördüğün, resmî plandaki hattır. Sazlıdere Köprüsü ile İstanbul Havalimanı ise gerçek.',
      adres: '/dron-ucus/?harita=kanal', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'kiz-kulesi-asli', tarih: '2026-12-29',
      baslik: 'Kız Kulesi aslına benzedi',
      metin: 'Maket İstanbul\'daki Kız Kulesi, gerçek fotoğraflarından ölçülerek baştan yapıldı: taş kule, beyaz ahşap fener katı, kurşun kubbe, altın alem, mazgallı avlu, kırmızı beyaz küçük fener ve iskele. Boğaz\'a çık, kulenin çevresinde dön; akşamı seçince ışıklarını da görürsün.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'fpv-muzik', tarih: '2026-12-28',
      baslik: 'FPV Yarış: her parkurun kendi müziği',
      metin: 'Giriş ekranında FPV Rehberi\'nin müziği çalıyor. Uçarken dronun sesi kısıldı; altı parça, geri sayım, altın, elmas ve bitiş sesleri geldi. Topladığın altınların sesi çalan müziğin notalarıyla yükselir. Müziği ve sesleri uçarken ayrı ayrı kapatabilirsin.',
      adres: '/fpv-yaris/', sayfalar: ['/fpv-yaris/', '/dron/']
    },
    {
      id: 'bogaz-gece-isiklari', tarih: '2026-12-28',
      baslik: 'Maket İstanbul: Boğaz’ın tarihî yapıları gece ışıl ışıl',
      metin: 'Akşamı seç ve Boğaz’a çık: Ortaköy Camii beyaz ve altın, Dolmabahçe altın sarısı, Çırağan bembeyaz ışıkla parlıyor. Beylerbeyi, Küçüksu, Kuleli, Rumeli Hisarı, Kız Kulesi, kıyı camileri ve yalılar da aydınlandı; ışıkları suya yansıyor.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'ortakoy-asli', tarih: '2026-12-28',
      baslik: 'Ortaköy Camii aslına benzedi',
      metin: 'Maket İstanbul\'daki Ortaköy Camii, fotoğraflarından ölçülerek baştan yapıldı: kademeli taş minare uçları, dalgalı barok cepheler, hünkâr kasrı ve avlunun iki kollu merdiveni. Haritadan Ortaköy Camii\'ne git, minarenin ucuna kadar yüksel, sonra avludan içeri gir.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'bogaz-gezintisi', tarih: '2026-12-28',
      baslik: 'Boğaz gezintisi: arkana yaslan ve izle',
      metin: 'Ana sayfadaki yeni Boğaz görseline dokununca Maket İstanbul\'da beş buçuk dakikalık müzikli bir gezinti başlar: Kız Kulesi, Dolmabahçe, TCG Anadolu, Ortaköy, üç köprü, hisarlar, Kuleli ve Beylerbeyi. Gezinti İstanbul\'un o anki saati ve havasıyla açılır; istersen gündüzü, gün batımını ya da geceyi seçersin.',
      adres: '/dron-ucus/?harita=istanbul&gezinti=bogaz', sayfalar: ['/dron-ucus/', '/istanbul/']
    },
    {
      id: 'maket-istanbul-sahil-yolu', tarih: '2026-12-28',
      baslik: 'Maket İstanbul: Sarayburnu sahil yolu denizin kıyısına indi',
      metin: 'Ahırkapı ile Sarayburnu arasındaki sahil yolu artık gerçekteki gibi denizin hemen yanında. Topkapı Sarayı tepede duruyor, arada ağaçlı yamaç ve surlar var. Kıyı boyunca alçaktan uçup saraya denizden bakabilirsin.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'fpv-odul-kitap', tarih: '2026-12-28',
      baslik: 'FPV Yarış: altınlar, uçarak yanıtlanan sorular ve rekor kitabı',
      metin: 'Dronlar hızlandı, telefonda kollar parmağını izliyor. Yolda altın, elmas ve her parkurun gizli hazinesini topla, doğru yanıtın halkasından geç, süre bölümünü yetiştir. Yarı yardımlıda puan iki, Tam bağımsızda üç katı; bitirene kupa ve ayna parkurlar. En iyi uçuşların rekor kitabına yazılır.',
      adres: '/fpv-yaris/', sayfalar: ['/fpv-yaris/', '/dron/']
    },
    {
      id: 'fpv-kademe-parkur', tarih: '2026-12-28', oneri: true,
      baslik: 'FPV Yarış: kolay kontrol, üç kademe ve beş yeni parkur',
      metin: 'Klavyeyle uçmak artık kolay: Yardımlı kademede yalnız yönü ve hızı sen verirsin, alışınca Yarı yardımlı ve Tam bağımsız kademeye geçersin. Yeni parkurlar: Sinüs Ovası, Kayıp Kanyon, Yüzen Adalar, Kristal Tünel ve Neon Yörünge. Eski parkurlar ve rekorların duruyor.',
      adres: '/fpv-yaris/', sayfalar: ['/fpv-yaris/', '/dron/']
    },
    {
      id: 'haftanin-sorulari-2026-H53', tarih: '2026-12-27',
      baslik: 'Haftanın Soruları: Puanları farklı turnuva ve Dik kesişen iki kiriş',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Puanları farklı turnuva", geometride "Dik kesişen iki kiriş" (★★★, lise). İpuçlarına bakarak çözmeyi dene; çözümler 3 Ocak Pazar akşamı yayımlanacak. Geçen haftanın iki sorusunun çözümleri de artık arşivde.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'maket-istanbul-mihrimah-hizasi', tarih: '2026-12-23',
      baslik: 'Maket İstanbul: Mihrimah hizası zaman yolculuğu (1573)',
      metin: 'Üsküdar İskelesi\'nde, Mihrimah Sultan Camii\'nin önündeki altın halkaya in ve 1573 baharına git. Anlatıya göre güneş Edirnekapı\'daki Mihrimah Sultan Camii\'nin minaresinin ardında batarken ay Üsküdar\'daki caminin üstünden doğar. Kadranla minarenin ve batan güneşin yönünü ölç, güneşin hangi gün minarenin ardından geçeceğini hesapla, o akşamı dürbünle izle. Güneşin ve ayın yeri 1573 için gerçek gök hesabıyla bulunuyor.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'dron-karne-yol', tarih: '2026-12-23',
      baslik: 'Pilot Karnesi: SİHA\'ları açmanın yolu tek dokunuşta',
      metin: 'Menüdeki Pilot Karnesi kartı artık sıradaki adımı yazıyor: "Sıradaki adıma git" seni doğrudan o göreve götürür. Karnede hangi lisans için kaç yıldız kaldığı, yıldızların hangi görevden ve hangi haritadan geldiği bir listede; her satırda Git düğmesi var, başka haritadaysa sayfa o haritayla açılıp görevi başlatır. Kilitli bir İHA\'ya dokununca "Nasıl açılır?" iki yolu da gösterir. Oyun koluyla da kullanılır: menüde Y karneyi açar, yön tuşları seçer, A basar, B kapatır.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'dron-pilot-karnesi', tarih: '2026-12-23',
      baslik: 'Dron simülatörü: Pilot Karnesi, Pilot okulu ve Günün Görevi',
      metin: 'Menüde Pilot Karnesi var: yıldız topladıkça Çırak, Bronz, Gümüş, Altın ve Elmas lisansı alırsın. Lisanslar İHA\'ları açar: Bronz TB2, Gümüş TB3, Altın Akıncı, Elmas Kızılelma. Kahramankazan haritasındaki Pilot okulunda altı kısa alıştırma var: askıda kal, yükseklik basamakları, kare, sekiz, rüzgârda hassas iniş, rüzgârda yerinde dur. Maket İstanbul\'da Günün Görevi\'nde herkes aynı gün aynı rüzgârda uçar, her gün bitirirsen serin büyür. Şehirde dokuz gizli altın halka saklı; karnedeki ipuçlarıyla bul. Lisans boyaları ve duman izleri de ödül. Karneni yazdırıp panoya asabilirsin.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'maket-istanbul-kapisma', tarih: '2026-12-23',
      baslik: 'Maket İstanbul: Parkurlar ve kapışma',
      metin: 'Görev menüsünde yeni "Parkurlar ve kapışma" var. Boğaz köprüleri parkurunda Sarayburnu\'ndan kalkıp 15 Temmuz Şehitler ve Fatih Sultan Mehmet köprülerinin altından geçen 12 halkayı dronla geç. İHA hız koridorunda TB2, TB3, Akıncı ya da Kızılelma ile üç köprünün altından kuzeye uç. TCG Anadolu iniş sınavında dört basamak var: sakin deniz, yan rüzgâr, sert rüzgâr, kısa yaklaşma. Her parkurda 1-3 yıldız toplarsın; en iyi turun hayalet olarak seninle uçar. İki Xbox kolu takılıysa arkadaşınla kafa kafaya yarışabilirsin.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'maket-istanbul-iha-ucus', tarih: '2026-12-23',
      baslik: 'Maket İstanbul: İHA\'larda gerçek uçuş hissi ve Xbox kolu',
      metin: 'İHA ve SİHA\'larda ↑ artık burnu kaldırıyor; istersen kartta "gerçek uçak gibi" kumandayı seçebilirsin. Xbox kolunda her tuşun bir görevi var: RT/LT gaz, LB/RB dümen, A iniş takımı, X flap, B fren, Y kamera. Dört kamera var: takip, yakın takip, burun kamerası (yeşil savaş uçağı göstergesiyle) ve sinema. Araçlar boyalı, panel çizgili, seyir ışıkları yanıp sönüyor, kanatçıklar kolla birlikte oynuyor. Kızılelma art yakıcıyla uçuyor, sert dönüşte kanat uçlarından buhar izi çıkıyor. Pist başındaki PAPI ışıkları süzülüşünü gösteriyor: 2 kırmızı 2 beyaz doğru. TCG Anadolu\'nun radarı dönüyor, güvertede renkli yelekli ekip var.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'maket-istanbul-anadolu-detay', tarih: '2026-12-23',
      baslik: 'Maket İstanbul: Yenilenen TCG Anadolu ve trafik düzeni',
      metin: 'TCG Anadolu gerçek gemiye göre yeniden yapıldı: açık gri gövde, çok katlı ada, kafes direk, kayak rampası, güverte çizgileri, direkte ve kıçta Türk bayrağı. Güvertede kanatları katlı TB3\'ler ve bir Kızılelma bekliyor. TB2, TB3, Akıncı ve Kızılelma da gerçeklerine daha çok benziyor. Gemiler artık Kız Kulesi\'nin, köprü ayaklarının ve birbirlerinin içinden geçmiyor; vapurlar iskelelere sırayla yanaşıyor, arabalar kavşaklarda birbirine yol veriyor.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'maket-istanbul-iha', tarih: '2026-12-22',
      baslik: 'Maket İstanbul: TCG Anadolu ve Türk İHA\'ları',
      metin: 'Boğaz\'dan artık TCG Anadolu geçiyor. Görevleri ve zaman yolculuklarını başardıkça İHA pilot belgen dolar ve Bayraktar TB2, TB3, Akıncı ve Kızılelma\'yı uçurma yetkisi kazanırsın. İstanbul\'da Sarıyer\'in kuzeyindeki, Kazan haritasında okulun kuzeyindeki İHA meydanının altın halkasına in, hangardan aracını seç. Pistte hızlan, kalkış hızında burnu kaldır; inerken yavaş ve düz gel. TB3 ile Kızılelma TCG Anadolu\'nun rampasından kalkıp güvertesine de inebilir.',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'haftanin-sorulari-2026-H52', tarih: '2026-12-21',
      baslik: 'Haftanın Soruları: Karekökün tam kısmı ve Dik kesişen açıortay ve kenarortay',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Karekökün tam kısmı", geometride "Dik kesişen açıortay ve kenarortay" (★★, ortaokul 7–8 ve lise 9). İpuçlarına bakarak çözmeyi dene; çözümler 27 Aralık Pazar akşamı yayımlanacak. Geçen haftanın iki sorusunun çözümleri de artık arşivde.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'haftanin-sorulari-2026-H51', tarih: '2026-12-14',
      baslik: 'Haftanın Soruları: Bölenlerin çarpımı ve Karede 135° gören nokta',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Bölenlerin çarpımı", geometride "Karede 135° gören nokta" (★★, ortaokul 7–8 ve lise 9). İpuçlarına bakarak çözmeyi dene; çözümler 20 Aralık Pazar akşamı yayımlanacak. Geçen haftanın iki sorusunun çözümleri de artık arşivde.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'haftanin-sorulari-2026-H50', tarih: '2026-12-07',
      baslik: 'Haftanın Soruları: Köşegenleri boyalı tahtada kaleler ve Kenarortay değil, ama yarı',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Köşegenleri boyalı tahtada kaleler", geometride "Kenarortay değil, ama yarı" (★★, ortaokul 7–8 ve lise 9). İpuçlarına bakarak çözmeyi dene; çözümler 13 Aralık Pazar akşamı yayımlanacak. Geçen haftanın iki sorusunun çözümleri de artık arşivde.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'maket-istanbul', tarih: '2026-12-07',
      baslik: 'Yeni harita: Maket İstanbul, Boğaz\'ı uçtan uca uç',
      metin: 'Simülatörün menüsünde artık harita seçebilirsin. İlk şehir İstanbul: Sarayburnu\'ndan Karadeniz\'e kadar bütün Boğaz 1:10 ölçekli bir maket olarak uçulabiliyor. Boğaz yaşıyor: iskeleler arasında sefer yapan vapurlar, tankerler, konteyner gemileri, balıkçı tekneleri, yelkenliler ve vapurların peşindeki martılar. Bir vapurun güvertesine inersen seni de taşır! Üç Boğaz köprüsü, Haliç köprüleri, Galata ve Kız Kulesi, Ayasofya, Sultanahmet, Süleymaniye, Fatih, Yavuz Selim, Mihrimah Sultan, Selimiye Kışlası, Kapalıçarşı, Bozdoğan Kemeri, Hipodrom, Topkapı, Dolmabahçe, Küçüksu, Hidiv Kasrı, Yoros Kalesi, hisarlar ve fenerler seni bekliyor. Gece modunda şehrin pencereleri yanar. Bir yapıya yaklaşınca Kâşif kartı açılır: kim, ne zaman, neden yaptırdı; benzetmeli bir bilgi ve küçük bir soru. 37 kartın hepsini toplayan Boğaz\'ın kâşifi olur. Kıyılardaki ⚡ pedlere inersen batarya dolar; denize değme, dronlar yüzmez!',
      adres: '/dron-ucus/?harita=istanbul', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'trafik-dikkat', tarih: '2026-12-07',
      baslik: 'Yoldaki arabalar dronu görüyor',
      metin: 'Caddelerde akan arabaların içinden artık geçilemiyor. Sürücüler dikkatli: şeritte önlerinde alçakta bir dron görürlerse fren yapıyor, yolu uzun süre kapatırsan korna çalıyorlar. Bir arabanın tavanına inersen seni taşıyor! Dron kaldırıma, meydana ve basamaklara indiğinde de artık zeminin üstünde duruyor.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'sehir-sesi', tarih: '2026-12-07',
      baslik: 'Şehir artık sesli: trafik, kalabalık, kuşlar, korna',
      metin: 'Simülatördeki şehrin artık kendi sesi var: caddelerden geçen arabalar, meydanda kalabalığın mırıltısı, parkta kuşlar ve arada bir korna. Bütün sesler tarayıcıda, kayıt kullanılmadan üretiliyor. Yükseldikçe ve şehirden uzaklaştıkça sesler azalıyor; akşam şehir sakinleşiyor. Ses düğmesi (açık, kısık, kapalı) şehir sesini de ayarlıyor.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'dron-sesi-yumusak', tarih: '2026-12-07',
      baslik: 'Dron sesi yumuşadı, sessiz dron tasarlayabilirsin',
      metin: 'Simülatördeki motor sesi daha yumuşak ve daha kısık. Ses düğmesi artık üç kademeli: açık, kısık, kapalı; seçimini hatırlar. Dron Lab\'da yeni "Hover gürültüsü" kartı tasarladığın dronun ne kadar ses çıkaracağını gösteriyor; simülatörde de dronun sesi buna göre değişiyor. İpucu: büyük ve yavaş dönen pervane daha sessizdir, tıpkı vızıldayan sineğe karşı süzülen kartal gibi. Denemek için yeni "Sessiz gezgin 8,5 inç" şablonuna bak.',
      adres: '/dron-lab/', sayfalar: ['/dron-ucus/', '/dron-lab/', '/dron/']
    },
    {
      id: 'cami-canlandi', tarih: '2026-12-06',
      baslik: 'Osmaniye Camii artık yaşıyor: ezan vakitleri ve cemaat',
      metin: 'Simülatördeki camide beş vakit gerçek takvimle (Kahramankazan) hesaplanıyor; ezan vaktinde ezanın her cümlesi anlamıyla ekranda görünüyor. Ezan vaktinde cemaat gelir, saf tutar, imamla birlikte namaz kılar. Cuma günü öğle vaktinde hutbeyi de görebilirsin. Dron insanlara yaklaşamaz; içeriyi pencerelerden saygıyla izle.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'cami-ramazan-hazirlik', tarih: '2026-12-06',
      baslik: 'Caminin bahçesinde bir hazırlık var',
      metin: 'Osmaniye Camii\'nin bahçe kapısına yeni bir pano asıldı. Ne yazdığını okumak için dronunla oraya uç. Caminin çevresinde başka sürprizler de var; onları bulmak sana kalmış.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'cami-pencereler', tarih: '2026-12-06',
      baslik: 'Caminin büyük pencerelerinden içeri bak',
      metin: 'Osmaniye Camii\'nin dört cephesine 16 büyük, sivri kemerli cam pencere açıldı. Dronla etrafında gezerken halıları, avizeyi, mihrabı ve kubbenin içini görebilirsin. Gece içerisi kandillerle aydınlanır. Kapı ise Ramazan\'da açılacak. Kubbe ve minarelerin âlemleri de gerçeklerine benzetildi: üç armut top ve kalın bir hilal.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'haftanin-mahyasi', tarih: '2026-12-06',
      baslik: 'Her hafta yeni bir mahya ve Kâşif Defteri\'nde mahya görevi',
      metin: 'Caminin minareleri arasındaki mahyada artık her hafta yeni bir söz asılacak: ayetler, hadisler ve Yunus Emre gibi gönül insanlarının sözleri. Bahçe kapısındaki levhada sözün kaynağı yazar. Kâşif Defteri\'ndeki "Haftanın mahyası" görevinde sözü Sezar Çarkı\'yla haftanın anahtarıyla şifrele, anlamı defterine işlensin.',
      adres: '/kasif/', sayfalar: ['/kasif/', '/dron-ucus/']
    },
    {
      id: 'dron-koruma-haklari', tarih: '2026-12-06', oneri: true,
      baslik: 'Dronlar artık o kadar kırılgan değil: koruma hakları ve iç mekân kafesi',
      metin: 'Binaların içinde uçarken duvara hafifçe değmek artık dronu parçalamıyor. Okulda, hastanede ve camide pervaneler koruma kafesindeymiş gibi davranır (çarpma sınırı 2 kat) ve içeride hız kendiliğinden yumuşakça sınırlanır. Her uçuşta koruma hakların var (kolay modda 3, normalde 2): orta şiddetli bir çarpmada dron seker, bir hak eksilir. Hakların telemetri panelinde ■■□ diye görünür.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'fpv-akilli-tahta-kollar', tarih: '2026-12-06',
      baslik: 'FPV Yarış: akıllı tahtada ekran kolları',
      metin: 'Akıllı tahtada FPV yarışının yön kolları görünmüyordu. Artık dokunmatik ekran daha iyi tanınıyor; menüdeki "Ekran kolları: Her zaman göster" seçeneği ve uçuş sırasında üstteki "Kollar" düğmesi de var. Geniş ekranda iki kol ortada yan yana çıkar, tek öğrenci iki eliyle yetişir.',
      adres: '/fpv-yaris/', sayfalar: ['/fpv-yaris/', '/dron/']
    },
    {
      id: 'minare-serefe-inis', tarih: '2026-12-06',
      baslik: 'Minarelerin şerefelerine ve saat kulesine iniş',
      metin: 'Caminin dört minaresindeki şerefe balkonlarına inebilirsin: en üst şerefedeki parlak halkalar iniş noktası. Dar bir balkona inmek için alçalırken gazı hover çizgisine yaklaştır. Cumhuriyet Meydanı\'ndaki yeni saat kulesinin balkonu da iniş noktası; çatının altına sığmak ustalık ister. Televizyon kulesinin tepesinde de turuncu bir iniş halkası var (82,7 m).',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'sehir-ayrinti-2', tarih: '2026-12-06',
      baslik: 'Şehir daha canlı: saat kulesi, bayraklar, duraklar',
      metin: 'Cumhuriyet Meydanı\'na gerçek saati gösteren dört kadranlı bir saat kulesi ve rüzgârda dalgalanan üç bayrak geldi. Caddelerde otobüs durakları (çatısına inilir), banklar ve çöp kutuları var.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'cami-ramazanda', tarih: '2026-12-06',
      baslik: 'Caminin kapısında bir levha: "Dronla ziyaret Ramazan\'da"',
      metin: 'Simülatördeki Osmaniye Camii\'nin harim kapısına bir levha asıldı. Caminin içi dronlara ilk teravih akşamı, 7 Şubat 2027\'de açılıyor. O güne kadar içeriyi pencerelerden izleyebilirsin.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'ana-sayfa-sana-gore-yollar', tarih: '2026-12-06',
      baslik: 'Ana sayfada "Sana göre yollar": öğrenci, öğretmen ve veliler için',
      metin: 'Sitede ne nerede, artık daha kolay: ana sayfada Öğrenciyim, Öğretmenim, Veliyim ve İş birliği başlıkları altında en işe yarar sayfalar bir arada. "Hemen dene" şeridine de MEDAR eklendi.',
      adres: '/#kimsin', sayfalar: []
    },
    {
      id: 'haftanin-sorulari-2026-H49', tarih: '2026-11-30',
      baslik: 'Haftanın Soruları: Kareye tamamla, noktaları say ve Açıortay ve kenar toplamı',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Kareye tamamla, noktaları say", geometride "Açıortay ve kenar toplamı" (★★, ortaokul 7–8 ve lise 9). İpuçlarına bakarak çözmeyi dene; çözümler 6 Aralık Pazar akşamı yayımlanacak.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'haftanin-sorulari-2026-H48', tarih: '2026-11-23',
      baslik: 'Haftanın Soruları: Ekok eksi ebob ve Çevrel çember ve iç merkez',
      metin: 'Bu haftanın iki olimpiyat sorusu yayında: matematikte "Ekok eksi ebob", geometride "Çevrel çember ve iç merkez" (★★★, lise). İpuçlarına bakarak çözmeyi dene; çözümler 29 Kasım Pazar akşamı yayımlanacak.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'haftanin-sorulari-her-pazartesi', tarih: '2026-11-23',
      baslik: 'Her pazartesi yeni matematik ve geometri olimpiyat soruları',
      metin: 'Haftanın Soruları\'nda her pazartesi bir matematik ve bir geometri olimpiyat sorusu yayımlanıyor; çözümü pazar akşamı geliyor. Yeni soruları her hafta buradan da duyuracağız. Eski sorular arşivde duruyor.',
      adres: 'https://masterclass.muhsinengin.com/hafta/', sayfalar: []
    },
    {
      id: 'pikram-yayinda', tarih: '2026-11-23',
      baslik: 'PİKRAM yayında: öğretmen ve öğrencilerin hizmetinde',
      metin: 'Bilim projesi yazım asistanı PİKRAM bu hafta yayına alındı ve öğretmen ve öğrencilerin kullanımına açıldı. Proje fikrini adım adım yazıya dökmek için pikram.muhsinengin.com adresini ziyaret et.',
      adres: 'https://pikram.muhsinengin.com/', sayfalar: []
    },
    {
      id: 'fener-yatay', tarih: '2026-11-15',
      baslik: 'Telefon yan tutulunca rahat kumanda; fener aç/kapa ve katlanır fener paneli',
      metin: 'Simülatörde telefonu yan tuttuğunda fener paneli artık iki kolun arasına, ekranın altına yerleşiyor; sağ kol serbest. Fener panelini başlığına dokunarak gizleyip açabilirsin, "Işık" düğmesiyle (klavyede H) feneri tamamen kapatabilirsin. Fener kapalıyken Pamuk\'u termal kamerayla (G) arayabilirsin. Üst düğmeler, gaz göstergesi ve telemetri de yan ekrana göre küçüldü.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'sehir-cami', tarih: '2026-11-15',
      baslik: 'Şehre Osmaniye Camii ve mahya; Pamuk yenilendi',
      metin: 'Gençlik Parkı\'nın batısında Süleymaniye örnek alınarak yapılmış büyük bir cami var: 24 pencereli kasnağıyla ana kubbe, yarım kubbeler, dört minare (şerefeleri gece yanar), kubbeli revaklarıyla avlu, şadırvan ve taçkapı. Minareler arasındaki mahyada Yunus Emre\'nin sözü yazıyor: "İLİM İLİM BİLMEKTİR, İLİM KENDİN BİLMEKTİR". En güzel hâli gece, doğudan bakınca! Van kedisi Pamuk da yenilendi: bembeyaz, iri iki renkli gözlü, kırmızı tasmalı. Artık uzaktan kaplana benzemiyor.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'bilsem-ic', tarih: '2026-11-15',
      baslik: 'BİLSEM binasının içine gir: atölyeler, müdür odası, akıllı tahtalar',
      metin: 'Simülatördeki okul artık üç katlı gerçek bir bina. Zemin katta giriş holü, müdür ve müdür yardımcısı odası, öğretmenler odası, kütüphane, kantin ve Zekâ Oyunları Atölyesi; üst katlarda Matematik, Fen, Bilişim, Yapay Zekâ, Dron ve Robotik, İngilizce, Türk Dili ve Edebiyatı, Görsel Sanatlar, Müzik ve Proje atölyeleri var. Her sınıfta akıllı tahta ve sıralar. Yeni görev: "BİLSEM\'i gez", sekiz atölyedeki halkalardan geç, rekorunu kır!',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'hastane-ic', tarih: '2026-11-15',
      baslik: 'Hastanenin içinde uç: acil ilaç görevi',
      metin: 'Şehirdeki hastane artık içine girilebilen gerçek bir bina: turuncu çerçeveli açık pencerelerden ya da kapıdan gir, koridorda oda numaralarını oku, merdiven boşluğundan kat değiştir. Görev: asansör bozuk, 208 numaralı odaya ilaç götür. Dikkat: kapalı pencerelerde cam var!',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'sehir-gorevleri', tarih: '2026-11-15',
      baslik: 'Şehirde iki yeni görev',
      metin: 'Şehir yarışı: 14 kapılı parkurda caddelerden kavşaklarda dönerek gökdelenlerin arasından geç, 3 rakiple yarış. Şehirde gece araması: Pamuk bu kez şehir merkezinde, 336 farklı yerden birinde saklanıyor; ara sokaklar, park, çatılar, araba altları.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'sehir-merkezi', tarih: '2026-11-15', oneri: true,
      baslik: 'Simülatöre şehir merkezi ve yeni arabalar',
      metin: 'Okulun kuzeyinde artık bir şehir var: gökdelenler, renkli apartmanlar, dar ara sokaklar, tabelalı dükkânlar, Gençlik Parkı, fıskiyeli meydan, çatısında helikopter pisti olan hastane ve televizyon kulesi. Caddelerde arabalar akıyor; okulun önündeki arabalar da yenilendi. Gece pencereler ve tabelalar yanıyor. Kaybolmadan dönebilecek misin?',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'yaris-rakipler', tarih: '2026-11-15',
      baslik: 'FPV yarış pistinde 3 rakip dron',
      metin: 'Pistte artık yalnız değilsin: Çaylak #12, Kaptan #7 ve Usta #1 seninle aynı anda kalkıyor. Virajda ne kadar yattıklarına bak: hız arttıkça yatış açısı da artar (tan φ = v·ω/g). Sonuçta kaçıncı olduğunu görürsün.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'dron-gorunum', tarih: '2026-11-15',
      baslik: 'Dronunu boya: yeni Görünüm bölümü ve Gezgin dronu',
      metin: 'Laboratuvarda gövde stili (açık karbon ya da kabuklu), kol düzeni (X, uzun X, ölü kedi), gövde, vurgu, LED ve pervane renkleri ve yarış numarası seçebilirsin; dronun simülatörde de böyle uçar. Görünüm fiziği değiştirmez. Yeni şablon: katlanır kollu, kameralı Gezgin.',
      adres: '/dron-lab/', sayfalar: ['/dron-lab/', '/dron-ucus/', '/dron/']
    },
    {
      id: 'fener-gimbal', tarih: '2026-11-15',
      baslik: 'Gece uçuşlarında yönlendirilebilir arama feneri',
      metin: 'Fener artık bir gimbalda: Q/E ile sağa-sola, Z/X ile aşağı-yukarı çevir; N ile demeti daralt (uzağa vurur), M ile genişlet, B ile odakla. Dokunmatikte sağdaki FENER paneli var. Dar demet daha parlaktır: I = Φ/Ω. Termal kamera artık G tuşunda.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'dron-sinir-adil-rekor', tarih: '2026-11-15', oneri: true,
      baslik: 'Simülatörde harita sınırı ve adil rekorlar',
      metin: 'Haritanın ucunda görünen o korkunç siyah boşluk gitti: gökyüzü artık her yerde, dronu da gerçek dronlardaki gibi bir coğrafi sınır (geofence) durduruyor. Konsoldan kod yazarak hızı değiştirmek artık işe yaramıyor; fizik dışı bir hareket olursa o uçuşun rekoru sayılmıyor.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/']
    },
    {
      id: 'kasif-defteri-b1', tarih: '2026-11-15',
      baslik: 'Kâşif Defteri: Pamuk\'un yolculuğu',
      metin: 'Sitenin bölümlerini birbirine bağlayan hazine avı: Şifre Dairesi\'nde notu çöz, dronla Pamuk\'u bul, kargo dronu tasarla, veterinere taşı, Gizli Kod\'u kır. Tek başına ya da takımla; en hızlılar Kâşifler Duvarı\'na.',
      adres: '/kasif/', sayfalar: ['/kriptoloji/', '/dron-ucus/', '/dron-lab/', '/dron/', '/zeka-oyunlari/']
    },
    {
      id: 'kargo-van-kedisi', tarih: '2026-11-15', oneri: true,
      baslik: 'Kargo dronu görevi ve Van kedisi Pamuk',
      metin: 'Yeni görev: ilaç paketini, kitap kolisini ve taşıma kutusundaki Pamuk\'u yerlerine götür; her yük dronu ağırlaştırır. Pamuk artık bacaklı, kızıl kuyruklu, bir gözü mavi bir gözü kehribar bir Van kedisi.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'pamuk-2', tarih: '2026-11-15', oneri: true,
      baslik: 'Pamuk artık her yere saklanıyor',
      metin: 'Gece arama-kurtarmada kedi 185 farklı yerden birine saklanıyor: araba altı, ağaç dalı, apartman çatısı… Gürültüden ürküp kaçabiliyor. Komşu ihbarı çemberi, termal kamera (G tuşu), 4 seviye, Günün Kedisi ve rekorlar eklendi.',
      adres: '/dron-ucus/', sayfalar: ['/dron-ucus/', '/dron/']
    },
    {
      id: 'dusme-testi', tarih: '2026-11-15', oneri: true,
      baslik: 'Laboratuvarda düşme ve arıza testi',
      metin: 'Tasarımını uçurmadan önce düşür: batarya biterse, bir motor arızalanırsa ya da sert inersen çarpma hızı, enerjisi ve hasar tahmini. 4 motorlu ile 6 motorlu dronun farkını gör.',
      adres: '/dron-lab/', sayfalar: ['/dron-lab/']
    },
    {
      id: 'dron-senin-tasarimin', tarih: '2026-11-13', oneri: true,
      baslik: 'Laboratuvarda tasarladığın dron artık simülatörde',
      metin: 'Tasarım Laboratuvarı\'ndaki "Bu tasarımı Uçuş Simülatörü\'nde uçur" bağlantısıyla dronun simülatöre "★ Senin tasarımın" olarak gelir. Laboratuvar artık fizik kurallarıyla bağdaşmayan tasarımları da yakalıyor: 5 gramlık bir bataryaya 12000 mAh sığmaz!',
      adres: '/dron-lab/', sayfalar: ['/dron-lab/', '/dron-ucus/', '/dron/']
    },
    {
      id: 'yenilikler-acildi', tarih: '2026-11-13',
      baslik: 'Yenilikler sayfası açıldı',
      metin: 'Sitede ne değiştiğini buradan takip edebilirsin. Önerilerinle yapılan değişiklikler "Öğrenci önerisiyle" etiketiyle yazılır.',
      adres: '/yenilikler/', sayfalar: []
    },
    {
      id: 'gorus-kutusu', tarih: '2026-11-13',
      baslik: 'Görüş ve öneriler kutusu',
      metin: 'Her sayfanın altında bir "Görüş ve öneriler" bağlantısı var. Bulduğun hatayı ya da "şu da olsa" dediğin fikri yaz; ad ve e-posta istenmez.',
      adres: '/gorus/', sayfalar: []
    },
    {
      id: 'sifre-dairesi', tarih: '2026-11-13',
      baslik: 'Şifre Dairesi açıldı',
      metin: 'Oynayarak kriptoloji: Sezar Çarkı, Kasa Soygunu ve Görünmez Mürekkep odaları. Üç odanın sonunda dairenin sırrını çözebilir misin?',
      adres: '/kriptoloji/', sayfalar: ['/kriptoloji/']
    }
  ];

  /* Sayfa uzamasın diye:
     - Haftanın Soruları her hafta bir duyuru ekler (id: haftanin-sorulari-YYYY-Hnn). Yalnızca EN YENİ hafta gösterilir;
       önceki haftaların duyuruları listeden düşer (sorular zaten masterclass.muhsinengin.com/hafta/ arşivinde).
     - /yenilikler/ sayfasında en yeni ACIK_SAYI duyuru açık görünür; daha eskiler "Daha eski duyurular" başlığı altında katlanır. Veri silinmez, yalnızca görünüm kısalır. */
  var HAFTALIK = /^haftanin-sorulari-\d{4}-H\d+$/;
  var ilkHafta = true;
  YENILIKLER = YENILIKLER.filter(function (y) {
    if (!HAFTALIK.test(y.id)) return true;
    if (ilkHafta) { ilkHafta = false; return true; }
    return false;
  });
  var ACIK_SAYI = 6;

  var ANAHTAR = 'me.yenilik.gorulen';
  var TAZE_GUN = 30;   // bu kadar günden eski duyurular "yeni" sayılmaz, not da çıkmaz
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  function gorulenler() { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || []; } catch (e) { return []; } }
  function gorulduYap(idler) {
    try { var g = gorulenler(); idler.forEach(function (i) { if (g.indexOf(i) < 0) g.push(i); }); localStorage.setItem(ANAHTAR, JSON.stringify(g)); } catch (e) { /* gizli sekme vb. */ }
  }
  function tarihYaz(t) { var p = t.split('-'); return (+p[2]) + ' ' + AYLAR[+p[1] - 1] + ' ' + p[0]; }
  function taze(y) { return (Date.now() - new Date(y.tarih + 'T00:00:00+03:00').getTime()) / 864e5 <= TAZE_GUN; }
  function yeniMi(y, g) { return taze(y) && g.indexOf(y.id) < 0; }
  function el(ad, sinif, metin) { var e = document.createElement(ad); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }

  function maddeYap(y, yeni) {
    var li = el('li', 'yn-madde');
    var ust = el('p', 'yn-ust');
    ust.appendChild(el('time', null, tarihYaz(y.tarih))).setAttribute('datetime', y.tarih);
    if (yeni) ust.appendChild(el('span', 'yn-yeni', 'yeni'));
    if (y.oneri) ust.appendChild(el('span', 'yn-oneri', 'Öğrenci önerisiyle'));
    li.appendChild(ust);
    var h = el('h3', 'yn-baslik');
    var a = el('a', null, y.baslik); a.href = y.adres; h.appendChild(a);
    li.appendChild(h);
    li.appendChild(el('p', 'yn-metin', y.metin));
    return li;
  }

  var STIL = '.yn-liste{list-style:none;margin:0;padding:0}' +
    '.yn-madde{padding:.9rem 0;border-top:1px solid var(--cetvel,#c9d2dc)}' +
    '.yn-ust{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .8rem;margin:0 0 .2rem;font:600 .74rem/1.4 var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--kursun,#5b6673)}' +
    '.yn-yeni{color:var(--kirmizi,#c0392b)}.yn-yeni::before{content:"● "}' +
    '.yn-oneri{color:var(--yesil,#2e7d4f)}.yn-oneri::before{content:"✎ "}' +
    '.yn-baslik{margin:0 0 .2rem;font:600 1.12rem/1.3 var(--serif,serif)}.yn-baslik a{color:inherit;text-decoration-thickness:1px;text-underline-offset:.2em}' +
    '.yn-metin{margin:0;max-width:64ch;color:var(--metin,#1d2733)}' +
    '.yn-eski{border-top:1px solid var(--cetvel,#c9d2dc)}' +
    '.yn-eski>summary{padding:.9rem 0;cursor:pointer;font:600 .8rem/1.4 var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--murekkep,#1f3a8a)}' +
    '.yn-canli{position:relative}' +
    '.yn-imlec{display:inline-block;width:3px;height:1.05em;margin-left:.3em;vertical-align:-.15em;background:var(--kirmizi,#c0392b);border-radius:1px;animation:ynImlec 1s steps(1,end) infinite}' +
    '@keyframes ynImlec{50%{opacity:0}}' +
    '.yn-canli .yn-sayi{animation:ynNabiz 1.6s ease-out infinite}' +
    '@keyframes ynNabiz{0%{box-shadow:0 0 0 0 rgba(200,50,59,.65)}70%{box-shadow:0 0 0 9px rgba(200,50,59,0)}100%{box-shadow:0 0 0 0 rgba(200,50,59,0)}}' +
    '@media (prefers-reduced-motion:reduce){.yn-imlec,.yn-canli .yn-sayi{animation:none}}' +
    '.yn-sayi{display:inline-block;min-width:1.2em;margin-left:.35em;padding:0 .3em;border-radius:1em;background:var(--kirmizi,#c0392b);color:#fff;font:700 .7rem/1.45 var(--mono,monospace);text-align:center;vertical-align:.15em}' +
    '.yn-not{position:fixed;z-index:9999;right:16px;bottom:16px;max-width:min(360px,calc(100vw - 32px));padding:.8rem 2.6rem .85rem 1rem;background:var(--kagit,#f5f7fa);color:var(--metin,#1d2733);border:2px solid var(--murekkep,#1f3a8a);border-radius:6px;font:15px/1.45 var(--yazi,system-ui,sans-serif);transform:translateY(12px);opacity:0;transition:transform .35s ease-out,opacity .35s ease-out}' +
    '.yn-not.acik{transform:none;opacity:1}' +
    '.yn-not b{display:block;margin-bottom:.15rem;font-family:var(--serif,serif);font-size:1.02rem}' +
    '.yn-not .yn-ust{margin-bottom:.25rem}' +
    '.yn-not a{color:var(--murekkep,#1f3a8a);font-weight:600}' +
    '.yn-kapat{position:absolute;top:2px;right:2px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.3rem;cursor:pointer}' +
    '@media (prefers-reduced-motion:reduce){.yn-not{transition:none}}' +
    /* telefon yan tutulunca (ör. simülatörde kollar varken) not ekranın üst ortasında küçük bir şerit olur */
    '@media (orientation:landscape) and (max-height:560px){.yn-not{left:50%;right:auto;top:calc(6px + env(safe-area-inset-top,0px));bottom:auto;max-width:min(420px,calc(100vw - 360px));padding:.4rem 2.4rem .45rem .75rem;font-size:12.5px;transform:translate(-50%,-10px)}.yn-not.acik{transform:translate(-50%,0)}.yn-not .yn-govde,.yn-not .yn-ust{display:none}.yn-not b{display:inline;font-size:.95rem;margin-right:.4em}.yn-kapat{width:36px;height:36px}}' +
    /* telefon dik tutulunca not alttaki düğmeleri (ör. simülatörde "Uçuşa başla") kapatmasın: üstte, iki satırlık kısa şerit */
    '@media (orientation:portrait) and (max-width:600px){.yn-not{left:12px;right:12px;bottom:auto;top:calc(8px + env(safe-area-inset-top,0px));max-width:none;padding:.5rem 2.6rem .55rem .8rem;font-size:13.5px;transform:translateY(-10px)}.yn-not.acik{transform:none}.yn-not .yn-govde{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.yn-not .yn-ust{margin-bottom:.1rem}}' +
    /* Yenilikler sekmesi: diğer sekmelerden ayrışan renk; yeni güncelleme varken yanıp söner */
    '.yn-sekme{background:linear-gradient(135deg,#d6303f,#f08a24)!important;color:#fff!important;font-weight:700!important;text-decoration:none!important;box-shadow:0 1px 4px rgba(214,48,63,.35)}' +
    '.yn-sekme:hover,.yn-sekme:focus-visible{filter:brightness(1.08);color:#fff!important}' +
    '.yn-sekme .yn-sayi{background:#fff;color:#c0392b}' +
    '.yn-sekme .yn-imlec{background:#fff}' +
    '.yn-sekme.yn-yanip{animation:ynSekme 1.1s ease-in-out infinite}' +
    '@keyframes ynSekme{0%,100%{box-shadow:0 0 0 0 rgba(240,138,36,.0);filter:none}50%{box-shadow:0 0 0 6px rgba(240,138,36,.45);filter:brightness(1.25)}}' +
    '.yn-nokta{position:absolute;top:4px;right:4px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:#d6303f;color:#fff;font:700 10px/16px var(--mono,monospace);text-align:center;box-shadow:0 0 0 2px var(--kagit,#fff)}' +
    '.yn-yanip .yn-nokta,.yn-nokta.yn-yanip{animation:ynImlec 1s steps(1,end) infinite}' +
    '@media (prefers-reduced-motion:reduce){.yn-sekme.yn-yanip,.yn-nokta.yn-yanip{animation:none}}';
  function stilEkle() { if (document.getElementById('ynStil')) return; var s = el('style'); s.id = 'ynStil'; s.textContent = STIL; document.head.appendChild(s); }

  var yol = location.pathname.replace(/index\.html$/, '');
  var g = gorulenler();

  /* Yanıp sönme kuralı: yeni bir güncelleme yayımlanınca ziyaretçi sitesine her GELİŞİNDE (oturum başına bir kez
     sayılır) sekme yanıp söner. Ya Yenilikler sayfasını açınca ya da YANIP_ZIYARET kez geldikten sonra yanıp sönme
     durur; sekme yine renkli kalır ve "yeni" sayısını gösterir. Böylece haber kaçmaz ama sürekli göz de yormaz.
     Sayaç her yeni güncellemede sıfırlanır. Her şey ziyaretçinin kendi tarayıcısında tutulur. */
  var YANIP_ZIYARET = 5, ZANAHTAR = 'me.yenilik.ziyaret';
  var enYeni = (YENILIKLER.filter(function (y) { return yeniMi(y, g); })[0] || {}).id;
  var ziyaret = (function () {
    var z; try { z = JSON.parse(localStorage.getItem(ZANAHTAR)) || {}; } catch (e) { z = {}; }
    if (!enYeni) return z;
    if (z.son !== enYeni) { z = { son: enYeni, n: 0 }; }
    var yeniOturum = true; try { yeniOturum = !sessionStorage.getItem(ZANAHTAR); sessionStorage.setItem(ZANAHTAR, '1'); } catch (e) { /* */ }
    if (yeniOturum) z.n = (z.n || 0) + 1;
    try { localStorage.setItem(ZANAHTAR, JSON.stringify(z)); } catch (e) { /* */ }
    return z;
  })();
  var yanip = !!enYeni && (ziyaret.n || 0) <= YANIP_ZIYARET;

  // 1) Yenilikler sayfası: hepsini listele, sonra hepsini "görüldü" say
  var tam = document.getElementById('yenilikListesi');
  if (tam) {
    stilEkle();
    var acik = YENILIKLER.slice(0, ACIK_SAYI), eski = YENILIKLER.slice(ACIK_SAYI);
    var ul = el('ul', 'yn-liste');
    acik.forEach(function (y) { ul.appendChild(maddeYap(y, yeniMi(y, g))); });
    tam.appendChild(ul);
    if (eski.length) {
      var d = el('details', 'yn-eski');
      d.appendChild(el('summary', null, 'Daha eski duyurular (' + eski.length + ')'));
      var ul2 = el('ul', 'yn-liste');
      eski.forEach(function (y) { ul2.appendChild(maddeYap(y, false)); });
      d.appendChild(ul2);
      tam.appendChild(d);
    }
    gorulduYap(YENILIKLER.map(function (y) { return y.id; }));
    return;
  }

  // 2) Ana sayfa: son üç duyuru + menüdeki "Yenilikler" bağlantısına yeni sayısı
  var kisa = document.getElementById('sonYenilikler');
  var yeniSayi = YENILIKLER.filter(function (y) { return yeniMi(y, g); }).length;
  if (kisa || document.querySelector('[data-yenilik-sayi]')) {
    stilEkle();
    if (kisa) { var u2 = el('ul', 'yn-liste'); var sonGun = YENILIKLER.filter(function (y) { return y.tarih === YENILIKLER[0].tarih; });   // en son günün hepsi, en az 3 duyuru
      (sonGun.length >= 3 ? sonGun : YENILIKLER.slice(0, 3)).forEach(function (y) { u2.appendChild(maddeYap(y, yeniMi(y, g))); }); kisa.appendChild(u2); }
    document.querySelectorAll('[data-yenilik-sayi]').forEach(function (a) {
      a.classList.add('yn-sekme');                        // her zaman ayrışan renk
      if (!yeniSayi) return;
      var s = el('span', 'yn-sayi', String(yeniSayi)); s.setAttribute('aria-label', yeniSayi + ' yeni'); a.appendChild(s);
      a.title = yeniSayi + ' yeni güncelleme var';
      if (yanip) {                                       // ilk ziyaretlerde yanıp söner, imleç atar
        var i = el('span', 'yn-imlec'); i.setAttribute('aria-hidden', 'true'); a.appendChild(i);
        a.classList.add('yn-canli', 'yn-yanip');
      }
    });
    // telefonda menü kapalıyken sekme görünmez: "Menü" düğmesine de sayı rozeti
    var mb = document.querySelector('.mc-menu');
    if (yeniSayi && mb && !mb.querySelector('.yn-nokta')) {
      if (getComputedStyle(mb).position === 'static') mb.style.position = 'relative';
      var n = el('span', 'yn-nokta' + (yanip ? ' yn-yanip' : ''), String(yeniSayi)); n.setAttribute('aria-label', yeniSayi + ' yeni güncelleme'); mb.appendChild(n);
    }
    // ana sayfadaki "Son yenilikler" başlığına da aynı imleç
    var bas = document.getElementById('yenilikBaslik');
    if (yeniSayi && yanip && bas && !bas.querySelector('.yn-imlec')) { var i2 = el('span', 'yn-imlec'); i2.setAttribute('aria-hidden', 'true'); bas.appendChild(i2); }
    return;
  }

  // 3) Diğer sayfalar: bu sayfayla ilgili görülmemiş en yeni duyuru için tek seferlik not
  var ilgili = YENILIKLER.filter(function (y) {
    return yeniMi(y, g) && (y.sayfalar || []).some(function (s) { return yol.indexOf(s) === 0; });
  })[0];
  if (!ilgili) return;
  stilEkle();
  var alcak = matchMedia('(orientation:landscape) and (max-height:560px), (orientation:portrait) and (max-width:600px)').matches;   // telefon: kısa not, kısa süre
  var not = el('aside', 'yn-not'); not.setAttribute('role', 'status'); not.setAttribute('aria-label', 'Yenilik');
  var ust = el('p', 'yn-ust'); ust.appendChild(el('span', 'yn-yeni', 'yeni'));
  if (ilgili.oneri) ust.appendChild(el('span', 'yn-oneri', 'Öğrenci önerisiyle'));
  not.appendChild(ust);
  not.appendChild(el('b', null, ilgili.baslik));
  not.appendChild(el('span', 'yn-govde', ilgili.metin + ' '));
  var tum = el('a', null, 'Bütün yenilikler →'); tum.href = '/yenilikler/'; not.appendChild(tum);
  var kapat = el('button', 'yn-kapat', '×'); kapat.type = 'button'; kapat.setAttribute('aria-label', 'Notu kapat');
  function kapa() { not.classList.remove('acik'); setTimeout(function () { not.remove(); }, 400); }
  kapat.addEventListener('click', kapa);
  not.appendChild(kapat);
  document.body.appendChild(not);
  requestAnimationFrame(function () { requestAnimationFrame(function () { not.classList.add('acik'); }); });
  gorulduYap([ilgili.id]);         // bir kez gösterilir; tekrar açılınca çıkmaz
  setTimeout(kapa, alcak ? 7000 : 15000);
})();
