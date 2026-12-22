/* =====================================================================
   İHA VE SİHA — Türk yapımı insansız hava araçları (22 Ara 2026, sahibin isteği)
   "Türk yapımı iha ve sihaların da modellerini yapmanı istiyorum ki öğrenciler belirli
   görevleri başardıklarında bu iha sihaları uçurma yetkisi kazansın ve TCG Anadolu'ya
   inip kalkabilsin bu ihalar. İstanbul'da ve Kazan haritasında ikisinde de ihaların
   özel olarak inip kalktığı bir havaalanı olsun."

   • Dört araç: Bayraktar TB2, Bayraktar TB3 (gemiden kalkar, gemiye iner), Bayraktar Akıncı,
     Bayraktar Kızılelma. Ölçüler gerçek (Vikipedi bilgi kutuları); haritaya göre ölçeklenir:
     İstanbul maketinde 0,15 (yapılar gibi büyütülmüş maket ölçüsü), Kazan haritasında gerçek boy.
   • Sabit kanat uçuşu: gaz, burun, yatış; hız düşerse kanat tutunamaz (stall), yatınca döner.
     Pistte hızlan, kalkış hızında burnu kaldır; inişte yavaş ve düz tekerlek koy.
   • İHA pilot belgesi: görev başardıkça araçlar açılır (localStorage 'dron-iha-v1').
   • Havaalanı: İstanbul ve Kazan haritasında birer İHA meydanı (pist, apron, hangar, kule).
     Meydandaki altın halkaya inen dron hangar kartını açar.
   Ana betik bağlantıları: dongu → IHA.adim(dt) (dron fiziği yerine; kanatOyunu()), kameraGuncelle →
   IHA.kamera(dt), uçuş döngüsü → IHA.her(dt, p), bitir(basarili) → IHA.basari(...),
   istanbul.js → IHA.yerAyir(I) ve IHA.kur(I, sahne, KUTULAR); ev haritası → IHA.kur(null, sahne, KUTULAR).
   ===================================================================== */
