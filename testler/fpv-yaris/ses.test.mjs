// FPV yarışı: müzik ve kısa seslerin denetimi. Ses üretmez; sahte bir ses bağlamında neyin ne zaman çalacağına bakar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const D = new URL('../../fpv-yaris/', import.meta.url), oku = (f) => fs.readFileSync(new URL(f, D), 'utf8'), KOD = oku('ses.js'), OYUN = oku('oyun.js');

// tarayıcının ses bağlamını taklit eden en küçük düzen: hangi dosyalar indi, hangi kaynaklar çalıyor
function kur(depo = {}) {
  const inen = [], kaynak = [], mola = [], dinle = {};
  const P = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, cancelScheduledValues() {}, exponentialRampToValueAtTime(v) { this.value = v; } });
  const dugum = (ek = {}) => ({ gain: P(), frequency: P(), Q: P(), playbackRate: P(), connect(h) { return h; }, start(...a) { this.basladi = a; }, stop() { this.durdu = true; }, ...ek });
  class AudioContext {
    constructor() { this.currentTime = 0; this.sampleRate = 1000; this.state = 'suspended'; this.destination = {}; }
    createGain() { return dugum(); } createBiquadFilter() { return dugum(); } createOscillator() { return dugum(); }
    createBufferSource() { const s = dugum(); kaynak.push(s); return s; }
    createBuffer(k, n, hz) { const d = new Float32Array(n); return { sampleRate: hz, getChannelData: () => d }; }
    decodeAudioData(b, ok) { const d = new Float32Array(60000); d[100] = .9; ok({ url: b, sampleRate: 1000, getChannelData: () => d }); }
    resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const o = { URL, Math, Set, Promise, Float32Array, setTimeout, clearTimeout, console, navigator: {}, location: { href: 'https://ornek.test/fpv-yaris/' },
    document: { currentScript: { src: 'https://ornek.test/fpv-yaris/ses.js' }, hidden: false, addEventListener: (a, f) => { dinle[a] = f; } },
    localStorage: { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } },
    fetch: (u) => { inen.push(u.split('/').pop()); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(u) }); },
    AudioContext, SiteMuzik: { mola: (v) => mola.push(v) } };
  o.window = o; vm.createContext(o); vm.runInContext(KOD + '\n;globalThis.Ses = Ses;', o);
  const calan = () => kaynak.filter((s) => s.loop && s.basladi && !s.durdu && s.buffer.url).map((s) => s.buffer.url.split('/').pop());
  return { Ses: o.Ses, inen, kaynak, mola, depo, calan, bekle: () => new Promise((ok) => setTimeout(ok, 5)) };
}
const PARKURLAR = [...oku('parkurlar.js').matchAll(/^ {2}(\w+): \{\n? {4}ad: '/gm)].map((m) => m[1]);

test('oyunda çağrılan her sesin yeri ve düzeyi var', () => {
  const yer = new Set([...KOD.match(/const YER = \{([\s\S]*?)\n {2}\};/)[1].matchAll(/(\w+): \[/g)].map((m) => m[1])), duzey = new Set([...KOD.match(/const DUZEY = \{(.*?)\}/)[1].matchAll(/(\w+): /g)].map((m) => m[1]));
  assert.deepEqual([...yer].sort(), [...duzey].sort());
  const cagri = [...OYUN.matchAll(/Ses\.cal\('(\w+)'/g)].map((m) => m[1]).concat(['sayim', 'kalk', 'dogru', 'elmas', 'hazine', 'yildiz']);
  assert.ok(cagri.length > 18); for (const a of cagri) assert.ok(yer.has(a), a);
});

test('kısa seslerin yerleri üst üste binmiyor ve dosyanın içinde kalıyor', () => {
  const L = [...KOD.match(/const YER = \{([\s\S]*?)\n {2}\};/)[1].matchAll(/(\w+): \[([\d.]+), ([\d.]+)\]/g)].map((m) => [m[1], +m[2], +m[3]]);
  L.forEach(([a, b, s], i) => { if (i) assert.ok(b >= L[i - 1][1] + L[i - 1][2] + .04, a); });
  const son = L[L.length - 1], sure = fs.statSync(new URL('muzik/efekt.mp3', D)).size * 8 / 64000; assert.ok(sure >= son[1] + .1 + son[2], `${sure} sn`);
});

test('her parçanın dosyası var, döngü penceresi dosyaya sığıyor, kimse bir megabaytı aşmıyor', () => {
  const { Ses } = kur(); assert.equal(PARKURLAR.length, 7);
  for (const [ad, p] of Object.entries(Ses.PARCA)) {
    assert.equal(p.dizi.length, 5); const y = new URL('muzik/' + (p.dosya || ad + '.mp3'), D), n = fs.statSync(y).size; assert.ok(n < 1e6, ad);
    if (p.sure) assert.ok(n * 8 / 112000 >= p.sure + .7, `${ad}: ${n * 8 / 112000} sn`);
  }
  for (const p of PARKURLAR) assert.ok(Ses.PARCA[Ses.parcaSec(p)], p);
  assert.equal(new Set(PARKURLAR.map((p) => Ses.parcaSec(p))).size, 6);
});

test('uçuş başlayınca menü müziği mola verir, parkurun parçası çalar; menüye dönünce tersi olur', async () => {
  const s = kur(); s.Ses.ucus('macera'); await s.bekle(); assert.deepEqual(s.calan(), ['kanyon.mp3']); assert.deepEqual(s.mola, [true]);
  s.Ses.sonuc(); s.Ses.ucus('macera'); await s.bekle(); assert.deepEqual(s.calan(), ['kanyon.mp3'], 'tekrar uçunca baştan başlamaz'); assert.equal(s.inen.filter((f) => f === 'kanyon.mp3').length, 1);
  s.Ses.ucus('bilimkurgu'); await s.bekle(); assert.deepEqual(s.calan(), ['neon.mp3']);
  s.Ses.menu(); assert.deepEqual(s.calan(), []); assert.equal(s.mola.at(-1), false);
});

test('müzik kapalıysa müzik dosyası inmez ve kısa sesler yine çalar', async () => {
  const s = kur({ 'site-muzik': '0' }); s.Ses.ucus('tunel'); await s.bekle(); assert.deepEqual(s.inen, ['efekt.mp3']); assert.deepEqual(s.calan(), []);
  const n = s.kaynak.length; s.Ses.cal('kapi', 3); assert.equal(s.kaynak.length, n + 1);
  s.Ses.muzikAyar(true); await s.bekle(); assert.deepEqual(s.calan(), ['kristal.mp3']); assert.equal(s.depo['site-muzik'], '1');
  s.Ses.muzikAyar(false); assert.deepEqual(s.calan(), []); assert.equal(s.depo['site-muzik'], '0');
});

test('ses kapalıysa kısa sesler inmez, müzik sürer', async () => {
  const s = kur({ 'fpvYaris.ses': 'false' }); s.Ses.ucus('matematik'); await s.bekle(); assert.deepEqual(s.inen, ['sinus.mp3']); const n = s.kaynak.length; s.Ses.cal('kapi'); assert.equal(s.kaynak.length, n);
});

test('müzik inerken menüye dönülürse sonradan çalmaya başlamaz', async () => {
  const s = kur(); s.Ses.ucus('orman'); s.Ses.menu(); await s.bekle(); assert.deepEqual(s.calan(), []);
});

test('menüden seçilen parça bütün parkurlarda çalar, geçersiz kayıt parkura göreye döner', async () => {
  const s = kur({ 'fpvYaris.muzik': 'rehber' }); s.Ses.ucus('macera'); await s.bekle(); assert.deepEqual(s.calan(), ['muhendislik.mp3']);
  assert.equal(kur({ 'fpvYaris.muzik': 'yok-boyle' }).Ses.secim(), 'oto');
});

test('kapı ve altın sesleri çalan müziğin dizisinde yükselir', async () => {
  const s = kur(); s.Ses.ucus('macera'); await s.bekle(); const hiz = []; for (let i = 0; i < 10; i++) { s.Ses.cal('altin', i); hiz.push(s.kaynak.at(-1).playbackRate.value); }
  hiz.forEach((h, i) => { if (i) assert.ok(h > hiz[i - 1]); const y = Math.round(12 * Math.log2(h)); assert.ok(s.Ses.PARCA.kanyon.dizi.some((d) => (y - d) % 12 === 0), String(y)); });
  const uzun = []; for (let i = 9; i < 26; i++) { s.Ses.cal('altin', i); uzun.push(s.kaynak.at(-1).playbackRate.value); }
  assert.equal(Math.max(...uzun), hiz[9], 'uzun seride ses tizleşip gitmez'); uzun.forEach((h, i) => { if (i) assert.notEqual(h, uzun[i - 1], 'aynı nota üst üste çalmaz'); });
});
