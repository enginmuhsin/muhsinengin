/* Boğaz sesi (öğretmen sorusu, Aralık 2026: "boğazdaki gemi, vapur, martı sesleri var değil mi?").
   Maket İstanbul haritasında (?harita=istanbul) çalışır. sehir-ses.js gibi hiçbir kayıt kullanılmaz: hepsi
   Web Audio ile sentezlenir. Bir deniz kenarında gözlerini kapatınca duyduklarını düşün:
     • dalgalar: kıyıya vuran şıpırtı (yakın) ve açıkta yavaş kabarıp inen deniz uğultusu
     • rüzgâr: yükseldikçe ve köprülerin üstünde güçlenen uğultu
     • vapurlar: en yakın iki vapurun dizel motoru (pistonların tok vuruşu); iskeleden kalkarken ve yanaşırken düdük
     • gemiler: tanker ve konteyner gemilerinin derin motor homurtusu; arada bir uzun, kalın gemi düdüğü
     • martılar: kuşların bulunduğu yerden gelen çığlıklar (vapurların peşindekiler daha geveze)
     • kıyı: karada yamaçların üstünde hafif şehir uğultusu
   Seviye kuralları sehir-ses.js ile aynı: ses düğmesine uyar, dron sesini bastırmaz, akşam martılar susar. */
