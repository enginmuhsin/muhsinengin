// Kanal İstanbul gezintisi: hattı baştan başa geçer, hiçbir şeye çarpmaz; yazılar yapıya varmadan çıkar ve okunacak kadar kalır; köşe haritası
// hattın gerçek yerini gösterir; müzik bölümle değişir. (Kullanıcı, 29 Ara 2026: "bu gezinti Kanal İstanbul'u baştan başa gezsin, bitirsin")
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');

const ciz = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /^create/.test(k) ? () => ({ addColorStop() { } }) : () => { }), set: (o, k, v) => { o[k] = v; return true; } });
const sesler = [], baslayan = []; let saat = 0;
class Audio { constructor() { this.paused = true; this.ended = false; this.volume = 1; this.currentTime = 0; this.duration = NaN; sesler.push(this); } set src(v) { this._s = v; this.paused = true; this.ended = false; } get src() { return this._s; }
  play() { if (this.paused) { this.paused = false; if (this.currentTime === 0) baslayan.push([this._s.replace(/^muzik\/|\.mp3$/g, ''), saat]); } return Promise.resolve(); } pause() { this.paused = true; } }
const ogeler = {}, oge = (id) => ogeler[id] || (ogeler[id] = { id, hidden: true, style: {}, classList: { s: new Set(), add(...a) { a.forEach((x) => this.s.add(x)); }, remove(...a) { a.forEach((x) => this.s.delete(x)); }, contains(x) { return this.s.has(x); }, toggle(x, v) { if (v) this.s.add(x); else this.s.delete(x); } }, children: [{}, {}, {}], setAttribute() { }, textContent: '' });
const w = { THREE, Math, console, Date, Set, Map, Audio, atob, location: { search: '?harita=kanal', protocol: 'https:' }, performance: { now: () => 1000 + saat * 1000 }, Image: class { }, addEventListener() { }, navigator: {}, innerWidth: 1366, innerHeight: 768,
  localStorage: { getItem: () => null, setItem() { } }, document: { hidden: false, readyState: 'loading', addEventListener() { }, body: oge('body'), getElementById: oge, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ width: 1, height: 1, getContext: () => ciz }) } };
w.window = w; const o = vm.createContext(w); vm.runInContext(oku('dron-ucus/kanal-veri.js') + ';var KANAL_VERI = window.KANAL_VERI;', o); vm.runInContext(oku('dron-ucus/kanal.js'), o);
const K = w.KANAL, KUTULAR = [], sahne = new THREE.Scene();
const I = w.ISTANBUL = { KADEME: 'tam', KUTULAR, KARTLAR: [], ctx: {}, suMu: () => false, zemin: (x, z) => K.zemin(x, z) || { y: 0 }, malz: (c) => new THREE.MeshStandardMaterial({ color: c }), birlestir: (g) => g, donukKutu: (l, x, z, a, b, aci, y0, ust, ad) => l.push({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2, y0, ust, ad }), pencereDoku: () => new THREE.Texture(), pencereIsik: () => new THREE.Texture() };
K.kurTek(I, sahne, KUTULAR, () => { }, () => { });
vm.runInContext(oku('dron-ucus/kanal-gezinti.js'), o); vm.runInContext(oku('dron-ucus/istanbul-gezinti.js'), o);
const F = w.KANAL_GEZI, G = w.GEZINTI, y = F.yolKur(), P = []; for (let s = 0; s <= y.L; s += 2) P.push(y.egri.getPointAt(Math.min(1, s / y.L)));
const T = [0]; for (let s = 0; s < y.L; s += 1) T.push(T[s] + 1 / F.hizAt(s + 0.5)); const sn = (s) => T[Math.max(0, Math.min(T.length - 1, Math.round(s)))];

test('Marmara\'dan başlar, Karadeniz\'de biter; hattı atlamadan ve geri dönmeden geçer', () => {
  const S = P.map((q) => K.izdus(q.x, q.z)); assert.ok(S[0].s > 590 && S[S.length - 1].s < 25); let en = 0;
  for (let i = 1; i < S.length; i++) { assert.ok(S[i].s <= S[i - 1].s + 0.3, 'geri dönüş ' + S[i].s); en = Math.max(en, S[i - 1].s - S[i].s, 0); assert.ok(Math.abs(S[i].n) < 45, 'hattan uzak ' + S[i].n); }
  assert.ok(en < 1); assert.ok(y.sure > 240 && y.sure < 420, 'süre ' + y.sure); assert.deepEqual(Object.keys(G.ROTA), ['kanal']);
});

test('yola, köprüye, binaya, toprağa çarpmaz', () => {
  for (const q of P) {
    const z = K.zemin(q.x, q.z); assert.ok(q.y - (z ? z.y : 0) > 4, `alçak ${q.y}`); const L = KUTULAR.slice(); K.yakinKutu(q, L, 40);
    for (const k of L) assert.ok(!(q.x > k.x0 - 1 && q.x < k.x1 + 1 && q.z > k.z0 - 1 && q.z < k.z1 + 1 && q.y > k.y0 - 1.2 && q.y < k.ust + 1.2), 'çarpma ' + k.ad);
  }
});

