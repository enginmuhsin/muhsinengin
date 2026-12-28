/* =====================================================================
   FPV YARIŞ — uçuş (fpv-yaris/ucus.js)
   Dronun fiziği, uçuş yardımı kademeleri, çarpışmalar ve kapı geçişi. Ekrana bir şey çizmez.

   Üç kademe, tek fizik. Kütle, itki, batarya ve hava direnci hepsinde aynıdır (dron-lab/hesap.js);
   değişen yalnız "uçuş bilgisayarının" ne kadar yardım ettiğidir. Gerçek dronlarda da böyledir.

     yardimli : yönü ve hızı pilot verir; yüksekliği dron ayarlar. Dron burnunun baktığı yere gider
                (yana kaymaz), virajda yavaşlar, tuş bırakılınca durur. Pilot kapıya dönerken dönüş kapı
                hizasında yumuşar. Kapı kaçarsa dron o kapının önüne alınır. Tuşa basılmadıkça dönmez.
     yari     : yükseklik de pilotta. Dron burnunu gevşek izler (erken dönmek gerekir), yana yatırılabilir,
                bırakınca yavaşça durur. Üç koruma hakkı vardır.
     tam      : yardım yok; ilk günden beri olan uçuş. "Açı" (bırakınca düzelir) ya da "Akro".

   Dosya hem sayfada hem testlerde (testler/fpv-yaris) çalışır.
   ===================================================================== */
'use strict';

const G = 9.80665, rad = (d) => d * Math.PI / 180, der = (r) => r * 180 / Math.PI;
const sar = (a) => Math.atan2(Math.sin(a), Math.cos(a));   // açıyı −180°..180° aralığına al

function dronTipi(t) {
  const c = +t.pervaneCap || 5, n = +t.motorSayisi || 4;
  if (n >= 6 || c >= 9) return 'agir';
  if (c <= 2.5) return 'whoop';
  if (c <= 3.5) return 'cine';
  if (c >= 6) return 'uzun';
  return 'yaris';
}
// hiz: destekli kademelerde dronun hız çarpanı
const TIP = {
  yaris: { ad: 'Yarış gövdesi', koruma: 1, cda: 1, oran: 720, hiz: 1.08, not: 'En hızlı ve en çevik. Koruması yok: kapıya hızlı değerse pervane kırılır.' },
  cine:  { ad: 'Cinewhoop', koruma: 2, cda: 1.35, oran: 520, hiz: .98, not: 'Kanallı pervaneler kapıya sürtünmeyi affeder; hava direnci yüksek, son hızı düşük.' },
  whoop: { ad: 'Tiny whoop', koruma: 2.4, cda: 1.5, oran: 560, hiz: .94, not: 'Hafif ve korumalı. Dar parkurda rahat, rüzgârsız havada en eğlencelisi.' },
  uzun:  { ad: 'Uzun menzil', koruma: 1, cda: 0.85, oran: 420, hiz: 1.02, not: 'Büyük pervaneler: düzlükte hızlı ve verimli, virajda ağır tepkili.' },
  agir:  { ad: 'Ağır yük', koruma: 1, cda: 1.2, oran: 220, hiz: .88, not: 'Yarış için yapılmadı: yavaş döner, ağır tepki verir. Meydan okuma isteyenlere.' },
};

/* Klavye tuşu ya basılıdır ya değildir (0/1). "bas" ilk dokunuştaki değer, "rampa" basılı tutunca tam değere
   çıkma süresi (s): kısa dokunuş küçük düzeltme, uzun basış büyük hareket olur. */
const KADEME = {
  yardimli: {
    ad: 'Yardımlı', hiz: 14.3, geri: 4, donus: rad(92), yanIvme: 12, egim: rad(50), kv: 4.6, ivme: 15, fren: 17, tirman: 4.6, alcal: 4, yanHiz: 0, izle: 1, govde: [12, 7], hizaUz: 13, yakin: [2.2, 5], uzak: [1.65, 8], donYavas: .2, isk: [13, 4.1, .6],
    virajIvme: 7,                                                          // yol büküldükçe dron kendiliğinden v = √(a·R) hızına iner (a: bu yanal ivme)
    kol: [1.15, .08],                                                       // kol: dokunmatik dönüş kolunun eğrisi ve ortadaki boşluğu
    tus: { yaw: [.35, .5], pitch: [.8, .3], roll: [.45, .45], tirman: [.7, .3] },
  },
  yari: {
    ad: 'Yarı yardımlı', hiz: 14.8, geri: 5.5, donus: rad(76), yanIvme: 14, egim: rad(50), kv: 4.4, ivme: 12, fren: 15, tirman: 4, alcal: 3.4, yanHiz: 7, izle: .92, govde: [11, 6.5], hizaUz: 50, virajIvme: 6.5,
    yumusa: 2.7, yumusaT: 5.5, yumusaY: 1.8, viraj: .3,                       // dönüş ve tırmanış kapı hizasında hafifçe yumuşar; dönerken hız biraz düşer
    hak: 3, korumaK: 1.5, kol: [1, .06],
    tus: { yaw: [.32, .55], pitch: [.65, .6], roll: [.45, .6], tirman: [.45, .5] },
  },
  tam: { ad: 'Tam bağımsız', tus: { yaw: [.2, 1.1], pitch: [.4, 1.3], roll: [.4, 1], tirman: [.5, .6] } },
};
const KADEME_SIRA = ['yardimli', 'yari', 'tam'];

