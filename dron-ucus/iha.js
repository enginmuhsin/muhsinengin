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
  IHA.KOSUL = KOSUL;   // Pilot Karnesi (karne.js) "Nasıl açılır?" listesinde bu yolu da gösterir
  // Pilot Karnesi (karne.js): lisans da aracı açar (Bronz TB2, Gümüş TB3, Altın Akıncı, Elmas Kızılelma). Görev basamağıyla açılan araç kapanmaz.
  const lisansla = (id) => !!(window.KARNE && KARNE.ihaAcik && KARNE.ihaAcik(id));
  function acikMi(id) { if (yonetici()) return true; if (lisansla(id)) return true; const [a, b] = KOSUL[id].ilerle(); return a >= b; }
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
  /* boya dokusu (23 Ara 2026, sahip: "sadece maket gibi görünmesin"): açık gri boyada ince panel çizgileri, servis kapakları,
     perçin sıraları, gövde altında hafif kir; Kızılelma'da koyu gri radar emici boya ve testere dişli panel kenarları.
     Gövdede x: burundan kuyruğa, y: çevre (0,25 üst, 0,75 alt). Kanat ve kuyrukta metre başına yarım doku (2 m'de bir sinir). */
  function panelDoku(tur) {
    const koyu = tur === 'koyu' || tur === 'kanatKoyu', kanatMi = tur.startsWith('kanat'), W = kanatMi ? 512 : 1024, H = 512;
    return tuval(W, H, (x, w, h) => {
      x.fillStyle = koyu ? '#9aa2a9' : '#dfe2e5'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const cx = Math.random() * w, cy = Math.random() * h, r = 30 + Math.random() * 90, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); const a = (Math.random() * 0.05).toFixed(3); gr.addColorStop(0, Math.random() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
      const cz = koyu ? 'rgba(38,44,50,.42)' : 'rgba(64,72,80,.32)', perc = koyu ? 'rgba(30,34,38,.28)' : 'rgba(70,78,86,.25)';
      x.fillStyle = cz;
      const yatay = (y) => x.fillRect(4, y, w - 8, 2), dikey = (xx, y0 = 4, y1 = h - 4) => x.fillRect(xx, y0, 2, y1 - y0);
      if (!kanatMi) {
        for (const f of [0.07, 0.15, 0.26, 0.37, 0.49, 0.61, 0.72, 0.83, 0.92]) dikey(f * w);
        for (const c of [0.1, 0.4, 0.6, 0.9]) yatay(c * h);
        for (let i = 0; i < 16; i++) { const rx = (0.1 + Math.random() * 0.8) * w, ry = (0.15 + Math.random() * 0.7) * h, rw = 20 + Math.random() * 46, rh = 14 + Math.random() * 30; x.fillRect(rx, ry, rw, 1.5); x.fillRect(rx, ry + rh, rw, 1.5); x.fillRect(rx, ry, 1.5, rh); x.fillRect(rx + rw, ry, 1.5, rh + 1.5); }
        x.fillStyle = perc; for (const f of [0.07, 0.15, 0.26, 0.37, 0.49, 0.61, 0.72, 0.83, 0.92]) for (let y = 8; y < h - 8; y += 9) x.fillRect(f * w + 5, y, 1.5, 1.5);
        const kir = x.createLinearGradient(0, h * 0.55, 0, h * 0.95); kir.addColorStop(0, 'rgba(40,36,30,0)'); kir.addColorStop(0.5, 'rgba(40,36,30,.14)'); kir.addColorStop(1, 'rgba(40,36,30,0)'); x.fillStyle = kir; x.fillRect(0, h * 0.55, w, h * 0.4);
        if (koyu) { x.fillStyle = 'rgba(30,34,38,.35)'; for (const yy of [0.3, 0.7]) for (let xx = 30; xx < w - 30; xx += 24) { x.beginPath(); x.moveTo(xx, yy * h); x.lineTo(xx + 12, yy * h - 9); x.lineTo(xx + 24, yy * h); x.lineTo(xx + 24, yy * h + 2); x.lineTo(xx + 12, yy * h - 7); x.lineTo(xx, yy * h + 2); x.fill(); } }
      } else {
        for (let k = 1; k < 4; k++) dikey(k * w / 4);
        yatay(h * 0.22); yatay(h * 0.7);
        x.fillStyle = perc; for (let k = 0; k < 4; k++) for (let y = 6; y < h - 6; y += 10) x.fillRect(k * w / 4 + 6, y, 1.5, 1.5);
      }
    });
  }
  function malzKur() {
    if (M) return M;
    const env = typeof dronOrtamYap === 'function' ? (() => { try { return dronOrtamYap(); } catch (e) { return null; } })() : null;
    const kd = (tur) => { const d = panelDoku(tur); if (tur.startsWith('kanat')) { d.wrapS = d.wrapT = THREE.RepeatWrapping; d.repeat.set(0.5, 0.5); } return d; };
    const boya = (doku, o) => malz('#ffffff', Object.assign({ map: kd(doku), side: THREE.DoubleSide, roughness: 0.4, metalness: 0.22, envMap: env, envMapIntensity: 0.7 }, o || {}));
    M = { govde: boya('acik'), gri: boya('koyu', { metalness: 0.3, roughness: 0.48 }), kanat: boya('kanat'), kanatGri: boya('kanatKoyu', { metalness: 0.3, roughness: 0.48 }), bayrak: malz('#e30a17', { roughness: 0.6 }),
      metal: malz('#9da4aa', { metalness: 0.85, roughness: 0.28, envMap: env }), jant: malz('#c9ccce', { metalness: 0.7, roughness: 0.35, envMap: env }), sensor: malz('#2b3036', { metalness: 0.4, roughness: 0.35, envMap: env }),
      lens: malz('#0d1a2a', { metalness: 0.9, roughness: 0.08, envMap: env, envMapIntensity: 1.4 }), anten: malz('#e9ebec', { roughness: 0.6 }), egzoz: malz('#3a3430', { metalness: 0.75, roughness: 0.45, envMap: env }),
      bulanik: malz('#2a2d30', { transparent: true, opacity: 0.16, depthWrite: false }),
      koyu: malz('#3b4148'), cam: malz('#1d2731', { roughness: 0.12, metalness: 0.7, envMap: env, envMapIntensity: 1.2 }), pervane: malz('#222', { transparent: true, opacity: 0.55 }),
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
    const pos = [], idx = [], uv = [], z0 = ist[0][0], z1 = ist[ist.length - 1][0];
    for (const [z, w, yu, ya] of ist) for (let k = 0; k <= n; k++) {   // dikiş yerinde çift köşe: doku sarmasın
      const a = k / n * PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x = koseli ? w * Math.sign(c) * Math.pow(Math.abs(c), 0.45) : w * c, y = (s >= 0 ? yu : ya) * (koseli ? Math.sign(s) * Math.pow(Math.abs(s), 1.7) : s);
      pos.push(x, y, z); uv.push((z - z0) / (z1 - z0 || 1), 1 - k / n);
    }
    const N = n + 1;
    for (let i = 0; i + 1 < ist.length; i++) for (let k = 0; k < n; k++) { const a = i * N + k, b = i * N + k + 1, c = (i + 1) * N + k + 1, d = (i + 1) * N + k; idx.push(a, b, c, a, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const k = new THREE.Mesh(geo, m); g.add(k); return k;
  }
  // levha: dört köşeli ince yüzey (kuyruk, kanatçık); iki yüzü de görünür
  function levha(g, P, t, m) {
    const v = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = v(P[0], P[1]), w = v(P[0], P[3]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l * t / 2);
    const U = P.map((p) => [p[0] + n[0], p[1] + n[1], p[2] + n[2]]), A = P.map((p) => [p[0] - n[0], p[1] - n[1], p[2] - n[2]]);
    const Y = [[U[0], U[1], U[2], U[3]], [A[3], A[2], A[1], A[0]], [U[0], A[0], A[1], U[1]], [U[1], A[1], A[2], U[2]], [U[2], A[2], A[3], U[3]], [U[3], A[3], A[0], U[0]]], pos = [];
    for (const q of Y) pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    const ul = Math.hypot(...u) || 1, wl0 = w.map((q, i) => q - u[i] * (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (ul * ul)), wl = Math.hypot(...wl0) || 1, uv = [];
    for (let i = 0; i < pos.length; i += 3) { const d = [pos[i] - P[0][0], pos[i + 1] - P[0][1], pos[i + 2] - P[0][2]]; uv.push((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / ul, (d[0] * wl0[0] + d[1] * wl0[1] + d[2] * wl0[2]) / wl); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const k = new THREE.Mesh(geo, m.cift || m); g.add(k); return k;
  }
  // kanat: incelen dikdörtgen (kök veter, uç veter, açıklık), yan: +1 sağ, −1 sol; ince, uçlara doğru incelir
  function kanat(g, kok, uc, acik, x0, y, z0, yan, m, ok = 0, dihedral = 0, kal = 0.06) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(acik, ok); s.lineTo(acik, ok + uc); s.lineTo(0, kok); s.lineTo(0, 0);   // y → z: hücum kenarı önde (−z), ok geriye
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.03, kok * kal), bevelEnabled: false }); geo.rotateX(PI / 2);
    const k = new THREE.Mesh(geo, m); k.position.set(x0, y, z0); k.scale.x = yan; k.rotation.z = yan * dihedral; g.add(k); return k;
  }
  // hareketli kumanda yüzeyi: menteşe çizgisi a→b, yüzeyin arka köşeleri c, d (c b'nin, d a'nın arkasında). tur: kanatçık, irtifa,
  // ruddervator (ters V), dumen, kanard, elevon; s: taraf. Yüzey menteşe etrafında döner (gorselAdim).
  function yuzeyEkle(g, a, b, c, d, kal, m, tur, s) {
    const piv = new THREE.Group(), o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; piv.position.set(...o); g.add(piv);
    const yer = (p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
    levha(piv, [yer(a), yer(b), yer(c), yer(d)], kal, m);
    const e = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    (g.userData.yuzeyler || (g.userData.yuzeyler = [])).push({ piv, e, tur, s });
    return piv;
  }
  let PARLAK = null;
  function parlakDoku() { return PARLAK || (PARLAK = tuval(64, 64, (x, w, h) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); })); }
  // seyir ışığı: sol kanat ucu kırmızı, sağ yeşil, kuyruk beyaz; çakar: beyaz çift çakma (çarpışma önleme)
  function isik(g, x, y, z, renk, cakar, boy = 1) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.06 * boy, 8, 6), new THREE.MeshBasicMaterial({ color: renk })); k.position.set(x, y, z); g.add(k);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: renk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    sp.position.set(x, y, z); sp.scale.setScalar(0.9 * boy); sp.userData.ayri = true; k.userData.ayri = true; g.add(sp);
    (g.userData.isik || (g.userData.isik = [])).push({ sp, cakar, boy });
  }
  function seyirIsiklari(g, ux, uy, uz, kx, ky, kz) { isik(g, -ux, uy, uz, '#ff2a2a'); isik(g, ux, uy, uz, '#2aff5a'); isik(g, kx, ky, kz, '#ffffff', false, 0.8); isik(g, 0, ky * 0.3 + 0.1, kz * 0.4, '#ffffff', true, 1.1); g.userData.uclar = [new THREE.Vector3(-ux, uy, uz), new THREE.Vector3(ux, uy, uz)]; }
  // kamera topu (EO/IR): döner gövde, iki pencere
  function kameraTopu(g, r, x, y, z) { const m = malzKur(); silindir(g, r * 0.5, r * 0.6, r * 0.5, x, y + r * 0.7, z, m.sensor); kure(g, r, x, y, z, m.sensor); kure(g, r * 0.32, x - r * 0.35, y - r * 0.05, z - r * 0.85, m.lens); kure(g, r * 0.22, x + r * 0.38, y - r * 0.05, z - r * 0.88, m.lens); }
  function anten(g, x, y, z, h, ileri = 0.2) { const m = malzKur(); levha(g, [[x, y, z], [x, y, z + 0.18 * h], [x, y + h, z + 0.1 * h + ileri], [x, y + h, z + ileri]], 0.02, m.anten); }
  function pitot(g, x, y, z, L) { const m = malzKur(); silindir(g, 0.012, 0.012, L, x, y, z - L / 2, m.metal, PI / 2); }
  // kanadın dış arka kenarında kanatçıklar (kanat() ile aynı ölçüler): açıklığın %58–95'i, veterin arka %27'si
  function kanatcik(g, kok, uc, acik, x0, y, z0, m, ok = 0, dih = 0, s0 = 0.58, s1 = 0.95, oran = 0.27) {
    for (const s of [-1, 1]) {
      const p = (f, v) => { const vk = kok + (uc - kok) * f, zl = z0 + ok * f; return [s * (Math.abs(x0) + f * acik), y + f * acik * Math.sin(dih) + 0.006, zl + vk * v]; };
      yuzeyEkle(g, p(s0, 1 - oran), p(s1, 1 - oran), p(s1, 1), p(s0, 1), Math.max(0.03, kok * 0.05), m, 'kanatcik', s);
    }
  }
  // tekerlekler: burun + iki ana (dikme ve teker)
  // her bacak kendi menteşesinde: uçarken burun tekeri öne, ana tekerler arkaya katlanıp gövdeye girer
  function takim(g, zBurun, zAna, iz, h, r) {
    const T = new THREE.Group(); const m = malzKur(); T.userData.bacak = [];
    for (const [x, z, yon] of [[0, zBurun, -1], [-iz, zAna, 1], [iz, zAna, 1]]) {
      const b = new THREE.Group(); b.position.set(x, 0, z); b.userData.yon = yon; T.add(b); T.userData.bacak.push(b);
      silindir(b, 0.045 * h, 0.04 * h, h, 0, -h / 2, 0, m.metal || m.koyu); silindir(b, 0.07 * h, 0.07 * h, h * 0.3, 0, -h * 0.72, 0, m.koyu);   // dikme ve amortisör
      silindir(b, r, r, r * 0.7, 0, -h, 0, m.lastik, 0, PI / 2, 16); silindir(b, r * 0.55, r * 0.55, r * 0.74, 0, -h, 0, m.jant || m.gri, 0, PI / 2, 12);   // lastik ve jant
      kutu(b, 0.03 * h, h * 0.45, 0.25 * h, (x ? Math.sign(x) : 1) * 0.12 * h, -h * 0.35, yon * 0.12 * h, m.koyu);   // kapak
    }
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
      const r0 = zr0 + (zr1 - zr0) * 0.62, t0 = zt0 + (zt1 - zt0) * 0.62;
      levha(g, [[s * bx, by, zr0], [s * bx, by, r0], [0, ty, t0], [0, ty, zt0]], 0.06, m.kanat || m.govde);
      yuzeyEkle(g, [0, ty, t0], [s * bx, by, r0], [s * bx, by, zr1], [0, ty, zt1], 0.05, m.kanat || m.govde, 'ruddervator', s);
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
      kameraTopu(g, 0.18, 0, -0.42, -2.15);                                               // burun altı kamera topu (EO/IR)
      kure(g, 0.12, 0, 0.36, -2.3, m.govde, 1.4, 0.7, 2.4);                             // üstte anten çıkıntısı
      kanat(g, 0.85, 0.45, 5.95, 0.08, 0.38, -0.75, 1, m.kanat, 0.18, 0.035); kanat(g, 0.85, 0.45, 5.95, -0.08, 0.38, -0.75, -1, m.kanat, 0.18, 0.035);
      kanatcik(g, 0.85, 0.45, 5.95, 0.08, 0.38, -0.75, m.kanat, 0.18, 0.035);
      kirisKuyruk(g, m, 1.3, 0.32, -0.95, 3.15, 0.07, 1.25, 2.5, 3.2, 2.85, 3.25, 0.26);
      anten(g, 0, 0.4, -0.6, 0.28); anten(g, 0, 0.36, 0.5, 0.2); kure(g, 0.05, 0, -0.33, -1.2, m.anten, 1, 0.6, 1);   // GPS ve veri bağı antenleri
      pitot(g, 0.25, -0.05, -3.0, 0.5);
      seyirIsiklari(g, 6.0, 0.6, -0.4, 0, 1.28, 3.2);
      pervane(g, 0.82, 0, 0.02, 1.95, 2, m);
      g.userData.takim = takim(g, -2.2, 0.15, 0.75, 0.55, 0.16);
      return { g, kalinlik: 0.9, yer: 0.71 };
    },
    tb3(kat) {   // 8,35 m boy, 14 m kanat (katlanır), 2,6 m yükseklik; kat: kanatlar güvertede katlı
      const g = new THREE.Group(), m = malzKur();
      govdeYap(g, [[-4.2, 0.02, 0.02, 0.02], [-3.95, 0.24, 0.23, 0.25], [-3.45, 0.44, 0.47, 0.42], [-2.7, 0.55, 0.66, 0.5], [-1.7, 0.56, 0.64, 0.5], [-0.5, 0.51, 0.53, 0.45], [0.6, 0.42, 0.44, 0.37], [1.4, 0.29, 0.3, 0.25], [1.95, 0.15, 0.16, 0.13], [2.06, 0.02, 0.02, 0.02]], m.govde);
      kameraTopu(g, 0.22, 0, -0.52, -2.95);
      const yk = 0.5, kok = 1.05, ucv = 0.62;
      for (const s of [-1, 1]) {
        kanat(g, kok, 0.82, 3.2, s * 0.12, yk, -0.85, s, m.kanat, 0.08, 0.02);                                  // iç kanat
        const p = new THREE.Group(); p.position.set(s * 3.32, yk + 0.07, 0); g.add(p);                         // katlanma menteşesi
        kanat(p, 0.8, ucv, 3.55, 0, 0, -0.77, s, m.kanat, 0.08, 0.02);
        if (!kat) { const z0 = -0.77 + 0.8 * 0.72, zu = -0.77 + 0.08 + ucv * 0.72; yuzeyEkle(p, [s * 0.4, 0.008, z0 + 0.005], [s * 3.3, 0.008, zu], [s * 3.3, 0.008, -0.77 + 0.08 + ucv], [s * 0.4, 0.008, -0.77 + 0.8 - 0.005], 0.05, m.kanat, 'kanatcik', s); }
        else isik(p, s * 3.5, 0.02, -0.5, s < 0 ? '#ff2a2a' : '#2aff5a', false, 0.8);
        if (kat) p.rotation.z = s * PI * 0.47;
        kutu(g, 0.08, 0.1, 0.85, s * 3.32, yk + 0.06, -0.45, m.koyu);
      }
      kirisKuyruk(g, m, 1.55, 0.45, -1.0, 4.05, 0.085, 1.65, 3.25, 4.0, 3.65, 4.1, 0.3);
      pervane(g, 0.98, 0, 0.04, 2.16, 3, m, m.kirmizi);
      kutu(g, 0.05, 0.06, 1.2, 0, -0.42, 2.5, m.metal, 0.25);                                                  // iniş kancası
      anten(g, 0, 0.62, -1.6, 0.3); anten(g, 0, 0.5, 0.4, 0.22); pitot(g, 0.3, -0.1, -3.9, 0.55);
      if (!kat) { isik(g, -7.0, 0.62, -0.3, '#ff2a2a'); isik(g, 7.0, 0.62, -0.3, '#2aff5a'); g.userData.uclar = [new THREE.Vector3(-7, 0.62, -0.3), new THREE.Vector3(7, 0.62, -0.3)]; }
      isik(g, 0, 1.68, 4.05, '#ffffff', false, 0.8); isik(g, 0, 0.66, 0.2, '#ffffff', true, 1.1);
      g.userData.takim = takim(g, -2.85, 0.3, 0.95, 0.65, 0.2);
      return { g, kalinlik: 1.1, yer: 0.85 };
    },
    akinci() {   // 12,2 m boy, 20 m kanat, 4,1 m yükseklik
      const g = new THREE.Group(), m = malzKur();
      govdeYap(g, [[-6.1, 0.02, 0.02, 0.02], [-5.85, 0.33, 0.3, 0.36], [-5.25, 0.6, 0.58, 0.62], [-4.2, 0.72, 0.76, 0.7], [-2.5, 0.76, 0.82, 0.72], [0, 0.73, 0.78, 0.68], [2.5, 0.6, 0.62, 0.52], [4.5, 0.41, 0.42, 0.34], [5.8, 0.2, 0.2, 0.18], [6.1, 0.03, 0.03, 0.03]], m.govde);
      kameraTopu(g, 0.34, 0, -0.82, -4.1);                                               // kamera topu (ASELFLIR)
      kure(g, 0.5, 0, 0.66, -2.6, m.govde, 1.1, 0.45, 2.3);                            // uydu anteni çıkıntısı
      for (const s of [-1, 1]) {
        kanat(g, 2.0, 0.95, 9.2, s * 0.6, 0.42, -1.2, s, m.kanat, 0.5, 0.06);
        const ux = s * 9.75, uy = 0.42 + 9.15 * Math.tan(0.06);                         // yukarı kıvrık kanat ucu
        levha(g, [[ux, uy, -0.7], [ux, uy, 0.25], [ux + s * 0.35, uy + 0.95, 0.35], [ux + s * 0.35, uy + 0.95, -0.15]], 0.05, m.kanat);
        isik(g, ux + s * 0.05, uy + 0.05, -0.65, s < 0 ? '#ff2a2a' : '#2aff5a');
        silindir(g, 0.07, 0.05, 0.4, s * 2.9 + s * 0.3, 0.05, 0.3, m.egzoz, PI / 2 - 0.3, 0, 10);   // turboprop egzoz borusu
        kure(g, 0.2, s * 2.9, -0.28, -2.2, m.koyu, 0.8, 0.5, 1.4);                              // yağ soğutucu ağzı
        govdeYap(g, [[-3.2, 0.02, 0.02, 0.02], [-3.0, 0.24, 0.24, 0.24], [-2.5, 0.36, 0.38, 0.36], [-0.6, 0.38, 0.4, 0.38], [0.5, 0.25, 0.2, 0.3], [0.9, 0.04, 0.04, 0.04]], m.govde, false, 12).position.set(s * 2.9, 0.0, 0);   // motor naseli
        kutu(g, 0.18, 0.35, 1.6, s * 2.9, 0.28, -0.6, m.govde);                         // pilon
        pervane(g, 1.3, s * 2.9, 0.0, -3.3, 3, m);
        levha(g, [[s * 0.25, 0.1, 4.55], [s * 0.25, 0.1, 5.3], [s * 2.75, -0.85, 5.7], [s * 2.75, -0.85, 5.35]], 0.06, m.kanat);   // aşağı eğik yatay kuyruk
        yuzeyEkle(g, [s * 0.25, 0.1, 5.3], [s * 2.75, -0.85, 5.7], [s * 2.75, -0.85, 5.95], [s * 0.25, 0.1, 5.75], 0.05, m.kanat, 'irtifa', s);
      }
      levha(g, [[0, 0.55, 3.9], [0, 0.4, 5.3], [0, 2.45, 5.75], [0, 2.45, 5.35]], 0.08, m.kanat);   // dikey kuyruk
      yuzeyEkle(g, [0, 0.4, 5.3], [0, 2.45, 5.75], [0, 2.45, 6.15], [0, 0.4, 5.85], 0.07, m.kanat, 'dumen', 1);
      for (const s of [-1, 1]) bayrakKoy(g, 0.4, [0, 1.45, 5.05], [s, 0, 0], 0.06);
      kanatcik(g, 2.0, 0.95, 9.2, 0.6, 0.42, -1.2, m.kanat, 0.5, 0.06);
      anten(g, 0, 0.8, -1.2, 0.35); anten(g, 0, 0.7, 1.6, 0.3); anten(g, 0, -0.68, 0.8, -0.25); pitot(g, 0.45, 0, -5.6, 0.7);
      isik(g, 0, 2.5, 6.0, '#ffffff', false, 1); isik(g, 0, 0.83, -0.5, '#ffffff', true, 1.3); isik(g, 0, -0.72, 0.5, '#ff3030', true, 1.1);
      g.userData.uclar = [new THREE.Vector3(-10.1, 1.5, 0.2), new THREE.Vector3(10.1, 1.5, 0.2)];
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
        yuzeyEkle(g, [s * 0.95, 0.12, -2.9], [s * 2.75, 0.12, -2.25], [s * 2.75, 0.12, -2.05], [s * 0.95, 0.12, -2.25], 0.07, m.kanatGri, 'kanard', s);   // tümü hareketli kanard (arka yarısı)
        levha(g, [[s * 0.95, 0.12, -3.7], [s * 2.75, 0.12, -2.45], [s * 2.75, 0.12, -2.25], [s * 0.95, 0.12, -2.9]], 0.07, m.kanatGri);
        levha(g, [[s * 1.3, 0.05, -1.3], [s * 5.0, 0.05, 3.4], [s * 5.0, 0.05, 3.85], [s * 1.3, 0.05, 4.15]], 0.12, m.kanatGri);       // kırık delta kanat
        yuzeyEkle(g, [s * 1.3, 0.05, 4.15], [s * 5.0, 0.05, 3.85], [s * 5.0, 0.05, 4.45], [s * 1.3, 0.05, 4.9], 0.1, m.kanatGri, 'elevon', s);
        levha(g, [[s * 0.85, 0.55, 3.6], [s * 0.85, 0.55, 5.6], [s * 1.7, 2.35, 6.2], [s * 1.7, 2.35, 5.55]], 0.08, m.kanatGri);    // dışa yatık dikey kuyruk
        yuzeyEkle(g, [s * 0.85, 0.55, 5.6], [s * 1.7, 2.35, 6.2], [s * 1.7, 2.35, 6.75], [s * 0.85, 0.55, 6.25], 0.07, m.kanatGri, 'dumen', s);
        isik(g, s * 5.02, 0.07, 3.6, s < 0 ? '#ff2a2a' : '#2aff5a');
      }
      for (const s of [-1, 1]) bayrakKoy(g, 0.42, [s * 1.27, 1.45, 5.55], [s * 1.8, -0.85, 0], 0.06);
      silindir(g, 0.5, 0.56, 0.5, 0, 0.0, 7.15, m.egzoz, PI / 2, 0, 16);                    // egzoz lülesi
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; kutu(g, 0.22, 0.03, 0.5, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 7.55, m.egzoz, 0, 0, a + PI / 2); }   // lüle yaprakları
      silindir(g, 0.42, 0.42, 0.05, 0, 0, 7.42, malz('#1a1410', { emissive: '#ff6a20', emissiveIntensity: 0.4 }), PI / 2, 0, 16).userData.ici = 1;   // türbin ağzı
      // art yakıcı: içte mavi-beyaz çekirdek, dışta turuncu alev, şok elmasları, lülede ışıma
      const alevM = (renk, op) => new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
      const dis = silindir(g, 0.44, 0.08, 3.2, 0, 0, 9.05, alevM('#ff8a2a', 0.55), -PI / 2, 0, 16); dis.userData.alev = 'dis'; dis.visible = false;
      const ic = silindir(g, 0.3, 0.04, 1.9, 0, 0, 8.4, alevM('#bcd8ff', 0.75), -PI / 2, 0, 16); ic.userData.alev = 'ic'; ic.visible = false;
      for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#ffd9a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 })); sp.position.set(0, 0, 7.9 + k * 0.62); sp.scale.setScalar(0.55 - k * 0.08); sp.userData.alev = 'elmas'; sp.userData.ayri = true; sp.visible = false; g.add(sp); }
      { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#ff9a4a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); sp.position.set(0, 0, 7.6); sp.scale.setScalar(2.4); sp.userData.alev = 'isima'; sp.userData.ayri = true; sp.visible = false; g.add(sp); }
      g.userData.egzoz = [new THREE.Vector3(0, 0, 7.6)];
      pitot(g, 0, 0, -7.35, 0.6); anten(g, 0, 0.7, 0.5, 0.25); anten(g, 0, -0.5, 1.5, -0.2);
      isik(g, 0, 0.75, 2.0, '#ffffff', true, 1.1); isik(g, 0, -0.52, 1.0, '#ff3030', true, 1);
      g.userData.uclar = [new THREE.Vector3(-5.0, 0.05, 4.0), new THREE.Vector3(5.0, 0.05, 4.0)];
      g.userData.takim = takim(g, -4.8, 1.6, 1.5, 0.9, 0.3);
      return { g, kalinlik: 1.6, yer: 1.2 };
    },
  };
  // haritaya göre ölçeklenmiş model (dış grup: konum ve açılar; iç grup: model); kat: TB3'ün kanatları katlı (güvertede park)
  function modelYap(id, olc, kat) {
    const r = YAP[id](kat), d = new THREE.Group(); r.g.scale.setScalar(olc); d.add(r.g);
    const BURUN = { tb2: [0, 0.12, -3.42], tb3: [0, 0.14, -4.36], akinci: [0, 0.22, -6.28], kizilelma: [0, 0.26, -7.6] };   // burun kamerasının yeri (model metresi)
    d.userData = { ic: r.g, kalinlik: r.kalinlik * olc, takim: r.g.userData.takim, yer: r.yer * olc, burun: new THREE.Vector3(...BURUN[id]), yuzeyler: r.g.userData.yuzeyler || [], isik: r.g.userData.isik || [], uclar: r.g.userData.uclar, egzoz: r.g.userData.egzoz };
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
  function apronda(x, z) { for (const Md of MEYDANLAR) { if (Md.sade) continue; const p = pistYerel(Md, x, z); if (p.u > -Md.L * 0.32 && p.u < Md.L * 0.12 && p.v > Md.W * 0.5 && p.v < Md.W * 0.5 + Md.L * 0.2) return Md; } return null; }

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
      for (const [a, b] of [[0.13, 0.32], [0.68, 0.87]]) for (let i = 0; i < 46; i++) {   // dokunma bölgesinde lastik izleri
        const u = w * (a + Math.random() * (b - a)), v = h * (0.36 + Math.random() * 0.28), l = w * (0.01 + Math.random() * 0.035);
        x.fillStyle = `rgba(14,14,14,${(0.08 + Math.random() * 0.12).toFixed(2)})`; x.fillRect(u, v, l, h * (0.012 + Math.random() * 0.02)); }
      x.fillStyle = '#f2f2ee';
      x.fillRect(0, h * 0.06, w, h * 0.025); x.fillRect(0, h * 0.915, w, h * 0.025);      // kenar çizgileri
      for (const u of [0.25, 0.75]) for (const v of [0.24, 0.66]) x.fillRect(w * u - w * 0.03, h * v, w * 0.06, h * 0.1);   // nişan noktası (iki kalın şerit)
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
  IHA.kur = function (I, sahne, KUTULAR, ikinci) {   // ikinci: uçarken eklenen ek pist (Kanal İstanbul); hangar kartı ve kalkış ilk meydanda kalır
    if (!ikinci) IST_I = I;
    if (yonDuyuru && typeof bildir === 'function') { const y = yonDuyuru; yonDuyuru = null; setTimeout(() => bildir(y, 6000), 1800); }
    if (I && I.DONEM) return;
    if (!MEYDANLAR.length) { const Md = meydanTanim(); Md.y = 0; MEYDANLAR.push(Md); }
    const Md = MEYDANLAR[ikinci || 0], s = Md.olc < 0.5 ? 1.5 : 7;   // s: meydan yapılarının ölçeği (İstanbul maketinde 1,5; Kazan'da gerçeğe yakın 7: 36 m hangar, 50 m kule)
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
    if (!ikinci) SIRA.forEach((id, i) => {
      const md = modelYap(id, Md.olc); const u = -Md.L * 0.27 + i * apronL * 0.22, v = Md.W / 2 + apronW * 0.55, p = yerel(u, v);
      md.position.set(p.x, md.userData.yer, p.z); md.rotation.y = PI / 2; g.add(md); md.traverse((k) => { if (k.isSprite) k.material.opacity = 0.35; });
    });
    // PAPI ve yaklaşma ışıkları (23 Ara 2026): her iki pist başında, inen aracın solunda nişan noktası hizasında dört ışık
    // (içten dışa 3,5°, 3,17°, 2,83°, 2,5° üstünden bakana beyaz, altından bakana kırmızı: doğru süzülüşte 2 kırmızı 2 beyaz).
    // Pistin önünde merkez hattında beş sıra beyaz yaklaşma ışığı; gece bir "tavşan" ışığı piste doğru koşar.
    if (!ikinci) { PAPI = []; ALS = []; }
    { const ys = (x, z) => (I && I.zemin ? Math.max(I.zemin(x, z).y, Md.y - 6) : Md.y) - Md.y;
      for (const uc of [-1, 1]) {
        const uA = uc * (Md.L / 2 - Md.L * 0.25), vY = uc * (Md.W / 2 + 1.4 * s), fx = -Math.sin(Md.yon) * -uc, fz = -Math.cos(Md.yon) * -uc;   // inen araç uc=-1'de +u yönünde gelir
        const isk = [];
        for (let k = 0; k < 4; k++) {
          const p = yerel(uA, vY + uc * k * 0.55 * s), mt = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
          kutu(g, 0.35 * s, 0.22 * s, 0.25 * s, p.x, 0.15 * s, p.z, malz('#d9d9d4')); const yuz = kutu(g, 0.3 * s, 0.14 * s, 0.03 * s, p.x, 0.16 * s, p.z - uc * 0.14 * s, mt); void yuz;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#ff2a1a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
          sp.position.set(p.x, 0.17 * s, p.z - uc * 0.2 * s); sp.scale.setScalar(0.9 * s); g.add(sp); isk.push({ mt, sp });
        }
        const w = pistDunya(Md, uA, vY);
        PAPI.push({ x: w.x, z: w.z, y: Md.y + 0.16 * s, fx, fz, menzil: Md.L * 3, isk });
        // yaklaşma ışıkları
        const igeo = new THREE.SphereGeometry(0.08 * s, 6, 4), imat = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff2c0', emissiveIntensity: 0.7 }), O = new THREE.Object3D(), say = 5 * 7 + 5;
        const ii = new THREE.InstancedMesh(igeo, imat, say); let n = 0;
        for (let r = 1; r <= 5; r++) { const u = uc * (Md.L / 2 + r * 4.5 * s), pp = pistDunya(Md, u, 0), h = ys(pp.x, pp.z);
          for (let k = -3; k <= 3; k++) { const q = yerel(u, k * 0.6 * s * (r === 3 ? 2 : 1)); O.position.set(q.x, h + 0.25 * s, q.z); O.updateMatrix(); ii.setMatrixAt(n++, O.matrix); }
          const q = yerel(u, 0); O.position.set(q.x, h + 0.12 * s, q.z); O.scale.set(1, 1, 1); O.updateMatrix(); ii.setMatrixAt(n++, O.matrix); }
        ii.count = n; g.add(ii); if (I && I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([imat, 3]);
        const tav = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#ffffff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); tav.scale.setScalar(2.2 * s); g.add(tav);
        ALS.push({ tav, uc, ys, s, Md, yerel });
      }
      // taksi yolu orta çizgisi (sarı) ve bekleme noktası çizgileri, apronda park yeri çizgileri
      const sari = new THREE.MeshBasicMaterial({ color: '#e2b52c', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      for (const u of [-Md.L * 0.28, Md.L * 0.06]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * s, 0.06 * s), sari); c.rotation.x = -PI / 2; const q = yerel(u, Md.W / 2 + 0.6 * s); c.position.set(q.x, 0.03 * yk, q.z); g.add(c);
        for (const dv of [0.15, 0.3]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.04 * s, apronW * 0.18), sari); h.rotation.x = -PI / 2; const q2 = yerel(u, Md.W / 2 + dv * s); h.position.set(q2.x, 0.031 * yk, q2.z); h.rotation.z = PI / 2; g.add(h); } }
      for (let i = 0; i < 4; i++) { const u = -Md.L * 0.27 + i * apronL * 0.22, q = yerel(u, Md.W / 2 + apronW * 0.55), c = new THREE.Mesh(new THREE.PlaneGeometry(apronW * 0.5, 0.05 * s), sari); c.rotation.x = -PI / 2; c.rotation.z = PI / 2; c.position.set(q.x, 0.03 * yk, q.z); g.add(c); }
    }
    // hangar kartı halkası (apron başında)
    if (!ikinci) { const p = pistDunya(Md, Md.L * 0.06, Md.W / 2 + apronW * 0.5);
      const hr = Md.olc < 0.5 ? 1.8 : 3.4;   // halka: dronun inebileceği boy
      HALKA = new THREE.Mesh(new THREE.RingGeometry(hr * 0.85, hr, 40), new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      HALKA.rotation.x = -PI / 2; HALKA.position.set(p.x, Md.y + 0.03 * yk + 0.03, p.z); sahne.add(HALKA); Md.halka = { x: p.x, z: p.z, r: hr * 1.3 }; }
    g.updateMatrixWorld(true);
    Md.grup = g;
  };

  /* ---------------- kumanda (23 Ara 2026) ----------------
     Sahip: "aşağı yönlü kontrole basınca havalanıyor, yukarı yönlü kontrole basınca iniyor ... ters olmuş" ve "Xbox kolumuz var:
     oyun kollarıyla çok daha gerçekçi bir hissiyatla bütün tuşlarda farklı fonksiyon". Varsayılan: ↑ (sol çubuk ileri) burnu
     kaldırır. Kartta "Gerçek uçak gibi" seçilirse çubuk uçaktaki gibi ters çalışır (geri çek = burun yukarı).
     K: o karenin kumandası. pitch + burun yukarı, roll + sağa yat, yaw + sağa dümen, gazHiz: gazı artırma hızı (−1..1). */
  const AYAR_K = 'dron-iha-ayar';
  const AYAR = (() => { const v = { ters: false, yardim: true }; try { Object.assign(v, JSON.parse(localStorage.getItem(AYAR_K) || '{}')); } catch (e) { } return v; })();
  function ayarYaz() { try { localStorage.setItem(AYAR_K, JSON.stringify(AYAR)); } catch (e) { } }
  IHA.AYAR = AYAR;
  const K = { pitch: 0, roll: 0, yaw: 0, gazHiz: 0, fren: 0, bakX: 0, bakY: 0, arka: false };
  IHA._kumanda = K;
  const KY = { pitch: 0, roll: 0, yaw: 0 };
  const kolOnce = {}, kolBasT = {};
  function kolBul() { if (window.IKI && IKI.aktif) return IKI.kol1(); const L = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of L || []) if (g && g.connected) return g; return null; }
  const yukariTus = () => (AYAR.ters ? '↓' : '↑'), asagiTus = () => (AYAR.ters ? '↑' : '↓');
  function kumandaOku(dt) {
    const T = typeof tus !== 'undefined' ? tus : {}, b = (a, c) => (T[a] || T[c] ? 1 : 0), ters = AYAR.ters ? -1 : 1;
    const p = (b('ArrowUp', 'KeyI') - b('ArrowDown', 'KeyK')) * ters, r = b('ArrowRight', 'KeyL') - b('ArrowLeft', 'KeyJ'), y = b('KeyD', 'KeyD') - b('KeyA', 'KeyA');
    const yk = 1 - Math.exp(-dt * 6);   // klavye: tuş basılınca kol yavaşça itilmiş gibi
    KY.pitch += (p - KY.pitch) * yk; KY.roll += (r - KY.roll) * yk; KY.yaw += (y - KY.yaw) * yk;
    K.pitch = KY.pitch; K.roll = KY.roll; K.yaw = KY.yaw;
    K.gazHiz = b('KeyW', 'KeyW') - b('KeyS', 'KeyS'); K.fren = b('Space', 'KeyB'); K.bakX = K.bakY = 0; K.arka = false;
    K.trim = (T.KeyE ? 1 : 0) - (T.KeyQ ? 1 : 0);
    const gp = kolBul();
    if (gp && gp.axes && gp.axes.length >= 4) {
      const ol = (v) => (Math.abs(v) < 0.08 ? 0 : (v - Math.sign(v) * 0.08) / 0.92), a = gp.axes.map(ol), expo = (v) => v * (0.35 + 0.65 * v * v);
      const tet = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0);
      if (a[0] || a[1]) { K.roll = expo(a[0]); K.pitch = -expo(a[1]) * ters; }   // sol çubuk: ileri burun yukarı (ayarla ters), yana yatış
      const rt = tet(7), lt = tet(6); if (rt > 0.04 || lt > 0.04) K.gazHiz = rt - lt;   // RT gaz artır, LT gaz azalt (basınç kadar hızlı)
      const lb = tet(4), rb = tet(5); if (lb || rb) K.yaw = rb - lb;   // LB/RB dümen
      if (a[2] || a[3]) { K.bakX = a[2]; K.bakY = a[3]; }   // sağ çubuk: kamerayla etrafa bak
      if (tet(1) > 0.3) K.fren = 1;   // B basılı: yerde fren, havada hava freni
      K.arka = tet(11) > 0.5;          // sağ çubuğa bas: arkaya bak
      if (tet(12) > 0.5) K.trim = 1; else if (tet(13) > 0.5) K.trim = -1;
      kolTuslari(gp);
    }
    const kl = typeof kollar !== 'undefined' && typeof dokunmatik !== 'undefined' && dokunmatik ? kollar : null;
    if (kl) { const L = kl.kolSol, R = kl.kolSag;
      if (L && !L.kilit && (L.aktif || L.x || L.y)) { K.yaw = L.x; K.gazHiz = L.y; }
      if (R && !R.kilit && (R.aktif || R.x || R.y)) { K.roll = R.x; K.pitch = R.y * ters; } }
  }
  function titret(zayif, guclu, ms) { const g = kolBul(), v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, weakMagnitude: zayif, strongMagnitude: guclu }).catch(() => {}); }
  // oyun kolu tuşları (Xbox düzeni; PlayStation kolunda aynı yerdeki tuşlar)
  function kolTuslari(gp) {
    const bas = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), yeni = (i) => { const v = bas(i), y = v && !kolOnce[i]; kolOnce[i] = v; return y; };
    const tA = yeni(0), tB = yeni(1), tX = yeni(2), tY = yeni(3), tST = yeni(9), tL3 = yeni(10), tDL = yeni(14), tDR = yeni(15);
    // Back: kısa bas tuş listesi, 1 sn basılı tut dronuna dön
    if (bas(8)) { if (!kolBasT[8]) { kolBasT[8] = performance.now(); bildirS('Dronuna dönmek için Back basılı…', 800); } else if (kolBasT[8] > 0 && performance.now() - kolBasT[8] > 1000) { kolBasT[8] = -1; IHA.bitir(); return; } }
    else { if (kolBasT[8] > 0) tusListesi(); kolBasT[8] = 0; }
    if (faz === 'bitti') { if (tA) IHA.baslat(A.id, sonuc === 'gemiye' || kartYer === 'gemi' ? 'gemi' : 'pist'); else if (tB) { IHA.bitir(); setTimeout(() => IHA.kartAc('pist'), 60); } return; }
    if (tA) tekerDegis();
    if (tX) flapDegis();
    if (tY) IHA.kameraDegis();
    if (tDL) gostergeDegis();
    if (tDR) otopilotDegis();
    if (tL3) isikDegis();
    if (tST) tusListesi();
    void tB;
  }
  const bildirS = (m, ms) => { if (typeof bildir === 'function') bildir(m, ms || 1200); };
  function tekerDegis() {
    if (!IHA.aktif || faz !== 'ucus') return;
    if (AYAR.yardim) return bildirS('Uçuş yardımı açık: tekerler kendiliğinden açılıp kapanıyor (kartta kapatabilirsin).', 2000);
    if (s.yerde) return bildirS('Yerdeyken tekerler toplanamaz.');
    s.teker = !s.teker; bildirS(s.teker ? 'İniş takımı: açılıyor' : 'İniş takımı: toplanıyor', 1000);
  }
  function flapDegis() { if (!IHA.aktif || faz !== 'ucus') return; s.flap = (s.flap + 1) % 3; bildirS('Flap: ' + ['kapalı (seyir)', '1. kademe (kalkış)', '2. kademe (iniş)'][s.flap], 1100); }
  function otopilotDegis() {
    if (!IHA.aktif || faz !== 'ucus') return;
    if (s.yerde) return bildirS('Otomatik pilot havada açılır.');
    s.ap = !s.ap; if (s.ap) { s.apY = s.y; s.apPsi = s.psi; }
    bildirS(s.ap ? 'Otomatik pilot: yükseklik ve yön tutuluyor. Kolu oynatınca kapanır.' : 'Otomatik pilot kapalı', 1600);
  }
  let gosterge = 1;   // 0 sade, 1 tam
  function gostergeDegis() { gosterge = 1 - gosterge; const e = $('ihPfd'); if (e) e.hidden = !gosterge; bildirS(gosterge ? 'Uçuş göstergesi açık' : 'Uçuş göstergesi gizli', 900); }
  function isikDegis() { s.isik = !s.isik; bildirS(s.isik ? 'İniş farı açık' : 'İniş farı kapalı', 900); }
  const TUSLAR = [
    ['Görev', 'Oyun kolu (Xbox)', 'Klavye', 'Dokunmatik'],
    ['Burun yukarı / aşağı', 'Sol çubuk ileri / geri', '↑ / ↓ (I / K)', 'Sağ kol yukarı / aşağı'],
    ['Sağa / sola yatış (dönüş)', 'Sol çubuk sağa / sola', '→ / ← (L / J)', 'Sağ kol sağa / sola'],
    ['Dümen (yerde burun tekeri)', 'RB / LB', 'D / A', 'Sol kol sağa / sola'],
    ['Gaz artır / azalt', 'RT / LT (bastıkça)', 'W / S', 'Sol kol yukarı / aşağı'],
    ['Fren (yerde), hava freni (havada)', 'B basılı', 'Boşluk ya da B basılı', '–'],
    ['İniş takımı aç / topla', 'A', 'G', '–'],
    ['Flap kademesi (0, 1, 2)', 'X', 'X', '–'],
    ['Kamera: takip, yakın, burun, sinema', 'Y', 'C', 'Kamera düğmesi'],
    ['Etrafa bak / arkaya bak', 'Sağ çubuk / sağ çubuğa bas', '–', '–'],
    ['Burun trimi', 'Yön tuşu ↑ / ↓', 'E / Q', '–'],
    ['Otomatik pilot (yükseklik ve yön)', 'Yön tuşu →', 'T', '–'],
    ['Uçuş göstergesi göster / gizle', 'Yön tuşu ←', '–', '–'],
    ['İniş farı', 'Sol çubuğa bas', '–', '–'],
    ['Tuş listesi', 'Start ya da Back (kısa)', '–', '–'],
    ['Dronuna dön', 'Back 1 sn basılı', 'O', 'Dışarı çık düğmesi'],
  ];
  IHA.TUSLAR = TUSLAR;
  function tusListesi(goster) {
    let p = $('ihTuslar');
    if (!p) {
      p = document.createElement('div'); p.id = 'ihTuslar'; p.hidden = true;
      p.innerHTML = '<b>İHA kumandası</b><table>' + TUSLAR.map((r, i) => '<tr>' + r.map((c) => (i ? '<td>' : '<th>') + c + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table><small>Kapatmak için Start, Back ya da dokun.</small>';
      ($('hud') || document.body).appendChild(p); p.addEventListener('click', () => { p.hidden = true; });
    }
    p.hidden = goster === undefined ? !p.hidden : !goster;
  }
  IHA.tusListesi = tusListesi;
  IHA.otopilot = () => otopilotDegis();
  addEventListener('keydown', (e) => {
    if (!IHA.aktif || e.repeat || (e.target && e.target.tagName === 'INPUT')) return;
    if (e.code === 'KeyG') tekerDegis();
    if (e.code === 'KeyX') flapDegis();
  });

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
  IHA.izgaraYenile = () => { if (IHA.aktif) izgaraKur(); };   // Kanal İstanbul uçarken eklenince köprüleri de tanısın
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
    const hk = P.hk, vMaks = A.vMaks * hk, vK = A.vKalk * hk * [1, 0.92, 0.86][s.flap];
    const vSt = A.vStall * hk * [1, 0.88, 0.78][s.flap];   // flap kanadı genişletir: araç daha yavaşta tutunur
    // otomatik pilot: kol bırakılınca yüksekliği ve yönü tutar; kol belirgin oynayınca kapanır
    if (s.ap && (Math.abs(K.pitch) > 0.35 || Math.abs(K.roll) > 0.35)) { s.ap = false; bildirS('Otomatik pilot kapandı: kumanda sende', 1200); }
    if (Math.abs(K.gazHiz) > 0.04) s.gaz = sinir(s.gaz + K.gazHiz * dt * 0.55, 0, 1);
    if (K.trim) s.trim = sinir(s.trim + K.trim * dt * 0.12, -0.3, 0.3);
    const itki = A.ivme * hk * s.gaz;
    let surt = (A.ivme * hk) * (s.V / vMaks) * (s.V / vMaks);   // tam gazda düz uçuşta V → vMaks
    surt += A.ivme * hk * ((s.V / vMaks) * (s.V / vMaks)) * ([0, 0.12, 0.32][s.flap] + (s.tk < 0.5 ? 0.08 : 0));   // flap ve açık teker sürükler
    if (!s.yerde && K.fren) surt += A.ivme * hk * (0.25 + 0.55 * s.V / vMaks);   // hava freni
    if (s.yerde) {
      // yerde koşu: tekerlek sürtünmesi, gaz kısıkken ya da fren basılıyken fren; burun tekeriyle dümen
      const frenG = (s.gemi ? 10 + A.vStall * 0.6 : Math.max(4, A.vStall * 0.28)) * hk;   // gemide kanca ve tutma kablosu; pistte ağır ve hızlı araçların frenleri güçlü
      const fren = K.fren ? frenG * 1.3 : s.gaz < 0.05 ? frenG : 0;
      s.V = Math.max(0, s.V + (itki - surt - 0.3 * hk - fren) * dt);
      const dir = sinir(K.yaw + K.roll * 0.6, -1, 1);
      s.psi -= dir * dt * (0.6 + 0.4 * Math.min(1, s.V / 6)) * (s.V > 0.3 ? 1 : 0.4);
      s.phi += (0 - s.phi) * Math.min(1, dt * 6); s.gam = 0;
      const kalk = s.V >= vK && K.pitch + s.trim > 0.25, oto = s.V >= vK * 1.3;
      if (kalk || oto) { s.yerde = false; s.gam = 0.1 + (s.rampa || 0); s.gemi = false; bildirS('Tekerler yerden kesildi!', 1400); }
    } else {
      const maksYat = Math.min(1.05 * A.donus, 1.1);   // en çok ~63° yatış: daha dik yatışta kanat aracı taşıyamaz
      let roll = K.roll, pitch = K.pitch + s.trim;
      if (s.ap) {   // otomatik pilot hedefleri
        let e = s.apPsi - s.psi; while (e > PI) e -= 2 * PI; while (e < -PI) e += 2 * PI;
        roll = sinir(-e * 2.5, -0.6, 0.6) + K.roll; pitch = sinir((s.apY - s.y) / (6 * P.olc / 0.15) - s.gam * 2, -0.6, 0.6) + K.pitch * 0.3;
      }
      if (AYAR.yardim || s.ap) s.phi += (roll * maksYat - s.phi) * Math.min(1, dt * 2.6);   // yardımla: kol bırakılınca kanatlar düzelir
      else s.phi = sinir(s.phi + roll * dt * 1.5 * Math.min(1.4, A.donus), -maksYat * 1.2, maksYat * 1.2);   // gerçekçi: kol yatış hızı verir, bırakınca yatış kalır
      const V = Math.max(4, s.V);
      s.psi -= (G * Math.tan(s.phi) / V) * dt * 0.9 * Math.max(1, A.donus * 0.8) + K.yaw * 0.25 * dt;   // çevik araçlar (Kızılelma) aynı yatışta daha sıkı döner
      // burun: pitch + kaldırır; yatışta yük artar, burun biraz düşer
      let gamH = pitch * 0.32 * A.donus + [0, 0.03, 0.05][s.flap];
      gamH -= Math.min(1 / Math.cos(s.phi) - 1, 1.2) * 0.15;
      if (s.V < vSt) gamH -= (vSt - s.V) / vSt * 1.4;   // stall: burun düşer
      s.gam += (gamH - s.gam) * Math.min(1, dt * (s.V < vSt ? 1.2 : 1.8));
      s.gam = sinir(s.gam, -0.7, 0.55);
      s.V = Math.max(0, s.V + (itki - surt - G * 0.6 * Math.sin(s.gam)) * dt);
      s.yuk = 1 / Math.max(0.2, Math.cos(s.phi)) + Math.max(0, (gamH - s.gam)) * 1.5;   // yük çarpanı (g)
    }
    // iniş takımı: yardımla kendiliğinden (alçakta ve yavaşta açık), yardımsız pilotun kararı
    if (AYAR.yardim) s.teker = s.yerde || s.altY < 9 * P.olc / 0.15 * (P.olc < 0.5 ? 1 : 0.65) || s.V < vSt * 1.35;
    s.tk += ((s.teker ? 0 : 1) - s.tk) * Math.min(1, dt * 0.9);   // 0 açık, 1 toplandı (birkaç saniye sürer)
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
      if ((Y.tur === 'pist' || Y.tur === 'gemi') && s.tk > 0.5) return bitis('tekersiz');
      if ((Y.tur === 'pist' || Y.tur === 'gemi') && vy > -sinirVy && duz && s.V < A.vMaks * P.hk * 0.8) {
        titret(0.25 + Math.min(0.6, -vy / sinirVy * 0.6), Math.min(0.8, -vy / sinirVy), 260);
        s.yerde = true; s.gemi = Y.tur === 'gemi'; s.glVar = false; s.gam = 0; s.y = Y.h + model.userData.yer; inisV = s.V; s.gaz = 0; s.ap = false; s.duman = 1;
        if (typeof bildir === 'function') bildir(s.gemi ? 'TCG Anadolu\'nun güvertesine değdin: gazı kes, dur!' : 'Tekerler piste değdi: gazı kes, dur.', 2000);
        return;
      }
      if (Y.tur === 'pist' || Y.tur === 'gemi') { titret(1, 1, 500); return bitis(vy <= -sinirVy ? 'sert' : 'egri'); }
      return bitis(Y.tur === 'cati' ? 'carpti' : 'pistdisi');
    }
    // sınırlar
    // menzil: sınıra yaklaşınca uyarılır ve otomatik pilot aracı haritaya döndürür; çok aşarsa bağlantı kopar
    let disari = 0, mx = 0, mz = 0;
    if (IST()) { const K = ISTANBUL.IHA_KUTU || ISTANBUL.HARITA_KUTU; if (K) { disari = Math.max(K.x0 - s.x, s.x - K.x1, K.z0 - s.z, s.z - K.z1); mx = (K.x0 + K.x1) / 2; mz = (K.z0 + K.z1) / 2; } }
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
    if (tur !== 'indi' && tur !== 'gemiye') titret(0.9, 1, 600);
    const id = A.id, ok = tur === 'indi' || tur === 'gemiye';
    let bas, metin, yeni = [];
    if (ok) {
      yeni = inisKaydet(id, tur === 'gemiye');
      bas = tur === 'gemiye' ? 'TCG Anadolu\'ya indin!' : 'Başarılı iniş!';
      metin = tur === 'gemiye' ? `${A.ad} ile hareket eden geminin kısa güvertesine indin. Gerçekte TB3 bunu ilk kez 19 Kasım 2024'te yaptı; gemide yakalama kablosu ya da sapan yok, bu yüzden yavaş ve düz yaklaşmak gerekir.`
        : `${A.ad} ile ${Math.round(sure)} saniye uçup piste yumuşak indin (değme hızı ≈ ${Math.round(inisV / (A.v * P.hk) * A.seyirKmh)} km/s).`;
      if (yeni.length) metin += ` Yeni yetki: ${yeni.map((x) => ARAC[x].ad).join(', ')}!`;
    } else {
      bas = { tekersiz: 'Gövde üstü iniş!', deniz: 'Denize düştün!', pistdisi: 'Pistin dışına indin', carpti: 'Bir yapıya çarptın!', sert: 'Sert iniş', egri: 'Yamuk iniş', dustu: 'Güverteden düştün', menzil: 'Menzil dışına çıktın', gemiyeUygunDegil: 'Bu araç gemiye inemez' }[tur] || 'Uçuş bitti';
      metin = { deniz: 'Alçalırken pisti ya da güverteyi gözünden kaçırma. Gaz kısıkken hız düşer, burnu fazla indirirsen yükseklik hızla gider.',
        pistdisi: 'Tekerler pist dışına değdi. Piste uzaktan, pist ekseniyle aynı hizada, alçalarak yaklaş.',
        carpti: 'Binaların, tepelerin ve kulelerin üstünden geç. Yükseklik senin güvenliğin.',
        sert: `Çok hızlı alçaldın. Son metrelerde burnu hafifçe kaldır (${yukariTus()}), alçalma yavaşlasın.`,
        tekersiz: 'İniş takımını açmadan piste değdin. Yaklaşırken tekerleri aç (oyun kolunda A, klavyede G); uçuş yardımı açıkken kendiliğinden açılır.',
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
    const ab = s.gaz > 0.85 ? (s.gaz - 0.85) / 0.15 : 0, tit = 0.85 + Math.random() * 0.3, mz = malzKur();
    mz.bulanik.opacity = 0.1 + 0.22 * Math.min(1, s.gaz * 1.3);   // pervane hızlandıkça disk belirginleşir
    model.userData.ic.traverse((o) => {
      if (o.userData.pervane) o.rotation.y += dt * (8 + 50 * s.gaz);
      const al = o.userData.alev; if (!al) return;
      if (al === 'dis') { o.visible = s.gaz > 0.3; o.scale.set(tit, (0.35 + 0.65 * ab) * tit + 0.15 * s.gaz, tit); o.material.opacity = 0.18 + 0.45 * ab; }
      else if (al === 'ic') { o.visible = s.gaz > 0.3; o.scale.set(1, (0.4 + 0.6 * ab) * tit, 1); o.material.opacity = 0.25 + 0.55 * ab; }
      else if (al === 'elmas') { o.visible = ab > 0.2; o.material.opacity = 0.6 * ab * tit; }
      else if (al === 'isima') { o.visible = s.gaz > 0.3; o.material.opacity = (0.2 + 0.6 * ab) * tit; }
    });
    // kumanda yüzeyleri: kolun komutuyla menteşe etrafında döner (yumuşatılmış)
    const kp = s.ap ? 0 : K.pitch + s.trim, kr = K.roll, ky = K.yaw;
    s.kp = (s.kp || 0) + (kp - (s.kp || 0)) * Math.min(1, dt * 10); s.kr = (s.kr || 0) + (kr - (s.kr || 0)) * Math.min(1, dt * 10); s.ky = (s.ky || 0) + (ky - (s.ky || 0)) * Math.min(1, dt * 10);
    for (const Y of model.userData.yuzeyler) {
      const s1 = Y.s, aci = Y.tur === 'kanatcik' ? -s.kr * 0.35 : Y.tur === 'irtifa' ? -s1 * s.kp * 0.35 : Y.tur === 'ruddervator' ? s1 * -s.kp * 0.3 - s.ky * 0.25
        : Y.tur === 'dumen' ? s.ky * 0.4 : Y.tur === 'kanard' ? s1 * s.kp * 0.3 : Y.tur === 'elevon' ? -s1 * s.kp * 0.3 - s.kr * 0.3 : 0;
      Y.piv.quaternion.setFromAxisAngle(Y.e, aci);
    }
    // seyir ışıkları: gece parlak, gündüz sönük; çakarlar saniyede iki kez çakar
    const gece = typeof geceAcik !== 'undefined' && geceAcik, tt = performance.now() / 1000, cak = (tt % 1.2) < 0.06 || ((tt % 1.2) > 0.18 && (tt % 1.2) < 0.24);
    if (model.userData.far) { model.userData.far.visible = !!s.isik; model.userData.far.scale.setScalar(A.boy * (gece ? 0.45 : 0.22) * (0.95 + Math.random() * 0.1)); }
    for (const L of model.userData.isik) { L.sp.material.opacity = L.cakar ? (cak ? 1 : 0) : gece ? 0.95 : 0.45; L.sp.scale.setScalar((gece ? 1.6 : 0.8) * L.boy * (L.cakar ? 1.4 : 1)); }
    const t = model.userData.takim;
    if (t) { t.visible = s.tk < 0.97; for (const b of t.userData.bacak || []) b.rotation.x = s.tk * b.userData.yon * 1.45; }   // tekerler öne/arkaya katlanarak gövdeye girer
  }
  IHA.adim = function (dt) {
    if (!IHA._elle) kumandaOku(dt); else if (faz === 'bitti') { /* test */ }
    if (faz === 'ucus') adimUcus(dt);
    dronuTasi(); gorselAdim(dt);
    if (faz === 'ucus') hudYaz(dt);
    sesAdim(dt);
    if (typeof efektAdim === 'function') efektAdim(dt);
  };
  /* kamera modları (23 Ara 2026): takip, yakın takip, burun kamerası (pilot gözü, ufuk araçla yatar), sinema (yol üstünde
     sabit bir noktadan geçişi izler, yakınlaştırır). Sağ çubuk kamerayı aracın çevresinde döndürür, sağ çubuğa basınca arkaya bakar. */
  const KAMLAR = ['Takip', 'Yakın takip', 'Burun kamerası', 'Sinema'];
  let kamMod = 0, sinemaVar = false;
  const sinemaP = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  IHA.kameraDegis = function () { kamMod = (kamMod + 1) % KAMLAR.length; ilkKare = true; sinemaVar = false; bildirS('Kamera: ' + KAMLAR[kamMod], 900); kamDugme(true); };
  // üstteki "Kamera" düğmesi: İHA uçarken İHA kamerasının adını, uçuş bitince dronunkini yazar
  function kamDugme(iha) { const b = $('bKamera'); if (!b) return; if (iha) b.textContent = 'Kamera: ' + KAMLAR[kamMod]; else if (typeof KAMERALAR !== 'undefined') b.textContent = 'Kamera: ' + KAMERALAR[kameraModu]; }
  IHA.kamera = function (dt) {
    if (typeof dron !== 'undefined' && dron) dron.visible = false;
    const olc = P.olc, uz = (A.boy * 1.1 + 2.5) * olc * (P.olc < 0.5 ? 1.6 : 1), fx = -Math.sin(s.psi), fz = -Math.cos(s.psi);
    const bakY = (K.arka ? PI : 0) + K.bakX * PI * 0.85, bakP = -K.bakY * 0.7;
    const vOran = s.V / (A.vMaks * P.hk);
    const sars = (faz === 'ucus' ? olc * (0.05 * Math.max(0, vOran - 0.55) ** 2 * 4 + (s.yerde ? 0.012 * Math.min(1, s.V / (A.vKalk * P.hk)) : 0)) : 0) * (P.olc < 0.5 ? 1 : 0.4);
    const mod = faz === 'bitti' ? 0 : kamMod;
    if (mod === 2) {   // burun kamerası: aracın burnunda, aracın açılarıyla
      model.updateMatrixWorld(true);
      const b = model.userData.burun || new THREE.Vector3(0, 0.3, -A.boy / 2);
      kamera.position.copy(b).applyMatrix4(model.userData.ic.matrixWorld);
      _e.set(bakP * 0.8, bakY, 0); _q.setFromEuler(_e);
      kamera.quaternion.copy(model.quaternion).multiply(_q);
      kamera.position.x += (Math.random() - 0.5) * sars * 0.5; kamera.position.y += (Math.random() - 0.5) * sars * 0.5;
      kamera.fov = 70 + Math.min(12, Math.max(0, vOran - 0.6) * 25);
      kamera.clearViewOffset(); kamera.updateProjectionMatrix(); ilkKare = false; return;
    }
    const hedef = new THREE.Vector3(), bak = new THREE.Vector3();
    if (mod === 3) {   // sinema: rotanın önünde, yanda bir nokta seç; araç uzaklaşınca yenisine geç
      const d = _v.set(s.x, s.y, s.z).distanceTo(sinemaP), geride = (sinemaP.x - s.x) * fx + (sinemaP.z - s.z) * fz < -uz * 4;
      if (!sinemaVar || d > uz * 16 || geride) {
        const yan = Math.random() < 0.5 ? -1 : 1, ileri = uz * (5 + s.V / (A.v * P.hk) * 4);
        sinemaP.set(s.x + fx * ileri - fz * yan * uz * 2.2, s.y + uz * (Math.random() * 0.8 - 0.1), s.z + fz * ileri + fx * yan * uz * 2.2);
        const yer = typeof zeminY === 'function' ? zeminY(sinemaP.x, sinemaP.z, sinemaP.y + 0.5) : 0; sinemaP.y = Math.max(sinemaP.y, yer + uz * 0.25);
        sinemaVar = true;
      }
      kamera.position.copy(sinemaP); kamera.lookAt(s.x, s.y, s.z);
      const dd = Math.max(uz, kamera.position.distanceTo(model.position));
      kamera.fov = sinir(2 * Math.atan(uz * 1.4 / dd) * 180 / PI, 6, 62);
      kamera.clearViewOffset(); kamera.updateProjectionMatrix(); ilkKare = false; return;
    }
    const uzk = mod === 1 ? uz * 0.62 : uz;
    const ay = s.psi + bakY, ax = -Math.sin(ay), az = -Math.cos(ay), yuk = 0.45 + bakP * 0.9;
    hedef.set(s.x - ax * uzk * 1.6, s.y + uzk * yuk + Math.max(0, -s.gam) * uzk * 0.3, s.z - az * uzk * 1.6);
    const yer = typeof zeminY === 'function' ? zeminY(hedef.x, hedef.z, hedef.y + 0.5) : 0; hedef.y = Math.max(hedef.y, yer + uzk * 0.2);
    bak.set(s.x + fx * uzk * 1.2 * (bakY ? 0 : 1), s.y + Math.sin(s.gam) * uzk * 0.8, s.z + fz * uzk * 1.2 * (bakY ? 0 : 1));
    if (faz === 'bitti') { hedef.set(s.x - fx * uz * 1.3 + uz * 0.8, s.y + uz * 0.7, s.z - fz * uz * 1.3); bak.set(s.x, s.y, s.z); }
    const k = ilkKare ? 1 : 1 - Math.exp(-dt * (mod === 1 ? 6 : 4)), k2 = ilkKare ? 1 : 1 - Math.exp(-dt * 6);
    kamP.lerp(hedef, k); kamH.lerp(bak, k2); ilkKare = false;
    kamera.position.copy(kamP); kamera.position.x += (Math.random() - 0.5) * sars; kamera.position.y += (Math.random() - 0.5) * sars; kamera.position.z += (Math.random() - 0.5) * sars;
    kamera.lookAt(kamH);
    kamera.fov = 62 + Math.min(16, Math.max(0, s.V / (A.v * P.hk) - 0.8) * 10);
    kamera.clearViewOffset(); kamera.updateProjectionMatrix();
  };
  IHA.figurPoz = () => (IHA.aktif && model ? model.position : null);
  const kmh = () => Math.round(s.V / (A.v * P.hk) * A.seyirKmh);
  // küçük uçuş göstergesi (PFD): yapay ufuk, yatış yayı, burun basamakları, pusula
  let pfdOlcu = null, pusulaUst = 0;   // göstergenin ekrandaki boyu; burun kamerasında pusula şeridinin ne kadar aşağıdan başlayacağı
  addEventListener('resize', () => { pfdOlcu = null; });
  function pfdCiz() {
    const c = $('ihPfd'); if (!c || c.hidden || !c.getContext) return;
    // Ekranda kapladığı boyda ve ekranın gerçek piksel sıklığında çizilir: küçülünce yazılar bulanıklaşmaz, rakamlar okunur kalır
    if (!pfdOlcu) { const w = c.clientWidth, h = c.clientHeight; pfdOlcu = w && h ? { w, h, s: Math.min(3, window.devicePixelRatio || 1) } : null; }
    const { w: W, h: H, s: pr } = pfdOlcu || { w: 132, h: 96, s: 1 }, bw = Math.round(W * pr), bh = Math.round(H * pr); if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    const x = c.getContext('2d'), cx = W / 2, k = Math.min(1, H / 96), ser = Math.max(14, 18 * k), cy = (H - ser) / 2 + 3 * k, yr = Math.min(H * 0.36, cy - 7.5 * k), pp = H / 0.9;   // pp: radyan başına piksel, k: küçültme oranı, ser: pusula şeridi, yr: yatış yayının yarıçapı
    x.setTransform(pr, 0, 0, pr, 0, 0); x.save(); x.clearRect(0, 0, W, H);
    x.beginPath(); x.rect(0, 0, W, H - ser); x.clip();
    x.translate(cx, cy); x.rotate(-s.phi); x.translate(0, s.gam * pp);
    x.fillStyle = '#3d86c6'; x.fillRect(-W * 2, -H * 3, W * 4, H * 3); x.fillStyle = '#8a5a2b'; x.fillRect(-W * 2, 0, W * 4, H * 3);
    x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-W * 2, 0); x.lineTo(W * 2, 0); x.stroke();
    x.font = Math.max(8, 9 * k) + 'px sans-serif'; x.textAlign = 'right';
    for (let d = -30; d <= 30; d += 10) { if (!d) continue; const y = -d * PI / 180 * pp, l = 16 * k; x.beginPath(); x.moveTo(-l, y); x.lineTo(l, y); x.stroke(); if (k > 0.8) x.fillText(Math.abs(d), -l - 2, y + 3); else if (y > -cy + 8) x.fillText(Math.abs(d), -yr - 6 * k, y + 3); }   // küçükken yazı yatış yayının dışında durur
    for (let d = -25; d <= 25; d += 10) { const y = -d * PI / 180 * pp; x.beginPath(); x.moveTo(-7 * k, y); x.lineTo(7 * k, y); x.stroke(); }
    x.restore(); x.save(); x.translate(cx, cy);
    x.strokeStyle = '#ffcf33'; x.lineWidth = 3 * k; x.beginPath(); x.moveTo(-28 * k, 0); x.lineTo(-10 * k, 0); x.lineTo(-6 * k, 5 * k); x.moveTo(28 * k, 0); x.lineTo(10 * k, 0); x.lineTo(6 * k, 5 * k); x.stroke();
    x.fillStyle = '#ffcf33'; x.fillRect(-2, -2, 4, 4);
    x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.arc(0, 0, yr, -PI * 5 / 6, -PI / 6); x.stroke();
    for (const d of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const a = -PI / 2 + d * PI / 180, r = yr; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * (r + (d % 30 ? 4 : 7) * k), Math.sin(a) * (r + (d % 30 ? 4 : 7) * k)); x.stroke(); }
    const ya = -PI / 2 - s.phi; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(Math.cos(ya) * (yr - 1), Math.sin(ya) * (yr - 1)); x.lineTo(Math.cos(ya - 0.07) * (yr - 9 * k), Math.sin(ya - 0.07) * (yr - 9 * k)); x.lineTo(Math.cos(ya + 0.07) * (yr - 9 * k), Math.sin(ya + 0.07) * (yr - 9 * k)); x.fill();
    x.restore();
    // pusula şeridi
    x.fillStyle = 'rgba(8,14,22,.92)'; x.fillRect(0, H - ser, W, ser); x.fillStyle = '#fff'; x.font = 'bold 10px sans-serif'; x.textAlign = 'center';
    const bas = ((-s.psi * 180 / PI) % 360 + 360) % 360;
    for (let d = -40; d <= 40; d += 10) { const h = Math.round(bas / 10) * 10 + d, px = cx + (h - bas) * 1.6; if (px < 4 || px > W - 4) continue; const hh = ((h % 360) + 360) % 360; x.fillText(hh % 90 === 0 ? 'KDBG'[hh / 90] : String(hh / 10), px, H - ser / 2 + 4); }
    x.strokeStyle = '#ffcf33'; x.beginPath(); x.moveTo(cx, H - ser); x.lineTo(cx, H - ser + 3); x.stroke();
  }
  // burun kamerasında savaş uçağı tarzı yeşil HUD
  function hudTamCiz() {
    const c = $('ihHudTam'); if (!c || !c.getContext) return;
    const goster = kamMod === 2 && faz === 'ucus'; c.hidden = !goster; if (!goster) return;
    const W = c.clientWidth || 800, H = c.clientHeight || 500; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const x = c.getContext('2d'), cx = W / 2, cy = H / 2, pp = H / (kamera.fov * PI / 180);
    x.clearRect(0, 0, W, H); x.save();
    x.strokeStyle = 'rgba(90,255,140,.9)'; x.fillStyle = 'rgba(90,255,140,.95)'; x.lineWidth = 2; x.font = 'bold 14px monospace'; x.textAlign = 'center';
    x.save(); x.translate(cx, cy); x.rotate(-s.phi); x.translate(0, s.gam * pp);
    x.beginPath(); x.moveTo(-W * 0.32, 0); x.lineTo(-W * 0.06, 0); x.moveTo(W * 0.06, 0); x.lineTo(W * 0.32, 0); x.stroke();
    for (let d = -30; d <= 30; d += 5) { if (!d) continue; const y = -d * PI / 180 * pp, l = W * 0.07; x.setLineDash(d < 0 ? [8, 6] : []); x.beginPath(); x.moveTo(-l * 1.6, y); x.lineTo(-l * 0.5, y); x.moveTo(l * 0.5, y); x.lineTo(l * 1.6, y); x.stroke(); x.fillText(Math.abs(d), -l * 1.9, y + 5); x.fillText(Math.abs(d), l * 1.9, y + 5); }
    x.setLineDash([]); x.restore();
    // uçuş yolu işareti (merkez) ve sabit uçak simgesi
    x.beginPath(); x.arc(cx, cy, 8, 0, PI * 2); x.moveTo(cx - 20, cy); x.lineTo(cx - 8, cy); x.moveTo(cx + 8, cy); x.lineTo(cx + 20, cy); x.moveTo(cx, cy - 8); x.lineTo(cx, cy - 16); x.stroke();
    // pusula şeridi (üst)
    const bas = ((-s.psi * 180 / PI) % 360 + 360) % 360;
    const pu = pusulaUst + 52; x.beginPath(); x.moveTo(cx - 160, pu); x.lineTo(cx + 160, pu); x.stroke();
    for (let d = -30; d <= 30; d += 5) { const h = Math.round(bas / 5) * 5 + d, px = cx + (h - bas) * 5.2; if (Math.abs(px - cx) > 160) continue; x.beginPath(); x.moveTo(px, pu); x.lineTo(px, pu - ((h % 10) ? 6 : 10)); x.stroke(); if (!(h % 10)) x.fillText(String((((h % 360) + 360) % 360) / 10).padStart(2, '0'), px, pu - 16); }
    x.beginPath(); x.moveTo(cx, pu + 4); x.lineTo(cx - 6, pu + 12); x.lineTo(cx + 6, pu + 12); x.closePath(); x.stroke();
    // hız (sol) ve yükseklik (sağ) kutuları
    x.textAlign = 'right'; x.strokeRect(cx - W * 0.36 - 70, cy - 14, 80, 28); x.fillText(kmh() + '', cx - W * 0.36 + 4, cy + 5); x.fillText('km/s', cx - W * 0.36 + 4, cy + 32);
    x.textAlign = 'left'; x.strokeRect(cx + W * 0.36 - 10, cy - 14, 84, 28); x.fillText(Math.max(0, Math.round((s.altY || 0) * P.gercekM)) + '', cx + W * 0.36 - 2, cy + 5); x.fillText('m', cx + W * 0.36 - 2, cy + 32);
    x.textAlign = 'left'; x.fillText('G ' + (s.yuk || 1).toFixed(1), cx - W * 0.36 - 70, cy + 70); x.fillText('GAZ ' + Math.round(s.gaz * 100) + '%', cx - W * 0.36 - 70, cy + 90);
    if (s.ap) x.fillText('OTO PİLOT', cx + W * 0.36 - 10, cy + 70);
    if (s.V < A.vStall * P.hk * [1, 0.88, 0.78][s.flap] * 1.12 && !s.yerde) { x.textAlign = 'center'; x.fillStyle = 'rgba(255,90,70,.95)'; x.fillText('STALL', cx, cy + 60); }
    x.restore();
  }
  // PAPI: pist başındaki dört ışığın renginden süzülüş açısı (2 kırmızı 2 beyaz: doğru)
  let PAPI = null, ALS = null;
  // PAPI ve yaklaşma ışıklarının görünüşü: bakanın (kameranın) yerine göre; her karede
  function meydanIsikAdim() {
    if (!PAPI || typeof kamera === 'undefined') return;
    const kp = kamera.position, gece = typeof geceAcik !== 'undefined' && geceAcik, tt = performance.now() / 1000;
    for (const q of PAPI) { const d = Math.hypot(kp.x - q.x, kp.z - q.z), aci = Math.atan2(kp.y - q.y, Math.max(0.5, d)) * 180 / PI;
      [3.5, 3.17, 2.83, 2.5].forEach((e, k) => { const b = aci > e, L = q.isk[k]; L.mt.color.set(b ? '#fff7e6' : '#ff2a1a'); L.sp.material.color.set(b ? '#fff7e6' : '#ff2a1a'); L.sp.material.opacity = gece ? 1 : 0.7; L.sp.scale.setScalar(L.sp.userData.boy || (L.sp.userData.boy = L.sp.scale.x)); }); }
    for (const a of ALS) { const f = (tt * 2) % 1, r = 5 - Math.floor(f * 5), u = a.uc * (a.Md.L / 2 + r * 4.5 * a.s), q = a.yerel(u, 0), w = pistDunya(a.Md, u, 0);
      a.tav.position.set(q.x, a.ys(w.x, w.z) + 0.3 * a.s, q.z); a.tav.material.opacity = gece ? 0.9 : 0; }
  }
  function papiDurum() {
    if (!PAPI || !A) return null;
    let en = null;
    for (const q of PAPI) { const d = Math.hypot(s.x - q.x, s.z - q.z); const ileri = (q.x - s.x) * q.fx + (q.z - s.z) * q.fz; if (ileri < 0 || d > q.menzil || d < 2) continue; if (!en || d < en.d) en = { q, d }; }
    if (!en) return null;
    const aci = Math.atan2(s.y - model.userData.yer - en.q.y, en.d) * 180 / PI;
    return [3.5, 3.17, 2.83, 2.5].map((e) => aci > e);   // içten dışa: beyaz mı
  }
  function papiYazi() { const p = !s.yerde && papiDurum(); if (!p) return ''; const b = p.filter(Boolean).length; return 'PAPI\u00a0' + p.map((w) => (w ? '○' : '●')).join('') + '\u00a0' + (b === 2 ? 'doğru' : b > 2 ? 'yüksek' : 'alçak'); }   // bölünmez boşluk: dar göstergede ışıklar tek parça alt satıra iner
  // motor sesi: TB2/TB3 itici pervane, Akıncı iki turboprop, Kızılelma jet (art yakıcı); rüzgâr hızla artar. Dronun ses bağlamını kullanır.
  let MS = null;
  function motorSesKur() {
    if (MS || typeof ses === 'undefined' || !ses || !ses.c) return MS;
    try {
      const c = ses.c, out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let l1 = 0, l2 = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l1 = 0.98 * l1 + 0.02 * w; l2 = 0.9 * l2 + 0.1 * w; d[i] = l1 * 3 + l2 * 0.6 + w * 0.08; }
      const gur = c.createBufferSource(); gur.buffer = buf; gur.loop = true;
      const fil = (tip, f, q) => { const b = c.createBiquadFilter(); b.type = tip; b.frequency.value = f; if (q) b.Q.value = q; return b; }, kaz = () => { const g = c.createGain(); g.gain.value = 0; return g; };
      const roarF = fil('lowpass', 500, 0.7), roarK = kaz(); gur.connect(roarF); roarF.connect(roarK); roarK.connect(out);
      const ruzF = fil('bandpass', 800, 0.5), ruzK = kaz(); gur.connect(ruzF); ruzF.connect(ruzK); ruzK.connect(out);
      const abF = fil('lowpass', 140, 0.9), abK = kaz(); gur.connect(abF); abF.connect(abK); abK.connect(out);
      const pr = c.createOscillator(); pr.type = 'sawtooth'; const prF = fil('lowpass', 600, 1.2), prK = kaz(); pr.connect(prF); prF.connect(prK); prK.connect(out);
      const pr2 = c.createOscillator(); pr2.type = 'square'; const pr2K = kaz(); pr2.connect(pr2K); pr2K.connect(prF);
      const wh = c.createOscillator(); wh.type = 'sine'; const whK = kaz(); wh.connect(whK); whK.connect(out);
      gur.start(); pr.start(); pr2.start(); wh.start();
      MS = { c, out, roarF, roarK, ruzF, ruzK, abK, pr, pr2, prF, prK, pr2K, wh, whK };
    } catch (e) { MS = null; }
    return MS;
  }
  function sesAdim() {
    const acik = IHA.aktif && faz === 'ucus' && A;
    if (!acik) { if (MS) MS.out.gain.setTargetAtTime(0, MS.c.currentTime, 0.15); return; }
    if (!MS && typeof sesBaslat === 'function') { try { sesBaslat(); } catch (e) { } }
    if (!motorSesKur()) return;
    const c = MS.c, tt = c.currentTime, g = s.gaz, v = Math.min(1.2, s.V / (A.vMaks * P.hk)), T = 0.08;
    const seviye = typeof SES_KADEME !== 'undefined' && typeof sesKademe !== 'undefined' ? SES_KADEME[sesKademe][1] : 1;
    const ayar = (n, x) => n.setTargetAtTime(x, tt, T);
    if (A.id === 'kizilelma') {
      ayar(MS.roarK.gain, 0.22 + 0.5 * g); ayar(MS.roarF.frequency, 260 + 1500 * g);
      ayar(MS.wh.frequency, 1700 + 2900 * g); ayar(MS.whK.gain, 0.012 + 0.03 * g);
      ayar(MS.abK.gain, g > 0.85 ? 1.6 * (g - 0.85) / 0.15 : 0);
      ayar(MS.prK.gain, 0); ayar(MS.pr2K.gain, 0);
    } else {
      const ak = A.id === 'akinci', f = (ak ? 48 : A.id === 'tb3' ? 62 : 70) + (ak ? 22 : 45) * g;   // pervane kanat geçiş frekansı
      ayar(MS.pr.frequency, f); ayar(MS.pr2.frequency, f * 0.5); ayar(MS.prF.frequency, 380 + 900 * g);
      ayar(MS.prK.gain, 0.05 + 0.13 * g); ayar(MS.pr2K.gain, ak ? 0.05 + 0.08 * g : 0.02);
      ayar(MS.wh.frequency, ak ? 3100 + 900 * g : 900 + 500 * g); ayar(MS.whK.gain, ak ? 0.008 + 0.014 * g : 0.004);
      ayar(MS.roarK.gain, (ak ? 0.08 : 0.03) + 0.06 * g); ayar(MS.roarF.frequency, 300 + 500 * g); ayar(MS.abK.gain, 0);
    }
    ayar(MS.ruzK.gain, 0.03 + 0.35 * v * v); ayar(MS.ruzF.frequency, 400 + 1600 * v);
    ayar(MS.out.gain, 0.55 * seviye * ((window.CEMAAT && CEMAAT.sessiz) || (window.IST_IBADET && IST_IBADET.sessiz) ? 0.35 : 1));
  }
  // Kanal İstanbul (planlanan proje) Maket İstanbul'un batısında kendi yerinde durur: İHA'ya yönünü ve uzaklığını söyler
  function kanalIpucu() {
    if (!IST() || ISTANBUL.KANAL || ISTANBUL.DONEM || !ISTANBUL.KANAL_YER || (ISTANBUL.kanalDurum === 'yok' && navigator.connection && navigator.connection.saveData)) return '';
    const [kx, kz] = ISTANBUL.KANAL_YER, dx = kx - s.x, dz = kz - s.z, km = Math.hypot(dx, dz) / 100; if (km < 1.5) return 'Sazlıdere Köprüsü burada: gerçek, yapımı sürüyor. Altındaki kanal planlanan proje.'; if (km < 8 && ISTANBUL.kanalDurum === 'hazir') return 'İniş için: köprünün batısındaki tepede pist, kuzeyde İstanbul Havalimanı.';
    let e = Math.atan2(-dx, -dz) - s.psi; while (e > PI) e -= 2 * PI; while (e < -PI) e += 2 * PI;
    return `Planlanan Kanal İstanbul (Sazlıdere) ${Math.round(km)} km ${Math.abs(e) < 0.2 ? 'tam önünde' : Math.abs(e) > 2.6 ? 'arkanda' : e > 0 ? 'solunda' : 'sağında'}${ISTANBUL.kanalDurum === 'iniyor' || ISTANBUL.kanalDurum === 'kuruluyor' ? ': yükleniyor' : ''}.`;
  }
  function hudYaz(dt) {
    const alt = s.yerde ? 0 : (s.altY || 0);
    $('ihHiz').textContent = kmh() + ' km/s';
    $('ihYuk').textContent = Math.max(0, Math.round(alt * P.gercekM)) + ' m';
    $('ihGaz').style.width = Math.round(s.gaz * 100) + '%';
    const vSt = A.vStall * P.hk, vK = A.vKalk * P.hk;
    $('ihHizCubuk').style.width = Math.max(3, Math.min(100, s.V / (A.vMaks * P.hk) * 100)) + '%';
    $('ihHizCubuk').classList.toggle('dikkat', !s.yerde && s.V < vSt * 1.12);
    pfdCiz(); hudTamCiz();
    ipucuT -= dt; if (ipucuT > 0) return; ipucuT = 0.25;
    $('ihDurum').textContent = [s.tk < 0.05 ? 'Teker ▼' : s.tk > 0.95 ? 'Teker ▲' : 'Teker …', 'Flap ' + s.flap, K.fren && !s.yerde ? 'Hava freni' : '', s.ap ? 'Oto pilot' : '', Math.abs(s.trim) > 0.02 ? 'Trim ' + (s.trim > 0 ? '+' : '') + Math.round(s.trim * 100) : '', s.yuk > 1.6 ? (s.yuk).toFixed(1) + ' g' : '', papiYazi()].filter(Boolean).join(' · ');
    let ip = '';
    if (s.yerde && inisV === 0) ip = s.gaz < 0.6 ? 'Gazı aç: W ya da RT (tam gaz).' : s.V < vK ? `Hızlanıyor: kalkış hızı ${Math.round(vK / (A.v * P.hk) * A.seyirKmh)} km/s.` : `Kalkış hızı! ${yukariTus()} ile burnu kaldır.`;
    else if (s.yerde) ip = 'Gazı kes (S ya da LT), fren için B ya da boşluk.';
    else if (s.V < vSt * 1.12) ip = `Hız çok düştü: burnu indir (${asagiTus()}) ve gaz ver!`;
    else if (!AYAR.yardim && !s.teker && alt < 6 * P.olc / 0.15 && s.V < A.v * P.hk) ip = 'Tekerler kapalı! İnişse aç: A ya da G.';
    else if (s.menzil) ip = 'Menzil sınırı: kumanda bağlantısı zayıflıyor, haritaya geri dön!';
    else if (alt < 4 * P.olc / 0.15 && sure > 5) ip = 'Alçaktasın: inişse kanatları düz tut, burnu hafif kaldır.';
    else if (IST() && !ISTANBUL.KANAL && window.KANAL && KANAL.hazir && s.x < KANAL.dogu) ip = kanalIpucu();
    else ip = (sure > 10 && Math.floor(sure / 7) % 2 && kanalIpucu()) || rotaYazi;
    $('ihIpucu').textContent = ip;
    if (kamMod === 2) {   // burun kamerası: pusula şeridi göstergenin ve üst düğmelerin altından geçer
      const u = [$('ihHud'), document.querySelector('.dugmeler')].map((e) => (e && e.getBoundingClientRect ? e.getBoundingClientRect() : null)), o = innerWidth / 2;
      pusulaUst = Math.max(0, ...u.map((q) => (q && q.left < o + 172 && q.right > o - 172 ? q.bottom - 14 : 0)));
    }
  }

  /* ---------------- uçuş efektleri (23 Ara 2026) ----------------
     • Kanat ucu girdapları: sert dönüşte (yük çarpanı büyükken) ve yüksek hızda kanat uçlarından beyaz buhar izi.
     • Hız çizgileri: hızlandıkça kameranın çevresinden geriye akan ince çizgiler (hız hissi).
     • Buhar konisi: Kızılelma ses hızına yaklaşınca (en çok hızın %92'si) gövdenin ortasında beliren yoğuşma bulutu.
     • Teker dumanı: tekerler piste değdiği an lastikten çıkan duman.
     Hepsi sahnede tek tek çizimler; uçuş bitince gizlenir. */
  let EF = null;
  function izYap(n) {   // kurdele iz: n nokta, her noktada iki köşe; saydamlık uca doğru azalır
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), al = new Float32Array(n * 2), idx = [];
    for (let i = 0; i + 1 < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('al', new THREE.BufferAttribute(al, 1)); geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { op: { value: 0 } },
      vertexShader: 'attribute float al; varying float v; void main(){ v = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float op; varying float v; void main(){ gl_FragColor = vec4(1.0,1.0,1.0, op * v); }' });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 3;
    return { m, n, nokta: [], geo, mat };
  }
  function izEkle(iz, p, yan, en, guc) {   // yeni noktayı başa koy, eskileri kaydır
    iz.nokta.unshift([p.x, p.y, p.z, yan.x * en, yan.y * en, yan.z * en, guc]); if (iz.nokta.length > iz.n) iz.nokta.length = iz.n;
    const P = iz.geo.attributes.position.array, AL = iz.geo.attributes.al.array;
    for (let i = 0; i < iz.n; i++) { const q = iz.nokta[Math.min(i, iz.nokta.length - 1)] || [p.x, p.y, p.z, 0, 0, 0, 0], k = i * 6, f = 1 - i / iz.n;
      P[k] = q[0] - q[3]; P[k + 1] = q[1] - q[4]; P[k + 2] = q[2] - q[5]; P[k + 3] = q[0] + q[3]; P[k + 4] = q[1] + q[4]; P[k + 5] = q[2] + q[5];
      AL[i * 2] = AL[i * 2 + 1] = q[6] * f * (i < iz.nokta.length ? 1 : 0); }
    iz.geo.attributes.position.needsUpdate = true; iz.geo.attributes.al.needsUpdate = true;
  }
  function efektKur() {
    if (EF || typeof sahne === 'undefined' || !sahne) return EF;
    EF = { iz: [izYap(48), izYap(48)], cizgi: null, koni: null, duman: [] };
    for (const iz of EF.iz) sahne.add(iz.m);
    const N = 60, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    EF.cizgi = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); EF.cizgi.frustumCulled = false; EF.cizgi.userData.hiz = 1; EF.cizgiP = []; sahne.add(EF.cizgi);
    // buhar konisi: burnu öne bakan açık uçlu koni kabuk; yoğunluk ön kenarda en çok, arkaya doğru ve kenardan bakınca azalır
    { const geo = new THREE.CylinderGeometry(0.35, 1, 1, 28, 6, true); geo.translate(0, -0.5, 0); geo.rotateX(-PI / 2);   // tepe +z'de: döndürmeyle öne
      const p = geo.attributes.position, al = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); al[i] = Math.pow(1 - Math.min(1, Math.max(0, z)), 1.6) * (0.75 + 0.25 * Math.sin(i * 12.9898) ** 2); }
      geo.setAttribute('al', new THREE.BufferAttribute(al, 1));
      EF.koni = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { op: { value: 0 } },
        vertexShader: 'attribute float al; varying float v; varying vec3 n; varying vec3 g; void main(){ v = al; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position,1.0); g = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
        fragmentShader: 'uniform float op; varying float v; varying vec3 n; varying vec3 g; void main(){ float k = 1.0 - abs(dot(normalize(n), normalize(g))); gl_FragColor = vec4(1.0,1.0,1.0, op * v * (0.35 + 0.65 * k)); }' })); EF.koni.frustumCulled = false; }
    EF.koni.visible = false; sahne.add(EF.koni);
    for (let i = 0; i < 10; i++) { const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#d8d6d0', transparent: true, opacity: 0, depthWrite: false })); d.visible = false; d.userData.t = 9; sahne.add(d); EF.duman.push(d); }
    return EF;
  }
  const X_EKSEN = new THREE.Vector3(1, 0, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _y = new THREE.Vector3(), _f = new THREE.Vector3();
  function efektAdim(dt) {
    if (!efektKur()) return;
    const ucuyor = IHA.aktif && model && faz === 'ucus';
    if (!ucuyor) { for (const iz of EF.iz) { iz.nokta.length = 0; iz.mat.uniforms.op.value = 0; } EF.cizgi.material.opacity = 0; EF.koni.visible = false; for (const d of EF.duman) d.visible = d.userData.t < 1.5 && faz === 'bitti'; return; }
    model.updateMatrixWorld(true);
    const ic = model.userData.ic, olc = P.olc, vO = s.V / (A.vMaks * P.hk);
    _f.set(-Math.sin(s.psi) * Math.cos(s.gam), Math.sin(s.gam), -Math.cos(s.psi) * Math.cos(s.gam));
    // kanat ucu girdapları
    const guc = s.yerde ? 0 : sinir((s.yuk - 1.35) / 0.9, 0, 1) * sinir(vO * 1.6, 0, 1);
    const U = model.userData.uclar;
    if (U) for (let k = 0; k < 2; k++) {
      _a.copy(U[k]).applyMatrix4(ic.matrixWorld); _y.set(0, 1, 0).applyQuaternion(model.quaternion);
      izEkle(EF.iz[k], _a, _y, 0.085 * olc / 0.15 * (P.olc < 0.5 ? 1 : 0.4), guc);
      EF.iz[k].mat.uniforms.op.value = 0.7;
    }
    // hız çizgileri: kameranın önünde bir kutuda rastgele noktalar; geriye akar, hızla uzar
    const kp = kamera.position, cz = EF.cizgiP, R = 10 * olc / 0.15 * (P.olc < 0.5 ? 1 : 3);
    while (cz.length < 60) cz.push([kp.x + (Math.random() - 0.5) * R * 2, kp.y + (Math.random() - 0.5) * R, kp.z + (Math.random() - 0.5) * R * 2]);
    const vx = _f.x * s.V, vy = _f.y * s.V, vz = _f.z * s.V, uzun = 0.035, Pz = EF.cizgi.geometry.attributes.position.array;
    for (let i = 0; i < cz.length; i++) { const q = cz[i]; const dx = q[0] - kp.x, dy = q[1] - kp.y, dz = q[2] - kp.z;
      if (dx * _f.x + dy * _f.y + dz * _f.z < -R * 0.3 || Math.abs(dx) > R * 1.5 || Math.abs(dz) > R * 1.5 || Math.abs(dy) > R) { q[0] = kp.x + _f.x * R + (Math.random() - 0.5) * R * 1.6; q[1] = kp.y + _f.y * R + (Math.random() - 0.5) * R * 0.8; q[2] = kp.z + _f.z * R + (Math.random() - 0.5) * R * 1.6; }
      Pz.set([q[0], q[1], q[2], q[0] + vx * uzun, q[1] + vy * uzun, q[2] + vz * uzun], i * 6); }
    EF.cizgi.geometry.attributes.position.needsUpdate = true;
    EF.cizgi.material.opacity = sinir((vO - 0.45) * 0.7, 0, 0.25) * (kamMod === 3 ? 0 : 1);
    // buhar konisi (Kızılelma, ses hızına yakın)
    const kon = A.id === 'kizilelma' && vO > 0.88 && !s.yerde;
    EF.koni.visible = kon;
    if (kon) { _b.set(0, 0.15, -0.6).applyMatrix4(ic.matrixWorld); EF.koni.position.copy(_b); EF.koni.quaternion.copy(model.quaternion);
      EF.koni.scale.set(2.6 * olc, 2.6 * olc, 3.2 * olc * (0.9 + Math.random() * 0.2)); EF.koni.material.uniforms.op.value = sinir((vO - 0.88) * 6, 0, 0.6) * (0.75 + Math.random() * 0.25); }
    // teker dumanı
    if (s.duman) { s.duman = 0; for (let k = 0; k < EF.duman.length; k++) { const d = EF.duman[k]; d.position.set(s.x + (Math.random() - 0.5) * olc * 2, s.y - model.userData.yer + olc * 0.3, s.z + (Math.random() - 0.5) * olc * 2); d.userData.t = 0; d.userData.v = new THREE.Vector3(_f.x * s.V * 0.3, 0.2 * olc, _f.z * s.V * 0.3); d.visible = true; } }
    for (const d of EF.duman) { if (!d.visible) continue; d.userData.t += dt; const tt = d.userData.t; if (tt > 2.5) { d.visible = false; continue; }
      d.position.addScaledVector(d.userData.v, dt); d.userData.v.multiplyScalar(1 - dt * 1.5); d.scale.setScalar(olc * (1.5 + tt * 4)); d.material.opacity = 0.5 * (1 - tt / 2.5); }
  }

  /* ---------------- başlat / bitir ---------------- */
  let gorsel = null;
  function modelKoy(id) {
    if (gorsel) { gorsel.parent && gorsel.parent.remove(gorsel); gorsel = null; }
    model = gorsel = modelYap(id, P.olc); sahne.add(model);
    // iniş farı: burun altında parlak ışık (sol çubuğa basınca); gece pisti aydınlatır gibi görünür
    const far = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlakDoku(), color: '#fffbe8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 }));
    const b = model.userData.burun; far.position.set(0, b.y - 0.45, b.z + A.boy * 0.12); far.scale.setScalar(A.boy * 0.22); far.visible = false; model.userData.ic.add(far); model.userData.far = far;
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
    s.teker = true; s.tk = 0; s.flap = A.gemi && nereden === 'gemi' ? 1 : 0; s.trim = 0; s.ap = false; s.yuk = 1; s.isik = false; s.duman = 0; s.altY = 0;
    kamMod = kamMod === 3 ? 0 : kamMod; ilkKare = true;
    if (nereden === 'gemi') {
      const lz = AN.serit != null ? AN.serit : 0.2, lx = -AN.L * 0.42, w = AN.dunya(lx, lz);   // kıçtan, iskele tarafındaki kalkış şeridinin başından
      s.x = w.x; s.z = w.z; s.psi = AN.baslik(); s.gemi = true; s.glVar = false; const d = AN.yuzey(lx, lz); s.y = (d ? d.h : AN.H) + model.userData.yer;
      rotaYazi = 'Güverte kısa: tam gaz ver, rampadan uçarken burnu kaldır.';
    } else {
      const u0 = -MD.L / 2 + 4 * P.olc / 0.15, w = pistDunya(MD, u0, 0);
      s.x = w.x; s.z = w.z; s.psi = MD.yon; s.gemi = false; s.y = MD.y + model.userData.yer;
      rotaYazi = IST() && ISTANBUL.KANAL ? 'Kanal hemen doğunda: Sazlıdere Köprüsü\'nün üstünden geç, hat boyunca kuzeyde Karadeniz, güneyde Marmara.' : IST() && A.gemi ? 'TCG Anadolu Boğaz\'da seyrediyor: bul ve güvertesine in (yavaş ve düz).' : 'Meydanın üstünde tur at, sonra pist ekseninden yaklaşıp in.';
    }
    faz = 'ucus'; ilkKare = true; IHA.aktif = true; sonuc = null;
    document.body.classList.add('iha');
    $('ihKart').hidden = true; $('ihSonuc').hidden = true; $('ihHud').hidden = false; $('ihAd').textContent = A.ad; pfdOlcu = null; kamDugme(true);
    uc.hiz.set(0, 0, 0); uc.yerde = false; uc.gaz = 0;
    bildirS(`${A.ad} hazır. Gaz: W ya da RT. Kalkış hızında ${yukariTus()} ya da sol çubuk ${AYAR.ters ? 'geri' : 'ileri'}: burun kalkar.`, 3600);
  };
  IHA.bitir = function (sessiz) {
    if (!IHA.aktif) return;
    IHA.aktif = false; faz = null; sesAdim();
    if ($('ihHudTam')) $('ihHudTam').hidden = true; if ($('ihTuslar')) $('ihTuslar').hidden = true;
    if (gorsel) { gorsel.parent && gorsel.parent.remove(gorsel); gorsel = model = null; }
    $('ihHud').hidden = true; $('ihSonuc').hidden = true; kamDugme(false);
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
    $('ihKartGiris').textContent += ' Seçmek için araç düğmesine dokun ya da tıkla; oyun kolunda yön tuşu ↑ ↓ ile seç, A ile kalk.';
    const L = $('ihListe'); L.innerHTML = '';
    for (const id of SIRA) {
      const a = ARAC[id], acik = acikMi(id), [n, t] = KOSUL[id].ilerle(), uygun = !gemiden || a.gemi;
      const li = document.createElement('li'); li.className = acik ? 'acik' : 'kilit';
      li.innerHTML = `<div class="ih-bas"><b>${a.ad}</b> <span>${a.sinif}</span></div>
<div class="ih-olcu">Boy ${String(a.boy).replace('.', ',')} m · kanat ${a.kanat} m · seyir ${a.seyirKmh} km/s · en çok ${a.maksKmh.toLocaleString('tr-TR')} km/s</div>
<div class="ih-bilgi">${a.bilgi}</div>
<div class="ih-kosul">${acik ? (yonetici() && n < t ? 'Yönetici: açık. Öğrenciler için: ' + KOSUL[id].yazi + '.' : 'Uçurma yetkin var.') : 'Yetki için: ' + KOSUL[id].yazi + ` (${n}/${t})` + (window.KARNE && KARNE.ihaLisans ? ` ya da Pilot Karnesi'nde ${KARNE.ihaLisans(id)} lisansı <button type="button" class="ih-yol" data-karne-yol="${id}">Nasıl açılır?</button>` : '')}</div>`;
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = !acik ? 'Kilitli' : !uygun ? 'Gemiden kalkamaz' : gemiden ? 'Güverteden kalk' : 'Pistten kalk';
      b.disabled = !acik || !uygun; b.addEventListener('click', () => IHA.baslat(id, gemiden ? 'gemi' : 'pist'));
      li.appendChild(b); L.appendChild(li);
    }
    kumandaYaz();
    const G = Object.values(BELGE.gorev); $('ihGorevler').textContent = G.length ? 'Başardığın görevler: ' + G.join(', ') + '.' : 'Henüz başarılı görev yok. Görevler menüsünden bir görev seç ve bitir.';
  }
  function kumandaYaz() {
    const e = $('ihKumandaYazi'); if (e) e.innerHTML = `<b>Kumanda:</b> W/S ya da RT/LT gaz · ${yukariTus()} burnu kaldır, ${asagiTus()} burnu indir · ← → yatış · A/D ya da LB/RB dümen · G (A) teker · X flap · C (Y) kamera · T oto pilot. Pistte hızlan, kalkış hızında burnu kaldır. İnişte yavaşla, kanatları düz tut, pist ekseninden gel; PAPI ışıkları 2 kırmızı 2 beyazsa süzülüşün doğru.`;
    if ($('ihTers')) $('ihTers').checked = AYAR.ters; if ($('ihYardim')) $('ihYardim').checked = AYAR.yardim;
  }
  IHA.kartAc = function (yer) { kartYer = yer || 'pist'; kartDoldur(); $('ihKart').hidden = false; $('ihSor').hidden = true; const b = kartDugmeleri(); if (b.length) setTimeout(() => b[0].focus(), 0); };
  IHA.kartKapat = function () { $('ihKart').hidden = true; };
  function dronYavas() { return typeof uc !== 'undefined' && uc && uc.hiz && uc.hiz.length() < 1.2; }
  /* TCG Anadolu'nun güvertesinde park etmiş araçlar (kanatları katlı iki TB3 ve bir Kızılelma, sancakta adanın kıçında);
     eskiden gemi modelinde birkaç kutuydu. Araç modellerinden kurulur, tek çizimde birleşir, gemiyle birlikte gider. */
  let PARK = null, IST_I = null, RADAR = null;
  /* güverte ekibi (23 Ara 2026): uçak gemilerindeki renk kodlu yelekler. Sarı: uçağı yönlendiren, yeşil: kanca ve kablo
     ekibi, mavi: çekici ve takoz, kırmızı: mühimmat ve yangın, beyaz: emniyet, kahverengi: uçak sorumlusu, mor: yakıt.
     Gemi 1:7 ölçekte; insan 1,8 m ≈ 0,26 birim. İniş şeridinden (iskele tarafı) uzakta, adanın önünde ve park yerinde durur. */
  function guverteEkibi(g, H) {
    const pant = malz('#2b2f36'), ten = malz('#c99a74');
    const EKIP = [[-15.6, 0.95, '#e8c400'], [-13.6, 0.85, '#2e8b3a'], [-11.4, 1.0, '#1f5fbf'], [-10.0, 0.9, '#7a4a22'], [-9.6, 1.15, '#f0f0f0'], [-7.3, 0.85, '#c8102e'], [-6.2, 1.05, '#6b3fa0'],
      [-4.8, 0.9, '#1f5fbf'], [5.6, 1.2, '#2e8b3a'], [7.4, 0.95, '#e8c400'], [9.2, 1.4, '#f0f0f0'], [-3.2, 1.25, '#7a4a22']];
    for (const [lx, lz, renk] of EKIP) {
      const k = new THREE.Group(), yel = malz(renk, { roughness: 0.7 }); k.position.set(lx, H, lz); k.rotation.y = Math.random() * PI * 2;
      silindir(k, 0.028, 0.03, 0.12, -0.022, 0.06, 0, pant, 0, 0, 6); silindir(k, 0.028, 0.03, 0.12, 0.022, 0.06, 0, pant, 0, 0, 6);   // bacaklar
      silindir(k, 0.05, 0.045, 0.1, 0, 0.17, 0, yel, 0, 0, 8);                                     // yelek
      silindir(k, 0.016, 0.016, 0.1, -0.06, 0.17, 0, yel, 0, 0.25, 5); silindir(k, 0.016, 0.016, 0.1, 0.06, 0.17, 0, yel, 0, -0.25, 5);   // kollar
      kure(k, 0.028, 0, 0.245, 0, ten); kure(k, 0.031, 0, 0.255, 0, yel, 1, 0.75, 1);              // baş ve kask
      g.add(k);
    }
  }
  function parkGuncelle(dt) {
    const AN = anadolu(); if (!AN || typeof sahne === 'undefined' || !sahne) return;
    if (!RADAR) {   // SMART-S Mk2: dakikada 27 tur dönen çift yüzlü anten (gemi modelinde direğin tepesi, radar platformunun üstü)
      RADAR = new THREE.Group(); const kol = new THREE.Group(); kol.position.set(-0.9, AN.H + 4.1 + 0.36, 1.87); RADAR.add(kol);
      const m = malz('#5a6166', { metalness: 0.4, roughness: 0.5 }); kutu(kol, 0.06, 0.42, 0.62, 0.05, 0, 0, m, 0, 0, 0.12); kutu(kol, 0.06, 0.42, 0.62, -0.05, 0, 0, m, 0, 0, -0.12); silindir(kol, 0.05, 0.07, 0.2, 0, -0.25, 0, m);
      RADAR.userData.kol = kol; sahne.add(RADAR);
    }
    { const t = AN.t; RADAR.position.set(t.x, t.py || 0.05, t.z); RADAR.rotation.y = t.yaw; RADAR.userData.kol.rotation.y += (dt || 0.016) * 2.83; }
    if (!PARK) {
      const g = new THREE.Group(), o = profil().olc;
      guverteEkibi(g, AN.H);
      for (const [id, kat, lx, lz, ry] of [['tb3', true, -14.6, 1.55, -PI / 2 + 0.6], ['tb3', true, -12.55, 1.55, -PI / 2 + 0.6], ['kizilelma', false, -8.7, 1.45, -PI / 2 + 0.35]]) {
        const m = modelYap(id, o, kat); m.position.set(lx, AN.H + m.userData.yer, lz); m.rotation.y = ry; g.add(m);
      }
      const mz = malzKur(); g.traverse((k) => { if (k.isMesh && (k.material === mz.bulanik || k.material === mz.alev)) k.userData.ayri = true; if (k.userData.alev) { k.visible = false; k.userData.ayri = true; } if (k.isSprite) k.material.opacity = 0.35; });
      PARK = IST_I && IST_I.birlestir ? IST_I.birlestir(g, false) : g; sahne.add(PARK);
    }
    const t = AN.t; PARK.position.set(t.x, t.py || 0.05, t.z); PARK.rotation.y = t.yaw;
  }
  IHA.her = function (dt, p) {
    if (IST()) parkGuncelle(dt);
    meydanIsikAdim();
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
  // hangar kartında kolla seçim: yön tuşu yukarı/aşağı açık araçlar arasında gezer, A seçileni kaldırır
  function kartDugmeleri() { const L = $('ihListe'); return L ? [...L.querySelectorAll('button')].filter((b) => !b.disabled) : []; }
  IHA.kartAcik = () => { const k = $('ihKart'); return !!(k && !k.hidden); };
  IHA.kartSec = function (yon) {
    const b = kartDugmeleri(); if (!b.length) return false;
    const f = b.indexOf(document.activeElement), i = f < 0 ? 0 : (f + yon + b.length) % b.length;
    b[i].focus(); if (b[i].scrollIntoView) b[i].scrollIntoView({ block: 'nearest' }); return true;
  };
  IHA.dugmeA = function () {   // oyun kolu A / tuş H
    if (IHA.aktif) { if (faz === 'bitti') { IHA.baslat(A.id, kartYer); return true; } return true; }
    if (!$('ihKart').hidden) {   // hangar kartı açık: kolda A seçili aracı (yoksa ilk açık aracı) kaldırır
      const b = kartDugmeleri(), f = b.indexOf(document.activeElement);
      if (b.length) { (f >= 0 ? b[f] : b[0]).click(); return true; }
      return false;
    }
    if (soruldu) { IHA.kartAc(kartYer); return true; }
    return false;
  };

  function arayuz() {
    const st = document.createElement('style');
    st.textContent = `
#ihSor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px;background:rgba(10,18,28,.9);color:#fff;border-left:3px solid #c8102e;padding:10px 14px;font:600 15px/1.3 inherit;z-index:30;pointer-events:auto}
#ihSorTus{font-weight:400;font-size:12px;opacity:.75}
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
/* Uçuş göstergesi (29 Ara 2026, sahip: "İHA göstergesini küçült"): sol üst köşede durur, ekranın ortası uçağa ve önündeki piste kalır.
   Bilgisayar ve akıllı tahta 340 px; telefon yatayken 236 px; telefon dikken üst düğmelerin altında ince bir bant. Kamera düğmesi yukarıdaki düğme sırasında. */
#ihHud{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));top:calc(12px + env(safe-area-inset-top,0px));width:340px;box-sizing:border-box;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:center;background:rgba(10,18,28,.85);color:#fff;padding:10px 12px;font-size:16px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums;z-index:30;border-bottom:2px solid #c8102e}
#ihHud small{font-weight:400;opacity:.75;font-size:12px}
#ihPfd{width:132px;height:96px;border-radius:4px;background:#0b131b}
#ihHud .ih-say{display:grid;gap:5px;min-width:0}
#ihPfd[hidden]+.ih-say{grid-column:1/-1}
#ihHud .ih-say>div{display:grid;grid-template-columns:auto 1fr;gap:3px 8px;align-items:center}
#ihHud .ih-say span{text-align:right;white-space:nowrap}
#ihHud #ihAd{text-align:left;font-size:13px;font-weight:600;color:#cfe0ee;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ihHud .ih-cubuk{height:6px;background:#2d3e50;position:relative}
#ihHud .ih-hiz .ih-cubuk{grid-column:1/-1}
#ihHud .ih-cubuk i{position:absolute;left:0;top:0;bottom:0;background:#f2c14e;width:0}
#ihHud .ih-cubuk i.dikkat{background:#e0533f}
#ihDurum,#ihIpucu{grid-column:1/-1}
#ihDurum{font-size:12.5px;font-weight:600;color:#bfe7ff}
#ihIpucu{font-size:13px;font-weight:500;color:#f2d58e}
#ihDurum:empty{display:none}
#ihHudTam{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#ihHudTam[hidden],#ihPfd[hidden]{display:none}
.ih-ayar{display:grid;gap:6px;margin:0 0 10px;font-size:13px}.ih-ayar label{display:flex;gap:8px;align-items:center}.ih-ayar button{justify-self:start}
#ihTuslar{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;max-width:min(720px,96vw);max-height:90%;overflow:auto;background:rgba(8,14,22,.95);color:#fff;padding:14px 16px;font:13px/1.4 system-ui,sans-serif;border-left:3px solid #c8102e;pointer-events:auto}
#ihTuslar table{border-collapse:collapse;margin:8px 0}#ihTuslar th{text-align:left;color:#f2c14e;padding:3px 10px 3px 0}#ihTuslar td{padding:3px 10px 3px 0;border-top:1px solid #1f2d3a}#ihTuslar td:first-child{color:#f2d58e}
#ihTuslar[hidden]{display:none}
#ihIpucu:empty{display:none}
#ihSonuc.iyi{border-left-color:#3fbf6f}
.ih-dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#ihSor[hidden],#ihKart[hidden],#ihSonuc[hidden],#ihHud[hidden]{display:none}
body.iha #gazG,body.iha #kasifKart,body.iha #gorevP,body.iha #fizikP,body.iha #telem,body.iha #ok,body.iha #bOto,body.iha #uyari{display:none!important}   /* uyari: dronun uçuş sınırı ve bataryası; İHA'nın sınırı göstergenin sarı satırında yazar */
/* üst düğmeler göstergenin üstüne binmez: sığmayanı alt sıraya iner */
body.iha .dugmeler{flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 376px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))}
@media (max-width:620px){   /* telefon dik */
#ihHud{left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));top:calc(62px + env(safe-area-inset-top,0px));width:auto;gap:4px 10px;padding:6px 8px;font-size:14px}
#ihHud small{font-size:11px}#ihPfd{width:84px;height:60px}#ihHud #ihAd{display:none}
#ihHud .ih-say{grid-template-columns:1fr 1fr;gap:7px 14px}#ihHud .ih-gaz{grid-column:1/-1}
#ihHud .ih-yuk{align-self:start}
#ihDurum{font-size:11.5px}#ihIpucu{font-size:12px}
body.iha .dugmeler{flex-wrap:nowrap;justify-content:flex-start;max-width:none}
body.iha #kpBant{top:calc(206px + env(safe-area-inset-top,0px))}
body.iha #bildirim{top:calc(244px + env(safe-area-inset-top,0px));transform:translate(-50%,0);width:max-content;max-width:calc(100vw - 32px);white-space:normal;font-size:16px;line-height:1.25}
}
@media (orientation:landscape) and (max-height:560px){   /* telefon yatay */
#ihHud{left:calc(8px + env(safe-area-inset-left,0px));right:auto;top:calc(8px + env(safe-area-inset-top,0px));width:236px;gap:3px 9px;padding:6px 8px;font-size:14px}
#ihHud small{font-size:11px}#ihPfd{width:84px;height:60px}#ihHud #ihAd{display:none}
#ihHud .ih-say{grid-template-columns:1fr;gap:4px}
#ihDurum{font-size:11.5px}#ihIpucu{font-size:12px;line-height:1.15}
body.iha .dugmeler{left:auto;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 264px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))}
body.iha #kpBant{left:calc(256px + env(safe-area-inset-left,0px));top:calc(48px + env(safe-area-inset-top,0px));transform:none}
/* kısa duyurular uçağın üstünde değil, iki kolun arasında, altta */
body.iha #bildirim{top:auto;bottom:calc(74px + env(safe-area-inset-bottom,0px));transform:translate(-50%,0);width:max-content;max-width:calc(100vw - 364px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));white-space:normal;font-size:15px;line-height:1.25}
body.iha #hud #fenerP{left:auto;right:calc(12px + env(safe-area-inset-right,0px));top:auto;bottom:calc(206px + env(safe-area-inset-bottom,0px));transform:none}
}
@media (orientation:landscape) and (max-height:360px) and (min-width:640px){#ihHud{top:calc(5px + env(safe-area-inset-top,0px));width:280px}   /* adres çubuğu açık, alçak ekran: gösterge genişler, kısalır; sol kola değmez */
body.iha .dugmeler{max-width:calc(100vw - 306px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))}
body.iha #kpBant{left:calc(298px + env(safe-area-inset-left,0px))}}
/* gece, telefonda: dronun fener paneli uçağın önünü kapatmasın; yalnız ışık düğmesi kalır */
@media (max-width:620px),(max-height:560px){body.iha #hud #fenerP{padding:4px}body.iha #hud #fenerP .fp-govde,body.iha #hud #fenerP .fp-bas{display:none}}
@media (max-width:700px){#ihKart,#ihSonuc{font-size:13.5px}#ihListe li{grid-template-columns:1fr}#ihListe li>button{grid-column:1;grid-row:auto;justify-self:start}}`;
    document.head.appendChild(st);
    const kok = $('hud') || document.body;
    const yap = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; kok.appendChild(e); return e; };
    yap(`<div id="ihSor" hidden role="dialog" aria-label="İHA"><span id="ihSorYazi">İHA hangarına girmek ister misin?</span><button type="button" id="ihSorEvet">Evet</button><small id="ihSorTus">H tuşu · kolda A</small></div>`);
    yap(`<div id="ihKart" hidden role="dialog" aria-labelledby="ihKartBas"><h3 id="ihKartBas">İHA meydanı</h3><p id="ihKartGiris"></p>
<ul id="ihListe"></ul>
<p id="ihKumandaYazi"></p>
<div class="ih-ayar"><label><input type="checkbox" id="ihTers"> Gerçek uçak gibi kumanda (geri çek: burun yukarı)</label><label><input type="checkbox" id="ihYardim"> Uçuş yardımı (kanatları düzeltir, tekerleri kendisi açar)</label><button type="button" class="ikinci" id="ihTusDugme">Tuş listesi</button></div>
<p id="ihGorevler"></p>
<div class="ih-dugmeler"><button type="button" class="ikinci" id="ihVazgec">Kapat</button></div></div>`);
    yap(`<div id="ihHud" hidden><canvas id="ihPfd" width="132" height="96"></canvas><div class="ih-say"><span id="ihAd">–</span><div class="ih-hiz"><small>Hız</small><span id="ihHiz">–</span><div class="ih-cubuk"><i id="ihHizCubuk"></i></div></div><div class="ih-yuk"><small>Yükseklik</small><span id="ihYuk">–</span></div><div class="ih-gaz"><small>Gaz</small><div class="ih-cubuk"><i id="ihGaz"></i></div></div></div><div id="ihDurum"></div><div id="ihIpucu"></div></div>`);
    yap(`<canvas id="ihHudTam" hidden></canvas>`);
    yap(`<div id="ihSonuc" hidden role="dialog" aria-labelledby="ihSonBas"><h3 id="ihSonBas"></h3><p id="ihSonMetin"></p><div class="ih-dugmeler"><button type="button" id="ihTekrar">Tekrar dene</button><button type="button" class="ikinci" id="ihHangar">Hangara dön</button><button type="button" class="ikinci" id="ihDrona">Dronuna dön</button></div></div>`);
    $('ihSorEvet').addEventListener('click', () => IHA.kartAc(kartYer));
    $('ihTers').addEventListener('change', (e) => { AYAR.ters = e.target.checked; ayarYaz(); kumandaYaz(); });
    $('ihYardim').addEventListener('change', (e) => { AYAR.yardim = e.target.checked; ayarYaz(); });
    $('ihTusDugme').addEventListener('click', () => tusListesi(true));
    $('ihVazgec').addEventListener('click', () => IHA.kartKapat());
    $('ihTekrar').addEventListener('click', () => IHA.baslat(A.id, sonuc === 'gemiye' || kartYer === 'gemi' ? 'gemi' : 'pist'));
    $('ihHangar').addEventListener('click', () => { IHA.bitir(); setTimeout(() => IHA.kartAc('pist'), 60); });
    $('ihDrona').addEventListener('click', () => IHA.bitir());
    if (window.OYKU) { OYKU.sar($('ihKart'), () => IHA.kartKapat(), 560); OYKU.sar($('ihSonuc'), () => IHA.bitir(), 560); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arayuz); else arayuz();
})();
