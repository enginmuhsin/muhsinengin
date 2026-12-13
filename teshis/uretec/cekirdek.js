/* Teşhis · Parametrik soru üreteci · çekirdek
   Her kalıp (şablon) bir kazanım ve kademe için denk form üretir:
   aynı kazanım, aynı çeldirici mantığı, farklı sayılar.
   Kurallar (paket_kalite_kurallari.md):
   - Sayısal şıklar küçükten büyüğe sıralanır.
   - Çeldirici doğru cevaba eşit çıkarsa (telafi eden hata dahil) soru yeniden üretilir.
   - Aynı paketteki sorular aynı sayıları ya da aynı oranı taşımaz (imza denetimi). */
(function (G) {
  'use strict';

  /* ---------- rastgele sayı (tohumlu, tekrarlanabilir) ---------- */
  function hash(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function RNG(seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
    const next = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const R = {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: arr => arr[Math.floor(next() * arr.length)],
      shuffle: arr => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
      sample: (arr, k) => R.shuffle(arr).slice(0, k),
      bool: () => next() < 0.5
    };
    return R;
  }

  /* ---------- kesir ---------- */
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
  class Fr {
    constructor(n, d = 1) {
      if (d === 0) throw new Error('payda 0');
      if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('kesir tam sayı ister: ' + n + '/' + d);
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d); this.n = n / g; this.d = d / g;
    }
    static of(x) { return x instanceof Fr ? x : new Fr(x, 1); }
    add(o) { o = Fr.of(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Fr.of(o); return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Fr.of(o); return new Fr(this.n * o.n, this.d * o.d); }
    div(o) { o = Fr.of(o); if (o.n === 0) throw new Error('sıfıra bölme'); return new Fr(this.n * o.d, this.d * o.n); }
    inv() { return new Fr(this.d, this.n); }
    neg() { return new Fr(-this.n, this.d); }
    eq(o) { o = Fr.of(o); return this.n === o.n && this.d === o.d; }
    get v() { return this.n / this.d; }
    get isInt() { return this.d === 1; }
    key() { return this.n + '/' + this.d; }
    tex() { if (this.d === 1) return String(this.n); return (this.n < 0 ? '-' : '') + '\\dfrac{' + Math.abs(this.n) + '}{' + this.d + '}'; }
  }

  /* ---------- biçim ---------- */
  // Ondalık yazım: Türkçe virgül, LaTeX içinde {,}
  function dec(x, maxDig = 6) {
    let s = (Math.round(x * 1e9) / 1e9).toFixed(maxDig).replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s.replace('.', '{,}');
  }
  const m = s => '\\(' + s + '\\)';           // satır içi formül
  const tl = n => m(n) + ' TL';

  /* ---------- şık kurma ----------
     dogru: {v, tex}  (v sayısal ya da null)
     yanlis: [{v, tex, not}]  not = yanılgı notu (öğretmen rehberine gider)
     ops.yedek: () => {v, tex}  eksik şıkları dolduran yakın değer üreteci
     ops.sirali: sayısal şıklar sıralansın mı (varsayılan: v sayısal ise evet) */
  const L = ['A', 'B', 'C', 'D', 'E'];
  function siklar(R, dogru, yanlis, ops = {}) {
    const keyOf = o => o.key || (typeof o.v === 'number' && o.tex == null ? String(o.v) : o.tex);
    // telafi eden hata: iki yanılgı birlikte uygulanınca doğruya ulaşılıyorsa soru kullanılmaz
    if ((ops.kontrol || []).some(o => o && keyOf(o) === keyOf(dogru))) return null;
    const seen = new Set([keyOf(dogru)]);
    const aday = [];
    // inandırıcı olmayan şıkları ele: aralık dışı, paydası doğrunun paydasından çok büyük kesir
    const dPay = (dogru.key || '')[0] === 'f' ? +dogru.key.split('/')[1] : 1;
    const makul = y => {
      if (typeof y.v === 'number') { if (ops.min != null && y.v < ops.min) return false; if (ops.max != null && y.v > ops.max) return false; }
      if ((y.key || '')[0] === 'f') { const d = +y.key.split('/')[1]; if (d > Math.max(100, 2 * dPay)) return false; }
      return true;
    };
    for (const y of yanlis) {
      if (y == null || y.tex == null) continue;
      if (typeof y.v === 'number' && !isFinite(y.v)) continue;
      if (!makul(y)) continue;
      const k = keyOf(y);
      if (k === keyOf(dogru)) return null;             // yanılgı doğruya götürüyor → yeniden üret
      if (seen.has(k)) continue;
      seen.add(k); aday.push(y);
    }
    const sayisalD = typeof dogru.v === 'number' && isFinite(dogru.v);
    let secilen;
    if (sayisalD && (ops.sirali ?? true) && aday.every(o => typeof o.v === 'number')) {
      // Sıralı şıklarda doğru cevabın yeri rastgele dağılsın: hedef konum seç, altına/üstüne gereken sayıda çeldirici koy.
      const alt = aday.filter(o => o.v < dogru.v), ust = aday.filter(o => o.v > dogru.v);
      const uygun = [0, 1, 2, 3, 4].map(t => ({ t, at: Math.max(0, Math.min(alt.length, 4) - t) + Math.max(0, Math.min(ust.length, 4) - (4 - t)) }));
      const enAz = Math.min(...uygun.map(u => u.at));
      const izin = Math.max(enAz, Math.min(2, aday.length - 2));   // en çok 2 yanılgı çeldiricisi düşer, en az 2'si kalır
      const hedefler = uygun.filter(u => u.at <= izin);
      const t = (hedefler.length ? R.pick(hedefler) : R.pick(uygun)).t;
      const a2 = alt.slice(0, t), u2 = ust.slice(0, 4 - t);
      const yedekKur = (yon, sayi, liste) => {
        let g = 0;
        while (liste.length < sayi && g++ < 120) {
          const yy = (g % 2 && ops.yedek) ? ops.yedek(yon) : yakinSayi(R, dogru, yon);
          if (!yy || !makul(yy)) continue; const k = keyOf(yy);
          if (seen.has(k) || (yon < 0 ? !(yy.v < dogru.v) : !(yy.v > dogru.v))) continue;
          if (ops.negatifYok !== false && dogru.v >= 0 && yy.v < 0) continue;
          seen.add(k); liste.push({ ...yy, not: yy.not || '' });
        }
      };
      yedekKur(-1, t, a2); yedekKur(1, 4 - t, u2);
      secilen = [...a2, ...u2];
    } else {
      secilen = aday.slice(0, 4);
      let guard = 0;
      while (secilen.length < 4 && ops.yedek && guard++ < 60) {
        const y = ops.yedek(0); if (!y) continue; const k = keyOf(y);
        if (seen.has(k)) continue; seen.add(k); secilen.push({ ...y, not: y.not || '' });
      }
    }
    if (secilen.length < 4) return null;
    let all = [{ ...dogru, dogru: true }, ...secilen];
    const sayisal = all.every(o => typeof o.v === 'number' && isFinite(o.v));
    if ((ops.sirali ?? sayisal) && sayisal) all.sort((a, b) => a.v - b.v);
    else all = R.shuffle(all);
    const opts = all.map(o => o.tex), dist = {};
    let ans = null;
    all.forEach((o, i) => { if (o.dogru) ans = L[i]; else if (o.not) dist[L[i]] = o.not; });
    return { opts, ans, dist };
  }

  // Doğru cevabın altında (yon<0) ya da üstünde (yon>0) inandırıcı bir yakın değer
  function yakinSayi(R, dogru, yon) {
    const k = R.int(1, 4), key = dogru.key || '';
    if (key[0] === 'f') {
      const [n, d] = key.slice(1).split('/').map(Number); const c = new Fr(n, d);
      const dd = R.pick([d, d, 2 * d]);
      const x = c.add(new Fr(yon * k, dd)); return x.v > 0 || c.v <= 0 ? sf(x, '') : null;
    }
    if (key[0] === 'd') {
      const c = dogru.v, mag = c === 0 ? 0.1 : 10 ** (Math.floor(Math.log10(Math.abs(c))) - 1);
      return sd(Math.round((c + yon * k * mag * R.pick([1, 2, 5])) * 1e6) / 1e6, '');
    }
    const c = dogru.v; if (!Number.isInteger(c)) return null;
    const step = Math.abs(c) < 15 ? 1 : Math.max(1, Math.round(Math.abs(c) * R.pick([0.05, 0.1, 0.15])));
    return sv(c + yon * k * step, '');
  }

  /* ---------- kalıp kaydı ---------- */
  const KALIPLAR = {};   // kazanım → {1: [fn], 2: [fn], 3: [fn]}
  function kaydet(k, d, fn) { ((KALIPLAR[k] = KALIPLAR[k] || {})[d] = KALIPLAR[k][d] || []).push(fn); }

  // İmza: aynı sayılar ya da aynı oran (ölçeklenmiş biçim) yasak
  function imzaAnahtar(sig) { return (sig || []).join('|'); }
  function oranAnahtar(sig) {
    const nums = (sig || []).filter(x => typeof x === 'number' && x !== 0);
    if (nums.length < 2) return null;
    const g = nums.reduce((a, b) => gcd(a, Math.round(b * 1000)), Math.round(nums[0] * 1000));
    return nums.map(x => Math.round(x * 1000) / g).join(':');
  }

  /* uret(kazanım, kademe, tohum, yasak)  → soru nesnesi
     yasak: Set — daha önce kullanılmış imza/oran anahtarları (paket içinde paylaşılır) */
  function uret(k, d, tohum, yasak, kalip) {
    const list = (KALIPLAR[k] || {})[d] || (KALIPLAR[k] || {})[2] || (KALIPLAR[k] || {})[1];
    if (!list || !list.length) return null;
    const R = RNG(tohum + '#' + k + '#' + d);
    const bas = kalip != null ? kalip % list.length : R.int(0, list.length - 1);   // denk formda kalıp sabit, diğerlerinde dönüşümlü
    const sabit = kalip != null;
    for (let deneme = 0; deneme < 200; deneme++) {
      const fn = list[sabit ? bas : (bas + deneme) % list.length];
      let q;
      try { q = fn(R); } catch (e) { continue; }
      if (!q || !q.opts || q.opts.length !== 5 || !q.ans) continue;
      // ders notundaki sabit örneklerin sayıları ölçümde kullanılmaz
      const kac = (G.DersNotu && G.DersNotu[k] && G.DersNotu[k].kacin) || [];
      if (q.sig && kac.some(arr => arr.every((v, i) => v == null || q.sig[i] === v))) continue;
      const ok_ = oranAnahtar(q.sig);   // imza ve oran kazanım içinde karşılaştırılır; devirli sayı gibi izler paket genelinde
      const a1 = 's:' + k + ':' + imzaAnahtar(q.sig), a2 = ok_ ? 'o:' + k + ':' + ok_ : null;
      const izler = (q.iz || []).map(x => 'i:' + x);   // soruda görünen ayırt edici sayılar (ör. devirli ondalık)
      if (yasak && (yasak.has(a1) || (a2 && yasak.has(a2)) || izler.some(x => yasak.has(x)))) continue;
      if (yasak) { yasak.add(a1); if (a2) yasak.add(a2); izler.forEach(x => yasak.add(x)); }
      const { iz, ...temiz } = q; return { k: [k], d, kalip: sabit ? bas : null, ...temiz };
    }
    return null;
  }

  // Hazır şık nesneleri
  const sv = (x, not) => ({ v: x, tex: m(String(x).replace('.', '{,}')), key: 'n' + x, not });            // tam sayı
  const sf = (fr, not) => { fr = Fr.of(fr); return { v: fr.v, tex: m(fr.tex()), key: 'f' + fr.key(), not }; }; // kesir
  const sd = (x, not) => ({ v: x, tex: m(dec(x)), key: 'd' + Math.round(x * 1e9), not });                // ondalık
  const st = (tex, not) => ({ v: null, tex, key: 't' + tex, not });                                    // metin

  /* ---------- Türkçe ekler (sayıların okunuşuna göre) ---------- */
  const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  function sonKelime(n) {
    n = Math.abs(Math.round(n));
    if (n === 0) return 'sıfır';
    if (n % 10) return BIR[n % 10];
    if (n % 100) return ON[(n % 100) / 10];
    if (n % 1000) return 'yüz';
    if (n % 1e6) return 'bin';
    return 'milyon';
  }
  const SESLI = 'aıeiouöü';
  const sonSesli = w => { for (let i = w.length - 1; i >= 0; i--) if (SESLI.includes(w[i])) return w[i]; return 'e'; };
  const dortlu = (w, x) => ({ a: x[0], 'ı': x[0], e: x[1], i: x[1], o: x[2], u: x[2], 'ö': x[3], 'ü': x[3] })[sonSesli(w)];
  const sert = w => 'pçtkfhsş'.includes(w[w.length - 1]);
  const sesliBiter = w => SESLI.includes(w[w.length - 1]);
  const ek = {
    // 423'tür, 30'dur
    dir: n => { const w = typeof n === 'number' ? sonKelime(n) : String(n).toLowerCase(); return n + "'" + (sert(w) ? 't' : 'd') + dortlu(w, ['ır', 'ir', 'ur', 'ür']); },
    // 36'nın, Emre'nin, Elif'in (ilgi hâli)
    nin: n => { const w = typeof n === 'number' ? sonKelime(n) : String(n).toLocaleLowerCase('tr'); return n + "'" + (sesliBiter(w) ? 'n' : '') + dortlu(w, ['ın', 'in', 'un', 'ün']); },
    // 3'te, 6'da, 10'da (bulunma hâli)
    de: n => { const w = typeof n === 'number' ? sonKelime(n) : String(n).toLocaleLowerCase('tr'); return n + "'" + (sert(w) ? 't' : 'd') + ('aıou'.includes(sonSesli(w)) ? 'a' : 'e'); },
    // kesrin payına göre: 1/4'ünü değil "dörtte biri" → 'ini; 2/5 → 'sini (iyelik + belirtme)
    payIni: pay => { const w = sonKelime(pay); return (sesliBiter(w) ? 's' : '') + dortlu(w, ['ını', 'ini', 'unu', 'ünü']); }
  };

  G.Uretec = { ek, sonKelime, RNG, hash, Fr, gcd, lcm, dec, m, tl, siklar, kaydet, uret, KALIPLAR, L, sv, sf, sd, st };
})(typeof window !== 'undefined' ? window : globalThis);
