/* Maket İstanbul otomatik gezinti (GEZINTI) ve gezinti müziği.
   - "Hezarfen" adlı rehber dron kısa, orta ya da uzun rotada uçar; biz arkasından izleriz.
   - Yaklaştığı yerin bilgisi sağda görünür; yükseğe çıkınca (Boğaz'da) bilgi küçülür, manzarayı kapatmaz.
   - Müzik: yere göre (cami, saray, hisar, çarşı, deniz) parça seçilir ya da listeden elle seçilir.
     Parçalar kullanıcının sağladığı Pixabay kayıtları (Pixabay İçerik Lisansı); yalnız istenince indirilir.
   Ana betik bağlantıları: dongu → GEZINTI.adim(dt) (fizik yerine), kameraGuncelle → GEZINTI.kamera(dt), IST bloğu → GEZINTI.her(dt, p).
   GEZINTI.film: açılış sayfasından açılan yalnız gezinti (bogaz-gezintisi.js). Doluysa adım, kamera ve müzik sırası ondan gelir. */
(function () {
  const G = { aktif: false };
  const KAN = window.KANAL_GEZI || null;   // Kanal İstanbul maketinde rota, kamera ve yazı kanal-gezinti.js'ten gelir; müzik ve düğmeler buradan
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);

  /* ---------------- MÜZİK ---------------- */
  // k-… türleri: Kanal İstanbul maketinin bölümleri (KANAL.muzikYeri). kz: yüksek kaydedilmiş parçayı öbürlerinin düzeyine (−20 LUFS) indiren
  // katsayı; yalnız kanalda kullanılır, orada gezinti sürerken parça değiştiği için ses birden yükselmesin (ffmpeg loudnorm ile ölçüldü)
  const PARCA = [
    { id: 'turk-klasik', ad: 'Türk klasik', s: 'sabaia123', tur: ['saray', 'deniz', 'genel', 'k-gol'] },
    { id: 'sultanin-yukselisi', ad: 'Sultanın yükselişi', s: 'AKAcademy', tur: ['saray', 'hisar', 'kule', 'deniz', 'genel', 'carsi', 'anit', 'cami', 'k-sazli'], agirlik: 3 },   // öğretmenin en sevdiği: her yerde aday, 3 kat sık (Aralık 2026)
    { id: 'kusatma', ad: 'Kuşatma', s: 'openmindaudio', tur: ['hisar', 'kule', 'k-yarma'] },
    { id: 'balad', ad: 'Doğu baladı', s: 'abydos_music', tur: ['deniz', 'genel', 'k-vadi'] },
    { id: 'neseli-ezgi', ad: 'Neşeli Türk ezgisi', s: 'india_happy', tur: ['carsi', 'genel', 'deniz', 'k-vadi'] },
    { id: 'col-kervani', ad: 'Çöl kervanı', s: 'SergeQuadrado', tur: ['carsi', 'anit', 'k-yarma'] },
    { id: 'sufi-dansi', ad: 'Sufi dansı', s: 'SergeQuadrado', tur: ['cami', 'kule'] },
    { id: 'huzunlu-sufi', ad: 'Hüzünlü sufi', s: 'SergeQuadrado', tur: ['cami'] },
    { id: 'kissa', ad: 'Kıssa', s: 'SergeQuadrado', tur: ['cami', 'anit', 'kuytu'] },
    { id: 'ruya', ad: 'Rüya', s: 'SergeQuadrado', tur: ['cami', 'genel'] },
    // Aralık 2026: arka planda dinlemek için seçilen huzurlu parçalar (öğretmenin seçimi, Pixabay)
    { id: 'bogazda-safak', ad: 'Boğaz\'da şafak', s: 'OpenMindAudio', tur: ['deniz', 'saray', 'genel', 'kule', 'k-gol', 'k-kara'], kz: 0.40, agirlik: 2 },
    { id: 'atlas-turkiye', ad: 'Atlas: Türkiye', s: 'Vadim_Makes_Sound', tur: ['deniz', 'genel', 'anit', 'hisar', 'k-vadi', 'k-kara'], kz: 0.65, agirlik: 2 },
    { id: 'sessiz-sema', ad: 'Sessiz semâ', s: 'Emand_Edroff', tur: ['cami', 'kule', 'genel', 'kuytu'], kz: 0.52 },
    { id: 'dervisin-teslimi', ad: 'Dervişin teslimiyeti', s: 'Emand_Edroff', tur: ['cami', 'deniz', 'genel', 'kuytu', 'k-kara'], kz: 0.61 },
    { id: 'makam-yansimalari', ad: 'Makam yansımaları', s: 'Mohamed_hassan', tur: ['kuytu'], kz: 0.69, agirlik: 3 },   // yalnız kuytu yerlerde (öğretmenin isteği): sık çalmasın, keşfin ödülü olsun
    { id: 'col-kralligi', ad: 'Çöl krallığı', s: 'Vadim_Makes_Sound', tur: ['carsi', 'anit', 'saray', 'genel', 'k-yarma', 'k-vadi'], kz: 0.48 },
    { id: 'sultanin-ordulari', ad: 'Sultanın orduları', s: 'TokyoRifft', tur: ['hisar', 'kule', 'saray', 'k-sazli'], kz: 0.41 },
    { id: 'hosgeldin-ramazan', ad: 'Hoş geldin Ramazan', s: 'Sound_Jam', tur: ['ramazan'] },
    { id: 'ramazan-aile', ad: 'Ramazan ve aile', s: 'Sound_Jam', tur: ['ramazan'] },
    { id: 'ramazan-gecesi', ad: 'Ramazan gecesi', s: 'Sound_Jam', tur: ['ramazan'] },
  ];
  G.PARCA = PARCA;
  const KADEME = [['açık', 0.55], ['kısık', 0.22], ['kapalı', 0]];
  let kademe = 0, secili = 'oto';
  try { const k = localStorage.getItem('dron-ucus-muzik'); if (k != null && +k >= 0 && +k < 3) kademe = +k; secili = localStorage.getItem('dron-ucus-muzik-parca') || 'oto'; } catch (e) { }
  const oyn = [new Audio(), new Audio()]; oyn.forEach((a) => { a.preload = 'none'; a.volume = 0; });
  let aktifO = 0, calan = null, calanTur = null, calmaSure = 0, hedefSes = 0, gecis = 0;
  const ramazanMi = () => { const t = Date.now(); return t > Date.parse('2027-02-07T18:00:00+03:00') && t < Date.parse('2027-03-09T23:59:00+03:00'); };
  function parcaSec(tur) {
    if (secili !== 'oto') return PARCA.find((p) => p.id === secili) || PARCA[0];
    let t = tur || 'genel';
    if (t === 'cami' && ramazanMi() && Math.random() < 0.5) t = 'ramazan';
    const aday = PARCA.filter((p) => p.tur.includes(t) && p.id !== calan);
    const L = aday.length ? aday : PARCA.filter((p) => p.tur.includes('genel'));
    // Ağırlıklı çekiliş: agirlik'ı 3 olan parça torbaya 3 bilet atar.
    const top = L.reduce((t, p) => t + (p.agirlik || 1), 0);
    let r = Math.random() * top;
    for (const p of L) { r -= p.agirlik || 1; if (r < 0) return p; }
    return L[L.length - 1];
  }
  let hazir = null;   // sıradaki için öbür öğede önden açılan parça
  function onden(p) { const o = oyn[1 - aktifO]; if (!p || hazir === p.id || !o.paused) return; o.preload = 'auto'; o.src = 'muzik/' + p.id + '.mp3'; hazir = p.id; }
  let kanEngel = false;
  G.muzikDene = () => { if (!kanEngel) return; const a = oyn[aktifO], s = a.play(); if (s && s.then) s.then(() => { kanEngel = false; KAN.sesEngel(false); }).catch(() => { }); };   // kanal gezintisi: adresle açılınca tarayıcı sesi ilk dokunuşa kadar bekletebilir
  function cal(p, yine) {   // yine: aynı parça bir kez daha, sonu başına binerek
    if (!p || (p.id === calan && !yine)) return;
    const yeni = oyn[1 - aktifO];
    if (hazir !== p.id) yeni.src = 'muzik/' + p.id + '.mp3'; hazir = null;
    yeni.volume = 0; yeni.currentTime = 0; yeni._kz = /^k-/.test(calanTur) || KAN ? p.kz || 1 : 1;
    const s = yeni.play(); if (s && s.catch) s.catch((e) => { if (e && e.name === 'NotAllowedError') { if (G.film) { filmEngel = true; G.film.sesEngel(true); } else if (KAN && G.aktif) { kanEngel = true; KAN.sesEngel(true); } } });
    aktifO = 1 - aktifO; calan = p.id; calmaSure = 0; gecis = 0;
    yeni.onended = () => { if (oyn[aktifO] !== yeni) return; calan = null; if (document.hidden) arkaPlanSonraki(); };   // bitince sıradakini seç
    const b = $('mzAd'); if (b) b.textContent = p.ad;
  }
  /* Arka planda dinleme (Aralık 2026, öğretmenin isteği): sekme gizlenince çizim döngüsü durur ama müzik
     susmaz. Çalan parça sonuna kadar çalar, bitince aynı yer türüne göre sıradaki gelir; kuşlar ve şehir
     sesi de sürer. Radyoyu açık bırakıp başka odaya geçmek gibi: ekran yok ama İstanbul çalmaya devam eder. */
  const seviyeHesap = () => (G.film ? FILM_SES : KADEME[kademe][1] * (G.aktif ? 1 : 0.6));
  function arkaPlanSonraki() {
    if (G.film) return;
    const seviye = seviyeHesap();
    if (seviye <= 0) return;
    cal(turda() ? turParcasi(calanTur) : parcaSec(calanTur === 'secim' ? null : calanTur));
    oyn[aktifO].volume = Math.min(1, seviye * (oyn[aktifO]._kz || 1)); gecis = 1;   // döngü yokken yumuşak geçiş yapılamaz, doğrudan başlar
  }
  document.addEventListener('visibilitychange', () => {
    if (G.film) { const a = oyn[aktifO]; if (document.hidden) oyn.forEach((x) => { if (!x.paused) x.pause(); }); else if (calan && !G.film.sessiz && !filmEngel) { const s = a.play(); if (s && s.catch) s.catch(() => { }); } return; }   // yalnız gezinti: görüntü durunca müzik de bekler
    if (!document.hidden || !calan) return;
    // Yarım kalan geçişi bitir: eski parça sussun, yenisi tam seste kalsın.
    const a = oyn[aktifO], b = oyn[1 - aktifO];
    if (!b.paused) b.pause();
    a.volume = Math.min(1, seviyeHesap() * (a._kz || 1)); gecis = 1;
  });
  /* Boğaz gezintileri baştan sona tek parçayla sürer (28 Ara 2026, öğretmen: "gezintinin başından sonuna kadar ilk çalan parça çalmaya
     devam etsin. Müziği değiştirme."). Açılış sayfasındaki gezintinin parçası bellidir (film.parca); menüdeki "Boğaz turu"nda ilk seçilen
     parça tur bitene kadar kalır, listeden elle seçilen parça onun yerine geçer. Parça turdan kısaysa bitmeden baştan başlar: son
     BAGLA saniyesi kendi girişinin altında söner, arada sessizlik kalmaz. Yavaş bilgisayarda ya da ağda geç açılmasın diye 15 sn önceden hazırlanır. */
  const BAGLA = 5.5;
  let turParca = null, sustu = false;
  const turda = () => !G.film && G.bogazda();
  const bitiyor = (sn) => { const o = oyn[aktifO]; return !!calan && o.duration > 0 && o.duration - o.currentTime < sn; };
  const turParcasi = (tur) => (secili !== 'oto' ? parcaSec() : PARCA.find((p) => p.id === (turParca = turParca || parcaSec(tur).id)));
  // geçiş gerçek saatle ölçülür (yavaş bilgisayarda oyunun kare süresi kısaltılır, onunla geçiş uzardı) ve yeni parça gerçekten çalmaya
  // başlayınca ilerler: o ana kadar eskisi kısılmaz, arada ses çukuru olmaz
  let gecisSaat = 0;
  const gecisIlerle = () => {   // 2,5 sn yumuşak geçiş
    const n = performance.now(), d = Math.min(0.5, Math.max(0, (n - (gecisSaat || n)) / 1000)); gecisSaat = n;
    if (oyn[aktifO].currentTime > 0 || oyn[1 - aktifO].paused) gecis = Math.min(1, gecis + d / 2.5);
  };
  function muzikAdim(dt, tur) {
    const seviye = seviyeHesap();
    if (seviye <= 0) { oyn.forEach((a) => { if (!a.paused) a.pause(); }); if (turda()) sustu = true; else calan = null; return; }   // turda kapatıp açınca parça kaldığı yerden sürer
    calmaSure += dt;
    if (sustu) { sustu = false; const o = oyn[aktifO]; if (calan && o.paused && !o.ended) { const s = o.play(); if (s && s.catch) s.catch(() => { }); } }
    const istenen = secili === 'oto' ? (tur || 'genel') : 'secim';
    // Yer değişince parça hemen kesilmez: en az 150 sn çalar (çoğu parça böylece sonuna kadar dinlenir).
    // Kuytu bir yere girince 15 sn yeter: gizli bir kapıdan girince müziğin de değişmesi keşfi hissettirir.
    const esik = istenen === 'kuytu' ? 15 : 150;
    const yetti = KAN && G.aktif ? oyn[aktifO].currentTime > 45 : calmaSure > esik;   // kanal gezintisinde müzik bölümle birlikte değişir; gerçek çalma süresi: yavaş bilgisayarda kare süresi kısalır, bölüm kaçardı
    if (turda()) { if (!calan) calanTur = istenen; const p = turParcasi(tur); if (bitiyor(BAGLA + 15) && p.id === calan) onden(p); cal(p, bitiyor(BAGLA)); }
    else if (!calan || (secili !== 'oto' && calan !== secili) || (secili === 'oto' && istenen !== calanTur && yetti)) { calanTur = istenen; cal(parcaSec(tur)); }
    gecisIlerle();
    const a = oyn[aktifO], b = oyn[1 - aktifO];
    a.volume = Math.min(1, seviye * gecis * (a._kz || 1));
    b.volume = Math.max(0, Math.min(1, seviye * (1 - gecis) * (b._kz || 1)));
    if (gecis >= 1 && !b.paused) b.pause();
  }
  /* Yalnız gezinti sayfası: tek parça (film.parca) çalar, biterken kendi başına yumuşakça bağlanır. Tarayıcı sayfaya dokunulmadan
     ses başlatmaya izin vermezse gezinti yine sürer; ekrandaki "Müziği aç" düğmesi ya da ilk dokunuş müziği başlatır (dene). */
  const FILM_SES = 0.6;
  let filmCaldi = false, filmEngel = false;
  function filmMuzikAdim() {
    const f = G.film;
    if (f.sessiz) { oyn.forEach((a) => { if (!a.paused) a.pause(); }); return; }
    if (!(filmCaldi && f.sonParca())) {
      const p = PARCA.find((q) => q.id === f.parca);
      if (!calan || bitiyor(BAGLA)) { cal(p, true); filmCaldi = true; } else if (bitiyor(BAGLA + 15)) onden(p);
    }
    gecisIlerle();
    const a = oyn[aktifO], b = oyn[1 - aktifO];
    a.volume = FILM_SES * gecis; b.volume = Math.max(0, Math.min(b.volume, FILM_SES * (1 - gecis)));
    if (gecis >= 1 && !b.paused) b.pause();
  }
  G.filmMuzik = {
    dene() {   // kullanıcı dokunuşu içinde çağrılır
      const a = oyn[aktifO]; if (!G.film || G.film.sessiz || !calan || !a.paused || a.ended) return;
      const s = a.play(); if (s && s.then) s.then(() => { filmEngel = false; G.film.sesEngel(false); }).catch(() => { });
    },
    bastan() { filmCaldi = false; calan = null; },
  };
  G.muzikKademe = () => KADEME[kademe][0];
  // oyun kolundan: parça değiştir (yön: +1 sonraki, −1 önceki) ve açık / kısık / kapalı
  G.muzikSonraki = function (yon) {
    if (kademe === 2) { kademe = 0; }
    if (secili !== 'oto') { const i = PARCA.findIndex((p) => p.id === secili); secili = PARCA[(i + (yon || 1) + PARCA.length) % PARCA.length].id; }
    calan = turParca = null; calmaSure = 0;
    dugmeYaz(); const s = $('mzSec'); if (s) s.value = secili;
    return secili === 'oto' ? 'yere göre seçiliyor' : (PARCA.find((p) => p.id === secili) || {}).ad;
  };
  G.muzikKademeDegis = function () { kademe = (kademe + 1) % KADEME.length; dugmeYaz(); return KADEME[kademe][0]; };
  G.sus = () => { oyn.forEach((a) => { if (!a.paused) a.pause(); }); calan = null; };

  /* ---------------- yerin türü (müzik için) ---------------- */
  const TUR = { ayasofya: 'cami', sultanahmet: 'cami', suleymaniye: 'cami', yenicami: 'cami', ortakoy: 'cami', fatih: 'cami', yavuzselim: 'cami', sehzade: 'cami', beyazitcami: 'cami', nuruosmaniye: 'cami', laleli: 'cami', kucukayasofya: 'cami', mihrimahedirnekapi: 'cami', rustempasa: 'cami', mihrimah: 'cami', semsipasa: 'cami', yenivalide: 'cami', atikvalide: 'cami', cinili: 'cami', nusretiye: 'cami', kilicalipasa: 'cami', camlica: 'cami',
    topkapi: 'saray', dolmabahce: 'saray', ciragan: 'saray', beylerbeyi: 'saray', selimiye: 'saray', kucuksu: 'saray', hidiv: 'saray',
    galata: 'kule', kizkulesi: 'kule', beyazit: 'kule', camlicakule: 'kule', rumelihisari: 'hisar', anadoluhisari: 'hisar', yoros: 'hisar',
    kapalicarsi: 'carsi', hipodrom: 'anit', ayairini: 'anit', bozdogan: 'anit', haydarpasa: 'genel', kuleli: 'saray',
    bogaz: 'deniz', halic: 'deniz', vapurlar: 'deniz', kopru1: 'deniz', kopru2: 'deniz', kopru3: 'deniz', rumelifeneri: 'deniz', anadolufeneri: 'deniz' };

  /* ---------------- ROTALAR ---------------- */
  const YARIMADA = ['topkapi', 'ayairini', 'ayasofya', 'sultanahmet', 'hipodrom', 'kucukayasofya', 'kapalicarsi', 'nuruosmaniye', 'beyazitcami', 'beyazit', 'suleymaniye'];
  const ROTA = KAN ? KAN.ROTA : {
    kisa: { ad: 'Kısa gezinti', alt: 'Tarihi Yarımada', duraklar: [...YARIMADA, 'yenicami', 'galata'] },
    orta: { ad: 'Orta gezinti', alt: 'Tarihi Yarımada, Haliç, Galata', duraklar: [...YARIMADA, 'laleli', 'sehzade', 'bozdogan', 'fatih', 'mihrimahedirnekapi', 'yavuzselim', 'halic', 'rustempasa', 'yenicami', 'galata', 'kilicalipasa', 'nusretiye', 'dolmabahce', 'kizkulesi'] },
    uzun: { ad: 'Uzun gezinti', alt: 'Yarımada, Haliç ve Boğaz', duraklar: [...YARIMADA, 'bozdogan', 'fatih', 'halic', 'yenicami', 'galata', 'dolmabahce', 'ciragan', 'ortakoy', 'kopru1', 'kuleli', 'rumelihisari', 'kopru2', 'anadoluhisari', 'kucuksu', 'beylerbeyi', 'camlica', 'camlicakule', 'cinili', 'atikvalide', 'yenivalide', 'mihrimah', 'semsipasa', 'kizkulesi', 'selimiye', 'haydarpasa'] },
    // Kullanıcı (17 Ara 2026): "Gezintide Yavuz Sultan Selim köprüsüne kadar da gidilsin." Boğaz turu kıyı kıyı kuzeye
    // çıkar, Karadeniz ağzında iki feneri dolaşıp Anadolu yakasından döner; büyük tur bunu Yarımada ve Çamlıca ile birleştirir.
    bogaz: { ad: 'Boğaz turu', alt: 'Dolmabahçe\'den Yavuz Sultan Selim Köprüsü\'ne', duraklar: ['dolmabahce', 'ciragan', 'ortakoy', 'kopru1', 'rumelihisari', 'kopru2', 'kopru3', 'rumelifeneri', 'anadolufeneri', 'yoros', 'hidiv', 'anadoluhisari', 'kucuksu', 'kuleli', 'beylerbeyi', 'kizkulesi'] },
    buyuk: { ad: 'Büyük İstanbul turu', alt: 'Yarımada, Haliç, bütün Boğaz ve Çamlıca', duraklar: [...YARIMADA, 'bozdogan', 'fatih', 'halic', 'yenicami', 'galata', 'dolmabahce', 'ciragan', 'ortakoy', 'kopru1', 'rumelihisari', 'kopru2', 'kopru3', 'rumelifeneri', 'anadolufeneri', 'yoros', 'hidiv', 'anadoluhisari', 'kucuksu', 'kuleli', 'beylerbeyi', 'camlica', 'camlicakule', 'cinili', 'atikvalide', 'yenivalide', 'mihrimah', 'semsipasa', 'kizkulesi', 'selimiye', 'haydarpasa'] },
  };
  G.ROTA = ROTA;
  let yol = null;   // { egri, L, duraklar: [{k, x, z, y, R, s0, s1}], s }

  function kartBul(id) { return I().KARTLAR.find((k) => k.id === id && k.x != null); }
  function yolKur(rotaAd) {
    if (KAN) return (yol = KAN.yolKur());
    const ist = I(), noktalar = [], duraklar = [];
    const zem = (x, z) => ist.zemin(x, z).y;
    const bas = ist.PEDLER && ist.PEDLER[0] ? ist.PEDLER[0] : { x: 0, z: 0, y: 0.4 };
    noktalar.push(new THREE.Vector3(bas.x, zem(bas.x, bas.z) + 2, bas.z));
    noktalar.push(new THREE.Vector3(bas.x + 4, zem(bas.x, bas.z) + 14, bas.z + 4));
    let onX = bas.x, onZ = bas.z;
    for (const id of ROTA[rotaAd].duraklar) {
      const k = kartBul(id); if (!k) continue;
      const tepe = Math.max(k.yuk || 10, zem(k.x, k.z) + 6);
      const R = Math.max(12, Math.min(34, (k.r || 30) * 0.42));
      const y = tepe + Math.max(5, R * 0.35);
      // yörünge: önceki noktadan gelen yönde yaklaş, 150° dön
      const a0 = Math.atan2(onZ - k.z, onX - k.x);
      const yay = [];
      for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * 2.6; yay.push(new THREE.Vector3(k.x + Math.cos(a) * R, y, k.z + Math.sin(a) * R)); }
      // ara nokta: yükseklik binaların ve tepelerin üstünde
      const son = noktalar[noktalar.length - 1], ilk = yay[0];
      const mx = (son.x + ilk.x) / 2, mz = (son.z + ilk.z) / 2, d = Math.hypot(ilk.x - son.x, ilk.z - son.z);
      if (d > 60) {
        let enY = 0; for (let t = 0.1; t < 1; t += 0.1) enY = Math.max(enY, zem(son.x + (ilk.x - son.x) * t, son.z + (ilk.z - son.z) * t));
        const deniz = ist.suMu(mx, mz);
        noktalar.push(new THREE.Vector3(mx, Math.max(enY + 24, deniz ? 42 : 30, (son.y + ilk.y) / 2), mz));
      }
      duraklar.push({ k, x: k.x, z: k.z, y, R, tepe, i0: noktalar.length });
      noktalar.push(...yay);
      onX = yay[4].x; onZ = yay[4].z;
    }
    // dönüş: Sarayburnu iskelesine iniş
    const son = noktalar[noktalar.length - 1];
    noktalar.push(new THREE.Vector3((son.x + bas.x) / 2, Math.max(30, son.y), (son.z + bas.z) / 2));
    noktalar.push(new THREE.Vector3(bas.x + 3, zem(bas.x, bas.z) + 8, bas.z + 3));
    noktalar.push(new THREE.Vector3(bas.x, zem(bas.x, bas.z) + 1.2, bas.z));
    const egri = new THREE.CatmullRomCurve3(noktalar, false, 'centripetal', 0.5);
    const L = egri.getLength();
    // durakların eğri üstündeki konumu (yay uzunluğu). Eskiden eğrinin durağa yakın geçtiği HER yer sayılıyordu: dönüşte
    // 15 Temmuz Köprüsü'nün yanından ikinci kez geçince köprünün aralığı Beylerbeyi'ne kadar uzuyor, bilgi kartı orada
    // takılıyor, FSM'nin kartı geç geliyordu (kullanıcı, 17 Ara 2026). Şimdi her durak yalnız kendi yörünge yayını kapsar.
    const BOL = 24, uz = egri.getLengths((noktalar.length - 1) * BOL);
    const sAt = (i) => uz[Math.min(uz.length - 1, Math.round(i * BOL))];
    for (const d of duraklar) { d.s0 = sAt(d.i0); d.s1 = sAt(d.i0 + 4); }
    duraklar.forEach((d, i) => { d.onceS1 = i ? duraklar[i - 1].s1 : 0; });
    yol = { egri, L, duraklar, s: 0, rota: rotaAd, bas };
    yol.sure = tahminSure(yol);
    return yol;
  }
  // Hız: duraklarda yavaş, aradaki yolda hızlı. Kullanıcı (17 Ara 2026): "harita büyük, bir yerden bir yere gitmek zaman
  // alıyor; gerekirse dron hızlandırılabilsin." Uzun ara yolda dron kendiliğinden hızlanır (yolun ortasında en hızlı,
  // durağa yaklaşırken yavaşlar); ayrıca alttaki çubukta 1×, 2×, 4× hız düğmesi var.
  const HIZ_DURAK = 4.2, HIZ_YOL = 11, HIZ_DENIZ = 15, HIZ_UZUN = 40;
  let carpan = 1;
  function hizAt(s, kat) {
    const c = kat == null ? carpan : kat;
    for (const d of yol.duraklar) if (s > d.s0 - 8 && s < d.s1 + 4) return HIZ_DURAK * Math.min(c, 2);
    const p = yol.egri.getPointAt(Math.min(1, s / yol.L));
    let v = I().suMu(p.x, p.z) && p.y > 35 ? HIZ_DENIZ : HIZ_YOL;
    // en yakın iki durağa (ya da başlangıca/bitişe) uzaklık: ara yol uzunsa ortasında hızlan
    let geri = s, ileri = yol.L - s;
    for (const d of yol.duraklar) { if (d.s1 + 4 <= s) geri = Math.min(geri, s - d.s1 - 4); else if (d.s0 - 8 >= s) ileri = Math.min(ileri, d.s0 - 8 - s); }
    const pay = Math.min(geri, ileri);
    if (pay > 30) v = Math.min(HIZ_UZUN, v + (pay - 30) * 0.12);
    return v * c;
  }
  function tahminSure(y) { let t = 0; for (let s = 0; s < y.L; s += 5) t += 5 / hizAt(s, 1); return t; }

  /* ---------------- REHBER DRON: "Hezarfen" ---------------- */
  // İMZA DAMGASI: sitenin yörüngeli küp simgesi, yuvarlak gövdenin sırtına mühür gibi basılır.
  // Gövdeyle aynı küreden kesilmiş ince bir "kabuk" parçası; doku düz izdüşümle (yukarıdan / yandan bakınca dümdüz okunur) yerleşir.
  let damgaDoku = null;
  function damgaDokusu() {
    if (damgaDoku) return damgaDoku;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    damgaDoku = new THREE.CanvasTexture(c); damgaDoku.anisotropy = 4;
    const img = new Image();
    img.onload = () => {   // yuvarlak mühür: lacivert daire, beyaz ince halka, içinde simge
      const x = c.getContext('2d'); x.clearRect(0, 0, 256, 256);
      x.save(); x.beginPath(); x.arc(128, 128, 116, 0, Math.PI * 2); x.clip(); x.fillStyle = '#1d3b8b'; x.fillRect(0, 0, 256, 256); x.drawImage(img, 6, 6, 244, 244); x.restore();
      x.beginPath(); x.arc(128, 128, 113, 0, Math.PI * 2); x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke();
      damgaDoku.needsUpdate = true; };
    img.src = '../simge.svg';
    return damgaDoku;
  }
  function imzaDamga(govde) {
    const r = govde.geometry.parameters.radius * 1.012, S = govde.scale;
    const malz = new THREE.MeshStandardMaterial({ map: damgaDokusu(), transparent: true, roughness: 0.5, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    // eksen: 'y' üst, 'x' yanlar; boy: damganın gerçek (ölçekli) genişliği
    const parca = (eksen, isaret, boy) => {
      const g = new THREE.SphereGeometry(r, 40, 24), P = g.attributes.position, uv = g.attributes.uv, tut = [];
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i) * S.x, y = P.getY(i) * S.y, z = P.getZ(i) * S.z;   // gerçek (ölçekli) konum
        let u, v, on;
        if (eksen === 'y') { u = x / boy + 0.5; v = -z / boy + 0.5; on = P.getY(i) * isaret > 0; }
        else { u = (isaret > 0 ? -z : z) / boy + 0.5; v = y / boy + 0.5; on = P.getX(i) * isaret > 0; }
        uv.setXY(i, u, v); tut.push(on && u > -0.25 && u < 1.25 && v > -0.25 && v < 1.25);   // kenar dokunun saydamlığıyla çizilir
      }
      const idx = g.index.array, yeni = [];
      for (let i = 0; i < idx.length; i += 3) if (tut[idx[i]] && tut[idx[i + 1]] && tut[idx[i + 2]]) yeni.push(idx[i], idx[i + 1], idx[i + 2]);
      g.setIndex(yeni);
      const m = new THREE.Mesh(g, malz); m.renderOrder = 1; govde.add(m);
    };
    parca('y', 1, 0.16);
  }
  let rehber = null;
  function rehberYap() {
    const g = new THREE.Group();
    const m = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.25, emissive: e || '#000' });
    const govde = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), m('#11756f')); govde.scale.set(1.25, 0.55, 1.6); g.add(govde);
    const serit = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24), m('#d9a63c')); serit.rotation.x = Math.PI / 2; serit.scale.set(1.25, 1.6, 1); g.add(serit);
    const goz = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), m('#bfe9ff', '#3a8fb5')); goz.position.set(0, -0.01, -0.15); g.add(goz);
    // Hezarfen'e selam: iki ince kanat
    const kanatG = new THREE.BoxGeometry(0.32, 0.008, 0.09);
    for (const sg of [-1, 1]) { const k = new THREE.Mesh(kanatG, m('#f2ead8')); k.position.set(sg * 0.26, 0.01, 0.03); k.rotation.z = sg * 0.12; k.rotation.y = sg * 0.18; g.add(k);
      const uc = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.009, 0.09), m('#b8323a')); uc.position.set(sg * 0.43, 0.03, 0.06); uc.rotation.z = sg * 0.12; g.add(uc); }
    const pervaneler = [];
    for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), m('#2b2f33')); kol.rotation.z = Math.PI / 2; kol.rotation.y = Math.atan2(z, -x); kol.position.set(x / 2, 0.02, z / 2); g.add(kol);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.004, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false })); p.position.set(x, 0.05, z); g.add(p); pervaneler.push(p);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), m('#d9a63c')); motor.position.set(x, 0.03, z); g.add(motor);
    }
    const isik = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#7dffb0' })); isik.position.set(0, -0.05, 0.14); g.add(isik);
    imzaDamga(govde);   // imza: yörüngeli küp, gövdenin sırtına basılı yuvarlak mühür
    g.userData = { pervaneler, isik };
    g.scale.setScalar(2.4);
    return g;
  }

  /* ---------------- GEZİNTİ ---------------- */
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), kamP = new THREE.Vector3(), kamH = new THREE.Vector3();
  let duraklat = false, yakinDurak = null, bitisT = 0, ilkKare = true;
  G.film = null;
  G.bogazda = () => G.aktif && (!!G.film || !!(yol && yol.rota === 'bogaz'));   // iki Boğaz gezintisinden biri sürüyor mu (açılış sayfasındaki ve menüdeki "Boğaz turu"): denetim filosu gizlenir
  G.baslat = function (rotaAd) {
    if (typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    yolKur(rotaAd);
    if (!rehber) { rehber = rehberYap(); sahne.add(rehber); }
    rehber.visible = true;
    G.aktif = true; duraklat = false; ilkKare = true; bitisT = 0; carpan = 1; if ($('gezHiz')) $('gezHiz').textContent = '1×';
    uc.hiz.set(0, 0, 0); uc.yerde = false;
    $('gezSec').hidden = true; $('gezCubuk').hidden = false; $('gezBilgi').hidden = true;
    $('gezRota').textContent = ROTA[rotaAd].ad;
    if (kademe === 2) { kademe = 0; dugmeYaz(); }   // gezintide müzik açılır (sonra kapatılabilir)
    calan = turParca = null; sustu = false;
    document.body.classList.add('gezinti'); if (KAN) KAN.basla();
  };
  G.bitir = function (sessiz) {
    if (!G.aktif || G.film) return;
    G.aktif = false;
    if (rehber) rehber.visible = false;
    $('gezCubuk').hidden = true; $('gezBilgi').hidden = true;
    document.body.classList.remove('gezinti'); if (KAN) KAN.bitti();
    // dron iskeleye, şarj pedinin üstüne iner
    const b = yol.bas, ist = I();
    uc.poz.set(b.x, Math.max(ist.zemin(b.x, b.z).y, b.y || 0) + fz.ayak + 0.05, b.z);
    uc.hiz.set(0, 0, 0); uc.yerde = true; uc.gaz = 0; uc.roll = uc.pitch = 0;
    if (uc._son) uc._son.copy(uc.poz); if (uc.onceki) uc.onceki.copy(uc.poz);
    if (typeof girdi !== 'undefined') girdi.gaz = 0;
    if (typeof kameraAni !== 'undefined') kameraAni = true;
    if (!sessiz && typeof bildir === 'function') bildir(KAN ? KAN.bitis : 'Gezinti bitti: dron Sarayburnu iskelesine indi. Şimdi sıra sende!', 3500);
  };
  G.adim = function (dt) {
    if (G.film) { G.film.adim(dt); return; }
    if (!yol) return;
    if (KAN) { if (KAN.adim(rehber, carpan, duraklat)) G.bitir(); else $('gezIlerleme').style.width = (KAN.oran() * 100).toFixed(1) + '%'; return; }
    if (!duraklat) yol.s += hizAt(yol.s) * dt;
    if (yol.s >= yol.L) { G.bitir(); return; }
    const u = Math.min(1, yol.s / yol.L);
    yol.egri.getPointAt(u, _p); yol.egri.getTangentAt(u, _t);
    // gerçek dron: rehberin konumunda görünmez taşınır (etiketler, ses, kartlar doğru yerde)
    uc.poz.copy(_p); if (uc._son) uc._son.copy(_p); if (uc.onceki) uc.onceki.copy(_p);
    uc.hiz.copy(_t).multiplyScalar(hizAt(yol.s)); uc.yerde = false; uc.gaz = 0.5;
    const yawH = Math.atan2(-_t.x, -_t.z);
    let dy = yawH - uc.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); uc.yaw += dy * Math.min(1, dt * 3);
    uc.pitch = -0.12; uc.roll = Math.max(-0.35, Math.min(0.35, -dy * 1.2));
    if (rehber) {
      rehber.position.copy(_p);
      rehber.rotation.set(0, 0, 0); rehber.rotation.order = 'YXZ'; rehber.rotation.y = uc.yaw; rehber.rotation.x = uc.pitch * 0.8; rehber.rotation.z = uc.roll;
      rehber.userData.pervaneler.forEach((p, i) => { p.rotation.y += dt * 40 * (i % 2 ? 1 : -1); });
      rehber.userData.isik.visible = (performance.now() / 600 | 0) % 2 === 0;
    }
    // yakındaki durak
    yakinDurak = null; let enU = 1e9;
    for (const d of yol.duraklar) {   // kart, durağa varmadan biraz önce gelir; aralıklar çakışırsa yaklaşılan durak kazanır
      const on = Math.max(30, (d.s0 - (d.onceS1 || 0)) * 0.45);
      if (yol.s > d.s0 - on && yol.s < d.s1 + 12) { const u = Math.abs(yol.s - (d.s0 + d.s1) / 2); if (u < enU) { enU = u; yakinDurak = d; } }
    }
    bilgiYaz(_p);
    $('gezIlerleme').style.width = (u * 100).toFixed(1) + '%';
  };
  G._dene = (ad) => { yolKur(ad); return yol; };   // başsız deneme için
  G.rehberPoz = () => (G.film ? G.film.poz() : G.aktif && rehber ? rehber.position : null);
  G.kamera = function (dt) {
    if (G.film) { G.film.kamera(dt); return; }
    if (KAN) { KAN.kamera(); return; }
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const yer = I().zemin(_p.x, _p.z).y;
    const ileri = _t.clone().setY(0).normalize();
    let w = 0;
    if (yakinDurak) { const r = Math.hypot(_p.x - yakinDurak.x, _p.z - yakinDurak.z); w = Math.max(0, Math.min(1, 1.6 - r / (yakinDurak.R * 1.3))); }
    const D = 1.9 + w * 2.4, H = 0.55 + w * 1.3;
    const hedefP = _p.clone().addScaledVector(ileri, -D); hedefP.y += H;
    if (w > 0) { const dis = new THREE.Vector3(_p.x - yakinDurak.x, 0, _p.z - yakinDurak.z).normalize(); hedefP.addScaledVector(dis, w * 2.5); }
    hedefP.y = Math.max(hedefP.y, yer + 1.2);
    const bak = _p.clone().addScaledVector(ileri, 4);
    if (w > 0) bak.lerp(new THREE.Vector3(yakinDurak.x, yakinDurak.tepe * 0.75 + yer * 0.25, yakinDurak.z), w * 0.8);
    const sic = ilkKare || kamP.distanceTo(hedefP) > 30;   // ilk kare ya da büyük atlama: kamera doğrudan yerine
    const k = sic ? 1 : 1 - Math.exp(-dt * 2.2), k2 = sic ? 1 : 1 - Math.exp(-dt * 1.8);
    kamP.lerp(hedefP, k); kamH.lerp(bak, k2); ilkKare = false;
    kamera.position.copy(kamP); kamera.lookAt(kamH); kamera.fov = 60;
    kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  let sonBilgi = null;
  function bilgiYaz(p) {
    const el = $('gezBilgi'), ist = I();
    const yuksek = p.y - ist.zemin(p.x, p.z).y > 36;
    const k = yakinDurak && yakinDurak.k;
    if (!k) { el.hidden = true; sonBilgi = null; return; }
    el.hidden = false;
    el.classList.toggle('kucuk', yuksek);
    if (sonBilgi === k.id) return;
    sonBilgi = k.id;
    el.innerHTML = `<div class="gb-ust"><h3>${k.ad}</h3><span>${k.yil || ''}</span></div><p>${k.metin}</p>${k.benzetme ? `<p class="gb-benz">${k.benzetme}</p>` : ''}`;
  }

  /* ---------------- her kare (gezinti dışında da): müzik ---------------- */
  /* Kuytu yerler: gizli kartı olan iç mekânlar (Yerebatan, cami ve saray içleri), sürpriz keşifler ve
     seyir noktaları. Ana yoldan sapıp bir köşeye girince oraya özel, daha seyrek parçalar çalar. */
  let kuytuSaat = 1, kuytuMu = false;
  function kuytuBak(p, ist) {
    if (!ist || !ist.KARTLAR) return false;
    for (const k of ist.KARTLAR) {
      if (!k.gizli) continue;
      try { if (k.kosul ? k.kosul(p, true) : (k.x != null && Math.hypot(p.x - k.x, p.z - k.z) < (k.r || 20) * 1.2)) return true; } catch (e) { }
    }
    return false;
  }
  G.her = function (dt, p) {
    if (G.film) { G.film.her(dt, p); filmMuzikAdim(); return; }
    let tur = 'genel';
    const ist = I();
    kuytuSaat += dt; if (kuytuSaat > 0.5) { kuytuSaat = 0; kuytuMu = kuytuBak(p, ist); }   // yarım saniyede bir bakmak yeter
    const kan = window.KANAL && KANAL.muzikYeri && KANAL.muzikYeri(p); if (KAN && G.aktif) KAN.her();
    if (kan) tur = KAN && G.aktif ? KAN.muzik[kan] || kan : kan;   // Kanal İstanbul bölgesi: kendi maketinde de, Maket İstanbul'dan uçarak gelince de
    else if (kuytuMu) tur = 'kuytu';
    else if (G.aktif && yakinDurak) tur = TUR[yakinDurak.k.id] || 'genel';
    else if (ist && ist.KARTLAR) {
      let en = null; for (const k of ist.KARTLAR) { if (k.x == null || k.gizli) continue; const d = Math.hypot(p.x - k.x, p.z - k.z); if (d < Math.max(40, (k.r || 30) * 1.2) && (!en || d < en.d)) en = { k, d }; }
      if (en) tur = TUR[en.k.id] || 'genel'; else if (ist.suMu(p.x, p.z)) tur = 'deniz';
    }
    muzikAdim(dt, tur);
  };

  /* ---------------- ARAYÜZ ---------------- */
  function dugmeYaz() {
    const b = $('bMuzik'); if (b) { b.textContent = 'Müzik: ' + KADEME[kademe][0]; b.setAttribute('aria-label', 'Müzik: ' + KADEME[kademe][0]); }
    document.querySelectorAll('#mzKademe button').forEach((x) => x.classList.toggle('secili', +x.dataset.k === kademe));
    try { localStorage.setItem('dron-ucus-muzik', String(kademe)); localStorage.setItem('dron-ucus-muzik-parca', secili); } catch (e) { }
  }
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#gezSec,#mzPanel{position:absolute;right:max(12px,env(safe-area-inset-right));top:64px;width:min(400px,calc(100% - 24px));background:var(--gece,#0c1415);color:#fff;border-left:4px solid #d9a63c;padding:14px;z-index:12;pointer-events:auto;box-shadow:0 10px 30px rgba(0,0,0,.4);font-size:14px;line-height:1.45;max-height:calc(100% - 90px);overflow:auto}
#gezSec[hidden],#mzPanel[hidden],#gezCubuk[hidden],#gezBilgi[hidden]{display:none}
#gezSec h3,#mzPanel h3{margin:0 0 4px;font-size:17px}
#gezSec .gs-rota{display:grid;gap:8px;margin:10px 0}
#gezSec .gs-rota button,#gezSec .gs-kanal{display:flex;justify-content:space-between;align-items:center;text-align:left;padding:10px 12px;background:#18292b;border:1px solid #2c4547;color:#fff;font:600 15px/1.3 inherit;cursor:pointer;border-radius:3px}
#gezSec .gs-kanal{text-decoration:none}#gezSec .gs-rota button small,#gezSec .gs-kanal small{display:block;font-weight:400;opacity:.75;font-size:12.5px}
#gezSec .gs-rota button:hover,#gezSec .gs-kanal:hover{border-color:#d9a63c}
#gezSec label,#mzPanel label{display:block;margin-top:8px;font-size:13px;opacity:.85}
#gezSec select,#mzPanel select{width:100%;margin-top:4px;padding:7px;background:#18292b;color:#fff;border:1px solid #2c4547;font-size:14px}
.gs-kapat{position:absolute;right:8px;top:6px;background:none;border:0;color:#fff;font-size:22px;cursor:pointer}
#mzKademe{display:flex;gap:6px;margin-top:8px}#mzKademe button{flex:1;padding:7px;background:#18292b;color:#fff;border:1px solid #2c4547;cursor:pointer}#mzKademe button.secili{border-color:#d9a63c;background:#2a2414}
#mzPanel .mz-calan{margin-top:8px;font-size:12.5px;opacity:.75}
#gezCubuk{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(34px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;background:rgba(12,20,21,.82);color:#fff;padding:6px 8px 6px 14px;z-index:12;pointer-events:auto;font:600 14px/1.2 inherit;border-radius:3px}
#gezCubuk .gc-cizgi{width:120px;height:4px;background:#2c4547;position:relative}#gezIlerleme{position:absolute;left:0;top:0;bottom:0;background:#d9a63c;width:0}
#gezCubuk button{background:#18292b;color:#fff;border:1px solid #2c4547;padding:6px 10px;cursor:pointer;font:600 13px inherit}
#gezBilgi{position:absolute;right:max(12px,env(safe-area-inset-right));top:72px;width:min(360px,calc(100% - 24px));background:rgba(12,20,21,.84);color:#fff;border-left:4px solid #d9a63c;padding:12px 14px;z-index:11;font-size:14px;line-height:1.5;transition:all .5s ease;max-height:55vh;overflow:hidden}
#gezBilgi .gb-ust{display:flex;justify-content:space-between;align-items:baseline;gap:8px}#gezBilgi h3{margin:0;font-size:18px}#gezBilgi .gb-ust span{color:#ffcf7a;font-size:13px}
#gezBilgi p{margin:8px 0 0}#gezBilgi .gb-benz{color:#bfe6d8;font-style:italic}
#gezBilgi.kucuk{top:72px;width:auto;max-width:60%;padding:6px 12px;background:rgba(12,20,21,.55)}#gezBilgi.kucuk p,#gezBilgi.kucuk .gb-ust span{display:none}#gezBilgi.kucuk h3{font-size:15px}
body.gezinti #gazG,body.gezinti #kolSol,body.gezinti #kolSag,body.gezinti #kolTasi,body.gezinti #kasifKart,body.gezinti #gorevP,body.gezinti #fizikP,body.gezinti #telem,body.gezinti #ok,body.gezinti #bOto,body.gezinti #bKamera{display:none!important}
@media (max-width:700px){#gezBilgi{font-size:13px;max-height:38vh}#gezBilgi:not(.kucuk) p.gb-benz{display:none}#gezCubuk .gc-cizgi{width:60px}}`;
    document.head.append(st);
    const hud = $('hud') || document.body;
    const sec = document.createElement('div'); sec.id = 'gezSec'; sec.hidden = true; sec.setAttribute('role', 'dialog');
    const dk = (s) => Math.max(1, Math.round(s / 60));
    sec.innerHTML = `<button class="gs-kapat" type="button" aria-label="Kapat">×</button><h3>${KAN ? KAN.baslik : 'Otomatik İstanbul gezintisi'}</h3>
      <p style="margin:0;opacity:.85">${KAN ? KAN.tanit : 'Rehber dron Hezarfen uçar, sen izlersin. Yaklaştığı yerin hikâyesi sağda görünür.'}</p>
      <div class="gs-rota">${Object.entries(ROTA).map(([k, r]) => `<button type="button" data-r="${k}"><span>${r.ad}<small>${r.alt} · ${r.duraklar.length} durak</small></span><small data-sure="${k}"></small></button>`).join('')}${KAN ? '' : '<a class="gs-kanal" href="?harita=kanal&amp;gezinti=kanal"><span>Kanal İstanbul gezintisi<small>Planlanan proje · kendi maketinde açılır</small></span><small>›</small></a>'}</div>
      <label>Müzik<select id="gsMuzik"><option value="oto">Yere göre (otomatik)</option>${PARCA.map((p) => `<option value="${p.id}">${p.ad}</option>`).join('')}<option value="yok">Müzik yok</option></select></label>`;
    hud.append(sec);
    sec.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('gs-kapat')) { sec.hidden = true; return; }
      if (b.dataset.r) G.baslat(b.dataset.r);
    });
    const mz = document.createElement('div'); mz.id = 'mzPanel'; mz.hidden = true;
    mz.innerHTML = `<button class="gs-kapat" type="button" aria-label="Kapat">×</button><h3>Müzik</h3>
      <div id="mzKademe">${KADEME.map((k, i) => `<button type="button" data-k="${i}">${k[0][0].toUpperCase() + k[0].slice(1)}</button>`).join('')}</div>
      <label>Parça<select id="mzSec"><option value="oto">Yere göre (otomatik)</option>${PARCA.map((p) => `<option value="${p.id}">${p.ad}</option>`).join('')}</select></label>
      <p class="mz-calan">Çalan: <span id="mzAd">—</span></p>
      <p class="mz-calan">Müzikler: Pixabay (Pixabay İçerik Lisansı) · ${[...new Set(PARCA.map((p) => p.s))].join(', ')}</p>`;
    hud.append(mz);
    mz.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('gs-kapat')) { mz.hidden = true; return; }
      if (b.dataset.k != null) { kademe = +b.dataset.k; dugmeYaz(); }
    });
    const secimDegis = (v) => {
      if (v === 'yok') { kademe = 2; secili = 'oto'; } else { secili = v; if (kademe === 2) kademe = 0; }
      calan = null; $('mzSec').value = secili; $('gsMuzik').value = kademe === 2 ? 'yok' : secili; dugmeYaz();
    };
    $('mzSec').addEventListener('change', (e) => secimDegis(e.target.value));
    $('gsMuzik').addEventListener('change', (e) => secimDegis(e.target.value));
    $('mzSec').value = secili; $('gsMuzik').value = kademe === 2 ? 'yok' : secili;
    const cubuk = document.createElement('div'); cubuk.id = 'gezCubuk'; cubuk.hidden = true;
    cubuk.innerHTML = `<span id="gezRota"></span><span class="gc-cizgi"><span id="gezIlerleme"></span></span><button type="button" id="gezHiz" aria-label="Gezinti hızı">1×</button><button type="button" id="gezDur">Duraklat</button><button type="button" id="gezBitir">Bitir</button>`;
    hud.append(cubuk);
    $('gezHiz').addEventListener('click', () => { carpan = carpan === 1 ? 2 : carpan === 2 ? 4 : 1; $('gezHiz').textContent = carpan + '×'; $('gezHiz').setAttribute('aria-label', 'Gezinti hızı ' + carpan + ' kat'); });
    $('gezDur').addEventListener('click', () => { duraklat = !duraklat; $('gezDur').textContent = duraklat ? 'Devam' : 'Duraklat'; });
    $('gezBitir').addEventListener('click', () => G.bitir());
    const bilgi = document.createElement('div'); bilgi.id = 'gezBilgi'; bilgi.hidden = true; bilgi.setAttribute('aria-live', 'polite');
    hud.append(bilgi);
    // düğmeler
    const dg = document.querySelector('.dugmeler');
    if (dg) {
      const bg = document.createElement('button'); bg.id = 'bGezinti'; bg.type = 'button'; bg.textContent = 'Gezinti'; bg.title = KAN ? 'Otomatik gezinti: planlanan hattı baştan başa' : 'Otomatik İstanbul gezintisi: kısa, orta, uzun';
      const bm = document.createElement('button'); bm.id = 'bMuzik'; bm.className = 'ek'; bm.type = 'button'; bm.title = 'Müzik: aç, kıs, kapat ya da parça seç';
      const ref = $('bSes'); dg.insertBefore(bg, dg.firstChild); if (ref) ref.after(bm); else dg.append(bm);
      bg.addEventListener('click', () => {
        if (G.aktif) { G.bitir(); return; }
        mz.hidden = true; sec.hidden = !sec.hidden;
        if (!sec.hidden) for (const r of Object.keys(ROTA)) { try { const y = yolKur(r); sec.querySelector(`[data-sure="${r}"]`).textContent = '≈ ' + dk(y.sure) + ' dk'; } catch (e) { } }
      });
      bm.addEventListener('click', () => { sec.hidden = true; mz.hidden = !mz.hidden; });
    }
    dugmeYaz();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  G._yol = () => yol;
  G._rehberYap = rehberYap;   // test/önizleme için
  window.GEZINTI = G;
})();
