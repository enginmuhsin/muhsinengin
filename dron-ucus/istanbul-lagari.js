/* Maket İstanbul — LAGARİ (Aralık 2026, sahibin "zaman yolculuğu" isteğinin ikinci olayı)
   Sarayburnu'ndaki fişek rampasına konan oyuncuya "Lagari olmak ister misin?" sorulur.
   Evet derse 1633 İstanbul'una ışınlanır (ya da burada fırlar): yedi kollu barut fişeğiyle göğe çıkar,
   barut bitip düşmeye başlayınca kartal kanatlarını açar ve Sinan Paşa (İncili) Köşkü önünde denize süzülür.
   Kaynak: Evliya Çelebi, Seyahatname I (TDV İslâm Ansiklopedisi, "Hasan Çelebi, Lâgarî"); tarihçiler rivayet olarak anar.
   Ana betik bağlantıları HAZERFEN ile aynıdır: kanatOyunu() → LAGARI.adim / kamera / bitir, IST bloğu → LAGARI.her,
   tuş H ve oyun kolu A → LAGARI.dugmeA(). Birim: 1 birim = 10 m. */
(function () {
  'use strict';
  const L = { aktif: false };
  const I = () => window.ISTANBUL;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI;
  const YIL = 1633;
  const DONEM = () => (window.IST_DONEM && IST_DONEM.yil) || 0;
  const BURADA = () => DONEM() && Math.abs(DONEM() - YIL) <= 2;   // 1632–1635 haritasındaysak ışınlanmaya gerek yok

  /* ---------------- yerler ---------------- */
  // rampa: Sarayburnu'nun ucu; köşk: Sinan Paşa (İncili) Köşkü, sarayın Marmara surları üstünde (1590, 1872'de demiryolu yapılırken yıkıldı; yeri yaklaşık)
  let RX = 23, RZ = -1, RY = 0.05, KX = 33, KZ = 31, KY = 0.05, HX = 37, HZ = 31, KYON = 0;
  let yerTamam = false;
  function yerKur() {
    const ist = I(); if (!ist || !ist.P || yerTamam) return;
    const r = ist.P(41.0158, 28.9864); RX = r[0]; RZ = r[1]; RY = ist.zemin(RX, RZ).y;
    const k = ist.P(41.0130, 28.9879); KX = k[0]; KZ = k[1]; KY = ist.zemin(KX, KZ).y;
    // hedef: köşkün önünde, kıyıdan biraz açıkta deniz
    let hx = KX, hz = KZ, n = 0;
    while (!ist.zemin(hx, hz).su && n < 40) { hx += 0.25; n++; }
    KX = hx - 1.2; KY = ist.zemin(KX, KZ).y;   // köşk surların önünde, tam kıyıda
    HX = hx + 4.6; HZ = hz;
    // fişeğin eğileceği yön: rampa ile hedefin ortasının açığı, deniz üstü (doğrudan hedefe eğilirse saray bahçesinin üstünden geçer)
    let ax = (RX + HX) / 2 + 6, az = (RZ + HZ) / 2 - 3; n = 0;
    while (!ist.zemin(ax, az).su && n < 40) { ax += 0.5; n++; }
    KYON = Math.atan2(-(ax - RX), -(az - RZ));
    yerTamam = true;
  }

  /* ---------------- fizik ---------------- */
  const G = 6;                       // yerçekimi (birim/sn², oyunun ölçeği; Hazerfen'le aynı)
  const ITKI = 8.8, YANMA = 4.2;     // barutun itişi ve yanma süresi (sn)
  // kanatla süzülme: Hazerfen'den daha kısa kanatlar, daha çok paraşüt gibi (alçalma daha hızlı)
  const V0 = 4.2, VS = 2.4, BATMA = 1.25;
  function batma(V) { const r = V / V0; return BATMA * (0.5 * r * r + 0.5 / (r * r)); }
  function suzul(s, g, dt) {
    if (g.pitch < -0.5) {   // ↓ basılı: kanatları paraşüt gibi gerip yavaşla, neredeyse dik alçal (halkanın üstünde inmek için)
      s.para = true;
      s.V += (1.3 - s.V) * Math.min(1, dt * 1.8); s.gam += (-0.2 - s.gam) * Math.min(1, dt * 2);
      const bt = Math.max(-1, Math.min(1, g.roll + g.yaw * 0.7)) * 0.4;
      s.phi += (bt - s.phi) * Math.min(1, dt * 3);
      s.psi -= Math.tan(s.phi) * 2.2 * dt;
      const vy = -2.2 - Math.max(0, s.V - 1.3) * 0.3;
      s.vx = -Math.sin(s.psi) * s.V; s.vz = -Math.cos(s.psi) * s.V; s.vy = vy;
      s.x += s.vx * dt; s.z += s.vz * dt; s.y += vy * dt;
      return;
    }
    if (s.para) { s.para = false; s.V = Math.max(s.V, VS + 0.3); s.gam = -0.4; }   // paraşüt bırakılınca burun inik, yeniden hız alır
    const stall = s.V < VS;
    let gt = g.pitch ? -0.34 * g.pitch : Math.max(-0.15, Math.min(0.1, 0.5 * (s.V - V0) / V0));
    if (stall) gt = Math.min(gt, -0.3);
    s.gam += (gt - s.gam) * Math.min(1, dt * 2.5);
    const bt = Math.max(-1, Math.min(1, g.roll + g.yaw * 0.7)) * 0.6;
    s.phi += (bt - s.phi) * Math.min(1, dt * 3);
    s.psi -= Math.tan(s.phi) * 5 / Math.max(2.6, s.V) * dt;
    s.V += (-G * Math.sin(s.gam) - (s.V > V0 ? 0.45 * (s.V - V0) : 0)) * dt;
    s.V = Math.max(2, s.V);
    const vy = s.V * Math.sin(s.gam) - batma(s.V) / Math.cos(s.phi) - (stall ? (VS - s.V) * 1.4 : 0);
    const yat = s.V * Math.cos(s.gam);
    s.vx = -Math.sin(s.psi) * yat; s.vz = -Math.cos(s.psi) * yat; s.vy = vy;
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += vy * dt;
  }
  // fişek: itiş yönü dikey + öne/yana eğim (oyuncu çubukla eğer), hava direnci
  function roket(s, g, dt, itki) {
    s.psi -= (g.yaw || 0) * 0.8 * dt;
    const ef = 0.16 + 0.3 * (g.pitch || 0), er = 0.3 * (g.roll || 0);
    s.ef += (ef - s.ef) * Math.min(1, dt * 3); s.er += (er - s.er) * Math.min(1, dt * 3);
    const fx = -Math.sin(s.psi), fz = -Math.cos(s.psi), rx = Math.cos(s.psi), rz = -Math.sin(s.psi);
    let dx = fx * s.ef + rx * s.er, dz = fz * s.ef + rz * s.er, dy = 1;
    const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    s.yon.set(dx, dy, dz);
    const v = Math.hypot(s.vx, s.vy, s.vz), k = 0.035 * v;
    s.vx += (itki * dx - k * s.vx) * dt;
    s.vy += (itki * dy - G - k * s.vy) * dt;
    s.vz += (itki * dz - k * s.vz) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
  }
  L._roket = roket; L._suzul = suzul;

  function zeminH(x, z, y) { return typeof zeminY === 'function' ? zeminY(x, z, y) : I().zemin(x, z).y; }
  function duvar(x, z, y) {
    if (typeof KUTULAR === 'undefined') return null;
    for (const k of KUTULAR) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y > k.y0 && y < k.ust - 0.15) return k;
    return null;
  }

  /* ---------------- görünüş ---------------- */
  function malz(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.05 }, o || {})); }
  let adam = null, kanatlar = [], fisek = null, alev = null, kovan = null, rampa = null, kosk = null, hedef = null, dumanlar = [], patlar = [];
  function adamYap() {   // yüzüstü uçan adam (burun -z); fişekte dik oturur (rotation.x = PI/2)
    const g = new THREE.Group();
    const kaftan = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.24, 10), malz('#2f5a8e'));
    kaftan.rotation.x = PI / 2; g.add(kaftan);
    const kusak = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 16), malz('#c0262d')); kusak.position.z = -0.01; g.add(kusak);
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), malz('#d8a985')); bas.position.set(0, 0.012, -0.15); g.add(bas);
    const sakal = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.03, 8), malz('#4a3423')); sakal.position.set(0, -0.012, -0.172); sakal.rotation.x = -PI / 2 - 0.4; g.add(sakal);
    const kavuk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.06, 12), malz('#f3efe4')); kavuk.position.set(0, 0.03, -0.185); kavuk.rotation.x = -PI / 2 + 0.35; g.add(kavuk);
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.13, 6), malz('#5c3d2d')); b.rotation.x = PI / 2; b.position.set(sx * 0.022, -0.005, 0.17); g.add(b);
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.03), malz('#c9a24a')); c.position.set(sx * 0.022, -0.012, 0.24); g.add(c);
    }
    // elde tutulan kartal kanatları: ahşap çıta + kahverengi, uçları koyu tüyler
    const t1 = malz('#a07a4e', { side: THREE.DoubleSide }), t2 = malz('#4b3320', { side: THREE.DoubleSide }), cita = malz('#5a3d22');
    for (const sx of [-1, 1]) {
      const k = new THREE.Group(); k.position.set(sx * 0.045, 0.01, -0.06);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6), cita); c.rotation.z = PI / 2; c.position.x = sx * 0.21; k.add(c);
      for (let i = 0; i < 8; i++) {
        const u = (i + 0.5) / 8, boy = 0.11 + 0.06 * Math.sin(u * PI);
        const t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, boy), i > 5 ? t2 : t1);
        t.rotation.x = -PI / 2; t.rotation.z = sx * (0.05 + u * 0.3);
        t.position.set(sx * (0.03 + u * 0.39), -0.002 * i, boy / 2 - 0.005); k.add(t);
      }
      g.add(k); kanatlar.push({ k, sx });
    }
    g.rotation.order = 'YXZ'; g.scale.setScalar(1.15);
    return g;
  }
  function fisekYap() {   // yedi kollu fişek: ortada bir, çevresinde altı kâğıt-kamış kovan; üstte oturak
    const g = new THREE.Group();
    const kirmizi = malz('#b8322b'), beyaz = malz('#efe6d2'), uc = malz('#2c2420'), ip = malz('#8a6a3a');
    const kol = (x, z, boy, m) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, boy, 10), m); c.position.set(x, boy / 2, z); g.add(c);
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.047, 0.09, 10), uc); t.position.set(x, boy + 0.045, z); g.add(t);
    };
    kol(0, 0, 0.72, kirmizi);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; kol(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.6, i % 2 ? kirmizi : beyaz); }
    for (const h of [0.12, 0.36, 0.56]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 24), ip); b.rotation.x = PI / 2; b.position.y = h; g.add(b); }
    const otur = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), malz('#6b4a2c')); otur.position.y = 0.66; g.add(otur);
    return g;
  }
  function alevYap() {
    const g = new THREE.Group();
    const d = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    d.rotation.x = PI; d.position.y = -0.3; g.add(d);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1a8', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    i.rotation.x = PI; i.position.y = -0.17; g.add(i);
    return g;
  }
  function rampaYap() {   // ahşap fişek iskelesi: dört direk, sahanlık, merdiven, üstünde bekleyen fişek
    const g = new THREE.Group(), ah = malz('#7a5634'), ah2 = malz('#5e4128');
    for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), ah); d.position.set(x, 0.25, z); g.add(d);
    }
    const sah = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.86), ah2); sah.position.y = 0.52; g.add(sah);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.07), ah); b.position.set(0, 0.11 + i * 0.12, 0.5 + (3 - i) * 0.1); g.add(b); }
    const f = fisekYap(); f.position.y = 0.545; g.add(f); g.userData.fisek = f;
    const sancak = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), new THREE.MeshBasicMaterial({ color: '#c0262d', side: THREE.DoubleSide }));
    sancak.position.set(0.58, 1.05, -0.4); g.add(sancak);
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), ah2); direk.position.set(0.35, 0.6, -0.4); g.add(direk);
    g.userData.sancak = sancak;
    return g;
  }
  function koskYap() {   // Sinan Paşa (İncili) Köşkü: surların önünde kemerli taş altyapı (bir kemer Sarayburnu, iki kemer Ahırkapı yönünde), üstünde kurşun örtülü köşk
    const g = new THREE.Group(), tas = malz('#c9bea6'), koyu = malz('#3a3430'), kursun = malz('#8f99a1', { metalness: 0.3, roughness: 0.5 }), ahsap = malz('#e8dcc0');
    const alt = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 3.4), tas); alt.position.y = 0.55; g.add(alt);
    [-1.1, 0.25, 1.15].forEach((z) => { const k = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.6), koyu); k.position.set(0.91, 0.32, z); g.add(k); });
    const sur = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 5), tas); sur.position.set(-1.1, 0.9, 0); g.add(sur);
    const kosk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 2.6), ahsap); kosk.position.y = 1.48; g.add(kosk);
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.26), koyu); p.position.set(0.76, 1.5, -1 + i * 0.5); g.add(p); }
    const sacak = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 3), malz('#7a5634')); sacak.position.y = 1.88; g.add(sacak);
    const cati = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.7, 4), kursun); cati.scale.set(0.7, 1, 1.2); cati.rotation.y = PI / 4; cati.position.y = 2.25; g.add(cati);
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, PI * 2, 0, PI / 2), kursun); kubbe.position.y = 2.45; g.add(kubbe);
    const alem = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 6), malz('#d9a63c', { metalness: 0.6 })); alem.position.y = 2.85; g.add(alem);
    return g;
  }
  function hedefYap() {   // köşkün önünde, denizde sarı halka ve ışık sütunu
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.TorusGeometry(5, 0.14, 8, 56), new THREE.MeshBasicMaterial({ color: '#f2c14e' })); h.rotation.x = PI / 2; h.position.y = 0.1; g.add(h);
    const ic = new THREE.Mesh(new THREE.CircleGeometry(4.9, 48), new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.16, depthWrite: false })); ic.rotation.x = -PI / 2; ic.position.y = 0.07; g.add(ic);
    const isik = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.6, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide })); isik.position.y = 17; g.add(isik);
    g.userData.isik = isik;
    return g;
  }
  // duman: rampadan göğe beyaz-gri iz
  const DUMAN_N = 70;
  function dumanKur(sh) {
    const geo = new THREE.SphereGeometry(0.12, 7, 5);
    for (let i = 0; i < DUMAN_N; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#d9d4cc', transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.userData = { t: 9 }; sh.add(m); dumanlar.push(m);
    }
  }
  let dumanSira = 0, dumanSay = 0;
  function dumanAt(x, y, z) {
    const m = dumanlar[dumanSira++ % DUMAN_N];
    m.position.set(x + (Math.random() - 0.5) * 0.08, y, z + (Math.random() - 0.5) * 0.08);
    m.userData = { t: 0, vx: (Math.random() - 0.5) * 0.3, vy: 0.15, vz: (Math.random() - 0.5) * 0.3 };
    m.visible = true;
  }
  function dumanAdim(dt) {
    for (const m of dumanlar) {
      const d = m.userData; if (d.t > 3) { m.visible = false; continue; }
      d.t += dt; m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt;
      const r = 1 + d.t * 1.3; m.scale.setScalar(r);
      const uz = typeof kamera !== 'undefined' ? kamera.position.distanceTo(m.position) : 99;   // kameraya yakın duman saydamlaşır, ekranı kaplamasın
      m.material.opacity = Math.max(0, 0.5 * (1 - d.t / 3)) * Math.max(0, Math.min(1, (uz - 1.5 - r * 0.25) / 2.5));
    }
  }
  // havai fişek patlaması (Evliya: havadayken başka fişekler yakıp denizin yüzünü aydınlattı)
  const RENK = ['#ffd34d', '#ff6a3d', '#7fd6ff', '#ff4fa3', '#b6ff6a', '#ffffff'];
  let kivDoku = null;
  function kivilcim() {   // yuvarlak, kenarı yumuşak kıvılcım dokusu (doku olmadan noktalar kare görünür)
    if (kivDoku) return kivDoku;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    kivDoku = new THREE.CanvasTexture(c); return kivDoku;
  }
  function patlat(x, y, z) {
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh) return;
    const N = 90, pos = new Float32Array(N * 3), hiz = [], renk = new THREE.Color(RENK[Math.floor(Math.random() * RENK.length)]);
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * PI * 2, r = Math.sqrt(1 - u * u), v = 2.2 + Math.random() * 0.8;
      hiz.push([r * Math.cos(a) * v, u * v, r * Math.sin(a) * v]); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: renk, size: 0.4, map: kivilcim(), transparent: true, opacity: 1, depthWrite: false }));
    p.frustumCulled = false; p.userData = { t: 0, hiz }; sh.add(p); patlar.push(p);
  }
  function patlarAdim(dt) {
    for (let j = patlar.length - 1; j >= 0; j--) {
      const p = patlar[j], d = p.userData; d.t += dt;
      const a = p.geometry.attributes.position.array, sur = Math.exp(-dt * 1.6);
      for (let i = 0; i < d.hiz.length; i++) { const h = d.hiz[i]; h[0] *= sur; h[1] = h[1] * sur - 1.2 * dt; h[2] *= sur; a[i * 3] += h[0] * dt; a[i * 3 + 1] += h[1] * dt; a[i * 3 + 2] += h[2] * dt; }
      p.geometry.attributes.position.needsUpdate = true;
      p.material.opacity = Math.max(0, 1 - d.t / 2.2);
      if (d.t > 2.2) { p.parent && p.parent.remove(p); p.geometry.dispose(); p.material.dispose(); patlar.splice(j, 1); }
    }
  }
  function gorselKur() {
    if (adam) return;
    const sh = typeof sahne !== 'undefined' ? sahne : null; if (!sh || typeof THREE === 'undefined') return;
    yerKur();
    adam = adamYap(); fisek = fisekYap(); alev = alevYap(); kovan = fisekYap(); hedef = hedefYap(); rampa = rampaYap();
    fisek.add(alev); alev.position.y = 0;
    rampa.position.set(RX, RY, RZ); rampa.rotation.y = KYON; rampa.scale.setScalar(1.45);
    fisek.scale.setScalar(1.3); kovan.scale.setScalar(1.3);
    hedef.position.set(HX, 0, HZ);
    sh.add(adam); sh.add(fisek); sh.add(kovan); sh.add(hedef); sh.add(rampa);
    if (DONEM() && DONEM() < 1872) { kosk = koskYap(); kosk.position.set(KX, KY, KZ); sh.add(kosk); }   // köşk 1590–1872 arası vardı
    dumanKur(sh);
    gorunur(false);
  }
  function gorunur(v) {
    if (!adam) return;
    adam.visible = v; fisek.visible = v; hedef.visible = v; kovan.visible = false;
    rampa.userData.fisek.visible = !v;   // uçuşta rampadaki fişek kalkmış olur
  }

  /* ---------------- durum ---------------- */
  // faz: 'fitil' (geri sayım) → 'roket' (barut yanıyor) → 'serbest' (barut bitti, düşüyor) → 'kanat' (süzülüyor) → 'bitti'
  const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, V: 0, gam: 0, psi: 0, phi: 0, ef: 0.16, er: 0, yon: null };
  let faz = null, sure = 0, fazSure = 0, enYuksek = 0, kanatT = 0, ilkKare = true, tepePatladi = false;
  const kv = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, don: 0 };   // düşen boş fişek kovanı
  let kamP = null, kamH = null;
  L.sor = false;

  function yakinMi(p) {
    if (!p || typeof uc === 'undefined' || !uc || uc.dustu) return false;
    const r = Math.hypot(p.x - RX, p.z - RZ);
    return r < 3.5 && p.y < RY + 6 && uc.hiz.length() < 3;
  }
  L.her = function (dt, p) {
    if (!adam && I() && I().P) gorselKur();
    if (rampa) { kanatT += dt; rampa.userData.sancak.rotation.y = Math.sin(kanatT * 2.6) * 0.35; }
    if (L.aktif) { L.sor = false; return; }
    const bos = typeof durum !== 'undefined' && durum === 'ucus' && !(window.GEZINTI && GEZINTI.aktif) && !(window.KUMRU && KUMRU.faz) && !(window.HAZERFEN && HAZERFEN.aktif) && !(window.TAKIYUDDIN && (TAKIYUDDIN.aktif || TAKIYUDDIN.mesgul())) && !(window.YANGIN && YANGIN.mesgul()) && !(window.IFTAR && IFTAR.mesgul()) && !(window.MAHYACI && MAHYACI.mesgul());
    const kart = $('lgKart'); if (!kart) return;
    const sor = bos && yakinMi(p) && kart.hidden && !(window.IST_DONEM && IST_DONEM.kartAcik());
    if (sor !== L.sor) { L.sor = sor; $('lgSor').hidden = !sor; }
    if (patlar.length) patlarAdim(dt);
  };
  L.kartAc = function () { if (L.aktif) return; $('lgSor').hidden = true; $('lgKart').hidden = false; L.sor = false; };
  L.kartKapat = function () { $('lgKart').hidden = true; };
  L.isinlan = function () { if (window.IST_DONEM) IST_DONEM.git(YIL, 'lagari'); else L.baslat(); };
  L.rampayaKoy = function (msg) {   // dronu rampanın yanına koy (zaman geçişinden sonra)
    if (typeof dronuKoy !== 'function') return;
    yerKur();
    const yaw = KYON, bx = RX - Math.cos(KYON) * 1.4, bz = RZ + Math.sin(KYON) * 1.4;   // rampanın yanında, hedefe bakarak
    dronuKoy(bx, zeminH(bx, bz, RY + 3) + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, bz, yaw, msg || '');
  };
  L.baslat = function () {
    if (typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    if (window.HAZERFEN && HAZERFEN.aktif) return;
    yerKur(); gorselKur();
    $('lgKart').hidden = true; $('lgSonuc').hidden = true; $('lgSor').hidden = true; $('lgHud').hidden = false; $('lgKanat').hidden = true;
    // rampa sahanlığındaki fişeğin tepesinde oturur
    s.x = RX; s.z = RZ; s.y = RY + 1.72;
    s.vx = s.vy = s.vz = 0; s.psi = KYON; s.ef = 0.16; s.er = 0; s.phi = 0; s.gam = 0; s.V = 0; s.para = false;
    if (!s.yon) s.yon = new THREE.Vector3(0, 1, 0); s.yon.set(0, 1, 0);
    faz = 'fitil'; sure = 0; fazSure = 0; enYuksek = 0; ilkKare = true; tepePatladi = false; L.aktif = true;
    kv.y = -10;
    gorunur(true);
    document.body.classList.add('hazerfen', 'lagari');
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0;
    if (typeof bildir === 'function') bildir('Fitil ateşlendi!', 1400);
  };
  L.bitir = function (sessiz) {
    if (!L.aktif) return;
    L.aktif = false; faz = null;
    gorunur(false);
    if (kovan) kovan.visible = false;
    $('lgHud').hidden = true; $('lgSonuc').hidden = true; $('lgKanat').hidden = true;
    document.body.classList.remove('hazerfen', 'lagari');
    if (!sessiz) L.rampayaKoy('Dronuna döndün: Sarayburnu\'ndaki fişek rampasındasın.');
  };
  function dronuTasi() {
    uc.poz.set(s.x, s.y, s.z); if (uc._son) uc._son.copy(uc.poz); if (uc.onceki) uc.onceki.copy(uc.poz);
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0; uc.yaw = s.psi;
  }
  function kanatAc() {
    if (faz !== 'serbest') return false;
    const h = Math.hypot(s.vx, s.vz);
    if (h > 0.4) s.psi = Math.atan2(-s.vx, -s.vz);
    s.V = Math.max(2.8, Math.min(7, Math.hypot(h, s.vy) * 0.65));
    s.gam = Math.max(-0.9, Math.min(0.1, Math.atan2(s.vy, Math.max(0.5, h)) * 0.6));
    s.phi = 0;
    faz = 'kanat'; fazSure = 0;
    $('lgKanat').hidden = true;
    if (typeof bildir === 'function') bildir('Kanatlar açıldı: köşkün önüne süzül!', 1600);
    return true;
  }
  L.kanatAc = kanatAc;
  L.adim = function (dt) {
    const g = typeof girdi !== 'undefined' ? girdi : { pitch: 0, roll: 0, yaw: 0 };
    sure += dt; fazSure += dt;
    if (faz === 'fitil') {
      if (Math.random() < dt * 6) dumanAt(s.x + 0.1, s.y - 0.3, s.z);   // fitilden ince duman
      if (fazSure > 2.2) { faz = 'roket'; fazSure = 0; if (typeof bildir === 'function') bildir('"Padişahım, İsa nebiyle konuşmaya gidiyorum!"', 2200); }
    } else if (faz === 'roket' || faz === 'serbest') {
      const yaniyor = faz === 'roket';
      roket(s, g, dt, yaniyor ? ITKI : 0);
      if (yaniyor) { dumanSay += dt; while (dumanSay > 0.035) { dumanSay -= 0.035; dumanAt(s.x - s.yon.x * 0.6, s.y - 0.65, s.z - s.yon.z * 0.6); } }
      if (yaniyor && fazSure > YANMA) {   // barut bitti: boş kovan düşer, Lagari kanatları açmalı
        faz = 'serbest'; fazSure = 0;
        Object.assign(kv, { x: s.x, y: s.y - 0.3, z: s.z, vx: s.vx * 0.8, vy: s.vy * 0.8, vz: s.vz * 0.8, don: 0 });
        kovan.visible = true;
        $('lgKanat').hidden = false;
      }
    } else if (faz === 'kanat') {
      suzul(s, g, dt);
    }
    if (!tepePatladi && faz !== 'fitil' && faz !== 'bitti' && s.vy < 0.5 && sure > 3) {   // tepede havai fişekler (Evliya: başka fişekler yakıp denizi aydınlattı)
      tepePatladi = true;
      const fx = -Math.sin(s.psi), fz = -Math.cos(s.psi);
      patlat(s.x + fx * 3 + fz * 1.5, s.y + 1.4, s.z + fz * 3 - fx * 1.5); patlat(s.x + fx * 3.5 - fz * 1.8, s.y + 0.6, s.z + fz * 3.5 + fx * 1.8);
      setTimeout(() => { if (L.aktif) patlat(s.x + fx * 4, s.y + 2.2, s.z + fz * 4); }, 450);
    }
    if (faz !== 'fitil' && faz !== 'bitti') {
      enYuksek = Math.max(enYuksek, s.y - RY);
      if (sure > 3) {
        const yer = zeminH(s.x, s.z, s.y + 0.1), du = duvar(s.x, s.z, s.y);
        if (du) son('bina');
        else if (s.y <= yer + 0.02) { const su = yer <= 0.05 && I().zemin(s.x, s.z).su; s.y = yer; son(su ? 'deniz' : 'kara'); }
        else if (s.y < -2) son('deniz');
      }
      if (Math.hypot(s.x - RX, s.z - RZ) > 180) son('kayip');
    }
    // boş kovan denize düşer
    if (kovan && kovan.visible) {
      kv.vy -= G * dt; kv.x += kv.vx * dt; kv.y += kv.vy * dt; kv.z += kv.vz * dt; kv.don += dt * 2.4;
      if (kv.y < zeminH(kv.x, kv.z, kv.y + 0.5)) kovan.visible = false;
    }
    dronuTasi();
    gorselAdim(dt);
    if (faz !== 'bitti') hudYaz();
  };
  L.dugmeA = function () {   // oyun kolu A / tuş H
    if (L.aktif) { if (faz === 'serbest') { kanatAc(); return true; } if (faz === 'bitti') { L.baslat(); return true; } return true; }
    if (!$('lgKart').hidden) { if (BURADA()) L.baslat(); else L.isinlan(); return true; }
    if (L.sor) { L.kartAc(); return true; }
    return false;
  };

  function gorselAdim(dt) {
    if (!adam) return;
    kanatT += dt;
    dumanAdim(dt); patlarAdim(dt);
    const ucuyor = faz === 'kanat' || (faz === 'bitti' && s.V > 0);
    if (faz === 'fitil' || faz === 'roket' || faz === 'serbest') {
      // fişek dik (itiş yönüne eğik), Lagari üstünde oturur, kanatlar katlı
      fisek.visible = faz !== 'serbest';
      fisek.position.set(s.x - (s.yon ? s.yon.x : 0) * 0.9, s.y - 0.92, s.z - (s.yon ? s.yon.z : 0) * 0.9);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.yon || new THREE.Vector3(0, 1, 0));
      fisek.quaternion.copy(q);
      alev.visible = faz === 'roket';
      if (alev.visible) { const t = 0.85 + Math.random() * 0.35; alev.scale.set(t, 0.8 + Math.random() * 0.6, t); }
      adam.position.set(s.x, s.y + 0.08, s.z);
      adam.rotation.set(PI / 2 - (faz === 'serbest' ? Math.min(1.2, fazSure * 1.5) : 0), s.psi, 0);
      for (const { k, sx } of kanatlar) { k.rotation.z = sx * (faz === 'serbest' ? 1.0 + Math.sin(kanatT * 9) * 0.25 : 1.35); k.scale.setScalar(0.55); }
    } else {
      fisek.visible = false;
      adam.position.set(s.x, s.y, s.z);
      adam.rotation.set(-s.gam * 0.9 + (ucuyor ? 0 : -0.2), s.psi, -s.phi);
      const esne = Math.sin(kanatT * 2.4) * 0.05 + Math.min(0.14, Math.max(-0.05, s.vy * -0.04));
      for (const { k, sx } of kanatlar) { k.rotation.z = sx * (esne + 0.08); k.scale.setScalar(1); }
    }
    if (kovan && kovan.visible) { kovan.position.set(kv.x, kv.y, kv.z); kovan.rotation.set(kv.don, 0, kv.don * 0.7); }
    if (hedef) { const yak = Math.min(1, Math.max(0, (Math.hypot(HX - s.x, HZ - s.z) - 6) / 25)); hedef.userData.isik.material.opacity = (0.11 + 0.06 * Math.sin(kanatT * 2.4)) * yak; hedef.userData.isik.visible = yak > 0.02; }
  }
  L.kamera = function (dt) {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    if (!kamP) { kamP = new THREE.Vector3(); kamH = new THREE.Vector3(); }
    const hp = new THREE.Vector3(), bak = new THREE.Vector3();
    const fx = -Math.sin(s.psi), fz2 = -Math.cos(s.psi);
    if (faz === 'fitil' || faz === 'roket' || faz === 'serbest') {
      // fişeğin arkasından ve biraz aşağıdan: hem Lagari hem altta Sarayburnu görünür
      const geri = faz === 'fitil' ? 3.2 : 4.2;
      hp.set(s.x - fx * geri + fz2 * 1.2, s.y + (faz === 'fitil' ? 0.9 : -0.4), s.z - fz2 * geri - fx * 1.2);
      bak.set(s.x + fx * 1.5, s.y + (faz === 'serbest' ? -0.6 : 0.9), s.z + fz2 * 1.5);
    } else if (faz === 'bitti') {
      hp.set(s.x - fx * 3.4 + 1.8, s.y + 2.4, s.z - fz2 * 3.4); bak.set(s.x, s.y + 0.1, s.z);
    } else {
      hp.set(s.x - fx * 1.4, s.y + 0.45, s.z - fz2 * 1.4);
      bak.set(s.x + fx * 5, s.y - 0.35 + Math.sin(s.gam) * 3, s.z + fz2 * 5);
    }
    const yer = zeminH(hp.x, hp.z, hp.y + 0.5); hp.y = Math.max(hp.y, yer + 0.35);
    const k = ilkKare ? 1 : 1 - Math.exp(-dt * 3.5), k2 = ilkKare ? 1 : 1 - Math.exp(-dt * 5);
    kamP.lerp(hp, k); kamH.lerp(bak, k2); ilkKare = false;
    kamera.position.copy(kamP); kamera.lookAt(kamH);
    kamera.fov = 66 + (faz === 'roket' ? Math.min(8, Math.hypot(s.vx, s.vy, s.vz) * 0.5) : 0);
    kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  L.figurPoz = () => (L.aktif && adam ? adam.position : null);

  /* ---------------- gösterge ve sonuç ---------------- */
  function hudYaz() {
    const kalan = Math.hypot(HX - s.x, HZ - s.z) * 10, yer = zeminH(s.x, s.z, s.y + 0.1);
    $('lgKalan').textContent = kalan > 1000 ? (kalan / 1000).toFixed(2).replace('.', ',') + ' km' : Math.round(kalan) + ' m';
    $('lgYuk').textContent = Math.max(0, Math.round((s.y - yer) * 10)) + ' m';
    const barut = faz === 'fitil' ? 1 : faz === 'roket' ? Math.max(0, 1 - fazSure / YANMA) : 0;
    $('lgBarut').style.width = Math.round(barut * 100) + '%';
    const V = faz === 'kanat' ? s.V : Math.hypot(s.vx, s.vy, s.vz);
    $('lgHiz').style.width = Math.max(4, Math.min(100, V / 12 * 100)) + '%';
    $('lgHiz').classList.toggle('dikkat', faz === 'kanat' && s.V < VS + 0.5);
    const gs = Math.ceil(2.2 - fazSure);
    $('lgIpucu').textContent = faz === 'fitil' ? 'Fitil yanıyor… ' + Math.max(1, gs) :
      faz === 'roket' ? 'Fişeği ↑↓←→ ile hafifçe eğ; deniz tarafında kal.' :
      faz === 'serbest' ? (s.vy < -6 ? 'Hızla düşüyorsun: KANATLARI AÇ! (H / A)' : 'Barut bitti: kanatları aç! (H / A)') :
      s.V < VS ? 'Çok yavaşladın: burnu indir (↑).' :
      s.para ? 'Paraşüt gibi iniyorsun: halkanın üstünde kal.' :
      kalan < 60 && s.y - yer > 2.5 ? 'Halkanın üstündesin: ↓ basılı tut, kanatlar paraşüt gibi açılsın.' :
      kalan < 160 && s.y - yer > 3 ? 'Halkaya doğru süzül; üstüne gelince ↓ basılı tut.' :
      kalan > 400 ? 'Köşke dön: sarı ışık sütununa doğru dümen kır.' : '';
  }
  const KAYNAK = 'Kaynak: Evliya Çelebi, Seyahatname, 1. cilt (TDV İslâm Ansiklopedisi, "Hasan Çelebi, Lâgarî"). Bu uçuşu anlatan tek kaynak budur; tarihçiler onu bir rivayet olarak anar.';
  function son(tur) {
    if (faz === 'bitti') return;
    const kanatli = faz === 'kanat', dusus = s.vy;
    faz = 'bitti';
    if (!kanatli) s.V = 0;
    $('lgHud').hidden = true; $('lgKanat').hidden = true;
    const kalan = Math.hypot(HX - s.x, HZ - s.z), m = Math.round(kalan * 10), tepe = Math.round(enYuksek * 10);
    let bas, metin, ok = false;
    if (tur === 'deniz' && !kanatli) {
      bas = 'Kanatları açmadan denize çakıldın!';
      metin = `${tepe} m yükseldin ama barut bitince kanatları açmadın. Bir dahakine "Kanatları aç" yazısı çıkınca hemen H'ye ya da A'ya bas.`;
    } else if (tur === 'deniz' && kalan < 5.6) {
      ok = true; bas = 'Sinan Paşa Köşkü önünde denize indin!';
      metin = `Tıpkı rivayetteki gibi: ${tepe} m yükseldin, kanatlarla süzülüp köşkün önüne indin (${Math.round(sure)} sn). Evliya Çelebi'ye göre Lagari yüzerek padişahın huzuruna çıktı ve şakayla "Padişahım, Îsâ nebî sana selâm etti" dedi. IV. Murad ona bir kese akçe verdi ve günlüğü 70 akçeyle sipahi yazdırdı. Lagari sonra Kırım'a, Selâmet Giray Han'ın yanına gitti ve orada öldü.`;
      if (adam) { patlat(KX + 1.5, KY + 7, KZ - 1); setTimeout(() => patlat(KX + 3, KY + 8, KZ + 2), 350); }
    } else if (tur === 'deniz') {
      bas = 'Denize indin';
      metin = `Sağ salim suya indin ama köşke ${m} m vardı. Padişah seni göremedi! Kanatlar açılınca sarı ışık sütununa dön, halkanın üstüne gelince ↓ basılı tutup paraşüt gibi in.`;
    } else if (tur === 'bina') {
      bas = 'Bir yapıya çarptın!';
      metin = 'Kanatlar bir duvara takıldı. Fişeği deniz tarafına eğ, kanatları açınca binalardan uzak dur.';
    } else if (tur === 'kayip') {
      bas = 'Sarayburnu\'ndan çok uzaklaştın';
      metin = 'Köşkün önündeki sarı ışık sütununa doğru dümen kır.';
    } else {
      bas = kanatli ? 'Karaya indin' : 'Kanatları açmadan yere düştün!';
      metin = kanatli ? `Köşke ${m} m kala karaya indin. Lagari denize inmişti: suya inersen sert iniş seni incitmez.` : `Barut bitince H'ye ya da A'ya basıp kanatları açmalısın.`;
    }
    if (ok) metin += ` (Hesaplara göre Lagari 250 m kadar yükselmiş olabilir; sen ${tepe} m çıktın.)`;
    $('lgSonBas').textContent = bas; $('lgSonMetin').textContent = metin; $('lgSonKaynak').textContent = ok ? KAYNAK : '';
    $('lgSonuc').classList.toggle('iyi', ok); $('lgSonuc').hidden = false;
    if (tur === 'deniz' && typeof bildir === 'function') bildir(ok ? 'Şap! Sonra kıyıya yüzdün.' : 'Şap!', 1600);
    L._son = { tur, kanatli, dusus, kalan, ok };
    if (ok && window.IHA) IHA.basari('zaman:lagari', 'Lagari roketi (1633)');   // İHA pilot belgesi
  }
  L.sonuc = () => (faz === 'bitti' ? $('lgSonBas').textContent : null);
  L._durum = () => ({ s, faz, sure, RX, RZ, RY, HX, HZ, KX, KZ, enYuksek });

  /* ---------------- arayüz ---------------- */
  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#lgSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(12,20,21,.88);color:#fff;border-left:4px solid #ff8a2a;padding:10px 12px 10px 16px;z-index:13;pointer-events:auto;font:600 15px/1.3 inherit;border-radius:3px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#lgSor button,#lgKart button,#lgSonuc button,#lgKanat{padding:9px 14px;background:#ff8a2a;color:#1b1406;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#lgKart button.ikinci,#lgSonuc button.ikinci{background:#18292b;color:#fff;border:1px solid #2c4547}
#lgKart,#lgSonuc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(470px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0c1415;color:#fff;border-left:4px solid #ff8a2a;padding:16px 18px;z-index:14;pointer-events:auto;font-size:14.5px;line-height:1.55;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#lgKart h3,#lgSonuc h3{margin:0 0 6px;font-size:19px}
#lgKart p,#lgSonuc p{margin:0 0 9px}
#lgKart .lg-benz{color:#ffd0a0}
#lgKart .lg-donem{color:#e9cf9a;border-left:2px solid #c9963f;padding-left:8px}
#lgKart .lg-kaynak,#lgSonuc .lg-kaynak{font-size:12.5px;opacity:.7}
#lgKart ul{margin:0 0 10px;padding-left:18px}
.lg-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#lgHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));display:grid;grid-template-columns:auto auto auto auto;gap:4px 14px;align-items:center;background:rgba(12,20,21,.8);color:#fff;padding:8px 14px;z-index:12;font:600 14px/1.25 inherit;border-radius:3px;pointer-events:none}
#lgHud small{display:block;font-weight:400;opacity:.7;font-size:11.5px}
#lgHud .lg-cubuk{width:86px;height:6px;background:#2c4547;position:relative}
#lgHud .lg-cubuk i{position:absolute;left:0;top:0;bottom:0;background:#ff8a2a;width:0}
#lgHud .lg-cubuk i.dikkat{background:#e0533f}
#lgIpucu{grid-column:1/-1;text-align:center;color:#ffd0a0;font-size:13px}
#lgIpucu:empty{display:none}
#lgKanat{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:13;pointer-events:auto;font-size:18px;padding:14px 22px;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:lgNabiz .6s ease-in-out infinite alternate}
@keyframes lgNabiz{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.08)}}
#lgSor[hidden],#lgKart[hidden],#lgSonuc[hidden],#lgHud[hidden],#lgKanat[hidden],#lgKart [hidden],#lgSonuc button[hidden]{display:none}
@media (max-width:700px){#lgHud{grid-template-columns:auto auto;font-size:13px}#lgKart,#lgSonuc{font-size:13.5px}}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="lgSor" hidden role="dialog" aria-label="Lagari olmak ister misin?"><span>Lagari olmak ister misin?</span><button type="button" id="lgSorEvet">Evet (H)</button></div>`);
    yap(`<div id="lgKart" hidden role="dialog" aria-labelledby="lgKartBas">
<h3 id="lgKartBas">Lagari Hasan Çelebi</h3>
<p>Evliya Çelebi'nin anlattığına göre 1633'te, IV. Murad'ın kızı Kaya Sultan doğunca yapılan şenlikte, Lagari Hasan Çelebi elli okka barut macunuyla yedi kollu bir fişek yaptı. Sarayburnu'nda padişahın önünde fişeğe bindi, yardımcıları fitili ateşledi ve göğe yükseldi. Havadayken başka fişekler yakıp denizi aydınlattı. Barut bitip düşmeye başlayınca elindeki kartal kanatlarını açtı ve Sinan Paşa Köşkü önünde denize indi.</p>
<p class="lg-benz">Fişek, ağzını açıp bıraktığın balon gibidir: hava bir yöne fışkırır, balon öbür yöne gider. Barut bitince iş kanatlara kalır; onlar da paraşüt gibi düşüşü yavaşlatır.</p>
<ul>
<li><b>Fitil yanınca:</b> ↑↓←→ ile fişeği hafifçe eğ, deniz tarafında kal.</li>
<li><b>Barut bitince:</b> H, oyun kolunda A ya da "Kanatları aç" düğmesi. Geç kalırsan denize çakılırsın.</li>
<li><b>Kanatlar açıkken:</b> ← → dön, ↑ burnu indir. Köşkün önündeki sarı halkanın üstüne gelince ↓ basılı tut: kanatlar paraşüt gibi gerilir, denize dik inersin.</li>
</ul>
<p class="lg-kaynak">${KAYNAK}</p>
<p class="lg-donem" id="lgDonemYazi">İstersen Lagari'nin yaşadığı ${YIL} İstanbul'una ışınlanırsın: şenlik günü, köprüsüz Boğaz, ahşap evler ve kıyıda Sinan Paşa Köşkü. Uçuştan sonra "Bugüne dön" ile geri gelirsin.</p>
<div class="lg-dugmeler"><button type="button" id="lgIsin">${YIL}'e ışınlan ve fırla</button><button type="button" class="ikinci" id="lgFirla">Burada fırla</button><button type="button" class="ikinci" id="lgVazgec">Vazgeç</button></div>
</div>`);
    yap(`<div id="lgHud" hidden><div><small>Köşke</small><span id="lgKalan">–</span></div><div><small>Yükseklik</small><span id="lgYuk">–</span></div><div><small>Barut</small><div class="lg-cubuk"><i id="lgBarut"></i></div></div><div><small>Hız</small><div class="lg-cubuk"><i id="lgHiz"></i></div></div><div id="lgIpucu"></div></div>`);
    yap(`<button type="button" id="lgKanat" hidden>Kanatları aç (H)</button>`);
    yap(`<div id="lgSonuc" hidden role="dialog" aria-labelledby="lgSonBas"><h3 id="lgSonBas"></h3><p id="lgSonMetin"></p><p class="lg-kaynak" id="lgSonKaynak"></p><div class="lg-dugmeler"><button type="button" id="lgTekrar">Tekrar fırla</button><button type="button" class="ikinci" id="lgDrona">Drona dön</button><button type="button" class="ikinci" id="lgBugun" hidden>Bugüne dön</button></div></div>`);
    $('lgSorEvet').addEventListener('click', () => L.kartAc());
    $('lgFirla').addEventListener('click', () => L.baslat());
    $('lgIsin').addEventListener('click', () => L.isinlan());
    $('lgVazgec').addEventListener('click', () => L.kartKapat());
    $('lgKanat').addEventListener('click', (e) => { e.currentTarget.blur(); kanatAc(); });
    $('lgTekrar').addEventListener('click', () => L.baslat());
    $('lgDrona').addEventListener('click', () => L.bitir());
    $('lgBugun').addEventListener('click', () => { if (window.IST_DONEM) IST_DONEM.git(0, 'sarayburnu'); });
    if (window.OYKU) { OYKU.sar($('lgKart'), () => L.kartKapat(), 470); OYKU.sar($('lgSonuc'), () => L.bitir(), 470); }   // telefonda kaydırılır, ✕ ile kapanır
    if (BURADA()) {   // şenlik yılındayız: ışınlanma yok, fırlamak ana düğme; sonuçta bugüne dönüş
      $('lgIsin').hidden = true; $('lgDonemYazi').hidden = true;
      $('lgFirla').classList.remove('ikinci'); $('lgFirla').textContent = 'Fitili ateşle';
      $('lgBugun').hidden = false;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
  window.LAGARI = L;
})();
