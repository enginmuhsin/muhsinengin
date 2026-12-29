// Kanal İstanbul maketi: hat ve kesit proje sayılarına uyar, hiçbir ana yol kanalın kenarında yarım kalmaz,
// çizilen hiçbir araç yolundan ya da köprüsünden ayrılmaz, kanalın içinde bina yoktur. Çalıştırma: node --test testler/dron-ucus/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');

function kur(kademe = 'tam') {
  const ciz = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /^create/.test(k) ? () => ({ addColorStop() { } }) : () => { }), set: (o, k, v) => { o[k] = v; return true; } });
  const w = {}, ortam = vm.createContext({ window: w, THREE, Math, console, performance, atob, location: { search: '?harita=kanal', protocol: 'https:' }, Image: class { }, document: { createElement: () => ({ width: 1, height: 1, getContext: () => ciz }) } });
  vm.runInContext(oku('dron-ucus/kanal-veri.js') + ';var KANAL_VERI = window.KANAL_VERI;', ortam); vm.runInContext(oku('dron-ucus/kanal.js'), ortam);
  const K = w.KANAL, KUTULAR = [], sahne = new THREE.Scene(), I = { KADEME: kademe, KUTULAR, ctx: {}, malz: (c) => new THREE.MeshStandardMaterial({ color: c }), birlestir: (g) => g, donukKutu: (l, x, z, a, b, aci, y0, ust, ad) => l.push({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2, y0, ust, ad }), pencereDoku: () => new THREE.Texture(), pencereIsik: () => new THREE.Texture() };
  kur.pencere = w; kur.ortam = ortam; K.kurTek(I, sahne, KUTULAR, () => { }, () => { });
  return { K, I, KUTULAR };
}
const { K } = kur(), D = K._.D, V = K._.V, M = 10;   // M: 1 birim 10 metre

test('hattın boyu resmî boya (48.186 m) yakın', () => { let L = 0; for (let i = 1; i < D.m; i++) L += Math.hypot(D.kx[i] - D.kx[i - 1], D.kz[i] - D.kz[i - 1]); assert.ok(Math.abs(L * M - 48186) < 300, 'boy ' + Math.round(L * M)); });

test('kesim karada kesintisiz ve taban genişliğinden (275 m) dar değil', () => {
  let ilk = -1, son = -1; for (let i = 0; i < D.m; i++) if (D.ken[i * 2] || D.ken[i * 2 + 1]) { if (ilk < 0) ilk = i; son = i; }
  for (let i = ilk; i < 470; i++) for (const y of [0, 1]) assert.ok(D.ken[i * 2 + y] * M >= 137.5, `satır ${i}: ${D.ken[i * 2 + y]}`);
  assert.ok(ilk < 60 && son > 560);
});

test('kanalı kesen her ana yol köprüyle geçer; hiçbiri kenarda yarım kalmaz', () => {
  assert.ok(K.KOPRU.length >= 6, 'köprü sayısı ' + K.KOPRU.length); const kotu = [];
  for (const Y of K.YOL) { if (Y.bag || Y.tur > 1) continue; for (const u of [0, 1]) { if (Y.uc[u]) continue; const q = Y.P[u ? Y.P.length - 1 : 0], k = K._.izdus(q[0], q[2]), e = k.uc ? null : K._.kenarAl(k.s, k.n >= 0 ? 0 : 1); if (e && Math.abs(k.n) < e.n + 8) kotu.push([Math.round(k.s), Math.round(k.n), Y.tur]); } }
  assert.deepEqual(kotu, []);
});

test('yolların araç yolu kopuksuz: ardışık iki nokta ya 12 birimden yakın ya da bir köprünün iki ucu', () => {
  for (const c of K.ZINCIR) for (let i = 1; i < c.P.length; i++) { const d = c.S[i] - c.S[i - 1]; assert.ok(d < 12 || K.KOPRU.some((g) => Math.abs(g.L - d) < 14), 'boşluk ' + d.toFixed(1)); }
});

test('yol hiçbir yerde toprağın altına inmez', () => { let en = 0; for (const Y of K.YOL) for (const q of Y.P) en = Math.max(en, K._.taban(q[0], q[2]) - q[1]); assert.ok(en < 0.02, 'en derin ' + en); });

