/* =====================================================================
   MAKET İSTANBUL — GİZLİ SEYİR NOKTALARI (Aralık 2026)
   Şimdilik yalnız sahibine özel: sayfa bir kez ?seyir=<anahtar> ile açılınca
   bu cihazda kilit açılır (localStorage). Anahtar sitede yazmaz; burada
   yalnız özeti durur. Kilit kapalıyken hiçbir şey kurulmaz: akıcılığa etkisi sıfır.

   • Çamlıca Kulesi'nin anteninde, tepedeki topun hemen altında UFO biçimli
     seyir dairesi: kapısı yaklaşınca açılır, içi camla çevrili, yerde pusula,
     camlarda İstanbul'un simge yapılarının yönü ve uzaklığı yazar.
   • Beş seyir halkası: 15 Temmuz Şehitler Köprüsü kulesi, Yavuz Sultan Selim
     Köprüsü kulesi, Kız Kulesi feneri, Rumeli Hisarı Halil Paşa Kulesi,
     Pierre Loti Tepesi. Halkanın içinden geçince nokta "bulundu" sayılır.

   İleride öğrenci oyunu: SEYIR.MOD = 'kesif' yapılınca herkese açılır;
   her noktanın ipucu (bilmece) alanı hazır, bulunanlar dron-ucus-seyir-bulunan
   anahtarında tutulur. Kartlar gizli: görev sayısına girmez.
   ===================================================================== */
