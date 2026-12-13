/* TM05 Rasyonel ve Ondalık Sayılar · parametrik kalıplar */
(function (G) {
  'use strict';
  const { Fr, m, dec, siklar, kaydet, sv, sf, sd, st, gcd, ek } = G.Uretec;
  const F = (n, d = 1) => new Fr(n, d);
  const fx = fr => fr.tex();
  // yakın değer: doğru cevabın paydasını koru (ya da iki katını al), payı biraz kaydır
  const yakinF = (R, c) => yon => { const d = R.pick([c.d, c.d, c.d * 2]); const k = R.int(1, 3) * (yon ? Math.sign(yon) : R.pick([-1, 1])); const n = (d === c.d ? c.n : 2 * c.n) + k; const f = F(n, d); return f.eq(c) || f.v <= 0 ? null : sf(f, ''); };

  /* ---------- TM05.1 Rasyonel sayılarla dört işlem ---------- */
  kaydet('TM05.1', 1, R => {
    // a/b + c/d : e/f  (işlem önceliği)
    const a = R.int(1, 5), b = R.int(2, 6), c = R.int(1, 5), d = R.int(2, 7), e = R.int(2, 5), f = R.int(2, 7);
    if (gcd(a, b) > 1 || gcd(c, d) > 1 || gcd(e, f) > 1 || c === e) return null;
    const A = F(a, b), C = F(c, d), E = F(e, f);
    const dogru = A.add(C.div(E));
    const y = [
      sf(A.add(C).div(E), 'İşlem önceliğini atladı; soldan sağa önce topladı'),
      sf(A.add(C.mul(E)), 'Bölmede ikinci kesri ters çevirmeyi unuttu'),
      sf(A.add(C.inv().mul(E)), 'Bölmede yanlış kesri ters çevirdi'),
      sf(F(a + c * f, b + d * e), 'Kesirleri toplarken payları ve paydaları ayrı ayrı topladı')
    ];
    if (Math.max(dogru.d, ...y.map(o => o.key.length)) > 0 && dogru.d > 200) return null;
    const s = siklar(R, sf(dogru), y, { yedek: yakinF(R, dogru) }); if (!s) return null;
    return { stem: `${m(fx(A) + '+' + fx(C) + ':' + fx(E))} işleminin sonucu kaçtır?`, ...s, sig: [a, b, c, d, e, f],
      sol: `Önce bölme: \\(${fx(C)}:${fx(E)}=${fx(C)}\\cdot ${fx(E.inv())}=${fx(C.div(E))}\\). Sonra toplama: \\(${fx(A)}+${fx(C.div(E))}=${fx(dogru)}\\).` };
  });
  kaydet('TM05.1', 2, R => {
    // Paranın 1/p'si, kalanın q/r'si harcanıyor, geriye M kalıyor; başlangıç?
    for (let t = 0; t < 60; t++) {
      const p = R.int(3, 6), r = R.int(3, 7), q = R.int(1, r - 1);
      if (gcd(q, r) > 1) continue;
      const k = R.int(2, 12), X = p * r * k * R.pick([1, 2, 5, 10]);
      const M = F(X).mul(F(p - 1, p)).mul(F(r - q, r)); if (!M.isInt) continue;
      const Mv = M.v;
      const yanlis1 = F(Mv).div(F(1).sub(F(1, p)).sub(F(q, r)));      // kalanın q/r'si = toplamın q/r'si
      const yanlis2 = F(Mv).div(F(r - q, r));                         // ilk harcamayı unuttu
      const yanlis3 = F(Mv).div(F(p - 1, p));                         // ikinci harcamayı unuttu
      const yanlis4 = F(Mv).div(F(q, r)).mul(F(p, p - 1));           // kalanı q/r sandı
      const ad = R.pick(['Elif', 'Ayşe', 'Mert', 'Can', 'Zeynep', 'Emre']);
      const ys = [[yanlis1, 'Kalan paranın kesrini paranın tamamının kesri gibi aldı'], [yanlis2, 'İlk harcamayı hesaba katmadı'], [yanlis3, 'İkinci harcamayı hesaba katmadı'], [yanlis4, 'Geriye kalan parçayı harcanan parçayla karıştırdı']]
        .filter(([f]) => f.isInt && f.v > 0).map(([f, n]) => sv(f.v, n));
      if (ys.length < 3) continue;
      const s = siklar(R, sv(X), ys, { yedek: () => { const x = X + p * r * R.int(-4, 4); return x > 0 ? sv(x, '') : null; } });
      if (!s) continue;
      const kes = (a, b) => `${m('\\dfrac{' + a + '}{' + b + '}')}`;
      return { stem: `${ad}, harçlığının ${kes(1, p)}'${ek.payIni(1)} kitaba, kalan paranın ${kes(q, r)}'${ek.payIni(q)} yemeğe harcadığında geriye ${Mv} TL'si kalıyor. Buna göre ${ek.nin(ad)} harçlığı kaç TL'dir?`, ...s, sig: [p, q, r, Mv],
        sol: `Harçlık \\(x\\) olsun. Kitaptan sonra \\(\\dfrac{${p - 1}}{${p}}x\\) kalır. Yemekten sonra bunun \\(\\dfrac{${r - q}}{${r}}\\)'${ek.payIni(r - q).slice(0, -2)} kalır: \\(\\dfrac{${p - 1}}{${p}}\\cdot\\dfrac{${r - q}}{${r}}\\cdot x=${Mv}\\), \\(x=${X}\\).` };
    }
    return null;
  });

  /* ---------- TM05.2 Sıralama ---------- */
  function siralamaKalibi(R, kume) {
    const ad = ['a', 'b', 'c'];
    const val = kume.map(([n, d]) => n / d);
    if (new Set(val).size < 3) return null;
    const idx = [0, 1, 2];
    const kucuktenBuyuge = idx.slice().sort((i, j) => val[i] - val[j]);
    const yaz = ord => m(ord.map(i => ad[i]).join('\\lt '));
    const byPay = idx.slice().sort((i, j) => kume[i][0] - kume[j][0]);
    const byPaydaTers = idx.slice().sort((i, j) => kume[j][1] - kume[i][1]);
    const byPayda = idx.slice().sort((i, j) => kume[i][1] - kume[j][1]);
    const ters = kucuktenBuyuge.slice().reverse();
    const fark = idx.slice().sort((i, j) => (kume[i][1] - kume[i][0]) - (kume[j][1] - kume[j][0]));
    const farkli = f => new Set(kume.map(f)).size === 3;   // eşitlik varsa o yanılgı sırayı belirlemez
    const y = [
      farkli(x => x[0]) ? st(yaz(byPay), 'Yalnız paylara bakarak sıraladı') : null,
      st(yaz(byPaydaTers), 'Paydası büyük olanı küçük saydı; payları dikkate almadı'),
      st(yaz(byPayda), 'Yalnız paydalara bakarak sıraladı'),
      st(yaz(ters), 'Sıralamayı ters yazdı'),
      farkli(x => x[1] - x[0]) ? st(yaz(fark), 'Pay ile payda arasındaki farka bakarak sıraladı') : null
    ].filter(Boolean);
    const all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const s = siklar(R, st(yaz(kucuktenBuyuge)), y, { yedek: () => st(yaz(R.pick(all)), '') });
    if (!s) return null;
    return { stem: `${m(kume.map(([n, d], i) => ad[i] + '=\\dfrac{' + n + '}{' + d + '}').join(',\\quad '))}<br>olduğuna göre aşağıdaki sıralamalardan hangisi doğrudur?`, ...s, sig: kume.flat(),
      sol: `Ondalığa çevir ya da paydaları eşitle: ${kume.map(([n, d], i) => `\\(${ad[i]}\\approx ${dec(n / d, 3)}\\)`).join(', ')}. Doğru sıra: ${yaz(kucuktenBuyuge)}.` };
  }
  kaydet('TM05.2', 1, R => {
    const kume = [];
    while (kume.length < 3) { const d = R.int(3, 12), n = R.int(1, d - 1); if (gcd(n, d) === 1 && !kume.some(([a, b]) => a * d === n * b || b === d || a === n)) kume.push([n, d]); }
    return siralamaKalibi(R, kume);
  });
  kaydet('TM05.2', 2, R => {
    // 1'e yakın kesirler: (d−k)/d biçimi, k farklı
    const kume = [];
    while (kume.length < 3) { const d = R.int(7, 30), k = R.int(1, 4), n = d - k; if (gcd(n, d) === 1 && !kume.some(([a, b]) => b === d || a * d === n * b)) kume.push([n, d]); }
    return siralamaKalibi(R, kume);
  });

  /* ---------- TM05.3 Ondalık sayılarla işlem ---------- */
  kaydet('TM05.3', 1, R => {
    // a·b / c  (virgül kaydırma)
    for (let t = 0; t < 40; t++) {
      const A = R.int(12, 48), Bn = R.int(2, 9), C = R.int(2, 8);
      const ea = R.int(1, 2), eb = R.int(1, 3), ec = R.int(2, 4);
      const num = A * Bn, val = num / C * 10 ** (ec - ea - eb);
      if (num % C) continue;
      if (val < 0.01 || val > 10000) continue;
      const a = A / 10 ** ea, b = Bn / 10 ** eb, c = C / 10 ** ec;
      const y = [-2, -1, 1, 2].map(s => sd(val * 10 ** s, s > 0 ? 'Virgülü ' + s + ' basamak fazla kaydırdı' : 'Virgülü ' + (-s) + ' basamak eksik kaydırdı'));
      const s = siklar(R, sd(val), y); if (!s) continue;
      return { stem: `${m('\\dfrac{' + dec(a) + '\\cdot ' + dec(b) + '}{' + dec(c) + '}')} işleminin sonucu kaçtır?`, ...s, sig: [A, Bn, C, ea, eb, ec],
        sol: `Payı ve paydayı \\(10^{${Math.max(ea + eb, ec)}}\\) ile genişlet, virgülden kurtul: \\(\\dfrac{${A}\\cdot ${Bn}}{${C}}\\) ve basamak farkını uygula. Sonuç \\(${dec(val)}\\).` };
    }
    return null;
  });
  kaydet('TM05.3', 2, R => {
    // ondalık + kesir karışık: a,b + p/q  (q 2,4,5,8 ile sonlu)
    const q = R.pick([2, 4, 5, 8, 20, 25]); let p; do { p = R.int(1, q - 1); } while (gcd(p, q) > 1);
    const a = R.int(1, 3), b2 = R.int(1, 99);
    const x = a + b2 / 100, sum = Math.round((x + p / q) * 1e6) / 1e6;
    const y = [
      sd(x + p / (q * 10), 'Kesri ondalığa çevirirken bir basamak kaydırdı'),
      sd(Math.round((x + q / p) * 1e6) / 1e6, 'Kesri ters çevirerek ondalığa dönüştürdü'),
      sd(a + (b2 + p) / 100, 'Payı doğrudan ondalık kısma ekledi'),
      sd(Math.round((x + p / q / 10) * 1e6) / 1e6 + 1, '')
    ].filter(o => isFinite(o.v) && Math.round(o.v * 1e6) % 1 === 0);
    const s = siklar(R, sd(sum), y, { yedek: () => sd(Math.round((sum + R.int(-20, 20) / 100) * 100) / 100, '') }); if (!s) return null;
    return { stem: `${m(dec(x) + '+\\dfrac{' + p + '}{' + q + '}')} işleminin sonucu kaçtır?`, ...s, sig: [a, b2, p, q],
      sol: `\\(\\dfrac{${p}}{${q}}=${dec(p / q)}\\). Toplam \\(${dec(x)}+${dec(p / q)}=${dec(sum)}\\).` };
  });

  /* ---------- TM05.4 Devirli ondalık ---------- */
  kaydet('TM05.4', 1, R => {
    // 0,a\overline{b}
    const a = R.int(1, 8), b = R.int(1, 9); if (a === b) return null;
    const dogru = F(10 * a + b - a, 90);
    const y = [
      sf(F(10 * a + b, 90), 'Paydan devretmeyen kısmı çıkarmayı unuttu'),
      sf(F(10 * a + b - a, 99), 'Paydaya 90 yerine 99 yazdı'),
      sf(F(10 * a + b, 99), 'Sayıyı 0,' + a + b + ' tam devirli gibi aldı'),
      sf(F(10 * a + b, 100), 'Devirli sayıyı sonlu ondalık gibi aldı')
    ];
    const s = siklar(R, sf(dogru), y, { yedek: yakinF(R, dogru) }); if (!s) return null;
    const sad = dogru.d === 90;   // sadeleşmiyorsa eşitliği tekrar yazma
    return { iz: ['0,' + a + '(' + b + ')'], stem: `${m('0{,}' + a + '\\overline{' + b + '}')} sayısının rasyonel sayı olarak yazılışı aşağıdakilerden hangisidir?`, ...s, sig: [a, b],
      sol: `Pay: tüm rakamlar − devretmeyenler \\(= ${10 * a + b}-${a}=${10 * a + b - a}\\). Payda: devreden 1 basamak için 9, devretmeyen 1 basamak için 0 \\(\\to 90\\). \\(\\dfrac{${10 * a + b - a}}{90}${sad ? '' : '=' + fx(dogru)}\\).` };
  });
  kaydet('TM05.4', 2, R => {
    // p,\overline{q} + 0,r\overline{s}
    const p = R.int(1, 4), q = R.int(1, 8), r = R.int(1, 8), s_ = R.int(1, 9); if (r === s_) return null;
    const A = F(10 * p + q - p, 9), B = F(10 * r + s_ - r, 90), dogru = A.add(B);
    const y = [
      sf(F(10 * p + q, 9).add(F(10 * r + s_, 90)), 'İki sayıda da devretmeyen kısmı çıkarmayı unuttu'),
      sf(F(10 * p + q, 10).add(F(10 * r + s_, 100)), 'Devirli sayıları sonlu ondalık gibi topladı'),
      sf(A.add(F(10 * r + s_ - r, 99)), 'İkinci sayıda paydaya 99 yazdı'),
      sf(F(q, 9).add(B), 'Tam kısmı (' + p + ') unuttu')
    ];
    if (dogru.d > 90) return null;
    const S = siklar(R, sf(dogru), y, { yedek: yakinF(R, dogru) }); if (!S) return null;
    return { iz: [p + ',(' + q + ')', '0,' + r + '(' + s_ + ')'], stem: `${m(p + '{,}\\overline{' + q + '}+0{,}' + r + '\\overline{' + s_ + '}')} işleminin sonucu kaçtır?`, ...S, sig: [p, q, r, s_],
      sol: `\\(${p}{,}\\overline{${q}}=\\dfrac{${10 * p + q}-${p}}{9}=${fx(A)}\\), \\(0{,}${r}\\overline{${s_}}=\\dfrac{${10 * r + s_}-${r}}{90}=${fx(B)}\\). Toplam \\(${fx(dogru)}\\).` };
  });

  /* ---------- TM05.5 Merdiven kesir ---------- */
  kaydet('TM05.5', 1, R => {
    // c / (1 ∓ 1/(1 + 1/a))
    const a = R.int(2, 9), isa = R.pick(['-', '+']), c = R.pick([1, 1, 2, 3]);
    const ic = F(1).add(F(1, a));                         // 1 + 1/a
    const orta = isa === '-' ? F(1).sub(ic.inv()) : F(1).add(ic.inv());
    if (orta.n === 0) return null;
    const dogru = F(c).div(orta);
    const icY = F(2, a);                                  // (1+1)/a
    const ortaY = isa === '-' ? F(1).sub(icY.inv()) : F(1).add(icY.inv());
    const o2 = isa === '-' ? F(1).add(ic.inv()) : F(1).sub(ic.inv());
    const y = [
      ortaY.n !== 0 ? sf(F(c).div(ortaY), '1 + 1/' + a + ' ifadesini (1 + 1)/' + a + ' gibi topladı') : null,
      sf(orta.div(c), 'Son adımda ters çevirmeyi unuttu'),
      o2.n ? sf(F(c).div(o2), 'İşareti yanlış taşıdı') : null,
      sf(F(c).mul(ic), 'Ara kesri atladı; yalnız alt katı hesapladı')
    ].filter(Boolean);
    const s = siklar(R, sf(dogru), y, { yedek: yakinF(R, dogru) }); if (!s) return null;
    return { stem: `${m('\\dfrac{' + c + '}{1' + isa + '\\dfrac{1}{1+\\dfrac{1}{' + a + '}}}')} işleminin sonucu kaçtır?`, ...s, sig: [a, isa, c],
      sol: `En alttan başla: \\(1+\\dfrac{1}{${a}}=${fx(ic)}\\). Tersi \\(${fx(ic.inv())}\\). \\(1${isa}${fx(ic.inv())}=${fx(orta)}\\). Sonuç \\(${c}:${fx(orta)}=${fx(dogru)}\\).` };
  });
  kaydet('TM05.5', 2, R => {
    // c + 1/(1 + 1/x) = P  → x
    const x = R.int(2, 12), c = R.int(1, 3);
    const P = F(c).add(F(1).add(F(1, x)).inv());
    const t = P.sub(c);                                   // 1/(1+1/x)
    const u = t.inv().sub(1);                             // 1/x
    const y = [
      sf(u, '1/x\'i bulup x\'e geçerken ters çevirmedi'),
      (() => { const v = P.inv().sub(1); return v.n ? sf(v.inv(), 'İlk adımda ' + c + '\'' + (c === 1 ? 'i' : c === 2 ? 'yi' : 'ü') + ' çıkarmayı unuttu') : null; })(),
      sf(x + 1, 'Son adımda 1 fazla aldı'),
      (() => { const v = t.inv().add(1); return v.n ? sf(v.inv(), 'Çıkarma yerine topladı') : null; })()
    ].filter(Boolean);
    const s = siklar(R, sf(F(x)), y, { yedek: () => { const z = x + R.int(-3, 3); return z > 0 && z !== x ? sf(F(z), '') : null; } }); if (!s) return null;
    return { stem: `${m(c + '+\\dfrac{1}{1+\\dfrac{1}{x}}=' + fx(P))} olduğuna göre ${m('x')} kaçtır?`, ...s, sig: [x, c],
      sol: `\\(\\dfrac{1}{1+\\frac{1}{x}}=${fx(P)}-${c}=${fx(t)}\\). Ters çevir: \\(1+\\dfrac{1}{x}=${fx(t.inv())}\\), \\(\\dfrac{1}{x}=${fx(u)}\\), \\(x=${x}\\).` };
  });
})(typeof window !== 'undefined' ? window : globalThis);
