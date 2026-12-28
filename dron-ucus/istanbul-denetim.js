/* Maket İstanbul: DENETİM FİLOSU (hava dronları, kara araçları, deniz araçları)
   Kullanıcı isteği (17 Ara 2026): "Topkapı Sarayı'nın sahile taraf olan duvarlarının altı boş ... bu tarz hataları
   ve sıkıntıları sürekli denetlemen için bir sistem geliştirmeni istiyorum ... havadan tarayan bir denetim dronu ...
   karada ve denizde denetleme yapan iki araç daha yap ... gezintiler esnasında bu denetleme araçlarının çalıştıklarını
   da görmek isterim." ve "denetim araçları göstermelik olmasın gerçekten bu iş yapsınlar ... bölgeler belirleyip her
   bölgeye hizmeti en hızlı sağlayacak şekilde ve sayıda denetim aracı yap".

   Araçlar gerçekten denetler: her araç kendi rotasındaki her noktaya gittiğinde o noktanın çevresindeki yapıları,
   evleri, yolları, tekne rotalarını şehrin kendi verisinden (yükseklik haritası, çarpışma kutuları, şeritler) tek tek
   sınar. Bulduğu her hata haritaya kırmızı bir işaret diker ve Denetim Merkezi'nin raporuna yazılır.
     • Hava dronu: yapıların ve evlerin altı boş mu (yamaçta ya da kıyıda havada kalan köşe), tamamen havada asılı
       parça var mı.
     • Kara aracı: yol suya giriyor mu, çok dik mi, yolun üstünde bina var mı, köprü yolu boşlukta mı bitiyor; yanından
       geçtiği arabalar suda mı.
     • Deniz aracı: tekne rotaları karadan geçiyor mu, denizdeki yapılar sudan kopuk mu; yanından geçtiği tekneler karada mı.
   Bölgeler: şehir eşit karelere bölünür; her karenin iş yükü (kara alanı, yol uzunluğu, deniz alanı) ölçülür ve aracın
   bir turu hedef süreyi (TUR_HEDEF) geçmeyecek kadar araç verilir. Benzetme: belediye temizlik ekipleri gibi; kalabalık
   mahalleye çok ekip, sakin mahalleye bir ekip, her ekip kendi sokaklarını bir turda bitirir.
   Başsız (tarayıcısız) deneme için: IST_DENETIM.tamTara() bütün şehri bir seferde tarar ve bulgu listesini verir. */