(function () {
  'use strict';
  const S = {};
  let A = null;
  const etkin = () => !!(window.ISTANBUL && ISTANBUL.etkin);

  S.kur = function (c) {
    if (A || !c || !etkin() || !window.SEHIR_SES || !SEHIR_SES.yardim) return;
    const { kahverengi, pembe, dongu } = SEHIR_SES.yardim;
    try {
      const ana = c.createGain(); ana.gain.value = 0; ana.connect(c.destination);
      const pb = pembe(c, 6), kb = kahverengi(c, 7);
      // dalga: açık deniz uğultusu (kabarıp inen) + kıyı şıpırtısı (bant geçiren gürültü, düzensiz)
      const acikF = c.createBiquadFilter(); acikF.type = 'lowpass'; acikF.frequency.value = 520; acikF.Q.value = 0.4;
      const acikK = c.createGain(); acikK.gain.value = 0; const kabar = c.createGain(); kabar.gain.value = 0.7;
      const lfo = c.createOscillator(), lfoK = c.createGain(); lfo.frequency.value = 0.11; lfoK.gain.value = 0.3; lfo.connect(lfoK); lfoK.connect(kabar.gain); lfo.start();
      dongu(c, pb, acikF); acikF.connect(kabar); kabar.connect(acikK); acikK.connect(ana);
      const kiyiF = c.createBiquadFilter(); kiyiF.type = 'bandpass'; kiyiF.frequency.value = 1300; kiyiF.Q.value = 0.7;
      const kiyiK = c.createGain(); kiyiK.gain.value = 0; const sip = c.createGain(); sip.gain.value = 0;
      dongu(c, pb, kiyiF, 2.4); kiyiF.connect(sip); sip.connect(kiyiK); kiyiK.connect(ana);
      // rüzgâr: süzgeç frekansı ve şiddeti yavaşça dalgalanır
      const ruzF = c.createBiquadFilter(); ruzF.type = 'bandpass'; ruzF.frequency.value = 380; ruzF.Q.value = 1.1;
      const ruzK = c.createGain(); ruzK.gain.value = 0;
      dongu(c, pb, ruzF, 4.1); ruzF.connect(ruzK); ruzK.connect(ana);
      // kıyı şehri: uzak uğultu
      const sehF = c.createBiquadFilter(); sehF.type = 'lowpass'; sehF.frequency.value = 300; const sehK = c.createGain(); sehK.gain.value = 0;
      dongu(c, kb, sehF); sehF.connect(sehK); sehK.connect(ana);
      // motorlar: iki vapur yuvası + bir gemi yuvası (tok vuruşlu dizel: testere dişi, vuruş hızında genlik)
      const motor = (taban, vurus, ref) => {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = taban;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; f.Q.value = 0.8;
        const v = c.createGain(); v.gain.value = 0.6; const vl = c.createOscillator(), vk = c.createGain(); vl.frequency.value = vurus; vk.gain.value = 0.4; vl.connect(vk); vk.connect(v.gain);
        const g = c.createGain(); g.gain.value = 0; const p = SEHIR_SES.yardim.panner(c, ref, 3000);
        o.connect(f); f.connect(v); v.connect(g); g.connect(p); p.connect(ana); o.start(); vl.start();
        return { o, vl, g, p };
      };
      const vapur = [motor(44, 6.5, 12), motor(47, 7.1, 12)], gemi = motor(29, 3.2, 35);
      const olay = c.createGain(); olay.gain.value = 1; olay.connect(ana);
      A = { c, ana, acikK, kiyiK, sip, ruzF, ruzK, sehK, vapur, gemi, olay, bekle: new Map(), sonGemi: 0, sonMarti: 0, sonSip: 0 };
    } catch (e) { A = null; }
  };

  // düdük: vapur iki tonlu ve kısa-uzun; gemi tek, kalın ve uzun. Hafif titreşimli (gerçek düdükte buhar/hava dalgalanır)
  function duduk(x, z, tur) {
    if (!A) return;
    const c = A.c, t = c.currentTime + 0.03, Y = SEHIR_SES.yardim;
    const gemiMi = tur === 'gemi', sure = gemiMi ? 2.8 : 1.5, ref = gemiMi ? 60 : 30;
    const p = Y.panner(c, ref, 3000); Y.konumla(p, x, 6, z, t - 0.03);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = gemiMi ? 700 : 1400; f.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 0; g.connect(f); f.connect(p); p.connect(A.olay);
    const tonlar = gemiMi ? [110, 165] : [233, 294];
    const vib = c.createOscillator(), vibK = c.createGain(); vib.frequency.value = 5.5; vibK.gain.value = gemiMi ? 0.8 : 1.6; vib.connect(vibK); vib.start(t); vib.stop(t + sure + 0.3);
    let son = null;
    for (const fr of tonlar) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; vibK.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + sure + 0.3); son = o; }
    const tepe = gemiMi ? 0.05 : 0.04;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(tepe, t + 0.18); g.gain.setValueAtTime(tepe, t + sure - 0.25); g.gain.linearRampToValueAtTime(0, t + sure);
    son.onended = () => { try { p.disconnect(); } catch (e) { } };
  }
  // martı çığlığı: tiz, burundan gelen "kyaa", 1-4 kez; ilk hece uzun, sonrakiler kısa ("kyaa-ha-ha")
  function marti(x, y, z) {
    const c = A.c, Y = SEHIR_SES.yardim, t0 = c.currentTime + 0.02;
    const p = Y.panner(c, 3, 200); Y.konumla(p, x, y, z, t0 - 0.02);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 2.2;
    const g = c.createGain(); g.gain.value = 0; g.connect(f); f.connect(p); p.connect(A.olay);
    const adet = 1 + Math.floor(Math.random() * 4), f0 = Y.rastgele(950, 1250);
    let t = t0, son = null;
    for (let i = 0; i < adet; i++) {
      const s = i === 0 ? Y.rastgele(0.35, 0.55) : Y.rastgele(0.12, 0.2), o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0 * 0.85, t); o.frequency.linearRampToValueAtTime(f0 * 1.35, t + s * 0.3); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + s);
      o.connect(g); o.start(t); o.stop(t + s + 0.02); son = o;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.03); g.gain.linearRampToValueAtTime(0.018, t + s * 0.6); g.gain.linearRampToValueAtTime(0, t + s);
      t += s + Y.rastgele(0.05, 0.1);
    }
    son.onended = () => { try { p.disconnect(); } catch (e) { } };
  }

  S.sus = function () { if (A) A.ana.gain.setTargetAtTime(0, A.c.currentTime, 0.15); };

  S.adim = function (kamera, seviye, durum) {
    if (!A || !etkin()) return;
    if (seviye <= 0) { S.sus(); return; }
    const c = A.c, t = c.currentTime, I = ISTANBUL, p = kamera.position, Y = SEHIR_SES.yardim;
    // dinleyici: sehir-ses.js İstanbul'da sustuğu için burada kurulur
    const L = c.listener, ileri = kamera.getWorldDirection(new THREE.Vector3());
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.05); L.positionY.setTargetAtTime(p.y, t, 0.05); L.positionZ.setTargetAtTime(p.z, t, 0.05);
      L.forwardX.setTargetAtTime(ileri.x, t, 0.05); L.forwardY.setTargetAtTime(ileri.y, t, 0.05); L.forwardZ.setTargetAtTime(ileri.z, t, 0.05);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(ileri.x, ileri.y, ileri.z, 0, 1, 0); }
    A.ana.gain.setTargetAtTime(seviye * (durum.sessiz ? 0.5 : 1), t, 0.3);
    const zy = I.zemin(p.x, p.z), suda = zy.su, kiyi = Math.min(400, I.uzak ? I.uzak(p.x, p.z) : 50), h = Math.max(0, p.y - zy.y);
    const alcak = 1 / (1 + h / 18);
    // dalgalar: kıyıya yakınken şıpırtı, açıkta uğultu; karada kıyıdan uzaklaştıkça azalır
    const kiyiYakin = 1 / (1 + kiyi / (suda ? 10 : 18));
    A.acikK.gain.setTargetAtTime((suda ? 0.009 : 0.005 * kiyiYakin) * (0.35 + 0.65 * alcak), t, 0.6);
    A.kiyiK.gain.setTargetAtTime(0.03 * kiyiYakin * alcak, t, 0.4);
    if (t > A.sonSip) {   // düzensiz şıpırtı: kısa kabarmalar
      const s = Y.rastgele(0.6, 1.8); A.sip.gain.setTargetAtTime(Y.rastgele(0.4, 1), t, 0.12); A.sip.gain.setTargetAtTime(0.15, t + s * 0.5, 0.35); A.sonSip = t + s;
    }
    // rüzgâr: 25 m'den sonra artar
    const ruz = Math.min(1, Math.max(0, (p.y - 25) / 90));
    A.ruzK.gain.setTargetAtTime(0.004 + 0.022 * ruz, t, 0.8);
    A.ruzF.frequency.setTargetAtTime(300 + 220 * Math.sin(t * 0.23) + 160 * Math.sin(t * 0.61), t, 0.5);
    // kıyı şehri
    A.sehK.gain.setTargetAtTime((suda ? 0.004 : 0.012) * (durum.gece ? 0.6 : 1) * (0.5 + 0.5 * alcak), t, 0.8);
    // tekneler
    const D = window.IST_DENIZ; if (!D || !D.TEKNE) return;
    const uzak = (o) => Math.hypot(o.x - p.x, o.z - p.z);
    const vapurlar = D.TEKNE.filter((o) => o.tip === 'vapur').sort((a, b) => uzak(a) - uzak(b));
    vapurlar.slice(0, 2).forEach((v, i) => {
      const y = A.vapur[i], hiz = Math.min(1, (v.hiz || 0) / 3.2);
      Y.konumla(y.p, v.x, 1, v.z, t); y.g.gain.setTargetAtTime(0.035 * (0.3 + 0.7 * hiz), t, 0.4);
      y.vl.frequency.setTargetAtTime(4.5 + 3 * hiz, t, 0.5); y.o.frequency.setTargetAtTime(40 + 9 * hiz + i * 3, t, 0.5);
    });
    const gemiler = D.TEKNE.filter((o) => o.tip === 'tanker' || o.tip === 'konteyner').sort((a, b) => uzak(a) - uzak(b));
    if (gemiler[0]) { Y.konumla(A.gemi.p, gemiler[0].x, 2, gemiler[0].z, t); A.gemi.g.gain.setTargetAtTime(0.03, t, 0.5); }
    // vapur düdüğü: iskeleden kalkış ve iskeleye yanaşma anında (600 m içindekiler)
    for (const v of vapurlar) {
      const once = A.bekle.get(v) || 0, simdi = v.bekle > 0 ? 1 : 0;
      if (once !== simdi && uzak(v) < 600) duduk(v.x, v.z, 'vapur');
      A.bekle.set(v, simdi);
    }
    // gemi düdüğü: 50-110 saniyede bir, en yakın gemilerden biri
    if (t > A.sonGemi) { if (A.sonGemi > 0 && gemiler.length && uzak(gemiler[0]) < 900) { const g = gemiler[Math.floor(Math.random() * Math.min(3, gemiler.length))]; duduk(g.x, g.z, 'gemi'); } A.sonGemi = t + Y.rastgele(50, 110); }
    // martılar: dinleyiciye yakın bir kuş arada bir bağırır (gündüz)
    if (!durum.gece && D.KUS && t > A.sonMarti) {
      let en = null, ed = 1e9;
      for (const k of D.KUS) { if (k.x === undefined) continue; const d = Math.hypot(k.x - p.x, k.yy - p.y, k.z - p.z); if (d < ed && Math.random() < 0.5) { ed = d; en = k; } }
      if (en && ed < 90) marti(en.x, en.yy, en.z);
      A.sonMarti = t + (ed < 30 ? Y.rastgele(0.8, 2.5) : Y.rastgele(2.5, 6));
    }
  };
  S._ic = () => A;   // test için
  window.ISTANBUL_SES = S;
})();
