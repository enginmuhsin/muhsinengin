/* =====================================================================
   MAKET İSTANBUL — GİZLİ KEŞİFLER (Aralık 2026)
   Duyurularda tek tek ilan edilmez; çocuklar uçarak kendileri bulsun.
   • Gece Sultanahmet'in ve büyük selatin camilerinin minareleri arasında haftanın mahyası yanar (ortak/mahya.js; yalnız onaylı sözler).
   • Gece Kız Kulesi'nin feneri döner, ışık huzmesi Boğaz'ı tarar.
   • Beyoğlu sırtlarında alçaktan uçan, 1453'te karadan yürütülen gemilerin izine rastlar.
   ===================================================================== */
(function () {
  'use strict';
  const S = {};
  const PI = Math.PI;
  let I = null;
  // cami.js'in mahya harf kalıbı: maket İstanbul açılınca ana betik CAMI'yi kapatmadan önce yakala
  const CAMI0 = window.CAMI;

  function donustur(y, lx, ly, lz) {   // simge yapının yerel koordinatı (gerçek m) → maket
    const s = y.olcek, c = Math.cos(y.aci), sn = Math.sin(y.aci);
    return [y.x + (lx * c + lz * sn) * s, y.taban + ly * s, y.z + (-lx * sn + lz * c) * s];
  }

  /* ---------- 1) Haftanın mahyası: Sultanahmet ve büyük selatin camileri ----------
     Söz, Kahramankazan'daki Osmaniye Camii'nin haftalık mahyasıyla aynıdır (ortak/mahya.js; yalnız onaylı sözler).
     Dört minareli camilerde üst söz uzun, alt söz kısa minareler arasına asılır; iki minareli camilerde iki söz alt alta.
     [üst minare çifti: [x, z, boy], alt minare çifti ya da null] (yapının yerel ölçüsü, gerçek m) */
  const MAHYA_CAMI = {
    sultanahmet: [[33, 33, 64], [33, 97, 58]],
    suleymaniye: [[30, 30, 76], [30, 76, 56]],
    camlica: [[40, 40, 107.1], [40, 100, 90]],
    fatih: [[31, 31, 62], null],
    yenicami: [[21.5, 21.5, 64], null],
    sehzade: [[20.5, 20.5, 56], null],
    beyazitcami: [[33.4, -8.5, 52], null],
    yavuzselim: [[18, 18, 52], null],
    nuruosmaniye: [[17.5, 17.5, 50], null],
  };
  function mahyaKur(sahne) {
    const Y = window.IST_YAPILAR && IST_YAPILAR.YER, M = window.MAHYA && MAHYA.aktif && MAHYA.aktif();
    if (!Y || !M || !CAMI0 || !CAMI0.mahyaNoktalari) return;
    const doku = CAMI0.ampulDokusu ? CAMI0.ampulDokusu() : null;
    const harf = (m) => m ? CAMI0.mahyaNoktalari(String(m).normalize('NFC')) : null;
    const UST = harf(M.ust), ALT = harf(M.alt);
    for (const id in MAHYA_CAMI) {
      const y = Y[id]; if (!y || y.x == null) continue;
      if (id === 'sultanahmet' && I.DONEM === 1617) continue;   // 1617: Sultanahmet'in mahyasını oyuncu kurar (istanbul-mahyaci.js)
      const [ust, alt] = MAHYA_CAMI[id];
      // asılacak satırlar: [noktalar, minare çifti, satırın üst yüksekliği]
      const satir = alt ? [[UST, ust, 0], [ALT, alt, 0]] : [[UST, ust, 0], [ALT, ust, 1]];
      const enUzun = Math.max(UST ? UST.gen : 1, ALT ? ALT.gen : 1);
      const P = [], H = [];
      let dxMin = 0.9;
      for (const [T, [mx, mz, mh], sira] of satir) {
        if (!T) continue;
        const L = 2 * mx - 10, dx = Math.min(L / (alt ? T.gen : enUzun), 0.9), ustY = mh * 0.9 - sira * 9 * dx, x0 = -T.gen * dx / 2;
        dxMin = Math.min(dxMin, dx);
        for (const [c, r] of T.N) P.push(...donustur(y, x0 + c * dx, ustY - r * dx, mz));
        if (!sira) for (let i = 0; i <= 30; i++) { const t = i / 30, lx = -mx + 2 * mx * t; H.push(...donustur(y, lx, ustY + 1.2 - 2.5 * (1 - Math.pow(2 * t - 1, 2)), mz)); }
      }
      if (!P.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const boy = Math.min(1.26, 3 * dxMin) * y.olcek;   // ampuller harf aralığına göre: küçük camide küçük ampul
      const ampul = new THREE.Points(g, new THREE.PointsMaterial({ map: doku, size: boy, sizeAttenuation: true, transparent: true, depthWrite: false, color: '#fff6dc', fog: false }));
      const hale = new THREE.Points(g, new THREE.PointsMaterial({ map: doku, size: boy * 2.4, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffc46a', fog: false }));
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(H, 3));
      const halat = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#3a332c', transparent: true, opacity: 0.5 }));
      for (const o of [ampul, hale, halat]) { o.visible = false; sahne.add(o); if (I.ctx && I.ctx.GECE) I.ctx.GECE.nesne.push(o); }
    }
  }

  /* ---------- 2) Kız Kulesi feneri ---------- */
  let fener = null;
  function fenerKur(sahne) {
    const Y = window.IST_YAPILAR && IST_YAPILAR.YER; if (!Y || !Y.kizkulesi) return;
    if (I.DONEM && I.DONEM < 1857) return;   // dönen fener 19. yüzyılın (Kız Kulesi'ne fener 1857'de kondu)
    const K = window.IST_KIZKULESI; if (!K) return;
    // huzme kubbenin üstündeki gezintiden çıkar (2024 gece fotoğraflarında olduğu gibi): ince, dibinde parlak, uca ve kenarlara doğru sönen
    // buz beyazı ışık. Eski huzme düz renkli iki koniydi, yandan iki beyaz kama gibi duruyordu (28 Ara 2026).
    const y = Y.kizkulesi, [x, h, z] = donustur(y, K.KULE.x, K.SEYIR + 0.9, K.KULE.z);
    const huzme = new THREE.Group(); huzme.position.set(x, h, z);
    const BOY = 64, g = new THREE.CylinderGeometry(0.1, 2.1, BOY, 56, 1, true); g.translate(0, -BOY / 2, 0); g.rotateZ(PI / 2);   // dibi fenerde, huzme +x yönünde
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying float vU, vD; varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vU = position.x / ${BOY.toFixed(1)}; vN = normalMatrix * normal; vV = -p.xyz; vD = length(p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying float vU, vD; varying vec3 vN, vV; void main() {
        float k = abs(dot(normalize(vN), normalize(vV))), u = clamp(vU, 0.0, 1.0);
        float a = pow(k, 2.6) * pow(1.0 - u, 1.7) * (0.35 + 0.65 / (1.0 + u * 26.0)) * smoothstep(0.0, 0.012, u) * smoothstep(0.6, 5.0, vD);
        gl_FragColor = vec4(vec3(0.72, 0.88, 1.0) * a * 0.42, 1.0); }` });
    for (const a of [0, PI]) { const k = new THREE.Mesh(g, m); k.rotation.y = a; huzme.add(k); }
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(236,248,255,1)'); r.addColorStop(0.18, 'rgba(190,228,255,0.62)'); r.addColorStop(0.5, 'rgba(130,196,255,0.16)'); r.addColorStop(1, 'rgba(110,180,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
    const kor = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); kor.scale.setScalar(2.4); huzme.add(kor);
    huzme.visible = false; sahne.add(huzme);
    if (I.ctx && I.ctx.GECE) I.ctx.GECE.nesne.push(huzme);
    fener = huzme;
  }

  /* ---------- 3) 1453: gemiler karadan yürür ---------- */
  // Dolmabahçe kıyısından Beyoğlu sırtlarını aşıp Kasımpaşa'dan Haliç'e (21–22 Nisan 1453 gecesi)
  const YOL_LL = [[41.0382, 29.0004], [41.0393, 28.9958], [41.0398, 28.9905], [41.0392, 28.9858], [41.0380, 28.9805], [41.0365, 28.9752], [41.0352, 28.9712], [41.0340, 28.9672]];
  let gemi = null;
  const USTU = 4.2;   // bugünkü çatıların üstünden: geçmişin izi, yarı saydam altın ışıkla
  function gemiGeo() {
    // kadırga: uzun ince tekne, kıç ve baş yükseltisi, tek direk, latin yelken, iki yanda kürekler (köşe renkli tek geometri)
    const par = [];
    const ekle = (geo, renk, x, y, z, ry = 0, rz = 0) => { geo.rotateZ(rz); geo.rotateY(ry); geo.translate(x, y, z); const c = new THREE.Color(renk), n = geo.attributes.position.count, col = []; for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); par.push(geo.index ? geo.toNonIndexed() : geo); };
    ekle(new THREE.BoxGeometry(3.4, 0.32, 0.55), '#6b4426', 0, 0.16, 0);
    ekle(new THREE.ConeGeometry(0.28, 0.9, 4), '#6b4426', 2.1, 0.2, 0, 0, -PI / 2);
    ekle(new THREE.BoxGeometry(0.5, 0.35, 0.5), '#7a4e2c', -1.6, 0.45, 0);
    ekle(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 6), '#4b3320', 0.3, 1.3, 0);
    const yel = new THREE.BufferGeometry(); yel.setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 0.5, 0, 1.6, 2.4, 0, 0.3, 2.3, 0, -0.6, 0.5, 0, 0.3, 2.3, 0, 1.6, 2.4, 0], 3)); yel.computeVertexNormals();
    ekle(yel, '#efe6cf', 0, 0, 0.02);
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) ekle(new THREE.BoxGeometry(0.04, 0.04, 0.9), '#5a3a20', i * 0.26, 0.2, s * 0.6, 0, s * 0.25);
    let n = 0; par.forEach((g) => (n += g.attributes.position.count));
    const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const g of par) { P.set(g.attributes.position.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }
  function gemilerKur(sahne) {
    const yol = YOL_LL.map(([la, lo]) => I.P(la, lo));
    const kum = [0]; for (let i = 1; i < yol.length; i++) kum.push(kum[i - 1] + Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]));
    const N = 7;
    const m = new THREE.InstancedMesh(gemiGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.78, emissive: '#c99a3a', emissiveIntensity: 0.55, depthWrite: false }), N);
    m.frustumCulled = false; m.visible = false; m.userData.dinamik = true; sahne.add(m);
    // kızaklar: yol boyunca yağlanmış kalaslar
    const kalas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.06, 1.0), new THREE.MeshStandardMaterial({ color: '#9b7448', roughness: 0.6, emissive: '#a77a30', emissiveIntensity: 0.45, transparent: true, opacity: 0.7, depthWrite: false }), 400);
    let k = 0; const o = new THREE.Object3D();
    for (let d = 0; d < kum[kum.length - 1] && k < 400; d += 0.7, k++) {
      const q = noktada(yol, kum, d); o.position.set(q.x, I.zemin(q.x, q.z).y + USTU - 0.12, q.z); o.rotation.set(0, q.yaw, 0); o.updateMatrix(); kalas.setMatrixAt(k, o.matrix);
    }
    kalas.count = k; kalas.visible = false; sahne.add(kalas);
    const orta = yol[3];
    gemi = { m, kalas, yol, kum, N, t: 0, acik: false, x: orta[0], z: orta[1] };
    I.YER.gemiler1453 = { x: orta[0], z: orta[1], yuk: 8 };
    I.KARTLAR.push({ id: 'gemiler1453', gizli: true, ad: 'Gemiler karadan yürüdü', yil: '1453', r: 22,
      metin: 'Bizans, Haliç\'in ağzını kalın bir zincirle kapatmıştı. 21–22 Nisan 1453 gecesi Fatih Sultan Mehmed\'in donanmasından 70 kadar gemi, yağlanmış kalasların üstünde kızaklarla Dolmabahçe kıyısından Beyoğlu sırtlarını aşıp Kasımpaşa\'dan Haliç\'e indirildi. Şimdi altında uçtuğun yol, o gecenin yolu.',
      benzetme: 'Kapı kilitliyse duvarın üstünden geçmek gibi: gemiler zinciri aşamadı, tepeyi aştı.',
      soru: 'Bizans Haliç\'in ağzını neyle kapatmıştı?', siklar: ['Kalın bir zincirle', 'Bir taş köprüyle', 'Batık gemilerle'], dogru: 0 });
  }
  function noktada(yol, kum, d) {
    let i = 0; while (i < kum.length - 2 && kum[i + 1] < d) i++;
    const u = Math.max(0, Math.min(1, (d - kum[i]) / ((kum[i + 1] - kum[i]) || 1))), A = yol[i], B = yol[i + 1];
    return { x: A[0] + (B[0] - A[0]) * u, z: A[1] + (B[1] - A[1]) * u, yaw: Math.atan2(-(B[1] - A[1]), B[0] - A[0]) };
  }
  const _o = new THREE.Object3D();
  function gemiAdim(dt, p) {
    if (!gemi) return;
    // en yakın yol noktasına uzaklık: alçaktan (60 m maket altında) ve yakından geçen görür
    let yakin = 1e9; for (const q of gemi.yol) yakin = Math.min(yakin, Math.hypot(p.x - q[0], p.z - q[1]));
    const gor = yakin < 70 && p.y < 60;
    if (gor && !gemi.acik) { gemi.acik = true; gemi.t = 0; }
    if (!gor && gemi.acik && yakin > 110) gemi.acik = false;
    gemi.m.visible = gemi.kalas.visible = gemi.acik;
    if (!gemi.acik) return;
    gemi.t += dt;
    const L = gemi.kum[gemi.kum.length - 1];
    for (let i = 0; i < gemi.N; i++) {
      const d = ((gemi.t * 2.2 + i * L / gemi.N) % (L + 8)) - 4;
      const q = noktada(gemi.yol, gemi.kum, Math.max(0, Math.min(L, d)));
      const y = I.zemin(q.x, q.z).y + USTU;
      const sol = Math.max(0.001, Math.min(1, (d + 4) / 4, (L + 4 - d) / 4));
      _o.position.set(q.x, y, q.z); _o.rotation.set(0, q.yaw, Math.sin(gemi.t * 3 + i) * 0.03); _o.scale.setScalar(sol * 2.2); _o.updateMatrix();   // maket simge ölçeğinde (≈1:4)
      gemi.m.setMatrixAt(i, _o.matrix);
    }
    gemi.m.instanceMatrix.needsUpdate = true;
  }

  S.kur = function (I_, sahne) {
    I = I_;
    try { mahyaKur(sahne); } catch (e) { console.warn('mahya', e); }
    try { fenerKur(sahne); } catch (e) { console.warn('fener', e); }
    try { gemilerKur(sahne); } catch (e) { console.warn('gemiler', e); }
  };
  let t = 0;
  S.adim = function (dt, p) {
    t += dt;
    if (fener && fener.visible) fener.rotation.y = t * 0.55;
    gemiAdim(dt, p);
  };
  S._gemi = () => gemi;
  window.IST_SURPRIZ = S;
})();
