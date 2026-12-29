/* =====================================================================
   İSTANBUL HARİTASI — yaşayan Boğaz
   Kullanıcı isteği (6 Ara 2026): "Boğazda gemiler, vapurlar, tarihi mekânlar
   hepsi olsun; İstanbul'u gezemeyen biri için eşsiz bir deneyim olsun."

     • Vapurlar gerçek hatlarda iskeleden iskeleye gider, iskelede bekler
       (Eminönü–Kadıköy, Karaköy–Haydarpaşa, Beşiktaş–Üsküdar, Kabataş–Üsküdar,
       Boğaz hattı: Eminönü → Beşiktaş → Kanlıca → Sarıyer → Rumeli Kavağı → Anadolu Kavağı).
     • Tankerler ve yük gemileri Boğaz'ın ortasından, sağdan seyir kuralıyla geçer.
     • Balıkçı tekneleri, yelkenliler, sürat tekneleri kıyıya yakın dolaşır.
     • Martılar vapurların peşinden uçar.
   Her tekne tipi tek bir InstancedMesh (köşe renkli): onlarca tekne birkaç çizim çağrısı.
   Gemilere çarpılır; vapurun güvertesine inen dron vapurla birlikte gider.
   Gemiler marka/şirket adı taşımaz; renkler genel.
   ===================================================================== */
