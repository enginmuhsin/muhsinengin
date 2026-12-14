/* =====================================================================
   CAMİ CEMAATİ: vakitler, ezan, abdest, sünnet, kamet, farz, tesbihat, dua
   Öğretmen isteği (Aralık 2026): "Cami aktif olsun, vakit ezanları okunsun. Camiye giren çıkan
   insanlar olsun, namaz kılanlar dışardan bakınca da görünsün. İmam, cemaat, saf saf veya bireysel
   namaz kılma detaylarını gerçekçi yap. Çocuklara örnek olacak, onları kültürümüze, camiye ve
   cemaatimize özendirecek bir tasarım."

   İlkeler
   - Vakitler Kahramankazan için Diyanet usulüyle hesaplanır (imsak 18°, yatsı 17°, ikindi asr-ı evvel,
     temkinler). Diyanet'in Aralık 2026 tablosuyla en çok 1 dakika fark eder.
   - Namaz Hanefî usulünce: iftitah tekbiri, kıyam (erkekler eller göbek altında, kadınlar göğüste),
     rükû, kavme, iki secde ve celse, her iki rekatta ve sonda ka'de, sağa ve sola selam.
     Cemaat imamı izler (imamdan bir an sonra hareket eder); saflar mihraba paralel, omuz omuza,
     önce ön saf ve ortadan iki yana dolar.
   - Hareketler ağır ve sakindir; figürler sade ve saygılıdır. Dron insanlara yaklaşamaz.
   - Ezan sesi: telifsiz ya da izinli kayıt gelince CEMAAT.SES'e yazılır. O vakte kadar ezanın sözleri
     ve anlamları ekranda gösterilir.
   ===================================================================== */
