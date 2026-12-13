/* Uçuş Defteri (13 Ara 2026): her görevin sonuç kartında öğrencinin KENDİ uçuşunun grafikleri.
   Yükseklik–zaman (eğim = dikey hız), yatay hız–zaman (alan = alınan yol), batarya–zaman (doğrusal model).
   Her grafiğin altında, o uçuşun sayılarıyla kurulmuş bir soru ve "Cevabı göster" düğmesi var.
   Kancalar index.html'de: baslat() → DEFTER.basla(), döngü → DEFTER.adim(uc), sonucGoster() → DEFTER.goster(kart).
   Saf hesaplar DEFTER.ozet(veri) içinde; çizim yalnızca tuvale. Dışarıya hiçbir veri gitmez. */
(function () {
  'use strict';
  const MAKS = 1500;            // en çok örnek; aşılırsa seyreltilir (uzun uçuşta bellek sabit kalsın)
  let veri = [], sonT = -1, aralik = 0.1, sekme = 'h';

  const say = (x, d = 1) => (Number.isFinite(x) ? x : 0).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sure = (s) => { s = Math.max(0, Math.round(s)); const dk = Math.floor(s / 60); return dk ? `${dk} dk ${s % 60} s` : `${s} s`; };

  function basla() { veri = []; sonT = -1; aralik = 0.1; }

  function adim(u) {
    if (!u || !u.poz || !u.hiz || !Number.isFinite(u.zaman)) return;
    if (sonT >= 0 && u.zaman - sonT < aralik) return;
    if (u.zaman < sonT) basla();                 // yeni uçuş, kanca kaçtıysa
    sonT = u.zaman;
    veri.push({ t: u.zaman, h: Math.max(0, u.poz.y), v: Math.hypot(u.hiz.x, u.hiz.z), soc: Math.max(0, Math.min(1, u.soc)) * 100 });
    if (veri.length > MAKS) { veri = veri.filter((_, i) => i % 2 === 0); aralik *= 2; }
  }

  /* Verilen zamandaki değer (doğrusal ara değer). */
  function degerAt(v, t, k) {
    if (!v.length) return 0;
    if (t <= v[0].t) return v[0][k];
    for (let i = 1; i < v.length; i++) if (v[i].t >= t) { const a = v[i - 1], b = v[i], r = (t - a.t) / ((b.t - a.t) || 1); return a[k] + (b[k] - a[k]) * r; }
    return v[v.length - 1][k];
  }

  /* Bütün sayılar (test edilebilir, DOM yok). */
  function ozet(v) {
    if (!v || v.length < 2) return null;
    const t0 = v[0].t, t1 = v[v.length - 1].t, T = t1 - t0;
    let iMaxH = 0, iMaxV = 0, yol = 0;
    for (let i = 0; i < v.length; i++) {
      if (v[i].h > v[iMaxH].h) iMaxH = i;
      if (v[i].v > v[iMaxV].v) iMaxV = i;
      if (i) yol += (v[i].v + v[i - 1].v) / 2 * (v[i].t - v[i - 1].t);   // yamuk kuralı: eğrinin altındaki alan
    }
    const hMax = v[iMaxH].h, tMaxH = v[iMaxH].t, vMax = v[iMaxV].v, tMaxV = v[iMaxV].t;
    // Tırmanış sorusu: yükseklik ilk kez tepenin %20'sini geçtiği andan %90'ını geçtiği ana kadar
    // (ilk tırmanış; tam saniyelere yuvarlanır, grafikteki gibi uçuşun başından sayılır)
    let tirmanis = null;
    if (hMax >= 1) {
      let ia = 0; while (ia < iMaxH && v[ia].h < 0.2 * hMax) ia++;
      let ib = ia; while (ib < iMaxH && v[ib].h < 0.9 * hMax) ib++;
      const a = Math.ceil(v[ia].t - t0), b = Math.floor(v[ib].t - t0);
      if (b - a >= 1) { const ha = degerAt(v, t0 + a, 'h'), hb = degerAt(v, t0 + b, 'h'); tirmanis = { a, b, ha, hb, hiz: (hb - ha) / (b - a) }; }
    }
    // Batarya: en küçük kareler doğrusu soc = m·t + n (m < 0 ise tükeniyor)
    let st = 0, ss = 0, stt = 0, sts = 0; const n = v.length;
    for (const p of v) { st += p.t; ss += p.soc; stt += p.t * p.t; sts += p.t * p.soc; }
    const pay = n * stt - st * st, m = pay ? (n * sts - st * ss) / pay : 0, kes = (ss - m * st) / n;
    const socSon = v[n - 1].soc, socIlk = v[0].soc;
    const dakikada = -m * 60;                                   // dakikada yüzde kaç
    const tuk = m < -1e-6 ? -m : 0;                              // saniyede yüzde kaç azalıyor
    const yirmiye = tuk && socSon > 20 ? (socSon - 20) / tuk : null;   // %20'ye kalan süre (aynı hızla)
    const bitis = tuk ? socSon / tuk : null;                            // %0'a kalan süre (aynı hızla)
    return { t0, t1, T, hMax, tMaxH, vMax, tMaxV, yol, tirmanis, m, kes, socIlk, socSon, dakikada, yirmiye, bitis };
  }

  /* ---------- görünüm ---------- */
  const CSS = `
#defter{border-top:1px solid var(--cizgi);padding-top:12px;display:flex;flex-direction:column;gap:8px}
#defter .d-bas{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}
#defter h3{margin:0;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--soluk);font-weight:700}
#defter .d-sek{display:flex;gap:4px}
#defter .d-sek button{background:none;border:1px solid var(--cizgi);color:var(--soluk);padding:5px 10px;min-height:32px;font-size:12.5px;border-radius:0}
#defter .d-sek button[aria-pressed="true"]{border-color:var(--d-renk,var(--agirlik));color:var(--yazi);box-shadow:inset 0 -2px 0 var(--d-renk,var(--agirlik))}
#defter canvas{width:100%;height:170px;display:block;touch-action:none;cursor:crosshair}
#defter .d-not{margin:0;font-size:13px;line-height:1.5;color:var(--soluk)}
#defter .d-not b{color:var(--yazi)}
#defter .d-soru{border-left:3px solid var(--dikkat);padding:6px 10px;font-size:13px;line-height:1.5;background:rgba(255,209,102,.06)}
#defter .d-soru button{margin-top:6px;background:none;border:1px solid var(--dikkat);color:var(--dikkat);padding:4px 10px;font-size:12.5px;border-radius:0}
#defter .d-cevap{margin-top:6px;color:var(--yazi)}
@media (max-height:640px){#defter canvas{height:130px}}`;

  const SEKMELER = {
    h: { ad: 'Yükseklik', renk: '--agirlik', k: 'h', birim: 'm', eksen: 'yükseklik (m)' },
    v: { ad: 'Hız', renk: '--iyi', k: 'v', birim: 'm/s', eksen: 'yatay hız (m/s)' },
    b: { ad: 'Batarya', renk: '--itki', k: 'soc', birim: '%', eksen: 'batarya (%)' },
  };

  function metinler(s, k) {
    if (k === 'h') return {
      not: `En yüksek noktan <b>${say(s.hMax)} m</b>, uçuşun <b>${say(s.tMaxH - s.t0, 0)}.</b> saniyesinde. Eğri ne kadar dikse o kadar hızlı tırmanıyordun: <b>eğim = dikey hız</b>. Yatay kısımlar sabit yükseklikte asılı kaldığın anlar.`,
      soru: s.tirmanis ? `Grafiğe bak: t = ${s.tirmanis.a} s ile t = ${s.tirmanis.b} s arasında ortalama kaç m/s hızla yükseldin?` : null,
      cevap: s.tirmanis ? `Ortalama dikey hız = Δh / Δt = (${say(s.tirmanis.hb)} − ${say(s.tirmanis.ha)}) m / (${s.tirmanis.b} − ${s.tirmanis.a}) s ≈ <b>${say(s.tirmanis.hiz, 2)} m/s</b>. Bu, o iki noktayı birleştiren doğrunun eğimi.` : '',
    };
    if (k === 'v') return {
      not: `En hızlı anında yatayda <b>${say(s.vMax)} m/s</b> gidiyordun. Eğrinin altındaki alan, aldığın yatay yol: yaklaşık <b>${say(s.yol, 0)} m</b> (hız × zaman, küçük yamukların toplamı).`,
      soru: s.vMax >= 0.5 ? `En yüksek hızınla hiç yavaşlamadan gitseydin 100 metreyi kaç saniyede geçerdin?` : null,
      cevap: s.vMax >= 0.5 ? `t = yol / hız = 100 m / ${say(s.vMax)} m/s ≈ <b>${say(100 / s.vMax)} s</b>. Gerçekte virajlarda yavaşladığın için ortalama hızın bundan düşük: ${say(s.yol, 0)} m / ${say(s.T)} s ≈ ${say(s.yol / (s.T || 1))} m/s.` : '',
    };
    const model = s.bitis != null ? ` Bu hızla gitseydin batarya yaklaşık <b>${sure(s.bitis)}</b> sonra biterdi (kesikli çizgi).` : '';
    return {
      not: `Batarya <b>%${say(s.socIlk, 0)}</b> → <b>%${say(s.socSon, 0)}</b>, ${sure(s.T)} sürede. Ortalama tüketim dakikada yaklaşık <b>%${say(Math.max(0, s.dakikada))}</b>.${model} Gaz açınca ve ağır yükte eğri dikleşir.`,
      soru: s.yirmiye != null ? `Aynı hızla uçmaya devam etseydin batarya kaç saniye sonra %20'ye (eve dönüş sınırına) inerdi?` : null,
      cevap: s.yirmiye != null ? `Batarya her saniye yaklaşık %${say(-s.m, 3)} azalıyor (grafikteki doğrunun eğimi). Süre = fark / hız = (${say(s.socSon, 0)} − 20) / ${say(-s.m, 3)} ≈ <b>${say(s.yirmiye, 0)} s</b>${s.yirmiye >= 60 ? ` (${sure(s.yirmiye)})` : ''}. Gerçek LiPo bataryada gerilim sona doğru hızla düştüğü için bu bir tahmin.` : '',
    };
  }

  function renk(ad) { return getComputedStyle(document.documentElement).getPropertyValue(ad).trim() || '#8fb3ff'; }

  /* Tuvale çiz; imlec: {t} ise o andaki değeri göster. */
  function ciz(c, v, s, k, imlec) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth || 400, H = c.clientHeight || 170;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const S = SEKMELER[k], ana = renk(S.renk), soluk = renk('--soluk') || '#a9b7cc', cizgi = 'rgba(214,226,245,.16)';
    const sol = 38, sag = 10, ust = 10, alt = 22, gw = W - sol - sag, gh = H - ust - alt;
    let yMaks = k === 'b' ? 100 : Math.max(1, ...v.map((p) => p[S.k])) * 1.12;
    const yAdim = k === 'b' ? 25 : guzelAdim(yMaks / 4); if (k !== 'b') yMaks = Math.ceil(yMaks / yAdim) * yAdim;
    const tSon = k === 'b' && s.bitis != null ? s.t1 + Math.min(s.bitis, s.T) : s.t1;   // batarya: modeli en çok uçuş süresi kadar ileri uzat (uçuşun kendisi grafiğin en az yarısı)
    const X = (t) => sol + (t - s.t0) / ((tSon - s.t0) || 1) * gw, Y = (y) => ust + gh - y / yMaks * gh;
    x.font = '11px Onest, system-ui, sans-serif'; x.fillStyle = soluk; x.strokeStyle = cizgi; x.lineWidth = 1;
    for (let y = 0; y <= yMaks + 1e-9; y += yAdim) { x.beginPath(); x.moveTo(sol, Y(y)); x.lineTo(W - sag, Y(y)); x.stroke(); x.textAlign = 'right'; x.fillText(say(y, yAdim < 1 ? 1 : 0), sol - 5, Y(y) + 4); }
    const tAdim = guzelAdim((tSon - s.t0) / 5);
    x.textAlign = 'center';
    for (let t = 0; t <= tSon - s.t0 + 1e-9; t += tAdim) x.fillText(say(t, tAdim < 1 ? 1 : 0), X(s.t0 + t), H - 6);
    x.textAlign = 'right'; x.fillText('t (s)', W - sag, ust + gh - 5);
    // hız: alanı boya (alan = yol)
    if (k === 'v') {
      x.beginPath(); x.moveTo(X(v[0].t), Y(0)); for (const p of v) x.lineTo(X(p.t), Y(p.v)); x.lineTo(X(v[v.length - 1].t), Y(0)); x.closePath();
      x.globalAlpha = 0.18; x.fillStyle = ana; x.fill(); x.globalAlpha = 1;
    }
    // batarya: doğrusal model (kesikli)
    if (k === 'b' && s.m < -1e-6) {
      x.save(); x.setLineDash([5, 4]); x.strokeStyle = ana; x.globalAlpha = 0.7; x.beginPath();
      const tz = Math.min(tSon, s.t1 + (s.bitis || 0)); x.moveTo(X(s.t1), Y(s.socSon)); x.lineTo(X(tz), Y(Math.max(0, s.socSon + s.m * (tz - s.t1)))); x.stroke();
      x.restore();
      x.save(); x.strokeStyle = renk('--kotu') || '#ff7a72'; x.globalAlpha = 0.5; x.setLineDash([2, 3]); x.beginPath(); x.moveTo(sol, Y(20)); x.lineTo(W - sag, Y(20)); x.stroke(); x.restore();
    }
    // asıl eğri
    x.strokeStyle = ana; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath();
    v.forEach((p, i) => (i ? x.lineTo(X(p.t), Y(p[S.k])) : x.moveTo(X(p.t), Y(p[S.k])))); x.stroke();
    // öne çıkan nokta
    const nok = k === 'h' ? [s.tMaxH, s.hMax] : k === 'v' ? [s.tMaxV, s.vMax] : null;
    if (nok) { x.fillStyle = ana; x.beginPath(); x.arc(X(nok[0]), Y(nok[1]), 4, 0, Math.PI * 2); x.fill(); }
    // tırmanış sorusunun iki noktası, cevap açıkken doğrusu
    if (k === 'h' && s.tirmanis && imlec && imlec.cevap) {
      const a = s.tirmanis; x.save(); x.strokeStyle = renk('--dikkat') || '#ffd166'; x.fillStyle = x.strokeStyle; x.setLineDash([4, 3]); x.beginPath();
      x.moveTo(X(s.t0 + a.a), Y(a.ha)); x.lineTo(X(s.t0 + a.b), Y(a.hb)); x.stroke();
      for (const [t, h] of [[a.a, a.ha], [a.b, a.hb]]) { x.beginPath(); x.arc(X(s.t0 + t), Y(h), 3.5, 0, Math.PI * 2); x.fill(); }
      x.restore();
    }
    // imleç: dokununca/üstüne gelince değer okuma
    if (imlec && Number.isFinite(imlec.t) && imlec.t >= s.t0 && imlec.t <= s.t1) {
      const y = degerAt(v, imlec.t, S.k), px = X(imlec.t), py = Y(y);
      x.strokeStyle = 'rgba(238,243,250,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, ust); x.lineTo(px, ust + gh); x.stroke();
      x.fillStyle = '#eef3fa'; x.beginPath(); x.arc(px, py, 3.5, 0, Math.PI * 2); x.fill();
      const yazi = `t = ${say(imlec.t - s.t0)} s · ${k === 'b' ? '%' + say(y, 0) : say(y) + ' ' + S.birim}`;
      x.font = '600 12px Onest, system-ui, sans-serif'; const w = x.measureText(yazi).width + 12;
      const bx = Math.min(Math.max(px - w / 2, sol), W - sag - w);
      const by = py - 30 >= ust ? py - 30 : Math.min(py + 10, ust + gh - 20);   // etiket noktanın üstünde, yer yoksa altında
      x.fillStyle = 'rgba(12,20,21,.92)'; x.fillRect(bx, by, w, 20); x.fillStyle = '#eef3fa'; x.textAlign = 'left'; x.fillText(yazi, bx + 6, by + 14);
    }
    return { X, Y, sol, gw, tSon };
  }

  function guzelAdim(ham) {
    if (!(ham > 0)) return 1;
    const us = Math.pow(10, Math.floor(Math.log10(ham))), r = ham / us;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * us;
  }

  /* Sonuç kartına defteri yerleştir. */
  function goster(kart) {
    const eski = document.getElementById('defter'); if (eski) eski.remove();
    if (!kart) return;
    const v = veri.slice(), s = ozet(v);
    if (!s || s.T < 3) return;                    // 3 saniyeden kısa uçuşta grafik anlamsız
    if (!document.getElementById('defterCss')) { const st = document.createElement('style'); st.id = 'defterCss'; st.textContent = CSS; document.head.append(st); }
    const kutu = document.createElement('section'); kutu.id = 'defter'; kutu.setAttribute('aria-label', 'Uçuş defteri');
    kutu.innerHTML = `<div class="d-bas"><h3>Uçuş defteri · senin grafiğin</h3><div class="d-sek" role="group" aria-label="Grafik">${Object.entries(SEKMELER).map(([k, o]) => `<button type="button" data-k="${k}" style="--d-renk:var(${o.renk})" aria-pressed="${k === sekme}">${o.ad}</button>`).join('')}</div></div>
<canvas role="img"></canvas><p class="d-not"></p><div class="d-soru" hidden><div class="d-s"></div><button type="button">Cevabı göster</button><div class="d-cevap" hidden></div></div>`;
    const satir = kart.querySelector('.satir'); kart.insertBefore(kutu, satir || null);
    const c = kutu.querySelector('canvas'), not = kutu.querySelector('.d-not'), sb = kutu.querySelector('.d-soru');
    let imlec = { t: NaN, cevap: false }, olcek = null;
    const yenile = () => { olcek = ciz(c, v, s, sekme, imlec); };
    const sekmeAc = (k) => {
      sekme = k; imlec = { t: NaN, cevap: false };
      kutu.querySelectorAll('.d-sek button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
      const m = metinler(s, k); not.innerHTML = m.not;
      c.setAttribute('aria-label', `${SEKMELER[k].eksen} – zaman grafiği. ${not.textContent}`);
      sb.hidden = !m.soru;
      if (m.soru) { sb.querySelector('.d-s').textContent = m.soru; const cv = sb.querySelector('.d-cevap'); cv.innerHTML = m.cevap; cv.hidden = true; sb.querySelector('button').hidden = false; }
      yenile();
    };
    kutu.querySelector('.d-sek').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) sekmeAc(b.dataset.k); });
    sb.querySelector('button').addEventListener('click', (e) => { sb.querySelector('.d-cevap').hidden = false; e.currentTarget.hidden = true; imlec.cevap = true; yenile(); });
    const oku = (e) => { if (!olcek) return; const r = c.getBoundingClientRect(), px = e.clientX - r.left; imlec.t = s.t0 + (px - olcek.sol) / olcek.gw * (olcek.tSon - s.t0); yenile(); };
    c.addEventListener('pointermove', oku); c.addEventListener('pointerdown', oku);
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { imlec.t = NaN; yenile(); } });
    sekmeAc(sekme);
    requestAnimationFrame(yenile);                // kart göründükten sonra gerçek genişlikle yeniden çiz
  }

  window.DEFTER = { basla, adim, goster, ozet, _ciz: ciz, _veri: () => veri };
})();