(function () {
  'use strict';
  const S = { MOD: 'sahip' };   // 'sahip': yalnız anahtarlı cihaz; 'kesif': herkes (oyun aşaması)
  const PI = Math.PI;
  const OZET = '11uttuk.rvx1rj';
  const ANAHTAR = 'dron-ucus-seyir', BULUNAN = 'dron-ucus-seyir-bulunan';
  let I = null, KUT = null;

  /* ---------- sahiplik ---------- */
  function ozet(s) {   // iki katlı FNV: anahtarın kendisi kodda yazmasın diye
    let a = 0x811c9dc5, b = 0x9e3779b9;
    for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; b = (b ^ (b >>> 13)) >>> 0; }
    return a.toString(36) + '.' + b.toString(36);
  }
  let duyuru = null;
  (function anahtarOku() {
    try {
      const q = new URLSearchParams(location.search).get('seyir');
      if (q === 'kapat') { localStorage.removeItem(ANAHTAR); duyuru = 'Gizli seyir noktaları bu cihazda kapatıldı.'; }
      else if (q && ozet(q.trim().toLowerCase()) === OZET) { localStorage.setItem(ANAHTAR, OZET); duyuru = 'Gizli seyir noktaları bu cihazda açıldı. Çamlıca Kulesi\'nin tepesine bak.'; }
    } catch (e) { }
  })();
  S.acik = function () {
    if (S.MOD === 'kesif') return true;
    try { return localStorage.getItem(ANAHTAR) === OZET; } catch (e) { return false; }
  };
  let bulunan = {};
  try { bulunan = JSON.parse(localStorage.getItem(BULUNAN)) || {}; } catch (e) { bulunan = {}; }

  /* ---------- yardımcılar ---------- */
  function tuval(w, h, ciz) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
    const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 4; return d;
  }
  const basic = (o) => new THREE.MeshBasicMaterial(o);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  function yapiNokta(id, lx, ly, lz) {   // simge yapının yerel koordinatı (gerçek m) → maket
    const y = window.IST_YAPILAR && IST_YAPILAR.YER[id]; if (!y || y.x == null) return null;
    const s = y.olcek, c = Math.cos(y.aci), sn = Math.sin(y.aci);
    return [y.x + (lx * c + lz * sn) * s, y.taban + ly * s, y.z + (-lx * sn + lz * c) * s];
  }
  const KOPRU_DIKEY = 2.4;   // istanbul-yapilar.js ile aynı
  function kopruKule(a, b, kule, karma, ucA) {   // köprü kulesinin tepe noktası (maket)
    const A = I.P(...a), B = I.P(...b), K = ucA ? A : B;
    const hK = kule / I.OLCEK * KOPRU_DIKEY;
    return [K[0], karma ? hK * 1.05 : hK, K[1], A, B];
  }
  function bildirim(m, ms) { try { if (typeof window.bildir === 'function') window.bildir(m, ms || 2600); } catch (e) { } }

  /* =====================================================================
     1) ÇAMLICA UFO'SU
     ===================================================================== */
  // Ölçüler maket metresi. Kule yerelinde anten 221–369 m, tepe topu 370 m (ölçek 0,2).
  const U = { R: 5.6, RI: 5.05, KOLON: 0.95, CAMZ: 3.4, KUYU: 1.9, TERAS: 3.45, TABAN: -0.95, TAVAN: 1.3, KAPI: 1.9 };
  U.DECK = U.TAVAN + 1.35;   // en üstteki seyir terasının zemini
  let ufo = null;
  function ufoKur(sahne) {
    const y = window.IST_YAPILAR && IST_YAPILAR.YER.camlicakule; if (!y || y.x == null) return;
    const cy = y.taban + 352 * y.olcek;   // topun (370 m) 3,6 maket m altında: anten dairenin ortasından geçer
    const g = new THREE.Group(); g.position.set(y.x, cy, y.z);
    const u = { g, x: y.x, z: y.z, cy, kut: [], kapiKut: [], ekli: false, kapiAcik: 0, t: 0 };
    // kapı doğuya (Anadolu içlerine) baksın: içeri girince Tarihi Yarımada ve Boğaz karşıda kalır, levhalar kapıyla çakışmaz
    const hedef = I.YER.sultanahmet || { x: y.x - 1, z: y.z };
    u.kapiA = Math.atan2(hedef.z - y.z, hedef.x - y.x) + PI;   // dünya açısı (x→z)
    const yon = (a) => [Math.cos(a), Math.sin(a)];

    // --- gövde: metal mercek ---
    const metal = std({ color: '#c9d3dc', roughness: 0.28, metalness: 0.85, envMapIntensity: 1 });
    const koyu = std({ color: '#5b6874', roughness: 0.4, metalness: 0.7 });
    // alt gövde: ortası metal çekirdek, dışı cam taban (aşağısı da seyredilsin), kenarda zemin hizasında ince dudak
    const altP = [[0.9, -1.75], [2.2, -1.6], [U.CAMZ, -1.3], [U.CAMZ + 0.05, U.TABAN - 0.02]].map(([r, h]) => new THREE.Vector2(r, h));
    const alt = new THREE.Mesh(new THREE.LatheGeometry(altP, 48), metal); g.add(alt);
    const dudak = new THREE.Mesh(new THREE.LatheGeometry([[U.RI - 0.02, U.TABAN - 0.3], [U.R, U.TABAN - 0.15], [U.R + 0.15, U.TABAN], [U.R, U.TABAN + 0.08], [U.RI - 0.02, U.TABAN + 0.08]].map(([r, h]) => new THREE.Vector2(r, h)), 64), metal); g.add(dudak);
    const camTaban = new THREE.Mesh(new THREE.RingGeometry(U.CAMZ, U.RI, 64, 1), new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    camTaban.rotation.x = -PI / 2; camTaban.position.y = U.TABAN; g.add(camTaban);
    { const cz = new THREE.Mesh(new THREE.TorusGeometry(U.CAMZ, 0.05, 6, 64), basic({ color: '#6fd2ff' })); cz.rotation.x = PI / 2; cz.position.y = U.TABAN + 0.02; g.add(cz); }
    const altKapak = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), koyu); altKapak.rotation.x = PI / 2; altKapak.position.y = -1.75; g.add(altKapak);
    // kenar bandı (ışıklar burada döner)
    const bant = new THREE.Mesh(new THREE.CylinderGeometry(U.R + 0.17, U.R + 0.17, 0.06, 64, 1, true), koyu); bant.position.y = U.TABAN; g.add(bant);
    // üst gövde: tavandan kubbeye
    const ustP = [[U.R, U.TAVAN - 0.1], [U.R - 0.4, U.TAVAN + 0.25], [4.2, U.TAVAN + 0.75], [U.TERAS + 0.05, U.DECK - 0.12], [U.TERAS, U.DECK - 0.02]].map(([r, h]) => new THREE.Vector2(r, h));
    const ust = new THREE.Mesh(new THREE.LatheGeometry(ustP, 48), metal); g.add(ust);
    // dış bilezik: tabandan tavana metal kaburgalar (camın çerçevesi)
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * PI * 2; if (Math.abs(Math.atan2(Math.sin(a - u.kapiA), Math.cos(a - u.kapiA))) < 0.25) continue;
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.12, U.TAVAN - U.TABAN + 0.35, 0.18), koyu);
      const [cx, cz] = yon(a); k.position.set(cx * (U.RI + 0.05), (U.TAVAN + U.TABAN) / 2 + 0.05, cz * (U.RI + 0.05)); k.rotation.y = -a; g.add(k);
    }
    // panoramik cam (kapı boşluklu)
    const kapiYar = (U.KAPI / 2) / U.RI;
    // CylinderGeometry açısı: x = sin(θ), z = cos(θ) → dünya açısı a için θ = π/2 − a
    const theta0 = PI / 2 - u.kapiA + kapiYar;
    const cam = new THREE.Mesh(new THREE.CylinderGeometry(U.RI, U.RI, U.TAVAN - U.TABAN, 64, 1, true, theta0, PI * 2 - 2 * kapiYar),
      new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    cam.position.y = (U.TAVAN + U.TABAN) / 2; g.add(cam);
    // kapı kanatları: iki yana kayar
    // cam sürgülü kapı: turkuaz çerçeveli iki kanat, iki yana kayar
    const kanatCam = new THREE.MeshPhysicalMaterial({ color: '#b8ecff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const cerM = basic({ color: '#2ec4c9' });
    u.kanatlar = [];
    const KH = U.TAVAN - U.TABAN, KW = U.KAPI / 2 + 0.05;
    for (const sg of [-1, 1]) {
      const k = new THREE.Group();
      k.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, KH, KW), kanatCam));
      for (const [w, hh, d, y, z] of [[0.05, 0.06, KW, KH / 2 - 0.03, 0], [0.05, 0.06, KW, -KH / 2 + 0.03, 0], [0.05, KH, 0.05, 0, sg * (KW / 2 - 0.025)], [0.05, KH, 0.04, 0, -sg * (KW / 2 - 0.02)]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), cerM); c.position.set(0, y, z); k.add(c); }
      const tut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.03), basic({ color: '#e8f4ff' })); tut.position.set(0, 0, -sg * (KW / 2 - 0.1)); k.add(tut);
      g.add(k); u.kanatlar.push({ m: k, sg });
    }
    // kapı çerçevesi, üstünde GİRİŞ levhası, önünde iniş iskelesi
    {
      const a = u.kapiA, [cx, cz] = yon(a), tx = -cz, tz = cx;   // radyal ve teğet yönler
      const kasa = std({ color: '#d7dee5', roughness: 0.3, metalness: 0.8 });
      for (const sg of [-1, 1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.16, KH + 0.2, 0.16), kasa); k.position.set(cx * U.RI + tx * sg * (U.KAPI / 2 + 0.08), (U.TAVAN + U.TABAN) / 2 + 0.1, cz * U.RI + tz * sg * (U.KAPI / 2 + 0.08)); k.rotation.y = -a; g.add(k);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, KH, 0.04), basic({ color: '#6fd2ff' })); led.position.set(cx * (U.RI + 0.09) + tx * sg * (U.KAPI / 2 + 0.01), (U.TAVAN + U.TABAN) / 2, cz * (U.RI + 0.09) + tz * sg * (U.KAPI / 2 + 0.01)); led.rotation.y = -a; g.add(led); }
      const lev = tuval(512, 128, (gc, w, h) => { gc.fillStyle = '#0d1a26'; gc.fillRect(0, 0, w, h); gc.strokeStyle = '#2ec4c9'; gc.lineWidth = 8; gc.strokeRect(4, 4, w - 8, h - 8); gc.fillStyle = '#e8fbff'; gc.font = 'bold 72px system-ui, sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.fillText('GİRİŞ', w / 2, h / 2 + 4); });
      const lv = new THREE.Mesh(new THREE.PlaneGeometry(U.KAPI + 0.3, 0.32), basic({ map: lev }));
      lv.position.set(cx * (U.RI + 0.12), U.TAVAN + 0.1, cz * (U.RI + 0.12)); lv.lookAt(cx * 20, U.TAVAN + 0.1, cz * 20); g.add(lv);
      // iniş iskelesi: kapının önünde yere inilecek cam kenarlı platform
      const L = 1.4, W = U.KAPI + 0.6, ic = U.R + 0.1;
      const isk = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, W), std({ color: '#c9d3dc', roughness: 0.35, metalness: 0.7 }));
      isk.position.set(cx * (ic + L / 2 - 0.6), U.TABAN - 0.05, cz * (ic + L / 2 - 0.6)); isk.rotation.y = -a; g.add(isk);
      for (const sg of [-1, 1]) {
        const kp = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, 0.3, 0.03), kanatCam); kp.position.set(cx * (ic + L / 2 - 0.3) + tx * sg * (W / 2 - 0.02), U.TABAN + 0.15, cz * (ic + L / 2 - 0.3) + tz * sg * (W / 2 - 0.02)); kp.rotation.y = -a; g.add(kp);
      }
      for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), basic({ color: '#6fd2ff' })); const rr = ic - 0.3 + i * 0.35; l.position.set(cx * rr + tx * sg * (W / 2 - 0.12), U.TABAN + 0.02, cz * rr + tz * sg * (W / 2 - 0.12)); g.add(l); }
      u.iskele = { a, ic, L, W };
    }
    // kapı eşiğinde mavi ışık çizgisi (karşılama)
    { const [cx, cz] = yon(u.kapiA); const e = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, U.KAPI), basic({ color: '#6fd2ff' })); e.position.set(cx * (U.RI + 0.2), U.TABAN + 0.02, cz * (U.RI + 0.2)); e.rotation.y = -u.kapiA; g.add(e); }

    // --- iç: zemin pusulası, tavan ışıkları, orta kolon ---
    const zeminD = tuval(1024, 1024, (gc, w, h) => {
      const c = w / 2, R = w / 2;
      const gr = gc.createRadialGradient(c, c, R * 0.1, c, c, R); gr.addColorStop(0, '#1c2733'); gr.addColorStop(1, '#0d141c');
      gc.fillStyle = gr; gc.fillRect(0, 0, w, h);
      gc.strokeStyle = 'rgba(111,210,255,.35)'; gc.lineWidth = 3;
      for (const f of [0.3, 0.55, 0.8, 0.97]) { gc.beginPath(); gc.arc(c, c, R * f, 0, PI * 2); gc.stroke(); }
      for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, l = i % 9 === 0 ? 0.12 : 0.05; gc.beginPath(); gc.moveTo(c + Math.cos(a) * R * 0.97, c + Math.sin(a) * R * 0.97); gc.lineTo(c + Math.cos(a) * R * (0.97 - l), c + Math.sin(a) * R * (0.97 - l)); gc.stroke(); }
      // pusula gülü: kanvasta yukarı = kuzey (maket −z)
      gc.fillStyle = 'rgba(255,214,120,.9)';
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 - PI / 2, L = i % 2 ? 0.42 : 0.72; gc.beginPath(); gc.moveTo(c + Math.cos(a) * R * L, c + Math.sin(a) * R * L); gc.lineTo(c + Math.cos(a + 0.2) * R * 0.2, c + Math.sin(a + 0.2) * R * 0.2); gc.lineTo(c + Math.cos(a - 0.2) * R * 0.2, c + Math.sin(a - 0.2) * R * 0.2); gc.closePath(); gc.fill(); }
      gc.font = 'bold 64px system-ui, sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle';
      for (const [hrf, a] of [['K', -PI / 2], ['D', 0], ['G', PI / 2], ['B', PI]]) { gc.fillStyle = hrf === 'K' ? '#ff6b5a' : '#ffe2a6'; gc.fillText(hrf, c + Math.cos(a) * R * 0.88, c + Math.sin(a) * R * 0.88); }
    });
    const zemin = new THREE.Mesh(new THREE.RingGeometry(0.1, U.CAMZ, 64, 1), basic({ map: zeminD }));
    // RingGeometry UV'si düz düzlem izdüşümü: dönünce kanvas yukarısı −z (kuzey) olur
    zemin.rotation.x = -PI / 2; zemin.position.y = U.TABAN + 0.01; g.add(zemin);
    const tavanD = tuval(512, 512, (gc, w, h) => {
      gc.fillStyle = '#0b1220'; gc.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) { const r = Math.random(), a = Math.random() * PI * 2, d = Math.sqrt(Math.random()) * w / 2; gc.fillStyle = `rgba(200,230,255,${0.3 + r * 0.7})`; gc.fillRect(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 2, 2); }
      gc.strokeStyle = 'rgba(111,210,255,.8)'; gc.lineWidth = 6; gc.beginPath(); gc.arc(w / 2, h / 2, w * 0.46, 0, PI * 2); gc.stroke();
    });
    const tavan = new THREE.Mesh(new THREE.RingGeometry(U.KUYU, U.RI, 64, 1), basic({ map: tavanD })); tavan.rotation.x = PI / 2; tavan.position.y = U.TAVAN; g.add(tavan);
    // orta kolon: antenin çevresinde ışık halkalı
    const kolon = new THREE.Mesh(new THREE.CylinderGeometry(U.KOLON, U.KOLON, U.TAVAN - U.TABAN, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));   // cam kolon: anten içinden görünür
    kolon.scale.y = (U.DECK + 0.3 - U.TABAN) / (U.TAVAN - U.TABAN); kolon.position.y = (U.DECK + 0.3 + U.TABAN) / 2; g.add(kolon);
    u.kolonIsik = [];
    for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(U.KOLON + 0.02, 0.018, 6, 32), basic({ color: '#6fd2ff' })); h.rotation.x = PI / 2; h.position.y = U.TABAN + 0.4 + i * 0.5; g.add(h); u.kolonIsik.push(h); }
    // duvar dibinde alçak oturma halkası (yalnız görünüş; dron üstüne inebilir)
    // dört yönde seyir dürbünü (pirinç, ayaklı)
    { const pirinc = std({ color: '#c8a050', roughness: 0.3, metalness: 0.9 }), siyah = std({ color: '#1d232a', roughness: 0.5 });
      for (let i = 0; i < 4; i++) {
        const a = u.kapiA + PI / 4 + i * PI / 2, [cx, cz] = yon(a), r = U.TERAS - 0.35;
        const d = new THREE.Group(); d.position.set(cx * r, U.DECK, cz * r); d.rotation.y = -a; g.add(d);
        const ayak = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.7, 8), siyah); ayak.position.y = 0.35; d.add(ayak);
        const tup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.42, 12), pirinc); tup.rotation.z = PI / 2 - 0.12; tup.position.set(0.08, 0.76, 0); d.add(tup);
      } }

    // --- camda yön levhaları: buradan görünen simge yapılar ---
    const YONLER = [['sultanahmet', 'Sultanahmet Camii'], ['ayasofya', 'Ayasofya'], ['topkapi', 'Topkapı Sarayı'], ['suleymaniye', 'Süleymaniye'], ['galata', 'Galata Kulesi'],
      ['kizkulesi', 'Kız Kulesi'], ['dolmabahce', 'Dolmabahçe'], ['kopru1', '15 Temmuz Şehitler Köprüsü'], ['kopru2', 'FSM Köprüsü'], ['kopru3', 'Yavuz Sultan Selim Köprüsü'],
      ['camlica', 'Büyük Çamlıca Camii'], ['haydarpasa', 'Haydarpaşa Garı'], ['selimiye', 'Selimiye Kışlası'], ['rumelihisari', 'Rumeli Hisarı']];
    const levhalar = [];
    for (const [id, ad] of YONLER) {
      const q = I.YER[id]; if (!q) continue;
      const dx = q.x - y.x, dz = q.z - y.z, a = Math.atan2(dz, dx), km = Math.hypot(dx, dz) * I.OLCEK / 1000;
      levhalar.push({ ad, a, km });
    }
    levhalar.sort((p, q) => p.a - q.a);
    const SIRA = [[], [], [], []], acıFark = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)));
    for (const L of levhalar) {
      // çakışmasın: her sırada levhalar arasında en az 0,22 rad; kapı önünde yalnız üst sıra
      let kat = 0; const kapiOnu = acıFark(L.a, u.kapiA) < kapiYar + 0.15;
      while (kat < 3 && ((kapiOnu && kat < 3) || SIRA[kat].some((q) => acıFark(q, L.a) < 0.22))) kat++;
      SIRA[kat].push(L.a);
      const d = tuval(512, 96, (gc, w, h) => {
        gc.fillStyle = 'rgba(8,18,30,.55)'; gc.fillRect(0, 0, w, h);
        gc.fillStyle = '#6fd2ff'; gc.fillRect(0, h - 6, w, 6);
        gc.font = 'bold 40px system-ui, sans-serif'; gc.fillStyle = '#fff'; gc.textBaseline = 'middle'; gc.textAlign = 'center';
        gc.fillText(L.ad, w / 2, h * 0.36, w - 20);
        gc.font = '30px system-ui, sans-serif'; gc.fillStyle = '#ffe2a6'; gc.fillText('▲ ' + L.km.toFixed(1).replace('.', ',') + ' km', w / 2, h * 0.76);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.2), basic({ map: d, transparent: true, depthWrite: false }));
      const r = U.RI - 0.04, [cx, cz] = yon(L.a);
      m.position.set(cx * r, U.TABAN + 1.3 + kat * 0.24, cz * r);
      m.lookAt(0, m.position.y, 0);   // ön yüz içeriye baksın
      g.add(m);
    }

    // --- ışıklar: kenarda dönen, altta parlayan ---
    {
      const pos = [], n = 36;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; pos.push(Math.cos(a) * (U.R + 0.17), U.TABAN + 0.02, Math.sin(a) * (U.R + 0.17)); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const renk = new Float32Array(n * 3); pg.setAttribute('color', new THREE.BufferAttribute(renk, 3));
      const nokta = tuval(64, 64, (gc) => { const gr = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 64, 64); });
      const pm = new THREE.PointsMaterial({ map: nokta, size: 0.75, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      u.isik = new THREE.Points(pg, pm); g.add(u.isik); u.isikRenk = renk; u.isikN = n;
      const hale = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), basic({ color: '#7fe0ff', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      hale.rotation.x = PI / 2; hale.position.y = -1.78; g.add(hale); u.hale = hale;
    }
    yasamKur(u, g, yon);
    sahne.add(g);
    for (const m of [alt, ust, bant, dudak]) { m.castShadow = false; m.receiveShadow = false; }

    // --- çarpışma kutuları (yalnız dron yakınken eklenir) ---
    const h = 0.16, hc = 0.45;
    const kutuEkle = (liste, x, z, hx, hz, y0, y1) => liste.push({ x0: u.x + x - hx, x1: u.x + x + hx, z0: u.z + z - hz, z1: u.z + z + hz, y0: cy + y0, ust: cy + y1, ad: 'kule', seyir: true });
    const kapida = (a) => Math.abs(Math.atan2(Math.sin(a - u.kapiA), Math.cos(a - u.kapiA))) * U.RI < U.KAPI / 2 + 0.1;
    for (let gx = -U.R; gx <= U.R; gx += hc) for (let gz = -U.R; gz <= U.R; gz += hc) {
      const r = Math.hypot(gx, gz); if (r > U.R + 0.1 || r < U.KOLON - 0.1) continue;
      // zemin (ve altındaki gövde) / tavan (ve üstündeki gövde)
      if (r < U.RI - 0.1) {
        kutuEkle(u.kut, gx, gz, hc / 2, hc / 2, r < U.CAMZ ? -1.75 + r * 0.13 : U.TABAN - 0.15, U.TABAN);
        if (r > U.KUYU + 0.25) kutuEkle(u.kut, gx, gz, hc / 2, hc / 2, U.TAVAN, r < U.TERAS ? U.DECK : U.TAVAN + 0.75 - (r - 4.2) * 0.5);   // tavan; ortada merdiven kuyusu açık, üstü teras
      }
      else { kutuEkle(u.kut, gx, gz, hc / 2, hc / 2, U.TABAN - 0.3, U.TABAN + 0.08); kutuEkle(u.kut, gx, gz, hc / 2, hc / 2, U.TAVAN, U.TAVAN + 0.3); }   // kenar şeridi: eşik ve saçak
    }
    // duvar çemberi (kapı boşluklu) ve orta kolon
    const n = Math.ceil(2 * PI * U.RI / 0.26);
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2, x = Math.cos(a) * (U.RI + h), z = Math.sin(a) * (U.RI + h);
      if (kapida(a)) kutuEkle(u.kapiKut, x, z, h, h, U.TABAN, U.TAVAN);
      else kutuEkle(u.kut, x, z, h, h, U.TABAN, U.TAVAN);
    }
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; kutuEkle(u.kut, Math.cos(a) * U.KOLON, Math.sin(a) * U.KOLON, h, h, U.TABAN, U.DECK + 0.3); }
    // merdiven kuyusunun cam duvarı (tavan ile teras arası) ve teras korkulukları
    { const m = Math.ceil(2 * PI * U.KUYU / 0.26); for (let i = 0; i < m; i++) { const a = i / m * PI * 2; kutuEkle(u.kut, Math.cos(a) * (U.KUYU + h), Math.sin(a) * (U.KUYU + h), h, h, U.TAVAN, U.DECK); } }
    { const m = Math.ceil(2 * PI * U.TERAS / 0.26); for (let i = 0; i < m; i++) { const a = i / m * PI * 2; kutuEkle(u.kut, Math.cos(a) * (U.TERAS - 0.05), Math.sin(a) * (U.TERAS - 0.05), h, h, U.DECK, U.DECK + 0.24); } }
    // iniş iskelesi
    { const { a, ic, L, W } = u.iskele, c = Math.cos(a), sn = Math.sin(a);
      for (let x = ic - 0.6; x <= ic + L - 0.6; x += 0.35) for (let t = -W / 2 + 0.17; t <= W / 2; t += 0.35) kutuEkle(u.kut, c * x - sn * t, sn * x + c * t, 0.18, 0.18, U.TABAN - 0.1, U.TABAN); }
    for (const k of u.mobKut || []) kutuEkle(u.kut, ...k);
    u.icinde = (p) => { const r = Math.hypot(p.x - u.x, p.z - u.z), y = p.y - cy; return r > U.KOLON && ((r < U.RI && y > U.TABAN - 0.2 && y < U.TAVAN) || (r < U.KUYU && y >= U.TAVAN && y < U.DECK)); };
    u.terasta = (p) => { const r = Math.hypot(p.x - u.x, p.z - u.z), y = p.y - cy; return r < U.TERAS && y >= U.DECK - 0.05 && y < U.DECK + 2; };
    u.kanatYerlestir = (acik) => {
      for (const { m, sg } of u.kanatlar) {
        const yarim = U.KAPI / 4, kay = acik * (U.KAPI / 2 + 0.05);
        const t = sg * (yarim + kay);   // kapı ekseni boyunca teğet konum
        const a = u.kapiA + t / U.RI, r = U.RI + 0.02;
        m.position.set(Math.cos(a) * r, (U.TAVAN + U.TABAN) / 2, Math.sin(a) * r); m.rotation.y = -a;
        m.visible = acik < 0.98;
      }
    };
    u.kanatYerlestir(0);
    ufo = u;
    I.YER.seyir_ufo = { x: u.x, z: u.z, yuk: cy };
    I.KARTLAR.push(Object.assign({ id: 'seyir_ufo', gizli: true, r: 1, kosul: (p) => u.icinde(p) }, KART.seyir_ufo));
  }


  /* ---------- dairenin yaşam alanı: sedir köşesi, yatak, mutfak, okuma köşesi, döner merdiven, en üstte seyir terası ----------
     Ölçek UFO ile aynı (pilot boyu 0,36 maket m). Mobilyanın önü yerel +z, merkeze bakar. */
  function kilim(renk) {
    return tuval(256, 256, (gc, w, h) => {
      gc.fillStyle = renk[0]; gc.fillRect(0, 0, w, h);
      gc.fillStyle = renk[1]; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { gc.beginPath(); gc.moveTo(x + 32, y + 4); gc.lineTo(x + 60, y + 32); gc.lineTo(x + 32, y + 60); gc.lineTo(x + 4, y + 32); gc.closePath(); gc.fill(); }
      gc.fillStyle = renk[2]; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { gc.beginPath(); gc.moveTo(x + 32, y + 18); gc.lineTo(x + 46, y + 32); gc.lineTo(x + 32, y + 46); gc.lineTo(x + 18, y + 32); gc.closePath(); gc.fill(); }
      gc.fillStyle = renk[3]; gc.fillRect(0, 0, w, 10); gc.fillRect(0, h - 10, w, 10);
    });
  }
  function yasamKur(u, g, yon) {
    const Y = new THREE.Group(); g.add(Y); u.yasam = Y; u.mobKut = [];
    const sm = (c, o) => std(Object.assign({ color: c, roughness: 0.75 }, o));
    const ahsap = sm('#8a5a34'), koyuAhsap = sm('#5a3a22'), krem = sm('#efe6d4'), lac = sm('#24365e'), kirmizi = sm('#a8322a'), yesil = sm('#3f7d3a'), saksi = sm('#b5643a'), metalA = std({ color: '#c8a050', roughness: 0.3, metalness: 0.9 });
    const KIL = new THREE.MeshStandardMaterial({ map: kilim(['#9e2b25', '#1f3a6b', '#e9d9b6', '#5a1c18']), roughness: 0.9 });
    const KIL2 = new THREE.MeshStandardMaterial({ map: kilim(['#1f3a6b', '#c9a04a', '#e9d9b6', '#0f1f3d']), roughness: 0.9 });
    const kutu = (gr, w, hh, d, x, y, z, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); k.position.set(x, y + hh / 2, z); gr.add(k); return k; };
    const sil = (gr, r0, r1, hh, x, y, z, m, n) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, hh, n || 12), m); k.position.set(x, y + hh / 2, z); gr.add(k); return k; };
    // yerleştir: göreli açı t (kapıya göre), yarıçap r, merkeze dön; çarpışma kutusu (yarı genişlik/derinlik, yükseklik)
    const koy = (gr, t, r, yy, w, d, hh, don) => {
      const a = u.kapiA + t, [cx, cz] = yon(a), ry = Math.atan2(-cx, -cz) + (don || 0);
      gr.position.set(cx * r, yy, cz * r); gr.rotation.y = ry; Y.add(gr);
      if (w) { const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)); u.mobKut.push([cx * r, cz * r, c * w / 2 + sn * d / 2, sn * w / 2 + c * d / 2, yy - 0.02, yy + hh]); }
    };
    const T = U.TABAN;
    const bitki = (t, r, yy, boy) => {
      const b = new THREE.Group(); sil(b, 0.06, 0.045, 0.09, 0, 0, 0, saksi);
      for (let i = 0; i < 5; i++) { const y = new THREE.Mesh(new THREE.SphereGeometry(0.05 + i * 0.006, 8, 6), yesil); y.position.set(Math.sin(i * 2.4) * 0.04, 0.12 + i * (boy || 0.05), Math.cos(i * 2.4) * 0.04); y.scale.y = 1.3; b.add(y); }
      koy(b, t, r, yy, 0.12, 0.12, 0.3);
    };
    // 1) SEDİR KÖŞESİ (oturma): camın önünde alçak sedir, kilim, çay masası, ayaklı lamba
    for (const [t, don] of [[1.62, 0], [2.12, 0]]) {
      const sd = new THREE.Group();
      kutu(sd, 0.78, 0.07, 0.24, 0, 0, 0, koyuAhsap);
      kutu(sd, 0.76, 0.04, 0.22, 0, 0.07, 0, KIL);
      for (let i = 0; i < 4; i++) { const y = kutu(sd, 0.17, 0.11, 0.05, -0.285 + i * 0.19, 0.11, -0.085, i % 2 ? lac : kirmizi); y.rotation.x = -0.15; }
      koy(sd, t, 4.45, T, 0.78, 0.24, 0.12, don);
    }
    { const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), KIL2); hl.rotation.x = -PI / 2; const gr = new THREE.Group(); hl.position.y = 0.004; gr.add(hl); koy(gr, 1.87, 3.75, T); }
    { const ms = new THREE.Group(); sil(ms, 0.13, 0.13, 0.02, 0, 0.08, 0, metalA, 20); sil(ms, 0.025, 0.04, 0.08, 0, 0, 0, koyuAhsap);   // bakır sini sehpa
      const cam = new THREE.MeshStandardMaterial({ color: '#b5361b', roughness: 0.15, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; sil(ms, 0.012, 0.009, 0.03, Math.cos(a) * 0.07, 0.1, Math.sin(a) * 0.07, cam, 8); }
      sil(ms, 0.025, 0.03, 0.05, 0, 0.1, 0, sm('#e9e4da', { roughness: 0.3 })); sil(ms, 0.02, 0.025, 0.035, 0, 0.15, 0, sm('#e9e4da', { roughness: 0.3 }));   // çaydanlık
      koy(ms, 1.87, 3.8, T, 0.26, 0.26, 0.13); }
    { const l = new THREE.Group(); sil(l, 0.05, 0.06, 0.015, 0, 0, 0, koyuAhsap); sil(l, 0.008, 0.008, 0.38, 0, 0.015, 0, metalA);
      const ab = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.08, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f6e7c4', emissive: '#ffcf80', emissiveIntensity: 0.8, side: THREE.DoubleSide })); ab.position.y = 0.4; l.add(ab);
      koy(l, 2.45, 4.5, T, 0.12, 0.12, 0.44); }
    // 2) YATAK KÖŞESİ: başı cama dönük çift kişilik yatak, komodinler, okuma lambaları, paravan
    { const y = new THREE.Group();
      kutu(y, 0.3, 0.06, 0.44, 0, 0, 0, koyuAhsap); kutu(y, 0.28, 0.05, 0.42, 0, 0.06, 0, krem);
      kutu(y, 0.29, 0.02, 0.26, 0, 0.11, 0.07, KIL2);   // örtü
      for (const sx of [-1, 1]) kutu(y, 0.11, 0.035, 0.07, sx * 0.07, 0.11, -0.16, sm('#f7f4ee'));   // yastıklar
      kutu(y, 0.32, 0.16, 0.025, 0, 0, -0.225, koyuAhsap);   // başlık
      for (const sx of [-1, 1]) { kutu(y, 0.08, 0.08, 0.08, sx * 0.21, 0, -0.18, ahsap); const lm = sil(y, 0.022, 0.03, 0.04, sx * 0.21, 0.1, -0.18, new THREE.MeshStandardMaterial({ color: '#fff1cf', emissive: '#ffcf80', emissiveIntensity: 0.9 })); sil(y, 0.005, 0.005, 0.02, sx * 0.21, 0.08, -0.18, metalA); }
      koy(y, 4.05, 4.1, T, 0.5, 0.46, 0.13); }
    { const pv = new THREE.Group(); const pm = new THREE.MeshStandardMaterial({ map: kilim(['#e9d9b6', '#9e2b25', '#1f3a6b', '#5a3a22']), roughness: 0.9, side: THREE.DoubleSide });
      for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.01), pm); k.position.set(-0.14 + i * 0.14, 0.17, (i % 2) * 0.03); k.rotation.y = (i % 2 ? 0.3 : -0.3); pv.add(k); }
      koy(pv, 3.62, 3.8, T, 0.44, 0.1, 0.32, PI / 2); }
    // 3) MUTFAK VE YEMEK: tezgâh, ocak, evye, iki tabure ve yuvarlak masa
    { const m = new THREE.Group();
      kutu(m, 0.7, 0.16, 0.14, 0, 0, 0, sm('#e8ecef', { roughness: 0.5 })); kutu(m, 0.72, 0.015, 0.15, 0, 0.16, 0, sm('#3b4148', { roughness: 0.3 }));
      for (let i = 0; i < 4; i++) kutu(m, 0.16, 0.13, 0.005, -0.26 + i * 0.175, 0.015, 0.072, sm('#cfd6dc'));
      kutu(m, 0.14, 0.008, 0.09, -0.18, 0.175, 0, sm('#9aa4ad', { metalness: 0.8, roughness: 0.2 }));   // evye
      for (const x of [0.15, 0.25]) sil(m, 0.025, 0.025, 0.004, x, 0.175, 0, sm('#111'), 16);   // ocak gözleri
      sil(m, 0.02, 0.025, 0.05, 0.2, 0.18, 0.02, metalA, 10);   // cezve/çaydanlık
      koy(m, 5.3, 4.55, T, 0.72, 0.15, 0.18); }
    { const mt = new THREE.Group(); sil(mt, 0.15, 0.15, 0.015, 0, 0.12, 0, ahsap, 24); sil(mt, 0.02, 0.04, 0.12, 0, 0, 0, koyuAhsap);
      for (const sx of [-1, 1]) { const s2 = new THREE.Group(); sil(s2, 0.045, 0.045, 0.012, 0, 0.075, 0, kirmizi, 16); sil(s2, 0.008, 0.012, 0.075, 0, 0, 0, metalA, 6); s2.position.set(sx * 0.22, 0, 0); mt.add(s2); }
      sil(mt, 0.03, 0.03, 0.01, 0.05, 0.135, 0, sm('#f7f4ee'), 12); sil(mt, 0.03, 0.03, 0.01, -0.06, 0.135, 0.02, sm('#f7f4ee'), 12);
      koy(mt, 5.3, 3.55, T, 0.5, 0.32, 0.14); }
    // 4) OKUMA / DİNLENME KÖŞESİ: berjer, alçak kitaplık, sehpa
    { const b = new THREE.Group();
      kutu(b, 0.18, 0.06, 0.16, 0, 0.03, 0, lac); kutu(b, 0.18, 0.13, 0.04, 0, 0.03, -0.07, lac); for (const sx of [-1, 1]) kutu(b, 0.03, 0.09, 0.16, sx * 0.09, 0.03, 0, lac);
      for (const [x, z] of [[-0.07, -0.06], [0.07, -0.06], [-0.07, 0.06], [0.07, 0.06]]) sil(b, 0.008, 0.006, 0.03, x, 0, z, koyuAhsap, 6);
      koy(b, 2.82, 4.35, T, 0.2, 0.18, 0.16, 0.35); }
    { const k = new THREE.Group(); kutu(k, 0.5, 0.2, 0.08, 0, 0, 0, koyuAhsap);
      const renk = ['#a8322a', '#24365e', '#c9a04a', '#3f7d3a', '#6b4a8a', '#e9d9b6'];
      for (let raf = 0; raf < 2; raf++) for (let i = 0; i < 11; i++) { const hh = 0.06 + ((i * 7) % 3) * 0.008; kutu(k, 0.03, hh, 0.06, -0.22 + i * 0.042, 0.015 + raf * 0.095, 0.01, sm(renk[(i + raf) % 6])); }
      koy(k, 2.62, 3.15, T, 0.5, 0.08, 0.2, PI / 2); }
    for (const [t, r] of [[1.25, 4.55], [2.98, 3.6], [3.4, 4.6], [4.6, 4.55], [5.85, 4.5], [0.35, 4.6]]) bitki(t, r, T, 0.05);
    // 5) DÖNER MERDİVEN: kolonun çevresinde zeminden terasa (kuyunun dış şeridi dronun uçması için boş)
    {
      const N = 58, ad = 0.2, H = U.DECK - T, a0 = u.kapiA + 2.9;
      const bas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.025, 0.14), sm('#b8875a', { roughness: 0.6 }), N), o = new THREE.Object3D();
      const korP = [];
      for (let i = 0; i < N; i++) {
        const a = a0 + i * ad, yy = T + (i + 1) * H / N, [cx, cz] = yon(a);
        o.position.set(cx * 1.2, yy - 0.0125, cz * 1.2); o.rotation.set(0, -a, 0); o.updateMatrix(); bas.setMatrixAt(i, o.matrix);
        u.mobKut.push([cx * 1.22, cz * 1.22, 0.14, 0.14, yy - 0.04, yy]);
        korP.push(new THREE.Vector3(cx * 1.45, yy + 0.22, cz * 1.45));
      }
      Y.add(bas);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(korP), 160, 0.012, 6, false), metalA));   // tırabzan
      for (let i = 0; i < N; i += 3) { const p2 = korP[i]; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), metalA); c.position.set(p2.x, p2.y - 0.11, p2.z); Y.add(c); }
      // kuyunun cam duvarı (tavan ile teras arası)
      const kc = new THREE.Mesh(new THREE.CylinderGeometry(U.KUYU, U.KUYU, U.DECK - U.TAVAN, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.14, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      kc.position.y = (U.DECK + U.TAVAN) / 2; g.add(kc);
      const kh = new THREE.Mesh(new THREE.TorusGeometry(U.KUYU, 0.03, 6, 64), basic({ color: '#2ec4c9' })); kh.rotation.x = PI / 2; kh.position.y = U.TAVAN; g.add(kh);
    }
    // 6) EN ÜSTTE SEYİR TERASI: ahşap güverte, cam korkuluk, şezlonglar, şemsiye, saksılar, dürbünler
    {
      const tah = tuval(512, 512, (gc, w, h) => { for (let i = 0; i < 32; i++) { gc.fillStyle = i % 2 ? '#9a6a40' : '#8a5c36'; gc.fillRect(0, i * h / 32, w, h / 32); } gc.strokeStyle = 'rgba(0,0,0,.25)'; gc.lineWidth = 2; for (let i = 0; i < 32; i++) { gc.beginPath(); gc.moveTo(0, i * h / 32); gc.lineTo(w, i * h / 32); gc.stroke(); } });
      const dk = new THREE.Mesh(new THREE.RingGeometry(U.KUYU, U.TERAS, 64, 1), new THREE.MeshStandardMaterial({ map: tah, roughness: 0.85 })); dk.rotation.x = -PI / 2; dk.position.y = U.DECK; g.add(dk);
      const kor = new THREE.Mesh(new THREE.CylinderGeometry(U.TERAS - 0.03, U.TERAS - 0.03, 0.24, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); kor.position.y = U.DECK + 0.12; g.add(kor);
      for (const yy of [U.DECK + 0.24, U.DECK]) { const t2 = new THREE.Mesh(new THREE.TorusGeometry(U.TERAS - 0.03, 0.015, 6, 96), metalA); t2.rotation.x = PI / 2; t2.position.y = yy; g.add(t2); }
      const kuK = new THREE.Mesh(new THREE.TorusGeometry(U.KUYU + 0.02, 0.012, 6, 64), metalA); kuK.rotation.x = PI / 2; kuK.position.y = U.DECK + 0.2; g.add(kuK);
      for (const t of [0.9, 1.35]) {   // şezlong
        const s2 = new THREE.Group(); kutu(s2, 0.12, 0.03, 0.26, 0, 0.04, 0.03, krem); const sr = kutu(s2, 0.12, 0.03, 0.13, 0, 0.08, -0.13, krem); sr.rotation.x = 0.7;
        for (const [x, z] of [[-0.05, -0.1], [0.05, -0.1], [-0.05, 0.13], [0.05, 0.13]]) kutu(s2, 0.012, 0.04, 0.012, x, 0, z, koyuAhsap);
        koy(s2, t, 2.75, U.DECK, 0.14, 0.4, 0.1, PI);
      }
      { const sm2 = new THREE.Group(); sil(sm2, 0.006, 0.006, 0.42, 0, 0, 0, metalA, 6); const ku = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.1, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#2ec4c9', side: THREE.DoubleSide, roughness: 0.8 })); ku.position.y = 0.44; sm2.add(ku);
        sil(sm2, 0.09, 0.09, 0.012, 0, 0.11, 0, krem, 16); sil(sm2, 0.03, 0.04, 0.11, 0, 0, 0, koyuAhsap, 8);
        koy(sm2, 1.12, 2.4, U.DECK, 0.2, 0.2, 0.13); }
      for (const t of [3.3, 4.4, 5.5]) bitki(t, 3.1, U.DECK, 0.04);
      u.mobKut.push(...[]);
    }
  }

  function ufoAdim(dt, p) {
    const u = ufo; if (!u) return;
    u.t += dt;
    const d = Math.hypot(p.x - u.x, p.z - u.z), dy = p.y - u.cy;
    u.g.visible = d < 1500;
    if (!u.g.visible) return;
    if (u.yasam) u.yasam.visible = d < 90;
    // çarpışma: yakınken
    const yakin = d < U.R + 6 && Math.abs(dy) < 8;
    if (yakin !== u.ekli) { u.ekli = yakin; if (yakin) for (const k of u.kut) KUT.push(k); else { const s = new Set(u.kut.concat(u.kapiKut)); for (let i = KUT.length - 1; i >= 0; i--) if (s.has(KUT[i])) KUT.splice(i, 1); u.kapiKutEkli = false; } }
    // kapı: dron 9 m içinde ve dairenin hizasındaysa açılır
    const ac = d < 9 && Math.abs(dy) < 5;
    const hedef = ac ? 1 : 0, once = u.kapiAcik;
    u.kapiAcik += Math.max(-dt * 1.2, Math.min(dt * 1.2, hedef - u.kapiAcik));
    if (u.kapiAcik !== once) u.kanatYerlestir(u.kapiAcik);
    const kapali = u.kapiAcik < 0.6;
    if (u.ekli && kapali !== !!u.kapiKutEkli) {
      u.kapiKutEkli = kapali;
      if (kapali) for (const k of u.kapiKut) KUT.push(k); else { const s = new Set(u.kapiKut); for (let i = KUT.length - 1; i >= 0; i--) if (s.has(KUT[i])) KUT.splice(i, 1); }
    }
    if (ac && once === 0 && u.kapiAcik > 0 && !u.selam) { u.selam = true; bildirim('Kapı açılıyor. Hoş geldin kaptan!'); }
    if (!ac && u.kapiAcik === 0) u.selam = false;
    // dönen kenar ışıkları
    const n = u.isikN, a = u.isikRenk, faz = u.t * 2.2;
    for (let i = 0; i < n; i++) {
      const f = 0.5 + 0.5 * Math.cos((i / n) * PI * 2 * 3 - faz);
      a[i * 3] = 0.25 + 0.75 * f * 0.45; a[i * 3 + 1] = 0.55 + 0.45 * f; a[i * 3 + 2] = 1;
    }
    u.isik.geometry.attributes.color.needsUpdate = true;
    u.hale.material.opacity = 0.3 + 0.2 * Math.sin(u.t * 1.7);
    u.kolonIsik.forEach((h, k) => { h.material.color.setHSL(0.55, 1, 0.45 + 0.25 * Math.max(0, Math.sin(u.t * 3 - k * 0.9))); });
    if (u.icinde(p)) bul('seyir_ufo');
  }

  /* =====================================================================
     2) SEYİR HALKALARI
     ===================================================================== */
  const HALKA = [];
  function halkaKur(sahne, id, merkez, r, platform) {
    if (!merkez) return;
    const [x, y, z] = merkez;
    const g = new THREE.Group(); g.position.set(x, y, z);
    const altin = std({ color: '#ffcf5a', emissive: '#ffb020', emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.8 });
    const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 48), altin); g.add(tor);
    const ic = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.025, 6, 40), basic({ color: '#fff3c4', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(ic);
    const pus = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 32), basic({ color: '#ffe9a8', transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(pus);
    sahne.add(g);
    const h = { id, g, tor, ic, pus, x, y, z, r, kut: [], ekli: false, t: Math.random() * 6 };
    if (platform) {   // [y üstü, yarı genişlik x, yarı derinlik z, açı]: cam seyir sekisi
      const [py, hx, hz, aci] = platform;
      const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.12, hz * 2), new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }));
      m.position.set(x, py - 0.06, z); m.rotation.y = aci || 0; sahne.add(m); h.seki = m;
      const kenar = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#ffcf5a' })); kenar.position.copy(m.position); kenar.rotation.copy(m.rotation); sahne.add(kenar); h.kenar = kenar;
      const c = Math.abs(Math.cos(aci || 0)), s = Math.abs(Math.sin(aci || 0)), wx = hx * c + hz * s, wz = hx * s + hz * c;
      h.kut.push({ x0: x - wx, x1: x + wx, z0: z - wz, z1: z + wz, y0: py - 0.4, ust: py, ad: 'kule', seyir: true });
    }
    HALKA.push(h);
    I.YER[id] = { x, z, yuk: y };
    I.KARTLAR.push(Object.assign({ id, gizli: true, r: 1, kosul: (p, kal) => Math.hypot(p.x - x, p.y - y, p.z - z) < r * (kal ? 3.5 : 1.15) }, KART[id]));
    return h;
  }
  function halkaAdim(dt, p) {
    for (const h of HALKA) {
      h.t += dt;
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      h.g.visible = d < 900;
      if (h.seki) h.seki.visible = h.kenar.visible = d < 400;
      const yakin = d < 12;
      if (yakin !== h.ekli && h.kut.length) { h.ekli = yakin; if (yakin) for (const k of h.kut) KUT.push(k); else { const s = new Set(h.kut); for (let i = KUT.length - 1; i >= 0; i--) if (s.has(KUT[i])) KUT.splice(i, 1); } }
      if (!h.g.visible) continue;
      // halka yavaşça döner; dron yaklaşınca dikleşip ona döner (içinden geçilsin diye)
      const hedefYaw = Math.atan2(p.x - h.x, p.z - h.z);
      if (d < 25) h.g.rotation.y += Math.atan2(Math.sin(hedefYaw - h.g.rotation.y), Math.cos(hedefYaw - h.g.rotation.y)) * Math.min(1, dt * 2);
      else h.g.rotation.y += dt * 0.5;
      const nab = 1 + 0.05 * Math.sin(h.t * 3);
      h.ic.scale.setScalar(nab);
      h.pus.material.opacity = (bulunan[h.id] ? 0.06 : 0.12) + 0.06 * Math.sin(h.t * 2);
      h.tor.material.emissiveIntensity = bulunan[h.id] ? 0.45 : 0.9 + 0.3 * Math.sin(h.t * 2.5);
      if (Math.hypot(d, p.y - h.y) < h.r) bul(h.id);
    }
  }

  function bul(id) {
    if (bulunan[id]) return;
    bulunan[id] = Date.now();
    try { localStorage.setItem(BULUNAN, JSON.stringify(bulunan)); } catch (e) { }
    const top = HALKA.length + (ufo ? 1 : 0), n = Object.keys(bulunan).filter((k) => k === 'seyir_ufo' || HALKA.some((h) => h.id === k)).length;
    const k = KART[id];
    bildirim('Gizli seyir noktası: ' + (k ? k.ad : id) + ' (' + n + '/' + top + ')', 3200);
  }

  /* ---------- kartlar: tarih, benzetme, soru; ipucu ileride öğrenci oyunu için ---------- */
  const KART = {
    seyir_ufo: { ad: 'Çamlıca Seyir Dairesi', yil: 'Deniz seviyesinden ≈ 570 m',
      metin: 'Çamlıca Kulesi\'nin anteninde, en tepedeki ışığın hemen altındasın. Kule 2021\'de açıldı; gövdesi 221 metre, anteniyle 369 metre. Üstelik Büyük Çamlıca Tepesi\'nin üstünde durduğu için buradan iki kıta, Boğaz\'ın iki ağzı ve Marmara bir arada görünür. Yerdeki pusulada K kuzeyi gösterir; camdaki levhalar simge yapıların yönünü ve uzaklığını söyler.',
      benzetme: 'Bir şehri buradan görmek, bir haritayı masaya serip üstüne eğilmek gibi: sokakları değil, şehrin nasıl birbirine bağlandığını görürsün.',
      ipucu: 'İki kıtayı aynı anda gören en yüksek gözün tepesinde, ışığın altında bir kapı var.',
      soru: 'Çamlıca Kulesi anteniyle birlikte yaklaşık kaç metre?', siklar: ['369 metre', '221 metre', '120 metre'], dogru: 0 },
    seyir_kopru1: { ad: '15 Temmuz Şehitler Köprüsü kulesi', yil: '1973',
      metin: 'Boğaz\'ın ilk köprüsü 1973\'te, Cumhuriyet\'in 50. yılında açıldı; Avrupa ile Asya\'yı ilk kez karadan bağladı. Kuleleri 165 metre. 15 Temmuz 2016 gecesi darbe girişimine karşı köprüye çıkan halkın anısına adı 15 Temmuz Şehitler Köprüsü oldu. Altından geçen gemileri ve iki yakayı buradan izle.',
      benzetme: 'Asma köprü, iki direğe gerilmiş bir çamaşır ipi gibi: yol ipe asılı askılara tutunur, yükü kulelere ve karadaki ankrajlara aktarır.',
      ipucu: 'İki kıtayı ilk birleştiren ipin Avrupa\'daki direğine çık.',
      soru: 'Boğaz\'ın ilk köprüsü hangi yıl açıldı?', siklar: ['1973', '1988', '2016'], dogru: 0 },
    seyir_kopru3: { ad: 'Yavuz Sultan Selim Köprüsü kulesi', yil: '2016',
      metin: 'Boğaz\'ın Karadeniz\'e açıldığı yerde, Garipçe ile Poyrazköy arasında. Kuleleri 322 metreyle dünyanın en yüksek köprü kulelerinden; üstünden hem otoyol hem demiryolu geçecek şekilde tasarlandı. Kuzeye bak: Karadeniz; güneye bak: bütün Boğaz kıvrıla kıvrıla İstanbul\'a iner.',
      benzetme: 'Bu köprü hem asma hem eğik askılı: bir çadırın hem orta direğinden hem yan iplerinden gerilmesi gibi, iki yöntem birlikte taşır.',
      ipucu: 'Boğaz\'ın Karadeniz kapısında, iki bacağı tepede birleşen devin başına kon.',
      soru: 'Yavuz Sultan Selim Köprüsü Boğaz\'ın hangi ucunda?', siklar: ['Karadeniz ağzında', 'Marmara ağzında', 'Haliç\'te'], dogru: 0 },
    seyir_kizkulesi: { ad: 'Kız Kulesi feneri', yil: 'Antik çağdan bugüne',
      metin: 'Üsküdar açığındaki küçük kayalığın üstünde; kökeni antik çağa kadar uzanır. Osmanlı döneminde fener, gözetleme ve karantina yeri olarak kullanıldı. Fenerin yanından Sarayburnu, Tarihi Yarımada ve Galata tek bir çerçevede görünür.',
      benzetme: 'Deniz feneri, gece denizcilere göz kırpan bir trafik lambası gibi: "burada kaya var, dikkat" der.',
      ipucu: 'Denizin ortasında tek başına duran kulenin ışığına yaklaş.',
      soru: 'Kız Kulesi hangi semtin açığındadır?', siklar: ['Üsküdar', 'Sarıyer', 'Bakırköy'], dogru: 0 },
    seyir_rumelihisari: { ad: 'Rumeli Hisarı, Halil Paşa Kulesi', yil: '1452',
      metin: 'Fatih Sultan Mehmed, İstanbul\'un fethinden önce Boğaz\'ın en dar yerinde bu hisarı yaklaşık dört ayda yaptırdı. Karşıda Anadolu Hisarı var; iki hisar arasından geçen gemiler kontrol altına alındı. Kulenin tepesinden Boğaz\'ın en dar boğazına bak.',
      benzetme: 'İki hisar, bir kapının iki kanadı gibi: Boğaz\'ın en dar yerini iki yandan tutar.',
      ipucu: 'Fetihten bir yıl önce dört ayda yükselen kalenin güneydeki büyük kulesine çık.',
      soru: 'Rumeli Hisarı ne kadar sürede yapıldı?', siklar: ['Yaklaşık 4 ayda', 'Yaklaşık 4 yılda', 'Yaklaşık 40 yılda'], dogru: 0 },
    seyir_pierreloti: { ad: 'Pierre Loti Tepesi', yil: 'Eyüp',
      metin: 'Haliç\'in en güzel göründüğü tepe. Adını, 19. yüzyılın sonunda burada vakit geçiren Fransız yazar Pierre Loti\'den alır; İstanbul\'u çok sevmiş ve kitaplarında anlatmıştır. Aşağıda Eyüp Sultan, karşıda Haliç boyunca Tarihi Yarımada uzanır.',
      benzetme: 'Haliç buradan bir boynuza benzer; adı da oradan gelir: Altın Boynuz.',
      ipucu: 'Haliç\'in en ucunda, yabancı bir yazarın adını taşıyan tepedeki çay köşesine kon.',
      soru: 'Haliç\'in uluslararası adı nedir?', siklar: ['Altın Boynuz', 'Gümüş Kıyı', 'Mavi Körfez'], dogru: 0 },
  };
  S.KART = KART;

  /* ---------- Pierre Loti: küçük ahşap seyir sekisi, çay masaları ---------- */
  function lotiKur(sahne) {
    const [x, z] = I.P(41.0553, 28.9338);
    if (I.sinir && (x < I.sinir.x0 || x > I.sinir.x1 || z < I.sinir.z0 || z > I.sinir.z1)) return null;
    let yer = -1e9; for (const [dx, dz] of [[0, 0], [-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) yer = Math.max(yer, I.zemin(x + dx, z + dz).y);
    const ust = yer + 4.2;   // çevredeki çatıların üstünde ahşap seyir köşkü
    const g = new THREE.Group(); g.position.set(x, ust, z);
    const tahta = std({ color: '#8a5a34', roughness: 0.9 });
    const seki = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 3.2), tahta); seki.position.y = -0.09; g.add(seki);
    for (const [sx, sz] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, ust - yer + 0.6, 0.16), tahta); a.position.set(sx, -(ust - yer + 0.6) / 2, sz); g.add(a); }
    const kork = std({ color: '#5e3b22', roughness: 0.9 });
    for (const [w, d, px, pz] of [[4.4, 0.06, 0, -1.6], [0.06, 3.2, -2.2, 0], [0.06, 3.2, 2.2, 0]]) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), kork); k.position.set(px, 0.5, pz); g.add(k); }
    for (let i = -4; i <= 4; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), kork); k.position.set(i * 0.5, 0.25, -1.6); g.add(k); }
    // iki çay masası, bardaklar, tabure
    const masaM = std({ color: '#f1ece1', roughness: 0.7 }), cayM = std({ color: '#b5361b', roughness: 0.2, transparent: true, opacity: 0.85 });
    for (const mx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 16), masaM); m.position.set(mx, 0.42, 0.2); g.add(m);
      const ay = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 8), kork); ay.position.set(mx, 0.21, 0.2); g.add(ay);
      for (const bx of [-0.1, 0.1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.09, 8), cayM); b.position.set(mx + bx, 0.49, 0.2); g.add(b); }
      for (const tz of [-0.35, 0.75]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25, 10), tahta); t.position.set(mx, 0.125, 0.2 + tz); g.add(t); }
    }
    sahne.add(g);
    // seki Haliç'e (güneydoğu) baksın
    const hal = I.YER.galata || { x: x + 1, z: z + 1 };
    g.rotation.y = Math.atan2(-(hal.z - z), hal.x - x) + PI / 2;   // yerel −z (korkuluk) Haliç'e
    const kut = [{ x0: x - 2.3, x1: x + 2.3, z0: z - 2.3, z1: z + 2.3, y0: ust - 0.4, ust: ust, ad: 'kule', seyir: true }];
    const h = halkaKur(sahne, 'seyir_pierreloti', [x, ust + 1.6, z], 0.9);
    if (h) { h.kut.push(...kut); h.loti = g; }
    return h;
  }

  /* ---------- kur / adım ---------- */
  S.kur = function (I_, sahne, KUTULAR) {
    I = I_; KUT = KUTULAR;
    if (!S.acik()) return;   // kilit kapalı: hiçbir şey kurulmaz
    try { ufoKur(sahne); } catch (e) { console.warn('seyir ufo', e); }
    try {   // 15 Temmuz Şehitler Köprüsü: Avrupa kulesi tepesine cam seki
      const [x, hK, z, A, B] = kopruKule([41.0481, 29.0322], [41.0423, 29.0427], 165, false, true);
      const aci = Math.atan2(-(B[1] - A[1]), B[0] - A[0]);
      halkaKur(sahne, 'seyir_kopru1', [x, hK + 1.7, z], 1.0, [hK + 0.12, 1.3, 33 / I.OLCEK + 0.6, aci]);
    } catch (e) { console.warn('seyir köprü1', e); }
    try {   // Yavuz Sultan Selim Köprüsü: Avrupa (Garipçe) kulesinin birleşik tepesi
      const [x, hK, z, A, B] = kopruKule([41.2005, 29.1080], [41.2048, 29.1245], 322, true, true);
      const aci = Math.atan2(-(B[1] - A[1]), B[0] - A[0]);
      halkaKur(sahne, 'seyir_kopru3', [x, hK + 1.8, z], 1.1, [hK + 0.12, 1.8, 2.2, aci]);
    } catch (e) { console.warn('seyir köprü3', e); }
    try { const y = IST_YAPILAR.YER.kizkulesi, q = yapiNokta('kizkulesi', 9, 0, 0); if (q) halkaKur(sahne, 'seyir_kizkulesi', [q[0], y.taban + 26 * y.olcek + 1.3, q[2]], 0.8); } catch (e) { console.warn('seyir kız kulesi', e); }
    try { const y = IST_YAPILAR.YER.rumelihisari, q = yapiNokta('rumelihisari', 105, 0, -10); if (q) halkaKur(sahne, 'seyir_rumelihisari', [q[0], y.taban + 52 * y.olcek + 1.2, q[2]], 0.9); } catch (e) { console.warn('seyir rumeli', e); }
    try { lotiKur(sahne); } catch (e) { console.warn('seyir loti', e); }
    try { if (window.KUMRU) KUMRU.kur(sahne); } catch (e) { console.warn('kumru', e); }
    if (duyuru) setTimeout(() => bildirim(duyuru, 4000), 2500);
  };
  S.adim = function (dt, p) {
    if (!ufo && !HALKA.length) return;
    ufoAdim(dt, p);
    halkaAdim(dt, p);
  };
  S.icMekan = (p) => !!(ufo && ufo.icinde(p));
  // kamera dairenin içindeyken camın, tavanın ve kolonun içine girmesin (anten "tünel" gibi görünmesin)
  S.kameraSinir = function (p, k) {
    const u = ufo; if (!u || !u.icinde(p)) return;
    const y = p.y - u.cy, kuyu = y >= U.TAVAN;
    let dx = k.x - u.x, dz = k.z - u.z, r = Math.hypot(dx, dz) || 1e-6;
    const r0 = U.KOLON + 0.2, r1 = kuyu ? U.KUYU - 0.12 : U.RI - 0.15;
    if (r < r0 || r > r1) { const rr = Math.max(r0, Math.min(r1, r)); k.x = u.x + dx / r * rr; k.z = u.z + dz / r * rr; }
    k.y = Math.max(u.cy + U.TABAN + 0.08, Math.min(u.cy + (kuyu ? U.DECK + 0.4 : U.TAVAN - 0.08), k.y));
  };
  S.ufo = () => ufo; S.halkalar = () => HALKA; S.bulunan = () => bulunan;
  window.IST_SEYIR = S;
})();
