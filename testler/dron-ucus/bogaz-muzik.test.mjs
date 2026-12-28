/* Boğaz gezintilerinde müzik değişmez (öğretmen, 28 Ara 2026: "gezintinin başından sonuna kadar ilk çalan parça çalmaya devam etsin").
   Gezinti kodu sahte ses öğeleriyle, saniyesi saniyesine yürütülür; ses öğesine verilen her parça ve her susma kaydedilir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');
const PARCA = oku('dron-ucus/bogaz-gezintisi.js').match(/const F = \{ parca: '([^']+)'/)[1];

function kur({ sure = 255, film = null, DT = 0.05, acilis = 0 } = {}) {   // acilis: dosyanın açılması kaç saniye sürer (yavaş ağ, yavaş bilgisayar)
  const sesler = [], baslayan = [], olay = {};
  class Audio {
    constructor() { this.paused = true; this.ended = false; this.volume = 1; this.currentTime = 0; this.duration = NaN; sesler.push(this); }
    set src(v) { this._s = v; this.acik = t + acilis; this.duration = NaN; this.ended = false; this.paused = true; } get src() { return this._s; }
    play() { if (this.paused) { this.paused = false; if (this.currentTime === 0) baslayan.push(this._s.replace(/^muzik\/|\.mp3$/g, '')); } return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const document = { hidden: false, readyState: 'loading', addEventListener: (ad, f) => { olay[ad] = f; }, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null };
  let t = 0;
  const w = { performance: { now: () => 5000 + t * 1000 }, THREE, Math, console, Date, Set, Map, Audio, document, localStorage: { getItem: () => null, setItem() { } } }; w.window = w;
  // yer yer değişen bir şehir: cami, hisar, saray, açık deniz (serbest uçuşta müzik bunlara göre değişir)
  w.ISTANBUL = { KARTLAR: [{ id: 'ortakoy', x: 0, z: 0, r: 30 }, { id: 'rumelihisari', x: 400, z: 0, r: 30 }, { id: 'dolmabahce', x: 800, z: 0, r: 30 }], suMu: () => true };
  vm.runInContext(oku('dron-ucus/istanbul-gezinti.js'), vm.createContext(w));
  const G = w.GEZINTI; let turda = false; G.bogazda = () => turda; if (film) { G.film = film; G.aktif = true; }
  let sessizlik = 0;
  const yuru = (sn, sayma) => { for (let i = 0; i < Math.round(sn / DT); i++) {
    t += DT; if (!document.hidden) G.her(Math.min(DT, 0.05), { x: (t * 3.3) % 1000, y: 8, z: 0 });
    let duyulan = 0;
    for (const a of sesler) if (!a.paused && t >= a.acik) { a.duration = sure; a.currentTime += DT; if (a.currentTime >= a.duration) { a.paused = true; a.ended = true; if (a.onended) a.onended(); } else duyulan += a.volume; }
    if (!sayma && duyulan < 0.02) sessizlik += DT;
  } };
  return { G, sesler, baslayan, yuru, gizle(v) { document.hidden = v; olay.visibilitychange(); }, tur(v) { turda = v; G.aktif = v; }, sessiz: () => sessizlik, calan: () => sesler.filter((a) => !a.paused).map((a) => a.src) };
}
const film = () => { const f = { parca: PARCA, sessiz: false, son: false, her() { }, sesEngel() { }, sonParca: () => f.son }; return f; };

test('açılış sayfasındaki gezinti: baştan sona tek parça, parça kısaysa aynısı ara vermeden sürer', () => {
  const f = film(), m = kur({ film: f }); m.yuru(1, true); m.yuru(340);
  assert.deepEqual([...new Set(m.baslayan)], [PARCA]); assert.equal(m.baslayan.length, 2, 'bir kez kendi başına bağlanır'); assert.ok(m.sessiz() < 0.2, `sessizlik ${m.sessiz()} sn`);
  f.son = true; m.yuru(300, true); assert.equal(m.baslayan.length, 2, 'gezinti bitince yeniden başlamaz');
});

test('yavaş bilgisayarda (saniyede 4 kare) da parça ara vermeden bağlanır', () => {
  const m = kur({ film: film(), DT: 0.25 }); m.yuru(3, true); m.yuru(340); assert.deepEqual([...new Set(m.baslayan)], [PARCA]); assert.ok(m.sessiz() < 0.3, `sessizlik ${m.sessiz()} sn`);
});

test('dosya geç açılsa da (4 sn) bağlanırken ses çukuru olmaz: parça önden hazırlanır, eskisi yenisi başlayana kadar kısılmaz', () => {
  const m = kur({ film: film(), acilis: 4 }); m.yuru(8, true); m.yuru(332); assert.equal(m.baslayan.length, 2); assert.ok(m.sessiz() < 0.2, `sessizlik ${m.sessiz()} sn`);
  const n = kur({ sure: 77, acilis: 4 }); n.tur(true); n.yuru(8, true); n.yuru(400); assert.equal(new Set(n.baslayan).size, 1); assert.ok(n.sessiz() < 0.2, `sessizlik ${n.sessiz()} sn`);
});

test('açılış sayfasındaki gezinti: sesi kapatıp açmak, sekmeden çıkıp dönmek ve yeniden izlemek parçayı değiştirmez', () => {
  const f = film(), m = kur({ film: f }); m.yuru(60);
  const yer = () => Math.max(...m.sesler.map((a) => a.currentTime)), once = yer();
  f.sessiz = true; m.yuru(20, true); assert.equal(m.calan().length, 0, 'sessizken çalmaz'); f.sessiz = false; m.G.filmMuzik.dene(); m.yuru(1, true); assert.ok(Math.abs(yer() - once - 1) < 0.2, 'kaldığı yerden sürer');
  m.gizle(true); m.yuru(200, true); assert.equal(m.calan().length, 0, 'gizli sekmede bekler'); m.gizle(false); m.yuru(1, true); assert.ok(Math.abs(yer() - once - 2) < 0.2, 'dönünce kaldığı yerden sürer');
  assert.equal(m.baslayan.length, 1); m.G.filmMuzik.bastan(); m.yuru(30); assert.deepEqual([...new Set(m.baslayan)], [PARCA]);
});

test('menüdeki Boğaz turu: ilk çalan parça yer değişse de, ses kapanıp açılsa da, sekme gizlense de sürer', () => {
  for (let k = 0; k < 12; k++) {   // ilk parça çekilişle seçilir: birkaç kez dene
    const m = kur({ sure: 125 + k * 7 }); m.tur(true); m.yuru(1, true); m.yuru(200);
    for (let i = 0; i < 3 && m.G.muzikKademe() !== 'kapalı'; i++) m.G.muzikKademeDegis(); m.yuru(15, true); assert.equal(m.calan().length, 0); m.G.muzikKademeDegis(); m.yuru(20);
    m.gizle(true); m.yuru(300, true); assert.equal(m.calan().length, 1, 'arka planda sürer'); m.gizle(false); m.yuru(100);
    assert.equal(new Set(m.baslayan).size, 1, m.baslayan.join(' ')); assert.ok(m.sessiz() < 0.5, `sessizlik ${m.sessiz()} sn`);
  }
});

test('Boğaz turu dışında müzik eskisi gibi yere göre değişir; tur bitince de öyle', () => {
  const m = kur(); m.yuru(1500, true); assert.ok(new Set(m.baslayan).size > 1, 'serbest uçuş');
  const n = kur(); n.tur(true); n.yuru(500, true); assert.equal(new Set(n.baslayan).size, 1); n.tur(false); n.yuru(1500, true); assert.ok(new Set(n.baslayan).size > 1, 'tur bitince');
});
