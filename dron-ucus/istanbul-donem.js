/* =====================================================================
   MAKET İSTANBUL — ZAMAN YOLCULUĞU (dönem perdesi), Aralık 2026
   Öğretmen isteği (15 Ara 2026): "Güncel haritada Galata Kulesi'ne gelen biri 'Hazerfen olmak ister misin'
   kısmını onaylayınca hemen Hazerfen'in yaşadığı zamanki İstanbul'a geçiş yapsa; hem o zamanın İstanbul'u
   hem Hazerfen deneyimi olur. Diğerleri de bunun gibi."
   Seçilen yol: ayrı eski harita yerine mevcut haritaya bir dönem perdesi. Adres ?donem=1632 ile açılır,
   harita o yıla göre baştan kurulur (iki şehri birden bellekte tutmaz):
   • o yıl henüz yapılmamış simge yapılar kurulmaz (aşağıdaki YAPIM tablosu: yapının bittiği yıl);
   • köprüler, otoyollar, arabalar, tramvay, vapur ve modern gemiler, sokak lambaları yoktur;
   • evler 1–3 katlı ahşap konaklar, çatılar kiremit, sokaklar toprak ve taş; şehir surların içinde,
     Galata'da, Üsküdar'da, Eyüp'te ve Boğaz köylerinde toplanır, aralar bağ, bahçe ve tarladır;
   • Boğaz'da kayıklar, kadırgalar ve kalyonlar gezer.
   Sınır: sokakların yerleşimi bugünkü haritadandır (1632'nin sokak planı elimizde yok).
   Benzetme: tiyatroda dekor değiştirmek gibi. Sahne (arazi, deniz, tepeler) aynı kalır, perde değişince
   o yılın dekoru kurulur.
   ===================================================================== */
