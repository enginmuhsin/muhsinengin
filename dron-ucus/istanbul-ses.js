/* Boğaz sesi (öğretmen sorusu, Aralık 2026: "boğazdaki gemi, vapur, martı sesleri var değil mi?").
   Maket İstanbul haritasında (?harita=istanbul) çalışır. Öğretmen ilk sentez denemesini beğenmedi ("ses olmamış");
   kıyı, kalabalık ve kuş sesleri artık gerçek kayıt (öğretmenin seçtiği Pixabay "freesound_community" kayıtları,
   dron-ucus/ses/). Motor ve düdükler sentez. Bir deniz kenarında gözlerini kapatınca duyduklarını düşün:
     • kıyı: Beşiktaş kıyısından gerçek ortam kaydı (deniz, iskele, insanlar); kıyıya yaklaştıkça açılır
     • kara: yamaçlarda kalabalık ve kuş sesi (kayıt)
     • rüzgâr: yükseldikçe ve köprülerin üstünde güçlenen uğultu
     • vapurlar: en yakın iki vapurun dizel motoru (pistonların tok vuruşu); iskeleden kalkarken ve yanaşırken düdük
     • gemiler: tanker ve konteyner gemilerinin derin motor homurtusu; arada bir uzun, kalın gemi düdüğü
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
      const pb = pembe(c, 6);
      // kayıtlar: kıyı (Beşiktaş), kara (kalabalık), kuşlar; uzaklaştıkça tizleri azalır
      const kat = (ad) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 8000; const k = c.createGain(); k.gain.value = 0; f.connect(k); k.connect(ana); SEHIR_SES.yardim.kayitDongu(c, ad, f); return { f, k }; };
      const kiyi = kat('kiyi-besiktas'), kara = kat('kalabalik'), kus = kat('kuslar');
      // rüzgâr: süzgeç frekansı ve şiddeti yavaşça dalgalanır
      const ruzF = c.createBiquadFilter(); ruzF.type = 'bandpass'; ruzF.frequency.value = 380; ruzF.Q.value = 1.1;
      const ruzK = c.createGain(); ruzK.gain.value = 0;
      dongu(c, pb, ruzF, 4.1); ruzF.connect(ruzK); ruzK.connect(ana);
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
      A = { c, ana, kiyi, kara, kus, ruzF, ruzK, vapur, gemi, olay, bekle: new Map(), sonGemi: 0 };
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
    const zy = I.zemin(p.x, p.z), suda = zy.su, kiyi = Math.max(0, Math.min(400, I.uzak ? Math.abs(I.uzak(p.x, p.z)) : 50)), h = Math.max(0, p.y - zy.y);
    const alcak = 1 / (1 + h / 18);
    // kıyı kaydı: kıyıya yakın ve alçakta en güçlü; açık denizde ve yükseklerde azalır, tizleri kısılır
    const kiyiYakin = 1 / (1 + kiyi / (suda ? 40 : 25));
    A.kiyi.k.gain.setTargetAtTime(0.17 * kiyiYakin * (0.25 + 0.75 * alcak) * (durum.gece ? 0.7 : 1), t, 0.6);
    A.kiyi.f.frequency.setTargetAtTime(1200 + 6800 * kiyiYakin * alcak, t, 0.5);
    // karada: kıyıdan içeri girdikçe kalabalık ve kuşlar (gündüz)
    const ic = suda ? 0 : Math.min(1, kiyi / 60);
    A.kara.k.gain.setTargetAtTime(0.08 * ic * alcak * (durum.gece ? 0.3 : 1), t, 0.6);
    A.kus.k.gain.setTargetAtTime(durum.gece ? 0 : 0.12 * ic * (0.4 + 0.6 * alcak), t, 1.2);
    // rüzgâr: 25 m'den sonra artar
    const ruz = Math.min(1, Math.max(0, (p.y - 25) / 90));
    A.ruzK.gain.setTargetAtTime(0.004 + 0.022 * ruz, t, 0.8);
    A.ruzF.frequency.setTargetAtTime(380 + 170 * Math.sin(t * 0.23) + 110 * Math.sin(t * 0.61), t, 0.5);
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
  };
  /* taşıtlar (16 Ara 2026): kondun diye korna çalan taksi ve otobüs; tramvayda durak gongu ve kapı uyarısı. Hepsi sentez. */
  function kisa(x, y, z, tonlar, tur, dilimler, tepe, ref) {
    if (!A) return;
    const c = A.c, t = c.currentTime + 0.02, Y = SEHIR_SES.yardim, son = dilimler[dilimler.length - 1][1];
    const p = Y.panner(c, ref, 2000); Y.konumla(p, x, y, z, t - 0.02);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
    const g = c.createGain(); g.gain.value = 0; g.connect(f); f.connect(p); p.connect(A.olay);
    for (const [fr, a, b] of tonlar) { const o = c.createOscillator(); o.type = tur; o.frequency.value = fr; o.connect(g); o.start(t + (a || 0)); o.stop(t + (b || son) + 0.05); }
    for (const [a, b] of dilimler) { g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(tepe, t + a + 0.02); g.gain.setValueAtTime(tepe, t + Math.max(a + 0.03, b - 0.06)); g.gain.linearRampToValueAtTime(0, t + b); }
    setTimeout(() => { try { p.disconnect(); } catch (e) { } }, (son + 0.5) * 1000);
  }
  S.korna = (x, y, z, kalin) => kisa(x, y, z, kalin ? [[233], [294]] : [[415], [523]], 'square', [[0, 0.16], [0.26, 0.62]], 0.035, 14);   // bip bip
  S.gong = (x, y, z) => kisa(x, y, z, [[784, 0, 0.5], [659, 0.45, 1.3]], 'sine', [[0, 0.45], [0.45, 1.3]], 0.06, 8);   // durak gongu: ding-dong
  S.kapi = (x, y, z) => kisa(x, y, z, [[1046]], 'square', [[0, 0.12], [0.25, 0.37], [0.5, 0.62]], 0.02, 8);   // kapılar kapanıyor: bip bip bip
  /* iftar topu (Aralık 2026): sesin gecikmesi gerçekten uygulanır. Ses, ateşten 'gecikme' saniye sonra çalınır
     (gecikme = uzaklık ÷ ses hızı, istanbul-iftar.js hesaplar). Pembe gürültü patlaması ve derin bir gümleme;
     uzaktan gelen seste tizler havada sönümlendiği için uzaklık arttıkça süzgeç kısılır. */
  let topTampon = null;
  S.top = function (x, y, z, gecikme, metre) {
    if (!A) return false;
    const c = A.c, Y = SEHIR_SES.yardim, t = c.currentTime + Math.max(0, gecikme || 0);
    if (!topTampon) topTampon = Y.pembe(c, 3);
    const p = Y.panner(c, 120, 4000); Y.konumla(p, x, y, z, c.currentTime);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(380, 2200 - (metre || 0) * 0.6); f.Q.value = 0.5;
    const g = c.createGain(); g.gain.value = 0; g.connect(f); f.connect(p); p.connect(A.olay);
    const s = c.createBufferSource(); s.buffer = topTampon; s.connect(g); s.start(t); s.stop(t + 2.9);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.012); g.gain.exponentialRampToValueAtTime(0.25, t + 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(34, t + 1.2);
    og.gain.value = 0; o.connect(og); og.connect(p); o.start(t); o.stop(t + 1.6);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.7, t + 0.02); og.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    s.onended = () => { try { p.disconnect(); } catch (e) { } };
    return true;
  };
  S._ic = () => A;   // test için
  window.ISTANBUL_SES = S;
})();
