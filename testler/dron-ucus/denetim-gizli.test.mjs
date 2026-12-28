// Denetim filosu Boğaz gezintilerinde görünmez (28 Ara 2026: "Boğaz gezintisi esnasında denetim araçları görünmesin. Ne hava, ne
// kara, ne deniz"). Yalnız site sahibinde, serbest uçuşta ve öbür gezintilerde görünür. Çalıştırma: node --test testler/dron-ucus/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const kok = new URL('../../', import.meta.url), oku = (y) => readFileSync(new URL(y, kok), 'utf8');
const THREE = createRequire(import.meta.url)('../../ortak/kutuphane/three-r128.min.js');

function kur(yonetici) {
  const w = { IHA: { aktif: false, yonetici: () => yonetici }, GEZINTI: { aktif: false, film: null, rota: null } };
  w.GEZINTI.bogazda = vm.runInNewContext('(G, yolAl) => { const yol = 0; ' + 'return ' + oku('dron-ucus/istanbul-gezinti.js').match(/G\.bogazda = (\(\) => [^;]+);/)[1].replaceAll('yol', 'yolAl()') + '; }')(w.GEZINTI, () => w.GEZINTI.rota && { rota: w.GEZINTI.rota });
  const ortam = vm.createContext(Object.assign(w, { window: w, THREE, Math, console, document: {} }));
  vm.runInContext(oku('dron-ucus/istanbul-denetim.js'), ortam);
  return w;
}

test('site sahibinde filo serbest uçuşta görünür, iki Boğaz gezintisinde gizlenir, bitince geri gelir', () => {
  const w = kur(true), g = w.GEZINTI, D = w.IST_DENETIM;
  assert.equal(D.gosterilir(), true, 'serbest uçuş');
  g.aktif = true; g.rota = 'bogaz'; assert.equal(D.gosterilir(), false, 'menüdeki Boğaz turu');
  g.aktif = false; assert.equal(D.gosterilir(), true, 'tur bitti');
  g.aktif = true; g.rota = 'kisa'; assert.equal(D.gosterilir(), true, 'kısa gezinti');
  g.rota = null; g.film = {}; assert.equal(D.gosterilir(), false, 'açılış sayfasındaki gezinti');
});

test('öğrencide filo hiçbir zaman görünmez', () => { const w = kur(false); assert.equal(w.IST_DENETIM.gosterilir(), false); w.GEZINTI.aktif = true; w.GEZINTI.rota = 'kisa'; assert.equal(w.IST_DENETIM.gosterilir(), false); });

test('açılış sayfasındaki gezintide filo kurulmaz', () => { const w = kur(true); w.GEZINTI.film = {}; w.ISTANBUL = { get ctx() { throw new Error('kurulmaya çalıştı'); } }; for (let i = 0; i < 100; i++) w.IST_DENETIM.adim(0.1, { x: 0, y: 0, z: 0 }); assert.equal(w.IST_DENETIM.FILO.length, 0); });