(function () {
  'use strict';
  const N = {};
  const q = new URLSearchParams(location.search);
  const y = parseInt(q.get('donem'), 10);
  N.yil = q.get('harita') === 'istanbul' && y >= 1400 && y <= 1950 ? y : 0;

  // simge yapının tamamlandığı yıl (istanbul.js KARTLAR'daki yıllar; aralıkta bitiş yılı). Bu yıldan önceki dönemde kurulmaz.
  const YAPIM = {
    ayasofya: 537, kucukayasofya: 536, ayairini: 548, hipodrom: 390, bozdogan: 378, kizkulesi: 1110, yoros: 1300, galata: 1348,
    anadoluhisari: 1395, rumelihisari: 1452, kapalicarsi: 1461, fatih: 1470, topkapi: 1478, beyazitcami: 1506,
    yavuzselim: 1522, sehzade: 1548, mihrimah: 1548, suleymaniye: 1557, rustempasa: 1563, mihrimahedirnekapi: 1565,
    kilicalipasa: 1580, semsipasa: 1580, atikvalide: 1586, sultanahmet: 1617, cinili: 1640, yenicami: 1665,
    yenivalide: 1710, nuruosmaniye: 1755, laleli: 1763, nusretiye: 1826, beyazit: 1828, selimiye: 1828,
    kuleli: 1845, dolmabahce: 1856, ortakoy: 1856, rumelifeneri: 1856, anadolufeneri: 1856, kucuksu: 1857,
    beylerbeyi: 1865, ciragan: 1871, hidiv: 1907, haydarpasa: 1908, kopru1: 1973, kopru2: 1988, kopru3: 2016,
    camlica: 2019, camlicakule: 2021,
    galataKoprusu: 1994,   // maketteki Galata Köprüsü bugünkü köprü (ilk köprü 1845)
    ataturkKoprusu: 1940, halicMetroKoprusu: 2014,
  };
  N.YAPIM = YAPIM;
  N.var = (id) => !N.yil || !(id in YAPIM) || YAPIM[id] <= N.yil;

  // o dönemin yerleşim yerleri (enlem, boylam, yarıçap m): içi dolu şehir, dışı bağ, bahçe, tarla
  const YERLESIM = [
    [41.0125, 28.9550, 2600],   // surların içi (Tarihi Yarımada)
    [41.0480, 28.9335, 700],    // Eyüp
    [41.0300, 28.9750, 1300],   // Galata, Tophane, Kasımpaşa, Pera bağları
    [41.0240, 29.0200, 1400],   // Üsküdar
    [40.9900, 29.0260, 600],    // Kadıköy
    [41.0430, 29.0060, 450],    // Beşiktaş köyü
  ];
  let Y2 = null;
  // 0…1: bu noktada ev olma olasılığı (I: istanbul.js nesnesi)
  N.yerlesim = function (I, x, z) {
    if (!Y2) Y2 = YERLESIM.map(([la, lo, r]) => { const p = I.P(la, lo); return [p[0], p[1], r / I.OLCEK]; });
    let en = 0;
    for (const [cx, cz, r] of Y2) { const d = Math.hypot(x - cx, z - cz); if (d < r) return 1; en = Math.max(en, 1 - (d - r) / (r * 0.35)); }
    if (en > 0) return en;
    const kiyi = I.uzak ? I.uzak(x, z) * I.OLCEK : 1e9;   // Boğaz ve Marmara kıyısındaki köyler
    if (kiyi < 220) return 0.55;
    return 0.04;   // tek tük çiftlik, köşk, değirmen
  };
  N.DUVAR = ['#8a6a4a', '#9c7a55', '#7a5a3e', '#a8845e', '#6e5038', '#b9573f', '#9c4a36', '#c8a57a', '#e2d3b5', '#d9c39d'];   // ahşap, aşı boyası, sıvalı kâgir
  N.YOL = { dolgu: ['#a99a80', '#b3a68e', '#a89c86', '#b8ab92', '#bfb39b', '#c4b8a0'], kenar: '#9a8b70' };   // kaldırım taşı ve toprak

  const OLAY = {
    1502: {
      bas: '1502: II. Bayezid devrinin İstanbul\'u',
      metin: 'Fetihten 49 yıl sonra. Beyazıt Camii\'nin yapımı sürüyor (1506\'da bitecek); Süleymaniye, Sultanahmet ve Yeni Cami henüz yok. Haliç\'te köprü yok, iki kıyı arasında kayıklar gidip gelir. Karşı kıyıda Galata, Cenevizlilerden kalan surlarıyla duruyor. Bu yıllarda Leonardo da Vinci sultana Haliç için bir köprü önerdi.',
      benzetme: 'Fotoğraf albümünde 500 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Leonardo\'nun köprüsü hiç yapılmadı; maketteki onun çizimine göre bir "yapılsaydı" denemesi. Yeri yaklaşık, yüksekliği haritadaki tepeler gibi 1,5 kat abartılı. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1577: {
      bas: '1577: Takiyüddin\'in rasathanesi',
      metin: 'Kasım 1577, Ramazan ayı. III. Murad\'ın izniyle Tophane sırtında kurulan rasathane yeni bitti; baş müneccim Takiyüddin aletlerini kurdu. Gökte kuyruğu uzun bir kuyruklu yıldız var. Süleymaniye 20 yıllık; Sultanahmet, Yeni Cami ve Kılıç Ali Paşa Camii henüz yok. Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir.',
      benzetme: 'Fotoğraf albümünde 450 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Rasathanenin tam yeri ve görünüşü bilinmez; maketteki yaklaşıktır. Kuyruklu yıldızın gökteki yeri de yaklaşıktır. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1573: {
      bas: '1573: Mart akşamı, Üsküdar',
      metin: 'II. Selim devri, ilkbahar. Mimar Sinan\'ın Mihrimah Sultan için yaptığı iki cami de ayakta: biri Üsküdar İskelesi\'nin önünde (1548), biri Edirnekapı\'da şehrin en yüksek tepelerinden birinde (yaklaşık 1570). Mihrimah Sultan hayatta. Süleymaniye 16 yıllık; Sultanahmet ve Yeni Cami henüz yok. Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir. Güneş batıya doğru alçalıyor.',
      benzetme: 'Fotoğraf albümünde 450 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Tarihler bugünkü takvimle yazıldı. Güneşin ve ayın yeri 1573 yılı için gerçek gök hesabıyla bulundu. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1617: {
      bas: '1617: Ramazan, Sultanahmet Camii yeni bitti',
      metin: 'I. Ahmed devri. Sultanahmet Camii\'nin altı minaresi yeni tamamlandı; Ramazan ayı başlıyor ve minarelerin arasına bir mahya asılacak. Yeni Cami henüz yok, Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir. Evler çoğunlukla ahşap, sokaklar toprak ve taş.',
      benzetme: 'Fotoğraf albümünde 400 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Fatih Camii\'nin bugünkü hâli 1771\'de yeniden yapıldı; 1617\'de Fatih\'in yaptırdığı ilk cami duruyordu. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1632: {
      bas: '1632: IV. Murad devrinin İstanbul\'u',
      metin: 'Sultanahmet Camii 15 yıllık, şehrin en yeni büyük camisi. Yeni Cami\'nin yapımı yarım kalmış; ancak 1665\'te bitecek. Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir. Dolmabahçe, Çırağan, Beylerbeyi sarayları ve Ortaköy Camii henüz yapılmadı. Evler çoğunlukla ahşap, sokaklar toprak ve taş.',
      benzetme: 'Fotoğraf albümünde 400 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Fatih Camii\'nin bugünkü hâli 1771\'de yeniden yapıldı; 1632\'de Fatih\'in yaptırdığı ilk cami duruyordu. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1633: {
      bas: '1633: Kaya Sultan şenliği',
      metin: 'IV. Murad\'ın kızı Kaya Sultan doğdu, şehir şenlikte. Sarayburnu\'nda padişahın önünde Lagari Hasan Çelebi yedi kollu bir barut fişeğine binecek. Padişah, sarayın Marmara surları üstündeki Sinan Paşa Köşkü\'nden izliyor. Boğaz\'da köprü yok, kıyıda kayıklar bekliyor; Yeni Cami\'nin yapımı hâlâ yarım.',
      benzetme: 'Fotoğraf albümünde 400 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Sinan Paşa (İncili) Köşkü 1872\'de demiryolu yapılırken yıkıldı; maketteki yeri yaklaşıktır. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1845: {
      bas: '1845: Receb ayı, Surre alayı yola çıkıyor',
      metin: 'Temmuz 1845, Sultan Abdülmecid devri. Mekke ve Medine\'ye gönderilecek surre kafilesi Topkapı Sarayı\'ndan çıkmak üzere; Sirkeci\'ye inen yol boyunca halk toplanmış. Kafile kayıklarla Üsküdar\'a geçecek. Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir. Evler çoğunlukla ahşap, sokaklar toprak ve taş.',
      benzetme: 'Fotoğraf albümünde 180 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: '1845 yılı örnek olarak seçildi. Kafilenin yolu ve iskelelerin yeri yaklaşıktır. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1850: {
      bas: '1850: Abdülmecid devrinin İstanbul\'u',
      metin: 'Tanzimat dönemi. Beyazıt\'taki taş yangın kulesi 22 yıllık; geçen yıl tepesine üç taş kat eklendi. Evlerin çoğu hâlâ ahşap ve yangın şehrin en büyük korkusu: kulede gece gündüz nöbetçiler var. Dolmabahçe Sarayı yapılıyor (1856\'da bitecek); Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir.',
      benzetme: 'Fotoğraf albümünde 175 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: 'Haliç\'teki ilk ahşap köprüler (1836, 1845) makette gösterilmiyor. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
    1870: {
      bas: '1870: Ramazan akşamı, iftar vakti',
      metin: 'Aralık 1870, Sultan Abdülaziz devri, Ramazan ayı. Güneş batmak üzere; şehir akşam ezanını ve Tophane\'den atılacak iftar topunu bekliyor. Dolmabahçe ve Beylerbeyi sarayları yeni; Çırağan Sarayı\'nın yapımı sürüyor. Boğaz\'da köprü yok, iki yaka arasında kayıklar gidip gelir.',
      benzetme: 'Fotoğraf albümünde 155 yıl geriye sayfa çevirmek gibi: tepeler ve deniz aynı, üstündeki şehir değişmiş.',
      not: '1870 yılı örnek olarak seçildi. Haliç\'teki o dönemin ahşap köprüsü makette gösterilmiyor. Sokakların yerleşimi bugünkü haritadan alındı.',
    },
  };
  N.olay = () => OLAY[N.yil] || { bas: N.yil + ' yılının İstanbul\'u', metin: '', benzetme: '', not: '' };

  /* ---------- zaman yolculuğu: geçiş ve sayfa yenileme ---------- */
  const BAYRAK = 'dron-ucus-donem-gecis';
  N.git = function (yil, amac) {   // yil: 0 = bugün
    try { localStorage.setItem(BAYRAK, JSON.stringify({ amac: amac || '', t: Date.now() })); } catch (e) { }
    const u = new URL(location.href);
    if (yil) u.searchParams.set('donem', String(yil)); else u.searchParams.delete('donem');
    u.searchParams.set('harita', 'istanbul');
    gecisGoster(N.yil || new Date().getFullYear(), yil || new Date().getFullYear(), () => { location.href = u.toString(); });
  };
  function gecisGoster(a, b, bitti) {
    stilKur();
    const d = document.createElement('div'); d.id = 'zamanGecis'; d.setAttribute('role', 'status');
    d.innerHTML = `<div><small>Zaman yolculuğu</small><b id="zgYil">${a}</b><span>${b < a ? 'geçmişe' : 'bugüne'} gidiyorsun…</span></div>`;
    document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('acik'));
    const t0 = performance.now(), T = 1500, el = d.querySelector('#zgYil');
    const adim = () => {
      const u = Math.min(1, (performance.now() - t0) / T), e = u * u * (3 - 2 * u);
      el.textContent = Math.round(a + (b - a) * e);
      if (u < 1) requestAnimationFrame(adim); else setTimeout(bitti, 250);
    };
    requestAnimationFrame(adim);
  }
  // sayfa açılınca: bir geçişten gelindiyse ne yapılacağı (5 dakikadan eski bayrak sayılmaz)
  N.donus = N.yil === 1573 ? 'uskudar' : N.yil === 1845 ? 'topkapi' : N.yil === 1617 ? 'sultanahmet' : N.yil === 1870 ? 'tophane' : N.yil === 1850 ? 'beyazit' : N.yil === 1633 ? 'sarayburnu' : N.yil === 1577 ? 'taksim' : N.yil === 1502 ? 'azapkapi' : 'galata';   // "Bugüne dön" nereye götürür: geçişin amacına göre (Lagari'den gelindiyse Sarayburnu)
  N.gecis = function () {
    let b = null;
    try { b = JSON.parse(localStorage.getItem(BAYRAK) || 'null'); localStorage.removeItem(BAYRAK); } catch (e) { }
    return b && Date.now() - b.t < 5 * 60 * 1000 ? b.amac : null;
  };

  /* ---------- arayüz: yıl kartı ve köşedeki yıl rozeti ---------- */
  let stil = false;
  function stilKur() {
    if (stil) return; stil = true;
    const st = document.createElement('style');
    st.textContent = `
#zamanGecis{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,rgba(120,86,40,.55),rgba(26,18,8,.96));color:#f7e7c4;opacity:0;transition:opacity .35s;pointer-events:auto;text-align:center}
#zamanGecis.acik{opacity:1}
#zamanGecis small{display:block;font:600 14px/1.3 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
#zamanGecis b{display:block;font:800 clamp(64px,14vw,150px)/1 Georgia,serif;font-variant-numeric:tabular-nums;margin:8px 0}
#zamanGecis span{font:500 17px/1.3 system-ui,sans-serif;opacity:.85}
#donemKart{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#1b140b;color:#fbf1dc;border-left:4px solid #c9963f;padding:16px 18px;z-index:15;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#donemKart h3{margin:0 0 6px;font-size:19px}
#donemKart p{margin:0 0 9px}
#donemKart .dk-benz{color:#f2d58e}
#donemKart .dk-not{font-size:12.5px;opacity:.72}
#donemKart button,#donemRozet button{padding:9px 14px;background:#c9963f;color:#1b1406;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#donemKart button.ikinci{background:#2a2014;color:#fbf1dc;border:1px solid #5a4528}
#donemKart .dk-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#donemRozet{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(150px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:8px;background:rgba(27,20,11,.82);color:#fbf1dc;border-left:3px solid #c9963f;padding:5px 6px 5px 10px;z-index:11;pointer-events:auto;font:700 15px/1.2 system-ui,sans-serif;border-radius:3px}
#donemRozet button{padding:5px 9px;font-size:12.5px}
#donemKart[hidden],#donemRozet[hidden]{display:none}
body.hazerfen #donemRozet{display:none}`;
    document.head.appendChild(st);
  }
  function arayuz() {
    if (!N.yil) return;
    stilKur();
    const kok = document.getElementById('hud') || document.body, O = N.olay();
    const r = document.createElement('div'); r.id = 'donemRozet';
    r.innerHTML = `<span>⏳ ${N.yil}</span><button type="button" id="donemBugun">Bugüne dön</button>`;
    kok.appendChild(r);
    r.querySelector('#donemBugun').addEventListener('click', (e) => { e.currentTarget.blur(); N.git(0, N.donus); });
    const k = document.createElement('div'); k.id = 'donemKart'; k.hidden = true; k.setAttribute('role', 'dialog'); k.setAttribute('aria-labelledby', 'dkBas');
    k.innerHTML = `<h3 id="dkBas">${O.bas}</h3><p>${O.metin}</p>${O.benzetme ? `<p class="dk-benz">${O.benzetme}</p>` : ''}${O.not ? `<p class="dk-not">${O.not}</p>` : ''}
<div class="dk-dugmeler"><button type="button" id="dkAna">Uçmaya başla</button><button type="button" class="ikinci" id="dkKapat">Bugüne dön</button></div>`;
    kok.appendChild(k);
    k.querySelector('#dkKapat').addEventListener('click', () => N.git(0, N.donus));
    if (window.OYKU) OYKU.sar(k, () => N.kartKapat(), 480);   // ✕: kartı kapat, bu yılda kal
  }
  // yıl kartını aç; ana düğme: tamam (ya da verilen iş, örneğin "Kanatları tak ve atla")
  N.kartAc = function (anaYazi, anaIs) {
    const k = document.getElementById('donemKart'); if (!k) return;
    const b = k.querySelector('#dkAna'), yeni = b.cloneNode(true);
    yeni.textContent = anaYazi || 'Uçmaya başla'; b.replaceWith(yeni);
    yeni.addEventListener('click', () => { k.hidden = true; if (anaIs) anaIs(); });
    k.hidden = false; yeni.focus();
  };
  N.kartAcik = () => { const k = document.getElementById('donemKart'); return !!(k && !k.hidden); };
  N.kartKapat = () => { const k = document.getElementById('donemKart'); if (k) k.hidden = true; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();

  // sayfa yüklenip ilk kare çizilince: geçişten gelindiyse uçuşu başlat (Hazerfen ya da Galata balkonu)
  addEventListener('load', () => setTimeout(() => {
    const amac = N.gecis();
    const basla = () => { if (typeof durum !== 'undefined' && durum === 'menu' && typeof baslat === 'function') baslat(); return typeof durum !== 'undefined' && durum === 'ucus'; };
    if (N.yil && amac === 'hazerfen') {
      if (!basla()) { N.kartAc(); return; }
      if (window.HAZERFEN && HAZERFEN.balkonaKoy) HAZERFEN.balkonaKoy(N.yil + ' İstanbul\'u: Galata Kulesi balkonundasın.');
      N.kartAc('Kanatları tak ve atla', () => { if (window.HAZERFEN) HAZERFEN.baslat(); });
    } else if (amac === 'galata') {
      if (basla() && window.HAZERFEN && HAZERFEN.balkonaKoy) HAZERFEN.balkonaKoy(N.yil ? N.yil + ' İstanbul\'u: Galata Kulesi balkonundasın.' : 'Bugüne döndün: Galata Kulesi balkonundasın.');
      if (N.yil) N.kartAc();
    } else if (N.yil && amac === 'lagari') {
      N.donus = 'sarayburnu';
      if (!basla()) { N.kartAc(); return; }
      if (window.LAGARI && LAGARI.rampayaKoy) LAGARI.rampayaKoy(N.yil + ' İstanbul\'u: Sarayburnu\'ndaki fişek rampasındasın.');
      N.kartAc('Fitili ateşle', () => { if (window.LAGARI) LAGARI.baslat(); });
    } else if (amac === 'sarayburnu') {
      if (basla() && window.LAGARI && LAGARI.rampayaKoy) LAGARI.rampayaKoy(N.yil ? N.yil + ' İstanbul\'u: Sarayburnu\'ndaki fişek rampasındasın.' : 'Bugüne döndün: Sarayburnu\'ndaki fişek rampasındasın.');
      if (N.yil) { N.donus = 'sarayburnu'; N.kartAc(); }
    } else if (N.yil && amac === 'takiyuddin') {
      N.donus = 'taksim';
      if (!basla()) { N.kartAc(); return; }
      if (window.TAKIYUDDIN && TAKIYUDDIN.terasaKoy) TAKIYUDDIN.terasaKoy(N.yil + ' İstanbul\'u: Takiyüddin\'in rasathanesinin terasındasın.');
      N.kartAc('Ölçüme başla', () => { if (window.TAKIYUDDIN) TAKIYUDDIN.basla(); });
    } else if (amac === 'taksim') {
      if (basla() && window.TAKIYUDDIN && TAKIYUDDIN.terasaKoy) TAKIYUDDIN.terasaKoy(N.yil ? N.yil + ' İstanbul\'u: rasathanenin terasındasın.' : 'Bugüne döndün: rasathanenin yaklaşık yerindesin.');
      if (N.yil) { N.donus = 'taksim'; N.kartAc(); }
    } else if (N.yil && amac === 'leonardo') {
      N.donus = 'azapkapi';
      if (!basla()) { N.kartAc(); return; }
      if (window.LEONARDO && LEONARDO.ucaKoy) LEONARDO.ucaKoy(N.yil + ' İstanbul\'u: Leonardo\'nun köprüsünün Azapkapı ucundasın.');
      N.kartAc('Göreve başla', () => { if (window.LEONARDO) LEONARDO.basla(); });
    } else if (amac === 'azapkapi') {
      if (basla() && window.LEONARDO && LEONARDO.ucaKoy) LEONARDO.ucaKoy(N.yil ? N.yil + ' İstanbul\'u: köprünün Azapkapı ucundasın.' : 'Bugüne döndün: Leonardo\'nun köprüsünün düşünüldüğü yerdesin.');
      if (N.yil) { N.donus = 'azapkapi'; N.kartAc(); }
    } else if (N.yil && amac === 'yangin') {
      N.donus = 'beyazit';
      if (!basla()) { N.kartAc(); return; }
      if (window.YANGIN && YANGIN.balkonaKoy) YANGIN.balkonaKoy(N.yil + ' İstanbul\'u: Beyazıt Kulesi\'nin nöbet balkonundasın.');
      N.kartAc('Nöbete başla', () => { if (window.YANGIN) YANGIN.basla(); });
    } else if (amac === 'beyazit') {
      if (basla() && window.YANGIN && YANGIN.balkonaKoy) YANGIN.balkonaKoy(N.yil ? N.yil + ' İstanbul\'u: Beyazıt Kulesi balkonundasın.' : 'Bugüne döndün: Beyazıt Kulesi balkonundasın.');
      if (N.yil) { N.donus = 'beyazit'; N.kartAc(); }
    } else if (N.yil && amac === 'iftar') {
      N.donus = 'tophane';
      if (!basla()) { N.kartAc(); return; }
      if (window.IFTAR && IFTAR.topaKoy) IFTAR.topaKoy(N.yil + ' İstanbul\'u: Tophane\'deki iftar topunun yanındasın.');
      N.kartAc('Gözcü yerine geç', () => { if (window.IFTAR) IFTAR.basla(); });
    } else if (amac === 'tophane') {
      if (basla() && window.IFTAR && IFTAR.topaKoy) IFTAR.topaKoy(N.yil ? N.yil + ' İstanbul\'u: Tophane\'deki iftar topunun yanındasın.' : 'Bugüne döndün: iftar topunun atıldığı Tophane sahilindesin.');
      if (N.yil) { N.donus = 'tophane'; N.kartAc(); }
    } else if (N.yil && amac === 'mahya') {
      N.donus = 'sultanahmet';
      if (!basla()) { N.kartAc(); return; }
      if (window.MAHYACI && MAHYACI.halkayaKoy) MAHYACI.halkayaKoy(N.yil + ' İstanbul\'u: Sultanahmet Camii\'nin önündesin.');
      N.kartAc('Mahya kurmaya başla', () => { if (window.MAHYACI) MAHYACI.basla(); });
    } else if (amac === 'sultanahmet') {
      if (basla() && window.MAHYACI && MAHYACI.halkayaKoy) MAHYACI.halkayaKoy(N.yil ? N.yil + ' İstanbul\'u: Sultanahmet Camii\'nin önündesin.' : 'Bugüne döndün: ilk mahyanın kurulduğu anlatılan Sultanahmet Camii\'nin önündesin.');
      if (N.yil) { N.donus = 'sultanahmet'; N.kartAc(); }
    } else if (N.yil && amac === 'surre') {
      N.donus = 'topkapi';
      if (!basla()) { N.kartAc(); return; }
      if (window.SURRE && SURRE.kapiyaKoy) SURRE.kapiyaKoy(N.yil + ' İstanbul\'u: Topkapı Sarayı\'nın Bâb-ı Hümâyun kapısının önündesin.');
      N.kartAc('Kafileye eşlik et', () => { if (window.SURRE) SURRE.basla(); });
    } else if (amac === 'topkapi') {
      if (basla() && window.SURRE && SURRE.kapiyaKoy) SURRE.kapiyaKoy(N.yil ? N.yil + ' İstanbul\'u: Bâb-ı Hümâyun kapısının önündesin.' : 'Bugüne döndün: surre kafilesinin yola çıktığı Bâb-ı Hümâyun kapısının önündesin.');
      if (N.yil) { N.donus = 'topkapi'; N.kartAc(); }
    } else if (N.yil && amac === 'mihrimah') {
      N.donus = 'uskudar';
      if (!basla()) { N.kartAc(); return; }
      if (window.MIHRIMAH && MIHRIMAH.halkayaKoy) MIHRIMAH.halkayaKoy(N.yil + ' İstanbul\'u: Üsküdar İskelesi\'nde, Mihrimah Sultan Camii\'nin önündesin.');
      N.kartAc('Ölçüme başla', () => { if (window.MIHRIMAH) MIHRIMAH.basla(); });
    } else if (amac === 'uskudar') {
      if (basla() && window.MIHRIMAH && MIHRIMAH.halkayaKoy) MIHRIMAH.halkayaKoy(N.yil ? N.yil + ' İstanbul\'u: Üsküdar İskelesi\'ndesin.' : 'Bugüne döndün: Üsküdar\'da, Mihrimah Sultan Camii\'nin önündesin.');
      if (N.yil) { N.donus = 'uskudar'; N.kartAc(); }
    } else if (N.yil) N.kartAc();
  }, 300));

  window.IST_DONEM = N;
})();
