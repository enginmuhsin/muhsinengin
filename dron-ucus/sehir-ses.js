/* Şehir sesi (öğretmen isteği, Aralık 2026: "dron sesi gitti ama şehir çok sessiz kaldı; insan, araba, korna ekle").
   Trafik ve kornalar tarayıcıda, Web Audio ile sentezlenir. Kalabalık, kuşlar ve camideki Kur'an tilaveti gerçek
   kayıtlardır (öğretmenin seçtiği Pixabay "freesound_community" kayıtları, Pixabay lisansı; dron-ucus/ses/):
   ilk kullanımda indirilir, kesilip döngüye çevrilmiştir.
   Bir film sahnesindeki "ortam sesi" gibi düşün: tek tek fark edilmez ama yoksa sahne cansız kalır.
   Katmanlar:
     • trafik uğultusu: uzaktaki caddelerin alçak, boğuk gürültüsü (kahverengi gürültü + alçak geçiren süzgeç)
     • geçen arabalar: en yakın üç arabanın lastik ve motor sesi, arabayla birlikte uzayda gezer (PannerNode)
     • kalabalık: meydan, park ve hastane önünde insan sesleri (kayıt)
     • kuşlar: gündüz Gençlik Parkı'nda kuş sesi ve yaprak hışırtısı (kayıt, parkın içinden gelir)
     • cami: vakit dışında içeride Kur'an okuyan kişiden tilavet (kayıt); dışarıdan pencerelerden boğuk duyulur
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
  // gerçek kayıt: bir kez indirilir, çözülür ve paylaşılır (İstanbul sesi de kullanır)
  const KAYIT = {};
  function kayit(c, ad) {
    if (!KAYIT[ad]) KAYIT[ad] = fetch(new URL('ses/' + ad + '.mp3', document.baseURI)).then((r) => { if (!r.ok) throw new Error(ad); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, red) => c.decodeAudioData(b, ok, red))).catch(() => { delete KAYIT[ad]; return null; });
    return KAYIT[ad];
  }
  // kaydı döngüde çal: hedef düğüme bağlanır, yüklenince başlar (rastgele bir yerden: iki yerde aynı an duyulmasın)
  function kayitDongu(c, ad, hedef) { kayit(c, ad).then((b) => { if (!b) return; const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(hedef); s.start(0, Math.random() * b.duration); }); }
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
      // 3) kalabalık (kayıt): uzaklaştıkça tizleri azalır
      const kalK = c.createGain(); kalK.gain.value = 0;
      const kalF = c.createBiquadFilter(); kalF.type = 'lowpass'; kalF.frequency.value = 6000; kalF.Q.value = 0.5;
      kalF.connect(kalK); kalK.connect(ana);
      // 4) kuşlar (kayıt): parkın ortasından gelir
      const kusK = c.createGain(); kusK.gain.value = 0; const kusP = panner(c, 18, 300);
      kusK.connect(kusP); kusP.connect(ana);
      // 5) cami: Kur'an okuyan kişiden tilavet (kayıt), içeride net, dışarıda pencerelerden boğuk
      const tilK = c.createGain(); tilK.gain.value = 0; const tilF = c.createBiquadFilter(); tilF.type = 'lowpass'; tilF.frequency.value = 9000;
      const tilP = panner(c, 2.5, 120); tilK.connect(tilF); tilF.connect(tilP); tilP.connect(ana);
      // 6) kornalar anlık çalınır (adim içinde zamanlanır)
      const olay = c.createGain(); olay.gain.value = 1; olay.connect(ana);
      A = { c, ana, ic, ugK, yuva, kalK, kalF, kusK, kusP, tilK, tilF, tilP, olay, yuklu: {}, sonKorna: 0, acik: false };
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
      const hiz = Math.min(1, Math.abs(a.v || 0) / 10);
      if (i < 3) {
        const y = A.yuva[i]; konumla(y.p, a.x, 0.6, a.z, t);
        y.g.gain.setTargetAtTime(0.08 * (0.15 + hiz) * (gece ? 0.8 : 1), t, 0.12);
        y.bant.frequency.setTargetAtTime(380 + 420 * hiz, t, 0.2); y.mot.frequency.setTargetAtTime(42 + 30 * hiz + i * 5, t, 0.2);
      } else ugultu += hiz / (1 + (a.d * a.d) / 900);
    });
    A.ugK.gain.setTargetAtTime((0.007 * yakin * yakin + 0.007 * Math.min(1.5, ugultu)) * (gece ? 0.6 : 1) * (0.5 + 0.5 * yuk), t, 0.4);
    // kayıtlar ilk ihtiyaçta indirilir (şehre yaklaşınca kalabalık ve kuşlar, camiye yaklaşınca tilavet)
    const yukle = (ad, hedef) => { if (!A.yuklu[ad]) { A.yuklu[ad] = true; kayitDongu(c, ad, hedef); } };
    if (yakin > 0) { yukle('kalabalik', A.kalF); yukle('kuslar', A.kusK); }
    // kalabalık: meydan, park, hastane önü ve kaldırımlar
    let kal = 0.12 * yakin;   // kaldırımlarda dağınık yayalar
    const nokta = (o, r, k) => { if (o) kal += k * Math.max(0, 1 - Math.hypot(p.x - o.x, p.z - o.z) / r); };
    nokta(SEHIR.meydan, 60, 1); nokta(SEHIR.park, 55, 0.5); nokta({ x: 80, z: 72 }, 40, 0.5);
    A.kalK.gain.setTargetAtTime(0.075 * Math.min(1.2, kal) * yakin * yuk * (gece ? 0.3 : 1), t, 0.5);
    A.kalF.frequency.setTargetAtTime(1800 + 4200 * Math.min(1, kal), t, 0.5);
    // kuşlar: gündüz parkta
    if (SEHIR.park) { const pk = SEHIR.park; konumla(A.kusP, pk.x, 5, pk.z, t); A.kusK.gain.setTargetAtTime(gece ? 0 : 0.25, t, 1.5); }
    // cami: vakit dışında içeride Kur'an okuyan biri varsa
    const ok = window.CEMAAT && CEMAAT.okuyan, camiUzak = ok ? Math.hypot(p.x - ok.x, p.z - ok.z) : 1e9;
    if (camiUzak < 160) yukle('tilavet', A.tilK);
    if (ok && camiUzak < 160) {
      konumla(A.tilP, ok.x, ok.y, ok.z, t);
      const icerde = !!(window.CAMI && CAMI.icMekan && CAMI.icMekan(p));
      A.tilF.frequency.setTargetAtTime(icerde ? 9000 : 1500, t, 0.3);
      A.tilK.gain.setTargetAtTime((icerde ? 0.9 : 0.45) * (durum.sessiz ? 0 : 1), t, 0.6);
    } else A.tilK.gain.setTargetAtTime(0, t, 0.6);
    // uzaktan korna: şehirde arada bir (25-50 saniyede bir), sessiz bir hatırlatma
    if (yakin > 0.5 && t > A.sonKorna) {
      if (A.sonKorna > 0 && yak.length > 4) { const a = yak[4 + Math.floor(Math.random() * Math.min(8, yak.length - 4))] || yak[yak.length - 1]; kornaCal(a.x, a.z, false, 0.5); }
      A.sonKorna = t + rastgele(25, 50);
    }
  };
  S._ic = () => A;   // test için
  S.yardim = { kahverengi, pembe, dongu, konumla, panner, rastgele, kayit, kayitDongu };   // istanbul-ses.js de kullanır
  window.SEHIR_SES = S;
})();