(function () {
  'use strict';
  const D = {};
  const PI = Math.PI;
  let I = null;

  /* ---------- köşe renkli parça birleştirici ---------- */
  function Govde() { this.p = []; this.n = []; this.c = []; }
  Govde.prototype.ekle = function (geo, renk, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m); g.computeVertexNormals();
    const c = new THREE.Color(renk).convertSRGBToLinear(), P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b);
    return this;
  };
  Govde.prototype.kutu = function (w, h, d, x, y, z, renk) { return this.ekle(new THREE.BoxGeometry(w, h, d), renk, x, y + h / 2, z); };
  // hazır normalli geometri (pürüzsüz gövde yüzeyi): köşe normalleri korunur
  Govde.prototype.ham = function (geo, renk) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(renk).convertSRGBToLinear(), P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b);
    return this;
  };
  // üçgen listesi: her üçgen istenen yöne (yon) bakacak biçimde çevrilir
  Govde.prototype.yuzey = function (T, renk, yon) {
    const P = [];
    for (const [a, b, c] of T) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * yon[0] + ny * yon[1] + nz * yon[2] >= 0) P.push(...a, ...b, ...c); else P.push(...a, ...c, ...b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    return this.ekle(g, renk, 0, 0, 0);
  };
  // iki nokta arasında ince çubuk (direk ayağı, kafes, gaff)
  Govde.prototype.cubuk = function (a, b, r, renk) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), g = new THREE.BoxGeometry(r, L, r);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.ekle(g, renk, 0, 0, 0);
  };
  // eğik yüzlü blok: taban w × d, tepe t kadar küçülür (savaş gemisi üst yapısı)
  Govde.prototype.prizma = function (w, d, h, x, y, z, t, renk) {
    const g = new THREE.CylinderGeometry(Math.SQRT1_2 * t, Math.SQRT1_2, 1, 4, 1); g.rotateY(PI / 4);
    return this.ekle(g, renk, x, y + h / 2, z, 0, w, h, d);
  };
  /* Türk bayrağı (Türk Bayrağı Kanunu oranları): boy 1,5 G; ay dış çemberi 0,5 G çaplı, merkezi gönderden 0,5 G; iç çember 0,4 G çaplı,
     1/16 G daha açıkta; yıldız 0,25 G çaplı çembere çizilir, bir ucu gönder tarafına bakar. Bayrak −x yönünde dalgalanır. */
  Govde.prototype.bayrak = function (xh, y, z, h) {
    const w = h * 1.5, t = h * 0.04;
    this.kutu(w, h, t, xh - w / 2, y - h / 2, z, '#e30a17');
    const disk = (r, th, s, renk) => { const g = new THREE.CylinderGeometry(r, r, th, 28); g.rotateX(PI / 2); this.ekle(g, renk, xh - s, y, z); };
    disk(h * 0.25, t * 2, h * 0.5, '#ffffff'); disk(h * 0.2, t * 2.6, h * 0.5625, '#e30a17');
    const S = new THREE.Shape(), R = h * 0.125, r = R * 0.382;
    for (let k = 0; k < 10; k++) { const a = k * PI / 5, q = k % 2 ? r : R; if (k) S.lineTo(Math.cos(a) * q, Math.sin(a) * q); else S.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
    const g = new THREE.ExtrudeGeometry(S, { depth: t * 3.2, bevelEnabled: false }); g.translate(0, 0, -t * 1.6);
    return this.ekle(g, '#ffffff', xh - h * 0.8333, y, z);
  };
  Govde.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  };
  // gemi gövdesi: sivri baş, küt kıç (yerel +x baş)
  function gemiKesit(L, B, H, bas = 0.22) {
    const s = new THREE.Shape(), l = L / 2, b = B / 2;
    s.moveTo(-l, -b * 0.92); s.lineTo(l - L * bas, -b); s.quadraticCurveTo(l, -b * 0.55, l, 0); s.quadraticCurveTo(l, b * 0.55, l - L * bas, b); s.lineTo(-l, b * 0.92); s.lineTo(-l, -b * 0.92);
    const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false }); g.rotateX(-PI / 2); return g;   // y: 0 → H
  }

  /* ---------- tekne modelleri (maket metresi, yerel +x baş) ---------- */
  const MODEL = {
    vapur(acik) {   // Boğaz vapuru: 14 m (gerçek ~70 m, 1:5). acik: içine girilen vapur (istanbul-tasit.js alt salonu kendisi çizer)
      const G = new Govde();
      G.ekle(gemiKesit(14, 3.4, 0.9, 0.18), '#22272c', 0, -0.4, 0);
      G.ekle(gemiKesit(14, 3.5, 0.55, 0.18), '#f4f3ef', 0, 0.5, 0);
      if (!acik) { G.kutu(10.5, 0.9, 3.1, -0.6, 1.05, 0, '#f4f3ef'); G.kutu(10.6, 0.32, 3.15, -0.6, 1.35, 0, '#2b3b4a'); }   // alt salon ve pencere bandı
      G.kutu(8, 0.8, 2.8, -1, 1.95, 0, '#f4f3ef'); G.kutu(8.1, 0.28, 2.85, -1, 2.2, 0, '#2b3b4a');            // üst salon
      G.kutu(9, 0.1, 3.3, -0.8, 2.75, 0, '#e3e0d8');                                                          // üst güverte
      G.kutu(1.4, 0.7, 2.2, 3.4, 2.85, 0, '#f4f3ef'); G.kutu(1.45, 0.25, 2.25, 3.4, 3.1, 0, '#2b3b4a');       // kaptan köşkü
      G.ekle(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 12), '#f2c230', -1.2, 3.5, 0); G.ekle(new THREE.CylinderGeometry(0.44, 0.44, 0.35, 12), '#1d1f22', -1.2, 4.38, 0);   // baca
      G.ekle(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), '#ddd', 4.2, 3.6, 0);
      return { geo: G.geo(), L: 14, B: 3.5, H: 2.85, olcek: 1 };
    },
    tanker(acik) {   // 32 m (gerçek ~190 m, 1:6). acik: kaptan köşkü istanbul-tasit.js'ten
      const G = new Govde();
      G.ekle(gemiKesit(32, 5.4, 1.2, 0.14), '#8f2d24', 0, -0.9, 0);
      G.ekle(gemiKesit(32, 5.5, 1.3, 0.14), '#1f2a33', 0, 0.3, 0);
      G.kutu(22, 0.12, 5.0, 2, 1.6, 0, '#5d6b45');                                       // güverte
      for (let x = -6; x <= 12; x += 3) G.kutu(0.25, 0.4, 4.2, x, 1.72, 0, '#c9c3b5');    // boru köprüleri
      G.kutu(22, 0.22, 0.3, 2, 1.8, 0, '#d7d1c4');
      if (acik) { G.kutu(5, 3.15, 4.6, -12.5, 1.6, 0, '#f1efe9'); for (let k = 0; k < 3; k++) G.kutu(5.05, 0.22, 4.65, -12.5, 2.3 + k * 0.95, 0, '#2e3a44'); }   // köşkün altındaki katlar
      else {
        G.kutu(5, 4.2, 4.6, -12.5, 1.6, 0, '#f1efe9'); for (let k = 0; k < 4; k++) G.kutu(5.05, 0.22, 4.65, -12.5, 2.3 + k * 0.95, 0, '#2e3a44');
        G.kutu(1.4, 0.3, 6, -11, 5.4, 0, '#f1efe9');                                        // köprü kanatları
      }
      G.kutu(1.4, 2.2, 1.6, -14, 5.8, 0, '#d9d4c8'); G.kutu(1.45, 0.5, 1.65, -14, 7.6, 0, '#1d1f22');   // baca
      return { geo: G.geo(), L: 32, B: 5.5, H: 1.8, olcek: 1 };
    },
    konteyner(acik) {   // 34 m
      const G = new Govde();
      G.ekle(gemiKesit(34, 5.6, 1.1, 0.16), '#7d2a22', 0, -0.9, 0);
      G.ekle(gemiKesit(34, 5.7, 1.4, 0.16), '#20406a', 0, 0.2, 0);
      const renk = ['#c0392b', '#2e86c1', '#d68910', '#1e8449', '#7f8c8d', '#a04000', '#f4f6f6', '#5b2c6f'];
      let i = 0;
      for (let x = -9; x <= 13; x += 2.5) for (let z = -2; z <= 2; z += 1.0) { const h = 1 + ((i * 7) % 3) * 0.55; G.kutu(2.3, h, 0.95, x, 1.6, z, renk[(i++ * 5) % renk.length]); }
      if (acik) { G.kutu(4, 2.75, 5.0, -13.5, 1.6, 0, '#f1efe9'); for (let k = 0; k < 2; k++) G.kutu(4.05, 0.22, 5.05, -13.5, 2.4 + k * 0.95, 0, '#2e3a44'); }
      else { G.kutu(4, 3.8, 5.0, -13.5, 1.6, 0, '#f1efe9'); for (let k = 0; k < 3; k++) G.kutu(4.05, 0.22, 5.05, -13.5, 2.4 + k * 0.95, 0, '#2e3a44'); }
      G.kutu(1.2, 2, 1.4, -15.4, 5.4, 0, '#20406a');
      return { geo: G.geo(), L: 34, B: 5.7, H: 1.6, olcek: 1 };
    },
    balikci() {   // 4,5 m ahşap balıkçı teknesi
      const G = new Govde();
      G.ekle(gemiKesit(4.5, 1.6, 0.7, 0.3), '#2f6db3', 0, -0.25, 0);
      G.ekle(gemiKesit(4.5, 1.65, 0.18, 0.3), '#f2efe6', 0, 0.45, 0);
      G.kutu(1.3, 0.9, 1.1, -0.6, 0.5, 0, '#f2efe6'); G.kutu(1.35, 0.25, 1.15, -0.6, 1.0, 0, '#3a4a58'); G.kutu(1.5, 0.08, 1.3, -0.6, 1.4, 0, '#b5553a');
      G.ekle(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 4), '#8a6a45', 0.9, 1.3, 0);
      return { geo: G.geo(), L: 4.5, B: 1.65, H: 0.6, olcek: 1 };
    },
    yelkenli() {   // 5 m yelkenli
      const G = new Govde();
      G.ekle(gemiKesit(5, 1.6, 0.6, 0.35), '#f6f6f4', 0, -0.3, 0);
      G.kutu(1.6, 0.35, 1.0, -0.6, 0.3, 0, '#e7e3d8');
      G.ekle(new THREE.CylinderGeometry(0.04, 0.05, 5.2, 5), '#cfd3d6', 0.3, 2.9, 0);
      const yelken = new THREE.BufferGeometry(); yelken.setAttribute('position', new THREE.Float32BufferAttribute([0.35, 0.55, 0, 0.35, 5.3, 0, -1.9, 0.55, 0, 0.35, 0.55, 0, -1.9, 0.55, 0, 0.35, 5.3, 0], 3));
      G.ekle(yelken, '#fbfaf5', 0, 0, 0.02);
      const flok = new THREE.BufferGeometry(); flok.setAttribute('position', new THREE.Float32BufferAttribute([0.35, 4.8, 0, 2.4, 0.4, 0, 0.35, 0.6, 0, 0.35, 4.8, 0, 0.35, 0.6, 0, 2.4, 0.4, 0], 3));
      G.ekle(flok, '#f0f3f7', 0, 0, -0.02);
      return { geo: G.geo(), L: 5, B: 1.6, H: 0.4, olcek: 1, cift: true };
    },
    /* zaman yolculuğu (istanbul-donem.js): 17. yüzyılın tekneleri */
    kayik() {   // pazar kayığı, pereme: ince uzun ahşap, iki kürek, kıçta bir kayıkçı
      const G = new Govde();
      G.ekle(gemiKesit(3.4, 0.9, 0.32, 0.38), '#5e3f28', 0, -0.12, 0);
      G.ekle(gemiKesit(3.4, 0.92, 0.07, 0.38), '#c9a46a', 0, 0.2, 0);   // boyalı küpeşte
      G.kutu(0.5, 0.05, 0.8, 0.2, 0.18, 0, '#8a6a45'); G.kutu(0.5, 0.05, 0.8, -0.7, 0.18, 0, '#8a6a45');   // oturaklar
      for (const s of [-1, 1]) G.kutu(0.07, 0.04, 1.5, 0.15, 0.3, s * 0.95, '#a07c50');   // kürekler
      G.kutu(0.3, 0.45, 0.3, 0.15, 0.25, 0, '#7a2e24'); G.kutu(0.2, 0.2, 0.2, 0.15, 0.8, 0, '#d8b48c'); G.kutu(0.22, 0.12, 0.22, 0.15, 0.95, 0, '#efe9dc');   // kayıkçı: cepken, yüz, sarık
      return { geo: G.geo(), L: 3.4, B: 0.92, H: 0.25, olcek: 1 };
    },
    kadirga() {   // kadırga: alçak, uzun, iki yanda sıra sıra kürek, latin yelkeni, kıçta kasara
      const G = new Govde();
      G.ekle(gemiKesit(13, 2.2, 0.7, 0.2), '#4e3422', 0, -0.3, 0);
      G.ekle(gemiKesit(13, 2.25, 0.18, 0.2), '#a3352a', 0, 0.4, 0);   // kırmızı boyalı borda
      G.kutu(11, 0.08, 1.9, 0, 0.55, 0, '#8a6a45');   // güverte
      for (let i = 0; i < 18; i++) for (const s of [-1, 1]) G.ekle(new THREE.BoxGeometry(0.06, 0.05, 2.4), '#b08a5a', -4.2 + i * 0.5, 0.35, s * 2, 0, 1, 1, 1);   // kürekler
      G.kutu(2.2, 0.9, 1.9, -5.2, 0.6, 0, '#7a2e24'); G.kutu(2.3, 0.12, 2.0, -5.2, 1.5, 0, '#c9a24a');   // kasara ve yaldızlı saçak
      G.ekle(new THREE.CylinderGeometry(0.06, 0.08, 6, 6), '#6b4a30', 1.5, 3.4, 0);
      const yel = new THREE.BufferGeometry(); yel.setAttribute('position', new THREE.Float32BufferAttribute([4.8, 1.3, 0, -2.6, 6.3, 0, 1.5, 1.3, 0], 3));   // latin yelkeni (üçgen, eğik seren)
      G.ekle(yel, '#efe6d2', 0, 0, 0.05);
      G.ekle(new THREE.CylinderGeometry(0.03, 0.03, 8.3, 4), '#6b4a30', 1.1, 3.8, 0.05, 0, 1, 1, 1);
      G.kutu(0.05, 0.4, 0.6, -6.3, 2.0, 0, '#c0262b');   // sancak
      return { geo: G.geo(), L: 13, B: 2.25, H: 0.6, olcek: 1, cift: true };
    },
    kalyon() {   // kalyon: yüksek bordalı yelkenli, üç direk, kare yelkenler, yüksek kıç kasarası
      const G = new Govde();
      G.ekle(gemiKesit(12, 3, 1.6, 0.25), '#4a3220', 0, -0.6, 0);
      G.ekle(gemiKesit(12, 3.05, 0.15, 0.25), '#c9a24a', 0, 0.6, 0);
      G.kutu(10, 0.08, 2.7, 0.5, 1.0, 0, '#8a6a45');
      G.kutu(3, 1.5, 2.9, -4.4, 1.0, 0, '#5e3f28'); G.kutu(3.05, 0.12, 2.95, -4.4, 2.5, 0, '#c9a24a');   // kıç kasarası
      G.kutu(1.6, 0.7, 2.4, 4.6, 1.0, 0, '#5e3f28');   // baş kasarası
      for (const [x, h] of [[3.3, 7], [0.3, 8.5], [-3.2, 6]]) {
        G.ekle(new THREE.CylinderGeometry(0.06, 0.1, h, 6), '#6b4a30', x, 1 + h / 2, 0);
        for (const [y, w] of [[0.28, 1], [0.62, 0.75]]) G.kutu(0.05, h * 0.26, 2.6 * w, x + 0.08, 1 + h * y, 0, '#f0e8d4');   // kare yelkenler
      }
      G.kutu(0.05, 0.5, 0.8, 0.35, 9.6, 0, '#c0262b');   // sancak
      return { geo: G.geo(), L: 12, B: 3.05, H: 1.1, olcek: 1 };
    },
    surat() {   // 3,5 m sürat teknesi
      const G = new Govde();
      G.ekle(gemiKesit(3.5, 1.3, 0.5, 0.4), '#f6f6f4', 0, -0.2, 0);
      G.kutu(1.2, 0.08, 1.15, -0.6, 0.3, 0, '#9a7a55'); G.kutu(0.6, 0.35, 1.0, 0.4, 0.3, 0, '#5a7690');
      return { geo: G.geo(), L: 3.5, B: 1.3, H: 0.3, olcek: 1 };
    },
    /* TCG Anadolu (L-400), 22 Ara 2026, sahibin isteği: "Boğazdan Türk donanmasının göz bebeği TCG Anadolu geçsin".
       Gerçeği 232 m boy, 32 m en, 6,8 m su çekimi, direk tepesi 58 m (Vikipedi); burada 33 m (1:7, öbür gemilerle aynı ölçek).
       İkinci sürüm (22 Ara akşamı, sahip: "daha gerçekçi bir TCG Anadolu istiyorum, Türk bayrağı ekle, gerçek görüntülerle
       birebir olsun"): gemi Vikipedi'deki fotoğraflara bakılarak yeniden çizildi.
         • Gövde açık gri, su hattında siyah, altı kırmızı; bordalar yukarıya doğru açılır, uçuş güvertesi bordadan taşar.
         • Baş incelir, güverte başta iskele tarafında 12° kayakla atlama rampasıyla biter; sancak başı pahlıdır.
         • Ada sancakta, uzun ve çok katlı (eğik yüzlü bloklar), önde köprü üstü camları, arkada iki bacalı blok,
           ortada SMART-S radarlı kafes direk, önde ikinci direk; direğin gaffında ve kıçtaki gönderde Türk bayrağı.
         • Güverte koyu gri: iskele tarafında daha koyu kalkış şeridi (beyaz kenar, sarı kesik orta çizgi), beyaz enine
           iniş noktası çizgileri, kıçta ortada ve adanın önünde asansörler, güverte kenarında kedi yolu ağları.
         • Bordada beyaz, gölgeli "L 400"; başta ve kıçta Phalanx, kıçta RAM, güverte kenarında küçük toplar,
           bordada bot yuvaları, kıçta tekne havuzu kapısı.
       Güverteye İHA iner (iha.js), dron da konabilir. Yerel +x baş, +z sancak, y = 0 su hattı. */
    anadolu() {
      const G = new Govde(), L = 33, B = 4.6, H = 2.85;
      const gri = '#aeb4b8', griA = '#bec3c6', griK = '#80878c', koyu = '#3a3f43', guverte = '#5e6367', serit = '#3a3e41', beyaz = '#f1f1ec', sari = '#e2bd3c', kirmizi = '#7c2b25', siyah = '#1b1d1f', cam = '#1c2731';
      const YD = H - 0.27;   // gövdenin güvertenin altındaki üst kenarı
      // ---- gövde: istasyonlar boyunca yarı en (su hattında wW, güverte altında wD), yukarı doğru açılan borda
      const wW = (x) => (x > 3 ? Math.max(0.02, 1.95 * (1 - ((x - 3) / 13.2) ** 2)) : x < -15 ? 1.95 - (-15 - x) * 0.06 : 1.95);
      const wD = (x) => (x > 10.5 ? Math.max(0.03, 2.14 * Math.sqrt(Math.max(0, 1 - ((x - 10.5) / 6.05) ** 2))) : 2.14);
      const hw = (x, y) => {
        if (y <= 0) return wW(x) * (y < -0.55 ? 0.74 + 0.21 * (y + 1) / 0.45 : 0.95 + 0.05 * (y + 0.55) / 0.55);
        const t = Math.min(1, y / YD); return wW(x) + (wD(x) - wW(x)) * Math.pow(t, 2.2);
      };
      const XS = [-16.5, -16, -15]; for (let x = -13.5; x < 9; x += 1.5) XS.push(x); for (let x = 9; x < 16.5; x += 0.5) XS.push(x); XS.push(16.5, 16.56);
      const bant = (y0, y1, renk) => {   // iki yanda dörtgen şerit; köşe normalleri düz (pürüzsüz gövde)
        const pos = [], idx = [];
        for (const yan of [1, -1]) {
          const b0 = pos.length / 3;
          for (const x of XS) { pos.push(x, y0, yan * hw(x, y0), x, y1, yan * hw(x, y1)); }
          for (let i = 0; i + 1 < XS.length; i++) { const a = b0 + i * 2, b = a + 2, c = b + 1, d = a + 1; if (yan > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.ham(g, renk);
      };
      const YS = [-1, -0.55, 0, 0.24, 0.8, 1.35, 1.85, 2.2, YD];
      for (let k = 0; k + 1 < YS.length; k++) bant(YS[k], YS[k + 1], YS[k] < 0 ? kirmizi : YS[k] < 0.2 ? siyah : gri);
      for (const yan of [-1, 1]) for (const y of [1.1, 2.05]) { const T = []; for (let i = 3; i + 1 < XS.length - 2; i++) { const a = XS[i], b = XS[i + 1], za = yan * (hw(a, y) + 0.008), zb = yan * (hw(b, y) + 0.008); T.push([[a, y, za], [b, y, zb], [b, y + 0.035, zb]], [[a, y, za], [b, y + 0.035, zb], [a, y + 0.035, za]]); } G.yuzey(T, '#868c90', [0, 0, yan]); }   // borda kuşakları
      // dip ve kıç aynası (dışa bakan üçgenler)
      { const T = []; for (let i = 0; i + 1 < XS.length; i++) { const a = XS[i], b = XS[i + 1], wa = hw(a, -1), wb = hw(b, -1); T.push([[a, -1, -wa], [b, -1, -wb], [b, -1, wb]], [[a, -1, -wa], [b, -1, wb], [a, -1, wa]]); } G.yuzey(T, kirmizi, [0, -1, 0]); }
      { const x = -16.5, T = [], c = [x, 0.9, 0]; for (let k = 0; k + 1 < YS.length; k++) for (const yan of [1, -1]) T.push([c, [x, YS[k], yan * hw(x, YS[k])], [x, YS[k + 1], yan * hw(x, YS[k + 1])]]);
        T.push([c, [x, YD, hw(x, YD)], [x, YD, -hw(x, YD)]], [c, [x, -1, hw(x, -1)], [x, -1, -hw(x, -1)]]);
        G.yuzey(T, gri, [-1, 0, 0]); }
      // ---- uçuş güvertesi: bordadan taşan levha (kenarı gri, üstü koyu); başta iskele tarafı rampaya uzanır, sancak başı pahlı
      const DP = [[-16.62, -2.3], [16.2, -2.3], [16.5, -1.75], [16.58, -0.5], [16.32, 0.69], [11.2, 2.3], [-16.62, 2.3]];
      const levha = (kal, renk, y, ic = 0) => { const s = new THREE.Shape(); DP.forEach(([x, z], i) => { const zz = -(z - Math.sign(z) * ic); if (i) s.lineTo(x, zz); else s.moveTo(x, zz); }); const g = new THREE.ExtrudeGeometry(s, { depth: kal, bevelEnabled: false }); g.rotateX(-PI / 2); G.ekle(g, renk, 0, y, 0); };
      levha(0.25, gri, H - 0.262); levha(0.012, guverte, H - 0.012);
      // kedi yolu: güverte kenarının altında koyu ağ şeridi
      for (const yan of [-1, 1]) G.kutu(27.5, 0.05, 0.16, -2.5, H - 0.2, yan * 2.36, '#2d3236');
      // kayakla atlama rampası: son 4,2 m'de 12° yükselir (iskele tarafı); yanları gri, üstü koyu, ucunda beyaz çizgi
      const RB = L / 2 - 4.4, RU = 4.2, RZ0 = -B * 0.51, RZ1 = -B * 0.51 + B * 0.66, ta = Math.tan(12 * PI / 180);
      { const r = new THREE.Shape(); r.moveTo(0, 0); r.lineTo(RU, RU * ta); r.lineTo(RU, 0); r.lineTo(0, 0);
        const g = new THREE.ExtrudeGeometry(r, { depth: RZ1 - RZ0, bevelEnabled: false }); G.ekle(g, gri, RB, H, RZ0);
        const ust = (x0, x1, z0, z1, y, renk) => G.yuzey([[[x0, H + (x0 - RB) * ta + y, z0], [x1, H + (x1 - RB) * ta + y, z0], [x1, H + (x1 - RB) * ta + y, z1]], [[x0, H + (x0 - RB) * ta + y, z0], [x1, H + (x1 - RB) * ta + y, z1], [x0, H + (x0 - RB) * ta + y, z1]]], renk, [0, 1, 0]);
        ust(RB, RB + RU, RZ0 + 0.04, RZ1 - 0.04, 0.008, guverte);
        ust(RB, RB + RU, -0.55 - 0.42, -0.55 + 0.42, 0.014, serit);   // kalkış şeridi rampaya da çıkar
        ust(RB, RB + RU, -0.55 - 0.44, -0.55 - 0.4, 0.018, beyaz); ust(RB, RB + RU, -0.55 + 0.4, -0.55 + 0.44, 0.018, beyaz);
        ust(RB + RU - 0.08, RB + RU - 0.02, RZ0 + 0.05, RZ1 - 0.05, 0.02, beyaz); }
      // ---- güverte çizgileri
      const cz = -0.55, Y1 = H + 0.004, Y2 = H + 0.008;
      G.kutu(RB + 16.1, 0.006, 0.84, (RB - 16.1) / 2, Y1, cz, serit);                                   // kalkış şeridi (koyu)
      for (const k of [-1, 1]) G.kutu(RB + 16.1, 0.006, 0.04, (RB - 16.1) / 2, Y2, cz + k * 0.42, beyaz); // şerit kenarları
      for (let x = -15.4; x < RB - 0.4; x += 1.25) G.kutu(0.6, 0.006, 0.05, x, Y2, cz, sari);          // sarı kesik orta çizgi
      for (const yan of [-1, 1]) G.kutu(27, 0.006, 0.035, -2.9, Y1, yan * 2.24, beyaz);                // güverte kenar çizgileri
      const NOKTA = [-12.6, -9.2, -5.8, -2.4, 1.0, 4.4];                                                // altı iniş noktası
      NOKTA.forEach((x) => { G.kutu(0.05, 0.006, 3.55, x, Y2, -0.48 + 0.03, beyaz); G.kutu(0.4, 0.006, 0.05, x - 0.2, Y2, 1.28, beyaz); });
      G.kutu(16.6, 0.006, 0.04, -6.5, Y2, 1.3, sari);                                                     // adanın önünde sarı güvenlik çizgisi
      const asansor = (x, z, w, d) => { G.kutu(w, 0.004, d, x, Y1 - 0.001, z, '#575c60'); for (const k of [-1, 1]) { G.kutu(w, 0.008, 0.03, x, Y1, z + k * d / 2, '#2a2e31'); G.kutu(0.03, 0.008, d, x + k * w / 2, Y1, z, '#2a2e31'); } };
      asansor(-15.1, 0.35, 2.1, 2.0); asansor(6.3, 1.55, 2.0, 1.4);                                      // kıçta ortada ve adanın önünde
      // ---- ada (sancak): uzun, çok katlı, eğik yüzlü bloklar
      const AZ = 1.87, AD = 0.98;   // adanın ortası (z) ve derinliği
      G.prizma(10.0, AD, 1.3, -0.4, H, AZ, 0.94, griA);                                   // alt üç kat
      for (const y of [0.45, 0.88]) G.kutu(10.05, 0.04, AD * (1 - 0.06 * y / 1.3) + 0.01, -0.4, H + y, AZ, griK);   // kat çizgileri
      G.prizma(5.8, AD * 0.9, 0.85, 1.7, H + 1.3, AZ, 0.9, griA);                         // köprü üstü bloğu (önde)
      G.kutu(5.45, 0.18, AD * 0.84, 1.7, H + 1.93, AZ, cam);                               // köprü camları (çevre bandı)
      G.kutu(0.75, 0.06, 1.6, 4.1, H + 2.02, AZ - 0.3, griA);                              // köprü kanadı (güverteye bakar)
      G.prizma(2.6, AD * 0.66, 0.36, 2.2, H + 2.15, AZ, 0.85, griA);                      // üst gözetleme katı
      G.prizma(3.6, AD * 0.88, 0.75, -3.5, H + 1.3, AZ, 0.88, griA);                      // arka blok
      G.prizma(2.4, AD * 0.62, 0.62, -3.7, H + 2.05, AZ + 0.05, 0.84, griK);              // baca örtüsü
      for (const x of [-4.35, -3.2]) G.ekle(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 10), siyah, x, H + 2.72, AZ + 0.05);   // iki baca ağzı
      for (const k of [-1, 1]) for (let x = -5.0; x < 4.4; x += 0.62) G.kutu(0.28, 0.07, 0.02, x, H + 0.67, AZ + k * (AD / 2 * (1 - 0.06 * 0.67 / 1.3) + 0.005), cam);   // lomboz dizisi
      G.cubuk([-5.3, H + 0.4, AZ - 0.2], [-6.4, H + 1.7, AZ - 0.2], 0.07, '#d2b23a'); G.kutu(0.3, 0.25, 0.3, -5.3, H + 0.15, AZ - 0.2, '#d2b23a');   // adanın kıçında vinç
      // kafes ana direk (SMART-S Mk2 radarı) ve üstündeki bayrak gaffı
      const MX = -0.9, MY0 = H + 1.3, MY1 = H + 4.1;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) G.cubuk([MX + sx * 0.42, MY0, AZ + sz * 0.36], [MX + sx * 0.14, MY1, AZ + sz * 0.12], 0.06, griK);
      for (let k = 0; k < 6; k++) { const u0 = k / 6, u1 = (k + 1) / 6, y0 = MY0 + (MY1 - MY0) * u0, y1 = MY0 + (MY1 - MY0) * u1, a0 = 0.42 - 0.28 * u0, a1 = 0.42 - 0.28 * u1, b0 = 0.36 - 0.24 * u0, b1 = 0.36 - 0.24 * u1;
        for (const sz of [-1, 1]) G.cubuk([MX - a0, y0, AZ + sz * b0], [MX + a1, y1, AZ + sz * b1], 0.025, griK);
        for (const sx of [-1, 1]) G.cubuk([MX + sx * a0, y0, AZ - b0], [MX + sx * a1, y1, AZ + b1], 0.025, griK);
        G.kutu(2 * a1 + 0.05, 0.03, 2 * b1 + 0.05, MX, y1 - 0.015, AZ, griK); }
      G.kutu(0.7, 0.1, 0.7, MX, MY1, AZ, griK);                                              // radar platformu
      // SMART-S anten yüzü: dönen anten iha.js'te (23 Ara 2026), burada yalnız platform
      G.ekle(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 6), griK, MX, MY1 + 0.9, AZ);   // üst direk
      G.kutu(0.04, 0.04, 1.0, MX, MY1 + 1.05, AZ, griK);                                    // seren
      G.ekle(new THREE.SphereGeometry(0.11, 10, 8), beyaz, MX + 0.3, MY1 + 0.2, AZ - 0.32);  // PİRİ kızılötesi arama
      G.cubuk([MX, MY1 + 0.75, AZ], [MX - 0.95, MY1 + 0.55, AZ], 0.03, griK);              // gaff (kıça doğru)
      G.bayrak(MX - 0.95, MY1 + 0.55, AZ, 0.6);                                            // Türk bayrağı
      // ön direk: tripod, seyir radarları, SPN-720 kubbesi
      const FX = 2.6, FY0 = H + 2.51, FY1 = H + 3.7;
      for (const [sx, sz] of [[-1, -0.5], [-1, 0.5], [1, 0]]) G.cubuk([FX + sx * 0.32, FY0, AZ + sz * 0.5], [FX, FY1, AZ], 0.045, griK);
      G.kutu(0.04, 0.04, 0.9, FX, FY1 - 0.35, AZ, griK); G.kutu(0.5, 0.05, 0.08, FX + 0.05, FY1 - 0.15, AZ, koyu); G.kutu(0.4, 0.04, 0.07, FX + 0.05, FY1 - 0.55, AZ, koyu);
      G.ekle(new THREE.SphereGeometry(0.2, 12, 8), beyaz, FX + 1.6, H + 2.33, AZ);         // radar kubbesi
      G.ekle(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), griK, FX, FY1 + 0.3, AZ);
      // ---- silahlar
      const phalanx = (x, y, z) => { G.ekle(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 10), griK, x, y + 0.06, z); G.kutu(0.24, 0.16, 0.2, x, y + 0.12, z, gri);
        G.ekle(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 12), beyaz, x - 0.02, y + 0.39, z); G.ekle(new THREE.SphereGeometry(0.12, 12, 8), beyaz, x - 0.02, y + 0.5, z); G.kutu(0.3, 0.05, 0.05, x + 0.18, y + 0.3, z, koyu); };
      G.kutu(0.6, 0.3, 0.55, 14.0, H - 0.56, 1.75, gri); phalanx(14.0, H - 0.26, 1.75);                    // başta, sancak sponsonunda
      G.kutu(0.55, 0.3, 0.6, -16.85, H - 0.56, -1.55, gri); phalanx(-16.85, H - 0.26, -1.55);              // kıçta, iskele köşesinde
      G.kutu(0.6, 0.3, 0.55, -16.0, H - 0.56, 2.5, gri); G.ekle(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 8), griK, -16.0, H - 0.19, 2.5); G.kutu(0.3, 0.2, 0.26, -16.0, H - 0.04, 2.5, '#d9dbd8');   // RAM
      for (const [x, z] of [[8.5, -2.45], [-6.5, -2.45], [-12.5, 2.45], [9.5, 2.45]]) { G.kutu(0.4, 0.22, 0.32, x, H - 0.55, z, gri); G.kutu(0.18, 0.1, 0.14, x, H - 0.33, z, griK); G.kutu(0.2, 0.025, 0.025, x + 0.12, H - 0.27, z, koyu); }   // 25 mm toplar
      // ---- bordada bot yuvaları (içleri koyu, içinde turuncu filika) ve kıçta tekne havuzu kapısı
      for (const yan of [-1, 1]) for (const x of [-7.2, -3.0]) { const z = yan * (hw(x, 1.6) + 0.004); G.kutu(1.5, 0.48, 0.02, x, 1.36, z, koyu); G.kutu(1.05, 0.2, 0.03, x, 1.42, z, '#d9dad5'); G.kutu(1.05, 0.04, 0.035, x, 1.5, z, '#c8641f'); }
      G.kutu(0.03, 1.5, 2.7, -16.52, 0.38, 0, '#4a5054'); G.kutu(0.035, 0.05, 2.75, -16.52, 1.86, 0, griK); G.kutu(0.035, 1.5, 0.05, -16.52, 0.38, 1.36, griK); G.kutu(0.035, 1.5, 0.05, -16.52, 0.38, -1.36, griK);
      // kıç gönderinde Türk bayrağı (sancak)
      G.cubuk([-16.4, H, -0.9], [-16.75, H + 0.95, -0.9], 0.03, '#d8d8d2'); G.bayrak(-16.75, H + 0.95, -0.9, 0.4);
      // ---- bordada beyaz, gölgeli "L 400" (başta) ve kıçta küçük "L400"
      const SEG = { 4: [1, 2, 5, 6], 0: [0, 1, 2, 3, 4, 5], L: [5, 4, 3] };   // 0 üst, 1 sağ üst, 2 sağ alt, 3 alt, 4 sol alt, 5 sol üst, 6 orta
      const rakam = (ch, x, y, yan, b, renk, dz) => {   // bordada (yan: +1 sancak); dışarıdan bakana soldan sağa okunur
        const k = b * 0.14, sg = { 0: [0, b, b * 0.62, k], 3: [0, -b, b * 0.62, k], 6: [0, 0, b * 0.62, k], 1: [b * 0.31, b * 0.5, k, b * 0.92], 2: [b * 0.31, -b * 0.5, k, b * 0.92], 5: [-b * 0.31, b * 0.5, k, b * 0.92], 4: [-b * 0.31, -b * 0.5, k, b * 0.92] };
        const S = SEG[ch];
        for (const i of S) { const q = sg[i], xx = x + q[0] * yan, yy = y + q[1]; G.kutu(q[2], q[3], 0.025, xx, yy - q[3] / 2, yan * (hw(xx, yy) + dz), renk); }
      };
      for (const yan of [-1, 1]) {
        ['L', '4', '0', '0'].forEach((c, i) => { const x = 9.4 + yan * (i - 1.5) * 0.9 - (i === 0 ? yan * 0.25 : 0); rakam(c, x - 0.05, 1.5 - 0.05, yan, 0.44, '#2a2d30', 0.006); rakam(c, x, 1.5, yan, 0.44, beyaz, 0.016); });
        ['L', '4', '0', '0'].forEach((c, i) => rakam(c, -13.6 + yan * (i - 1.5) * 0.36, 1.95, yan, 0.17, beyaz, 0.012));
      }
      // ---- çapa ve baş fenerleri
      for (const yan of [-1, 1]) G.kutu(0.34, 0.22, 0.03, 13.6, 1.75, yan * (hw(13.6, 1.75) + 0.01), siyah);
      return { geo: G.geo(), L, B, H, olcek: 1, rampa: { bas: RB, uz: RU, z0: RZ0, z1: RZ1, aci: 12 * PI / 180 }, ada: { x0: -5.4, x1: 4.6, z0: AZ - AD / 2 - 0.02, z1: AZ + AD / 2 + 0.06, ust: H + 2.15 }, serit: cz };
    },
  };

  /* ---------- Boğaz'ın orta hattı (haritadan hesaplanır) ---------- */
  let ORTA = [];
  function ortaHat() {
    ORTA = [];
    let onceki = null;
    const [, zBas] = I.P(41.012, 29.0), [, zSon] = I.P(41.245, 29.11);
    for (let z = zBas; z >= zSon; z -= 12) {
      // bu enlemdeki su aralıklarını bul, öncekine en yakın olanı seç
      const araliklar = []; let bas = null;
      for (let x = -150; x <= 1450; x += 3) {
        const su = I.suMu(x, z);
        if (su && bas == null) bas = x; if (!su && bas != null) { araliklar.push([bas, x]); bas = null; }
      }
      if (bas != null) araliklar.push([bas, 1450]);
      const genis = araliklar.filter((a) => a[1] - a[0] > 25);
      if (!genis.length) continue;
      let sec = genis[0];
      if (onceki) { let en = 1e9; for (const a of genis) { const m = (a[0] + a[1]) / 2, d = Math.abs(m - onceki[0]); if (d < en) { en = d; sec = a; } } }
      else { sec = genis.reduce((e, a) => (a[1] - a[0] > e[1] - e[0] ? a : e)); }
      const w = Math.min(sec[1] - sec[0], 400), x = onceki && sec[1] - sec[0] > 400 ? Math.min(Math.max(onceki[0], sec[0] + 60), sec[1] - 60) : (sec[0] + sec[1]) / 2;
      onceki = [x, z, w]; ORTA.push(onceki);
    }
    // güneyde Marmara'ya açılış (Kadıköy önü) ve kuzeyde Karadeniz
    // güney ucu Marmara'nın açığında, haritanın kenarına yakın (22 Ara 2026: eskiden Kadıköy'ün önünde bitiyordu; öbür uca dönen gemi
    // orada gözün önünde kayboluyordu)
    const g = ORTA[0]; ORTA.unshift([g[0] - 70, Math.min(g[1] + 420, (I.HARITA_KUTU ? I.HARITA_KUTU.z1 : 1e9) - 25), 300], [g[0] - 40, g[1] + 180, 300], [g[0] - 20, g[1] + 90, 300]);
    const k = ORTA[ORTA.length - 1]; ORTA.push([k[0] + 60, k[1] - 120, 300], [k[0] + 120, k[1] - 260, 300]);
    // gemi yolu: uçlar arasında su ızgarasında en az 12 m açıklıklı rota; genişlik = kıyı uzaklığının iki katı
    const H = I.HIZ;
    if (H && H.su) {
      if (!UZ) uzaklikIzgara();
      const dAt = (x, z) => { const i = Math.round((x - H.x0) / H.adim), j = Math.round((z - H.z0) / H.adim); return i < 0 || j < 0 || i >= H.nx || j >= H.nz ? 0 : H.su[j * H.nx + i] ? UZ[j * H.nx + i] : 0; };
      const uygun = ORTA.filter((o) => dAt(o[0], o[1]) > 14);
      if (uygun.length > 4) {
        const S = suYolu([uygun[0][0], uygun[0][1]], [uygun[uygun.length - 1][0], uygun[uygun.length - 1][1]], 12);
        if (S && S.length > 1) {
          const Y = yumusat(S, 3), R = [];
          let art = 0; R.push(Y[0]);
          for (let i = 1; i < Y.length; i++) { const a = Y[i - 1], b = Y[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 12 - art; t < L; t += 12) R.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); art = (art + L) % 12; }
          R.push(Y[Y.length - 1]);
          ORTA = R.map((p) => [p[0], p[1], Math.min(400, 2 * Math.min(dAt(p[0], p[1]) + 2, I.kiyiUzak(p[0], p[1])))]);
          hatAc();
        }
      }
    }
  }
  /* ---------- büyük gemi şeritleri ----------
     Sahip (22 Ara 2026): "Büyük gemilerin Kız Kulesi'nin içinden geçtiğini gördüm... Birbirlerinin içerisinden veya başka imkânsız
     bir yerden geçmesinler." Benzetme ölçtü: tanker ve konteyner gemileri orta hattan sağa (kuzeye gidenler Anadolu yakasına) 45 birime
     kadar açılıyordu; güneyde bu şerit tam Kız Kulesi'nin üstünden geçiyordu. Artık her orta hat noktasında, gemi gövdesinin
     (boyu, eni ve payıyla) karaya, adacıklara ve sudaki yapılara değmediği en geniş yan uzaklık seçilir; şerit bir gemi boyu
     boyunca yumuşakça daralıp açılır. TCG Anadolu tam ortadan gider: şeritler ona en az 3 birim pay bırakır. */
  // orta hattı engelden uzaklaştır (22 Ara 2026): köşe yumuşatması hattı Kız Kulesi'nin 10 birim yanına kadar sokuyordu; iki şerit ve
  // ortadaki TCG Anadolu sığmıyordu. Hattın engele 16 birimden yakın noktaları yana kaydırılır, komşuları da azalarak onlarla gider.
  function hatAc() {
    const n = ORTA.length, kay = new Float32Array(n), YON = [];
    for (let i = 0; i < n; i++) {
      const a = ORTA[Math.max(0, i - 1)], b = ORTA[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; YON.push([dx / l, dz / l]);
      const o = ORTA[i]; if (uzak(o[0], o[1]) >= 16) continue;
      let en = 0, eu = uzak(o[0], o[1]);
      for (let k = 1; k <= 45 && eu < 16; k++) for (const sg of [1, -1]) { const u = uzak(o[0] - YON[i][1] * k * sg, o[1] + YON[i][0] * k * sg); if (u > eu + 0.01) { eu = u; en = k * sg; } }
      kay[i] = en;
    }
    const K = Float32Array.from(kay);
    for (let i = 0; i < n; i++) if (kay[i]) for (let j = Math.max(0, i - 12); j <= Math.min(n - 1, i + 12); j++) { const v = kay[i] * (0.5 + 0.5 * Math.cos(PI * Math.min(1, Math.abs(i - j) / 13))); if (Math.abs(v) > Math.abs(K[j])) K[j] = v; }   // ±150 birimde yumuşakça: uzun gemiler virajda yan şeride taşmasın
    for (let i = 0; i < n; i++) if (K[i]) { const o = ORTA[i]; o[0] -= YON[i][1] * K[i]; o[1] += YON[i][0] * K[i]; o[2] = Math.min(400, 2 * Math.min(uzak(o[0], o[1]) + 2, I.kiyiUzak(o[0], o[1]))); }
  }
  let YAN = null;
  const SERIT_L = 28, SERIT_B = 4.6;   // en büyük gemi (konteyner: 27,2 × 4,6)
  function uzak(x, z) {   // en yakın kara ya da sudaki yapıya uzaklık (birim); ızgara yoksa kıyı uzaklığı
    const H = I.HIZ; if (!H || !H.su || !UZ) return I.kiyiUzak(x, z);
    const i = Math.round((x - H.x0) / H.adim), j = Math.round((z - H.z0) / H.adim);
    return i < 0 || j < 0 || i >= H.nx || j >= H.nz ? 0 : H.su[j * H.nx + i] ? UZ[j * H.nx + i] : 0;
  }
  function govdeBos(cx, cz, dx, dz, L, B, pay) {   // yönü (dx, dz) olan L × B dikdörtgenin her yeri engelden en az pay uzakta mı
    for (let u = -L / 2; u <= L / 2 + 0.01; u += 2.5) for (const v of [-B / 2, 0, B / 2]) {
      const x = cx + dx * u - dz * v, z = cz + dz * u + dx * v;
      if (uzak(x, z) < pay) return false;
      for (const K of ISK_L) if ((x - K.x) ** 2 + (z - K.z) ** 2 < 15 * 15) return false;   // iskelenin önü: yanaşan ve ayrılan vapurların yeri
    }
    return true;
  }
  let ISK_L = [];
  function seritKur() {
    ISK_L = Object.values(ISK);
    const n = ORTA.length, Y = { 1: new Float32Array(n), '-1': new Float32Array(n) }, enAz = SERIT_B / 2 + 2.3 + 4.5;
    for (const yon of [1, -1]) for (let i = 0; i < n; i++) {
      const a = ORTA[Math.max(0, i - 1)], b = ORTA[Math.min(n - 1, i + 1)], o = ORTA[i];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const ist = Math.max(SERIT_B + 2.5, Math.min(o[2] * 0.2, 45, o[2] / 2 - SERIT_B - 8));
      let sec = enAz;
      for (let yan = Math.max(ist, enAz); yan >= enAz; yan -= 1) if (govdeBos(o[0] - dz * yan * yon, o[1] + dx * yan * yon, dx, dz, SERIT_L + 6, SERIT_B + 3, 2.5)) { sec = yan; break; }
      Y[yon][i] = sec;
    }
    for (const yon of [1, -1]) {   // bir gemi boyu boyunca en darı, sonra ortalama: şerit kıvrılmadan daralır
      const A = Y[yon], k = Math.ceil((SERIT_L / 2 + 10) / 12), M = new Float32Array(n);
      for (let i = 0; i < n; i++) { let m = 1e9; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) m = Math.min(m, A[j]); M[i] = m; }
      for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { s += M[j]; c++; } A[i] = s / c; }
    }
    YAN = Y;
    // şerit maskesi: büyük gemi şeritleri ve ortadaki TCG Anadolu hattı (vapur ve denetim teknesi yolları buralardan pahalı geçer,
    // şeridi boylamasına değil kısa yoldan keser: 22 Ara 2026 benzetmesinde Boğaz hattı vapuru Bebek önünde tankerle burun buruna geliyordu)
    const H = I.HIZ; if (!H || !H.su) return;
    const M = new Uint8Array(H.nx * H.nz), isaretle = (x, z, r) => { const i0 = Math.round((x - H.x0) / H.adim), j0 = Math.round((z - H.z0) / H.adim), R = Math.ceil(r / H.adim);
      for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) if (i >= 0 && j >= 0 && i < H.nx && j < H.nz && ((i - i0) ** 2 + (j - j0) ** 2) * H.adim * H.adim <= r * r) M[j * H.nx + i] = 1; };
    for (let i = 0; i + 1 < n; i++) { const a = ORTA[i], b = ORTA[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (let s = 0; s < L; s += 3) { const x = a[0] + dx * s, z = a[1] + dz * s, u = s / L;
        isaretle(x, z, 2.3 + 4);
        for (const yon of [1, -1]) { const yan = (Y[yon][i] + (Y[yon][i + 1] - Y[yon][i]) * u) * yon; isaretle(x - dz * yan, z + dx * yan, SERIT_B / 2 + 5); } } }
    MASKE = M;
  }
  let MASKE = null;
  function yanAl(s, yon, tip) {
    if (!YAN) { const o = ortaNokta(s), T = TIPLER[tip]; return Math.max(T.B + 2.5, Math.min(o.w * 0.2, 45, o.w / 2 - T.B - 8)) * yon; }
    const A = YAN[yon], n = A.length - 1, f = Math.min(n - 0.001, Math.max(0, s * n)), i = Math.floor(f), u = f - i;
    return (A[i] + (A[i + 1] - A[i]) * u) * yon;
  }
  /* ---------- su ızgarasında yol bulma (A*) ----------
     Kullanıcı (7 Ara 2026): "yük gemileri ve vapurlar karada dönüyor." Rota, kıyıdan en az r uzaktaki
     su hücrelerinden geçer; kıyıya yaklaştıkça pahalılaşır, böylece tekne kanalın ortasını tutar. */
  // kara hücrelerine uzaklık (adacıklar dahil; kıyı kenarı listesinde olmayan küçük adalar da görülsün)
  let UZ = null;
  function uzaklikIzgara() {
    const T0 = performance.now(), H = I.HIZ, nx = H.nx, nz = H.nz, ad = H.adim, d = new Float32Array(nx * nz);
    // hücre içindeki küçük kara parçaları (Kız Kulesi adacığı gibi) için dört alt örnek
    const q = ad * 0.3;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; d[k] = H.su[k] ? 1e9 : 0;
      if (d[k]) { const x = H.x0 + i * ad, z = H.z0 + j * ad; if (!I.suMu(x - q, z - q) || !I.suMu(x + q, z - q) || !I.suMu(x - q, z + q) || !I.suMu(x + q, z + q)) d[k] = 0; }
    }
    // suyun içindeki yapılar (Kız Kulesi) engel sayılır
    for (const y of [I.YER && I.YER.kizkulesi]) if (y && y.x != null) {
      const R = 9; for (let j = Math.floor((y.z - R - H.z0) / ad); j <= Math.ceil((y.z + R - H.z0) / ad); j++) for (let i = Math.floor((y.x - R - H.x0) / ad); i <= Math.ceil((y.x + R - H.x0) / ad); i++) if (i >= 0 && j >= 0 && i < nx && j < nz && Math.hypot(H.x0 + i * ad - y.x, H.z0 + j * ad - y.z) < R) d[j * nx + i] = 0;
    }
    // suya taşan öbür yapılar da engel (22 Ara 2026 benzetmesi: Kadıköy hattı vapuru Haydarpaşa Garı'nın denize taşan kanadından,
    // denetim tekneleri Galata Köprüsü'nün ayaklarından geçiyordu). Suya değen her durağan kutu (iskeleler hariç: vapur yanaşır).
    for (const b of (I.ctx && I.ctx.KUTULAR) || []) {
      if (b.gemi || b.arac || b.ad === 'iskele' || !(b.y0 < 0.45) || !(b.ust > 0.3)) continue;
      if (!I.suMu((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) && !I.suMu(b.x0, b.z0) && !I.suMu(b.x1, b.z1) && !I.suMu(b.x0, b.z1) && !I.suMu(b.x1, b.z0)) continue;
      for (let j = Math.floor((b.z0 - H.z0) / ad); j <= Math.ceil((b.z1 - H.z0) / ad); j++) for (let i = Math.floor((b.x0 - H.x0) / ad); i <= Math.ceil((b.x1 - H.x0) / ad); i++) if (i >= 0 && j >= 0 && i < nx && j < nz) d[j * nx + i] = 0;
    }
    const a = ad, b = ad * 1.414;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!d[k]) continue; let v = d[k]; if (i) v = Math.min(v, d[k - 1] + a); if (j) { v = Math.min(v, d[k - nx] + a); if (i) v = Math.min(v, d[k - nx - 1] + b); if (i < nx - 1) v = Math.min(v, d[k - nx + 1] + b); } d[k] = v; }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (!d[k]) continue; let v = d[k]; if (i < nx - 1) v = Math.min(v, d[k + 1] + a); if (j < nz - 1) { v = Math.min(v, d[k + nx] + a); if (i < nx - 1) v = Math.min(v, d[k + nx + 1] + b); if (i) v = Math.min(v, d[k + nx - 1] + b); } d[k] = v; }
    for (let k = 0; k < d.length; k++) if (H.su[k]) d[k] = Math.min(H.d[k], Math.max(0, d[k] - ad * 0.5));
    D._uzMs = performance.now() - T0;
    UZ = d;
  }
  function suYolu(A, B, r) {
    const H = I.HIZ; if (!H || !H.su) return null;
    if (!UZ) uzaklikIzgara();
    const nx = H.nx, nz = H.nz, ad = H.adim;
    const hucre = (x, z) => [Math.max(0, Math.min(nx - 1, Math.round((x - H.x0) / ad))), Math.max(0, Math.min(nz - 1, Math.round((z - H.z0) / ad)))];
    const uygun = (k) => H.su[k] && UZ[k] >= r;
    // başlangıç/bitiş hücresi uygun değilse en yakın uygun hücre
    const yakinUygun = (x, z) => {
      const [i0, j0] = hucre(x, z);
      for (let R = 0; R < 12; R++) { let en = -1, ed = 1e9; for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i; if (uygun(k)) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < ed) { ed = d; en = k; } } } if (en >= 0) return en; }
      return -1;
    };
    const s = yakinUygun(A[0], A[1]), h = yakinUygun(B[0], B[1]); if (s < 0 || h < 0) return null;
    const hi = h % nx, hj = (h / nx) | 0;
    const g = new Float32Array(nx * nz).fill(Infinity), once = new Int32Array(nx * nz).fill(-1), kapali = new Uint8Array(nx * nz);
    const yigin = [], push = (k, f) => { yigin.push([f, k]); let i = yigin.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (yigin[p][0] <= yigin[i][0]) break; [yigin[p], yigin[i]] = [yigin[i], yigin[p]]; i = p; } };
    const pop = () => { const top = yigin[0], son = yigin.pop(); if (yigin.length) { yigin[0] = son; let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let m = i; if (l < yigin.length && yigin[l][0] < yigin[m][0]) m = l; if (rr < yigin.length && yigin[rr][0] < yigin[m][0]) m = rr; if (m === i) break; [yigin[m], yigin[i]] = [yigin[i], yigin[m]]; i = m; } } return top; };
    g[s] = 0; push(s, 0);
    const KOMSU = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let say = 0;
    while (yigin.length && say++ < 400000) {
      const [, k] = pop(); if (kapali[k]) continue; kapali[k] = 1; if (k === h) break;
      const i = k % nx, j = (k / nx) | 0;
      for (const [di, dj, w] of KOMSU) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const kk = jj * nx + ii; if (kapali[kk] || !uygun(kk)) continue;
        const ceza = (1 + 10 / Math.max(1, UZ[kk] - r + 1)) * (MASKE && MASKE[kk] ? 8 : 1);
        const ng = g[k] + w * ceza; if (ng < g[kk]) { g[kk] = ng; once[kk] = k; push(kk, ng + Math.hypot(ii - hi, jj - hj)); }
      }
    }
    if (once[h] < 0 && h !== s) return null;
    const P = []; for (let k = h; k >= 0; k = once[k]) { P.push([H.x0 + (k % nx) * ad, H.z0 + ((k / nx) | 0) * ad]); if (k === s) break; }
    P.reverse();
    // ip çekme: aradaki hücreler uygunsa ara noktaları at
    const acik = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= L; t += ad * 0.5) { const [i, j] = hucre(a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L), k = j * nx + i; if (!uygun(k) || (MASKE && MASKE[k])) return false; } return true; };   // şerit maskesinin üstünden kestirme yok
    const Q = [P[0]]; let i = 0;
    while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !acik(P[i], P[j])) j--; Q.push(P[j]); i = j; }
    return Q;
  }
  // köşeleri yumuşat (Chaikin), uçlar sabit
  function yumusat(P, tur = 2) {
    for (let t = 0; t < tur; t++) {
      if (P.length < 3) return P;
      const Q = [P[0]];
      for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (i > 0) Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i + 2 < P.length) Q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      Q.push(P[P.length - 1]); P = Q;
    }
    return P;
  }
  // iki nokta arası, karaya değmeyen yol: gerekirse orta hat üzerinden
  function yol(A, B, r = 3) {
    const S = suYolu(A, B, r);
    if (S) {
      // yumuşatma burunlarda köşeyi karaya kesebilir (denetim, 17 Ara 2026: Hidiv Kasrı önünde vapur karadan geçiyordu):
      // önce daha az yumuşat, olmazsa ızgara yolunu olduğu gibi kullan
      const P0 = [A, ...S.slice(1, -1), B];
      const kuru = (P) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= L; t += 2) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L; if (Math.hypot(x - A[0], z - A[1]) < 14 || Math.hypot(x - B[0], z - B[1]) < 14) continue; if (!I.suMu(x, z) || !I.zemin(x, z).su) return false; } } return true; };
      for (const tur of [2, 1]) { const P = yumusat(P0, tur); if (kuru(P)) return P; }
      return P0;
    }
    return yolEski(A, B);
  }
  function yolEski(A, B) {
    const temiz = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 6; s < L - 6; s += 4) { const t = s / L; if (!I.suMu(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; } return true; };
    if (temiz(A, B)) return [A, B];
    const yak = (p) => { let e = 1e9, j = 0; ORTA.forEach((o, i) => { const d = Math.hypot(o[0] - p[0], o[1] - p[1]); if (d < e) { e = d; j = i; } }); return j; };
    const a = yak(A), b = yak(B), P = [A];
    const adim = a <= b ? 1 : -1;
    for (let i = a; i !== b + adim; i += adim) P.push([ORTA[i][0], ORTA[i][1]]);
    P.push(B);
    // gereksiz ara noktaları at
    for (let i = 1; i < P.length - 1;) { if (temiz(P[i - 1], P[i + 1])) P.splice(i, 1); else i++; }
    return P;
  }

  /* ---------- iskeleler ---------- */
  const ISKELE = {
    eminonu: [41.0185, 28.9745], karakoy: [41.0222, 28.9790], kabatas: [41.0335, 28.9940], besiktas: [41.0415, 29.0070],
    uskudar: [41.0262, 29.0150], kadikoy: [40.9925, 29.0215], haydarpasa: [40.9990, 29.0120], kanlica: [41.0990, 29.0675],
    sariyer: [41.1670, 29.0560], rkavak: [41.1815, 29.0745], akavak: [41.1770, 29.0880], bebek: [41.0770, 29.0440], cengelkoy: [41.0510, 29.0520],
  };
  const ISK = {};
  function iskeleKur(sahne) {
    const m = I.malz('#6b5a48'), cati = I.malz('#d9d4c8');
    for (const [ad, ll] of Object.entries(ISKELE)) {
      // yanaşma noktası: iskelenin yakınında kıyıdan en az 6 m açıkta su (koy, mendirek ve dar kıyılarda karaya oturmasın)
      const [x0, z0] = I.P(...ll);
      let dok = null;
      for (let R = 0; R <= 80 && !dok; R += 2) for (let a = 0; a < (R ? 24 : 1); a++) { const x = x0 + Math.cos(a / 24 * PI * 2) * R, z = z0 + Math.sin(a / 24 * PI * 2) * R; if (I.suMu(x, z) && I.kiyiUzak(x, z) >= 6.5) { dok = [x, z]; break; } }
      if (!dok) { const k0 = I.kiyiNokta(x0, z0); dok = [k0.x + k0.nx * 9.8, k0.z + k0.nz * 9.8]; }
      const k = I.kiyiNokta(dok[0], dok[1]);
      let nx = dok[0] - k.x, nz = dok[1] - k.z; const kd = Math.hypot(nx, nz) || 1; nx /= kd; nz /= kd;
      k.nx = nx; k.nz = nz; k.tx = -nz; k.tz = nx;
      ISK[ad] = { x: dok[0], z: dok[1], tx: k.tx, tz: k.tz, nx, nz, aci: Math.atan2(-nz, nx) };
      // iskele: kıyıdan vapurun yanına uzanan ahşap platform ve bekleme salonu
      const g = new THREE.Group();
      const L = Math.max(3, Math.min(24, kd - 2.2)), aci = Math.atan2(-k.nz, k.nx);
      const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.4, 4), m); p.position.set(k.x + k.nx * L / 2, 0.35, k.z + k.nz * L / 2); p.rotation.y = aci; g.add(p);
      if (I.DONEM) { sahne.add(I.birlestir(g, false)); I.donukKutu(I.ctx.KUTULAR, k.x + k.nx * L / 2, k.z + k.nz * L / 2, L, 4, aci, 0, 0.55, 'iskele'); continue; }   // 1632: yalnız ahşap iskele
      const s = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 3.4), I.malz('#efe6d4')); s.position.set(k.x + k.nx * 2, 1.35, k.z + k.nz * 2); s.rotation.y = aci; g.add(s);
      const c = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 4), cati); c.position.set(k.x + k.nx * 2, 2.3, k.z + k.nz * 2); c.rotation.y = aci; g.add(c);
      sahne.add(I.birlestir(g, false));
      I.donukKutu(I.ctx.KUTULAR, k.x + k.nx * L / 2, k.z + k.nz * L / 2, L, 4, aci, 0, 0.55, 'iskele');
      I.donukKutu(I.ctx.KUTULAR, k.x + k.nx * 2, k.z + k.nz * 2, 3, 3.4, aci, 0, 2.4, 'iskele');
    }
  }

  /* ---------- tekneler ---------- */
  const TEKNE = [];   // { tip, x, z, yaw, v, yol, i, bekle, ... }
  const TIPLER = {};
  // ölçek (7 Ara 2026, kullanıcı: "vapurlar çok büyük görünüyor"): yapılarla uyumlu ≈1:8
  const OLC = { vapur: 0.65, tanker: 0.8, konteyner: 0.8 };
  function tipKur(sahne, ad, n) {
    const m = MODEL[ad](), f = OLC[ad] || 1;
    if (f !== 1) { m.geo.scale(f, f, f); m.geo.computeBoundingSphere(); m.L *= f; m.B *= f; m.H *= f; }
    m.olcek = f;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: m.cift ? THREE.DoubleSide : THREE.FrontSide });
    const im = new THREE.InstancedMesh(m.geo, mat, n); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    sahne.add(im); TIPLER[ad] = Object.assign(m, { im, say: 0 });
  }
  function tekneEkle(tip, o) { const T = TIPLER[tip]; const t = Object.assign({ tip, idx: T.say++, x: 0, z: 0, yaw: 0, v: 0, sallan: Math.random() * 6 }, o); TEKNE.push(t); return t; }

  // vapur hatları: [iskele adları], gidiş-dönüş
  const HATLAR = [
    ['eminonu', 'kadikoy'], ['karakoy', 'haydarpasa', 'kadikoy'], ['besiktas', 'uskudar'], ['kabatas', 'uskudar'], ['eminonu', 'uskudar'],
    ['eminonu', 'besiktas', 'cengelkoy', 'bebek', 'kanlica', 'sariyer', 'rkavak', 'akavak'],
    ['akavak', 'rkavak', 'sariyer', 'kanlica', 'bebek', 'besiktas', 'karakoy'],
  ];
  // her iskelede, onu kullanan her hatta ayrı bir yanaşma yeri (22 Ara 2026: Beşiktaş'ta iki hat aynı yere yanaşıyor, vapurlar
  // birbirini bekleyip kilitleniyordu). Yerler platformun iki yanında, platformun ucu boş kalır.
  const YER_KAY = [5.5, -5.5, 16.5, -16.5, 27.5];
  function yanasmaKay(ad, hi) { const L = []; HATLAR.forEach((h, j) => { if (h.includes(ad)) L.push(j); }); return YER_KAY[Math.max(0, L.indexOf(hi)) % YER_KAY.length]; }
  function hatYolu(adlar, hi) {
    const P = [];
    const tum = adlar.concat(adlar.slice(0, -1).reverse());   // gidiş + dönüş
    for (let i = 0; i + 1 < tum.length; i++) {
      const A = ISK[tum[i]], B = ISK[tum[i + 1]];
      // yanaşma yeri: iskele noktasından kıyı boyunca kay kadar öte, kıyıdan en az 6 birim açıkta (kıyı eğriyse dışarı itilir)
      const kaydir = (K) => { const ad = K === A ? tum[i] : tum[i + 1], kay = yanasmaKay(ad, hi);
        for (const k of [kay, kay + 3 * Math.sign(kay), kay - 3 * Math.sign(kay), kay + 6 * Math.sign(kay)]) for (let u = 0; u <= 15; u++) { const x = K.x + K.tx * k + K.nx * u, z = K.z + K.tz * k + K.nz * u; if (I.suMu(x, z) && I.kiyiUzak(x, z) >= 6.2 && uzak(x, z) >= 4) return [x, z, k]; }
        return [K.x, K.z, 0]; };
      const a = kaydir(A), b = kaydir(B);
      // platformun tam ucuna yanaşan vapur iskeleye çapraz girer ve çapraz çıkar: burnu platformun yanından geçer
      const acik = (K, p, q) => { if (Math.abs(p[2]) > 2) return [p[0] + K.nx * 10, p[1] + K.nz * 10]; const yon = Math.sign((q[0] - p[0]) * K.tx + (q[1] - p[1]) * K.tz) || 1, c = [p[0] + K.nx * 9 + K.tx * yon * 8, p[1] + K.nz * 9 + K.tz * yon * 8]; return I.suMu(c[0], c[1]) && I.kiyiUzak(c[0], c[1]) >= 5 ? c : [p[0] + K.nx * 10, p[1] + K.nz * 10]; };
      // iskeleden açığa çık, kanalda git, açıktan iskeleye gir. Yanaşma yerleri iskele platformunun iki yanında (22 Ara 2026: eskiden
      // bir vapur tam platformun ucuna dik giriyor, burnu platforma gömülüyordu; çapraz yanaşma denendi, dar iskelelerde vapurlar kilitlendi)
      const a2 = acik(A, a, b), b2 = acik(B, b, a);
      const orta = yol(a2, b2, 5);
      // sağdan seyir: yol boyunca 2,6 birim sağa (gidiş ve dönüş yan yana geçer; 22 Ara 2026: karşılıklı vapurlar aynı çizgide buluşuyordu)
      const sag = orta.map((q, k) => { if (k === 0 || k === orta.length - 1) return q; const p0 = orta[k - 1], p1 = orta[k + 1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, x = q[0] - (p1[1] - p0[1]) / L * 2.6, z = q[1] + (p1[0] - p0[0]) / L * 2.6; return I.suMu(x, z) && uzak(x, z) >= 3 ? [x, z] : q; });
      const y = [a, ...sag, b];
      for (let j = i === 0 ? 0 : 1; j < y.length; j++) {
        const son = j === y.length - 1;
        P.push({ x: y[j][0], z: y[j][1], durak: son || (i === 0 && j === 0), iskele: son ? B : (i === 0 && j === 0 ? A : null) });
      }
    }
    P.pop();   // son nokta ilk iskeleyle aynı: döngü
    return P;
  }
  function yolUzunluk(P) { let L = 0; const S = [0]; for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; L += Math.hypot(b.x - a.x, b.z - a.z); S.push(L); } return { L, S }; }

  // TCG Anadolu'nun güverte arayüzü (iha.js): yerel eksen, güverte yüksekliği ve rampa, ada
  function anadoluKur(t) {
    const T = TIPLER.anadolu;
    D.anadolu = {
      t, L: T.L, B: T.B, H: T.H, serit: T.serit,
      yerel(x, z) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw), dx = x - t.x, dz = z - t.z; return { lx: dx * c - dz * s, lz: dx * s + dz * c }; },
      dunya(lx, lz) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); return { x: t.x + lx * c + lz * s, z: t.z - lx * s + lz * c }; },
      baslik() { return t.yaw - PI / 2; },   // iha.js baş açısı (ileri = (−sin ψ, −cos ψ))
      yuzey(lx, lz) {   // güverte üstünde mi; yükseklik ve rampa eğimi
        if (Math.abs(lz) > T.B * 0.5 || lx < -T.L * 0.495 || lx > T.L * 0.49) return null;
        const A = T.ada; if (lx > A.x0 && lx < A.x1 && lz > A.z0 && lz < A.z1) return { h: A.ust, ada: true };
        const R = T.rampa; if (lx > R.bas && lz > R.z0 && lz < R.z1) { const e = Math.min(R.uz, lx - R.bas); return { h: T.H + Math.tan(R.aci) * e, egim: R.aci }; }
        return { h: T.H, egim: 0 };
      },
    };
  }
  D.kur = function (I_, sahne) {
    I = I_;
    ortaHat();
    iskeleKur(sahne);
    if (UZ) seritKur();   // şeritler iskelelerin önünden de uzak durur (iskeleler kurulduktan sonra)
    if (I.DONEM) return donemKur(sahne);
    tipKur(sahne, 'vapur', 12); tipKur(sahne, 'tanker', 4); tipKur(sahne, 'konteyner', 4);
    tipKur(sahne, 'balikci', 18); tipKur(sahne, 'yelkenli', 12); tipKur(sahne, 'surat', 6);
    tipKur(sahne, 'anadolu', 1);
    // vapurlar: her hatta 1–2 vapur, yol boyunca aralıklı
    HATLAR.forEach((h, hi) => {
      const P = hatYolu(h, hi), U = yolUzunluk(P), n = h.length > 3 ? 2 : (hi < 2 ? 2 : 1);
      for (let k = 0; k < n && TIPLER.vapur.say < 12; k++) tekneEkle('vapur', { yol: P, U, s: U.L * k / n, v: 3.2, bekle: 0 });
    });
    // büyük gemiler: orta hattın iki yanında, kuzeye ve güneye
    const O = ORTA.map((o) => ({ x: o[0], z: o[1] })), UO = yolUzunluk(O.concat(O.slice(1, -1).reverse()));
    void UO;
    const gemi = (tip, yon, s0) => tekneEkle(tip, { orta: true, yon, s: s0, v: 2.6 + Math.random() * 0.6 });
    gemi('tanker', 1, 0.05); gemi('konteyner', 1, 0.45); gemi('tanker', -1, 0.3); gemi('konteyner', -1, 0.75);
    gemi('tanker', 1, 0.8); gemi('konteyner', -1, 0.1); gemi('konteyner', 1, 0.25); gemi('tanker', -1, 0.6);
    // TCG Anadolu: Boğaz'ın tam ortasından (iki şeridin arasından) ağır ağır kuzeye seyreder, uçlarda geri döner
    D.anadoluT = tekneEkle('anadolu', { orta: true, yon: 1, s: 0.08, v: 1.4, donus: true, merkez: true });
    anadoluKur(D.anadoluT);
    // küçük tekneler: kıyıya yakın, yavaşça dolaşır
    // küçük tekneler: büyük gemi şeridiyle kıyı arasındaki şeritte, kanal boyunca uzanan elipslerde dolaşır (22 Ara 2026 benzetmesi:
    // eskiden şeridin üstünde dönen balıkçı ve sürat teknelerinin içinden tanker, konteyner ve TCG Anadolu geçiyordu)
    const HAT_HUCRE = new Set();   // vapur hatlarının 8 birim çevresi (5 birimlik hücreler)
    for (const t of TEKNE) if (t.yol) for (let i = 0; i < t.yol.length; i++) { const a = t.yol[i], b = t.yol[(i + 1) % t.yol.length], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0; s <= L; s += 3) { const x = a.x + (b.x - a.x) * s / (L || 1), z = a.z + (b.z - a.z) * s / (L || 1); for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) HAT_HUCRE.add((Math.round(x / 5) + di) * 100003 + Math.round(z / 5) + dj); } }
    const kucuk = (tip, n, v) => {
      for (let i = 0; i < n; i++) {
        let yer = null;
        for (let d = 0; d < 60 && !yer; d++) {
          const k = 2 + Math.floor(Math.random() * (ORTA.length - 4)), o = ORTA[k], taraf = Math.random() < 0.5 ? -1 : 1;
          const a = ORTA[k - 1], b = ORTA[k + 1]; let ux = b[0] - a[0], uz = b[1] - a[1]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
          const ys = YAN ? YAN[taraf][k] : o[2] * 0.2, ic = ys + SERIT_B / 2 + 5, dis = o[2] / 2 - 5;
          if (dis - ic < 5) continue;
          const r2 = Math.min(8, (dis - ic) / 2), orta = ic + r2, mx = o[0] - uz * orta * taraf, mz = o[1] + ux * orta * taraf, r = Math.max(r2, 8 + Math.random() * 18);
          if (!I.suMu(mx, mz) || uzak(mx, mz) < r2 + 3) continue;
          let hatta = false; for (let q = 0; q < 16 && !hatta; q++) { const a = q / 16 * PI * 2, x = mx + ux * Math.cos(a) * r - uz * Math.sin(a) * r2, z = mz + uz * Math.cos(a) * r + ux * Math.sin(a) * r2; if (HAT_HUCRE.has(Math.round(x / 5) * 100003 + Math.round(z / 5))) hatta = true; }
          if (hatta) continue;   // vapur hattının üstünde dönmesin (vapur balıkçının içinden geçiyordu)
          if (TEKNE.some((o) => o.gezgin && Math.hypot(o.mx - mx, o.mz - mz) < o.r + r + 4)) continue;   // başka küçük teknenin elipsine girmesin
          yer = { mx, mz, ux, uz, r, r2 };
        }
        if (!yer) { const o = ORTA[2 + Math.floor(Math.random() * (ORTA.length - 4))], yan = (Math.random() < 0.5 ? -1 : 1) * o[2] * 0.38; yer = { mx: o[0] + yan, mz: o[1], r: 6, r2: 3, ux: 1, uz: 0 }; }
        tekneEkle(tip, Object.assign({ gezgin: true, a: Math.random() * 6, v, x: yer.mx, z: yer.mz }, yer));
      }
    };
    kucuk('balikci', 18, 0.9); kucuk('yelkenli', 12, 1.3); kucuk('surat', 6, 5);
    sonKur(sahne);
  };
  // zaman yolculuğu: vapur hatlarında kayıklar, Boğaz'ın ortasında kadırga ve kalyonlar; motorlu tekne yok
  function donemKur(sahne) {
    tipKur(sahne, 'kayik', 44); tipKur(sahne, 'kadirga', 3); tipKur(sahne, 'kalyon', 4);
    HATLAR.forEach((h, hi) => { const P = hatYolu(h, hi), U = yolUzunluk(P); for (let k = 0; k < 2; k++) tekneEkle('kayik', { yol: P, U, s: U.L * (k + 0.3 * hi) / 2 % U.L, v: 1.4, bekle: 0 }); });
    const gemi = (tip, yon, s0, v) => tekneEkle(tip, { orta: true, yon, s: s0, v });
    gemi('kadirga', 1, 0.15, 2.2); gemi('kadirga', -1, 0.55, 2.0); gemi('kadirga', 1, 0.85, 2.4);
    gemi('kalyon', -1, 0.05, 1.5); gemi('kalyon', 1, 0.4, 1.4); gemi('kalyon', -1, 0.7, 1.6); gemi('kalyon', 1, 0.95, 1.3);
    for (let i = 0; TIPLER.kayik.say < 44; i++) {
      const o = ORTA[2 + Math.floor(Math.random() * (ORTA.length - 4))], yan = (Math.random() < 0.5 ? -1 : 1) * o[2] * (0.2 + Math.random() * 0.22);
      tekneEkle('kayik', { gezgin: true, mx: o[0] + yan, mz: o[1], r: 6 + Math.random() * 20, a: Math.random() * 6, v: 0.8 + Math.random() * 0.5, x: o[0] + yan, z: o[1] });
    }
    sonKur(sahne);
  }
  function sonKur(sahne) {
    // dümen suyu: teknelerin arkasında beyaz köpük
    const izG = new THREE.PlaneGeometry(1, 1); izG.rotateX(-PI / 2); izG.translate(-0.5, 0, 0);
    // köpük dokusu: teknenin dibinde yoğun, geride solan V biçimi (u=1 tekne tarafı)
    const izC = document.createElement('canvas'); izC.width = 128; izC.height = 64;
    const izX = izC.getContext('2d'), izV = izX.createImageData(128, 64);
    for (let yy = 0; yy < 64; yy++) for (let xx = 0; xx < 128; xx++) {
      const u = xx / 127, v = Math.abs(yy / 63 - 0.5) * 2, kol = 0.35 + 0.65 * u;   // V kolları
      const kenar = Math.exp(-Math.pow((v - kol * 0.85) / 0.12, 2)), orta = Math.exp(-Math.pow(v / (0.25 + 0.3 * u), 2)) * u;
      const a = Math.min(1, (kenar * 0.9 + orta * 0.8) * Math.pow(u, 1.3)) * (0.75 + 0.25 * Math.random());
      const k = (yy * 128 + xx) * 4; izV.data[k] = izV.data[k + 1] = izV.data[k + 2] = 255; izV.data[k + 3] = a * 255;
    }
    izX.putImageData(izV, 0, 0);
    const izM = new THREE.MeshBasicMaterial({ color: '#ffffff', map: new THREE.CanvasTexture(izC), transparent: true, opacity: 0.8, depthWrite: false });
    D.iz = new THREE.InstancedMesh(izG, izM, TEKNE.length); D.iz.frustumCulled = false; D.iz.renderOrder = 2; sahne.add(D.iz);
    // gece: vapur pencereleri ve gemi seyir fenerleri
    const isikM = new THREE.MeshStandardMaterial({ color: '#ffe9b0', emissive: '#ffd27a', emissiveIntensity: 0 });
    if (I.ctx.GECE) I.ctx.GECE.malz.push([isikM, 2.2]);
    D.fener = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 4), isikM, TEKNE.length * 2); D.fener.frustumCulled = false; sahne.add(D.fener);
    martiKur(sahne);
    for (const t of TEKNE) konumla(t, 0.01);
    guncelleMatris();
  }

  /* ---------- hareket ---------- */
  const _o = new THREE.Object3D();
  function yoldaNokta(P, U, s) {
    s = ((s % U.L) + U.L) % U.L;
    let i = 0; while (i < P.length - 1 && U.S[i + 1] < s) i++;
    const a = P[i], b = P[(i + 1) % P.length], L = U.S[i + 1] - U.S[i] || 1, t = (s - U.S[i]) / L;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(-(b.z - a.z), b.x - a.x), i, kalan: U.S[i + 1] - s, sonraki: b };
  }
  function ortaNokta(t) {   // t: 0 güney ucu → 1 kuzey ucu; yon: +1 kuzeye
    const n = ORTA.length - 1, f = Math.min(n - 0.001, Math.max(0, t * n)), i = Math.floor(f), u = f - i;
    const a = ORTA[i], b = ORTA[i + 1];
    const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return { x, z, dx: dx / L, dz: dz / L, w: a[2] + (b[2] - a[2]) * u };
  }
  let ORTA_L = 0;
  function konumla(t, dt) {
    if (t.yol) {
      if (t.bekle > 0) {
        t.bekle -= dt; t.hiz = 0;
        if (t.iskele) { const K = t.iskele; let h = Math.atan2(-K.tz, K.tx); if (Math.cos(h - t.yaw) < 0) h += PI; let fark = h - t.yaw; fark = Math.atan2(Math.sin(fark), Math.cos(fark)); t.yaw += fark * Math.min(1, dt * 0.5); }
        return;
      }
      const n = yoldaNokta(t.yol, t.U, t.s);
      // iskeleye yaklaşırken yavaşla, yanaşınca bekle
      const yav = n.sonraki.durak ? Math.min(1, Math.max(0.18, n.kalan / 12)) : 1;
      const ilk = t.U.S[n.i] !== undefined ? t.s - t.U.S[n.i] : 9;
      const kalk = n.i > 0 && t.yol[n.i].durak ? Math.min(1, Math.max(0.25, ilk / 8)) : 1;   // iskeleden yavaş ayrıl
      // iskele doluysa (başka vapur yanaşmış ya da yeni ayrılıyor) açıkta bekle: iki vapur aynı yere yanaşıp iç içe girmesin
      let bos = 1;
      { const Y = t.yol, j1 = (n.i + 1) % Y.length, j2 = (n.i + 2) % Y.length;
        const D2 = Y[j1].durak ? { p: Y[j1], d: n.kalan } : Y[j2].durak ? { p: Y[j2], d: n.kalan + Math.hypot(Y[j2].x - Y[j1].x, Y[j2].z - Y[j1].z) } : null;
        t.durakHedef = D2 ? D2.p : null;
        // yalnız o yerde yanaşmış ya da oraya yanaşmaya giden vapur yeri doldurur (22 Ara 2026: ayrılan vapuru da sayınca, ayrılan
        // vapur bekleyene yol veriyor, bekleyen de onun gitmesini bekliyordu: Beşiktaş'ta kilitlenme)
        if (D2 && D2.d > 13 && D2.d < 30) for (const o of TEKNE) if (o !== t && Math.hypot(o.x - D2.p.x, o.z - D2.p.z) < 10 && (o.bekle > 0 || o.durakHedef === D2.p)) { bos = 0; break; } }
      t.hiz = t.v * yav * kalk * bos * (t.yolver == null ? 1 : t.yolver);
      t.s += t.hiz * dt;
      const m = yoldaNokta(t.yol, t.U, t.s);
      if (n.sonraki.durak && m.i !== n.i) { t.bekle = 9 + Math.random() * 5; t.iskele = n.sonraki.iskele; } else if (!t.bekle) t.iskele = null;
      t.x = m.x; t.z = m.z;
      // burun yolun biraz ilerisine bakar (dönüşler yumuşak, gövde kıyıya savrulmaz)
      const q = yoldaNokta(t.yol, t.U, t.s + 3);
      const hedef = Math.hypot(q.x - m.x, q.z - m.z) > 0.2 ? Math.atan2(-(q.z - m.z), q.x - m.x) : m.yaw;
      let fark = hedef - t.yaw; fark = Math.atan2(Math.sin(fark), Math.cos(fark)); t.yaw += fark * Math.min(1, dt * 1.6);
    } else if (t.orta) {
      if (!ORTA_L) for (let i = 1; i < ORTA.length; i++) ORTA_L += Math.hypot(ORTA[i][0] - ORTA[i - 1][0], ORTA[i][1] - ORTA[i - 1][1]);
      const vy = t.v * (t.yolver == null ? 1 : t.yolver);
      t.s += t.yon * vy * dt / ORTA_L;
      let vy2 = vy;
      if (t.donus) { if (t.s > 0.94 && t.yon > 0) t.yon = -1; else if (t.s < 0.05 && t.yon < 0) t.yon = 1; }   // TCG Anadolu: uçlarda kanalın ortasında geri döner (üstüne inen İHA'lar gemiyi kaybetmesin)
      else if (t.s > 1 || t.s < 0) {   // uçlarda sisin içinde öbür uca döner; öbür uçta şeridin başı doluysa sırasını bekler
        const s2 = t.s > 1 ? t.s - 1 : t.s + 1, Tt = TIPLER[t.tip];
        const dolu = TEKNE.some((o) => o !== t && o.orta && o.yon === t.yon && Math.abs(o.s - s2) * ORTA_L < (TIPLER[o.tip].L + Tt.L) / 2 + 30);
        if (dolu) { t.s = t.s > 1 ? 1 : 0; vy2 = 0; } else t.s = s2;
      }
      const o = ortaNokta(t.s), yan = t.merkez ? 0 : yanAl(t.s, t.yon, t.tip);   // sağdan seyir: kuzeye gidenler doğu yakasına yakın; şerit engelden uzak (seritKur)
      t.x = o.x - o.dz * yan; t.z = o.z + o.dx * yan;
      const s2 = Math.min(1, Math.max(0, t.s + t.yon * 14 / (ORTA_L || 1))), yan2 = t.merkez ? 0 : yanAl(s2, t.yon, t.tip);
      const o2 = ortaNokta(s2), hx = o2.x - o2.dz * yan2 - t.x, hz = o2.z + o2.dx * yan2 - t.z;
      const hedef = Math.hypot(hx, hz) > 0.5 ? Math.atan2(-hz, hx) : Math.atan2(-o.dz * t.yon, o.dx * t.yon); let fark = hedef - t.yaw; fark = Math.atan2(Math.sin(fark), Math.cos(fark)); t.yaw += fark * Math.min(1, dt * 1.2);
      t.hiz = vy2;
    } else if (t.gezgin) {
      const a0 = t.a;
      t.a += (t.ters || 1) * t.v * (t.yolver == null ? 1 : t.yolver) * dt / t.r;
      // elips kanal boyunca uzanır (ux, uz), kanala dik yarıçap r2: gemi şeridine girmez
      const nx = t.ux != null ? t.mx + t.ux * Math.cos(t.a) * t.r - t.uz * Math.sin(t.a) * t.r2 : t.mx + Math.cos(t.a) * t.r, nz = t.ux != null ? t.mz + t.uz * Math.cos(t.a) * t.r + t.ux * Math.sin(t.a) * t.r2 : t.mz + Math.sin(t.a) * t.r * 0.6;
      if (I.suMu(nx, nz) && I.kiyiUzak(nx, nz) > 4 && uzak(nx, nz) > 3) { if (Math.hypot(nx - t.x, nz - t.z) > 1e-4) t.yaw = Math.atan2(-(nz - t.z), nx - t.x); t.x = nx; t.z = nz; } else { t.a = a0; t.ters = -(t.ters || 1); }
      t.hiz = t.v;
    }
  }
  function guncelleMatris(zaman = 0) {
    for (const ad in TIPLER) TIPLER[ad].im.count = TIPLER[ad].say;
    let f = 0;
    TEKNE.forEach((t, i) => {
      const T = TIPLER[t.tip], sal = Math.sin(zaman * 1.3 + t.sallan) * (T.L < 6 ? 0.05 : 0.015);
      t.py = 0.05 + Math.sin(zaman * 1.7 + t.sallan) * 0.04; t.sal = sal;   // içine girilen tekne (istanbul-tasit.js) aynı salınımla çizilir
      const sc = t.acik ? 0 : 1;
      _o.position.set(t.x, t.py, t.z); _o.rotation.set(sal, t.yaw, 0, 'YXZ'); _o.scale.set(sc, sc, sc); _o.updateMatrix();
      T.im.setMatrixAt(t.idx, _o.matrix);
      // dümen suyu: hızla uzar
      const L = (t.hiz || 0) * (T.L > 20 ? 5 : 4) + 0.01;
      _o.position.set(t.x - Math.cos(t.yaw) * T.L * 0.45, 0.06, t.z + Math.sin(t.yaw) * T.L * 0.45); _o.rotation.set(0, t.yaw, 0); _o.scale.set(L, 1, T.B * 2.6); _o.updateMatrix(); D.iz.setMatrixAt(i, _o.matrix);
      // fenerler: direk tepesi ve kıç
      _o.scale.set(1, 1, 1); _o.rotation.set(0, 0, 0);
      const yuk = (t.tip === 'vapur' ? 4.3 : t.tip === 'tanker' || t.tip === 'konteyner' ? 8 : t.tip === 'yelkenli' ? 5.5 : t.tip === 'kalyon' ? 3 : t.tip === 'kadirga' ? 2 : t.tip === 'kayik' ? 0.6 : 1.6) * (T.olcek || 1);   // dönem: kıç feneri, kandil
      _o.position.set(t.x + Math.cos(t.yaw) * T.L * 0.3, yuk, t.z - Math.sin(t.yaw) * T.L * 0.3); _o.updateMatrix(); D.fener.setMatrixAt(f++, _o.matrix);
      _o.position.set(t.x - Math.cos(t.yaw) * T.L * 0.48, 1.2 * (T.olcek || 1), t.z + Math.sin(t.yaw) * T.L * 0.48); _o.updateMatrix(); D.fener.setMatrixAt(f++, _o.matrix);
    });
    for (const ad in TIPLER) TIPLER[ad].im.instanceMatrix.needsUpdate = true;
    D.iz.instanceMatrix.needsUpdate = true; D.fener.instanceMatrix.needsUpdate = true;
  }

  /* ---------- martılar ---------- */
  let MARTI = null; const KUS = [];
  function martiKur(sahne) {
    // V biçimli kanat: iki üçgen, kanat çırpması y ölçeğiyle
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.25, 0.08, 0.9, 0.2, 0, 0.1, 0, 0, 0, 0.2, 0, -0.1, -0.25, 0.08, -0.9, -0.3, 0, 0, 0.45, 0.02, 0, 0.1, 0.03, 0.1, -0.3, 0, 0, 0.1, 0.03, -0.1, 0.45, 0.02, 0], 3));
    g.computeVertexNormals();
    MARTI = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#f4f4f2', side: THREE.DoubleSide, roughness: 0.8 }), 90);
    MARTI.frustumCulled = false; sahne.add(MARTI);
    const vapurlar = TEKNE.filter((t) => t.tip === 'vapur');
    for (let i = 0; i < 90; i++) {
      const izle = i < 48 ? vapurlar[i % vapurlar.length] : null;
      const o = ORTA[Math.floor(Math.random() * ORTA.length)];
      KUS.push({ izle, mx: o[0], mz: o[1], r: 3 + Math.random() * 7, y: 4 + Math.random() * 6, a: Math.random() * 6, w: (0.5 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1), faz: Math.random() * 6 });
    }
  }
  function martiAdim(dt, zaman) {
    KUS.forEach((k, i) => {
      k.a += k.w * dt;
      const mx = k.izle ? k.izle.x - Math.cos(k.izle.yaw) * 6 : k.mx, mz = k.izle ? k.izle.z + Math.sin(k.izle.yaw) * 6 : k.mz;
      const x = mx + Math.cos(k.a) * k.r, z = mz + Math.sin(k.a) * k.r, y = k.y + Math.sin(zaman * 0.7 + k.faz) * 0.8;
      k.x = x; k.yy = y; k.z = z;   // istanbul-ses.js: martı sesleri kuşun yerinden gelir
      _o.position.set(x, y, z); _o.rotation.set(0, -k.a + (k.w > 0 ? -PI / 2 : PI / 2), Math.sin(zaman * 0.9 + k.faz) * 0.25);
      const c = Math.sin(zaman * 9 + k.faz); _o.scale.set(1, 0.4 + c * 1.6, 1); _o.updateMatrix(); MARTI.setMatrixAt(i, _o.matrix);
    });
    MARTI.instanceMatrix.needsUpdate = true;
  }

  /* ---------- her kare ---------- */
  let zaman = 0;
  const GEMI_KUTU = [];
  /* Yol verme (kullanıcı, 17 Ara 2026: "boğazdan geçen gemiler birbirinin içinden geçiyor"). Her tekne burnunun önündeki
     şeritte başka bir tekne görürse yavaşlar, iyice yaklaşınca durur; öndeki uzaklaşınca yeniden hızlanır. Aynı şeritteki
     hızlı gemi yavaşın arkasında kalır, vapur önünden geçen tankeri bekler. İki tekne birbirini önünde görürse (karşı
     karşıya) önceliği düşük olan bekler: tanker ve konteyner gemisi > vapur > sürat teknesi > balıkçı ve yelkenli. */
  const ONCELIK = { anadolu: 4, tanker: 3, konteyner: 3, vapur: 2, surat: 1, balikci: 0, yelkenli: 0 };
  function onunde(a, b, Ta, Tb) {   // b, a'nın burnunun önündeki şeritte mi? uzaklık (yoksa -1)
    const hx = Math.cos(a.yaw), hz = -Math.sin(a.yaw), dx = b.x - a.x, dz = b.z - a.z;
    const ileri = dx * hx + dz * hz, yan = Math.abs(dx * -hz + dz * hx);
    // b'nin a'nın eksenine izdüşümü: paralel giden gemi için eni, dik kesen için boyu (yan şeritteki gemiye boşuna yol verilmez)
    const c = Math.abs(Math.cos(b.yaw - a.yaw)), s = Math.abs(Math.sin(b.yaw - a.yaw)), bBoy = c * Tb.L / 2 + s * Tb.B / 2, bEn = s * Tb.L / 2 + c * Tb.B / 2;
    if (ileri <= Ta.L * 0.2 || yan > Ta.B * 0.6 + bEn + 1.5) return -1;
    return ileri - Ta.L * 0.5 - bBoy;   // burundan karşı teknenin en yakın ucuna kalan aralık (eksi: bindirmiş)
  }
  function yanOran(a, b, Ta, Tb) {   // b, a'nın rotasının ne kadar kenarında (0: tam önünde, 1: şeridin kıyısında)
    const hx = Math.cos(a.yaw), hz = -Math.sin(a.yaw), dx = b.x - a.x, dz = b.z - a.z, yan = Math.abs(dx * -hz + dz * hx);
    const c = Math.abs(Math.cos(b.yaw - a.yaw)), s = Math.abs(Math.sin(b.yaw - a.yaw));
    return yan / (Ta.B * 0.6 + s * Tb.L / 2 + c * Tb.B / 2 + 1.5);
  }
  /* Şerit geçişi (22 Ara 2026, benzetme: Boğaz hattı vapuru şileplerin şeridine tam gemi gelirken giriyor, sonra biri durup
     öbürü içinden geçiyordu). Vapur, şeridi geçerken o şeritteki büyük gemi oraya varacaksa şeridin kenarında bekler; şeride bir
     kez girmişse durmaz, geçip gider ve o şeridin gemisi ona yol verir. */
  function koridorda(p, q) {   // yol teknesi p, büyük gemi q'nun önündeki şeritte mi
    if (!p.yol || !q.orta) return false;
    const Tp = TIPLER[p.tip], Tq = TIPLER[q.tip], hx = Math.cos(q.yaw), hz = -Math.sin(q.yaw), dx = p.x - q.x, dz = p.z - q.z;
    const ileri = dx * hx + dz * hz, yan = Math.abs(dx * -hz + dz * hx), s = Math.abs(Math.sin(p.yaw - q.yaw)), c = Math.abs(Math.cos(p.yaw - q.yaw));
    return ileri > Tq.L / 2 - 1 && ileri < Tq.L / 2 + 45 && yan < Tq.B / 2 + s * Tp.L / 2 + c * Tp.B / 2 + 1;   // geminin burnunun önünde
  }
  function gecisBekle(a) {   // a (vapur) önündeki 27 birimde bir büyük geminin şeridine giriyor ve gemi o an oraya varıyor mu
    const Ta = TIPLER[a.tip];
    for (const b of TEKNE) {
      if (!b.orta || Math.abs(b.x - a.x) > 120 || Math.abs(b.z - a.z) > 120 || koridorda(a, b)) continue;
      const Tb = TIPLER[b.tip], hx = Math.cos(b.yaw), hz = -Math.sin(b.yaw), bv = b.hiz || 0, pay = Tb.B / 2 + Ta.L / 2 + 3.5;   // şeridin kenarından biraz açıkta bekler
      for (let d = 3; d <= 27; d += 3) {
        const q = yoldaNokta(a.yol, a.U, a.s + d), dx = q.x - b.x, dz = q.z - b.z, yan = Math.abs(dx * -hz + dz * hx);
        if (yan >= pay) continue;
        const ileri = dx * hx + dz * hz - bv * d / Math.max(0.5, a.v);   // vapur oraya vardığında gemiye göre ileri uzaklık
        if (ileri > -Tb.L / 2 - Ta.L / 2 - 3 && ileri < Tb.L / 2 + Ta.L / 2 + 3 + bv * 8) return true;
        break;
      }
    }
    return false;
  }
  function yolVer(dt) {
    const n = TEKNE.length;
    for (const t of TEKNE) { t.yolver = 1; t.engel = null; if (t.dondu) t.dondu = Math.max(0, t.dondu - dt); }
    for (const t of TEKNE) {
      t.sabir = (t.hiz || 0) < 0.05 && !(t.bekle > 0) ? (t.sabir || 0) + dt : 0;   // ne kadardır yerinde sayıyor
      t.gecis = !!(t.yol && !(t.bekle > 0) && t.sabir < 25 && gecisBekle(t)); if (t.gecis) t.yolver = 0;
    }
    for (let i = 0; i < n; i++) {
      const a = TEKNE[i], Ta = TIPLER[a.tip]; if (a.bekle > 0) continue;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const b = TEKNE[j], Tb = TIPLER[b.tip];
        if (Math.abs(a.x - b.x) > Ta.L + Tb.L + 30 || Math.abs(a.z - b.z) > Ta.L + Tb.L + 30) continue;
        if (b.gecis && a.orta) continue;   // şeridin kenarında geçişi bekleyen vapur gemiye engel değil (karşılıklı bekleşme olmasın)
        const ara = onunde(a, b, Ta, Tb); if (ara === -1) continue;
        if (koridorda(a, b)) continue;
        // 25 saniyedir bekleyen tekne yalnız aynı yöne giden öndekine yol verir: karşılıklı bekleşmeler kendiliğinden çözülür
        if (a.sabir > 25 && Math.cos(b.yaw - a.yaw) < 0.7) continue;   // a (vapur) b'nin şeridine girmiş: durmadan geçip gitsin, b ona yol versin
        const geri = onunde(b, a, Tb, Ta);
        if (geri !== -1 && !(b.bekle > 0) && !koridorda(b, a)) {
          if (Math.cos(b.yaw - a.yaw) < -0.7) {   // karşı karşıya: önceliği düşük (eşitse sırası sonra gelen) bekler
            const pa = ONCELIK[a.tip] || 0, pb = ONCELIK[b.tip] || 0;
            if (pa > pb || (pa === pb && i < j)) continue;
            if (a.gezgin && !a.dondu) { a.ters = -(a.ters || 1); a.dondu = 6; }   // küçük tekne burnunu çevirip uzaklaşır
          } else if (yanOran(a, b, Ta, Tb) > yanOran(b, a, Tb, Ta)) continue;   // rotalar kesişiyor: öbürü önünü tam kapatmıyorsa, önünü kapatan geçsin (22 Ara 2026: konteyner gemisi önüne girmiş vapuru eziyordu)
        }
        const pay = 4 + Ta.L * 0.4, yv = Math.max(0, Math.min(1, (ara - 2) / pay));   // yavaşlamaya başlama payı
        if (yv < a.yolver) { a.yolver = yv; a.engel = b; }
      }
    }
  }
  D.adim = function (dt, p, KUTULAR) {
    zaman += dt;
    const once = new Map();
    yolVer(dt);
    for (const t of TEKNE) { once.set(t, [t.x, t.z, t.yaw]); konumla(t, dt); }
    guncelleMatris(zaman);
    martiAdim(dt, zaman);
    // çarpışma: dronun yakınındaki teknelere kutu (güverteye inilebilir)
    for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].gemi) KUTULAR.splice(i, 1);
    GEMI_KUTU.length = 0;
    for (const t of TEKNE) {
      const T = TIPLER[t.tip];
      if (t.acik || Math.abs(t.x - p.x) > T.L + 10 || Math.abs(t.z - p.z) > T.L + 10) continue;
      const bas = KUTULAR.length;
      I.donukKutu(KUTULAR, t.x, t.z, T.L * 0.92, T.B * 0.85, t.yaw, -1, T.H + 0.05, t.tip === 'vapur' ? 'vapur' : t.tip === 'anadolu' ? 'TCG Anadolu' : 'gemi');
      if (T.ada) {   // TCG Anadolu: ada ve rampa basamakları
        const c = Math.cos(t.yaw), sn = Math.sin(t.yaw), dk = (lx, lz, w, d, y0, ust) => I.donukKutu(KUTULAR, t.x + lx * c + lz * sn, t.z - lx * sn + lz * c, w, d, t.yaw, y0, ust, 'TCG Anadolu');
        const A = T.ada; dk((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2, A.x1 - A.x0, A.z1 - A.z0, T.H, A.ust);
        const R = T.rampa; for (let k = 0; k < 3; k++) { const x = R.bas + R.uz * (k + 0.5) / 3; dk(x, (R.z0 + R.z1) / 2, R.uz / 3, R.z1 - R.z0, T.H, T.H + Math.tan(R.aci) * (x - R.bas) + 0.04); }
      }
      for (let j = bas; j < KUTULAR.length; j++) { KUTULAR[j].gemi = true; KUTULAR[j].tekne = t; }
    }
    // güvertedeki dron tekneyle birlikte gider
    if (typeof uc !== 'undefined' && uc && uc.yerde && !uc.dustu) {
      for (const t of TEKNE) {
        if (t.acik) continue;   // içine girilen tekneyi istanbul-tasit.js taşır
        const T = TIPLER[t.tip], o = once.get(t);
        const c = Math.cos(o[2]), s = Math.sin(o[2]), dx = p.x - o[0], dz = p.z - o[1];
        const lx = dx * c - dz * s, lz = dx * s + dz * c;   // teknenin yerel ekseni
        if (Math.abs(lx) < T.L * 0.46 && Math.abs(lz) < T.B * 0.45 && p.y < T.H + 1.2) {
          const dy = t.yaw - o[2], c2 = Math.cos(t.yaw), s2 = Math.sin(t.yaw);
          p.x = t.x + lx * c2 + lz * s2; p.z = t.z - lx * s2 + lz * c2; uc.yaw += dy;
          if (uc._son) uc._son.copy(p);   // tekneyle taşınmak ışınlanma sayılmasın
          D.uzerinde = t; break;
        }
      }
    } else D.uzerinde = null;
  };
  D.ISK = ISK;
  D.yol = (A, B, r) => yol(A, B, r);   // denetim tekneleri: karaya ve sudaki yapılara değmeyen yol
  D.uzak = (x, z) => uzak(x, z);
  D._orta = () => ORTA;
  Object.assign(D, { MODEL, OLC, TIPLER, Govde, gemiKesit });
  // vapurun gittiği iskele (iskelede bekliyorsa o iskele): iskele adı (eminonu, kadikoy…)
  D.sonrakiIskele = function (t) {
    if (!t.yol) return null;
    const ad = (K) => { for (const k in ISK) if (ISK[k] === K) return k; return null; };
    if (t.bekle > 0 && t.iskele) return ad(t.iskele);
    const s = ((t.s % t.U.L) + t.U.L) % t.U.L; let i = 0; while (i < t.yol.length - 1 && t.U.S[i + 1] < s) i++;
    for (let k = 1; k <= t.yol.length; k++) { const q = t.yol[(i + k) % t.yol.length]; if (q.durak && q.iskele) return ad(q.iskele); }
    return null;
  };
  D.model = (ad) => MODEL[ad]();   // Kanal İstanbul'un gemileri (kanal.js)
  D.teknesayisi = () => TEKNE.length; D.TEKNE = TEKNE; D.KUS = KUS; D.TIPLER = TIPLER;   // denetim: tekne boyları (çakışma sınaması)
  window.IST_DENIZ = D;
})();
