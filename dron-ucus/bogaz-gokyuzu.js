/* Boğaz gezintisinin göğü: İstanbul'un o anki saati ve havası (bogaz-gezintisi.js kullanır).
   Kullanıcı, 28 Ara 2026: "o anki saat neyse, gündüzse gündüz, gecese gece otomatik açılsın. Ondan sonra gezinti yapan kişi isteğe
   bağlı zamanı değiştirebilsin ... o anda İstanbul'da hava nasılsa, atmosfer nasılsa ona göre bir açılış olsun."

   SAAT: izleyen nerede olursa olsun saat İstanbul'undur (UTC+3, yaz saati yok). Güneşin ve ayın yönü 41,05° K, 29,03° D için gök
   hesabıyla bulunur (Astronomical Almanac'ın düşük duyarlıklı formülleri, hata ~0,3°). Işık, simülatörün üç hazır hâli (gündüz, gün
   batımı, akşam) arasında güneşin yüksekliğine göre karışır; akşam ışıkları güneş ufkun altına inince yanar.
   HAVA: Open-Meteo'nun herkese açık hizmetinden okunur (anahtar ve hesap yok, ticari olmayan kullanım ücretsiz, CC BY 4.0: kaynağı
   ekranda yazar). İstekte yalnız İstanbul'un sabit koordinatı vardır; izleyenin konumu ya da başka bilgisi gönderilmez. Yanıt gelmezse
   ya da gecikirse hava açık sayılır, gezinti beklemez. Bulut, yağmur, kar ve sis görüntüyü örtmeyecek kadar hafif çizilir. */