// Bir tuş eksenini kademenin rampasına göre yumuşatır. simdi: şimdiki değer, istek: −1, 0 ya da 1
function tusYumusat(simdi, istek, [bas, rampa], dt) {
  if (!istek) { const y = simdi * Math.exp(-dt * 14); return Math.abs(y) < .004 ? 0 : y; }
  const buyuk = simdi * istek;                                               // istek yönündeki kısım
  if (buyuk < bas) return istek * Math.min(bas, buyuk + (bas + .6) * dt / .07);
  return istek * Math.min(1, buyuk + (1 - bas) * dt / rampa);
}

function dronHazirla(ad) {
  const t = { ...SABLONLAR[ad] }, s = hesapla(t), tip = dronTipi(t);
  const boy = t.cerceveSinif;
  return Object.assign(s, {
    t, ad, tip, T: TIP[tip], N: t.motorSayisi,
    CdA: 0.03 * Math.pow(boy / 5, 2) * TIP[tip].cda,
    kLin: 0.12,
    oranMaks: rad(TIP[tip].oran * (0.6 + 0.4 * s.ceviklik / 100)),   // en büyük dönüş hızı
    tauOran: 0.03 + 0.03 * (t.pervaneCap / 5),
    tauMotor: 0.03 * Math.pow(t.pervaneCap / 5, 1.2),
    kol: t.pervaneCap * 0.0254 * 0.9,
    rD: t.pervaneCap * 0.0254 * 0.9 + t.pervaneCap * 0.0254 / 2,
  });
}
const Voc = (soc) => 3.4 + 0.8 * soc;
// akro eğrisi: kolun ortası hassas, uçları hızlı (Betaflight "expo" benzeri)
const expo = (x, e) => x * (1 - e) + x * x * x * e;

const ADIM = 1 / 240, TABAN = 0.06;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _yuk = new THREE.Vector3(), _F = new THREE.Vector3(), _e = new THREE.Euler();
const EKSEN_X = new THREE.Vector3(1, 0, 0), EKSEN_Y = new THREE.Vector3(0, 1, 0), EKSEN_Z = new THREE.Vector3(0, 0, 1);

/* Bir uçuş. P: parkur (parkurHazirla), f: dron (dronHazirla), ayar: { kademe, mod }, olay(ad, veri): sayfaya haber */
function ucusKur(P, f, ayar, olay) {
  const k0 = P.kapilar[0], bas = k0.merkez.clone().addScaledVector(k0.n, -10); bas.y = 0.1;
  const K = KADEME[ayar.kademe];
  return {
    P, f, ayar, olay: olay || (() => {}),
    poz: bas, onceki: bas.clone(), hiz: new THREE.Vector3(), q: new THREE.Quaternion().setFromAxisAngle(EKSEN_Y, Math.atan2(-k0.n.x, -k0.n.z)),
    w: new THREE.Vector3(),   // gövde dönüş hızı (rad/s): x=pitch, y=yaw, z=roll
    gaz: 0, gazK: 0, soc: 1, Vh: Voc(1), I: 0, zaman: 0, integ: 0, T: 0,
    sira: 0, basladi: false, sure: 0, bitti: false, ters: false, kirik: false, yerde: true, sonKapi: -1,
    maksHiz: 0, hizTop: 0, hizSay: 0, egimTop: 0, temasSay: 0,
    gecmis: [], sayac: ayar.kademe === 'tam' ? 3.2 : 2.2,
    s: Math.max(P.bas, k0.s - 10), yolUzak: 0, tarama: 0, vH: 0, donT: 9, elleY: 0, yKilit: null, kacanSay: 0, donusSay: 0, geriSar: 0, hak: K.hak || 0, temasT: 0, turbo: 0, ardisik: 0, yavasla: 1, tempo: ayar.ilk && ayar.kademe === 'yardimli' ? .86 : 1, temiz: 0, takili: 0, takYer: bas.clone(),
  };
}
/* Önümüzdeki virajda tutulabilecek hız: R yarıçaplı yayda merkezcil ivme v²/R'dir, a'yı aşmasın diye v ≤ √(a·R).
   Viraj d metre ilerideyse arada fren yapılabilir: v² ≤ a·R + 2·f·d. */
const TURBO = 1.4;                                                           // turbo halkasından sonra düzlük hızı çarpanı
const _egr = [3, 8, 14, 21, 30];
function virajHizi(P, s, a) {
  let v2 = 1e4; for (const d of _egr) { const k = Math.abs(sar(P.yon(s + d + 3) - P.yon(s + d - 3))) / 6; if (k > .004) v2 = Math.min(v2, a / k + 14 * Math.max(0, d - 4)); }
  return Math.sqrt(v2);
}
// dönülen yandaki en yakın açılı hedef (kapı dahil); dönülmüyorsa buruna en yakın olan. Aday listesi saniyede 20 kez yenilenir.
const _hs = { e: null, uz: 1e9 };
function hedefSec(u, psi, yan, eK, uzK) {
  const o = u.od; if (!u.aday || u.zaman - u.adayT > .05) {
    u.adayT = u.zaman; const L = u.aday = []; u.P.oduller.forEach((q, i) => { if (!o.alindi[i] && q.tur !== 'altin' && q.s > u.s && q.s < u.s + 24) L.push(q.p); });
    for (const q of o.soru) if (q.durum === 1 && q.yer.s > u.s && q.yer.s < u.s + 30) L.push(q.yer.halka[0], q.yer.halka[1]);
  }
  _hs.e = eK; _hs.uz = uzK; let en = eK !== null && (!yan || eK * yan > 0) ? Math.abs(eK) : 9; const fx = -Math.sin(psi), fz = -Math.cos(psi);
  for (const p of u.aday) {
    const dx = p.x - u.poz.x, dz = p.z - u.poz.z, on = dx * fx + dz * fz; if (on < 2.5) continue; const e = sar(Math.atan2(-dx, -dz) - psi), a = Math.abs(e);
    if (a > .75 || (yan && e * yan <= 0) || a >= en) continue; en = a; _hs.e = e; _hs.uz = Math.hypot(dx, dz);
  }
  return _hs;
}
/* ---------- Destekli kademelerin uçuş bilgisayarı ----------
   Pilotun isteği → istenen hız → istenen ivme → gövdenin eğimi ve itki. Çıktı: gövde dönüş hızı (hedef) ve gaz. */
