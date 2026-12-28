/* =====================================================================
   İSTANBUL HARİTASI — simge yapılar
   Her yapı gerçek ölçüleriyle (metre) kurulur, sonra kendi ölçeğiyle küçültülür:
   camiler ve kuleler 1:4, saraylar 1:7–1:8 (çok uzun cepheler Boğaz kıyısına sığsın),
   köprüler haritanın kendi ölçeğinde (1:10, kuleler dikeyde 1,5 kat).
   Basit geometriler; aynı malzemeli parçalar tek ağda birleştirilir.
   ===================================================================== */
(function () {
  'use strict';
  const Y = {};
  const PI = Math.PI, rad = (d) => d * PI / 180;
  let I = null;

  /* ---------- yerler ---------- */
  // kara: enlem/boylam merkez; kiyi: en yakın kıyıya yaslanır, cephesi denize bakar (derin: kıyıdan içeri maket m)
  // yon: kıble (derece, kuzeyden saat yönünde) — caminin mihrap tarafı
  const YER = {
    ayasofya:     { lat: 41.0086, lon: 28.9800, olcek: 0.25, r: 16, yon: 112, bolge: 0.18 },   // bolge: ayrıntılı bölgedeki ölçek (tramvaya 16 m pay kalır)
    // Sultanahmet (22 Ara 2026): 2,64 kat büyük modelin dış avlu duvarı gerçek yerindeki Alman Çeşmesi'ni içine alıyor, Dikilitaş'ın
    // kaidesine değiyordu. 2,3 kata indi, merkez Hipodrom'dan 12 m uzağa (gerçek koordinatına 18 m): anıtlar meydanda, avlunun dışında.
    sultanahmet:  { lat: 41.00525, lon: 28.97693, olcek: 0.23, r: 26.4, yon: 152, bolge: 0.23 },   // r eskisi gibi: düzlük ve çevre aynı kalsın
    topkapi:      { lat: 41.0113, lon: 28.9832, olcek: 0.15, r: 34, yon: 35, bolge: 0.15, buyut: 1.1 },
    suleymaniye:  { lat: 41.01611, lon: 28.96389, olcek: 0.25, r: 22, yon: 148, bolge: 0.2 },   // içi gezilir: avlu kapısı açık, harim ibadete açık. Büyüyünce doğudaki yol harimin köşesine giriyordu: 35 m kuzeye alındı (gerçek: 41.0163)
    // Yeni Cami (22 Ara 2026, öğretmen: "neredeyse sahilde"): gerçek izi (avlu dahil) kıyıdan 90 m geride. 2,6 kat büyük model avlusuyla
    // kıyıya değiyordu. Ölçek 1,6 kata indi, merkez OSM izinin merkezinden 12 m içeride: kıyıya 45 m kalıyor.
    yenicami:     { lat: 41.01692, lon: 28.97205, olcek: 0.16, r: 10, yon: 148, bolge: 0.16 },   // içi gezilir: avlu kapısı açık, harim ibadete açık
    galata:       { lat: 41.0256, lon: 28.9742, olcek: 0.25, r: 6 },
    kizkulesi:    { lat: 41.0211, lon: 29.0041, olcek: 0.26, r: 0, su: true },
    dolmabahce:   { lat: 41.0390, lon: 29.0000, olcek: 0.12, r: 40, kiyi: 7, bolge: 0.12, buyut: 1.5 },
    ciragan:      { lat: 41.04427, lon: 29.01515, olcek: 0.15, r: 22, kiyi: 7, bolge: 0.15, buyut: 1.2 },
    ortakoy:      { lat: 41.04694, lon: 29.02694, olcek: 0.25, r: 10, kiyi: 4.4, bolge: 0.2 },   // içi gezilir; −z denize (kıble yönüne yakın)
    beylerbeyi:   { lat: 41.04272, lon: 29.04004, olcek: 0.22, r: 21, kiyi: 7, bolge: 0.22 },   // 17 Ara: bahçe setleri ve köşklerle büyüdü
    kuleli:       { lat: 41.05857, lon: 29.05424, olcek: 0.2, r: 15, kiyi: 6 },
    rumelihisari: { lat: 41.0848, lon: 29.0560, olcek: 0.2, r: 24, kiyi: 4.5 },
    anadoluhisari:{ lat: 41.08194, lon: 29.06694, olcek: 0.25, r: 9, kiyi: 5.5 },
    haydarpasa:   { lat: 40.9962, lon: 29.0187, olcek: 0.25, r: 16, kiyi: 9.5 },
    // 2. aşama
    // Hipodrom (22 Ara 2026): anıtlar 3 kat aralıklı ve kuzey-güney diziliydi; ortadaki Sultanahmet modelinin içine düşüyordu. Şimdi
    // her biri gerçek yerinde (Dikilitaş: Vikipedi; Yılanlı Sütun, Örme Dikilitaş: vici.org; Alman Çeşmesi: tarihî işaret levhası),
    // meydanın gerçek ekseninde (kuzeydoğu 40°). Merkez Yılanlı Sütun.
    hipodrom:     { lat: 41.005646, lon: 28.975119, olcek: 0.2, r: 9, yon: 40 },
    // Kapalıçarşı (22 Ara 2026, öğretmen: "Nuruosmaniye kapalı çarşının içine gömülmüş"): model 360 × 300 m'ydi; OSM'deki çarşı
    // alanı yaklaşık 295 × 275 m. Merkez OSM alanının ortasına, ölçek 0,118'e indi (≈ 283 × 236 m): Beyazıt Camii ve Nuruosmaniye
    // gerçek yerlerinde, çarşının dışında kalır.
    kapalicarsi:  { lat: 41.01093, lon: 28.96811, olcek: 0.118, r: 16, yon: 0 },
    beyazit:      { lat: 41.0128, lon: 28.9649, olcek: 0.25, r: 10, yon: 0 },
    fatih:        { lat: 41.0195, lon: 28.9497, olcek: 0.25, r: 16, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir: avlu kapısı açık, harim ibadete açık
    yavuzselim:   { lat: 41.02656, lon: 28.95133, olcek: 0.25, r: 12, yon: 150, bolge: 0.22, buyut: 1.2 },   // içi gezilir: avlu kapısı açık, harim ibadete açık
    sehzade:      { lat: 41.0140, lon: 28.95722, olcek: 0.25, r: 14, yon: 150, bolge: 0.2, buyut: 1.05 },   // içi gezilir (15 Ara 2026: "camilerde sayıyı arttır"). Büyüyünce avlusu Şehzadebaşı yollarına taşıyordu: 80 m güneye alındı (gerçek: 41.0147)
    beyazitcami:  { lat: 41.01028, lon: 28.96528, olcek: 0.25, r: 16, yon: 150, bolge: 0.2, buyut: 1.05 },   // içi gezilir; Beyazıt Kulesi ayrı yapı (beyazit). Büyüyünce avlusu kulenin kapısına uzanıyordu, önünde meydan kalsın diye güneydoğuya alındı (gerçek: 41.01056, 28.96417); doğu kanadı T1 tramvayına değmesin diye tramvaydan 5 m pay bırakıldı
    // Nuruosmaniye (22 Ara 2026, öğretmen: "kapalı çarşının içine gömülmüş"): çarşı modeli küçülünce gerçek yerinde serbest kaldı, ama
    // 2,4 kat büyük caminin avlu duvarı hâlâ çarşının çatısına biniyordu. Ölçek 1,8 kata indi, merkez 5 m doğuya: çarşıya değmiyor.
    nuruosmaniye: { lat: 41.01023, lon: 28.9706, olcek: 0.18, r: 11, yon: 150, bolge: 0.18 },
    laleli:       { lat: 41.01, lon: 28.95667, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },
    mihrimah:     { lat: 41.02667, lon: 29.01611, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // Üsküdar İskele Camii; içi gezilir
    semsipasa:    { lat: 41.02564, lon: 29.01153, olcek: 0.25, r: 8, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir. Gerçek: 41.02583, 29.01139; avlu denize taşmasın diye 12 m kıbleye kaydırıldı
    yenivalide:   { lat: 41.024787, lon: 29.015107, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // Üsküdar Yeni Valide (1710); içi gezilir
    atikvalide:   { lat: 41.018797, lon: 29.023862, olcek: 0.25, r: 14, yon: 150, bolge: 0.2, buyut: 1.2 },   // Atik Valide (Sinan, 1571–1586); içi gezilir
    cinili:       { lat: 41.019861, lon: 29.029194, olcek: 0.25, r: 8, yon: 150, bolge: 0.2, buyut: 1.2 },   // Çinili Camii (Kösem Sultan, 1640); içi gezilir
    nusretiye:    { lat: 41.02733, lon: 28.98316, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.1 },   // içi gezilir (Krikor Balyan, 1826). Gerçek: 41.02733, 28.98316; tramvay ön bahçenin önünden geçsin diye 20 m kıbleye kaydırıldı
    kilicalipasa: { lat: 41.02637, lon: 28.98093, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir (Tophane, Sinan 1580; Ayasofya'nın küçük kardeşi)
    // Aya İrini (Hagia Eirene, 548): içi gezilir kilise. Gerçek yeri 41.00972, 28.98111; maketteki Topkapı 1. avlusu gerçeğinden dar
    // olduğu için avlunun içinde, orta yoldan ve dış surdan uzak kalacak yere (≈90 m kuzeye) kaydırıldı. Ölçek sarayla aynı boyda kalsın
    // diye camilerden küçük (0,13): dron kapılardan ve kemerlerden geçer. Kullanıcı (16 Ara 2026): "O da ziyarete açık olsun."
    ayairini:     { lat: 41.00972, lon: 28.98111, olcek: 0.13, r: 4, yon: 90 },
    kucukayasofya: { lat: 41.00268, lon: 28.97219, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir (536'da kilise, 1500'de cami)
    mihrimahedirnekapi: { lat: 41.0293, lon: 28.93573, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir (Sinan, 1560'lar; altıncı tepe)
    rustempasa:   { lat: 41.0177, lon: 28.9686, olcek: 0.25, r: 12, yon: 150, bolge: 0.2, buyut: 1.2 },   // içi gezilir (Sinan, 1563; çinileriyle ünlü)
    selimiye:     { lat: 41.00806, lon: 29.01583, olcek: 0.12, r: 18, yon: 0, bolge: 0.12, buyut: 1.3333 },
    kucuksu:      { lat: 41.07837, lon: 29.06494, olcek: 0.3, r: 7, kiyi: 3.5 },
    hidiv:        { lat: 41.10512, lon: 29.07385, olcek: 0.25, r: 9, yon: 270 },
    yoros:        { lat: 41.17865, lon: 29.09483, olcek: 0.2, r: 18, yon: 20 },
    rumelifeneri: { lat: 41.23425, lon: 29.11208, olcek: 0.3, r: 6, kiyi: 4 },
    anadolufeneri:{ lat: 41.21747, lon: 29.15214, olcek: 0.3, r: 6, kiyi: 4 },
    camlica:      { lat: 41.03414, lon: 29.07052, olcek: 0.2, r: 20, yon: 151 },   // Büyük Çamlıca Camii (OSM minare konumlarından)
    camlicakule:  { lat: 41.01638, lon: 29.06554, olcek: 0.2, r: 9 },             // Çamlıca Kulesi (OSM; zemin kotu 218 m)
  };
  // 21 Ara 2026 (öğretmen: "tarihi yerlerin navigasyon konumu ile Google Earth'teki konumu ile bizimkinin birebir örtüşmesini sağla"):
  // simge yapıların gerçek koordinatları (yapının kendisi; kaynak belirtildi). Konum denetimi maketteki yeri bununla karşılaştırır, sapmayı metre olarak yazar.
  // Kaynağı yazılmayanlar İngilizce Vikipedi bilgi kutusundan. yerel: gerçek noktanın modeldeki yeri (Hipodrom: Dikilitaş, merkezden yerel 18,3 birim ileride).
  Y.GERCEK = {
    ayasofya: { lat: 41.00833, lon: 28.98, kaynak: 'Vikipedi' },
    sultanahmet: { lat: 41.00539, lon: 28.97682, kaynak: 'Vikipedi ve Kültür Envanteri' },
    topkapi: { lat: 41.01157, lon: 28.98327, kaynak: 'LatLong' },
    suleymaniye: { lat: 41.01611, lon: 28.96389, kaynak: 'Vikipedi' },
    yenicami: { lat: 41.01703, lon: 28.97206, kaynak: 'OpenStreetMap bina izi (Vikipedi 41.01701, 28.97147)' },
    galata: { lat: 41.02566, lon: 28.97416, kaynak: 'Vikipedi' },
    kizkulesi: { lat: 41.02117, lon: 29.00425, kaynak: 'Vikipedi' },
    dolmabahce: { lat: 41.03905, lon: 29.0005, kaynak: 'Kültür Envanteri' },
    ciragan: { lat: 41.04427, lon: 29.01515, kaynak: 'Tripomatic' },
    ortakoy: { lat: 41.04694, lon: 29.02694, kaynak: 'Vikipedi ve LatLong' },
    beylerbeyi: { lat: 41.04272, lon: 29.04004, kaynak: 'Tripomatic ve Vikipedi' },
    kuleli: { lat: 41.05857, lon: 29.05424, kaynak: 'Kültür Envanteri' },
    rumelihisari: { lat: 41.08472, lon: 29.05611, kaynak: 'Vikipedi' },
    anadoluhisari: { lat: 41.08194, lon: 29.06694, kaynak: 'Vikipedi' },
    haydarpasa: { lat: 40.9962, lon: 29.0187, kaynak: 'Vikipedi' },
    kapalicarsi: { lat: 41.01093, lon: 28.96811, kaynak: 'OpenStreetMap çarşı alanı (Vikipedi 41.01058, 28.96793)' },
    fatih: { lat: 41.01972, lon: 28.94972, kaynak: 'Vikipedi' },
    yavuzselim: { lat: 41.02656, lon: 28.95133, kaynak: 'Vikipedi' },
    sehzade: { lat: 41.01381, lon: 28.95717, kaynak: 'Vikipedi' },
    beyazitcami: { lat: 41.01028, lon: 28.96528, kaynak: 'Vikipedi' },
    nuruosmaniye: { lat: 41.01023, lon: 28.97054, kaynak: 'Vikipedi' },
    laleli: { lat: 41.01, lon: 28.95667, kaynak: 'Vikipedi' },
    mihrimah: { lat: 41.02667, lon: 29.01611, kaynak: 'Vikipedi' },
    semsipasa: { lat: 41.02583, lon: 29.01139, kaynak: 'Vikipedi' },
    yenivalide: { lat: 41.02479, lon: 29.01511, kaynak: 'Vikipedi' },
    atikvalide: { lat: 41.0188, lon: 29.02386, kaynak: 'Vikipedi' },
    cinili: { lat: 41.01986, lon: 29.02919, kaynak: 'Vikipedi' },
    nusretiye: { lat: 41.02733, lon: 28.98316, kaynak: 'Vikipedi' },
    kilicalipasa: { lat: 41.02637, lon: 28.98093, kaynak: 'Vikipedi' },
    ayairini: { lat: 41.00972, lon: 28.98111, kaynak: 'Vikipedi' },
    kucukayasofya: { lat: 41.00278, lon: 28.97194, kaynak: 'Vikipedi' },
    mihrimahedirnekapi: { lat: 41.0293, lon: 28.93573, kaynak: 'Kültür Envanteri' },
    rustempasa: { lat: 41.0175, lon: 28.96861, kaynak: 'Vikipedi' },
    selimiye: { lat: 41.00806, lon: 29.01583, kaynak: 'Vikipedi' },
    kucuksu: { lat: 41.07837, lon: 29.06494, kaynak: 'Kültür Envanteri' },
    hidiv: { lat: 41.10512, lon: 29.07385, kaynak: 'Kültür Envanteri' },
    yoros: { lat: 41.17865, lon: 29.09483, kaynak: 'Kültür Envanteri ve Structurae' },
    rumelifeneri: { lat: 41.23425, lon: 29.11208, kaynak: 'Vikipedi' },
    anadolufeneri: { lat: 41.21747, lon: 29.15214, kaynak: 'Vikipedi' },
    camlica: { lat: 41.03429, lon: 29.07086, kaynak: 'LatLong' },
    camlicakule: { lat: 41.0164, lon: 29.0653, kaynak: 'Trek Zone' },
    beyazit: { lat: 41.0128, lon: 28.9649, kaynak: 'Vikipedi' },
    hipodrom: { lat: 41.0059, lon: 28.975397, kaynak: 'Vikipedi (Dikilitaş)', yerel: [0, -18.3] },
  };
  // köprüler: kule konumları (enlem, boylam) ve ölçüler (gerçek m)
  const KOPRU = {
    // 21 Ara 2026 (öğretmen: "Yavuz Sultan Selim Köprüsü yarım kalmış, yanında arabalar havadaymış gibi gidiyor; Beylerbeyi Sarayı köprünün
    // sağ ayağının altında olmalı"): kule konumları elle girilmişti, köprüler gerçek yerinden kaymış ve dönmüştü (YSS 700 m kuzeyde, ters açıda).
    // Şimdi her köprü, otoyolların OpenStreetMap güzergâhındaki tabla boşluğuna oturur: kuleler gerçek açıklık oranında
    // (15 Temmuz: 231 + 1074 + 255 m; FSM: 1090 m; YSS: 1408 m ana açıklık, ortada). Arabalar artık tablanın üstünden geçer.
    kopru1: { a: [41.04932, 29.03030], b: [41.04175, 29.03819], kule: 165, tabla: 64, gen: 33, yan: 240, tip: 'asma' },
    // FSM (kullanıcı, 17 Ara 2026: "çok minyatür gibi duruyor"): gerçek oranla 15 Temmuz'un üçte ikisi kalıyor, iki yanındaki
    // 1,5 kat abartılı tepelerin ve 2 kat binaların arasında oyuncak gibi görünüyordu. Kule ve tabla kendi katsayısıyla
    // büyütüldü (kule 36 birim: 15 Temmuz'dan yine kısa, gerçekteki sıra korunur); tabla 39 m genişliğiyle en geniş köprü.
    kopru2: { a: [41.09093, 29.05469], b: [41.09153, 29.06767], kule: 110, tabla: 64, gen: 39, yan: 210, tip: 'asma', dikey: 3.3, tablaDikey: 2.4, genK: 2.5, kalin: 1.35 },
    kopru3: { a: [41.20624, 29.10448], b: [41.19970, 29.11887], kule: 322, tabla: 70, gen: 59, yan: 378, tip: 'karma' },
  };

  // Topkapı'nın avluları (yerel metre: x0, z0, x1, z1): bina dikilmeyecek alanlar ve sarayın düz zemini
  const TOPKAPI_ALAN = [[-80, 165, 80, 15], [-70, 20, 76, -130], [-134, -6, -60, -232], [-56, -125, 86, -234], [-64, -228, 4, -296], [4, -228, 38, -276]];
  /* Kıyı payı (28 Ara 2026, öğretmen: "Sarayburnu'ndaki sahil şeridi uçurum gibi olmuş ... orası neredeyse denize yakın bir seviyede
     olması gerekiyor"): yapıların düzlüğü daire biçiminde; Topkapı'nınki (yarıçapı 370 m) 33 m yükseklikle kıyıya kadar uzanıyor, Kennedy
     Caddesi deniz kenarında uçurumun tepesinden geçiyordu. Şimdi düzlük kıyıya yaklaştıkça söner: ilk 46 m (rıhtım ve sahil yolu) doğal
     kıyı seviyesinde kalır, yamaç 200 m içeride sarayın düzüne ulaşır (gerçek arazide de tepeye bu kadarda çıkılır). Sultanahmet, Küçük
     Ayasofya ve Rüstem Paşa'nın düzlükleri de sahil yolunu 5-16 m kaldırıyordu; onlarda yalnız yapının dışındaki şerit iner.
     Avluların içi eskisi gibi düzdür. Sarayın denize en yakın (kuzeydoğu) köşesinde yamaca yer yok: orada zemin surun içinden iner,
     aradaki farkı surların temeli (temelle) istinat duvarı gibi tutar, üstünü topkapi() içindeki taş teras örter. */
  const KIYI_PAY = { topkapi: [4.6, 20], sultanahmet: [12.5, 22], kucukayasofya: [4.6, 6.6], rustempasa: [4.6, 7] };   // kıyıdan uzaklık (birim = 10 m): [sahil biter, düzlük başlar]
  const yum = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const TOPKAPI_DUZ = [[-80, 165, 80, 15], [-70, 20, 76, -120], [-134, -6, -60, -232], [-56, -118, 62, -214], [-64, -228, 4, -278], [0, -210, 20, -258]];   // zemini düz kalan yer (kuzeydoğuda surdan içeride)
  function kiyiPayi(id, y) {
    if (!KIYI_PAY[id]) return undefined;
    const [alt, ust] = KIYI_PAY[id], sahil = (d) => yum((d - alt) / (ust - alt));
    if (id !== 'topkapi') return (x, z, d) => sahil(d);
    const c = Math.cos(y.aci), sn = Math.sin(y.aci);
    const uzak = (A, lx, lz) => { let u = 1e9; for (const [x0, z0, x1, z1] of A) u = Math.min(u, Math.hypot(Math.max(x0 - lx, 0, lx - x1), Math.max(z1 - lz, 0, lz - z0))); return u * y.olcek; };
    return (x, z, d) => {
      const k = sahil(d); if (k >= 1) return 1;
      const dx = (x - y.x) / y.olcek, dz = (z - y.z) / y.olcek, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      const duz = 1 - yum(uzak(TOPKAPI_DUZ, lx, lz) / 1.6);
      const etek = 0.4 * (1 - yum(uzak(TOPKAPI_ALAN, lx, lz) / 4)) * yum((d - alt) / 3);   // surun dibinde yumuşak toprak eteği
      return Math.max(k, duz, etek);
    };
  }

  // nokta Topkapı'nın avlu dikdörtgenlerinden birinde mi (sahil yolunun asfaltı, surun dışındaki gerçek binalara göre daralırken sorulur)
  Y.topkapiAvlusunda = function (x, z) {
    const y = YER.topkapi; if (!y || y.x == null) return false;
    const c = Math.cos(y.aci), sn = Math.sin(y.aci), dx = (x - y.x) / y.olcek, dz = (z - y.z) / y.olcek, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    return TOPKAPI_ALAN.some(([x0, z0, x1, z1]) => lx > x0 && lx < x1 && lz < z0 && lz > z1);
  };

  Y.yerAyir = function (I_) {
    I = I_;
    // zaman yolculuğu: o yıl henüz yapılmamış simge yapılar kurulmaz (istanbul-donem.js); yerleri boş kalır, x tanımsız
    if (I.DONEM) { for (const id of Object.keys(YER)) if (!I.varMi(id)) delete YER[id]; for (const id of Object.keys(KOPRU)) if (!I.varMi(id)) delete KOPRU[id]; }
    for (const [id, y] of Object.entries(YER)) {
      // buyut: cami ve sarayları bütün olarak büyütür (yükseklik, ayak izi, iç mekân birlikte; dikey germe kubbeyi yumurtaya çevirirdi).
      // Kullanıcı (15 Ara 2026): "uzun binaları, camileri ve sarayları daha yüksek" yap. Payları /tmp/ttest/acik2.cjs ölçtü: Ayasofya
      // (tramvay) ve Süleymaniye (arka bahçesinden geçen yol) aynı kaldı; Şehzade, Beyazıt ve Nusretiye yol ve tramvay yüzünden az büyüdü.
      if (y.buyut) { const f = y.buyut; y.olcek *= f; if (y.bolge) y.bolge *= f; y.r *= f; if (y.kiyi != null) y.kiyi *= f; y.buyut = 0; }
      let [x, z] = I.P(y.lat, y.lon), aci = y.yon != null ? -rad(y.yon) : 0;
      // ayrıntılı bölgede gerçek ölçekli binaların arasında: simge yapı 1:4 yerine ≈1:6,7 (şehirden 1,5 kat büyük)
      // Kullanıcı isteği (14 Ara 2026): "camileri boyut olarak daha büyük ve gerçekçi yap oyuncak gibi durmasınlar". Ayasofya ve
      // Sultanahmet bu sınırı aşar (bolge): içleri gezilir, dron kapılardan rahat geçer.
      const tavan = y.bolge || 0.15;
      if (I.bolgede && I.bolgede(x, z) && y.olcek > tavan) { const k = tavan / y.olcek; y.olcek = tavan; y.r *= k; if (y.kiyi != null) y.kiyi *= k; }
      if (y.kiyi != null) {
        // kıyı yapısı: cephesi denize döner. Eskiden merkez en yakın kıyı noktasına göre yeniden konuyordu; kıyı çizgisi yaklaşık
        // olduğundan saray ve hisarlar gerçek yerlerinden 60-130 m kayıyordu (21 Ara: Beylerbeyi). Şimdi gerçek konum korunur;
        // yalnızca denize fazla yakın düşerse kıyıya dik doğrultuda içeri itilir, kıyı boyunca yeri değişmez.
        const k = I.kiyiNokta(x, z), ic = (k.x - x) * k.nx + (k.z - z) * k.nz, enaz = y.kiyi * 0.85;
        if (ic < enaz) { x -= k.nx * (enaz - ic); z -= k.nz * (enaz - ic); }
        aci = Math.atan2(-k.nx, -k.nz);   // yerel −z denize bakar
        y.taban = 0.4;
      } else if (y.su) y.taban = 0;
      else y.taban = I.dogalYuk(x, z);
      y.x = x; y.z = z; y.aci = aci;
      I.YER[id] = { x, z, yuk: 15 };
    }
    // Düz yerleri iç içe geçen kara yapıları (Ayasofya ile Topkapı gibi) ortak bir taban yüksekliğine oturur. Eskiden her biri
    // kendi doğal yüksekliğini alıyordu; iki düzlük çakışınca biri ötekinin altında kalıyor, Ayasofya'nın zemini tabanından
    // 1 m aşağı düşüyordu: dron kapıdan girerken caminin döşemesinin altına giriyordu. Ortak taban: büyük yapı daha ağır basar.
    const kara = Object.values(YER).filter((y) => !y.su && y.kiyi == null && y.x != null), ana = kara.map((_, i) => i);
    const kok = (i) => (ana[i] === i ? i : (ana[i] = kok(ana[i])));
    for (let i = 0; i < kara.length; i++) for (let j = i + 1; j < kara.length; j++) {
      const a = kara[i], b = kara[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) < Math.max(a.r, 10) + Math.max(b.r, 10)) ana[kok(i)] = kok(j);
    }
    const top = new Map();
    kara.forEach((y, i) => { const k = kok(i), r2 = Math.max(y.r, 10) ** 2, t = top.get(k) || [0, 0]; t[0] += r2 * y.taban; t[1] += r2; top.set(k, t); });
    kara.forEach((y, i) => { const t = top.get(kok(i)); y.taban = t[0] / t[1]; });
    for (const [id, y] of Object.entries(YER)) {
      if (y.su || y.x == null) continue;
      const r = Math.max(y.r, 10); I.duzle(y.x, y.z, r, r * 1.6 + 8, y.taban, kiyiPayi(id, y)); y.bosQ = I.bosBirak(y.x, y.z, y.r * 1.25 + 3); (I.YAPI_DAIRE = I.YAPI_DAIRE || []).push([y.x, y.z, y.r * 1.25 + 3, id]);
    }
    // Tüneller (17 Ara 2026, öğretmen: "Tüneli de yap"): Beylerbeyi'de sahil yolu (Abdullahağa Caddesi) sarayın bahçesinin
    // altından tünelle geçer. Saray alanı yolu kesmesin: bu dairenin içinde saray alanına giren yol yerin altına iner.
    I.TUNELLER = I.TUNELLER || [];
    if (YER.beylerbeyi && YER.beylerbeyi.x != null) I.TUNELLER.push({ ad: 'Beylerbeyi tüneli', x: YER.beylerbeyi.x, z: YER.beylerbeyi.z, r: YER.beylerbeyi.r * 3 });
    I.tunelde = (x, z) => I.TUNELLER.some((t) => Math.hypot(x - t.x, z - t.z) < t.r);
    for (const [id, k] of Object.entries(KOPRU)) {
      const A = I.P(...k.a), B = I.P(...k.b);
      I.YER[id] = { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, yuk: k.kule / I.OLCEK * (k.dikey || KOPRU_DIKEY) };
      // köprü ayakları ve ankrajlar: bina dikilmesin
      const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yan = k.yan / I.OLCEK + 120;
      for (let t = -yan; t <= L + yan; t += 8) I.bosBirak(A[0] + ux * t, A[1] + uz * t, 9);
    }
    I.YER.bogaz = { x: 0, z: -30, yuk: 5 };
    { const A = I.P(41.0158, 28.9528), B = I.P(41.0163, 28.9602); for (let t = 0; t <= 1; t += 0.05) I.bosBirak(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, 5); I.YER.bozdogan = { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, yuk: 10 }; }
    { const h = I.P(41.0355, 28.9560); I.YER.halic = { x: h[0], z: h[1], yuk: 5 }; const v = I.P(41.0182, 28.9748); I.YER.vapurlar = { x: v[0], z: v[1], yuk: 5 }; }
  };

  /* ---------- malzemeler ve dokular ---------- */
  let M = null;
  function tuval(w, h, ciz) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ciz(x, w, h);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.wrapS = d.wrapT = THREE.RepeatWrapping; return d;
  }
  // kemerli pencere sırası (cami duvarı, saray cephesi)
  function kemerDoku(zemin, cam, sutun) {
    return tuval(128, 128, (x) => {
      x.fillStyle = zemin; x.fillRect(0, 0, 128, 128);
      x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, 60, 128, 4);
      for (let i = 0; i < 2; i++) {
        const cx = 32 + i * 64;
        x.fillStyle = cam; x.beginPath(); x.moveTo(cx - 12, 54); x.lineTo(cx - 12, 30); x.arc(cx, 30, 12, PI, 0); x.lineTo(cx + 12, 54); x.fill();
        x.beginPath(); x.moveTo(cx - 12, 112); x.lineTo(cx - 12, 88); x.arc(cx, 88, 12, PI, 0); x.lineTo(cx + 12, 112); x.fill();
        if (sutun) { x.fillStyle = sutun; x.fillRect(i * 64, 0, 5, 128); }
      }
    });
  }
  /* ---------- gerçekçi dokular (8 Ara 2026, kullanıcı: "maket camiye değil, taştan duvardan birebir bir cami görmek istiyor göz") ----------
     Hepsi kodla çizilir (indirme yok, lisans yok). Bir dokunun bir karesi gerçekte 16 m cephe (kutu UV ölçeği).
     Kesme taş: 0,5 m'lik taş sıraları, her blok biraz farklı ton, ince derz; kurşun: kubbe dilimleri ve levha ekleri. */
  const tohumR = (() => { let t = 90210; return () => (t = (t * 16807) % 2147483647) / 2147483647; })();
  function hsl(h, s, l) { return `hsl(${h},${s}%,${l}%)`; }
  function tasCiz(x, w, h, o = {}) {   // kesme taş örgüsü (blok tonları, derz, aşınma lekeleri)
    const sira = o.sira || 32, H = h / sira, [th, ts, tl] = o.ton || [40, 22, 80];
    x.fillStyle = hsl(th, ts, tl - 12); x.fillRect(0, 0, w, h);   // derz
    for (let r = 0; r < sira; r++) {
      let X = -tohumR() * 60;
      while (X < w) {
        const bw = (o.blok || 70) * (0.6 + tohumR() * 0.8), l = tl + (tohumR() - 0.5) * (o.oyna || 7);
        x.fillStyle = hsl(th + (tohumR() - 0.5) * 6, ts + (tohumR() - 0.5) * 6, l); x.fillRect(X + 1, r * H + 1, bw - 2, H - 2);
        x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(X + 1, r * H + 1, bw - 2, 1.5);   // üst kenar ışığı
        x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(X + 1, r * H + H - 2.5, bw - 2, 1.5);    // alt kenar gölgesi
        X += bw;
      }
    }
    for (let i = 0; i < (o.leke || 2200); i++) { x.fillStyle = `rgba(${tohumR() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + tohumR() * 0.05})`; x.fillRect(tohumR() * w, tohumR() * h, 1 + tohumR() * 3, 1 + tohumR() * 3); }
    if (o.akinti) for (let i = 0; i < 26; i++) { const g = x.createLinearGradient(0, 0, 0, h); const sx = tohumR() * w, sw = 4 + tohumR() * 14; g.addColorStop(0, 'rgba(60,55,45,0.10)'); g.addColorStop(1, 'rgba(60,55,45,0)'); x.fillStyle = g; x.fillRect(sx, 0, sw, h * (0.3 + tohumR() * 0.6)); }
  }
  function kemerPencere(x, cx, y0, y1, gen, o = {}) {   // taş çerçeveli, demir şebekeli kemerli pencere
    const r = gen / 2, ust = y0 + r;
    x.fillStyle = o.cerceve || 'rgba(255,250,240,0.55)';   // açık renk taş söve ve kemer taşları
    x.beginPath(); x.moveTo(cx - r - 6, y1 + 4); x.lineTo(cx - r - 6, ust); x.arc(cx, ust, r + 6, PI, 0); x.lineTo(cx + r + 6, y1 + 4); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 1; for (let k = 0; k <= 8; k++) { const a = PI + k / 8 * PI; x.beginPath(); x.moveTo(cx + Math.cos(a) * r, ust + Math.sin(a) * r); x.lineTo(cx + Math.cos(a) * (r + 6), ust + Math.sin(a) * (r + 6)); x.stroke(); }
    const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, o.cam0 || '#2a3a4c'); g.addColorStop(1, o.cam1 || '#141c26');
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - r, y1); x.lineTo(cx - r, ust); x.arc(cx, ust, r, PI, 0); x.lineTo(cx + r, y1); x.fill();
    x.strokeStyle = 'rgba(140,150,150,0.55)'; x.lineWidth = 1;   // şebeke
    for (let k = 1; k < 3; k++) { x.beginPath(); x.moveTo(cx - r + gen * k / 3, ust - r * 0.2); x.lineTo(cx - r + gen * k / 3, y1); x.stroke(); }
    for (let yy = ust; yy < y1; yy += gen / 2.5) { x.beginPath(); x.moveTo(cx - r, yy); x.lineTo(cx + r, yy); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(cx - r - 6, y1, gen + 12, 4);   // denizlik gölgesi
  }
  function camiCepheDoku(o = {}) {   // kesme taş, üç pencere ekseni: altta alınlıklı dikdörtgen, üstte ikiz kemerli, en üstte göz pencere
    return tuval(512, 512, (x, w, h) => {
      tasCiz(x, w, h, Object.assign({ akinti: true }, o));
      for (let i = 0; i < 3; i++) {
        const cx = 85 + i * 171;
        x.fillStyle = 'rgba(255,250,240,0.5)'; x.fillRect(cx - 30, 318, 60, 140);
        const g = x.createLinearGradient(0, 330, 0, 450); g.addColorStop(0, '#24323f'); g.addColorStop(1, '#121a22'); x.fillStyle = g; x.fillRect(cx - 23, 346, 46, 104);
        x.strokeStyle = 'rgba(150,150,145,0.6)'; x.lineWidth = 1; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(cx - 23 + k * 11.5, 346); x.lineTo(cx - 23 + k * 11.5, 450); x.stroke(); } for (let yy = 358; yy < 450; yy += 14) { x.beginPath(); x.moveTo(cx - 23, yy); x.lineTo(cx + 23, yy); x.stroke(); }
        x.fillStyle = 'rgba(150,50,40,0.35)'; x.beginPath(); x.arc(cx, 334, 20, PI, 0); x.fill();   // alınlık
        kemerPencere(x, cx - 20, 150, 262, 30, o); kemerPencere(x, cx + 20, 150, 262, 30, o);   // ikiz kemerli pencere
        x.fillStyle = 'rgba(255,250,240,0.5)'; x.beginPath(); x.arc(cx, 96, 22, 0, 7); x.fill(); x.fillStyle = '#1c2630'; x.beginPath(); x.arc(cx, 96, 15, 0, 7); x.fill();   // göz pencere
      }
      x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 292, w, 6); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, 286, w, 6);   // kat silmesi
    });
  }
  function kasnakDoku(o = {}) {   // bir karede bir kemerli pencere + yanlarında payanda
    return tuval(128, 256, (x, w, h) => {
      tasCiz(x, w, h, Object.assign({ sira: 16, blok: 50, leke: 400 }, o));
      kemerPencere(x, w / 2, 40, 210, 52, o);
      x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, 0, 8, h); x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(8, 0, 4, h);   // payanda
    });
  }
  function kursunDoku() {   // kurşun levhalar: dilim (rib) çizgisi + yatay ek + oksit lekeleri; bir kare = bir dilim
    return tuval(128, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#7d878c'); g.addColorStop(0.5, '#8f999d'); g.addColorStop(1, '#79838a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${tohumR() < 0.6 ? '230,235,232' : '40,45,48'},${0.04 + tohumR() * 0.06})`; x.fillRect(tohumR() * w, tohumR() * h, 2 + tohumR() * 6, 1 + tohumR() * 3); }
      for (let yy = 0; yy < h; yy += 64) { x.fillStyle = 'rgba(30,35,40,0.35)'; x.fillRect(0, yy, w, 2); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, yy + 2, w, 2); }
      x.fillStyle = 'rgba(25,30,35,0.55)'; x.fillRect(0, 0, 5, h); x.fillStyle = 'rgba(235,240,240,0.35)'; x.fillRect(5, 0, 4, h);   // dilim çıtası
      const a = x.createLinearGradient(0, 0, 0, h); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(1, 'rgba(40,60,55,0.10)'); x.fillStyle = a; x.fillRect(0, 0, w, h);   // etekte patina
    });
  }
  function sivaDoku(renk, pencere) {   // Ayasofya: aşınmış sıva, yatay tuğla izleri, isteğe bağlı pencere dizisi
    return tuval(512, 512, (x, w, h) => {
      x.fillStyle = renk; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${tohumR() < 0.5 ? '120,60,40' : '255,235,215'},${0.03 + tohumR() * 0.06})`; const r = 2 + tohumR() * 14; x.beginPath(); x.arc(tohumR() * w, tohumR() * h, r, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(150,80,60,0.12)'; x.lineWidth = 2; for (let yy = 8; yy < h; yy += 22) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
      for (let i = 0; i < 18; i++) { const g = x.createLinearGradient(0, 0, 0, h); const sx = tohumR() * w; g.addColorStop(0, 'rgba(80,50,40,0.12)'); g.addColorStop(1, 'rgba(80,50,40,0)'); x.fillStyle = g; x.fillRect(sx, 0, 6 + tohumR() * 20, h * (0.2 + tohumR() * 0.5)); }
      if (pencere) for (let i = 0; i < 4; i++) { const cx = 64 + i * 128; kemerPencere(x, cx, 110, 230, 44, { cerceve: 'rgba(255,240,225,0.35)' }); kemerPencere(x, cx - 30, 330, 430, 30, { cerceve: 'rgba(255,240,225,0.35)' }); kemerPencere(x, cx + 30, 330, 430, 30, { cerceve: 'rgba(255,240,225,0.35)' }); }
    });
  }
  // UV'yi ölçekle (silindir, koni, küre): dokulu malzemede bir kare gerçek ölçüde kalsın
  function uvOlcek(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
  function malzKur() {
    const S = (renk, o) => I.malz(renk, o);
    M = {
      kursun: S('#6c777e', { roughness: 0.6, metalness: 0.15 }),
      tas: S('#ddd5c4'), tasKoyu: S('#b9ae98'), beyaz: S('#f2eee6'), krem: S('#ece2cc'),
      ayasofya: S('#d49c78'), tugla: S('#a8553f'), galata: S('#9c8a6c'), hisar: S('#a89c86'),
      altin: S('#d8b04c', { metalness: 0.6, roughness: 0.35 }), koyu: S('#4d5961'), cam: S('#33475a', { roughness: 0.3 }),
      kopru: S('#d9dcdf', { roughness: 0.6 }), kopruKoyu: S('#8a9298'), kablo: S('#c9ccd0', { roughness: 0.4, metalness: 0.4 }), asfalt: S('#4a4d52'),
      kizil: S('#a35a3e'), yesil: S('#4f7a43'), kaya: S('#6e685d', { flatShading: true }),
      selvi: S('#2f4a30'), cinar: S('#5f8445'), kutuk: S('#6b5440'), cimen: S('#86ab5f'), havuz: S('#4b8a9c', { roughness: 0.15, metalness: 0.1 }),
      camiDuvar: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: camiCepheDoku() }),
      sarayCephe: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, map: kemerDoku('#f3efe7', '#3d4c5c', '#e2dccf') }),
      ortakoyDuvar: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, map: kemerDoku('#efe8da', '#2f4152', '#ddd3bf') }),
      kuleliCephe: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, map: kemerDoku('#ead9b8', '#3b4b5a', '#d9c39c') }),
      garCephe: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: kemerDoku('#c9b48f', '#34404c', '#b49c74') }),
    };
    // dokulu taş ve kurşun (paylaşılan I.malz önbelleğinden ayrı: başka modüllerin düz renkli malzemesi bozulmasın)
    const tasHarita = tuval(512, 512, (x, w, h) => tasCiz(x, w, h, { akinti: true }));
    M.tas = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map: tasHarita });
    M.tasKoyu = new THREE.MeshStandardMaterial({ color: '#d2c6ae', roughness: 0.9, map: tasHarita });
    // Yere serili döşeme (avlu mermeri) toprağın yalnız birkaç santim üstünde: uzaktan bakınca toprakla yer değiştirip yanıp
    // sönüyordu (kullanıcı, 17 Ara 2026). Derinlikte öne çekilen ayrı malzeme.
    M.cimenD = M.cimen.clone(); Object.assign(M.cimenD, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });   // yere serili çimen parter
    M.doseme = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map: tasHarita, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    M.kursun = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.2, map: kursunDoku() });
    M.kasnak = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map: kasnakDoku() });
    M.ayasofya = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, map: sivaDoku('#d39a78', false) });
    M.ayasofyaCephe = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, map: sivaDoku('#d39a78', true) });
    M.ayasofyaKasnak = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: kasnakDoku({ ton: [18, 45, 66], oyna: 4, leke: 900, cerceve: 'rgba(255,235,220,0.35)' }) });
    M.tugla = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: tuval(256, 256, (x, w, h) => tasCiz(x, w, h, { sira: 40, blok: 34, ton: [12, 48, 40], oyna: 8, leke: 1200 })) });
    M.mermer = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 });
    M.cam = I.malz('#33475a', { roughness: 0.3 });
    for (const m of [M.tas, M.tasKoyu, M.kursun, M.kasnak, M.ayasofya, M.ayasofyaCephe, M.ayasofyaKasnak, M.tugla]) { m.map.anisotropy = 4; }
    M.camiDuvar.userData.dikeyTek = true; M.ayasofyaCephe.userData.dikeyTek = true;   // pencere sıraları duvar boyunca bir kez (ofis binası gibi üst üste dizilmesin)
  }

  /* ---------- yapı taşları (gerçek metre, yerel eksen) ---------- */
  function kutu(g, w, h, d, x, y, z, m, ry) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y + h / 2, z); if (ry) k.rotation.y = ry;
    // cephe dokusu: uzunluğa göre tekrar (UV'yi ölçekle)
    if (m.map) { const uv = k.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4), yatay = f === 2 || f === 3; const L = f < 2 ? d : w; if (yatay) uv.setXY(i, 0.02 + uv.getX(i) * 0.12, 0.88 + uv.getY(i) * 0.08); else uv.setXY(i, uv.getX(i) * L / 16, m.userData.dikeyTek ? uv.getY(i) * Math.max(1, Math.round(h / 22)) : uv.getY(i) * h / 16); } }   // üst/alt yüz: dokunun penceresiz taş şeridi (çatıda pencere görünmesin)
    g.add(k); return k;
  }
  function silindir(g, r1, r2, h, x, y, z, m, seg = 16) {
    const geo = new THREE.CylinderGeometry(r1, r2, h, seg); if (m.map) uvOlcek(geo, Math.max(1, Math.round(2 * PI * Math.max(r1, r2) / 16 * 4) / 4), h / 16);
    const k = new THREE.Mesh(geo, m); k.position.set(x, y + h / 2, z); g.add(k); return k;
  }
  // kurşun kaplı kubbe: dilim sayısı çapla artar (her dilim ≈ 1,6 m), levha ekleri ≈ 2 m
  const dilim = (r, tam = 1) => Math.max(8, Math.round(2 * PI * r / 1.6 * tam / 2) * 2);
  function kubbe(g, r, x, y, z, m, yassi = 1, seg = 24) {
    seg = Math.max(seg, r > 8 ? 40 : seg);
    const geo = new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2 | 0), 0, PI * 2, 0, PI / 2); if (m.map) uvOlcek(geo, dilim(r), Math.max(1, Math.round(r * PI / 2 / 2 / 4)));
    const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.scale.y = yassi; g.add(k);
    if (r > 3) { const e = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.015, r * 1.03, Math.max(0.3, r * 0.04), seg, 1, true), M.kursun); e.position.set(x, y + Math.max(0.15, r * 0.02), z); g.add(e); }   // etek çemberi
    // Kubbe eteği ile kasnağın üst kenarı arasında ince bir halka açık kalıyordu (kasnak kubbeden biraz geniş, üstü açık):
    // yukarıdan bakınca bu aralıktan içerisi görünüyor, kubbenin çevresinde "kesik" gibi duruyordu (kullanıcı, 17 Ara 2026).
    if (r > 3) { const h = new THREE.Mesh(new THREE.RingGeometry(r * 0.97, r * 1.09, seg), M.kursun); h.rotation.x = -PI / 2; h.position.set(x, y + 0.04, z); g.add(h); }
    alem(g, x, y + r * yassi, z, r * 0.05 + 0.6); return k;
  }
  function yarimKubbe(g, r, x, y, z, yon, m, yassi = 1) {   // yon: dışa doğru açı (0 → +z)
    const geo = new THREE.SphereGeometry(r, 24, 8, 0, PI, 0, PI / 2); if (m.map) uvOlcek(geo, dilim(r, 0.5), Math.max(1, Math.round(r * PI / 2 / 2 / 4)));
    const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.y = yon; k.scale.y = yassi; g.add(k);
    // Yarım kubbenin merkeze bakan düz yüzü açıktı: ana kasnak bu yüzün yalnız ortasını örtüyor, yanlardan bakınca yarım
    // kubbenin içinden karşısı ve caminin içi görünüyordu (Çamlıca, Fatih). Açık yüz kemer alınlığı gibi taşla kapanır.
    const ag = new THREE.CircleGeometry(r, 24, 0, PI); ag.rotateY(PI);
    const al = new THREE.Mesh(ag, M.tas); al.position.z = 0.02; k.add(al);
    return k;
  }
  function alem(g, x, y, z, s) { silindir(g, s * 0.25, s * 0.25, s * 1.2, x, y, z, M.altin, 6); const a = new THREE.Mesh(new THREE.SphereGeometry(s * 0.45, 8, 6), M.altin); a.position.set(x, y + s * 1.4, z); g.add(a); }
  // kasnak: kubbenin oturduğu silindir; pencereli dokuda pencere sayısı verilebilir (Ayasofya 40, Sultanahmet 28)
  function kasnak(g, r, h, x, y, z, m, pencere) {
    m = m || M.kasnak;
    if (m === M.kasnak || m === M.ayasofyaKasnak) {
      const n = pencere || Math.max(8, Math.round(2 * PI * r / 4)), geo = new THREE.CylinderGeometry(r, r, h, Math.max(24, n), 1, true);
      uvOlcek(geo, n, 1); const k = new THREE.Mesh(geo, m); k.position.set(x, y + h / 2, z); g.add(k);
      const ust = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, Math.max(0.4, h * 0.08), Math.max(24, n), 1, true), M.tasKoyu); ust.position.set(x, y + h - Math.max(0.2, h * 0.04), z); g.add(ust);   // kasnak silmesi
      return k;
    }
    return silindir(g, r, r, h, x, y, z, m, 24);
  }
  // Osmanlı kalem minaresi: kaide, gövde, şerefeler, petek, külah, alem
  function minare(g, x, z, H, r, n, y0 = 0, govde) {
    const m = govde || M.tas;
    silindir(g, r * 1.25, r * 1.25, H * 0.14, x, y0, z, m, 12);
    silindir(g, r, r, H * 0.62, x, y0 + H * 0.14, z, m, 12);
    for (let i = 0; i < n; i++) {
      const y = y0 + H * (0.42 + 0.28 * (n === 1 ? 1 : i / (n - 1)));
      silindir(g, r * 1.6, r * 1.05, H * 0.025, x, y, z, m, 12);
      silindir(g, r * 1.6, r * 1.6, H * 0.018, x, y + H * 0.025, z, M.tasKoyu, 12);
      const kor = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.58, r * 1.58, H * 0.02, 16, 1, true), M.mermer); kor.position.set(x, y + H * 0.053, z); g.add(kor);   // şerefe korkuluğu
      const im = new THREE.Object3D(); im.position.set(x, y + H * 0.05, z); im.userData.serefe = r * 1.75; g.add(im);   // gece ışığı için şerefe yeri
    }
    silindir(g, r * 0.82, r * 0.82, H * 0.08, x, y0 + H * 0.76, z, m, 12);
    const kul = new THREE.Mesh(new THREE.ConeGeometry(r * 0.95, H * 0.17, 12), M.kursun); kul.position.set(x, y0 + H * 0.84 + H * 0.085, z); g.add(kul);
    alem(g, x, y0 + H * 1.01, z, r * 0.5);
  }
  // mazgallı duvar: (x0,z0)-(x1,z1) arası
  function sur(g, x0, z0, x1, z1, h, t, y0, m) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
    const k = kutu(g, L, h, t, (x0 + x1) / 2, y0, (z0 + z1) / 2, m); k.rotation.y = a;
    for (let s = 1; s < L - 1; s += 3.2) {
      const px = x0 + (x1 - x0) * s / L, pz = z0 + (z1 - z0) * s / L;
      const d = kutu(g, 1.6, 1.4, t, px, y0 + h, pz, m); d.rotation.y = a;
    }
  }
  function mazgalliKule(g, r, h, x, z, y0, m, kulah) {
    silindir(g, r, r * 1.06, h, x, y0, z, m, 20);
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; kutu(g, 1.6, 1.5, 1.2, x + Math.cos(a) * (r - 0.5), y0 + h, z + Math.sin(a) * (r - 0.5), m, -a); }
    if (kulah) { const k = new THREE.Mesh(new THREE.ConeGeometry(r * 1.05, r * 1.3, 20), M.kursun); k.position.set(x, y0 + h + r * 0.65, z); g.add(k); }
  }
  // revaklı avlu: kare avlunun çevresinde küçük kubbeler
  // Avlu planı: duvar parçaları (kapı boşluklu), revak çatıları, revak sütunları. Dış görünüş (avlu) ve iç mekân
  // çarpışması (istanbul-ic.js) aynı plandan kurulur, ikisi birbirini tutsun. ac: { on, onH, yan, yanH, arka, arkaH }
  //   on/yan: ön (+z) ve yan duvarlardaki kapı genişliği (0: kapı yok), onH/yanH: kapı yüksekliği,
  //   arka: false ise arka duvar yok (harim cephesi avlunun arka duvarıdır), arkaH: arka revak (son cemaat yeri) yüksekliği.
  Y.avluPlan = function (w, d, cx, cz, hDuvar, r, ac) {
    ac = ac || {};
    const P = { duvar: [], lento: [], revak: [], sutun: [], kubbe: [], h: hDuvar };
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, dr = r * 2 + 2, adim = r * 2.2;
    // duvar: eksen boyunca [a0,a1] arası, ortada kapı boşluğu
    const duvar = (eksen, sabit, a0, a1, kw, kh, H) => {
      const orta = (a0 + a1) / 2, p = (b0, b1) => { if (b1 - b0 > 0.05) P.duvar.push(eksen === 'x' ? [b0, b1, sabit - 1, sabit + 1, H] : [sabit - 1, sabit + 1, b0, b1, H]); };
      if (!kw) { p(a0, a1); return; }
      p(a0, orta - kw / 2); p(orta + kw / 2, a1);
      if (kh < H) P.lento.push(eksen === 'x' ? [orta - kw / 2, orta + kw / 2, sabit - 1, sabit + 1, kh, H] : [sabit - 1, sabit + 1, orta - kw / 2, orta + kw / 2, kh, H]);
    };
    const arkaH = ac.arkaH || hDuvar;
    if (ac.arka !== false) duvar('x', z0, x0, x1, 0, 0, hDuvar);
    duvar('x', z1, x0, x1, ac.on || 0, ac.onH || hDuvar * 0.8, hDuvar);
    duvar('z', x0, z0, z1, ac.yan || 0, ac.yanH || hDuvar * 0.75, hDuvar);
    duvar('z', x1, z0, z1, ac.yan || 0, ac.yanH || hDuvar * 0.75, hDuvar);
    // revaksız avlu (Nusretiye, Ortaköy): yalnız alçak duvar ve şadırvan
    if (ac.revaksiz) { P.sadirvan = [cx, cz, r * 1.2, ac.sadirvanH || 3]; return P; }
    // revaklar: dört kenar boyunca kubbeli sundurma; iç kenarında sütunlar
    const arkaR = ac.arkaH ? r * arkaH / hDuvar : r, arkaD = arkaR * 2 + 2;
    P.revak.push([x0, x1, z0, z0 + arkaD, arkaH], [x0, x1, z1 - dr, z1, hDuvar], [x0, x0 + dr, z0 + arkaD, z1 - dr, hDuvar], [x1 - dr, x1, z0 + arkaD, z1 - dr, hDuvar]);
    for (let x = x0 + r + 1; x <= x1 - r; x += adim) P.kubbe.push([x, z1 - r - 1, r, hDuvar]);
    for (let x = x0 + arkaR + 1, ad2 = arkaR * 2.2; x <= x1 - arkaR; x += ad2) P.kubbe.push([x, z0 + arkaR + 1, arkaR, arkaH]);
    for (let z = z0 + arkaD + r + 1; z <= z1 - dr - r * 0.5; z += adim) for (const x of [x0 + r + 1, x1 - r - 1]) P.kubbe.push([x, z, r, hDuvar]);
    const bos = (a, orta, kw) => kw && Math.abs(a - orta) < kw / 2 + 1.2;   // kapının önüne sütun gelmesin
    const sr = Math.max(0.45, r * 0.2);
    for (let x = x0 + dr; x <= x1 - dr + 0.01; x += adim) {
      if (!bos(x, cx, ac.on)) P.sutun.push([x, z1 - dr, sr, hDuvar]);
    }
    for (let x = x0 + arkaD, ad2 = arkaR * 2.2; x <= x1 - arkaD + 0.01; x += ad2) if (Math.abs(x - cx) > 4) P.sutun.push([x, z0 + arkaD, sr * 1.25, arkaH]);
    for (let z = z0 + arkaD + adim; z < z1 - dr - 0.5; z += adim) for (const x of [x0 + dr, x1 - dr]) if (!bos(z, cz, ac.yan)) P.sutun.push([x, z, sr, hDuvar]);
    P.sadirvan = [cx, cz, r * 1.2, hDuvar * 0.45];
    return P;
  };
  function avlu(g, w, d, cx, cz, hDuvar, r, ac) {
    const P = Y.avluPlan(w, d, cx, cz, hDuvar, r, ac);
    for (const [a0, a1, b0, b1, H] of P.duvar) kutu(g, a1 - a0, H, b1 - b0, (a0 + a1) / 2, 0, (b0 + b1) / 2, M.camiDuvar);
    for (const [a0, a1, b0, b1, y0, H] of P.lento) kutu(g, a1 - a0, H - y0, b1 - b0, (a0 + a1) / 2, y0, (b0 + b1) / 2, M.camiDuvar);
    for (const [k, z, rr, y] of P.kubbe) kubbe(g, rr, k, y, z, M.kursun, 0.8, 10);
    // revak çatısı (kubbelerin altındaki döşeme)
    for (const [a0, a1, b0, b1, H] of P.revak) kutu(g, a1 - a0, 0.6, b1 - b0, (a0 + a1) / 2, H - 0.6, (b0 + b1) / 2, M.tas);
    // revak sütunları ve aralarındaki kemer kuşağı
    for (const [x, z, sr, H] of P.sutun) { silindir(g, sr, sr * 1.1, H - 0.6, x, 0, z, M.mermer || M.tas, 8); kutu(g, sr * 2.6, 0.5, sr * 2.6, x, 0, z, M.tas); }
    // şadırvan
    const [sx, sz, sr, sh] = P.sadirvan;
    silindir(g, sr, sr, sh, sx, 0, sz, M.tas, 8); kubbe(g, sr * 1.08, sx, sh, sz, M.kursun, 0.7, 10);
    return P;
  }

  // Sultanahmet avlusu: istanbul-ic.js de bu ölçülerle çarpışma kurar
  const SULTANAHMET_AVLU = { on: 8, onH: 9.6, yan: 6, yanH: 8, arka: false, arkaH: 16 };
  const YENICAMI_AVLU = { on: 6, onH: 6.4, yan: 4.4, yanH: 5.6, arka: false };   // avlunun ön kapısı ve iki yan kapısı açık, harimin ön duvarı arka duvar sayılır
  const FATIH_AVLU = { on: 7, onH: 7.6, yan: 5, yanH: 6.4, arka: false };
  const YAVUZ_AVLU = { on: 5, onH: 6, yan: 4, yanH: 5.2, arka: false };
  const SULEYMANIYE_AVLU = { on: 7, onH: 8, yan: 5, yanH: 6.6, arka: false };
  const SEHZADE_AVLU = { on: 5.6, onH: 6.6, yan: 4.2, yanH: 5.4, arka: false };
  const BEYAZIT_AVLU = { on: 5.6, onH: 6.6, yan: 4.2, yanH: 5.4, arka: false };
  const NURU_AVLU = { on: 5.4, onH: 6.4, yan: 4, yanH: 5.2, arka: false };
  const KILIC_AVLU = { on: 4.6, onH: 5.6, yan: 3.6, yanH: 4.8, arka: false };
  const KUCUKAYA_AVLU = { on: 4.6, onH: 5.6, yan: 3.6, yanH: 4.8, arka: false };
  const MIHRIMAH_E_AVLU = { on: 4.6, onH: 5.6, yan: 3.6, yanH: 4.8, arka: false };
  const RUSTEM_AVLU = { on: 4.2, onH: 5.2, yan: 3.2, yanH: 4.4, arka: false };
  const LALELI_AVLU = { on: 4.6, onH: 5.6, yan: 3.6, yanH: 4.8, arka: false };
  // Nusretiye ve Ortaköy: revaklı avlu yok; önde alçak duvarla çevrili bir ön bahçe ve şadırvan (duvardan yüksek kapılar lentosuz kalır)
  const NUSRET_AVLU = { on: 4.6, onH: 5, yan: 3.6, yanH: 5, arka: false, revaksiz: true, sadirvanH: 3.4 };
  const MIHRIMAH_U_AVLU = { on: 4.4, onH: 5, yan: 3.4, yanH: 5, arka: false, revaksiz: true, sadirvanH: 4.2 };   // önde geniş şadırvanlı meydan
  const SEMSI_AVLU = { on: 3.4, onH: 4.2, yan: 2.8, yanH: 3.8, arka: false };   // medresenin revaklarıyla çevrili avlu
  const YENIVALIDE_AVLU = { on: 4.4, onH: 5, yan: 3.4, yanH: 5, arka: false, revaksiz: true, sadirvanH: 3.6 };   // ağaçlı avlu, sekizgen şadırvan
  const ATIKVALIDE_AVLU = { on: 4.6, onH: 5.6, yan: 3.6, yanH: 4.8, arka: false };
  const CINILI_AVLU = { on: 3.4, onH: 5, yan: 2.8, yanH: 5, arka: false, revaksiz: true, sadirvanH: 3 };   // duvarla çevrili, şadırvanlı avlu
  const ORTAKOY_AVLU = { on: 4.2, onH: 5, yan: 3.2, yanH: 5, arka: false, revaksiz: true, sadirvanH: 2.8 };
  // klasikCami avlusu: (W, W·0,85, 0, W·0,93, h·0,45, W/22) ölçüleriyle kurulur
  Y.AVLU = { sultanahmet: [64, 64, 0, 64, 11, 2.8, SULTANAHMET_AVLU], yenicami: [41, 38, 0, 40, 9, 2.4, YENICAMI_AVLU], fatih: [60, 51, 0, 55.8, 10.8, 60 / 22, FATIH_AVLU], yavuzselim: [34, 28.9, 0, 31.62, 9.9, 34 / 22, YAVUZ_AVLU], suleymaniye: [58, 46, 0, 52, 12, 2.8, SULEYMANIYE_AVLU], sehzade: [38, 32.3, 0, 35.34, 9, 38 / 22, SEHZADE_AVLU], beyazitcami: [38, 32.3, 0, 35.34, 9, 38 / 22, BEYAZIT_AVLU], nuruosmaniye: [32, 27.2, 0, 29.76, 8.1, 32 / 22, NURU_AVLU], laleli: [26, 22.1, 0, 24.18, 7.2, 26 / 22, LALELI_AVLU] , kilicalipasa: [30, 25.5, 0, 27.9, 8.1, 30 / 22, KILIC_AVLU], kucukayasofya: [30, 25.5, 0, 27.9, 6.3, 30 / 22, KUCUKAYA_AVLU], mihrimahedirnekapi: [28, 23.8, 0, 26.04, 9.9, 28 / 22, MIHRIMAH_E_AVLU], rustempasa: [24, 20.4, 0, 22.32, 6.3, 24 / 22, RUSTEM_AVLU] , nusretiye: [26, 22.1, 0, 24.18, 2.6, 26 / 22, NUSRET_AVLU], ortakoy: [20, 17, 0, 18.6, 2.2, 20 / 22, ORTAKOY_AVLU] , mihrimah: [24, 20.4, 0, 22.32, 2.4, 24 / 22, MIHRIMAH_U_AVLU], semsipasa: [14, 11.9, 0, 13.02, 3.6, 14 / 22, SEMSI_AVLU], yenivalide: [24, 20.4, 0, 22.32, 3, 24 / 22, YENIVALIDE_AVLU], atikvalide: [30, 25.5, 0, 27.9, 7.2, 30 / 22, ATIKVALIDE_AVLU], cinili: [14, 11.9, 0, 13.02, 2.6, 14 / 22, CINILI_AVLU] };
  const SULTANAHMET_REVAK = [-24, -16, -8, 0, 8, 24];   // yan revak sütunları (z = 16'da yan kapılar var, oraya sütun yok)
  Y.SULTANAHMET_REVAK = SULTANAHMET_REVAK;

  /* ---------- camiler ---------- */
  // saçak silmesi: duvarın üstünde dışa taşan taş korniş
  // (içi boş çerçeve: dolu kutu olsaydı girilebilir camilerde tavanı örterdi)
  function silme(g, w, d, y, x = 0, z = 0, m) {
    m = m || M.tasKoyu;
    for (const [e, h, y0] of [[1.4, 0.9, y - 0.9], [0.7, 0.5, y - 1.4]]) {
      const W = w + e, D = d + e, t = e / 2 + 0.6;
      kutu(g, W, h, t, x, y0, z - D / 2 + t / 2, m); kutu(g, W, h, t, x, y0, z + D / 2 - t / 2, m);
      kutu(g, t, h, D - 2 * t, x - W / 2 + t / 2, y0, z, m); kutu(g, t, h, D - 2 * t, x + W / 2 - t / 2, y0, z, m);
    }
  }
  // payanda: alttan üste incelen, iki kademeli destek ayağı
  function payanda(g, w, h, d, x, z, m, ry = 0) { const a = kutu(g, w, h * 0.62, d, x, 0, z, m, ry); const b = kutu(g, w * 0.8, h * 0.38, d * 0.72, x, h * 0.62, z, m, ry); const c = kutu(g, w * 0.86, 0.5, d * 0.8, x, h * 0.62 - 0.25, z, M.tasKoyu, ry); return [a, b, c]; }

  /* ---------- camiler ----------
     Üç büyük caminin birbirinden ayrılan izleri (kullanıcı, 8 Ara 2026):
     - Sultanahmet: kubbe çağlayanı. Merkez kubbe, dört yarım kubbe, her yarım kubbenin iki yanında küçük eksedra kubbeleri,
       köşelerde dört ağırlık kulesi; 6 minare (4'ü 3, 2'si 2 şerefeli); 28 pencereli kasnak.
     - Ayasofya: pembe-turuncu sıva, yayvan kubbe ve 40 pencereli kasnak, yalnız doğu-batı ekseninde iki alçak yarım kubbe,
       kuzey-güneyde pencereli kemer duvarları (timpan), dev payandalar, dördü de farklı minareler (biri kırmızı tuğla), türbeler.
     - Süleymaniye: yalnız kıble ekseninde iki yarım kubbe, yanlarda beşer kubbeli galeriler ve pencereli timpan,
       tepesi fenerli ağırlık kuleleri, medreselerde külahlı bacalar, kıble tarafında Kanuni ve Hürrem türbeleri. */
  function sultanahmet() {
    const g = new THREE.Group();
    kutu(g, 64, 24, 64, 0, 0, 0, M.camiDuvar); silme(g, 64, 64, 24);
    // merkez kubbe: yüksek, 28 pencereli kasnak üstünde (çağlayanın tepesi)
    kasnak(g, 12, 7, 0, 24, 0, M.kasnak, 28); kubbe(g, 11.7, 0, 31, 0, M.kursun, 1.0);
    for (const [x, z, a] of [[0, -11.7, PI], [0, 11.7, 0], [-11.7, 0, -PI / 2], [11.7, 0, PI / 2]]) {
      yarimKubbe(g, 11.7, x, 24, z, a, M.kursun, 0.55);
      // eksedralar: yarım kubbenin iki omzunda alçak küçük yarım kubbeler
      for (const sg of [-1, 1]) { const b = a + sg * 0.95, ex = x + Math.sin(b) * 8.2, ez = z + Math.cos(b) * 8.2; yarimKubbe(g, 4.6, ex, 23.2, ez, b, M.kursun, 0.75); }
      for (let i = -3; i <= 3; i++) { const yon = a + i * 0.24, k = kutu(g, 1.3, 1.9, 0.3, x + Math.sin(yon) * 11.5, 24.2, z + Math.cos(yon) * 11.5, M.cam); k.rotation.y = yon; }   // yarım kubbe eteği pencereleri
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kasnak(g, 5.5, 2, sx * 23, 24, sz * 23, M.kasnak, 10); kubbe(g, 5.3, sx * 23, 26, sz * 23, M.kursun, 0.9, 16);
      silindir(g, 2.6, 2.8, 9, sx * 13, 24, sz * 13, M.tas, 8); kubbe(g, 2.7, sx * 13, 33, sz * 13, M.kursun, 1.0, 10);   // ağırlık kuleleri
      silindir(g, 1.0, 1.0, 1.4, sx * 13, 35.6, sz * 13, M.tas, 8);   // kule feneri
    }
    // yan cephelerde revaklı galeriler (kubbeli sundurma) ve taçkapı
    // açık revaklar: yan kapıların önünde sütunlu, kubbeli sundurma (eskiden içi dolu bir kutuydu, yan kapılar ona açılıyordu)
    for (const sx of [-1, 1]) {
      kutu(g, 5, 0.7, 52, sx * 34.5, 12.4, 0, M.tas);
      for (const z of SULTANAHMET_REVAK) { silindir(g, 0.55, 0.6, 12.4, sx * 36.6, 0, z, M.mermer, 8); kutu(g, 1.4, 0.4, 1.4, sx * 36.6, 0, z, M.tas); }
      for (let z = -20; z <= 20; z += 8) kubbe(g, 2.2, sx * 34.5, 13.1, z, M.kursun, 0.8, 10);
    }
    // avlu: batıya (Atmeydanı'na) bakan ana kapı ve iki yan kapı açık; arka revak (son cemaat yeri) yüksek
    avlu(g, 64, 64, 0, 64, 11, 2.8, SULTANAHMET_AVLU);
    kutu(g, 62, 0.12, 62, 0, 0.02, 64, M.doseme);   // avlunun mermer döşemesi
    // avlu taçkapısı: iki ayak, kemerli üst kısım ve kubbe; ortası geçit
    for (const sx of [-1, 1]) kutu(g, 2.4, 16, 3.4, sx * 5.2, 0, 96.5, M.camiDuvar);
    kutu(g, 12.8, 6, 3.4, 0, 10, 96.5, M.camiDuvar); kubbe(g, 3, 0, 16, 96.5, M.kursun, 0.8, 12);
    kutu(g, 7.6, 1.2, 3.6, 0, 9.6, 96.5, M.mermer);   // kemer alınlığı
    for (const [x, z] of [[-33, -33], [33, -33], [-33, 33], [33, 33]]) minare(g, x, z, 64, 2.2, 3);
    for (const [x, z] of [[-33, 97], [33, 97]]) minare(g, x, z, 58, 2.1, 2);
    // çarpışma: harim, şadırvan, kubbe çekirdeği (avlu duvarları ve revaklar iç mekânla birlikte istanbul-ic.js'te kurulur)
    return { g, kati: [[64, 24, 64, 0, 0], [8, 6, 8, 0, 64], [20, 43, 20, 0, 0]], avluKapi: [0, 97] };
  }
  function ayasofya() {
    const g = new THREE.Group();
    kutu(g, 72, 26, 78, 0, 0, 0, M.ayasofyaCephe); silme(g, 72, 78, 26, 0, 0, M.ayasofya);
    kutu(g, 62, 22, 12, 0, 0, 45, M.ayasofyaCephe); silme(g, 62, 12, 22, 0, 45, M.ayasofya);   // narteks (batı girişi)
    kutu(g, 34, 9, 34, 0, 26, 0, M.ayasofyaCephe);    // kubbe kaidesi: kuzey ve güneyde pencereli timpan duvarları
    // 40 pencereli kasnak ve aralarında 40 payanda: kubbe bir ışık tacının üstünde "asılı" durur
    kasnak(g, 16.2, 6, 0, 35, 0, M.ayasofyaKasnak, 40);
    for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * PI * 2; kutu(g, 1.1, 5.2, 1.8, Math.cos(a) * 16.7, 35, Math.sin(a) * 16.7, M.ayasofya, -a); }
    kubbe(g, 15.5, 0, 41, 0, M.kursun, 0.72);   // yayvan kubbe
    // yalnız doğu-batı ekseninde iki alçak yarım kubbe (kasnağın altında kalır) ve onların küçük eksedraları
    yarimKubbe(g, 15.5, 0, 26, -17, PI, M.kursun, 0.58); yarimKubbe(g, 15.5, 0, 26, 17, 0, M.kursun, 0.58);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) yarimKubbe(g, 6.5, sx * 9.5, 26, sz * 27, sz > 0 ? 0 : PI, M.kursun, 0.7);
    kutu(g, 13, 20, 5, 0, 0, -41.6, M.ayasofya); yarimKubbe(g, 6.5, 0, 20, -39.2, PI, M.kursun, 0.8);   // apsis (doğu): içeriden görünmesin diye dış duvarın dışında
    // dev payandalar (kuzey ve güney): iki kademeli, eğimli
    for (const sx of [-1, 1]) for (const sz of [-1, 0.4]) payanda(g, 9, 38, 14, sx * 30, sz * 16, M.ayasofya);
    for (const sx of [-1, 1]) for (const sz of [-1.9, 1.5]) payanda(g, 5, 22, 6, sx * 38, sz * 16, M.ayasofya);
    // minareler: dördü de farklı (Fatih dönemi kırmızı tuğla, II. Beyazıt ince, II. Selim döneminin iki kalın taş minaresi)
    minare(g, -40, 42, 60, 2.6, 2); minare(g, 40, 42, 60, 2.6, 2); minare(g, 40, -38, 55, 1.8, 1); minare(g, -40, -38, 52, 2.4, 1, 0, M.tugla);
    // Osmanlı türbeleri (güney bahçe) ve şadırvan
    for (const [x, z, r] of [[46, 22, 5.5], [48, 6, 4.5], [46, -8, 5]]) { silindir(g, r, r, 9, x, 0, z, M.tas, 8); silme(g, r * 1.6, r * 1.6, 9, x, z); kasnak(g, r * 0.9, 1.6, x, 9, z, M.kasnak, 8); kubbe(g, r * 0.88, x, 10.6, z, M.kursun, 0.9, 16); }
    silindir(g, 4.6, 4.6, 0.8, 0, 0, 62, M.mermer, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; silindir(g, 0.25, 0.25, 4, Math.cos(a) * 4, 0, 62 + Math.sin(a) * 4, M.mermer, 6); }
    const sat = new THREE.Mesh(new THREE.ConeGeometry(6.4, 2.2, 8), M.kursun); sat.position.set(0, 5.1, 62); g.add(sat);   // şadırvanın geniş saçağı
    return { g, kati: [[72, 26, 78, 0, 0], [34, 35, 34, 0, 0], [26, 52, 26, 0, 0], [62, 22, 12, 0, 45]] };
  }
  function suleymaniye() {
    const g = new THREE.Group();
    kutu(g, 58, 25, 58, 0, 0, 0, M.camiDuvar); silme(g, 58, 58, 25);
    kasnak(g, 13.6, 6.5, 0, 33, 0, M.kasnak, 32); kubbe(g, 13.25, 0, 39.5, 0, M.kursun, 1.0);
    kutu(g, 30, 8, 30, 0, 25, 0, M.camiDuvar);   // kubbe kaidesi: yanlarda pencereli timpan
    yarimKubbe(g, 13.25, 0, 25, -14, PI, M.kursun, 0.6); yarimKubbe(g, 13.25, 0, 25, 14, 0, M.kursun, 0.6);   // yalnız kıble ekseninde
    for (const sx of [-1, 1]) {
      for (let z = -20; z <= 20; z += 10) kubbe(g, 4.4, sx * 21, 25, z, M.kursun, 0.85, 16);   // yan galeri kubbeleri
      for (const sz of [-1, 1]) { silindir(g, 2.8, 3.0, 11, sx * 15, 25, sz * 15, M.tas, 8); kubbe(g, 2.9, sx * 15, 36, sz * 15, M.kursun, 1, 10); silindir(g, 1.1, 1.1, 1.6, sx * 15, 38.8, sz * 15, M.tas, 8); }   // fenerli ağırlık kuleleri
      payanda(g, 3, 23, 4, sx * 30.5, -14, M.tas); payanda(g, 3, 23, 4, sx * 30.5, 14, M.tas);
      kutu(g, 3, 8, 46, sx * 31, 0, 0, M.camiDuvar);   // yan revaklar
    }
    const AV = avlu(g, ...Y.AVLU.suleymaniye); kutu(g, 56, 0.12, 46, 0, 0.02, 52, M.doseme);   // içi gezilen avlu: kapılar açık, mermer döşeme
    const [sdx, sdz, sdr, sdh] = AV.sadirvan;
    minare(g, -30, 30, 76, 2.3, 3); minare(g, 30, 30, 76, 2.3, 3); minare(g, -30, 76, 56, 2.1, 2); minare(g, 30, 76, 56, 2.1, 2);
    // külliye: iki yanda medreseler (kubbeli hücre sıraları, her hücrede külahlı baca)
    for (const sx of [-1, 1]) for (const ofs of [0, 14]) {
      const x = sx * (52 + ofs);
      kutu(g, 10, 7, 80, x, 0, 18, M.tas); silme(g, 10, 80, 7, x, 18);
      for (let z = -18; z <= 54; z += 6) { kubbe(g, 2.6, x, 7, z, M.kursun, 0.85, 10); const b = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 6), M.kursun); b.position.set(x + sx * 3.6, 8.2, z + 3); g.add(b); silindir(g, 0.35, 0.35, 0.9, x + sx * 3.6, 6.6, z + 3, M.tas, 6); }
    }
    // türbeler: Kanuni (büyük, revaklı, sekizgen) ve Hürrem Sultan
    silindir(g, 7.5, 7.5, 11, 0, 0, -47, M.tas, 8); silme(g, 13, 13, 11, 0, -47); kasnak(g, 6.6, 2.4, 0, 11, -47, M.kasnak, 16); kubbe(g, 6.4, 0, 13.4, -47, M.kursun, 0.95, 24);
    silindir(g, 9.2, 9.2, 0.6, 0, 5.6, -47, M.kursun, 8);   // revak saçağı
    silindir(g, 4.6, 4.6, 8, 16, 0, -44, M.tas, 8); kubbe(g, 4.3, 16, 8, -44, M.kursun, 0.95, 16);
    // avlu duvarları ve revaklar iç mekânla birlikte istanbul-ic.js'te çarpışır; burada yalnız harim, kubbe çekirdeği ve şadırvan
    return { g, avluKapi: [0, 75], kati: [[58, 25, 58, 0, 0], [30, 52, 30, 0, 0], [sdr * 2 + 0.2, sdh + 0.1, sdr * 2 + 0.2, sdx, sdz], [10, 7, 80, -52, 18], [10, 7, 80, 52, 18], [10, 7, 80, -66, 18], [10, 7, 80, 66, 18]] };
  }
  function yenicami() {
    const g = new THREE.Group();
    kutu(g, 41, 20, 41, 0, 0, 0, M.camiDuvar);
    kasnak(g, 9, 4, 0, 23, 0); kubbe(g, 8.6, 0, 27, 0, M.kursun, 1.05);
    kutu(g, 20, 3, 20, 0, 20, 0, M.tas);
    for (const [x, z, a] of [[0, -8.6, PI], [0, 8.6, 0], [-8.6, 0, -PI / 2], [8.6, 0, PI / 2]]) yarimKubbe(g, 8.6, x, 21, z, a, M.kursun);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kubbe(g, 4.2, sx * 15.5, 20, sz * 15.5, M.kursun, 0.85, 12); silindir(g, 1.8, 1.8, 6, sx * 9.5, 21, sz * 9.5, M.tas, 8); kubbe(g, 1.9, sx * 9.5, 27, sz * 9.5, M.kursun, 1, 8); }
    avlu(g, ...Y.AVLU.yenicami);
    kutu(g, 39, 0.12, 36, 0, 0.02, 40, M.doseme);   // avlunun mermer döşemesi
    minare(g, -21.5, 21.5, 64, 2.0, 3); minare(g, 21.5, 21.5, 64, 2.0, 3);
    kutu(g, 14, 15, 22, 30, 0, -6, M.tas); kubbe(g, 3, 30, 15, -10, M.kursun, 0.9, 10);   // hünkâr kasrı
    // çarpışma: harim, kubbe çekirdeği, şadırvan, hünkâr kasrı (avlu duvarları ve revaklar iç mekânla birlikte istanbul-ic.js'te kurulur)
    return { g, kati: [[41, 20, 41, 0, 0], [20, 36, 20, 0, 0], [6.4, 4.4, 6.4, 0, 40], [14, 15, 22, 30, -6]], avluKapi: [0, 59] };
  }
  // Ortaköy (Büyük Mecidiye, 1854–1856, Nigoğos Balyan): kare harim tek kubbe, kara tarafında iki katlı hünkâr kasrı, iki ince minare.
  // İçi gezilir: kara tarafındaki alçak duvarlı ön bahçeden harime girilir (revaklı avlusu yoktur).
  /* Ortaköy (Büyük Mecidiye, 1854, Nigoğos Balyan; kullanıcı 15 Ara 2026: "mimarisi farklı, barok, detayları gözden geçir").
     Kaynak: TDV İslâm Ansiklopedisi "Ortaköy Camii", Vikipedi "Ortaköy Mosque". Kaynaktan:
     • harim kare, pandantifli sağır (penceresiz) kasnaklı tek kubbe;
     • üç cephede iki sıra hâlinde büyük yuvarlak kemerli üçer pencere; kıble cephesinin alt orta penceresi sağır (mihrap orada);
     • her cephede dörder duvara gömülü sütun: galeri katındakiler tamamen, zemindekilerin üst yarısı yivli; üst sıra kompozit başlıklı,
       ortadaki iki sütun ek tablalar ve tepeliklerle vurgulu; iki kat arası silme;
     • önde iki katlı hünkâr kasrı: altta üç açıklıklı giriş holü (galeri altı), üstte salon; doğu ve batı kanatları öne çıkıp girişte küçük bir avlu oluşturur;
       kasır pencereleri basık kemerli, üstlerinde üçgen ya da daire biçimli alınlıklar;
     • ince gövdeli iki minare, kaideleri merdiven sahanlığının iki yanında kasır kütlelerinin içinde; tek şerefe, şerefe altı ters volütlü,
       aralarında altın yaldızlı akant yapraklı konsollar (Korint başlığını andırır). Ölçüler kaynakta yok: harim gerçekte ≈12,25 m, burada diğer camilerle aynı oranda büyük. */
  function ortakoy() {
    const W = 20, H = 16;
    const r = klasikCami({ w: W, h: H, r: 9, avlu: true, avluAc: ORTAKOY_AVLU, avluH: 2.2, duvar: M.beyaz, sagirKasnak: true, kasnakM: M.beyaz, minareler: [] });
    const g = r.g, kemerSekil = (w, h) => { const sh = new THREE.Shape(), rr = w / 2; sh.moveTo(-rr, 0); sh.lineTo(rr, 0); sh.lineTo(rr, h - rr); sh.absarc(0, h - rr, rr, 0, PI, false); sh.lineTo(-rr, 0); return sh; };
    const duzlem = (geo, m, x, y, z, ry) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.y = ry; g.add(k); return k; };
    // Not: sütun, ayak ve minareye çarpışma kutusu verilmez: harita kutuları en az 1 birim (≈7 m) olur, kapıları ve avluyu kapatırdı.
    // cephe: kıble (−z) ve iki yan; u cephe boyunca, n dışa
    const CEPHE = [{ ry: PI, p: (u, d) => [-u, -W / 2 - d] }, { ry: PI / 2, p: (u, d) => [W / 2 + d, -u] }, { ry: -PI / 2, p: (u, d) => [-W / 2 - d, u] }];
    const kp = (w, h) => new THREE.ShapeGeometry(kemerSekil(w, h), 12);
    CEPHE.forEach((c, ci) => {
      for (const [sira, y0, ph] of [[0, 1.6, 5.2], [1, 8.6, 5.0]]) for (const u of [-W / 3, 0, W / 3]) {
        if (ci === 0 && sira === 0 && u === 0) continue;                  // kıble alt orta: sağır, mihrap
        if (ci > 0 && sira === 0 && (ci === 1 ? -u : u) > 3) continue;   // yan kapının olduğu bölme (giriş tarafı)
        const [x1, z1] = c.p(u, 0.06), [x2, z2] = c.p(u, 0.04);
        duzlem(kp(3.2, ph), M.cam, x1, y0, z1, c.ry);
        duzlem(kp(3.9, ph + 0.45), M.mermer, x2, y0 - 0.25, z2, c.ry);   // taş çerçeve
        const [x3, z3] = c.p(u, 0.2); kutu(g, 4.2, 0.3, 0.5, x3, y0 - 0.55, z3, M.beyaz, c.ry);   // denizlik
      }
      // duvara gömülü sütunlar (alt sıra: kaide + yarısı yivli; üst sıra: yivli, kompozit başlık); orta ikisi tepelikli
      for (const u of [-W / 2 + 0.5, -W / 6, W / 6, W / 2 - 0.5]) {
        const [x, z] = c.p(u, 0.3), orta = Math.abs(u) < W / 4;
        const altYok = ci > 0 && (ci === 1 ? -u : u) > 2 && orta;          // yan kapının önüne düşen alt sütun yok
        if (!altYok) {
          kutu(g, 1.3, 1.2, 1.3, x, 0, z, M.beyaz, c.ry);
          silindir(g, 0.44, 0.46, 3.0, x, 1.2, z, M.beyaz, 12);
          silindir(g, 0.42, 0.44, 3.1, x, 4.2, z, M.beyaz, 20);          // üst yarı yivli (çok dilimli)
          silindir(g, 0.62, 0.44, 0.5, x, 7.3, z, M.beyaz, 12);
        }
        kutu(g, 1.1, 0.5, 1.1, x, 8.1, z, M.beyaz, c.ry);
        silindir(g, 0.38, 0.4, 6.0, x, 8.6, z, M.beyaz, 20);
        silindir(g, 0.66, 0.4, 0.7, x, 14.6, z, M.beyaz, 12);              // kompozit başlık
        for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; silindir(g, 0.12, 0.08, 0.35, x + Math.cos(a) * 0.5, 14.75, z + Math.sin(a) * 0.5, M.beyaz, 6); }   // volütler
        if (orta) { kutu(g, 1.1, 1.3, 1.1, x, H, z, M.beyaz, c.ry); silindir(g, 0.28, 0.4, 0.5, x, H + 1.3, z, M.beyaz, 10); const v = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), M.beyaz); v.position.set(x, H + 2.15, z); g.add(v); silindir(g, 0.06, 0.12, 0.6, x, H + 2.5, z, M.beyaz, 6); }   // tabla ve tepelik
      }
      // katlar arası silme ve saçak altı frizi
      const [xs, zs] = c.p(0, 0.25); kutu(g, W + 0.8, 0.55, 0.5, xs, 7.75, zs, M.beyaz, c.ry);
      const [xf, zf] = c.p(0, 0.15); kutu(g, W + 0.4, 0.4, 0.3, xf, H - 1.2, zf, M.mermer, c.ry);
    });
    // kubbe kasnağında kemerli sağır nişler ve kasnağın üstünde silme
    const ky = H, R9 = 9 * 1.04;
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, k = duzlem(kp(1.4, 2.0), M.mermer, Math.cos(a) * (R9 + 0.03), ky + 0.5, Math.sin(a) * (R9 + 0.03), -a + PI / 2); k.material = M.tasKoyu; }
    // pandantif köşe ayakları (kubbe kasnağının dört köşesinde dışa taşan ağırlık payandaları)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kutu(g, 2.2, 2.4, 2.2, sx * 8.6, H, sz * 8.6, M.beyaz); silindir(g, 0.5, 0.7, 0.9, sx * 8.6, H + 2.4, sz * 8.6, M.beyaz, 10); }
    // hünkâr kasrı: giriş holü (altı üç açıklıklı, üstü salon) ve öne çıkan iki kanat
    const zh0 = W / 2, zh1 = W / 2 + 4.6, KH = 11.5;
    kutu(g, W, KH - 6.3, zh1 - zh0, 0, 6.3, (zh0 + zh1) / 2, M.beyaz);
    for (const x of [-W / 2 + 0.6, -2.9, 2.9, W / 2 - 0.6]) { kutu(g, 1.2, 6.3, 1.2, x, 0, zh1 - 0.6, M.beyaz); }
    kutu(g, W + 0.6, 0.45, 0.6, 0, 5.85, zh1, M.beyaz); kutu(g, W + 1, 0.6, zh1 - zh0 + 0.6, 0, KH, (zh0 + zh1) / 2, M.beyaz);
    const kasirPencere = (x, y, z, ry, ucgen) => {   // basık kemerli pencere, silme ve alınlık
      const n = [Math.sin(ry), Math.cos(ry)], ofs = (d) => [x + n[0] * d, z + n[1] * d];
      let [a, b] = ofs(0.06); duzlem(new THREE.PlaneGeometry(1.5, 2.5), M.cam, a, y + 1.25, b, ry);
      [a, b] = ofs(0.04); duzlem(new THREE.PlaneGeometry(1.9, 2.8), M.mermer, a, y + 1.3, b, ry);
      [a, b] = ofs(0.15);
      if (ucgen) { const sh = new THREE.Shape(); sh.moveTo(-1.2, 0); sh.lineTo(1.2, 0); sh.lineTo(0, 0.75); sh.lineTo(-1.2, 0); duzlem(new THREE.ShapeGeometry(sh), M.beyaz, a, y + 2.85, b, ry); }
      else duzlem(new THREE.CircleGeometry(1.05, 14, 0, PI), M.beyaz, a, y + 2.85, b, ry);
      kutu(g, 2.3, 0.18, 0.3, a, y + 2.7, b, M.beyaz, ry);
    };
    for (const x of [-6, 0, 6]) kasirPencere(x, 7.6, zh1 + 0.3, 0, x === 0);
    for (const sx of [-1, 1]) {
      const kx = sx * 13, kz0 = zh0, kz1 = W / 2 + 12, kz = (kz0 + kz1) / 2;
      kutu(g, 6, KH, kz1 - kz0, kx, 0, kz, M.beyaz); r.kati.push([5, KH + 0.6, kz1 - kz0, kx + sx * 0.8, kz]);
      kutu(g, 6.6, 0.45, kz1 - kz0 + 0.6, kx, 5.85, kz, M.beyaz); kutu(g, 7, 0.6, kz1 - kz0 + 1, kx, KH, kz, M.beyaz);
      kutu(g, 0.9, KH, 0.9, kx + sx * 3.05, 0, kz1 + 0.05, M.beyaz); kutu(g, 0.9, KH, 0.9, kx - sx * 3.05, 0, kz1 + 0.05, M.beyaz);   // köşe pilastrları
      for (const [y, ucgen] of [[1.4, true], [7.0, false]]) {
        for (const z of [kz0 + 2.5, kz, kz1 - 2.5]) kasirPencere(kx + sx * 3, y, z, sx * PI / 2, ucgen);   // dış yan cephe
        kasirPencere(kx, y, kz1, 0, !ucgen);                                                                // ön cephe
        if (y > 5) for (const z of [kz0 + 7, kz1 - 2.5]) kasirPencere(kx - sx * 3, y, z, -sx * PI / 2, ucgen);   // avluya bakan iç cephe (avlu duvarının üstü)
      }
      // Minare (kullanıcı: "orta köy camisinin minarelerini orjinali gibi yap"). Asıl minareler klasik kalem minare
      // değil: kaidesi hünkâr kasrı kanadının içinden yükselen köşeli kürsü, üstünde sekizgen geçiş, ince düz gövde
      // (1909 onarımında yivleri kalkmış), tek şerefe; şerefe altında içe kıvrık volütlü konsollar ve aralarında altın
      // yaldızlı akantus yaprakları; ajurlu korkuluk; şerefeden sonra uzunca bir petek, ince sivri kurşun külah.
      const mx = sx * 11.2, mz = kz1 - 1.3, MH = 38, mr = 0.75;
      const kur = KH + 3.2;                                                     // köşeli kürsü kanat çatısının üstüne çıkar
      kutu(g, mr * 2.9, kur, mr * 2.9, mx, 0, mz, M.beyaz);
      kutu(g, mr * 3.3, 0.45, mr * 3.3, mx, kur - 0.45, mz, M.beyaz);          // kürsü silmesi
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), M.beyaz); v.position.set(mx + ox * mr * 1.35, kur + 0.25, mz + oz * mr * 1.35); g.add(v); }   // köşe topuzları
      silindir(g, mr * 1.05, mr * 1.4, 1.6, mx, kur, mz, M.beyaz, 8);            // sekizgen pabuç
      const g0 = kur + 1.6, sy = MH * 0.64;
      silindir(g, mr * 0.95, mr * 1.02, sy - g0, mx, g0, mz, M.beyaz, 16);       // ince düz gövde
      for (const y of [g0 + 0.4, g0 + (sy - g0) * 0.45]) silindir(g, mr * 1.1, mr * 1.1, 0.35, mx, y, mz, M.beyaz, 16);   // bilezikler
      // şerefe altı: altın akantus halkası ve içe kıvrık volütlü konsollar
      silindir(g, mr * 1.5, mr * 1.0, 1.4, mx, sy - 1.4, mz, M.altin, 16);
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; const v = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 5, 8, PI * 1.5), M.beyaz); v.position.set(mx + Math.cos(a) * mr * 1.45, sy - 0.75, mz + Math.sin(a) * mr * 1.45); v.rotation.y = -a; g.add(v); silindir(g, 0.09, 0.16, 1.4, mx + Math.cos(a) * mr * 1.3, sy - 1.4, mz + Math.sin(a) * mr * 1.3, M.beyaz, 6); }
      silindir(g, mr * 1.85, mr * 1.85, 0.32, mx, sy, mz, M.beyaz, 20);          // şerefe döşemesi
      // ajurlu korkuluk: ince dikmeler ve küpeşte
      for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2; kutu(g, 0.12, 0.95, 0.12, mx + Math.cos(a) * mr * 1.78, sy + 0.32, mz + Math.sin(a) * mr * 1.78, M.beyaz); }
      const kp = new THREE.Mesh(new THREE.TorusGeometry(mr * 1.78, 0.09, 4, 24), M.beyaz); kp.rotation.x = PI / 2; kp.position.set(mx, sy + 1.3, mz); g.add(kp);
      const im = new THREE.Object3D(); im.position.set(mx, sy + 1.0, mz); im.userData.serefe = mr * 1.9; g.add(im);   // gece ışığı
      const p0 = sy + 0.32, p1 = MH * 0.82;
      silindir(g, mr * 0.78, mr * 0.82, p1 - p0, mx, p0, mz, M.beyaz, 16);       // uzun petek
      silindir(g, mr * 0.98, mr * 0.84, 0.5, mx, p1 - 0.5, mz, M.beyaz, 16);    // petek silmesi
      const kul = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.92, MH * 0.17, 16), M.kursun); kul.position.set(mx, p1 + MH * 0.085, mz); g.add(kul);
      alem(g, mx, p1 + MH * 0.17, mz, mr * 0.45);
    }
    return r;
  }

  /* ---------- kuleler ---------- */
  function galata() {
    const g = new THREE.Group();
    silindir(g, 9.4, 9.8, 4, 0, 0, 0, M.tasKoyu, 24);
    silindir(g, 8.2, 8.9, 43, 0, 4, 0, M.galata, 24);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const a = (i + k * 0.5) / 6 * PI * 2; kutu(g, 1.2, 2.2, 0.4, Math.cos(a) * 8.6, 10 + k * 9, Math.sin(a) * 8.6, M.cam, -a + PI / 2); }
    silindir(g, 13.6, 9.0, 1.2, 0, 47, 0, M.tasKoyu, 32);                       // seyir balkonu (dron sığsın diye geniş)
    silindir(g, 7.8, 7.8, 5.5, 0, 48, 0, M.galata, 24);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; kutu(g, 1.8, 3.2, 0.4, Math.cos(a) * 7.9, 49, Math.sin(a) * 7.9, M.cam, -a + PI / 2); }
    const k = new THREE.Mesh(new THREE.ConeGeometry(8.6, 13, 24), M.kursun); k.position.set(0, 53.5 + 6.5, 0); g.add(k);
    alem(g, 0, 66.5, 0, 0.9);
    return { g, kati: [[16, 53, 16, 0, 0], [11, 66, 11, 0, 0]] };
  }
  function kizkulesi() {
    const g = new THREE.Group();
    // kayalık adacık: düzensiz taşlar, üstünde rıhtım
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, r = 19 + (i % 3) * 3; const k = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + (i % 4), 0), M.kaya); k.position.set(Math.cos(a) * r, -0.5, Math.sin(a) * r * 0.55); k.rotation.set(i, i * 2, i * 3); g.add(k); }
    kutu(g, 42, 3.2, 20, 0, -0.6, 0, M.tasKoyu);
    kutu(g, 44, 0.6, 21, 0, 2.6, 0, M.tas);
    kutu(g, 24, 9, 12, -4, 3.2, 0, M.beyaz); kutu(g, 25, 0.8, 13, -4, 12.2, 0, M.kursun);
    kutu(g, 7.5, 13, 7.5, 9, 3.2, 0, M.beyaz);                                      // kule
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kutu(g, 0.8, 13, 0.8, 9 + sx * 3.6, 3.2, sz * 3.6, M.tas);
    silindir(g, 3.2, 3.2, 1, 9, 16.2, 0, M.tas, 8);
    silindir(g, 2.4, 2.4, 4.2, 9, 17.2, 0, M.cam, 8);                                // fener odası
    kubbe(g, 2.7, 9, 21.4, 0, M.kursun, 1.1, 12);
    silindir(g, 0.12, 0.12, 7, -14, 3.2, 0, M.beyaz, 6);                             // bayrak direği
    const b = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), new THREE.MeshStandardMaterial({ color: '#e30a17', side: THREE.DoubleSide })); b.position.set(-12.3, 9.1, 0); g.add(b); b.userData.ayri = true;
    return { g, kati: [[44, 3.2, 20, 0, 0], [24, 13, 12, -4, 0], [8, 26, 8, 9, 0]], bayrak: b };
  }

  /* ---------- saraylar ---------- */
  // birim kırma çatı: tabanı 1 × 1 kare, yüksekliği 1 (ölçekle boyutlanır)
  function kirmaCati() { const c = new THREE.CylinderGeometry(0.02, Math.SQRT1_2, 1, 4, 1); c.rotateY(PI / 4); return c; }
  function sarayBlok(g, L, D, H, x, z, m, cati) {
    kutu(g, L, H, D, x, 0, z, m);
    kutu(g, L + 1.6, 1.2, D + 1.6, x, H, z, M.beyaz);
    if (cati !== false) { const c = new THREE.Mesh(kirmaCati(), M.kursun); c.scale.set(L, 3.5, D); c.position.set(x, H + 1.2 + 1.75, z); g.add(c); }
    // cephedeki alınlıklar (her 24 m'de bir hafif çıkıntı)
    for (let s = -L / 2 + 12; s < L / 2 - 6; s += 24) kutu(g, 6, H + 2, 1.2, x + s, 0, z - D / 2 - 0.6, M.beyaz);
  }
  function dolmabahce() {
    const g = new THREE.Group();
    sarayBlok(g, 150, 60, 22, -200, 0, M.sarayCephe);   // Mabeyn
    sarayBlok(g, 60, 60, 26, -95, 0, M.sarayCephe, false);   // Muayede Salonu
    kasnak(g, 15, 6, -95, 26, 0, M.beyaz); kubbe(g, 14, -95, 32, 0, M.kursun, 0.8);
    sarayBlok(g, 220, 55, 20, 50, 2, M.sarayCephe);    // Harem
    kutu(g, 600, 2.5, 14, -60, 0, -40, M.tas);           // rıhtım
    for (let s = -350; s < 240; s += 25) silindir(g, 0.6, 0.6, 4, s, 2.5, -46, M.beyaz, 6);
    // Saat Kulesi (sarayın kara tarafında) ve Hazine Kapısı
    const sx = -270, sz = 60;
    kutu(g, 7, 9, 7, sx, 0, sz, M.krem); kutu(g, 5.6, 8, 5.6, sx, 9, sz, M.beyaz); kutu(g, 4.4, 6, 4.4, sx, 17, sz, M.krem);
    for (const [ax, az] of [[0, -2.25], [0, 2.25]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), M.beyaz); d.position.set(sx + ax, 20, sz + az + (az > 0 ? 0.03 : -0.03)); if (az < 0) d.rotation.y = PI; g.add(d); }
    kubbe(g, 2.4, sx, 23, sz, M.kursun, 1.2, 12);
    kutu(g, 22, 14, 7, -160, 0, 45, M.beyaz); kubbe(g, 3, -160, 14, 45, M.kursun, 1, 10);   // Hazine kapısı
    kutu(g, 600, 4, 1.5, -60, 0, 48, M.krem);           // bahçe duvarı
    return { g, kati: [[150, 24, 60, -200, 0], [60, 40, 60, -95, 0], [220, 22, 55, 50, 2], [7, 26, 7, sx, sz], [22, 14, 7, -160, 45]] };
  }
  function ciragan() {
    const g = new THREE.Group();
    sarayBlok(g, 190, 42, 20, 0, 0, M.sarayCephe);
    for (let s = -90; s <= 90; s += 6) silindir(g, 0.9, 0.9, 16, s, 0, -21.5, M.beyaz, 8);   // deniz cephesindeki sütunlar
    sarayBlok(g, 60, 34, 16, -125, 6, M.sarayCephe); sarayBlok(g, 50, 30, 16, 120, 6, M.sarayCephe);
    kutu(g, 330, 2.2, 16, 0, 0, -32, M.tas);
    return { g, kati: [[190, 22, 42, 0, 0], [60, 18, 34, -125, 6], [50, 18, 30, 120, 6]] };
  }
  // Boğaz sarayları için ortak parçalar (17 Ara 2026). Kullanıcı: "boğazdaki sarayları hâlâ bitirmemişsin, Beylerbeyi ve
  // Küçüksu Kasrı vb." Önceden tek kutu ve iki köşkten ibarettiler; şimdi cephe düzeni, merdivenler, rıhtım, bahçe ve köşkler var.
  function alinlik(g, w, h, x, y, z, ry, m, d = 0.8) {   // üçgen alınlık (cephe tepesindeki çatı üçgeni)
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
    const k = new THREE.Mesh(geo, m || M.beyaz); k.position.set(x, y, z); k.rotation.y = ry || 0; g.add(k); return k;
  }
  function korkulukDiz(g, x0, z0, x1, z1, y, h = 1.1, ara = 0.7) {   // babalı taş korkuluk: alt ve üst kuşak, aralarda balüster
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    kutu(g, L, 0.18, 0.45, mx, y, mz, M.beyaz, a); kutu(g, L, 0.16, 0.5, mx, y + h - 0.16, mz, M.beyaz, a);
    const n = Math.max(2, Math.round(L / ara));
    for (let i = 0; i <= n; i++) { const t = i / n, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t; if (i % 8 === 0) kutu(g, 0.45, h, 0.45, bx, y, bz, M.beyaz, a); else silindir(g, 0.09, 0.13, h - 0.3, bx, y + 0.16, bz, M.beyaz, 6); }
  }
  function fenerDirek(g, x, z, y0 = 0, h = 4.2) {   // dökme demir rıhtım feneri
    silindir(g, 0.28, 0.36, 0.5, x, y0, z, M.koyu, 8); silindir(g, 0.08, 0.12, h, x, y0 + 0.5, z, M.koyu, 6);
    silindir(g, 0.3, 0.18, 0.55, x, y0 + h + 0.4, z, M.cam, 6); const k = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.35, 6), M.koyu); k.position.set(x, y0 + h + 1.12, z); g.add(k);
  }
  function selviDik(g, x, z, h = 9) { silindir(g, 0.15, 0.2, 1, x, 0, z, M.kutuk, 5); const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, h, 7), M.selvi); c.position.set(x, 1 + h / 2 - 0.3, z); g.add(c); }
  function cepheDizi(g, x0, x1, z, y0, H, katlar, ry) {   // düz cephe boyunca pilastr, kat silmeleri ve pencere alınlıkları
    const yon = z < 0 ? -1 : 1, n = Math.round((x1 - x0) / 5.2);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; kutu(g, 0.9, H, 0.5, x, y0, z + yon * 0.25, M.beyaz); }
    for (const f of katlar) kutu(g, x1 - x0 + 0.8, 0.45, 0.7, (x0 + x1) / 2, y0 + H * f, z + yon * 0.3, M.beyaz);
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; for (const f of katlar) { if (f > 0.95) continue; const yy = y0 + H * f + H * 0.36; if (i % 2) alinlik(g, 2.4, 0.7, x, yy, z + yon * 0.45, 0, M.beyaz, 0.3); else kutu(g, 2.4, 0.22, 0.4, x, yy, z + yon * 0.45, M.beyaz); } }
  }
  function beylerbeyi() {
    // Beylerbeyi Sarayı (Sarkis ve Agop Balyan, 1861–1865). Yerel eksen: −z deniz. Rıhtım boyunca uzanan iki katlı ana yapı
    // yüksek bir bodrumun üstünde durur; denize bakan cephenin ortasında alınlıklı çıkıntı ve iki kollu merdiven vardır.
    // Rıhtımın iki ucunda çadır çatılı Deniz Köşkleri (Harem ve Selamlık); arkada setler halinde bahçe, büyük havuz,
    // Mermer (Ahır) Köşk ve Sarı Köşk. Gerçek ölçüler yaklaşık: ana yapı 65 × 40 m, rıhtım 160 m.
    const g = new THREE.Group();
    const BOD = 3.2, KAT = 15.5, UST = BOD + KAT;
    kutu(g, 66, BOD, 40, 0, 0, 6, M.tas);                                   // rustik bodrum
    kutu(g, 64, KAT, 38, 0, BOD, 6, M.sarayCephe);                          // iki kat
    kutu(g, 66.6, 1.1, 40.6, 0, UST, 6, M.beyaz);                           // saçak silmesi
    korkulukDiz(g, -33, -14.3, 33, -14.3, UST + 1.1, 1.0, 0.8); korkulukDiz(g, -33, 26.3, 33, 26.3, UST + 1.1, 1.0, 0.8);   // çatı korkuluğu
    const c = new THREE.Mesh(kirmaCati(), M.kursun); c.scale.set(60, 4.2, 34); c.position.set(0, UST + 1.1 + 2.1, 6); g.add(c);
    cepheDizi(g, -32, 32, -13, BOD, KAT, [0, 0.5, 0.98]); cepheDizi(g, -32, 32, 25, BOD, KAT, [0, 0.5, 0.98]);
    for (const sz of [-1, 1]) {   // deniz ve bahçe cephelerinin ortasındaki çıkıntı (risalit) ve alınlığı
      const zc = sz < 0 ? -14.5 : 26.5;
      kutu(g, 20, KAT + 1.5, 3, 0, BOD, zc, M.sarayCephe); kutu(g, 21, 0.8, 3.6, 0, UST + 1.5, zc, M.beyaz);
      alinlik(g, 21, 4.2, 0, UST + 2.3, zc, 0, M.beyaz, 3);
      for (const x of [-9.5, -3.2, 3.2, 9.5]) kutu(g, 1.2, KAT + 1.5, 1.2, x, BOD, zc + sz * 1.6, M.beyaz);   // çifte pilastr
      const tug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), M.altin); tug.position.set(0, UST + 3.6, zc + sz * 1.55); if (sz > 0) tug.rotation.y = PI; g.add(tug);   // alınlıkta tuğra madalyonu
    }
    for (const sx of [-1, 1]) kutu(g, 3, BOD + KAT * 0.5, 8, sx * 7.5, 0, -19, M.beyaz);   // iki kollu deniz merdiveninin yan duvarları
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.5, 13), M.mermer); m.position.set(sx * 3.2, (BOD + 2) / 2 + 0.3, -21); m.rotation.x = -0.42; g.add(m); }
    kutu(g, 12, 0.5, 4, 0, BOD + 1.6, -17.3, M.mermer);                     // merdiven sahanlığı (giriş kapısı)
    // rıhtım: taş duvar, korkuluk, rıhtım fenerleri ve deniz kapıları
    kutu(g, 170, 2.4, 16, 0, -0.4, -32, M.tas);
    korkulukDiz(g, -84, -39.6, 84, -39.6, 2.0, 1.0, 0.9);
    for (let x = -76; x <= 76; x += 19) fenerDirek(g, x, -37.5, 2.0);
    for (const sx of [-1, 1]) {   // Deniz Köşkleri: rıhtımın uçlarında, çadır çatılı, kemerli büyük pencereli
      const kx = sx * 64, kz = -32;
      kutu(g, 13, 1.2, 13, kx, 2.0, kz, M.tas); kutu(g, 11, 8.5, 11, kx, 3.2, kz, M.sarayCephe); kutu(g, 12.4, 0.8, 12.4, kx, 11.7, kz, M.beyaz);
      for (const [dx, dz] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) kutu(g, 1, 8.5, 1, kx + dx, 3.2, kz + dz, M.beyaz);
      const ct = new THREE.Mesh(new THREE.ConeGeometry(9.2, 5.5, 4), M.kursun); ct.rotation.y = PI / 4; ct.position.set(kx, 12.5 + 2.75, kz); g.add(ct);
      alem(g, kx, 18, kz, 0.8);
    }
    // arka bahçe: iki set, istinat duvarları, büyük havuz, Mermer Köşk ve Sarı Köşk
    kutu(g, 150, 3, 1.4, 0, 0, 30, M.krem);                                  // ana yapı ile bahçe arasındaki sınır
    kutu(g, 150, 0.4, 32, 0, 0, 46, M.cimenD);
    kutu(g, 150, 6, 2, 0, 0, 62, M.tas); korkulukDiz(g, -75, 61, 75, 61, 6, 1.0, 1.0);   // üst set duvarı
    kutu(g, 150, 0.4, 30, 0, 6, 78, M.cimenD);
    kutu(g, 46, 1, 20, 0, 6, 78, M.tas); kutu(g, 44, 0.3, 18, 0, 6.85, 78, M.havuz);   // büyük havuz (üst set)
    for (const sx of [-1, 1]) { kutu(g, 10, 0.5, 6, sx * 14, 0, 58, M.mermer); const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.5, 9), M.mermer); m.position.set(sx * 14, 3.1, 60); m.rotation.x = 0.6; g.add(m); }   // setler arası merdiven
    // Mermer (Ahır) Köşk: üst sette, havuzun batısında
    kutu(g, 14, 7, 10, -52, 6, 78, M.mermer); kutu(g, 15, 0.7, 11, -52, 13, 78, M.beyaz); const mk = new THREE.Mesh(kirmaCati(), M.kursun); mk.scale.set(14, 2.4, 10); mk.position.set(-52, 14.9, 78); g.add(mk);
    // Sarı Köşk: üst sette, havuzun doğusunda
    kutu(g, 12, 9, 12, 52, 6, 78, M.krem); kutu(g, 13, 0.7, 13, 52, 15, 78, M.beyaz); const sk = new THREE.Mesh(kirmaCati(), M.kizil); sk.scale.set(12, 3, 12); sk.position.set(52, 17.2, 78); g.add(sk);
    for (let x = -66; x <= 66; x += 11) { if (Math.abs(x) < 30) continue; selviDik(g, x, 36); }
    for (let x = -70; x <= 70; x += 14) selviDik(g, x, 90, 11);
    return { g, kati: [[66, UST + 1.1, 40, 0, 6], [13, 15, 13, -64, -32], [13, 15, 13, 64, -32], [170, 2, 16, 0, -32], [14, 14, 10, -52, 78], [12, 16, 12, 52, 78]] };
  }
  function topkapi() {
    // Topkapı Sarayı. Yerel eksen: avlular kuzeydoğuya (−z) sıralanır; −x batı (Harem, Haliç tarafı), +x doğu (mutfaklar, Marmara).
    // Kullanıcı (16 Ara 2026): "Topkapı Sarayı'na ayrı bir ehemmiyet veriyorum. Onu daha detaylı yapalım."
    // Plan: Bâb-ı Hümâyûn → 1. avlu (Aya İrini, Darphane) → Bâbüsselâm → 2. avlu (Divan, Adalet Kulesi, Dış Hazine, mutfaklar,
    // Has Ahırlar) → Bâbüssaâde → 3. avlu (Arz Odası, III. Ahmed Kütüphanesi, Ağalar Camii, Fatih Köşkü, Has Oda) → 4. avlu
    // (mermer sofa: Bağdat ve Revan köşkleri, İftariye, Sünnet Odası, havuz; Mecidiye Köşkü, Başlala Kulesi). Harem batıda.
    const g = new THREE.Group();
    const don = (k, a) => { k.rotation.y = a; return k; };
    const duvar = (x0, z0, x1, z1, h = 7) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; don(kutu(g, L, h, 2.2, mx, 0, mz, M.tas), a); don(kutu(g, L + 0.4, 0.6, 2.8, mx, h, mz, M.tasKoyu), a); };
    const yolT = (x0, z0, x1, z1, w = 4) => { const L = Math.hypot(x1 - x0, z1 - z0); don(kutu(g, L, 0.25, w, (x0 + x1) / 2, 0, (z0 + z1) / 2, M.tasKoyu), Math.atan2(-(z1 - z0), x1 - x0)); };
    const cimen = (x0, z0, x1, z1, y = 0) => kutu(g, Math.abs(x1 - x0), 0.18, Math.abs(z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, M.cimenD);
    const selvi = (x, z, h = 11, y = 0) => { silindir(g, 0.35, 0.45, 1.4, x, y, z, M.kutuk, 5); const k = new THREE.Mesh(new THREE.ConeGeometry(1.5, h, 7), M.selvi); k.position.set(x, y + 1.2 + h / 2, z); g.add(k); };
    const cinar = (x, z, r = 5) => { silindir(g, 0.6, 0.8, r * 1.2, x, 0, z, M.kutuk, 6); const t = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 6), M.cinar); t.position.set(x, r * 1.75, z); t.scale.y = 0.75; g.add(t); };
    const sutunlar = (x0, z0, x1, z1, h, ara = 3.5, r = 0.45, y = 0) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / ara)); for (let i = 0; i <= n; i++) silindir(g, r, r, h, x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, M.mermer, 8); };
    const sacak = (w, d, x, y, z, altin) => { kutu(g, w, 0.7, d, x, y, z, M.kursun); kutu(g, w - 0.3, 0.3, d - 0.3, x, y - 0.3, z, altin ? M.altin : M.beyaz); };
    const cati = (w, d, h, x, y, z) => { const c = new THREE.Mesh(kirmaCati(), M.kursun); c.scale.set(w, h, d); c.position.set(x, y + h / 2, z); g.add(c); };
    const baca = (x, y, z, h = 4) => { kutu(g, 1.2, h, 1.2, x, y, z, M.tas); kutu(g, 1.8, 0.5, 1.8, x, y + h, z, M.tasKoyu); };
    // kemerli kapı: mermer çerçeve, koyu açıklık, yarım daire kemer; yon kapının baktığı yön (0: +z)
    const kapi = (x, y0, z, w, h, yon, cerceve = M.mermer) => {
      const p = new THREE.Group(); p.position.set(x, y0, z); p.rotation.y = yon; g.add(p);
      kutu(p, w + 2.4, h + w / 2 + 1.4, 0.4, 0, 0, 0.15, cerceve); kutu(p, w, h, 0.5, 0, 0, 0.3, M.koyu);
      const k = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.5, 16, 1, false, PI / 2, PI), M.koyu); k.rotation.x = PI / 2; k.position.set(0, h, 0.3); p.add(k);
    };

    /* ---- Bâb-ı Hümâyûn (Saltanat Kapısı) ve 1. avlu (Alay Meydanı) ---- */
    // 22 Ara 2026 (öğretmen: "Aya İrini'nin yeri kaymış"): 1. avlu gerçeğinden kısaydı; Bâb-ı Hümâyun gerçek yerinden ≈100 m
    // içerideydi ve dış sur gerçek yerindeki Aya İrini'nin ortasından geçiyordu. Kapı OSM'deki yerine (Ayasofya'nın doğusu, III. Ahmed
    // Çeşmesi'nin arkası) taşındı, avlu uzadı; batı suru Aya İrini'yi içine alacak kadar açıldı.
    const BX = 25, BZ = 200;   // Bâb-ı Hümâyun (yerel)
    kutu(g, 32, 19, 15, BX, 0, BZ, M.beyaz); kutu(g, 33.5, 1.4, 16.5, BX, 19, BZ, M.tasKoyu);
    kapi(BX, 0, BZ + 7.5, 9, 11, 0); kapi(BX, 0, BZ - 7.5, 9, 11, PI);
    for (const sx of [-1, 1]) kapi(BX + sx * 11.5, 2.5, BZ + 7.5, 3, 6, 0, M.beyaz);   // yan nişler
    kutu(g, 12, 1.6, 0.4, BX, 16, BZ + 7.8, M.altin);   // kitabe ve tuğra kuşağı
    // Sur-u Sultânî: kapının iki yanından dış sur
    // batı suru: Ayasofya (2 kat büyük model) ile Aya İrini'nin arasından geçer, ikisine de değmez
    const BS = [[BX - 16, BZ], [8, 183], [-45, 182], [-75, 195], [-100, 195], [-100, 100]];
    for (let i = 1; i < BS.length; i++) sur(g, BS[i - 1][0], BS[i - 1][1], BS[i][0], BS[i][1], 9, 3, 0, M.tas); sur(g, -100, 100, -75, 80, 9, 3, 0, M.tas); sur(g, -75, 80, -75, 18, 9, 3, 0, M.tas);
    sur(g, BX + 16, BZ, 75, BZ, 9, 3, 0, M.tas); sur(g, 75, BZ, 75, 18, 9, 3, 0, M.tas);
    mazgalliKule(g, 4.5, 12, -100, 195, 0, M.tas, false); mazgalliKule(g, 4.5, 12, 75, BZ, 0, M.tas, false); mazgalliKule(g, 4, 11, -100, 100, 0, M.tas, false);
    yolT(BX, BZ - 8, 0, 26, 7);
    // Aya İrini artık ayrı, içi gezilir bir yapı (ayairini): avlunun batı yarısında, kendi yerinde kurulur.
    // Darphane-i Âmire (batı köşe) ve avlunun çınarları
    kutu(g, 22, 9, 14, -58, 0, 48, M.krem); cati(23, 15, 4, -58, 9, 48);
    for (const [x, z, r] of [[25, 125, 5.5], [38, 98, 6], [18, 68, 5], [46, 52, 6], [-12, 46, 5], [-30, 36, 5.5], [60, 120, 5], [58, 80, 5.5], [10, 100, 4.5]]) cinar(x, z, r);

    /* ---- Bâbüsselâm (Orta Kapı) ---- */
    kutu(g, 24, 14, 10, 0, 0, 20, M.beyaz); kutu(g, 25, 1, 11, 0, 14, 20, M.tasKoyu);
    for (let x = -10.5; x <= 10.6; x += 2.1) kutu(g, 1.1, 1.3, 10, x, 15, 20, M.beyaz);   // mazgallar
    for (const sx of [-1, 1]) { silindir(g, 5.5, 5.8, 22, sx * 13, 0, 20, M.beyaz, 8); silindir(g, 6, 6, 0.8, sx * 13, 22, 20, M.tasKoyu, 8); const k = new THREE.Mesh(new THREE.ConeGeometry(6.2, 17, 8), M.kursun); k.position.set(sx * 13, 22.8 + 8.5, 20); g.add(k); alem(g, sx * 13, 39.8, 20, 0.8); }
    kapi(0, 0, 25, 6, 8, 0); sacak(26, 9, 0, 11, 29.5); sutunlar(-12, 33.5, 12, 33.5, 11, 4, 0.5);

    /* ---- 2. avlu (Divan Meydanı) ---- */
    sur(g, -75, 15, -18.5, 15, 9, 3, 0, M.tas); sur(g, 18.5, 15, 75, 15, 9, 3, 0, M.tas);
    duvar(-65, 15, -65, -128, 8); sur(g, 72, 15, 72, -128, 9, 3, 0, M.tas); sur(g, 72, -128, 80, -140, 9, 3, 0, M.tas); sur(g, 80, -140, 80, -232, 9, 3, 0, M.tas);
    duvar(-65, -128, -11, -128); duvar(11, -128, 72, -128);
    // zemin: Bâbüssaâde'ye uzanan taş yol, Divan'a ve mutfaklara yollar, çimen parterler, selvi sıraları, çınarlar
    yolT(0, 15, 0, -125, 6); yolT(-3, 10, -40, -40); yolT(3, 10, 46, -20); yolT(-40, -46, -3, -110);
    cimen(-62, 12, -4, -125); cimen(4, 12, 46, -125);
    for (let z = 6; z >= -116; z -= 11) { selvi(-6.5, z); selvi(6.5, z); }
    for (const [x, z, r] of [[-22, -8, 5], [26, -40, 6], [30, -95, 5.5], [-20, -98, 5.5], [-12, -68, 4.5]]) cinar(x, z, r);
    // Has Ahırlar (batı, alçak)
    kutu(g, 16, 7, 28, -55, 0, -2, M.krem); cati(17, 29, 3, -55, 7, -2);
    // Kubbealtı (Divan-ı Hümâyûn): üç kubbe, avluya bakan altın yaldızlı geniş saçak
    kutu(g, 18, 11, 34, -54, 0, -42, M.beyaz); kutu(g, 19, 0.8, 35, -54, 11, -42, M.tasKoyu);
    for (const z of [-31, -42, -53]) { silindir(g, 5.6, 5.6, 1.4, -54, 11.8, z, M.beyaz, 16); kubbe(g, 5.4, -54, 13.2, z, M.kursun, 0.9, 16); }
    for (const z of [-30, -37, -47, -54]) kutu(g, 0.3, 4, 2.4, -44.9, 3, z, M.koyu);
    sacak(9, 38, -40.5, 10.5, -42, true); sutunlar(-36.8, -24, -36.8, -60, 10.5, 4);
    // Adalet Kulesi: taş gövde, pencereli köşk katı, sekizgen kasnak, kurşun külah
    { const tx = -63, tz = -63;
      kutu(g, 9, 27, 9, tx, 0, tz, M.tas); kutu(g, 10, 1, 10, tx, 27, tz, M.tasKoyu); kutu(g, 8, 9, 8, tx, 28, tz, M.beyaz);
      for (const [ax, az, ry] of [[0, 4.05, 0], [0, -4.05, 0], [4.05, 0, PI / 2], [-4.05, 0, PI / 2]]) for (const o of [-2.2, 0, 2.2]) kutu(g, 1.3, 4.6, 0.3, tx + ax + (ry ? 0 : o), 30.5, tz + az + (ry ? o : 0), M.koyu, ry);
      kutu(g, 9, 0.8, 9, tx, 37, tz, M.tasKoyu); silindir(g, 3.6, 3.6, 3, tx, 37.8, tz, M.beyaz, 8);
      const k = new THREE.Mesh(new THREE.ConeGeometry(4.3, 16, 8), M.kursun); k.position.set(tx, 40.8 + 8, tz); g.add(k); alem(g, tx, 56.8, tz, 0.9); }
    // Dış Hazine: sekiz kubbe
    kutu(g, 16, 9, 50, -57, 0, -95, M.tas);
    for (const x of [-61, -53]) for (const z of [-76, -88, -100, -112]) kubbe(g, 3.6, x, 9, z, M.kursun, 0.9, 12);
    // Saray mutfakları: on bölme, yirmi kubbe, kubbelerin tepesinde bacalar; avluya bakan revak
    kutu(g, 18, 9, 132, 59, 0, -55, M.tas);
    for (let i = 0; i < 10; i++) { const z = 8 - i * 13.2; for (const x of [54.5, 63.5]) { kubbe(g, 4.2, x, 9, z, M.kursun, 0.85, 12); silindir(g, 0.9, 1.1, 4.6, x, 12.2, z, M.tas, 8); silindir(g, 1.5, 1.5, 0.5, x, 16.8, z, M.tasKoyu, 8); const k = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 8), M.kursun); k.position.set(x, 18.1, z); g.add(k); } }
    sacak(5, 128, 47.5, 7, -55); sutunlar(46, 9, 46, -119, 7, 4);

    /* ---- Bâbüssaâde (Saadet Kapısı) ---- */
    kutu(g, 22, 12, 9, 0, 0, -131, M.beyaz); kapi(0, 0, -126.5, 6, 7, 0);
    kubbe(g, 4, 0, 12, -132, M.kursun, 0.9, 12);
    kutu(g, 34, 0.8, 14, 0, 11.6, -120, M.kursun); kutu(g, 34.3, 1, 0.4, 0, 10.8, -113, M.altin);
    sutunlar(-15.5, -114, 15.5, -114, 11.6, 3.9, 0.5);

    /* ---- 3. avlu (Enderun) ---- */
    duvar(-52, -128, -52, -232); duvar(-52, -232, 18, -232); duvar(34, -232, 80, -232);
    yolT(0, -136, 0, -228, 5); cimen(-34, -158, -5, -206); cimen(5, -158, 46, -206);
    // Arz Odası: dört yanı sütunlu, geniş saçaklı kırma çatı
    kutu(g, 20, 8, 14, 0, 0, -146, M.beyaz);
    for (const [x0, z0, x1, z1] of [[-12.5, -138, 12.5, -138], [-12.5, -154, 12.5, -154], [-12.5, -138, -12.5, -154], [12.5, -138, 12.5, -154]]) sutunlar(x0, z0, x1, z1, 8, 3.2);
    kutu(g, 30, 0.6, 22, 0, 8, -146, M.kursun); cati(26, 18, 5, 0, 8.6, -146);
    // III. Ahmed (Enderun) Kütüphanesi: mermer seki üstünde kubbeli köşk, önünde çeşme
    kutu(g, 18, 1.5, 18, 0, 0, -180, M.mermer); kutu(g, 12, 8, 12, 0, 1.5, -180, M.mermer); kutu(g, 13, 0.6, 13, 0, 9.5, -180, M.tasKoyu);
    kubbe(g, 5, 0, 10.1, -180, M.kursun, 0.9, 16);
    sacak(11, 4, 0, 8, -172); sutunlar(-4.5, -170.5, 4.5, -170.5, 6.5, 3, 0.4, 1.5); kutu(g, 3, 3, 1.2, 0, 0, -165, M.mermer);
    // Ağalar Camii (batı) ve minaresi; Enderun koğuşu
    kutu(g, 12, 10, 34, -44, 0, -170, M.krem); cati(12.5, 34.5, 4, -44, 10, -170); minare(g, -37, -190, 30, 1.1, 1);
    kutu(g, 10, 8, 18, -44, 0, -140, M.krem); cati(10.5, 18.5, 3, -44, 8, -140);
    // Seferli Koğuşu (doğu)
    kutu(g, 12, 9, 34, 62, 0, -146, M.krem); cati(12.5, 34.5, 3.5, 62, 9, -146);
    // Fatih Köşkü (Enderun Hazinesi): dört kubbe, denize bakan revak
    kutu(g, 14, 10, 52, 61, 0, -196, M.krem); for (const z of [-175, -189, -203, -217]) kubbe(g, 4.4, 61, 10, z, M.kursun, 0.9, 14);
    sacak(5, 54, 70.5, 9, -196); sutunlar(72.5, -170, 72.5, -222, 9, 3.5);
    // Has Oda (Mukaddes Emanetler): dört kubbe, avluya bakan saçak
    kutu(g, 32, 10, 18, -20, 0, -218, M.beyaz);
    for (const x of [-28, -12]) for (const z of [-213.5, -222.5]) kubbe(g, 4.2, x, 10, z, M.kursun, 0.9, 14);
    sacak(34, 5, -20, 9.5, -206.5, true); sutunlar(-35, -204.5, -5, -204.5, 9.5, 3.5);
    for (const [x, z, r] of [[-24, -194, 5], [30, -162, 5.5], [36, -200, 5], [-22, -160, 4.5]]) cinar(x, z, r);
    for (const z of [-160, -172, -196]) { selvi(-5, z, 9); selvi(5, z, 9); }

    /* ---- Harem (batı): koğuşlar, daireler, kubbeler ve bacalar ---- */
    sur(g, -130, -10, -65, -10, 10, 3, 0, M.tas); sur(g, -130, -10, -130, -228, 10, 3, 0, M.tas); sur(g, -130, -228, -60, -228, 10, 3, 0, M.tas);
    const HAREM = [   // [genişlik, derinlik, yükseklik, x, z, kubbe yarıçapı, kırma çatı, kubbe sayısı]
      [12, 16, 11, -74, -40, 4.5],        // Arabalar Kapısı ve Kubbeli Dolap
      [10, 46, 12, -80, -75, 0, 1],       // Kara Ağalar Taşlığı ve koğuşu
      [16, 30, 13, -98, -60, 0, 1],       // Cariyeler Taşlığı
      [14, 20, 12, -120, -38, 0, 1],      // Şehzadeler Mektebi
      [26, 24, 15, -104, -100, 4, 0, 3],  // Valide Sultan Dairesi
      [22, 22, 18, -80, -122, 9.5],       // Hünkâr Sofası
      [14, 14, 16, -104, -128, 6],        // III. Murad Has Odası
      [16, 10, 14, -86, -146, 3.6, 0, 2], // Çifte Kasırlar
      [12, 12, 13, -104, -150, 4.5],      // I. Ahmed Köşkü
      [30, 18, 15, -98, -182, 0, 1],      // Gözdeler Dairesi
      [12, 12, 12, -73, -178, 4.5],       // Kuşhane
      [16, 16, 13, -118, -205, 0, 1],     // Hastalar Taşlığı
    ];
    HAREM.forEach(([w, d, h, x, z, r, kc, n], i) => {
      kutu(g, w, h, d, x, 0, z, i % 2 ? M.krem : M.beyaz); kutu(g, w + 1, 0.8, d + 1, x, h, z, M.tasKoyu);
      for (let k = 0; k < 4; k++) kutu(g, 0.3, 2.6, 1.6, x + w / 2 + 0.05, h * 0.45, z - d / 2 + d * (k + 0.5) / 4, M.koyu);   // doğu cephesi pencereleri
      if (kc) { cati(w, d, 4, x, h + 0.8, z); baca(x - w / 4, h + 0.8, z + d / 4, 4.5); baca(x + w / 4, h + 0.8, z - d / 4, 4.5); }
      else if (n > 1) for (let k = 0; k < n; k++) kubbe(g, r, x + (k - (n - 1) / 2) * (w / n), h + 0.8, z, M.kursun, 0.9, 12);
      else { silindir(g, r * 1.03, r * 1.03, 1.2, x, h + 0.8, z, M.beyaz, 16); kubbe(g, r, x, h + 2, z, M.kursun, 0.9, 16); }
    });
    for (const [x, z] of [[-92, -88], [-88, -110], [-112, -116], [-95, -138], [-78, -160], [-110, -168]]) baca(x, 14, z, 5);
    cimen(-125, -15, -108, -28); for (const [x, z] of [[-114, -100], [-74, -100], [-90, -196], [-124, -150]]) selvi(x, z, 10);

    /* ---- 4. avlu: mermer sofa, köşkler, Lale Bahçesi ---- */
    sur(g, -60, -232, -60, -294, 8, 3, 0, M.tas); sur(g, -60, -294, 4, -294, 8, 3, 0, M.tas); sur(g, 4, -294, 36, -274, 8, 3, 0, M.tas); sur(g, 36, -274, 36, -232, 8, 3, 0, M.tas);
    kutu(g, 60, 3, 34, -28, 0, -258, M.tasKoyu); kutu(g, 59, 0.2, 33, -28, 3, -258, M.mermer);   // seki ve mermer döşeme
    cimen(-58, -277, 2, -291);   // Lale Bahçesi
    // kuzeydoğu terası: denize bakan surun içindeki taş set (zemin surun içinden kıyıya iner, bkz. kiyiPayi)
    for (const [x0, z0, x1, z1] of [[3, -232, 36, -274], [54, -138, 79, -232], [20, -210, 54, -232], [60, -112, 72, -138]]) kutu(g, x1 - x0, 0.3, z0 - z1, (x0 + x1) / 2, -0.12, (z0 + z1) / 2, M.tasKoyu);
    // havuz
    kutu(g, 12, 0.4, 6.4, -24, 3, -250, M.havuz);
    for (const [w, d, x, z] of [[13.4, 0.7, -24, -246.5], [13.4, 0.7, -24, -253.5], [0.7, 6.4, -30.35, -250], [0.7, 6.4, -17.65, -250]]) kutu(g, w, 0.7, d, x, 3, z, M.mermer);
    // Bağdat Köşkü: haç planlı, dört eyvanlı, sekizgen geniş saçak, sütun halkası, kubbe
    { const x = -45, z = -264, y = 3;
      kutu(g, 11, 8, 11, x, y, z, M.beyaz);
      for (const [ax, az] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) kutu(g, ax ? 3 : 6, 7, az ? 3 : 6, x + ax, y, z + az, M.beyaz);
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; silindir(g, 0.4, 0.4, 7.5, x + Math.cos(a) * 11.2, y, z + Math.sin(a) * 11.2, M.mermer, 8); }
      silindir(g, 12.8, 12.8, 0.6, x, y + 7.5, z, M.kursun, 8); silindir(g, 12.4, 12.4, 0.3, x, y + 7.2, z, M.altin, 8);
      silindir(g, 4.8, 4.8, 2.4, x, y + 8, z, M.beyaz, 16); kubbe(g, 5.2, x, y + 10.4, z, M.kursun, 0.95, 16); }
    // Revan Köşkü
    { const x = -14, z = -268, y = 3;
      kutu(g, 9, 7, 9, x, y, z, M.beyaz);
      for (const [cx, cz] of [[-7.5, -7.5], [7.5, -7.5], [-7.5, 7.5], [7.5, 7.5], [0, -7.5], [0, 7.5], [-7.5, 0], [7.5, 0]]) silindir(g, 0.4, 0.4, 7, x + cx, y, z + cz, M.mermer, 8);
      kutu(g, 17, 0.5, 17, x, y + 7, z, M.kursun); silindir(g, 3.8, 3.8, 1.5, x, y + 7.5, z, M.beyaz, 16); kubbe(g, 4.2, x, y + 9, z, M.kursun, 0.95, 16); }
    // Sünnet Odası ve İftariye (yaldızlı tunç çardak)
    kutu(g, 14, 7, 9, -6, 3, -248, M.beyaz); kubbe(g, 3.5, -6, 10, -248, M.kursun, 0.9, 12); sacak(16, 4, -6, 9.5, -242);
    { const x = -29, z = -271, y = 3;
      for (const [cx, cz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) silindir(g, 0.22, 0.22, 4.5, x + cx, y, z + cz, M.altin, 6);
      const k = new THREE.Mesh(new THREE.ConeGeometry(3, 1.8, 12), M.altin); k.position.set(x, y + 5.4, z); g.add(k); alem(g, x, y + 6.3, z, 0.5); }
    // Mecidiye Köşkü (19. yy, Marmara'ya bakar), Esvap Odası, Başlala Kulesi
    kutu(g, 26, 11, 12, 20, 0, -262, M.sarayCephe); kutu(g, 27, 1, 13, 20, 11, -262, M.beyaz); kutu(g, 25, 0.4, 11, 20, 12, -262, M.kursun);
    kutu(g, 14, 7, 8, 18, 0, -248, M.krem); cati(14.5, 8.5, 3, 18, 7, -248);
    kutu(g, 6, 15, 6, 30, 0, -238, M.tas); kutu(g, 6.8, 0.6, 6.8, 30, 15, -238, M.tasKoyu); cati(6.8, 6.8, 5, 30, 15.6, -238);
    for (const x of [-52, -40, -24, -10, -2]) selvi(x, -286, 9);

    // çarpışma kutuları (ayrıntılı parçalar otomatik kutulanır); alanlar: bina dikilmeyecek avlular (Sarayburnu sahil yolu dışarıda kalsın)
    return {
      g,
      kati: [[32, 20, 15, 0, 150], [24, 15, 10, 0, 20], [9, 57, 9, -63, -63], [18, 17, 34, -54, -42], [18, 14, 132, 59, -55], [22, 12, 9, 0, -131], [20, 13, 14, 0, -146],
        [14, 14, 52, 61, -196], [32, 14, 18, -20, -218], [60, 3, 34, -28, -258], [26, 12, 12, 20, -262], [22, 27, 22, -80, -122]],
      alanlar: TOPKAPI_ALAN,
    };
  }

  /* ---------- hisarlar ---------- */
  function rumelihisari() {
    // yerel −z deniz; kale yamaca doğru (+z) yükselir. Ana betik arazisi düzlendiği için kat kat seki kurulur.
    const g = new THREE.Group();
    const P = [[-110, -15], [110, -15], [100, 60], [40, 110], [-60, 120], [-110, 40]];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; sur(g, a[0], a[1], b[0], b[1], 14, 5, 0, M.hisar); }
    mazgalliKule(g, 12, 32, -105, -10, 0, M.hisar, true);   // Saruca Paşa (kuzey, kıyıda)
    mazgalliKule(g, 13, 34, 105, -10, 0, M.hisar, true);    // Halil Paşa (güney, kıyıda)
    // Zağanos Paşa (yamaçta, on iki köşeli)
    silindir(g, 13, 14, 28, -55, 0, 115, M.hisar, 12);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; kutu(g, 2, 1.6, 1.4, -55 + Math.cos(a) * 12.4, 28, 115 + Math.sin(a) * 12.4, M.hisar, -a); }
    for (const [x, z] of [[100, 60], [40, 110], [-110, 40]]) mazgalliKule(g, 5, 18, x, z, 0, M.hisar, false);
    silindir(g, 2.2, 2.2, 12, 0, 0, 40, M.tas, 10);   // cami minaresinin gövdesi
    // içerideki amfitiyatro basamakları
    for (let i = 0; i < 5; i++) kutu(g, 50 - i * 6, 1 + i * 1.2, 6, 10, 0, 30 + i * 6, M.tas);
    return { g, kati: [[24, 32, 24, -105, -10], [26, 34, 26, 105, -10], [28, 28, 28, -55, 115], [220, 14, 5, 0, -15]] };
  }
  function anadoluhisari() {
    const g = new THREE.Group();
    kutu(g, 10, 25, 10, 0, 0, 0, M.hisar);
    for (let i = 0; i < 4; i++) for (let s = -4; s <= 4; s += 2.7) { const [x, z] = i < 2 ? [s, i ? 4.6 : -4.6] : [i === 2 ? 4.6 : -4.6, s]; kutu(g, 1.4, 1.5, 1.4, x, 25, z, M.hisar); }
    const P = [[-22, -18], [22, -18], [24, 14], [-20, 20]];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; sur(g, a[0], a[1], b[0], b[1], 8, 3, 0, M.hisar); }
    for (const [x, z] of P) mazgalliKule(g, 3.5, 11, x, z, 0, M.hisar, false);
    return { g, kati: [[10, 26, 10, 0, 0], [46, 9, 3, 0, -18]] };
  }

  /* ---------- diğer ---------- */
  function kuleli() {
    const g = new THREE.Group();
    sarayBlok(g, 120, 28, 20, 0, 0, M.kuleliCephe);
    for (const sx of [-1, 1]) {
      kutu(g, 12, 32, 12, sx * 62, 0, -2, M.kuleliCephe); kutu(g, 13, 1, 13, sx * 62, 32, -2, M.beyaz);
      silindir(g, 4.5, 4.5, 6, sx * 62, 33, -2, M.krem, 8);
      const k = new THREE.Mesh(new THREE.ConeGeometry(5.4, 15, 8), M.kursun); k.position.set(sx * 62, 46.5, -2); g.add(k); alem(g, sx * 62, 54, -2, 0.8);
    }
    kutu(g, 160, 2.2, 12, 0, 0, -20, M.tas);
    return { g, kati: [[120, 22, 28, 0, 0], [12, 54, 12, -62, -2], [12, 54, 12, 62, -2]] };
  }
  function haydarpasa() {
    const g = new THREE.Group();
    kutu(g, 76, 24, 36, 0, 0, 0, M.garCephe);
    const c = new THREE.Mesh(kirmaCati(), M.kizil); c.scale.set(78, 8, 38); c.position.set(0, 28, 0); g.add(c);
    for (const sx of [-1, 1]) {
      silindir(g, 6.5, 6.5, 30, sx * 34, 0, -16, M.garCephe, 16);
      const k = new THREE.Mesh(new THREE.ConeGeometry(7.4, 13, 16), M.kizil); k.position.set(sx * 34, 36.5, -16); g.add(k);
    }
    kutu(g, 18, 30, 4, 0, 0, -18.5, M.garCephe);                             // orta alınlık
    const al = new THREE.Mesh(kirmaCati(), M.kizil); al.scale.set(18, 7, 4); al.position.set(0, 33.5, -18.5); g.add(al);
    kutu(g, 120, 2.2, 22, 0, 0, -30, M.tas);                                   // iskele
    for (let i = 0; i < 5; i++) kutu(g, 3, 1, 160, -24 + i * 12, 0, 100, M.koyu);   // raylar ve peronlar
    return { g, kati: [[76, 28, 36, 0, 0], [14, 43, 14, -34, -16], [14, 43, 14, 34, -16]] };
  }

  /* ---------- köprüler (harita ölçeğinde) ---------- */
  // Köprü yükseklikleri şehrin ölçek kuralına bağlıdır. Yatayda harita 1:10; simge yapılar (Galata, Ayasofya, Kız Kulesi:
  // olcek 0,25) gerçeğin 2,5 katı yüksek durur, gökdelenler 2 kat, tepeler 1,5 kat. Köprü kuleleri simge yapı sayılır: 2,5 kat.
  // Tabla, yollar ve gökdelenlerle aynı: 2 kat. Kullanıcı (16 Ara 2026): 3,2 katta 15 Temmuz Ayasofya'nın üstünden "başka
  // ülkedeki bir köprü gibi, direkleri abartılı" duruyordu; 2,4 iken de kısa bulmuştu. Üç köprü aynı kurala bağlı: 15 Temmuz
  // 165 m → 41 birim, FSM 110 m → 27,5 birim, Yavuz Sultan Selim 322 m → 80,5 birim (Çamlıca tepesi 39 birim).
  const KOPRU_DIKEY = 2.5, TABLA_DIKEY = 2.0, INIS_K = 0.35;
  let _inisM = null;
  function inisMalz() {   // sarı çember içinde H: helikopter pisti işareti
    if (_inisM) return _inisM;
    let tex = null;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      if (x) {
        x.fillStyle = '#2f3438'; x.beginPath(); x.arc(64, 64, 63, 0, PI * 2); x.fill();
        x.strokeStyle = '#ffd23f'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 54, 0, PI * 2); x.stroke();
        x.fillStyle = '#ffffff'; x.fillRect(38, 30, 14, 68); x.fillRect(76, 30, 14, 68); x.fillRect(52, 57, 24, 14);
        tex = new THREE.CanvasTexture(c); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      }
    } catch (e) { tex = null; }
    _inisM = new THREE.MeshStandardMaterial(tex ? { map: tex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 } : { color: '#ffd23f', roughness: 0.8 });
    return _inisM;
  }
  // İçine girilen yapılar (istanbul-ic.js): bunların kutuları iç mekânla birlikte yönetilir, otomatik kutu eklenmez.
  const IC_LI = new Set(['kapalicarsi', 'ayairini', 'beyazit', 'camlicakule', 'camlica', 'dolmabahce', 'galata', 'suleymaniye', 'sultanahmet', 'ayasofya', 'yenicami', 'ortakoy']);
  // Görünen her parçanın üstüne çarpışma kutusu: kati listesine girmemiş kuleler, köşkler, rıhtımlar, surlar.
  // Kullanıcı (15 Ara): "Beylerbeyi Sarayı'na girdim, yine çatıya ve zemine gömülme vardı ... başka binalarda varsa onu da hallet."
  const BILINEN = new Set(['BoxGeometry', 'BoxBufferGeometry', 'CylinderGeometry', 'CylinderBufferGeometry', 'ConeGeometry', 'ConeBufferGeometry', 'SphereGeometry', 'SphereBufferGeometry']);
  const _rc = new THREE.Raycaster(), _yon = new THREE.Vector3(0, -1, 0), _bas = new THREE.Vector3(), _hit = [], _k = new THREE.Vector3();
  function yuzeyKutu(o, bb, ad, KUTULAR) {   // parçanın üst yüzeyini hücre hücre aşağı ışınla ölçer, her hücreye o yükseklikte kutu koyar
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) { _k.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld); x0 = Math.min(x0, _k.x); x1 = Math.max(x1, _k.x); y0 = Math.min(y0, _k.y); y1 = Math.max(y1, _k.y); z0 = Math.min(z0, _k.z); z1 = Math.max(z1, _k.z); }
    const W = x1 - x0, D = z1 - z0; if (y1 - y0 < 0.12 || W * D < 0.1) return;
    const cs = Math.max(0.6, Math.sqrt(W * D / 48)), nx = Math.max(1, Math.ceil(W / cs)), nz = Math.max(1, Math.ceil(D / cs)), ax = W / nx, az = D / nz;
    _rc.far = y1 - y0 + 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      let ust = -1e9;
      for (const [fx, fz] of [[0.5, 0.5], [0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) {
        _bas.set(x0 + ax * (i + fx), y1 + 1, z0 + az * (j + fz)); _rc.set(_bas, _yon); _hit.length = 0; o.raycast(_rc, _hit);
        for (const h of _hit) if (h.point.y > ust) ust = h.point.y;
      }
      if (ust > y0 + 0.08) KUTULAR.push({ x0: x0 + ax * i, x1: x0 + ax * (i + 1), z0: z0 + az * j, z1: z0 + az * (j + 1), y0, ust, ad });
    }
  }
  function otoKutu(dis, id, ad, KUTULAR) {
    const ex = new THREE.Vector3(), ey = new THREE.Vector3(), ez = new THREE.Vector3(), m = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const bas = KUTULAR.length;
    dis.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.visible === false) return;
      const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
      const bb = geo.boundingBox; if (!isFinite(bb.min.x)) return;
      o.matrixWorld.extractBasis(ex, ey, ez);
      const sx = ex.length(), sy = ey.length(), sz = ez.length();
      if (sx < 1e-6 || sy < 1e-6 || sz < 1e-6) return;
      const t = geo.type, P = geo.parameters || {};
      if (Math.abs(ey.y) / sy < 0.98 || !BILINEN.has(t)) { yuzeyKutu(o, bb, ad, KUTULAR); return; }   // eğik ya da serbest biçimli parça: yüzeyi ışınla ölç
      const w = (bb.max.x - bb.min.x) * sx, d = (bb.max.z - bb.min.z) * sz;
      a.set(0, bb.min.y, 0).applyMatrix4(o.matrixWorld); b.set(0, bb.max.y, 0).applyMatrix4(o.matrixWorld);
      const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
      if (Math.max(w, d) < 0.3 || Math.min(w, d) < 0.1 || y1 - y0 < 0.12 || w * d < 0.06) return;   // alem, direk, ince süs
      m.set((bb.min.x + bb.max.x) / 2, 0, (bb.min.z + bb.max.z) / 2).applyMatrix4(o.matrixWorld);
      const th = Math.atan2(-ex.z, ex.x);
      const sivri = t === 'ConeGeometry' || (t === 'CylinderGeometry' && P.radiusTop < P.radiusBottom * 0.5);
      const kubbe = t === 'SphereGeometry';
      if (sivri || kubbe) {   // eğik yüzey: basamaklı kutular (dron eğimin üstünde, içine gömülmeden durur)
        const BAS = sivri ? [[1, 0.06], [0.8, 0.28], [0.55, 0.52], [0.3, 0.76]] : [[1, 0.3], [0.92, 0.45], [0.71, 0.7], [0.44, 0.9]];
        for (const [k, f] of BAS) I.donukKutuTam(KUTULAR, m.x, m.z, w * k * (kubbe ? 1 : 0.85), d * k * (kubbe ? 1 : 0.85), th, y0, y0 + (y1 - y0) * f, ad);
      } else I.donukKutuTam(KUTULAR, m.x, m.z, w, d, th, y0, y1, ad);
    });
    for (let j = bas; j < KUTULAR.length; j++) { KUTULAR[j].yapi = id; KUTULAR[j].oto = true; }
  }
  function kopruKur(sahne, KUTULAR, id, K) {
    I.KOPRU_DIKEY = KOPRU_DIKEY; I.INIS_K = INIS_K;
    const A = I.P(...K.a), B = I.P(...K.b);
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const s = 1 / I.OLCEK, hK = K.kule * s * (K.dikey || KOPRU_DIKEY), hT = K.tabla * s * (K.tablaDikey || TABLA_DIKEY), gen = K.gen * s * (K.genK || (K.tip === 'karma' ? 1.5 : 2)), yan = K.yan * s, KL = K.kalin || 1;
    const karma = K.tip === 'karma';
    const g = new THREE.Group();
    const nok = (t, o, y) => new THREE.Vector3(A[0] + ux * t + nx * o, y, A[1] + uz * t + nz * o);
    const aci = Math.atan2(-uz, ux);   // yerel x → köprü ekseni
    const parca = (w, h, d, t, o, y, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.copy(nok(t, o, y + h / 2)); k.rotation.y = aci; g.add(k); return k; };
    // iki nokta arasında kalın çubuk (kule bacağı): uçlar tam noktalara oturur, kopukluk kalmaz
    const _y = new THREE.Vector3(0, 1, 0);
    const cubuk = (p1, p2, k1, k2, m) => {
      const d = p2.clone().sub(p1), u = d.length();
      const c = new THREE.Mesh(new THREE.CylinderGeometry(k2, k1, u, 4), m);
      c.geometry.rotateY(PI / 4);
      c.position.copy(p1).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(_y, d.normalize());
      g.add(c); return c;
    };
    // tabla: ana açıklık + yan açıklıklar; uçlarda araziye kavuşana kadar viyadük
    let t0 = -yan, t1 = L + yan;
    const yer = (t) => I.zemin(A[0] + ux * t, A[1] + uz * t).y;
    while (t0 > -yan - 160 && yer(t0) < hT - 0.8) t0 -= 2;
    while (t1 < L + yan + 160 && yer(t1) < hT - 0.8) t1 += 2;
    const TL = t1 - t0;
    (I.KOPRU_TABLA = I.KOPRU_TABLA || []).push({ x: A[0], z: A[1], ux, uz, t0, t1, g: gen / 2 });   // çizilen tablanın dikdörtgeni (istanbul-otoyol.js)
    parca(TL, 0.9 * KL, gen, (t0 + t1) / 2, 0, hT - 0.9 * KL, M.kopru);
    parca(TL, 0.06, gen * 0.86, (t0 + t1) / 2, 0, hT + 0.0, M.asfalt);
    parca(TL, 0.08, 0.25, (t0 + t1) / 2, 0, hT, M.kopru);   // orta refüj
    for (const o of [-1, 1]) parca(TL, 0.45, 0.14, (t0 + t1) / 2, o * gen / 2, hT, M.kopruKoyu);   // korkuluk
    for (let t = t0 + 4; t < t1; t += 9) { if (t > -yan + 2 && t < L + yan - 2) continue; const y0 = yer(t); if (hT - y0 > 1) parca(1.4, hT - y0, gen * 0.6, t, 0, y0, M.kopru); }   // viyadük ayakları
    // kuleler
    const tepe = (o) => karma ? o * 1.1 : o * gen * 0.5;      // kablonun kuleye bağlandığı yan konum
    const kule = (t) => {
      const y0 = Math.min(0, yer(t));
      if (karma) {   // A biçimli: iki bacak tabanda açılır, tepede birleşir; tabla bacakların arasından geçer
        const taban = gen * 0.82, tY = hK;
        for (const o of [-1, 1]) cubuk(nok(t, o * taban, y0), nok(t, o * 1.1, tY), 1.5, 1.0, M.kopru);
        const yanAt = (y) => taban + (1.1 - taban) * (y - y0) / (tY - y0);   // bacağın o yükseklikteki yan konumu
        parca(2.2, 1.6, yanAt(hT - 2.4) * 2 + 1.6, t, 0, hT - 2.4, M.kopru);   // tablayı taşıyan kiriş: iki bacağa değer
        parca(2.0, 2.4, yanAt(hK * 0.72) * 2 + 1.4, t, 0, hK * 0.72, M.kopru);   // üst bağ kirişi
        parca(2.4, hK * 0.1, 3.2, t, 0, hK * 0.95, M.kopru);   // birleşik tepe
      } else {
        for (const o of [-1, 1]) cubuk(nok(t, o * gen * 0.5, y0), nok(t, o * gen * 0.5, hK), 1.15 * KL, 0.95 * KL, M.kopru);
        for (const f of [0.38, 0.7, 0.98]) parca(1.3 * KL, 1.3 * KL, gen + 1.6 * KL, t, 0, hK * f - 1.3 * KL, M.kopru);
      }
      parca(6, 1.4 - y0, gen * (karma ? 1.9 : 1) + 5, t, 0, y0 - 0.7, M.tasKoyu);   // temel
      if (karma) { KUTULAR.push(kutuNokta(nok(t, 0, 0), 1.6, hK * 0.6, hK * 1.05, 'kule')); for (const o of [-1, 1]) for (const f of [0, 0.3]) KUTULAR.push(kutuNokta(nok(t, o * (gen * 0.82 * (1 - f) + 1.1 * f), 0), 1.4, 0, hK * (f + 0.35), 'kule')); }
      else for (const o of [-1, 1]) KUTULAR.push(kutuNokta(nok(t, o * gen * 0.5, 0), 1.2, 0, hK, 'kule'));
      // herkese açık iniş sekisi: kule tepesinde H işaretli pist (dron buraya konabilir)
      const pY = karma ? hK * 1.05 : hK, pW = karma ? 3.4 : gen + 2.2, pD = karma ? 3.2 : 3.0;
      parca(pD, INIS_K, pW, t, 0, pY, M.kopruKoyu);
      { const nS = Math.ceil((pW - 1.5) / 1.0) + 1; for (const dt of [-pD / 2 + 0.75, 0, pD / 2 - 0.75]) for (let i = 0; i < nS; i++) KUTULAR.push(kutuNokta(nok(t + dt, -pW / 2 + 0.75 + (pW - 1.5) * i / (nS - 1), 0), 0.75, pY - 0.3, pY + INIS_K, 'kule')); }
      inis.push({ p: nok(t, 0, pY + INIS_K + 0.015), pW, pD });
    };
    const inis = [];
    kule(0); kule(L);
    // iniş işaretleri ve uçuş ikaz lambaları (birleştirmenin dışında tutulur)
    const pistG = new THREE.Group();
    for (const q of inis) {
      const isaret = new THREE.Mesh(new THREE.CircleGeometry(Math.min(1.2, q.pD * 0.42), 28), inisMalz());
      isaret.rotation.set(-PI / 2, 0, aci + PI / 2); isaret.position.copy(q.p); pistG.add(isaret);
      for (const o of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M.ikaz || (M.ikaz = new THREE.MeshBasicMaterial({ color: '#ff3b2f' }))); l.position.copy(nok((q.p.x - A[0]) * ux + (q.p.z - A[1]) * uz, o * (q.pW / 2 - 0.25), q.p.y + 0.16)); pistG.add(l); }
    }
    // ana kablolar: kule tepesinden kule tepesine sarkar, yan açıklıklarda karadaki ankraja iner
    const kabloO = gen * 0.48;
    const anaY = (t) => { const u = t / L * 2 - 1; return hT + 1.0 + (hK * 0.97 - hT - 1.0) * u * u; };
    const anaO = (t) => { if (!karma) return kabloO; const v = 1 - Math.abs(t / L * 2 - 1); return 1.1 + (kabloO - 1.1) * Math.min(1, v * 2.5); };
    const kabloNok = (o) => {
      const pts = [], ank = -yan * 0.95;
      for (let i = 0; i <= 14; i++) { const t = ank * (1 - i / 14); pts.push(nok(t, o * (karma ? kabloO + (1.1 - kabloO) * i / 14 : kabloO), hT + 0.4 + (hK * 0.97 - hT - 0.4) * (i / 14) ** 1.25)); }
      for (let i = 1; i < 60; i++) { const t = L * i / 60; pts.push(nok(t, o * anaO(t), anaY(t))); }
      for (let i = 0; i <= 14; i++) { const t = L + (-ank) * i / 14; pts.push(nok(t, o * (karma ? 1.1 + (kabloO - 1.1) * i / 14 : kabloO), hT + 0.4 + (hK * 0.97 - hT - 0.4) * (1 - i / 14) ** 1.25)); }
      return pts;
    };
    for (const o of [-1, 1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kabloNok(o)), 120, 0.26 * KL, 6, false), M.kablo));
    // askılar ve eğik askılar
    const cizgi = [];
    for (const o of [-1, 1]) {
      if (karma) {
        for (let t = L * 0.25; t < L * 0.75; t += 2.4) cizgi.push(nok(t, o * anaO(t), anaY(t)), nok(t, o * kabloO, hT));
        for (const T of [0, L]) {
          const ic = T === 0 ? 1 : -1;
          for (let i = 1; i <= 18; i++) {
            const ust = nok(T, o * 1.1, hK * (0.62 + 0.3 * i / 18));
            cizgi.push(ust, nok(T - ic * i * yan * 0.9 / 18, o * kabloO, hT));        // yan açıklık
            cizgi.push(ust, nok(T + ic * i * L * 0.27 / 18, o * kabloO, hT));         // ana açıklığın kenarı
          }
        }
      } else {
        for (let t = 2; t < L - 1; t += 2.6) cizgi.push(nok(t, o * kabloO, anaY(t)), nok(t, o * kabloO, hT + 0.3));
      }
    }
    const cg = new THREE.BufferGeometry().setFromPoints(cizgi);
    const cm = new THREE.LineBasicMaterial({ color: '#c3c8cd' }); g.add(new THREE.LineSegments(cg, cm));
    // gece: kablo boyunca ışıklar (köprü gece renkli aydınlatılır)
    const isikM = new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#9fd0ff', emissiveIntensity: 0 });
    if (I.ctx.GECE) I.ctx.GECE.malz.push([isikM, 1.8]);
    const ip = []; for (const o of [-1, 1]) for (const p of kabloNok(o).filter((_, i) => i % 3 === 0)) ip.push(p);
    const ig = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 6, 4), isikM, ip.length); const ob = new THREE.Object3D();
    ip.forEach((p, i) => { ob.position.copy(p); ob.updateMatrix(); ig.setMatrixAt(i, ob.matrix); }); g.add(ig);
    const ayrik = g.children.filter((c) => c.isLineSegments || c.isInstancedMesh);
    const b = I.birlestir(g, false); b.add(...ayrik); sahne.add(b); sahne.add(pistG);
    // GECE IŞIK ŞÖLENİ: kablolar, askılar, kuleler ve tabla kenarı boyunca LED noktaları (renkleri isikAdim'de akar)
    if (window.IST_GECE) {
      const P = [], U = [], Hh = [], K2 = [];
      const nokta = (v, u, tur) => { P.push(v.x, v.y, v.z); U.push(u); Hh.push(v.y / hK); K2.push(tur); };
      for (const o of [-1, 1]) { const e = new THREE.CatmullRomCurve3(kabloNok(o)).getSpacedPoints(420); for (const v of e) { const t = (v.x - A[0]) * ux + (v.z - A[1]) * uz; nokta(v, t / L, 0); } }
      for (let i = 0; i + 1 < cizgi.length; i += 2) { const a = cizgi[i], c = cizgi[i + 1]; for (let j = 0; j <= 9; j++) { const v = a.clone().lerp(c, j / 9); const t = (v.x - A[0]) * ux + (v.z - A[1]) * uz; nokta(v, t / L, 1); } }
      for (const T of [0, L]) for (const o of [-1, 1]) for (let j = 0; j <= 36; j++) { const y = hK * j / 36, oo = karma ? o * (gen * 0.82 * (1 - y / hK) + 1.1 * (y / hK)) : o * gen * 0.5; nokta(nok(T, oo * (karma ? 1 : 1.02), y), T / L, 2); }
      for (let t = t0; t <= t1; t += 0.8) for (const o of [-1, 1]) nokta(nok(t, o * gen * 0.5, hT + 0.15), t / L, 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const renk = new THREE.Float32BufferAttribute(new Float32Array(P.length), 3); renk.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('color', renk);
      const mt = IST_GECE.malzeme({ boy: 0.75, min: 2.2, max: 10, parlak: 1.5, uzakSon: 4000 });
      const pts = new THREE.Points(geo, mt); pts.frustumCulled = false; pts.renderOrder = 3; pts.onBeforeRender = IST_GECE.olcekGuncelle(mt); pts.userData.dinamik = true; pts.visible = false;
      sahne.add(pts); if (I.ctx.GECE) I.ctx.GECE.nesne.push(pts);
      SOV.push({ id, pts, renk, u: Float32Array.from(U), h: Float32Array.from(Hh), k: Uint8Array.from(K2) });
    }
    // tabla çarpışması: eksen boyunca küçük kutular (üstüne inilebilir)
    // dört sıra küçük kare: tablanın kenarına inen dron da tablanın üstünde durur (eski tek sıra kenarlarda boşluk bırakıyordu)
    { const hc = gen / 8 * (Math.abs(ux) + Math.abs(uz)); for (let t = t0 + gen / 8; t < t1; t += gen / 4) for (const o of [-3, -1, 1, 3]) KUTULAR.push(kutuNokta(nok(t, o * gen / 8, 0), hc, hT - 0.9, hT + 0.06, 'kopru')); }
    // araç trafiği için şeritler: tabla üstü, sağdan akış
    I.YOLLAR = I.YOLLAR || [];
    const serit = (o, yon) => { const pts = []; for (let t = t0; t <= t1; t += 6) pts.push([A[0] + ux * t + nx * o, hT + 0.06, A[1] + uz * t + nz * o]); return yon > 0 ? pts : pts.reverse(); };
    for (const o of [0.18, 0.34]) { I.YOLLAR.push({ pts: serit(gen * o, 1), yog: 1.0, kopru: true }); I.YOLLAR.push({ pts: serit(-gen * o, -1), yog: 1.0, kopru: true }); }
  }
  const kutuNokta = (p, r, y0, ust, ad) => ({ x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r, y0, ust, ad });

  /* ---------- 2. aşama: yeni yapılar ---------- */
  // klasik Osmanlı camisi: kare harim, merkezî kubbe, isteğe bağlı yarım kubbeler, avlu, minareler
  function klasikCami(o) {
    const g = new THREE.Group(), W = o.w, R = o.r;
    kutu(g, W, o.h, W, 0, 0, 0, o.duvar || M.camiDuvar);
    kasnak(g, R * 1.04, R * 0.35, 0, o.h + (o.yarim ? R * 0.35 : 0), 0, o.kasnakM || M.tas);
    const kb = o.h + (o.yarim ? R * 0.35 : 0) + R * 0.35;
    kubbe(g, R, 0, kb, 0, M.kursun, o.yassi || 1);
    const YY = [[0, -R, PI], [0, R, 0], [-R, 0, -PI / 2], [R, 0, PI / 2]], YAR = o.yarimSec ? o.yarimSec.map((i) => YY[i]) : YY.slice(0, o.yarim || 0);   // yarimSec: hangi yönlerde yarım kubbe var (0 kıble, 1 giriş, 2 sol, 3 sağ)
    for (const [x, z, a] of YAR) yarimKubbe(g, R, x, o.h + R * 0.35, z, a, M.kursun);
    if (o.yarim) kutu(g, R * 2.1, R * 0.35, R * 2.1, 0, o.h, 0, M.tas);
    const AV = o.avluAc ? avlu(g, W, W * 0.85, 0, W * 0.93, o.avluH || o.h * 0.45, W / 22, o.avluAc) : o.avlu ? avlu(g, W, W * 0.85, 0, W * 0.93, o.h * 0.45, W / 22) : null;
    if (o.avluAc) kutu(g, W - 2, 0.12, W * 0.85 - 2, 0, 0.02, W * 0.93, M.doseme);   // içi gezilen avlunun mermer döşemesi
    if (o.revak) { kutu(g, W, o.h * 0.55, W * 0.28, 0, 0, W * 0.64, M.tas); for (let x = -W / 2 + W / 10; x < W / 2; x += W / 5) kubbe(g, W / 12, x, o.h * 0.55, W * 0.64, M.kursun, 0.8, 10); }
    for (const [x, z, H, n] of o.minareler) minare(g, x, z, H, o.minareR || W / 22, n, 0, o.minareM);
    // maket görünümünden çıkarmak için mimari ayrıntılar (kullanıcı, 7 Ara 2026: "Fatih maket gibi duruyor")
    const ky = o.h + (o.yarim ? R * 0.35 : 0);   // kasnak tabanı
    // kasnak pencereleri: kubbenin eteğinde ışık şeridi (kubbe ışıktan bir taç üstünde durur)
    const pn = Math.max(12, Math.round(R * 1.6));
    if (!o.sagirKasnak) for (let i = 0; i < pn; i++) { const a = i / pn * PI * 2, k = kutu(g, R * 0.16, R * 0.2, 0.3, Math.cos(a) * R * 1.05, ky + R * 0.07, Math.sin(a) * R * 1.05, M.cam); k.rotation.y = -a + PI / 2; }
    // saçak: duvarın üstünde taşan mermer silme
    kutu(g, W + 1.2, 0.7, W + 1.2, 0, o.h - 0.7, 0, M.beyaz);
    if (W >= 28) {
      // ağırlık kuleleri: kubbenin itkisini karşılayan, tepesi küçük kubbeli kuleler
      const ak = R * 1.05;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { silindir(g, R * 0.16, R * 0.18, R * 0.5, sx * ak, ky, sz * ak, M.tas, 8); kubbe(g, R * 0.17, sx * ak, ky + R * 0.5, sz * ak, M.kursun, 1, 10); }
      // payandalar: yan duvarlar boyunca dışa taşan destek ayakları
      const pa = Math.max(3, Math.round(W / 12));
      for (let i = 0; i <= pa; i++) { const t = -W / 2 + W * i / pa; for (const sx of [-1, 1]) kutu(g, 1.6, o.h * 0.92, 2.2, sx * (W / 2 + 0.8), 0, t * 0.92, M.tasKoyu); }
      // yarım kubbelerin eteğinde küçük pencereler
      for (const [x, z, a] of YAR) for (let i = -2; i <= 2; i++) { const yon = a + i * 0.32, k = kutu(g, R * 0.12, R * 0.14, 0.3, x + Math.sin(yon) * R * 0.98, o.h + R * 0.36, z + Math.cos(yon) * R * 0.98, M.cam); k.rotation.y = yon; }
    }
    const zf = o.avlu ? W * 1.36 : o.revak ? W * 0.8 : W;
    if (o.avluAc) {   // içi gezilen cami: avlu kapısı açık; avlu duvarları ve revaklar iç mekânla birlikte istanbul-ic.js'te çarpışır, burada yalnız harim, kubbe çekirdeği ve şadırvan
      const [sx, sz, sr, sh] = AV.sadirvan;
      const r = { g, kati: [[W, o.h, W, 0, 0], [R * 2, kb + R, R * 2, 0, 0], [sr * 2 + 0.2, sh + 0.1, sr * 2 + 0.2, sx, sz]], zf, avluKapi: [0, W * 0.93 + W * 0.425] };
      if (o.sundurma) {   // son cemaat yeri: harimin önünde sütunlu, küçük kubbeli sundurma (ortası kapıya açık)
        const { d, H, bosluk } = o.sundurma, zc = W / 2 + d / 2, zs = W / 2 + d - 0.5, n = 5, ad = W / n;
        kutu(g, W, 0.5, d, 0, H - 0.5, zc, M.tas);
        for (let i = 0; i < n; i++) kubbe(g, Math.min(d, ad) * 0.4, -W / 2 + ad * (i + 0.5), H, zc, M.kursun, 0.8, 10);
        for (let i = 0; i <= n; i++) { const x = -W / 2 + 0.5 + (W - 1) * i / n; if (Math.abs(x) < bosluk) continue; silindir(g, 0.45, 0.5, H - 0.5, x, 0, zs, M.mermer || M.tas, 8); }   // çarpışma kutusu yok: harita kutusu en az 1 birim olur, son cemaat yerini kapatırdı
      }
      return r;
    }
    return { g, kati: [[W, o.h, W, 0, 0], [R * 2, kb + R, R * 2, 0, 0]].concat(o.avlu ? [[W, o.h * 0.45, W * 0.85, 0, W * 0.93]] : []), zf };
  }
  const fatih = () => klasikCami({ w: 60, h: 24, r: 13, yarim: 4, avlu: true, avluAc: FATIH_AVLU, minareler: [[-31, 31, 62, 2], [31, 31, 62, 2]] });
  const yavuzselim = () => klasikCami({ w: 34, h: 22, r: 16.2, yassi: 0.95, avlu: true, avluAc: YAVUZ_AVLU, minareler: [[-18, 18, 52, 1], [18, 18, 52, 1]] });
  // Şehzade (Mimar Sinan'ın "çıraklık eseri", 1548): merkez kubbe dört yarım kubbe ve dört fil ayağıyla taşınır, iki minare çift şerefeli
  const sehzade = () => klasikCami({ w: 38, h: 20, r: 9.5, yarim: 4, avlu: true, avluAc: SEHZADE_AVLU, minareler: [[-20.5, 20.5, 56, 2], [20.5, 20.5, 56, 2]] });
  // Beyazıt (1506): kıble ekseninde iki yarım kubbe, iki yanda kubbeli tabhane kanatları, minareler kanatların uçlarında (aralarında ≈80 m)
  function beyazitcami() {
    const r = klasikCami({ w: 38, h: 20, r: 8.4, yarim: 2, avlu: true, avluAc: BEYAZIT_AVLU, minareler: [[-33.4, -8.5, 52, 1], [33.4, -8.5, 52, 1]] });
    for (const sx of [-1, 1]) {
      kutu(r.g, 13, 13, 21, sx * 25.5, 0, -8.5, M.camiDuvar); kutu(r.g, 13.8, 0.6, 21.8, sx * 25.5, 12.4, -8.5, M.beyaz);
      for (const z of [-14, -3]) for (const x of [21.8, 29.2]) kubbe(r.g, 3.2, sx * x, 13, z, M.kursun, 0.85, 12);
      r.kati.push([13, 13, 21, sx * 25.5, -8.5]);
    }
    return r;
  }
  // Nuruosmaniye (1755): İstanbul'un ilk barok camisi; tek büyük kubbe (25,75 m) dört büyük kemere oturur, iki minare çift şerefeli
  const nuruosmaniye = () => klasikCami({ w: 32, h: 18, r: 12.9, avlu: true, avluAc: NURU_AVLU, minareler: [[-17.5, 17.5, 50, 2], [17.5, 17.5, 50, 2]], minareM: M.beyaz });
  // Laleli (1763): III. Mustafa'nın barok camisi; kubbe sekiz ayağa oturur, altında dükkânlı yüksek bir sekinin üstündedir
  const laleli = () => klasikCami({ w: 26, h: 16, r: 7.2, avlu: true, avluAc: LALELI_AVLU, minareler: [[-14, 14, 42, 1], [14, 14, 42, 1]], minareM: M.beyaz });
  // Mihrimah Sultan, Üsküdar (İskele Camii; Sinan, 1548): kubbe (dış çap ≈11,4 m) kıble ve iki yanda üç yarım kubbeyle genişler; önde geniş son cemaat yeri, meydanda büyük şadırvan
  const mihrimah = () => klasikCami({ w: 24, h: 15, r: 6, yarim: 3, yarimSec: [0, 2, 3], avlu: true, avluAc: MIHRIMAH_U_AVLU, avluH: 2.4, sundurma: { d: 5, H: 8, bosluk: 3.4 }, minareler: [[-13, 13, 44, 2], [13, 13, 44, 2]] });
  // Şemsi Paşa (Sinan, 1580): kıyıda küçük tek kubbe (dış çap ≈8,2 m), güneybatı köşesinde tek şerefeli minare; L biçimli medresenin revaklarıyla avlu
  const semsipasa = () => klasikCami({ w: 14, h: 9, r: 4.3, avlu: true, avluAc: SEMSI_AVLU, minareler: [[7.9, -7.9, 26, 1]], minareR: 0.9 });
  // Yeni Valide, Üsküdar (1708–1710): sekizgen tabanlı tek kubbe, iki çift şerefeli minare; ağaçlı avluda sekizgen şadırvan
  const yenivalide = () => klasikCami({ w: 24, h: 15, r: 7.4, avlu: true, avluAc: YENIVALIDE_AVLU, avluH: 3, sundurma: { d: 4.6, H: 7, bosluk: 3.4 }, minareler: [[-13, 13, 44, 2], [13, 13, 44, 2]] });
  // Atik Valide (Sinan, 1571–1586): kubbe (≈12,7 m) altıgen düzende yarım kubbelere oturur, iki yanda kubbeli bölümler; revaklı geniş avlu, iki minare
  const atikvalide = () => klasikCami({ w: 30, h: 16, r: 6.6, yarim: 3, yarimSec: [0, 2, 3], avlu: true, avluAc: ATIKVALIDE_AVLU, minareler: [[-16.5, 16.5, 46, 1], [16.5, 16.5, 46, 1]] });
  // Çinili Camii (Kösem Sultan, 1640): kare harim tek kubbe (iç çap ≈9 m), tek minare; içi baştan sona Kütahya çinisi; duvarla çevrili, şadırvanlı avlu
  const cinili = () => klasikCami({ w: 14, h: 10, r: 5, avlu: true, avluAc: CINILI_AVLU, avluH: 2.6, minareler: [[8.2, 6.2, 28, 1]], minareR: 0.9 });
  // Kılıç Ali Paşa (1580): kıble ekseninde iki yarım kubbe (Ayasofya gibi), tek minare, revaklı avlu
  const kilicalipasa = () => klasikCami({ w: 30, h: 18, r: 6.4, yarim: 2, avlu: true, avluAc: KILIC_AVLU, minareler: [[16.5, 16.5, 48, 1]] });
  // Küçük Ayasofya (536): kare gövde içinde sekizgen kubbe, tek minare, medreseli avlu
  function ayairini() {
    // Aya İrini (Hagia Eirene): Konstantin döneminin kilisesi 532'deki Nika ayaklanmasında yandı, Justinianus 548'de tuğladan yeniden
    // yaptırdı; 740 depreminden sonra V. Konstantin onarttı. Fetihten sonra saray avlusunda kaldı, camiye çevrilmedi: yeniçerilerin
    // cephanesi (Cebehane), sonra müze oldu; bugün müze ve konser salonu. Yerel eksen: −z doğu (apsis), +z batı (narteks, atriyum).
    // İç mekân istanbul-ic.js'te (TARIF.ayairini): duvarlar, kubbeler ve kapılar buradaki ölçülerle örtüşür.
    const g = new THREE.Group(), T = M.tugla;
    const porfir = I.malz('#6b2c35', { roughness: 0.45 });
    const don = (k, a) => { k.rotation.y = a; return k; };
    // gövde: nef, yan nefler ve üstlerindeki galeriler; düz kurşun dam
    kutu(g, 33.4, 22.4, 48.35, 0, 0, 7.825, T);
    kutu(g, 34.2, 0.6, 49.1, 0, 22.4, 7.825, M.kursun);
    kutu(g, 34.4, 0.5, 49.3, 0, 21.8, 7.825, M.tasKoyu);   // saçak silmesi
    // narteks (batı giriş holü), daha alçak
    kutu(g, 33.4, 12, 7.7, 0, 0, 35.85, T);
    kutu(g, 34.2, 0.6, 8.3, 0, 12, 35.85, M.kursun);
    // ana kubbe: 20 pencereli kasnak, 15 m çap, tepesi 35 m (alemsiz, kurşun kaplı)
    kasnak(g, 8.3, 5.3, 0, 22, 0, M.ayasofyaKasnak, 20);
    { const k = new THREE.Mesh(uvOlcek(new THREE.SphereGeometry(8.6, 40, 14, 0, PI * 2, 0, PI / 2), dilim(8.6), 2), M.kursun); k.scale.y = 0.88; k.position.set(0, 27.2, 0); g.add(k); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; don(kutu(g, 1.6, 4.6, 2.2, Math.sin(a) * 8.6, 22.4, Math.cos(a) * 8.6, T), a); }   // kasnak payandaları
    // batıdaki alçak, basık kubbe (elipse yakın tonoz)
    silindir(g, 7.2, 7.4, 1.2, 0, 22.4, 24, T, 24);
    { const k = new THREE.Mesh(uvOlcek(new THREE.SphereGeometry(7.3, 32, 10, 0, PI * 2, 0, PI / 2), dilim(7.3), 1), M.kursun); k.scale.y = 0.5; k.position.set(0, 23.5, 24); g.add(k); }
    // apsis: içi yarım daire, dışı üç yüzlü; kurşun yarım külah
    { const ap = new THREE.Mesh(uvOlcek(new THREE.CylinderGeometry(9.2, 9.2, 19.5, 3, 1, false, PI / 2, PI), 2, 1.2), T); ap.position.set(0, 9.75, -16.2); g.add(ap);
      const ku = new THREE.Mesh(new THREE.ConeGeometry(9.7, 2.6, 3, 1, false, PI / 2, PI), M.kursun); ku.position.set(0, 19.5 + 1.3, -16.2); g.add(ku);
      for (const a of [PI * 2 / 3, PI, PI * 4 / 3]) for (const [y0, h] of [[3, 5.5], [11, 5.5]]) {
        const n = 8.03; don(kutu(g, 2.2, h, 0.3, Math.sin(a) * n, y0, -16.2 + Math.cos(a) * n, M.cam), a);
        don(kutu(g, 2.8, 0.35, 0.5, Math.sin(a) * n, y0 + h, -16.2 + Math.cos(a) * n, M.tasKoyu), a);
      } }
    // yan cepheler: payandalar, iki sıra kemerli pencere (yan nef ve galeri)
    for (const sx of [-1, 1]) {
      for (let z = -14; z <= 30; z += 8.8) kutu(g, 1.2, 21.6, 1.4, sx * 17.2, 0, z, T);
      for (let z = -9.6; z <= 27; z += 8.8) for (const [y0, h] of [[3.2, 4.4], [11.4, 4.8], [17.6, 3]]) {
        kutu(g, 0.3, h, 2.6, sx * 16.75, y0, z, M.cam); kutu(g, 0.5, 0.35, 3.2, sx * 16.8, y0 + h, z, M.tasKoyu);
      }
      kutu(g, 0.4, 0.5, 48.4, sx * 16.8, 10, 7.825, M.tasKoyu);   // galeri katı silmesi
    }
    // batı cephesi (narteksin önü): üç mermer çerçeveli kapı, üstte pencereler
    for (const [x, w, h] of [[0, 7, 9], [-11, 6, 8], [11, 6, 8]]) {   // kapı kanatları ahşap: içeriden çıkarken gölgelendiricide delinir
      kutu(g, w + 1.6, h + 1.2, 0.4, x, 0, 39.85, M.mermer); kutu(g, w, h, 0.45, x, 0, 39.9, M.ahsap || (M.ahsap = I.malz('#5a3a24')));
      kutu(g, 2.4, 3.6, 0.3, x, h + 2, 39.8, M.cam);
    }
    for (const x of [-11, 0, 11]) kutu(g, 2.2, 3.2, 0.3, x, 16.6, 31.95, M.cam);   // gövdenin batı duvarı, narteks damının üstü
    // atriyum: alçak duvarlar, iç kenarda revak, ortada porfir lahitler (bugün bahçede sergilenir)
    const AH = 4.5;
    kutu(g, 1, AH, 10.3, -16.2, 0, 44.85, M.tas); kutu(g, 1, AH, 10.3, 16.2, 0, 44.85, M.tas);
    kutu(g, 12.7, AH, 1, -10.35, 0, 49.5, M.tas); kutu(g, 12.7, AH, 1, 10.35, 0, 49.5, M.tas);
    for (const x of [-4.2, 4.2]) kutu(g, 1.4, AH + 1.4, 1.4, x, 0, 49.5, M.tasKoyu);   // kapı ayakları
    kutu(g, 33.4, 0.12, 10.3, 0, 0, 44.85, M.tasKoyu);
    for (const sx of [-1, 1]) {
      for (let z = 41.2; z <= 48.6; z += 2.45) silindir(g, 0.32, 0.36, AH - 0.4, sx * 13.4, 0, z, M.mermer, 10);
      kutu(g, 3.6, 0.4, 10.3, sx * 14.6, AH - 0.4, 44.85, M.kursun);
    }
    for (const [x, z, a] of [[-6, 43.5, 0.1], [-1, 46.5, -0.05], [5, 44, 0.12]]) {
      don(kutu(g, 1.4, 1.2, 3, x, 0, z, porfir), a); don(kutu(g, 1.6, 0.5, 3.2, x, 1.2, z, porfir), a);
    }
    return { g, kati: [[33.4, 22.4, 48.35, 0, 7.825], [33.4, 12, 7.7, 0, 35.85], [18.4, 19.5, 9, 0, -20.7], [17.2, 35, 17.2, 0, 0], [14.6, 27, 14.6, 0, 24],
      [1, AH, 10.3, -16.2, 44.85], [1, AH, 10.3, 16.2, 44.85], [12.7, AH, 1, -10.35, 49.5], [12.7, AH, 1, 10.35, 49.5]] };
  }
  const kucukayasofya = () => klasikCami({ w: 30, h: 14, r: 8.5, avlu: true, avluAc: KUCUKAYA_AVLU, minareler: [[-16.5, 16.5, 32, 1]], duvar: M.camiDuvar });
  // Mihrimah Sultan, Edirnekapı (Sinan, 1560'lar): şehrin en yüksek tepesinde tek büyük kubbe (≈20 m), bol pencereli duvarlar, tek minare
  const mihrimahedirnekapi = () => klasikCami({ w: 28, h: 22, r: 10, avlu: true, avluAc: MIHRIMAH_E_AVLU, minareler: [[15, 15, 46, 1]] });
  // Rüstem Paşa (Sinan, 1563): Tahtakale'de, ≈15 m kubbe, tek minare; içi baştan sona İznik çinisi
  const rustempasa = () => klasikCami({ w: 24, h: 14, r: 7.6, avlu: true, avluAc: RUSTEM_AVLU, minareler: [[-13, 13, 38, 1]] });
  // Nusretiye (1823–1826, Krikor Balyan): barok; dört büyük kemere oturan kubbe, köşelerde ağırlık kuleleri, iki çift şerefeli çok ince minare.
  // Önünde son cemaat yeri ve iki yanda kanat gibi uzanan hünkâr kasırları; normal bir avlusu yoktur, alçak duvarlı ön bahçede şadırvan.
  function nusretiye() {
    const r = klasikCami({ w: 26, h: 22, r: 10, avlu: true, avluAc: NUSRET_AVLU, avluH: 2.6, duvar: M.ortakoyDuvar, minareler: [[-15.5, 23, 50, 2], [15.5, 23, 50, 2]], minareM: M.beyaz, minareR: 1.3 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kutu(r.g, 3, 25, 3, sx * 12.5, 0, sz * 12.5, M.beyaz); silindir(r.g, 1.4, 0.8, 3, sx * 12.5, 25, sz * 12.5, M.beyaz, 8); }   // ağırlık kuleleri
    for (const sx of [-1, 1]) { kutu(r.g, 7, 9, 12, sx * 17.7, 0, 15, M.beyaz); kutu(r.g, 7.6, 0.8, 12.6, sx * 17.7, 9, 15, M.ortakoyDuvar); r.kati.push([7, 9.8, 12, sx * 17.7, 15]); }   // hünkâr kasırları (yan kapıların önünü kapatmaz)
    return r;
  }
  function hipodrom() {   // Sultanahmet Meydanı: Alman Çeşmesi, Dikilitaş, Yılanlı Sütun, Örme Dikilitaş (yerel −z kuzey)
    const g = new THREE.Group();
    // yerel konumlar gerçek aralıklardan (ölçek 0,2): Dikilitaş–Yılanlı Sütun 37 m, Yılanlı–Örme 36 m, Dikilitaş–Alman Çeşmesi 166 m
    const DK = -18.3, OR = 18, AC = -101.3;
    kutu(g, 40, 0.6, 150, 0, 0, -40, M.tas);   // meydan zemini
    // Alman Çeşmesi: sekizgen, kubbeli
    silindir(g, 5, 5, 7, 0, 0.6, AC, M.krem, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; silindir(g, 0.45, 0.45, 7, Math.cos(a) * 5.4, 0.6, AC + Math.sin(a) * 5.4, M.yesil, 8); }
    kubbe(g, 5.6, 0, 7.6, AC, M.kursun, 0.9, 12);
    // Dikilitaş: kaide + pembe granit obelisk (piramit uçlu)
    kutu(g, 6, 6, 6, 0, 0.6, DK, M.tas); kutu(g, 2.6, 0.8, 2.6, 0, 6.6, DK, M.tasKoyu);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 19.6, 4), M.kizil); ob.rotation.y = PI / 4; ob.position.set(0, 7.4 + 9.8, DK); g.add(ob);
    const uc = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 4), M.kizil); uc.rotation.y = PI / 4; uc.position.set(0, 27.8, DK); g.add(uc);
    // Yılanlı Sütun: burgu tunç
    for (let i = 0; i < 12; i++) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.32, 6, 12), M.koyu); k.rotation.x = PI / 2; k.rotation.z = i; k.position.set(0, 0.6 + 0.5 + i * 0.55, 0); g.add(k); }
    // Örme Dikilitaş: taş örgü, yıpranmış
    kutu(g, 5, 4, 5, 0, 0.6, OR, M.tas);
    const orme = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.1, 28, 4), M.hisar); orme.rotation.y = PI / 4; orme.position.set(0, 4.6 + 14, OR); g.add(orme);
    return { g, kati: [[6, 28, 6, 0, DK], [5, 33, 5, 0, OR], [11, 12, 11, 0, AC]] };
  }
  function kapalicarsi() {   // kubbeli çatılar denizi ve kapılar
    if (window.IST_CARSI) return IST_CARSI.dis(M, kutu, kubbe);   // içinde dolaşılan çarşı: sokaklar açık, tonozlu (istanbul-carsi.js)
    const g = new THREE.Group();
    kutu(g, 240, 9, 200, 0, 0, 0, M.krem);
    for (let x = -108; x <= 108; x += 13.5) for (let z = -88; z <= 88; z += 13.5) kubbe(g, 5.4, x, 9, z, M.kursun, 0.7, 8);
    for (const [x, z] of [[0, -101], [0, 101], [-121, 0], [121, 0]]) { kutu(g, 16, 14, 4, x, 0, z, M.tas); kutu(g, 6, 8, 4.4, x, 0, z, M.koyu); }   // çarşı kapıları
    return { g, kati: [[240, 12, 200, 0, 0]] };
  }
  function beyazit() {   // Beyazıt Kulesi ve üniversite kapısı
    const g = new THREE.Group();
    kutu(g, 9, 50, 9, 0, 0, 0, M.beyaz);
    for (let k = 0; k < 4; k++) kutu(g, 9.4, 0.8, 9.4, 0, 10 + k * 10, 0, M.tas);
    silindir(g, 4.6, 4.6, 6, 0, 50, 0, M.beyaz, 12); silindir(g, 8.8, 5.0, 0.8, 0, 52, 0, M.tas, 24);   // seyir balkonu (dron sığsın diye geniş)
    silindir(g, 3.4, 3.4, 8, 0, 56, 0, M.beyaz, 12); silindir(g, 2.3, 2.3, 6, 0, 64, 0, M.beyaz, 12);
    const isik = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), I.ctx.isikMalz || M.altin); isik.position.set(0, 71, 0); g.add(isik);
    // Bâb-ı Seraskerî: büyük kemerli kapı
    // (Beyazıt Camii büyüyüp avlusu meydana uzanınca kapı kuleye yaklaştırıldı: 70 → 42)
    if (I.DONEM && I.DONEM < 1866) return { g, kati: [[9, 70, 9, 0, 0]] };   // kapı 1866'da yapıldı (zaman yolculuğunda daha önceki yıllarda yok)
    kutu(g, 30, 22, 8, 0, 0, 42, M.beyaz); kutu(g, 10, 15, 8.6, 0, 0, 42, M.koyu);
    for (const sx of [-1, 1]) { kutu(g, 6, 26, 9, sx * 16, 0, 42, M.beyaz); kubbe(g, 3, sx * 16, 26, 42, M.kursun, 1, 10); }
    return { g, kati: [[9, 70, 9, 0, 0], [44, 26, 9, 0, 42]] };
  }
  function camlica() {   // Büyük Çamlıca Camii: merkez kubbe 72 m, 4 minare 107,1 m, avlu minareleri 90 m
    const g = new THREE.Group();
    kutu(g, 70, 30, 70, 0, 0, 0, M.camiDuvar);
    for (const [x, z, a] of [[0, -17, PI], [0, 17, 0], [-17, 0, -PI / 2], [17, 0, PI / 2]]) yarimKubbe(g, 17, x, 30, z, a, M.kursun);
    // Yarım kubbelerin arası (45° köşegenler) boş kalınca iç kabuk görünüyordu: kasnağı çatıdan başlat
    silindir(g, 17.6, 17.6, 17, 0, 30, 0, M.camiDuvar, 32);
    kasnak(g, 17.6, 8, 0, 47, 0, M.tas);
    for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2; kutu(g, 1.3, 3.2, 0.6, Math.cos(a) * 17.7, 49, Math.sin(a) * 17.7, M.cam, -a + PI / 2); }   // kasnak pencereleri
    kubbe(g, 17, 0, 55, 0, M.kursun, 1.0, 32);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kasnak(g, 7.4, 3, sx * 26, 30, sz * 26); kubbe(g, 7.2, sx * 26, 33, sz * 26, M.kursun, 0.9, 16);
      silindir(g, 3, 3, 12, sx * 17, 30, sz * 17, M.tas, 8); kubbe(g, 3.1, sx * 17, 42, sz * 17, M.kursun, 1.0, 10);   // ağırlık kuleleri
      kubbe(g, 4.2, sx * 26, 30, sz * 12, M.kursun, 0.8, 12); kubbe(g, 4.2, sx * 12, 30, sz * 26, M.kursun, 0.8, 12);
    }
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? -1 : 1; kutu(g, 8, 18, 3, sx * 22, 0, sz * 36.5, M.tas); }   // yan revaklar
    avlu(g, 70, 62, 0, 68, 13, 3.2);
    for (const [x, z] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) minare(g, x, z, 107.1, 2.6, 3);
    for (const [x, z] of [[-40, 100], [40, 100]]) minare(g, x, z, 90, 2.4, 2);
    // geniş meydan ve merdivenler (tepeye oturan külliye)
    kutu(g, 150, 1, 190, 0, -1, 25, M.tas);
    return { g, kati: [[70, 30, 70, 0, 0], [36, 72, 36, 0, 0], [70, 13, 62, 0, 68]] };
  }
  function camlicakule() {   // Çamlıca Kulesi: 221 m betonarme gövde + 148 m çelik anten (toplam 369 m); lale biçimli baş
    const g = new THREE.Group();
    const beton = I.malz('#e6e8ea', { roughness: 0.55 }), camK = I.malz('#3b5a74', { roughness: 0.15, metalness: 0.4 });
    silindir(g, 24, 30, 10, 0, 0, 0, beton, 40);   // giriş kaidesi
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; kutu(g, 4.2, 7, 0.6, Math.cos(a) * 27.3, 1, Math.sin(a) * 27.3, camK, -a + PI / 2).rotation.z = 0; }
    const pr = [[15, 0], [14.6, 10], [12.6, 50], [11, 100], [10.4, 130], [11.2, 140], [15.5, 146], [15.5, 147.6], [15.0, 148], [15.0, 155], [17.6, 158], [18.5, 172], [17.6, 190], [15, 204], [11.5, 214], [9, 221], [0.01, 221.2]];   // 148–155: seyir katı (içe çekik, teras önünde)
    const lat = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 40); const m = new THREE.Mesh(lat, beton); g.add(m);
    // başın cam bantları
    for (const [y0, y1, r0, r1] of [[148.6, 154.4, 14.95, 14.95], [159, 162, 17.9, 18.1], [164, 169, 18.3, 18.5], [174, 179, 18.5, 18.3], [184, 188.5, 18, 17.7], [194, 198, 17, 16.3]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r1 + 0.15, r0 + 0.15, y1 - y0, 40, 1, true), camK); c.position.y = (y0 + y1) / 2; g.add(c);
    }
    // dikey kanatlar (lale yaprakları)
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; kutu(g, 1.1, 46, 2.2, Math.cos(a) * 18.4, 158, Math.sin(a) * 18.4, beton, -a); }
    // anten: kırmızı-beyaz bantlı
    for (let k = 0; k < 12; k++) { const r0 = 3.2 - k * 0.2, r1 = 3.2 - (k + 1) * 0.2; silindir(g, r1, r0, 12.3, 0, 221 + k * 12.3, 0, k % 2 ? M.beyaz : M.kizil, 10); }
    const isik = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), I.ctx.isikMalz || M.altin); isik.position.set(0, 370, 0); g.add(isik);
    return { g, kati: [[30, 10, 30, 0, 0], [28, 221, 28, 0, 0], [6, 369, 6, 0, 0]] };
  }
  function selimiye() {   // dört köşesi kuleli kare kışla
    const g = new THREE.Group();
    for (const [w, d, x, z] of [[260, 30, 0, -115], [260, 30, 0, 115], [30, 200, -115, 0], [30, 200, 115, 0]]) kutu(g, w, 26, d, x, 0, z, M.kuleliCephe);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kutu(g, 34, 38, 34, sx * 120, 0, sz * 118, M.kuleliCephe); const c = new THREE.Mesh(kirmaCati(), M.kursun); c.scale.set(36, 14, 36); c.position.set(sx * 120, 45, sz * 118); g.add(c); }
    return { g, kati: [[260, 26, 30, 0, -115], [260, 26, 30, 0, 115], [30, 26, 200, -115, 0], [30, 26, 200, 115, 0], [34, 52, 34, -120, -118], [34, 52, 34, 120, -118], [34, 52, 34, -120, 118], [34, 52, 34, 120, 118]] };
  }
  function kucuksu() {
    // Küçüksu Kasrı (Nigoğos Balyan, 1857): Göksu ile Küçüksu derelerinin arasında, padişahın av ve dinlenme kasrı.
    // Yerel eksen: −z deniz. Yüksek bodrum, iki kat; denize bakan cephe zengin taş oymalı, ortasında at nalı biçimli
    // iki kollu merdiven. Önünde dökme demir parmaklıklı küçük bahçe ve deniz kapıları; yanında Mihrişah Valide
    // Sultan'ın barok Küçüksu Çeşmesi (1806). Gerçek ölçü yaklaşık 27 × 15 m.
    const g = new THREE.Group();
    const BOD = 2.6, KAT = 11, UST = BOD + KAT;
    kutu(g, 27.6, BOD, 15.6, 0, 0, 0, M.tas);
    kutu(g, 27, KAT, 15, 0, BOD, 0, M.ortakoyDuvar);
    kutu(g, 28.4, 0.9, 16.4, 0, UST, 0, M.beyaz);
    korkulukDiz(g, -14, -8.1, 14, -8.1, UST + 0.9, 0.9, 0.55); korkulukDiz(g, -14, 8.1, 14, 8.1, UST + 0.9, 0.9, 0.55);
    for (const sx of [-1, 1]) korkulukDiz(g, sx * 14, -8.1, sx * 14, 8.1, UST + 0.9, 0.9, 0.55);
    const c = new THREE.Mesh(kirmaCati(), M.kursun); c.scale.set(25, 2.4, 13); c.position.set(0, UST + 0.9 + 1.2, 0); g.add(c);
    for (const z of [-7.5, 7.5]) {   // oymalı cephe: köşe ve ara pilastrları, kat kuşağı, pencere taçları
      const yon = z < 0 ? -1 : 1;
      for (const x of [-13.2, -8, -3.2, 3.2, 8, 13.2]) kutu(g, 0.8, KAT, 0.45, x, BOD, z + yon * 0.2, M.beyaz);
      kutu(g, 27.4, 0.5, 0.6, 0, BOD + KAT * 0.5, z + yon * 0.25, M.beyaz);
      for (const x of [-10.6, -5.6, 0, 5.6, 10.6]) for (const yy of [BOD + 3.6, BOD + KAT * 0.5 + 3.6]) { const t = new THREE.Mesh(new THREE.CircleGeometry(1.0, 14, 0, PI), M.beyaz); t.position.set(x, yy, z + yon * 0.3); if (yon > 0) t.rotation.y = 0; else t.rotation.y = PI; g.add(t); }
    }
    alinlik(g, 9, 2.2, 0, UST + 0.9, -7.9, 0, M.beyaz, 1.2);              // deniz cephesi ortasında alınlık
    // at nalı merdiven: iki kol, kavis çizerek giriş sahanlığına çıkar
    kutu(g, 7, 0.4, 3, 0, BOD + 0.2, -9.6, M.mermer);
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) {
      const a = i / 6 * PI * 0.5, rx = sx * (3.5 + Math.sin(a) * 3.2), rz = -11 - Math.cos(a) * 0 - Math.sin(a) * 2.4 - (1 - Math.cos(a)) * 0.6;
      kutu(g, 1.9, BOD + 0.2 - (i + 1) * (BOD + 0.2) / 8, 2.2, rx, 0, rz - i * 0.4, M.mermer, sx * a * 0.6);
    }
    // ön bahçe, dökme demir parmaklık ve iki deniz kapısı
    kutu(g, 40, 0.3, 9, 0, 0, -16, M.cimenD);
    kutu(g, 52, 1.4, 6, 0, -0.6, -23.5, M.tas);
    for (let x = -24; x <= 24; x += 0.8) { if (Math.abs(Math.abs(x) - 9) < 1.4) continue; silindir(g, 0.05, 0.05, 1.9, x, 0.8, -21, M.koyu, 4); }
    kutu(g, 48, 0.12, 0.12, 0, 2.5, -21, M.koyu); kutu(g, 48, 0.12, 0.12, 0, 1.0, -21, M.koyu);
    for (const sx of [-1, 1]) {   // kapı ayakları: üstünde vazo
      for (const d of [-1.5, 1.5]) { kutu(g, 0.9, 3.2, 0.9, sx * 9 + d, 0.8, -21, M.beyaz); const v = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), M.beyaz); v.position.set(sx * 9 + d, 4.4, -21); g.add(v); }
      fenerDirek(g, sx * 20, -22.5, 0.8, 3.2);
    }
    // Küçüksu Çeşmesi: kare gövde, geniş saçak, kurşun külah
    kutu(g, 4.6, 5.2, 4.6, 19, 0, -2, M.mermer); kutu(g, 6.6, 0.5, 6.6, 19, 5.2, -2, M.beyaz);
    const ck = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.6, 4), M.kursun); ck.rotation.y = PI / 4; ck.position.set(19, 5.7 + 1.3, -2); g.add(ck);
    for (const [dx, dz] of [[0, -2.35], [0, 2.35], [-2.35, 0], [2.35, 0]]) kutu(g, 1.6, 0.6, 0.4, 19 + dx, 0.3, -2 + dz, M.tasKoyu, dx ? PI / 2 : 0);   // yalaklar
    for (const x of [-12, -6, 6, 12]) selviDik(g, x, 11, 8);
    return { g, kati: [[27.6, UST + 1.8, 15.6, 0, 0], [4.6, 6.5, 4.6, 19, -2]] };
  }
  function hidiv() {   // art nouveau köşk: yuvarlak köşe kulesi, kırmızı kiremit
    const g = new THREE.Group();
    kutu(g, 36, 14, 22, 0, 0, 0, M.krem); const c = new THREE.Mesh(kirmaCati(), M.kizil); c.scale.set(37, 5, 23); c.position.set(0, 16.5, 0); g.add(c);
    silindir(g, 5, 5, 26, -18, 0, -10, M.krem, 16); const k = new THREE.Mesh(new THREE.ConeGeometry(5.6, 7, 16), M.kizil); k.position.set(-18, 29.5, -10); g.add(k);
    kutu(g, 60, 0.6, 50, 0, -0.4, 5, M.yesil);
    return { g, kati: [[36, 19, 22, 0, 0], [10, 33, 10, -18, -10]] };
  }
  function yoros() {   // yıkık kale: yer yer yıkılmış surlar ve kuleler
    const g = new THREE.Group();
    const P = [[-90, -40], [-20, -70], [60, -60], [100, 10], [60, 70], [-40, 80], [-100, 30]];
    for (let i = 0; i < P.length; i++) { if (i === 4) continue; const a = P[i], b = P[(i + 1) % P.length]; sur(g, a[0], a[1], b[0], b[1], 8 + (i % 3) * 3, 5, 0, M.hisar); }
    for (const [i, [x, z]] of P.entries()) mazgalliKule(g, 6, 12 + (i % 3) * 4, x, z, 0, M.hisar, false);
    kutu(g, 14, 18, 30, -20, 0, -70, M.hisar);   // ön kapı kuleleri
    return { g, kati: [[24, 22, 24, -20, -70]] };
  }
  function fener(cizgili) {   // deniz feneri: beyaz kule, cam fener odası, kurşun külah
    return () => {
      const g = new THREE.Group();
      kutu(g, 22, 6, 14, 0, 0, 8, M.beyaz);
      silindir(g, 3.4, 4.4, 26, 0, 0, 0, M.beyaz, 8);
      if (cizgili) for (let k = 0; k < 3; k++) silindir(g, 3.7 - k * 0.3, 3.9 - k * 0.3, 2.4, 0, 5 + k * 7, 0, M.kizil, 8);
      silindir(g, 4.3, 4.3, 0.8, 0, 26, 0, M.koyu, 8);
      const lamba = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 8), I.ctx.isikMalz || M.cam); lamba.position.set(0, 28.4, 0); g.add(lamba);
      const k = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.8, 8), M.kursun); k.position.set(0, 31.4, 0); g.add(k);
      return { g, kati: [[22, 6, 14, 0, 8], [8, 33, 8, 0, 0]] };
    };
  }

  // Bozdoğan Kemeri: iki katlı kemer dizisi (harita ölçeğinde, yüksekliği 1:4)
  /* Bozdoğan Su Kemeri (Valens): kullanıcı (7 Ara 2026) "gerçekten oval kemerli, taş ve tuğla örgülü olsun".
     Gerçeğine göre: vadide iki kat yuvarlak kemer, yüksek yerde tek kat; kesme taş sıraları arasında tuğla
     kuşaklar (almaşık örgü), kemer yüzlerinde tuğla kemer taşları, tepede su kanalı ve yer yer otlar. */
  function bozdogan(sahne, KUTULAR) {
    const A = I.P(41.0158, 28.9528), B = I.P(41.0163, 28.9602);
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, aci = Math.atan2(-uz, ux);
    const yer = (t) => I.zemin(A[0] + ux * t, A[1] + uz * t).y;
    let tepe = 0, dip = 1e9; for (let t = 0; t <= L; t += 1) { const y = yer(t); tepe = Math.max(tepe, y); dip = Math.min(dip, y); }
    const ust = tepe + 7.2, y0 = dip - 0.6, KAL = 1.5;
    // almaşık doku: 1,2 m × 0,6 m bir karo (taş sıraları, araya üçer sıra tuğla)
    const doku = tuval(256, 128, (x, w, h) => {
      x.fillStyle = '#b8ab92'; x.fillRect(0, 0, w, h);
      const tas = (y, hh) => { for (let k = 0, xx = (y % 2) * 20; xx < w; k++) { const bw = 34 + ((k * 37 + y) % 22); x.fillStyle = `rgb(${172 + (k * 13 + y) % 26},${160 + (k * 7 + y) % 22},${134 + (k * 11) % 20})`; x.fillRect(xx + 1, y + 1, bw - 2, hh - 2); xx += bw; } };
      const tugla = (y) => { for (let r = 0; r < 3; r++) { x.fillStyle = '#d8cdb4'; x.fillRect(0, y + r * 6, w, 6); for (let xx = (r % 2) * 7; xx < w; xx += 14) { x.fillStyle = `rgb(${150 + (xx * 3 + r * 17) % 30},${70 + (xx + r * 5) % 18},${52 + (xx * 7) % 14})`; x.fillRect(xx + 1, y + r * 6 + 1, 12, 4); } } };
      tas(0, 23); tas(23, 23); tugla(46); tas(64, 23); tas(87, 23); tugla(110);
      x.fillStyle = 'rgba(60,50,35,0.10)'; for (let k = 0; k < 40; k++) x.fillRect((k * 53) % w, (k * 29) % h, 8 + (k % 5) * 4, 3);
    });
    doku.repeat.set(1 / 1.2, 1 / 0.6);
    const mat = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.92 });
    // cephe: kemer açıklıkları delik olan tek şekil, kalınlık boyunca çekilir
    const sekil = new THREE.Shape(); sekil.moveTo(0, y0); sekil.lineTo(L, y0); sekil.lineTo(L, ust); sekil.lineTo(0, ust); sekil.lineTo(0, y0);
    const BAY = 2.1, AYAK = 0.62, AC = BAY - AYAK, R = AC / 2;
    const kemerTasi = [];   // tuğla kemer kuşakları (yarım halkalar)
    const delik = (x0, yb, yt) => {   // yb taban, yt kemer tepesi
      const ys = yt - R; if (ys - yb < 0.15) return;
      const h = new THREE.Path(); h.moveTo(x0, yb); h.lineTo(x0 + AC, yb); h.lineTo(x0 + AC, ys); h.absarc(x0 + R, ys, R, 0, PI, false); h.lineTo(x0, yb);
      sekil.holes.push(h); kemerTasi.push([x0 + R, ys]);
    };
    for (let x0 = 0.4; x0 + BAY < L - 0.3; x0 += BAY) {
      const a = x0 + AYAK / 2, yb = Math.max(yer(a), yer(a + AC)) + 0.02;
      const yuk = ust - 1.3 - yb;
      if (yuk > 4.2) {   // vadide iki kat
        const orta = yb + yuk * 0.56;
        delik(a, yb, orta - 0.25); delik(a, orta + 0.35, ust - 1.25);
      } else delik(a, yb, ust - 1.25);
    }
    const g = new THREE.ExtrudeGeometry(sekil, { depth: KAL, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -KAL / 2);
    const govde = new THREE.Mesh(g, mat); govde.castShadow = govde.receiveShadow = true;
    const grup = new THREE.Group(); grup.position.set(A[0], 0, A[1]); grup.rotation.y = aci; grup.add(govde);
    // kemer yüzlerinde tuğla kemer kuşağı, tepede saçak ve su kanalı, üstte ot
    const halka = new THREE.RingGeometry(R, R + 0.14, 14, 1, 0, PI), tuglaM = new THREE.MeshStandardMaterial({ color: '#9c4f3a', roughness: 0.9, side: THREE.DoubleSide });
    const hm = new THREE.InstancedMesh(halka, tuglaM, kemerTasi.length * 2), o = new THREE.Object3D(); let n = 0;
    for (const [cx, cy] of kemerTasi) for (const sz of [-1, 1]) { o.position.set(cx, cy, sz * (KAL / 2 + 0.005)); o.rotation.set(0, sz > 0 ? 0 : PI, 0); o.updateMatrix(); hm.setMatrixAt(n++, o.matrix); }
    grup.add(hm);
    const sacak = new THREE.Mesh(new THREE.BoxGeometry(L, 0.16, KAL + 0.22), new THREE.MeshStandardMaterial({ color: '#a99c84', roughness: 0.9 })); sacak.position.set(L / 2, ust - 1.05, 0); grup.add(sacak);
    const kanal = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, KAL * 0.5), new THREE.MeshStandardMaterial({ color: '#7c7462' })); kanal.position.set(L / 2, ust + 0.01, 0); grup.add(kanal);
    const ot = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#5f7a3a', roughness: 1, flatShading: true }), 70);
    for (let k = 0; k < 70; k++) { const t = (k * 0.618 % 1) * L, yan = ((k * 7) % 3 - 1) * KAL * 0.3; o.position.set(t, ust + 0.05, yan); o.rotation.set(k, k * 2, 0); o.scale.set(1 + (k % 3) * 0.4, 0.5 + (k % 4) * 0.2, 1); o.updateMatrix(); ot.setMatrixAt(k, o.matrix); }
    grup.add(ot);
    sahne.add(grup);
    // çarpışma: üst kat (iniş yüzeyi) ve ayaklar
    I.donukKutu(KUTULAR, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, L, KAL, aci, ust - 1.3, ust + 0.06, 'kemer');
    for (let x0 = 0.4; x0 + BAY < L - 0.3; x0 += BAY) { const t = x0 + AYAK / 2 - AYAK / 2; I.donukKutu(KUTULAR, A[0] + ux * (t + AYAK / 2 - AYAK / 2), A[1] + uz * (t + AYAK / 2 - AYAK / 2), AYAK, KAL, aci, y0, ust - 1.3, 'kemer'); }
    I.YER.bozdogan = { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, yuk: ust };
    I.bosBirak((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0);   // (yer ayrımı yerAyir'de)
  }
  /* ---------- tarihi camilerin kapıları: taçkapı ve kitabe, harem ve selamlık girişleri, ayakkabılık ----------
     Selamlık (erkekler) girişi avludan, harimin ön yüzündeki taçkapıdır. Haremlik (kadınlar) girişi yan yüzdedir ve
     üstünde "KADINLAR" tabelası bulunur. Bir apartmanın ana kapısıyla yan kapısı gibi: ikisi de aynı binaya açılır,
     ama herkes kendi kapısından girer. Kapıların yerleri I.CAMI_KAPI'ya yazılır; kapı görevlileri istanbul-insan.js'te. */
  const KITABE = {};
  // Arapça yazılar için sistem yazı tipleri: Windows (Sakkal Majalla, Traditional Arabic), Android (Noto Naskh), Apple (Geeza Pro)
  const ARAP_YAZI = '"Sakkal Majalla", "Traditional Arabic", "Arabic Typesetting", Amiri, "Noto Naskh Arabic", "Geeza Pro", "Al Nile", "Times New Roman", serif';
  function kitabeDoku(tur) {
    if (KITABE[tur]) return KITABE[tur];
    const kb = tur === 'kitabe', c = document.createElement('canvas'); c.width = kb ? 512 : 256; c.height = kb ? 192 : 96; const x = c.getContext('2d');
    if (kb) {
      // yeşil zemin üstünde altın yaldızlı Kelime-i Tevhid (gerçek yazı; her caminin kendi tarih kitabesi değil, kapılarda en sık görülen söz)
      x.fillStyle = '#1f4a3a'; x.fillRect(0, 0, 512, 192);
      x.strokeStyle = '#d8b04c'; x.lineWidth = 8; x.strokeRect(10, 10, 492, 172); x.lineWidth = 3; x.strokeRect(22, 22, 468, 148);
      x.fillStyle = '#e8c766'; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('direction' in x) x.direction = 'rtl';
      x.font = '700 54px ' + ARAP_YAZI; x.fillText('لا إله إلا الله', 256, 66, 430);
      x.fillText('محمد رسول الله', 256, 132, 430);
    } else {
      // tabela: yeşil zemin, beyaz büyük harf
      x.fillStyle = '#18523c'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#f2efe6'; x.lineWidth = 3; x.strokeRect(6, 6, 244, 84);
      x.fillStyle = '#f7f4ec'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '700 30px system-ui, sans-serif'; x.fillText(tur === 'kadin' ? 'KADINLAR' : 'ERKEKLER', 128, 40);
      x.font = '600 16px system-ui, sans-serif'; x.fillText(tur === 'kadin' ? 'mahfil girişi' : 'son cemaat yeri', 128, 70);
    }
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 4;
    return (KITABE[tur] = new THREE.MeshStandardMaterial({ map: d, roughness: 0.6, metalness: tur === 'kitabe' ? 0.2 : 0 }));
  }
  function levha(g, w, h, x, y, z, ry, m) { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); k.position.set(x, y, z); k.rotation.y = ry; g.add(k); return k; }
  function camiKapilari(g, kati, s, id, ek) {
    const [W, Hh, D, lx, lz] = kati[0], u = 1 / s;   // u: 1 harita birimi (≈10 m) kaç yerel birim
    const kapilar = [];
    const ahsap = M.ahsap || (M.ahsap = I.malz('#5a3a24')), nis = M.nis || (M.nis = I.malz('#8e8574')), mermer = M.mermer || (M.mermer = I.malz('#eeeae1'));
    // taçkapı: duvardan taşan yüksek mermer çerçeve, içinde mukarnaslı niş, kapı ve kitabe
    const tac = (cx, cz, ry, buyuk) => {
      const ph = Math.min(Hh * 0.62, (buyuk ? 2.6 : 1.7) * u), pw = ph * 0.58, pd = pw * 0.22;
      const g2 = new THREE.Group(); g2.position.set(cx, 0, cz); g2.rotation.y = ry; g.add(g2);
      kutu(g2, pw, ph, pd, 0, 0, pd / 2, mermer);
      kutu(g2, pw * 0.7, ph * 0.8, pd * 0.6, 0, 0, pd * 0.72, nis);   // niş (içeri gömük görünür)
      for (let i = 0; i < 4; i++) kutu(g2, pw * (0.62 - i * 0.12), ph * 0.035, pd * 0.25, 0, ph * (0.66 + i * 0.035), pd * 1.02, mermer);   // mukarnas kademeleri
      const kh = Math.min(ph * 0.42, 1.0 * u), kw = Math.min(pw * 0.36, 0.55 * u);
      kutu(g2, kw, kh, pd * 0.2, 0, 0, pd * 1.05, ahsap);   // kapı
      levha(g2, pw * 0.56, pw * 0.2, 0, kh + (ph * 0.66 - kh) * 0.5, pd * 1.09, 0, kitabeDoku('kitabe'));   // kitabe
      return g2;
    };
    // Ayasofya'da harimin önünde dış nartheks var: iç mekân nartheksi ve harim kapısını kendisi kurar. Buraya taçkapı konursa
    // nartheksin içinde, harim kapısının tam önünde ahşap kanatlı bir duvar gibi durur (kullanıcı, 15 Ara 2026: "sadece girişi açık, içerisi hâlâ kapalı").
    if (id !== 'ayasofya') tac(lx, lz + D / 2, 0, true);
    kapilar.push({ lx, lz: lz + D / 2 + 0.55 * u, yaw: 0, tur: 'selam' });
    // ayakkabılık: ana kapının iki yanında ahşap raflar
    for (const sx of [-1, 1]) kutu(g, 0.5 * u, 0.32 * u, 0.12 * u, lx + sx * Math.min(W * 0.3, 1.2 * u), 0, lz + D / 2 + 0.1 * u, ahsap);
    // erkekler tabelası ana kapının yanında
    levha(g, 0.42 * u, 0.16 * u, lx + Math.min(W * 0.22, 0.9 * u), Math.min(Hh * 0.3, 0.75 * u), lz + D / 2 + 0.02 * u, 0, kitabeDoku('erkek'));
    // haremlik: yan yüzde (doğu), kendi küçük kapısı ve "KADINLAR" tabelası
    const hx = lx + W / 2, hz = lz + D * 0.22;
    const yg = tac(hx, hz, PI / 2, false);
    levha(yg, 0.42 * u, 0.16 * u, 0, Math.min(Hh * 0.62, 1.7 * u) + 0.12 * u, 0.06 * u, 0, kitabeDoku('kadin'));
    kutu(g, 0.12 * u, 0.32 * u, 0.5 * u, hx + 0.1 * u, 0, hz + 0.55 * u, ahsap);
    kapilar.push({ lx: hx + 0.55 * u, lz: hz, yaw: PI / 2, tur: 'harem' });
    // avlu: ana kapı (avlunun ön duvarında) taçkapı ve kitabe
    if (ek && ek.avluKapi) { kapilar.push({ lx: ek.avluKapi[0], lz: ek.avluKapi[1] + 0.55 * u, yaw: 0, tur: 'avlu' }); return kapilar; }   // avlu kapısı yapının kendi geçidi
    const av = kati.find((k, i) => i > 0 && k[4] > lz + D / 2 - 1 && k[0] > W * 0.6 && k[1] < Hh * 0.7);
    if (av) { const az = av[4] + av[2] / 2; tac(av[3], az, 0, false); kapilar.push({ lx: av[3], lz: az + 0.55 * u, yaw: 0, tur: 'avlu' }); }
    return kapilar;
  }
  /* ---------- köprü ışık şöleni ----------
     15 Temmuz Şehitler Köprüsü'nde 2007'den beri kablolar, askılar ve kulelerdeki renkli LED'ler bilgisayarla
     yönetilir ve her akşam renk gösterisi yapar; özel günlerde bayrak renklerine bürünür. FSM ve Yavuz Sultan Selim
     köprüleri de LED'le aydınlatılır. Burada her köprünün kendi programı var; programlar birkaç saniyede bir değişir. */
  const SOV = [];
  const _r = new THREE.Color(), _r2 = new THREE.Color();
  const KIRMIZI = new THREE.Color('#ff1a2a'), BEYAZ = new THREE.Color('#ffffff'), TURKUAZ = new THREE.Color('#2fe0d8'), LACI = new THREE.Color('#1a3cff');
  let sovT = 0;
  Y.isikAdim = function (t) {
    if (!SOV.length || !SOV[0].pts.visible || t - sovT < 1 / 30) return; sovT = t;
    for (const S of SOV) {
      const a = S.renk.array, n = S.u.length;
      if (S.id === 'kopru1') {
        const prog = Math.floor(t / 12) % 5, f = t % 12;
        for (let i = 0; i < n; i++) {
          const u = S.u[i], h = S.h[i], k = S.k[i];
          if (prog === 0) _r.setHSL((((u * 1.4 - t * 0.12) % 1) + 1) % 1, 1, 0.55);                                   // gökkuşağı akışı
          else if (prog === 1) _r.copy(((Math.floor(u * 9 - t * 1.1) % 2) + 2) % 2 ? KIRMIZI : BEYAZ);                  // kırmızı beyaz (bayrak)
          else if (prog === 2) { const v = 0.5 + 0.5 * Math.sin(Math.abs(u - 0.5) * 22 - t * 4); _r.copy(LACI).lerp(TURKUAZ, v); }   // ortadan dışa turkuaz dalga
          else if (prog === 3) _r.setHSL(((t * 0.06 + h * 0.25) % 1 + 1) % 1, 0.95, 0.5 + 0.1 * Math.sin(f * 2));       // bütün köprü renk değiştirir, kuleler yukarı doğru tonlanır
          else { _r.setHSL(0.64, 0.9, 0.35); if (k === 1 && Math.sin(i * 12.9898 + Math.floor(t * 6) * 78.233) > 0.93) _r.copy(BEYAZ); if (k === 0) _r2.setHSL(0.12, 1, 0.6), _r.lerp(_r2, 0.5 + 0.5 * Math.sin(u * 30 - t * 3)); }   // yıldız yağmuru
          a[i * 3] = _r.r; a[i * 3 + 1] = _r.g; a[i * 3 + 2] = _r.b;
        }
      } else if (S.id === 'kopru2') {
        for (let i = 0; i < n; i++) { const u = S.u[i]; _r.setHSL(0.6 + 0.12 * (0.5 + 0.5 * Math.sin(u * 8 - t * 0.7)), 0.85, 0.6); if (S.k[i] === 2) _r.lerp(BEYAZ, 0.5); a[i * 3] = _r.r; a[i * 3 + 1] = _r.g; a[i * 3 + 2] = _r.b; }
      } else {
        for (let i = 0; i < n; i++) { const u = S.u[i], band = Math.exp(-Math.pow(((u - (t * 0.05) % 1.4) + 0.2) * 6, 2)); _r.setRGB(0.75, 0.82, 1).lerp(BEYAZ, band); if (S.k[i] === 2) _r.setRGB(1, 0.75, 0.4); a[i * 3] = _r.r * (0.75 + band * 0.6); a[i * 3 + 1] = _r.g * (0.75 + band * 0.6); a[i * 3 + 2] = _r.b * (0.75 + band * 0.6); }
      }
      S.renk.needsUpdate = true;
    }
  };

  /* ---------- kur ---------- */
  const KURUCU = { camlica, camlicakule, ayasofya, sultanahmet, topkapi, suleymaniye, yenicami, galata, kizkulesi, dolmabahce, ciragan, ortakoy, beylerbeyi, kuleli, rumelihisari, anadoluhisari, haydarpasa,
    hipodrom, kapalicarsi, beyazit, fatih, yavuzselim, sehzade, beyazitcami, nuruosmaniye, laleli, mihrimah, semsipasa, yenivalide, atikvalide, cinili, nusretiye, kilicalipasa, kucukayasofya, ayairini, mihrimahedirnekapi, rustempasa, selimiye, kucuksu, hidiv, yoros, rumelifeneri: fener(false), anadolufeneri: fener(true) };
  const AD = { camlica: 'cami', camlicakule: 'kule', ayasofya: 'cami', sultanahmet: 'cami', suleymaniye: 'cami', yenicami: 'cami', ortakoy: 'cami', galata: 'kule', kizkulesi: 'kule', topkapi: 'saray', dolmabahce: 'saray', ciragan: 'saray', beylerbeyi: 'saray', kuleli: 'okul', rumelihisari: 'hisar', anadoluhisari: 'hisar', haydarpasa: 'gar', hipodrom: 'anit', kapalicarsi: 'carsi', beyazit: 'kule', fatih: 'cami', yavuzselim: 'cami', sehzade: 'cami', beyazitcami: 'cami', nuruosmaniye: 'cami', laleli: 'cami', mihrimah: 'cami', semsipasa: 'cami', yenivalide: 'cami', atikvalide: 'cami', cinili: 'cami', nusretiye: 'cami', kilicalipasa: 'cami', kucukayasofya: 'cami', ayairini: 'kilise', mihrimahedirnekapi: 'cami', rustempasa: 'cami', selimiye: 'saray', kucuksu: 'saray', hidiv: 'saray', yoros: 'hisar', rumelifeneri: 'fener', anadolufeneri: 'fener' };
  /* Caminin çevresi (kullanıcı, 15 Ara 2026: "Yaptığın saray ve camilerin çevresini ve onlara ulaşan yolları da düzenle ve varsa
     eksikleri tamamla"). Eskiden her caminin çevresinde 300–400 m'lik bir daire boşaltılıyordu: evler de ağaçlar da kalkıyor,
     caminin etrafı çıplak toprak kalıyordu. Şimdi yalnız yapının kendi ayak izi (avlu, minareler, medreseler dahil) ile çevresinde
     bir bahçe şeridi boş kalır: önünde (avlu kapısı, yerel +z) taş döşeli bir meydan ve oradan en yakın sokağa uzanan bir yaya
     yolu. Mahalle evleri bu bahçenin kıyısına kadar geri gelir; bahçe çimenle boyanır, ağaçlanır (istanbul-osm.js). */
  // maket m: bahçe şeridi ve kapı önü meydanı. Saraylar (Dolmabahçe'nin arkasında 780 m'lik boşluk vardı) daha geniş bahçeli.
  const CEVRE = { cami: [3.5, 6], saray: [5, 8] };
  Y.cevreli = (id) => { const y = YER[id]; return !!(y && (AD[id] === 'cami' || AD[id] === 'saray') && y.bosQ && y.x != null && I && I.bolgede && I.bolgede(y.x, y.z) && I.bosDortgen); };
  const _kutu = new THREE.Box3();
  function camiCevresi(id, y, g, s, yapi) {
    const [CEVRE_PAY, CEVRE_ON] = CEVRE[AD[id]];
    _kutu.setFromObject(g);   // ölçeksiz, dönmemiş: gerçek metre, yerel eksen
    if (_kutu.isEmpty()) return;
    const c = Math.cos(y.aci), sn = Math.sin(y.aci), dunya = (lx, lz) => [y.x + (lx * c + lz * sn) * s, y.z + (-lx * sn + lz * c) * s];
    const mx = (_kutu.min.x + _kutu.max.x) / 2, mz = (_kutu.min.z + _kutu.max.z) / 2;
    const hx = (_kutu.max.x - _kutu.min.x) / 2 * s, hz = (_kutu.max.z - _kutu.min.z) / 2 * s;
    // bahçe: ayak izi + şerit; önde meydan (merkez öne kayar)
    const [cx, cz] = dunya(mx, mz), on = dunya(mx, _kutu.max.z + CEVRE_ON / 2 / s);
    const bahce = { x: cx, z: cz, hx: hx + CEVRE_PAY, hz: hz + CEVRE_PAY };
    const meydan = { x: on[0], z: on[1], hx: Math.min(hx, 12), hz: CEVRE_ON / 2 + 0.5 };
    const eski = y.bosQ.slice(); y.bosQ[2] = 0;   // eski daire kalkar
    // Avlulu saray (Topkapı): tek büyük dikdörtgen yerine her avlunun kendi alanı. Büyük dikdörtgenin köşesi Sarayburnu'nda
    // sahil yoluna taşıyor, Kennedy Caddesi orada kesiliyordu (denetim, 16 Ara 2026).
    const ALAN_PAY = 1.5, alanlar = yapi && yapi.alanlar ? yapi.alanlar.map(([x0, z0, x1, z1]) => { const [ax, az] = dunya((x0 + x1) / 2, (z0 + z1) / 2); return { x: ax, z: az, hx: Math.abs(x1 - x0) / 2 * s, hz: Math.abs(z1 - z0) / 2 * s }; }) : null;
    if (alanlar) for (const a of alanlar) I.bosDortgen(a.x, a.z, c, sn, a.hx + ALAN_PAY, a.hz + ALAN_PAY);
    else I.bosDortgen(bahce.x, bahce.z, c, sn, bahce.hx, bahce.hz);
    I.bosDortgen(meydan.x, meydan.z, c, sn, meydan.hx, meydan.hz);
    const [ax, az] = dunya(mx, _kutu.max.z + CEVRE_ON / s);   // meydanın dış kenarı: yaya yolu buradan sokağa
    const E = { id, tur: AD[id], c, sn, eski, ayak: { x: cx, z: cz, hx, hz }, bahce, meydan, ucu: [ax, az], yol: null };
    if (alanlar) { E.ayaklar = alanlar; E.bahceler = alanlar.map((a) => ({ x: a.x, z: a.z, hx: a.hx + ALAN_PAY, hz: a.hz + ALAN_PAY })); }
    const Y2 = window.IST_OSM && IST_OSM.yakinSokak && IST_OSM.yakinSokak(ax, az, 14);
    if (Y2 && Y2.d > 0.8) {
      const L = Y2.d, ux = (Y2.x - ax) / L, uz = (Y2.z - az) / L;
      E.yol = [ax, az, Y2.x, Y2.z];
      // yaya yolunun iki yanında ev dikilmesin
      I.bosDortgen((ax + Y2.x) / 2, (az + Y2.z) / 2, uz, ux, 0.9, L / 2 + 0.5);
    }
    (I.CAMI_CEVRE = I.CAMI_CEVRE || []).push(E);
  }
  // Temel: yapının düzlüğünün dışına, yamaca ya da kıyıya uzanan duvar ve kuleler zemine değmiyordu. Topkapı'nın Marmara'ya
  // bakan surlarının altı boştu, kalkış pedinden hemen görünüyordu (kullanıcı, 17 Ara 2026). Yere oturan her kutu ve silindirin
  // tabanı zeminden yüksekse altına aynı taştan bir temel iner; denizin üstündeyse sudan yükselen rıhtım duvarı gibi durur.
  const _tv = new THREE.Vector3();
  function temelle(g, dis, s, taban) {
    if (!I || !I.zemin) return 0;
    let n = 0;
    for (const k of g.children.slice()) {
      if (!k.isMesh || k.userData.temel || k.rotation.x || k.rotation.z) continue;
      const tip = k.geometry.type, p = k.geometry.parameters;
      if (tip !== 'BoxGeometry' && tip !== 'CylinderGeometry') continue;
      const h = p.height, alt = k.position.y - h / 2;
      if (Math.abs(alt) > 0.6) continue;   // yalnız yere oturan parçalar
      const kutuMu = tip === 'BoxGeometry', w = kutuMu ? p.width : p.radiusBottom * 2, d = kutuMu ? p.depth : p.radiusBottom * 2;
      if (w * s < 0.25 || d * s < 0.25) continue;
      const nu = Math.min(12, Math.ceil(w * s / 1.5) + 1), nv = Math.min(6, Math.ceil(d * s / 1.5) + 1);
      let gmin = Infinity;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const u = nu > 1 ? i / (nu - 1) - 0.5 : 0, v = nv > 1 ? j / (nv - 1) - 0.5 : 0;
        if (!kutuMu && u * u + v * v > 0.26) continue;
        _tv.set(u * w, -h / 2, v * d).applyMatrix4(k.matrixWorld);
        const z = I.zemin(_tv.x, _tv.z); gmin = Math.min(gmin, z.su ? -0.3 : z.y);
      }
      const dus = taban - gmin;
      if (!(dus > 0.12) || dus > 60) continue;
      const hh = (dus + 0.3) / s, y0 = alt - hh + 0.02;
      const t = kutuMu ? kutu(g, w, hh, d, k.position.x, y0, k.position.z, k.material, k.rotation.y) : silindir(g, p.radiusBottom, p.radiusBottom, hh, k.position.x, y0, k.position.z, k.material, p.radialSegments);
      t.userData.temel = true; n++;
    }
    if (n) dis.updateMatrixWorld(true);
    return n;
  }
  // 22 Ara 2026 (öğretmen: "Yeni Cami neredeyse sahilde, Nuruosmaniye Kapalıçarşı'nın içine gömülmüş"): yapının yere basan
  // parçalarının izi, yapının kendi ekseninde dikdörtgenler olarak saklanır. Konum denetimi bununla bir yapının komşusunun
  // gerçek bina izine ya da denize taşıp taşmadığını ölçer (yalnız merkez noktasını değil, kapladığı alanı).
  const _iz = new THREE.Box3();
  function izCikar(id, y, dis) {
    if (!(Y.GERCEK && Y.GERCEK[id])) return;
    dis.position.set(0, 0, 0); dis.rotation.y = 0; dis.updateMatrixWorld(true);
    const L = [];
    dis.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.temel) return;
      _iz.setFromObject(o);
      if (_iz.min.y > 1.2 || _iz.max.y - _iz.min.y < 0.25) return;   // yere basmayan ya da yassı (döşeme, çimen) parça
      if ((_iz.max.x - _iz.min.x) * (_iz.max.z - _iz.min.z) < 0.2) return;
      L.push([_iz.min.x, _iz.max.x, _iz.min.z, _iz.max.z]);
    });
    dis.position.set(y.x, y.taban, y.z); dis.rotation.y = y.aci; dis.updateMatrixWorld(true);
    (Y.IZ = Y.IZ || {})[id] = { x: y.x, z: y.z, c: Math.cos(y.aci), sn: Math.sin(y.aci), L };
  }
  // dünya noktası (x, z) yapının yere basan bir parçasının içinde mi (pay: birim)
  Y.izde = function (id, x, z, pay = 0) {
    const Z = Y.IZ && Y.IZ[id]; if (!Z) return false;
    const dx = x - Z.x, dz = z - Z.z, lx = dx * Z.c - dz * Z.sn, lz = dx * Z.sn + dz * Z.c;
    for (const r of Z.L) if (lx >= r[0] - pay && lx <= r[1] + pay && lz >= r[2] - pay && lz <= r[3] + pay) return true;
    return false;
  };
  // izin dünya köşeleri (kıyı ölçümü için)
  Y.izKoseleri = function (id) {
    const Z = Y.IZ && Y.IZ[id]; if (!Z) return [];
    const out = [];
    for (const r of Z.L) for (const lx of [r[0], r[1]]) for (const lz of [r[2], r[3]]) out.push([Z.x + lx * Z.c + lz * Z.sn, Z.z - lx * Z.sn + lz * Z.c]);
    return out;
  };
  Y.kur = function (I_, sahne, KUTULAR) {
    I = I_; malzKur(); Y.M = M;
    // gece: tarihi yapılar projektörle aydınlatılır (sıcak sarı); pencereler karanlık kalsın diye dokulu yüzlerde ışık dokusu = cephe dokusu
    if (I.ctx && I.ctx.GECE) for (const [ad, k] of [['camiDuvar', 0.34], ['tas', 0.3], ['beyaz', 0.32], ['krem', 0.28], ['kursun', 0.2], ['tasKoyu', 0.22], ['sarayCephe', 0.4], ['ortakoyDuvar', 0.45], ['kuleliCephe', 0.32], ['garCephe', 0.32], ['galata', 0.38], ['hisar', 0.28], ['ayasofya', 0.3], ['ayasofyaCephe', 0.3], ['ayasofyaKasnak', 0.3], ['kasnak', 0.32], ['mermer', 0.3], ['altin', 0.35], ['tugla', 0.22], ['kizil', 0.25]]) {
      const m = M[ad]; if (!m) continue; m.emissive = new THREE.Color('#ffd49a'); if (m.map) m.emissiveMap = m.map; m.emissiveIntensity = 0; m.needsUpdate = true; I.ctx.GECE.malz.push([m, k]);
    }
    for (const [id, y] of Object.entries(YER)) {
      const yapi = KURUCU[id](), { g, kati, bayrak } = yapi;
      const s = y.olcek;
      if (Y.cevreli(id)) camiCevresi(id, y, g, s, yapi);
      let kapilar = null;
      if (AD[id] === 'cami' && id !== 'camlica') try { kapilar = camiKapilari(g, kati, s, id, yapi); } catch (e) { console.warn('cami kapıları', id, e); }
      const dis = new THREE.Group(); dis.add(g); g.scale.setScalar(s); dis.position.set(y.x, y.taban, y.z); dis.rotation.y = y.aci;
      if (kapilar) { const c = Math.cos(y.aci), sn = Math.sin(y.aci); I.CAMI_KAPI = I.CAMI_KAPI || []; for (const k of kapilar) I.CAMI_KAPI.push({ id, tur: k.tur, x: y.x + (k.lx * c + k.lz * sn) * s, z: y.z + (-k.lx * sn + k.lz * c) * s, y: y.taban, yaw: k.yaw + y.aci }); }
      dis.updateMatrixWorld(true);
      try { const n = temelle(g, dis, s, y.taban); if (n) (Y.TEMEL = Y.TEMEL || {})[id] = n; } catch (e) { console.warn('temel', id, e); }
      try { izCikar(id, y, dis); } catch (e) { console.warn('iz', id, e); }
      if (window.IST_GECE) { const _v = new THREE.Vector3(); dis.traverse((o) => { if (o.userData.serefe) { const rr = o.userData.serefe * s; for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; _v.set(Math.cos(a) * o.userData.serefe, 0, Math.sin(a) * o.userData.serefe); o.localToWorld(_v); IST_GECE.ekle('serefe', _v.x, _v.y, _v.z, k % 2 ? '#fff6e0' : '#ffffff'); } } }); }
      if (!IC_LI.has(id) && AD[id] !== 'cami') try { otoKutu(dis, id, AD[id], KUTULAR); } catch (e) { console.warn('oto kutu', id, e); }
      const b = I.birlestir(dis); sahne.add(b);
      if (bayrak) I.bayrak = b.children.find((c) => c.material === bayrak.material);
      let yuk = 0;
      for (const [w, h, d, lx, lz] of kati) {
        const c = Math.cos(y.aci), sn = Math.sin(y.aci);
        const wx = y.x + (lx * c + lz * sn) * s, wz = y.z + (-lx * sn + lz * c) * s;
        const bas = KUTULAR.length;
        I.donukKutuTam(KUTULAR, wx, wz, w * s, d * s, y.aci, y.taban, y.taban + h * s, AD[id]);
        for (let j = bas; j < KUTULAR.length; j++) { KUTULAR[j].yapi = id; KUTULAR[j].kati = kati.indexOf(kati.find((q) => q[0] === w && q[1] === h && q[2] === d && q[3] === lx && q[4] === lz)); }   // iç mekân bu kutuları kaldırabilsin
        yuk = Math.max(yuk, h * s);
      }
      I.YER[id].yuk = y.taban + Math.max(yuk, 8);
    }
    if (I.CAMI_CEVRE && window.IST_OSM && IST_OSM.camiCevresiBoya) try { IST_OSM.camiCevresiBoya(I, I.CAMI_CEVRE); } catch (e) { console.warn('cami çevresi', e); }
    for (const [id, K] of Object.entries(KOPRU)) kopruKur(sahne, KUTULAR, id, K);
    bozdogan(sahne, KUTULAR);
    // Haliç köprüleri (Galata, Atatürk, Haliç Metro): gerçek yerlerinde, iki kıyıya bağlı (istanbul-halic.js, 16 Ara 2026)
    if (window.IST_HALIC) IST_HALIC.kur(I, sahne, KUTULAR);
  };
  Y.YER = YER;
  window.IST_YAPILAR = Y;
})();
