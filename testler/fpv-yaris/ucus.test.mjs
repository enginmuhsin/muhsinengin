// FPV yarışı: parkurların geometrisi, matematik yazıları ve klavyeyle uçulabilirlik.
// Çalıştırma: node --test testler/fpv-yaris/*.test.mjs   (tarayıcı gerekmez)
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');
const ortam = vm.createContext({ console, Math, THREE, window: {} });
new vm.Script(['dron-lab/hesap.js', 'fpv-yaris/parkurlar.js', 'fpv-yaris/ucus.js'].map(oku).join('\n') + '\nthis.X={PARKURLAR,PARKUR_SIRA,parkurHazirla,cokgenKose,agizda,icAci,KADEME,dronHazirla,ucusKur,ucusAdim,tusYumusat,sonKapiyaDon,yildizHesapla,ADIM,SABLONLAR,sar};').runInContext(ortam);
const X = ortam.X, der = (r) => r * 180 / Math.PI, V = () => new THREE.Vector3();

/* Klavye pilotu: yalnız basılı/bırakılmış tuş, 0,2-0,25 s geç görür, saniyede 10 karar. ↑ hep basılı. */
function pilot(P, f, kademe, tohum, { yalnizIleri = false, sure = 200 } = {}) {
  let s = tohum * 7919 + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, gec = .2 + .05 * r(), u = X.ucusKur(P, f, { kademe, mod: 'aci' }), K = X.KADEME[kademe].tus, g = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }, kuy = [], b = V();
  let t = {}, z = 0, karar = 0, kalkti = false;
  while (z < sure && !u.bitti && !u.kirik) {
    z += 1 / 60; for (const e of ['yaw', 'pitch', 'roll', 'tirman']) g[e] = X.tusYumusat(g[e], t[e] || 0, K[e], 1 / 60);
    for (let i = 0; i < 4 && !u.bitti && !u.kirik; i++) X.ucusAdim(u, g, X.ADIM);
    b.set(0, 0, -1).applyQuaternion(u.q); kuy.push({ t: z, p: u.poz.clone(), vy: u.hiz.y, yon: Math.atan2(-b.x, -b.z) }); while (kuy.length > 1 && kuy[1].t <= z - gec) kuy.shift();
    if (z < karar) continue; karar = z + .1; const q = kuy[0], k = P.kapilar[u.sira]; if (!k) continue;
    if (yalnizIleri) { t = { pitch: 1 }; continue; }
    const e = der(X.sar(Math.atan2(-(k.merkez.x - q.p.x), -(k.merkez.z - q.p.z)) - q.yon)) + (r() - .5) * 4, dy = k.merkez.y - q.p.y; if (Math.abs(dy) < .6) kalkti = true;
    t = { yaw: e > 5 ? -1 : e < -5 ? 1 : 0 }; if (kademe !== 'yardimli') { const d = dy - q.vy * .3; t.tirman = d > .45 ? 1 : d < -.45 ? -1 : 0; } if (kalkti || z > 9) t.pitch = 1;
  }
  return u;
}