function destekliKontrol(u, g, dt, Tmaks, hedef) {
  const { f, P } = u, K = KADEME[u.ayar.kademe], yard = u.ayar.kademe === 'yardimli', hk = f.T.hiz;
  _e.setFromQuaternion(u.q, 'YXZ'); const psi = _e.y, th = _e.x, ph = _e.z;
  const fx = -Math.sin(psi), fz = -Math.cos(psi), rx = -fz, rz = fx;        // ileri ve sağ (yatay)
  const vF = u.hiz.x * fx + u.hiz.z * fz, vR = u.hiz.x * rx + u.hiz.z * rz;
  // sıradaki kapıya göre: e = burun ile kapı arasındaki açı (+ solda), uz = yatay uzaklık
  const k = P.kapilar[u.sira]; let e = null, uz = 1e9, dn = 0;
  if (k && !u.bitti) {
    const dx = k.merkez.x - u.poz.x, dz = k.merkez.z - u.poz.z; uz = Math.hypot(dx, dz); dn = dx * k.n.x + dz * k.n.z;
    const ek = uz < 6 ? 6 : 0; e = sar(Math.atan2(-(dx + k.n.x * ek), -(dz + k.n.z * ek)) - psi);
  }
  // --- dönüş ---
  const don = -g.yaw; let w;                                                 // + sola
  // yumuşak hizalanma pilotun döndüğü yandaki ilk hedefe göredir: kapı, elmas ya da soru halkası. Hedefi hep pilot seçer.
  const eKapi = e, uKapi = uz; if (u.od) { const h = hedefSec(u, psi, Math.abs(don) > .06 ? Math.sign(don) : 0, e, uz); e = h.e; uz = h.uz; }
  if (yard) {
    if (Math.abs(don) > .06) {
      u.donT = 0; w = don * Math.min(K.donus, K.yanIvme / Math.max(Math.abs(vF), 1.5));
      if (e !== null && uz > 2.5 && uz < K.hizaUz) {                         // yalnız kapıya yakınken: uzaktayken dron serbestçe yan tarafa (ödüllere) gidebilir
        if (e * don > 0 && Math.abs(e) < rad(40)) w = Math.sign(don) * Math.min(Math.abs(w), K.yakin[0] * Math.abs(e) + rad(K.yakin[1]));     // kapı hizasına gelirken yumuşa
        else if (e * don <= 0 && Math.abs(e) < rad(9)) w *= .35;                                                             // hizadan çıkarken acele etme
      } else if (e !== null && e * don > 0 && Math.abs(e) < rad(30)) w = Math.sign(don) * Math.min(Math.abs(w), K.uzak[0] * Math.abs(e) + rad(K.uzak[1]));
    } else {
      u.donT += dt; w = 0;
      if (e !== null && u.donT < 1.4 && Math.abs(e) < rad(14) && uz > 2.5 && vF > 2) w = sinirla(1.5 * e, -rad(13), rad(13));    // yalnız az önce döndüyse son düzeltme
    }
  } else {
    w = don * Math.min(K.donus, K.yanIvme / Math.max(Math.abs(vF), 1.5));
    if (e !== null && uz > 2.5 && uz < K.hizaUz && e * don > 0 && Math.abs(e) < rad(30)) w = Math.sign(don) * Math.min(Math.abs(w), K.yumusa * Math.abs(e) + rad(K.yumusaT));   // yarı yardım: yalnız hafif yumuşama
  }
  e = eKapi; uz = uKapi;
  // --- istenen hız ---
  let vH = 0, vRh = 0; const il = g.pitch;
  if (il > .05) {
    vH = K.hiz * hk * il * (u.turbo > 0 ? TURBO : 1);
    if (yard) {
      vH *= (1 - K.donYavas * Math.abs(don)) * u.yavasla * u.tempo;
      if (e !== null) {
        const ae = Math.abs(der(e)); vH *= ae < 22 ? 1 : ae > 70 ? .4 : 1 - .6 * (ae - 22) / 48;
        if (dn > 0 && dn < K.isk[0]) {                                             // bu gidişle kapıyı ıskalayacaksa yavaşla (yönü yine pilot verir)
          const c = fx * k.n.x + fz * k.n.z, yan = -((k.merkez.x - u.poz.x) * k.sag.x + (k.merkez.z - u.poz.z) * k.sag.z);
          const varis = c > .2 ? yan + (fx * k.sag.x + fz * k.sag.z) / c * dn : 99;
          if (Math.abs(varis) > k.w * .8) vH = Math.min(vH, Math.max(K.isk[1], dn * K.isk[2]));
        }
      }
    }
  } else if (il < -.05) vH = K.geri * il;
  if (!yard) { vRh = g.roll * K.yanHiz; if (K.viraj) vH *= 1 - K.viraj * Math.abs(don); }
  if (vH > 5 && u.yolUzak < 9) vH = Math.min(vH, virajHizi(P, u.s, K.virajIvme) * (yard ? u.yavasla * u.tempo : 1));
  const adim = (vH > u.vH ? K.ivme * (u.turbo > 0 ? 1.6 : 1) : K.fren) * dt; u.vH += sinirla(vH - u.vH, -adim, adim);
  // --- istenen ivme: hız hatası + hava direncinin karşılığı + virajın merkezcil ivmesi (v·ω) ---
  const vm = u.hiz.length(), sur = 0.5 * f.rho * f.CdA * vm / f.m + f.kLin;
  let aF = K.kv * (u.vH - vF) + sur * vF, aR = K.kv * (vRh - vR) + sur * vR - K.izle * vF * w;
  const aM = G * Math.tan(K.egim), am = Math.hypot(aF, aR); if (am > aM) { aF *= aM / am; aR *= aM / am; }
  if (u.yerde) { aF = 0; aR = 0; w *= .5; }
  const thH = -Math.atan2(aF, G), phH = -Math.atan2(aR, Math.hypot(aF, G));
  const [gk, gm] = K.govde, dTh = sinirla(gk * (thH - th), -gm, gm), dPh = sinirla(gk * (phH - ph), -gm, gm);
  const cT = Math.cos(th), sT = Math.sin(th), cP = Math.cos(ph), sP = Math.sin(ph);
  hedef.set(dTh * cP + w * cT * sP, -dTh * sP + w * cT * cP, dPh - w * sT);
  // --- yükseklik ---
  let vz;
  if (Math.abs(g.tirman) > .06) {
    vz = g.tirman * (g.tirman > 0 ? K.tirman : K.alcal);
    if (K.yumusaY && k && uz < 34) { const dy = k.merkez.y - u.poz.y; if (dy * vz > 0) vz = Math.sign(vz) * Math.min(Math.abs(vz), K.yumusaY * Math.abs(dy) + .5); }   // kapı yüksekliğine gelirken yumuşa
    u.elleY = .9; u.yKilit = null; }
  else if (yard) {
    u.elleY -= dt;
    if (u.elleY > 0) vz = 0;
    else {
      const ic = k && !u.bitti && uz < 9 && dn > 0;                          // kapıya yakınken kapının ortası, uzaktayken yolun yüksekliği
      const yH = ic ? k.merkez.y : P.nokta(Math.min(u.s + 1.5 + Math.max(0, vF) * .5, P.uzunluk), _v3).y;
      vz = sinirla(2.4 * (yH - u.poz.y), -3.2, 3.6);
    }
  } else {
    if (u.yKilit === null && Math.abs(u.hiz.y) < .7) u.yKilit = u.poz.y;
    vz = u.yKilit === null ? 0 : sinirla(1.6 * (u.yKilit - u.poz.y), -1, 1);
  }
  if (u.yerde && vz <= .05) { u.gazK = 0; u.integ = 0; u.yKilit = null; return; }
  const hata = vz - u.hiz.y; u.integ = sinirla(u.integ + hata * dt, -3, 3);
  _yuk.set(0, 1, 0).applyQuaternion(u.q);
  const Tist = f.m * (G + 4 * hata + 1.5 * u.integ) / Math.max(0.5, _yuk.y);
  u.gazK = Math.sqrt(sinirla(Tist / Math.max(Tmaks, 1e-6), 0, 1));
}

