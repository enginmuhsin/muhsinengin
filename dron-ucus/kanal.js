/* =====================================================================
   KANAL İSTANBUL MAKETİ — Uçuş Simülatörü (29 Aralık 2026)
   Kullanıcı isteği: "Kanal İstanbul'u yapmaya ne dersin … ayrı bir maket olsun ama bir yandan da Maket İstanbul'la
   bağlansın: Kızılelma ve Bayraktar gibi hızlı İHA'larla o mesafeyi katedip Kanal İstanbul'u yerinde görmek isterdim."

   İki giriş:
     • ?harita=kanal → kendi maketi. Yalnız kanalın dosyaları iner (İstanbul'un 7 MB'lık verisi yüklenmez).
     • ?harita=istanbul → bir İHA batıya yönelince arkada yüklenir, parça parça kurulur; kanal gerçek yerinde durur
       (aynı koordinat, 1:10). O tarafa gitmeyen için hiçbir şey inmez.

   KANAL HENÜZ YOK: planlanan bir proje. Eksen, T.C. İletişim Başkanlığı'nın kanalistanbul.gov.tr sitesindeki proje
   haritasından ölçüldü (bölüm boyları resmî tabloyla %1,5 içinde tutuyor; yer ±100 m). Taban 275 m, derinlik 20,75 m resmî;
   su yüzeyi 360 m ve şev eğimleri (15 m'de bir palye, 1:4) yaklaşık. Arazi, yollar, binalar bugünkü gerçek veri.
   Düşey 1,5 kat abartılı (Maket İstanbul ile aynı kural); yatay ölçek her yerde gerçek 1:10.

   Koordinat: İstanbul maketinin birimi (1 birim = 10 m, x doğu, z güney). Tek başına açılınca bütün sahne K.ox, K.oz kadar
   kaydırılır: kalkış yeri (0, 0) olsun.
   ===================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, V = window.KANAL_VERI;
  const K = { etkin: /[?&]harita=kanal\b/.test(location.search), hazir: false, ox: 0, oz: 0 };
  window.KANAL = K;
  const LAT0 = 41.0158, LON0 = 28.9840, MX = 111320 * Math.cos(LAT0 * PI / 180) / 10, MZ = 11095.0;   // İstanbul maketinin başlangıcı (istanbul.js ile aynı)
  K.LL = (x, z) => [LAT0 - z / MZ, LON0 + x / MX];
  const DIK = 0.15;                       // düşey: 1 m = 0,15 birim (1:10 × 1,5)
  const SU = 18, RIH = 20, RIHD = 25, KOT = 0.6, EG = 4 / 1.5, BAS = 2.25, PAL = 1.2, P_BOY = BAS * EG + PAL;   // kesit (veri üretimiyle aynı sayılar)

  /* ---------- veri ---------- */
  let D = null, HAM = null;
  function coz1() { if (!HAM) HAM = atob(V.b); }
  function coz2() { if (HAM.byteLength) return; const s = HAM, n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i); HAM = u; V.b = ''; }
  function coz() {
    if (D) return D;
    coz1(); coz2(); const u = HAM;
    const T = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array, i1: Int8Array };
    const al = (ad) => { const q = V.i[ad]; return new T[q.t](u.buffer, q.o, q.n); };
    D = { al, i: V.i };
    // arazi: farklarla kodlanmış ızgara (10 birimde bir)
    const A = V.i.arazi, d = al('arazi'), H = new Float32Array(A.n), nx = A.nx, nz = A.nz; let bas = 0;
    for (let j = 0; j < nz; j++) { bas += d[j * nx]; let v = bas; H[j * nx] = v / 100; for (let i = 1; i < nx; i++) { v += d[j * nx + i]; H[j * nx + i] = v / 100; } }
    D.H = H; D.nx = nx; D.nz = nz; D.a = A.a;
    // eksen, kesim kenarları
    const e = al('eksen'), k = al('kenar'), ky = al('kenarY'), m = e.length / 2;
    D.m = m; D.kx = new Float32Array(m); D.kz = new Float32Array(m); D.nxx = new Float32Array(m); D.nzz = new Float32Array(m); D.ken = new Float32Array(m * 2); D.kenY = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) { D.kx[i] = V.x0 + e[i * 2] / 10; D.kz[i] = V.z0 + e[i * 2 + 1] / 10; D.ken[i * 2] = k[i * 2] / 100; D.ken[i * 2 + 1] = k[i * 2 + 1] / 100; D.kenY[i * 2] = ky[i * 2] / 100; D.kenY[i * 2 + 1] = ky[i * 2 + 1] / 100; }
    for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), dx = D.kx[b] - D.kx[a], dz = D.kz[b] - D.kz[a], l = Math.hypot(dx, dz) || 1; D.nxx[i] = -dz / l; D.nzz[i] = dx / l; }   // +n: eksenin solu (kuzeyden güneye bakınca doğu)
    D.L = (m - 1) * 8;
    return D;
  }
  // doğal zemin (çizilen ağın üçgenleriyle aynı bölme)
  function taban(x, z) {
    const fx = (x - V.x0) / D.a, fz = (z - V.z0) / D.a, i = Math.max(0, Math.min(D.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(D.nz - 2, Math.floor(fz))), u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j)), n = D.nx, H = D.H;
    const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  // eksene izdüşüm: satır (kesirli) ve yan uzaklık n; eksen kuzeyden güneye hep ilerler, satır z'den bulunur
  function izdus(x, z) {
    const m = D.m; let a = 0, b = m - 1;
    while (b - a > 1) { const o = (a + b) >> 1; if (D.kz[o] < z) a = o; else b = o; }
    let en = 1e18, ei = 0, et = 0;
    const R = 14;
    for (let i = Math.max(0, a - R); i < Math.min(m - 1, a + R); i++) {
      const dx = D.kx[i + 1] - D.kx[i], dz = D.kz[i + 1] - D.kz[i], L = dx * dx + dz * dz; let t = ((x - D.kx[i]) * dx + (z - D.kz[i]) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - D.kx[i] - dx * t, ez = z - D.kz[i] - dz * t, q = ex * ex + ez * ez; if (q < en) { en = q; ei = i; et = t; }
    }
    const nx = D.nxx[ei] * (1 - et) + D.nxx[ei + 1] * et, nz = D.nzz[ei] * (1 - et) + D.nzz[ei + 1] * et;
    const px = D.kx[ei] + (D.kx[ei + 1] - D.kx[ei]) * et, pz = D.kz[ei] + (D.kz[ei + 1] - D.kz[ei]) * et;
    const uc = (ei === 0 && et === 0) || (ei >= m - 2 && et === 1);
    return { s: ei + et, n: ((x - px) * nx + (z - pz) * nz) >= 0 ? Math.sqrt(en) : -Math.sqrt(en), uc };
  }
  function eksenX(z) { let a = 0, b = D.m - 1; while (b - a > 1) { const o = (a + b) >> 1; if (D.kz[o] < z) a = o; else b = o; } return D.kx[a]; }
  function kenarAl(s, yan) { const i = Math.min(D.m - 2, Math.floor(s)), t = s - i, a = D.ken[i * 2 + yan], b = D.ken[(i + 1) * 2 + yan]; if (!a || !b) return null; return { n: a + (b - a) * t, y: D.kenY[i * 2 + yan] * (1 - t) + D.kenY[(i + 1) * 2 + yan] * t }; }
  function sevY(q) { q = Math.max(0, q - RIHD); const k = Math.floor(q / P_BOY), r = q - k * P_BOY; return KOT + k * BAS + Math.min(r / EG, BAS); }
  // kanal kesitinin içindeki yükseklik (yoksa null): su, kaplama, rıhtım, palyeli şev
  function kesitY(x, z) {
    const p = izdus(x, z); if (p.uc) return null;
    const an = Math.abs(p.n); if (an > 160) return null;
    const k = kenarAl(p.s, p.n >= 0 ? 0 : 1); if (!k) return null;
    if (an >= k.n) return null;
    if (an <= SU) return { y: 0, su: true };
    if (an <= RIH) return { y: (an - SU) / (RIH - SU) * KOT, su: false };
    if (an <= RIHD) return { y: k.n <= RIHD + 0.5 ? Math.min(KOT, k.y + (KOT - k.y) * (RIHD - an) / 5) : KOT, su: false };
    // son kırık noktasından kenara kadar düz
    const q = k.n - RIHD, kk = Math.floor(q / P_BOY), r = q - kk * P_BOY, son = r <= BAS * EG ? RIHD + kk * P_BOY : RIHD + kk * P_BOY + BAS * EG;
    if (an < son) return { y: sevY(an), su: false };
    const y0 = sevY(son); return { y: y0 + (k.y - y0) * (an - son) / Math.max(0.01, k.n - son), su: false };
  }
  const ic = (x, z) => x > V.x0 + 1 && x < V.x1 - 1 && z > V.z0 + 1 && z < V.z1 - 1;
  let GOLKOT = null;
  function golY(x, z) { if (!GOLKOT) return null; const l = GOLKOT.get(Math.floor((x - V.x0) / 20) * 1000 + Math.floor((z - V.z0) / 20)); return l === undefined ? null : l; }
  // maket koordinatında zemin; bölgenin dışında null
  K.zeminIst = function (x, z) {
    if (!D || !ic(x, z)) return null;
    const k = kesitY(x, z); if (k) return k;
    const y = taban(x, z), g = golY(x, z);
    if (g !== null && y < g) return { y: g, su: true };
    return y <= 0.02 ? { y: 0, su: true } : { y, su: false };
  };
  K.zemin = function (x, z) {
    if (K.iskele && Math.abs(x - K.iskele.x) < K.iskele.w / 2 && Math.abs(z - K.iskele.z) < K.iskele.d / 2) return { y: K.iskele.y, su: false };
    const g = K.zeminIst(x - K.ox, z - K.oz); if (g && !g.su && K.pistSerit) for (const q of K.pistSerit) { const dx = x - q[0], dz = z - q[1]; if (Math.abs(dx * q[2] + dz * q[3]) < q[4] && Math.abs(dx * q[3] - dz * q[2]) < 3.1) return { y: g.y + 0.09, su: false }; }   // havalimanı pistinin asfaltı
    return g;
  };
  K.izdus = (x, z) => izdus(x - K.ox, z - K.oz);
  // eksen üzerindeki nokta: km (Karadeniz ağzından), yan uzaklık n → dünya koordinatı ve yön
  K.nokta = function (s, n = 0) {
    s = Math.max(0, Math.min(D.m - 1.001, s)); const i = Math.floor(s), t = s - i, g = (A) => A[i] + (A[i + 1] - A[i]) * t, nx = g(D.nxx), nz = g(D.nzz);
    return { x: g(D.kx) + nx * n + K.ox, z: g(D.kz) + nz * n + K.oz, nx, nz, tx: nz, tz: -nx };   // t: kuzeyden güneye
  };

  /* ---------- malzemeler ---------- */
  let AYR = null, rnd0 = 9; const rnd = () => (rnd0 = (rnd0 * 16807) % 2147483647) / 2147483647;
  const OKT = [[4, 0.32], [8, 0.26], [16, 0.2], [32, 0.16], [64, 0.14], [128, 0.12]]; let GRA = null;
  function gurultu(adim) {   // ayrıntı dokusu: uydu pikseli 10 m; alçaktan bakınca toprak ve ot taneleri görünsün. adim: tek katman (bağlanırken)
    if (AYR) return AYR; const N = 256; if (!GRA) GRA = { A: new Float32Array(N * N), k: 0 }; const A = GRA.A;
    while (GRA.k < OKT.length) {
      const [ad, g] = OKT[GRA.k++], G = []; for (let i = 0; i < ad * ad; i++) G.push(rnd());
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const fx = i / N * ad, fy = j / N * ad, a = Math.floor(fx), b = Math.floor(fy); let u = fx - a, v = fy - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const y0 = (b % ad) * ad, y1 = ((b + 1) % ad) * ad, x0 = a % ad, x1 = (a + 1) % ad; A[j * N + i] += g * ((G[y0 + x0] * (1 - u) + G[y0 + x1] * u) * (1 - v) + (G[y1 + x0] * (1 - u) + G[y1 + x1] * u) * v); }
      if (adim) return null;
    }
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
    let mn = 9, mx = -9; for (const v of A) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    for (let i = 0; i < N * N; i++) { const v = (A[i] - mn) / (mx - mn) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); AYR = new THREE.CanvasTexture(c); AYR.wrapS = AYR.wrapT = THREE.RepeatWrapping; AYR.anisotropy = 4; GRA = null; return AYR;
  }
  const KH = { knH: { value: null }, knK: { value: new THREE.Vector4(0, 0, 1, 1) }, knV: { value: 0 } };   // İstanbul'un harita dokusu: kenarda renkler birbirine karışsın
  // mahallelerde uydu görüntüsündeki bina gölgeleri (koyu, yeşil olmayan lekeler) çevre rengine yaklaştırılır
  // uydu pikseli 10 m: yakından bakınca lekeler bulanık durmasın diye renk sınırları küçük girintilerle kırılır ve keskinleşir (kesim kenarı yerinde kalır)
  const UYDU_YAKIN = ['#ifdef USE_MAP', '  vec4 knT = mapTexelToLinear(texture2D(map, vUv)); float knY = 1.0 - smoothstep(70.0, 520.0, length(cameraPosition - knP));',
    '  if (knY > 0.0) { vec2 w1 = vec2(texture2D(knA, knP.xz * 0.05).r, texture2D(knA, knP.zx * 0.05 + 0.37).r) - 0.5, w2 = vec2(texture2D(knA, knP.xz * 0.31 + 0.13).r, texture2D(knA, knP.zx * 0.31 + 0.61).r) - 0.5;',
    '    vec3 k = mapTexelToLinear(texture2D(map, vUv + (w1 * knW.z + w2 * knW.w) * knY * knW.xy)).rgb, o = mapTexelToLinear(texture2D(map, vUv, 2.5)).rgb; k = clamp(k + (k - o) * knN, k * 0.6, k * 1.4); float L = dot(k, vec3(0.3, 0.6, 0.1)); k = mix(k, o, (1.0 - smoothstep(0.05, 0.2, L)) * (1.0 - smoothstep(0.0, 0.03, k.g - max(k.r, k.b))) * 0.7); knT.rgb = mix(knT.rgb, k, knY); }',
    '  diffuseColor *= knT;', '#endif'].join('\n');
  function ayrintili(m, guc = 1, kenar = false, uydu = false) {   // dünya koordinatında iki ölçekli ayrıntı; uzakta söner
    m.onBeforeCompile = (sh) => {
      sh.uniforms.knA = { value: gurultu() }; sh.uniforms.knG = { value: guc }; sh.uniforms.knW = { value: new THREE.Vector4(1 / 1440, -1 / 1600, TAM ? 5 : 8, TAM ? 2.4 : 3.5) }; sh.uniforms.knN = { value: 0.12 }; if (kenar) Object.assign(sh.uniforms, KH);
      sh.vertexShader = 'varying vec3 knP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  knP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 knP; uniform sampler2D knA; uniform float knG, knN; uniform vec4 knW;\n' + (kenar ? 'uniform sampler2D knH; uniform vec4 knK; uniform float knV;\n' : '') + sh.fragmentShader.replace('#include <map_fragment>', [
        uydu ? UYDU_YAKIN : '#include <map_fragment>',
        kenar ? '{ float w = knV * smoothstep(-190.0, 0.0, knP.x - knK.x) * step(knK.y, knP.z) * step(knP.z, knK.w); if (w > 0.0) { vec3 h = texture2D(knH, vec2((knK.x - knP.x) / (knK.z - knK.x) + 0.002, 1.0 - (knP.z - knK.y) / (knK.w - knK.y)), 3.0).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, pow(h, vec3(2.2)) * 0.96, w * w * 0.92); } }' : '',
        '{ float uz = length(cameraPosition - knP); float a1 = 1.0 - smoothstep(60.0, 420.0, uz), a2 = 1.0 - smoothstep(6.0, 45.0, uz);',
        '  float g1 = texture2D(knA, knP.xz * 0.021).r - 0.5, g2 = texture2D(knA, knP.xz * 0.27 + knP.y * 0.11).r - 0.5, g3 = texture2D(knA, knP.xz * 1.9).r - 0.5;',
        '  diffuseColor.rgb *= 1.0 + knG * (g1 * 0.42 * a1 + g2 * 0.55 * (1.0 - smoothstep(20.0, 170.0, uz)) + g3 * 0.5 * a2); }'].join('\n'));
    };
    m.customProgramCacheKey = () => 'kanalAyrinti' + (kenar ? 'K' : '') + (uydu ? 'U' : '');
    return m;
  }
  let bitmapVar = null;   // tarayıcı resmi arka planda çözüp ters çevirebiliyor mu: 1×2'lik bir denemeyle anlaşılır
  function bitmapDene() {
    if (bitmapVar) return bitmapVar;
    return bitmapVar = (async () => { try { if (!window.createImageBitmap || !window.fetch || location.protocol === 'file:') return false; const c = document.createElement('canvas'); c.width = 1; c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 1, 1); x.fillStyle = '#00f'; x.fillRect(0, 1, 1, 1); const b = await createImageBitmap(c, { imageOrientation: 'flipY' }); x.clearRect(0, 0, 1, 2); x.drawImage(b, 0, 0); return x.getImageData(0, 0, 1, 1).data[2] > 200; } catch (e) { return false; } })();
  }
  const dokuHazir = (im) => { const t = new THREE.Texture(im); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; return t; };
  async function dokuYukle(ad) {   // resim ana iş parçacığını tutmadan çözülür
    if (await bitmapDene()) try { const r = await fetch(ad); if (!r.ok) return null; const t = dokuHazir(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY' })); t.flipY = false; return t; } catch (e) { /* aşağıdaki yolla */ }
    return new Promise((ok) => { const im = new Image(); im.onload = () => { const bit = () => ok(dokuHazir(im)); if (im.decode) im.decode().then(bit, bit); else bit(); }; im.onerror = () => ok(null); im.src = ad; });
  }

  /* Hafif kademede arazi ağı iki kat seyrek çizilir. Ara noktalar çizilen üçgenlerin üstüne alınır ki yol, sokak, bina ve iniş yeri
     görünen toprağa otursun (yoksa yolun bir bölümü toprağın altında kalır). */
  function seyrelt() {
    const n = D.nx, H = D.H;
    for (let j = 0; j < D.nz; j += 2) for (let i = 1; i < n - 1; i += 2) H[j * n + i] = (H[j * n + i - 1] + H[j * n + i + 1]) / 2;
    for (let j = 1; j < D.nz - 1; j += 2) for (let i = 0; i < n; i++) H[j * n + i] = i & 1 ? (H[(j - 1) * n + i + 1] + H[(j + 1) * n + i - 1]) / 2 : (H[(j - 1) * n + i] + H[(j + 1) * n + i]) / 2;
  }

  /* ---------- kurulum adımları ----------
     Her adım kısa bir iş. Tek başına açılışta hepsi arka arkaya, İstanbul'a eklenirken karelere bölünerek çalışır. */
  let I = null, G = null, TAM = true, KUT = null;
  K.kurAdimlari = function (I_, sahne, KUTULAR, ek) {
    I = I_; KUT = KUTULAR; TAM = I.KADEME === 'tam'; G = new THREE.Group(); G.position.set(K.ox, 0, K.oz); G.name = 'kanal'; sahne.add(G); K.G = G;
    const A = [], e = (ad, f) => A.push(Object.assign(f, { ad }));
    e('çöz', () => coz1()); e('çöz', () => coz2()); e('çöz', () => coz());
    e('göl', () => { GOLKOT = new Map(); for (const g of V.gol) for (let k = 0; k < g.r.length; k += 3) for (let i = 0; i < g.r[k + 2]; i++) GOLKOT.set((g.r[k] + i) * 1000 + g.r[k + 1], g.y); });
    if (ek && ek.kenar) { e('pist', () => pistDuzle()); e('kenar', ek.kenar); if (!TAM) e('kenar', () => seyrelt()); }
    for (let q = 0; q < 6; q++) e('gürültü', () => gurultu(true)); e('gürültü', () => gurultu()); e('malzeme', () => araziMalz(ek));
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) for (let a = 0; a < 4; a++) e('arazi', () => { for (let b = 0; b < 5; b++) araziParca(i, j, a, b); });
    e('ufuk', () => ufukKur(ek)); e('doku', () => { DK.sev = sevDoku(); }); e('doku', () => { DK.tas = tasDoku(); DK.rih = rihtimDoku(); });
    for (let y = 0; y < 2; y++) for (let q = 0; q < 4; q++) e('şev', () => sevKur(y, q));
    e('göl', () => golKur());
    const YB = 12; for (let q = 0; q < YB; q++) e('yol', () => yolHazirla(q, YB)); e('yol', () => yolGrup()); if (ek && ek.yol) e('yol', ek.yol);
    for (let q = 0; q < 6; q++) e('kot', () => { for (let i = q; i < YOL.length; i += 6) yolKot(YOL[i]); });
    e('doku', () => { YM = [0, 1, 2, 3].map((t) => usten(new THREE.MeshStandardMaterial({ map: yolDoku(t), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }))); });
    for (let q = 0; q < 8; q++) e('yol çiz', () => yolCiz(q, 8)); for (let q = 0; q < 4; q++) e('yol ağ', () => yolAg(q, 4)); for (let q = 0; q < 14; q++) e('sokak', () => sokakCiz(q, 14)); for (let q = 0; q < 6; q++) e('sokak ağ', () => sokakAg(q, 6)); for (let q = 0; q < 10; q++) e('köprü', () => kopruKur(q));
    for (let q = 0; q < 6; q++) e('bina', () => binaHazirla(q, 6)); e('bina', () => binaMalz()); for (let q = 0; q < 10; q++) e('yapı', () => polHazirla(q, 10)); for (let q = 0; q < 3; q++) e('hava', () => havaKur(q));
    for (let q = 0; q < 20; q++) e('bina çiz', () => { for (let i = 0; i < 12; i++) binaParca(i, q); });
    e('deniz', () => denizIsleri()); e('gemi', () => gemiKur()); e('trafik', () => trafikKur()); e('gece', () => geceKur()); e('ağaç', () => agacHazirla());
    return A;
  };
  const DK = {};

  const PARCALAR = [];   // { m, x, z, uz }: uz biriminden uzakta çizilmez (sis zaten örter)
  function uzakta(m, uz) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; PARCALAR.push({ m, x: b.center.x, z: b.center.z, uz: uz + b.radius }); }

  /* ---------- arazi ---------- */
  const KM = [], UYDU = 0.6;   // UYDU: gündüz ışığı 1'in üstünde; uydu renkleri kendi parlaklığında kalsın
  function araziMalz(ek) {
    const on = TAM ? 't' : 'h';
    K.dokular = [];
    const say = () => { if (ek && ek.say) ek.say(); };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      const m = ayrintili(new THREE.MeshStandardMaterial({ color: '#8f9a78', roughness: 1, alphaTest: 0.5 }), 1, i === 1 && !K.etkin, true); KM.push(m);
      say(); K.dokular.push(dokuYukle(`kanal-uydu-${on}${i}${j}.webp`).then((t) => { if (t) { m.map = t; m.color.setScalar(UYDU); m.needsUpdate = true; } if (ek && ek.doku) ek.doku(t); }));
    }
  }
  function araziParca(ti, tj, a, b) {
    const ad = TAM ? 1 : 2, i0 = ti * 144 + a * 36, j0 = tj * 160 + b * 32, i1 = Math.min(D.nx - 1, i0 + 36), j1 = Math.min(D.nz - 1, j0 + 32); if (i0 >= i1 || j0 >= j1) return;
    const nx = Math.floor((i1 - i0) / ad) + 1, nz = Math.floor((j1 - j0) / ad) + 1, P = new Float32Array(nx * nz * 3), U = new Float32Array(nx * nz * 2), N = new Float32Array(nx * nz * 3), ix = [];
    let ust = -9;
    const h = (i, j) => D.H[Math.max(0, Math.min(D.nz - 1, j)) * D.nx + Math.max(0, Math.min(D.nx - 1, i))];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, gi = i0 + i * ad, gj = j0 + j * ad, y = h(gi, gj), x = V.x0 + gi * D.a, z = V.z0 + gj * D.a; if (y > ust) ust = y;
      P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; U[v * 2] = (gi - ti * 144) / 144; U[v * 2 + 1] = 1 - (gj - tj * 160) / 160;
      const dx = (h(gi - 1, gj) - h(gi + 1, gj)) / (2 * D.a), dz = (h(gi, gj - 1) - h(gi, gj + 1)) / (2 * D.a), l = Math.hypot(dx, 1, dz); N[v * 3] = dx / l; N[v * 3 + 1] = 1 / l; N[v * 3 + 2] = dz / l;
      if (i < nx - 1 && j < nz - 1) ix.push(v, v + nx, v + 1, v + 1, v + nx, v + nx + 1);
    }
    if (ust < -0.3) return;   // bütünüyle deniz
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, KM[ti * 3 + tj]); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); uzakta(m, 2050);
  }
  function ufukKur(ek) {   // bölgenin çevresi: kaba arazi, küçük uydu resmi
    const q = V.i.ufuk, u = D.al('ufuk'), P = new Float32Array(q.nx * q.nz * 3), U = new Float32Array(q.nx * q.nz * 2), ix = [], S = q.a;
    for (let j = 0; j < q.nz; j++) for (let i = 0; i < q.nx; i++) {
      const v = j * q.nx + i, x = q.x0 + i * S, z = q.z0 + j * S; P[v * 3] = x; P[v * 3 + 1] = u[v] / 50 - (ic(x, z) ? 1.2 : 0.15); P[v * 3 + 2] = z; U[v * 2] = i / (q.nx - 1); U[v * 2 + 1] = 1 - j / (q.nz - 1);
      const icte = x > V.x0 + 1 && x + S < V.x1 - 1 && z > V.z0 + 1 && z + S < V.z1 - 1, ist = !K.etkin && x + S > V.x1 - 70;   // İstanbul'a bağlıyken doğudaki şehir zaten var
      if (i < q.nx - 1 && j < q.nz - 1 && !icte && !ist) ix.push(v, v + q.nx, v + 1, v + 1, v + q.nx, v + q.nx + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: '#8f9a78', roughness: 1 }); dokuYukle('kanal-ufuk.webp').then((t) => { if (t) { m.map = t; m.color.setScalar(UYDU); m.needsUpdate = true; } });
    const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; G.add(o);
  }

  /* ---------- kanalın kesimi: su altı kaplama, rıhtım yolu, palyeli şevler ---------- */
  function sevDoku() {   // şev: yer yer otlanmış toprak ve taş; boyuna yağmur izleri
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); let t = 5; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#8f8d64'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 260; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1), k = r(); g.addColorStop(0, k < 0.6 ? `rgba(${74 + r() * 22},${98 + r() * 22},${46 + r() * 16},.5)` : k < 0.85 ? 'rgba(158,140,104,.4)' : 'rgba(110,96,74,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); for (const o of [0, -512, 512]) { x.save(); x.translate(i * 71 % 512 + o, r() * 256); x.scale(14 + (i * 13) % 46, 8 + (i * 7) % 20); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } }
    for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.6 ? 'rgba(66,88,42,.35)' : 'rgba(205,190,158,.3)'; x.fillRect(r() * 512, r() * 256, 1 + r() * 2.5, 1 + r() * 2); }
    for (let i = 0; i < 130; i++) { x.strokeStyle = `rgba(92,78,56,${0.05 + r() * 0.12})`; x.lineWidth = 0.6 + r(); const a = r() * 512; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + r() * 8 - 4, 80, a + r() * 10 - 5, 170, a + r() * 12 - 6, 256); x.stroke(); }
    // iki palye: her birinin üstünde açık renkli toprak düzlük, su tarafında ince hendek; eteği biraz daha otlu
    for (const k of [0, 1]) { const y1 = 256 - k * 128, h = 128 * PAL / P_BOY, g = x.createLinearGradient(0, y1 - 128 + h, 0, y1 - 128 + h + 30); g.addColorStop(0, 'rgba(176,160,122,.55)'); g.addColorStop(1, 'rgba(176,160,122,0)'); x.fillStyle = g; x.fillRect(0, y1 - 128 + h, 512, 30);
      x.fillStyle = 'rgba(186,173,140,.92)'; x.fillRect(0, y1 - 128, 512, h); for (let i = 0; i < 160; i++) { x.fillStyle = r() < 0.5 ? 'rgba(120,122,82,.35)' : 'rgba(214,203,174,.4)'; x.fillRect(r() * 512, y1 - 128 + r() * h, 3 + r() * 12, 1 + r() * 2); } x.fillStyle = 'rgba(108,104,92,.7)'; x.fillRect(0, y1 - 128 + 1, 512, 2.5); }
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  function tasDoku() {   // su kenarı: taş kaplama
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); let t = 3; const r = () => (t = (t * 16807) % 2147483647) / 2147483647; x.fillStyle = '#6f6c64'; x.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 900; i++) { const v = 105 + r() * 75, s = 2 + r() * 4; x.fillStyle = `rgb(${v},${v - 3},${v - 11})`; const a = r() * 256, b = r() * 64; for (const o of [0, -256]) { x.beginPath(); x.ellipse(a + o, b, s, s * 0.7, r() * 3, 0, 7); x.fill(); } }
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  function rihtimDoku() {   // bakım yolu: asfalt, kenar çizgileri, su tarafında beton
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); let t = 8; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#b6b1a4'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#6a6c6d'; x.fillRect(0, 44, 64, 58); x.fillStyle = '#e8e6df'; x.fillRect(0, 46, 64, 1.5); x.fillRect(0, 98, 64, 1.5); x.fillRect(0, 72, 34, 1.5); x.fillStyle = '#8b9166'; x.fillRect(0, 106, 64, 22);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},.06)`; x.fillRect(r() * 64, r() * 128, 2, 2); }
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  function sevKur(yan, ceyrek) {
    const M = K.sevM || (K.sevM = [ayrintili(new THREE.MeshStandardMaterial({ map: DK.tas, roughness: 1, side: THREE.DoubleSide }), 0.5), ayrintili(new THREE.MeshStandardMaterial({ map: DK.rih, roughness: 0.95, side: THREE.DoubleSide }), 0.3), ayrintili(new THREE.MeshStandardMaterial({ map: DK.sev, roughness: 1, side: THREE.DoubleSide }), 1)]);
    const PARCA = 40, KM_ = 11;   // KM_: en çok palye
    { const isr = yan ? -1 : 1, tum = Math.ceil((D.m - 1) / PARCA);
      for (let no = Math.floor(tum * ceyrek / 4); no < Math.floor(tum * (ceyrek + 1) / 4); no++) { const s0 = no * PARCA;
        const B = [{ p: [], u: [], i: [] }, { p: [], u: [], i: [] }, { p: [], u: [], i: [] }];
        for (let s = s0; s < Math.min(D.m - 1, s0 + PARCA); s++) {
          if (!D.ken[s * 2 + yan] || !D.ken[(s + 1) * 2 + yan]) continue;
          const sut = [satir(s, yan), satir(s + 1, yan)];
          for (let k = 0; k < sut[0].length - 1; k++) {
            const a = sut[0][k], b = sut[0][k + 1], c = sut[1][k], d = sut[1][k + 1]; if (b[0] - a[0] < 1e-3 && d[0] - c[0] < 1e-3) continue;
            const q = B[k < 2 ? 0 : k < 3 ? 1 : 2], o = q.p.length / 3;
            for (const [pt, si] of [[a, s], [b, s], [c, s + 1], [d, s + 1]]) { q.p.push(D.kx[si] + isr * pt[0] * D.nxx[si], pt[1], D.kz[si] + isr * pt[0] * D.nzz[si]); q.u.push(si * 8 / (k < 2 ? 6 : k < 3 ? 2.5 : 34), k < 2 ? (pt[0] - 12) / 8 : k < 3 ? 1 - (pt[0] - RIH) / (RIHD - RIH) : (pt[0] - RIHD) / (P_BOY * 2)); }
            if (isr > 0) q.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); else q.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
          }
        }
        B.forEach((q, k) => { if (!q.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); uzakta(m, k === 2 ? 2050 : 1500); });
      } }
    function satir(s, yan) {   // [n, y] kırık noktaları: hepsinde aynı sayıda
      const kn = D.ken[s * 2 + yan], ky = D.kenY[s * 2 + yan], L = [[SU - 5, -1.9], [SU, 0], [RIH, KOT], [RIHD, kn <= RIHD + 0.5 ? ky : KOT]];
      for (let k = 0; k < KM_; k++) for (const n of [RIHD + k * P_BOY + BAS * EG, RIHD + (k + 1) * P_BOY]) L.push(n < kn - 0.05 ? [n, sevY(n)] : [kn, ky]);
      // dudak: kesimin kenarı arazinin üstüne 2 birim biner; uydu dokusunun piksel basamakları görünmesin
      const f = yan ? -1 : 1, dud = (n) => taban(D.kx[s] + f * n * D.nxx[s], D.kz[s] + f * n * D.nzz[s]); L.push([kn, ky + 0.03]); L.push([kn + 1.1, dud(kn + 1.1) + 0.07]); L.push([kn + 2.3, dud(kn + 2.3) - 0.06]); return L;
    }
  }

  /* ---------- göller (Terkos, Sazlıdere'nin kalan kolu, Alibey …) ---------- */
  function golKur() {
    const p = [], ix = [], u = [];
    for (const g of V.gol) for (let k = 0; k < g.r.length; k += 3) { const x0 = V.x0 + g.r[k] * 20, z0 = V.z0 + g.r[k + 1] * 20, x1 = x0 + g.r[k + 2] * 20, z1 = z0 + 20, o = p.length / 3; p.push(x0, g.y, z0, x1, g.y, z0, x0, g.y, z1, x1, g.y, z1); u.push(x0 / 30, z0 / 30, x1 / 30, z0 / 30, x0 / 30, z1 / 30, x1 / 30, z1 / 30); ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    K.golM = new THREE.MeshStandardMaterial({ color: '#2f6070', roughness: 0.22, metalness: 0.15 }); G.add(new THREE.Mesh(g, K.golM));
  }
  K._ = { coz, taban, izdus, kesitY, sevY, kenarAl, get D() { return D; }, V, SU, RIH, RIHD, KOT, DIK, I: () => I, pistlerAcik: () => pistlerAcik() };
  /* ---------- ana yollar ve raylar ----------
     Bugünkü otoyol, devlet yolu ve demir yolu hatları (OpenStreetMap). Kanalı kesen her hat, kesimin iki kenarı arasında
     köprüye biner; köprü yüksekse iki yanda viyadükle iner. Hiçbir ana yol kanalın kenarında yarım kalmaz. */
  const YOL = [], KOPRU = [], KESEN = []; // YOL: { tur, bag, kes, P: [[x, y, z]], S (birikimli boy) }
  const GEN = [1.9, 1.35, 1.1, 0.62], GABARI = 64 * DIK + 0.45;   // 64 m: Boğaz köprülerinin gabarisi (planlanan köprülerin yüksekliği için varsayım)
  const EGIM = 0.062;                    // viyadük inişi: gerçekte ~%4
  function yolHazirla(dilim, kac) {
    const p = D.al('yolP'), b = D.al('yolB'); let o = 0; const kesen = KESEN;
    for (let k = 0; k < b.length; k += 2) {
      const n = b[k], f = b[k + 1], tur = f & 3, bag = !!(f & 4), kes = !!(f & 8), A = []; if ((k >> 1) % kac !== dilim) { o += n; continue; }
      for (let i = 0; i < n; i++) A.push([V.x0 + (p[(o + i) * 2] - 100) / 10, V.z0 + (p[(o + i) * 2 + 1] - 100) / 10]); o += n;
      // 5 birimde bir örnekle
      const Q = [A[0]]; for (let i = 1; i < n; i++) { const L = Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]), m = Math.max(1, Math.ceil(L / 5)); for (let j = 1; j <= m; j++) Q.push([A[i - 1][0] + (A[i][0] - A[i - 1][0]) * j / m, A[i - 1][1] + (A[i][1] - A[i - 1][1]) * j / m]); }
      const R = Q.filter((q) => ic(q[0], q[1])); if (R.length < 2) continue;
      const Y = { tur, bag, kes, P: R.map((q) => [q[0], 0, q[1]]) };
      kesimBol(Y, kesen);
    }
  }
  function yolGrup() {   // köprü grupları: birbirine yakın ve aynı yönde geçen hatlar tek köprüde
    const kesen = KESEN; kesen.sort((a, b) => a.s - b.s);
    for (const q of kesen) { const g = KOPRU.find((g) => Math.abs(g.s - q.s) < 5 && (g.ray === (q.Y.tur === 3))); if (g) { g.H.push(q); g.s = g.H.reduce((t, w) => t + w.s, 0) / g.H.length; } else KOPRU.push({ s: q.s, ray: q.Y.tur === 3, H: [q] }); }
    for (const g of KOPRU) {
      // yükseklik: kesimin iki kenarındaki arazi ile gabarinin büyüğü; Sazlıdere Köprüsü'nde (km 32) tabla sudan 79 m
      g.gercek = Math.abs(g.s * 8 / 100 - 32.15) < 0.6; const enAz = g.gercek ? 79 * DIK : GABARI;
      const ya = Math.max(enAz, ...g.H.map((q) => q.a[1] + 0.35)), yb = Math.max(enAz, ...g.H.map((q) => q.b[1] + 0.35)); g.ya = ya; g.yb = yb;
      for (const q of g.H) { q.a[1] = ya; q.b[1] = yb; }
    }
  }
  function kesimBol(Y, kesen) {   // kanalın kesimine giren bölümü ayır: ana hatlarda köprü olur, küçük bağlantılarda yol kenarda biter
    const P = Y.P, ici = P.map((q) => { const k = izdus(q[0], q[2]); if (k.uc) return null; const an = Math.abs(k.n), ke = kenarAl(k.s, k.n >= 0 ? 0 : 1), w = ke ? ke.n : SU + 3; return an < w + 1.5 ? k : null; });
    let i = 0, once = null;
    while (i < P.length) {
      if (ici[i]) { i++; continue; }
      let j = i; while (j + 1 < P.length && !ici[j + 1]) j++;
      const T = { tur: Y.tur, bag: Y.bag, P: P.slice(i, j + 1).map((q) => [q[0], 0, q[2]]), uc: [null, null] };
      if (once && i > 0) {
        const a = once.P[once.P.length - 1], b = T.P[0], ka = izdus(a[0], a[2]), kb = izdus(b[0], b[2]);
        if (ka.n * kb.n < 0 && !Y.bag) { a[1] = taban(a[0], a[2]); b[1] = taban(b[0], b[2]); const q = { Y: { tur: Y.tur }, a, b, s: (ka.s + kb.s) / 2, A: once, B: T }; if (Y.tur === 3 || Y.tur < 3) { kesen.push(q); once.uc[1] = q; T.uc[0] = q; } }
      }
      if (T.P.length > 1) { YOL.push(T); once = T; } else if (T.P.length === 1) once = T;
      i = j + 1;
    }
  }
  function yolKot(Y) {
    const P = Y.P, n = P.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); Y.S = S;
    const g = GEN[Y.tur] * (Y.bag ? 0.6 : 1) / 2, ya = Y.uc[0] ? Y.uc[0].b[1] : null, yb = Y.uc[1] ? Y.uc[1].a[1] : null, H = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = -(b[2] - a[2]) / l * g, dz = (b[0] - a[0]) / l * g; let h = -9;
      for (const k of [-1, 0, 1]) { h = Math.max(h, taban(P[i][0] + dx * k, P[i][2] + dz * k)); }
      const w = golY(P[i][0], P[i][2]); H[i] = Math.max(h, 0.12, w === null ? 0 : w + 0.25);
    }
    // yol boyuna yumuşar (yarma ve dolgu): küçük tümsekler yola yansımasın, ama yol toprağın altına inmesin
    for (let t = 0; t < 3; t++) { const K2 = H.slice(); for (let i = 1; i < n - 1; i++) H[i] = Math.max(K2[i] , (K2[i - 1] + K2[i] + K2[i + 1]) / 3); }
    for (let i = 0; i < n; i++) {
      let y = H[i] + 0.07; if (ya !== null) y = Math.max(y, ya - EGIM * S[i]); if (yb !== null) y = Math.max(y, yb - EGIM * (S[n - 1] - S[i])); P[i][1] = y;
    }
    if (Y.son) { const k = Y.son.uc ? n - 1 : 0, f = Y.son.y - P[k][1]; for (let i = 0; i < n; i++) { const d = Y.son.uc ? S[n - 1] - S[i] : S[i]; if (d < 40) P[i][1] = Math.max(P[i][1] + f * (1 - d / 40), H[i] + 0.05); } P[k][1] = Y.son.y; }   // İstanbul'dan gelen yolla aynı kot
    Y.alt = H;
  }
  function yolDoku(tur) {   // enine kesit u, boyuna v
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    if (tur === 3) { x.fillStyle = '#8b8378'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#6d655b'; for (let i = 0; i < 8; i++) x.fillRect(14, i * 8, 36, 4); x.fillStyle = '#b9b9ba'; x.fillRect(21, 0, 2.5, 64); x.fillRect(41, 0, 2.5, 64); }
    else { const s = [3, 2, 2][tur]; x.fillStyle = '#66686b'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; x.fillRect((i * 37) % 64, (i * 23) % 64, 3, 5); } x.fillStyle = '#eceae2'; x.fillRect(4, 0, 1.6, 64); x.fillRect(58.4, 0, 1.6, 64); for (let k = 1; k < s; k++) x.fillRect(5 + 54 * k / s - 0.7, 0, 1.4, 30); }
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  let YM = null; const kova = new Map(), ayak = [], yan = { p: [], i: [] };
  function yolCiz(dilim, kac) {
    const taze = (t, x, z) => { const k = t + '|' + Math.floor(x / 420) + '|' + Math.floor(z / 420); let q = kova.get(k); if (!q) kova.set(k, q = { t, p: [], u: [], i: [] }); return q; };
    for (let w = dilim; w < YOL.length; w += kac) { const Y = YOL[w];
      const g = GEN[Y.tur] * (Y.bag ? 0.6 : 1) / 2, P = Y.P, n = P.length, N = [];
      for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; N.push([-(b[2] - a[2]) / l, (b[0] - a[0]) / l]); }
      let sonAyak = -9;
      for (let i = 0; i + 1 < n; i++) {
        const q = taze(Y.tur, P[i][0], P[i][2]), o = q.p.length / 3;
        for (const k of [i, i + 1]) for (const s of [-1, 1]) { q.p.push(P[k][0] + N[k][0] * g * s, P[k][1], P[k][2] + N[k][1] * g * s); q.u.push(s < 0 ? 0 : 1, Y.S[k] / 1.6); }
        q.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
        const f0 = P[i][1] - Y.alt[i], f1 = P[i + 1][1] - Y.alt[i + 1];
        if (f0 > 0.35 || f1 > 0.35) {   // viyadük: tabla kalınlığı ve ayaklar
          for (const s of [-1, 1]) { const v = yan.p.length / 3; for (const k of [i, i + 1]) yan.p.push(P[k][0] + N[k][0] * g * s, P[k][1] + 0.1, P[k][2] + N[k][1] * g * s, P[k][0] + N[k][0] * g * s * 0.86, P[k][1] - 0.32, P[k][2] + N[k][1] * g * s * 0.86); yan.i.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
          { const v = yan.p.length / 3; for (const k of [i, i + 1]) for (const s of [-1, 1]) yan.p.push(P[k][0] + N[k][0] * g * s * 0.86, P[k][1] - 0.32, P[k][2] + N[k][1] * g * s * 0.86); yan.i.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
          if (Y.S[i] - sonAyak > 5.5 && f0 > 0.5) { sonAyak = Y.S[i]; ayak.push([P[i][0], Y.alt[i] - 0.6, P[i][2], P[i][1] - 0.3, Math.atan2(N[i][0], N[i][1]), g]); }
        }
      }
    }
  }
  function tunelAgzi() {   // yolun yeraltına indiği yerler: beton ağız, içi karanlık (yol ortada kesilmiş görünmesin)
    const p = D.al('tunel'), n = p.length / 4, uc = new Map(), an = (x, z) => Math.round(x) * 10000 + Math.round(z); if (!n) return;
    for (const Y of YOL) for (const q of [Y.P[0], Y.P[Y.P.length - 1]]) uc.set(an(q[0], q[2]), q[1]);
    const kutu = new THREE.BoxGeometry(1, 1, 1), bt = new THREE.InstancedMesh(kutu, I.malz('#b9b5aa'), n * 3), ic_ = new THREE.InstancedMesh(kutu, new THREE.MeshBasicMaterial({ color: '#14171a' }), n), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    for (let i = 0; i < n; i++) {
      const x = V.x0 + p[i * 4] / 10, z = V.z0 + p[i * 4 + 1] / 10, a = p[i * 4 + 2] / 1000 - Math.PI, t = p[i * 4 + 3], g = GEN[t & 3] * (t & 4 ? 0.6 : 1) / 2 + 0.12, sx = Math.sin(a), sz = Math.cos(a); let y = null;
      for (let u = -1; u < 2 && y === null; u++) for (let v = -1; v < 2; v++) { const h = uc.get(an(x, z) + u * 10000 + v); if (h !== undefined) { y = h; break; } } if (y === null) y = taban(x, z) + 0.07;
      const koy = (im, k, w, h, d, yan_, yy, ile) => { o.position.set(x + sx * ile + sz * yan_, yy, z + sz * ile - sx * yan_); o.rotation.set(0, a, 0); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(k, o.matrix); };
      koy(bt, i * 3, 0.28, 1.5, 2.6, g + 0.14, y + 0.45, 1.1); koy(bt, i * 3 + 1, 0.28, 1.5, 2.6, -g - 0.14, y + 0.45, 1.1); koy(bt, i * 3 + 2, g * 2 + 0.72, 0.34, 2.8, 0, y + 1.2, 1.1); koy(ic_, i, g * 2 + 0.1, 1.5, 0.2, 0, y + 0.4, 1.6);
    }
    bt.castShadow = true; for (const m of [bt, ic_]) { m.matrixAutoUpdate = false; m.frustumCulled = false; G.add(m); } K.tunelSay = n;
  }
  function yolAg(dilim, kac) {
    let no = 0; for (const q of kova.values()) { if (no++ % kac !== dilim) continue; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); ge.setIndex(q.i); const nn = new Float32Array(q.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const m = new THREE.Mesh(ge, YM[q.t]); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); uzakta(m, 1300); }
    if (dilim < kac - 1) return; kova.clear(); const kenarM = I.malz('#a7a59d');
    if (yan.i.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(yan.p, 3)); ge.setIndex(yan.i); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ color: '#b3b0a7', roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); }
    if (ayak.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kenarM, ayak.length), o = new THREE.Object3D(); ayak.forEach(([x, y0, z, y1, a, g], i) => { o.position.set(x, (y0 + y1) / 2, z); o.rotation.set(0, a, 0); o.scale.set(0.34, Math.max(0.1, y1 - y0), g * 1.1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; G.add(im); }
    tunelAgzi(); K.YOL = YOL; K.KOPRU = KOPRU;
  }

  // yere yatan şeritler: keskin dönüşte ters dönen üçgen kararmasın, ışık hep üstten alınır
  function usten(m) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\n vec3 normal = normalize( vNormal );\n vec3 geometryNormal = normal;'); }; m.customProgramCacheKey = () => 'kanalYer'; return m; }

  /* ---------- ara sokaklar ----------
     Kanala 3 km'den yakın mahallelerin sokakları (caddeler 6-9 km): zemine yatan ince şeritler, trafiği yok. */
  let SKM = null; const skova = new Map(); let sokO = 0;
  function sokakDoku(ana) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#a9a59b'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#6b6d6f'; x.fillRect(5, 0, 22, 64); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; x.fillRect((i * 37) % 32, (i * 23) % 64, 3, 5); } if (ana) { x.fillStyle = '#dedcd2'; x.fillRect(15.4, 0, 1.2, 30); }
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 4; return d;
  }
  function sokakCiz(dilim, kac) {
    const B = D.al('sokB'), S = D.al('sokK'), F = D.al('sokD'), n = B.length, a = Math.floor(n * dilim / kac), b = Math.floor(n * (dilim + 1) / kac); if (!dilim) sokO = 0;
    for (let w = a; w < b; w++) {
      const m = B[w] & 32767, ana = 1 - (B[w] >> 15), g = ana ? 0.42 : 0.29; let x = S[w * 2], z = S[w * 2 + 1]; const P = [[V.x0 + x / 4, V.z0 + z / 4]];
      for (let i = 0; i < m; i++) { x += F[(sokO + i) * 2]; z += F[(sokO + i) * 2 + 1]; const u = P[P.length - 1], X = V.x0 + x / 4, Z = V.z0 + z / 4, L = Math.hypot(X - u[0], Z - u[1]), k = Math.max(1, Math.ceil(L / 7)); for (let j = 1; j <= k; j++) P.push([u[0] + (X - u[0]) * j / k, u[1] + (Z - u[1]) * j / k]); } sokO += m;
      if (K.bos && P.some((q) => K.bos(q[0], q[1]))) continue;
      const an = ana + '|' + Math.floor(P[0][0] / 420) + '|' + Math.floor(P[0][1] / 420); let q = skova.get(an); if (!q) skova.set(an, q = { ana, p: [], u: [], i: [] });
      let s = 0, o = q.p.length / 3; const N = P.length;
      for (let i = 0; i < N; i++) {
        const A = P[Math.max(0, i - 1)], C = P[Math.min(N - 1, i + 1)], l = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1, dx = -(C[1] - A[1]) / l * g, dz = (C[0] - A[0]) / l * g, X = P[i][0], Z = P[i][1]; if (i) s += Math.hypot(X - P[i - 1][0], Z - P[i - 1][1]);
        const y = taban(X, Z), y0 = Math.max(y, taban(X - dx, Z - dz)) + 0.045, y1 = Math.max(y, taban(X + dx, Z + dz)) + 0.045; q.p.push(X - dx, y0, Z - dz, X + dx, y1, Z + dz); q.u.push(0, s / 1.6, 1, s / 1.6); if (i) q.i.push(o - 2, o - 1, o, o, o - 1, o + 1); o += 2;
      }
    }
  }
  function sokakAg(dilim, kac) {
    if (!SKM) SKM = [0, 1].map((t) => usten(new THREE.MeshStandardMaterial({ map: sokakDoku(t), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide }))); let no = 0;
    for (const q of skova.values()) { if (no++ % kac !== dilim) continue; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); ge.setIndex(q.i); const nn = new Float32Array(q.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const m = new THREE.Mesh(ge, SKM[q.ana]); m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); uzakta(m, TAM ? 700 : 380); }
    if (dilim === kac - 1) skova.clear();
  }

  /* ---------- köprüler ----------
     Sazlıdere Köprüsü gerçek ve bitmek üzere (Aralık 2026): eğik askılı, 440 m ana açıklık, 210'ar m yan açıklık, 196 m kule,
     46 m tabla. Öbürleri proje belgelerinde yalnız "geçiş" olarak anılıyor; burada aynı türden, temsilî çizildi. */
  function kopruKur(no) {   // no: KOPRU sırası; her adımda bir köprü
    const LST = KOPRU.slice(no, no + 1); if (!LST.length) return;
    const grup = new THREE.Group(), beton = I.malz('#d6d3ca'), celik = I.malz('#e4e6e7'), koyu = I.malz('#8d9094'), kablo = [], KBL = I.malz('#eef0f0', { roughness: 0.5 });
    const kutu = (w, h, d, x, y, z, ry, m) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); g.rotation.y = ry; grup.add(g); return g; };
    const serit = [];
    for (const g of LST) {
      // bütün hatların orta çizgisi: aynı yöne bakan uçlar
      let ax = 0, az = 0, bx = 0, bz = 0; for (const q of g.H) { const ka = izdus(q.a[0], q.a[2]); const [p, r] = ka.n > 0 ? [q.a, q.b] : [q.b, q.a]; ax += p[0]; az += p[2]; bx += r[0]; bz += r[2]; }
      const n = g.H.length; ax /= n; az /= n; bx /= n; bz /= n; const ka = izdus(g.H[0].a[0], g.H[0].a[2]).n > 0, ya = ka ? g.ya : g.yb, yb = ka ? g.yb : g.ya;
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, vx = -uz, vz = ux, aci = Math.atan2(-uz, ux);
      let yari = 0; for (const q of g.H) for (const p of [q.a, q.b]) yari = Math.max(yari, Math.abs((p[0] - ax) * vx + (p[2] - az) * vz) + GEN[q.Y.tur] / 2); yari = g.gercek ? Math.max(yari, 2.3) : yari + 0.3; g.yari = yari;
      const nok = (t, v) => [ax + ux * t + vx * v, az + uz * t + vz * v], yT = (t) => ya + (yb - ya) * (t / L);
      Object.assign(g, { ax, az, bx, bz, ux, uz, vx, vz, L, yA: ya, yB: yb, aci });
      // tabla: kutu kesit
      const TA = 6, m = Math.max(2, Math.ceil(L / TA));
      for (let i = 0; i < m; i++) { const t = (i + 0.5) / m * L, [x, z] = nok(t, 0), e = Math.atan2(yb - ya, L), k = kutu(L / m + 0.05, 0.42, yari * 2, x, yT(t) - 0.24, z, aci, celik); k.rotation.order = 'YZX'; k.rotation.z = e; const k2 = kutu(L / m + 0.05, 0.3, yari * 1.2, x, yT(t) - 0.55, z, aci, koyu); k2.rotation.order = 'YZX'; k2.rotation.z = e;
        for (const s of [-1, 1]) { const [px, pz] = nok(t, s * (yari - 0.06)), kk = kutu(L / m + 0.05, 0.16, 0.08, px, yT(t) + 0.05, pz, aci, koyu); kk.rotation.order = 'YZX'; kk.rotation.z = e; } }
      // yol şeritleri köprüde
      for (const q of g.H) serit.push(q);
      // kuleler: suyun iki yanında, rıhtım kotunda (n = ±22)
      const kes = []; for (let t = 0; t <= L; t += 0.5) { const [x, z] = nok(t, 0), p = izdus(x, z); kes.push([t, p.n]); }
      const bul = (h) => { let e = null; for (const k of kes) if (!e || Math.abs(k[1] - h) < Math.abs(e[1] - h)) e = k; return e[0]; };
      let t1 = bul(22.2), t2 = bul(-22.2); if (t1 > t2) [t1, t2] = [t2, t1]; const orta = t2 - t1, YAN = Math.min(g.gercek ? 21 : orta * 0.48, t1 - 0.5, L - t2 - 0.5), yk = Math.max(6, YAN); g.t1 = t1; g.t2 = t2;
      const kuleUst = g.gercek ? 196 * DIK : yT(t1) + Math.min(17.5, orta * 0.4);
      for (const t of [t1, t2]) {
        const yt = yT(t), [cx, cz] = nok(t, 0), zemin = Math.max(-0.5, (kesitY(cx, cz) || { y: taban(cx, cz) }).y - 0.6), ust = g.gercek ? 196 * DIK : yt + (kuleUst - yT(t1));
        for (const s of [-1, 1]) {   // tabladan aşağı dik, yukarı doğru içe eğik iki ayak
          const dis = yari + 0.55, [x, z] = nok(t, s * dis); kutu(1.25, yt - zemin + 0.4, 0.95, x, (yt + 0.4 + zemin) / 2, z, aci, beton);
          const PARC = 6; for (let k = 0; k < PARC; k++) { const f = (k + 0.5) / PARC, y = yt + 0.4 + (ust - yt - 0.4) * f, w = dis * (1 - f * 0.78), [qx, qz] = nok(t, s * w), c = kutu(1.15 - 0.3 * f, (ust - yt - 0.4) / PARC * 1.04, 0.85 - 0.2 * f, qx, y, qz, aci, beton); c.rotation.order = 'YXZ'; c.rotation.x = -s * Math.atan2(dis * 0.78, ust - yt) * (1); }
        }
        kutu(1.1, 0.8, yari * 2 + 1.8, cx, yt - 1.2, cz, aci, beton); { const [tx, tz] = nok(t, 0); kutu(1.0, (ust - yt) * 0.3, 0.9, tx, ust - (ust - yt) * 0.15, tz, aci, beton); }
        // askı kabloları: yelpaze, iki düzlem
        const KS = TAM ? 16 : 9; for (const yon of [-1, 1]) for (let k = 1; k <= KS; k++) { const uz2 = (yon < 0 ? (t === t1 ? yk : orta / 2 - 0.8) : (t === t1 ? orta / 2 - 0.8 : yk)) * (0.12 + 0.88 * k / KS), tt = t + yon * uz2; if (tt < 0.3 || tt > L - 0.3) continue; for (const s of [-1, 1]) { const [x0, z0] = nok(tt, s * (yari - 0.1)), [x1, z1] = nok(t, s * 0.35); kablo.push([x0, yT(tt), z0, x1, ust - (ust - yt) * (0.03 + 0.24 * (1 - k / KS)), z1]); } }
      }
      // yan açıklık dışında kalan uzun köprüde ara ayaklar
      for (const [a, b] of [[0, t1 - yk], [t2 + yk, L]]) for (let t = a; t <= b + 0.1; t += Math.max(4.5, (b - a) / Math.max(1, Math.round((b - a) / 6)))) { const [x, z] = nok(t, 0), y0 = (kesitY(x, z) || { y: taban(x, z), su: false }); if (y0.su) continue; const h = yT(t) - 0.6 - y0.y; if (h > 0.4) kutu(0.5, h + 0.6, yari * 1.25, x, y0.y + h / 2 - 0.3, z, aci, beton); if (b - a < 1) break; }
    }
    const tek = I.birlestir(grup); G.add(tek);
    if (kablo.length) { const g = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), im = new THREE.InstancedMesh(g, KBL, kablo.length), o = new THREE.Object3D(), A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); kablo.forEach((k, i) => { A.set(k[0], k[1], k[2]); B.set(k[3], k[4], k[5]); o.position.copy(A).add(B).multiplyScalar(0.5); const l = A.distanceTo(B); o.quaternion.setFromUnitVectors(Y, B.sub(A).normalize()); o.scale.set(0.055, l, 0.055); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; G.add(im); }
    for (const q of serit) { const a = q.a, b = q.b, g = GEN[q.Y.tur] / 2, L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / L * g, nz = (b[0] - a[0]) / L * g, y = 0.045; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([a[0] - nx, a[1] + y, a[2] - nz, a[0] + nx, a[1] + y, a[2] + nz, b[0] - nx, b[1] + y, b[2] - nz, b[0] + nx, b[1] + y, b[2] + nz], 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, L / 1.6, 1, L / 1.6], 2)); ge.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); ge.setIndex([0, 1, 2, 2, 1, 3]); const m = new THREE.Mesh(ge, YM[q.Y.tur]); m.receiveShadow = true; G.add(m); }
    // çarpışma ve üstüne iniş: tabla ve kuleler
    for (const g of LST) {
      const m = Math.ceil(g.L / 3); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m * g.L, y = g.yA + (g.yB - g.yA) * t / g.L; I.donukKutu(KUT, g.ax + g.ux * t + K.ox, g.az + g.uz * t + K.oz, g.L / m, g.yari * 2, g.aci, y - 0.7, y + 0.05, 'kopru'); }
      for (const t of [g.t1, g.t2]) { const y = g.yA + (g.yB - g.yA) * t / g.L, ust = g.gercek ? 196 * DIK : y + 15; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const v = s * (g.yari + 0.55) * (k ? 1 - (k - 0.5) / 4 * 0.78 : 1), y0 = k ? y + (ust - y) * (k - 1) / 4 : 0, y1 = k ? y + (ust - y) * k / 4 : y, x = g.ax + g.ux * t + g.vx * v + K.ox, z = g.az + g.uz * t + g.vz * v + K.oz; KUT.push({ x0: x - 0.7, x1: x + 0.7, z0: z - 0.7, z1: z + 0.7, y0, ust: y1, ad: 'kopru' }); } }
    }
  }

  /* ---------- binalar (gerçek taban izleri; yüksekliği bilinmeyenlerde kat sayısı tahmin) ---------- */
  const BP = 12, BZ = 20, BK = new Map(), KARE = 60, BN = new Map();   // BK: çizim parçaları; BN: çarpışma kareleri
  let BM = null, BG = null;
  function binaHazirla(dilim, kac) {
    const k = D.al('binaK'), b = D.al('binaB'), top = TAM ? k.length / 2 : Math.min(k.length / 2, V.i.binaB.yakin + 16000), W = V.x1 - V.x0, H = V.z1 - V.z0;
    for (let i = Math.floor(top * dilim / kac); i < Math.floor(top * (dilim + 1) / kac); i++) {
      const x = V.x0 + k[i * 2] / 13, z = V.z0 + k[i * 2 + 1] / 13, w = b[i * 5] / 10, d = b[i * 5 + 1] / 10, a = b[i * 5 + 2] / 255 * PI, h = b[i * 5 + 3] * DIK, c = b[i * 5 + 4];
      const r = Math.min(w, d) * 0.45, y0 = Math.min(taban(x - r, z - r), taban(x + r, z - r), taban(x - r, z + r), taban(x + r, z + r)), y1 = Math.max(taban(x, z), y0); if (y1 < 0.05 || (K.bos && K.bos(x, z)) || (Math.abs(x - KULE[0]) < 2 && Math.abs(z - KULE[1]) < 2)) continue;
      const q = [x, y0 - 0.15, z, w, d, a, y1 - y0 + h + 0.15, c], p = Math.min(BP - 1, Math.floor((x - V.x0) / W * BP)) + ',' + Math.min(BZ - 1, Math.floor((z - V.z0) / H * BZ)); let l = BK.get(p); if (!l) BK.set(p, l = []); l.push(q);
      const kk = Math.floor(x / KARE) * 1000 + Math.floor(z / KARE); let m = BN.get(kk); if (!m) BN.set(kk, m = []); m.push(q);
    }
  }
  function binaMalz() {
    BG = new THREE.BoxGeometry(1, 1, 1); BG.translate(0, 0.5, 0);
    const pd = I.pencereDoku(); pd.wrapS = pd.wrapT = THREE.RepeatWrapping; const pi = I.pencereIsik(); pi.wrapS = pi.wrapT = THREE.RepeatWrapping;
    BM = new THREE.MeshStandardMaterial({ map: pd, roughness: 0.85, emissive: '#ffffff', emissiveMap: pi, emissiveIntensity: 0 });
    if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([BM, 0.9]);
    BM.onBeforeCompile = (sh) => {   // pencereler bina boyuna göre tekrarlanır; çatı düz renk (uydu görüntüsündeki çatı rengi)
      sh.vertexShader = 'varying float bnC;\n' + sh.vertexShader.replace('#include <uv_vertex>', ['#include <uv_vertex>', '#ifdef USE_INSTANCING', '  vec3 bnS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));', '  bnC = abs(normal.y); float bnE = abs(normal.x) > 0.5 ? bnS.z : bnS.x;', '  vUv = bnC > 0.5 ? vec2(0.01, 0.99) : vec2(uv.x * max(0.5, floor(bnE / 0.42 + 0.5)) * 0.25, uv.y * max(1.0, floor(bnS.y / 0.46 + 0.5)) * 0.25);', '#endif'].join('\n'));
      sh.fragmentShader = 'varying float bnC;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR\n  vec3 bnD = mix(vec3(0.84, 0.81, 0.75), vColor, 0.3); diffuseColor.rgb = bnC > 0.5 ? diffuseColor.rgb * vColor * 0.62 : mix(diffuseColor.rgb, vec3(0.66), 0.3) * bnD;\n#endif').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (bnC > 0.5) totalEmissiveRadiance *= 0.0;');
    };
    BM.customProgramCacheKey = () => 'kanalBina';
  }
  function binaParca(i, j) {
    const l = BK.get(i + ',' + j); if (!l) return;
    const g = BG.clone(), im = new THREE.InstancedMesh(g, BM, l.length), o = new THREE.Object3D(), c = new THREE.Color(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ym = 0;
    l.forEach((q, k) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[5], 0); o.scale.set(q[3], q[6], q[4]); o.updateMatrix(); im.setMatrixAt(k, o.matrix); const v = q[7]; const pr = (60 + (v >> 4) * 11) / 255, kz = (v & 15) / 15; c.setRGB(Math.min(1, pr * (1.03 + 0.3 * kz)), pr * (1 - 0.12 * kz), pr * (0.94 - 0.36 * kz)).convertSRGBToLinear(); im.setColorAt(k, c); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); ym = Math.max(ym, q[1] + q[6]); });
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, ym / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, ym) / 2 + 12);
    im.castShadow = TAM; im.receiveShadow = true; im.userData.parca = true; G.add(im); PARCALAR.push({ m: im, x: (x0 + x1) / 2, z: (z0 + z1) / 2, uz: (TAM ? 1500 : 800) + Math.hypot(x1 - x0, z1 - z0) / 2 });
  }

  /* ---------- büyük yapılar: gerçek taban çizgisiyle (terminal, hangar, AVM, stat, hastane) ---------- */
  const POLO = { p: 0, k: 0 }, POLV = new Map(); let POLM = null;
  function polHazirla(dilim, kac) {
    const P = D.al('polP'), B = D.al('polB'), Q = D.al('polK'), n = B.length / 4; if (!dilim) { POLO.p = POLO.k = 0; }
    for (let w = Math.floor(n * dilim / kac); w < Math.floor(n * (dilim + 1) / kac); w++) {
      const m = B[w * 4], h = B[w * 4 + 1] * DIK, v = B[w * 4 + 2], kn = B[w * 4 + 3], K0 = []; let yA = 1e9, yU = -1e9, cx = 0, cz = 0;
      for (let i = 0; i < m; i++) { const x = V.x0 + P[(POLO.p + i) * 2] / 13, z = V.z0 + P[(POLO.p + i) * 2 + 1] / 13, y = taban(x, z); K0.push(new THREE.Vector2(x, z)); yA = Math.min(yA, y); yU = Math.max(yU, y); cx += x / m; cz += z / m; } POLO.p += m;
      const ust = (yA + yU) / 2 + h, alt = yA - 0.3; if (yU < 0.05) { POLO.k += kn; continue; }
      for (let i = 0; i < kn; i++) { const o = (POLO.k + i) * 4, x = V.x0 + Q[o] / 13, z = V.z0 + Q[o + 1] / 13, kk = Math.floor(x / KARE) * 1000 + Math.floor(z / KARE); let l = BN.get(kk); if (!l) BN.set(kk, l = []); l.push([x, alt, z, Q[o + 2] / 13, Q[o + 3] / 13, 0, ust - alt, 0]); } POLO.k += kn;
      const hava = cz < -2500 && cx > -2400 && cx < -1500, an = hava + '|' + Math.floor(cx / 480) + '|' + Math.floor(cz / 480); let q = POLV.get(an); if (!q) POLV.set(an, q = { hava, p: [], u: [], c: [], n: [], i: [] });
      const pr = (60 + (v >> 4) * 11) / 255, kz = (v & 15) / 15, C = new THREE.Color(Math.min(1, pr * (1.03 + 0.3 * kz)), pr * (1 - 0.12 * kz), pr * (0.94 - 0.36 * kz)).convertSRGBToLinear(), dv = hava ? [0.62, 0.72, 0.8] : [0.8, 0.78, 0.73];
      const yon = THREE.ShapeUtils.isClockWise(K0) ? 1 : -1, ys = Math.max(1, Math.floor((ust - yA) / 0.46 + 0.5)) * 0.25; let o = q.p.length / 3;
      for (let i = 0; i < m; i++) { const a = K0[i], b = K0[(i + 1) % m], L = a.distanceTo(b); if (L < 0.02) continue; const nx = -(b.y - a.y) / L * yon, nz = (b.x - a.x) / L * yon, u = Math.max(0.5, Math.floor(L / 0.42 + 0.5)) * 0.25; q.p.push(a.x, alt, a.y, b.x, alt, b.y, a.x, ust, a.y, b.x, ust, b.y); q.u.push(0, 0, u, 0, 0, ys, u, ys); for (let k = 0; k < 4; k++) { q.n.push(nx, 0, nz); q.c.push(...dv); } q.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); o += 4; }
      const uc = THREE.ShapeUtils.triangulateShape(K0, []); for (const a of K0) { q.p.push(a.x, ust, a.y); q.u.push(0.01, 0.99); q.n.push(0, 1, 0); q.c.push(C.r * 0.66, C.g * 0.66, C.b * 0.66); } for (const t of uc) { const A = K0[t[0]], E = K0[t[1]], F = K0[t[2]]; if ((E.x - A.x) * (F.y - A.y) - (E.y - A.y) * (F.x - A.x) < 0) q.i.push(o + t[0], o + t[1], o + t[2]); else q.i.push(o + t[0], o + t[2], o + t[1]); }
    }
    if (dilim < kac - 1) return;
    POLM = new THREE.MeshStandardMaterial({ map: BM.map, roughness: 0.8, vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: BM.emissiveMap, emissiveIntensity: 0 }); const PH = POLM.clone(); PH.emissive.set('#ffe7bd'); if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([POLM, 0.9], [PH, 2.6]); for (const q of POLV.values()) { const g = new THREE.BufferGeometry(); for (const [ad, d, k] of [['position', q.p, 3], ['uv', q.u, 2], ['normal', q.n, 3], ['color', q.c, 3]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, k)); g.setIndex(q.i); const m = new THREE.Mesh(g, q.hava ? PH : POLM); m.castShadow = TAM; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.parca = true; G.add(m); uzakta(m, TAM ? 1700 : 1000); } POLV.clear();
  }

  /* ---------- havalimanları ----------
     İstanbul Havalimanı'nın beş ana pisti, doğu-batı pisti, taksi yolları ve apronları; güneyde Atatürk Havalimanı'nın pisti (OpenStreetMap). */
  const KULE = [-2237, -2976];
  function pistlerAcik() {   // havalimanı pistlerine İHA ile inilebilir (iha.js: yalnız pist şeridi, apronu yok)
    if (!window.IHA || !IHA.MEYDANLAR || !IHA.MEYDANLAR.length) return; const P = D.al('havP'), B = D.al('havB'); let o = 0, no = 0; K.pistSerit = [];
    for (let w = 0; w < B.length / 2; w++) { if (B[w * 2 + 1] === 0) { const a = [V.x0 + P[o * 2] / 13, V.z0 + P[o * 2 + 1] / 13], b = [V.x0 + P[o * 2 + 2] / 13, V.z0 + P[o * 2 + 3] / 13], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ad = V.pist[no++] || ['', ''], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.pistSerit.push([x + K.ox, z + K.oz, (b[0] - a[0]) / L, (b[1] - a[1]) / L, L / 2]); IHA.MEYDANLAR.push({ ad: ad[0] ? 'İstanbul Havalimanı ' + ad.join('/') : z > 0 ? 'Atatürk Havalimanı' : 'İstanbul Havalimanı', x: x + K.ox, z: z + K.oz, yon: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), L: Math.hypot(b[0] - a[0], b[1] - a[1]), W: 3.4, olc: 0.15, y: taban(x, z) + 0.09, sade: true }); } o += B[w * 2]; }
  }
  function pistDoku() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#4b4d50'; x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; x.fillRect((i * 37) % 128, (i * 61) % 256, 5, 9); } x.fillStyle = '#eeeeea'; x.fillRect(12, 0, 3, 256); x.fillRect(113, 0, 3, 256); x.fillRect(62, 30, 4, 128);
    const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  function esikDoku(ad) {   // pist başı: eşik çizgileri ve pist numarası
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#4b4d50'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#eeeeea'; x.fillRect(12, 0, 3, 256); x.fillRect(113, 0, 3, 256);
    for (let i = 0; i < 12; i++) x.fillRect(19 + i * 7.8 + (i > 5 ? 2 : 0), 150, 4, 92); x.textAlign = 'center'; x.font = 'bold 44px sans-serif'; x.fillText(ad.slice(0, 2), 64, 128); if (ad[2]) x.fillText(ad[2], 64, 82);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 8; return d;
  }
  function havaKur(no) {
    const P = D.al('havP'), B = D.al('havB'), n = B.length / 2, nok = (i) => [V.x0 + P[i * 2] / 13, V.z0 + P[i * 2 + 1] / 13], mal = (o) => usten(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.95, polygonOffset: true, side: THREE.DoubleSide }, o)));
    const ag = (q, m, uz) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); if (q.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); const nn = new Float32Array(q.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setIndex(q.i); const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.matrixAutoUpdate = false; G.add(me); uzakta(me, uz); return me; };
    const yeni = () => ({ p: [], u: [], i: [] });
    const serit = (q, L, g, yuk, ad, vb) => {   // ince şerit; araziye oturur
      const R = [L[0]]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / ad)); for (let j = 1; j <= m; j++) R.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); }
      let s = 0, o = q.p.length / 3; for (let i = 0; i < R.length; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = -(b[1] - a[1]) / l * g, dz = (b[0] - a[0]) / l * g, X = R[i][0], Z = R[i][1]; if (i) s += Math.hypot(X - R[i - 1][0], Z - R[i - 1][1]); const y = Math.max(taban(X, Z), taban(X - dx, Z - dz), taban(X + dx, Z + dz)) + yuk; q.p.push(X - dx, y, Z - dz, X + dx, y, Z + dz); q.u.push(0, s / vb, 1, s / vb); if (i) q.i.push(o - 2, o - 1, o, o, o - 1, o + 1); o += 2; }
    };
    let o = 0; const M = {};
    if (no === 0) {   // apron
      const q = yeni(); for (let w = 0; w < n; w++) { const m = B[w * 2]; if (B[w * 2 + 1] === 2) { const K0 = []; for (let i = 0; i < m; i++) { const [x, z] = nok(o + i); K0.push(new THREE.Vector2(x, z)); }
        // apron büyük: 12 birimlik karelere bölünür ki arazinin eğimine uysun
        const x0 = Math.min(...K0.map((a) => a.x)), x1 = Math.max(...K0.map((a) => a.x)), z0 = Math.min(...K0.map((a) => a.y)), z1 = Math.max(...K0.map((a) => a.y)), kir = (L, ek, sn, yn) => { const R = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], da = (a[ek] - sn) * yn, db = (b[ek] - sn) * yn; if (da >= 0) R.push(a); if ((da < 0) !== (db < 0)) { const t = da / (da - db); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return R; };
        for (const t of THREE.ShapeUtils.triangulateShape(K0, [])) { const U = t.map((k) => [K0[k].x, K0[k].y]), ux0 = Math.min(U[0][0], U[1][0], U[2][0]), ux1 = Math.max(U[0][0], U[1][0], U[2][0]), uz0 = Math.min(U[0][1], U[1][1], U[2][1]), uz1 = Math.max(U[0][1], U[1][1], U[2][1]);
          for (let a = Math.floor(ux0 / 10) * 10; a < ux1; a += 10) { const S = kir(kir(U, 0, a, 1), 0, a + 10, -1); if (S.length < 3) continue; for (let b = Math.floor(uz0 / 10) * 10; b < uz1; b += 10) { const Y = kir(kir(S, 1, b, 1), 1, b + 10, -1); if (Y.length < 3) continue; const o0 = q.p.length / 3; for (const [x, z] of Y) { q.p.push(x, taban(x, z) + 0.05, z); q.u.push(x / 6, z / 6); } const ters = (U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[1][1] - U[0][1]) * (U[2][0] - U[0][0]) > 0; for (let k = 1; k + 1 < Y.length; k++) ters ? q.i.push(o0, o0 + k + 1, o0 + k) : q.i.push(o0, o0 + k, o0 + k + 1); } } } } o += m; }
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#b1aea6'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '60,55,50'},.07)`; x.fillRect((i * 37) % 64, (i * 23) % 64, 6, 6); } x.strokeStyle = 'rgba(70,66,60,.45)'; x.strokeRect(0.5, 0.5, 63, 63); const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 4; ag(q, mal({ map: d, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1500);
    } else if (no === 1) {   // taksi yolları
      const q = yeni(); for (let w = 0; w < n; w++) { const m = B[w * 2]; if (B[w * 2 + 1] === 1) { const L = []; for (let i = 0; i < m; i++) L.push(nok(o + i)); serit(q, L, 1.25, 0.07, 10, 4); } o += m; }
      const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#5d5f61'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#d9b23a'; x.fillRect(31, 0, 2, 32); const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.encoding = THREE.sRGBEncoding; d.anisotropy = 4; ag(q, mal({ map: d, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 1300);
    } else if (no === 2) {   // pistler
      const q = yeni(), ES = []; for (let w = 0; w < n; w++) { const m = B[w * 2]; if (B[w * 2 + 1] === 0) { const a = nok(o), b = nok(o + 1); serit(q, [a, b], 3.1, 0.09, 10, 12); ES.push([a, b, (V.pist[ES.length] || ['', ''])]); } o += m; }
      ag(q, mal({ map: pistDoku(), polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 1900);
      for (const [a, b, ad] of ES) for (const [u, v, no_] of [[a, b, ad[0]], [b, a, ad[1]]]) { if (!no_) continue; const l = Math.hypot(v[0] - u[0], v[1] - u[1]), e = yeni(); serit(e, [[u[0] + (v[0] - u[0]) / l * 0.8, u[1] + (v[1] - u[1]) / l * 0.8], [u[0] + (v[0] - u[0]) / l * 13.2, u[1] + (v[1] - u[1]) / l * 13.2]], 3.1, 0.1, 6.2, 12.4); ag(e, mal({ map: esikDoku(no_), polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 700); }
      // körüklerdeki yolcu uçakları (temsilî, işaretsiz)
      { const U = D.al('ucak'), gr = new THREE.Group(), be = I.malz('#eef0f1', { roughness: 0.4 }), gri = I.malz('#aab0b6', { roughness: 0.5 }), koyu = I.malz('#39424b'), ek = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.rotation.set(rx, ry, rz); gr.add(a); };
        ek(new THREE.CylinderGeometry(0.27, 0.27, 3.3, 10), be, 0, 0.62, 0, PI / 2); { const b = new THREE.SphereGeometry(0.27, 10, 6); b.scale(1, 1, 1.7); ek(b, be, 0, 0.62, 1.65); } ek(new THREE.CylinderGeometry(0.27, 0.07, 1.1, 10), be, 0, 0.68, -2.18, PI / 2 + 0.06); ek(new THREE.BoxGeometry(0.44, 0.08, 0.12), koyu, 0, 0.74, 1.9);
        const kanat = (u, k0, k1, ok) => { const g = new THREE.BufferGeometry(), P2 = []; for (const s of [1, -1]) { const A = [0, 0.02, k0 / 2], B = [0, 0.02, -k0 / 2], C = [s * u, 0.16, -ok + k1 / 2], E = [s * u, 0.16, -ok - k1 / 2]; P2.push(...A, ...B, ...C, ...C, ...B, ...E); } g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P2.length / 3).fill([0, 1, 0]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P2.length / 3 * 2).fill(0), 2)); return g; };
        gri.side = THREE.DoubleSide; ek(kanat(1.8, 0.85, 0.25, 0.85), gri, 0, 0.46, 0.25); ek(kanat(0.68, 0.45, 0.2, 0.35), gri, 0, 0.72, -2.3); { const g = new THREE.BoxGeometry(0.06, 0.85, 0.55); ek(g, be, 0, 1.12, -2.4, -0.45); } for (const s of [-1, 1]) ek(new THREE.CylinderGeometry(0.13, 0.12, 0.42, 8), be, s * 0.62, 0.32, 0.35, PI / 2); for (const [a, b] of [[0, 1.4], [0.3, -0.2], [-0.3, -0.2]]) ek(new THREE.BoxGeometry(0.06, 0.36, 0.1), koyu, a, 0.18, b);
        const tek = I.birlestir(gr), ob = new THREE.Object3D(); tek.traverse((m) => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, m.material, U.length / 3); for (let i = 0; i < U.length / 3; i++) { const x = V.x0 + U[i * 3] / 13, z = V.z0 + U[i * 3 + 1] / 13; ob.position.set(x, taban(x, z) + 0.06, z); ob.rotation.set(0, U[i * 3 + 2] / 1000 - PI, 0); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); } im.castShadow = TAM; im.frustumCulled = false; G.add(im); PARCALAR.push({ m: im, x: -2030, z: -2720, uz: 900 }); }); }
      // hava trafik kontrol kulesi: 90 m, lale biçimli
      const y = taban(KULE[0], KULE[1]), gv = new THREE.LatheGeometry([[0.95, 0], [0.62, 2], [0.5, 5], [0.55, 8], [0.95, 10.4], [1.35, 11.8], [1.4, 12.3], [1.05, 12.9], [0.5, 13.5], [0, 13.5]].map((k) => new THREE.Vector2(k[0], k[1])), 20), ku = new THREE.Mesh(gv, I.malz('#e8ebee', { roughness: 0.45 })), cam = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.4, 0.5, 20, 1, true), I.malz('#24343f', { roughness: 0.2 })); ku.position.set(KULE[0], y, KULE[1]); cam.position.set(KULE[0], y + 12.05, KULE[1]); ku.castShadow = true; G.add(ku, cam);
      KUT.push({ x0: KULE[0] - 0.9 + K.ox, x1: KULE[0] + 0.9 + K.ox, z0: KULE[1] - 0.9 + K.oz, z1: KULE[1] + 0.9 + K.oz, y0: y, ust: y + 13.5, ad: 'kule' });
    }
  }

  /* ---------- deniz, gemiler ---------- */
  let GEMI = null, SAMAN = null;
  function denizIsleri() {
    // ağızlardaki dalgakıranlar (proje haritasındaki çalışma alanı ana hatlarına göre, temsilî)
    const p = [], ix = [], tas = ayrintili(new THREE.MeshStandardMaterial({ color: '#8d8a82', roughness: 1, flatShading: true }), 1.3);
    const kol = (N) => { let on = null; for (let i = 0; i < N.length; i++) { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, o = p.length / 3, r = () => (rnd() - 0.5) * 0.35; for (const [w, y] of [[-3.4, -1.2], [-1.1, 0.75], [1.1, 0.75], [3.4, -1.2]]) p.push(N[i][0] + nx * w + r(), y + r() * 0.5, N[i][1] + nz * w + r()); if (on !== null) for (let k = 0; k < 3; k++) ix.push(on + k, o + k, on + k + 1, on + k + 1, o + k, o + k + 1); on = o; } };
    const cizgi = (s0, s1, n0, n1) => { const L = [], m = 40; for (let i = 0; i <= m; i++) { const t = i / m, q = K.nokta(s0 + (s1 - s0) * t, n0 + (n1 - n0) * t * t); L.push([q.x - K.ox, q.z - K.oz]); } return L; };
    let k0 = 0; while (k0 < D.m && !D.ken[k0 * 2] && !D.ken[k0 * 2 + 1]) k0++; let k1 = D.m - 1; while (k1 > 0 && !D.ken[k1 * 2] && !D.ken[k1 * 2 + 1]) k1--;
    for (const s of [1, -1]) { kol(cizgi(k0 + 1, Math.max(1, k0 - 26), s * 24, s * 34)); kol(cizgi(k1 - 1, Math.min(D.m - 2, k1 + 13), s * 24, s * 30)); }
    K.karaIlk = k0; K.karaSon = k1;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, tas); m.material.side = THREE.DoubleSide; G.add(m);
    // gölden geçen bölümde kanalı gösteren şamandıralar: kırmızı iskele, yeşil sancak
    const S = [[], []]; for (let s = 2; s < D.m - 2; s += 5) for (const y of [0, 1]) if (!D.ken[Math.round(s) * 2 + y] && s > 6) { const q = K.nokta(s, y ? -SU : SU); S[y].push([q.x - K.ox, q.z - K.oz]); }
    S.forEach((l, y) => { if (!l.length) return; const gg = new THREE.ConeGeometry(0.32, 1.1, 8); gg.translate(0, 0.5, 0); const im = new THREE.InstancedMesh(gg, I.malz(y ? '#c8342a' : '#1f8f4c'), l.length), o = new THREE.Object3D(); l.forEach(([x, z], i) => { o.position.set(x, 0, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; G.add(im); });
  }
  /* Resmî işletme ilkesi: tek yönlü trafik, 12 saat kuzeye, 12 saat güneye. Makette de öyle: öğleye kadar kuzeye, öğleden sonra güneye. */
  K.gorTazele = () => { yt = 0; };   // gezinti başka yere sıçrayınca parçalar hemen seçilsin
  // gezinti müziği (istanbul-gezinti.js): hattın hangi bölümündeyiz. Bölgenin dışında null.
  K.muzikYeri = function (p) {
    if (!K.hazir) return null; const x = p.x - K.ox, z = p.z - K.oz; if (!K.etkin && x > V.x1 - 40) return null;
    const s = izdus(x, z).s; return s > 478 ? 'k-gol' : s > 352 ? 'k-sazli' : s > 205 ? 'k-vadi' : s > 92 ? 'k-yarma' : 'k-kara';
  };
  K.yon = function () { const h = new Date(Date.now() + 3 * 3600e3).getUTCHours(); return h < 12 ? -1 : 1; };   // −1: kuzeye (s azalır)
  function gemiKur() {
    if (!window.IST_DENIZ || !IST_DENIZ.model) return;
    const T = {}; for (const [ad, L] of [['tanker', 27.5], ['konteyner', 35]]) { const m = IST_DENIZ.model(ad), f = L / m.L; m.geo.scale(f, f, ad === 'konteyner' ? 4.9 / m.B : 4.8 / m.B); m.geo.computeBoundingSphere(); T[ad] = { geo: m.geo, L, n: 0 }; }
    { const m = IST_DENIZ.model('surat') ; T.romorkor = { geo: romorkorGeo() || m.geo, L: 3.2, n: 0 }; }
    const y = K.yon(), L = [], ara = TAM ? 30 : 42; let k = 0; for (let s = 6; s < D.m - 12; s += ara, k++) { const tip = k % 3 === 1 ? 'konteyner' : 'tanker'; L.push({ tip, s, v: 1.9 }); if (tip === 'tanker') { L.push({ tip: 'romorkor', s: s + y * 3.6, v: 1.9 }); L.push({ tip: 'romorkor', s: s - y * 3.4, v: 1.9 }); } else L.push({ tip: 'romorkor', s: s + y * 4.1, v: 1.9 }); }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); for (const ad in T) { const n = L.filter((g) => g.tip === ad).length; T[ad].im = new THREE.InstancedMesh(T[ad].geo, mat, n); T[ad].im.frustumCulled = false; T[ad].im.castShadow = TAM; T[ad].im.userData.dinamik = true; G.add(T[ad].im); }
    for (const g of L) g.i = T[g.tip].n++;
    GEMI = { L, T, y, o: new THREE.Object3D() }; K.GEMI = GEMI; gemiAdim(0);
  }
  function romorkorGeo() {
    const P = [], C = [], N = [], c = new THREE.Color(), kat = (g, renk, x, y, z) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(renk).convertSRGBToLinear(); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); };
    const s = new THREE.Shape(); s.moveTo(-1.6, -0.5); s.lineTo(0.7, -0.55); s.quadraticCurveTo(1.6, -0.35, 1.6, 0); s.quadraticCurveTo(1.6, 0.35, 0.7, 0.55); s.lineTo(-1.6, 0.5); const e = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }); e.rotateX(-PI / 2);
    kat(e, '#23282d', 0, -0.2, 0); kat(new THREE.BoxGeometry(1.3, 0.45, 0.75), '#f3f1ea', 0.1, 0.55, 0); kat(new THREE.BoxGeometry(0.7, 0.4, 0.62), '#f3f1ea', 0.25, 0.95, 0); kat(new THREE.BoxGeometry(0.72, 0.16, 0.64), '#24323d', 0.25, 1.0, 0); kat(new THREE.CylinderGeometry(0.13, 0.15, 0.5, 8), '#c8392b', -0.45, 1.0, 0); kat(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), '#cccccc', 0.1, 1.5, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
  }
  function gemiAdim(dt) {
    if (!GEMI) return; const y = GEMI.y, o = GEMI.o, B = D.m - 8;
    for (const g of GEMI.L) { g.s += y * g.v * dt / 8; if (g.s < 5) g.s += B - 5; else if (g.s > B) g.s -= B - 5; const q = K.nokta(g.s, 0); o.position.set(q.x - K.ox, 0.02, q.z - K.oz); o.rotation.set(0, Math.atan2(-q.tz * y, q.tx * y), 0); o.updateMatrix(); GEMI.T[g.tip].im.setMatrixAt(g.i, o.matrix); g.x = q.x; g.z = q.z; }
    for (const ad in GEMI.T) GEMI.T[ad].im.instanceMatrix.needsUpdate = true;
  }

  /* ---------- ağaçlar: orman haritasından, yalnız uçuşun çevresinde ---------- */
  const AG = { bit: null, nx: 0, nz: 0, a: 5, kare: new Map(), bos: [], g: null, m: null, T: 100 };
  function agacHazirla() {
    const q = V.i.orman; AG.bit = D.al('orman'); AG.nx = q.nx; AG.nz = q.nz; AG.a = q.a;
    // bir küme: bir hücrelik (50 m) meşe topluluğu; altı açık taçlar, dipte koyu
    const P = [], N = [], C = [], ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position; let t = 77; const r = () => (t = (t * 16807) % 2147483647) / 2147483647, n = new THREE.Vector3();
    for (const [x, z, w, h] of [[-1.15, -0.8, 1.25, 1.02], [1.2, -0.55, 1.1, 0.88], [0.05, 1.2, 1.3, 1.1]]) {
      const kay = new Map(), yer = (i) => { const k = [ico.getX(i), ico.getY(i), ico.getZ(i)].map((v) => v.toFixed(3)).join(); let q = kay.get(k); if (!q) kay.set(k, q = [ico.getX(i) * (0.85 + r() * 0.3), ico.getY(i) * (0.88 + r() * 0.24), ico.getZ(i) * (0.85 + r() * 0.3)]); return q; };
      for (let f = 0; f < ico.count; f += 3) { const U = [yer(f), yer(f + 1), yer(f + 2)]; if ((U[0][1] + U[1][1] + U[2][1]) / 3 < -0.62) continue; for (const u of U) { P.push(x + u[0] * w, 0.95 + u[1] * h, z + u[2] * w); n.set(u[0], u[1] + 0.45, u[2]).normalize(); N.push(n.x, n.y, n.z); const k = 0.62 + 0.38 * Math.min(1, Math.max(0, (u[1] + 0.7) / 1.5)); C.push(k, k, k); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); AG.g = g;
    AG.m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, vertexColors: true });
  }
  const ormanMi = (i, j) => { if (i < 0 || j < 0 || i >= AG.nx || j >= AG.nz) return false; const k = j * AG.nx + i; return !!(AG.bit[k >> 3] & (128 >> (k & 7))); };
  function agacKare(a, b) {
    const L = [], n = AG.T / AG.a; let t = 1 + ((a * 7919 + b * 104729) & 0x7fffffff) % 2147483000; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (ormanMi(a * n + i, b * n + j)) { { const x = V.x0 + (a * n + i + r()) * AG.a, z = V.z0 + (b * n + j + r()) * AG.a; if (kesitY(x, z) || (K.bos && K.bos(x, z))) continue; const y = taban(x, z), w = golY(x, z); if (y < 0.1 || (w !== null && y < w + 0.05)) continue; L.push([x, y, z, 0.85 + r() * 0.4, r()]); } }
    if (!L.length) return null;
    const im = new THREE.InstancedMesh(AG.g, AG.m, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach((q, i) => { o.position.set(q[0], q[1] - 0.12, q[2]); o.rotation.set(0, q[4] * 9, 0); o.scale.set(q[3], q[3] * (0.85 + q[4] * 0.4), q[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(0.235 + q[4] * 0.055, 0.3, 0.215 + ((q[4] * 37) % 1) * 0.085).convertSRGBToLinear()); });
    im.castShadow = TAM; im.receiveShadow = true; im.userData.dinamik = true; const gg = AG.g.clone(); gg.boundingSphere = new THREE.Sphere(new THREE.Vector3(V.x0 + (a + 0.5) * AG.T, 8, V.z0 + (b + 0.5) * AG.T), AG.T * 0.75 + 14); im.geometry = gg; G.add(im); return im;
  }
  function agacAdim(p) {
    const R = TAM ? 420 : 230, T = AG.T, a0 = Math.floor((p.x - K.ox - V.x0) / T), b0 = Math.floor((p.z - K.oz - V.z0) / T), n = Math.ceil(R / T); let is = 0;
    for (const [k, q] of AG.kare) if (Math.max(Math.abs(q.a - a0), Math.abs(q.b - b0)) > n + 1) { if (q.im) { G.remove(q.im); q.im.dispose && q.im.dispose(); q.im.geometry.dispose(); } AG.kare.delete(k); }
    for (let r = 0; r <= n && is < 2; r++) for (let i = -r; i <= r && is < 2; i++) for (let j = -r; j <= r && is < 2; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = a0 + i, b = b0 + j, k = a * 1000 + b; if (a < 0 || b < 0 || AG.kare.has(k)) continue; AG.kare.set(k, { a, b, im: agacKare(a, b) }); is++; }
  }

  /* ---------- trafik: ana yollarda ve köprülerde akan araçlar ----------
     Her araç çizilen yol şeridinin noktaları arasında gider; yolun ya da köprünün dışında hiçbir konum hesaplanmaz,
     bu yüzden havada araç olamaz. Yol parçaları ile köprüler uç uca eklenir (ZINCIR). Yalnız yakındakiler çizilir. */
  const ZINCIR = [], AR = 11, TIPLER = [['araba', 0.66, 0.29, 0.25], ['kamyon', 1.4, 0.34, 0.5]]; let ARM = null, saat = 0;
  function trafikKur() {
    const ilk = new Set(YOL.filter((Y) => Y.tur < 3 && !Y.bag && Y.P.length > 2)), gez = new Set();
    for (const Y0 of ilk) {
      if (gez.has(Y0) || (Y0.uc[0] && ilk.has(Y0.uc[0].A))) continue;   // zincir en baştaki parçadan başlar
      const P = []; let Y = Y0; while (Y && !gez.has(Y)) { gez.add(Y); for (const q of Y.P) P.push(q); const k = Y.uc[1]; Y = k && k.A === Y ? k.B : null; }
      if (P.length < 4) continue; const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
      const L = S[S.length - 1]; if (L < 40) continue; ZINCIR.push({ P, S, L, tur: Y0.tur, v: [9, 7, 5][Y0.tur], t: rnd() * 1000 });
    }
    // 100 birimlik karelere göre dizin: her karede yalnız çevredeki parçalara bakılır
    K.ZK = new Map(); ZINCIR.forEach((c, n) => { let son = ''; for (let i = 0; i < c.P.length; i++) { const k = Math.floor(c.P[i][0] / 100) * 1000 + Math.floor(c.P[i][2] / 100); let l = K.ZK.get(k); if (!l) K.ZK.set(k, l = []); const u = l.length && l[l.length - 1]; if (son === k && u && u.n === n) u.b = c.S[i]; else l.push({ n, a: c.S[i], b: c.S[i] }); son = k; } });
    ARM = TIPLER.map(([ad, bx, gx, yx]) => { const P = [], C = [], kat = (g, k, x, y, z) => { g = g.toNonIndexed(); g.translate(x, y, z); P.push(...g.attributes.position.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(k, k, k); };
      kat(new THREE.BoxGeometry(bx, yx * 0.62, gx), 1, 0, yx * 0.4, 0); if (ad === 'araba') kat(new THREE.BoxGeometry(bx * 0.55, yx * 0.42, gx * 0.86), 0.16, -bx * 0.04, yx * 0.85, 0); else kat(new THREE.BoxGeometry(bx * 0.7, yx * 0.5, gx), 0.92, -bx * 0.14, yx * 0.85, 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const N = TAM ? 700 : 260, im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), N); im.frustumCulled = false; im.count = 0; im.userData.dinamik = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); G.add(im); return { im, N }; });
    K.ZINCIR = ZINCIR;
  }
  const ARK = ['#f3f3f1', '#d9dadb', '#26292d', '#7d8288', '#b3261f', '#23508e', '#e9e5da', '#3b3f45'].map((h) => new THREE.Color(h).convertSRGBToLinear());
  const karma = (n) => { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
  function trafikAdim(dt, x, z) {
    if (!ARM) return; saat += dt > 0 ? Math.min(0.25, dt) : 0; const R = TAM ? 360 : 200, sy = [0, 0], a0 = Math.floor((x - R) / 100), a1 = Math.floor((x + R) / 100), b0 = Math.floor((z - R) / 100), b1 = Math.floor((z + R) / 100);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const l = K.ZK.get(a * 1000 + b); if (!l) continue;
      for (const { n, a: s0, b: s1 } of l) { const c = ZINCIR[n], serit = c.tur === 0 ? 2 : c.tur === 1 ? 2 : 1, ara = AR * (c.tur === 0 ? 1 : c.tur === 1 ? 1.3 : 2);
        for (let q = 0; q < serit; q++) { const kay = saat * c.v * (q ? 0.82 : 1) + c.t + q * 5.3; let k = Math.ceil((s0 - kay) / ara), i = -1;
          for (; ; k++) {
            const kn = karma(k * 7919 + n * 131 + q), s = k * ara + kay + (kn - 0.5) * ara * 0.6; if (k * ara + kay > s1) break; if (s < 0.5 || s > c.L - 0.5 || kn < 0.12) continue;
            if (i < 0 || c.S[i] > s) { let u = 0, v = c.S.length - 1; while (v - u > 1) { const o = (u + v) >> 1; if (c.S[o] <= s) u = o; else v = o; } i = u; } while (i < c.S.length - 2 && c.S[i + 1] < s) i++;
            const A = c.P[i], B = c.P[i + 1], bo = c.S[i + 1] - c.S[i] || 1, t = (s - c.S[i]) / bo, dx = (B[0] - A[0]) / bo, dz = (B[2] - A[2]) / bo, dy = (B[1] - A[1]) / bo, g = GEN[c.tur] / 2, yo = serit === 2 ? (q ? 0.42 : -0.3) * g : 0.3 * g, tip = kn > 0.86 ? 1 : 0, M = ARM[tip]; if (sy[tip] >= M.N) continue;
            const j = sy[tip]++, e = M.im.instanceMatrix.array, w = j * 16, l2 = 1 / Math.hypot(1, dy); e[w] = dx * l2; e[w + 1] = dy * l2; e[w + 2] = dz * l2; e[w + 4] = -dx * dy * l2; e[w + 5] = l2; e[w + 6] = -dz * dy * l2; e[w + 8] = -dz; e[w + 9] = 0; e[w + 10] = dx; e[w + 12] = A[0] + (B[0] - A[0]) * t - dz * yo; e[w + 13] = A[1] + (B[1] - A[1]) * t + 0.05; e[w + 14] = A[2] + (B[2] - A[2]) * t + dx * yo; e[w + 15] = 1; e[w + 3] = e[w + 7] = e[w + 11] = 0;
            const r = ARK[Math.floor(karma(k * 31 + n) * ARK.length)], ca = M.im.instanceColor.array; ca[j * 3] = r.r; ca[j * 3 + 1] = r.g; ca[j * 3 + 2] = r.b;
          } } } }
    ARM.forEach((M, i) => { M.im.count = sy[i]; M.im.instanceMatrix.needsUpdate = true; M.im.instanceColor.needsUpdate = true; }); K.aracSay = sy[0] + sy[1];
  }

  /* ---------- Maket İstanbul'a bağlama ----------
     İstanbul haritasının batı kenarı (28,925° D) ile bu bölgenin doğu kenarı aynı yerdedir. Bölge, İstanbul uçarken kare aralarına
     bölünmüş kısa adımlarla kurulur ve bitene dek gizli kalır; son adımda tek karede yerini alır:
     1) arazinin doğu kenarı İstanbul'un kenar yüksekliğine yumuşakça bağlanır (makette şehrin tepeleri gerçeğinden alçak),
     2) İstanbul'un dört ana yolu buradaki devamına aynı noktada eklenir,
     3) İstanbul'un ufkundaki düz zemin kalkar; ufuktaki bina kutuları gerçek arazinin üstüne taşınır. */
  const DOGU = -495.5, GECIS = 340;
  function kenarYumusat() {   // arazinin doğu kenarı İstanbul'unkiyle birleşir
    const n = D.nx, i0 = Math.floor((DOGU - GECIS - V.x0) / D.a);
    for (let j = 0; j < D.nz; j++) { const z = V.z0 + j * D.a, q = z > I.HARITA_KUTU.z0 + 8 && z < I.HARITA_KUTU.z1 - 8 ? I.zemin(DOGU + 2.2, z) : null; if (!q) continue;
      const ger = D.H[j * n + n - 2]; if (ger < 0.02 || q.su) { if (ger < 0.02 && !q.su) continue; if (q.su && ger > 0.02) for (let i = n - 8; i < n; i++) D.H[j * n + i] = D.H[j * n + i] * (n - 1 - i) / 8 - 0.3; continue; }
      for (let i = i0; i < n; i++) { let w = Math.min(1, (V.x0 + i * D.a - (DOGU - GECIS)) / GECIS); w = w * w * (3 - 2 * w); const y = D.H[j * n + i]; if (y > 0.02) D.H[j * n + i] = Math.max(0.1, y + (q.y - y) * w); }
      D.H[j * n + n - 1] = q.y - 1.6;   // son sütun İstanbul'un altında kalır
    }
  }
  function yolBagla() {   // İstanbul'un ana yollarının haritadan çıktığı noktalar: buradaki devamı aynı noktada başlar
    const C = []; for (const y of I.YOLLAR || []) if (y.otoyol) { const p = y.pts; for (let i = 1; i < p.length; i++) if ((p[i][0] - DOGU) * (p[i - 1][0] - DOGU) < 0) { const t = (DOGU - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); C.push([p[i - 1][2] + (p[i][2] - p[i - 1][2]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t, Math.sign(p[i][0] - p[i - 1][0])]); } }
    const O = []; for (const c of C) { const o = O.find((q) => q[2] === c[2] && Math.abs(q[0] - c[0]) < 3); if (o) { o[0] = (o[0] + c[0]) / 2; o[1] = (o[1] + c[1]) / 2; } else O.push(c); }
    K.gecis = O; const aday = [];
    for (const Y of YOL) { if (Y.bag || Y.tur > 1 || Y.P.length < 12) continue; for (const uc of [0, 1]) { const q = Y.P[uc ? Y.P.length - 1 : 0]; if (q[0] > V.x1 - 9) aday.push({ Y, uc, q, yon: uc ? 1 : -1 }); } }   // yon: +1 doğuya giden
    for (const o of O) { let en = null; for (const a of aday) if (!a.o && a.yon === o[2]) { const d = Math.abs(a.q[2] - o[0]); if (d < 30 && (!en || d < en.d)) en = { a, d }; } if (!en) continue;
      const { Y, uc } = en.a; en.a.o = o; o[3] = 1; if (uc) while (Y.P.length > 8 && Y.P[Y.P.length - 1][0] > DOGU) Y.P.pop(); else while (Y.P.length > 8 && Y.P[0][0] > DOGU) Y.P.shift();
      const L = Y.P.length, u = Y.P[uc ? L - 1 : 0], dz = o[0] - u[2]; let s = 0, on = u; for (let k = 0; k < L; k++) { const q = Y.P[uc ? L - 1 - k : k]; s += Math.hypot(q[0] - on[0], q[2] - on[2]); on = [q[0], 0, q[2]]; if (s > 90) break; const w = 1 - s / 90; q[2] += dz * w * w * (3 - 2 * w); }
      if (uc) Y.P.push([DOGU, 0, o[0]]); else Y.P.unshift([DOGU, 0, o[0]]); Y.son = { uc, y: o[1] }; }
  }
  const TEM = [];   // son karede uygulanacak değişiklikler
  function batiTara(sahne) {   // İstanbul'un bu bölgeye taşan parçaları
    const L = []; sahne.updateMatrixWorld(); sahne.traverse((o) => { if (o === G || o === I.denizAg || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return; for (let q = o.parent; q; q = q.parent) if (q === G) return; if (o.isInstancedMesh ? o.instanceMatrix.usage !== THREE.DynamicDrawUsage : (o.isMesh || o.isLineSegments || o.isPoints)) L.push(o); }); return L;
  }
  // İstanbul'un ufkundaki kutu, burada kendi biçimiyle çizilen bir yapıya biniyor mu (r: kutunun yarı eni); havalimanının içinde hiç kalmaz
  const doluMu = (x, z, r) => {
    if (x > -2385 && x < -1500 && z > -3160 && z < -2555) return true; const u = r > 1.5 ? r + 12 : 2.5;
    for (let a = Math.floor((x - u) / KARE); a <= Math.floor((x + u) / KARE); a++) for (let b = Math.floor((z - u) / KARE); b <= Math.floor((z + u) / KARE); b++) { const l = BN.get(a * 1000 + b); if (l) for (const q of l) { const buyuk = !q[7] || r > 1.5; if (Math.abs(q[0] - x) < (buyuk ? Math.max(2.6, q[3] / 2 + r * 0.7) : 2.6) && Math.abs(q[2] - z) < (buyuk ? Math.max(2.6, q[4] / 2 + r * 0.7) : 2.6)) return true; } }
    return false;
  };
  function batiParca(o) {
    const E = DOGU - 1.5, e = o.matrixWorld.elements, duz = e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[14];
    if (o.isInstancedMesh) { if (!duz) return; const A = o.instanceMatrix.array; let B = null; const kaldir = o.material.isMeshLambertMaterial;
      for (let i = 0; i < o.count; i++) { const k = i * 16, x = A[k + 12], z = A[k + 14]; if (!(x < E)) continue; if (!B) B = A.slice(); const g = ic(x, z), ks = g && kesitY(x, z), y = g ? taban(x, z) : 0.4, w = g && golY(x, z);
        if (kaldir || ks || y < 0.05 || (w !== null && w !== false && y < w) || (g && o.geometry.type === 'BufferGeometry' && doluMu(x, z, Math.min(Math.hypot(A[k], A[k + 2]), Math.hypot(A[k + 8], A[k + 10])) / 2))) for (let j = 0; j < 12; j++) B[k + j] = 0; else B[k + 13] += y - 0.4; }
      if (B) TEM.push(() => { o.instanceMatrix.array.set(B); o.instanceMatrix.needsUpdate = true; if (o.geometry.boundingSphere) o.geometry.boundingSphere.radius += 14; }); return; }
    if (!duz) return; const g = o.geometry, P = g.attributes.position; if (!g.boundingBox) g.computeBoundingBox(); if (!(g.boundingBox.min.x < E)) return; const p = P.array, S = P.itemSize;
    if (o.isPoints) { const B = p.slice(); for (let i = 0; i < P.count; i++) { const x = B[i * S], z = B[i * S + 2]; if (x < E && ic(x, z)) B[i * S + 1] += Math.max(0, taban(x, z) - 0.4); } TEM.push(() => { p.set(B); P.needsUpdate = true; }); return; }
    if (o.isLineSegments) { const B = p.slice(); for (let i = 0; i + 1 < P.count; i += 2) if (p[i * S] < DOGU || p[i * S + S] < DOGU) for (let j = 0; j < S * 2; j++) B[i * S + j] = 0; TEM.push(() => { p.set(B); P.needsUpdate = true; }); return; }
    if (g.index) { const X = g.index.array, Y = []; for (let i = 0; i < X.length; i += 3) if ((p[X[i] * S] + p[X[i + 1] * S] + p[X[i + 2] * S]) / 3 > DOGU) Y.push(X[i], X[i + 1], X[i + 2]); const n = new THREE.BufferAttribute(new X.constructor(Y), 1); TEM.push(() => { g.setIndex(n); }); }
  }
  function isAdim() {   // kare başına birkaç milisaniyelik iş
    const Q = K.is, t0 = performance.now(), but = Q.but;
    while (Q.i < Q.A.length) { const f = Q.A[Q.i], t = performance.now(); if (f.bekle && !f.bekle()) break; f(); Q.i++; const g = performance.now() - t, q = K.sure[f.ad] || (K.sure[f.ad] = [0, 0, 0]); q[0] += g; q[1] = Math.max(q[1], g); q[2]++; if (performance.now() - t0 > but || f.tek) break; }
    K.oran = Q.i / Q.A.length; if (Q.i >= Q.A.length) { K.is = null; if (Q.bitti) Q.bitti(); }
  }
  /* cizer: THREE.WebGLRenderer, kam: kamera (gölgelendiricileri ve dokuları önceden hazırlamak için) */
  K.baglan = function (I_, sahne, KUTULAR, cizer, kam, bitti) {
    if (K.hazir || K.is) return; I = I_; K.sure = {}; const doku = []; let bekleyen = 0;
    const ek = { doku: (t) => { bekleyen--; if (t) doku.push(t); }, say: () => { bekleyen++; }, kenar: kenarYumusat, yol: yolBagla };
    const A = K.kurAdimlari(I_, sahne, KUTULAR, ek), e = (ad, f, o) => A.push(Object.assign(f, { ad }, o)); K.G.visible = false;
    let L = null; e('tara', () => { L = batiTara(sahne); for (let i = 0; i < L.length; i += 60) son.unshift(Object.assign(() => { for (let k = i; k < Math.min(L.length, i + 60); k++) batiParca(L[k]); }, { ad: 'batı' })); K.is.A.splice(K.is.i + 1, 0, ...son); });
    const son = [];
    // dokular teker teker ekran kartına
    for (let i = 0; i < 7; i++) e('doku yükle', () => { const t = doku.shift(); if (t && cizer && cizer.initTexture) cizer.initTexture(t); }, { tek: true, bekle: () => doku.length > 0 || bekleyen <= 0 });
    // gölgelendiriciler teker teker derlenir: hepsi ilk görünüşte derlenirse uçuş bir an donar
    e('derle', () => { const M = new Map(); K.G.traverse((o) => { if (o.material) { const k = o.material.type + (o.isInstancedMesh ? (o.instanceColor ? 'ic' : 'i') : '') + (o.material.map ? 'm' : '') + (o.material.vertexColors ? 'v' : '') + o.material.side + (o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : '') + (o.material.flatShading ? 'f' : ''); if (!M.has(k)) M.set(k, o); } });
      const isik = []; sahne.traverseVisible((o) => { if (o.isLight) isik.push(o); }); const T = [...M.values()].map((o) => Object.assign(() => { if (!cizer || !cizer.compile || !kam) return; const c = sahne.children, p = o.parent; sahne.children = isik.concat([{ visible: true, layers: { test: () => true }, traverse(f) { f(o); }, traverseVisible(f) { f(o); } }]); try { cizer.compile(sahne, kam); } finally { sahne.children = c; o.parent = p; } }, { ad: 'derle', tek: true })); K.is.A.splice(K.is.i + 1, 0, ...T); });
    e('pist', () => { if (!window.IHA || !IHA.kur || IHA.MEYDANLAR.length !== 1) return; IHA.MEYDANLAR.push(pistTanim()); IHA.kur(Object.assign(Object.create(I_), { zemin: (x, z) => K.zemin(x, z) || { y: 0, su: true } }), K.G, KUTULAR, 1); pistlerAcik(); });
    let suH = null; e('su', () => { suH = suHaritasi(); });
    e('birleştir', () => {
      if (I.haritaDoku && I.HARITA_DOKU) { const q = I.HARITA_DOKU; KH.knH.value = I.haritaDoku; KH.knK.value.set(q.x0, q.z0, q.x1, q.z1); KH.knV.value = 1; }
      for (const f of TEM) f(); TEM.length = 0; I.denizBati({ x0: V.x0 - 1700, x1: DOGU, z0: V.z0 - 1700, z1: V.z1 + 1700 }, suH); K.dogu = DOGU; K.hazir = true; kartlar(sahne, false); if (typeof zamanUygula === 'function' && typeof ayar !== 'undefined' && ayar.zaman !== 'gunduz') zamanUygula(); yt = 0; K.G.visible = true;
      const Q = I.HARITA_KUTU; I.IHA_KUTU = { x0: V.x0, x1: Q.x1, z0: V.z0, z1: Math.max(V.z1, Q.z1) }; K.sinir0 = Object.assign({}, I.sinir);
    }, { tek: true });
    K.is = { A, i: 0, but: TAM ? 5 : 4, bitti };
  };
  function sinirAdim(x, z) {   // dronun sınırı: iki bölgenin birleşimi dikdörtgen değil, bulunduğu yere göre seçilir
    const S = I.sinir, A = K.sinir0; if (!A) return; S.x0 = V.x0 + 60;
    if (x < DOGU) { S.z0 = V.z0 + 60; S.z1 = V.z1 - 60; S.x1 = z > A.z0 && z < A.z1 ? A.x1 : DOGU - 2; } else { S.z0 = A.z0; S.z1 = A.z1; S.x1 = A.x1; }
  }

  function suHaritasi() {   // kıyıya uzaklık: sığ su rengi için
    const N = D.nx * D.nz, d = new Float32Array(N).fill(999), su = new Uint8Array(N);
    for (let k = 0; k < N; k++) { su[k] = D.H[k] <= 0.02 ? 1 : 0; if (!su[k]) d[k] = 0; }   // kıyıya uzaklık (sığ su rengi için), iki geçişli
    const nx = D.nx, g = (k, o, w) => { if (d[o] + w < d[k]) d[k] = d[o] + w; };
    for (let j = 1; j < D.nz; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; g(k, k - 1, 10); g(k, k - nx, 10); g(k, k - nx - 1, 14); g(k, k - nx + 1, 14); }
    for (let j = D.nz - 2; j >= 0; j--) for (let i = nx - 2; i > 0; i--) { const k = j * nx + i; g(k, k + 1, 10); g(k, k + nx, 10); g(k, k + nx + 1, 14); g(k, k + nx - 1, 14); }
    for (let k = 0; k < N; k++) { const i = k % nx, x = V.x0 + i * D.a, z = V.z0 + (k - i) / nx * D.a; if (d[k] < 60 && Math.abs(x - eksenX(z)) < 90) { const p = izdus(x, z); if (!p.uc && Math.abs(p.n) < SU + 12) { su[k] = 1; d[k] = 60; continue; } } d[k] *= 2.4; }   // kanal 20,75 m derin: turkuaz sığlık yok; doğal kıyıda sığ şerit dar
    return { x0: V.x0 + K.ox, z0: V.z0 + K.oz, adim: D.a, nx, nz: D.nz, y: D.H, d, su };
  }
  /* ---------- tek başına açılış (?harita=kanal) ---------- */
  // kalkış yeri: Sazlıdere Köprüsü'nün 550 m güneyinde, kanalın doğu kıyısındaki yüzer iskele
  const BAS_S = 409;                      // eksende satır (8 birim): km 32,7
  K.merkez = function () { coz(); const q = K.nokta(BAS_S, 13.2); K.ox = -(q.x - K.ox); K.oz = -(q.z - K.oz); return K.LL(-K.ox, -K.oz); };
  /* İHA pisti: kalkış iskelesinin 1,8 km batısındaki tepede (temsilî yer). Tepe pist boyunca düzlenir, iki ucunda yaklaşma yolu açılır. */
  const PIST = { x: -2338.4, z: -830.2, yon: 3.403, L: 120, W: 8 };
  const pistTanim = () => ({ ad: 'Kanal İHA Pisti', x: PIST.x + K.ox, z: PIST.z + K.oz, yon: PIST.yon, L: PIST.L, W: PIST.W, olc: 0.15, y: PIST.y + 0.03 });
  const pistUV = (x, z) => { const dx = x - PIST.x, dz = z - PIST.z, ux = -Math.sin(PIST.yon), uz = -Math.cos(PIST.yon); return [dx * ux + dz * uz, dx * -uz + dz * ux]; };
  function pistDuzle() {
    let t = 0, n = 0; for (let u = -66; u <= 66; u += 6) for (const v of [0, 12, 24, 36]) { const ux = -Math.sin(PIST.yon), uz = -Math.cos(PIST.yon); t += taban(PIST.x + ux * u - uz * v, PIST.z + uz * u + ux * v); n++; } PIST.y = t / n;
    for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { const x = V.x0 + i * D.a, z = V.z0 + j * D.a; if (Math.abs(x - PIST.x) > 230 || Math.abs(z - PIST.z) > 230) continue; const [u, v] = pistUV(x, z), k = j * D.nx + i, d = Math.max(Math.abs(u) - 80, -28 - v, v - 64, 0), w = Math.max(0, 1 - d / 46), y = D.H[k];
      D.H[k] = y + (PIST.y - y) * w * w * (3 - 2 * w); if (Math.abs(v) < 16 && Math.abs(u) > 80) D.H[k] = Math.min(D.H[k], PIST.y + Math.max(0, Math.abs(u) - 80) * 0.035); }
    K.bos = (x, z) => { const [u, v] = pistUV(x, z); return (Math.abs(u) < 76 && v > -16 && v < 58) || (Math.abs(u) < 170 && Math.abs(v) < 9); };
  }
  K.kurTek = function (I_, sahne, KUTULAR, izgara, denizKur) {
    coz(); pistDuzle(); if (I_.KADEME !== 'tam') seyrelt(); izgara(suHaritasi());
    const a = [V.x0 + K.ox, V.z0 + K.oz], b = [V.x1 + K.ox, V.z1 + K.oz];
    K.iskele = { x: 0, z: 0, w: 5.2, d: 5.2, y: 0.05 };
    I_.sinir = { x0: a[0] + 60, x1: b[0] - 60, z0: a[1] + 60, z1: b[1] - 60 }; I_.HARITA_KUTU = { x0: a[0], x1: b[0], z0: a[1], z1: b[1] };
    I_.KUTULAR = KUTULAR; I_.yakinlar = [];
    denizKur(sahne, a, b);
    K.sure = {}; for (const f of K.kurAdimlari(I_, sahne, KUTULAR)) { const t = performance.now(); f(); const g = performance.now() - t, q = K.sure[f.ad] || (K.sure[f.ad] = [0, 0]); q[0] += g; q[1] = Math.max(q[1], g); }
    K.hazir = true; kartlar(sahne, true);
    if (window.IHA && IHA.kur) { IHA.MEYDANLAR.length = 0; IHA.MEYDANLAR.push(pistTanim()); IHA.kur(I_, sahne, KUTULAR); pistlerAcik(); }
    // yüzer iskele: beton duba, lastik takozlar, kıyıya köprücük
    const gr = new THREE.Group(), m = (w, h, dd, x, y, z, r) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), I_.malz(r)); q.position.set(x, y, z); gr.add(q); };
    m(5.2, 0.4, 5.2, 0, -0.16, 0, '#8d8b84'); for (const s of [-1, 1]) { m(5.3, 0.12, 0.12, 0, 0.02, s * 2.6, '#2b2e31'); m(0.12, 0.12, 5.3, s * 2.6, 0.02, 0, '#2b2e31'); }
    sahne.add(I_.birlestir(gr)); { const q = K.nokta(BAS_S, 0); const kp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.1, 1.1), I_.malz('#8b8d8f')); kp.position.set(q.nx * 4.9, 0.3, q.nz * 4.9); kp.rotation.y = Math.atan2(-q.nz, q.nx); kp.rotateZ(0.11); sahne.add(kp); }
  };

  /* ---------- her kare ---------- */
  let yt = 0;
  K.adim = function (dt, p) {
    if (K.is) isAdim();
    if (!K.hazir) return;
    const x = p.x - K.ox, z = p.z - K.oz, kam = I.ctx && I.ctx.kamera, kx = kam ? kam.position.x - K.ox : x, kz = kam ? kam.position.z - K.oz : z;
    yt -= dt; if (yt <= 0) { yt = 0.35; for (const q of PARCALAR) q.m.visible = Math.hypot(q.x - kx, q.z - kz) < q.uz; const g = kx < V.x1 + 2050; if (G.visible !== g) G.visible = g; }
    if (!G.visible) return;
    gemiAdim(dt); trafikAdim(dt, kx, kz);
    if (x < V.x1 + 420) agacAdim(p);
    if (!K.etkin) sinirAdim(x, z);
  };
  // çevredeki binalar çarpışma kutusu olarak (istanbul.js her 0,2 saniyede bir ister)
  /* ---------- gece ışıkları ----------
     Ana yolların lambaları, kanal bakım yolunun lambaları, köprülerin tabla ve kule ışıkları, pist kenar ışıkları: iki nokta bulutu. */
  function geceKur() {
    const GE = I.ctx && I.ctx.GECE; if (!window.IST_GECE || !IST_GECE.malzeme || !GE) return;
    const L = { p: [], c: [] }, S = { p: [], c: [] }, c = new THREE.Color(), renk = {}, koy = (q, x, y, z, r) => { const k = renk[r] || (renk[r] = (c.set(r), [c.r, c.g, c.b])); q.p.push(x, y, z); q.c.push(...k); };
    let n = 0; const ad = TAM ? 9 : 15;
    for (const Y of YOL) { if (Y.tur === 3) continue; const g = GEN[Y.tur] * (Y.bag ? 0.6 : 1) / 2 + 0.1, P = Y.P; let s = 0; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); s += l; if (s < ad || l < 0.01) continue; s = 0; n++; koy(L, b[0] - (b[2] - a[2]) / l * g, b[1] + 0.95, b[2] + (b[0] - a[0]) / l * g, n % 3 ? '#ffb765' : '#fff0d8'); } }
    for (let s = K.karaIlk + 2; s < K.karaSon - 1; s += TAM ? 0.75 : 1.5) for (const y of [-1, 1]) { if (!D.ken[Math.round(s) * 2 + (y > 0 ? 0 : 1)]) continue; const q = K.nokta(s, y * (SU + 1.4)); koy(L, q.x - K.ox, 1.6, q.z - K.oz, '#fff0d8'); }
    for (let s = 7; s < D.m - 2; s += 5) for (const y of [0, 1]) if (!D.ken[s * 2 + y]) { const q = K.nokta(s, y ? -SU : SU); koy(S, q.x - K.ox, 1.3, q.z - K.oz, y ? '#ff3b30' : '#35e07a'); }   // şamandıra fenerleri
    for (const g of KOPRU) { if (!g.L) continue; for (let t = 2; t < g.L; t += 3.2) for (const y of [-1, 1]) koy(L, g.ax + g.ux * t + g.vx * y * g.yari, g.yA + (g.yB - g.yA) * t / g.L + 0.9, g.az + g.uz * t + g.vz * y * g.yari, '#fff0d8'); if (!g.ray) for (const t of [g.t1, g.t2]) { if (t === undefined) continue; const y = g.yA + (g.yB - g.yA) * t / g.L; koy(S, g.ax + g.ux * t, (g.gercek ? 196 * DIK : y + 15) + 0.5, g.az + g.uz * t, '#ff3b30'); } }
    { const P = D.al('havP'), B = D.al('havB'); let o = 0; for (let w = 0; w < B.length / 2; w++) { const m = B[w * 2], t = B[w * 2 + 1]; if (t === 0) { const a = [V.x0 + P[o * 2] / 13, V.z0 + P[o * 2 + 1] / 13], b = [V.x0 + P[o * 2 + 2] / 13, V.z0 + P[o * 2 + 3] / 13], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let s = 0; s <= l; s += 6) for (const y of [-3.2, 3.2]) { const x = a[0] + ux * s - uz * y, z = a[1] + uz * s + ux * y; koy(S, x, taban(x, z) + 0.2, z, s < 1 || s > l - 6 ? '#59ff8a' : '#ffffff'); } } if (t === 2) for (let i = 0; i < m; i++) { const a = (o + i) * 2, b = (o + (i + 1) % m) * 2, x0 = V.x0 + P[a] / 13, z0 = V.z0 + P[a + 1] / 13, x1 = V.x0 + P[b] / 13, z1 = V.z0 + P[b + 1] / 13, l = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s < l; s += 12) { const x = x0 + (x1 - x0) * s / l, z = z0 + (z1 - z0) * s / l; koy(S, x, taban(x, z) + 3, z, '#fff3dc'); } } o += m; } koy(S, KULE[0], taban(KULE[0], KULE[1]) + 14, KULE[1], '#ff3b30'); }
    for (const [q, o] of [[L, { boy: 0.5, min: 1.7, max: 7, parlak: 1.15, uzakBas: 600, uzakSon: 1700 }], [S, { boy: 0.6, min: 2, max: 8, parlak: 1.4, uzakBas: 700, uzakSon: 2000 }]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); const m = IST_GECE.malzeme(o), pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 3; pt.onBeforeRender = IST_GECE.olcekGuncelle(m); pt.visible = false; G.add(pt); GE.nesne.push(pt); }
    K.geceSay = [L.p.length / 3, S.p.length / 3];
  }

  /* ---------- kâşif kartları ----------
     Kaynaklar: proje belgesi (kanalistanbul.gov.tr, taban genişliği ve derinlik), ÇED onayı 17 Ocak 2020 (bianet), köprü ölçüleri ve temel tarihi (NTV),
     havalimanı (igairport.aero basın bülteni). Taraf tutulmaz: planlanan, planlanan diye yazılır. */
  function kartlar(sahne, tek) {
    if (!I.kartEkle) return; const a = K.nokta(350, 0), yer = (x, z) => ({ x: x + K.ox, z: z + K.oz });
    const L = [
      Object.assign({ id: 'kanal_plan', ad: 'Kanal İstanbul (plan)', yil: 'Planlanan proje · henüz yapılmadı', r: 75, yuk: 18,
        metin: 'Karadeniz ile Marmara arasında, Boğaz\'ın batısında planlanan yaklaşık 45 kilometrelik gemi yolu. Proje belgesinde taban genişliği en az 275 metre, su derinliği 20,75 metre. Çevre raporunun onaylandığı 17 Ocak 2020\'de duyuruldu. 2026\'nın uydu görüntüsünde bu yerlerde tarla, orman, baraj ve mahalleler var; burada gördüğün, planın makete çizilmiş hâli.',
        benzetme: 'Boğaz\'ı doğa açtı; Süveyş ve Panama gibi kanalları ise insan kazdı. Kanal, iki deniz arasına kazılan bir gemi yoludur.',
        soru: 'Planlanan kanalın su derinliği yaklaşık kaç metre?', siklar: ['21 metre', '5 metre', '200 metre'], dogru: 0 }, { x: a.x, z: a.z }),
      Object.assign({ id: 'kanal_sazlidere', ad: 'Sazlıdere Köprüsü', yil: 'Temeli 26 Haziran 2021 · yapımı sürüyor', r: 55, yuk: 32,
        metin: 'Bu köprü gerçek. Kuleleri 196 metre, ana açıklığı 440 metre; yaklaşım viyadükleriyle boyu 1.618 metre. Bugün altında Sazlıdere Barajı\'nın suyu var. Kanal yapılırsa gemiler bu köprünün altından geçecek.',
        benzetme: 'Eğik askılı köprüde her kablo tablayı doğrudan kuleye bağlar; yelkenlinin direğini tutan halatlar gibi.',
        soru: 'Sazlıdere Köprüsü\'nün ana açıklığı kaç metre?', siklar: ['440 metre', '44 metre', '4.400 metre'], dogru: 0 }, yer(-2224.5, -988.3)),
      Object.assign({ id: 'kanal_havalimani', ad: 'İstanbul Havalimanı', yil: '29 Ekim 2018', r: 150, yuk: 22,
        metin: 'Cumhuriyet\'in 95. yılında açıldı. Ana terminali 1,4 milyon metrekare; 90 metrelik hava trafik kulesinin biçimi laleden esinlendi. Pist başındaki sayı pistin yönünü söyler: sonuna bir sıfır koy, pusuladaki dereceyi bulursun. 18 numaralı pist 180 dereceye, yani güneye bakar.',
        benzetme: 'Pist numarası, saatin akrebi gibi yön gösterir: 9 doğu, 18 güney, 27 batı, 36 kuzey.',
        soru: 'Uçak 36 numaralı piste iniyor. Hangi yöne gidiyor?', siklar: ['Kuzeye', 'Güneye', 'Doğuya'], dogru: 0 }, yer(-2030, -2715)),
      Object.assign({ id: 'kanal_gol', ad: 'Küçükçekmece Gölü', yil: 'Lagün', r: 95, yuk: 12,
        metin: 'Bir zamanlar Marmara\'nın koyuydu; dalgaların yığdığı kum seti önünü kapatınca göle dönüştü. Böyle göllere lagün denir. Kanal planında gemi yolu gölün içinden geçip Marmara\'ya açılır; kırmızı ve yeşil şamandıralar o yolu gösteriyor.',
        benzetme: 'Deniz, kendi koyunun kapısına kumdan bir eşik koymuş gibi.',
        soru: 'Kum setiyle denizden ayrılan göle ne denir?', siklar: ['Lagün', 'Krater gölü', 'Baraj gölü'], dogru: 0 }, yer(-2005, -150)),
    ];
    if (tek) I.KARTLAR.length = 0; for (const k of L) I.kartEkle(k, sahne, tek);
  }
  K.kartlar = kartlar;
  K.yakinKutu = function (p, kutular, R = 40) {
    if (!BN.size) return; const x = p.x - K.ox, z = p.z - K.oz;
    for (let a = Math.floor((x - R) / KARE); a <= Math.floor((x + R) / KARE); a++) for (let b = Math.floor((z - R) / KARE); b <= Math.floor((z + R) / KARE); b++) { const l = BN.get(a * 1000 + b); if (l) for (const q of l) if (Math.abs(q[0] - x) < R && Math.abs(q[2] - z) < R) { const n0 = kutular.length; I.donukKutu(kutular, q[0] + K.ox, q[2] + K.oz, q[3] * 0.92, q[4] * 0.92, q[5], q[1], q[1] + q[6], 'ev'); for (let i = n0; i < kutular.length; i++) kutular[i].gecici = true; } }
  };
})();
