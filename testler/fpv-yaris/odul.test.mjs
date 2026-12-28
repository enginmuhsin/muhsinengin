// FPV yarışı: soruların doğruluğu, ödüllerin yeri, puan hesabı, ayna parkurlar ve rekor kitabı.
// Çalıştırma: node --test testler/fpv-yaris/*.test.mjs   (tarayıcı gerekmez)
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');
const depo = {}, ortam = vm.createContext({ console, Math, THREE, window: {}, Date });
new vm.Script(['dron-lab/hesap.js', 'fpv-yaris/parkurlar.js', 'fpv-yaris/ucus.js', 'fpv-yaris/oduller.js'].map(oku).join('\n')
  + "\nvar depo={}; const oku=(k)=>k in depo?JSON.parse(depo[k]):null, yazK=(k,v)=>{depo[k]=JSON.stringify(v);}, yildizlariOku=(k)=>(oku('fpvYaris.yildiz')||{})[k]||{};\n" + oku('fpv-yaris/kitap.js').replace("'use strict';", '')
  + '\nthis.X={PARKUR_SIRA,parkurHazirla,AYNA,ucusKur,ucusAdim,dronHazirla,tusYumusat,KADEME,KADEME_SIRA,hedefSure,ADIM,sar,PUAN,CARPAN,BITIS,HAZINE,ZAMAN_AD,ZAMAN_HIZ,SORULAR,soruUret,odulKur,odulAdim,puanHesapla,RUTBE,rutbeBul,ucusIsle,kitapOku,kitapPuani,aynaAcik,kupaVar,HAZINE_VAR:Object.keys(HAZINE),depo};').runInContext(ortam);