/* ---------- Bir fizik adımı ---------- */
function ucusAdim(u, girdi, dt) {
  const { f, P, ayar } = u, destekli = ayar.kademe !== 'tam';
  u.zaman += dt; if (u.turbo > 0) u.turbo -= dt;
  if (u.sayac > 0) { u.sayac -= dt; if (u.sayac > 0) return; }
  if (u.geriSar > 0) { u.geriSar -= dt; if (u.basladi && !u.bitti) u.sure += dt; if (u.geriSar <= 0) geriAl(u); return; }
  const olcek = u.soc > 0 ? Math.pow(u.Vh / 3.85, 2) : 0, Tmaks = f.Ttoplam * olcek, W = f.m * G;
  // gövde eksenleri (dünyada)
  const yukari = new THREE.Vector3(0, 1, 0).applyQuaternion(u.q), egimSimdi = Math.acos(sinirla(yukari.y, -1, 1));
  if (!u.ters && !u.kirik) {
    // --- dönüş hızı hedefi ---
    const hedef = _v2;
    if (destekli) destekliKontrol(u, girdi, dt, Tmaks, hedef);
    else if (ayar.mod === 'akro') hedef.set(-expo(girdi.pitch, 0.45), -expo(girdi.yaw, 0.35) * 0.6, -expo(girdi.roll, 0.45)).multiplyScalar(f.oranMaks);
    else {
      // açı modu: kol → hedef eğim; dronun şimdiki eğimini gövde ekseninde ölç
      const maks = rad(50);
      _e.setFromQuaternion(u.q, 'YXZ');
      const pitchH = girdi.pitch * maks, rollH = girdi.roll * maks;
      hedef.set(sinirla(8 * (-pitchH - _e.x), -4, 4), -girdi.yaw * rad(200), sinirla(8 * (-rollH - _e.z), -4, 4));
    }
    u.w.lerp(hedef, Math.min(1, dt / f.tauOran));
  } else u.w.multiplyScalar(0.9);
  // gövdeyi döndür (gövde ekseninde)
  const wl = u.w.length();
  if (wl > 1e-6) { _q2.setFromAxisAngle(_v2.copy(u.w).divideScalar(wl), wl * dt); u.q.multiply(_q2).normalize(); }

  // --- gaz ---
  if (u.ters || u.kirik) u.gazK = 0;
  else if (destekli) { /* destekliKontrol verdi */ }
  else if (ayar.mod === 'akro') u.gazK = girdi.gaz;
  else {
    // açı modu: dikey hız denetleyicisi (W/S tırmanma hızı ister)
    if (u.yerde && girdi.tirman <= 0.05) { u.gazK = 0; u.integ = 0; }
    else {
      const vz = girdi.tirman >= 0 ? girdi.tirman * 4 : girdi.tirman * 3, hata = vz - u.hiz.y;
      u.integ = sinirla(u.integ + hata * dt, -3, 3);
      const cosT = Math.max(0.45, yukari.y), Tist = f.m * (G + 4 * hata + 1.5 * u.integ) / cosT;
      u.gazK = Math.sqrt(sinirla(Tist / Math.max(Tmaks, 1e-6), 0, 1));
    }
  }
  u.gaz += (u.gazK - u.gaz) * Math.min(1, dt / f.tauMotor);
  // --- batarya ---
  const Pel = f.N * f.Pmil * Math.pow(u.gaz, 3) / 0.6 + 2;
  u.I = Pel / (f.t.hucre * Math.max(u.Vh, 2.8)); u.Vh = Math.max(2.8, Voc(Math.max(0, u.soc)) - u.I * f.Rhucre);
  u.soc -= u.I * dt / (f.t.kapasite / 1000 * 3600 * 0.8);
  // --- kuvvetler ---
  const T = Tmaks * u.gaz * u.gaz;
  const F = _F.copy(yukari).multiplyScalar(T); F.y -= W;
  const vm = u.hiz.length();
  F.addScaledVector(u.hiz, -0.5 * f.rho * f.CdA * vm - f.kLin * f.m);
  u.onceki.copy(u.poz);
  u.hiz.addScaledVector(F, dt / f.m); u.poz.addScaledVector(u.hiz, dt);
  u.T = T;
  // --- zemin ---
  if (u.poz.y <= TABAN) {
    const vd = -u.hiz.y, yatayV = Math.hypot(u.hiz.x, u.hiz.z), egim = Math.acos(sinirla(yukari.y, -1, 1));
    u.poz.y = TABAN;
    if (!destekli && !u.yerde && !u.ters && !u.kirik && (vd > 3.2 || (yatayV > 6 && egim > rad(30)))) return carp(u, 'yer', Math.max(vd, yatayV * 0.5));
    if (u.hiz.y < 0) u.hiz.y = 0;
    u.hiz.x *= Math.exp(-dt * 6); u.hiz.z *= Math.exp(-dt * 6);
    if (yukari.y < 0.2 && !u.kirik && !u.ters && vm < 6) devrildi(u);
    if (T < W * 1.02) { u.yerde = true; }
  } else if (u.poz.y > TABAN + 0.05) u.yerde = false;
  // --- yolun neresinde? (yükseklik yardımı, koridor duvarları, ışıklar) ---
  yerBul(u, dt);
  // --- engeller ---
  engeller(u);
  // iki engelin arasına sıkışıp kaldıysa bekletme: yardımlıda geri sar, yarı yardımlıda son kapıya al
  if (destekli && !u.bitti && !u.kirik) {
    if (u.zaman - u.temasT > .3 || Math.abs(girdi.pitch) < .3 || u.takYer.distanceToSquared(u.poz) > .6) { u.takili = 0; u.takYer.copy(u.poz); } else u.takili += dt;
    if (u.takili > 1.4) { u.takili = 0; if (ayar.kademe === 'yardimli') kacir(u, 'takildi'); else { sonKapiyaDon(u); u.olay('takildi'); } return; }
  }
  if (u.hakBitti) { u.hakBitti = null; u.hak = KADEME.yari.hak; if (u.basladi) u.sure += 2; sonKapiyaDon(u); u.olay('hakbitti'); return; }
  // --- kapılar ---
  if (!u.bitti && !u.kirik) kapiKontrol(u);
  if (u.basladi && !u.bitti) {
    u.sure += dt; u.maksHiz = Math.max(u.maksHiz, vm); u.hizTop += vm * dt; u.hizSay += dt;
    u.egimTop += egimSimdi * dt;
  }
  if (u.soc <= 0 && !u.kirik && !u.bitti) carp(u, 'batarya', 0);
}
function yerBul(u, dt) {
  u.tarama -= dt; if (u.tarama > 0) return;
  const genis = u.yolUzak > 14; u.tarama = genis ? .5 : 1 / 60;
  const y = yolYakin(u.P, u.poz, u.s, genis); u.s = y.s; u.yolUzak = y.d;
  if (u.bitti || u.kirik || u.geriSar > 0) return;
  if (u.ayar.kademe === 'yardimli' && y.d > 24) kacir(u, 'uzak');
  else if (u.ayar.kademe === 'yari' && y.d > 45) { sonKapiyaDon(u); u.olay('uzaklasti'); }   // boşlukta kaybolmasın: son kapıya, yoksa başlangıca
}