(function () {
  'use strict';
  const IHA = { aktif: false };
  window.IHA = IHA;
  const PI = Math.PI, G = 9.81;
  const $ = (id) => document.getElementById(id);
  const IST = () => !!(window.ISTANBUL && ISTANBUL.etkin);
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- araçlar ----------------
     Gerçek ölçüler (m) ve hızlar (km/s) Vikipedi bilgi kutularından. Oyun hızı (birim/sn) haritaya göre
     ölçeklenir; göstergede gerçek karşılığı (km/s) yazılır. */
  const ARAC = {
    tb2: { ad: 'Bayraktar TB2', sinif: 'SİHA', boy: 6.5, kanat: 12, seyirKmh: 130, maksKmh: 222, tavanM: 7620,
      bilgi: 'Türkiye\'nin en tanınmış SİHA\'sı. Arkada itici pervane, ters V kuyruk. Uzun süre havada kalır, kamerasıyla gözetler.',
      v: 26, vMaks: 40, vStall: 15, vKalk: 19, ivme: 5, donus: 1.0 },
    tb3: { ad: 'Bayraktar TB3', sinif: 'SİHA', boy: 8.35, kanat: 14, seyirKmh: 232, maksKmh: 300, tavanM: 9000, gemi: true,
      bilgi: 'Kısa pistli gemiler için yapıldı: katlanır kanatları, güçlendirilmiş iniş takımı var. TCG Anadolu\'dan kalkıp ona inen ilk SİHA (19 Kasım 2024).',
      v: 30, vMaks: 46, vStall: 13, vKalk: 15, ivme: 9, donus: 1.1 },
    akinci: { ad: 'Bayraktar Akıncı', sinif: 'Taarruzi İHA', boy: 12.2, kanat: 20, seyirKmh: 280, maksKmh: 361, tavanM: 13716,
      bilgi: 'İki turboprop motorlu, 6 ton kalkış ağırlıklı büyük taarruzi İHA. Çok yüksekte, çok uzun süre uçar.',
      v: 36, vMaks: 54, vStall: 20, vKalk: 24, ivme: 5.5, donus: 0.8 },
    kizilelma: { ad: 'Bayraktar Kızılelma', sinif: 'İnsansız savaş uçağı', boy: 14.7, kanat: 10, seyirKmh: 735, maksKmh: 1100, tavanM: 10668, gemi: true,
      bilgi: 'Jet motorlu, kanardlı delta kanatlı insansız savaş uçağı. TCG Anadolu\'da da görev alması planlanıyor.',
      v: 60, vMaks: 95, vStall: 24, vKalk: 28, ivme: 12, donus: 1.5 },
  };
  const SIRA = ['tb2', 'tb3', 'akinci', 'kizilelma'];
  IHA.ARAC = ARAC;

  /* ---------------- harita profili ----------------
     İstanbul maketinde yapılar 1:10 haritada büyütülmüş çizilir; araçlar da 0,15 ölçekle (TB2'nin kanadı 1,8 birim).
     Kazan haritası gerçek boyutlu (1 birim = 1 m): araçlar gerçek boyda, hızlar biraz düşük (harita küçük). */
  function profil() { return IST() ? { olc: 0.15, hk: 1, ad: 'İstanbul', gercekM: 10 } : { olc: 1, hk: 0.7, ad: 'Kazan', gercekM: 1 }; }

  /* ---------------- pilot belgesi ---------------- */
  const BK = 'dron-iha-v1';
  function belgeOku() { try { const b = JSON.parse(localStorage.getItem(BK) || 'null'); if (b && b.gorev) return b; } catch (e) { } return { gorev: {}, inis: {}, gemi: {} }; }
  function belgeYaz(b) { try { localStorage.setItem(BK, JSON.stringify(b)); } catch (e) { } }
  let BELGE = belgeOku();
  const gorevSay = () => Object.keys(BELGE.gorev).length;
  const inisSay = (id) => (BELGE.inis[id] || 0) + 2 * (BELGE.gemi[id] || 0);   // gemiye iniş iki sayılır
  // Basamaklar: her araç bir öncekinde ustalaşınca açılır
  const KOSUL = {
    tb2: { yazi: '3 farklı görevi başarıyla bitir', ilerle: () => [Math.min(3, gorevSay()), 3] },
    tb3: { yazi: 'TB2 ile pistte 1 başarılı iniş yap', ilerle: () => [Math.min(1, BELGE.inis.tb2 || 0), 1] },
    akinci: { yazi: 'TB3 ile 2 başarılı iniş yap (TCG Anadolu\'ya iniş 2 sayılır)', ilerle: () => [Math.min(2, inisSay('tb3')), 2] },
    kizilelma: { yazi: 'Akıncı ile 1 başarılı iniş yap ve 6 farklı görevi bitir', ilerle: () => [Math.min(1, BELGE.inis.akinci || 0) + Math.min(6, gorevSay()), 7] },
  };
  /* Yönetici (sahip, 22 Ara 2026: "Sihayı üstüne kondum, kilitli görünüyor. En azından bana açık olsun, yöneticiye yani. Onları
     denemek istiyorum. Öğrencilere kilitli olabilir."). Sayfa bir kez ?yonetici=<anahtar> ile açılınca bu cihazda bütün araçlar açılır
     (localStorage); ?yonetici=kapat kapatır. Gizli seyir noktalarının anahtarıyla açılmış cihaz da yönetici sayılır. Anahtar sitede
     yazmaz, burada yalnız özeti durur. Bu bir oyun kilidi: öğrencilerde görev basamakları aynen sürer, pilot belgesi değişmez. */
  const YON_OZET = '10abefl.g616ga', YON_ANAHTAR = 'dron-ucus-yonetici', SEYIR_OZET = '11uttuk.rvx1rj';
  function ozet(s) {   // iki katlı FNV (istanbul-seyir.js ile aynı)
    let a = 0x811c9dc5, b = 0x9e3779b9;
    for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; b = (b ^ (b >>> 13)) >>> 0; }
    return a.toString(36) + '.' + b.toString(36);
  }
  let yonDuyuru = null;
  try {
    const q = new URLSearchParams(location.search).get('yonetici');
    if (q === 'kapat') { localStorage.removeItem(YON_ANAHTAR); yonDuyuru = 'Yönetici kilidi bu cihazda kapandı: İHA\'lar yine görevlerle açılır.'; }
    else if (q && ozet(q.trim().toLowerCase()) === YON_OZET) { localStorage.setItem(YON_ANAHTAR, YON_OZET); yonDuyuru = 'Yönetici: bütün İHA ve SİHA\'lar bu cihazda açık. İHA meydanındaki hangardan ya da TCG Anadolu\'nun güvertesinden kalkabilirsin.'; }
  } catch (e) { }
  function yonetici() { try { return localStorage.getItem(YON_ANAHTAR) === YON_OZET || localStorage.getItem('dron-ucus-seyir') === SEYIR_OZET; } catch (e) { return false; } }
  IHA.yonetici = yonetici;
  function acikMi(id) { if (yonetici()) return true; const [a, b] = KOSUL[id].ilerle(); return a >= b; }
  IHA.acikMi = acikMi;
  // görev ya da zaman yolculuğu başarıldı: (anahtar, ad)
  IHA.basari = function (anahtar, ad) {
    if (!anahtar || BELGE.gorev[anahtar]) return;
    const once = SIRA.filter(acikMi);
    BELGE.gorev[anahtar] = ad || anahtar; belgeYaz(BELGE);
    const yeni = SIRA.filter((id) => acikMi(id) && !once.includes(id));
    if (yeni.length && typeof bildir === 'function') setTimeout(() => bildir('İHA pilot belgesi: ' + ARAC[yeni[0]].ad + ' uçurma yetkisi kazandın! İHA meydanındaki hangara git.', 6000), 2500);
  };
  function inisKaydet(id, gemi) {
    const once = SIRA.filter(acikMi);
    if (gemi) BELGE.gemi[id] = (BELGE.gemi[id] || 0) + 1; else BELGE.inis[id] = (BELGE.inis[id] || 0) + 1;
    belgeYaz(BELGE);
    return SIRA.filter((k) => acikMi(k) && !once.includes(k));
  }

  /* ---------------- modeller ----------------
     Yerel metre, burun −z, kanatlar x boyunca, y yukarı. Açık gri gövde, koyu ayrıntı. */
  function malz(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.15 }, o || {})); }
  let M = null;
  function malzKur() {
    if (M) return M;
    M = { govde: malz('#cfd3d6', { side: THREE.DoubleSide }), gri: malz('#7d868e', { metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide }), bayrak: malz('#e30a17', { roughness: 0.6 }),
      bulanik: malz('#2a2d30', { transparent: true, opacity: 0.16, depthWrite: false }),
      koyu: malz('#3b4148'), cam: malz('#1d2731', { roughness: 0.2, metalness: 0.6 }), pervane: malz('#222', { transparent: true, opacity: 0.55 }),
      lastik: malz('#1a1a1a', { roughness: 0.9 }), kirmizi: malz('#c8102e'), beyaz: malz('#f4f4f2'), alev: new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.7 }) };
    return M;
  }
  function kutu(g, w, h, d, x, y, z, m, rx = 0, ry = 0, rz = 0) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); g.add(k); return k; }
  function silindir(g, r1, r2, h, x, y, z, m, rx = 0, rz = 0, n = 14) { const k = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); k.position.set(x, y, z); k.rotation.set(rx, 0, rz); g.add(k); return k; }
  function kure(g, r, x, y, z, m, sx = 1, sy = 1, sz = 1) { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); g.add(k); return k; }
  /* Modeller ikinci sürüm (22 Ara 2026, sahip: "üstündeki sihalar da öyle... gerçek görüntülerle birebir olsun"). Vikipedi
     fotoğraflarına bakılarak yeniden çizildi:
       • TB2 ve TB3: ince uzun gövde, düz yüksek kanat, kanattan arkaya uzanan iki kuyruk kirişi, kirişlerin ucunda tepede birleşen
         ters V (Λ) kuyruk, gövdenin arkasında itici pervane, burnun altında kamera topu, kuyrukta Türk bayrağı. TB3'te
         şişkin ön gövde (uydu anteni), katlanır kanat menteşesi, kırmızı uçlu pervane, güçlü iniş takımı.
       • Akıncı: kalın gövde, kanat uçları yukarı kıvrık, kanatların altında iki turboprop motor (önde üç kanatlı çeken
         pervane), kuyrukta dikey kanat ve aşağı eğik iki yatay kanat.
       • Kızılelma: köşeli (radara az yakalanan) yassı gövde, sivri burun, iki yan hava alığı, önde kanard, kırık delta kanat,
         dışa yatık iki dikey kuyruk, tek jet egzozu. */
  // gövde: istasyonlar [z, yarım genişlik, üst yükseklik, alt yükseklik] boyunca kesitli pürüzsüz yüzey (burun −z)
  function govdeYap(g, ist, m, koseli, n = 16) {
    const pos = [], idx = [];
    for (const [z, w, yu, ya] of ist) for (let k = 0; k < n; k++) {
      const a = k / n * PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x = koseli ? w * Math.sign(c) * Math.pow(Math.abs(c), 0.45) : w * c, y = (s >= 0 ? yu : ya) * (koseli ? Math.sign(s) * Math.pow(Math.abs(s), 1.7) : s);
      pos.push(x, y, z);
    }
    for (let i = 0; i + 1 < ist.length; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n, c = (i + 1) * n + (k + 1) % n, d = (i + 1) * n + k; idx.push(a, b, c, a, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const k = new THREE.Mesh(geo, m); g.add(k); return k;
  }
  // levha: dört köşeli ince yüzey (kuyruk, kanatçık); iki yüzü de görünür
  function levha(g, P, t, m) {
    const v = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = v(P[0], P[1]), w = v(P[0], P[3]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l * t / 2);
    const U = P.map((p) => [p[0] + n[0], p[1] + n[1], p[2] + n[2]]), A = P.map((p) => [p[0] - n[0], p[1] - n[1], p[2] - n[2]]);
    const Y = [[U[0], U[1], U[2], U[3]], [A[3], A[2], A[1], A[0]], [U[0], A[0], A[1], U[1]], [U[1], A[1], A[2], U[2]], [U[2], A[2], A[3], U[3]], [U[3], A[3], A[0], U[0]]], pos = [];
    for (const q of Y) pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const k = new THREE.Mesh(geo, m.cift || m); g.add(k); return k;
  }
  // kanat: incelen dikdörtgen (kök veter, uç veter, açıklık), yan: +1 sağ, −1 sol; ince, uçlara doğru incelir
  function kanat(g, kok, uc, acik, x0, y, z0, yan, m, ok = 0, dihedral = 0, kal = 0.06) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(acik, ok); s.lineTo(acik, ok + uc); s.lineTo(0, kok); s.lineTo(0, 0);   // y → z: hücum kenarı önde (−z), ok geriye
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.03, kok * kal), bevelEnabled: false }); geo.rotateX(PI / 2);
    const k = new THREE.Mesh(geo, m); k.position.set(x0, y, z0); k.scale.x = yan; k.rotation.z = yan * dihedral; g.add(k); return k;
  }
  // tekerlekler: burun + iki ana (dikme ve teker)
  function takim(g, zBurun, zAna, iz, h, r) {
    const T = new THREE.Group(); const m = malzKur();
    for (const [x, z] of [[0, zBurun], [-iz, zAna], [iz, zAna]]) { silindir(T, 0.04 * h, 0.04 * h, h, x, -h / 2, z, m.koyu); silindir(T, r, r, r * 0.8, x, -h, z, m.lastik, 0, PI / 2); }
    g.add(T); return T;
  }
  // pervane: göbek, kanatlar ve dönerken bulanık disk; grup kendi y ekseninde döner (gövde ekseni)
  function pervane(g, r, x, y, z, nb, m, ucRenk) {
    const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = PI / 2; p.userData.pervane = 1;
    kure(p, r * 0.13, 0, 0, 0, m.koyu, 1, 1.7, 1);
    for (let k = 0; k < nb; k++) {
      const a = k / nb * PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.15, r * 0.035, r * 0.9), m.koyu);
      b.position.set(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5); b.rotation.set(0, PI / 2 - a, 0.35); p.add(b);
      if (ucRenk) { const u = new THREE.Mesh(new THREE.BoxGeometry(r * 0.155, r * 0.04, r * 0.14), ucRenk); u.position.set(Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9); u.rotation.copy(b.rotation); p.add(u); }
    }
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.01, 24), m.bulanik); p.add(d);
    g.add(p); return p;
  }
  // Türk bayrağı (kanun oranları: boy 1,5 G, ay 0,5 G ve 0,4 G çaplı, yıldız 0,25 G çaplı çemberde); grup yerel xy düzleminde, +x gönderden uzağa
  function bayrakYap(G) {
    const m = malzKur(), b = new THREE.Group(), t = G * 0.02;
    kutu(b, G * 1.5, G, t, G * 0.75, 0, 0, m.bayrak);
    for (const [r, dx, mm, k] of [[0.25, 0.5, m.beyaz, 2], [0.2, 0.5625, m.bayrak, 3]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(G * r, G * r, t * k, 24), mm); c.rotation.x = PI / 2; c.position.set(G * dx, 0, 0); b.add(c); }
    const S = new THREE.Shape(), R = G * 0.125, ri = R * 0.382;
    for (let k = 0; k < 10; k++) { const a = PI + k * PI / 5, q = k % 2 ? ri : R; if (k) S.lineTo(Math.cos(a) * q, Math.sin(a) * q); else S.moveTo(Math.cos(a) * q, Math.sin(a) * q); }   // bir ucu gönder tarafına (−x)
    const sg = new THREE.ExtrudeGeometry(S, { depth: t * 4, bevelEnabled: false }); sg.translate(0, 0, -t * 2);
    const y = new THREE.Mesh(sg, m.beyaz); y.position.set(G * 0.8333, 0, 0); b.add(y);
    return b;
  }
  // bayrağı bir yüzeye yapıştır: merkez, dışa bakan birim normal Z; uçuş yönü (gönderden uzağa) arkaya (+z)
  function bayrakKoy(g, G, mer, Z, pay) {
    const z = new THREE.Vector3(...Z).normalize(), x = new THREE.Vector3(0, 0, 1), y = new THREE.Vector3().crossVectors(z, x), f = bayrakYap(G);
    f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    f.position.set(mer[0] + z.x * pay, mer[1] + z.y * pay, mer[2] + z.z * pay - G * 0.75); g.add(f); return f;
  }
  // iki kirişli Λ kuyruk (TB2, TB3): kirişler (±bx, by) kanattan z1'e uzanır, kuyruk yüzeyleri tepede (0, ty) birleşir
  function kirisKuyruk(g, m, bx, by, zk0, zk1, kr, ty, zr0, zr1, zt0, zt1, bG) {
    for (const s of [-1, 1]) {
      silindir(g, kr, kr * 0.8, zk1 - zk0, s * bx, by, (zk0 + zk1) / 2, m.govde, PI / 2);
      kure(g, kr, s * bx, by, zk0, m.govde, 1, 1, 2.5);
      levha(g, [[s * bx, by, zr0], [s * bx, by, zr1], [0, ty, zt1], [0, ty, zt0]], 0.06, m.govde);
      // bayrak: kuyruk yüzünün dışında, kirişle tepe arasının ortasında (gönder tarafı önde)
      const l = Math.hypot(ty - by, bx);
      bayrakKoy(g, bG, [s * bx / 2, (by + ty) / 2, ((zr0 + zr1) / 2 + (zt0 + zt1) / 2) / 2], [s * (ty - by) / l, bx / l, 0], 0.04);
    }
    kutu(g, 0.12, 0.06, zt1 - zt0, 0, ty, (zt0 + zt1) / 2, m.govde);   // tepe birleşimi
  }
  const YAP = {
    tb2() {   // 6,5 m boy, 12 m kanat, 2,2 m yükseklik
      const g = new THREE.Group(), m = malzKur();
      govdeYap(g, [[-3.25, 0.02, 0.02, 0.02], [-3.05, 0.17, 0.16, 0.17], [-2.7, 0.29, 0.29, 0.29], [-2.1, 0.36, 0.38, 0.35], [-1.0, 0.38, 0.41, 0.36], [0, 0.36, 0.39, 0.33], [0.8, 0.29, 0.31, 0.26], [1.4, 0.19, 0.21, 0.17], [1.78, 0.1, 0.11, 0.1], [1.86, 0.02, 0.02, 0.02]], m.govde);
      kure(g, 0.17, 0, -0.37, -2.15, m.koyu); kure(g, 0.09, 0.07, -0.42, -2.25, m.cam);   // burun altı kamera topu
      kure(g, 0.12, 0, 0.36, -2.3, m.govde, 1.4, 0.7, 2.4);                             // üstte anten çıkıntısı
      kanat(g, 0.85, 0.45, 5.95, 0.08, 0.38, -0.75, 1, m.govde, 0.18, 0.035); kanat(g, 0.85, 0.45, 5.95, -0.08, 0.38, -0.75, -1, m.govde, 0.18, 0.035);
      kirisKuyruk(g, m, 1.3, 0.32, -0.95, 3.15, 0.07, 1.25, 2.5, 3.2, 2.85, 3.25, 0.26);
      pervane(g, 0.82, 0, 0.02, 1.95, 2, m);
      g.userData.takim = takim(g, -2.2, 0.15, 0.75, 0.55, 0.16);
      return { g, kalinlik: 0.9, yer: 0.71 };
    },
    tb3(kat) {   // 8,35 m boy, 14 m kanat (katlanır), 2,6 m yükseklik; kat: kanatlar güvertede katlı
      const g = new THREE.Group(), m = malzKur();
      govdeYap(g, [[-4.2, 0.02, 0.02, 0.02], [-3.95, 0.24, 0.23, 0.25], [-3.45, 0.44, 0.47, 0.42], [-2.7, 0.55, 0.66, 0.5], [-1.7, 0.56, 0.64, 0.5], [-0.5, 0.51, 0.53, 0.45], [0.6, 0.42, 0.44, 0.37], [1.4, 0.29, 0.3, 0.25], [1.95, 0.15, 0.16, 0.13], [2.06, 0.02, 0.02, 0.02]], m.govde);
      kure(g, 0.21, 0, -0.47, -2.95, m.koyu); kure(g, 0.11, 0.09, -0.54, -3.05, m.cam);
      const yk = 0.5, kok = 1.05, ucv = 0.62;
      for (const s of [-1, 1]) {
        kanat(g, kok, 0.82, 3.2, s * 0.12, yk, -0.85, s, m.govde, 0.08, 0.02);                                  // iç kanat
        const p = new THREE.Group(); p.position.set(s * 3.32, yk + 0.07, 0); g.add(p);                         // katlanma menteşesi
        kanat(p, 0.8, ucv, 3.55, 0, 0, -0.77, s, m.govde, 0.08, 0.02);
        if (kat) p.rotation.z = s * PI * 0.47;
        kutu(g, 0.08, 0.1, 0.85, s * 3.32, yk + 0.06, -0.45, m.koyu);
      }
      kirisKuyruk(g, m, 1.55, 0.45, -1.0, 4.05, 0.085, 1.65, 3.25, 4.0, 3.65, 4.1, 0.3);
      pervane(g, 0.98, 0, 0.04, 2.16, 3, m, m.kirmizi);
      kutu(g, 0.05, 0.06, 1.2, 0, -0.42, 2.5, m.koyu);                                                         // iniş kancası
      g.userData.takim = takim(g, -2.85, 0.3, 0.95, 0.65, 0.2);
      return { g, kalinlik: 1.1, yer: 0.85 };
    },
    akinci() {   // 12,2 m boy, 20 m kanat, 4,1 m yükseklik
      const g = new THREE.Group(), m = malzKur();
      govdeYap(g, [[-6.1, 0.02, 0.02, 0.02], [-5.85, 0.33, 0.3, 0.36], [-5.25, 0.6, 0.58, 0.62], [-4.2, 0.72, 0.76, 0.7], [-2.5, 0.76, 0.82, 0.72], [0, 0.73, 0.78, 0.68], [2.5, 0.6, 0.62, 0.52], [4.5, 0.41, 0.42, 0.34], [5.8, 0.2, 0.2, 0.18], [6.1, 0.03, 0.03, 0.03]], m.govde);
      kure(g, 0.33, 0, -0.74, -4.1, m.koyu); kure(g, 0.16, 0.13, -0.84, -4.25, m.cam);   // kamera topu
      kure(g, 0.5, 0, 0.66, -2.6, m.govde, 1.1, 0.45, 2.3);                            // uydu anteni çıkıntısı
      for (const s of [-1, 1]) {
        kanat(g, 2.0, 0.95, 9.2, s * 0.6, 0.42, -1.2, s, m.govde, 0.5, 0.06);
        const ux = s * 9.75, uy = 0.42 + 9.15 * Math.tan(0.06);                         // yukarı kıvrık kanat ucu
        levha(g, [[ux, uy, -0.7], [ux, uy, 0.25], [ux + s * 0.35, uy + 0.95, 0.35], [ux + s * 0.35, uy + 0.95, -0.15]], 0.05, m.govde);
        govdeYap(g, [[-3.2, 0.02, 0.02, 0.02], [-3.0, 0.24, 0.24, 0.24], [-2.5, 0.36, 0.38, 0.36], [-0.6, 0.38, 0.4, 0.38], [0.5, 0.25, 0.2, 0.3], [0.9, 0.04, 0.04, 0.04]], m.govde, false, 12).position.set(s * 2.9, 0.0, 0);   // motor naseli
        kutu(g, 0.18, 0.35, 1.6, s * 2.9, 0.28, -0.6, m.govde);                         // pilon
        pervane(g, 1.3, s * 2.9, 0.0, -3.3, 3, m);
        levha(g, [[s * 0.25, 0.1, 4.55], [s * 0.25, 0.1, 5.75], [s * 2.75, -0.85, 5.95], [s * 2.75, -0.85, 5.35]], 0.06, m.govde);   // aşağı eğik yatay kuyruk
      }
      levha(g, [[0, 0.55, 3.9], [0, 0.4, 5.85], [0, 2.45, 6.15], [0, 2.45, 5.35]], 0.08, m.govde);   // dikey kuyruk
      for (const s of [-1, 1]) bayrakKoy(g, 0.4, [0, 1.45, 5.25], [s, 0, 0], 0.06);
      g.userData.takim = takim(g, -4.4, -0.45, 2.9, 0.95, 0.3);
      return { g, kalinlik: 1.5, yer: 1.25 };
    },
    kizilelma() {   // 14,7 m boy, 10 m kanat, 3,25 m yükseklik
      const g = new THREE.Group(), m = malzKur(), gri = m.gri;
      govdeYap(g, [[-7.35, 0.02, 0.02, 0.02], [-6.7, 0.34, 0.24, 0.16], [-5.5, 0.74, 0.44, 0.28], [-4.1, 1.05, 0.6, 0.36], [-2.5, 1.3, 0.7, 0.44], [0, 1.42, 0.72, 0.5], [3, 1.36, 0.64, 0.48], [5.4, 1.0, 0.5, 0.42], [6.9, 0.62, 0.44, 0.42], [7.0, 0.5, 0.36, 0.36]], gri, true, 20);
      kure(g, 0.3, 0, 0.42, -4.6, m.cam, 0.9, 0.35, 1.8);                                   // burun üstü sensör penceresi (pilotsuz)
      for (const s of [-1, 1]) {
        levha(g, [[s * 1.1, -0.05, -3.4], [s * 1.25, -0.05, -0.4], [s * 1.25, -0.55, -0.4], [s * 1.05, -0.5, -3.1]], 0.5, gri);   // hava alığı yanakları
        kutu(g, 0.42, 0.42, 0.05, s * 1.16, -0.28, -3.33, m.koyu);                           // alık ağzı (karanlık)
        levha(g, [[s * 0.95, 0.12, -3.7], [s * 2.75, 0.12, -2.45], [s * 2.75, 0.12, -2.05], [s * 0.95, 0.12, -2.25]], 0.07, gri);   // kanard
        levha(g, [[s * 1.3, 0.05, -1.3], [s * 5.0, 0.05, 3.4], [s * 5.0, 0.05, 4.45], [s * 1.3, 0.05, 4.9]], 0.12, gri);       // kırık delta kanat
        levha(g, [[s * 0.85, 0.55, 3.6], [s * 0.85, 0.55, 6.25], [s * 1.7, 2.35, 6.75], [s * 1.7, 2.35, 5.55]], 0.08, gri);    // dışa yatık dikey kuyruk
      }
      for (const s of [-1, 1]) bayrakKoy(g, 0.42, [s * 1.27, 1.45, 5.55], [s * 1.8, -0.85, 0], 0.06);
      silindir(g, 0.5, 0.56, 0.5, 0, 0.0, 7.15, m.koyu, PI / 2, 0, 16);                     // egzoz
      const a = silindir(g, 0.42, 0.05, 2.4, 0, 0.0, 8.6, m.alev, -PI / 2); a.userData.alev = 1;
      g.userData.takim = takim(g, -4.8, 1.6, 1.5, 0.9, 0.3);
      return { g, kalinlik: 1.6, yer: 1.2 };
    },
  };
  // haritaya göre ölçeklenmiş model (dış grup: konum ve açılar; iç grup: model); kat: TB3'ün kanatları katlı (güvertede park)
  function modelYap(id, olc, kat) {
    const r = YAP[id](kat), d = new THREE.Group(); r.g.scale.setScalar(olc); d.add(r.g); d.userData = { ic: r.g, kalinlik: r.kalinlik * olc, takim: r.g.userData.takim, yer: r.yer * olc };
    d.rotation.order = 'YXZ'; return d;
  }
  IHA.modelYap = modelYap;

  /* ---------------- İHA meydanları ----------------
     İstanbul: Sarıyer'in kuzeyindeki ormanlık yayla (maket üzerinde boş, düz bir sırt). Kazan: kasabanın güneyi.
     Pist: merkez, yön (pist ekseni boyunca ileri), uzunluk, genişlik. Apron ve hangar pistin doğu yanında. */
  const MEYDANLAR = [];
  IHA.MEYDANLAR = MEYDANLAR;
  function meydanTanim() {
    if (IST()) return { ad: 'İstanbul İHA Meydanı', x: 624, z: -2187, yon: 0, L: 120, W: 8, olc: 0.15 };
    return { ad: 'Kazan İHA Meydanı', x: 0, z: -262, yon: -PI / 2, L: 330, W: 26, olc: 1 };   // okulun kuzeyi, ağaç kuşağının ötesi; apron güneye, dronun uçuş sınırının (280 m) içine bakar
  }
  // pistin yerel ekseni: u (ileri, pist boyunca), v (sağa)
  function pistYerel(Md, x, z) { const dx = x - Md.x, dz = z - Md.z, ux = -Math.sin(Md.yon), uz = -Math.cos(Md.yon); return { u: dx * ux + dz * uz, v: dx * -uz + dz * ux }; }
  function pistDunya(Md, u, v) { const ux = -Math.sin(Md.yon), uz = -Math.cos(Md.yon); return { x: Md.x + ux * u - uz * v, z: Md.z + uz * u + ux * v }; }
  function pistte(x, z) { for (const Md of MEYDANLAR) { const p = pistYerel(Md, x, z); if (Math.abs(p.u) <= Md.L / 2 + 2 && Math.abs(p.v) <= Md.W) return Md; } return null; }   // pist şeridi: asfaltın iki yanındaki düz omuzlar da sayılır (öğrenciye hoşgörü)
  function apronda(x, z) { for (const Md of MEYDANLAR) { const p = pistYerel(Md, x, z); if (p.u > -Md.L * 0.32 && p.u < Md.L * 0.12 && p.v > Md.W * 0.5 && p.v < Md.W * 0.5 + Md.L * 0.2) return Md; } return null; }

  // ev haritası: ağaçlar meydanın üstüne dikilmesin (index.html ağaç döngüsü sorar)
  IHA.bosMu = function (x, z) {
    if (IST()) return true;
    const Md = MEYDANLAR[0] || meydanTanim(), p = pistYerel(Md, x, z);
    return !(Math.abs(p.u) < Md.L / 2 + 14 && p.v > -Md.W / 2 - 16 && p.v < Md.W / 2 + Md.L * 0.2 + 70);
  };
  // İstanbul: yer ayırma (pist boyunca düzleştir, ev ve ağaç dikilmesin); istanbul.js kur başında çağırır
  IHA.yerAyir = function (I) {
    if (!I || I.DONEM) return;   // zaman yolculuğunda meydan yok
    const Md = meydanTanim(); MEYDANLAR.length = 0; MEYDANLAR.push(Md);
    let top = 0, n = 0;
    for (let u = -Md.L / 2 - 6; u <= Md.L / 2 + 6; u += 6) for (const v of [0, 10, 20]) { const p = pistDunya(Md, u, v); if (I.suMu && I.suMu(p.x, p.z)) continue; const y = I.dogalYuk ? I.dogalYuk(p.x, p.z) : I.zemin(p.x, p.z).y; top += y; n++; }   // arazi henüz kurulmadı: doğal yükseklik
    Md.y = n ? top / n : 0;
    for (let u = -Md.L / 2 - 6; u <= Md.L / 2 + 6; u += 8) for (const v of [0, 9, 18, 27]) {
      const p = pistDunya(Md, u, v);
      if (I.duzle) I.duzle(p.x, p.z, 7, 16, Md.y);
      if (I.bosBirak) I.bosBirak(p.x, p.z, 8);
    }
    // yaklaşma bölgeleri: pistin iki ucunda 95 birim boyunca süzülüş yolunun altında tepe kalmasın, ev dikilmesin.
    // Yer, pist ucundan uzaklaştıkça hafifçe (%3,5) yükselebilir; yalnız bundan yüksek yerler kesilir, çukurlar doldurulmaz.
    for (const yan of [-1, 1]) for (let d = 6; d <= 97; d += 7) for (const v of [-7, 0, 7]) {
      const p = pistDunya(Md, yan * (Md.L / 2 + d), v);
      if (I.suMu && I.suMu(p.x, p.z)) continue;
      const dogal = I.dogalYuk ? I.dogalYuk(p.x, p.z) : Md.y, hedef = Md.y + Math.max(0, d - 10) * 0.035;
      if (I.duzle && dogal > hedef - 0.3) I.duzle(p.x, p.z, 5, 24, Math.min(dogal, hedef));
      if (I.bosBirak) I.bosBirak(p.x, p.z, 7);
    }
    const once = I.agacYok;
    I.agacYok = (x, z) => { const p = pistYerel(Md, x, z); return (Math.abs(p.u) < Md.L / 2 + 10 && p.v > -Md.W - 6 && p.v < 34) || !!(once && once(x, z)); };
  };

  function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; }
  function pistNo(Md) {   // başlangıç eşiğinden ileri bakış yönü (kuzey −z) → 36/18, 09/27 gibi
    const der = ((Math.atan2(-Math.sin(Md.yon), Math.cos(Md.yon)) * 180 / PI) + 360) % 360, n = (d) => { const k = Math.round(d / 10) % 36 || 36; return String(k).padStart(2, '0'); };
    return [n(der), n(der + 180)];
  }
  function pistDoku(L, W, no1, no2) {   // asfalt, eşik çizgileri, orta çizgi, pist numaraları (pusula yönünün onda biri), dokunma bölgesi
    const px = 2048, py = Math.max(64, Math.round(px * W / L));
    return tuval(px, py, (x, w, h) => {
      x.fillStyle = '#3a3d40'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.06)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.fillStyle = '#f2f2ee';
      x.fillRect(0, h * 0.06, w, h * 0.025); x.fillRect(0, h * 0.915, w, h * 0.025);      // kenar çizgileri
      for (let u = w * 0.12; u < w * 0.88; u += w * 0.04) x.fillRect(u, h * 0.485, w * 0.022, h * 0.03);   // orta kesik çizgi
      for (const uc of [0, 1]) {
        const b = uc ? w - w * 0.045 : w * 0.012;
        for (let k = 0; k < 8; k++) x.fillRect(b, h * (0.12 + k * 0.1), w * 0.032, h * 0.06);   // eşik (piyano tuşları)
        const t = uc ? w * 0.82 : w * 0.18; for (const v of [0.3, 0.62]) x.fillRect(t, h * v, w * 0.05, h * 0.08);   // dokunma bölgesi
      }
      x.save(); x.font = `bold ${Math.round(h * 0.34)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.translate(w * 0.085, h / 2); x.rotate(PI / 2); x.fillText(no1, 0, 0); x.restore();
      x.save(); x.font = `bold ${Math.round(h * 0.34)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.translate(w * 0.915, h / 2); x.rotate(-PI / 2); x.fillText(no2, 0, 0); x.restore();
    });
  }
  function tabelaDoku(yazi) {
    return tuval(512, 128, (x, w, h) => { x.fillStyle = '#0d2a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8102e'; x.fillRect(0, h - 14, w, 14); x.fillStyle = '#fff'; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(yazi, w / 2, h / 2 - 6); });
  }
  let HALKA = null;
  IHA.kur = function (I, sahne, KUTULAR) {
    IST_I = I;
    if (yonDuyuru && typeof bildir === 'function') { const y = yonDuyuru; yonDuyuru = null; setTimeout(() => bildir(y, 6000), 1800); }
    if (I && I.DONEM) return;
    if (!MEYDANLAR.length) { const Md = meydanTanim(); Md.y = 0; MEYDANLAR.push(Md); }
    const Md = MEYDANLAR[0], s = Md.olc < 0.5 ? 1.5 : 7;   // s: meydan yapılarının ölçeği (İstanbul maketinde 1,5; Kazan'da gerçeğe yakın 7: 36 m hangar, 50 m kule)
    const m = malzKur(), g = new THREE.Group(); g.position.set(Md.x, Md.y, Md.z); g.rotation.y = Md.yon; sahne.add(g);
    const yerel = (u, v) => ({ x: v, z: -u });   // grup içinde: −z ileri (pist), +x sağ
    const pist = new THREE.Mesh(new THREE.PlaneGeometry(Md.W, Md.L), new THREE.MeshStandardMaterial({ map: pistDoku(Md.L, Md.W, ...pistNo(Md)), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    pist.material.map.rotation = PI / 2; pist.material.map.center.set(0.5, 0.5);
    const yk = s / 1.5;   // zemin üstü pay: Kazan'ın büyük ölçeğinde uzaktan titremesin
    pist.rotation.x = -PI / 2; pist.position.y = 0.02 * yk; g.add(pist);
    const beton = new THREE.MeshStandardMaterial({ color: '#8d8f8c', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const apronW = Md.L * 0.2, apronL = Md.L * 0.44;
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(apronW, apronL), beton); apron.rotation.x = -PI / 2;
    { const p = yerel(-Md.L * 0.1, Md.W / 2 + apronW / 2 + 0.6 * s); apron.position.set(p.x, 0.015 * yk, p.z); } g.add(apron);
    for (const u of [-Md.L * 0.28, Md.L * 0.06]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * s * 2, apronW * 0.2), beton); t.rotation.x = -PI / 2; const p = yerel(u, Md.W / 2 + 0.6 * s); t.position.set(p.x, 0.016 * yk, p.z); g.add(t); }   // bağlantı yolları
    // hangarlar: yarım silindir çatı, açık ağız piste bakar
    const hangarM = malz('#b8c0c4', { metalness: 0.4, side: THREE.DoubleSide }), cati = malz('#9aa3a8', { metalness: 0.5, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const u = -Md.L * 0.27 + i * apronL * 0.3, v = Md.W / 2 + apronW + 3.2 * s, p = yerel(u, v);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * s, 2.6 * s, 4.8 * s, 20, 1, true, 0, PI), cati);
      h.rotation.z = PI / 2; h.position.set(p.x, 0, p.z); g.add(h);   // eksen x boyunca, ağzı piste bakar
      const arka = new THREE.Mesh(new THREE.CircleGeometry(2.6 * s, 20, 0, PI), hangarM); arka.position.set(p.x + 2.4 * s, 0, p.z); arka.rotation.y = -PI / 2; g.add(arka);
      if (KUTULAR && I !== undefined) {
        const w = pistDunya(Md, u, v); const c = Math.cos(Md.yon), sn = Math.sin(Md.yon);
        void c; void sn;
        if (window.ISTANBUL && ISTANBUL.donukKutu) ISTANBUL.donukKutu(KUTULAR, w.x, w.z, 4.8 * s, 5.2 * s, Md.yon, Md.y, Md.y + 2.4 * s, 'hangar');
        else KUTULAR.push({ x0: w.x - 2.6 * s, x1: w.x + 2.6 * s, z0: w.z - 2.6 * s, z1: w.z + 2.6 * s, y0: Md.y, ust: Md.y + 2.4 * s, ad: 'hangar' });
      }
    }
    // kontrol kulesi
    { const ks = Md.olc < 0.5 ? 0.75 : 4.5;   // kule ölçeği: İstanbul'da ~45 m'lik, Kazan'da ~33 m'lik kule
      const u = Md.L * 0.17, v = Md.W / 2 + apronW * 0.5, p = yerel(u, v);
      kutu(g, 1.6 * ks, 6 * ks, 1.6 * ks, p.x, 3 * ks, p.z, malz('#e7e3da'));
      const kabin = kutu(g, 2.4 * ks, 1.2 * ks, 2.4 * ks, p.x, 6.6 * ks, p.z, m.cam); kabin.rotation.y = PI / 4;
      kutu(g, 2.6 * ks, 0.2 * ks, 2.6 * ks, p.x, 7.3 * ks, p.z, malz('#d8d3c7'), 0, PI / 4);
      silindir(g, 0.05 * ks, 0.05 * ks, 2 * ks, p.x, 8.3 * ks, p.z, m.koyu);
      const w = pistDunya(Md, u, v);
      if (KUTULAR) KUTULAR.push({ x0: w.x - 1.2 * ks, x1: w.x + 1.2 * ks, z0: w.z - 1.2 * ks, z1: w.z + 1.2 * ks, y0: Md.y, ust: Md.y + 7.4 * ks, ad: 'İHA meydanı kontrol kulesi' }); }
    // tabela ve bayrak
    { const u = Md.L * 0.27, v = Md.W / 2 + apronW * 0.4, p = yerel(u, v);
      const t = new THREE.Mesh(new THREE.PlaneGeometry(4 * s, 1 * s), new THREE.MeshBasicMaterial({ map: tabelaDoku('İHA MEYDANI'), side: THREE.DoubleSide })); t.position.set(p.x, 1.6 * s, p.z); t.rotation.y = -PI / 2; g.add(t);
      for (const d of [-1.8, 1.8]) silindir(g, 0.06 * s, 0.06 * s, 1.6 * s, p.x, 0.8 * s, p.z + d * s, m.koyu);
      silindir(g, 0.05 * s, 0.05 * s, 6 * s, p.x, 3 * s, p.z + 3 * s, malz('#d9d9d9'));
      const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * s, 1 * s), new THREE.MeshBasicMaterial({ map: tuval(96, 64, (x, w, h) => { x.fillStyle = '#e30a17'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.arc(w * 0.38, h / 2, h * 0.25, 0, PI * 2); x.fill(); x.fillStyle = '#e30a17'; x.beginPath(); x.arc(w * 0.42, h / 2, h * 0.2, 0, PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, r = k % 2 ? h * 0.05 : h * 0.12; x.lineTo(w * 0.56 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.fill(); }), side: THREE.DoubleSide }));
      bayrak.position.set(p.x, 5.4 * s, p.z + 3.75 * s); bayrak.rotation.y = -PI / 2; g.add(bayrak); }
    // rüzgâr tulumu
    { const p = yerel(-Md.L * 0.42, -Md.W / 2 - 2 * s); silindir(g, 0.04 * s, 0.04 * s, 3 * s, p.x, 1.5 * s, p.z, m.koyu);
      const tul = silindir(g, 0.28 * s, 0.12 * s, 1.4 * s, p.x + 0.7 * s, 2.9 * s, p.z, malz('#ff7a1a'), 0, PI / 2); void tul; }
    // pist kenar ışıkları
    const isikG = new THREE.SphereGeometry(0.07 * s, 6, 4), isikM = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffe08a', emissiveIntensity: 0.6 });
    const nI = Math.floor(Md.L / (3 * s)) * 2, ii = new THREE.InstancedMesh(isikG, isikM, nI), o = new THREE.Object3D(); let k = 0;
    for (let u = -Md.L / 2; u <= Md.L / 2 && k < nI - 1; u += 3 * s) for (const sv of [-1, 1]) { const p = yerel(u, sv * (Md.W / 2 + 0.25 * s)); o.position.set(p.x, 0.08 * s, p.z); o.updateMatrix(); ii.setMatrixAt(k++, o.matrix); }
    ii.count = k; g.add(ii);
    if (I && I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([isikM, 3]);
    // apronda park etmiş araçlar (kilitli olanlar da sergilenir)
    SIRA.forEach((id, i) => {
      const md = modelYap(id, Md.olc); const u = -Md.L * 0.27 + i * apronL * 0.22, v = Md.W / 2 + apronW * 0.55, p = yerel(u, v);
      md.position.set(p.x, md.userData.yer, p.z); md.rotation.y = PI / 2; g.add(md);
    });
    // hangar kartı halkası (apron başında)
    { const p = pistDunya(Md, Md.L * 0.06, Md.W / 2 + apronW * 0.5);
      const hr = Md.olc < 0.5 ? 1.8 : 3.4;   // halka: dronun inebileceği boy
      HALKA = new THREE.Mesh(new THREE.RingGeometry(hr * 0.85, hr, 40), new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      HALKA.rotation.x = -PI / 2; HALKA.position.set(p.x, Md.y + 0.03 * yk + 0.03, p.z); sahne.add(HALKA); Md.halka = { x: p.x, z: p.z, r: hr * 1.3 }; }
    g.updateMatrixWorld(true);
    Md.grup = g;
  };

  /* ---------------- uçuş ----------------
     Basit sabit kanat modeli. s: konum, V (hava hızı), psi (baş), gam (tırmanma açısı), phi (yatış), gaz.
     Yatış dönüş yaptırır (koordineli dönüş: ψ' = g·tan φ / V); burun ↑ ile iner, ↓ ile kalkar (uçak kumandası gibi).
     Hız kalkış hızına ulaşınca ↓ ile tekerler yerden kesilir. Stall hızının altında kanat tutunmaz, burun düşer. */
  const s = { x: 0, y: 0, z: 0, V: 0, psi: 0, gam: 0, phi: 0, gaz: 0, yerde: true, gemi: false, glx: 0, glz: 0, gpsi: 0 };
  let sonNe = '', A = null, MD = null, P = null, faz = null, sure = 0, ilkKare = true, model = null, sonuc = null, inisV = 0, rotaYazi = '', ipucuT = 0;
  const kamP = new THREE.Vector3(), kamH = new THREE.Vector3();
  let IZG = null;   // çarpışma ızgarası (sabit kutular)
  function izgaraKur() {
    const H = 12, map = new Map(), K = typeof KUTULAR !== 'undefined' ? KUTULAR : [];
    for (const k of K) {
      if (k.gemi || k.hareketli || k.x1 - k.x0 > 300 || k.z1 - k.z0 > 300) continue;
      for (let a = Math.floor(k.x0 / H); a <= Math.floor(k.x1 / H); a++) for (let b = Math.floor(k.z0 / H); b <= Math.floor(k.z1 / H); b++) { const key = a * 100003 + b; let l = map.get(key); if (!l) map.set(key, l = []); l.push(k); }
    }
    IZG = { H, map };
  }
  function carpar(x, y, z, r) {   // yapının yan yüzüne çarptı mı (r: gövde yarıçapı)
    if (!IZG) return null;
    const l = IZG.map.get(Math.floor(x / IZG.H) * 100003 + Math.floor(z / IZG.H)); if (!l) return null;
    for (const k of l) if (x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r && y < k.ust - 0.05 && y > (k.y0 || -1) - r && k.ad !== 'ped') return k;
    return null;
  }
  function anadolu() { return IST() && window.IST_DENIZ && IST_DENIZ.anadolu ? IST_DENIZ.anadolu : null; }
  function yuzey(x, z, y) {   // altındaki yüzey: { h, tur: 'pist'|'gemi'|'kara'|'deniz'|'cati', egim }
    const AN = anadolu();
    if (AN) {
      const l = AN.yerel(x, z), d = AN.yuzey(l.lx, l.lz);
      if (d && d.ada) { if (y < d.h) return { h: d.h, tur: 'ada' }; }
      else if (d && y >= d.h - 0.6) return { h: d.h, tur: 'gemi', egim: d.egim || 0, l };
      else if (d && y > -0.5) return { h: d.h, tur: 'borda' };
    }
    const h = typeof zeminY === 'function' ? zeminY(x, z, y + 0.3) : 0;
    const ad = typeof zeminAd !== 'undefined' ? zeminAd : '';
    if (ad === 'deniz' || (IST() && h <= 0.02 && ISTANBUL.zemin(x, z).su)) return { h: Math.max(0, h), tur: 'deniz' };
    if (pistte(x, z) || apronda(x, z)) return { h, tur: 'pist' };
    return { h, tur: ad && ad !== '' ? 'cati' : 'kara' };
  }

  function fizik(dt) {
    const g = typeof girdi !== 'undefined' ? girdi : { pitch: 0, roll: 0, yaw: 0, tirman: 0 };
    const hk = P.hk, v0 = A.v * hk, vMaks = A.vMaks * hk, vSt = A.vStall * hk, vK = A.vKalk * hk;
    if (Math.abs(g.tirman || 0) > 0.05) s.gaz = sinir(s.gaz + g.tirman * dt * 0.55, 0, 1);
    const itki = A.ivme * hk * s.gaz, surt = (A.ivme * hk) * (s.V / vMaks) * (s.V / vMaks);   // tam gazda düz uçuşta V → vMaks
    if (s.yerde) {
      // yerde koşu: tekerlek sürtünmesi, gaz kısıkken fren; burun tekeriyle A/D ve ← → ile yön
      const fren = s.gaz < 0.05 ? (s.gemi ? 10 + A.vStall * 0.6 : Math.max(4, A.vStall * 0.28)) * hk : 0;   // gemide kanca ve tutma kablosu; pistte ağır ve hızlı araçların frenleri güçlü (Kızılelma da durabilsin)
      s.V = Math.max(0, s.V + (itki - surt - 0.3 * hk - fren) * dt);
      const dir = sinir((g.yaw || 0) + (g.roll || 0) * 0.6, -1, 1);
      s.psi -= dir * dt * (0.6 + 0.4 * Math.min(1, s.V / 6)) * (s.V > 0.3 ? 1 : 0.4);
      s.phi += (0 - s.phi) * Math.min(1, dt * 6); s.gam = 0;
      const kalk = s.V >= vK && (g.pitch || 0) < -0.25, oto = s.V >= vK * 1.3;
      if (kalk || oto) { s.yerde = false; s.gam = 0.1 + (s.rampa || 0); s.gemi = false; if (typeof bildir === 'function') bildir('Tekerler yerden kesildi!', 1400); }
    } else {
      const maksYat = Math.min(1.05 * A.donus, 1.1);   // en çok ~63° yatış: daha dik yatışta kanat aracı taşıyamaz
      const hedefYat = (g.roll || 0) * maksYat;
      s.phi += (hedefYat - s.phi) * Math.min(1, dt * 2.6);
      const V = Math.max(4, s.V);
      s.psi -= (G * Math.tan(s.phi) / V) * dt * 0.9 * Math.max(1, A.donus * 0.8) + (g.yaw || 0) * 0.25 * dt;   // çevik araçlar (Kızılelma) aynı yatışta daha sıkı döner
      // burun: ↑ (pitch +) iner, ↓ (pitch −) kalkar; yatışta yük artar, burun biraz düşer
      let gamH = -(g.pitch || 0) * 0.32 * A.donus;
      gamH -= Math.min(1 / Math.cos(s.phi) - 1, 1.2) * 0.15;
      if (s.V < vSt) gamH -= (vSt - s.V) / vSt * 1.4;   // stall: burun düşer
      s.gam += (gamH - s.gam) * Math.min(1, dt * (s.V < vSt ? 1.2 : 1.8));
      s.gam = sinir(s.gam, -0.7, 0.55);
      s.V = Math.max(0, s.V + (itki - surt - G * 0.6 * Math.sin(s.gam)) * dt);
    }
    const yat = Math.cos(s.gam);
    s.x += -Math.sin(s.psi) * s.V * yat * dt; s.z += -Math.cos(s.psi) * s.V * yat * dt;
    s.y += Math.sin(s.gam) * s.V * dt;
  }

  function adimUcus(dt) {
    const AN = anadolu();
    if (s.yerde && s.gemi && AN) {   // güvertede: gemiyle birlikte gider, konum gemiye göre tutulur
      if (s.glVar) { const w = AN.dunya(s.glx, s.glz); s.x = w.x; s.z = w.z; s.psi += AN.baslik() - s.gpsi; }
      s.gpsi = AN.baslik();
      fizik(dt); sure += dt;
      if (!s.yerde) { s.glVar = false; return; }   // rampadan havalandı
      const l = AN.yerel(s.x, s.z); s.glx = l.lx; s.glz = l.lz; s.glVar = true;
      const d = AN.yuzey(s.glx, s.glz);
      if (!d) { s.yerde = false; s.gemi = false; s.glVar = false; if (s.V < A.vStall * P.hk * (s.rampa > 0.05 ? 1.05 : 1.25)) return bitis('dustu'); if (s.rampa > 0.05) s.gam = Math.max(s.gam, s.rampa); return; }   // güverte bitti: kayak rampası aracı havaya fırlatır, stall hızını geçtiyse uçar
      s.y = d.h + model.userData.yer; s.rampa = d.egim || 0;
      if (inisV > 0 && s.V < 0.6) return bitis('gemiye');
      return;
    }
    fizik(dt);
    sure += dt;
    const r = model.userData.kalinlik * 0.5, alt = s.y - model.userData.yer;
    const Y = yuzey(s.x, s.z, alt); s.altY = alt - Y.h;
    if (s.yerde) {
      if (Y.tur === 'deniz') return bitis('deniz');
      s.y = Y.h + model.userData.yer;
      if (Y.tur !== 'pist' && Y.tur !== 'gemi' && s.V > A.vStall * P.hk * 0.5) return bitis('pistdisi');
      if (Y.tur === 'gemi') { s.gemi = true; s.rampa = Y.egim || 0; }
      if (inisV > 0 && s.V < 0.6) return bitis(s.gemi ? 'gemiye' : 'indi');
      return;
    }
    // havada: çarpma, deniz, yer teması
    const k = carpar(s.x, alt + r, s.z, r); if (k && sure > 0.6) return bitis('carpti', k);
    if (Y.tur === 'ada' || Y.tur === 'borda') return bitis('carpti', { ad: 'TCG Anadolu' });
    if (alt <= Y.h + 0.02) {
      const vy = Math.sin(s.gam) * s.V, sinirVy = 3.2;
      if (Y.tur === 'deniz') return bitis('deniz');
      const duz = Math.abs(s.phi) < 0.3 && s.gam > -0.22;
      if (Y.tur === 'gemi' && !A.gemi) return bitis('gemiyeUygunDegil');
      if ((Y.tur === 'pist' || Y.tur === 'gemi') && vy > -sinirVy && duz && s.V < A.vMaks * P.hk * 0.8) {
        s.yerde = true; s.gemi = Y.tur === 'gemi'; s.glVar = false; s.gam = 0; s.y = Y.h + model.userData.yer; inisV = s.V; s.gaz = 0;
        if (typeof bildir === 'function') bildir(s.gemi ? 'TCG Anadolu\'nun güvertesine değdin: gazı kes, dur!' : 'Tekerler piste değdi: gazı kes, dur.', 2000);
        return;
      }
      if (Y.tur === 'pist' || Y.tur === 'gemi') return bitis(vy <= -sinirVy ? 'sert' : 'egri');
      return bitis(Y.tur === 'cati' ? 'carpti' : 'pistdisi');
    }
    // sınırlar
    // menzil: sınıra yaklaşınca uyarılır ve otomatik pilot aracı haritaya döndürür; çok aşarsa bağlantı kopar
    let disari = 0, mx = 0, mz = 0;
    if (IST()) { const K = ISTANBUL.HARITA_KUTU; if (K) { disari = Math.max(K.x0 - s.x, s.x - K.x1, K.z0 - s.z, s.z - K.z1); mx = (K.x0 + K.x1) / 2; mz = (K.z0 + K.z1) / 2; } }
    else disari = Math.hypot(s.x, s.z) - 520;
    s.menzil = disari > -40;
    if (disari > 360) return bitis('menzil');
    if (disari > 0) {   // eve dönüş: başı haritanın ortasına çevir
      const hd = Math.atan2(-(mx - s.x), -(mz - s.z)); let e = hd - s.psi; while (e > PI) e -= 2 * PI; while (e < -PI) e += 2 * PI;
      if (Math.abs(e) > 0.15) s.phi += (sinir(-e * 2, -0.9, 0.9) * Math.min(A.donus, 1.1) - s.phi) * Math.min(1, dt * 1.5);
    }
    if (alt > (IST() ? 420 : 380)) s.gam = Math.min(s.gam, -0.05);   // tavan
  }

  function bitis(tur, k) {
    if (faz !== 'ucus') return;
    faz = 'bitti'; sonuc = tur; sonNe = k && k.ad ? k.ad : '';
    const id = A.id, ok = tur === 'indi' || tur === 'gemiye';
    let bas, metin, yeni = [];
    if (ok) {
      yeni = inisKaydet(id, tur === 'gemiye');
      bas = tur === 'gemiye' ? 'TCG Anadolu\'ya indin!' : 'Başarılı iniş!';
      metin = tur === 'gemiye' ? `${A.ad} ile hareket eden geminin kısa güvertesine indin. Gerçekte TB3 bunu ilk kez 19 Kasım 2024'te yaptı; gemide yakalama kablosu ya da sapan yok, bu yüzden yavaş ve düz yaklaşmak gerekir.`
        : `${A.ad} ile ${Math.round(sure)} saniye uçup piste yumuşak indin (değme hızı ≈ ${Math.round(inisV / (A.v * P.hk) * A.seyirKmh)} km/s).`;
      if (yeni.length) metin += ` Yeni yetki: ${yeni.map((x) => ARAC[x].ad).join(', ')}!`;
    } else {
      bas = { deniz: 'Denize düştün!', pistdisi: 'Pistin dışına indin', carpti: 'Bir yapıya çarptın!', sert: 'Sert iniş', egri: 'Yamuk iniş', dustu: 'Güverteden düştün', menzil: 'Menzil dışına çıktın', gemiyeUygunDegil: 'Bu araç gemiye inemez' }[tur] || 'Uçuş bitti';
      metin = { deniz: 'Alçalırken pisti ya da güverteyi gözünden kaçırma. Gaz kısıkken hız düşer, burnu fazla indirirsen yükseklik hızla gider.',
        pistdisi: 'Tekerler pist dışına değdi. Piste uzaktan, pist ekseniyle aynı hizada, alçalarak yaklaş.',
        carpti: 'Binaların, tepelerin ve kulelerin üstünden geç. Yükseklik senin güvenliğin.',
        sert: 'Çok hızlı alçaldın. Son metrelerde burnu hafifçe kaldır (↓), alçalma yavaşlasın.',
        egri: 'Yatarak ya da burun aşağıdayken değdin. İnişte kanatlar düz, burun hafif yukarıda olmalı.',
        dustu: 'Güverte bitmeden hızlanmadın. Kalkışta tam gaz ver, hız kalkış hızına gelince burnu kaldır.',
        menzil: 'Kumanda bağlantısı menzilin dışına çıktı. Gerçek İHA\'larda da uçuş alanı sınırlıdır.',
        gemiyeUygunDegil: 'Kısa güverteye yalnız gemi için yapılmış araçlar (TB3, Kızılelma) inebilir. Bu aracı İHA meydanına indir.' }[tur] || '';
      if (k && k.ad) metin += ` (${k.ad})`;
    }
    $('ihSonBas').textContent = bas; $('ihSonMetin').textContent = metin;
    $('ihSonuc').classList.toggle('iyi', ok); $('ihSonuc').hidden = false; $('ihHud').hidden = true;
    $('ihTekrar').textContent = ok ? 'Yeniden kalk' : 'Tekrar dene';
  }

  function dronuTasi() {
    if (typeof uc === 'undefined' || !uc) return;
    uc.poz.set(s.x, s.y, s.z); if (uc._son) uc._son.copy(uc.poz); if (uc.onceki) uc.onceki.copy(uc.poz);
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0; uc.yaw = s.psi;
  }
  function gorselAdim(dt) {
    if (!model) return;
    model.position.set(s.x, s.y, s.z);
    model.rotation.set(s.gam, s.psi, -s.phi);
    model.userData.ic.traverse((o) => { if (o.userData.pervane) o.rotation.y += dt * (8 + 50 * s.gaz); if (o.userData.alev) o.visible = s.gaz > 0.15; });
    const t = model.userData.takim; if (t) t.visible = s.yerde || s.altY < 9 * P.olc / 0.15 * (P.olc < 0.5 ? 1 : 0.65);   // yüksekte tekerler toplanır
  }
  IHA.adim = function (dt) {
    if (faz === 'ucus') adimUcus(dt);
    dronuTasi(); gorselAdim(dt);
    if (faz === 'ucus') hudYaz(dt);
  };
  IHA.kamera = function (dt) {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const olc = P.olc, uz = (A.boy * 1.1 + 2.5) * olc * (P.olc < 0.5 ? 1.6 : 1), fx = -Math.sin(s.psi), fz = -Math.cos(s.psi);
    const hedef = new THREE.Vector3(s.x - fx * uz * 1.6, s.y + uz * 0.45 + Math.max(0, -s.gam) * uz * 0.3, s.z - fz * uz * 1.6);
    const yer = typeof zeminY === 'function' ? zeminY(hedef.x, hedef.z, hedef.y + 0.5) : 0; hedef.y = Math.max(hedef.y, yer + uz * 0.2);
    const bak = new THREE.Vector3(s.x + fx * uz * 1.2, s.y + Math.sin(s.gam) * uz * 0.8, s.z + fz * uz * 1.2);
    if (faz === 'bitti') { hedef.set(s.x - fx * uz * 1.3 + uz * 0.8, s.y + uz * 0.7, s.z - fz * uz * 1.3); bak.set(s.x, s.y, s.z); }
    const k = ilkKare ? 1 : 1 - Math.exp(-dt * 4), k2 = ilkKare ? 1 : 1 - Math.exp(-dt * 6);
    kamP.lerp(hedef, k); kamH.lerp(bak, k2); ilkKare = false;
    kamera.position.copy(kamP); kamera.lookAt(kamH);
    kamera.fov = 62 + Math.min(14, Math.max(0, s.V / (A.v * P.hk) - 0.8) * 10);
    kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  IHA.figurPoz = () => (IHA.aktif && model ? model.position : null);
  const kmh = () => Math.round(s.V / (A.v * P.hk) * A.seyirKmh);
  function hudYaz(dt) {
    const alt = s.yerde ? 0 : (s.altY || 0);
    $('ihHiz').textContent = kmh() + ' km/s';
    $('ihYuk').textContent = Math.max(0, Math.round(alt * P.gercekM)) + ' m';
    $('ihGaz').style.width = Math.round(s.gaz * 100) + '%';
    const vSt = A.vStall * P.hk, vK = A.vKalk * P.hk;
    $('ihHizCubuk').style.width = Math.max(3, Math.min(100, s.V / (A.vMaks * P.hk) * 100)) + '%';
    $('ihHizCubuk').classList.toggle('dikkat', !s.yerde && s.V < vSt * 1.12);
    ipucuT -= dt; if (ipucuT > 0) return; ipucuT = 0.25;
    let ip = '';
    if (s.yerde && inisV === 0) ip = s.gaz < 0.6 ? 'W ile gazı aç (tam gaz).' : s.V < vK ? `Hızlanıyor: kalkış hızı ${Math.round(vK / (A.v * P.hk) * A.seyirKmh)} km/s.` : 'Kalkış hızı! ↓ ile burnu kaldır.';
    else if (s.yerde) ip = 'S ile gazı kes, araç dursun.';
    else if (s.V < vSt * 1.12) ip = 'Hız çok düştü: burnu indir (↑) ve gaz ver (W)!';
    else if (s.menzil) ip = 'Menzil sınırı: kumanda bağlantısı zayıflıyor, haritaya geri dön!';
    else if (alt < 4 * P.olc / 0.15 && sure > 5) ip = 'Alçaktasın: inişse kanatları düz tut, burnu hafif kaldır.';
    else ip = rotaYazi;
    $('ihIpucu').textContent = ip;
  }

  /* ---------------- başlat / bitir ---------------- */
  let gorsel = null;
  function modelKoy(id) {
    if (gorsel) { gorsel.parent && gorsel.parent.remove(gorsel); gorsel = null; }
    model = gorsel = modelYap(id, P.olc); sahne.add(model);
  }
  // nereden: 'pist' (meydan pistinin başı) ya da 'gemi' (TCG Anadolu güvertesinin kıçı)
  IHA.baslat = function (id, nereden) {
    if (typeof uc === 'undefined' || !uc || durum !== 'ucus') return;
    if (!acikMi(id)) { if (typeof bildir === 'function') bildir(ARAC[id].ad + ' için yetkin yok: ' + KOSUL[id].yazi + '.', 4000); return; }
    P = profil(); A = Object.assign({ id }, ARAC[id]); MD = MEYDANLAR[0] || null;
    const AN = anadolu();
    if (nereden === 'gemi' && (!AN || !A.gemi)) nereden = 'pist';
    if (nereden === 'pist' && !MD) return;
    modelKoy(id); izgaraKur();
    s.V = 0; s.gam = 0; s.phi = 0; s.gaz = 0; s.yerde = true; s.rampa = 0; inisV = 0; sure = 0;
    if (nereden === 'gemi') {
      const lz = AN.serit != null ? AN.serit : 0.2, lx = -AN.L * 0.42, w = AN.dunya(lx, lz);   // kıçtan, iskele tarafındaki kalkış şeridinin başından
      s.x = w.x; s.z = w.z; s.psi = AN.baslik(); s.gemi = true; s.glVar = false; const d = AN.yuzey(lx, lz); s.y = (d ? d.h : AN.H) + model.userData.yer;
      rotaYazi = 'Güverte kısa: tam gaz ver, rampadan uçarken burnu kaldır.';
    } else {
      const u0 = -MD.L / 2 + 4 * P.olc / 0.15, w = pistDunya(MD, u0, 0);
      s.x = w.x; s.z = w.z; s.psi = MD.yon; s.gemi = false; s.y = MD.y + model.userData.yer;
      rotaYazi = IST() && A.gemi ? 'TCG Anadolu Boğaz\'da seyrediyor: bul ve güvertesine in (yavaş ve düz).' : 'Meydanın üstünde tur at, sonra pist ekseninden yaklaşıp in.';
    }
    faz = 'ucus'; ilkKare = true; IHA.aktif = true; sonuc = null;
    document.body.classList.add('iha');
    $('ihKart').hidden = true; $('ihSonuc').hidden = true; $('ihHud').hidden = false; $('ihAd').textContent = A.ad;
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0;
    if (typeof bildir === 'function') bildir(A.ad + ' hazır. W ile gaz ver, kalkış hızında ↓ ile burnu kaldır.', 3600);
  };
  IHA.bitir = function (sessiz) {
    if (!IHA.aktif) return;
    IHA.aktif = false; faz = null;
    if (gorsel) { gorsel.parent && gorsel.parent.remove(gorsel); gorsel = model = null; }
    $('ihHud').hidden = true; $('ihSonuc').hidden = true;
    document.body.classList.remove('iha');
    if (sessiz || typeof dronuKoy !== 'function') return;
    const Md = MEYDANLAR[0];
    if (Md && Md.halka) dronuKoy(Md.halka.x, Md.y + (typeof fz !== 'undefined' && fz ? fz.ayak : 0.05) + 0.03, Md.halka.z, Md.yon, 'Dronuna döndün: İHA meydanındasın.');
  };
  IHA._durum = () => ({ s, faz, sonuc, sonNe, A, sure, inisV, MD: MEYDANLAR[0] });

  /* ---------------- hangar kartı ----------------
     Meydandaki altın halkaya ya da TCG Anadolu'nun güvertesine konan dron kartı açar. */
  let soruldu = false, kartYer = 'pist';
  function kartDoldur() {
    BELGE = belgeOku();
    const gemiden = kartYer === 'gemi';
    $('ihKartBas').textContent = gemiden ? 'TCG Anadolu: uçuş güvertesi' : (MEYDANLAR[0] ? MEYDANLAR[0].ad : 'İHA meydanı');
    $('ihKartGiris').textContent = gemiden ? 'Türk donanmasının en büyük gemisindesin (232 m). Gemiden yalnız kısa güverte için yapılan araçlar kalkar.'
      : 'Görevleri başardıkça İHA pilot belgen genişler ve yeni araçlar açılır. Açık bir araçla pistten kalk, uç ve piste in.';
    if (yonetici()) $('ihKartGiris').textContent += ' Yönetici: bu cihazda bütün araçlar açık; öğrencilerde görev kilidi sürüyor.';
    const L = $('ihListe'); L.innerHTML = '';
    for (const id of SIRA) {
      const a = ARAC[id], acik = acikMi(id), [n, t] = KOSUL[id].ilerle(), uygun = !gemiden || a.gemi;
      const li = document.createElement('li'); li.className = acik ? 'acik' : 'kilit';
      li.innerHTML = `<div class="ih-bas"><b>${a.ad}</b> <span>${a.sinif}</span></div>
<div class="ih-olcu">Boy ${String(a.boy).replace('.', ',')} m · kanat ${a.kanat} m · seyir ${a.seyirKmh} km/s · en çok ${a.maksKmh.toLocaleString('tr-TR')} km/s</div>
<div class="ih-bilgi">${a.bilgi}</div>
<div class="ih-kosul">${acik ? (yonetici() && n < t ? 'Yönetici: açık. Öğrenciler için: ' + KOSUL[id].yazi + '.' : 'Uçurma yetkin var.') : 'Yetki için: ' + KOSUL[id].yazi + ` (${n}/${t})`}</div>`;
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = !acik ? 'Kilitli' : !uygun ? 'Gemiden kalkamaz' : gemiden ? 'Güverteden kalk' : 'Pistten kalk';
      b.disabled = !acik || !uygun; b.addEventListener('click', () => IHA.baslat(id, gemiden ? 'gemi' : 'pist'));
      li.appendChild(b); L.appendChild(li);
    }
    const G = Object.values(BELGE.gorev); $('ihGorevler').textContent = G.length ? 'Başardığın görevler: ' + G.join(', ') + '.' : 'Henüz başarılı görev yok. Görevler menüsünden bir görev seç ve bitir.';
  }
  IHA.kartAc = function (yer) { kartYer = yer || 'pist'; kartDoldur(); $('ihKart').hidden = false; $('ihSor').hidden = true; };
  IHA.kartKapat = function () { $('ihKart').hidden = true; };
  function dronYavas() { return typeof uc !== 'undefined' && uc && uc.hiz && uc.hiz.length() < 1.2; }
  /* TCG Anadolu'nun güvertesinde park etmiş araçlar (kanatları katlı iki TB3 ve bir Kızılelma, sancakta adanın kıçında);
     eskiden gemi modelinde birkaç kutuydu. Araç modellerinden kurulur, tek çizimde birleşir, gemiyle birlikte gider. */
  let PARK = null, IST_I = null;
  function parkGuncelle() {
    const AN = anadolu(); if (!AN || typeof sahne === 'undefined' || !sahne) return;
    if (!PARK) {
      const g = new THREE.Group(), o = profil().olc;
      for (const [id, kat, lx, lz, ry] of [['tb3', true, -14.6, 1.55, -PI / 2 + 0.6], ['tb3', true, -12.55, 1.55, -PI / 2 + 0.6], ['kizilelma', false, -8.7, 1.45, -PI / 2 + 0.35]]) {
        const m = modelYap(id, o, kat); m.position.set(lx, AN.H + m.userData.yer, lz); m.rotation.y = ry; g.add(m);
      }
      const mz = malzKur(); g.traverse((k) => { if (k.isMesh && (k.material === mz.bulanik || k.material === mz.alev)) k.userData.ayri = true; });
      PARK = IST_I && IST_I.birlestir ? IST_I.birlestir(g, false) : g; sahne.add(PARK);
    }
    const t = AN.t; PARK.position.set(t.x, t.py || 0.05, t.z); PARK.rotation.y = t.yaw;
  }
  IHA.her = function (dt, p) {
    if (IST()) parkGuncelle();
    if (IHA.aktif || !p || typeof durum === 'undefined' || durum !== 'ucus') return;
    if (HALKA) HALKA.material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / 300);
    const Md = MEYDANLAR[0];
    let yer = null;
    if (Md && Md.halka && Math.hypot(p.x - Md.halka.x, p.z - Md.halka.z) < Md.halka.r * 1.3 && p.y < Md.y + 3 * Md.olc / 0.15) yer = 'pist';
    const AN = anadolu();
    if (!yer && AN && uc && uc.yerde) { const l = AN.yerel(p.x, p.z), d = AN.yuzey(l.lx, l.lz); if (d && Math.abs(p.y - d.h) < 1.2) yer = 'gemi'; }
    const yakin = yer && dronYavas();
    if (yakin && !soruldu) { soruldu = true; kartYer = yer; $('ihSorYazi').textContent = yer === 'gemi' ? 'TCG Anadolu\'dan İHA kaldırmak ister misin?' : 'İHA hangarına girmek ister misin?'; $('ihSor').hidden = false; }
    if (!yer && soruldu) { soruldu = false; $('ihSor').hidden = true; $('ihKart').hidden = true; }
  };
  IHA.sor = () => soruldu;
  IHA.dugmeA = function () {   // oyun kolu A / tuş H
    if (IHA.aktif) { if (faz === 'bitti') { IHA.baslat(A.id, kartYer); return true; } return true; }
    if (!$('ihKart').hidden) return false;
    if (soruldu) { IHA.kartAc(kartYer); return true; }
    return false;
  };

  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#ihSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(10,18,28,.9);color:#fff;border-left:3px solid #c8102e;padding:10px 14px;font:600 15px/1.3 inherit;z-index:30}
#ihSor button,#ihKart button,#ihSonuc button{padding:9px 14px;background:#f2c14e;color:#1b1406;border:0;font:700 14px/1.2 inherit;cursor:pointer;border-radius:3px}
#ihKart button:disabled{background:#2a3644;color:#9aa6b2;cursor:default}
#ihKart button.ikinci,#ihSonuc button.ikinci{background:#16222e;color:#fff;border:1px solid #2d3e50}
#ihKart,#ihSonuc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 40px);overflow:auto;background:#0b131b;color:#fff;border-left:3px solid #c8102e;padding:16px 18px;font:14.5px/1.45 inherit;z-index:31}
#ihKart h3,#ihSonuc h3{margin:0 0 6px;font-size:19px}
#ihKart p,#ihSonuc p{margin:0 0 9px}
#ihListe{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:8px}
#ihListe li{background:#121e29;padding:9px 11px;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}
#ihListe li>div{grid-column:1}
#ihListe li>button{grid-column:2;grid-row:1/span 4}
#ihListe li.kilit{opacity:.78}
#ihListe .ih-bas span{font-size:12px;color:#f2d58e;margin-left:4px}
#ihListe .ih-olcu{font-size:12.5px;color:#9fb3c6}
#ihListe .ih-bilgi{font-size:13px}
#ihListe .ih-kosul{font-size:12.5px;color:#f2d58e}
#ihGorevler{font-size:12.5px;opacity:.75}
#ihHud{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));display:grid;grid-template-columns:auto auto auto auto;gap:4px 14px;align-items:center;background:rgba(10,18,28,.85);color:#fff;padding:8px 14px;font:700 15px/1.2 inherit;z-index:30;border-bottom:2px solid #c8102e}
#ihHud small{display:block;font-weight:400;opacity:.7;font-size:11.5px}
#ihHud .ih-cubuk{width:86px;height:6px;background:#2d3e50;position:relative}
#ihHud .ih-cubuk i{position:absolute;left:0;top:0;bottom:0;background:#f2c14e;width:0}
#ihHud .ih-cubuk i.dikkat{background:#e0533f}
#ihIpucu{grid-column:1/-1;text-align:center;color:#f2d58e;font-size:13px}
#ihIpucu:empty{display:none}
#ihSonuc.iyi{border-left-color:#3fbf6f}
.ih-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#ihSor[hidden],#ihKart[hidden],#ihSonuc[hidden],#ihHud[hidden]{display:none}
body.iha #gazG,body.iha #kasifKart,body.iha #gorevP,body.iha #fizikP,body.iha #telem,body.iha #ok,body.iha #bOto{display:none!important}
@media (max-width:700px){#ihHud{grid-template-columns:auto auto;font-size:13px}#ihKart,#ihSonuc{font-size:13.5px}#ihListe li{grid-template-columns:1fr}#ihListe li>button{grid-column:1;grid-row:auto;justify-self:start}}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="ihSor" hidden role="dialog" aria-label="İHA"><span id="ihSorYazi">İHA hangarına girmek ister misin?</span><button type="button" id="ihSorEvet">Evet (H)</button></div>`);
    yap(`<div id="ihKart" hidden role="dialog" aria-labelledby="ihKartBas"><h3 id="ihKartBas">İHA meydanı</h3><p id="ihKartGiris"></p>
<ul id="ihListe"></ul>
<p><b>Kumanda:</b> W/S gaz · ↓ burnu kaldır, ↑ burnu indir · ← → yatış ve dönüş · A/D dümen. Pistte hızlan, kalkış hızında ↓ ile kalk. İnişte yavaşla, kanatları düz tut, pist ekseninden gel.</p>
<p id="ihGorevler"></p>
<div class="ih-dugmeler"><button type="button" class="ikinci" id="ihVazgec">Kapat</button></div></div>`);
    yap(`<div id="ihHud" hidden><div><small>Araç</small><span id="ihAd">–</span></div><div><small>Hız</small><span id="ihHiz">–</span><div class="ih-cubuk"><i id="ihHizCubuk"></i></div></div><div><small>Yükseklik</small><span id="ihYuk">–</span></div><div><small>Gaz</small><div class="ih-cubuk"><i id="ihGaz"></i></div></div><div id="ihIpucu"></div></div>`);
    yap(`<div id="ihSonuc" hidden role="dialog" aria-labelledby="ihSonBas"><h3 id="ihSonBas"></h3><p id="ihSonMetin"></p><div class="ih-dugmeler"><button type="button" id="ihTekrar">Tekrar dene</button><button type="button" class="ikinci" id="ihHangar">Hangara dön</button><button type="button" class="ikinci" id="ihDrona">Dronuna dön</button></div></div>`);
    $('ihSorEvet').addEventListener('click', () => IHA.kartAc(kartYer));
    $('ihVazgec').addEventListener('click', () => IHA.kartKapat());
    $('ihTekrar').addEventListener('click', () => IHA.baslat(A.id, sonuc === 'gemiye' || kartYer === 'gemi' ? 'gemi' : 'pist'));
    $('ihHangar').addEventListener('click', () => { IHA.bitir(); setTimeout(() => IHA.kartAc('pist'), 60); });
    $('ihDrona').addEventListener('click', () => IHA.bitir());
    if (window.OYKU) { OYKU.sar($('ihKart'), () => IHA.kartKapat(), 560); OYKU.sar($('ihSonuc'), () => IHA.bitir(), 560); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
})();