const X = ortam.X, HEPSI = X.PARKUR_SIRA.flatMap((a) => [a, a + X.AYNA]), tohumlu = (t) => { let s = t * 7919 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* Sorunun metnini, üreticiden bağımsız olarak baştan çözer */
const US = '⁰¹²³⁴⁵⁶⁷⁸⁹', sayi = (s) => Number(s.replace('−', '-')), kesir = (s) => { const [a, b] = s.split('/').map(Number); return b ? a / b : a; };
const KOK = { '√3/2': Math.sqrt(3) / 2, '√2/2': Math.SQRT1_2, '√3': Math.sqrt(3) };
const deger = (s) => { const t = s.replace('°', ''); return t in KOK ? KOK[t] : t.includes('/') ? kesir(t) : sayi(t); };
const BILGI = { 'Üçgenin iç açıları toplamı': 1 * 180, 'Dörtgenin iç açıları toplamı': 2 * 180, 'Dik açı': 90, 'Tam açı': 360, 'Küpün yüz sayısı': 6, 'Altıgenin kenar sayısı': 6 }, KENAR = { beşgen: 5, altıgen: 6, sekizgen: 8 };
function coz(m) {
  let q; const asalMi = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; };
  if (m in BILGI) return (d) => deger(d) === BILGI[m];
  if (m === 'Hangisi asal sayı') return (d) => asalMi(+d);
  if ((q = m.match(/^Düzgün (\S+?)(?:in|ın) bir iç açısı$/))) { const n = KENAR[q[1]]; return (d) => Math.abs(deger(d) - (n - 2) * 180 / n) < 1e-9; }
  const es = (v) => (d) => Math.abs(deger(d) - v) < 1e-9;
  if ((q = m.match(/^(\d+) × (\d+)$/))) return es(q[1] * q[2]);
  if ((q = m.match(/^(\d+) \+ (\d+)$/))) return es(+q[1] + +q[2]);
  if ((q = m.match(/^(\d+) ÷ (\d+)$/))) return es(q[1] / q[2]);
  if ((q = m.match(/^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/))) return es(q[1] ** Number([...q[2]].map((c) => US.indexOf(c)).join('')));
  if ((q = m.match(/^(\d+) sayısının %(\d+)'\S+$/))) return es(q[1] * q[2] / 100);
  if ((q = m.match(/^√(\d+)$/))) return es(Math.sqrt(q[1]));
  if ((q = m.match(/^∛(\d+)$/))) return es(Math.cbrt(q[1]));
  if ((q = m.match(/^\(−(\d+)\) · \(−(\d+)\)$/))) return es(q[1] * q[2]);
  if ((q = m.match(/^\(−(\d+)\) · (\d+)$/))) return es(-q[1] * q[2]);
  if ((q = m.match(/^−(\d+) \+ (\d+)$/))) return es(q[2] - q[1]);
  if ((q = m.match(/^(\d\/\d) ([+−]) (\d\/\d)$/))) return es(kesir(q[1]) + (q[2] === '+' ? 1 : -1) * kesir(q[3]));
  if ((q = m.match(/^(sin|cos|tan) (\d+)°$/))) return es(Math.round(Math[q[1]](q[2] * Math.PI / 180) * 1e12) / 1e12);
  if ((q = m.match(/^log₂ (\d+)$/))) return es(Math.log2(q[1]));
  if ((q = m.match(/^Dik kenarlar (\d+) ve (\d+): hipotenüs$/))) return es(Math.hypot(q[1], q[2]));
  if ((q = m.match(/^1 \+ 2 \+ … \+ (\d+)$/))) { let t = 0; for (let i = 1; i <= q[1]; i++) t += i; return es(t); }
  if ((q = m.match(/^(\d+)!$/))) { let t = 1; for (let i = 2; i <= q[1]; i++) t *= i; return es(t); }
  if ((q = m.match(/^C\((\d+), 2\)$/))) { let t = 0; for (let i = 1; i <= q[1]; i++) for (let j = i + 1; j <= q[1]; j++) t++; return es(t); }
  return null;
}
test('sorular: her kademede binlerce soru bağımsız çözümle aynı, yanlış seçenek gerçekten yanlış', () => {
  for (const k of X.KADEME_SIRA) {
    const r = tohumlu(k.length), gorulen = new Set(); let solda = 0; const N = 6000;
    for (let i = 0; i < N; i++) {
      const s = X.soruUret(k, r), c = coz(s.m); assert.ok(c, `tanınmayan soru: ${s.m}`); gorulen.add(s.m);
      assert.ok(c(s.d), `${s.m} = ${s.d} yanlış`); assert.ok(!c(s.y), `${s.m}: ${s.y} de doğru`); assert.notEqual(s.d, s.y);
      assert.equal(s.yanit[s.dogru], s.d); assert.equal(s.yanit[1 - s.dogru], s.y); solda += s.dogru === 0;
    }
    assert.ok(gorulen.size > 60, `${k}: ${gorulen.size} farklı soru`); assert.ok(Math.abs(solda / N - .5) < .04, 'doğru yanıt hep aynı yanda olmasın');
  }
});
test('ödüller: her parkurda ve ayna hâlinde tam, yolun yakınında, kapıların içinde değil', () => {
  for (const ad of HEPSI) {
    const P = X.parkurHazirla(ad), say = (t) => P.oduller.filter((q) => q.tur === t).length; assert.equal(say('hazine'), 1, ad); assert.equal(say('miknatis'), 1, ad); assert.ok(say('elmas') >= 3 && say('altin') >= 25 && say('turbo') >= 2, ad); assert.equal(P.sorular.length, 2, ad);
    for (const q of P.oduller) { const d = P.nokta(q.s, new THREE.Vector3()).distanceTo(q.p); assert.ok(d < 4.5, `${ad} ${q.tur} yoldan ${d.toFixed(1)} m`); assert.ok(q.p.y > .8); for (const k of P.kapilar) assert.ok(Math.abs(k.s - q.s) > 1.2, `${ad} ${q.tur} kapının içinde`); }
    for (const q of P.sorular) {
      const [a, b] = q.halka, sol = new THREE.Vector3(-Math.cos(q.yon), 0, Math.sin(q.yon)); assert.ok(b.clone().sub(a).dot(sol) < 0, `${ad}: ilk halka solda olmalı`); assert.ok(a.distanceTo(b) > 2 * q.r + .4, `${ad}: halkalar birbirine değiyor`);
      assert.ok(q.i >= 2 && q.i < P.kapilar.length - 1); assert.ok(!P.isiklar.some((i) => Math.abs(i.s - q.s) < 7)); if (P.koridor && P.koridor.tur === 'tunel') for (const h of q.halka) assert.ok(P.nokta(q.s, new THREE.Vector3()).distanceTo(h) + q.r < P.koridor.r - .4, 'halka tünelin duvarına giriyor');
    }
    assert.ok(P.zaman && P.zaman.son - P.zaman.bas === 3 && Math.abs(P.zaman.yol - (P.kapilar[P.zaman.son].s - P.kapilar[P.zaman.bas].s)) < 1e-9);
  }
});
test('ayna parkur: kapılar, ışıklar, ödüller ve sorular sağ sol simetrik; uzunluk aynı', () => {
  for (const ad of X.PARKUR_SIRA) {
    const A = X.parkurHazirla(ad), B = X.parkurHazirla(ad + X.AYNA), es = (a, b, n) => assert.ok(Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6 && Math.abs(a.z - b.z) < 1e-6, `${ad} ${n}`);
    assert.equal(A.uzunluk, B.uzunluk); assert.equal(B.taban, ad); assert.ok(B.ayna && !A.ayna); A.kapilar.forEach((k, i) => es(k.merkez, B.kapilar[i].merkez, 'kapı ' + i)); assert.equal(A.oduller.length, B.oduller.length); A.oduller.forEach((q, i) => { assert.equal(q.tur, B.oduller[i].tur); es(q.p, B.oduller[i].p, q.tur); });
    A.sorular.forEach((q, i) => { es(q.halka[0], B.sorular[i].halka[1], 'soru'); es(q.halka[1], B.sorular[i].halka[0], 'soru'); });
  }
  const M = X.parkurHazirla('matematik' + X.AYNA); M.kapilar.forEach((k, i) => assert.ok(Math.abs(k.merkez.x - 16 * Math.sin(-i * Math.PI / 3)) < .06, 'x = A·sin(−θ)'));
});

/* Toplayıcı pilot: önündeki ilk ödüle, sonra kapıya yönelir */
function topla(P, kademe, tohum) {
  const r = tohumlu(tohum), olaylar = [], u = X.ucusKur(P, X.dronHazirla('yaris5'), { kademe, mod: 'aci' }, (a, v) => olaylar.push([a, v])), K = X.KADEME[kademe].tus, g = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }, kuy = [], b = new THREE.Vector3(), der = (a) => a * 180 / Math.PI; X.odulKur(u, r); let t = {}, z = 0, karar = 0, kalkti = false, kac = 0;
  while (z < 200 && !u.bitti && !u.kirik) {
    z += 1 / 60; for (const e of ['yaw', 'pitch', 'roll', 'tirman']) g[e] = X.tusYumusat(g[e], t[e] || 0, K[e], 1 / 60); for (let i = 0; i < 4 && !u.bitti && !u.kirik; i++) X.ucusAdim(u, g, X.ADIM); X.odulAdim(u, 1 / 60);
    b.set(0, 0, -1).applyQuaternion(u.q); kuy.push({ t: z, p: u.poz.clone(), vy: u.hiz.y, yon: Math.atan2(-b.x, -b.z) }); while (kuy.length > 1 && kuy[1].t <= z - .22) kuy.shift(); if (z < karar) continue; karar = z + .1;
    const q = kuy[0], k0 = P.kapilar[u.sira]; if (!k0) continue; let h = null; P.oduller.forEach((o, i) => { if (!u.od.alindi[i] && o.s > u.s + 4 && o.s < k0.s - 1 && (!h || o.s < h.s)) h = { s: o.s, m: o.p }; });
    for (const s of u.od.soru) if (s.durum === 1 && s.yer.s > u.s + 4 && s.yer.s < k0.s) h = { s: s.yer.s, m: s.yer.halka[s.dogru] };
    const m = h ? h.m : k0.merkez, e = der(X.sar(Math.atan2(-(m.x - q.p.x), -(m.z - q.p.z)) - q.yon)) + (r() - .5) * 4; if (Math.abs(k0.merkez.y - q.p.y) < .6) kalkti = true; t = { yaw: e > 5 ? -1 : e < -5 ? 1 : 0 }; if (kademe !== 'yardimli') { const d = m.y - q.p.y - q.vy * .3; t.tirman = d > .45 ? 1 : d < -.45 ? -1 : 0; } if (kalkti || z > 9) t.pitch = 1;
  }
  return { u, olaylar };
}
test('uçarken toplama: bütün parkurlar ve ayna hâlleri biter, altın elmas ve sorular alınır, puan tutar', () => {
  const T = { elmas: 0, hazine: 0, soru: 0, yildiz: 0, zaman: 0, turbo: 0 }; for (const ad of HEPSI) {
    const P = X.parkurHazirla(ad), { u, olaylar } = topla(P, 'yardimli', 3), o = u.od.say; assert.ok(u.bitti, `${ad}: ${u.sira}/${P.kapilar.length}`); assert.ok(o.altin > u.od.var.altin * .5, `${ad} altın ${o.altin}/${u.od.var.altin}`); for (const k in T) T[k] += o[k];
    const p = X.puanHesapla(u), elle = 100 * u.sira + 25 * o.altin + 150 * o.elmas + 500 * o.hazine + 300 * o.yildiz + 250 * o.soru + 400 * o.zaman + 20 * Math.max(0, Math.round(X.hedefSure(P, 'yardimli') - u.sure)) + (u.kacanSay + u.donusSay ? 0 : 500) + 500; assert.equal(p.toplam, elle, ad);
    assert.deepEqual([p.satir[0].ad, p.satir[0].n], ['Kapı (başlangıç ve bitiş dahil)', P.kapilar.length], 'gözlükte iki eksiği yazar; satır farkı açıklar');
    assert.equal(olaylar.filter(([a, v]) => a === 'odul' && v.tur === 'altin').length, o.altin, 'bir altın bir kez sayılır');
  }
  assert.ok(T.elmas >= 14 && T.hazine >= 5 && T.soru >= 14 && T.yildiz >= 4 && T.zaman >= 3 && T.turbo >= 14, JSON.stringify(T));
});
test('soru halkaları: doğru halka puan verir, yanlış halka doğru yanıtı söyler, aradan geçmek boş sayılır', () => {
  for (const ad of HEPSI) for (const secim of [0, 1, 'ara']) {
    const P = X.parkurHazirla(ad), olaylar = [], u = X.ucusKur(P, X.dronHazirla('yaris5'), { kademe: 'yari', mod: 'aci' }, (a, v) => olaylar.push([a, v])), od = X.odulKur(u, tohumlu(7)), s = od.soru[0], q = s.yer; od.yildizlar = []; od.sure = { durum: 3 };
    u.basladi = true; u.sayac = 0; u.sira = q.i + 1; u.s = q.s; const m = secim === 'ara' ? q.halka[0].clone().add(q.halka[1]).multiplyScalar(.5) : q.halka[secim]; od.on.copy(m).addScaledVector(q.n, -.4); u.poz.copy(m).addScaledVector(q.n, .4); X.odulAdim(u, 1 / 60);
    const dogru = secim === s.dogru; assert.equal(od.say.soru, dogru ? 1 : 0, ad); assert.equal(od.say.soruY, secim !== 'ara' && !dogru ? 1 : 0, ad); const son = olaylar.at(-1); assert.equal(son[0], dogru ? 'odul' : secim === 'ara' ? 'sorukacti' : 'yanlis', ad); if (son[0] === 'yanlis') assert.equal(son[1].d, s.d);
    u.poz.copy(m).addScaledVector(q.n, -.4); X.odulAdim(u, 1 / 60); u.poz.copy(m).addScaledVector(q.n, .4); X.odulAdim(u, 1 / 60); assert.equal(od.say.soru + od.say.soruY, secim === 'ara' ? 0 : 1, 'aynı soru iki kez sayılmaz');
  }
});
test('kademe farkı: aynı uçuş Yardımlı ×1, Yarı ×2, Tam ×3; bitirme ödülü 500, 1500, 4000; yarım uçuşta bitirme ödülü yok', () => {
  const P = X.parkurHazirla('tarla'), kur = (k, bitti) => ({ P, ayar: { kademe: k }, bitti, sira: 5, sure: 999, kacanSay: 1, donusSay: 0, od: { say: { isik: 4, altin: 10, elmas: 2, hazine: 1, yildiz: 1, soru: 1, zaman: 1 } } }), ara = 500 + 20 + 250 + 300 + 500 + 300 + 250 + 400;
  for (const [k, c, b] of [['yardimli', 1, 500], ['yari', 2, 1500], ['tam', 3, 4000]]) { assert.equal(X.puanHesapla(kur(k, true)).toplam, ara * c + b); assert.equal(X.puanHesapla(kur(k, false)).toplam, ara * c); }
});
test('Tam bağımsız: turbo yok, ödül kuralları uçuşun fiziğine dokunmuyor', () => {
  const P = X.parkurHazirla('tarla'), f = X.dronHazirla('yaris5'), uc = (od) => { const u = X.ucusKur(P, f, { kademe: 'tam', mod: 'aci' }), g = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }; if (od) X.odulKur(u, tohumlu(2)); for (let i = 0; i < 240 * 9; i++) { const t = i / 240; g.tirman = t < 3.3 ? 0 : t < 5 ? .45 : 0; g.pitch = t > 5 ? .35 : 0; g.yaw = t > 6 ? .2 : 0; g.roll = t > 7 ? .15 : 0; X.ucusAdim(u, g, X.ADIM); if (od && i % 4 === 3) X.odulAdim(u, 1 / 60); } return u; };
  const a = uc(false), b = uc(true); assert.ok(a.poz.distanceTo(b.poz) === 0); assert.equal(b.od.say.turbo, 0); assert.ok(!b.kirik && b.poz.z < -15, b.poz.toArray().join(' '));
});
test('rekor kitabı: en iyi puan, ilk on, eski yıldızlarla açılan ayna, rütbeler; isim tutulmaz', () => {
  const D = X.depo; D['fpvYaris.yildiz'] = JSON.stringify({ yari: { matematik: 2 }, yardimli: { tarla: 3 } }); assert.ok(X.aynaAcik('matematik') && !X.aynaAcik('tarla') && X.kupaVar('tarla', 'yardimli'));
  const u = (k, sure, hazine = 0) => ({ ayar: { kademe: k }, sure, hizTop: 300, od: { say: { altin: 9, elmas: 2, yildiz: 1, soru: 1, soruY: 1, hazine } } });
  let r = X.ucusIsle(u('yari', 40, 1), 9000, 'tarla', 'yaris5', 1); assert.ok(r.yeniKupa && r.yeniAyna && r.yeniEn && r.yeniHazine && r.sira === 1); D['fpvYaris.yildiz'] = JSON.stringify({ yari: { matematik: 2, tarla: 1 }, yardimli: { tarla: 3 } });
  r = X.ucusIsle(u('yari', 38), 7000, 'tarla', 'yaris5', 2); assert.ok(!r.yeniKupa && !r.yeniAyna && !r.yeniEn && !r.yeniHazine && r.sira === 2 && r.eskiPuan === 9000); assert.equal(X.kitapPuani(X.kitapOku()), 9000);
  for (let i = 0; i < 12; i++) X.ucusIsle(u('yardimli', 30 + i), 1000 + i, 'macera', 'yaris5', 3 + i); const K = X.kitapOku(); assert.equal(K.ilk10.length, 10); for (let i = 1; i < 10; i++) assert.ok(K.ilk10[i - 1].n >= K.ilk10[i].n); assert.equal(K.say.ucus, 14); assert.equal(X.kitapPuani(K), 9000 + 1011);
  r = X.ucusIsle(u('tam', 60), 30000, 'orman-ayna', 'yaris5', 99); assert.ok(r.yeniRutbe && r.rutbe.ad === 'Usta pilot' && !r.yeniAyna); assert.deepEqual([0, 9999, 10000, 40000, 100000, 200000, 9e6].map((p) => X.rutbeBul(p).ad), ['Çırak pilot', 'Çırak pilot', 'Pilot', 'Usta pilot', 'Kaptan pilot', 'Efsane pilot', 'Efsane pilot']);
  assert.deepEqual(Object.keys(JSON.parse(D['fpvYaris.kitap'])).sort(), ['en', 'hazine', 'ilk10', 'say', 'v']); assert.deepEqual(Object.keys(K.ilk10[0]).sort(), ['d', 'k', 'n', 'p', 's', 't']);
});
test('her parkurun hazinesi, süre bölümü adı ve çizimi var', () => { const ciz = oku('fpv-yaris/odul-cizim.js'); for (const ad of X.PARKUR_SIRA) { assert.ok(X.HAZINE[ad] && X.ZAMAN_AD[ad], ad); assert.match(ciz, new RegExp(`\\n  ${ad}\\(Y\\)`)); } });
