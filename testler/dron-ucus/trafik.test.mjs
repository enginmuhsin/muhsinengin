// Maket İstanbul trafiği: çizilen hiçbir araç yolundan ayrılamaz (28 Ara 2026: "gökyüzünde, bayağı yukarıda arabalar var").
// Araç listesine değil, ekran kartına giden konumlara (instanceMatrix) bakar. Çalıştırma: node --test testler/dron-ucus/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');

// Küçük bir deneme şehri: tepeli arazi, birbirini kesen yokuşlu sokaklar ve yüksekten geçen bir köprü
const zeminY = (x, z) => 6 + 5 * Math.sin(x / 23) + 4 * Math.cos(z / 17);
function sehirKur() {
  const w = {}, sahne = new THREE.Scene(), ortam = vm.createContext({ window: w, THREE, Math, console, document: {} });
  vm.runInContext(oku('dron-ucus/istanbul-trafik.js'), ortam);
  const YOLLAR = [], yol = (n, f) => { const p = []; for (let i = 0; i <= n; i++) { const [x, z] = f(i); p.push([x, zeminY(x, z) + 0.05, z]); } return p; };
  for (let k = -3; k <= 3; k++) for (const [o, ters] of [[0.35, false], [-0.35, true]]) {
    const a = yol(80, (i) => [i * 3 - 120, k * 30 + o]), b = yol(80, (i) => [k * 30 - o, i * 3 - 120]);
    YOLLAR.push({ pts: ters ? a.reverse() : a, yog: 1 }, { pts: ters ? b.reverse() : b, yog: 1 });
  }
  YOLLAR.push({ pts: Array.from({ length: 41 }, (_, i) => [i * 6 - 120, 25, 7]), yog: 1, kopru: true }, { pts: Array.from({ length: 41 }, (_, i) => [120 - i * 6, 25, 9]), yog: 1, kopru: true });
  const kamera = { position: new THREE.Vector3(0, 40, 0) }, KUTULAR = [];
  const I = { YOLLAR, KUTULAR, EVLER: [], DIKEY: 1.5, ctx: { kamera }, zemin: (x, z) => ({ y: zeminY(x, z), su: false }), suMu: () => false, donukKutu() { } };
  const T = w.IST_TRAFIK; T.kur(I, sahne);
  const p = new THREE.Vector3(500, 40, 500);
  return { T, adim: (dt) => T.adim(dt, p, KUTULAR) };
}
const yolunda = (T, ne) => { const r = T.cizimDenetle(); assert.ok(r.cizilen > 50, ne + ': araç çizilmedi'); assert.equal(r.sapan, 0, `${ne}: ${r.cizilen} aracın ${r.sapan} tanesi yolunun dışında (en uzak ${r.enUzak.toFixed(1)}, en yüksek ${r.enYuksek.toFixed(1)})`); assert.ok(r.enYuksek < 26, ne + ': köprüden yüksekte araç var'); };

test('olağan akışta her araç yolunun üstünde çizilir', () => { const { T, adim } = sehirKur(); for (let i = 0; i < 600; i++) { adim(0.033); if (i % 60 === 0) yolunda(T, i + '. kare'); } });

test('ilk karede saat geri giderse (yavaş bilgisayar) araçlar göğe çıkmaz', () => {
  for (const geri of [0.2, 3, 10, 40]) { const { T, adim } = sehirKur(); adim(-geri); yolunda(T, geri + ' sn geri, ilk kare'); for (let i = 0; i < 200; i++) { adim(0.05); if (i % 20 === 0) yolunda(T, geri + ' sn geri, ' + i + '. kare'); } }
});

test('uçuşun ortasında bozuk süre (eksi, sıfır, sayı olmayan, çok uzun) araçları yolundan çıkarmaz', () => {
  const { T, adim } = sehirKur(); for (let i = 0; i < 60; i++) adim(0.05);
  for (const dt of [-1, 0, NaN, undefined, 30, -200, Infinity]) { adim(dt); yolunda(T, 'süre ' + dt); for (let i = 0; i < 40; i++) adim(0.05); yolunda(T, 'süre ' + dt + ' sonrası'); }
});

test('sınama gerçekten yakalıyor: yolundan çıkarılan araç "sapan" sayılır', () => {
  const { T, adim } = sehirKur(); adim(0.05); const M = Object.values(T.MESH)[0]; M.m.instanceMatrix.array[13] += 40; assert.equal(T.cizimDenetle().sapan, 1);
});

test('ana döngünün kare süresi hiçbir zaman eksi ya da sıfır olmaz', () => {
  const m = oku('dron-ucus/index.html').match(/function kareSuresi\(simdi, once\) \{.*?\n/); assert.ok(m, 'kareSuresi bulunamadı');
  assert.match(oku('dron-ucus/index.html'), /const dt = kareSuresi\(simdi, son\); son = simdi;/);
  const f = vm.runInNewContext('(' + m[0].replace(/\/\/.*$/m, '').trim() + ')');
  for (const [s, o] of [[1000, 9000], [5, 5], [1016, 1000], [90000, 1000], [NaN, 3]]) { const d = f(s, o); assert.ok(d > 0 && d <= 0.05, `kareSuresi(${s}, ${o}) = ${d}`); }
  assert.ok(Math.abs(f(1016, 1000) - 0.016) < 1e-9);
});
