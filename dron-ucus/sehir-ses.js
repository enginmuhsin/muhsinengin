/* Şehir sesi (öğretmen isteği, Aralık 2026: "dron sesi gitti ama şehir çok sessiz kaldı; insan, araba, korna ekle").
   Hiçbir kayıt kullanılmaz: bütün sesler tarayıcıda, Web Audio ile sentezlenir (telif yok, indirme yok).
   Bir film sahnesindeki "ortam sesi" gibi düşün: tek tek fark edilmez ama yoksa sahne cansız kalır.
   Katmanlar:
     • trafik uğultusu: uzaktaki caddelerin alçak, boğuk gürültüsü (kahverengi gürültü + alçak geçiren süzgeç)
     • geçen arabalar: en yakın üç arabanın lastik ve motor sesi, arabayla birlikte uzayda gezer (PannerNode)
     • insan uğultusu: meydan, park ve hastane önünde kalabalığın anlaşılmayan mırıltısı (ünlü formantlarıyla
       süzülmüş gürültüden üretilmiş heceler)
     • kuşlar: gündüz Gençlik Parkı'nda ara sıra cıvıltı
     • kornalar: sürücü yolu kapatan drona korna çalar; şehirde arada bir uzaktan korna duyulur
   Seviye kuralları: ses düğmesine (açık / kısık / kapalı) uyar; yükseldikçe ve şehirden uzaklaştıkça azalır,
   akşam trafik ve kalabalık seyrelir, bina içinde boğuklaşır, ezan ve hutbe sırasında kısılır.
   Ana betik: SEHIR_SES.kur(ctx) (ilk dokunuşta), SEHIR_SES.adim(kamera, seviye, durum), SEHIR_SES.sus(). */