(function () {
  const C = {};
  const rad = Math.PI / 180;
  const KONUM = { lat: 40.207, lng: 32.683, tz: 3, ad: 'Kahramankazan' };
  // Öğretmenin onayıyla gelecek ezan kayıtları (ör. 'ses/ezan-ogle.mp3'). Boşken ses çalınmaz.
  C.SES = { sabah: null, ogle: null, ikindi: null, aksam: null, yatsi: null };

  /* ---------------- vakitler ---------------- */
  function vakitHesapla(y, m, d, konum = KONUM) {   // konum: { lat, lng, tz } (Maket İstanbul kendi konumunu verir)
    const { lat, lng, tz } = konum, der = 180 / Math.PI;
    const jd = (() => { let Y = y, M = m; if (M <= 2) { Y -= 1; M += 12; } const A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5; })();
    const gunes = (t) => {
      const D = t - 2451545.0, g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360;
      const L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360, e = 23.439 - 0.00000036 * D;
      const RA = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) * der / 15;
      const dek = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) * der;
      let EqT = q / 15 - ((RA % 24) + 24) % 24; EqT = ((EqT + 12) % 24 + 24) % 24 - 12;
      return { dek, EqT };
    };
    const ogleS = (t) => 12 - gunes(jd + t / 24).EqT;
    const aci = (a, t, yon) => {
      const g = gunes(jd + t / 24);
      const h = Math.acos((-Math.sin(a * rad) - Math.sin(g.dek * rad) * Math.sin(lat * rad)) / (Math.cos(g.dek * rad) * Math.cos(lat * rad))) * der / 15;
      return ogleS(t) + yon * h;
    };
    const ikindiS = (t) => { const g = gunes(jd + t / 24); return aci(-Math.atan(1 / (1 + Math.tan(Math.abs(lat - g.dek) * rad))) * der, t, 1); };
    let v = { imsak: 5, gunes: 6, ogle: 12, ikindi: 13, aksam: 18, yatsi: 18 };
    for (let i = 0; i < 2; i++) v = { imsak: aci(18, v.imsak, -1), gunes: aci(0.833, v.gunes, -1), ogle: ogleS(v.ogle), ikindi: ikindiS(v.ikindi), aksam: aci(0.833, v.aksam, 1), yatsi: aci(17, v.yatsi, 1) };
    const fark = tz - lng / 15, tem = { imsak: 0, gunes: -7, ogle: 5, ikindi: 4, aksam: 7, yatsi: 0 }, s = {};
    for (const k in v) s[k] = Math.round((v[k] + fark) * 60 + tem[k]);
    return s;
  }
  C.vakitHesapla = vakitHesapla;

  // saat: Türkiye saati (UTC+3). Deneme için ?saat=12:40 (o andan akar), ?gun=cuma
  const URL_P = new URLSearchParams(location.search);
  let SAAT_KAYMA = 0;
  C.saatKur = (h, m, sn = 0) => { const simdi = ((Date.now() / 1000 + 3 * 3600) % 86400); SAAT_KAYMA = h * 3600 + m * 60 + sn - simdi; };
  { const s = URL_P.get('saat'); if (s && /^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) C.saatKur(...s.split(':').map(Number)); }
  const CUMA_ZORLA = URL_P.get('gun') === 'cuma';
  function simdi() {   // { sn: gün başından saniye, tarih: {y,m,d}, haftaGunu }
    const t = new Date(Date.now() + (3 * 3600 + SAAT_KAYMA) * 1000);
    const sn = t.getUTCHours() * 3600 + t.getUTCMinutes() * 60 + t.getUTCSeconds() + t.getUTCMilliseconds() / 1000;
    return { sn, y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hg: CUMA_ZORLA ? 5 : t.getUTCDay() };
  }
  C.simdi = simdi;
  let _vGun = '', _v = null;
  function bugunVakit() { const s = simdi(), k = s.y + '-' + s.m + '-' + s.d; if (k !== _vGun) { _vGun = k; _v = vakitHesapla(s.y, s.m, s.d); } return _v; }
  C.vakitler = bugunVakit;
  const VAKIT_AD = { imsak: 'İmsak', gunes: 'Güneş', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı' };
  const EZAN_VAKTI = { sabah: 'imsak', ogle: 'ogle', ikindi: 'ikindi', aksam: 'aksam', yatsi: 'yatsi' };
  const NAMAZ_AD = { sabah: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı', cuma: 'Cuma' };

  /* ---------------- ezan metni ---------------- */
  const EZAN = [
    ['Allâhu ekber, Allâhu ekber', 'Allah en büyüktür, Allah en büyüktür'],
    ['Allâhu ekber, Allâhu ekber', 'Allah en büyüktür, Allah en büyüktür'],
    ['Eşhedü en lâ ilâhe illallâh', 'Şahitlik ederim ki Allah\'tan başka ilah yoktur'],
    ['Eşhedü en lâ ilâhe illallâh', 'Şahitlik ederim ki Allah\'tan başka ilah yoktur'],
    ['Eşhedü enne Muhammeden Resûlullâh', 'Şahitlik ederim ki Muhammed Allah\'ın elçisidir'],
    ['Eşhedü enne Muhammeden Resûlullâh', 'Şahitlik ederim ki Muhammed Allah\'ın elçisidir'],
    ['Hayye ale\'s-salâh', 'Haydin namaza'],
    ['Hayye ale\'s-salâh', 'Haydin namaza'],
    ['Hayye ale\'l-felâh', 'Haydin kurtuluşa'],
    ['Hayye ale\'l-felâh', 'Haydin kurtuluşa'],
    ['Es-salâtü hayrun mine\'n-nevm', 'Namaz uykudan hayırlıdır', 'sabah'],
    ['Es-salâtü hayrun mine\'n-nevm', 'Namaz uykudan hayırlıdır', 'sabah'],
    ['Allâhu ekber, Allâhu ekber', 'Allah en büyüktür, Allah en büyüktür'],
    ['Lâ ilâhe illallâh', 'Allah\'tan başka ilah yoktur'],
  ];
  const EZAN_SATIR = 14;   // saniye (bir cümle, nefesiyle)

  /* ---------------- duruşlar ----------------
     Açılar derece. th: uyluk, sh: baldır (aşağı doğrultudan öne doğru), ft: ayak (0 öne yatay, 90 aşağı),
     to: gövde (dikten öne eğilme), hd: baş (dikten öne), hy: başın sağa(-)/sola(+) dönüşü,
     ua: kol (aşağıdan öne), fa: ön kol, ab: kolun yana açılması, yw: ön kolun içe dönmesi, hz: kalçanın öne kayması (m) */
  const P = {};
  const kol = (ua, fa, ab, yw) => ({ uaL: ua, faL: fa, abL: ab, ywL: yw, uaR: ua, faR: fa, abR: ab, ywR: yw });
  const ayak = (ft) => ({ ftL: ft, ftR: ft });
  /* Kol açıları, el ve dirsek hedeflerinden sayısal olarak çözüldü (ters kinematik): tekbirde başparmaklar kulak
     memesi hizasında, kıyamda sağ el sol elin üstünde göbek altında, rükûda eller dizlerde, secdede eller başın
     iki yanında yerde ve dirsekler yerden kalkık (kadınlarda kollar yanlara yakın, dirsekler yerde). */
  const kol2 = (L, R) => ({ uaL: L[0], faL: L[1], abL: L[2], ywL: L[3], uaR: R[0], faR: R[1], abR: R[2], ywR: R[3] });
  P.AYAKTA = Object.assign({ th: 0, sh: 0, to: 0, hd: 6, hy: 0, hz: 0 }, ayak(0), kol(4, 8, 6, 0));
  P.KIYAM = Object.assign({}, P.AYAKTA, { hd: 20 }, kol2([11, 69, 6, 74], [15, 71, 5, 71]));            // eller göbek altında bağlı (sağ el üstte), bakış secde yerine
  P.KIYAM_K = Object.assign({}, P.AYAKTA, { hd: 20 }, kol2([12, 127, 8, 56], [14, 127, 6, 52]));         // kadın: eller göğüs üstünde
  P.TEKBIR = Object.assign({}, P.AYAKTA, { hd: 12 }, kol(62, 210, 61, -37));                // eller kulak hizasında, avuçlar kıbleye
  P.TEKBIR_K = Object.assign({}, P.AYAKTA, { hd: 12 }, kol(17, 168, 17, 11));               // kadın: eller omuz hizasında
  P.RUKU = Object.assign({}, P.AYAKTA, { to: 86, hd: 88 }, kol(-42, -43, -11, -71));        // sırt düz, baş sırtla bir hizada, eller dizlerde
  P.RUKU_K = Object.assign({}, P.AYAKTA, { to: 55, hd: 62 }, kol(-25, -25, -9, 80));        // kadın: daha az eğilir, eller dizlerin üstünde
  P.KAVME = Object.assign({}, P.AYAKTA, { hd: 18 });
  P.SECDE = Object.assign({ th: 0, sh: -100, to: 124, hd: 135, hy: 0, hz: 0.12 }, ayak(29), kol(-94, 39, 101, -49));     // alın, burun, eller, dizler, ayak parmakları yerde; dirsekler yerden kalkık
  P.SECDE_K = Object.assign({ th: 53, sh: -100, to: 109, hd: 101, hy: 0, hz: 0.02 }, ayak(29), kol(-51, 93, 16, 4));    // kadın: toplu, kollar yanlarda, dirsekler yerde
  P.KADE = Object.assign({ th: 76, sh: -93, to: -2, hd: 18, hy: 0, hz: -0.14, ftL: 172, ftR: 11 }, kol(28, 43, -5, 25));   // sol ayak üstünde oturuş, sağ ayak parmakları yerde; eller uyluklarda
  P.SELAM_R = Object.assign({}, P.KADE, { hy: -68, hd: 10 });
  P.SELAM_L = Object.assign({}, P.KADE, { hy: 68, hd: 10 });
  P.DUA = Object.assign({}, P.KADE, { hd: 22 }, kol(13, 107, 6, 19));                      // avuçlar yukarı, göğüs hizasında
  P.OTUR = Object.assign({}, P.KADE, { hd: 10 });
  P.EZAN = Object.assign({}, P.AYAKTA, { hd: 2 }, { uaR: 2, faR: -146, abR: 120, ywR: 90 });   // müezzin: sağ el kulağında, dirsek yana kalkık
  P.ABDEST = Object.assign({ th: 84, sh: 2, to: 30, hd: 30, hy: 0, hz: -0.05 }, ayak(0), kol(58, 92, 10, 22));
  P.HUTBE = Object.assign({}, P.AYAKTA, { hd: 4 }, kol(10, 20, 8, 0));
  const ANAHTAR = Object.keys(P.AYAKTA);
  for (const k in P) for (const a of ANAHTAR) if (P[k][a] === undefined) P[k][a] = P.AYAKTA[a];

  // namaz programı: [duruş, süre(s)] dizisi
  function namazProgrami(rekat, kadin, uzun) {
    const K = kadin ? P.KIYAM_K : P.KIYAM, T = kadin ? P.TEKBIR_K : P.TEKBIR, R = kadin ? P.RUKU_K : P.RUKU, S = kadin ? P.SECDE_K : P.SECDE;
    const p = [[T, 2.6]];
    for (let r = 1; r <= rekat; r++) {
      p.push([K, r === 1 ? 46 : r === 2 ? 34 : (uzun ? 30 : 22)]);
      p.push([R, 7], [P.KAVME, 3], [S, 7.5], [P.KADE, 3], [S, 7.5]);
      if (r === rekat) p.push([P.KADE, 46], [P.SELAM_R, 2.8], [P.SELAM_L, 2.8], [P.KADE, 1.5]);
      else if (r % 2 === 0) p.push([P.KADE, 18]);
    }
    return p;
  }
  function programSure(p) { return p.reduce((t, x) => t + x[1] + 1.1, 0); }

  /* ---------------- iskelet ve görünüm ---------------- */
  const BOY = { uyluk: 0.45, baldir: 0.43, bilek: 0.08 };
  let R = null;   // iskelet
  function iskeletKur() {
    const o = () => new THREE.Object3D();
    const r = { kok: o(), pel: o(), gov: o(), bas: o(), oL: o(), oR: o(), dL: o(), dR: o(), kL: o(), kR: o(), dzL: o(), dzR: o(), bL: o(), bR: o() };
    r.kok.add(r.pel); r.pel.add(r.gov); r.gov.add(r.bas);
    r.gov.add(r.oL, r.oR); r.oL.add(r.dL); r.oR.add(r.dR);
    r.pel.add(r.kL, r.kR); r.kL.add(r.dzL); r.kR.add(r.dzR); r.dzL.add(r.bL); r.dzR.add(r.bR);
    r.bas.position.set(0, 0.58, 0.01); r.bas.rotation.order = 'YXZ';
    r.oL.position.set(0.2, 0.5, 0); r.oR.position.set(-0.2, 0.5, 0); r.oL.rotation.order = r.oR.rotation.order = 'ZXY';
    r.dL.position.set(0, -0.30, 0); r.dR.position.set(0, -0.30, 0); r.dL.rotation.order = r.dR.rotation.order = 'YXZ';
    r.kL.position.set(0.1, -0.03, 0); r.kR.position.set(-0.1, -0.03, 0);
    r.dzL.position.set(0, -BOY.uyluk, 0); r.dzR.position.set(0, -BOY.uyluk, 0);
    r.bL.position.set(0, -BOY.baldir, 0); r.bR.position.set(0, -BOY.baldir, 0);
    return r;
  }
  // parça türleri: kemik, yerel ofset, geometri, renk anahtarı
  const PARCA = [];
  const M4 = (x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  function parcalariTanimla() {
    if (PARCA.length) return;   // bir kez (Maket İstanbul'un cami cemaati de aynı parçaları kullanır)
    const sil = (rU, rA, h, n = 8) => new THREE.CylinderGeometry(rU, rA, h, n);
    const kure = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
    PARCA.push(
      { ad: 'kalca', kemik: 'gov', of: M4(0, 0.04, 0, 1, 1, 0.66), geo: sil(0.165, 0.17, 0.22, 10), renk: 'alt' },
      { ad: 'gogus', kemik: 'gov', of: M4(0, 0.32, 0, 1, 1, 0.6), geo: sil(0.2, 0.175, 0.5, 10), renk: 'ust' },
      { ad: 'boyun', kemik: 'gov', of: M4(0, 0.6, 0.01), geo: sil(0.05, 0.055, 0.1, 6), renk: 'ten' },
      { ad: 'bas', kemik: 'bas', of: M4(0, 0.12, 0.01, 1, 1.12, 1.05), geo: kure(0.1, 12, 10), renk: 'ten' },
      { ad: 'kolUL', kemik: 'oL', of: M4(0, -0.15, 0), geo: sil(0.055, 0.048, 0.3), renk: 'ust' },
      { ad: 'kolUR', kemik: 'oR', of: M4(0, -0.15, 0), geo: sil(0.055, 0.048, 0.3), renk: 'ust' },
      { ad: 'onkolL', kemik: 'dL', of: M4(0, -0.13, 0), geo: sil(0.047, 0.04, 0.26), renk: 'ust' },
      { ad: 'onkolR', kemik: 'dR', of: M4(0, -0.13, 0), geo: sil(0.047, 0.04, 0.26), renk: 'ust' },
      { ad: 'elL', kemik: 'dL', of: M4(0, -0.3, 0, 0.75, 1.15, 0.45), geo: kure(0.05, 8, 6), renk: 'ten' },
      { ad: 'elR', kemik: 'dR', of: M4(0, -0.3, 0, 0.75, 1.15, 0.45), geo: kure(0.05, 8, 6), renk: 'ten' },
      { ad: 'uylukL', kemik: 'kL', of: M4(0, -0.225, 0), geo: sil(0.085, 0.066, 0.45), renk: 'alt' },
      { ad: 'uylukR', kemik: 'kR', of: M4(0, -0.225, 0), geo: sil(0.085, 0.066, 0.45), renk: 'alt' },
      { ad: 'baldirL', kemik: 'dzL', of: M4(0, -0.215, 0), geo: sil(0.064, 0.05, 0.43), renk: 'alt' },
      { ad: 'baldirR', kemik: 'dzR', of: M4(0, -0.215, 0), geo: sil(0.064, 0.05, 0.43), renk: 'alt' },
      { ad: 'ayakL', kemik: 'bL', of: M4(0, -0.035, 0.06), geo: new THREE.BoxGeometry(0.09, 0.065, 0.24), renk: 'corap' },
      { ad: 'ayakR', kemik: 'bR', of: M4(0, -0.035, 0.06), geo: new THREE.BoxGeometry(0.09, 0.065, 0.24), renk: 'corap' },
      // başlıklar (kişide yalnız biri olur)
      { ad: 'takke', kemik: 'bas', of: M4(0, 0.15, 0.0, 1, 0.75, 1.02), geo: new THREE.SphereGeometry(0.107, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), renk: 'bsl', bsl: 'takke' },
      { ad: 'sac', kemik: 'bas', of: M4(0, 0.14, -0.012, 1.02, 0.85, 1.04), geo: new THREE.SphereGeometry(0.104, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), renk: 'bsl', bsl: 'sac' },
      { ad: 'sarik', kemik: 'bas', of: M4(0, 0.17, 0.0), geo: new THREE.TorusGeometry(0.1, 0.045, 6, 14).rotateX(Math.PI / 2), renk: 'bsl', bsl: 'sarik' },
      { ad: 'kavuk', kemik: 'bas', of: M4(0, 0.2, 0.0, 1, 0.8, 1), geo: new THREE.SphereGeometry(0.095, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), renk: 'bsl2', bsl: 'sarik' },
      { ad: 'ortu', kemik: 'bas', of: M4(0, 0.115, -0.012, 1.08, 1.14, 1.08), geo: new THREE.SphereGeometry(0.11, 14, 10, Math.PI * 0.32, Math.PI * 1.36), renk: 'bsl', bsl: 'ortu' },
      { ad: 'ortuEtek', kemik: 'bas', of: M4(0, -0.02, -0.01, 1, 1, 0.85), geo: sil(0.12, 0.2, 0.2, 12), renk: 'bsl', bsl: 'ortu' },
      { ad: 'cubbe', kemik: 'gov', of: M4(0, -0.08, 0, 1, 1, 0.72), geo: sil(0.2, 0.25, 0.36, 12), renk: 'ust', cubbe: true },
    );
  }
  const BSL = ['takke', 'sac', 'sarik', 'ortu'];

  function poza(rig, q, olcek) {
    const T = BOY.uyluk, S = BOY.baldir;
    const th = q.th * rad, sh = q.sh * rad, to = q.to * rad;
    // kalça yüksekliği: diz ve bilek yerin üstünde kalacak kadar (yerle temas eden en alçak nokta)
    const diz = T * Math.cos(th) + 0.09, bilek = T * Math.cos(th) + S * Math.cos(sh) + BOY.bilek;
    const hipY = Math.max(diz, bilek);
    rig.pel.position.set(0, hipY, q.hz);
    rig.gov.rotation.set(to, 0, 0);
    rig.bas.rotation.set((q.hd - q.to) * rad, q.hy * rad, 0);
    for (const [s, o, d, ua, fa, ab, yw] of [[1, rig.oL, rig.dL, q.uaL, q.faL, q.abL, q.ywL], [-1, rig.oR, rig.dR, q.uaR, q.faR, q.abR, q.ywR]]) {
      o.rotation.set(-(ua + q.to) * rad, 0, s * ab * rad);
      d.rotation.set(-(fa - ua) * rad, -s * yw * rad, 0);
    }
    for (const [k, dz, b, ft] of [[rig.kL, rig.dzL, rig.bL, q.ftL], [rig.kR, rig.dzR, rig.bR, q.ftR]]) {
      k.rotation.set(-th, 0, 0); dz.rotation.set(-(sh - th), 0, 0); b.rotation.set((ft + q.sh) * rad, 0, 0);
    }
    rig.kok.scale.setScalar(olcek);
  }
  function karistir(a, b, t, hedef) { for (const k of ANAHTAR) hedef[k] = a[k] + (b[k] - a[k]) * t; return hedef; }
  const yumusak = (t) => t * t * (3 - 2 * t);

  /* ---------------- kişiler ---------------- */
  const TEN = ['#e8c3a0', '#d9a983', '#c99572', '#b57f5d', '#f0d0b2', '#a86f4f'];
  const UST = ['#f2f2ee', '#cfd9e3', '#8fa6bd', '#5f6b78', '#2f3e52', '#d9cdb5', '#7d8a6a', '#e8e2d2', '#4a5560', '#a7b4a0'];
  const ALT = ['#2f3238', '#3a4250', '#4d4a45', '#26303c', '#6b604f', '#3d3d3d'];
  const KADIN_UST = ['#4d5a6e', '#6e5a62', '#3f5249', '#7a6d5c', '#2f3a4e', '#5c4c6a'];
  const ORTU = ['#e9e4dc', '#b9c4cf', '#8a7a9a', '#c7b08f', '#6f8794', '#d8c3c9', '#2f3a4e'];
  const SAC = ['#2a211c', '#3b2e25', '#6d6a66', '#1c1a18', '#9a9690'];
  let tohum = 20261206; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const sec = (a) => a[Math.floor(rnd() * a.length)];

  function kisiYap(tur) {   // tur: 'erkek' | 'kadin' | 'cocuk' | 'imam' | 'muezzin'
    const k = { tur, x: 0, z: 0, yaw: 0, olcek: 1, poz: Object.assign({}, P.AYAKTA), gorunur: true, renk: {} };
    const kadin = tur === 'kadin', cocuk = tur === 'cocuk', gorevli = tur === 'imam' || tur === 'muezzin';
    k.olcek = cocuk ? 0.66 + rnd() * 0.12 : kadin ? 0.93 + rnd() * 0.05 : 0.96 + rnd() * 0.08;
    k.renk.ten = sec(TEN);
    k.renk.ust = gorevli ? (tur === 'imam' ? '#1d2433' : '#2b2f3a') : kadin ? sec(KADIN_UST) : sec(UST);
    k.renk.alt = gorevli ? k.renk.ust : kadin ? k.renk.ust : sec(ALT);
    k.renk.corap = kadin ? '#3a3330' : sec(['#2b2b2b', '#3b3f46', '#5a5f66', '#e9e6df']);
    if (gorevli) { k.bsl = 'sarik'; k.renk.bsl = '#f4f2ec'; k.renk.bsl2 = tur === 'imam' ? '#f4f2ec' : '#f4f2ec'; k.cubbe = true; }
    else if (kadin) { k.bsl = 'ortu'; k.renk.bsl = sec(ORTU); }
    else if (cocuk) { k.bsl = rnd() < 0.5 ? 'takke' : 'sac'; k.renk.bsl = k.bsl === 'takke' ? '#f6f4ee' : sec(SAC.slice(0, 2)); }
    else { k.bsl = rnd() < 0.55 ? 'takke' : 'sac'; k.renk.bsl = k.bsl === 'takke' ? '#f6f4ee' : sec(SAC); }
    k.kadin = kadin;
    return k;
  }

  /* ---------------- sahne ---------------- */
  let G = null;           // { grup, im: {parçaAdı: InstancedMesh}, kisiler: [], ... }
  const MAKS = 170;
  C.kur = function (grup, cami, yard) {
    if (!window.THREE) return;
    R = iskeletKur(); parcalariTanimla();
    const im = {};
    for (const p of PARCA) {
      const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: p.ad === 'bas' || p.ad.startsWith('el') ? 0.7 : 0.88 });
      const m = new THREE.InstancedMesh(p.geo, mat, MAKS); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      m.setColorAt(0, new THREE.Color('#ffffff')); m.count = 0;   // renk tamponu sayı sıfırlanmadan önce (MAKS kadar) kurulmalı
      m.userData.cemaat = true; grup.add(m); im[p.ad] = m;
    }
    G = { grup, im, kisiler: [], cami, yard, gecici: [], son: -1, faz: null, ezanDiv: null };
    yerlesim(cami, yard);
    izgaraKur(cami);
    C.hazir = true;
  };

  /* ---------------- cami içi yerleşim: saflar, yollar, abdestlik, ayakkabılık, kadınlar bölümü, vakit panosu ---------------- */
  let Y = null;
  function yerlesim(cami, yard) {
    const ic = cami.ic, cz = cami.harim.cz, { std, doku, KUT, grup } = yard;
    const I0 = ic.I0, I1 = ic.I1, J0 = ic.J0, J1 = ic.J1, YZ = ic.YZ;
    Y = { I0, I1, J0, J1, YZ, cz, kible: -Math.PI / 2 };
    // engeller (saf yerleri ve yürüyüş yolları için): fil ayakları, minber, kürsü, mahfil sütunları
    const HC = cami.harim.cx, eng = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) eng.push({ x0: HC + sx * 6.5 - 1.6, x1: HC + sx * 6.5 + 1.6, z0: cz + sz * 6.5 - 1.6, z1: cz + sz * 6.5 + 1.6 });
    eng.push({ x0: I0, x1: cami.minber.x + 7.4, z0: cami.minber.z - 1.0, z1: cami.minber.z + 1.0 });
    eng.push({ x0: cami.kursu.x - 1.15, x1: cami.kursu.x + 1.15, z0: cami.kursu.z - 1.15, z1: cami.kursu.z + 1.15 });
    const mf = cami.mahfil; eng.push({ x0: mf.x - 3.0, x1: I1, z0: mf.z - 3.4, z1: J1 });
    // kadınlar bölümü: arka (doğu) güney köşe, ahşap kafesle ayrılır
    const KB = { x0: I1 - 3.3, x1: I1, z0: J0, z1: cz - 2.6 };
    eng.push({ x0: KB.x0 - 0.5, x1: KB.x1, z0: KB.z0, z1: KB.z1 + 0.5 });
    Y.KB = KB;
    const bos = (x, z, pay = 0) => !eng.some((e) => x > e.x0 - pay && x < e.x1 + pay && z > e.z0 - pay && z < e.z1 + pay);
    Y.bos = bos; Y.eng = eng;
    // erkek safları: mihraba paralel, 1,2 m arayla; her safta ortadan iki yana dolar
    Y.saflar = [];
    for (let k = 1; ; k++) {
      const x = I0 + 1.05 + 1.2 * k; if (x > KB.x0 - 1.4) break;
      const yer = [];
      for (let z = J0 + 0.55; z <= J1 - 0.55; z += 0.68) if (bos(x, z, 0.32) && bos(x - 0.9, z, 0.2)) yer.push(z);
      yer.sort((a, b) => Math.abs(a - cz) - Math.abs(b - cz));
      Y.saflar.push({ x, yer });
    }
    Y.kadinSaf = [];
    for (let x = KB.x0 + 0.95; x < KB.x1 - 0.3; x += 1.2) { const yer = []; for (let z = KB.z0 + 0.5; z <= KB.z1 - 0.45; z += 0.66) yer.push(z); yer.sort((a, b) => a - b); Y.kadinSaf.push({ x, yer }); }
    Y.imam = { x: I0 + 1.05, z: cz };
    Y.muezzin = { x: mf.x + 0.9, z: mf.z - 2.0, y: mf.y };   // fil ayağının yanında, korkuluğa yakın
    // hatip minberin en üst basamağının bir altında durur (köşke çıkılmaz), cemaate döner
    const mb = cami.minber; Y.mb = mb;
    Y.hatip = { x: mb.xB + 1.4 + 0.35, z: mb.z, y: mb.YZ + (mb.n - 1) * mb.yh };
    Y.minberAlt = { x: mb.xB + 1.4 + mb.n * mb.ad + 0.5, z: mb.z };
    Y.zemin = cami.zeminY || 0.155; Y.kaide = { x0: cami.harim.x0 - 0.6, x1: cami.avlu.x1 + 3.6, z0: cami.harim.z0 - 0.6, z1: cami.harim.z1 + 0.6 };
    Y.kapiIc = { x: I1 - 0.7, z: cz }; Y.kapiDis = { x: cami.harim.x1 + 1.4, z: cz };
    Y.avluGiris = { x: cami.avlu.x1 + 1.6, z: cz }; Y.avluIc = { x: cami.avlu.x1 - 1.4, z: cz };
    Y.sadirvan = cami.sadirvan;
    Y.bahceKapi = { x: cami.giris.x - 4.2, z: cz }; Y.disari = { x: cami.giris.x + 1.5, z: cz };

    const ah = std({ color: '#6b4428', roughness: 0.75 }), mermer = std({ color: '#ece8df', roughness: 0.4 }), krom = std({ color: '#c9ccd1', metalness: 0.8, roughness: 0.25 });
    // kafes (kadınlar bölümü): ahşap çerçeve ve geçme çıtalar, 1,5 m
    { const kafesM = std({ map: doku(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#6b4428'; x.lineWidth = 7; for (let i = -w; i < w * 2; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); } x.strokeRect(2, 2, w - 4, h - 4); }), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
      const parca = (L, x, z, ry) => { const g = new THREE.PlaneGeometry(L, 1.5), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 1.5); const m = new THREE.Mesh(g, kafesM); m.position.set(x, YZ + 0.75, z); m.rotation.y = ry; grup.add(m); };
      parca(KB.z1 - KB.z0, KB.x0, (KB.z0 + KB.z1) / 2, Math.PI / 2);
      parca(KB.x1 - KB.x0 - 1.0, (KB.x0 + KB.x1 - 1.0) / 2, KB.z1, 0); }
    // abdestlik: avlunun doğu revağında, kapının iki yanında; mermer tabure, musluk, oluk
    Y.abdest = [];
    { const xw = cami.avlu.x1 + 2.3 - 0.05;   // doğu duvarının iç yüzü (revak içi)
      const g = new THREE.Group();
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const z = cz + s * (3.3 + i * 0.95), xt = xw - 0.62;
        const tab = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.45, 10), mermer); tab.position.set(xt, YZ + 0.225 - 0.42 + 0.42, z); g.add(tab);
        const mus = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), krom); mus.rotation.z = Math.PI / 2; mus.position.set(xw - 0.08, YZ + 0.86, z); g.add(mus);
        Y.abdest.push({ x: xt, z, yaw: Math.PI / 2, dolu: false });
      }
      for (const s of [-1, 1]) { const ol = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 5.9), mermer); ol.position.set(xw - 0.2, YZ + 0.06, cz + s * (3.3 + 2.4)); g.add(ol); }
      grup.add(g); }
    // ayakkabılık: harim kapısının sağında, son cemaat yerinde ahşap raf ve çiftler
    { const xr = cami.harim.x1 + 0.25, g = new THREE.Group();
      for (const s of [1]) { const z0 = cz + s * 2.2;
        const raf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.3, 2.6), ah); raf.position.set(xr, YZ + 0.65, z0 + s * 1.3); g.add(raf);
        const renk = ['#2b2b2b', '#4a3a2c', '#1f2430', '#6b5a48'].map((c) => std({ color: c, roughness: 0.6 }));
        for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) if ((r * 7 + c * 3) % 5 !== 0) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.16), renk[(r + c) % 4]); a.position.set(xr + 0.04, YZ + 0.2 + r * 0.42, z0 + s * (0.25 + c * 0.4)); g.add(a); }
      }
      grup.add(g); }
    // dijital vakit çizelgesi (son cemaat yerinde, kapının solunda): günün vakitleri, sıradaki vakte kalan süre
    { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
      const m = std({ map: tx, emissiveMap: tx, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.4 });
      const pano = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), m); pano.position.set(cami.harim.x1 + 0.075, YZ + 2.7, cz - 3.6); pano.rotation.y = Math.PI / 2; grup.add(pano);
      const cer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.32, 2.52), std({ color: '#2b2f36', metalness: 0.4 })); cer.position.set(cami.harim.x1 + 0.02, YZ + 2.7, cz - 3.6); grup.add(cer);
      Y.pano = { c, tx, son: '' }; }
  }

  function panoCiz() {
    const v = bugunVakit(), s = simdi(), dk = s.sn / 60, P2 = Y.pano;
    const sira = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];
    let sonraki = sira.find((k) => v[k] > dk) || 'imsak';
    let kalan = (v[sonraki] - dk + 1440) % 1440;
    const anahtar = sonraki + Math.floor(kalan);
    if (anahtar === P2.son) return; P2.son = anahtar;
    const x = P2.c.getContext('2d'), w = 512, h = 256;
    x.fillStyle = '#0b1420'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8c766'; x.font = '700 26px Onest, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const t = new Date(Date.now() + (3 * 3600 + SAAT_KAYMA) * 1000);
    const iki = (n) => String(n).padStart(2, '0');
    x.fillText(`${KONUM.ad.toUpperCase()} · ${iki(t.getUTCHours())}:${iki(t.getUTCMinutes())}`, w / 2, 28);
    sira.forEach((k, i) => {
      const cx = 44 + i * 85, akt = k === sonraki;
      x.fillStyle = akt ? '#1d5f45' : '#14202e'; x.fillRect(cx - 40, 56, 80, 120);
      x.fillStyle = akt ? '#ffffff' : '#9fb3c8'; x.font = '600 19px Onest, Arial'; x.fillText(VAKIT_AD[k], cx, 82);
      x.fillStyle = akt ? '#ffe9a8' : '#ff6b5a'; x.font = '700 25px "Courier New", monospace'; x.fillText(`${iki(Math.floor(v[k] / 60))}:${iki(v[k] % 60)}`, cx, 130);
    });
    x.fillStyle = '#ffe9a8'; x.font = '600 24px Onest, Arial';
    const sa = Math.floor(kalan / 60), da = Math.floor(kalan % 60);
    x.fillText(`${VAKIT_AD[sonraki]} vaktine ${sa ? sa + ' saat ' : ''}${da} dakika`, w / 2, 214);
    P2.tx.needsUpdate = true;
  }

  /* ---------------- günün programı ----------------
     Her vakit için: ezan (E), cemaatin gelişi, sünnetler, kamet (K), farz, tesbihat ve dua, son sünnet, çıkış. */
  const PLAN = {
    sabah:  { erkek: 10, kadin: 0, cocuk: 1, kamet: 20, onceS: 2, sonraS: 0 },
    ogle:   { erkek: 24, kadin: 4, cocuk: 3, kamet: 12, onceS: 4, sonraS: 2 },
    ikindi: { erkek: 16, kadin: 4, cocuk: 2, kamet: 9, onceS: 4, sonraS: 0 },
    aksam:  { erkek: 26, kadin: 5, cocuk: 4, kamet: 4, onceS: 0, sonraS: 2 },
    yatsi:  { erkek: 20, kadin: 4, cocuk: 2, kamet: 12, onceS: 4, sonraS: 4 },
    cuma:   { erkek: 96, kadin: 10, cocuk: 8, kamet: 38, onceS: 4, sonraS: 4 },
  };
  const FARZ = { sabah: 2, ogle: 4, ikindi: 4, aksam: 3, yatsi: 4, cuma: 2 };

  function aktifVakit() {   // şu an hangi vaktin etkinliği sürüyor: { ad, E (ezan saniyesi), plan }
    const v = bugunVakit(), s = simdi();
    const adaylar = [];
    for (const ad of ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']) {
      const cuma = ad === 'ogle' && s.hg === 5;
      const E = v[EZAN_VAKTI[ad]] * 60, pl = PLAN[cuma ? 'cuma' : ad];
      const bit = E + (pl.kamet * 60) + 30 + programSure(namazProgrami(FARZ[cuma ? 'cuma' : ad])) + 360 + 600;
      if (s.sn > E - 240 && s.sn < bit) adaylar.push({ ad: cuma ? 'cuma' : ad, E, K: E + pl.kamet * 60, bit, plan: pl });
    }
    return adaylar[0] || null;
  }

  // vakit etkinliği başlayınca kişiler ve programları bir kez kurulur (tohum vakte göre: her açılışta aynı kişiler)
  function etkinlikKur(ak) {
    G.kisiler = [];
    tohum = 1000 + Math.floor(ak.E) + simdi().d * 7;
    const pl = ak.plan, farzP = (kadin) => namazProgrami(FARZ[ak.ad], kadin);
    const imamP = farzP(false), farzBas = ak.K + 30, farzSon = farzBas + programSure(imamP);
    ak.farzBas = farzBas; ak.farzSon = farzSon; ak.imamP = imamP;
    // imam ve müezzin
    const imam = kisiYap('imam'); imam.rol = 'imam'; G.kisiler.push(imam);
    const mu = kisiYap('muezzin'); mu.rol = 'muezzin'; G.kisiler.push(mu);
    // cemaat: gelişler ezandan biraz önce başlar, kametten bir dakika önce biter; ön saflar önce dolar
    const liste = [];
    for (let i = 0; i < pl.erkek; i++) liste.push('erkek');
    for (let i = 0; i < pl.cocuk; i++) liste.push('cocuk');
    for (let i = 0; i < pl.kadin; i++) liste.push('kadin');
    const gelis = liste.map(() => ak.E - 150 + Math.pow(rnd(), 1.3) * (ak.K - 70 - (ak.E - 150)));
    gelis.sort((a, b) => a - b);
    // tür sırası rastgele, ama çocuklar arka saflara: yer ataması geliş sırasına göre
    const turler = liste.slice().sort(() => rnd() - 0.5);
    let safI = 0, yerI = 0, kSafI = 0, kYerI = 0, abdSira = 0;
    const cocukYer = [];
    const erkekYeri = () => { while (safI < Y.saflar.length && yerI >= Y.saflar[safI].yer.length) { safI++; yerI = 0; } if (safI >= Y.saflar.length) return null; return { x: Y.saflar[safI].x, z: Y.saflar[safI].yer[yerI++] }; };
    const kadinYeri = () => { while (kSafI < Y.kadinSaf.length && kYerI >= Y.kadinSaf[kSafI].yer.length) { kSafI++; kYerI = 0; } if (kSafI >= Y.kadinSaf.length) return null; return { x: Y.kadinSaf[kSafI].x, z: Y.kadinSaf[kSafI].yer[kYerI++] }; };
    const adultsFirst = turler.filter((t) => t !== 'cocuk').concat(turler.filter((t) => t === 'cocuk'));   // çocuklar yetişkinlerin arkasına saf tutar
    // yerleri tür sırasıyla ayır, gelişleri kişilere dağıt
    const yerler = adultsFirst.map((t) => (t === 'kadin' ? kadinYeri() : erkekYeri()));
    const idx = adultsFirst.map((_, i) => i).sort(() => rnd() - 0.5);
    adultsFirst.forEach((t, i) => {
      const yer = yerler[i]; if (!yer) return;
      const k = kisiYap(t); k.rol = 'cemaat'; k.yer = yer; k.gel = gelis[idx[i]];
      // ön saftakiler genelde erken gelir: yer sırası ile geliş sırasını biraz bağla
      k.gel = Math.min(k.gel, ak.E - 150 + (i / adultsFirst.length) * (ak.K - 70 - (ak.E - 150)) + rnd() * 120);
      k.abdest = rnd() < 0.55 && t !== 'kadin';
      if (k.abdest) k.abd = Y.abdest[(abdSira++ * 5) % Y.abdest.length];   // musluklar sırayla (geliş dağınık olduğu için çakışma olmaz)
      k.gecikme = 0.45 + rnd() * 0.55;
      k.hiz = 0.9 + rnd() * 0.25;
      k.sonSunnet = pl.sonraS > 0 && rnd() < 0.7;
      k.erkenCik = rnd() < 0.12;
      G.kisiler.push(k);
    });
    ak.kurulu = true;
  }

  /* ---------------- yürüyüş yolları ---------------- */
  function icYol(yer, kadin) {   // kapının içinden saftaki yerine
    const yol = [Y.kapiIc];
    if (kadin) { yol.push({ x: Y.KB.x1 - 0.45, z: Y.KB.z1 - 0.2 }, { x: yer.x + 0.6, z: yer.z }, yer); return yol; }
    const xArka = Y.KB.x0 - 0.9, xSon = yer.x + 0.6;
    const acik = (z, xa, xb) => !Y.eng.some((e) => z > e.z0 - 0.25 && z < e.z1 + 0.25 && Math.max(xa, xb) > e.x0 && Math.min(xa, xb) < e.x1);
    yol.push({ x: xArka, z: Y.cz + (yer.z > Y.cz ? 0.4 : -0.4) });
    if (acik(yer.z, xSon, xArka)) { yol.push({ x: xArka, z: yer.z }, { x: xSon, z: yer.z }); }
    else {
      const koridor = [Y.cz - 4.3, Y.cz + 4.3, Y.J0 + 0.3, Y.J1 - 0.3, Y.cz].sort((a, b) => Math.abs(a - yer.z) - Math.abs(b - yer.z)).find((z) => acik(z, xSon, xArka)) ?? Y.cz;
      yol.push({ x: xArka, z: koridor }, { x: xSon, z: koridor }, { x: xSon, z: yer.z });
    }
    yol.push(yer);
    return yol;
  }
  function disYol(abd) {   // bahçe kapısından harim kapısına (isteğe bağlı abdestlik)
    const z1 = Y.cz + (rnd() < 0.5 ? -1 : 1) * 3.6;
    const yol = [Y.disari, Y.bahceKapi, Y.avluGiris, Y.avluIc];
    if (abd) yol.push({ x: abd.x - 0.75, z: abd.z }, abd, { x: abd.x - 0.75, z: abd.z });
    yol.push({ x: Y.sadirvan.x + 3.4, z: z1 }, { x: Y.sadirvan.x - 3.4, z: z1 }, Y.kapiDis);
    return yol;
  }

  /* ---------------- engelleri dolanma: sütunlar, fil ayakları, kürsü, minber, kafes, şadırvan ----------------
     Yürüyüş yolları birkaç ara noktadan oluşur. İki nokta arasındaki düz çizgi bir engeli keserse o parça,
     20 cm'lik bir ızgarada A* ile bulunan kısa yolla değiştirilir: önce kareli kâğıda engeller boyanır
     (gövde payı kadar şişirilerek), sonra boş karelerden hedefe en kısa yol aranır ve gereksiz kıvrımlar düzlenir. */
  const IZ = 0.2, GOVDE = 0.3;
  let IZG = null;
  function izgaraKur(cami) {
    const K = Y.kaide, x0 = Math.min(K.x0, Y.I0) - 2, x1 = Math.max(K.x1, Y.disari.x) + 3, z0 = K.z0 - 2, z1 = K.z1 + 2;
    const nx = Math.ceil((x1 - x0) / IZ), nz = Math.ceil((z1 - z0) / IZ), dolu = new Uint8Array(nx * nz);
    const kutu = (a0, a1, b0, b1) => {
      const i0 = Math.max(0, Math.floor((a0 - x0) / IZ)), i1 = Math.min(nx - 1, Math.floor((a1 - x0) / IZ)), j0 = Math.max(0, Math.floor((b0 - z0) / IZ)), j1 = Math.min(nz - 1, Math.floor((b1 - z0) / IZ));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) dolu[j * nx + i] = 1;
    };
    const daire = (cx, cz, r) => {
      const i0 = Math.max(0, Math.floor((cx - r - x0) / IZ)), i1 = Math.min(nx - 1, Math.floor((cx + r - x0) / IZ)), j0 = Math.max(0, Math.floor((cz - r - z0) / IZ)), j1 = Math.min(nz - 1, Math.floor((cz + r - z0) / IZ));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (Math.hypot(x0 + (i + 0.5) * IZ - cx, z0 + (j + 0.5) * IZ - cz) < r) dolu[j * nx + i] = 1;
    };
    const icinde = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    if (typeof KUTULAR !== 'undefined') for (const k of KUTULAR) {
      if (k.insanGecer || k.dis || k.y0 > 1.2 || k.ust < 1.0 || k.x1 < x0 || k.x0 > x1 || k.z1 < z0 || k.z0 > z1) continue;
      kutu(k.x0 - GOVDE, k.x1 + GOVDE, k.z0 - GOVDE, k.z1 + GOVDE);
    }
    if (typeof DIREKLER !== 'undefined') for (const d of DIREKLER) if (d.h > 1 && icinde(d.x, d.z)) daire(d.x, d.z, d.R + GOVDE);
    for (const e of Y.eng.slice(0, 4)) kutu(e.x0 + 0.1 - GOVDE, e.x1 - 0.1 + GOVDE, e.z0 + 0.1 - GOVDE, e.z1 - 0.1 + GOVDE);   // fil ayakları
    const KB = Y.KB;   // kafes: batı yüzü ve kuzey yüzü (doğu ucunda 1 m geçit)
    kutu(KB.x0 - 0.05 - GOVDE, KB.x0 + 0.05 + GOVDE, KB.z0, KB.z1 + GOVDE);
    kutu(KB.x0 - GOVDE, KB.x1 - 1.0 + 0.05, KB.z1 - 0.05 - GOVDE, KB.z1 + 0.05 + GOVDE);
    if (Y.sadirvan) daire(Y.sadirvan.x, Y.sadirvan.z, 2.4 + GOVDE);   // havuz ve çardak sütunları
    IZG = { x0, z0, nx, nz, dolu, onbellek: new Map() };
  }
  function bosMu(x, z) {
    const g = IZG; if (!g) return true;
    const i = Math.floor((x - g.x0) / IZ), j = Math.floor((z - g.z0) / IZ);
    if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) return true;
    return !g.dolu[j * g.nx + i];
  }
  function gorus(a, b, pay = 0) {   // a'dan b'ye düz yürünebilir mi (uçlardaki pay kadar kısım sayılmaz)
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.08);
    for (let k = 0; k <= n; k++) {
      const s = (k / n) * L; if (s < pay || s > L - pay) continue;
      if (!bosMu(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)) return false;
    }
    return true;
  }
  function yakinBos(i, j) {   // en yakın boş hücre (uç nokta engelin şişirilmiş payına düşmüşse)
    const g = IZG;
    for (let r = 0; r < 12; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < g.nx && b < g.nz && !g.dolu[b * g.nx + a]) return b * g.nx + a;
    }
    return -1;
  }
  function aYildiz(a, b) {
    const g = IZG, nx = g.nx, hc = (p) => [Math.min(nx - 1, Math.max(0, Math.floor((p.x - g.x0) / IZ))), Math.min(g.nz - 1, Math.max(0, Math.floor((p.z - g.z0) / IZ)))];
    const [ai, aj] = hc(a), [bi, bj] = hc(b), s = yakinBos(ai, aj), h = yakinBos(bi, bj);
    if (s < 0 || h < 0) return null;
    const N = nx * g.nz, gS = new Float32Array(N).fill(Infinity), geldi = new Int32Array(N).fill(-1), kapali = new Uint8Array(N);
    const hi = h % nx, hj = (h / nx) | 0, tah = (c) => { const di = Math.abs(c % nx - hi), dj = Math.abs(((c / nx) | 0) - hj); return Math.max(di, dj) + 0.414 * Math.min(di, dj); };
    const yigin = [], f = [];   // ikili yığın (hücre, f)
    const it = (c, v) => { yigin.push(c); f.push(v); let k = yigin.length - 1; while (k > 0) { const u = (k - 1) >> 1; if (f[u] <= f[k]) break; [yigin[u], yigin[k]] = [yigin[k], yigin[u]]; [f[u], f[k]] = [f[k], f[u]]; k = u; } };
    const al = () => { const c = yigin[0], sc = yigin.pop(), sf = f.pop(); if (yigin.length) { yigin[0] = sc; f[0] = sf; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < yigin.length && f[l] < f[m]) m = l; if (r < yigin.length && f[r] < f[m]) m = r; if (m === k) break; [yigin[m], yigin[k]] = [yigin[k], yigin[m]]; [f[m], f[k]] = [f[k], f[m]]; k = m; } } return c; };
    gS[s] = 0; it(s, tah(s));
    const KOMSU = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let bulundu = false, adim = 0;
    while (yigin.length && adim++ < 60000) {
      const c = al(); if (kapali[c]) continue; kapali[c] = 1;
      if (c === h) { bulundu = true; break; }
      const ci = c % nx, cj = (c / nx) | 0;
      for (const [di, dj, m] of KOMSU) {
        const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= nx || nj >= g.nz) continue;
        const n = nj * nx + ni; if (g.dolu[n] || kapali[n]) continue;
        if (di && dj && (g.dolu[cj * nx + ni] || g.dolu[nj * nx + ci])) continue;   // köşe kesilmez
        const v = gS[c] + m; if (v < gS[n]) { gS[n] = v; geldi[n] = c; it(n, v + tah(n)); }
      }
    }
    if (!bulundu) return null;
    const hucre = []; for (let c = h; c >= 0; c = geldi[c]) hucre.push({ x: g.x0 + (c % nx + 0.5) * IZ, z: g.z0 + (((c / nx) | 0) + 0.5) * IZ });
    hucre.reverse();
    const nok = [a, ...hucre, b], out = [a];   // ip germe: görülebilen en uzak noktaya atla
    let i = 0;
    while (i < nok.length - 1) {
      let j = nok.length - 1;
      while (j > i + 1 && !gorus(nok[i], nok[j], i === 0 || j === nok.length - 1 ? 0.35 : 0)) j--;
      out.push(nok[j]); i = j;
    }
    return out.slice(1, -1);
  }
  function temizle(yol) {   // yolun engel kesen parçalarını dolanarak yeniden kurar
    if (!IZG || yol.length < 2) return yol;
    yol = yol.filter((p, i) => i === 0 || i === yol.length - 1 || bosMu(p.x, p.z));   // engelin içine düşen ara noktayı at
    const out = [yol[0]];
    for (let i = 0; i + 1 < yol.length; i++) {
      const a = yol[i], b = yol[i + 1];
      if (!gorus(a, b, 0.35)) {
        const anahtar = `${a.x.toFixed(2)},${a.z.toFixed(2)}>${b.x.toFixed(2)},${b.z.toFixed(2)}`;
        let ara = IZG.onbellek.get(anahtar);
        if (ara === undefined) { ara = aYildiz(a, b) || []; IZG.onbellek.set(anahtar, ara); }
        out.push(...ara);
      }
      out.push(b);
    }
    return out;
  }

  /* ---------------- kişinin o andaki durumu (zamandan hesaplanır: sahneye sonradan gelen de doğru anı görür) ---------------- */
  const _q = Object.assign({}, P.AYAKTA), _q2 = Object.assign({}, P.AYAKTA);
  function yolda(yol, t, hiz) {   // yol üzerinde t saniye yürümüş kişinin konumu ve yönü; bitti mi
    let kalan = t * hiz;
    for (let i = 0; i + 1 < yol.length; i++) {
      const a = yol[i], b = yol[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L < 1e-3) continue;
      if (kalan <= L) { const f = kalan / L; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: Math.atan2(b.x - a.x, b.z - a.z), bitti: false }; }
      kalan -= L;
    }
    const s = yol[yol.length - 1], o = yol[yol.length - 2] || s;
    return { x: s.x, z: s.z, yaw: Math.atan2(s.x - o.x, s.z - o.z), bitti: true };
  }
  function yolUzun(yol) { let L = 0; for (let i = 0; i + 1 < yol.length; i++) L += Math.hypot(yol[i + 1].x - yol[i].x, yol[i + 1].z - yol[i].z); return L; }
  function yurumePozu(t, h) {
    const f = Math.sin(t * 6.2 * h), g = Math.max(0, Math.sin(t * 6.2 * h + 1.4));
    Object.assign(_q, P.AYAKTA);
    _q.th = 0; _q.uaL = -16 * f; _q.uaR = 16 * f; _q.faL = _q.uaL + 10; _q.faR = _q.uaR + 10;
    // bacaklar: kalçadan salınım, öndeki diz hafif kırık
    _q.thL = 20 * f; _q.thR = -20 * f;
    _q.shL = _q.thL - 28 * g; _q.shR = _q.thR - 28 * Math.max(0, -Math.sin(t * 6.2 * h + 1.4));
    return _q;
  }
  // programın t anındaki duruşu
  function programPozu(prog, t, hedef) {
    if (t <= 0) return Object.assign(hedef, prog[0][0]);
    let bas = 0, onceki = prog[0][0];
    for (let i = 0; i < prog.length; i++) {
      const [poz, sure] = prog[i], gecis = 1.1;
      if (t < bas + gecis) return karistir(onceki, poz, yumusak((t - bas) / gecis), hedef);
      if (t < bas + gecis + sure) return Object.assign(hedef, poz);
      bas += gecis + sure; onceki = poz;
    }
    return Object.assign(hedef, onceki);
  }

  function durumHesapla(k, ak, t) {
    // döner: { x, z, yaw, poz, gorunur, y }
    const d = { x: 0, z: 0, y: 0, yaw: Y.kible, poz: null, gorunur: true, yurur: false };
    if (k.rol === 'imam') {
      const gelis = ak.K - 260, yol = Y.imamYol || (Y.imamYol = temizle([Y.kapiIc, { x: Y.KB.x0 - 0.9, z: Y.cz + 0.6 }, { x: Y.I0 + 2.0, z: Y.cz + 0.6 }, Y.imam]));
      if (ak.ad === 'cuma') {   // cuma: hatip minberde hutbe okur, sonra mihraba geçer
        const hBas = ak.K - 15 * 60;
        if (t < hBas - 60) { d.gorunur = false; return d; }
        if (t < ak.K - 20) { d.x = Y.hatip.x; d.z = Y.hatip.z; d.y = Y.hatip.y; d.yaw = Math.PI / 2; d.poz = P.HUTBE; return d; }   // cemaate dönük
      } else if (t < gelis) { d.gorunur = false; return d; }
      const yt = t - (ak.ad === 'cuma' ? ak.K - 20 : gelis);
      const w = yolda(ak.ad === 'cuma' ? [Y.hatip, Y.minberAlt, { x: Y.minberAlt.x, z: Y.cz + 0.6 }, { x: Y.I0 + 2.0, z: Y.cz + 0.6 }, Y.imam] : yol, yt, 0.8);
      if (!w.bitti) { d.x = w.x; d.z = w.z; d.yaw = w.yaw; d.poz = yurumePozu(yt, 1); d.yurur = true; return d; }
      d.x = Y.imam.x; d.z = Y.imam.z;
      if (t < ak.farzBas) { d.poz = P.AYAKTA; return d; }
      if (t < ak.farzSon) { d.poz = programPozu(ak.imamP, t - ak.farzBas, _q2); return d; }
      if (t < ak.farzSon + 200) { d.poz = P.OTUR; return d; }
      if (t < ak.farzSon + 245) { d.poz = P.DUA; return d; }
      if (t < ak.farzSon + 250) { d.poz = P.OTUR; return d; }
      const ct = t - ak.farzSon - 250, w2 = yolda(yol.slice().reverse(), ct, 1.0);
      if (w2.bitti) { d.gorunur = false; return d; }
      d.x = w2.x; d.z = w2.z; d.yaw = w2.yaw; d.poz = yurumePozu(ct, 1); d.yurur = true; return d;
    }
    if (k.rol === 'muezzin') {
      d.x = Y.muezzin.x; d.z = Y.muezzin.z; d.y = Y.muezzin.y;
      if (t < ak.E - 60 || t > ak.farzSon + 260) { d.gorunur = false; return d; }
      if (t < ak.E + C.ezanSure(ak.ad)) { d.poz = t > ak.E ? P.EZAN : P.AYAKTA; return d; }
      if (t < ak.K) { d.poz = P.OTUR; return d; }
      if (t < ak.K + 28) { d.poz = P.EZAN; return d; }   // kamet
      if (t < ak.farzSon) { d.poz = programPozu(ak.imamP, t - ak.farzBas - 0.6, _q2); return d; }
      d.poz = t < ak.farzSon + 200 ? P.OTUR : P.DUA; return d;
    }
    // cemaat
    if (!k.yolDis) {
      k.yolDis = disYol(k.abd); k.yolIc = temizle(icYol(k.yer, k.kadin));
      k.yol1 = temizle(k.abd ? k.yolDis.slice(0, 6) : k.yolDis); k.yol2 = k.abd ? temizle(k.yolDis.slice(5)) : null;
      k.abdestSure = k.abd ? 70 + rnd() * 40 : 0;
    }
    let t0 = t - k.gel;
    if (t0 < 0) { d.gorunur = false; return d; }
    const h = k.hiz;
    // 1) bahçeden avluya ve (varsa) abdestliğe
    const dis1 = k.yol1;
    const s1 = yolUzun(dis1) / h;
    if (t0 < s1) { const w = yolda(dis1, t0, h); return Object.assign(d, { x: w.x, z: w.z, yaw: w.yaw, poz: yurumePozu(t0, h), yurur: true }); }
    t0 -= s1;
    if (k.abd) {
      if (t0 < k.abdestSure) { const ph = Math.sin(t0 * 1.3) * 0.5 + 0.5; Object.assign(_q2, P.ABDEST); _q2.uaL += ph * 16; _q2.faL += ph * 50 - 20; _q2.uaR += (1 - ph) * 16; _q2.faR += (1 - ph) * 50 - 20; return Object.assign(d, { x: k.abd.x, z: k.abd.z, yaw: k.abd.yaw, poz: _q2 }); }
      t0 -= k.abdestSure;
      const dis2 = k.yol2, s2 = yolUzun(dis2) / h;
      if (t0 < s2) { const w = yolda(dis2, t0, h); return Object.assign(d, { x: w.x, z: w.z, yaw: w.yaw, poz: yurumePozu(t0, h), yurur: true }); }
      t0 -= s2;
    }
    // 2) ayakkabıları çıkarıp içeri, saftaki yerine
    if (t0 < 6) return Object.assign(d, { x: Y.kapiDis.x - 0.4, z: Y.kapiDis.z + 1.0, yaw: Math.PI / 2, poz: Object.assign(_q2, P.AYAKTA, { to: 38, hd: 50 }) });
    t0 -= 6;
    const yi = k.yolIc, s3 = yolUzun(yi) / h;
    const iceri = { x: Y.kapiDis.x, z: Y.kapiDis.z };
    if (t0 < 1.8) { const w = yolda([iceri, Y.kapiIc], t0, h); return Object.assign(d, { x: w.x, z: w.z, yaw: w.yaw, poz: yurumePozu(t0, h), yurur: true }); }
    t0 -= 1.8;
    if (t0 < s3) { const w = yolda(yi, t0, h); return Object.assign(d, { x: w.x, z: w.z, yaw: w.yaw, poz: yurumePozu(t0, h), yurur: true }); }
    const varis = t - t0 + s3;   // yerine vardığı an (mutlak)
    d.x = k.yer.x; d.z = k.yer.z;
    // 3) kamete kadar: vakit girmişse ilk sünnet (tek başına), sonra oturup bekleme
    const pl = ak.plan;
    if (t < ak.K) {
      if (!k.onceP && pl.onceS) { k.onceP = namazProgrami(pl.onceS, k.kadin, true); k.onceT = Math.max(varis + 4, ak.E + C.ezanSure(ak.ad) + rnd() * 20); }
      if (k.onceP && t >= k.onceT && t < k.onceT + programSure(k.onceP) && k.onceT + programSure(k.onceP) < ak.K + 8) { d.poz = programPozu(k.onceP, t - k.onceT, _q2); return d; }
      d.poz = P.OTUR; return d;
    }
    // 4) kamet: ayağa kalkıp saf tutma; 5) farz (imamı biraz geriden izler)
    if (t < ak.farzBas + k.gecikme) { d.poz = t < ak.K + 6 + rnd() * 0 ? karistir(P.OTUR, P.AYAKTA, yumusak(Math.min(1, (t - ak.K) / 2.5)), _q2) : P.AYAKTA; return d; }
    const fp = k.kadin ? (k.farzP || (k.farzP = namazProgrami(FARZ[ak.ad], true))) : ak.imamP;
    if (t < ak.farzSon + k.gecikme) { d.poz = programPozu(fp, t - ak.farzBas - k.gecikme, _q2); return d; }
    // 6) tesbihat ve dua (erken kalkan az kişi hariç), son sünnet, çıkış
    let cikis = ak.farzSon + (k.erkenCik ? 20 : 250) + k.gecikme;
    if (t < cikis) { const tt = t - ak.farzSon; d.poz = tt > 200 && tt < 245 && !k.erkenCik ? P.DUA : P.OTUR; return d; }
    if (k.sonSunnet && !k.erkenCik) {
      if (!k.sonP) k.sonP = namazProgrami(pl.sonraS, k.kadin, true);
      const sS = programSure(k.sonP) + 2;
      if (t < cikis + sS) { d.poz = programPozu(k.sonP, t - cikis - 2, _q2); return d; }
      cikis += sS;
    }
    const ct = t - cikis;
    const geri = k.yolGeri || (k.yolGeri = yi.slice().reverse().concat(temizle([iceri, Y.kapiDis, { x: Y.sadirvan.x - 3.4, z: Y.cz - 3.6 }, { x: Y.sadirvan.x + 3.4, z: Y.cz - 3.6 }, Y.avluIc, Y.avluGiris, Y.bahceKapi, Y.disari])));
    const w = yolda(geri, ct, h);
    if (w.bitti) { d.gorunur = false; return d; }
    return Object.assign(d, { x: w.x, z: w.z, yaw: w.yaw, poz: yurumePozu(ct, h), yurur: true });
  }

  /* ---------------- vakit dışında: camide tek tük kişiler (Kur'an okuyan, nafile kılan) ---------------- */
  let tekler = null;
  function tekleriKur() {
    tekler = [];
    const a = kisiYap('erkek'); a.rol = 'okuyan'; a.yer = { x: Y.I0 + 3.3, z: Y.cz + 8.5 }; tekler.push(a);
    const b = kisiYap('erkek'); b.rol = 'nafile'; b.yer = { x: Y.saflar[2].x, z: Y.cz - 2.6 }; b.prog = namazProgrami(2, false, true); tekler.push(b);
    const c = kisiYap('kadin'); c.rol = 'nafile'; c.yer = { x: Y.kadinSaf[0].x, z: Y.kadinSaf[0].yer[2] }; c.prog = namazProgrami(2, true, true); tekler.push(c);
  }
  function tekDurum(k, s) {
    if (k.rol === 'vitrin') return { x: k.yer.x, z: k.yer.z, y: 0, yaw: k.yaw ?? Y.kible, poz: P[k.pozAd], gorunur: true };
    const d = { x: k.yer.x, z: k.yer.z, y: 0, yaw: Y.kible, poz: P.OTUR, gorunur: true };
    const dk = s.sn / 60, v = bugunVakit();
    if (dk < v.imsak - 30 || dk > v.yatsi + 60) { d.gorunur = false; return d; }   // gece cami kapalı
    if (k.rol === 'okuyan') { Object.assign(_q2, P.OTUR, { hd: 34, to: 8 }, kol(30, 70, 10, 30)); d.poz = _q2; return d; }
    const dong = programSure(k.prog) + 260, t = s.sn % dong;
    if (t > programSure(k.prog)) { d.poz = P.OTUR; return d; }
    d.poz = programPozu(k.prog, t, _q2); return d;
  }

  /* ---------------- ezan ve kamet ekranı ---------------- */
  C.ezanSure = (ad) => EZAN.filter((s) => !s[2] || s[2] === ad).length * EZAN_SATIR;
  let ezanSes = null, ezanKapali = '';
  function ezanPaneli() {
    if (G.ezanDiv) return G.ezanDiv;
    const d = document.createElement('div'); d.id = 'ezanPanel'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
    d.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:40;max-width:min(560px,92vw);padding:10px 40px 12px 18px;border-radius:12px;background:rgba(10,24,36,.86);color:#f4ead2;font:500 15px/1.4 Onest,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);border:1px solid rgba(232,199,102,.5);text-align:center;pointer-events:auto;display:none';
    d.innerHTML = '<div class="ez-b" style="font-weight:700;color:#e8c766;letter-spacing:.04em;font-size:13px;text-transform:uppercase"></div><div class="ez-s" style="font-size:20px;font-weight:700;margin-top:2px"></div><div class="ez-a" style="opacity:.85"></div><button type="button" aria-label="Ezan panelini kapat" style="position:absolute;right:8px;top:6px;background:none;border:0;color:#f4ead2;font-size:20px;cursor:pointer">×</button>';
    d.querySelector('button').onclick = () => { ezanKapali = G.ezanAnahtar || 'x'; d.style.display = 'none'; };
    document.body.appendChild(d); G.ezanDiv = d; return d;
  }
  function ezanGuncelle(ak, t) {
    const d = ezanPaneli();
    let goster = false, bas = '', s = '', a = '';
    if (ak) {
      const sure = C.ezanSure(ak.ad), satirlar = EZAN.filter((x) => !x[2] || x[2] === ak.ad);
      if (t >= ak.E && t < ak.E + sure) {
        const i = Math.min(satirlar.length - 1, Math.floor((t - ak.E) / EZAN_SATIR));
        goster = true; bas = `${NAMAZ_AD[ak.ad]} ezanı okunuyor`; s = satirlar[i][0]; a = satirlar[i][1];
        G.ezanAnahtar = ak.ad + ak.E;
      } else if (t >= ak.K && t < ak.K + 28) {
        goster = true; bas = 'Kamet getiriliyor'; s = 'Kad kâmeti\'s-salâh'; a = 'Namaz başlıyor: cemaat saf tutar'; G.ezanAnahtar = 'k' + ak.K;
      } else if (ak.ad === 'cuma' && t >= ak.K - 15 * 60 && t < ak.K - 20) {
        goster = true; bas = 'Cuma hutbesi'; s = 'Cemaat hutbeyi sessizce dinler'; a = 'Hatip minberde; konuşulmaz, dron uçurulmaz'; G.ezanAnahtar = 'h' + ak.K;
      }
    }
    C.sessiz = goster;
    if (goster && ezanKapali !== G.ezanAnahtar) {
      d.style.display = 'block';
      d.querySelector('.ez-b').textContent = bas; d.querySelector('.ez-s').textContent = s; d.querySelector('.ez-a').textContent = a;
    } else d.style.display = 'none';
    // ezan sesi (onaylı kayıt varsa): şehirde mesafeyle kısılır
    const url = ak && C.SES[ak.ad === 'cuma' ? 'ogle' : ak.ad];
    if (url && t >= ak.E && t < ak.E + C.ezanSure(ak.ad)) {
      if (!ezanSes || ezanSes.dataset.k !== String(ak.E)) { try { ezanSes = new Audio(url); ezanSes.dataset.k = String(ak.E); ezanSes.currentTime = Math.max(0, t - ak.E); ezanSes.play().catch(() => {}); } catch (e) { ezanSes = null; } }
      if (ezanSes && window.uc) { const m = Math.hypot(uc.poz.x - Y.cz * 0 - G.cami.harim.cx, uc.poz.z - Y.cz); ezanSes.volume = Math.max(0.15, Math.min(1, 60 / (m + 20))); }
    } else if (ezanSes) { ezanSes.pause(); ezanSes = null; }
  }

  /* ---------------- her kare ---------------- */
  const _m = new THREE.Matrix4(), _r = new THREE.Color();
  let sayac = 0, aktif = null;
  C.adim = function (dt, kamera) {
    if (!G) return;
    sayac++;
    const s = simdi();
    if (sayac % 30 === 1) panoCiz();
    const ak = aktifVakit();
    if (ak && (!aktif || aktif.E !== ak.E || aktif.ad !== ak.ad)) { aktif = ak; etkinlikKur(aktif); }
    if (!ak && aktif) { aktif = null; G.kisiler = []; }
    ezanGuncelle(aktif, s.sn);
    // şehir sesi için: vakit dışında Kur'an okuyan kişinin yeri (sehir-ses.js tilaveti oradan çalar)
    if (!tekler && Y) tekleriKur();
    C.okuyan = null;
    if ((!aktif || C.vitrinde) && tekler) { const d = tekDurum(tekler[0], s); if (d.gorunur) C.okuyan = { x: d.x, y: yerY(d.x, d.z) + 0.9, z: d.z }; }
    // uzaktan bakılırken seyrek güncelle
    const uzak = kamera ? Math.hypot(kamera.position.x - G.cami.harim.cx, kamera.position.z - Y.cz) : 0;
    const gorunsun = uzak < 260;
    for (const ad in G.im) G.im[ad].visible = gorunsun;
    if (!gorunsun || (uzak > 90 && sayac % 3)) return;
    if (!tekler) tekleriKur();
    const sayim = {}; for (const ad in G.im) sayim[ad] = 0;
    const kisiler = aktif && !C.vitrinde ? G.kisiler : tekler;
    G.aktifler = [];
    for (const k of kisiler) {
      const d = aktif && !C.vitrinde ? durumHesapla(k, aktif, s.sn) : tekDurum(k, s);
      if (!d.gorunur || !d.poz) continue;
      R.kok.position.set(d.x, d.y || yerY(d.x, d.z), d.z);
      R.kok.rotation.set(0, d.yaw, 0);
      const q = d.poz;
      if (q.thL !== undefined && d.yurur) { poza(R, Object.assign(_q, q), k.olcek); R.kL.rotation.x = -q.thL * rad; R.kR.rotation.x = -q.thR * rad; R.dzL.rotation.x = -(q.shL - q.thL) * rad; R.dzR.rotation.x = -(q.shR - q.thR) * rad; R.bL.rotation.x = q.shL * rad; R.bR.rotation.x = q.shR * rad; }
      else poza(R, q, k.olcek);
      R.kok.updateMatrixWorld(true);
      for (const p of PARCA) {
        if (p.bsl && p.bsl !== k.bsl) continue;
        if (p.cubbe && !k.cubbe) continue;
        const m = G.im[p.ad], i = sayim[p.ad]++;
        _m.multiplyMatrices(R[p.kemik].matrixWorld, p.of); m.setMatrixAt(i, _m);
        m.setColorAt(i, _r.set(k.renk[p.renk] || '#ffffff'));
      }
      G.aktifler.push({ x: d.x, z: d.z, y: R.kok.position.y, h: 1.75 * k.olcek });
    }
    for (const ad in G.im) { const m = G.im[ad]; m.count = sayim[ad]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  };
  function icerdeMi(x, z) { return x > Y.I0 - 0.2 && x < Y.I1 + 0.2 && z > Y.J0 && z < Y.J1; }
  // ayağın bastığı yer: minber basamakları, cami kaidesi (harim, avlu: 0,42 m), bahçe
  function yerY(x, z) {
    const m = Y.mb;
    if (z > m.z0 && z < m.z1 && x > m.xB + 1.4 && x < m.xB + 1.4 + m.n * m.ad) { const i = m.n - 1 - Math.floor((x - m.xB - 1.4) / m.ad); return m.YZ + (i + 1) * m.yh; }
    const k = Y.kaide;
    if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) return Y.YZ;
    return Y.zemin;
  }

  /* ---------------- saygı: dron insanların yakınına giremez ---------------- */
  let _uyari = -1e9;
  C.uzakTut = function (p, hiz, rD, bildir, zaman) {
    if (!G || !G.aktifler) return;
    // her kişiden uzaklaştıran itişler toplanır; iki kişinin arasında kalınırsa (itişler birbirini götürürse) yana çekilir
    let sx = 0, sz = 0, enPay = 0, ilkX = 0, ilkZ = 0;
    for (const a of G.aktifler) {
      const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1e-6, R2 = 1.6 + rD;
      if (d > R2 || p.y > a.y + a.h + 1.2) continue;
      const pay = R2 - d, nx = dx / d, nz = dz / d;
      sx += nx * pay; sz += nz * pay;
      if (pay > enPay) { enPay = pay; ilkX = nx; ilkZ = nz; }
    }
    if (enPay <= 0) return;
    let L = Math.hypot(sx, sz);
    if (L < enPay * 0.5) { sx = -ilkZ * enPay; sz = ilkX * enPay; L = enPay; }   // sıkıştı: yana
    const nx = sx / L, nz = sz / L, it = Math.min(L, enPay * 1.5);
    p.x += nx * it * 0.6; p.z += nz * it * 0.6;
    const vn = hiz.x * nx + hiz.z * nz; if (vn < 0) { hiz.x -= vn * nx * 1.2; hiz.z -= vn * nz * 1.2; }
    if (zaman - _uyari > 8) { _uyari = zaman; bildir('İnsanlara yaklaşma: dron insanların yakınından ve üstünden uçmaz, namaz kılanlar rahatsız edilmez.', 2600); }
  };

  // geliştirici aracı (konsoldan CEMAAT.vitrin(['KIYAM','RUKU'], x, z)): duruşları yan yana dizer
  C.vitrin = function (adlar, x0, z0, tur, dx = 1.7, dz = 0) {
    tekler = adlar.map((ad, i) => { const k = kisiYap(tur || 'erkek'); k.rol = 'vitrin'; k.pozAd = ad; k.yaw = -Math.PI / 2; k.yer = { x: x0 + i * dx, z: z0 + i * dz }; return k; });
    C.vitrinde = true;
  };
  /* Maket İstanbul'daki camiler için figür çizici: aynı iskelet, parçalar ve duruşlar; kişiler dünya koordinatında verilir.
     liste: [{ k: kisiYap(..), x, y, z, yaw, poz, s (ölçek çarpanı), yurur }] */
  C.figurCizici = function (grup, maks) {
    parcalariTanimla();
    const rig = iskeletKur(), im = {}, _mm = new THREE.Matrix4(), _c = new THREE.Color();
    for (const p of PARCA) {
      const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: p.ad === 'bas' || p.ad.startsWith('el') ? 0.7 : 0.88 });
      const m = new THREE.InstancedMesh(p.geo, mat, maks); m.frustumCulled = false;
      m.setColorAt(0, new THREE.Color('#ffffff')); m.count = 0;
      m.userData.cemaat = true; grup.add(m); im[p.ad] = m;
    }
    return {
      im,
      gorunur(v) { for (const ad in im) im[ad].visible = v; },
      ciz(liste) {
        const say = {}; for (const ad in im) say[ad] = 0;
        for (const d of liste) {
          const q = d.poz, k = d.k;
          rig.kok.position.set(d.x, d.y, d.z); rig.kok.rotation.set(0, d.yaw, 0);
          poza(rig, q, k.olcek * (d.s || 1));
          if (d.yurur && q.thL !== undefined) { rig.kL.rotation.x = -q.thL * rad; rig.kR.rotation.x = -q.thR * rad; rig.dzL.rotation.x = -(q.shL - q.thL) * rad; rig.dzR.rotation.x = -(q.shR - q.thR) * rad; rig.bL.rotation.x = q.shL * rad; rig.bR.rotation.x = q.shR * rad; }
          rig.kok.updateMatrixWorld(true);
          for (const p of PARCA) {
            if (p.bsl && p.bsl !== k.bsl) continue;
            if (p.cubbe && !k.cubbe) continue;
            const i = say[p.ad]; if (i >= maks) continue; say[p.ad]++;
            const m = im[p.ad];
            _mm.multiplyMatrices(rig[p.kemik].matrixWorld, p.of); m.setMatrixAt(i, _mm);
            m.setColorAt(i, _c.set(k.renk[p.renk] || '#ffffff'));
          }
        }
        for (const ad in im) { const m = im[ad]; m.count = say[ad]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      },
    };
  };
  C.P = P; C._ic = { iskeletKur, poza, BOY, aktifler: () => G && G.aktifler, kisiler: () => G && G.kisiler, Y: () => Y, icYol, disYol, temizle, bosMu };
  window.CEMAAT = C;
  // Maket İstanbul açılınca CEMAAT kapatılır (orada şehir camisi yok); vakit hesabı ve figürler bu çekirdekten kullanılır
  window.CEMAAT_CEKIRDEK = { vakitHesapla, simdi, P, kisiYap, namazProgrami, programSure, programPozu, yurumePozu, karistir, yumusak,
    EZAN, EZAN_SATIR, NAMAZ_AD, PLAN, FARZ, ezanSure: C.ezanSure, figurCizici: C.figurCizici, tohum: (t) => { tohum = t; } };
})();
