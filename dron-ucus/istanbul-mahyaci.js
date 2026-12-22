/* Maket İstanbul — MAHYA USTASI (Aralık 2026, sahibin seçtiği dört yeni zaman yolculuğundan biri)
   Bugünkü haritada Sultanahmet Camii'nin avlu tarafındaki altın halkaya konan oyuncuya "Mahya ustası olmak ister
   misin?" sorulur. Evet derse 1617 Ramazanı'na ışınlanır: cami yeni bitmiş, minareler arasında henüz mahya yok.
   Görev: (1) dronla iki minarenin şerefesine uçup aralarını ölç, (2) mahyanın sözünü seç, (3) sözün kaç kandil
   sütunu tuttuğunu say, (4) sütunlar arası ne kadar olmalı ki söz iki minare arasına sığsın, hesapla.
   Sonunda akşam olur ve oyuncunun hesapladığı aralıkla kurulan mahya yanar.
   Sözler: yalnız öğretmenin Haftanın Mahyası listesinde onayladığı sözlerden (ortak/mahya.js, onay: true).
   Kaynak: TDV İslâm Ansiklopedisi, "Mahya" maddesi. İlk mahyayı Sultanahmet'te Hafız Ahmed Kefevî'nin kurduğu
   anlatısı bir rivayettir; daha eski kayıtlar da vardır (1578, 1588).
   1026 yılının Ramazan ayı tablo hesabıyla 2 Eylül - 1 Ekim 1617'ye denk gelir (bir gün oynayabilir).
   Ana betik bağlantıları: IST bloğu → MAHYACI.her(dt, p), tuş H ve oyun kolu A → MAHYACI.dugmeA(). */