(function () {
  'use strict';
  const H = { hava: null, hazir: false };
  window.BOGAZ_GOK = H;
  const ENLEM = 41.05, BOYLAM = 29.03, RD = Math.PI / 180, GUN = 864e5, SAAT3 = 3 * 36e5;
  const sinir = (u, a, b) => (u < a ? a : u > b ? b : u), yumus = (u) => { u = sinir(u, 0, 1); return u * u * (3 - 2 * u); }, ara = (a, b, k) => a + (b - a) * k;

  /* ---------------- GÜNEŞ VE AY ---------------- */
  function yatay(ra, dec, d) {   // gök koordinatı → yükseklik ve yön (kuzeyden doğuya, derece)
    const gmst = (18.697374558 + 24.06570982441908 * d) * 15, ha = (gmst + BOYLAM) * RD - ra, f = ENLEM * RD;
    const yuk = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(ha));
    const az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.sin(f) * Math.cos(ha));
    return { yuk: yuk / RD, az: ((az / RD) % 360 + 360) % 360 };
  }
  const ekvator = (lam, bet, d) => { const e = (23.439 - 4e-7 * d) * RD; return [Math.atan2(Math.sin(lam) * Math.cos(e) - Math.tan(bet) * Math.sin(e), Math.cos(lam)), Math.asin(Math.sin(bet) * Math.cos(e) + Math.cos(bet) * Math.sin(e) * Math.sin(lam))]; };
  const gunSay = (ms) => ms / GUN + 2440587.5 - 2451545;
  function gunesLam(d) { const g = (357.529 + 0.98560028 * d) * RD; return (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RD; }
  H.gunes = (ms) => { const d = gunSay(ms), [ra, dec] = ekvator(gunesLam(d), 0, d); return yatay(ra, dec, d); };
  H.ay = (ms) => {
    const d = gunSay(ms), T = d / 36525, s = (a, b) => Math.sin((a + b * T) * RD);
    const lam = (218.32 + 481267.881 * T + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03)) * RD;
    const bet = (5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21)) * RD;
    const [ra, dec] = ekvator(lam, bet, d), y = yatay(ra, dec, d);
    y.evre = (((lam - gunesLam(d)) / (2 * Math.PI)) % 1 + 1) % 1; return y;   // 0 yeni ay, 0,25 ilk dördün, 0,5 dolunay
  };
  const yonVek = (q, enAz, v) => { const h = Math.max(enAz, q.yuk) * RD, a = q.az * RD; return v.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); };   // x doğu, z güney

  /* ---------------- SANAL SAAT ----------------
     secim: 'simdi' gerçek saati izler; öbürleri bugünün o saatine gider. Geçişte saat hızla akar, güneş yolu boyunca kayar. */
  const geceYarisi = () => Math.floor((Date.now() + SAAT3) / GUN) * GUN - SAAT3;
  function hedefSaat(secim) {
    if (secim === 'simdi') return Date.now();
    const g0 = geceYarisi();
    if (secim === 'gece') return g0 + 21.5 * 36e5;
    let en = null; for (let dk = 11 * 60; dk < 21 * 60; dk += 2) { const t = g0 + dk * 6e4, h = H.gunes(t).yuk; if (secim === 'gunduz') { if (!en || h > en.h) en = { t, h }; } else if (h < 4 && dk > 13 * 60) return t; }
    return en ? en.t : g0 + 13 * 36e5;
  }
  let secim = 'simdi', saat = Date.now(), gecis = null;
  H.secim = () => secim; H.saat = () => saat;
  H.sec = function (s, aninda) { secim = s; const hedef = hedefSaat(s); if (aninda) { saat = hedef; gecis = null; return; } gecis = { bas: saat, son: hedef, t: 0, sure: 5 }; };
  H.saatYazi = (ms) => { const d = new Date((ms == null ? saat : ms) + SAAT3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };

  /* ---------------- HAVA ---------------- */
  const KOD = [[0, 'açık'], [1, 'az bulutlu'], [2, 'parçalı bulutlu'], [3, 'bulutlu'], [48, 'sisli'], [57, 'çiseliyor'], [67, 'yağmurlu'], [77, 'kar yağışlı'], [82, 'sağanak yağışlı'], [86, 'kar yağışlı'], [99, 'gök gürültülü sağanak']];
  function cevir(c) {   // hizmetin yanıtı → çizimde kullanılan dört sayı (0-1) ve bir söz
    const k = +c.weather_code, kar = (k >= 71 && k <= 77) || k === 85 || k === 86, yagmur = (k >= 51 && k <= 67) || (k >= 80 && k <= 82) || k >= 95;
    const guc = { 51: 0.25, 53: 0.35, 55: 0.5, 56: 0.3, 57: 0.5, 61: 0.45, 63: 0.7, 65: 1, 66: 0.5, 67: 0.9, 71: 0.45, 73: 0.7, 75: 1, 77: 0.35, 80: 0.55, 81: 0.8, 82: 1, 85: 0.55, 86: 1, 95: 0.85, 96: 0.95, 97: 1, 99: 1 }[k] || 0;
    const bulut = sinir((+c.cloud_cover || 0) / 100, 0, 1);
    return { ad: (KOD.find(([n]) => k <= n) || KOD[3])[1], derece: Number.isFinite(+c.temperature_2m) ? Math.round(+c.temperature_2m) : null,
      bulut: kar || yagmur ? Math.max(0.85, bulut) : bulut, yagmur: yagmur ? guc : 0, kar: kar ? guc : 0, sis: k === 45 || k === 48 ? 1 : 0,
      ruzgar: sinir((+c.wind_speed_10m || 0) / 3.6, 0, 22), ryon: +c.wind_direction_10m || 0 };
  }
  H.cevir = cevir;
  const ACIK = { ad: '', derece: null, bulut: 0.35, yagmur: 0, kar: 0, sis: 0, ruzgar: 2, ryon: 45 };
  const DEPO = 'bogaz-hava-v1', ADRES = 'https://api.open-meteo.com/v1/forecast?latitude=' + ENLEM + '&longitude=' + BOYLAM + '&current=temperature_2m,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m';
  H.iste = function (bitti) {
    try { const e = JSON.parse(sessionStorage.getItem(DEPO) || 'null'); if (e && Date.now() - e.t < 9e5) { H.hava = cevir(e.c); bitti(); return; } } catch (e) { }
    if (typeof fetch !== 'function' || H.soruluyor) return; H.soruluyor = true;
    // harita kurulurken sayfa yavaş bilgisayarda 10-20 saniye meşgul kalır; süre kısa tutulursa gelmiş yanıt da iptal edilir
    const kes = typeof AbortController === 'function' ? new AbortController() : null, sure = setTimeout(() => { if (kes) kes.abort(); }, 40000);
    fetch(ADRES, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: kes ? kes.signal : undefined }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !j.current || !Number.isFinite(+j.current.weather_code)) return;
      H.hava = cevir(j.current); try { sessionStorage.setItem(DEPO, JSON.stringify({ t: Date.now(), c: j.current })); } catch (e) { } bitti();
    }).catch(() => { }).then(() => { H.soruluyor = false; clearTimeout(sure); });   // çevrimdışı ya da hizmet kapalı: açık havayla sürer
  };
  const h = Object.assign({}, ACIK);   // çizilen hava: gelen değere yumuşakça yaklaşır

  /* ---------------- IŞIK ---------------- */
  let L = null, taban = null, sonYaz = -1, sonImza = '';
  const _g = new THREE.Vector3(), _a = new THREE.Vector3(), _d = new THREE.Color();
  function kur() {   // zamanUygula'nın üç hâlini okur; sonra yalnız renk ve sayı karıştırılır, sahne yeniden kurulmaz
    if (typeof gokMat === 'undefined' || !gokMat) return false;
    const U = gokMat.uniforms, DU = ISTANBUL.denizU, R = {}, liste = [];
    const renk = (ad, r) => { const q = { r, oku: () => r.clone(), yaz: (v) => r.copy(v), kar: (a, b, k, c) => c.copy(a).lerp(b, k), c: new THREE.Color() }; liste.push(q); if (ad) R[ad] = q; };
    const sayi = (ad, n, alan) => { const q = { oku: () => n[alan], yaz: (v) => { n[alan] = v; }, kar: (a, b, k) => ara(a, b, k), c: 0 }; liste.push(q); if (ad) R[ad] = q; };
    renk('ust', U.ust.value); renk('alt', U.alt.value); renk('gunesRenk', U.gunesRenk.value); renk('ton', U.ton.value); renk('ufukRenk', U.ufukRenk.value); sayi('parla', U.parla, 'value'); sayi('pus', U.pus, 'value');
    renk('sis', sahne.fog.color); sayi('sisYakin', sahne.fog, 'near'); sayi('sisUzak', sahne.fog, 'far');
    if (hemiIsik) { sayi('hemi', hemiIsik, 'intensity'); renk('hemiUst', hemiIsik.color); renk('', hemiIsik.groundColor); }
    renk('gunes', gunes.color); sayi('gunesGuc', gunes, 'intensity');
    if (DU) { renk('dzGunes', DU.dzGunesRenk.value); renk('dzGok', DU.dzGok.value); }
    GECE.malz.forEach(([m]) => sayi('', m, 'emissiveIntensity'));
    for (const [ad, z] of [['g', 'gunduz'], ['b', 'gunbatimi'], ['n', 'aksam']]) { ayar.zaman = z; zamanUygula(); liste.forEach((q) => { q[ad] = q.oku(); }); }
    let dz = null; sahne.traverse((o) => { const m = o.material; if (!dz && m && m.isMeshStandardMaterial && m.customProgramCacheKey && m.customProgramCacheKey() === 'denizParilti') dz = { m, renk: m.color.clone(), puruz: m.roughness }; });
    L = { liste, R, U, DU, dz }; taban = 'aksam'; return true;
  }
  const griles = (c, k, parlak) => { const l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * parlak; _d.setRGB(l * 0.96, l * 0.99, l * 1.04); c.lerp(_d, k); };
  function uygula() {
    const G = H.gunes(saat), A = H.ay(saat), y = G.yuk;
    const wGun = yumus((y - 5) / 13), wGece = yumus((1.5 - y) / 8.5), gece = y < -2.2;
    H.gece = gece; H.wGece = wGece; H.gunesYuk = y;
    const yeniTaban = gece ? 'aksam' : 'gunduz';
    if (yeniTaban !== taban) { taban = yeniTaban; ayar.zaman = taban; zamanUygula(); }   // lambalar, pencereler, yıldızlar: açık ya da kapalı
    const { R, U, DU } = L;
    for (const q of L.liste) { let v = q.kar(q.b, q.g, wGun, q.c); if (typeof v === 'number') v = q.kar(v, q.n, wGece); else v.lerp(q.n, wGece); q.yaz(v); }
    // bulut: güneşi örter, renkleri griye çeker, gölgeyi yumuşatır
    const kapali = yumus((h.bulut - 0.45) / 0.5), kp = Math.max(kapali, h.sis * 0.9), gun = 1 - wGece;
    if (gokMat.userData.dokuHazir) U.dokuVar.value = ara(ara(0.6, 1, wGun), 0, wGece) * ara(0.45, 1, yumus(h.bulut / 0.5)) * (1 - 0.72 * kp);
    if (kp > 0.001) {
      const gs = ara(0.5, 1, gun); griles(U.ust.value, kp * 0.88 * gs, ara(1, 1.25, gun)); griles(U.alt.value, kp * 0.85 * gs, ara(1, 0.94, gun)); griles(U.ton.value, kp * 0.8, 0.86); griles(U.ufukRenk.value, kp * 0.8, 0.95);
      U.gunesRenk.value.multiplyScalar(1 - 0.94 * kp); U.parla.value *= 1 - 0.85 * kp; U.pus.value *= 1 - 0.6 * kp;
      griles(sahne.fog.color, kp * 0.85 * gs, 0.97); gunes.intensity *= 1 - ara(0.3, 0.68, gun) * kp; griles(gunes.color, kp * 0.7, 1); if (hemiIsik) { hemiIsik.intensity *= 1 + kp * (0.12 * gun + 0.3 * wGece); griles(hemiIsik.color, kp * 0.6, 1); }
      if (DU) { DU.dzGunesRenk.value.multiplyScalar(1 - 0.9 * kp); griles(DU.dzGok.value, kp * 0.8, 0.95); }
    }
    if (L.dz) { const q = L.dz, a = Math.max(h.yagmur, h.kar, h.sis * 0.8); q.m.color.copy(q.renk).lerp(_d.set('#dcc0a6'), kp * 0.85).multiplyScalar(1 - 0.12 * a * kp); q.m.roughness = ara(q.puruz, Math.max(q.puruz, 0.72), kp); }   // kapalı havada deniz kurşuniye döner, güneş yolu silinir
    // yağış ve sis: görüş kısalır ama Boğaz'ın iki kıyısı (150-250 birim) hep seçilir
    const yagis = Math.max(h.yagmur, h.kar);
    if (yagis > 0.01 || h.sis > 0.01) { const f = sahne.fog; f.far = ara(ara(f.far, 850, yagis * 0.85), 560, h.sis); f.near = ara(ara(f.near, 60, yagis * 0.8), 30, h.sis); U.pus.value = Math.max(U.pus.value, 0.75 * Math.max(h.sis, yagis * 0.5)); U.ufukRenk.value.lerp(sahne.fog.color, Math.max(h.sis, yagis * 0.6)); }
    // TCG Anadolu gece güverte ışıklarıyla aydınlanmış gibi: koyu denizde seçilsin
    const an = window.IST_DENIZ && IST_DENIZ.TIPLER && IST_DENIZ.TIPLER.anadolu; if (an) an.im.material.color.setScalar(1 + wGece * (1.3 + 0.9 * kp));
    // ışığın yönü: gündüz güneş, gece ay (ay yoksa yüksekten soluk ışık); gölgeler aşırı uzamasın diye en az 9°
    yonVek(G, 9, _g); if (A.yuk > 4) yonVek(A, 22, _a); else _a.set(0.42, 0.85, 0.3).normalize();
    _g.lerp(_a, yumus((-1.5 - y) / 4)).normalize(); GUNES_OFS.copy(_g).multiplyScalar(70);
    U.gunesYon.value.copy(yonVek(G, -30, _g)); if (DU) DU.dzGunes.value.copy(gece ? _a : yonVek(G, 1.5, _g));
    ayYaz(A, wGece, kp); if (yildizlar) yildizlar.material.opacity = 0.85 * (1 - kp);   // kapalı gökte yıldız görünmez
  }

  /* ay: gerçek yönünde ve evresinde, küçük bir resim (gök kubbesiyle birlikte kamerayı izler) */
  let aySp = null, ayEvre = -1;
  function ayYaz(A, w, kp) {
    if (!aySp) { const c = document.createElement('canvas'); c.width = c.height = 256; const d = new THREE.CanvasTexture(c); aySp = new THREE.Sprite(new THREE.SpriteMaterial({ map: d, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); aySp.scale.setScalar(120); aySp.userData.c = c; aySp.visible = false; sahne.add(aySp); }
    if (Math.abs(ayEvre - A.evre) > 0.004) {
      ayEvre = A.evre; const c = aySp.userData.c; c.width = 256; ayCiz(c, A.evre); aySp.material.map.needsUpdate = true;
    }
    yonVek(A, -30, _a); aySp.userData.yon = _a.clone(); aySp.material.opacity = w * (1 - 0.85 * kp); aySp.visible = w > 0.15 && A.yuk > -1.5;
  }
  function ayCiz(c, e) {
    const x = c.getContext('2d'), M = 128, r = 26, cs = Math.cos(2 * Math.PI * e), s = e < 0.5 ? 1 : -1, parlak = (1 - cs) / 2;
    const hl = x.createRadialGradient(M, M, r * 0.8, M, M, M); hl.addColorStop(0, `rgba(205,216,245,${0.3 * parlak})`); hl.addColorStop(1, 'rgba(205,216,245,0)'); x.fillStyle = hl; x.fillRect(0, 0, 256, 256);
    x.save(); x.beginPath();
    for (let i = 0; i <= 30; i++) { const a = -Math.PI / 2 + i / 30 * Math.PI; x.lineTo(M + s * r * Math.cos(a), M + r * Math.sin(a)); }
    for (let i = 30; i >= 0; i--) { const a = -Math.PI / 2 + i / 30 * Math.PI; x.lineTo(M + s * r * cs * Math.cos(a), M + r * Math.sin(a)); }
    x.closePath(); x.fillStyle = '#fbf6e6'; x.fill(); x.clip(); x.fillStyle = 'rgba(150,146,128,.4)';
    for (const [mx, my, rx, ry] of [[-0.28, -0.22, 0.3, 0.2], [0.12, -0.32, 0.2, 0.14], [0.3, 0.04, 0.17, 0.22], [-0.1, 0.18, 0.26, 0.15]]) { x.beginPath(); x.ellipse(M + mx * r, M + my * r, rx * r, ry * r, 0.3, 0, 7); x.fill(); }
    x.restore();
  }

  /* ---------------- YAĞMUR VE KAR ----------------
     Kameranın çevresinde 44 birimlik bir kutu; damlaların yeri ekran kartında hesaplanır (işlemci her karede yalnız birkaç sayı yazar). */
  let damla = null, tane = null; const KUTU = 44;
  const ORTAK = `uniform float t; uniform vec3 kam, ruz; uniform float hiz, guc; const float K = ${KUTU}.0;
    vec3 yer(vec3 p, float s) { vec3 q = p * K + vec3(ruz.x, -hiz, ruz.z) * t * s; return mod(q - kam, K) - 0.5 * K + kam; }`;
  function yagisKur() {
    const mobil = Math.min(innerWidth, innerHeight) < 560, N = mobil ? 1500 : 2800, P = new Float32Array(N * 6), S = new Float32Array(N * 4), u = () => ({ t: { value: 0 }, kam: { value: new THREE.Vector3() }, ruz: { value: new THREE.Vector3() }, hiz: { value: 30 }, guc: { value: 0 }, renk: { value: new THREE.Color('#dfe8f2') }, olc: { value: 400 } });
    for (let i = 0; i < N; i++) { const a = Math.random(), b = Math.random(), c = Math.random(), s = 0.8 + Math.random() * 0.4; for (let k = 0; k < 2; k++) { P.set([a, b, c], i * 6 + k * 3); S.set([k, s], i * 4 + k * 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ek', new THREE.BufferAttribute(S, 2));
    damla = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u(), transparent: true, depthWrite: false,
      vertexShader: ORTAK + ' attribute vec2 ek; varying float vA; void main(){ vec3 p = yer(position, ek.y); p += normalize(vec3(ruz.x, -hiz, ruz.z)) * ek.x * -1.15; vec4 mv = viewMatrix * vec4(p, 1.0); float uz = -mv.z; vA = guc * smoothstep(1.2, 4.0, uz) * (1.0 - smoothstep(14.0, 22.0, uz)) * (0.35 + 0.65 * ek.x); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 renk; varying float vA; void main(){ gl_FragColor = vec4(renk, vA * 0.72); }' }));
    const n2 = mobil ? 1400 : 2600, Q = new Float32Array(n2 * 3), E = new Float32Array(n2 * 2); for (let i = 0; i < n2; i++) { Q.set([Math.random(), Math.random(), Math.random()], i * 3); E.set([Math.random() * 6.28, 0.8 + Math.random() * 0.4], i * 2); }
    const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.BufferAttribute(Q, 3)); k.setAttribute('ek', new THREE.BufferAttribute(E, 2));
    tane = new THREE.Points(k, new THREE.ShaderMaterial({ uniforms: u(), transparent: true, depthWrite: false,
      vertexShader: ORTAK + ' uniform float olc; attribute vec2 ek; varying float vA; void main(){ vec3 p = yer(position, ek.y); p.x += sin(t * 1.3 + ek.x) * 0.5; p.z += cos(t * 1.1 + ek.x * 1.7) * 0.5; vec4 mv = viewMatrix * vec4(p, 1.0); float uz = -mv.z; vA = guc * smoothstep(1.0, 3.0, uz) * (1.0 - smoothstep(15.0, 22.0, uz)); gl_PointSize = clamp(0.11 * olc / max(uz, 0.5), 1.5, 11.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 renk; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(renk, vA * smoothstep(1.0, 0.3, r) * 0.9); }' }));
    for (const m of [damla, tane]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 8; sahne.add(m); }
  }
  let suT = 0;
  function yagisAdim(dt) {
    if (h.yagmur < 0.01 && h.kar < 0.01) { if (damla) damla.visible = tane.visible = false; return; }
    if (!damla) yagisKur(); suT += dt;
    const a = (h.ryon + 180) * RD, rx = Math.sin(a) * h.ruzgar, rz = -Math.cos(a) * h.ruzgar;
    for (const [m, guc, hiz, k] of [[damla, h.yagmur, 27, 0.55], [tane, h.kar, 3.1, 0.3]]) {
      m.visible = guc > 0.01; if (!m.visible) continue; const u = m.material.uniforms;
      u.t.value = suT; u.kam.value.copy(kamera.position); u.ruz.value.set(rx * k, 0, rz * k); u.hiz.value = hiz; u.guc.value = Math.min(1, 0.35 + guc * 0.65); u.renk.value.set(H.gece ? '#8ea0bd' : m === tane ? '#ffffff' : '#dfe8f2'); u.olc.value = innerHeight / (2 * Math.tan(kamera.fov * RD / 2)) * renderer.getPixelRatio();
    }
  }

  /* ---------------- HER KARE ---------------- */
  H.adim = function (dt) {
    if (!L && !kur()) return;
    const hd = H.hava || ACIK; let degisen = false;
    for (const k of ['bulut', 'yagmur', 'kar', 'sis', 'ruzgar']) { const f = hd[k] - h[k]; if (Math.abs(f) > 0.002) { h[k] += f * Math.min(1, dt * 0.9); degisen = true; } } h.ryon = hd.ryon;
    if (gecis) { gecis.t += dt; const k = yumus(gecis.t / gecis.sure); if (secim === 'simdi') gecis.son = Date.now(); saat = ara(gecis.bas, gecis.son, k); if (gecis.t >= gecis.sure) { saat = gecis.son; gecis = null; } degisen = true; } else if (secim === 'simdi') saat = Date.now();
    const imza = Math.round(saat / 15000) + '|' + gokMat.userData.dokuHazir; sonYaz -= dt;
    if (sonYaz <= 0 && (degisen || imza !== sonImza)) { sonYaz = gecis ? 0.03 : 0.12; sonImza = imza; uygula(); }
    if (aySp && aySp.visible) aySp.position.copy(kamera.position).addScaledVector(aySp.userData.yon, 860);
    yagisAdim(dt);
  };
  H.hemen = function () { Object.assign(h, H.hava || ACIK); sonImza = ''; sonYaz = 0; };   // açılışta geçiş beklemeden
  H.yazi = function () { const v = H.hava; return v ? { ad: v.ad, derece: v.derece } : null; };
})();