(function () {
  'use strict';
  const DN = {};
  let I = null, sahne = null, K = null, EV = null;

  /* ---------------- ayarlar ---------------- */
  const ESIK_YAPI = 0.3;      // yapı köşesinin altındaki boşluk (birim; harita 1:10, yani 3 m)
  const ESIK_EV = 0.4;        // ev köşesinin altındaki boşluk
  const ESIK_HAVA = 0.5;      // tamamen havada asılı parça
  // yol eğimi sınırı (yükselme / yatay). Maketin tepeleri dikeyde 1,5 kat abartılı (I.DIKEY): gerçekte %36'lık yokuş
  // (İstanbul'un en dik sokakları %30-35) maketin üstünde %54 görünür. Eskiden sınır 0,45'ti: gerçekte %30'luk yokuşu da bulgu sayıyordu.
  const DIK_GERCEK = 0.36; let DIK = 0.54;
  const HUCRE = 8;
  const DERIN = 0.15;          // şerit noktası binanın duvarından en az bu kadar içerideyse (araba duvara gömülür)
  let KENAR = { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9 };            // arama ızgarası
  const ATLA = new Set(['kopru', 'galataKopru', 'ataturkKopru', 'kopruDirek', 'kopruCati', 'ped', 'iskele', 'durak', 'peron', 'pano', 'araba', 'tekne', 'tunelAgzi', 'kemer', 'tasit']);
  const YOL_ATLA = new Set(['kopru', 'galataKopru', 'ataturkKopru', 'kopruDirek', 'kopruCati', 'tunelAgzi', 'kemer', 'ped', 'durak', 'peron', 'pano', 'araba', 'tekne', 'iskele', 'tasit']);
  const AD = { cami: 'cami', saray: 'saray', kule: 'kule', okul: 'okul', hisar: 'hisar', gar: 'gar', anit: 'anıt', carsi: 'çarşı', kilise: 'kilise', fener: 'fener', ev: 'ev', minare: 'minare' };
  const TUR = {
    temelsiz: 'Yapının altı boş', evTemelsiz: 'Evin altı boş', havada: 'Havada asılı parça',
    yolSuda: 'Yol suya giriyor', yolDik: 'Yol çok dik', yolBina: 'Yolun üstünde bina', yolKopuk: 'Köprü yolu boşlukta bitiyor',
    rotaKara: 'Tekne rotası karadan geçiyor', tekneKarada: 'Tekne karada', arabaSuda: 'Araba suda', suYapi: 'Denizdeki yapı sudan kopuk',
    // 17 Ara 2026 geri bildirimi (öğretmen: "karaköyde arabalar havadan uçuyor", "gemiler birbirinin içinden geçiyor")
    yolHavada: 'Yol havada asılı', arabaHavada: 'Araba havada gidiyor', tekneCakisma: 'Tekneler iç içe geçiyor',
    // 21 Ara 2026 (öğretmen: "herhangi bir binanın navigasyondaki gerçek yeri neyse maketteki yeri de tam olarak doğru olsun")
    konum: 'Gerçek konumundan kaymış',
    // 22 Ara 2026 (öğretmen: "Nur Osmaniye kapalı çarşının içine gömülmüş, Yeni Cami neredeyse sahilde. Denetim nerede?"):
    // merkez doğru olsa da büyütülmüş model komşusunun gerçek yerine ya da denize taşabilir; bunlar da ölçülür.
    izTasma: 'Başka bir yapının gerçek yerine taşıyor', kiyiYakin: 'Kıyıya gerçeğinden çok yakın',
    // 22 Ara 2026 (öğretmen: "gemilerin Kız Kulesi'nin içinden geçtiğini gördüm... hem kara hem deniz taşıtları mantıklı hareket etsin"):
    // teknenin bütün gövdesi (yalnız ortası değil) karaya ve sudaki yapılara, arabalar birbirine karşı sınanır
    tekneYapi: 'Tekne bir yapının içinden geçiyor', arabaCakisma: 'Arabalar iç içe geçiyor'
  };
  DN.TUR = TUR;

  /* ---------------- yardımcılar ---------------- */
  // haritanın dışında zemin ufuk arazisidir (otoyollar oraya uzanır)
  const disYer = (x, z) => { const K = I.HARITA_KUTU; if (!K || !K.ufuk || !(x < K.x0 || x > K.x1 || z < K.z0 || z > K.z1)) return null; return window.IST_OSM && window.IST_OSM.ufukY ? window.IST_OSM.ufukY(I, x, z) : null; };
  const zem = (x, z) => { const u = disYer(x, z); if (u != null) return u; const r = I.zemin(x, z); return r.su ? 0 : r.y; };
  const suMu = (x, z) => disYer(x, z) == null && I.zemin(x, z).su;
  const HAVA_PAY = 0.7;   // aracın altı yerden 7 m'den fazla boşsa havada sayılır
  const yerUstu = (x, z) => { const r = I.zemin(x, z), kb = I.kopruYuzey ? I.kopruYuzey(x, z) : null; return Math.max(r.su ? 0.4 : r.y, kb == null ? -1e9 : kb); };
  function tekneCakisma(x, z, R, B) {   // iki teknenin gövdesi iç içe mi (döndürülmüş dikdörtgenler; kısaltılmış: burun ve kıç payı)
    const D = window.IST_DENIZ; if (!D || !D.TEKNE || !D.TIPLER) return;
    const L = D.TEKNE.filter((t) => Math.abs(t.x - x) <= R && Math.abs(t.z - z) <= R);
    const ic = (a, b, Ta, Tb) => { const hx = Math.cos(a.yaw), hz = -Math.sin(a.yaw), dx = b.x - a.x, dz = b.z - a.z;
      const ileri = Math.abs(dx * hx + dz * hz), yan = Math.abs(-dx * hz + dz * hx); return ileri < (Ta.L + Tb.L) * 0.35 && yan < (Ta.B + Tb.B) * 0.4; };
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], Ta = D.TIPLER[a.tip], Tb = D.TIPLER[b.tip]; if (!Ta || !Tb || a.iskele && b.iskele) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) > (Ta.L + Tb.L) * 0.5) continue;
      if (ic(a, b, Ta, Tb) && ic(b, a, Tb, Ta)) B.push({ tur: 'tekneCakisma', x: (a.x + b.x) / 2, y: 0.5, z: (a.z + b.z) / 2, ad: a.tip + '+' + b.tip, olcu: 0 });
    }
  }
  let YERLER = [];
  function yakinYer(x, z) {
    let en = null, enD = 260;
    for (const y of YERLER) { const d = Math.hypot(y.x - x, y.z - z); if (d < enD) { enD = d; en = y.ad; } }
    return en;
  }
  const YER_GIZLI = /^(ic_|bogaz$|vapurlar$|tramvay$|gemiler1453$|halic$)/;
  const YER_AD = { kopru1: '15 Temmuz Köprüsü', kopru2: 'FSM Köprüsü', kopru3: 'Yavuz Sultan Selim Köprüsü', hidiv: 'Hidiv Kasrı', camlica: 'Çamlıca Camii', camlicakule: 'Çamlıca Kulesi', sehzade: 'Şehzade', mihrimahedirnekapi: 'Edirnekapı Mihrimah', mihrimah: 'Mihrimah Sultan', fatih: 'Fatih', yavuzselim: 'Yavuz Selim', beyazitcami: 'Beyazıt Camii', nuruosmaniye: 'Nuruosmaniye', laleli: 'Laleli', yenivalide: 'Yeni Valide', atikvalide: 'Atik Valide', cinili: 'Çinili Camii', nusretiye: 'Nusretiye', kilicalipasa: 'Kılıç Ali Paşa', ayairini: 'Aya İrini', kucukayasofya: 'Küçük Ayasofya', rustempasa: 'Rüstem Paşa', hipodrom: 'Hipodrom', bozdogan: 'Bozdoğan Kemeri', ayasofya: 'Ayasofya', sultanahmet: 'Sultanahmet', topkapi: 'Topkapı Sarayı', suleymaniye: 'Süleymaniye', yenicami: 'Yeni Cami', galata: 'Galata Kulesi', dolmabahce: 'Dolmabahçe', ciragan: 'Çırağan', beylerbeyi: 'Beylerbeyi', kizkulesi: 'Kız Kulesi', rumelihisari: 'Rumeli Hisarı', anadoluhisari: 'Anadolu Hisarı', haydarpasa: 'Haydarpaşa', sirkeci: 'Sirkeci', kapalicarsi: 'Kapalıçarşı', semsipasa: 'Şemsi Paşa', selimiye: 'Selimiye', kuleli: 'Kuleli', ortakoy: 'Ortaköy', beyazit: 'Beyazıt', yoros: 'Yoros', kucuksu: 'Küçüksu', rumelifeneri: 'Rumeli Feneri', anadolufeneri: 'Anadolu Feneri' };
  const yerAdi = (k) => YER_AD[k] || (k.charAt(0).toUpperCase() + k.slice(1));
  const kartAd = (k) => { const c = I && (I.KARTLAR || []).find((o) => o.id === k); return c ? c.ad : yerAdi(k); };

  // eksen hizalı kutular için sayım sıralı ızgara (yüz binlerce ev için Map yerine düz diziler)
  function Izgara(L, sec) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const b of L) { if (b.x0 < x0) x0 = b.x0; if (b.z0 < z0) z0 = b.z0; if (b.x1 > x1) x1 = b.x1; if (b.z1 > z1) z1 = b.z1; }
    const nx = Math.max(1, Math.ceil((x1 - x0) / HUCRE) + 1), nz = Math.max(1, Math.ceil((z1 - z0) / HUCRE) + 1);
    const say = new Int32Array(nx * nz + 1);
    const hx = (x) => Math.min(nx - 1, Math.max(0, ((x - x0) / HUCRE) | 0)), hz = (z) => Math.min(nz - 1, Math.max(0, ((z - z0) / HUCRE) | 0));
    const sec2 = [];
    for (let i = 0; i < L.length; i++) { if (sec && !sec(L[i])) continue; sec2.push(i); const b = L[i]; for (let a = hx(b.x0); a <= hx(b.x1); a++) for (let c = hz(b.z0); c <= hz(b.z1); c++) say[c * nx + a + 1]++; }
    for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
    const yer = say.slice(), dizi = new Int32Array(say[say.length - 1]);
    for (const i of sec2) { const b = L[i]; for (let a = hx(b.x0); a <= hx(b.x1); a++) for (let c = hz(b.z0); c <= hz(b.z1); c++) dizi[yer[c * nx + a]++] = i; }
    return {
      nokta(x, z, f) { if (x < x0 - HUCRE || z < z0 - HUCRE || x > x1 + HUCRE || z > z1 + HUCRE) return; const h = hz(z) * nx + hx(x); for (let k = say[h]; k < say[h + 1]; k++) if (f(dizi[k]) === true) return true; },
      alan(ax0, ax1, az0, az1, f) { for (let a = hx(ax0); a <= hx(ax1); a++) for (let c = hz(az0); c <= hz(az1); c++) { const h = c * nx + a; for (let k = say[h]; k < say[h + 1]; k++) if (f(dizi[k]) === true) return true; } }
    };
  }
  let KI = null, EI = null, KS = [];   // KS: KI kurulurken kutuların kopyası. Gemi, araç, insan kutuları uçuşta eklenip silindiği için K'nin sıra numaraları kayar; uçuş sırasındaki sorgular bu kopyaya bakar

  /* ---------------- birbirine dokunan parçalar: yere bağlı mı ----------------
     Döndürülmüş bir kiriş eksen hizalı küçük hücrelere bölünür; hücreler birbirine dokunur, uçtaki hücre direğe oturur.
     Hücreler birleşik kümeler olarak ele alınır: kümenin bir parçası yere (ya da köprüye, iskeleye) değiyorsa küme ayaktadır. */
  let ATA = null, BAGLI = null, RAPORLU = null;
  function KOK(i) { while (ATA[i] !== i) { ATA[i] = ATA[ATA[i]]; i = ATA[i]; } return i; }
  function baglar() {
    const n = K.length; ATA = new Int32Array(n); BAGLI = new Uint8Array(n); RAPORLU = new Uint8Array(n);
    for (let i = 0; i < n; i++) ATA[i] = i;
    const t = 0.06;
    for (let i = 0; i < n; i++) {
      const b = K[i];
      KI.alan(b.x0 - t, b.x1 + t, b.z0 - t, b.z1 + t, (j) => {
        if (j <= i) return; const c = K[j];
        if (c.x0 <= b.x1 + t && c.x1 >= b.x0 - t && c.z0 <= b.z1 + t && c.z1 >= b.z0 - t && c.y0 <= b.ust + t && c.ust >= b.y0 - t) { const a = KOK(i), d = KOK(j); if (a !== d) ATA[a] = d; }
      });
    }
    for (let i = 0; i < n; i++) {
      const b = K[i]; let yer = ATLA.has(b.ad) || b.temel;
      if (!yer) { const P = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]]; for (const p of P) if (b.y0 <= zem(p[0], p[1]) + ESIK_HAVA) { yer = true; break; } }
      if (yer) BAGLI[KOK(i)] = 1;
    }
  }

  /* ---------------- lazer: altında gerçekten bir şey var mı ----------------
     Çarpışma kutuları her parçayı içermez (ince sütunlar, kubbe kasnakları). Bu yüzden "havada" ya da "altı boş"
     görünen bir parçanın altına, sahnedeki gerçek çizimlere aşağı doğru ışın gönderilir (dronun lazer mesafe ölçeri). */
  let ISIN_L = null, RC = null;
  const _o = { x: 0 }, _V1 = typeof THREE !== 'undefined' ? new THREE.Vector3() : null, _V2 = typeof THREE !== 'undefined' ? new THREE.Vector3(0, -1, 0) : null;
  function isinHazirla() {
    ISIN_L = []; const sh = I.ctx && I.ctx.sahne; if (!sh || typeof THREE === 'undefined') return;
    RC = new THREE.Raycaster(); RC.params.Line.threshold = 0.005; RC.params.Points.threshold = 0.005;
    sh.updateMatrixWorld(true);
    const bx = new THREE.Box3();
    sh.traverseVisible((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.isInstancedMesh) return;   // çoğaltılmış çizimler (ağaç parçaları) çok büyük: kutu hesabı tarayıcıyı bekletir
      const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
      bx.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);
      if (bx.max.x - bx.min.x > 260 || bx.max.z - bx.min.z > 260) return;   // arazi, deniz: yer zaten ölçülüyor
      ISIN_L.push({ m: o, x0: bx.min.x, x1: bx.max.x, z0: bx.min.z, z1: bx.max.z, y0: bx.min.y, y1: bx.max.y });
    });
  }
  const _V3 = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  function adaylar(x0, x1, z0, z1, ya, yu) { const A = []; for (const o of ISIN_L) if (x1 >= o.x0 && x0 <= o.x1 && z1 >= o.z0 && z0 <= o.z1 && o.y0 < yu && o.y1 > ya) A.push(o.m); return A; }
  // b kutusunun (px, pz) noktası ile g yer yüksekliği arasında çizim var mı: önce dikey ışın (taş, basamak),
  // sonra kutunun altından yatay ışınlar (sütun, ağaç gövdesi, ayak: dikey ışın ince gövdeyi ıskalar)
  function lazer(b, px, pz, g) {
    if (!ISIN_L || !RC) return false;
    const uz = b.y0 - g - 0.06; if (uz <= 0.02) return true;
    const y1 = b.y0 + 0.25;
    let A = adaylar(px, px, pz, pz, g, y1);
    if (A.length) { RC.set(_V1.set(px, y1, pz), _V2); RC.near = 0; RC.far = uz + 0.25; if (RC.intersectObjects(A, false).length) return true; }
    A = adaylar(b.x0 - 0.1, b.x1 + 0.1, b.z0 - 0.1, b.z1 + 0.1, g, b.y0);
    if (!A.length) return false;
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    for (const f of [0.35, 0.7]) {
      const hy = b.y0 - uz * f;
      for (const [ox, oz, dx, dz, L] of [[b.x0 - 0.05, pz, 1, 0, w + 0.1], [b.x1 + 0.05, pz, -1, 0, w + 0.1], [px, b.z0 - 0.05, 0, 1, d + 0.1], [px, b.z1 + 0.05, 0, -1, d + 0.1],
        [b.x0 - 0.05, (b.z0 + b.z1) / 2, 1, 0, w + 0.1], [(b.x0 + b.x1) / 2, b.z0 - 0.05, 0, 1, d + 0.1]]) {
        RC.set(_V1.set(ox, hy, oz), _V3.set(dx, 0, dz)); RC.near = 0; RC.far = L;
        if (RC.intersectObjects(A, false).length) return true;
      }
    }
    return false;
  }

  // havada görünen bir parçanın (birbirine değen kutular) altını sık yatay ışınlarla tarar:
  // ağaç gövdesi, ince sütun gibi kutusu olmayan taşıyıcıları bulur. Yalnız şüpheli birkaç parça için çalışır.
  function govde(k, g) {
    if (!ISIN_L || !RC) return false;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity;
    for (let j = 0; j < K.length; j++) if (ATA[j] !== undefined && KOK(j) === k) { const c = K[j]; if (c.x0 < x0) x0 = c.x0; if (c.x1 > x1) x1 = c.x1; if (c.z0 < z0) z0 = c.z0; if (c.z1 > z1) z1 = c.z1; if (c.y0 < y0) y0 = c.y0; }
    if (!(x1 - x0 < 40 && z1 - z0 < 40)) return false;
    const uz = y0 - g; if (uz <= 0.05) return true;
    const A = adaylar(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, g, y0 + 0.1); if (!A.length) return false;
    const w = x1 - x0 + 0.4, d = z1 - z0 + 0.4, n = Math.min(40, Math.ceil(Math.max(w, d) / 0.08));
    for (const f of [0.3, 0.6, 0.9]) {
      const hy = y0 - uz * f;
      for (let i = 0; i <= n; i++) {
        RC.near = 0; RC.set(_V1.set(x0 - 0.2, hy, z0 - 0.2 + d * i / n), _V3.set(1, 0, 0)); RC.far = w; if (RC.intersectObjects(A, false).length) return true;
        RC.set(_V1.set(x0 - 0.2 + w * i / n, hy, z0 - 0.2), _V3.set(0, 0, 1)); RC.far = d; if (RC.intersectObjects(A, false).length) return true;
      }
    }
    return false;
  }

  /* ---------------- tek tek denetimler (her biri bulgu ya da null verir) ---------------- */
  function ornekler(b, ic) {   // kutunun köşeleri ve uzun kenarları boyunca noktalar
    const P = [], ax = b.x0 + ic, bx = b.x1 - ic, az = b.z0 + ic, bz = b.z1 - ic;
    const nu = Math.min(8, Math.max(1, Math.ceil((bx - ax) / 1.5))), nv = Math.min(8, Math.max(1, Math.ceil((bz - az) / 1.5)));
    for (let i = 0; i <= nu; i++) { const x = ax + (bx - ax) * i / nu; P.push([x, az], [x, bz]); }
    for (let j = 1; j < nv; j++) { const z = az + (bz - az) * j / nv; P.push([ax, z], [bx, z]); }
    return P;
  }
  function destekli(i, x, z, y0, esik) {   // bu noktada kutunun altında onu taşıyan başka bir kutu var mı
    return KI.nokta(x, z, (j) => { if (j === i) return; const c = K[j]; if (x >= c.x0 - 0.05 && x <= c.x1 + 0.05 && z >= c.z0 - 0.05 && z <= c.z1 + 0.05 && c.y0 < y0 - 0.02 && c.ust >= y0 - esik) return true; }) === true;
  }
  function yapiDenetle(i) {
    const b = K[i]; if (!b || ATLA.has(b.ad) || b.temel) return null;
    if (b.x1 - b.x0 < 0.15 || b.z1 - b.z0 < 0.15) return null;   // ince direk, korkuluk
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const P = ornekler(b, 0.06);
    let gmax = -Infinity, enBos = 0, enP = null, suda = 0;
    for (const p of P) { const r = I.zemin(p[0], p[1]); const g = r.su ? 0 : r.y; if (r.su) suda++; if (g > gmax) gmax = g; const bos = b.y0 - g; if (bos > enBos) { enBos = bos; enP = p; } }
    if (b.y0 > gmax + ESIK_HAVA) {   // hiçbir köşesi yere değmiyor: dokunduğu parçalar üzerinden yere bağlı olmalı
      const k = KOK(i);
      if (!BAGLI[k] && !RAPORLU[k] && lazer(b, cx, cz, gmax)) BAGLI[k] = 1;   // sütuna, ağaç gövdesine oturuyor
      if (!BAGLI[k] && !RAPORLU[k] && govde(k, gmax)) BAGLI[k] = 1;   // ince gövde: bütün parçanın altını sık ışınla tara
      if (!BAGLI[k] && !RAPORLU[k]) { RAPORLU[k] = 1; return { tur: suda === P.length ? 'suYapi' : 'havada', x: cx, y: b.y0, z: cz, ad: b.ad, olcu: b.y0 - gmax }; }
      return null;
    }
    if (enBos > ESIK_YAPI && (b.x1 - b.x0 > 0.7 || b.z1 - b.z0 > 0.7)) {   // yere oturuyor ama bir köşesi boşlukta (yamaç, kıyı); ince selvi, fener gibi tek gövdeli süsler hariç
      let bos = 0, bp = null;
      for (const p of P) { const g = zem(p[0], p[1]), d = b.y0 - g; if (d > ESIK_YAPI && d > bos && !destekli(i, p[0], p[1], b.y0, ESIK_YAPI)) { bos = d; bp = p; } }
      if (bp && (lazer(b, bp[0], bp[1], b.y0 - bos) || govde(KOK(i), b.y0 - bos))) bp = null;   // altında kutusu olmayan bir taş, sütun var
      if (bp) return { tur: 'temelsiz', x: bp[0], y: b.y0, z: bp[1], ad: b.ad, olcu: bos };
    }
    return null;
  }
  function evDenetle(i) {
    const b = EV[i]; if (!b || b.ad !== 'ev') return null;
    const P = [[b.x0 + 0.05, b.z0 + 0.05], [b.x1 - 0.05, b.z0 + 0.05], [b.x0 + 0.05, b.z1 - 0.05], [b.x1 - 0.05, b.z1 - 0.05]];
    let bos = 0, bp = null;
    if (b.x0 < KENAR.x0 || b.x1 > KENAR.x1 || b.z0 < KENAR.z0 || b.z1 > KENAR.z1) return null;   // haritanın kesildiği kenar
    // çok parçalı binada üst kat ya da teras alttaki parçanın üstüne oturur: o noktada altında başka bir parça varsa boş sayılmaz
    const altta = (x, z) => EI.nokta(x, z, (j) => { if (j === i) return; const c = EV[j]; if ((c.ad === 'ev' || c.ad === 'cami' || c.ad === 'cati') && x >= c.x0 - 0.1 && x <= c.x1 + 0.1 && z >= c.z0 - 0.1 && z <= c.z1 + 0.1 && c.y0 < b.y0 - 0.02 && c.ust >= b.y0 - ESIK_EV) return true; }) === true;
    for (const p of P) { const d = b.y0 - zem(p[0], p[1]); if (d > bos && !(d > ESIK_EV && altta(p[0], p[1]))) { bos = d; bp = p; } }
    if (bos > ESIK_EV) return { tur: 'evTemelsiz', x: bp[0], y: b.y0, z: bp[1], ad: 'ev', olcu: bos };
    return null;
  }
  function yolBinaVar(x, y, z) {   // şerit noktasında araç boyu yükseklikte bir kutu var mı
    let ad = null;
    KI.nokta(x, z, (j) => { const c = K[j]; if (YOL_ATLA.has(c.ad)) return; if (x > c.x0 + 0.04 && x < c.x1 - 0.04 && z > c.z0 + 0.04 && z < c.z1 - 0.04 && c.y0 < y + 0.25 && c.ust > y + 0.08) { ad = c.ad; return true; } });
    if (!ad && EI) EI.nokta(x, z, (j) => { const c = EV[j]; if (c.ad !== 'ev' && c.ad !== 'cami') return; const hx = (c.x1 - c.x0) / 2 - DERIN, hz = (c.z1 - c.z0) / 2 - DERIN; if (hx <= 0 || hz <= 0) return;
      // ev kutuları dönük binanın kabaca kutusu: köşeleri binanın dışına taşar, bu yüzden kutunun içindeki eşkenar dörtgene bakılır
      if (Math.abs(x - (c.x0 + c.x1) / 2) / hx + Math.abs(z - (c.z0 + c.z1) / 2) / hz <= 1 && c.y0 < y + 0.25 && c.ust > y + 0.08) { ad = c.ad; return true; } });
    return ad;
  }
  function seritDenetle(si) {   // bir şeridin bütün noktaları; şerit başına her türden en çok bir bulgu
    const T = window.IST_TRAFIK, s = T && T.SERIT[si]; if (!s) return [];
    const B = [], var_ = {};
    const ekle = (o) => { if (!var_[o.tur]) { var_[o.tur] = 1; B.push(o); } };
    const p = s.p;
    for (let k = 0; k < p.length; k++) {
      const [x, y, z] = p[k];
      if (!s.kopru) {
        const r = I.zemin(x, z);
        if (r.su && y < 0.5 && !(I.kopruYuzey && I.kopruYuzey(x, z) != null)) ekle({ tur: 'yolSuda', x, y: 0, z, ad: 'yol', olcu: 0 });
        const ad = yolBinaVar(x, y, z); if (ad) ekle({ tur: 'yolBina', x, y, z, ad, olcu: 0 });
      }
      if (k) {
        const [a, b, c] = p[k - 1], yat = Math.hypot(x - a, z - c);
        if (yat > 0.4 && Math.abs(y - b) / yat > DIK) ekle({ tur: 'yolDik', x, y, z, ad: 'yol', olcu: Math.abs(y - b) / yat });
        // iki nokta arası da sınanır: uzun bir parçada yol iki tepe arasından havada geçebilir (köprü değilse)
        if (!s.kopru) { const n = Math.min(40, Math.ceil(yat)); for (let j = 1; j < n; j++) { const u = j / n, qx = a + (x - a) * u, qz = c + (z - c) * u, qy = b + (y - b) * u, ust = qy - yerUstu(qx, qz); if (ust > HAVA_PAY) { ekle({ tur: 'yolHavada', x: qx, y: qy, z: qz, ad: 'yol', olcu: ust }); break; } } }
      }
    }
    // köprü şeridi bir yere bağlanmadan bitiyorsa (devamı yok, ucu suyun ya da boşluğun üstünde)
    if (s.kopru && (!s.devam || !s.devam.length)) {
      const [x, y, z] = p[p.length - 1], g = zem(x, z);
      const HK = I.HARITA_KUTU, kenarda = HK && (x < HK.x0 + 2 || x > HK.x1 - 2 || z < HK.z0 + 2 || z > HK.z1 - 2);   // haritanın kenarı: yol ufuk arazisinde devam eder
      if (y - g > 0.6 && !kenarda) {
        let bagli = false;
        for (const t of KOPRU_SERIT) { if (t === s) continue; const q = t.p[0]; if (Math.abs(q[0] - x) < 3 && Math.abs(q[2] - z) < 3 && Math.abs(q[1] - y) < 1.5) { bagli = true; break; } }
        if (!bagli) ekle({ tur: 'yolKopuk', x, y, z, ad: 'köprü', olcu: y - g });
      }
    }
    return B;
  }
  let KOPRU_SERIT = [];
  function rotaDenetle(ti) {   // teknenin rotası: ardışık noktalar arası 4 birimde bir sınanır; iskele yanaşması hariç
    const D = window.IST_DENIZ, t = D && D.TEKNE[ti]; if (!t || !t.yol) return [];
    const Y = t.yol, B = [];
    for (let k = 0; k < Y.length; k++) {
      const a = Y[k], b = Y[(k + 1) % Y.length];
      const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 4));
      let kara = 0, kx = 0, kz = 0;
      for (let i = 1; i < n; i++) {
        const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
        const yakinIskele = (a.iskele && Math.hypot(x - a.x, z - a.z) < 14) || (b.iskele && Math.hypot(x - b.x, z - b.z) < 14);
        if (!yakinIskele && !suMu(x, z) && !(I.kopruYuzey && I.kopruYuzey(x, z) != null)) { kara++; if (kara === 1) { kx = x; kz = z; } }
      }
      if (kara >= 2) { B.push({ tur: 'rotaKara', x: kx, y: 0.5, z: kz, ad: t.tip, olcu: kara * L / n }); break; }
    }
    return B;
  }
  // canlı: arabalar ve tekneler o an nerede
  function seritNokta(s, d) {
    const p = s.p, kum = s.kum; if (!p || !kum) return null;
    let i = 1; while (i < kum.length - 1 && kum[i] < d) i++;
    const a = p[i - 1], b = p[i], L = (kum[i] - kum[i - 1]) || 1, u = Math.min(1, Math.max(0, (d - kum[i - 1]) / L));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  function canliAraba(x, z, R, B) {
    const T = window.IST_TRAFIK; if (!T || !T.ARAC) return;
    for (const a of T.ARAC) {
      if (!a.s || a.s.kopru) continue;
      const q0 = a.s.p[0]; if (R < 1e8 && Math.abs(q0[0] - x) > R + (a.s.L || 0) + 5) continue;
      const q = seritNokta(a.s, a.d); if (!q || Math.abs(q[0] - x) > R || Math.abs(q[2] - z) > R) continue;
      if (q[1] < 0.5 && suMu(q[0], q[2]) && !(I.kopruYuzey && I.kopruYuzey(q[0], q[2]) != null)) B.push({ tur: 'arabaSuda', x: q[0], y: 0, z: q[2], ad: a.tip || 'araba', olcu: 0 });
      else { const ust = q[1] - yerUstu(q[0], q[2]); if (ust > HAVA_PAY) B.push({ tur: 'arabaHavada', x: q[0], y: q[1], z: q[2], ad: a.tip || 'araba', olcu: ust }); }
    }
  }
  function govdeNokta(t, T) {   // gövde dikdörtgeninin kenarları ve burnu (kıç ve baş payı %5)
    const c = Math.cos(t.yaw), s = Math.sin(t.yaw), L = T.L * 0.45, Bb = T.B * 0.45, P = [], n = Math.max(2, Math.ceil(T.L / 2.5));
    for (let i = 0; i <= n; i++) { const lx = -L + 2 * L * i / n; P.push([lx, -Bb], [lx, Bb]); }
    P.push([T.L * 0.49, 0]);
    return P.map(([lx, lz]) => [t.x + lx * c + lz * s, t.z - lx * s + lz * c]);
  }
  function canliTekne(x, z, R, B) {
    const D = window.IST_DENIZ; if (!D || !D.TEKNE) return;
    for (const t of D.TEKNE) {
      if (Math.abs(t.x - x) > R || Math.abs(t.z - z) > R || t.acik) continue;
      const T = D.TIPLER && D.TIPLER[t.tip], yanasik = t.iskele || t.bekle > 0;
      if (!T) { if (!yanasik && !suMu(t.x, t.z)) B.push({ tur: 'tekneKarada', x: t.x, y: 0.5, z: t.z, ad: t.tip, olcu: 0 }); continue; }
      for (const [px, pz] of govdeNokta(t, T)) {
        if (!yanasik && !suMu(px, pz) && !(I.kopruYuzey && I.kopruYuzey(px, pz) != null)) { B.push({ tur: 'tekneKarada', x: px, y: 0.5, z: pz, ad: t.tip, olcu: 0 }); break; }
        let yapi = null;
        KI.alan(px, px, pz, pz, (j) => { const b = KS[j]; if (!b || b.gemi || b.arac || b.tekne || b.ust <= 0.4 || b.y0 >= T.H + 0.3 || (yanasik && b.ad === 'iskele')) return; if (px >= b.x0 && px <= b.x1 && pz >= b.z0 && pz <= b.z1) { yapi = b; return true; } });
        if (yapi) { B.push({ tur: 'tekneYapi', x: px, y: 0.5, z: pz, ad: t.tip + ' / ' + (AD[yapi.ad] || yapi.ad || 'yapı'), olcu: 0 }); break; }
      }
    }
  }
  function arabaCakisma(x, z, R, B) {   // iki arabanın gövdesi iç içe mi (aynı yükseklikte, döndürülmüş dikdörtgenler, %80 boy)
    const T = window.IST_TRAFIK; if (!T || !T.ARAC || !T.TIP) return;
    const AKk = T.AK || 0.6, G = new Map(), L = [];
    for (const a of T.ARAC) { if (a.x == null || Math.abs(a.x - x) > R || Math.abs(a.z - z) > R) continue; L.push(a); const k = Math.floor(a.x / 4) + ',' + Math.floor(a.z / 4); let h = G.get(k); if (!h) G.set(k, h = []); h.push(a); }
    const gorulen = new Set();
    for (const a of L) {
      const i0 = Math.floor(a.x / 4), j0 = Math.floor(a.z / 4), ta = T.TIP[a.tip];
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const b of G.get((i0 + di) + ',' + (j0 + dj)) || []) {
        if (b === a || Math.abs(a.y - b.y) > 0.5 || gorulen.has(b)) continue;
        const tb = T.TIP[b.tip], dx = b.x - a.x, dz = b.z - a.z, c = Math.cos(a.yaw), s = Math.sin(a.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < (ta.L + tb.L) / 2 * AKk * 0.8 && Math.abs(lz) < (ta.W + tb.W) / 2 * AKk * 0.8) B.push({ tur: 'arabaCakisma', x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2, ad: (a.tip || 'araba') + '+' + (b.tip || 'araba'), olcu: 0 });
      }
      gorulen.add(a);
    }
  }

  /* ---------------- konum denetimi ----------------
     Simge yapının maketteki yeri, gerçek koordinatıyla (IST_YAPILAR.GERCEK: Vikipedi, Kültür Envanteri...) karşılaştırılır.
     Sapma metre olarak yazılır. Pay: 40 m ya da büyük yapılarda yarıçapın beşte biri (saray bahçesinin neresi "saray" sayılır). */
  const KONUM_PAY = 4;   // birim (40 m)
  function konumOlc(id) {
    const Y = window.IST_YAPILAR, g = Y && Y.GERCEK && Y.GERCEK[id], y = Y && Y.YER[id];
    if (!g || !y || y.x == null) return null;
    const [gx, gz] = I.P(g.lat, g.lon);
    let mx = y.x, mz = y.z;
    if (g.yerel) { const c = Math.cos(y.aci || 0), s = Math.sin(y.aci || 0), lx = g.yerel[0] * y.olcek, lz = g.yerel[1] * y.olcek; mx += lx * c + lz * s; mz += -lx * s + lz * c; }
    return { id, gx, gz, mx, mz, d: Math.hypot(gx - mx, gz - mz), pay: Math.max(KONUM_PAY, (y.r || 0) * 0.2), kaynak: g.kaynak };
  }
  function konumDenetle(id) {
    const k = konumOlc(id);
    if (!k || k.d <= k.pay) return null;
    return { tur: 'konum', x: k.gx, y: 1, z: k.gz, ad: id, olcu: k.d, kaynak: k.kaynak };
  }
  DN.konumlar = () => Object.keys((window.IST_YAPILAR && IST_YAPILAR.GERCEK) || {}).map(konumOlc).filter(Boolean);
  /* Yer ilişkisi denetimi (22 Ara 2026): yalnız merkez noktası yetmez. Her simge yapının gerçek bina izi OSM'den bulunur
     (cami, kilise, tarihi yapı; gerçek koordinatı içinde kalan ya da 60 m içindeki iz). Sonra:
     - izTasma: bir yapının maketteki yere basan parçaları başka bir simge yapının gerçek izinin %10'undan fazlasını kaplıyor mu
       (ör. büyük Kapalıçarşı modelinin Nuruosmaniye'nin üstüne binmesi, Topkapı surunun Aya İrini'nin içinden geçmesi)
     - kiyiYakin: kıyı yapısı olmayan bir yapının modeli kıyıya, gerçek izinin uzaklığının yarısından daha çok yaklaşmış mı
       (iz yapının yalnız bir parçasıysa, ör. Topkapı'da bir köşk, ölçülmez) */
  let IZ_ES = null;
  function izEslestir() {
    if (IZ_ES) return IZ_ES;
    const Y = window.IST_YAPILAR, O = window.IST_OSM; IZ_ES = {};
    if (!Y || !Y.GERCEK || !Y.IZ || !O || !O.izler) return IZ_ES;
    const IZ = O.izler();
    for (const [id, gr] of Object.entries(Y.GERCEK)) {
      if (!Y.IZ[id]) continue;
      const [gx, gz] = I.P(gr.lat, gr.lon);
      let f = IZ.find((q) => gx >= q.x0 && gx <= q.x1 && gz >= q.z0 && gz <= q.z1 && O.icinde(q.p, gx, gz));
      if (!f) { let d = 6; for (const q of IZ) { if (q.A < 4) continue; const e = Math.hypot(q.x - gx, q.z - gz); if (e < d) { d = e; f = q; } } }
      const C = Y.izKoseleri(id); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of C) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      let A = 0; for (const r of Y.IZ[id].L) A += (r[1] - r[0]) * (r[3] - r[2]);
      // Saray, kale gibi büyük yapılarda koordinatın düştüğü iz yalnız bir köşkü gösterir: o yapının kıyı ölçüsü onunla yapılmaz
      if (f && A > f.A * 8) f.parca = true;
      IZ_ES[id] = { f, C, x0, x1, z0, z1, A };
    }
    return IZ_ES;
  }
  const kiyiUzak = (x, z) => { if (suMu(x, z)) return 0; const k = I.kiyiNokta && I.kiyiNokta(x, z); return k ? Math.hypot(k.x - x, k.z - z) : 1e9; };
  function izDenetle(id) {
    const E = izEslestir(), e = E[id], Y = window.IST_YAPILAR, O = window.IST_OSM, out = [];
    if (!e) return out;
    // bu yapının gerçek izine taşan başka yapılar
    const F = e.f;
    if (F) {
      let n = 0; const kap = {};
      const aday = Object.keys(E).filter((j) => j !== id && !(E[j].x1 < F.x0 || E[j].x0 > F.x1 || E[j].z1 < F.z0 || E[j].z0 > F.z1));
      if (aday.length) for (let x = F.x0 + 0.2; x <= F.x1; x += 0.4) for (let z = F.z0 + 0.2; z <= F.z1; z += 0.4) {
        if (!O.icinde(F.p, x, z)) continue; n++;
        for (const j of aday) if (Y.izde(j, x, z)) kap[j] = (kap[j] || 0) + 1;
      }
      for (const [j, k] of Object.entries(kap)) if (k / n > 0.1) out.push({ tur: 'izTasma', x: F.x, y: 1, z: F.z, ad: j, hedef: id, olcu: k * 0.16, oran: k / n });
      // kıyı: kıyı yapısı değilse
      const y = Y.YER[id];
      if (y && y.kiyi == null && !y.su && !F.parca) {
        let r = 1e9; for (const [x, z] of F.p) r = Math.min(r, kiyiUzak(x, z));
        let m = 1e9, mx = 0, mz = 0; for (const [x, z] of e.C) { const d = kiyiUzak(x, z); if (d < m) { m = d; mx = x; mz = z; } }
        if (r >= 3 && m < r * 0.5) out.push({ tur: 'kiyiYakin', x: mx, y: 1, z: mz, ad: id, olcu: m, gercek: r });
      }
    }
    return out;
  }
  function simgeDenetle(id) { const L = izDenetle(id); const k = konumDenetle(id); if (k) L.unshift(k); return L; }
  DN.izler = () => { const L = []; for (const id of Object.keys(izEslestir())) L.push(...izDenetle(id)); return L; };

  /* ---------------- bulgu defteri ---------------- */
  const BULGU = [], ANAHTAR = new Map();
  DN.BULGU = BULGU;
  let yeniBulguCb = null;
  function bulguEkle(o, arac) {
    const k = o.tur + ':' + Math.round(o.x / 2) + ':' + Math.round(o.z / 2);
    if (ANAHTAR.has(k)) { const e = ANAHTAR.get(k); e.son = zaman; return null; }
    o.anahtar = k; o.yer = yakinYer(o.x, o.z); o.bolge = bolgeAd(o.x, o.z); o.zaman = zaman; o.son = zaman; o.arac = arac ? arac.ad : 'tam tarama';
    ANAHTAR.set(k, o); BULGU.push(o);
    if (yeniBulguCb) yeniBulguCb(o);
    return o;
  }
  function bulguYazi(o) {
    const yer = o.yer ? yerAdi(o.yer) + ' yakını' : o.bolge;
    const olcu = o.tur === 'yolDik' ? ' (eğim %' + Math.round(o.olcu * 100) + ')' : o.olcu > 0.05 ? ' (' + (o.olcu * 10).toFixed(1).replace('.', ',') + ' m)' : '';
    const ad = AD[o.ad] ? ' [' + AD[o.ad] + ']' : '';
    if (o.tur === 'konum') return TUR.konum + ': ' + kartAd(o.ad) + ' (' + Math.round(o.olcu * 10) + ' m, kaynak: ' + (o.kaynak || 'Vikipedi') + ')';
    if (o.tur === 'izTasma') return kartAd(o.ad) + ' modeli ' + kartAd(o.hedef) + ' yapısının gerçek yerine taşıyor (izinin %' + Math.round(o.oran * 100) + ' kadarı, ' + Math.round(o.olcu * 100) + ' m²)';
    if (o.tur === 'kiyiYakin') return TUR.kiyiYakin + ': ' + kartAd(o.ad) + ' (kıyıya ' + Math.round(o.olcu * 10) + ' m; gerçekte ' + Math.round(o.gercek * 10) + ' m)';
    return TUR[o.tur] + ad + ': ' + yer + olcu;
  }
  DN.bulguYazi = bulguYazi;

  /* ---------------- bölgeler ---------------- */
  const BOLGE_KENAR = 560, TUR_HEDEF = 300;   // saniye: her aracın bir turu en çok bu kadar sürsün
  const HIZ = { hava: 16, kara: 8, deniz: 10 }, SERIT_EN = { hava: 70, deniz: 90 };
  let BOLGE = [], BX0 = 0, BZ0 = 0, BNX = 0, BNZ = 0;
  function bolgeAd(x, z) { const b = bolgeBul(x, z); return b ? b.ad : 'şehir dışı'; }
  function bolgeBul(x, z) { const a = Math.floor((x - BX0) / BOLGE_KENAR), c = Math.floor((z - BZ0) / BOLGE_KENAR); if (a < 0 || c < 0 || a >= BNX || c >= BNZ) return null; return BOLGE[c * BNX + a] || null; }
  function bolgeAdiBul(x0, x1, z0, z1) {   // karenin içindeki ya da en yakın tanınır yer (yapı, semt) adıyla anılır
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    let en = null, enD = Infinity, ic = false;
    for (const y of YERLER) { const i = y.x >= x0 && y.x <= x1 && y.z >= z0 && y.z <= z1, d = Math.hypot(y.x - cx, y.z - cz) - (i ? 1e5 : 0); if (d < enD) { enD = d; en = yerAdi(y.ad); ic = i; } }
    return en ? (ic ? en : en + ' çevresi') : null;
  }
  function bolgeleriKur() {
    BX0 = -500; BZ0 = -2700; BNX = Math.ceil(2300 / BOLGE_KENAR); BNZ = Math.ceil(3200 / BOLGE_KENAR);
    BOLGE = new Array(BNX * BNZ).fill(null);
    const ad = new Map();
    for (let c = 0; c < BNZ; c++) for (let a = 0; a < BNX; a++) {
      const x0 = BX0 + a * BOLGE_KENAR, z0 = BZ0 + c * BOLGE_KENAR, x1 = x0 + BOLGE_KENAR, z1 = z0 + BOLGE_KENAR;
      // kara ve deniz alanı: 20 birimlik ızgarayla ölçülür
      const KARA = [], SU = [];
      for (let z = z0 + 10; z < z1; z += 20) for (let x = x0 + 10; x < x1; x += 20) (suMu(x, z) ? SU : KARA).push([x, z]);
      BOLGE[c * BNX + a] = { a, c, x0, x1, z0, z1, KARA, SU, yapi: [], ev: [], serit: [], tekne: [], ad: null, arac: [], bulgu: 0, toplam: 0, bakilan: 0, turSure: 0 };
    }
    for (let i = 0; i < K.length; i++) { const b = K[i]; const B = bolgeBul((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (B) B.yapi.push(i); }
    for (let i = 0; i < EV.length; i++) { const b = EV[i]; if (b.ad !== 'ev') continue; const B = bolgeBul((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (B) B.ev.push(i); }
    const T = window.IST_TRAFIK, D = window.IST_DENIZ;
    if (T && T.SERIT) T.SERIT.forEach((s, i) => { const q = s.p[(s.p.length / 2) | 0]; const B = bolgeBul(q[0], q[2]); if (B) B.serit.push(i); });
    if (D && D.TEKNE) D.TEKNE.forEach((t, i) => { const q = t.yol && t.yol[0] || t; const B = bolgeBul(q.x, q.z); if (B) B.tekne.push(i); });
    let sira = 0;
    for (const B of BOLGE) {
      const isVar = B.yapi.length || B.ev.length || B.serit.length || B.tekne.length || B.KARA.length > 3;
      if (!isVar && B.SU.length < 40) { BOLGE[B.c * BNX + B.a] = null; continue; }
      const n = B.KARA.length * 4 < B.SU.length && !B.yapi.length ? (B.z1 < -400 ? 'Boğaz' : 'Marmara') : (bolgeAdiBul(B.x0, B.x1, B.z0, B.z1) || 'Kara');
      const k = (ad.get(n) || 0) + 1; ad.set(n, k);
      B.ad = n; B.no = ++sira;
    }
    // aynı adlı birden çok kare: 1, 2, 3 diye ayrılır
    const say = new Map();
    for (const B of BOLGE) if (B) { if (ad.get(B.ad) > 1) { const k = (say.get(B.ad) || 0) + 1; say.set(B.ad, k); B.ad = B.ad + ' ' + k; } }
  }

  /* ---------------- tam tarama (başsız deneme, rapor) ---------------- */
  DN.hazirla = function (I_) {
    I = I_ || window.ISTANBUL; DIK = DIK_GERCEK * (I.DIKEY || 1); K = I.KUTULAR || (I.ctx && I.ctx.KUTULAR) || []; EV = I.EVLER || [];
    YERLER = Object.entries(I.YER || {}).filter(([ad]) => !YER_GIZLI.test(ad)).map(([ad, y]) => ({ ad, x: y.x, z: y.z }));
    KI = Izgara(K, (b) => !(b.x1 - b.x0 > 200 || b.z1 - b.z0 > 200)); KS = K.slice();
    EI = Izgara(EV, (b) => b.ad === 'ev' || b.ad === 'cami');
    const T = window.IST_TRAFIK; KOPRU_SERIT = T && T.SERIT ? T.SERIT.filter((s) => s.kopru) : [];
    if (I.HIZ) { const H = I.HIZ; KENAR = { x0: H.x0 + 12, z0: H.z0 + 12, x1: H.x0 + (H.nx - 1) * H.adim - 12, z1: H.z0 + (H.nz - 1) * H.adim - 12 }; }
    baglar(); isinHazirla();
    bolgeleriKur();
  };
  DN.tamTara = function () {
    if (!KI) DN.hazirla();
    const B = [];
    const ekle = (o) => { if (o) { const e = bulguEkle(o, null); if (e) B.push(e); } };
    for (let i = 0; i < K.length; i++) ekle(yapiDenetle(i));
    for (let i = 0; i < EV.length; i++) ekle(evDenetle(i));
    const T = window.IST_TRAFIK, D = window.IST_DENIZ;
    if (T) for (let i = 0; i < T.SERIT.length; i++) for (const o of seritDenetle(i)) ekle(o);
    if (D) for (let i = 0; i < D.TEKNE.length; i++) for (const o of rotaDenetle(i)) ekle(o);
    for (const id of Object.keys((window.IST_YAPILAR && IST_YAPILAR.GERCEK) || {})) simgeDenetle(id).forEach(ekle);
    const c = []; canliAraba(0, 0, 1e9, c); arabaCakisma(0, 0, 1e9, c); canliTekne(0, 0, 1e9, c); tekneCakisma(0, 0, 1e9, c); c.forEach(ekle);
    return B;
  };
  DN.rapor = raporYazi;
  DN._yapiDenetle = (i) => yapiDenetle(i);
  DN._isin = () => ISIN_L;
  DN._bolgeler = () => BOLGE.filter(Boolean);

  let zaman = 0;
  function raporYazi() {
    const say = {};
    for (const o of BULGU) say[o.tur] = (say[o.tur] || 0) + 1;
    const L = ['Maket İstanbul denetim raporu (' + new Date().toLocaleString('tr-TR') + ')'];
    const B = BOLGE.filter(Boolean);
    if (B.length && B.some((b) => b.toplam)) {
      const top = B.reduce((s, b) => s + b.toplam, 0), bak = B.reduce((s, b) => s + Math.min(b.bakilan, b.toplam), 0);
      L.push('Taranan: %' + Math.round(100 * bak / Math.max(1, top)) + ', araç: ' + FILO.length);
    }
    L.push('Bulgu: ' + BULGU.length);
    { const K = DN.konumlar(); if (K.length) { const m = K.reduce((a, b) => (b.d > a.d ? b : a)); L.push('Konum denetimi: ' + K.length + ' simge yapı gerçek koordinatıyla karşılaştırıldı; en büyük sapma ' + kartAd(m.id) + ' ' + Math.round(m.d * 10) + ' m'); } }
    { const E = izEslestir(), n = Object.values(E).filter((e) => e.f).length; if (n) { const B2 = DN.izler(); L.push('Yer ilişkisi denetimi: ' + n + ' simge yapının gerçek bina izi (OSM) bulundu; başka yapının yerine taşma ' + B2.filter((o) => o.tur === 'izTasma').length + ', kıyıya fazla yaklaşma ' + B2.filter((o) => o.tur === 'kiyiYakin').length); } }
    for (const t in TUR) if (say[t]) L.push('  ' + TUR[t] + ': ' + say[t]);
    L.push('');
    const sirali = BULGU.slice().sort((a, b) => (a.tur < b.tur ? -1 : a.tur > b.tur ? 1 : b.olcu - a.olcu));
    for (const o of sirali.slice(0, 400)) L.push('- ' + bulguYazi(o) + ' @' + o.x.toFixed(1) + ',' + o.z.toFixed(1) + ' (' + o.bolge + ', ' + o.arac + ')');
    if (sirali.length > 400) L.push('... ve ' + (sirali.length - 400) + ' bulgu daha');
    return L.join('\n');
  }

  /* ================= FİLO: araçlar, rotalar, iş kuyrukları ================= */
  const FILO = [];
  DN.FILO = FILO;
  const ADIM_BUTCE = 260;   // bir karede bütün filonun yapacağı en çok denetim (yapı/ev sınaması)
  function seritYap(B) {   // hava ve deniz rotası: 60 birimlik karelerde yılan gibi (biçerdöver) gezinti
    const H = 60, nx = Math.ceil(BOLGE_KENAR / H), KOVA = new Map();
    const kova = (x, z) => { const a = Math.min(nx - 1, Math.max(0, ((x - B.x0) / H) | 0)), c = Math.min(nx - 1, Math.max(0, ((z - B.z0) / H) | 0)); const k = c * nx + a; let o = KOVA.get(k); if (!o) KOVA.set(k, o = { a, c, yapi: [], ev: [], tekne: [], su: 0, kara: 0 }); return o; };
    for (const i of B.yapi) { const b = K[i], x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; const o = kova(x, z); o.yapi.push(i); }
    for (const i of B.ev) { const b = EV[i]; kova((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2).ev.push(i); }
    for (const i of B.tekne) { const t = window.IST_DENIZ.TEKNE[i], q = t.yol && t.yol[0] || t; kova(q.x, q.z).tekne.push(i); }
    for (const p of B.KARA) kova(p[0], p[1]).kara++;
    for (const p of B.SU) kova(p[0], p[1]).su++;
    const L = [...KOVA.values()].sort((u, v) => u.c - v.c || (u.c % 2 ? v.a - u.a : u.a - v.a));
    return L.map((o) => ({ x: B.x0 + (o.a + 0.5) * H, z: B.z0 + (o.c + 0.5) * H, ...o }));
  }
  /* Deniz aracının durakları arası (22 Ara 2026, öğretmen: "bazıları köprü ayaklarından geçiyor... imkânsız bir yerden geçmesinler"):
     eskiden kareden kareye dümdüz gidiyor, burunların üstünden, Kız Kulesi'nden, Galata Köprüsü'nün ayaklarından geçiyordu.
     Düz yol karaya ya da sudaki bir yapıya değiyorsa gemi yolu bulucusuyla (istanbul-deniz.js) sudan dolaşır. Ara noktalar iş taşımaz. */
  function suYolla(W) {
    const D = window.IST_DENIZ; if (!D || !D.yol || !D.uzak || W.length < 2) return W;
    const temiz = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 0; s <= L; s += 2) { const x = a.x + (b.x - a.x) * s / L, z = a.z + (b.z - a.z) * s / L; if (!suMu(x, z) || D.uzak(x, z) < 1.5) return false; } return true; };
    const R = [];
    for (let i = 0; i < W.length; i++) {
      const a = W[i], b = W[(i + 1) % W.length]; R.push(a);
      if (temiz(a, b)) continue;
      const P = D.yol([a.x, a.z], [b.x, b.z], 2) || [];
      for (let k = 1; k < P.length - 1; k++) R.push({ x: P[k][0], z: P[k][1], is: [], ara: true });
    }
    return R;
  }
  function bol(L, n) { const R = []; const m = Math.ceil(L.length / n); for (let i = 0; i < n; i++) { const p = L.slice(i * m, (i + 1) * m); if (p.length) R.push(p); } return R; }
  function uzunluk(W) { let s = 0; for (let i = 1; i < W.length; i++) s += Math.hypot(W[i].x - W[i - 1].x, W[i].z - W[i - 1].z); return s; }
  function filoKur() {
    const T = window.IST_TRAFIK;
    let no = { hava: 0, kara: 0, deniz: 0 };
    for (const B of BOLGE) {
      if (!B) continue;
      const kare = seritYap(B);
      // HAVA: karası ya da yapısı olan kareler; yapılar denizdeyse deniz aracına kalır
      const havaK = kare.filter((o) => o.kara > 0 || o.ev.length || o.yapi.some((i) => !suMu((K[i].x0 + K[i].x1) / 2, (K[i].z0 + K[i].z1) / 2)));
      const denizK = kare.filter((o) => o.su >= 2);
      if (havaK.length) {
        const sure = uzunluk(havaK) / HIZ.hava + havaK.reduce((s, o) => s + (o.yapi.length + o.ev.length) / 220, 0);
        const n = Math.min(3, Math.max(1, Math.ceil(sure / TUR_HEDEF)));
        for (const W of bol(havaK, n)) FILO.push(aracYap('hava', B, W.map((o) => ({ x: o.x, z: o.z, is: [...o.yapi.filter((i) => !suMu((K[i].x0 + K[i].x1) / 2, (K[i].z0 + K[i].z1) / 2)).map((i) => ['y', i]), ...o.ev.map((i) => ['e', i])] })), ++no.hava));
      }
      if (denizK.length) {
        const W0 = denizK.map((o) => ({ x: o.x, z: o.z, is: [...o.tekne.map((i) => ['t', i]), ...o.yapi.filter((i) => suMu((K[i].x0 + K[i].x1) / 2, (K[i].z0 + K[i].z1) / 2)).map((i) => ['y', i])] }));
        // aracın gerçekten suda gezmesi için kare merkezi karadaysa en yakın su noktasına kayar
        for (const w of W0) if (!suMu(w.x, w.z)) { let en = null, d = Infinity; for (const p of B.SU) { const e = Math.hypot(p[0] - w.x, p[1] - w.z); if (e < d) { d = e; en = p; } } if (en) { w.x = en[0]; w.z = en[1]; } }
        const n = Math.min(2, Math.max(1, Math.ceil(uzunluk(W0) / HIZ.deniz / TUR_HEDEF)));
        for (const W of bol(W0, n)) FILO.push(aracYap('deniz', B, suYolla(W), ++no.deniz));
      }
      // KARA: bölgenin şeritleri, uç uca en yakın komşu sırasıyla
      if (B.serit.length && T) {
        const kalan = new Set(B.serit), sira = [];
        let x = B.x0, z = B.z0;
        while (kalan.size) {
          let en = -1, d = Infinity;
          for (const i of kalan) { const q = T.SERIT[i].p[0], e = Math.abs(q[0] - x) + Math.abs(q[2] - z); if (e < d) { d = e; en = i; } }
          kalan.delete(en); const s = T.SERIT[en];
          sira.push(en); const q = s.p[s.p.length - 1]; x = q[0]; z = q[2];
        }
        let L = 0; for (const i of sira) L += T.SERIT[i].L || 0;
        const n = Math.min(3, Math.max(1, Math.ceil(L * 1.35 / HIZ.kara / TUR_HEDEF)));
        for (const S of bol(sira, n)) FILO.push(aracYap('kara', B, S, ++no.kara));
      }
    }
    // konum denetimi: her simge yapı, bulunduğu bölgenin hava dronunun (kıyı yapısıysa deniz aracının da) en yakın durağına iş olarak eklenir
    for (const id of Object.keys((window.IST_YAPILAR && IST_YAPILAR.GERCEK) || {})) {
      const y = IST_YAPILAR.YER[id]; if (!y || y.x == null) continue;
      const B = bolgeBul(y.x, y.z); if (!B) continue;
      for (const tip of (y.kiyi != null || y.su) ? ['hava', 'deniz'] : ['hava']) {
        let en = null, d = Infinity;
        for (const v of FILO) if (v.bolge === B && v.tip === tip) for (const w of v.W) { const e = Math.hypot(w.x - y.x, w.z - y.z); if (e < d) { d = e; en = [v, w]; } }
        if (en) { en[1].is.push(['k', id]); en[0].toplam++; }
      }
    }
    // kalkış pedinin bölgesindeki araçlar işe pedin yanından başlar: uçuşa çıkan ilk anda çalıştıkları görülür
    const PB = bolgeBul(0, 0);
    for (const v of FILO) {
      if (v.bolge !== PB) continue;
      if (v.tip === 'kara') { const T = window.IST_TRAFIK; let en = 0, d = Infinity; v.W.forEach((si, k) => { const q = T.SERIT[si].p[0], e = Math.hypot(q[0], q[2]); if (e < d) { d = e; en = k; } }); v.s = en; const q = T.SERIT[v.W[en]].p[0]; v.x = q[0]; v.y = q[1] + 0.3; v.z = q[2]; }
      else { let en = 0, d = Infinity; v.W.forEach((w, k) => { const e = Math.hypot(w.x, w.z); if (e < d) { d = e; en = k; } }); v.i = en; v.x = v.W[en].x; v.z = v.W[en].z; }
    }
    for (const v of FILO) { const B = v.bolge; B.arac.push(v); B.toplam += v.toplam; B.turSure = Math.max(B.turSure, v.turSure); }
    DN.SAYI = no;
  }
  function aracYap(tip, B, W, no) {
    const v = { tip, bolge: B, W, i: 0, kuyruk: [], tur: 0, bakilan: 0, x: 0, y: 0, z: 0, yaw: 0, t: Math.random() * 10, mesh: null, ad: (tip === 'hava' ? 'Hava dronu ' : tip === 'kara' ? 'Kara aracı ' : 'Deniz aracı ') + no, durum: 'yolda', canli: 0, bulgu: 0 };
    if (tip === 'kara') {
      const T = window.IST_TRAFIK;
      v.toplam = W.length; v.turSure = W.reduce((s, i) => s + (T.SERIT[i].L || 0), 0) * 1.35 / HIZ.kara;
      v.s = 0; v.d = 0; const q = T.SERIT[W[0]].p[0]; v.x = q[0]; v.y = q[1] + 0.3; v.z = q[2];
    } else {
      v.toplam = W.reduce((s, w) => s + w.is.length, 0) + W.length; v.turSure = uzunluk(W) / HIZ[tip];
      v.x = W[0].x; v.z = W[0].z; v.y = tip === 'hava' ? ucusY(v.x, v.z) : 0.12;
    }
    return v;
  }
  function ucusY(x, z) {   // hava dronu: yerin 7 birim üstü; yakındaki yüksek yapının (köprü kulesi, gökdelen) üstünden geçer
    let y = zem(x, z) + 7;
    KI.alan(x - 6, x + 6, z - 6, z + 6, (j) => { const c = KS[j]; if (c && c.ust + 2.5 > y) y = c.ust + 2.5; });
    return Math.max(y, 8);
  }

  // bir iş: ['y', kutu] yapı, ['e', ev] ev, ['t', tekne] tekne rotası
  function isYap(v, w) {
    let B = null;
    if (w[0] === 'y') B = yapiDenetle(w[1]);
    else if (w[0] === 'e') B = evDenetle(w[1]);
    else if (w[0] === 't') { const L = rotaDenetle(w[1]); B = L[0] || null; }
    else if (w[0] === 'k') { const L = simgeDenetle(w[1]); B = L.shift() || null; for (const o of L) { const e = bulguEkle(o, v); if (e) v.bulgu++; } }   // simge yapının gerçek konumu, komşularına ve kıyıya göre yeri
    v.bakilan++;
    if (B) { const e = bulguEkle(B, v); if (e) v.bulgu++; }
  }
  function adimArac(v, dt, butce) {
    v.t += dt;
    if (v.tip === 'kara') return adimKara(v, dt);
    // kuyrukta iş varsa yerinde süzülerek tarar
    if (v.kuyruk.length) {
      v.durum = 'tarıyor';
      let n = 0; while (v.kuyruk.length && n < butce) { isYap(v, v.kuyruk.pop()); n++; }
      return n;
    }
    const W = v.W, h = W[v.i], dx = h.x - v.x, dz = h.z - v.z, d = Math.hypot(dx, dz), hiz = HIZ[v.tip];
    v.durum = 'yolda';
    if (v.tip === 'deniz' && d > 0.5 && geciyor(v.x + dx / d * 3, v.z + dz / d * 3)) {   // önünden tekne geçiyor: bekler (8 sn'den çok değil)
      v.bekle = (v.bekle || 0) + dt; if (v.bekle < 8) { v.durum = 'yol veriyor'; return 0; }
    } else v.bekle = 0;
    if (d < hiz * dt + 0.5) {
      v.x = h.x; v.z = h.z; v.kuyruk = h.is.slice(); v.bakilan++;
      v.i++; if (v.i >= W.length) { v.i = 0; v.tur++; v.bakilan = 0; }
    } else {
      v.x += dx / d * hiz * dt; v.z += dz / d * hiz * dt;
      const hy = Math.atan2(dx, dz); let fark = hy - v.yaw; while (fark > Math.PI) fark -= 2 * Math.PI; while (fark < -Math.PI) fark += 2 * Math.PI; v.yaw += fark * Math.min(1, dt * 3);
    }
    if (v.tip === 'hava') { const hedefY = ucusY(v.x, v.z); v.y += (hedefY - v.y) * Math.min(1, dt * 1.5); }
    else v.y = 0.12;
    // canlı denetim: saniyede bir, çevredeki arabalar ve tekneler
    v.canli -= dt;
    if (v.canli <= 0) { v.canli = 1; const L = []; if (v.tip === 'deniz') { canliTekne(v.x, v.z, 40, L); tekneCakisma(v.x, v.z, 60, L); } else if (v.tip === 'kara') { canliAraba(v.x, v.z, 30, L); arabaCakisma(v.x, v.z, 20, L); } L.forEach((o) => { const e = bulguEkle(o, v); if (e) v.bulgu++; }); }
    return 0;
  }
  function geciyor(x, z) {   // (x, z) bir teknenin payıyla genişletilmiş gövdesinin içinde mi
    const D = window.IST_DENIZ; if (!D || !D.TEKNE) return false;
    for (const t of D.TEKNE) {
      const T = D.TIPLER[t.tip]; if (!T || t.acik || Math.abs(t.x - x) > T.L || Math.abs(t.z - z) > T.L) continue;
      const c = Math.cos(t.yaw), s = Math.sin(t.yaw), dx = x - t.x, dz = z - t.z;
      if (Math.abs(dx * c - dz * s) < T.L / 2 + 2.5 && Math.abs(dx * s + dz * c) < T.B / 2 + 2) return true;
    }
    return false;
  }
  function adimKara(v, dt) {
    const T = window.IST_TRAFIK, si = v.W[v.s], S = T.SERIT[si];
    if (v.gecis) {   // iki şerit arası: yerde süzülür; yer boyunca gidemiyorsa (uzak, sudan, köprüden) görünmeden geçer
      // 17 Ara akşamı: eskiden 40 metreye kadar havalanıp kavis çizerek geçiyordu; çocuklar "Karaköy'de arabalar uçuyor" dedi
      const g = v.gecis; g.u = Math.min(1, g.u + dt * HIZ.kara / Math.max(1, g.gizli ? Math.min(g.L, 16) : g.L));
      const u = g.u; v.x = g.x0 + (g.x1 - g.x0) * u; v.z = g.z0 + (g.z1 - g.z0) * u;
      v.y = g.gizli ? g.y0 + (g.y1 - g.y0) * u : zem(v.x, v.z) + 0.3;
      v.gizli = g.gizli; v.durum = 'geçiyor';
      if (u >= 1) { v.gecis = null; v.gizli = false; }
      return 0;
    }
    v.durum = 'yol tarıyor';
    v.d += HIZ.kara * dt;
    const q = seritNokta(S, Math.min(v.d, S.L));
    if (q) { const dx = q[0] - v.x, dz = q[2] - v.z; if (Math.abs(dx) + Math.abs(dz) > 1e-3) { const hy = Math.atan2(dx, dz); let f = hy - v.yaw; while (f > Math.PI) f -= 2 * Math.PI; while (f < -Math.PI) f += 2 * Math.PI; v.yaw += f * Math.min(1, dt * 8); } v.x = q[0]; v.y = q[1] + 0.3; v.z = q[2]; }
    if (v.d >= S.L) {   // şerit bitti: bütün noktaları sınanır
      for (const o of seritDenetle(si)) { const e = bulguEkle(o, v); if (e) v.bulgu++; }
      v.bakilan++;
      v.s++; if (v.s >= v.W.length) { v.s = 0; v.tur++; v.bakilan = 0; }
      const N = T.SERIT[v.W[v.s]].p[0];
      const L = Math.hypot(N[0] - v.x, N[2] - v.z);
      v.d = 0;
      if (L > 1) {
        const g = { x0: v.x, z0: v.z, y0: v.y, x1: N[0], z1: N[2], y1: N[1] + 0.3, L, u: 0 };
        // yerde gidilebilir mi: kısa, uçları yerde ve arada su yok
        let yerde = L <= 15 && Math.abs(g.y0 - 0.3 - zem(g.x0, g.z0)) < 0.8 && Math.abs(g.y1 - 0.3 - zem(g.x1, g.z1)) < 0.8;
        for (let k = 1; yerde && k < 4; k++) { const a = k / 4; if (suMu(g.x0 + (g.x1 - g.x0) * a, g.z0 + (g.z1 - g.z0) * a)) yerde = false; }
        g.gizli = !yerde; v.gecis = g;
      }
      return 4;
    }
    return 1;
  }

  /* ================= GÖRÜNÜŞ: araçlar ve işaretler ================= */
  let G = null;
  function gorunus() {
    const lamba = (renk) => new THREE.MeshBasicMaterial({ color: renk, toneMapped: false });
    const isin = (renk, op) => new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    G = {
      govde: new THREE.MeshStandardMaterial({ color: '#1f262e', roughness: 0.35, metalness: 0.7 }),
      govde2: new THREE.MeshStandardMaterial({ color: '#d9dee4', roughness: 0.3, metalness: 0.5 }),
      turuncu: new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.45, metalness: 0.2, emissive: '#ff5a00', emissiveIntensity: 0.35 }),
      cam: new THREE.MeshStandardMaterial({ color: '#0b1a24', roughness: 0.1, metalness: 0.9, emissive: '#1b9fd0', emissiveIntensity: 0.35 }),
      mavi: lamba('#38e6ff'), kirmizi: lamba('#ff2a3d'), yesil: lamba('#2bff7a'), beyaz: lamba('#ffffff'),
      koni: isin('#38e6ff', 0.11), pervane: isin('#bdf6ff', 0.35), halka: isin('#38e6ff', 0.55), lazer: isin('#7ff3ff', 0.5), sonar: isin('#38e6ff', 0.45), alt: isin('#38e6ff', 0.35),
      bulgu: new THREE.MeshBasicMaterial({ color: '#ff2a3d', toneMapped: false }), bulguIsin: isin('#ff2a3d', 0.35)
    };
  }
  const kutuM = (g, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  const silM = (g, m, r1, r2, h, x, y, z, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); g.add(o); return o; };
  function havaModel() {   // X gövdeli, dört pervaneli denetim dronu; altında tarama konisi
    const g = new THREE.Group(), M = G;
    kutuM(g, M.govde, 0.42, 0.12, 0.62, 0, 0, 0);
    kutuM(g, M.cam, 0.3, 0.06, 0.2, 0, 0.08, 0.16);
    kutuM(g, M.turuncu, 0.44, 0.025, 0.08, 0, 0.065, -0.12);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const k = kutuM(g, M.govde, 0.08, 0.05, 0.62, sx * 0.3, 0, sz * 0.3); k.rotation.y = sx * sz * Math.PI / 4;
      silM(g, M.govde2, 0.06, 0.07, 0.12, sx * 0.52, 0.04, sz * 0.52, 10);
      silM(g, M.pervane, 0.26, 0.26, 0.008, sx * 0.52, 0.12, sz * 0.52, 20);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), sx > 0 ? M.yesil : M.kirmizi); l.position.set(sx * 0.6, 0, sz * 0.6); g.add(l);
    }
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 6, 32), M.mavi); halka.rotation.x = Math.PI / 2; halka.position.y = -0.07; g.add(halka);
    const goz = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), M.cam); goz.position.set(0, -0.1, 0.1); g.add(goz);
    const kg = new THREE.ConeGeometry(1, 1, 28, 1, true); kg.translate(0, -0.5, 0);
    const koni = new THREE.Mesh(kg, M.koni.clone()); koni.position.y = -0.12; g.add(koni);
    const yer = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), M.halka); yer.rotation.x = -Math.PI / 2; g.add(yer);
    const lz = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1), M.lazer); lz.geometry.translate(0, -0.5, 0); g.add(lz);
    birlestir(g, [koni, yer, lz]);
    g.scale.setScalar(1.6);
    return { g, pervane: g.children.find((o) => o.material === M.pervane), koni, yer, lz };
  }
  function karaModel() {   // alçak, süzülen keşif aracı: dönen lidar kubbesi, altında mavi ışık
    const g = new THREE.Group(), M = G;
    kutuM(g, M.govde, 0.5, 0.14, 0.95, 0, 0.12, 0);
    const burun = kutuM(g, M.govde, 0.46, 0.1, 0.3, 0, 0.1, 0.55); burun.rotation.x = 0.35;
    kutuM(g, M.cam, 0.38, 0.12, 0.34, 0, 0.25, 0.12);
    kutuM(g, M.turuncu, 0.52, 0.03, 0.06, 0, 0.2, -0.32);
    kutuM(g, M.turuncu, 0.52, 0.03, 0.06, 0, 0.2, 0.32);
    kutuM(g, M.mavi, 0.42, 0.03, 0.03, 0, 0.16, 0.7);
    for (const sx of [-1, 1]) { kutuM(g, M.kirmizi, 0.08, 0.04, 0.02, sx * 0.2, 0.15, -0.48); kutuM(g, M.govde2, 0.1, 0.1, 0.75, sx * 0.31, 0.07, 0); }
    silM(g, M.govde2, 0.07, 0.09, 0.12, 0, 0.37, -0.12, 12);
    const kubbe = new THREE.Group(); kubbe.position.set(0, 0.46, -0.12); g.add(kubbe);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.cam); kubbe.add(k);
    const yelpaze = new THREE.Mesh(new THREE.CircleGeometry(2.2, 18, -0.18, 0.36), M.lazer); yelpaze.rotation.x = -Math.PI / 2; yelpaze.position.y = -0.25; kubbe.add(yelpaze);
    const alt = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), M.alt); alt.rotation.x = -Math.PI / 2; alt.position.y = 0.02; g.add(alt);
    birlestir(g, [alt]);
    g.scale.setScalar(1.3);
    return { g, kubbe, alt };
  }
  function denizModel() {   // iki gövdeli (katamaran) insansız deniz aracı: dönen radar, suda sonar halkası
    const g = new THREE.Group(), M = G;
    for (const sx of [-1, 1]) { kutuM(g, M.govde2, 0.2, 0.18, 1.3, sx * 0.34, 0.05, 0); const b = kutuM(g, M.govde2, 0.2, 0.18, 0.3, sx * 0.34, 0.05, 0.72); b.rotation.x = -0.5; kutuM(g, M.turuncu, 0.21, 0.04, 1.3, sx * 0.34, 0.12, 0); }
    kutuM(g, M.govde, 0.8, 0.08, 0.9, 0, 0.2, 0);
    kutuM(g, M.govde, 0.5, 0.22, 0.4, 0, 0.35, -0.05);
    kutuM(g, M.cam, 0.46, 0.08, 0.06, 0, 0.4, 0.16);
    silM(g, M.govde2, 0.025, 0.025, 0.5, 0, 0.7, -0.15, 6);
    const radar = kutuM(g, M.mavi, 0.42, 0.03, 0.05, 0, 0.96, -0.15);
    const tepe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M.kirmizi); tepe.position.set(0, 1.0, -0.15); g.add(tepe);
    const sonar = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), M.sonar.clone()); sonar.rotation.x = -Math.PI / 2; sonar.position.y = 0.02; g.add(sonar);
    birlestir(g, [radar, sonar]);
    g.scale.setScalar(1.4);
    return { g, radar, sonar };
  }
  // hareketsiz parçalar malzemeye göre tek ağda birleşir: araç başına birkaç çizim çağrısı
  function birlestir(g, kalsin) {
    const kova = new Map();
    for (const o of g.children.slice()) {
      if (!o.isMesh || kalsin.includes(o)) continue;
      o.updateMatrix();
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
      let l = kova.get(o.material); if (!l) kova.set(o.material, l = []); l.push(geo);
      g.remove(o); o.geometry.dispose();
    }
    for (const [m, L] of kova) {
      let n = 0; for (const q of L) n += q.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let k = 0;
      for (const q of L) { P.set(q.attributes.position.array, k * 3); N.set(q.attributes.normal.array, k * 3); k += q.attributes.position.count; q.dispose(); }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.add(new THREE.Mesh(b, m));
    }
  }
  let ISARET = null, ISARET_ISIN = null, KOK_G = null;
  const ISARET_EN = 600;
  function sahneKur() {
    gorunus();
    KOK_G = new THREE.Group(); KOK_G.name = 'denetim'; sahne.add(KOK_G);
    for (const v of FILO) {
      v.m = v.tip === 'hava' ? havaModel() : v.tip === 'kara' ? karaModel() : denizModel();
      v.m.g.visible = false; KOK_G.add(v.m.g);
    }
    const eg = new THREE.OctahedronGeometry(0.35, 0); eg.scale(1, 1.6, 1);
    ISARET = new THREE.InstancedMesh(eg, G.bulgu, ISARET_EN); ISARET.count = 0; ISARET.frustumCulled = false; KOK_G.add(ISARET);
    const ig = new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true); ig.translate(0, 0.5, 0);
    ISARET_ISIN = new THREE.InstancedMesh(ig, G.bulguIsin, ISARET_EN); ISARET_ISIN.count = 0; ISARET_ISIN.frustumCulled = false; KOK_G.add(ISARET_ISIN);
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  function isaretleriGuncelle(p) {   // dronun çevresindeki en yakın bulgular
    if (!ISARET) return;
    let L = BULGU;
    if (L.length > ISARET_EN) L = L.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, ISARET_EN);
    const zz = zaman * 2.2;
    L.forEach((o, k) => {
      const s = 1 + 0.18 * Math.sin(zz + k);
      _m.compose(_p.set(o.x, o.y + 1.4 + 0.25 * Math.sin(zz * 0.7 + k), o.z), _q.setFromEuler(_e.set(0, zz + k, 0)), _s.set(s, s, s)); ISARET.setMatrixAt(k, _m);
      _m.compose(_p.set(o.x, o.y, o.z), _q.identity(), _s.set(1, 6, 1)); ISARET_ISIN.setMatrixAt(k, _m);
    });
    ISARET.count = ISARET_ISIN.count = L.length;
    ISARET.instanceMatrix.needsUpdate = ISARET_ISIN.instanceMatrix.needsUpdate = true;
    ISARET.visible = ISARET_ISIN.visible = goster();
  }
  const GORUS = 450;   // bu uzaklığın ötesindeki araçlar çizilmez (işlerini yine yaparlar)
  // 23 Ara 2026 (sahip, akıllı tahtada öğrencilerle: "Bayraktar TB3 ile gezerken havadaki arabaları gördüm"):
  // denetim filosu yalnız yöneticinin cihazında görünür; öğrencilerde ve İHA uçarken araçlar ve işaretler gizlenir, tarama sürer.
  // 28 Ara 2026 (sahip: "Boğaz gezintisi esnasında denetim araçları görünmesin. Ne hava, ne kara, ne deniz"): iki Boğaz gezintisinde de
  // araçlar, tarama ışınları ve kırmızı bulgu işaretleri çizilmez, "hata buldu" bildirimi çıkmaz. Menüdeki "Boğaz turu"nda tarama arkada
  // sürer, tur bitince hepsi geri gelir. Açılış sayfasındaki gezintide (GEZINTI.film) rapor paneli de olmadığı için filo hiç kurulmaz.
  const bogazda = () => !!(window.GEZINTI && GEZINTI.bogazda && GEZINTI.bogazda());
  const goster = () => GORUN && !!(window.IHA && IHA.yonetici && IHA.yonetici()) && !(window.IHA && IHA.aktif) && !bogazda();
  DN.gosterilir = goster;
  function aracCiz(v, p) {
    const m = v.m; if (!m) return;
    const uzak = Math.abs(v.x - p.x) > GORUS || Math.abs(v.z - p.z) > GORUS;
    m.g.visible = goster() && !uzak && !v.gizli; if (!m.g.visible) return;
    const t = v.t;
    m.g.position.set(v.x, v.y, v.z); m.g.rotation.y = v.yaw;
    if (v.tip === 'hava') {
      if (m.pervane) m.pervane.material.opacity = 0.35 + 0.25 * Math.sin(t * 50);
      const h = Math.max(1, v.y - zem(v.x, v.z)) / 1.6, tara = v.durum === 'tarıyor';
      const r = h * (tara ? 0.42 + 0.06 * Math.sin(t * 6) : 0.3);
      m.koni.scale.set(r, h, r); m.yer.position.y = -h + 0.06 / 1.6; m.yer.scale.setScalar(r * (0.85 + 0.15 * Math.sin(t * 5)));
      m.koni.material.opacity = tara ? 0.16 : 0.08;
      m.lz.scale.y = h; m.lz.rotation.set(0, t * 3, Math.sin(t * 2.3) * 0.38);
      m.g.rotation.x = 0.06 * Math.sin(t * 1.7); m.g.rotation.z = 0.05 * Math.sin(t * 1.3);
    } else if (v.tip === 'kara') {
      m.kubbe.rotation.y = t * 7;
      m.g.position.y += 0.05 * Math.sin(t * 3);
      m.alt.material.opacity = 0.25 + 0.15 * Math.sin(t * 4);
    } else {
      m.radar.rotation.y = t * 3;
      const u = (t * 0.6) % 1; m.sonar.scale.setScalar(0.6 + u * 9); m.sonar.material.opacity = 0.5 * (1 - u);
      m.g.rotation.z = 0.04 * Math.sin(t * 1.1); m.g.rotation.x = 0.03 * Math.sin(t * 0.9);
      m.g.position.y = 0.08 + 0.04 * Math.sin(t * 1.4);
    }
  }

  /* ================= her kare ================= */
  let SON_P = null, canliSay = 1;
  function canliTur() {   // saniyede bir: bütün arabalar bir kez; suda olanı yanındaki kara aracı (30 birim) görür
    const T = window.IST_TRAFIK; if (!T || !T.ARAC) return;
    const KARA = FILO.filter((v) => v.tip === 'kara');
    for (const a of T.ARAC) {
      if (!a.s || a.s.kopru) continue;
      const q = seritNokta(a.s, a.d); if (!q || q[1] >= 0.5) continue;
      if (!suMu(q[0], q[2]) || (I.kopruYuzey && I.kopruYuzey(q[0], q[2]) != null)) continue;
      for (const v of KARA) if (Math.abs(v.x - q[0]) < 30 && Math.abs(v.z - q[2]) < 30) { const e = bulguEkle({ tur: 'arabaSuda', x: q[0], y: 0, z: q[2], ad: a.tip || 'araba', olcu: 0 }, v); if (e) v.bulgu++; break; }
    }
  }
  let GORUN = true, hazirAsama = 0, bekleme = 3, sonBildirim = -99, sira = 0;
  DN.adim = function (dt, p) {
    if (window.GEZINTI && GEZINTI.film) return;
    if (hazirAsama < 4) {   // kurulum kare kare: ilk saniyelerde uçuşu takılmasın diye
      bekleme -= dt; if (bekleme > 0) return;
      if (!I) { I = window.ISTANBUL; sahne = I && I.ctx && I.ctx.sahne; if (!sahne || !I.KUTULAR) { I = null; return; } }
      try {
        // 28 Ara 2026: K artık canlı listenin kopyası. Evler ve araçlar uçuşta canlı listeden silinince sıra numaraları kayıyor, kara aracı
        // olmayan bir kutuya bakıp hata veriyor, o karede ekran çizilmiyordu (gezinti takılıyordu).
        if (hazirAsama === 0) { K = I.KUTULAR.slice(); EV = I.EVLER || []; YERLER = Object.entries(I.YER || {}).filter(([ad]) => !YER_GIZLI.test(ad)).map(([ad, y]) => ({ ad, x: y.x, z: y.z })); KI = Izgara(K, (b) => !(b.x1 - b.x0 > 200 || b.z1 - b.z0 > 200)); KS = K.slice(); }
        else if (hazirAsama === 1) { EI = Izgara(EV, (b) => b.ad === 'ev' || b.ad === 'cami'); const T = window.IST_TRAFIK; KOPRU_SERIT = T && T.SERIT ? T.SERIT.filter((s) => s.kopru) : []; if (I.HIZ) { const H = I.HIZ; KENAR = { x0: H.x0 + 12, z0: H.z0 + 12, x1: H.x0 + (H.nx - 1) * H.adim - 12, z1: H.z0 + (H.nz - 1) * H.adim - 12 }; } baglar(); }
        else if (hazirAsama === 2) { isinHazirla(); bolgeleriKur(); }
        else { filoKur(); sahneKur(); yeniBulguCb = yeniBulgu; arayuzHazir(); }
      } catch (e) { console.warn('denetim kurulamadı', e); hazirAsama = 9; return; }
      hazirAsama++; bekleme = 0.15; return;
    }
    if (hazirAsama !== 4) return;
    zaman += dt; SON_P = p;
    const d = Math.min(dt, 0.1);
    // iş bütçesi araçlar arasında sırayla paylaşılır
    let butce = ADIM_BUTCE; const n = FILO.length;
    for (let k = 0; k < n; k++) {
      const v = FILO[(sira + k) % n];
      const pay = Math.max(8, Math.floor(butce / Math.max(1, n - k)));
      butce -= adimArac(v, d, pay);
      aracCiz(v, p);
    }
    sira = (sira + 1) % Math.max(1, n);
    canliSay -= dt; if (canliSay <= 0) { canliSay = 1; canliTur(); }
    isaretleriGuncelle(p);
    if (PANEL && !PANEL.hidden) { panelSay -= dt; if (panelSay <= 0) { panelSay = 1; panelYaz(); } }
  };
  function yeniBulgu(o) {
    if (DUGME) DUGME.textContent = 'Denetim (' + BULGU.length + ')';
    const P = SON_P;
    if (zaman - sonBildirim > 40 && !bogazda() && P && Math.hypot(o.x - P.x, o.z - P.z) < 160 && typeof bildir === 'function') { sonBildirim = zaman; bildir(o.arac + ' bir hata buldu: ' + bulguYazi(o), 4200); }
  }

  /* ================= DENETİM MERKEZİ (panel) ================= */
  let PANEL = null, DUGME = null, panelSay = 0;
  const $ = (id) => document.getElementById(id);
  function arayuzHazir() {
    if (typeof document === 'undefined' || !document.head) return;
    const st = document.createElement('style');
    st.textContent = `
#dnPanel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0d141b;color:#d9f6ff;border-left:4px solid #38e6ff;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14px;line-height:1.5;box-shadow:0 14px 40px rgba(0,0,0,.55)}
#dnPanel h3{margin:0 0 4px;font-size:19px;color:#fff}
#dnPanel h4{margin:12px 0 4px;font-size:14px;color:#7fe9ff;letter-spacing:.3px}
#dnPanel p{margin:0 0 8px}
#dnPanel .dn-cip{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
#dnPanel .dn-cip span{background:#13222d;border:1px solid #23485a;padding:4px 9px;border-radius:3px;font-weight:700;font-variant-numeric:tabular-nums}
#dnPanel table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
#dnPanel td,#dnPanel th{padding:3px 6px;border-bottom:1px solid #1d3442;text-align:left}
#dnPanel th{color:#8fb9c9;font-weight:600;font-size:12.5px}
#dnPanel td.s{text-align:right}
#dnPanel .dn-bar{display:inline-block;height:6px;background:#38e6ff;border-radius:3px;vertical-align:middle;margin-right:5px}
#dnPanel ol{margin:0;padding-left:20px}
#dnPanel li{margin:0 0 3px}
#dnPanel .dn-kirmizi{color:#ff8a95}
#dnPanel .dn-not{font-size:12.5px;opacity:.72}
#dnPanel .dn-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#dnPanel button{padding:9px 14px;background:#38e6ff;color:#04202a;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#dnPanel button.ikinci{background:#13222d;color:#d9f6ff;border:1px solid #2b5568}
@media (max-width:520px){#dnPanel{font-size:13px;padding:14px}#dnPanel .dn-gizli{display:none}}
#dnPanel[hidden]{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const d = document.createElement('div');
    d.innerHTML = `<div id="dnPanel" hidden role="dialog" aria-labelledby="dnBas">
<h3 id="dnBas">Denetim Merkezi</h3>
<p id="dnOzet"></p>
<div class="dn-cip" id="dnCip"></div>
<h4>Bulunan hatalar</h4><table id="dnTur"></table>
<h4>Bölgeler</h4><table id="dnBolge"></table>
<h4>Son bulgular</h4><ol id="dnSon"></ol>
<p class="dn-not">Araçlar şehrin kendi verisini (yükseklik haritası, yapı kutuları, yollar, tekne rotaları) yerinde tek tek sınar. Kırmızı işaretler bulunan hataları gösterir. Raporu kopyalayıp gönderirsen hepsini düzeltirim.</p>
<div class="dn-dugmeler"><button type="button" id="dnKopya">Raporu kopyala</button><button type="button" class="ikinci" id="dnGizle">Araçları gizle</button></div>
</div>`;
    PANEL = d.firstChild; kok.appendChild(PANEL);
    $('dnKopya').addEventListener('click', () => {
      const r = raporYazi();
      try { localStorage.setItem('denetimRaporu', r); } catch (e) { /* özel pencere */ }
      const ok = () => { if (typeof bildir === 'function') bildir('Rapor kopyalandı. Bana yapıştırabilirsin.', 2600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(r).then(ok, () => elleKopyala(r)); else elleKopyala(r);
    });
    $('dnGizle').addEventListener('click', (e) => { GORUN = !GORUN; e.currentTarget.textContent = GORUN ? 'Araçları gizle' : 'Araçları göster'; });
    if (window.OYKU) OYKU.sar(PANEL, () => { PANEL.hidden = true; }, 560);
    const once = $('bBasa');
    if (once && once.parentNode) {
      DUGME = document.createElement('button'); DUGME.type = 'button'; DUGME.className = 'ek'; DUGME.id = 'bDenetim';
      DUGME.title = 'Denetim Merkezi: şehri tarayan hava, kara ve deniz araçlarının raporu';
      DUGME.textContent = 'Denetim (' + BULGU.length + ')';
      DUGME.addEventListener('click', (e) => { e.currentTarget.blur(); PANEL.hidden = !PANEL.hidden; if (!PANEL.hidden) panelYaz(); });
      once.parentNode.insertBefore(DUGME, once.nextSibling);
    }
  }
  function elleKopyala(r) {
    const t = document.createElement('textarea'); t.value = r; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); if (typeof bildir === 'function') bildir('Rapor kopyalandı.', 2200); } catch (e) { /* */ }
    t.remove();
  }
  const kac = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function panelYaz() {
    const B = BOLGE.filter(Boolean), sayi = DN.SAYI || { hava: 0, kara: 0, deniz: 0 };
    let top = 0, bak = 0;
    for (const v of FILO) { top += v.toplam; bak += v.tur > 0 ? v.toplam : Math.min(v.toplam, v.bakilan); }
    const yuzde = Math.round(100 * bak / Math.max(1, top));
    $('dnOzet').textContent = FILO.length + ' araç ' + B.length + ' bölgede çalışıyor. İlk tur: %' + yuzde + ' tarandı, ' + BULGU.length + ' hata bulundu.';
    $('dnCip').innerHTML = `<span>Hava dronu: ${sayi.hava}</span><span>Kara aracı: ${sayi.kara}</span><span>Deniz aracı: ${sayi.deniz}</span><span>Bölge: ${B.length}</span>`;
    const say = {}; for (const o of BULGU) say[o.tur] = (say[o.tur] || 0) + 1;
    const turlar = Object.keys(TUR).filter((t) => say[t]);
    $('dnTur').innerHTML = turlar.length ? turlar.map((t) => `<tr><td>${TUR[t]}</td><td class="s">${say[t]}</td></tr>`).join('') : '<tr><td>Henüz hata yok</td></tr>';
    const satir = B.map((b) => { let t = 0, k = 0, h = 0; for (const v of b.arac) { t += v.toplam; k += v.tur > 0 ? v.toplam : Math.min(v.toplam, v.bakilan); h += v.bulgu; } return { b, y: Math.round(100 * k / Math.max(1, t)), h }; })
      .sort((u, v) => v.h - u.h || u.y - v.y).slice(0, 14);
    const tip = (b) => { const s = { hava: 0, kara: 0, deniz: 0 }; for (const v of b.arac) s[v.tip]++; return `${s.hava}/${s.kara}/${s.deniz}`; };
    $('dnBolge').innerHTML = '<tr><th>Bölge</th><th class="dn-gizli">Hava/Kara/Deniz</th><th>Tarama</th><th class="s">Hata</th></tr>' +
      satir.map((r) => `<tr><td>${kac(r.b.ad)}</td><td class="dn-gizli">${tip(r.b)}</td><td><span class="dn-bar" style="width:${Math.round(r.y * 0.5)}px"></span>%${r.y}</td><td class="s${r.h ? ' dn-kirmizi' : ''}">${r.h}</td></tr>`).join('');
    const son = BULGU.slice(-8).reverse();
    $('dnSon').innerHTML = son.length ? son.map((o) => `<li>${kac(bulguYazi(o))} <span class="dn-not">(${kac(o.arac)})</span></li>`).join('') : '<li>Araçlar taramaya başladı.</li>';
  }
  DN.gorunur = (v) => { GORUN = v; };
  DN._sim = function (sn, dt = 0.1) {   // başsız deneme: filoyu sahnesiz çalıştırır
    if (!FILO.length) filoKur();
    for (let t = 0; t < sn; t += dt) { zaman += dt; let butce = ADIM_BUTCE; for (let k = 0; k < FILO.length; k++) { const v = FILO[(sira + k) % FILO.length]; butce -= adimArac(v, dt, Math.max(8, Math.floor(butce / Math.max(1, FILO.length - k)))); } sira = (sira + 1) % Math.max(1, FILO.length); canliSay -= dt; if (canliSay <= 0) { canliSay = 1; canliTur(); } }
    let top = 0, bak = 0; for (const v of FILO) { top += v.toplam; bak += v.tur > 0 ? v.toplam : Math.min(v.toplam, v.bakilan); }
    return { arac: FILO.length, sayi: DN.SAYI, yuzde: 100 * bak / Math.max(1, top), bulgu: BULGU.length };
  };
  DN.panelAc = () => { if (PANEL) { PANEL.hidden = false; panelYaz(); } };

  window.IST_DENETIM = DN;
})();
