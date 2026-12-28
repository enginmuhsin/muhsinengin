/* =====================================================================
   FPV YARIŞ — ses (fpv-yaris/ses.js)
   Uçuş müziği, kısa sesler, motor ve rüzgâr. Menüde çalan müzik bu dosyada değil: orada FPV Rehberi'ndekiyle
   aynı parça, sitenin ortak oynatıcısıyla çalar (muzik/muzik.js); uçuş başlayınca o mola verir, menüye dönünce sürer.

   Müzikler ve kısa sesler bu oyun için üretildi (araclar/fpv-muzik): hazır kayıt kullanılmadı.
   Dosyalar yalnız gerekince iner: kısa sesler (186 KB) sayfaya ilk dokunuşta, müzik uçuş başlarken ve yalnız o parkurunki.

   Tercihler (localStorage): site-muzik '0' = müzik kapalı (bütün sitede aynı düğme) · fpvYaris.ses = kısa sesler ve motor
   fpvYaris.muzik = 'oto' (parkura göre) ya da bir parça adı

   dizi: parçanın beş notası (Do5'ten kaç yarım ses uzakta). Kapı, ışık ve altın sesleri bu notalarla incelir:
   art arda toplanan altınlar, çalan müziğe uyan bir ezgi olur. ton: Do majör kayıtlı kutlama seslerinin kaydırılacağı yarım ses.
   ===================================================================== */