test('yazılar okunacak kadar kalır, üst üste binmez; köprülerin yazısı altından geçilmeden biter ya da çoktan okunur', () => {
  let once = -99;
  for (const d of y.duraklar) { const a = sn(d.s0 - (d.b.yaz ?? 16)), b = sn(Math.min(y.L, d.s1 + (d.b.bit ?? 14))); assert.ok(b - a > 7.5, `${d.b.ad}: ${(b - a).toFixed(1)} sn`); assert.ok(a - once > 9, d.b.ad + ' erken'); once = a; }
  for (const [ad, s] of [['Sazlıdere Köprüsü', 401], ['Otoyol ve demiryolu', 469], ['Kuzey Marmara Otoyolu geçişi', 180]]) { const d = y.duraklar.find((q) => q.b.ad === ad), g = P.findIndex((q) => K.izdus(q.x, q.z).s < s) * 2; assert.ok(sn(g) - sn(d.s0 - d.b.yaz) > 7, `${ad}: köprüden ${(sn(g) - sn(d.s0 - d.b.yaz)).toFixed(1)} sn önce`); }
});

test('köşe haritası: hat, eksenin gerçek yerinde; ilçe sırası Küçükçekmece\'den Arnavutköy\'e', () => {
  const n = F.HAR.hat.slice(1).split('L').map((q) => q.split(' ').map(Number)), uzak = (x, z) => { let e = 1e9; for (let i = 1; i < n.length; i++) { const [a, b] = n[i - 1], dx = n[i][0] - a, dy = n[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dy) / (dx * dx + dy * dy))); e = Math.min(e, Math.hypot(x - a - dx * t, z - b - dy * t)); } return e; };
  for (let s = 2; s < 600; s += 20) { const q = K.nokta(s, 0), [a, b] = F.px(q.x, q.z); assert.ok(uzak(a, b) < 1.2, `satır ${s}: ${uzak(a, b).toFixed(2)}`); }
  const sira = []; for (let s = 600; s > 0; s--) { const i = F.ilce(s); if (i >= 0 && !sira.includes(i)) sira.push(i); } assert.deepEqual(sira, [0, 1, 2, 3]); assert.equal(F.ilce(20), -1); assert.equal(F.ilce(595), -1);
});

test('müzik: baştan sona çalar, üç bölümde birer kez değişir; yüksek kayıtlar kısılır', () => {
  for (let k = 0; k < 8; k++) { const kisa = k < 6 ? 0.05 : 0.01;   // son iki tur: yavaş bilgisayar, oyunun kare süresi gerçek sürenin beşte biri
    baslayan.length = 0; saat += 10; const bas = saat; G.sus(); F.yolKur(); G.aktif = true; let duyulan = 0, bitti = false, kare = 0;
    w.sahne = sahne; w.uc = { poz: new THREE.Vector3(), hiz: new THREE.Vector3(), yaw: 0 }; const rehber = { position: new THREE.Vector3(), rotation: new THREE.Euler(), userData: { pervaneler: [], isik: {} } };
    F.basla();
    while (!bitti && kare++ < 9000) { saat += 0.05; bitti = F.adim(rehber, 1, false); G.her(kisa, w.uc.poz); for (const a of sesler) if (!a.paused) { a.duration = 175; a.currentTime += 0.05; if (a.currentTime > a.duration) { a.paused = true; a.ended = true; if (a.onended) a.onended(); } } if (saat - bas > 4 && sesler.every((a) => a.paused || a.volume < 0.02)) duyulan++; }
    assert.ok(bitti, 'bitmedi'); assert.ok(duyulan < 6, 'sessizlik ' + duyulan); assert.equal(baslayan.length, 3, baslayan.map((q) => q[0] + '@' + (q[1] - bas).toFixed(0)).join(' '));
    assert.equal(new Set(baslayan.map((q) => q[0])).size, 3, 'aynı parça iki kez');   // gölde çalan kuzeyde yeniden başlamasın
    for (const a of sesler) { const p = G.PARCA.find((q) => a.src && a.src.includes('/' + q.id + '.')); if (p && !a.paused) assert.ok(a.volume <= 0.55 * (p.kz || 1) + 0.001, p.id); }
  }
});

test('Maket İstanbul\'un kendi gezintisi aynı kalır', () => {
  const s = oku('dron-ucus/istanbul-gezinti.js'); for (const r of ['kisa', 'orta', 'uzun', 'bogaz', 'buyuk']) assert.match(s, new RegExp(`\\n    ${r}: \\{ ad: '`)); assert.ok(!/kanal/i.test(s.match(/const ROTA = KAN \? KAN\.ROTA : \{[\s\S]*?\n  \};/)[0]));
});