/* ---------- Çarpışma ---------- */
function temas(u, n, pen, ne) {
  const f = u.f, kad = u.ayar.kademe; u.poz.addScaledVector(n, pen);
  const vn = u.hiz.dot(n); if (vn >= 0) return;
  if (u.zaman - u.temasT > .25) { u.temasSay++; if (vn < -1) u.olay('surt', -vn); } u.temasT = u.zaman;
  if (kad === 'tam') {
    if (-vn > 2.2 * f.T.koruma && !u.kirik) return carp(u, ne, -vn);
    u.hiz.addScaledVector(n, -1.3 * vn); u.hiz.multiplyScalar(0.85);
    // çarpma dronu döndürür: hafif sarsıntı
    u.w.x += (Math.random() - 0.5) * 6; u.w.z += (Math.random() - 0.5) * 6;
    return;
  }
  if (kad === 'yari' && -vn > 2.2 * f.T.koruma * KADEME.yari.korumaK && !u.kirik) {
    u.hak--; u.olay('hak', u.hak);
    if (u.hak <= 0) { u.hakBitti = ne; return; }                             // adım bitince son kapıya alınır
  }
  u.hiz.addScaledVector(n, -1.25 * vn);                                      // sek; kenar boyunca kaymaya devam et
  // tam karşıdan dayanıp kalırsa engelin çevresinden, yolun ilerisine doğru sıyrıl
  const yt = Math.hypot(n.x, n.z); if (yt < .5) return;
  const tx = n.z / yt, tz = -n.x / yt, h = u.P.nokta(u.s + 7, _v3), yn = (h.x - u.poz.x) * tx + (h.z - u.poz.z) * tz >= 0 ? 1 : -1, vt = (u.hiz.x * tx + u.hiz.z * tz) * yn;
  if (vt < 1.6) { u.hiz.x += tx * yn * (1.6 - vt); u.hiz.z += tz * yn * (1.6 - vt); }
}
const _n = new THREE.Vector3();
function engeller(u) {
  const { P, f } = u, p = u.poz, rD = f.rD;
  for (const a of P.agaclar) {
    const dx = p.x - a.x, dz = p.z - a.z, kap = 1.4 * a.s + rD;
    if (dx > kap || dx < -kap || dz > kap || dz < -kap) continue;
    const d = Math.hypot(dx, dz) || 1e-6, yA = 1.4 * a.s, yU = 5 * a.s;
    let R = -1;
    if (p.y < yU && p.y > yA - rD) R = 1.3 * a.s * (yU - Math.max(p.y, yA)) / (yU - yA);
    if (p.y < 1.6 * a.s) R = Math.max(R, 0.2 * a.s);
    if (R > 0 && R + rD - d > 0) { temas(u, _n.set(dx / d, 0, dz / d).clone(), R + rD - d, 'agac'); if (u.kirik) return; }
  }
  // dünyaların cisimleri: kure {x,y,z,r}, silindir {x,z,r,y0,y1}, kutu {x,y,z,hx,hy,hz,don}
  for (const c of P.engeller) {
    const dx = p.x - c.x, dz = p.z - c.z, B = c.B + rD; if (dx > B || dx < -B || dz > B || dz < -B) continue;
    if (c.tur === 'kure') {
      const dy = p.y - c.y, d = Math.hypot(dx, dy, dz) || 1e-6; if (d < c.r + rD) temas(u, _n.set(dx / d, dy / d, dz / d).clone(), c.r + rD - d, c.ne || 'kaya');
    } else if (c.tur === 'silindir') {
      if (p.y < c.y0 - rD || p.y > c.y1 + rD) continue; const d = Math.hypot(dx, dz) || 1e-6; if (d >= c.r + rD) continue;
      const ust = p.y - c.y1; if (ust > -.3 && d < c.r) temas(u, _n.set(0, 1, 0).clone(), rD - ust, c.ne || 'kaya'); else temas(u, _n.set(dx / d, 0, dz / d).clone(), c.r + rD - d, c.ne || 'kaya');
    } else {
      const co = Math.cos(c.don || 0), si = Math.sin(c.don || 0), x = dx * co - dz * si, z = dx * si + dz * co, y = p.y - c.y;
      const qx = sinirla(x, -c.hx, c.hx), qy = sinirla(y, -c.hy, c.hy), qz = sinirla(z, -c.hz, c.hz); let ax = x - qx, ay = y - qy, az = z - qz, d = Math.hypot(ax, ay, az), pen;
      if (d >= rD) continue;
      if (d < 1e-6) { const ix = c.hx - Math.abs(x), iy = c.hy - Math.abs(y), iz = c.hz - Math.abs(z), m = Math.min(ix, iy, iz); ax = m === ix ? Math.sign(x) : 0; ay = m === iy && !ax ? Math.sign(y) : 0; az = !ax && !ay ? Math.sign(z) : 0; pen = m + rD; }
      else { pen = rD - d; ax /= d; ay /= d; az /= d; }
      temas(u, _n.set(ax * co + az * si, ay, -ax * si + az * co).clone(), pen, c.ne || 'duvar');
    }
    if (u.kirik) return;
  }
  koridor(u); if (u.kirik) return;
  // kapı çerçeveleri
  for (const k of P.kapilar) {
    _v.copy(p).sub(k.merkez); const z = _v.dot(k.n); if (Math.abs(z) > (k.tip === 'dik' ? CUBUK / 2 : k.derin || k.cr) + rD) continue;
    const x = _v.dot(k.sag), y = _v.y;
    if (k.tip === 'dik') {
      const kutular = [[0, KAPI_H / 2 + CUBUK / 2, KAPI_W / 2 + CUBUK, CUBUK / 2], [0, -KAPI_H / 2 - CUBUK / 2, KAPI_W / 2 + CUBUK, CUBUK / 2], [-(KAPI_W / 2 + CUBUK / 2), 0, CUBUK / 2, KAPI_H / 2], [KAPI_W / 2 + CUBUK / 2, 0, CUBUK / 2, KAPI_H / 2]];
      for (const [cx, cy, hx, hy] of kutular) {
        const qx = sinirla(x, cx - hx, cx + hx), qy = sinirla(y, cy - hy, cy + hy), qz = sinirla(z, -CUBUK / 2, CUBUK / 2);
        const dx = x - qx, dy = y - qy, dz = z - qz, d = Math.hypot(dx, dy, dz);
        if (d < rD && d > 1e-6) {
          const n = new THREE.Vector3().addScaledVector(k.sag, dx / d).addScaledVector(k.n, dz / d); n.y += dy / d; n.normalize();
          temas(u, n, rD - d, 'kapi'); if (u.kirik) return;
        }
      }
    } else if (k.kalin) {                                                    // taş kemer: ağzın çevresi dolu
      if (Math.abs(z) > k.derin + rD || Math.abs(x) > k.w + k.kalin + 1 || Math.abs(y) > k.h * 1.4 + k.kalin + 1) continue;
      const c = kenarUzak(k.kose, x, y); if (c.d < -rD || c.d > k.kalin + rD) continue;
      const ic = c.d + rD, dis = k.kalin + rD - c.d, on = k.derin + rD - Math.abs(z), m = Math.min(ic, dis, on), n = new THREE.Vector3();
      if (m === on) n.copy(k.n).multiplyScalar(Math.sign(z) || -1); else { const i = m === ic ? -1 : 1; n.addScaledVector(k.sag, c.nx * i); n.y += c.ny * i; }
      temas(u, n.normalize(), m, 'kapi'); if (u.kirik) return;
    } else {                                                                 // çokgen: her kenar bir çubuk (kapsül)
      if (Math.abs(x) > k.w * 2.4 + 1 || Math.abs(y) > k.h * 2.4 + 1) continue;
      let en = Infinity, ex = 0, ey = 0;
      for (let i = 0, K = k.kose; i < K.length; i++) {
        const a = K[i], b = K[(i + 1) % K.length], vx = b[0] - a[0], vy = b[1] - a[1], t = sinirla(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1);
        const dx = x - a[0] - vx * t, dy = y - a[1] - vy * t, d = dx * dx + dy * dy; if (d < en) { en = d; ex = dx; ey = dy; }
      }
      const d = Math.sqrt(en + z * z), R = k.cr + rD;
      if (d < R && d > 1e-6) { const n = new THREE.Vector3().addScaledVector(k.sag, ex / d).addScaledVector(k.n, z / d); n.y += ey / d; temas(u, n.normalize(), R - d, 'kapi'); if (u.kirik) return; }
    }
  }
}
// tünelin ve kanyonun duvarları: yolun orta çizgisine olan uzaklıkla
function koridor(u) {
  const K = u.P.koridor; if (!K || u.yolUzak > 40) return; const p = u.poz, rD = u.f.rD;
  u.P.nokta(u.s, _v3); const a = u.P.yon(u.s), rx = Math.cos(a), rz = -Math.sin(a), yan = (p.x - _v3.x) * rx + (p.z - _v3.z) * rz, dy = p.y - _v3.y;   // yan > 0: sağda
  if (K.tur === 'kanyon') {
    const g = K.gen - rD, ust = p.y - K.tepe;
    if (Math.abs(yan) > g && ust < rD) {
      if (ust > -.6) temas(u, new THREE.Vector3(0, 1, 0), rD - ust, 'kaya');   // kanyonun üstündeki düzlük
      else temas(u, new THREE.Vector3(rx, 0, rz).multiplyScalar(-Math.sign(yan)), Math.min(1, Math.abs(yan) - g), 'kaya');
    }
    return;
  }
  const r = Math.hypot(yan, dy), ic = u.s > K.s0 && u.s < K.s1;
  if (!ic) { u.tunelde = false; return; }
  if (!u.tunelde) {
    if (r < K.r) u.tunelde = true;
    else if (r < K.r * 4) { const yonu = u.s - K.s0 < K.s1 - u.s ? -1 : 1; temas(u, new THREE.Vector3(-Math.sin(a) * yonu, 0, -Math.cos(a) * yonu), .05, 'kaya'); return; }   // dağın yüzü
    else return;
  }
  const g = K.r - rD; if (r > g) temas(u, new THREE.Vector3(-rx * yan / r, -dy / r, -rz * yan / r), Math.min(1, r - g), 'kaya');
}

