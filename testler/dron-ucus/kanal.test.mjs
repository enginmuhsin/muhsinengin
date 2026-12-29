// Kanal İstanbul maketi: hat ve kesit proje sayılarına uyar, hiçbir ana yol kanalın kenarında yarım kalmaz,
// çizilen hiçbir araç yolundan ya da köprüsünden ayrılmaz, kanalın içinde bina yoktur. Çalıştırma: node --test testler/dron-ucus/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');

function kur() {
  const ciz = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /^create/.test(k) ? () => ({ addColorStop() { } }) : () => { }), set: (o, k, v) => { o[k] = v; return true; } });
  const w = {}, ortam = vm.createContext({ window: w, THREE, Math, console, performance, atob, location: { search: '?harita=kanal', protocol: 'https:' }, Image: class { }, document: { createElement: () => ({ width: 1, height: 1, getContext: () => ciz }) } });
  vm.runInContext(oku('dron-ucus/kanal-veri.js') + ';var KANAL_VERI = window.KANAL_VERI;', ortam); vm.runInContext(oku('dron-ucus/kanal.js'), ortam);
  const K = w.KANAL, KUTULAR = [], sahne = new THREE.Scene(), I = { KADEME: 'tam', KUTULAR, ctx: {}, malz: (c) => new THREE.MeshStandardMaterial({ color: c }), birlestir: (g) => g, donukKutu: (l, x, z, a, b, aci, y0, ust, ad) => l.push({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2, y0, ust, ad }), pencereDoku: () => new THREE.Texture(), pencereIsik: () => new THREE.Texture() };
  K.kurTek(I, sahne, KUTULAR, () => { }, () => { });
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
