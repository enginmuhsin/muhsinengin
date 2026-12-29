/* Kanal İstanbul gezintisi: rehber dron (Hezarfen) planlanan hattı baştan başa geçer (?harita=kanal).
   Kullanıcı, 29 Ara 2026: "Kanal İstanbul'a da gezinti modu ekle. Direkt orayı da gezebilelim." "İstanbul'da çalan müzikleri oraya da uyarla."
   "Bu gezinti Kanal İstanbul'u baştan başa gezsin, bitirsin … projenin İstanbul'un hangi kısımlarında başladığını … ve biteceğini gösteren
   küçük bir haritada … bir köşeye koyabilirsin."
   - Yön: resmî anlatımın sırası. Küçükçekmece'de Marmara kıyısından başlar, Sazlıdere vadisinden geçer, Arnavutköy'de Karadeniz'de biter.
   - Yol kanalın kendi eksenindedir: nokta [satır, yan, yükseklik, hız]. Satır 8 birim (80 m), 0 Karadeniz açığı; yan + doğu; 1 birim 10 m.
   - Durağın yazısı, yapı bütünüyle karedeyken (yaklaşırken) çıkar; süre gerçek saatle ilerler, yavaş cihazda uzamaz.
   - Açılış: menüdeki "Baştan başa gezintiyi başlat", uçuştaki "Gezinti" ya da ?harita=kanal&gezinti=kanal adresi.
   - Köşe haritası: ilçe sınırları OpenStreetMap (Overture Maps); hattın geçtiği dört ilçe ve uzunluklar kanalistanbul.gov.tr "Projenin Lokasyonu".
   Bağlantılar: istanbul-gezinti.js (düğme, çubuk, müzik) → KANAL_GEZI; index.html yukleKapat → KANAL_GEZI.acilis. */