/* ---------- Kapılar ---------- */
function kapiKontrol(u) {
  const P = u.P, k = P.kapilar[u.sira];
  if (!k) return;
  const z0 = _v.copy(u.onceki).sub(k.merkez).dot(k.n), z1 = _v2.copy(u.poz).sub(k.merkez).dot(k.n);
  if (z0 < 0 && z1 >= 0) {
    const x = _v2.dot(k.sag), y = _v2.y, gecti = k.tip === 'dik' ? Math.abs(x) < k.w && Math.abs(y) < k.h : agizda(k.kose, x, y);
    if (gecti) {
      if (u.sira === 0) u.basladi = true;
      u.sonKapi = u.sira; u.sira++; u.kacti = false; u.ardisik = 0; u.yavasla = 1;
      if (++u.temiz % 3 === 0) u.tempo = Math.min(1, u.tempo + .07);                                // art arda üç temiz kapı: dron yeniden hızlanır
      if (u.sira === P.kapilar.length) u.bitti = true;
      u.olay('kapi', k);
    } else if ((u.basladi || u.ayar.kademe !== 'tam') && Math.hypot(x, y) < 20) kacir(u, 'kapi');
  }
}
function kacir(u, neden) {
  if (!u.kacti && u.basladi) u.kacanSay++;
  u.kacti = true;
  if (u.ayar.kademe === 'yardimli') { u.geriSar = .55; u.olay('gerisar', neden); }
  else u.olay('kacti', neden);
}
// Yardımlı kademede kapı kaçınca: son geçilen kapının hemen ardına, yol yönüne bakarak. Dönüşü yine pilot yapar;
// aynı kapı üst üste kaçarsa dron o kapıya kadar daha yavaş uçar (yavasla), böylece dönmeye vakit kalır.
function geriAl(u) {
  const P = u.P, once = P.kapilar[u.sira - 1], s = once ? once.s + 2 : P.kapilar[0].s - 10;
  P.nokta(s, u.poz); u.hiz.set(0, 0, 0); u.w.set(0, 0, 0); u.q.setFromAxisAngle(EKSEN_Y, P.yon(s));
  u.vH = 0; u.integ = 0; u.donT = 9; u.elleY = 0; u.yKilit = null; u.s = s; u.yolUzak = 0; u.yerde = false; u.ters = false; u.kacti = false; u.tunelde = false;
  u.onceki.copy(u.poz); u.gecmis.length = 0; u.geriSar = 0;
  u.temiz = 0; u.tempo = Math.max(.7, u.tempo - .11);                         // kapı kaçıran pilota dron biraz sakinleşir
  u.ardisik++; u.yavasla = u.ardisik > 2 ? .5 : u.ardisik > 1 ? .7 : 1;
  u.olay('alindi', kapiYonu(u));
}
// sıradaki kapı burnun hangi yanında? −1 solda, 0 karşıda, 1 sağda (ipucu yazısı için)
function kapiYonu(u) {
  const k = u.P.kapilar[u.sira]; if (!k) return 0; _e.setFromQuaternion(u.q, 'YXZ');
  const e = sar(Math.atan2(-(k.merkez.x - u.poz.x), -(k.merkez.z - u.poz.z)) - _e.y); return Math.abs(e) < rad(5) ? 0 : e > 0 ? -1 : 1;
}
function devrildi(u) { u.ters = true; u.gaz = 0; u.hiz.set(0, 0, 0); u.olay('devrildi'); }
function sonKapiyaDon(u) {
  if (u.kirik || u.bitti || u.geriSar > 0) return false;
  const k = u.P.kapilar[Math.max(0, u.sonKapi)];
  u.poz.copy(k.merkez).addScaledVector(k.n, u.sonKapi < 0 ? -10 : 1.5); u.poz.y = Math.max(0.1, u.sonKapi < 0 ? 0.1 : k.merkez.y);
  u.hiz.set(0, 0, 0); u.w.set(0, 0, 0); u.q.setFromAxisAngle(EKSEN_Y, Math.atan2(-k.n.x, -k.n.z)); u.ters = false;
  u.s = k.s + (u.sonKapi < 0 ? -10 : 1.5); u.yolUzak = 0; u.vH = 0; u.integ = 0; u.yKilit = null; u.kacti = false; u.tunelde = false; u.donT = 9; u.onceki.copy(u.poz);
  if (u.basladi) { u.sure += 3; u.donusSay++; }                              // ceza
  return true;
}
function carp(u, ne, v) {
  if (u.kirik) return;
  u.kirik = true; u.gaz = 0; u.carpNe = ne; u.carpV = v; u.statik = 1;
  u.olay('carp');
}

/* ---------- Yıldızlar ----------
   1: parkuru bitir. 2: hiç kapı kaçırmadan ve R'ye basmadan bitir. 3: hedef sürenin altında bitir. */
const HEDEF_HIZ = { yardimli: 10, yari: 10.5, tam: 9.5 };                        // m/s: hedef süre = S ile B arasındaki yol / hedef hız
const hedefSure = (P, kademe) => (P.kapilar[P.kapilar.length - 1].s - P.kapilar[0].s) / (HEDEF_HIZ[kademe] * (1.06 - .06 * P.p.zorluk));
function yildizHesapla(u) { return u.bitti ? 1 + (u.kacanSay + u.donusSay === 0 ? 1 : 0) + (u.sure <= hedefSure(u.P, u.ayar.kademe) ? 1 : 0) : 0; }

if (typeof module !== 'undefined') module.exports = { KADEME, KADEME_SIRA, TIP, dronTipi, dronHazirla, tusYumusat, ucusKur, ucusAdim, sonKapiyaDon, kapiYonu, hedefSure, yildizHesapla, ADIM, rad, der, sar };