test('sinüs parkuru: her kapı x = A·sin θ üstünde ve θ 60° arayla artıyor', () => {
  const P = X.parkurHazirla('matematik'), p = P.p; assert.equal(P.kapilar.length, 13);
  P.kapilar.forEach((k, i) => { assert.equal(k.derece, i * 60); assert.ok(Math.abs(k.merkez.x - p.A * Math.sin(i * Math.PI / 3)) < .06, `kapı ${i}`); assert.ok(Math.abs(-k.merkez.z - i * p.dalga / 6) < .1, `kapı ${i}`); });
});
test('yazılan sinüs değerleri doğru', () => {
  const kod = oku('fpv-yaris/dunyalar.js'), L = JSON.parse(kod.match(/const SIN60 = (\[[^\]]+\])/)[1].replaceAll("'", '"')), d = { '0': 0, '√3/2': Math.sqrt(3) / 2, '−√3/2': -Math.sqrt(3) / 2 };
  assert.equal(L.length, 6); L.forEach((y, i) => assert.ok(Math.abs(d[y] - Math.sin(i * Math.PI / 3)) < 1e-12, y));
});
test('çokgen kapılar: iç açı formülü, köşelerden ölçülen açı ve eşit iç teğet çember', () => {
  assert.deepEqual([3, 4, 5, 6, 8].map(X.icAci), [60, 90, 108, 120, 135]);
  for (const n of [3, 4, 5, 6, 8]) {
    const K = X.cokgenKose(n, 1.95), [a, b, c] = K, u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], aci = der(Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)));
    assert.ok(Math.abs(aci - X.icAci(n)) < 1e-9, n + '-gen'); const orta = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; assert.ok(Math.abs(Math.hypot(...orta) - 1.95) < 1e-9);
    assert.ok(X.agizda(K, 0, 0)); assert.ok(!X.agizda(K, 9, 0));
  }
});
test('Platon cisimleri: köşe − ayrıt + yüz = 2 ve sayılar gerçek cisimden', () => {
  const L = [...oku('fpv-yaris/dunyalar.js').matchAll(/\['(\S+)', (\d+), (\d+), (\d+), \(\) => new THREE\.(\w+)Geometry/g)]; assert.equal(L.length, 5);
  for (const [, ad, v, e, f, geo] of L) {
    assert.equal(+v - +e + +f, 2, ad); const g = new THREE[geo + 'Geometry'](geo === 'Box' ? 2 : 1, geo === 'Box' ? 2 : 0, 2), p = g.attributes.position, kose = new Set(); for (let i = 0; i < p.count; i++) kose.add([p.getX(i), p.getY(i), p.getZ(i)].map((x) => (Math.round(x * 1e4) / 1e4 + 0).toFixed(3)).join());
    assert.equal(kose.size, +v, ad + ' köşe'); assert.equal(new THREE.EdgesGeometry(g).attributes.position.count / 2, +e, ad + ' ayrıt');
  }
});
test('Fibonacci kareleri 21 × 13 dikdörtgeni boşluksuz doldurur', () => {
  const K = JSON.parse(oku('fpv-yaris/dunyalar.js').match(/K = (\[\[0, 0, 13.*?\]\]);/)[1].replaceAll("'", '"')), dolu = new Set(); for (const [a, b, n] of K) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const h = (a + i) + ',' + (b + j); assert.ok(!dolu.has(h)); assert.ok(a + i < 21 && b + j < 13); dolu.add(h); } assert.equal(dolu.size, 273);
});
test('yollar: kendine değmiyor, kapılar yolun üstünde ve sırayla', () => {
  for (const ad of X.PARKUR_SIRA) {
    const P = X.parkurHazirla(ad), L = []; for (let s = 0; s < P.uzunluk; s += 2) L.push([s, P.nokta(s, V())]); for (const [s, a] of L) for (const [t, b] of L) if (t - s > 40) assert.ok(a.distanceTo(b) > 9, `${ad} ${s}-${t}`);
    P.kapilar.forEach((k, i) => { assert.ok(k.merkez.distanceTo(P.nokta(k.s, V())) < 1e-6); if (i) assert.ok(k.s > P.kapilar[i - 1].s + 15); }); for (const [, a] of L) assert.ok(a.y > .8, ad);
  }
});
test('eski iki parkur ve Tam bağımsız uçuş aynen korundu', () => {
  const T = X.parkurHazirla('tarla'), O = X.parkurHazirla('orman'); assert.equal(T.kapilar.length, 12); assert.equal(O.kapilar.length, 14); assert.equal(T.agaclar.length, 150); assert.equal(O.agaclar.length, 260);
  // 28 Aralık 2026'dan önceki sayfada, aynı kumanda hareketiyle ölçülen yer (m)
  const f = X.dronHazirla('yaris5'), u = X.ucusKur(T, f, { kademe: 'tam', mod: 'aci' }), g = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 };
  for (let i = 0; i < 240 * 9; i++) { const t = i / 240; g.tirman = t < 3.3 ? 0 : t < 5 ? .45 : 0; g.pitch = t > 5 ? .35 : 0; g.yaw = t > 6 ? .2 : 0; g.roll = t > 7 ? .15 : 0; X.ucusAdim(u, g, X.ADIM); }
  const b = [8.369047440217301,3.1365816691103925,-19.42061501241634]; assert.ok(Math.hypot(u.poz.x - b[0], u.poz.y - b[1], u.poz.z - b[2]) < 1e-6, u.poz.toArray().join(' '));
});
for (const kademe of ['yardimli', 'yari']) test(`klavyeyle ${kademe}: bütün parkurlar baştan sona bitiyor`, () => {
  const f = X.dronHazirla('yaris5'); for (const ad of X.PARKUR_SIRA) { const P = X.parkurHazirla(ad); for (const t of [1, 2]) { const u = pilot(P, f, kademe, t); assert.ok(u.bitti, `${ad} tohum ${t}: ${u.sira}/${P.kapilar.length}`); assert.ok(X.yildizHesapla(u) >= 1); if (kademe === 'yardimli') assert.equal(u.kacanSay, 0, ad); } }
});
test('yardımlı kademe kendiliğinden uçmaz: yalnız ↑ basan en çok birkaç kapı geçer', () => {
  const f = X.dronHazirla('yaris5'); for (const ad of X.PARKUR_SIRA) { const u = pilot(X.parkurHazirla(ad), f, 'yardimli', 1, { yalnizIleri: true, sure: 60 }); assert.ok(u.sira <= 3 && !u.bitti, `${ad}: ${u.sira}`); }
});
test('yardımlı kademede bütün dronlar parkuru bitirir', () => { const P = X.parkurHazirla('macera'); for (const d of Object.keys(X.SABLONLAR)) assert.ok(pilot(P, X.dronHazirla(d), 'yardimli', 3).bitti, d); });
test('kaybolan dron geri gelir: ilk kapıdan önce de, iki yardımlı kademede de', () => {
  const f = X.dronHazirla('yaris5'); for (const kademe of ['yardimli', 'yari']) for (const ad of ['matematik', 'fantastik', 'tarla']) {
    const olaylar = [], P = X.parkurHazirla(ad), u = X.ucusKur(P, f, { kademe, mod: 'aci' }, (o) => olaylar.push(o)), g = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }; let enUzak = 0;
    for (let i = 0; i < 240 * 40; i++) { const t = i / 240; g.tirman = kademe === 'yari' && t > 3.2 && t < 4.6 ? 1 : 0; g.yaw = t > 5 && t < 5.9 ? 1 : 0; g.pitch = t > 6 ? 1 : 0; X.ucusAdim(u, g, X.ADIM); enUzak = Math.max(enUzak, u.yolUzak); }
    assert.ok(enUzak < 52, `${kademe} ${ad}: ${enUzak.toFixed(0)} m`); assert.ok(olaylar.some((o) => ['uzaklasti', 'gerisar', 'takildi'].includes(o)), `${kademe} ${ad}: ${olaylar.join()}`);
  }
});