test('çizilen her araç yolunun ya da köprüsünün üstünde (bozuk sürelerde de)', () => {
  const G = K.G, im = G.children.filter((o) => o.isInstancedMesh && o.instanceMatrix.usage === THREE.DynamicDrawUsage); assert.equal(im.length, 2); let cizilen = 0;
  const yer = [[409, 14], [146, 60], [180, 40], [303, 30], [466, 0], [577, 30]];
  for (const dt of [0.016, 0.05, -3, NaN, 40, undefined]) for (const [s, n] of yer) {
    const p = K.nokta(s, n); K.adim(dt, { x: p.x, y: 20, z: p.z });
    for (const m of im) for (let j = 0; j < m.count; j++) { cizilen++; const e = m.instanceMatrix.array, x = e[j * 16 + 12], y = e[j * 16 + 13], z = e[j * 16 + 14]; let en = 1e9;
      const komsu = new Set(); for (const a of [-3, 3]) for (const b of [-3, 3]) for (const q of K.ZK.get(Math.floor((x + a) / 100) * 1000 + Math.floor((z + b) / 100)) || []) komsu.add(q.n);
      for (const c of komsu) { const C = K.ZINCIR[c]; for (let i = 0; i + 1 < C.P.length && en > 0.9; i++) { const A = C.P[i], B = C.P[i + 1]; if (Math.min(A[0], B[0]) > x + 2 || Math.max(A[0], B[0]) < x - 2 || Math.min(A[2], B[2]) > z + 2 || Math.max(A[2], B[2]) < z - 2) continue; const dx = B[0] - A[0], dz = B[2] - A[2], u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[2]) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(x - A[0] - dx * u, y - 0.05 - A[1] - (B[1] - A[1]) * u, z - A[2] - dz * u)); } }
      if (en > 0.9) { let k = false; for (const C of K.ZINCIR) for (let i = 0; i + 1 < C.P.length; i++) { if (C.S[i + 1] - C.S[i] < 12) continue; const A = C.P[i], B = C.P[i + 1], dx = B[0] - A[0], dz = B[2] - A[2], u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[2]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - A[0] - dx * u, y - 0.05 - A[1] - (B[1] - A[1]) * u, z - A[2] - dz * u) < 0.9) k = true; } assert.ok(k, `araç yolunun dışında: ${[x, y, z].map((v) => v.toFixed(1))}`); } }
  }
  assert.ok(cizilen > 500, 'çizilen ' + cizilen);
});

test('kanalın ve şevlerin içinde bina yok', () => { let n = 0; const L = []; for (let s = 46; s < 580; s += 1) for (const y of [-14, 0, 14]) { const p = K.nokta(s, y), k = []; K.yakinKutu({ x: p.x, z: p.z }, k, 14); for (const q of k) { const x = (q.x0 + q.x1) / 2 - K.ox, z = (q.z0 + q.z1) / 2 - K.oz, t = K._.kesitY(x, z); if (t) { n++; L.push([s, Math.round(x), Math.round(z)]); } } } assert.equal(n, 0, JSON.stringify(L.slice(0, 5))); });

test('ekrandaki metin planlanan proje olduğunu açıkça söyler', () => { const h = oku('dron-ucus/index.html'); assert.match(h, /Planlanan proje · kanal henüz yapılmadı/); assert.match(h, /bugün yerinde kanal yok/); });

test('ana yollar ortada kesilmez: boşta kalan uç çok az, yeraltına inen yolun ağzı var', () => {
  const an = new Map(), koy = (x, z, y) => { const k = Math.floor(x / 4) * 100000 + Math.floor(z / 4); if (!an.has(k)) an.set(k, []); an.get(k).push([x, z, y]); };
  const yol = K.YOL.filter((Y) => Y.tur !== 3); yol.forEach((Y, y) => { for (let i = 0; i < Y.P.length; i++) { koy(Y.P[i][0], Y.P[i][2], y); if (i) koy((Y.P[i][0] + Y.P[i - 1][0]) / 2, (Y.P[i][2] + Y.P[i - 1][2]) / 2, y); } });
  const T = D.al('tunel'), agiz = []; for (let i = 0; i < T.length; i += 4) agiz.push([V.x0 + T[i] / 10, V.z0 + T[i + 1] / 10]); let bos = 0, uc = 0;
  yol.forEach((Y, y) => { for (const u of [0, 1]) { if (Y.uc[u]) continue; const q = Y.P[u ? Y.P.length - 1 : 0], x = q[0], z = q[2]; if (x < V.x0 + 14 || x > V.x1 - 14 || z < V.z0 + 14 || z > V.z1 - 14) continue; uc++; let v = agiz.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2);
    for (let a = -1; a <= 1 && !v; a++) for (let b = -1; b <= 1 && !v; b++) for (const p of an.get((Math.floor(x / 4) + a) * 100000 + Math.floor(z / 4) + b) || []) if (p[2] !== y && Math.hypot(p[0] - x, p[1] - z) < 3.2) { v = true; break; } if (!v) bos++; } });
  assert.ok(uc > 2000 && bos < 45, `boşta uç ${bos} / ${uc}`);
});

