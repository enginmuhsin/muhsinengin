/* =====================================================================
   SİTE ARAMASI — ortak/arama.js
   Sayfada data-arama-ac özniteliği olan her düğme arama penceresini açar. Klavyeden "/" ya da Ctrl+K da açar.
   Dizin (ortak/arama-dizini.js) yalnız pencere ilk açıldığında indirilir; arama tamamen tarayıcıda yapılır,
   yazılan hiçbir şey sunucuya gönderilmez.
   Eşleştirme Türkçe harf duyarsızdır: "sifre" yazınca "Şifre", "kopru" yazınca "köprü" bulunur.
   Kullanım (sayfanın <head> kısmına):
     <script src="ortak/arama.js" defer></script>
     <button type="button" data-arama-ac>Ara</button>
   Dizini yenilemek: node araclar/arama-dizini.mjs
   ===================================================================== */
(function () {
  'use strict';
  if (window.MeArama) return;
  var BETIK = document.currentScript;
  var KOK = BETIK ? BETIK.src.replace(/ortak\/arama\.js(\?.*)?$/, '') : '/';
  var dizin = null, yukleniyor = null, pencere = null, giris = null, liste = null, durum = null, secili = -1, sonuclar = [];

  var CSS = '' +
    '.me-arama{border:0;padding:0;margin:0;max-width:none;max-height:none;width:100%;height:100%;background:transparent;color:var(--metin,#1b2433)}' +
    '.me-arama::backdrop{background:rgba(12,18,40,.38)}' +
    'html.arama-acik{overflow:hidden}' +
    '.me-arama-kutu{box-sizing:border-box;width:min(640px,calc(100% - 24px));margin:9vh auto 0;max-height:78vh;display:flex;flex-direction:column;background:var(--kagit,#f5f7fa);border:1.5px solid var(--kare-kalin,#c9d5e4);border-top:3px solid var(--kirmizi,#c8323b);border-radius:0 0 16px 16px;box-shadow:0 18px 48px rgba(10,18,50,.28);overflow:hidden;font-family:var(--yazi,system-ui,sans-serif)}' +
    '.me-arama-ust{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 16px;border-bottom:1px solid var(--kare-kalin,#c9d5e4)}' +
    '.me-arama-ust svg{flex:none;width:20px;height:20px;color:var(--murekkep,#1d3b8b)}' +
    '.me-arama-ust input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:1.15rem;color:var(--metin,#1b2433);padding:6px 0}' +
    '.me-arama-ust input::placeholder{color:var(--kursun,#5c6778)}' +
    '.me-arama-ust input::-webkit-search-cancel-button{display:none}' +
    '.me-arama-kapat{flex:none;min-width:44px;min-height:40px;border:1.5px solid var(--kare-kalin,#c9d5e4);border-radius:10px;background:none;color:var(--murekkep,#1d3b8b);font:inherit;font-weight:700;font-size:.85rem;cursor:pointer}' +
    '.me-arama-kapat:hover{border-color:var(--murekkep,#1d3b8b)}' +
    '.me-arama-liste{list-style:none;margin:0;padding:6px;overflow-y:auto;overscroll-behavior:contain}' +
    '.me-arama-liste a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:baseline;padding:10px 12px;border-radius:10px;text-decoration:none;color:var(--metin,#1b2433)}' +
    '.me-arama-liste a[aria-selected="true"],.me-arama-liste a:hover{background:color-mix(in srgb,var(--murekkep,#1d3b8b) 9%,var(--kagit,#f5f7fa))}' +
    '.me-arama-liste a[aria-selected="true"]{box-shadow:inset 3px 0 0 var(--kirmizi,#c8323b)}' +
    '.me-arama-liste b{font-family:var(--baslik,system-ui);font-weight:700;font-size:1rem;color:var(--murekkep,#1d3b8b)}' +
    '.me-arama-liste mark{background:color-mix(in srgb,var(--turuncu,#e08a1e) 30%,transparent);color:inherit;border-radius:3px;padding:0 1px}' +
    '.me-arama-liste .ma-tur{font-size:.75rem;font-weight:700;letter-spacing:.03em;color:var(--kursun,#5c6778);white-space:nowrap}' +
    '.me-arama-liste small{grid-column:1/-1;font-size:.88rem;line-height:1.4;color:var(--kursun,#5c6778)}' +
    '.me-arama-durum{margin:0;padding:10px 18px 12px;font-size:.88rem;color:var(--kursun,#5c6778);border-top:1px dashed var(--kare-kalin,#c9d5e4)}' +
    '.me-arama-durum kbd{font:inherit;font-size:.8rem;border:1px solid var(--kare-kalin,#c9d5e4);border-bottom-width:2px;border-radius:5px;padding:0 5px}' +
    '.me-arama-oneri{display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px 4px}' +
    '.me-arama-oneri[hidden]{display:none}' +
    '.me-arama-oneri button{border:1.5px solid var(--kare-kalin,#c9d5e4);border-radius:999px;background:none;color:var(--murekkep,#1d3b8b);font:inherit;font-size:.9rem;font-weight:600;padding:6px 12px;cursor:pointer;min-height:36px}' +
    '.me-arama-oneri button:hover{border-color:var(--murekkep,#1d3b8b)}' +
    '@media (max-width:760px){.me-arama-kutu{width:100%;margin:0;max-height:100%;height:100%;border-radius:0;border-left:0;border-right:0}.me-arama-ust input{font-size:1.1rem}.me-arama-ipucu{display:none}}' +
    '@media (prefers-reduced-motion:no-preference){.me-arama[open] .me-arama-kutu{animation:meAramaGel .18s ease both}}' +
    '@keyframes meAramaGel{from{opacity:0;transform:translateY(-8px)}}';

  var ONERILER = ['Maket İstanbul', 'Haftanın Soruları', 'MEDAR', 'Oyun Salonu', 'Şifre Dairesi', 'Takvim'];
  var TUR_AGIRLIK = { 'Bölüm': 3, 'Sayfa': 2, 'Matematik': 2, 'Oyun': 2, 'Dron': 2, 'Eğitim': 2, 'Mühendislik': 2, 'Bağlantı': 0, 'Yenilik': -2 };

  /* Türkçe harf duyarsız, uzunluk koruyan sadeleştirme: vurgulama aynı konumlarla yapılabilsin diye
     her karakter tek karaktere döner (noktalama boşluk olur). */
  var HARF = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u', 'é': 'e' };
  function sade(s) {
    var k = String(s || '').toLocaleLowerCase('tr'), r = '';
    for (var i = 0; i < k.length; i++) {
      var c = k[i];
      if (c === '\u0307') { r += ' '; continue; }   // olası birleşik nokta
      c = HARF[c] || c;
      r += /[a-z0-9]/.test(c) ? c : ' ';
    }
    return r;
  }

  function dizinYukle() {
    if (dizin) return Promise.resolve(dizin);
    if (yukleniyor) return yukleniyor;
    yukleniyor = new Promise(function (coz, red) {
      var s = document.createElement('script');
      s.src = KOK + 'ortak/arama-dizini.js?g=' + Math.floor(Date.now() / 864e5);   // günde bir yenilenir: yeni sayfa ve duyurular en geç ertesi gün görünür
      s.onload = function () {
        dizin = (window.ARAMA_DIZINI || []).map(function (g) {
          return { g: g, b: sade(g.b), k: sade(g.k), m: sade(g.m), t: sade(g.t) };
        });
        coz(dizin);
      };
      s.onerror = function () { yukleniyor = null; red(new Error('dizin')); };
      document.head.appendChild(s);
    });
    return yukleniyor;
  }

  function puanla(q) {
    var hepsi = sade(q).split(' ').filter(Boolean), ifade = hepsi.join(' ');
    if (!hepsi.length) return [];
    // "e-okul" gibi yazımlarda tek harfli parça her şeye uyar: başka sözcük varsa tek harfleri zorunlu sayma
    var sozler = hepsi.length > 1 ? hepsi.filter(function (w) { return w.length > 1; }) : hepsi;
    if (!sozler.length) sozler = hepsi;
    var cikti = [];
    dizin.forEach(function (d) {
      var toplam = 0;
      for (var i = 0; i < sozler.length; i++) {
        var w = sozler[i], p = 0, ix = d.b.indexOf(w);
        if (ix === 0 || (ix > 0 && d.b[ix - 1] === ' ')) p = 10;
        else if (ix > 0) p = 6;
        else if ((' ' + d.k).indexOf(' ' + w) >= 0) p = 4;
        else if (d.k.indexOf(w) >= 0 || d.t.indexOf(w) >= 0) p = 3;
        else if ((' ' + d.m).indexOf(' ' + w) >= 0) p = 2;
        else if (d.m.indexOf(w) >= 0 && w.length > 2) p = 1;
        if (!p) return;                       // her sözcük bir yerde geçmeli
        toplam += p;
      }
      if (d.b.trim() === ifade) toplam += 8;          // tam ad
      else if (hepsi.length > 1 && d.b.indexOf(ifade) >= 0) toplam += 6;   // sözcükler başlıkta yan yana
      toplam += TUR_AGIRLIK[d.g.t] || 0;
      cikti.push({ d: d, p: toplam });
    });
    cikti.sort(function (x, y) { return y.p - x.p || String(y.d.g.z || '').localeCompare(String(x.d.g.z || '')); });
    return cikti.slice(0, 20).map(function (x) { return x.d; });
  }

  function kacis(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* Başlıkta aranan sözcükleri işaretle (sade metin aynı uzunlukta olduğu için konumlar örtüşür) */
  function vurgula(ham, sadeHali, q) {
    var isaret = new Array(ham.length + 1).join('0').split('');
    sade(q).split(' ').filter(Boolean).forEach(function (w) {
      var i = sadeHali.indexOf(w);
      while (i >= 0) { for (var j = i; j < i + w.length; j++) isaret[j] = '1'; i = sadeHali.indexOf(w, i + w.length); }
    });
    if (sadeHali.length !== ham.length) return kacis(ham);
    var r = '', acik = false;
    for (var k = 0; k < ham.length; k++) {
      if (isaret[k] === '1' && !acik) { r += '<mark>'; acik = true; }
      if (isaret[k] !== '1' && acik) { r += '</mark>'; acik = false; }
      r += kacis(ham[k]);
    }
    return r + (acik ? '</mark>' : '');
  }

  function adres(g) {
    var a = g.a;
    if (/^(https?:|mailto:)/.test(a)) return a;
    if (a.charAt(0) === '#') {
      return document.getElementById(a.slice(1)) ? a : KOK + a;   // bölüm bu sayfadaysa kaydır, değilse ana sayfada aç
    }
    return KOK + (a === './' ? '' : a);
  }

  function goster(q) {
    secili = -1;
    if (!q.trim()) {
      sonuclar = [];
      liste.innerHTML = '';
      oneriKutusu.hidden = false;
      durum.innerHTML = 'Oyun, dron, soru, MEDAR, e-Okul… Ne aradığını yaz. <span class="me-arama-ipucu"><kbd>↑</kbd> <kbd>↓</kbd> seç · <kbd>Enter</kbd> aç · <kbd>Esc</kbd> kapat</span>';
      return;
    }
    oneriKutusu.hidden = true;
    if (!dizin) { durum.textContent = 'Arama hazırlanıyor…'; return; }
    sonuclar = puanla(q);
    liste.innerHTML = sonuclar.map(function (d, i) {
      var g = d.g, dis = g.dis || /^https?:/.test(g.a) ? ' target="_blank" rel="noopener"' : '';
      var tur = g.t === 'Yenilik' && g.z ? 'Yenilik · ' + g.z.split('-').reverse().join('.') : g.t;
      return '<li role="presentation"><a role="option" id="ma-' + i + '" href="' + kacis(adres(g)) + '"' + dis + (g.grup ? ' data-grup="' + kacis(g.grup) + '"' : '') + ' aria-selected="false">' +
        '<b>' + vurgula(g.b, d.b, q) + '</b><span class="ma-tur">' + kacis(tur) + (/^https?:/.test(g.a) ? ' ↗' : '') + '</span>' +
        (g.m ? '<small>' + kacis(g.m) + '</small>' : '') + '</a></li>';
    }).join('');
    durum.textContent = sonuclar.length ? sonuclar.length + ' sonuç' + (sonuclar.length === 20 ? ' (en uygun 20)' : '') : '“' + q.trim() + '” için sonuç yok. Başka bir sözcük dene ya da daha kısa yaz.';
    if (sonuclar.length) sec(0);
  }

  function sec(i) {
    var bag = liste.querySelectorAll('a[role=option]');
    if (!bag.length) return;
    if (secili >= 0 && bag[secili]) bag[secili].setAttribute('aria-selected', 'false');
    secili = (i + bag.length) % bag.length;
    bag[secili].setAttribute('aria-selected', 'true');
    giris.setAttribute('aria-activedescendant', bag[secili].id);
    bag[secili].scrollIntoView({ block: 'nearest' });
  }

  var oneriKutusu, acan = null;
  function kur() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    pencere = document.createElement('dialog');
    pencere.className = 'me-arama';
    pencere.setAttribute('aria-label', 'Sitede ara');
    pencere.innerHTML = '<div class="me-arama-kutu">' +
      '<div class="me-arama-ust"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>' +
      '<input type="search" role="combobox" aria-expanded="true" aria-controls="meAramaListe" aria-autocomplete="list" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Sitede ara" aria-label="Sitede ara">' +
      '<button type="button" class="me-arama-kapat">Kapat</button></div>' +
      '<div class="me-arama-oneri" aria-label="Sık arananlar"></div>' +
      '<ul class="me-arama-liste" id="meAramaListe" role="listbox" aria-label="Sonuçlar"></ul>' +
      '<p class="me-arama-durum" aria-live="polite"></p></div>';
    document.body.appendChild(pencere);
    giris = pencere.querySelector('input'); liste = pencere.querySelector('ul'); durum = pencere.querySelector('.me-arama-durum');
    oneriKutusu = pencere.querySelector('.me-arama-oneri');
    ONERILER.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o;
      b.addEventListener('click', function () { giris.value = o; ara(); giris.focus(); });
      oneriKutusu.appendChild(b);
    });
    var zaman;
    giris.addEventListener('input', function () { clearTimeout(zaman); zaman = setTimeout(ara, 60); });
    giris.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sec(secili + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sec(secili - 1); }
      else if (e.key === 'Enter') {
        var a = liste.querySelectorAll('a[role=option]')[secili < 0 ? 0 : secili];
        if (a) { e.preventDefault(); a.click(); }
      }
    });
    pencere.querySelector('.me-arama-kapat').addEventListener('click', kapat);
    // Esc: tarayıcının kendi kapatmasına güvenme (bazı Chrome sürümleri ilk Esc'i yutuyor)
    pencere.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); } });
    pencere.addEventListener('cancel', function (e) { e.preventDefault(); kapat(); });
    pencere.addEventListener('click', function (e) {
      if (e.target === pencere) { kapat(); return; }
      var a = e.target.closest && e.target.closest('a[role=option]');
      if (!a) return;
      if (a.dataset.grup) { var d = document.getElementById(a.dataset.grup); if (d && d.tagName === 'DETAILS') for (; d; d = d.parentElement.closest('details')) d.open = true; }
      if (a.getAttribute('href').charAt(0) === '#') kapat(true);
    });
    pencere.addEventListener('close', function () { document.documentElement.classList.remove('arama-acik'); if (acan && !pencere.dataset.atla) acan.focus(); delete pencere.dataset.atla; });
  }
  function ara() { var q = giris.value; dizinYukle().then(function () { if (giris.value === q) goster(q); }, function () { durum.textContent = 'Arama dizini yüklenemedi. Bağlantını kontrol edip yeniden dene.'; }); goster(q); }

  function ac(e) {
    if (!pencere) kur();
    acan = (e && e.currentTarget && e.currentTarget.focus) ? e.currentTarget : document.activeElement;
    if (pencere.open) { giris.focus(); return; }
    document.documentElement.classList.add('arama-acik');
    if (pencere.showModal) pencere.showModal(); else pencere.setAttribute('open', '');
    giris.value = ''; goster('');
    giris.focus();
    dizinYukle().catch(function () { /* ara() mesajı gösterir */ });
  }
  function kapat(atla) {
    if (!pencere || !pencere.open) return;
    if (atla === true) pencere.dataset.atla = '1';
    if (pencere.close) pencere.close(); else { pencere.removeAttribute('open'); pencere.dispatchEvent(new Event('close')); }
  }

  function bagla() {
    document.querySelectorAll('[data-arama-ac]').forEach(function (b) {
      if (b.dataset.aramaBagli) return; b.dataset.aramaBagli = '1';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ac(e); });
    });
  }
  document.addEventListener('keydown', function (e) {
    var hedef = e.target, yaziyor = hedef && (hedef.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(hedef.tagName));
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ac(); }
    else if (e.key === '/' && !yaziyor && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); ac(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bagla); else bagla();
  window.MeArama = { ac: ac, kapat: kapat, sade: sade };
})();
