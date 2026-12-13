/* =====================================================================
   MAKET İSTANBUL — KUMRU (sahibe özel taksi dronunun ilk prototipi, Aralık 2026)
   Yalnız gizli seyir kilidi açık cihazda (istanbul-seyir.js) çalışır.
   Akış: "Kumru" düğmesi (ya da G tuşu) → Çamlıca UFO dairesindeki özel giriş
   pedinde pilot belirir → yürüyerek park hâlindeki Kumru'ya gider → kanopi
   açılır, pilot oturur, eller kumanda kollarına → kalkış ve İstanbul turu.
   Dairede yere inince düğme "Kumru'dan in" olur: pilot iner, yeniden yürür.
   Uçuş fiziği oyuncunun kendi dronunun fiziğidir; Kumru yalnız görünüştür (prototip).
   İleride: öğrencilerin kendi taksi dronlarını tasarlaması, iki kişilik ortak uçuş.
   ===================================================================== */
(function () {
  'use strict';
  const K = { faz: null };   // null | 'yuru' | 'bin' | 'uc' | 'in'
  const PI = Math.PI;
  let pilot = null, kumru = null, ped = null, dugme = null, U = null;
  const BOY = 0.36;   // pilot boyu (maket m; UFO ile aynı ölçek ≈ 1:5)

  /* ---------------- pilot figürü ---------------- */
  function pilotYap() {
    const g = new THREE.Group();
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
    const ceket = std('#1f3a6b'), pantolon = std('#2b2f38'), ten = std('#e2b48f'), bot = std('#1a1a1a'), kask = std('#f4f6f8', { roughness: 0.3 }), serit = std('#2ec4c9', { emissive: '#0e6f73', emissiveIntensity: 0.4 }), vizor = std('#13202c', { roughness: 0.1, metalness: 0.6 });
    const kutu = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    const P = { g };
    // bacaklar: kalça → uyluk → diz → baldır → bot
    P.bacak = [];
    for (const sx of [-1, 1]) {
      const kalca = new THREE.Group(); kalca.position.set(sx * 0.028, 0.18, 0); g.add(kalca);
      const uy = kutu(0.042, 0.09, 0.045, pantolon); uy.position.y = -0.045; kalca.add(uy);
      const diz = new THREE.Group(); diz.position.y = -0.09; kalca.add(diz);
      const bal = kutu(0.038, 0.085, 0.04, pantolon); bal.position.y = -0.0425; diz.add(bal);
      const b = kutu(0.042, 0.02, 0.07, bot); b.position.set(0, -0.085, -0.012); diz.add(b);
      P.bacak.push({ kalca, diz, sx });
    }
    const govde = kutu(0.1, 0.13, 0.055, ceket); govde.position.y = 0.245; g.add(govde);
    const kemer = kutu(0.102, 0.012, 0.057, std('#6b4a2a')); kemer.position.y = 0.185; g.add(kemer);
    const yaka = kutu(0.05, 0.02, 0.058, serit); yaka.position.set(0, 0.3, 0); g.add(yaka);
    // kollar: omuz → üst kol → dirsek → ön kol → el
    P.kol = [];
    for (const sx of [-1, 1]) {
      const omuz = new THREE.Group(); omuz.position.set(sx * 0.064, 0.3, 0); g.add(omuz);
      const ust = kutu(0.03, 0.075, 0.032, ceket); ust.position.y = -0.0375; omuz.add(ust);
      const dirsek = new THREE.Group(); dirsek.position.y = -0.075; omuz.add(dirsek);
      const on = kutu(0.027, 0.07, 0.028, ceket); on.position.y = -0.035; dirsek.add(on);
      const el = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), ten); el.position.y = -0.074; dirsek.add(el);
      P.kol.push({ omuz, dirsek, sx });
    }
    const boyun = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), ten); boyun.position.y = 0.318; g.add(boyun);
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), ten); bas.position.y = 0.343; g.add(bas);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 10, 0, PI * 2, 0, PI * 0.58), kask); k.position.y = 0.347; g.add(k);
    const ks = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.004, 6, 24, PI), serit); ks.position.y = 0.347; ks.rotation.y = PI / 2; g.add(ks);
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 8, -PI * 0.85, PI * 0.7, PI * 0.38, PI * 0.2), vizor); v.position.set(0, 0.343, 0); g.add(v);   // vizör yüzün önünde (−z)
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return P;
  }
  // yürüme: kollar ve bacaklar karşılıklı sallanır
  function yurumePoz(P, faz, hiz) {
    const a = Math.sin(faz) * 0.55 * hiz;
    P.bacak.forEach(({ kalca, diz, sx }) => { const s = sx < 0 ? a : -a; kalca.rotation.x = s; diz.rotation.x = -(Math.max(0, -s) * 0.9 + 0.05); });
    P.kol.forEach(({ omuz, dirsek, sx }) => { omuz.rotation.set(sx < 0 ? -a * 0.8 : a * 0.8, 0, sx * 0.08); dirsek.rotation.x = 0.25; });
    P.g.position.y = P.taban + Math.abs(Math.cos(faz)) * 0.006 * hiz;
  }
  // oturuş: uyluk öne yatay, diz aşağı; eller kumanda kollarında (girdiye göre)
  function oturPoz(P, gr) {
    P.bacak.forEach(({ kalca, diz }) => { kalca.rotation.x = PI / 2 - 0.1; diz.rotation.x = -(PI / 2 - 0.15); });
    const [sol, sag] = gr;   // [x, y] kol sapmaları (−1..1)
    P.kol.forEach(({ omuz, dirsek, sx }) => {
      const k = sx < 0 ? sol : sag;
      omuz.rotation.set(0.55 + k[1] * 0.12, 0, sx * 0.1 - k[0] * 0.1);
      dirsek.rotation.set(0.95 + k[1] * 0.1, 0, 0);
    });
  }

  /* ---------------- Kumru: iki kişilik taksi dronu (özgün tasarım) ---------------- */
  function kumruYap() {
    const g = new THREE.Group();
    const inci = new THREE.MeshPhysicalMaterial({ color: '#f3f1ec', roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 });
    const turkuaz = new THREE.MeshStandardMaterial({ color: '#2ec4c9', roughness: 0.35, metalness: 0.3, emissive: '#0b5e61', emissiveIntensity: 0.3 });
    const koyu = new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.5, metalness: 0.5 });
    const cam = new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.28, roughness: 0.03, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const koltukM = new THREE.MeshStandardMaterial({ color: '#7b2d26', roughness: 0.8 });
    const Kx = { g };
    // gövde: damla biçimli kabin tabanı (önü yuvarlak, arkası sivrilir); burun −z
    const gov = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 18, 0, PI * 2, PI * 0.5, PI * 0.5), inci);
    gov.scale.set(0.95, 0.55, 1.45); gov.position.y = 0.2; g.add(gov);
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.03, 28), turkuaz); ust.scale.set(1, 1, 1.45); ust.position.y = 0.2; g.add(ust);   // bel şeridi
    const kuyruk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 12), inci); kuyruk.rotation.x = PI / 2; kuyruk.position.set(0, 0.2, 0.5); g.add(kuyruk);
    const yuz = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.16), turkuaz); yuz.position.set(0, 0.29, 0.6); g.add(yuz);   // dikey kuyruk yüzgeci
    // iki koltuk yan yana (pilot solda), arkalık ve gösterge paneli
    for (const sx of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.13), koltukM); o.position.set(sx * 0.08, 0.215, 0.03); g.add(o);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.025), koltukM); a.position.set(sx * 0.08, 0.27, 0.115); a.rotation.x = -0.15; g.add(a);   // alçak arkalık: arkadan pilotun başı ve omuzları görünsün
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.08), koyu); panel.position.set(0, 0.29, -0.2); panel.rotation.x = 0.5; g.add(panel);
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.035), new THREE.MeshBasicMaterial({ color: '#6fd2ff' })); ekran.position.set(-0.06, 0.312, -0.172); ekran.rotation.x = -0.6; g.add(ekran);
    // kumanda kolları (pilot koltuğunun önünde iki kol)
    Kx.kollar = [];
    for (const dx of [-0.035, 0.035]) {
      const p = new THREE.Group(); p.position.set(-0.08 + dx * 1.3, 0.25, -0.1); g.add(p);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.06, 6), koyu); c.position.y = 0.03; p.add(c);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), turkuaz); t.position.y = 0.062; p.add(t);
      Kx.kollar.push(p);
    }
    // kanopi: önden menteşeli cam kubbe (binerken yukarı kalkar)
    const kan = new THREE.Group(); kan.position.set(0, 0.215, -0.36); g.add(kan); Kx.kanopi = kan;
    const kc = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 14, 0, PI * 2, 0, PI * 0.5), cam); kc.scale.set(0.92, 0.75, 1.3); kc.position.set(0, 0, 0.36); kan.add(kc);
    const kcer = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.008, 6, 40), turkuaz); kcer.scale.set(0.92, 1.3, 1); kcer.rotation.x = PI / 2; kcer.position.set(0, 0.003, 0.36); kan.add(kcer);
    // dört kanallı rotor (kısa kollarla)
    Kx.pervane = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = sx * 0.5, z = sz * 0.36 + 0.03, y = 0.24;
      const kol = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x) - 0.2, 0.025, 0.05), turkuaz); kol.position.set(x / 2 + sx * 0.06, y - 0.02, z * 0.85); kol.rotation.y = Math.atan2(-z * 0.15, x) * 0.2; g.add(kol);
      const kanal = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 32), inci); kanal.rotation.x = PI / 2; kanal.position.set(x, y, z); g.add(kanal);
      const ic = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 32, 1, true), koyu); ic.position.set(x, y, z); g.add(ic);
      const p = new THREE.Group(); p.position.set(x, y + 0.005, z); g.add(p);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.03), koyu); b.position.x = 0.075; const k = new THREE.Group(); k.rotation.y = i / 3 * PI * 2; k.add(b); p.add(k); }
      const disk = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0, depthWrite: false })); disk.rotation.x = -PI / 2; p.add(disk);
      p.userData = { disk, yon: (sx * sz > 0 ? 1 : -1) }; Kx.pervane.push(p);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: sz < 0 ? '#ffffff' : '#ff3b3b' })); led.position.set(x + sx * 0.19, y, z); g.add(led);
    }
    // kızaklar
    for (const sx of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), koyu); k.rotation.x = PI / 2; k.position.set(sx * 0.18, 0.012, 0); g.add(k);
      for (const z of [-0.18, 0.18]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 6), koyu); d.position.set(sx * 0.16, 0.07, z); d.rotation.z = sx * 0.3; g.add(d); }
    }
    // gövdede ad: KUMRU
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const gc = c.getContext('2d');
    gc.fillStyle = '#2ec4c9'; gc.font = 'bold 44px system-ui, sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.fillText('KUMRU', 128, 34);
    const yd = new THREE.CanvasTexture(c); yd.encoding = THREE.sRGBEncoding;
    for (const sx of [-1, 1]) { const y = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshBasicMaterial({ map: yd, transparent: true, depthWrite: false })); y.position.set(sx * 0.284, 0.165, 0.1); y.rotation.y = sx * PI / 2; g.add(y); }
    g.traverse((o) => { if (o.isMesh && o.material !== cam) o.castShadow = true; });
    return Kx;
  }

  /* ---------------- durum ---------------- */
  const P = { x: 0, z: 0, yaw: 0, faz: 0 };   // pilot (yürürken)
  const KU = { x: 0, z: 0, y: 0, yaw: 0 };    // park hâlindeki Kumru
  let binT = 0, kamYaw = 0;
  const _v = new THREE.Vector3();
  const KOLTUK = new THREE.Vector3(-0.08, 0.2, 0.06);   // pilot kalçasının Kumru'daki yerel yeri

  function ufoYerel(r, a) { return [U.x + Math.cos(a) * r, U.z + Math.sin(a) * r]; }
  function hazirla(sahne) {
    if (pilot) return true;
    if (!window.IST_SEYIR || !IST_SEYIR.ufo || !IST_SEYIR.ufo()) return false;
    U = IST_SEYIR.ufo();
    pilot = pilotYap(); pilot.g.visible = false; sahne.add(pilot.g);
    kumru = kumruYap(); sahne.add(kumru.g);
    // park yeri: kapının yanında, burnu kapıya dönük
    const a = U.kapiA + 0.75, [x, z] = ufoYerel(2.45, a);
    KU.x = x; KU.z = z; KU.y = U.cy - 0.95; KU.yaw = Math.atan2(-(U.x + Math.cos(U.kapiA) * 5 - x), -(U.z + Math.sin(U.kapiA) * 5 - z));
    kumru.g.position.set(KU.x, KU.y, KU.z); kumru.g.rotation.y = KU.yaw;
    // özel giriş pedi: kapının tam karşısında ışık sütunu
    const pa = U.kapiA + PI, [px, pz] = ufoYerel(4.1, pa);
    ped = new THREE.Group(); ped.position.set(px, U.cy - 0.94, pz); sahne.add(ped);
    const halka = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32), new THREE.MeshBasicMaterial({ color: '#ffcf5a', side: THREE.DoubleSide })); halka.rotation.x = -PI / 2; ped.add(halka);
    const ic = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); ic.rotation.x = -PI / 2; ic.position.y = 0.003; ped.add(ic);
    const isin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); isin.position.y = 1.1; ped.add(isin); ped.userData.isin = isin;
    ped.userData.pa = pa;
    return true;
  }

  /* ---------------- dışa açılanlar ---------------- */
  K.yuruyor = () => K.faz === 'yuru' || K.faz === 'bin' || K.faz === 'in';
  K.kur = function (sahne) {
    if (!window.IST_SEYIR || !IST_SEYIR.acik()) return;
    if (!hazirla(sahne)) return;
    const d = document.getElementById('bMenu');
    if (d && !dugme) {
      dugme = document.createElement('button'); dugme.type = 'button'; dugme.id = 'bKumru'; dugme.textContent = 'Kumru';
      dugme.title = 'Sana özel: Çamlıca seyir dairesinde pilot olarak başla, Kumru\'ya bin (G tuşu)';
      d.parentNode.insertBefore(dugme, d);
      dugme.addEventListener('click', () => { dugme.blur(); K.dugmeBas(); });
      addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat && typeof durum !== 'undefined' && durum === 'ucus') K.dugmeBas(); });
    }
  };
  K.dugmeBas = function () {
    if (typeof uc === 'undefined' || !uc || uc.dustu) return;
    if (!K.faz) return K.basla();
    if (K.faz === 'uc') return K.in();
  };
  K.basla = function () {   // özel girişten pilot olarak başla
    if (!pilot) return;
    const [x, z] = ufoYerel(4.1, ped.userData.pa);
    P.x = x; P.z = z; P.yaw = Math.atan2(x - U.x, z - U.z); P.faz = 0;   // merkeze dönük (ileri = −z yerel)
    K.faz = 'yuru'; binT = 0; kamYaw = P.yaw; K.belirT = 1.2; K.ani = true;
    pilot.g.visible = true; pilot.taban = U.cy - 0.95; pilot.g.position.set(P.x, pilot.taban, P.z); pilot.g.rotation.y = P.yaw;
    kumru.g.position.set(KU.x, KU.y, KU.z); kumru.g.rotation.set(0, KU.yaw, 0); kumru.kanopi.rotation.x = 0;
    if (typeof bildir === 'function') bildir('Özel giriş: Kumru\'ya yürü (ok tuşları / sağ kol), yaklaşınca biner.', 3800);
    if (dugme) dugme.textContent = 'Kumru';
  };
  K.in = function () {
    if (!uc.yerde || !U || !(window.IST_SEYIR && IST_SEYIR.icMekan(uc.poz))) { if (typeof bildir === 'function') bildir('Kumru\'dan yalnız Çamlıca seyir dairesinde yere inince inebilirsin.', 2600); return; }
    KU.x = uc.poz.x; KU.z = uc.poz.z; KU.y = U.cy - 0.95; KU.yaw = uc.yaw;
    K.faz = 'in'; binT = 0;
  };
  // pilotu dron konumuna bağla (yürürken fizik durur, UFO kapısı ve kartlar pilota göre çalışır)
  function ucSabitle(x, y, z) {
    uc.poz.set(x, y, z); uc.hiz.set(0, 0, 0); uc.yerde = true; uc.gaz = 0; uc.gazK = 0; uc.pitch = uc.roll = 0;
    if (uc.onceki) uc.onceki.copy(uc.poz); if (uc._son) uc._son.copy(uc.poz);
  }
  K.adim = function (dt) {
    if (!K.faz || !pilot) return;
    if (typeof uc === 'undefined' || !uc) return;
    if (K.faz === 'yuru') {
      const ileri = typeof girdi !== 'undefined' ? girdi.pitch : 0, don = typeof girdi !== 'undefined' ? girdi.yaw + girdi.roll * 0.6 : 0;
      P.yaw -= don * dt * 2.2;
      const v = Math.max(-0.5, Math.min(1, ileri)) * 0.45;
      let nx = P.x - Math.sin(P.yaw) * v * dt, nz = P.z - Math.cos(P.yaw) * v * dt;
      const r = Math.hypot(nx - U.x, nz - U.z);
      const rr = Math.max(1.15, Math.min(4.85, r)); nx = U.x + (nx - U.x) / r * rr; nz = U.z + (nz - U.z) / r * rr;   // dairenin içinde kal
      // park hâlindeki Kumru'nun içinden geçme
      const dk = Math.hypot(nx - KU.x, nz - KU.z);
      if (dk < 0.42) { nx = KU.x + (nx - KU.x) / dk * 0.42; nz = KU.z + (nz - KU.z) / dk * 0.42; }
      P.x = nx; P.z = nz; P.faz += Math.abs(v) * dt * 28;
      yurumePoz(pilot, P.faz, Math.min(1, Math.abs(v) / 0.3));
      pilot.g.position.x = P.x; pilot.g.position.z = P.z; pilot.g.rotation.y = P.yaw;
      ucSabitle(P.x, U.cy - 0.95 + 0.05, P.z);
      if (Math.hypot(P.x - KU.x, P.z - KU.z) < 0.47) { K.faz = 'bin'; binT = 0; K.binBas = { x: P.x, z: P.z, yaw: P.yaw }; }
    } else if (K.faz === 'bin' || K.faz === 'in') {
      binT += dt;
      const giris = K.faz === 'bin', T = 2.8;
      const u = Math.min(1, binT / T);
      // kanopi: 0–0,25 açılır, 0,75–1 kapanır
      const kap = u < 0.25 ? u / 0.25 : u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
      kumru.kanopi.rotation.x = -kap * 1.0;
      // koltuğun dünya konumu
      _v.copy(KOLTUK).applyAxisAngle(new THREE.Vector3(0, 1, 0), KU.yaw).add(new THREE.Vector3(KU.x, KU.y, KU.z));
      const yanA = KU.yaw + PI / 2, yx = KU.x - Math.cos(KU.yaw) * 0.45, yz = KU.z + Math.sin(KU.yaw) * 0.45;   // kapı tarafı (sol)
      let s = giris ? Math.max(0, Math.min(1, (u - 0.2) / 0.5)) : 1 - Math.max(0, Math.min(1, (u - 0.2) / 0.5));
      s = s * s * (3 - 2 * s);
      const bx = giris ? K.binBas.x : yx, bz = giris ? K.binBas.z : yz;
      const x = bx + (_v.x - bx) * s, z = bz + (_v.z - bz) * s, y = U.cy - 0.95 + (_v.y - 0.18 - (U.cy - 0.95)) * s + Math.sin(s * PI) * 0.12;
      pilot.taban = y; pilot.g.position.set(x, y, z);
      const yaw0 = giris ? K.binBas.yaw : yanA;
      pilot.g.rotation.y = yaw0 + Math.atan2(Math.sin(KU.yaw - yaw0), Math.cos(KU.yaw - yaw0)) * s;
      if (s > 0.6) oturPoz(pilot, [[0, 0], [0, 0]]); else yurumePoz(pilot, binT * 8, 0.6);
      pilot.g.position.y = y;
      ucSabitle(KU.x, KU.y + 0.05, KU.z);
      if (u >= 1) {
        if (giris) {   // uçuşa geç: dron Kumru'nun yerinde
          K.faz = 'uc'; uc.yaw = KU.yaw; ucSabitle(KU.x, KU.y + (typeof fz !== 'undefined' ? fz.ayak : 0.05), KU.z);
          if (typeof bildir === 'function') bildir('Kumru hazır. Kalkış! Dairede yere inip düğmeye basınca inersin.', 3200);
          if (dugme) dugme.textContent = 'Kumru\'dan in';
        } else {
          K.faz = 'yuru'; P.x = yx; P.z = yz; P.yaw = yanA; pilot.taban = U.cy - 0.95; kumru.kanopi.rotation.x = 0;
          if (dugme) dugme.textContent = 'Kumru';
        }
      }
    }
  };
  // her kare (dronCiz'den sonra): görünürlükler, Kumru'nun dronu izlemesi, eller ve kollar
  K.ciz = function (dt) {
    if (!pilot || typeof dron === 'undefined' || !dron) return;
    const t = performance.now() / 1000;
    if (ped) { const i = ped.userData.isin; const hedef = K.belirT > 0 ? 0.32 : 0.06; i.material.opacity += (hedef - i.material.opacity) * Math.min(1, dt * 4); if (K.belirT > 0) K.belirT -= dt; ped.children[1].material.opacity = 0.25 + 0.15 * Math.sin(t * 3); }
    if (!K.faz) return;
    if (K.faz === 'uc') {
      dron.visible = false;
      kumru.g.position.copy(uc.poz); kumru.g.position.y -= (typeof fz !== 'undefined' ? fz.ayak : 0);
      kumru.g.quaternion.copy(dron.quaternion);
      // pilot koltukta: Kumru ile birlikte
      _v.copy(KOLTUK).applyQuaternion(dron.quaternion).add(kumru.g.position);
      pilot.g.position.copy(_v).y -= 0.18 * Math.cos(uc.pitch) * Math.cos(uc.roll); pilot.g.quaternion.copy(dron.quaternion);
      const g = typeof girdi !== 'undefined' ? girdi : { yaw: 0, tirman: 0, roll: 0, pitch: 0 };
      const sol = [g.yaw, g.tirman != null ? g.tirman : 0], sag = [g.roll, g.pitch];
      oturPoz(pilot, [sol, sag]);
      kumru.kollar[0].rotation.set(-sol[1] * 0.4, 0, -sol[0] * 0.4); kumru.kollar[1].rotation.set(-sag[1] * 0.4, 0, -sag[0] * 0.4);
      const devir = uc.gaz > 0.01 || !uc.yerde ? Math.max(uc.gaz, 0.2) : 0.04;
      for (const p of kumru.pervane) { p.rotation.y += p.userData.yon * devir * 60 * dt; p.userData.disk.material.opacity = Math.max(0, Math.min(0.3, (devir - 0.1) * 0.5)); p.children.forEach((c) => { if (c !== p.userData.disk) c.visible = devir < 0.35; }); }
      kumru.kanopi.rotation.x = 0;
    } else {
      dron.visible = false;
      kumru.g.position.set(KU.x, KU.y, KU.z); kumru.g.rotation.set(0, KU.yaw, 0);
      for (const p of kumru.pervane) { p.userData.disk.material.opacity = 0; p.children.forEach((c) => { c.visible = true; }); }
    }
  };
  // kamera: yürürken pilotun arkasından omuz hizası; uçarken Kumru'yu saran takip kamerası
  K.kamera = function (dt) {
    if (!K.faz || typeof kamera === 'undefined') return false;
    if (typeof kameraModu !== 'undefined' && kameraModu === 1 && K.faz === 'uc') return false;   // FPV: oyunun kendi kamerası
    let hx, hy, hz, yaw, d, h;
    if (K.faz === 'uc') { hx = uc.poz.x; hy = uc.poz.y + 0.15; hz = uc.poz.z; yaw = uc.yaw; d = 2.1; h = 0.65; }
    else { hx = pilot.g.position.x; hy = pilot.taban + 0.3; hz = pilot.g.position.z; yaw = K.faz === 'yuru' ? P.yaw : pilot.g.rotation.y; d = 0.85; h = 0.25; }
    kamYaw += Math.atan2(Math.sin(yaw - kamYaw), Math.cos(yaw - kamYaw)) * Math.min(1, dt * 4);
    let kx = hx + Math.sin(kamYaw) * d, kz = hz + Math.cos(kamYaw) * d, ky = hy + h;
    if (K.faz !== 'uc' && U) {   // dairenin camının içinde kal
      const r = Math.hypot(kx - U.x, kz - U.z); if (r > 4.85) { kx = U.x + (kx - U.x) / r * 4.85; kz = U.z + (kz - U.z) / r * 4.85; }
      ky = Math.min(ky, U.cy + 1.2);
    }
    _v.set(kx, ky, kz); if (K.faz === 'uc' && window.IST_SEYIR && IST_SEYIR.kameraSinir) IST_SEYIR.kameraSinir(uc.poz, _v);
    kamera.position.lerp(_v, Math.min(1, dt * 6));
    if (K.ani) { kamera.position.copy(_v); K.ani = false; }
    kamera.lookAt(hx - Math.sin(kamYaw) * 0.6, hy, hz - Math.cos(kamYaw) * 0.6);
    kamera.fov = 62; kamera.near = 0.02; kamera.updateProjectionMatrix();
    return true;
  };
  K.sifirla = function () {   // uçuş bitince/yeniden başlayınca
    K.faz = null; if (pilot) pilot.g.visible = false; if (dugme) dugme.textContent = 'Kumru';
    if (kumru) { kumru.g.position.set(KU.x, KU.y, KU.z); kumru.g.rotation.set(0, KU.yaw, 0); }
  };
  K._ic = () => ({ pilot, kumru, P, KU, U });
  window.KUMRU = K;
})();
