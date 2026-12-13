/* TM01 Temel Kavramlar · parametrik kalıplar */
(function (G) {
  'use strict';
  const { Fr, m, siklar, kaydet, sv, st, gcd, ek } = G.Uretec;
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const isSq = n => Number.isInteger(Math.sqrt(n));
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const yakin = (R, c, span = 6) => () => { const x = c + R.int(-span, span); return x > 0 && x !== c ? sv(x, '') : null; };

  /* ---------- TM01.1 Sayı kümeleri ---------- */
  // Temel: hangisi irrasyoneldir? (sayısal olmayan şıklar, karışık sıra)
  kaydet('TM01.1', 1, R => {
    let n; do { n = R.int(2, 60); } while (isSq(n));
    const k = R.int(2, 12), p = R.pick([1, 4, 9, 16, 25, 36, 49, 64, 81]), d = R.int(1, 8);
    const a = R.pick([2, 3, 5, 6, 7]), b = R.int(2, 5);
    const pp = Math.sqrt(p);
    const dogru = st(m('\\sqrt{' + n + '}'));
    const y = [
      st(m('\\sqrt{' + k * k + '}'), `Kök gördüğü için irrasyonel sandı; \\(\\sqrt{${k * k}}=${k}\\)`),
      st(m('\\sqrt{0{,}' + String(p).padStart(2, '0') + '}'), `\\(\\sqrt{0{,}${String(p).padStart(2, '0')}}=0{,}${pp}\\) olduğunu görmedi`),
      st(m('0{,}\\overline{' + d + '}'), 'Devirli ondalık sayıyı irrasyonel sandı'),
      st(m('\\dfrac{\\sqrt{' + a * b * b + '}}{\\sqrt{' + a + '}}'), `Kök içeren her ifadeyi irrasyonel sandı; sonuç ${b}`)
    ];
    const s = siklar(R, dogru, y); if (!s) return null;
    return { stem: 'Aşağıdakilerden hangisi bir irrasyonel sayıdır?', ...s, sig: [n, k, p, d, a, b],
      sol: `\\(\\sqrt{${k * k}}=${k}\\), \\(\\sqrt{0{,}${String(p).padStart(2, '0')}}=0{,}${pp}\\), \\(0{,}\\overline{${d}}=\\dfrac{${d}}{9}\\), \\(\\dfrac{\\sqrt{${a * b * b}}}{\\sqrt{${a}}}=\\sqrt{${b * b}}=${b}\\) rasyoneldir. \\(${n}\\) tam kare olmadığından \\(\\sqrt{${n}}\\) irrasyoneldir.` };
  });
  // Orta: verilen sayılardan kaç tanesi rasyoneldir?
  kaydet('TM01.1', 2, R => {
    const havuz = [];
    const nDev = R.int(1, 2), nKok = R.int(1, 2), nIrr = R.int(1, 2), nPi = R.int(0, 1), nNeg = R.int(1, 2);
    const ekle = o => { if (!havuz.some(h => h.t === o.t)) havuz.push(o); };   // aynı sayı iki kez yazılmasın
    for (let i = 0; i < nDev; i++) { const d = R.int(1, 8); ekle({ t: `0{,}\\overline{${d}}`, r: true, dev: 1 }); }
    for (let i = 0; i < nKok; i++) { const k = R.int(2, 11); ekle({ t: `\\sqrt{${k * k}}`, r: true, kok: 1 }); }
    for (let i = 0; i < nIrr; i++) { let n; do { n = R.int(2, 40); } while (isSq(n)); ekle({ t: `\\sqrt{${n}}`, r: false }); }
    for (let i = 0; i < nPi; i++) havuz.push({ t: '\\pi', r: false, pi: 1 });
    for (let i = 0; i < nNeg; i++) { const a = R.int(2, 9), b = R.int(2, 9); if (a === b) continue; ekle({ t: `-\\dfrac{${a}}{${b}}`, r: true }); }
    if (havuz.length < 5) return null;
    const L = R.shuffle(havuz);
    const c = L.filter(x => x.r).length;
    const dev = L.filter(x => x.dev).length, kok = L.filter(x => x.kok).length, pi = L.filter(x => x.pi).length;
    const y = [
      sv(c - dev, 'Devirli ondalık sayıları irrasyonel saydı'),
      sv(c - kok, 'Kök içeren sayıları irrasyonel saydı; tam karelerin kökünü hesaplamadı'),
      pi ? sv(c + pi, 'π sayısını rasyonel sandı (22/7 ile karıştırdı)') : null,
      sv(c - L.filter(x => x.t.startsWith('-')).length, 'Negatif kesirleri rasyonel saymadı'),
      sv(L.length - c, 'Rasyonel yerine irrasyonelleri saydı')
    ].filter(Boolean);
    const kontrol = pi ? [sv(c - dev + pi), sv(c - kok + pi)] : [];
    const s = siklar(R, sv(c), y, { kontrol, min: 0, max: L.length, yedek: () => { const x = R.int(0, L.length); return x !== c ? sv(x, '') : null; } });
    if (!s) return null;
    return { stem: `${L.map(x => m(x.t)).join(',&nbsp;&nbsp; ')}<br>Yukarıdaki sayılardan kaç tanesi rasyonel sayıdır?`, ...s, sig: L.map(x => x.t),
      sol: `Rasyonel olanlar: ${L.filter(x => x.r).map(x => m(x.t)).join(', ')} (devirli ondalıklar ve tam karelerin kökleri de rasyoneldir). Toplam ${c}.` };
  });

  /* ---------- TM01.2 Tek-çift, işaret ---------- */
  kaydet('TM01.2', 1, R => {
    // a tek, b çift: kesinlikle tek olan
    const ex = [
      ['a+b', 1], ['a\\cdot b', 0], ['a^2+b', 1], ['3a+b', 1], ['a+3', 0], ['2a+b', 0], ['a^2\\cdot b', 0], ['a+b+1', 0], ['5a+2b', 1], ['b^2+a+1', 0], ['a\\cdot b+a', 1], ['a^3+b^2', 1], ['(a+1)\\cdot b', 0], ['a-b-1', 0]
    ];
    const tekler = ex.filter(e => e[1] === 1), ciftler = ex.filter(e => e[1] === 0);
    const d = R.pick(tekler), y = R.sample(ciftler, 4);
    const notlar = { 'a\\cdot b': 'Tek·çift çarpımını tek sandı', '2a+b': '2a teriminin çift olduğunu görmedi', 'a+3': 'Tek+tek toplamını tek sandı', 'a^2\\cdot b': 'Tek·çift çarpımını tek sandı', 'a+b+1': '+1 eklemenin tek/çifti değiştirdiğini unuttu', 'b^2+a+1': '+1 eklemenin tek/çifti değiştirdiğini unuttu', '(a+1)\\cdot b': 'Çift bir sayıyla çarpımın her zaman çift olduğunu unuttu', 'a-b-1': 'Çıkarmada tek/çift kuralını uygulamadı' };
    const s = siklar(R, st(m(d[0])), y.map(e => st(m(e[0]), notlar[e[0]] || 'Tek-çift kuralını yanlış uyguladı')));
    if (!s) return null;
    return { stem: `${m('a')} tek, ${m('b')} çift tam sayıdır. Buna göre aşağıdakilerden hangisi kesinlikle tek sayıdır?`, ...s, sig: [d[0], ...y.map(e => e[0])],
      sol: `Bir örnekle dene: \\(a=1,\\ b=0\\). Yalnız \\(${d[0]}\\) tek çıkar; diğerleri çifttir. Kural: tek+çift=tek, tek·çift=çift, tek+tek=çift.` };
  });
  kaydet('TM01.2', 2, R => {
    // a < 0 < b : kesinlikle negatif olan
    const A = [-0.5, -1, -2, -3, -7], B = [0.5, 1, 2, 4, 9];
    const ex = [
      ['a\\cdot b'], ['a^3\\cdot b^2'], ['a-b'], ['a\\cdot b^3'], ['\\dfrac{a}{b^2}'], ['a^2\\cdot b'], ['b-a'], ['-a\\cdot b'], ['a^2-a'], ['b^2\\cdot a^2'], ['a+b'], ['b-a^2'], ['a^2\\cdot b^3']
    ];
    const f = { 'a\\cdot b': (a, b) => a * b, 'a^3\\cdot b^2': (a, b) => a ** 3 * b * b, 'a-b': (a, b) => a - b, 'a\\cdot b^3': (a, b) => a * b ** 3, '\\dfrac{a}{b^2}': (a, b) => a / (b * b), 'a^2\\cdot b': (a, b) => a * a * b, 'b-a': (a, b) => b - a, '-a\\cdot b': (a, b) => -a * b, 'a^2-a': (a, b) => a * a - a, 'b^2\\cdot a^2': (a, b) => a * a * b * b, 'a+b': (a, b) => a + b, 'b-a^2': (a, b) => b - a * a, 'a^2\\cdot b^3': (a, b) => a * a * b ** 3 };
    const tur = e => { let neg = true, pos = true; for (const a of A) for (const b of B) { const v = f[e](a, b); if (v >= 0) neg = false; if (v <= 0) pos = false; } return neg ? 'neg' : pos ? 'pos' : 'belirsiz'; };
    const negs = ex.filter(e => tur(e[0]) === 'neg'), diger = ex.filter(e => tur(e[0]) !== 'neg');
    const d = R.pick(negs), y = R.sample(diger, 4);
    const NOT = { 'b-a': '−a\'nın pozitif olduğunu görmedi', '-a\\cdot b': 'Öndeki eksiyi işaret kuralına katmadı (a·b negatif, −a·b pozitif)', 'a^2\\cdot b': 'Çift kuvvetin pozitif olduğunu unuttu', 'a^2-a': 'a negatifken −a\'nın pozitif olduğunu görmedi', 'b^2\\cdot a^2': 'Çift kuvvetin pozitif olduğunu unuttu', 'a^2\\cdot b^3': 'Çift kuvvetin pozitif olduğunu unuttu' };
    const not = e => tur(e) === 'pos' ? (NOT[e] || 'İşaret kuralını yanlış uyguladı') : 'Sonucun işareti sayılara göre değişiyor; "kesinlikle" koşulunu denemedi';
    const s = siklar(R, st(m(d[0])), y.map(e => st(m(e[0]), not(e[0]))));
    if (!s) return null;
    return { stem: `${m('a\\lt 0\\lt b')} olduğuna göre aşağıdakilerden hangisi kesinlikle negatiftir?`, ...s, sig: [d[0], ...y.map(e => e[0])],
      sol: `\\(a\\) negatif, \\(b\\) pozitif. Çift kuvvetler pozitiftir, tek kuvvet işareti korur. \\(${d[0]}\\) her durumda negatiftir; diğerleri ya her zaman pozitif ya da sayılara göre değişir (örnek: \\(a=-1,\\ b=2\\) ve \\(a=-3,\\ b=1\\) ile dene).` };
  });

  /* ---------- TM01.3 Asal sayı ---------- */
  kaydet('TM01.3', 1, R => {
    // a ile b arasında (uçlar hariç) kaç asal sayı var? Uçlardan en az biri asal.
    let a, b, t = 0;
    do { a = R.int(10, 40); b = a + R.int(18, 30); t++; } while (!(isPrime(a) || isPrime(b)) && t < 50);
    if (!(isPrime(a) || isPrime(b))) return null;
    const ic = []; for (let x = a + 1; x < b; x++) ic.push(x);
    const c = ic.filter(isPrime).length;
    const y = [
      sv(c + (isPrime(a) ? 1 : 0) + (isPrime(b) ? 1 : 0), '"Arasında" ifadesinde uçları da saydı'),
      sv(ic.filter(x => x % 2 === 1).length, 'Tek sayıların hepsini asal saydı'),
      sv(ic.filter(x => [1, 3, 7, 9].includes(x % 10)).length, 'Son rakamı 1, 3, 7, 9 olan her sayıyı asal saydı'),
      sv(ic.filter(x => x % 2 && x % 3 && x % 5).length, '2, 3 ve 5 ile bölünmeyenleri asal saydı; 7 ile bölünenleri (49, 77, 91 gibi) kontrol etmedi')
    ];
    const s = siklar(R, sv(c), y, { yedek: yakin(R, c, 3) }); if (!s) return null;
    return { stem: `${a} ile ${b} arasında (${a} ve ${b} hariç) kaç tane asal sayı vardır?`, ...s, sig: [a, b],
      sol: `Asal sayılar: ${ic.filter(isPrime).join(', ')}. Toplam ${c}. Her adayı karekökünden küçük asallarla (2, 3, 5, 7) böl.` };
  });
  kaydet('TM01.3', 2, R => {
    // n'nin farklı asal çarpanlarının toplamı
    const ps = R.sample([2, 3, 5, 7, 11, 13], R.int(2, 3)).sort((x, y) => x - y);
    const es = ps.map(() => R.int(1, 3));
    if (es.every(e => e === 1)) es[0] = 2;
    const n = ps.reduce((a, p, i) => a * p ** es[i], 1);
    if (n > 2000) return null;
    const c = ps.reduce((a, b) => a + b, 0);
    const y = [
      sv(ps.reduce((a, p, i) => a + p * es[i], 0), 'Asal çarpanları tekrarıyla birlikte topladı'),
      sv(c + 1, '1\'i de asal çarpan saydı'),
      sv(ps.reduce((a, p, i) => a + p ** es[i], 0), 'Asal çarpanların kuvvetlerini topladı'),
      sv(ps.length, 'Toplam yerine farklı asal çarpan sayısını verdi'),
      sv(es.reduce((a, b) => a + b, 0), 'Toplam yerine üslerin toplamını verdi')
    ];
    const s = siklar(R, sv(c), y, { yedek: yakin(R, c, 4) }); if (!s) return null;
    return { stem: `${m(String(n))} sayısının birbirinden farklı asal çarpanlarının toplamı kaçtır?`, ...s, sig: [n],
      sol: `\\(${n}=${ps.map((p, i) => es[i] > 1 ? p + '^{' + es[i] + '}' : p).join('\\cdot ')}\\). Farklı asal çarpanlar ${ps.join(', ')}; toplamı ${c}.` };
  });

  /* ---------- TM01.4 Ardışık sayılar ---------- */
  kaydet('TM01.4', 1, R => {
    // a'dan b'ye ardışık çift sayıların toplamı
    const a = 2 * R.int(3, 15), n = R.int(8, 20), b = a + 2 * (n - 1);
    const c = n * (a + b) / 2;
    const n1 = b - a + 1, n2 = (b - a) / 2;
    const y = [
      sv(n1 * (a + b) / 2, 'Terim sayısını (son − ilk) + 1 aldı; ardışık çiftlerde 2\'ye bölmeyi unuttu'),
      sv(n2 * (a + b) / 2, 'Terim sayısında +1\'i unuttu'),
      sv(n * (a + b), 'Toplam formülünde 2\'ye bölmeyi unuttu'),
      sv((n + 1) * (a + b + 2) / 2, 'Son terimi bir adım fazla aldı (terim sayısında kaydı)')
    ].filter(o => Number.isInteger(o.v));
    const s = siklar(R, sv(c), y, { yedek: () => sv(c + 2 * R.int(-6, 6), '') }); if (!s) return null;
    return { stem: `${m(a + '+' + (a + 2) + '+' + (a + 4) + '+\\dots+' + b)} toplamı kaçtır?`, ...s, sig: [a, b],
      sol: `Terim sayısı \\(\\dfrac{${b}-${a}}{2}+1=${n}\\). Toplam \\(\\dfrac{(${a}+${b})\\cdot ${n}}{2}=${c}\\).` };
  });
  kaydet('TM01.4', 2, R => {
    // ardışık k tek sayının toplamı S; en büyüğü?
    const k = R.pick([5, 7, 9]), x = 2 * R.int(3, 25) + 1;
    const S = k * x + k * (k - 1), big = x + 2 * (k - 1);
    const y = [
      sv(S / k, 'Ortanca terimi (S/k) en büyük sandı'),
      sv(x, 'En küçük terimi verdi'),
      sv(S / k + (k - 1) / 2, 'Ardışık tek sayıları ardışık tam sayı gibi aldı'),
      sv(x + 2 * k, 'Son terimde x + 2(k − 1) yerine x + 2k aldı')
    ];
    const s = siklar(R, sv(big), y, { yedek: () => sv(big + 2 * R.int(-4, 4), '') }); if (!s) return null;
    return { stem: `Ardışık ${k} tek sayının toplamı ${ek.dir(S)}. Buna göre bu sayıların en büyüğü kaçtır?`, ...s, sig: [k, S],
      sol: `Ortanca terim \\(${S}:${k}=${S / k}\\). En büyük terim ortancadan \\(${(k - 1) / 2}\\) adım (her adım 2) sonra: \\(${S / k}+${k - 1}=${big}\\).` };
  });

  /* ---------- TM01.5 Faktöriyel ---------- */
  kaydet('TM01.5', 1, R => {
    const fark = R.int(1, 3), b = R.int(3, 9), a = b + fark, c = R.int(2, 5);
    if (a > 11) return null;
    const P = fact(a) / fact(b), cf = fact(c), dogru = P + cf;
    const y = [
      sv(P, '0! = 0 sandı'),
      sv(fact(fark) + cf, 'a!/b! bölümünü (a − b)! sandı'),
      sv(P + c, 'c! yerine c aldı'),
      sv(a + cf, 'a!/b! bölümünde yalnız en büyük çarpanı aldı'),
      sv(P * cf, '0! · c! çarpımını toplamla karıştırdı')
    ];
    const s = siklar(R, sv(dogru), y, { yedek: yakin(R, dogru, 8) }); if (!s) return null;
    return { stem: `${m('\\dfrac{' + a + '!}{' + b + '!}+0!\\cdot ' + c + '!')} işleminin sonucu kaçtır?`, ...s, sig: [a, b, c],
      sol: `\\(\\dfrac{${a}!}{${b}!}=${Array.from({ length: fark }, (_, i) => a - i).join('\\cdot ')}=${P}\\), \\(0!=1\\), \\(${c}!=${cf}\\). Sonuç \\(${P}+${cf}=${dogru}\\).` };
  });
  kaydet('TM01.5', 2, R => {
    // (n+1)! = M · (n−1)!  → n(n+1) = M
    const n = R.int(4, 15), M = n * (n + 1);
    const y = [
      sv(n + 1, 'n(n + 1) çarpımında büyük çarpanı n sandı'),
      sv(n - 1, '(n − 1)! ile n\'yi karıştırdı'),
      sv(M / 2, 'Faktöriyeli sadeleştirmek yerine 2\'ye böldü'),
      sv(Math.round(Math.sqrt(M)) === n ? null : Math.round(Math.sqrt(M)), '')
    ].filter(o => o.v != null);
    const s = siklar(R, sv(n), y, { yedek: yakin(R, n, 4) }); if (!s) return null;
    return { stem: `${m('(n+1)!=' + M + '\\cdot (n-1)!')} olduğuna göre ${m('n')} kaçtır?`, ...s, sig: [M],
      sol: `\\((n+1)!=(n+1)\\cdot n\\cdot (n-1)!\\). Sadeleşince \\(n(n+1)=${M}=${n}\\cdot ${n + 1}\\), \\(n=${n}\\).` };
  });

  kaydet('TM01.5', 2, R => {
    // ((n+1)! + n!) / (n−1)! = M  → n(n+1) + n = n(n+2)
    const n = R.int(3, 14), M = n * (n + 2);
    const y = [
      sv(n + 2, 'n(n + 2) çarpımında büyük çarpanı n sandı'),
      sv(n - 1, '(n − 1)! ile n\'yi karıştırdı'),
    ];
    const s = siklar(R, sv(n), y, { yedek: yakin(R, n, 4) }); if (!s) return null;
    return { stem: `${m('\\dfrac{(n+1)!+n!}{(n-1)!}=' + M)} olduğuna göre ${m('n')} kaçtır?`, ...s, sig: [M, 2],
      sol: `\\((n+1)!+n!=n!\\,(n+1+1)=n!\\,(n+2)\\) ve \\(\\dfrac{n!}{(n-1)!}=n\\). Böylece \\(n(n+2)=${M}=${n}\\cdot ${n + 2}\\), \\(n=${n}\\).` };
  });

  /* ---------- TM01.6 Koşula göre en büyük / en küçük ---------- */
  kaydet('TM01.6', 1, R => {
    // x, y tam sayı; -p < x ≤ q, -r ≤ y < s ; x^2 - k·y en büyük
    const p = R.int(3, 7), q = R.int(1, p - 2 >= 1 ? p - 2 : 1), r = R.int(1, 4), s = R.int(3, 7), k = R.int(2, 4);
    const xs = []; for (let x = -p + 1; x <= q; x++) xs.push(x);
    const ys = []; for (let y = -r; y < s; y++) ys.push(y);
    let best = -1e9; for (const x of xs) for (const y of ys) best = Math.max(best, x * x - k * y);
    const yMin = -r, yMax = s - 1, x2max = Math.max(...xs.map(x => x * x));
    const y_ = [
      sv(q * q - k * yMin, 'x için en büyük değeri (sağ uç) aldı; negatif tarafta karenin daha büyük olduğunu görmedi'),
      sv(p * p - k * yMin, 'x için açık ucu (−' + p + ') dahil etti'),
      sv(x2max - k * yMax, 'y için en büyük değeri aldı; −' + k + 'y teriminin işaretini dikkate almadı'),
      sv(x2max + k * yMin, 'y = −' + r + ' için −' + k + 'y = ' + (k * r) + ' yerine −' + (k * r) + ' aldı'),
      sv(x2max - k * (yMin - 1) , 'y için kapalı ucu bir eksik aldı')
    ];
    const kontrol = [sv(q * q - k * (yMin - 1))];
    const S = siklar(R, sv(best), y_, { kontrol, yedek: yakin(R, best, 5) }); if (!S) return null;
    return { stem: `${m('x')} ve ${m('y')} tam sayılar olmak üzere ${m('-' + p + '\\lt x\\le ' + q)} ve ${m('-' + r + '\\le y\\lt ' + s)} olduğuna göre ${m('x^2-' + k + 'y')} ifadesinin alabileceği en büyük değer kaçtır?`, ...S, sig: [p, q, r, s, k],
      sol: `\\(x^2\\) en büyük: \\(x=${xs[0]}\\) için \\(${x2max}\\) (negatif uçta kare daha büyük). \\(-${k}y\\) en büyük: \\(y\\) en küçük, \\(y=${yMin}\\). Sonuç \\(${x2max}-${k}\\cdot(${yMin})=${best}\\).` };
  });
  kaydet('TM01.6', 2, R => {
    // a·b = P, b·c = Q (pozitif tam sayı) ; a+b+c en küçük
    for (let t = 0; t < 40; t++) {
      const g = R.pick([6, 8, 10, 12, 15, 18, 20, 24]), u = R.int(1, 5), v = R.int(1, 5);
      const P = g * u, Q = g * v; if (P === Q) continue;
      const G_ = gcd(P, Q);
      const divs = []; for (let b = 1; b <= G_; b++) if (G_ % b === 0) divs.push(b);
      const sums = divs.map(b => ({ b, s: P / b + b + Q / b }));
      const min = Math.min(...sums.map(x => x.s)), bOpt = sums.find(x => x.s === min).b;
      const sG = P / G_ + G_ + Q / G_;
      if (bOpt === G_ || bOpt === 1) continue;           // EBOB'u almak doğruya götürmesin
      const y = [
        sv(sG, 'b\'yi en büyük ortak bölen (' + G_ + ') alıp diğer bölenleri denemedi'),
        sv(P + 1 + Q, 'b = 1 aldı; en büyük toplamı buldu'),
        sv(min - bOpt, 'Toplamda b\'yi unuttu (yalnız a + c)'),
        sv(Math.max(...sums.map(x => x.s)), 'En küçük yerine en büyük toplamı buldu')
      ];
      const S = siklar(R, sv(min), y, { yedek: yakin(R, min, 5) }); if (!S) continue;
      return { stem: `${m('a')}, ${m('b')} ve ${m('c')} pozitif tam sayılar olmak üzere ${m('a\\cdot b=' + P)} ve ${m('b\\cdot c=' + Q)} olduğuna göre ${m('a+b+c')} toplamının alabileceği en küçük değer kaçtır?`, ...S, sig: [P, Q],
        sol: `\\(b\\), ${P} ve ${ek.nin(Q)} ortak bölenidir: ${divs.join(', ')}. Tablo: ${sums.map(x => `b=${x.b}\\(\\to\\)${x.s}`).join('; ')}. En küçük ${min} (${sums.filter(x => x.s === min).map(x => '\\(b=' + x.b + '\\)').join(' ya da ')}).` };
    }
    return null;
  });
})(typeof window !== 'undefined' ? window : globalThis);