'use strict';
const Ses = (() => {
  const KOK = new URL('muzik/', document.currentScript ? document.currentScript.src : location.href).href;
  const PARCA = {
    sinus: { ad: 'Sinüs Ezgisi', sure: 48, dizi: [0, 2, 4, 7, 9] },
    yaris: { ad: 'Yarış Günü', sure: 60 / 132 * 96, dizi: [-1, 2, 4, 7, 9] },
    kanyon: { ad: 'Kanyon Rüzgârı', sure: 60 / 112 * 96, dizi: [-3, 1, 2, 4, 7], ton: -3 },
    bulut: { ad: 'Bulut Zıplayışı', sure: 60 / 124 * 96, dizi: [0, 2, 4, 7, 9] },
    kristal: { ad: 'Kristal Yankı', sure: 48, dizi: [-3, 0, 2, 4, 7] },
    neon: { ad: 'Neon Nabız', sure: 45, dizi: [-3, 0, 2, 4, 7] },
    rehber: { ad: 'Rehberdeki müzik', dosya: '../../muzik/muhendislik.mp3', duzey: 1.25, dizi: [0, 3, 5, 7, 10], ton: 3 },
  };
  const PARKUR_PARCA = { matematik: 'sinus', tarla: 'yaris', macera: 'kanyon', fantastik: 'bulut', tunel: 'kristal', bilimkurgu: 'neon', orman: 'yaris' };
  const MUZIK = .42;                                    // parçalar −16 LUFS; uçarken yaklaşık −23,5 LUFS duyulur
  // efekt.mp3 içindeki yerler: [başlangıç, süre] (sn) ve oyundaki düzey. Çizelgeyi araclar/fpv-muzik/efektler.py yazar.
  const YER = {
    kapi: [0.15, 0.64], isik: [0.86, 0.15], altin: [1.08, 0.36], elmas: [1.51, 0.97], hazine: [2.55, 1.92], yildizgel: [4.54, 1.02], yildiz: [5.63, 1.12], dogru: [6.82, 0.77], yanlis: [7.66, 0.44], turbo: [8.17, 1.07], miknatis: [9.31, 0.77], sure: [10.15, 0.77],
    tik: [10.99, 0.09], surebitti: [11.15, 0.62], geri: [11.84, 0.62], hak: [12.53, 0.72], surt: [13.32, 0.18], carp: [13.57, 1.17], kaplumbaga: [14.81, 0.52], sayim: [15.4, 0.26], kalk: [15.73, 0.77], bitis: [16.57, 2.52], kupa: [19.16, 3.32], olmadi: [22.55, 1.02],
  };
  const DUZEY = { kapi: .3, isik: .08, altin: .2, elmas: .26, hazine: .4, yildizgel: .2, yildiz: .3, dogru: .34, yanlis: .24, turbo: .34, miknatis: .24, sure: .28, tik: .2, surebitti: .22, geri: .24, hak: .36, surt: .16, carp: .5, kaplumbaga: .3, sayim: .24, kalk: .3, bitis: .4, kupa: .42, olmadi: .34 };
  const KIS = { hazine: 1.4, bitis: 2.2, kupa: 3, carp: 1.2 };    // bu sesler çalarken müzik geri çekilir (sn)

  const depo = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  let sesAcik = depo('fpvYaris.ses') !== 'false', secim = depo('fpvYaris.muzik'); if (!PARCA[secim]) secim = 'oto';
  const muzikAcik = () => depo('site-muzik') !== '0';
  const site = (v) => { const m = window.SiteMuzik; if (!m) return; if (m.mola) m.mola(v); else if (v) m.durdur(); else if (muzikAcik()) m.baslat(); };

  let c = null, n = null, efekt = null, kayma = 0, efektSozu = null, uyku = 0;
  const kay = (p, v, s) => p.setTargetAtTime(v, c.currentTime, s);      // değeri yumuşakça götür
  function kur() {
    if (c) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { c = new AC(); } catch (e) { return false; }
    const g = (v, hedef) => { const k = c.createGain(); k.gain.value = v; k.connect(hedef); return k; };
    const ana = g(1, c.destination), suzgec = c.createBiquadFilter(), kisma = g(1, ana), motor = c.createBiquadFilter(), ruzgar = c.createBiquadFilter();
    suzgec.type = 'lowpass'; suzgec.frequency.value = 20000; suzgec.Q.value = .5; suzgec.connect(kisma);
    motor.type = 'lowpass'; motor.frequency.value = 1300; ruzgar.type = 'bandpass'; ruzgar.Q.value = .7; ruzgar.frequency.value = 500;
    n = { ana, suzgec, kisma, efekt: g(1.15, ana), kMotor: g(0, ana), kRuzgar: g(0, ana), ruzgar };
    const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; o1.connect(motor); o2.connect(motor); motor.connect(n.kMotor); o1.start(); o2.start(); n.o1 = o1; n.o2 = o2;
    // rüzgâr: süzgeçten geçen hışırtı, hızla yükselir
    const t = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), q = t.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
    const r = c.createBufferSource(); r.buffer = t; r.loop = true; r.connect(ruzgar); ruzgar.connect(n.kRuzgar); r.start();
    return true;
  }
  function uyan() {
    clearTimeout(uyku); if (!kur()) return false;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}    // iPhone sessiz moddayken de duyulsun
    if (c.state !== 'running' && c.resume) c.resume().catch(() => {}); return true;
  }
  const uyut = (sn) => { clearTimeout(uyku); uyku = setTimeout(() => { if (c && c.suspend) c.suspend(); }, sn * 1000); };
  document.addEventListener('visibilitychange', () => { if (!c) return; if (document.hidden) c.suspend(); else if (ucusta || dinleniyor) c.resume(); });
  const indir = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const s = c.decodeAudioData(b, ok, no); if (s && s.catch) s.catch(no); }));

  /* ---------- kısa sesler ---------- */
  function hazirla() {
    if (efektSozu || !sesAcik || !kur()) return;
    if (!ucusta && !dinleniyor) uyut(.1);                 // menüdeyken ses bağlamı boşuna çalışmasın
    efektSozu = indir(KOK + 'efekt.mp3').then((t) => {
      const d = t.getChannelData(0), son = Math.floor(t.sampleRate * .24); let i = 0; while (i < son && Math.abs(d[i]) < .25) i++;   // 0,1. saniyedeki işaret vuruşu
      kayma = i < son ? i / t.sampleRate - .1 : 0; efekt = t;
    }).catch(() => { efektSozu = null; });
  }
  // uzun serilerde ezgi en ince notada takılmaz: dokuzuncudan sonra beşinciye iner, yeniden çıkar
  const derece = (k) => { const d = (PARCA[calan && calan.ad] || PARCA.sinus).dizi, q = Math.max(0, Math.round(k)), i = q <= 9 ? q : 5 + Math.abs((q - 9) % 8 - 4); return d[i % 5] + 12 * Math.floor(i / 5); };
  const TONLU = new Set(['elmas', 'hazine', 'yildiz', 'dogru', 'sayim', 'kalk', 'bitis', 'kupa', 'olmadi']);
  let uzunlar = [];
  // ad: YER'deki ses · k: çalan müziğin dizisinde kaçıncı nota (kapı, ışık, altın, elmas) · gec: gecikme (sn)
  function cal(ad, k, gec) {
    if (!c || !sesAcik || !DUZEY[ad]) return;
    const t = c.currentTime + (gec || 0), ton = calan && TONLU.has(ad) ? PARCA[calan.ad].ton || 0 : 0, hiz = Math.pow(2, (k === undefined ? ton : derece(k)) / 12), g = c.createGain(); g.connect(n.efekt);
    if (KIS[ad]) { const p = n.kisma.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.38, t, .05); p.setTargetAtTime(1, t + KIS[ad], .5); }
    if (!efekt) {                                         // dosya daha inmediyse kısa bir bip
      const o = c.createOscillator(); o.frequency.value = 523.25 * hiz; g.gain.setValueAtTime(DUZEY[ad] * .5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g); o.start(t); o.stop(t + .15); return;
    }
    const s = c.createBufferSource(), y = YER[ad]; s.buffer = efekt; s.playbackRate.value = hiz; g.gain.value = DUZEY[ad]; s.connect(g); s.start(t, y[0] + .1 + kayma, y[1] + .02);
    if (KIS[ad]) uzunlar.push(s);
  }
  const uzunSus = () => { for (const s of uzunlar) try { s.stop(); } catch (e) {} uzunlar = []; if (c) { n.kisma.gain.cancelScheduledValues(c.currentTime); kay(n.kisma.gain, 1, .1); } };

  /* ---------- uçuş müziği ---------- */
  let calan = null, istenen = null, ucusta = false, dinleniyor = 0, acikMi = false;
  const parcaSec = (parkur) => (secim === 'oto' ? PARKUR_PARCA[parkur] || 'sinus' : secim);
  function muzikSus(s) { istenen = null; if (!calan) return; const k = calan; calan = null; kay(k.g.gain, 0, s / 4); try { k.s.stop(c.currentTime + s); } catch (e) {} }
  let tampon = null;                                    // son parça saklanır: "Tekrar uç" yeniden indirmez; yenisi gelince eskisi bırakılır
  function muzikCal(ad) {
    if (calan && calan.ad === ad) { istenen = ad; return Promise.resolve(); }
    muzikSus(.6); istenen = ad; const p = PARCA[ad];
    if (!tampon || tampon.ad !== ad) tampon = { ad, soz: indir(new URL(p.dosya || ad + '.mp3', KOK).href) };
    const b = tampon;
    return b.soz.then((t) => {
      if (istenen !== ad || (calan && calan.ad === ad)) return;            // bu arada başka parça istendiyse ya da müzik kapandıysa
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = t; s.loop = true;
      if (p.sure) { s.loopStart = .2; s.loopEnd = .2 + p.sure; } else [s.loopStart, s.loopEnd] = sinir(t);
      g.gain.value = 0; kay(g.gain, MUZIK * (p.duzey || 1), .12); s.connect(g); g.connect(n.suzgec); s.start(c.currentTime + .02, p.sure ? .4 : s.loopStart); calan = { ad, s, g };
    }).catch(() => { if (tampon === b) tampon = null; });
  }
  // rehberin parçasında baştaki ve sondaki sessiz dolguyu döngüden çıkar (muzik.js ile aynı yol)
  function sinir(t) { const d = t.getChannelData(0), m = Math.floor(t.sampleRate * .15); let a = 0, b = d.length - 1; while (a < m && Math.abs(d[a]) < 1e-4) a++; while (b > d.length - m && Math.abs(d[b]) < 1e-4) b--; return [a / t.sampleRate, (b + 1) / t.sampleRate]; }
  const suz = (hz, s) => { if (n) { n.suzgec.frequency.cancelScheduledValues(c.currentTime); kay(n.suzgec.frequency, hz, s); } };

  return {
    PARCA, hazirla, cal, muzikAcik, acik: () => sesAcik, secim: () => secim, parcaSec,
    // uçuş başlıyor: menünün müziği susar, parkurun parçası perde arkasından gelir; ilk kapıda perde açılır (basla)
    ucus(parkur) {
      clearTimeout(dinleniyor); dinleniyor = 0; site(true); if (!uyan()) return; ucusta = true; acikMi = false; hazirla(); uzunSus(); this.parkur = parkur;
      if (muzikAcik()) muzikCal(parcaSec(parkur)); suz(650, .15);
    },
    basla() { if (!acikMi) { acikMi = true; suz(20000, .18); } },
    // geri sarma: müzik bir an suyun altına iner
    dal(sn) { if (!c || !acikMi) return; const f = n.suzgec.frequency, t = c.currentTime; f.cancelScheduledValues(t); f.setTargetAtTime(500, t, .04); f.setTargetAtTime(20000, t + sn, .15); },
    sonuc() { ucusta = true; if (c) { this.sus(); suz(900, .5); } },
    menu() { ucusta = false; if (c) { this.sus(); uzunSus(); muzikSus(.8); uyut(1.5); } site(false); },
    // her karede: motor sesi gazla, rüzgâr hızla değişir. Motor eskisinin yaklaşık yüzde 40'ı kadar duyulur; oyun müziğin önüne geçmesin.
    guncelle(u, f, ucuyor) {
      if (!c || !u) return; const g = u.kirik ? 0 : u.gaz, hz = 90 + 520 * g * (5 / Math.max(2, f.t.pervaneCap)), v = u.kirik ? 0 : u.hiz.length(), a = sesAcik && ucuyor && !u.kirik;
      kay(n.o1.frequency, hz, .04); kay(n.o2.frequency, hz * 1.5, .04); kay(n.kMotor.gain, a ? .008 + .02 * g : 0, .08);
      kay(n.ruzgar.frequency, 280 + 70 * v, .12); kay(n.kRuzgar.gain, a ? Math.min(.08, .00022 * v * v) + (u.turbo > 0 ? .03 : 0) : 0, .12);
    },
    sus() { if (c) { kay(n.kMotor.gain, 0, .05); kay(n.kRuzgar.gain, 0, .05); } },
    sesAyar(v) { sesAcik = v; depo('fpvYaris.ses', String(v)); if (v) { if (uyan()) hazirla(); } else { this.sus(); uzunSus(); } },
    muzikAyar(v) { depo('site-muzik', v ? '1' : '0'); if (!uyan()) return; if (v) { muzikCal(parcaSec(this.parkur)); if (acikMi) suz(20000, .1); } else muzikSus(.5); },
    // menüden parça seçimi: seçilen parça on saniye dinletilir, sonra menünün müziği geri gelir
    muzikSec(ad, dinlet) {
      secim = PARCA[ad] ? ad : 'oto'; depo('fpvYaris.muzik', secim); clearTimeout(dinleniyor); dinleniyor = 0;
      const bitir = () => { dinleniyor = 0; if (!ucusta) { muzikSus(.8); uyut(1.5); site(false); } };
      if (!dinlet || secim === 'oto' || !muzikAcik()) { if (calan && !ucusta) bitir(); return; }
      site(true); if (!uyan()) return; suz(20000, .02); dinleniyor = setTimeout(bitir, 30000);
      muzikCal(secim).then(() => { if (!dinleniyor || istenen !== secim) return; clearTimeout(dinleniyor); dinleniyor = setTimeout(bitir, 10000); });
    },
    // denetim için: ses bağlamı, ana çıkış, çalan parça
    _ic: () => ({ c, n, calan: calan && calan.ad, efekt: !!efekt, kayma }),
  };
})();