(function () {
  'use strict';
  if (!(window.KANAL && KANAL.etkin)) return;
  const F = {}, K = window.KANAL; window.KANAL_GEZI = F;
  const el = (id) => document.getElementById(id), I = () => window.ISTANBUL;
  const yumus = (u) => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }, ara = (a, b, k) => a + (b - a) * k;

  /* ---------------- ROTA ----------------
     bak: kameranın döndüğü yer {s, n, y} ya da {x, z, y} (harita koordinatı) ya da 'gemi'; w: ne kadar döner. yaz/bit: yazı ilk noktadan ne kadar
     önce çıkar, son noktadan ne kadar sonra en geç silinir; don/donL dönüşün, birak/birakL bırakışın yeri ve boyu (birim). */
  const ZAMAN = { yaz: 16, bit: 14, don: 26, donL: 34, birak: 8, birakL: 24 };
  const ACILIS = { ad: 'Kanal İstanbul gezintisi', yil: 'Planlanan proje, henüz yapılmadı', yazi: 'Marmara\'dan Karadeniz\'e, hattı baştan başa geçiyoruz. Arazi, yollar ve evler bugünkü hâliyle.' };
  const DURAK = [
    { n: [[600, -30, 22, 13]] },
    { ad: 'Marmara ağzı', yil: 'Başlangıç: Küçükçekmece', yazi: 'Hat, gölü denizden ayıran kum setinden başlıyor. Plana göre gemiler Marmara\'ya buradan açılacak.', yaz: 0,
      n: [[591, -10, 13, 9.5], [583, 8, 7, 8.5], [571, 10, 5.6, 10]] },
    { ad: 'Küçükçekmece Gölü', yil: 'Lagün', yazi: 'Eskiden Marmara\'nın koyuydu; dalgaların yığdığı kum önünü kapattı. Planlanan yolu kırmızı ve yeşil şamandıralar gösteriyor.', yaz: 6,
      n: [[556, 8, 13, 14], [538, -6, 21, 16]] },
    { ad: 'Tek yönlü geçiş', yil: 'Planlanan trafik', yazi: 'Gemiler 12 saat kuzeye, 12 saat güneye geçecek; römorkörler hazır bekleyecek.', bak: 'gemi', w: 0.7, don: 30, donL: 40,
      n: [[516, 8, 13, 14], [500, 11, 9, 12]] },
    { ad: 'Otoyol ve demiryolu', yil: 'Köprüler temsilî', yazi: 'Avrupa Otoyolu ve Edirne yönüne giden tren hattı bugün buradan geçiyor. Kanal yapılırsa ikisinin de onu aşması gerekir.', yaz: 40,
      n: [[481, 9, 7.4, 12], [470, 10, 5.8, 10.5], [461, 10, 6.4, 12]] },
    { n: [[446, 6, 18, 18]] },
    { ad: 'Sazlıdere Köprüsü', yil: 'Gerçek köprü, yapımı sürüyor', yazi: 'Kuleleri 196 metre, ana açıklığı 440 metre. Bugün altında barajın suyu var; kanal yapılırsa gemiler altından geçecek.', uzun: true,
      yaz: -8, bit: 0, don: 90, donL: 60, birak: 40, birakL: 36, bak: { s: 401, n: 0, y: 14 }, w: 0.75, n: [[424, 4, 18, 13], [409, 9, 9.5, 9], [401, 10, 7.4, 8.5]] },
    { ad: 'Sazlıdere Barajı', yil: '1996', yazi: 'İstanbul\'un içme suyu barajlarından. Vadide bugün gölün suyu duruyor; planlanan hat aynı vadiyi izliyor.', yaz: 0, don: 20, donL: 40, birak: 24,
      bak: { x: -2110, z: -1150, y: 3 }, w: 1, n: [[394, 2, 15, 9.5], [385, -6, 21, 9], [372, -12, 28, 15]] },
    { ad: 'Hattın en uzun bölümü', yil: 'Arnavutköy', yazi: 'Hattın yaklaşık 27 kilometresi bu ilçede. Bugün burası çoğunlukla tarla, orman ve köy.', yaz: 0,
      n: [[336, -6, 35, 36], [296, 4, 40, 43]] },
    { n: [[252, 8, 42, 44], [218, 4, 32, 32]] },
    { ad: 'Kuzey Marmara Otoyolu geçişi', yil: 'Köprü temsilî', yazi: 'Otoyol bugün burada karadan geçiyor. Kanal yapılırsa bir köprünün onu iki yaka arasında taşıması gerekir.', yaz: 60,
      n: [[196, -6, 14, 14], [180, -10, 7.6, 11], [172, -10, 7.4, 11]] },
    { ad: 'Derin yarma', yil: 'Hattın en yüksek yeri', yazi: 'Makette su ile sırt arası yaklaşık 135 metre: 45 katlı bir bina kadar. Basamaklara palye denir, toprağın kaymasını önler.', yaz: 0,
      bak: { s: 146, n: 52, y: 13 }, w: 0.5, birak: 0, n: [[163, -9, 8, 9.5], [152, -8, 9, 9.5]] },
    { n: [[141, -8, 11, 14]] },
    { ad: 'İstanbul Havalimanı', yil: '29 Ekim 2018', yazi: 'Terminali hattın 6–7 kilometre doğusunda. Bu makette pistlerine İHA\'larla inebilirsin.', yaz: -40, don: 10, donL: 60,
      bak: { x: -2060, z: -2760, y: 12 }, w: 0.9, n: [[126, 14, 38, 20], [110, 24, 50, 18], [97, 16, 44, 24]] },
    { n: [[78, 8, 20, 22]] },
    { ad: 'Karadeniz ağzı', yil: 'Bitiş: Arnavutköy', yazi: 'Hat, Terkos Gölü\'nün doğusunda Karadeniz\'e varıyor.', yaz: 10, son: true, don: -250, donL: 100,
      bak: { s: 58, n: 0, y: 8 }, w: 0.97, n: [[62, 9, 10, 13], [48, 7, 13, 12.5], [34, -4, 19, 11], [22, -12, 21, 6], [18.5, -13, 21, 2]] },
  ];
  const BITIS = { ad: 'Baştan başa geçtik', yil: 'Küçükçekmece\'den Arnavutköy\'e', yazi: 'Marmara\'dan Karadeniz\'e planlanan hat burada bitiyor.' };
  F.ROTA = { kanal: { ad: 'Baştan başa gezinti', alt: 'Marmara\'dan Karadeniz\'e', duraklar: DURAK.filter((d) => d.ad).map((d) => d.ad) } };
  F.baslik = 'Kanal İstanbul gezintisi'; F.bitis = 'Gezinti bitti: dron Sazlıdere iskelesine döndü. Şimdi sıra sende!';
  F.tanit = 'Rehber dron Hezarfen planlanan hattı baştan başa uçar, sen izlersin. Köşedeki harita, hattın İstanbul\'un neresinden geçtiğini gösterir.';

  // Müzik üç bölümde değişir: göl, Sazlıdere vadisi, kuzey (her biri 80 sn'den uzun; çok bölünürse gezinti dağınık geliyor). Parçalar istanbul-gezinti.js'te
  F.muzik = { 'k-vadi': 'k-sazli', 'k-yarma': 'k-kara' };

  let yol = null, son = 0, saat = 0, sonDt = 0, durakSimdi = null, yaziDurak = null, g = 0;
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
  const yer = (q) => { if (q.s === undefined) return { x: q.x + K.ox, z: q.z + K.oz }; return K.nokta(q.s, q.n); };

  F.yolKur = function () {
    const P = [], hiz = [], duraklar = [];
    for (const b of DURAK) { const i0 = P.length; for (const [s, n, y, v] of b.n) { const q = K.nokta(s, n); P.push(new THREE.Vector3(q.x, y, q.z)); hiz.push(v); } if (b.ad) duraklar.push({ b, i0, i1: P.length - 1 }); }
    const egri = new THREE.CatmullRomCurve3(P, false, 'centripetal', 0.5), BOL = 24; egri.arcLengthDivisions = (P.length - 1) * BOL;
    const uz = egri.getLengths(), L = uz[uz.length - 1], S = P.map((_, i) => uz[Math.min(uz.length - 1, i * BOL)]);
    for (const d of duraklar) { d.s0 = S[d.i0]; d.s1 = S[d.i1]; }
    yol = { egri, L, S, hiz, duraklar, s: 0, t: 0, rota: 'kanal', bas: { x: 0, z: 0, y: 0.05 } }; g = 0;
    let t = 0; for (let s = 0; s < L; s += 2) t += 2 / F.hizAt(s + 1); yol.sure = t + SON; return yol;
  };
  F.hizAt = function (s) { const S = yol.S; while (g < S.length - 2 && S[g + 1] < s) g++; while (g > 0 && S[g] > s) g--; return ara(yol.hiz[g], yol.hiz[g + 1], yumus((s - S[g]) / ((S[g + 1] - S[g]) || 1))); };
  const zaman = (d, ad) => (d.b[ad] == null ? ZAMAN[ad] : d.b[ad]);
  const bakis = (d) => Math.min(yumus((yol.s - d.s0 + zaman(d, 'don')) / zaman(d, 'donL')), d.b.son ? 1 : 1 - yumus((yol.s - d.s1 + zaman(d, 'birak')) / zaman(d, 'birakL')));

  /* ---------------- HER KARE ---------------- */
  const SON = 9;   // Karadeniz'de son bakış (sn)
  F.adim = function (rehber, carpan, duraklat) {   // true dönerse gezinti bitti
    const simdi = performance.now(), dt = Math.min(0.25, Math.max(0, (simdi - (saat || simdi)) / 1000)); saat = simdi; sonDt = dt;
    if (!duraklat) { yol.t += dt; if (yol.s < yol.L) yol.s = Math.min(yol.L, yol.s + F.hizAt(yol.s) * carpan * dt); else son += dt * Math.min(2, carpan); }
    const u = Math.min(1, yol.s / yol.L); yol.egri.getPointAt(u, _p); yol.egri.getTangentAt(Math.min(0.9999, u), _t);
    if (son) _p.y += Math.sin(son * 0.6) * 0.5;
    uc.poz.copy(_p); if (uc._son) uc._son.copy(_p); if (uc.onceki) uc.onceki.copy(_p); uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0.5;   // simülatörün dronu görünmez taşınır
    durakSimdi = yaziDurak = null; let enW = 0;
    for (const d of yol.duraklar) { if (d.b.bak) { const w = bakis(d); if (w > enW) { enW = w; durakSimdi = d; } } if (yol.s > d.s0 - zaman(d, 'yaz') && yol.s < d.s1 + zaman(d, 'bit')) yaziDurak = d; }
    const yaw = Math.atan2(-_t.x, -_t.z); let dy = yaw - uc.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); uc.yaw += dy * Math.min(1, dt * 2.6); uc.pitch = -0.1; uc.roll = Math.max(-0.4, Math.min(0.4, -dy * 1.3));
    rehber.position.copy(_p); rehber.rotation.set(uc.pitch * 0.8, uc.yaw, uc.roll, 'YXZ');
    rehber.userData.pervaneler.forEach((p, i) => { p.rotation.y += dt * 40 * (i % 2 ? 1 : -1); }); rehber.userData.isik.visible = (simdi / 600 | 0) % 2 === 0;
    kareYaz(dt, duraklat); return son >= SON;
  };
  F.oran = () => Math.min(1, yol.s / yol.L);

  const kam = { yaw: 0, pitch: 0, vy: 0, vp: 0, yat: 0, ilk: true };
  let gemi = null;
  function gemiBul() {   // önümüzdeki en yakın büyük gemi; seçilen gemi durak bitene kadar değişmez
    if (gemi || !K.GEMI) return gemi; let en = 1e9; for (const q of K.GEMI.L) { if (q.tip === 'romorkor') continue; const dx = q.x - _p.x, dz = q.z - _p.z, on = dx * _t.x + dz * _t.z, d = Math.hypot(dx, dz); if (on > 20 && d < en) { en = d; gemi = q; } } return gemi;
  }
  // yatay ekranda dron yazı ile köşe haritasının arasında, ortanın biraz sağında durur; dik telefonda ortada
  F.kamera = function () {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const dt = Math.min(0.1, sonDt || 0.016), dik = innerHeight > innerWidth;
    const il = yol.egri.getPointAt(Math.min(1, (yol.s + 12) / yol.L), _v), ge = yol.egri.getPointAt(Math.max(0, Math.min(1, (yol.s + 12) / yol.L) - 12 / yol.L), _w);
    const dx = il.x - ge.x, dz = il.z - ge.z, dy = il.y - ge.y, yy = Math.atan2(-dx, -dz), yp = Math.atan2(dy * 0.45, 12) - 0.13; let hy = yy, hp = yp;
    const d = durakSimdi; if (!d || d.b.bak !== 'gemi') gemi = null;
    if (d) {
      const q = d.b.bak === 'gemi' ? gemiBul() : yer(d.b.bak);
      if (q) { const ux = q.x - _p.x, uz = q.z - _p.z, uy = (d.b.bak.y || 3) - (_p.y + 1.6), w = d.b.w * bakis(d); let f = Math.atan2(-ux, -uz) - yy; f = Math.atan2(Math.sin(f), Math.cos(f));
        if (Math.abs(f) < 1.9 || d.b.son) { hy = yy + f * w + (dik ? 0.1 : -0.08) * w; hp = ara(yp, Math.atan2(uy, Math.hypot(ux, uz) || 1), Math.min(1, w)); } }
    }
    const yay = (ad, v, hedef, sert) => { let f = hedef - kam[ad]; if (ad === 'yaw') f = Math.atan2(Math.sin(f), Math.cos(f)); kam[v] = Math.max(-0.6, Math.min(0.6, kam[v] + (sert * sert * f - 2 * sert * kam[v]) * dt)); kam[ad] += kam[v] * dt; };
    if (kam.ilk) { kam.yaw = hy; kam.pitch = hp; kam.vy = kam.vp = kam.yat = 0; kam.ilk = false; } else for (let k = 0; k < 2; k++) { yay('yaw', 'vy', hy, 1.55); yay('pitch', 'vp', hp, 1.4); }
    kam.yat += (Math.max(-0.07, Math.min(0.07, kam.vy * 0.12)) - kam.yat) * Math.min(1, dt * 1.5);
    const UZ = dik ? 8.4 : 7.2, YAN = dik ? 0.3 : innerHeight < 480 ? -1.85 : -1.3, cp = Math.cos(kam.pitch), fx = -Math.sin(kam.yaw) * cp, fy = Math.sin(kam.pitch), fz = -Math.cos(kam.yaw) * cp;
    kamera.position.set(_p.x - fx * UZ + Math.cos(kam.yaw) * YAN, _p.y - fy * UZ + 1.75, _p.z - fz * UZ - Math.sin(kam.yaw) * YAN);
    kamera.position.y = Math.max(kamera.position.y, I().zemin(kamera.position.x, kamera.position.z).y + 1.6);
    _v.set(kamera.position.x + fx * 10, kamera.position.y + fy * 10, kamera.position.z + fz * 10); kamera.up.set(0, 1, 0); kamera.lookAt(_v); kamera.rotateZ(kam.yat);
    kamera.fov = dik ? 72 : 55; kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  F.basla = function () { son = 0; saat = 0; kam.ilk = true; gemi = null; durakYazi = null; yaziT = 0; gizleT = 0; if (K.gorTazele) K.gorTazele(); el('kgYer').classList.remove('gor'); el('kgMini').hidden = false; document.body.classList.add('kanal-gezi'); goster(); etiketler(); F.yaw0(); uyanik(); };
  F.yaw0 = () => { yol.egri.getTangentAt(0, _t); uc.yaw = Math.atan2(-_t.x, -_t.z); };
  F.bitti = function () { document.body.classList.remove('kanal-gezi', 'kg-sessiz'); el('kgMini').hidden = true; el('kgYer').classList.remove('gor'); if (kilit) kilit.release().catch(() => { }); };
  // yer adlarının havadaki etiketleri gezintide gizli kalır: adlar altta yazıyor
  let etiket = []; function etiketler() { etiket = []; sahne.traverse((o) => { if (o.isSprite && o.userData && o.userData.oran !== undefined) etiket.push(o); }); }
  F.her = () => { for (const e of etiket) e.visible = false; };

  /* ---------------- YAZI ---------------- */
  let durakYazi = null, yaziT = 0, gizleT = 0, kilit = null;
  function yaz(d) { const y = el('kgYer'); if (!d) { y.classList.remove('gor'); return; } y.children[0].textContent = d.yil; y.children[1].textContent = d.ad; y.children[2].textContent = d.yazi; y.classList.add('gor'); }
  function kareYaz(dt, duraklat) {
    const d = yol.t < 7 ? ACILIS : son ? BITIS : yaziDurak ? yaziDurak.b : null;
    if (d !== durakYazi) { yaziT = d && el('kgYer').classList.contains('gor') ? -0.6 : 0; durakYazi = d; yaz(yaziT < 0 ? null : d); }   // art arda gelen iki durakta önce eski yazı solar
    else if (d && !duraklat) { const once = yaziT; yaziT += dt; if (once < 0 && yaziT >= 0) yaz(d); if (yaziT > (d.uzun ? 11.5 : 9)) yaz(null); }
    if (!duraklat) { gizleT += dt; if (gizleT > 3.6) document.body.classList.add('kg-sessiz'); }   // düğmeler kendiliğinden çekilir, dokununca ya da fare oynayınca gelir
    mini();
  }
  function goster() { gizleT = 0; document.body.classList.remove('kg-sessiz'); }

  /* ---------------- KÖŞE HARİTASI ---------------- */
  const HAR = {"w":245,"h":204,"kara":"M206.6 137.9l-0.7 5.1 -0.6 0.6 0 5.8 -14.3 10 -1.1 1.6 0.5 1.2 -0.4 5.5 2.1 2.1 -0.9 -0.1 0.4 0.8 1.4 0.2 1.2 1.6 -0.3 0.6 1 -0.3 0.9 0.7 -3.1 0.9 1.9 5.6 0.6 0.8 5.3 0.2 -0.6 0.1 0 0.3 0.9 -0.4 -0.2 1.3 -0.7 0.3 -0.2 -1.3 -0.3 0.3 0.2 1.2 0.8 0.1 0.2 1.1 -1.5 -1.3 -0.5 3.2 2.6 -0.5 0.6 1 1 -1.3 1.3 -0.3 1.5 0.8 1.1 1.7 0.6 -0.2 -0.2 0.4 1.6 0.5 1 -0.4 1.5 0.7 0.2 1.2 2.2 0.9 1.3 1.4 1.2 0.2 -0.2 -0.6 1.2 -0.1 0.5 1.3 0.2 -0.1 0.7 0.7 0.9 0.2 -1.3 -0.7 1.5 -0.2 2.6 3.6 -0.3 1.3 0 0.7 0.4 -1.9 3.4 5.3 -0.2 0.7 0.6 -0.8 -0.3 1.2 1.9 2.9 1 -0.6 -0.9 0.7 0.8 1.3 1.6 0.1 2.3 3.4 18.3 0 0 -137.6 -6.1 -1.5 -1.5 0.2 -4 2.7 -0.7 -0.1 0 0.6 -5.5 3.7 -1.6 0.2 -1.6 1.5 0.6 0 -3.1 2.2 -1.8 7.6 -1.3 -0.4 -0.4 0.8 -6.8 1.5 -0.2 3.8 -4 1.7 -0.8 2.3 1.9 2.9 -2.3 5.1 2.9 1.6 -0.5 0.3 0.7 0.9 1.7 0 2.1 1.1 1.7 7.1 -3 1.5 -7.2 5.4 -0.7 2.2 0.7 1.2 0 6.2zM-6 153.4l28.6 17.8 0.3 0.6 0.6 0.5 -0.7 -1.3 1.6 1 -0.3 0.2 10.2 5.6 0.7 -0.8 0.1 -2.1 2.7 -7.5 6.7 -4.6 0.6 0.8 8.5 3.5 -0.8 2.3 -0.9 13.2 0.4 4.3 1.4 0.9 0.4 -0.1 0.2 -0.4 -0.5 0.3 -1.4 -0.8 0.3 -0.5 1.1 0.6 -1.1 -0.6 0.3 -0.5 1.3 1.1 1.5 -0.6 4.8 2.1 10.5 -0.9 1 0.2 0.4 0.6 0.4 0.1 -1.1 -1.2 1.4 -0.1 1.8 1.1 -2 -0.3 2.1 0.4 0.9 0.6 0.1 0.7 1.6 0.4 -0.9 -2.7 1.2 0.8 1.3 0 0.4 -1.8 0.2 1.2 0.1 -2.3 0.4 2 0.1 -1.4 0.6 1.6 0.1 -0.7 0.8 1 4.3 -4.9 5.5 0.5 0.3 0.8 1.1 0.5 -1 -1.1 1.5 0.4 0.1 0.7 1.8 0.1 -0.2 -0.7 0.6 -0.3 5 0.4 6.2 -4.5 2.3 -0.5 0.3 -1.3 0.3 2 2.1 1.3 -0.7 -1 0 -0.8 -0.6 0.1 -0.5 -0.4 2 -0.2 -1 -2.3 1 1.6 0.1 0.9 -0.9 0.5 1 1.9 11.7 9.1 4.3 0.6 2.2 0 1.9 -0.7 0.1 -0.7 0.9 0.3 2.5 -4.3 -0.4 -0.7 1.2 -1.4 0.9 0.9 -0.7 -1.1 0.8 0.9 0.1 -0.1 -0.8 -0.8 0.8 -1.1 4.6 0.3 0.2 2.7 3.1 0.1 -3.1 -0.9 3 0.3 1.5 -1.7 -1.5 1.6 -0.7 -0.5 1.1 -1.1 0.4 0.5 0.1 -0.8 6.8 -2.8 1.6 0.1 2.4 -1.8 4.9 -2.1 1.1 -1.4 0.6 0.2 0.1 -0.8 -0.2 0.7 -0.5 -0.2 3.1 -4.3 1 1.5 2 0.7 5 -0.8 -1.4 -0.3 4.3 -1.4 2.9 0.4 2.7 -2.6 0.6 -2.5 -0.5 -2.2 -6.9 -1 -6.4 -7.5 -0.7 -1.9 -2.1 -1.3 -1.2 -2.8 3.9 -3.2 -1 -3.3 1.6 3.4 -3.1 2.5 0.4 2 4.3 4.9 -0.3 0.4 1.4 0.6 4.5 5 2.2 0.6 4 -3.1 0.5 -1.1 14.4 -8.5 4.5 -8.1 -0.6 -4.4 3.2 -1.3 0.9 -1 -0.5 -8.4 1.4 -3.3 -0.6 -1.9 -1.1 -0.1 0.9 -0.5 1.6 0.8 0.9 -1.6 1.8 -1.3 0.7 -1.7 -0.6 -1.7 -1.5 -0.8 -1.6 -2.9 -2 -1.5 1 -0.3 -1.6 -2.9 -2.9 -1.5 -2.7 -3.2 5.4 -3.6 1.5 -0.4 0.2 -0.7 5 -3.4 6.3 -11.2 5 -2.2 1.7 -3.9 -1.7 -3.1 1.2 -0.9 -0.4 -0.4 1.9 -3.3 0.3 1.1 0.3 -2.2 -1.5 -1.9 -11.2 -7 -2.1 2.7 0.1 -1.7 -1.6 -0.3 0 -0.5 -0.8 1.2 -1 -0.5 -0.6 -1.5 -1.4 0.3 -2.2 -1.1 -2.3 1.5 -0.3 -1.2 -1.3 -0.1 0.2 2.1 -4.8 3 -13 -2.6 -2.3 -0.9 -1.5 0.2 -3.1 -1.5 -0.7 -1.1 -1.9 -0.6 -0.7 -1 -2.5 -0.1 -8.7 -4.1 -24.6 -5.9 -1.1 -1 -3 0 -4.8 -2.7 -1.7 -2.1 -3.5 -2.2 -3.4 0.1 -1.7 -0.7 -0.7 -0.7 0.5 -2.6 -0.6 -1.2 0 3.2 -2.6 -0.7 1.4 -1.8 -3.9 -2.4 -1.8 -2.2 -2.2 -0.4 -3.2 -1.8 -8.5 0.6 -14.6 -9.7 -1.1 0.2 0 0.6 -2.4 1.7 -5 -2.2 -12.8 -4 -14.4 -7.9 -4.5 -3.6 -8.3 -3.2 -7.4 -3.8 -31.6 0zM206.1 210.1l-1.3 -1.2 -2.5 0.3 -1.4 0.9z","ilce":["M102.1 143.4l0.3 1.3 -1.1 1 -0.5 1.9 -0.3 3.6 1.8 8.5 3.9 18.7 0 1.4 1.9 -0.1 1.6 -0.6 0.4 0.8 1.5 0.7 0.1 -1.2 0.7 1.6 0 -3 -0.6 -1.1 1.2 0.3 0.4 0.7 3.4 -1 1.4 -1.2 0.7 0.5 1.3 -0.4 -0.4 -3.7 1.9 -1.4 1.9 0.2 1 0.5 1.2 1.7 0.3 -0.1 -0.9 -1.8 -1.3 -3.6 -0.4 -3.3 -0.8 -0.5 0.2 -1.9 0.7 -2 -0.1 -1.4 0.9 0.4 -0.1 -3.8 -0.8 -3.6 -0.1 -2.2 1.2 -5.6 -2.2 -0.1 -2.7 -0.9 -2.2 -0.2 -4.3 0.8 -3.6 -0.1 -3 0.6 -1.9 0z","M84.3 145.3l-3.1 1.2 0.4 0.8 2.1 2.6 0.3 1.9 2.2 0.8 -2.2 2.2 0.2 2 1.8 0.2 0.2 1 1.6 0.2 -0.1 3 -0.4 2.9 -1.2 1.3 1.7 1.4 -0.7 1.5 -0.3 2.5 -2 0.3 -1.7 -1.2 -1.2 0.5 0 1 1.2 4 2.2 1.7 1.9 3.1 -0.5 1.3 0.3 1.1 4.8 0.7 1.9 0.6 0.1 0.7 1.8 0.1 -0.2 -0.7 0.9 -0.4 1.9 -0.1 2.8 0.6 1.5 -2.2 1.2 -0.6 1 -1.4 1.5 -0.1 0 -1.4 -3.9 -18.7 -1.8 -8.5 0.3 -3.6 0.5 -1.9 1.1 -1 -0.3 -1.3 -0.6 -0.7 -2.3 0.6 -1.3 -0.8 0.3 -0.5 -1.3 -0.8 -0.8 -1.8 -1.2 -1.1 -3.1 -4 -1.1 -0.7 -1.5 -1.6 0.1 -1.2 -2.9 -4.8 -2.1 -1.8 0.4 2.2 0 1.9 -0.5 1.6 0.9 4.6 1.1 2.3 0.5 0.3 0.5 2 0.1 2.6 -0.4 0.6 0.6 2 -0.2 0.4z","M124.6 143.7l0.7 -1.7 0.1 -2.1 1.9 -0.4 3.1 0.5 1.4 0.7 1.4 -1.9 0.9 -2.6 1.1 -2.5 1.2 -5 0.7 -1.2 0.5 -1.7 -0.2 -2.6 -0.7 -1.6 -0.7 -0.5 0 -2.3 -0.5 -1.2 -3 -2.7 -2.7 -2.2 -1.1 -1.8 -1.2 -0.5 -1.7 0 -1.2 0.1 -1.4 -0.6 -5.9 -5 -2.8 -0.3 -3.2 4.2 -2.8 1.4 -1.6 1.9 -1.4 0.6 -1.5 -0.2 -1.1 -1.1 -2.2 0.6 -0.8 -0.5 0 -1 -0.9 0.1 -0.5 2.2 -0.1 2.5 -2.1 4.9 -1.8 1.1 -1.7 0 -9.2 -6 -1.9 0.7 -0.6 0.6 -2.7 4 0 0.7 1.4 0.7 -3.3 1.5 -1.6 1.3 -2 2.3 -0.4 -0.6 -1.2 0.2 -1.5 -0.8 -0.8 0 -0.9 -0.9 -1.2 2.4 1.6 1.3 0.5 1.5 1.9 2.4 0.5 2.8 0.7 1.6 3.8 3.3 2.1 1.9 3.4 1 1.1 0.5 1.8 1.6 3 -0.6 0.2 -0.4 -0.6 -2 0.4 -0.6 -0.1 -2.6 -0.5 -2 -0.5 -0.3 -1.1 -2.3 -0.9 -4.6 0.5 -1.6 0 -1.9 -0.4 -2.2 2.1 1.8 2.9 4.8 -0.1 1.2 1.5 1.6 1.1 0.7 3.1 4 1.2 1.1 0.8 1.8 1.3 0.8 -0.3 0.5 1.3 0.8 2.3 -0.6 0.6 0.7 2.6 0.4 1.9 0 3 -0.6 3.6 0.1 4.3 -0.8 2.2 0.2 2.7 0.9z","M125.8 110.4l-1.2 0.1 -1.4 -0.6 -5.9 -5 -2.8 -0.3 -3.2 4.2 -2.8 1.4 -1.6 1.9 -1.4 0.6 -1.5 -0.2 -1.1 -1.1 -2.2 0.6 -0.8 -0.5 0 -1 -0.9 0.1 -0.5 2.2 -0.1 2.5 -2.1 4.9 -1.8 1.1 -1.7 0 -9.2 -6 -1.9 0.7 -0.6 0.6 -2.7 4 0 0.7 1.4 0.7 -3.3 1.5 -1.6 1.3 -2 2.3 -0.4 -0.6 -1.2 0.2 -1.5 -0.8 -0.8 0 -0.9 -0.9 -1.2 2.4 -0.1 0.9 -1.1 0.5 -0.6 2.8 -2.1 -4.1 -0.9 -0.8 -1.7 -4.1 -1.5 -2.3 -1 -2.4 -0.6 0.4 -1.2 2.1 0.2 1.1 -1.4 -0.6 -0.4 -1.5 0.3 -1.3 -2.1 -0.6 -0.9 -1 0.2 -0.8 -0.6 -1.9 -0.5 -0.4 -0.7 1.5 -0.7 -0.9 -2.1 0 -1.2 0.8 -0.3 1.1 -2.2 2.7 -0.6 0 -0.8 1.4 -1.2 -0.4 0 -1 1.3 -1.9 1 -0.8 1.7 -2 -0.5 -0.6 -0.8 -3.2 -1 -1.4 1.6 -2.3 2.5 -2.9 0.7 -1.3 1.5 -4 1.6 -0.8 0.9 -2.9 0.1 -4.5 0.3 -1.2 0 -2.3 -1.3 -3 -0.9 -1.5 -0.9 -2.1 0 -2.3 -1 -1.5 -0.3 -1.8 0.3 -2.2 -0.6 -3.4 -0.6 0.4 -0.7 -1.5 -1.1 -0.8 1.1 -1.2 -0.1 -1.4 -0.5 -0.7 0 -1.7 0.4 -1 -0.7 -0.4 -0.1 -1.8 0.4 -0.6 -0.5 -0.7 0.4 -0.8 -0.9 -0.8 -4.2 -1 -1.4 0 -1 0.7 -1.2 -0.1 -1.2 -2.1 -0.3 -3 -0.5 -2 2.9 -0.8 0.3 -2.4 -0.3 -1.5 0.4 -1.3 0.9 -1.1 0.4 -1.8 -0.3 -2.4 0.7 -1.8 -0.3 -1.5 5.3 -19.7 -2.6 -5.5 -10.4 -2.2 -4.9 -5.4 -8.1 -2 -1.4 -1.1 -0.7 -1.9 0.3 -1.8 8.8 0 3 1.3 2.1 1.4 2.3 1.1 5.5 1.7 2.8 1.5 4.4 3.5 2.6 1.5 8 4.3 4.3 2.4 3.4 1.6 3.3 1.3 5.7 0.9 3.8 1.9 2.6 0.2 0.7 -0.6 0.3 -1.6 1.6 0.1 0.8 1.6 -0.8 -0.4 -0.2 0.8 3.8 2.5 4.2 2 2.5 1.4 3.8 1.5 1.4 0.4 1.1 -0.6 2.5 0.5 2.9 -0.8 1.5 0.2 1.9 1.4 2.6 0.5 1.1 0.9 1.4 2 2.1 1.5 -0.5 0.8 0.2 1.2 1.7 0.8 1.2 0 -0.7 0.7 -0.9 3.2 0.1 1.2 -0.7 2.6 0.2 0.8 -0.6 1.4 -0.2 2.2 -1.2 1.6 0 1.4 -0.4 1.2 -2.1 -0.1 1 4 0.6 1.3 1.4 0.3 0.6 0.6 1.1 2.4 1.2 1.5 -0.3 2 0.5 1.1 0.2 1.7 1.9 1.6 1.1 2.6 -0.6 0.7 0.1 1.2 1.2 0.6 1.9 0.1 1.7 1.3 0 1.1 1.3 1.3 0.5 1.1 0.8 0.2 0.8 1.3 -0.5 1.9 -1.1 0.9 1 1.9 -0.3 1.1 0.4 0.9 -0.5 2.4 0.6 1.5 0.6 0.4 -0.6 1.6 0 1.7 -1.8 -0.2 0 4 -0.1 1.4 0.7 1.5 -0.5 2.5 0.6 0.7 0.3 4.4 -0.7 0.8z"],"gol":"M53.2 21.1l-0.1 -3 -2.2 -0.8 -0.2 -2.1 1.1 -0.4 -0.8 -0.9 -3.1 -0.1 -0.9 -2.2 -2.3 -1.6 -0.7 -2.7 -1.1 -0.6 1.6 -1.8 -2.1 0.9 -2.1 0 -0.7 -0.7 0.3 -1.1 -1 -0.1 0.4 -0.7 -1 0.2 0 -0.5 -1.1 0.7 -0.1 1.4 -1.9 -1.4 -2.2 0.9 -2 -0.8 0.1 -2.3 -3.6 -3.1 -2.3 -1 -0.8 0.6 -0.7 -0.8 -3.1 0.6 -4.2 -1.6 -0.5 0.8 1.4 1.3 0.4 1 -0.7 1.9 0.7 0.6 2.2 -1.4 4.1 0.9 3.3 2.9 -0.6 1.4 1.2 1.5 2.8 0.8 0.7 1.1 5.1 -0.4 1.7 0.4 3.1 3.2 -2.2 0.4 -1.3 2.5 -1 0.6 0.9 0.7 1.6 4.2 -2.5 2.7 -4.8 -0.5 -0.4 2.5 -1.7 2 -0.4 2.8 0.4 0.7 0.9 0 1 -1.8 1.4 -0.6 0.4 -1.8 3.3 0.6 1.3 3.2 0.4 3.7 0.9 0.2 0.5 -1.7 0.8 -0.5 3.1 2 0.3 2.1 -0.7 2.6 0.6 1.5 2.1 -3 0.9 0.5 2.8 -1 -3 -2.7 0.1 -2.6 -1.6 0.3 -1.6 -2.6 -1.1 0 1.3 -3 2.6 -1.7 2.8 0.2 1.3 1.3 1.3 -1 1.4 -0.1 1.5 1.1 4.1 -1.8 0.1 1.2 1.7 0.9 -1.8 2 1.1 0.7 0 1.2 1.5 0.5 1.5 2.4 2.3 1.2 5.3 1.2 0.7 1.4 2 -0.3 -0.3 -1.2 0.5 -0.6 1.7 0 -0.3 -1.3 -1.7 -0.5 -1.5 -1.5 0 -0.8 1.2 -0.4 1.2 1 2 0.3 0.5 -0.8 -2.6 -0.9 -1.3 -1.3 -2.6 2.6 -2.8 1.5 -1.4 -0.2 -1.9 -1.9 0.5 0.5 -3 -6.8 -1.6 -1.1 -0.3 -1.4 -0.5 0.6 -2 -0.4 -1.3 0.4 -0.9 -1.9 -0.4 0.6zM73.6 99.7l1.1 0.1 -1 -4.6 -0.6 1.8zM94.4 123.7l0.9 -1.9 2.6 -1.3 -0.4 -2.5 1.4 -2.3 -1.3 0.5 -1.3 2.5 -1 -0.2 0.2 1.2 -0.9 0.6 -2.1 -1.3 -0.8 0.5 -1.9 -1.7 -0.9 0.2 -4 -4.1 -0.8 -0.1 -0.9 -1.1 0.5 -1.4 -1.2 0.9 -1.4 -3.7 0.3 -2 -1.2 1.1 -1.4 -1 -3.3 -4.5 -0.3 -1.7 -2.4 -0.6 2.1 3.2 0.8 2.2 -0.3 0.8 0.8 -0.1 0.7 1.5 2.1 1.4 2.4 3.3 -0.2 2.2 0.7 0.3 0 0.9 3.5 3.1 2 0.4 5.2 5zM143.3 101.1l-2 -1.2 0 0.6 1.7 0.9 -0.4 1.1 0.2 1.1 1.9 -0.3 1.2 1.2 -1 2.5 0.5 -0.7 0.1 1.4 1.3 0.3 1.2 -1.8 2.2 3.5 -0.4 0.4 0.9 0.2 -0.7 1.4 1.1 -1.2 1.7 0.7 1.8 3.3 1.6 1.2 -0.6 0.9 -2.9 0 2.1 1 1.5 -1 1.4 3.9 2.6 -0.1 0.9 2.2 -1.1 0.1 0.6 0.7 -0.8 1.3 0.9 0.6 -0.4 0.8 1.2 0.2 0.2 -2.1 1.2 0.5 -0.2 -0.9 -0.8 -0.4 0.3 -1.9 1 0 -1 -1.2 3.3 -2.8 -2.1 0.5 -0.3 0.7 -0.6 -0.3 -0.9 1.7 0 -1.1 -1.4 -0.6 0 -0.8 -1.2 1.5 -0.4 -1.5 -1 -0.3 -0.3 -2.1 1.7 -0.9 0.1 -0.3 -0.6 -0.3 -1.5 1.1 -1.7 -0.7 -1 -2.8 -1.9 -1 0.1 -0.7 1 -0.2 0.9 -0.8 -1.3 0.7 -0.7 -0.3 -0.4 1.3 -1.5 -1.2 -0.3 -1.6 1 -0.3 -0.1 -0.9 0.9 -0.9 -1.3 0 -0.1 -2.8 -0.2 3.7 -2.1 -1.5 -2.3 2.8 -0.5 -0.5 0.9 -1.8 -0.4 -1.6 -1.2 -0.8 -1.9 0.4zM39 125l-2.4 3.4 -2.5 -1.2 -4.4 0.3 -0.1 3.4 -1.5 -1 -1.1 1.8 0.2 1.8 1.5 3.3 3.1 2.3 2.2 0.8 1.3 2.8 -1.9 0.7 0.5 1.8 2.7 2.1 1.2 1.8 3.1 1.1 -0.3 4.5 -1.8 1.9 2.4 3 0.3 -0.6 -0.7 -0.4 0 -0.1 5.1 1 1.8 -0.8 0.6 -1.3 0.6 -4 0.9 -1.5 -0.6 -0.2 0.6 0 -0.2 -1.4 -3.9 -3.5 0.1 -1.2 -1.1 -1 -1 -3.3 -1.5 -1.7 -0.8 -1.8 -1.2 -0.5 -2.5 -3.3 2.8 -6.6 -0.2 -2.1zM109.1 176.6l1.5 -0.4 0.1 -0.7 -1.5 -0.9 -0.3 -1.4 -1.2 -1.2 3.8 -3.5 -0.3 -1.9 -1 -0.6 -4.9 -0.5 0.1 -2 -1.3 -5.5 1.1 -4.7 -1 -1.7 -1.6 -1.1 0.2 -3.5 -2.7 1.5 -0.7 -1.2 -3 2.6 -0.1 0.8 2.5 3.4 2 8.1 0 2.4 -3.3 -0.2 -1.8 -2 -0.3 1.4 -1.4 0.4 -0.4 2 2.5 2.3 0.3 1.6 1.4 1.3 2.4 6.5 2.5 0.8 3.2 -0.2 2.8 -1z","hat":"M108.9 185.4L102.5 161.3L101.8 155.3L101.6 144.3L100.5 139.5L95.3 127.6L93.4 124.1L90.2 120.2L81.6 111.9L77.5 106.2L71.1 92.7L68.7 85.1L68.7 80.1L70.9 67.3L73.7 56.7L77.7 47.5L86.4 32.9L90.9 21.8L91.4 18.9L91 16.9L88.4 11.5L87.9 9.6"};
  const ILCE = [['Küçükçekmece', '6,1'], ['Avcılar', '3,2'], ['Başakşehir', '6,1'], ['Arnavutköy', '27,4']];   // hattın o ilçedeki boyu (km, resmî)
  const ILCE_SATIR = [[584, 0], [535, 1], [514, 0], [471, 1], [463, 2], [376, 3], [45, -1]];   // hattın ilçe ilçe sırası (satır): eksen ile ilçe sınırlarının kesişiminden
  const HX = 335.291, HZ = 444, B0 = 28.44, B1 = 41.385;
  const px = (x, z) => { const q = K.LL(x - K.ox, z - K.oz); return [(q[1] - B0) * HX, (B1 - q[0]) * HZ]; };
  F.ilce = (s) => { if (s > 584 || s < 45) return -1; let i = 0; for (const [a, d] of ILCE_SATIR) if (s <= a) i = d; return i; };
  let miniIlce = null, miniT = 0;
  function mini() {
    const [x, y] = px(_p.x, _p.z), n = el('kgNokta'); if (!n) return; n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    el('kgGec').style.strokeDashoffset = String(1 - F.oran()); if (++miniT % 8) return;
    const i = F.ilce(K.izdus(_p.x, _p.z).s); if (i === miniIlce) return; miniIlce = i;
    document.querySelectorAll('#kgMini .ilce').forEach((q, k) => q.classList.toggle('sec', k === i));
    document.querySelectorAll('#kgMini .ad').forEach((q, k) => q.classList.toggle('sec', k === i));
    el('kgNerde').textContent = 'Şimdi ' + (i < 0 ? (F.oran() < 0.5 ? 'Marmara Denizi' : 'Karadeniz') : ILCE[i][0]); el('kgBoy').textContent = i < 0 ? 'Hattın denizdeki ucu' : `Hattın ${ILCE[i][1]} kilometresi bu ilçede`;
  }
  function miniKur() {
    const [mx, my] = HAR.hat.slice(1).split('L')[0].split(' ').map(Number), son_ = HAR.hat.split('L').pop().split(' ').map(Number), ad = (x, y, t, c = '') => `<text x="${x}" y="${y}" class="${c}">${t}</text>`;
    return `<b>Planlanan hat, İstanbul'un batısında</b><svg viewBox="0 0 ${HAR.w} ${HAR.h}" role="img" aria-label="Küçük İstanbul haritası: planlanan hat Küçükçekmece'de Marmara kıyısından başlar; Avcılar, Başakşehir ve Arnavutköy'den geçip Karadeniz'de biter.">
      <path d="${HAR.kara}" class="kara"/>${HAR.ilce.map((d) => `<path d="${d}" class="ilce"/>`).join('')}<path d="${HAR.gol}" class="gol"/>
      <path d="${HAR.hat}" class="hat"/><path d="${HAR.hat}" class="gec" id="kgGec" pathLength="1"/>
      <circle cx="${mx}" cy="${my}" r="3.4" class="uc"/><circle cx="${son_[0]}" cy="${son_[1]}" r="3.4" class="uc"/>
      ${ad(119, 160, 'Küçükçekmece', 'ad')}${ad(44, 178, 'Avcılar', 'ad')}${ad(116, 116, 'Başakşehir', 'ad')}${ad(34, 66, 'Arnavutköy', 'ad')}${ad(242, 74, 'Boğaz', 'su')}
      ${ad(son_[0] + 7, son_[1] + 4, 'Biter: Karadeniz', 'son')}${ad(mx + 7, my + 9, 'Başlar: Marmara', 'son')}<g id="kgNokta"><circle r="7" class="hale"/><circle r="3.6" class="ben"/></g></svg><span id="kgNerde"></span><small id="kgBoy"></small>`;
  }

  /* ---------------- ARAYÜZ ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#kgYer{position:absolute;left:max(24px,calc(env(safe-area-inset-left) + 14px));bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:11;max-width:min(560px,52vw);color:#fff;opacity:0;transform:translateY(8px);transition:opacity .55s,transform .55s;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.75),0 0 18px rgba(0,0,0,.55)}
#kgYer.gor{opacity:1;transform:none}
#kgYer i{display:block;font:italic 500 clamp(15px,1.8vw,19px)/1.3 "Fraunces",Georgia,serif;color:#ffd08a}
#kgYer h2{display:block;margin:0;font:600 clamp(25px,3.8vw,42px)/1.1 "Fraunces",Georgia,serif;letter-spacing:-.01em;color:#fff;text-wrap:balance}
#kgYer p{margin:7px 0 0;font-size:clamp(14.5px,1.5vw,17px);line-height:1.45;max-width:50ch;text-wrap:pretty}
body.kanal-gezi #hud::before{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(transparent,rgba(6,13,22,.5));pointer-events:none}
#kgMini{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:calc(30px + env(safe-area-inset-bottom,0px));z-index:11;width:250px;padding:8px 9px 7px;background:rgba(9,20,32,.8);border-radius:8px;color:#fff;pointer-events:none;font:500 12px/1.35 "Onest",system-ui,sans-serif}
#kgMini[hidden]{display:none}#kgMini b{display:block;font-weight:600;margin:0 0 5px}#kgMini svg{display:block;width:100%;height:auto;border-radius:4px;background:#1b4561}#kgNerde{display:block;margin-top:5px;color:#ffd08a;font-weight:600}#kgBoy{display:block;font-size:11.5px;opacity:.85}
#kgMini .kara{fill:#51635a}#kgMini .ilce{fill:#7d8f7f;stroke:#22343a;stroke-width:.8;transition:fill .5s}#kgMini .ilce.sec{fill:#b99a55}#kgMini .gol{fill:#1b4561}
#kgMini .hat{fill:none;stroke:#fff;stroke-width:2.2;stroke-dasharray:4 2.6}#kgMini .gec{fill:none;stroke:#ffb21f;stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1}
#kgMini .uc{fill:#fff;stroke:#10202c;stroke-width:1}#kgMini .hale{fill:rgba(255,178,31,.35)}#kgMini .ben{fill:#ffb21f;stroke:#10202c;stroke-width:1.2}
#kgMini text{font:600 10.5px/1 "Onest",system-ui,sans-serif;fill:#fff;paint-order:stroke;stroke:rgba(10,24,34,.85);stroke-width:2.6px;stroke-linejoin:round}#kgMini text.son{fill:#ffd08a}#kgMini text.su{fill:#cfe6f5;font-weight:500;text-anchor:end}
body.kanal-gezi .dugmeler,body.kanal-gezi #gezCubuk{transition:opacity .5s}body.kg-sessiz .dugmeler,body.kg-sessiz #gezCubuk{opacity:0;pointer-events:none}body.kg-sessiz .dugmeler *,body.kg-sessiz #gezCubuk *{pointer-events:none!important}
body.kanal-gezi #bildirim,body.kanal-gezi #gezBilgi,body.kanal-gezi #fenerP{display:none!important}
#gezBasla{width:100%;background:transparent;color:var(--agirlik,#ffb21f);cursor:pointer}#gezBasla small{font:500 14px/1 var(--f-govde,system-ui)}
body.kanal-gezi #gezRota{display:none}body.kanal-gezi:not(.kg-sessiz) #kgYer{bottom:calc(96px + env(safe-area-inset-bottom,0px))}
#kgSes{position:absolute;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 56px));transform:translateX(-50%);z-index:13;min-height:48px;padding:0 22px;border:0;border-radius:24px;background:#ffd08a;color:#1b1406;font:700 16px/1 "Onest",system-ui,sans-serif;pointer-events:auto;cursor:pointer}#kgSes[hidden]{display:none}
@media(max-height:480px){#kgYer{max-width:44vw;bottom:calc(70px + env(safe-area-inset-bottom,0px))}#kgYer h2{font-size:23px}#kgYer p{font-size:13.5px;line-height:1.38;margin-top:4px}#kgMini{width:170px;padding:6px 7px 5px;font-size:11.5px;bottom:calc(22px + env(safe-area-inset-bottom,0px))}#kgMini b,#kgMini #kgBoy,#kgMini text.ad:not(.sec){display:none}#kgMini text{font-size:16px}}
@media(max-width:620px) and (orientation:portrait){#kgYer{left:18px;max-width:calc(100% - 36px);bottom:calc(92px + env(safe-area-inset-bottom,0px))}#kgMini{width:164px;top:calc(84px + env(safe-area-inset-top,0px));bottom:auto;right:10px;padding:6px 7px 5px;font-size:11.5px}#kgMini b,#kgMini #kgBoy,#kgMini text.ad:not(.sec){display:none}#kgMini text{font-size:16px}}
@media(prefers-reduced-motion:reduce){#kgYer{transition:opacity .3s;transform:none}}`;
    document.head.append(st); const hud = el('hud') || document.body;
    const y = document.createElement('div'); y.id = 'kgYer'; y.setAttribute('aria-live', 'polite'); y.innerHTML = '<i></i><h2></h2><p></p>'; hud.append(y);
    const m = document.createElement('div'); m.id = 'kgMini'; m.hidden = true; m.innerHTML = miniKur(); hud.append(m);
    const s = document.createElement('button'); s.id = 'kgSes'; s.type = 'button'; s.hidden = true; s.textContent = 'Müziği aç'; hud.append(s);
    // menüden tek dokunuşla: uçuşu açar, gezinti hemen yola çıkar
    const b = el('basla'); if (b) { const q = document.createElement('button'); q.id = 'gezBasla'; q.type = 'button'; q.className = 'basla'; q.innerHTML = 'Baştan başa gezintiyi başlat <small>5 dakika</small>'; q.addEventListener('click', F.dogrudan); b.after(q); }
    for (const ad of ['pointerdown', 'pointermove', 'keydown']) addEventListener(ad, (e) => { if (!document.body.classList.contains('kanal-gezi')) return; const gizli = document.body.classList.contains('kg-sessiz'); goster(); if (gizli && ad === 'pointerdown' && e.pointerType === 'touch') e.preventDefault(); }, true);
    // ses izni: telefonda tarayıcı parmağın inişini değil kalkışını (pointerup, touchend, click) kullanıcı hareketi sayar
    for (const ad of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ad, () => { if (!document.body.classList.contains('kanal-gezi')) return; if (window.GEZINTI) GEZINTI.muzikDene(); if (typeof ses !== 'undefined' && ses && ses.c && ses.c.state === 'suspended') ses.c.resume(); }, true);
  }
  F.sesEngel = (g_) => { const b = el('kgSes'); if (b) b.hidden = !g_; };
  function uyanik() { if (!navigator.wakeLock) return; navigator.wakeLock.request('screen').then((k) => { kilit = k; k.addEventListener('release', () => { kilit = null; }); }).catch(() => { }); }
  F.dogrudan = function () { ayar.gorev = 'serbest'; baslat(); if (durum === 'ucus') GEZINTI.baslat('kanal'); };
  F.acilis = function (ortu) {   // index.html yukleKapat: ilk kare çizildi
    if (!/[?&]gezinti=kanal\b/.test(location.search)) { if (ortu) ortu.remove(); return; }
    if (!el('gezSec') || !el('kgYer')) { if (el('basla') && el('basla').disabled) { if (ortu) ortu.remove(); return; } setTimeout(() => F.acilis(ortu), 40); return; }   // düğmeler sayfa okunması bitince kurulur; ilk kare ondan önce çizilebiliyor
    try { F.dogrudan(); } catch (e) { console.warn('gezinti açılamadı', e); if (ortu) ortu.remove(); return; }
    let n = 0; const bekle = () => { if (++n < 4) { saat = 0; requestAnimationFrame(bekle); return; } if (ortu) ortu.remove(); }; requestAnimationFrame(bekle);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  F.DURAK = DURAK; F.HAR = HAR; F.px = px; F._yol = () => yol; F._durum = () => ({ son, s: yol && yol.s, durak: durakSimdi && durakSimdi.b.ad, yazi: durakYazi && durakYazi.ad });
})();
