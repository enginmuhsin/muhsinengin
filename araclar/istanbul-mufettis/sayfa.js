/* İstanbul maketi müfettişi: sayfa içinde çalışan bölüm (mufettis.cjs enjekte eder).
   Bir bina müfettişi gibi: önce kat planına (yol ağı) bakar, sonra her odayı (harita karelerini)
   yukarıdan fotoğraflayıp "gözün gördüğü" ile "dronun çarptığı" yüzeyi karşılaştırır. */
(function () {
  const M = {};
  const I = () => window.ISTANBUL;
  // --- bölgeler (enlem/boylam; Boğaz orta hattı Avrupa/Asya ayırır) ---
  const BOGAZ = [[40.98, 29.0], [41.02, 29.005], [41.04, 29.02], [41.05, 29.035], [41.07, 29.055], [41.085, 29.06], [41.1, 29.065], [41.12, 29.07], [41.15, 29.08], [41.2, 29.11], [41.3, 29.13]];
  function bogazLon(lat) { for (let i = 0; i + 1 < BOGAZ.length; i++) { const a = BOGAZ[i], b = BOGAZ[i + 1]; if (lat <= b[0]) { const t = Math.max(0, (lat - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t; } } return 29.13; }
  M.BOLGE_ADLARI = ['Tarihi Yarımada', 'Haliç', 'Beyoğlu-Galata', 'Beşiktaş-Ortaköy', 'Boğaz köprüleri', 'Üsküdar-Kadıköy', 'Levent-Maslak', 'Kuzey'];
  let KOPRU = null;
  M.bolge = function (x, z) {
    if (!KOPRU) KOPRU = ['kopru1', 'kopru2', 'kopru3'].map((k) => I().YER[k]).filter(Boolean);
    for (const k of KOPRU) if (Math.hypot(x - k.x, z - k.z) < 110) return 'Boğaz köprüleri';
    const [lat, lon] = I().LL(x, z);
    const asya = lon > bogazLon(lat);
    if (asya) return lat < 41.06 ? 'Üsküdar-Kadıköy' : 'Kuzey';
    if (lat < 41.0215 && lon < 28.99) return 'Tarihi Yarımada';
    if (lon < 28.968 && lat < 41.075) return 'Haliç';
    if (lat < 41.038) return 'Beyoğlu-Galata';
    if (lat < 41.06) return 'Beşiktaş-Ortaköy';
    if (lat < 41.125 && lon < 29.035) return 'Levent-Maslak';
    return 'Kuzey';
  };
  // --- çarpışma yüksekliği: zeminY'nin aynısı, kutular ızgarada ---
  let KG = null;
  function kutuIzgara() {
    const G = new Map(), C = 8, list = [];
    for (const k of KUTULAR) if (!k.arac && !k.gecici) list.push(k);
    for (const k of I().EVLER) list.push(k);
    for (const k of list) {
      for (let a = Math.floor(k.x0 / C); a <= Math.floor(k.x1 / C); a++) for (let b = Math.floor(k.z0 / C); b <= Math.floor(k.z1 / C); b++) { const key = a * 100003 + b; let l = G.get(key); if (!l) G.set(key, l = []); l.push(k); }
    }
    KG = { G, C, n: list.length };
  }
  M.carpYuk = function (x, z, y = Infinity) {
    if (!KG) kutuIzgara();
    const a = I().zemin(x, z, y); let h = a.y, su = a.su, ad = su ? 'deniz' : 'zemin';
    for (const k of KG.G.get(Math.floor(x / KG.C) * 100003 + Math.floor(z / KG.C)) || []) if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && k.ust <= y + 0.3 && k.ust > h) { h = k.ust; ad = k.ad; su = false; }
    return { h, su, ad };
  };
  M.icindeMi = function (x, y, z) {   // nokta bir katı kutunun içinde mi?
    if (!KG) kutuIzgara();
    for (const k of KG.G.get(Math.floor(x / KG.C) * 100003 + Math.floor(z / KG.C)) || []) if (x > k.x0 + 0.05 && x < k.x1 - 0.05 && z > k.z0 + 0.05 && z < k.z1 - 0.05 && y > k.y0 + 0.05 && y < k.ust - 0.05 && k.ad !== 'kaldirim') return k;
    return null;
  };

  /* ============ 1) YOL AĞI ============ */
  M.yollar = function () {
    const T = window.IST_TRAFIK;
    if (T && T.SERIT && T.SERIT.length && T.SERIT[0].devam !== undefined) return M.yollarAg(T);
    return M.yollarEski();
  };
  // trafik betiğinin kendi yol ağı (devam listeleri) üzerinden denetim
  M.yollarAg = function (T) {
    const S = T.SERIT, bul = [], uc = (p, i) => p[i < 0 ? p.length + i : i];
    const bolgeKenar = (x, z) => { for (const b of I().BOLGELER) if (x >= b.x0 - 3 && x <= b.x1 + 3 && z >= b.z0 - 3 && z <= b.z1 + 3 && Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z) < 6) return true; const s = I().sinir; return s && (x < s.x0 + 20 || x > s.x1 - 20 || z < s.z0 + 20 || z > s.z1 - 20); };
    let kesik = 0, sinirda = 0, tek = 0, cikmazCift = 0;
    const K = new Set(), ekle = (tur, q, ac, r = 30) => { const k = tur + Math.round(q[0] / r) + ',' + Math.round(q[2] / r); if (K.has(k)) return; K.add(k); bul.push({ tur, x: q[0], z: q[2], y: q[1], aciklama: ac }); };
    for (const a of S) {
      if (a.devam.length) continue;
      const E = uc(a.p, -1);
      if (bolgeKenar(E[0], E[2]) || I().suMu(E[0], E[2])) { sinirda++; continue; }
      if (a.cikmaz) { tek++; ekle('ters_yon', E, 'Tek yönlü şerit hiçbir yola bağlanmadan bitiyor: araç yakındaysa ters yöne dönüyor, uzaktaysa başka yerde yeniden doğuyor'); }
      else { cikmazCift++; ekle('kesik_yol', E, `Yol hiçbir yola bağlanmadan bitiyor: araç ${a.kopru ? 'köprü' : 'cadde'} sonunda U dönüşü yapıyor`); }
    }
    kesik = cikmazCift;
    // kopuk adalar: devam + eş bağlarıyla bileşenler
    const id = new Map(); S.forEach((s, i) => id.set(s, i));
    const uf = S.map((_, i) => i), kok = (i) => (uf[i] === i ? i : (uf[i] = kok(uf[i])));
    const bag = (a, b) => { if (!id.has(b)) return; uf[kok(id.get(a))] = kok(id.get(b)); };
    for (const a of S) { if (a.es) bag(a, a.es); for (const c of a.devam) { if (id.has(c.s)) bag(a, c.s); else for (const c2 of c.s.devam || []) bag(a, c2.s); } }
    const kum = new Map(); for (const s of S) { const r = kok(id.get(s)); let c = kum.get(r); if (!c) kum.set(r, c = { L: 0, n: 0, s }); c.L += s.L; c.n++; }
    let ada = 0;
    for (const c of kum.values()) if (c.L < 120 && c.L >= 20) { ada++; ekle('kopuk_ada', c.s.p[(c.s.p.length / 2) | 0], `Ağdan kopuk ${Math.round(c.L)} m'lik yol parçası (${c.n} şerit): araçlar küçük bir parçada dolaşıyor`, 15); }
    M.SERIT_NOK = [];
    for (const s of S) { let dL = 0; for (let i = 0; i < s.p.length; i++) { const q = s.p[i]; if (i) dL += Math.hypot(q[0] - s.p[i - 1][0], q[2] - s.p[i - 1][2]); if (i && i < s.p.length - 1 && dL < 3) continue; dL = 0; M.SERIT_NOK.push([q[0], q[1], q[2], s.kopru ? 1 : 0]); } }
    const kopruler = [];
    for (const idk of ['kopru1', 'kopru2', 'kopru3']) {
      const KK = I().YER[idk]; if (!KK) continue;
      const ser = S.filter((s) => s.kopru && s.p.some((q) => Math.hypot(q[0] - KK.x, q[2] - KK.z) < 60));
      const bagli = ser.filter((s) => s.devam.length > 0).length;
      kopruler.push({ id: idk, x: KK.x, z: KK.z, serit: ser.length, karaBagli: bagli });
      if (ser.length && bagli < ser.length) bul.push({ tur: 'kopru', x: KK.x, z: KK.z, aciklama: `${ser.length} köprü şeridinden ${ser.length - bagli} tanesi bir yola bağlanmıyor` });
    }
    return { bul, istat: Object.assign({ kaynak: 'trafik ağı', serit: S.length, toplamKm: Math.round(S.reduce((t, s) => t + s.L, 0)) / 100, kesik, sinirda, tekYonTers: tek, ada, bilesen: kum.size, kopruler, devamli: S.filter((s) => s.devam.length).length, dikis: 0, kisaSerit: S.filter((s) => s.L < 40).length }, T.AG || {}, { not: 'Araçlar kavşakta devam eden şeritlerden birini seçer; yalnız çıkmazlarda döner.' }) };
  };
  M.yollarEski = function () {
    const Y = (I().YOLLAR || []).filter((y) => y.pts && y.pts.length > 1), bul = [];
    const uc = (p, i) => p[i < 0 ? p.length + i : i];
    const uz = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]); return L; };
    const yon = (A, B) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    const S = Y.map((y, i) => ({ i, y, p: y.pts, L: uz(y.pts), bas: uc(y.pts, 0), son: uc(y.pts, -1), dBas: yon(y.pts[0], y.pts[1]), dSon: yon(uc(y.pts, -2), uc(y.pts, -1)) }));
    const C = 6, G = new Map(), an = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C);
    for (const s of S) { const k = an(s.bas[0], s.bas[2]); if (!G.has(k)) G.set(k, []); G.get(k).push(s); }
    const yakinBas = (x, z, r) => { const out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get(an(x + a * C, z + b * C)) || []) if (Math.hypot(s.bas[0] - x, s.bas[2] - z) < r) out.push(s); return out; };
    // eş (karşı şerit): aynı yerden başlayıp biten
    for (const a of S) {
      if (a.es !== undefined) continue; a.es = null;
      for (const b of yakinBas(a.son[0], a.son[2], 4)) if (b !== a && Math.hypot(b.son[0] - a.bas[0], b.son[2] - a.bas[2]) < 4) { a.es = b; b.es = b.es || a; break; }
    }
    // devam: şerit sonunda yönü ters olmayan başka bir şerit başlıyor mu?
    const uf = S.map((_, i) => i), kok = (i) => (uf[i] === i ? i : (uf[i] = kok(uf[i])));
    let devamli = 0, kesik = 0, sinirda = 0, tekYonTers = 0;
    const bolgeKenar = (x, z) => { for (const b of I().BOLGELER) if (x >= b.x0 - 3 && x <= b.x1 + 3 && z >= b.z0 - 3 && z <= b.z1 + 3 && Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z) < 6) return true; const s = I().sinir; return s && (x < s.x0 + 20 || x > s.x1 - 20 || z < s.z0 + 20 || z > s.z1 - 20); };
    const kesikNok = [];
    // gövde ızgarası: her şeridin noktaları (T kavşağı = uç başka bir şeridin gövdesine değiyor)
    const GB = new Map(); for (const s of S) for (const q of s.p) { const k = an(q[0], q[2]); let l = GB.get(k); if (!l) GB.set(k, l = []); l.push([q[0], q[2], s]); }
    const govdeYakin = (a, x, z, r) => { for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const [qx, qz, s] of GB.get(an(x + u * C, z + v * C)) || []) if (s !== a && s !== a.es && Math.hypot(qx - x, qz - z) < r) return true; return false; };
    let dikis = 0;
    for (const a of S) {
      const dv = yakinBas(a.son[0], a.son[2], 3).filter((b) => b !== a && b !== a.es && a.dSon[0] * b.dBas[0] + a.dSon[1] * b.dBas[1] > -0.5);
      for (const b of dv) uf[kok(a.i)] = kok(b.i);
      if (a.es) uf[kok(a.i)] = kok(a.es.i);
      if (dv.length) { devamli++; continue; }
      // ucu başka bir şeridin gövdesine (ortasına) değiyor mu? (T kavşak: veri kesik değil)
      if (a.es && dv.length === 0) {
        // çift yönlü yolun ucu
      }
      if (bolgeKenar(a.son[0], a.son[2])) { sinirda++; continue; }
      if (I().suMu(a.son[0], a.son[2])) continue;
      if (govdeYakin(a, a.son[0], a.son[2], 8)) { dikis++; continue; }   // kavşağa birkaç metre kala bitiyor: dikiş açığı (araç yine de döner)
      kesik++; kesikNok.push([a.son[0], a.son[2], a]);
    }
    // kesik uçları kümele (aynı yerin iki şeridi tek bulgu)
    const kul = new Set();
    for (const [x, z, a] of kesikNok) {
      const k = Math.round(x / 30) + ',' + Math.round(z / 30); if (kul.has(k)) continue; kul.add(k);
      bul.push({ tur: 'kesik_yol', x, z, y: a.son[1], aciklama: `Yol burada bitiyor ama bölge sınırı değil; araç ${a.y.kopru ? 'köprü' : 'cadde'} sonunda U dönüşü yapıyor`, kopru: !!a.y.kopru });
    }
    // tek yönlü yol (eşsiz şerit): istanbul-trafik.js buna sanal ters şerit uydurur, araç ters yönde gider
    const tekK = new Set();
    for (const a of S) if (!a.es && a.L >= 20) {
      tekYonTers++;
      const m = a.p[(a.p.length / 2) | 0], k = Math.round(m[0] / 40) + ',' + Math.round(m[2] / 40);
      if (tekK.has(k)) continue; tekK.add(k);
      bul.push({ tur: 'ters_yon', x: m[0], z: m[2], y: m[1], aciklama: `Karşı şeridi olmayan ${Math.round(a.L)} m'lik şerit: sonunda araç sanal şeritte ters yöne gidiyor`, kopru: !!a.y.kopru });
    }
    // bileşenler: küçük adalar
    const kum = new Map();
    for (const s of S) { const r = kok(s.i); let c = kum.get(r); if (!c) kum.set(r, c = { L: 0, n: 0, s }); c.L += s.L; c.n++; }
    let ada = 0;
    for (const c of kum.values()) if (c.L < 120 && c.L >= 20) {
      ada++; const m = c.s.p[(c.s.p.length / 2) | 0];
      bul.push({ tur: 'kopuk_ada', x: m[0], z: m[2], y: m[1], aciklama: `Ağdan kopuk ${Math.round(c.L)} m'lik yol parçası (${c.n} şerit): araçlar küçük bir parçada gidip geliyor` });
    }
    // şerit noktaları: denizde, binanın içinde, havada, yerin altında
    const hK = new Map();
    const ekle = (tur, x, z, y, ac) => { const k = tur + Math.round(x / 15) + ',' + Math.round(z / 15); if (hK.has(k)) return; hK.set(k, 1); bul.push({ tur, x, z, y, aciklama: ac }); };
    let nokta = 0; M.SERIT_NOK = [];
    for (const s of S) {
      let dL = 0;
      for (let i = 0; i < s.p.length; i++) {
        const q = s.p[i]; if (i) dL += Math.hypot(q[0] - s.p[i - 1][0], q[2] - s.p[i - 1][2]); if (i && i < s.p.length - 1 && dL < 3) continue; dL = 0; nokta++;
        const [x, y, z] = q;
        M.SERIT_NOK.push([x, y, z, s.y.kopru ? 1 : 0]);
      }
    }
    // köprüler
    const kopruler = [];
    for (const id of ['kopru1', 'kopru2', 'kopru3']) {
      const K = I().YER[id]; if (!K) continue;
      const ser = S.filter((s) => s.y.kopru && s.p.some((q) => Math.hypot(q[0] - K.x, q[2] - K.z) < 60));
      const yonler = ser.map((s) => Math.sign((s.son[0] - s.bas[0]) + (s.son[2] - s.bas[2]) * 0.01));
      const ileri = yonler.filter((v) => v > 0).length, geri = yonler.filter((v) => v < 0).length;
      const bagli = ser.filter((s) => yakinBas(s.son[0], s.son[2], 4).some((b) => b !== s && b !== s.es && !b.y.kopru) || S.some((b) => !b.y.kopru && Math.hypot(b.son[0] - s.bas[0], b.son[2] - s.bas[2]) < 4)).length;
      kopruler.push({ id, x: K.x, z: K.z, serit: ser.length, ileri, geri, karaBagli: bagli });
      if (!ser.length) bul.push({ tur: 'kopru', x: K.x, z: K.z, aciklama: 'Köprüde hiç trafik şeridi yok' });
      else if (!ileri || !geri) bul.push({ tur: 'kopru', x: K.x, z: K.z, aciklama: `Köprü trafiği tek yönlü (${ileri} şerit bir yöne, ${geri} öbür yöne)` });
      if (ser.length && bagli < ser.length) bul.push({ tur: 'kopru', x: K.x, z: K.z, aciklama: `${ser.length} köprü şeridinden ${ser.length - bagli} tanesi karadaki yol ağına bağlanmıyor (araç köprü ucunda geri dönüyor)` });
    }
    const istat = { dikis, serit: S.length, toplamKm: Math.round(S.reduce((t, s) => t + s.L, 0)) / 100, devamli, kesik, sinirda, tekYonTers, ada, bilesen: kum.size, kisaSerit: S.filter((s) => s.L < 40).length, nokta, kopruler,
      not: 'istanbul-trafik.js her şeridin sonunda aracı U dönüşüyle karşı şeride geçirir; devamı olan şeritlerde de. Yani her araç tek bir yol parçasında gidip gelir (sistemik).' };
    return { bul, istat };
  };

  /* ============ 2) GEMİLER ============ */
  M.gemiler = function (adim = 240, dt = 0.5) {
    const D = window.IST_DENIZ; if (!D) return { bul: [], istat: {} };
    const bul = [], K = new Set(); let karada = 0, sigir = 0, ornek = 0;
    const p = { x: 0, y: 50, z: 0 };
    for (let s = 0; s < adim; s++) {
      D.adim(dt, p, []);
      for (const t of D.TEKNE) {
        if (!Number.isFinite(t.x)) continue; ornek++;
        const su = I().suMu(t.x, t.z), u = I().uzak ? I().uzak(t.x, t.z) : 99;
        if (!su || u < 0.5) {
          if (!su) karada++; else sigir++;
          const k = Math.round(t.x / 20) + ',' + Math.round(t.z / 20); if (K.has(k)) continue; K.add(k);
          bul.push({ tur: 'gemi_karada', x: t.x, z: t.z, aciklama: `${t.tip} ${!su ? 'karanın üstünden geçiyor' : 'kıyıya sürtünüyor'}` });
        }
      }
    }
    return { bul, istat: { tekne: D.TEKNE.length, ornek, karada, sigir } };
  };

  /* ============ 3) GÖRÜNEN ↔ ÇARPILAN YÜZEY ============ */
  let RT = null, OVR = null, KAM = null, GIZ = null;
  function hazirla(px) {
    const THREE = window.THREE;
    RT = new THREE.WebGLRenderTarget(px, px, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: true });
    OVR = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: 'varying float vY;\nvoid main(){ vec4 w = vec4(position,1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(vY, 1.0, 0.0, 1.0); }',
    });
    KAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700);
    KAM.up.set(0, 0, -1);
  }
  function gizliListe() {
    const g = [];
    const T = window.IST_TRAFIK, tr = new Set(); if (T && T.MESH) for (const M2 of Object.values(T.MESH)) { tr.add(M2.m); tr.add(M2.f); }
    sahne.traverse((o) => {
      if (!o.visible) return;
      if (o.isPoints || o.isLine || o.isSprite || o === (typeof gokKure !== 'undefined' ? gokKure : null) || tr.has(o) || (o.userData && o.userData.dinamik) || (o.material && o.material.transparent && o.material.opacity < 0.35) || o.userData.agac) g.push(o);
      else if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 6000 && !o.isInstancedMesh) g.push(o); }
    });
    return g;
  }
  // bir kareyi yukarıdan çiz: döner Float32Array (px*px) görünen en üst yüzeyin y'si (-999 = boş)
  M.kare = function (cx, cz, boy, px) {
    if (!RT || RT.width !== px) hazirla(px);
    const p = { x: cx, y: 40, z: cz };
    try { kamera.position.set(cx, 60, cz); kamera.updateMatrixWorld(); for (let i = 0; i < 3; i++) ISTANBUL.adim(0.6, p, KUTULAR, agaclar, false); } catch (e) { }
    const giz = gizliListe(); giz.forEach((o) => (o.visible = false));
    KAM.left = -boy / 2; KAM.right = boy / 2; KAM.top = boy / 2; KAM.bottom = -boy / 2; KAM.updateProjectionMatrix();
    KAM.position.set(cx, 600, cz); KAM.lookAt(cx, 0, cz); KAM.updateMatrixWorld();
    const eskiO = sahne.overrideMaterial, eskiF = sahne.fog, eskiBg = sahne.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    sahne.overrideMaterial = OVR; sahne.fog = null; sahne.background = null;
    renderer.setRenderTarget(RT); renderer.setClearColor(new THREE.Color(-999, 0, 0), 1); renderer.clear(); renderer.render(sahne, KAM); renderer.setRenderTarget(null);
    sahne.overrideMaterial = eskiO; sahne.fog = eskiF; sahne.background = eskiBg; renderer.setClearColor(cc, ca);
    giz.forEach((o) => (o.visible = true));
    const buf = new Float32Array(px * px * 4); renderer.readRenderTargetPixels(RT, 0, 0, px, px, buf);
    const out = new Float32Array(px * px);
    // satır 0 = alt = +z
    for (let r = 0; r < px; r++) for (let c = 0; c < px; c++) { const b = (r * px + c) * 4; out[(px - 1 - r) * px + c] = buf[b + 1] > 0.5 ? buf[b] : -999; }
    return out;
  };
  function icMekanDaire(x, z) {
    const IC = window.IST_IC; if (!IC || !IC.BINALAR) return false;
    for (const b of IC.BINALAR) if (Math.hypot(x - b.mx, z - b.mz) < b.r + 6) return true;
    const S = IC.sarnic && IC.sarnic(); if (S && Math.abs(x - S.cx) < S.L / 2 + 6 && Math.abs(z - S.cz) < S.W / 2 + 6) return true;
    return false;
  }
  M.yuzeyKare = function (cx, cz, boy, px, esik = 1.2) {
    const v = M.kare(cx, cz, boy, px), res = boy / px, x0 = cx - boy / 2, z0 = cz - boy / 2;
    const fark = new Int8Array(px * px), deg = new Float32Array(px * px), col = new Float32Array(px * px);
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
      const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res, k = j * px + i;
      if (icMekanDaire(x, z)) continue;   // girilebilir yapılar: salon kutuları dron yaklaşınca eklenir (bilinçli)
      const SN = I().sinir; if (x < SN.x0 || x > SN.x1 || z < SN.z0 || z > SN.z1) continue;
      const c = M.carpYuk(x, z); col[k] = c.h;
      const g = v[k];
      if (g === -999) { if (!c.su && c.h > 0.05) { fark[k] = 3; deg[k] = c.h; } continue; }
      if (g - c.h > esik) { fark[k] = 1; deg[k] = g - c.h; }        // görünür ama çarpmaz: dron içine girer
      else if (c.h - g > esik) { fark[k] = 2; deg[k] = c.h - g; }   // görünmez engel
    }
    // araç şeridi görünen bir yapının içinden/altından geçiyor mu?
    const ybul = [], yK = new Set();
    for (const [x, y, z, kp] of M.SERIT_NOK || []) {
      const i = Math.floor((x - x0) / res), j = Math.floor((z - z0) / res); if (i < 1 || j < 1 || i >= px - 1 || j >= px - 1) continue;
      let g = 1e9, gm = -1e9; for (const d of [0, 1, -1, px, -px]) { const q = v[j * px + i + d]; g = Math.min(g, q); gm = Math.max(gm, q); }
      const ek = (tur, ac) => { const k = tur + Math.round(x / 15) + ',' + Math.round(z / 15); if (yK.has(k)) return; yK.add(k); ybul.push({ tur, x, z, y, aciklama: ac }); };
      if (g - y > 1.0 && g - y < 25) ek('binadan_gecen_yol', `Araç şeridinin ${(g - y).toFixed(1)} m üstünde görünür bir yapı var (araç binanın içinden geçiyor)`);
      else if (gm < 0.05 && gm > -5 && I().suMu(x, z)) ek('denizde_arac', kp ? 'Köprü şeridinin altında tabliye görünmüyor: araç denizin üstünde' : 'Cadde şeridi denizin üstünden geçiyor');
      else if (gm > -500 && y - gm > 0.7) ek('havada_arac', `Araç görünen yüzeyin ${(y - gm).toFixed(1)} m üstünde (havada süzülüyor)`);
      else if (g > -500 && g - y > 0.3 && g - y <= 1.0) ek('gomulu_arac', `Araç görünen yüzeyin ${(g - y).toFixed(1)} m altında (yola gömülü)`);
    }
    // aşındır (ince kenar şeritlerini at) + bileşenler
    const er = new Int8Array(px * px);
    for (let j = 1; j < px - 1; j++) for (let i = 1; i < px - 1; i++) { const k = j * px + i, f = fark[k]; if (f && fark[k - 1] === f && fark[k + 1] === f && fark[k - px] === f && fark[k + px] === f) er[k] = f; }
    const gor = new Uint8Array(px * px), bul = [];
    for (let k = 0; k < px * px; k++) {
      if (!er[k] || gor[k]) continue;
      const f = er[k], yig = [k]; gor[k] = 1; let n = 0, sx = 0, sz = 0, mx = 0, xmn = 1e9, xmx = -1e9, zmn = 1e9, zmx = -1e9;
      while (yig.length) {
        const q = yig.pop(), i = q % px, j = (q / px) | 0; n++; sx += i; sz += j; if (deg[q] > mx) mx = deg[q];
        if (i < xmn) xmn = i; if (i > xmx) xmx = i; if (j < zmn) zmn = j; if (j > zmx) zmx = j;
        for (const nb of [q - 1, q + 1, q - px, q + px]) { if (nb < 0 || nb >= px * px || gor[nb] || er[nb] !== f) continue; gor[nb] = 1; yig.push(nb); }
      }
      const alan = n * res * res; if (alan < 4) continue;
      const x = x0 + (sx / n + 0.5) * res, z = z0 + (sz / n + 0.5) * res;
      bul.push({ tur: f === 1 ? 'carpisma_boslugu' : f === 2 ? 'gorunmez_engel' : 'zemin_boslugu', x, z, alan: Math.round(alan), fark: +mx.toFixed(1), en: Math.round((xmx - xmn + 1) * res), boy: Math.round((zmx - zmn + 1) * res) });
    }
    return bul.concat(ybul);
  };

  /* ============ 4) GÖRÜNTÜ (harita zemini) ============ */
  M.renkKare = function (cx, cz, boy, px) {
    const THREE = window.THREE;
    if (!M._crt || M._crt.width !== px) M._crt = new THREE.WebGLRenderTarget(px, px);
    if (!KAM) hazirla(256);
    const p = { x: cx, y: 40, z: cz };
    try { kamera.position.set(cx, 60, cz); kamera.updateMatrixWorld(); for (let i = 0; i < 2; i++) ISTANBUL.adim(0.6, p, KUTULAR, agaclar, false); } catch (e) { }
    KAM.left = -boy / 2; KAM.right = boy / 2; KAM.top = boy / 2; KAM.bottom = -boy / 2; KAM.updateProjectionMatrix();
    KAM.position.set(cx, 600, cz); KAM.lookAt(cx, 0, cz); KAM.updateMatrixWorld();
    const eskiF = sahne.fog; sahne.fog = null; const gk = typeof gokKure !== 'undefined' ? gokKure : null; if (gk) gk.visible = false;
    renderer.setRenderTarget(M._crt); renderer.render(sahne, KAM); renderer.setRenderTarget(null);
    sahne.fog = eskiF; if (gk) gk.visible = true;
    const buf = new Uint8Array(px * px * 4); renderer.readRenderTargetPixels(M._crt, 0, 0, px, px, buf);
    // dikey çevir
    const o = new Uint8ClampedArray(px * px * 4);
    for (let r = 0; r < px; r++) o.set(buf.subarray(r * px * 4, (r + 1) * px * 4), (px - 1 - r) * px * 4);
    return Array.from(o);   // Playwright'a taşınabilir
  };
  window.MUFETTIS = M;
})();
(function () {
  // bulgunun 3B fotoğrafı: hedefe yandan ve yukarıdan bakan kamera
  window.MUFETTIS.foto = function (x, z, y, uz = 22, aci = 0.6) {
    const p = { x, y: y + 2, z };
    kamera.position.set(x + uz * Math.cos(aci), y + uz * 0.75, z + uz * Math.sin(aci));
    kamera.lookAt(x, y, z); kamera.updateMatrixWorld();
    for (let i = 0; i < 3; i++) ISTANBUL.adim(0.6, p, KUTULAR, agaclar, false);
    renderer.setRenderTarget(null); renderer.render(sahne, kamera);
    return renderer.domElement.toDataURL('image/jpeg', 0.85);
  };
})();