test('ara sokaklar kanalın kesimine girmez', () => {
  const B = D.al('sokB'), S = D.al('sokK'), F = D.al('sokD'); let o = 0, n = 0, kotu = 0;
  for (let w = 0; w < B.length; w++) { let x = S[w * 2], z = S[w * 2 + 1]; for (let i = -1; i < (B[w] & 32767); i++) { if (i >= 0) { x += F[(o + i) * 2]; z += F[(o + i) * 2 + 1]; } n++; if (K._.kesitY(V.x0 + x / 4, V.z0 + z / 4)) kotu++; } o += B[w] & 32767; }
  assert.equal(o * 2, F.length); assert.ok(n > 30000); assert.equal(kotu, 0);
});

test('pistlerin üstünde bina yok, uzunlukları gerçeğe uyar', () => {
  const P = D.al('havP'), B = D.al('havB'), boy = []; let o = 0;
  for (let w = 0; w < B.length / 2; w++) { if (B[w * 2 + 1] === 0) { const a = [V.x0 + P[o * 2] / 13, V.z0 + P[o * 2 + 1] / 13], b = [V.x0 + P[o * 2 + 2] / 13, V.z0 + P[o * 2 + 3] / 13], l = Math.hypot(b[0] - a[0], b[1] - a[1]); boy.push(Math.round(l * M));
    for (let s = 0; s <= l; s += 4) { const x = a[0] + (b[0] - a[0]) * s / l + K.ox, z = a[1] + (b[1] - a[1]) * s / l + K.oz, k = []; K.yakinKutu({ x, z }, k, 20); for (const q of k) assert.ok(x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1, `pistte bina ${Math.round(x)} ${Math.round(z)}`); } } o += B[w * 2]; }
  assert.equal(V.pist.length, boy.length); for (const [g, i] of [[3750, 0], [3750, 1], [4100, 2], [4100, 3], [3060, 4]]) assert.ok(Math.abs(boy[i] - g) < 40, `pist ${i}: ${boy[i]} m`);
});

test('bilgi kartları planı plan diye yazar, sorularının cevabı var', () => {
  const kart = []; const I2 = K._.I ? K._.I() : null; if (I2) { I2.KARTLAR = []; I2.kartEkle = (k) => kart.push(k); K.kartlar(null, true); assert.equal(kart.length, 4); assert.match(kart[0].yil, /henüz yapılmadı/); for (const k of kart) { assert.ok(k.metin.length > 60 && k.siklar.length === 3 && k.siklar[k.dogru]); assert.ok(Number.isFinite(k.x) && Number.isFinite(k.z)); } }
  else assert.fail('K._.I yok');
});

test('havalimanı pistleri iniş pisti sayılır, kapladığı yer çizilen pistle aynıdır', () => {
  const w = kur.pencere; assert.ok(w); const M2 = [{ ad: 'ilk' }]; w.IHA = kur.ortam.IHA = { MEYDANLAR: M2 }; K._.pistlerAcik(); delete w.IHA; delete kur.ortam.IHA; assert.equal(M2.length, 1 + V.pist.length);
  const q = M2.find((m) => /16R\/34L/.test(m.ad)); assert.ok(q && Math.abs(q.L * M - 3750) < 40 && q.sade); const ux = -Math.sin(q.yon), uz = -Math.cos(q.yon); assert.ok(Math.abs(ux) < 0.05 && uz > 0.99, 'yön kuzey-güney');
});

test('hafif kademede yol ve bina görünen araziye oturur: seyrek ağın ara noktaları çizilen üçgenin üstünde', () => {
  const eski = [kur.pencere, kur.ortam], h = kur('hafif').K; [kur.pencere, kur.ortam] = eski; const d = h._.D, n = d.nx; let en = 0;
  const seyrek = (x, z) => { const a = d.a * 2, fx = (x - V.x0) / a, fz = (z - V.z0) / a, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, y = (p, q) => d.H[q * 2 * n + p * 2]; return u + v <= 1 ? y(i, j) + (y(i + 1, j) - y(i, j)) * u + (y(i, j + 1) - y(i, j)) * v : y(i + 1, j + 1) + (y(i, j + 1) - y(i + 1, j + 1)) * (1 - u) + (y(i + 1, j) - y(i + 1, j + 1)) * (1 - v); };
  for (let k = 0; k < 20000; k++) { const x = V.x0 + 25 + (k * 97.31) % 2820, z = V.z0 + 25 + (k * 41.77) % 4660; en = Math.max(en, Math.abs(h._.taban(x, z) - seyrek(x, z))); }
  assert.ok(en < 0.002, 'en büyük fark ' + en); let alt = 0; for (const Y of h.YOL) for (const q of Y.P) alt = Math.max(alt, h._.taban(q[0], q[2]) - q[1]); assert.ok(alt < 0.02, 'yol toprağın altında ' + alt);
});