(function () {
  'use strict';
  const S = {};
  let A = null;   // ses düğümleri
  const rastgele = (a, b) => a + Math.random() * (b - a);

  // kahverengi gürültü (uzak trafik): beyaz gürültünün birikimi, alçak frekanslar ağır basar
  function kahverengi(c, sn) {
    const n = Math.floor(c.sampleRate * sn), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let son = 0;
    for (let i = 0; i < n; i++) { son = (son + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = son * 3.2; }
    // döngü ekleminde tık olmasın: baştan ve sondan 50 ms yumuşak geçiş
    const k = Math.floor(c.sampleRate * 0.05); for (let i = 0; i < k; i++) { const f = i / k; d[i] *= f; d[n - 1 - i] *= f; }
    return b;
  }
  function pembe(c, sn) {
    const n = Math.floor(c.sampleRate * sn), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + 0.029 * w; b1 = 0.985 * b1 + 0.032 * w; b2 = 0.95 * b2 + 0.048 * w; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.8; }
    const k = Math.floor(c.sampleRate * 0.05); for (let i = 0; i < k; i++) { const f = i / k; d[i] *= f; d[n - 1 - i] *= f; }
    return b;
  }
  /* Kalabalık mırıltısı: her "konuşmacı" hecelerden oluşan cümleler kurar. Hece = gürültünün iki formant
     (ağız boşluğunun rezonansı) süzgecinden geçmiş hâli; a, e, ı, i, o, ö, u, ü ünlülerinin yaklaşık F1/F2 değerleri.
     Birkaç konuşmacı üst üste binince sözcükleri seçilemeyen, tanıdık bir kalabalık uğultusu çıkar. */
  function mirilti(c, sn, kisi) {
    const R = c.sampleRate, n = Math.floor(R * sn), b = c.createBuffer(1, n, R), d = b.getChannelData(0);
    const UNLU = [[730, 1200], [530, 1850], [450, 1450], [300, 2250], [520, 900], [430, 1600], [330, 800], [300, 1750]];
    const bq = (f, Q) => { const w = 2 * Math.PI * f / R, al = Math.sin(w) / (2 * Q), a0 = 1 + al; return { b0: al / a0, b2: -al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 }; };
    const uygula = (s, x) => { const y = s.b0 * x + s.b2 * s.x2 - s.a1 * s.y1 - s.a2 * s.y2; s.x2 = s.x1; s.x1 = x; s.y2 = s.y1; s.y1 = y; return y; };
    for (let k = 0; k < kisi; k++) {
      const perde = rastgele(0.8, 1.25);   // ses rengi: kadın, erkek, çocuk farkı
      let i = Math.floor(rastgele(0, R * 0.8));
      while (i < n) {
        const hece = Math.floor(rastgele(2, 9));   // bir söz öbeği, sonra kısa sessizlik
        for (let h = 0; h < hece && i < n; h++) {
          const L = Math.floor(R * rastgele(0.11, 0.24)), [F1, F2] = UNLU[Math.floor(Math.random() * UNLU.length)];
          const s1 = bq(F1 * perde, 6), s2 = bq(F2 * perde, 8), g = rastgele(0.5, 1);
          for (let j = 0; j < L && i < n; j++, i++) {
            const e = Math.sin(Math.PI * j / L), x = Math.random() * 2 - 1;
            d[i] += (uygula(s1, x) * 1.0 + uygula(s2, x) * 0.55) * e * e * g;
          }
        }
        i += Math.floor(R * rastgele(0.25, 1.1));
      }
    }
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]));
    const kz = Math.floor(R * 0.08);
    for (let i = 0; i < n; i++) { d[i] /= m || 1; if (i < kz) d[i] *= i / kz; if (i > n - kz) d[i] *= (n - i) / kz; }
    return b;
  }
  function dongu(c, buf, hedef, ofset) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(hedef); s.start(0, ofset || 0); return s; }
  function konumla(p, x, y, z, t) {
    if (p.positionX) { p.positionX.setTargetAtTime(x, t, 0.06); p.positionY.setTargetAtTime(y, t, 0.06); p.positionZ.setTargetAtTime(z, t, 0.06); }
    else p.setPosition(x, y, z);
  }
  function panner(c, ref, maks) {
    const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.maxDistance = maks; p.rolloffFactor = 1.2;
    return p;
  }

  S.kur = function (c) {
    if (A || !c) return;
    try {
      const ana = c.createGain(); ana.gain.value = 0;                     // genel şehir seviyesi
      const ic = c.createBiquadFilter(); ic.type = 'lowpass'; ic.frequency.value = 12000; ic.Q.value = 0.4;   // bina içinde boğuklaşır
      ana.connect(ic); ic.connect(c.destination);
      // 1) uzak trafik uğultusu
      const kb = kahverengi(c, 6), pb = pembe(c, 5);
      const ugK = c.createGain(); ugK.gain.value = 0; const ugF = c.createBiquadFilter(); ugF.type = 'lowpass'; ugF.frequency.value = 320; ugF.Q.value = 0.3;
      dongu(c, kb, ugF); ugF.connect(ugK); ugK.connect(ana);
      // 2) geçen arabalar: üç yuva
      const yuva = [];
      for (let k = 0; k < 3; k++) {
        const g = c.createGain(); g.gain.value = 0;
        const bant = c.createBiquadFilter(); bant.type = 'bandpass'; bant.frequency.value = 520; bant.Q.value = 0.6;
        const mot = c.createOscillator(); mot.type = 'sawtooth'; mot.frequency.value = 48 + k * 7;
        const motF = c.createBiquadFilter(); motF.type = 'lowpass'; motF.frequency.value = 140; const motK = c.createGain(); motK.gain.value = 0.18;
        const p = panner(c, 5, 400);
        dongu(c, pb, bant, k * 1.3); bant.connect(g); mot.connect(motF); motF.connect(motK); motK.connect(g); mot.start();
        g.connect(p); p.connect(ana);
        yuva.push({ g, p, bant, mot });
      }
      // 3) insan uğultusu: iki ayrı döngü (biri yakın-cıvıl, biri uzak-boğuk)
      const m1 = mirilti(c, 7, 7), m2 = mirilti(c, 9, 12);
      const kalK = c.createGain(); kalK.gain.value = 0;
      const kalF = c.createBiquadFilter(); kalF.type = 'lowpass'; kalF.frequency.value = 2600; kalF.Q.value = 0.5;
      const kalU = c.createGain(); kalU.gain.value = 0.6;
      dongu(c, m1, kalF); dongu(c, m2, kalU, 2.1); kalU.connect(kalF); kalF.connect(kalK); kalK.connect(ana);
      // 4) kuşlar ve 5) kornalar anlık çalınır (adim içinde zamanlanır)
      const olay = c.createGain(); olay.gain.value = 1; olay.connect(ana);
      A = { c, ana, ic, ugK, yuva, kalK, olay, sonKorna: 0, sonKus: 0, kusSira: 0, acik: false };
    } catch (e) { A = null; }
  };

  // korna: iki kare dalga (yaklaşık sol ve si), hafif süzülmüş; uzun korna sürücünün sabrının tükendiğini anlatır
  function kornaCal(x, z, uzun, guc) {
    if (!A || !A.acik) return;
    const c = A.c, t = c.currentTime + 0.02, sure = uzun ? 0.9 : 0.28;
    const p = panner(c, 6, 500); konumla(p, x, 1.2, z, t - 0.02);
    const g = c.createGain(); g.gain.value = 0;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; f.Q.value = 0.7;
    g.connect(f); f.connect(p); p.connect(A.olay);
    const tonlar = [];
    const ikili = uzun ? [[0, sure]] : [[0, sure], [sure + 0.12, sure]];   // kısa uyarı: "dıt dıt"
    for (const [bas, s] of ikili) for (const fr of [392, 494]) {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr * rastgele(0.98, 1.02); o.connect(g); o.start(t + bas); o.stop(t + bas + s + 0.05); tonlar.push(o);
      g.gain.setValueAtTime(0, t + bas); g.gain.linearRampToValueAtTime(0.05 * guc, t + bas + 0.02); g.gain.setValueAtTime(0.05 * guc, t + bas + s - 0.03); g.gain.linearRampToValueAtTime(0, t + bas + s);
    }
    tonlar[tonlar.length - 1].onended = () => { try { p.disconnect(); } catch (e) { } };
  }
  S.korna = (x, z, uzun) => kornaCal(x, z, uzun, 1);

  // kuş cıvıltısı: hızla yükselip inen kısa ıslıklar (2-5 tane)
  function kusCal(x, y, z) {
    const c = A.c, t0 = c.currentTime + 0.02, p = panner(c, 4, 120); konumla(p, x, y, z, t0 - 0.02);
    const g = c.createGain(); g.gain.value = 0; g.connect(p); p.connect(A.olay);
    const tur = Math.floor(Math.random() * 3), adet = 2 + Math.floor(Math.random() * 4);
    let t = t0, son = null;
    for (let i = 0; i < adet; i++) {
      const o = c.createOscillator(); o.type = 'sine';
      const f0 = [3200, 4200, 2600][tur] * rastgele(0.92, 1.08), s = rastgele(0.06, 0.13);
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (tur === 2 ? 0.7 : 1.45), t + s);
      o.connect(g); o.start(t); o.stop(t + s + 0.02); son = o;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.015); g.gain.linearRampToValueAtTime(0, t + s);
      t += s + rastgele(0.04, 0.12);
    }
    if (son) son.onended = () => { try { p.disconnect(); } catch (e) { } };
  }

  S.sus = function () { if (A) { A.acik = false; A.ana.gain.setTargetAtTime(0, A.c.currentTime, 0.15); } };

  /* her kare: kamera = dinleyici. durum: { icMekan, gece, sessiz } ; seviye: ses düğmesi (1 / 0,4 / 0) */
  S.adim = function (kamera, seviye, durum) {
    if (!A || !window.SEHIR || !SEHIR.icinde) return;
    const c = A.c, t = c.currentTime, L = c.listener, p = kamera.position;
    if ((window.ISTANBUL && ISTANBUL.etkin) || seviye <= 0) { S.sus(); return; }
    A.acik = true;
    // dinleyici kameradır: konum ve bakış yönü
    const ileri = kamera.getWorldDirection ? kamera.getWorldDirection(new THREE.Vector3()) : { x: 0, y: 0, z: -1 };
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.05); L.positionY.setTargetAtTime(p.y, t, 0.05); L.positionZ.setTargetAtTime(p.z, t, 0.05);
      L.forwardX.setTargetAtTime(ileri.x, t, 0.05); L.forwardY.setTargetAtTime(ileri.y, t, 0.05); L.forwardZ.setTargetAtTime(ileri.z, t, 0.05);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(ileri.x, ileri.y, ileri.z, 0, 1, 0); }
    // şehre yakınlık (sınırın 90 m dışına kadar azalarak) ve yükseklik
    let yakin = 0;
    for (const pay of [0, 30, 60, 90]) if (SEHIR.icinde(p.x, p.z, pay)) { yakin = 1 - pay / 120; break; }
    const yuk = 1 / (1 + Math.max(0, p.y - 8) / 30);
    const gece = durum.gece, ic = durum.icMekan;
    A.ana.gain.setTargetAtTime(seviye * (durum.sessiz ? 0.5 : 1) * (ic ? 0.55 : 1), t, 0.3);
    A.ic.frequency.setTargetAtTime(ic ? 650 : 12000, t, 0.2);
    // arabalar: en yakın üçü yuvalara (hızla orantılı ses), geri kalanlar uzak uğultuya
    const yak = SEHIR.yakinArabalar ? SEHIR.yakinArabalar(p.x, p.z, 12) : [];
    let ugultu = 0;
    yak.forEach((a, i) => {
      const hiz = Math.min(1, a.v / 10);
      if (i < 3) {
        const y = A.yuva[i]; konumla(y.p, a.x, 0.6, a.z, t);
        y.g.gain.setTargetAtTime(0.08 * (0.15 + hiz) * (gece ? 0.8 : 1), t, 0.12);
        y.bant.frequency.setTargetAtTime(380 + 420 * hiz, t, 0.2); y.mot.frequency.setTargetAtTime(42 + 30 * hiz + i * 5, t, 0.2);
      } else ugultu += hiz / (1 + (a.d * a.d) / 900);
    });
    A.ugK.gain.setTargetAtTime((0.007 * yakin * yakin + 0.007 * Math.min(1.5, ugultu)) * (gece ? 0.6 : 1) * (0.5 + 0.5 * yuk), t, 0.4);
    // kalabalık: meydan, park, hastane önü ve dükkânlı caddeler
    let kal = 0.12 * yakin;   // kaldırımlarda dağınık yayalar
    const nokta = (o, r, k) => { if (o) kal += k * Math.max(0, 1 - Math.hypot(p.x - o.x, p.z - o.z) / r); };
    nokta(SEHIR.meydan, 60, 1); nokta(SEHIR.park, 55, 0.7); nokta({ x: 80, z: 72 }, 40, 0.5);
    A.kalK.gain.setTargetAtTime(0.024 * Math.min(1.2, kal) * yakin * yuk * (gece ? 0.35 : 1), t, 0.5);
    // kuşlar: gündüz parkta, birkaç saniyede bir
    if (!gece && SEHIR.park && t > A.sonKus) {
      const pk = SEHIR.park, d = Math.hypot(p.x - pk.x, p.z - pk.z);
      A.sonKus = t + rastgele(1.5, 5);
      if (d < 70) kusCal(pk.x + rastgele(-14, 14), rastgele(3, 7), pk.z + rastgele(-14, 14));
    }
    // uzaktan korna: şehirde arada bir (25-50 saniyede bir), sessiz bir hatırlatma
    if (yakin > 0.5 && t > A.sonKorna) {
      if (A.sonKorna > 0 && yak.length > 4) { const a = yak[4 + Math.floor(Math.random() * Math.min(8, yak.length - 4))] || yak[yak.length - 1]; kornaCal(a.x, a.z, false, 0.5); }
      A.sonKorna = t + rastgele(25, 50);
    }
  };
  S._ic = () => A;   // test için
  S.yardim = { kahverengi, pembe, dongu, konumla, panner, rastgele };   // istanbul-ses.js de kullanır
  window.SEHIR_SES = S;
})();