(function () {
  'use strict';
  const M = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1617;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() === YIL;
  M.burada = BURADA;
  // cami.js'in 5×7 ampul harf kalıbı: ana betik CAMI'yi kapatmadan önce yakala (istanbul-surpriz.js de böyle yapar)
  const CAMI0 = window.CAMI;

  /* ---------------- yer: Sultanahmet'in ön minareleri ----------------
     istanbul-surpriz.js'teki haftalık mahya ile aynı minare çifti: yapının yerel ölçüsünde (gerçek m) x = ±33, z = 33,
     mahya yüksekliği 64 × 0,9 m. Oyuncu bu iki minarenin şerefesine uçar. Halka avlunun dışında, mahyanın okunduğu yanda. */
  const MX = 33, MZ = 33, MY = 64 * 0.9, HALKA = [0, 130];
  let Y = null, ok = false, A = null, B = null, H = null, KN = [0, -1], KD = [1, 0];
  function don(lx, ly, lz) { const s = Y.olcek, c = Math.cos(Y.aci), sn = Math.sin(Y.aci); return [Y.x + (lx * c + lz * sn) * s, Y.taban + ly * s, Y.z + (-lx * sn + lz * c) * s]; }
  function yerKur() {
    if (ok) return true;
    const ist = I(), yy = window.IST_YAPILAR && IST_YAPILAR.YER && IST_YAPILAR.YER.sultanahmet;
    if (!ist || !ist.P || !yy || yy.x == null) return false;
    Y = yy; A = don(-MX, MY + 1.2, MZ); B = don(MX, MY + 1.2, MZ);
    const h = don(HALKA[0], 0, HALKA[1]); H = [h[0], ist.zemin(h[0], h[2]).y, h[2]];
    const a = ist.P(41.0118, 28.9638), n = ist.P(41.0218, 28.9638), e = ist.P(41.0118, 28.9738);
    const ln = Math.hypot(n[0] - a[0], n[1] - a[1]), le = Math.hypot(e[0] - a[0], e[1] - a[1]);
    KN = [(n[0] - a[0]) / ln, (n[1] - a[1]) / ln]; KD = [(e[0] - a[0]) / le, (e[1] - a[1]) / le];
    ok = true; return true;
  }
  function aci(dx, dz) { let d = Math.atan2(dx * KD[0] + dz * KD[1], dx * KN[0] + dz * KN[1]) * 180 / PI; if (d < 0) d += 360; return d; }
  const YONLER = ['kuzeyde', 'kuzeydoğuda', 'doğuda', 'güneydoğuda', 'güneyde', 'güneybatıda', 'batıda', 'kuzeybatıda'];
  const yonAdi = (d) => YONLER[Math.round(d / 45) % 8];
  const OLCEK = () => (I() && I().OLCEK) || 10;

  /* ---------------- sözler: yalnız onaylı olanlar ---------------- */
  const SOZ_ID = ['gelenek-ramazan', 'yunus-ilim', 'hadis-kolaylastirin'];
  function sozler() {
    const L = (window.MAHYA && MAHYA.LISTE) || [];
    return SOZ_ID.map((id) => L.find((m) => m.id === id && m.onay)).filter(Boolean).map((m) => ({ id: m.id, metin: m.ust.normalize('NFC'), tur: m.tur, kaynak: m.kaynak, anlam: m.anlam }));
  }
  // mahya.js'in ampul kalıbıyla sütun sayısı: her harf 5 sütun, harf arası 1, kelime arası 4 boş sütun
  function sayim(metin) {
    const harf = Array.from(metin).filter((c) => c !== ' ').length, kelime = metin.split(' ').filter(Boolean).length;
    return { harf, kelime, sutun: 5 * harf + (harf - kelime) + 4 * (kelime - 1) };
  }
  M._sayim = sayim;

  /* ---------------- görünüş ---------------- */
  let isaret = null, hedefler = [], mahya = null, halat = null;
  function halkaYap() {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#e8c06a' })); h.rotation.x = PI / 2; g.add(h);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#e8c06a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    s.position.y = 1.2; g.add(s); g.userData.isik = s;
    return g;
  }
  function hedefYap(p) {   // şerefedeki altın ışık
    const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd76a', fog: false }));
    const h = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd76a', fog: false, transparent: true, opacity: 0.7 }));
    h.rotation.x = PI / 2; g.add(k, h); g.visible = false; g.userData.h = h;
    return g;
  }
  function gorselKur() {
    if (isaret || hedefler.length) return true;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined' || !yerKur()) return false;
    if (BURADA()) { hedefler = [hedefYap(A), hedefYap(B)]; hedefler.forEach((o) => sh.add(o)); }
    else { isaret = halkaYap(); isaret.position.set(H[0], H[1] + 0.03, H[2]); sh.add(isaret); }
    return true;
  }
  // oyuncunun hesapladığı aralıkla mahyayı kur (yerel ölçüde gerçek metre; donustur ölçekler)
  function mahyaKur(metin, dxm) {
    const sh = sahne; if (mahya) { sh.remove(mahya); sh.remove(halat); }
    if (!CAMI0 || !CAMI0.mahyaNoktalari) return 0;
    const T = CAMI0.mahyaNoktalari(metin.normalize('NFC')), x0 = -T.gen * dxm / 2, ustY = MY;
    const P = [], HP = [];
    for (const [c, r] of T.N) P.push(...don(x0 + c * dxm, ustY - r * dxm, MZ));
    for (let i = 0; i <= 30; i++) { const t = i / 30, lx = -MX + 2 * MX * t; HP.push(...don(lx, ustY + 1.2 - SARKMA * (1 - Math.pow(2 * t - 1, 2)), MZ)); if (i > 0 && i < 30) HP.push(...HP.slice(-3)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const doku = CAMI0.ampulDokusu ? CAMI0.ampulDokusu() : null, boy = Math.min(1.26, 3 * dxm) * Y.olcek;
    mahya = new THREE.Group();
    mahya.add(new THREE.Points(g, new THREE.PointsMaterial({ map: doku, size: boy, sizeAttenuation: true, transparent: true, depthWrite: false, color: '#fff6dc', fog: false })));
    mahya.add(new THREE.Points(g, new THREE.PointsMaterial({ map: doku, size: boy * 2.4, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffc46a', fog: false })));
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(HP, 3));
    halat = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#3a332c', transparent: true, opacity: 0.6 }));
    mahya.visible = false; sh.add(mahya, halat);
    return T.N.length;
  }
  const SARKMA = 2.5;   // halatın ortadaki sarkması (m)

  /* ---------------- görev ---------------- */
  // adim: null | 'olc' (A'ya, sonra B'ye uç) | 'soz' | 'say' | 'ara' | 'yak' (akşam oluyor) | 'bitti'
  let adim = null, hedef = 0, d = 0, soz = null, say = null, dx = 0, kandil = 0, yakT = 0, yanlis = 0;
  M.sor = false;
  M.mesgul = () => !!adim && adim !== 'bitti';
  M._durum = () => ({ adim, hedef, d, soz: soz && soz.metin, say, dx, kandil, A, B, H });
  function yavas() { return typeof uc !== 'undefined' && uc && !uc.dustu && uc.hiz.length() < 3; }
  function halkada(p) { return p && H && Math.hypot(p.x - H[0], p.z - H[2]) < 2.6 && p.y < H[1] + 4; }
  const v = (x, n = 0) => (Math.round(x * 10 ** n) / 10 ** n).toFixed(n).replace('.', ',');

  M.her = function (dt, p) {
    if (!isaret && !hedefler.length && I() && I().P && !gorselKur()) return;
    if (isaret) isaret.userData.isik.material.opacity = 0.08 + 0.06 * Math.sin(performance.now() / 420);
    if (BURADA()) gorevAdim(dt, p);
    if (mahya) mahya.visible = adim === 'bitti' && kandil > 0 && (typeof geceAcik === 'undefined' || geceAcik);
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.LAGARI && LAGARI.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.LEONARDO && LEONARDO.mesgul()) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul());
    const kart = $('myKart'); if (!kart) return;
    const kartlar = kart.hidden && $('mySonuc').hidden && $('mySecim').hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    const sor = !!(bos && kartlar && yavas() && halkada(p) && (adim === null || adim === 'bitti'));
    if (sor !== M.sor) { M.sor = sor; sorGoster(sor); }
  };
  function sorGoster(v) {
    const s = $('mySor'); if (!s) return;
    s.hidden = !v;
    if (v) $('mySorYazi').textContent = BURADA() ? (adim === 'bitti' ? 'Mahyayı yeniden kur' : 'Mahya kurmaya başla') : 'Mahya ustası olmak ister misin?';
  }
  M.kartAc = function () { sorGoster(false); M.sor = false; $('myKart').hidden = false; };
  M.kartKapat = function () { $('myKart').hidden = true; };
  M.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'mahya'); };
  M.halkayaKoy = function (msg) {
    if (typeof dronuKoy !== 'function' || !yerKur()) return;
    const h = typeof zeminY === 'function' ? zeminY(H[0], H[2]) : H[1];
    const c = don(0, 0, MZ);   // burnu mahyanın yeri olan ön minarelere dönük
    dronuKoy(H[0], h + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, H[2], Math.atan2(-(c[0] - H[0]), -(c[2] - H[2])), msg || '');
  };
  M.basla = function () {
    if (!BURADA() || typeof uc === 'undefined' || !uc || durum !== 'ucus' || !hedefler.length || !yerKur()) return;
    adim = 'olc'; hedef = 0; d = 0; soz = null; say = null; dx = 0; kandil = 0; yanlis = 0;
    if (mahya) mahya.visible = false;
    hedefler[0].visible = true; hedefler[1].visible = false;
    ['mySonuc', 'myKart', 'mySecim'].forEach((id) => { $(id).hidden = true; }); $('myHud').hidden = false; sorGoster(false); M.sor = false;
    if (typeof bildir === 'function') bildir('Önce minarelerin arasını ölç: soldaki minarenin şerefesindeki altın ışığa uç.', 4000);
  };
  M.dugmeA = function () {   // H / oyun kolu A
    if (!$('mySonuc').hidden) { $('mySonuc').hidden = true; return true; }
    if (!$('myKart').hidden) { M.isinlan(); return true; }
    if (M.sor) { if (!BURADA()) M.kartAc(); else M.basla(); return true; }
    return false;
  };
  function gorevAdim(dt, p) {
    for (const o of hedefler) if (o.visible) o.userData.h.rotation.z += dt * 1.5;
    if (adim === 'olc' && p) {
      const t = hedef === 0 ? A : B, uz = Math.hypot(p.x - t[0], p.y - t[1], p.z - t[2]);
      const yon = aci(t[0] - p.x, t[2] - p.z), yuk = (t[1] - p.y) * OLCEK();
      $('myHudMetin').textContent = (hedef === 0 ? 'Soldaki' : 'Sağdaki') + ' minarenin şerefesine uç (altın ışık): ' + yonAdi(yon) + (Math.abs(yuk) > 15 ? (yuk > 0 ? ' ve yukarıda' : ' ve aşağıda') : '') + (uz < 12 ? ', çok yakın' : '');   // metre yazılmaz: cami maketi şehirden büyük çizildi
      if (uz < 2.4) {
        hedefler[hedef].visible = false;
        if (hedef === 0) {
          hedef = 1; hedefler[1].visible = true;
          if (typeof bildir === 'function') bildir('Birinci şerefe tamam. Şimdi karşıdaki minarenin şerefesine uç: dron yolu ölçüyor.', 3600);
        } else {
          d = Math.round(Math.hypot(A[0] - B[0], A[2] - B[2]) / Y.olcek);   // gerçek metre (maketteki cami büyütülmüş, ölçü gerçeğe çevrilir)
          adim = 'soz'; $('myHud').hidden = true; sozSec();
        }
      }
    } else if (adim === 'yak') {
      yakT -= dt;
      if (yakT <= 0) {
        adim = 'bitti';
        if (typeof zamanUygula === 'function') zamanUygula(true);   // akşam oldu, kandiller yandı
        if (typeof bildir === 'function') bildir('Akşam ezanı okundu, kandiller yandı: mahyan iki minarenin arasında parlıyor!', 4500);
        setTimeout(sonucGoster, 5200);
      }
    }
  }
  function secim(baslik, yazi, secenekler, dogruysa) {
    $('mySecimBas').textContent = baslik; $('mySecimYazi').textContent = yazi; $('mySecimUyari').textContent = '';
    const kutu = $('mySecenek'); kutu.innerHTML = '';
    for (const o of secenekler) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.y;
      b.addEventListener('click', () => dogruysa(o));
      kutu.appendChild(b);
    }
    $('mySecim').hidden = false;
  }
  const karistir = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  function sozSec() {
    const L = sozler();
    secim('Mahyanın sözü', 'İki minarenin arası yaklaşık ' + d + ' metre. Ramazan akşamı minarelerin arasında hangi söz yansın?',
      L.map((s) => ({ y: s.metin + '  (' + s.tur + ')', s })), (o) => { soz = o.s; sayiSor(); });
  }
  function sayiSor() {
    say = sayim(soz.metin);
    const S = say.sutun, yanlis1 = 5 * say.harf, yanlis2 = 6 * say.harf;
    secim('Kaç kandil sütunu?', '"' + soz.metin + '": ' + say.harf + ' harf, ' + say.kelime + ' kelime. Her harf 5 kandil sütunu tutar. Harflerin arasında 1, kelimelerin arasında 4 boş sütun kalır. Mahya baştan sona kaç sütun?',
      karistir([{ y: S + ' sütun', d: true }, { y: yanlis1 + ' sütun', d: false }, { y: yanlis2 + ' sütun', d: false }].filter((o, i, a) => a.findIndex((q) => q.y === o.y) === i)),
      (o) => {
        if (!o.d) { yanlis++; $('mySecimUyari').textContent = 'Bir daha say: ' + say.harf + ' harf × 5 sütun, artı harf araları (' + (say.harf - say.kelime) + ' tane, 1\'er sütun), artı kelime araları (' + (say.kelime - 1) + ' tane, 4\'er sütun).'; return; }
        araSor();
      });
  }
  const KENAR = 5;   // iki yanda minareye 5'er m boşluk
  function araSor() {
    const S = say.sutun, dogru = (d - 2 * KENAR) / (S - 1);
    secim('Kandiller ne sıklıkta?', S + ' sütunun arasında ' + (S - 1) + ' aralık var. İki minare ' + d + ' m uzakta; mahyanın iki yanında minareye 5\'er m boşluk kalsın. Kandil sütunlarının arası kaç santimetre olmalı?',
      karistir([
        { y: '≈ ' + v(dogru * 100) + ' cm  ((' + d + ' − 10) ÷ ' + (S - 1) + ')', d: true, m: dogru },
        { y: '≈ ' + v(d / (S - 1) * 100) + ' cm  (' + d + ' ÷ ' + (S - 1) + ')', d: false },
        { y: '≈ ' + v((d - 2 * KENAR) / say.harf * 100) + ' cm  ((' + d + ' − 10) ÷ ' + say.harf + ')', d: false },
      ]),
      (o) => {
        if (!o.d) { yanlis++; $('mySecimUyari').textContent = 'Bir daha düşün: önce iki yandaki boşlukları çıkar (' + d + ' − 10), sonra kalan uzunluğu aralık sayısına (' + (S - 1) + ') böl.'; return; }
        dx = o.m; $('mySecim').hidden = true;
        kandil = mahyaKur(soz.metin, dx);
        adim = 'yak'; yakT = 3.5;
        if (typeof bildir === 'function') bildir('Kandiller ' + v(dx * 100) + ' cm arayla halata dizildi, mahya minarelere çekiliyor. Güneş batıyor…', 3400);
      });
  }

  /* ---------------- sonuç ---------------- */
  const KAYNAK = 'Kaynak: TDV İslâm Ansiklopedisi, "Mahya" maddesi.';
  const NOT = 'Maket: Sultanahmet Camii maketi gerçeğinden büyük çizildi; dronun ölçtüğü uzaklık gerçek metreye çevrildi ve yaklaşıktır. 1617\'de mahyalar Arap harfleriyle yazılırdı; makette okunsun diye bugünkü harflerle. Sözler, öğretmenin Haftanın Mahyası listesinden.';
  function sonucGoster() {
    if (window.IHA) IHA.basari('zaman:mahyaci', 'Mahya ustası (1617)');   // İHA pilot belgesi: zaman yolculuğu tamamlandı
    const S = say.sutun, h = SARKMA, ip = d + 8 * h * h / (3 * d);
    $('mySonMetin').innerHTML = `
<p>Mahyan yandı! "${soz.metin}" iki minarenin arasında ${kandil} kandille parlıyor.</p>
<table class="my-tablo"><tbody>
<tr><td>Minareler arası (dronun ölçtüğü)</td><td>≈ ${d} m</td></tr>
<tr><td>Kandil sütunu</td><td>${S}</td></tr>
<tr><td>Sütunlar arası</td><td>≈ ${v(dx * 100)} cm</td></tr>
<tr><td>Yanan kandil</td><td>${kandil}</td></tr></tbody></table>
<p class="my-benz"><b>Mahya bir nokta vuruşlu yazıdır.</b> Yazıyı küçük ışık noktalarıyla yazmak, kareli kâğıtta kareleri boyayarak harf çizmeye benzer. Bugün stadyum ekranları ve otobüslerin hat tabelaları da aynı fikirle çalışır.</p>
<p class="my-ara"><b>Zor soru: halat ne kadar uzun?</b> Kandillerin asıldığı halat dümdüz gerilemez, ortası ${v(h, 1)} m sarkar. Sarkan halat düz çizgiden biraz uzundur: yaklaşık uzunluk = d + 8 × s² ÷ (3 × d) = ${d} + 8 × ${v(h, 1)}² ÷ (3 × ${d}) ≈ ${v(ip, 2)} m. Ustalar bu fazlayı hesaba katmazsa halat yetmez.</p>
<details class="my-detay"><summary>Mahya</summary>
<p>Ramazan gecelerinde iki minare arasına gerilen halatlara kandiller dizilerek yazılan ışıklı yazı ve resimlere mahya denir. Anlatılana göre ilk mahyayı Sultanahmet Camii'nde Hafız Ahmed Kefevî kurdu; bu bir rivayettir. Daha eski kayıtlarda da minareler arasında ışıklı süslemelerden söz edilir (1578 ve 1588). Mahya ustaları kandilleri yerde iplere dizip makaralarla minarelerin arasına çekerdi.</p>
<p>Söz: ${soz.kaynak}. ${soz.anlam}</p>
<p class="my-not">${NOT}</p></details>`;
    $('mySonKaynak').textContent = KAYNAK;
    $('mySonuc').hidden = false;
  }
  M._sonuc = () => sonucGoster();
  M._sec = (i) => { const b = $('mySecenek').children; if (b && b[i]) b[i].click(); };

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#mySor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(14,16,34,.92);color:#fff;border-left:4px solid #e3b450;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#mySor button,#myKart button,#mySonuc button,#mySecim button{padding:9px 14px;background:#e3b450;color:#1a1404;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#myKart button.ikinci,#mySonuc button.ikinci{background:#1c1f38;color:#f2ecd8;border:1px solid #454a78}
#myKart,#mySonuc,#mySecim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(500px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#12142a;color:#f2ecd8;border-left:4px solid #e3b450;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#myKart h3,#mySonuc h3,#mySecim h3{margin:0 0 6px;font-size:19px}
#myKart p,#mySonuc p,#mySecim p{margin:0 0 9px}
#mySecenek{display:flex;flex-direction:column;gap:8px}
#mySecimUyari{color:#ffcf8a;min-height:1em}
.my-benz{color:#f1d58e}
.my-ara{color:#e4e0d2;font-size:13.5px}
.my-not,.my-kaynak{font-size:12.5px;opacity:.72}
.my-tablo{width:100%;border-collapse:collapse;margin:0 0 10px;font-variant-numeric:tabular-nums}
.my-tablo td{padding:3px 6px;border-bottom:1px solid #2e3360}
.my-tablo td:last-child{text-align:right}
.my-detay summary{cursor:pointer;color:#f1d58e;font-weight:700;margin:2px 0 8px}
.my-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#myHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));max-width:calc(100% - 24px);background:rgba(14,16,34,.88);color:#fff;padding:8px 14px;border-radius:3px;z-index:12;font:600 14px/1.3 inherit;pointer-events:none;text-align:center}
@media (max-width:520px),(max-height:560px){#myHud{font-size:12.5px;padding:6px 8px}#mySor{font-size:13.5px}#myKart,#mySonuc,#mySecim{font-size:13.5px}}
#mySor[hidden],#myKart[hidden],#mySonuc[hidden],#myHud[hidden],#mySecim[hidden]{display:none}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const dv = document.createElement('div'); dv.innerHTML = html.trim(); const e = dv.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="mySor" hidden role="dialog" aria-label="Mahya ustası"><span id="mySorYazi">Mahya ustası olmak ister misin?</span><button type="button" id="mySorEvet">Evet (H)</button></div>`);
    yap(`<div id="myKart" hidden role="dialog" aria-labelledby="myKartBas">
<h3 id="myKartBas">Mahya ustası (1617 Ramazanı)</h3>
<p>Sultanahmet Camii yeni bitti. Ramazan geliyor ve minarelerin arasına ilk kez bir mahya, kandillerle yazılmış ışıklı bir söz asılacak.</p>
<p><b>Görevin:</b> 1617'ye git. Dronla iki minarenin şerefesine uçup aralarını ölç, sözü seç, kaç kandil sütunu tuttuğunu say ve kandillerin ne sıklıkta dizileceğini hesapla. Akşam olunca mahyan yanacak.</p>
<p class="my-not">${KAYNAK}</p>
<div class="my-dugmeler"><button type="button" id="myIsin">1617'ye ışınlan</button><button type="button" class="ikinci" id="myVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="mySecim" hidden role="dialog" aria-labelledby="mySecimBas"><h3 id="mySecimBas"></h3><p id="mySecimYazi"></p><div id="mySecenek"></div><p id="mySecimUyari"></p></div>`);
    yap(`<div id="myHud" hidden><span id="myHudMetin"></span></div>`);
    yap(`<div id="mySonuc" hidden role="dialog" aria-labelledby="mySonBas"><h3 id="mySonBas">Mahya ustası</h3><div id="mySonMetin"></div><p class="my-kaynak" id="mySonKaynak"></p><div class="my-dugmeler"><button type="button" id="myTekrar">Başka söz kur</button><button type="button" class="ikinci" id="myDevam">Uçup bak</button><button type="button" class="ikinci" id="myBugun">Bugüne dön</button></div></div>`);
    $('mySorEvet').addEventListener('click', (e) => { e.currentTarget.blur(); M.dugmeA(); });
    $('myIsin').addEventListener('click', () => M.isinlan());
    $('myVazgec').addEventListener('click', () => M.kartKapat());
    $('myTekrar').addEventListener('click', () => { $('mySonuc').hidden = true; adim = 'soz'; sozSec(); });
    $('myDevam').addEventListener('click', () => { $('mySonuc').hidden = true; });
    $('myBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'sultanahmet'); });
    if (window.OYKU) {   // telefonda kaydırılır, ✕ ile kapanır
      OYKU.sar($('myKart'), () => M.kartKapat(), 500);
      OYKU.sar($('mySonuc'), () => { $('mySonuc').hidden = true; }, 500);
      OYKU.sar($('mySecim'), () => { $('mySecim').hidden = true; if (adim === 'soz' || adim === 'say' || adim === 'ara') { adim = 'bitti'; if (!kandil && mahya) mahya.visible = false; } }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.MAHYACI = M;
})();
