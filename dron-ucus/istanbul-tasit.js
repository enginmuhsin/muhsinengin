/* Maket İstanbul: İÇİNE GİRİLEN TAŞITLAR (tramvay, vapur, gemi)
   Kullanıcı isteği (16 Ara 2026): "Tramvaylar, vapurlar ve gemilerin de bazılarının içine girilebilsin.
   Çocuklar arabalara iniş yapabilmek istiyor. Böyle bazı detaylar ekle, eğlenceli olsun."

   Yöntem: şehirde onlarca tramvay ve tekne tek parça (InstancedMesh) çizilir; içleri yoktur. Dron birine
   yaklaşınca yalnız o taşıt "açılır": kendi kopyası gizlenir (arac.acik), yerine içi döşenmiş ayrıntılı
   model aynı yerde, aynı hızla gider. Uzaklaşınca kapanır. Aynı anda en çok bir tramvay, bir vapur ve bir
   gemi açıktır. Benzetme: tiyatro sahnesinde yalnız ışığın düştüğü köşe dekorludur; ışık nereye
   giderse dekor oraya taşınır.

     • Tramvay (T1): kapılar durakta açılır (gong: "ding-dong"), kalkmadan önce bip bip bip ile kapanır.
       İçeride koltuklar, yolcular, tutunma direkleri, tavan ışıkları ve "Sıradaki durak" panosu.
     • Vapur: alt salonda ahşap sıralar, ön tarafta çay ocağı (çaycı, ince belli bardaklar, simit),
       kıç güvertede bayrak, can simitleri ve martılar. Yan, kıç ve baş kapılarından girilir.
     • Tanker ve konteyner gemisi: kaptan köşkü (köprüüstü); dümen, radar ekranları, harita masası,
       kaptan ve gemi kedisi. Köprü kanatlarına inip yan kapıdan girilir; tavanda radar döner.
   İçerideki dron havada asılı da olsa taşıtla birlikte gider (trendeki hava gibi).
   Taşıtların çarpışma kutuları taşıtın kendi eksenindedir (döndürülmüş ince duvarlar eksen hizalı kutuyla
   kurulamaz): dron önce taşıtın yerel eksenine çevrilir, kutularla orada sınanır. */
(function () {
  'use strict';
  const PI = Math.PI;
  const TS = {};
  let I = null, sahne = null, GECE = null;

  /* ---------- köşe renkli parça yığını (köşe koordinatlı kutular) ---------- */
  function Yigin(lin) { this.p = []; this.n = []; this.c = []; this.lin = lin; }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
  Yigin.prototype.geo = function (g, renk, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    g = g.index ? g.toNonIndexed() : g.clone();
    _m4.compose(_v1.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _v2.set(1, 1, 1));
    g.applyMatrix4(_m4); g.computeVertexNormals();
    const c = new THREE.Color(renk); if (this.lin) c.convertSRGBToLinear();
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b);
    return this;
  };
  Yigin.prototype.kutu = function (x0, x1, y0, y1, z0, z1, renk) {
    const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.geo(b, renk);
  };
  Yigin.prototype.mesh = function (mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  };
  // çarpışma kutusu (taşıtın yerel ekseninde). inis: üstüne konulabilir mi
  function kat(K, x0, x1, y0, y1, z0, z1, ad, inis = true) { K.push({ x0, x1, y0, y1, z0, z1, ad, inis }); }
  function ikisi(Y, K, x0, x1, y0, y1, z0, z1, renk, ad, inis) { Y.kutu(x0, x1, y0, y1, z0, z1, renk); kat(K, x0, x1, y0, y1, z0, z1, ad, inis); }

  /* ---------- malzemeler ---------- */
  let MAT = null;
  function malzemeler() {
    if (MAT) return MAT;
    const gece = typeof geceAcik !== 'undefined' && geceAcik;
    const isikli = (o, k) => { const m = new THREE.MeshStandardMaterial(o); m.userData.gunduz = o.emissiveIntensity; if (GECE) GECE.malz.push([m, k]); if (gece) m.emissiveIntensity = k; return m; };
    MAT = {
      v: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 }),
      cam: new THREE.MeshStandardMaterial({ color: '#a9cfe0', transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide }),
      isik: isikli({ color: '#fff7e0', emissive: '#fff1c4', emissiveIntensity: 0.35 }, 1.7),
      ekran: isikli({ color: '#06281a', emissive: '#29f59a', emissiveIntensity: 0.8, roughness: 0.3 }, 1.5),
      ekranM: isikli({ color: '#061a2c', emissive: '#3aa7ff', emissiveIntensity: 0.8, roughness: 0.3 }, 1.5),
      fener: isikli({ color: '#ffd9a0', emissive: '#ffb24a', emissiveIntensity: 0.5 }, 2.0),
    };
    return MAT;
  }
  function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
  function bayrakDoku() {
    return tuval(120, 80, (x, w, h) => {
      x.fillStyle = '#e30a17'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.beginPath(); x.arc(42, 40, 20, 0, PI * 2); x.fill();
      x.fillStyle = '#e30a17'; x.beginPath(); x.arc(47, 40, 16, 0, PI * 2); x.fill();
      x.fillStyle = '#fff'; x.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, a = -PI / 2 + i * PI / 5; x.lineTo(70 + Math.cos(a) * r, 40 + Math.sin(a) * r); }
      x.closePath(); x.fill();
    });
  }
  function yaziDoku(metin, zemin, renk, w = 256, h = 64) {
    return tuval(w, h, (x) => { x.fillStyle = zemin; x.fillRect(0, 0, w, h); x.fillStyle = renk; let f = Math.round(h * 0.6); x.font = 'bold ' + f + 'px sans-serif'; while (x.measureText(metin).width > w - 16 && f > 10) { f -= 2; x.font = 'bold ' + f + 'px sans-serif'; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(metin, w / 2, h / 2 + 2); });
  }

  /* ---------- insanlar (yolcu, çaycı, kaptan): s = boy ---------- */
  const GIYSI = ['#2f5d8a', '#a83a32', '#3f7d4a', '#d8a133', '#6b4a8a', '#cf6a2b', '#33363b', '#e8e2d5', '#7b2e45', '#2d7d84'];
  const SAC = ['#1f1712', '#3b2a1e', '#6b4a2b', '#b9a27a', '#8a8a8a', '#111'];
  function insan(Y, x, y, z, ry, s, oturan, k = 0, ek = {}) {
    const govde = ek.govde || GIYSI[k % GIYSI.length], sac = ek.sac || SAC[(k * 7) % SAC.length], ten = ek.ten || ['#e3b58e', '#c99368', '#a86f47', '#f0c9a6'][(k * 3) % 4], alt = ek.alt || '#2a2e36';
    const P = (g, renk, ox, oy, oz) => { g.translate(ox, oy, oz); Y.geo(g, renk, x, y, z, ry); };
    if (oturan) {
      P(new THREE.BoxGeometry(0.24 * s, 0.09 * s, 0.2 * s), alt, 0.1 * s, 0.045 * s, 0);               // uyluk
      P(new THREE.BoxGeometry(0.08 * s, Math.max(0.05, ek.diz || 0.2 * s), 0.18 * s), alt, 0.2 * s, -(ek.diz || 0.2 * s) / 2, 0);   // baldır
      P(new THREE.CylinderGeometry(0.1 * s, 0.12 * s, 0.34 * s, 8), govde, -0.02 * s, 0.25 * s, 0);    // gövde
      P(new THREE.SphereGeometry(0.085 * s, 10, 8), ten, -0.01 * s, 0.51 * s, 0);
      P(new THREE.SphereGeometry(0.088 * s, 10, 6, 0, PI * 2, 0, PI * 0.55), sac, -0.02 * s, 0.525 * s, 0);
    } else {
      for (const sz of [-1, 1]) P(new THREE.BoxGeometry(0.09 * s, 0.46 * s, 0.09 * s), alt, 0, 0.23 * s, sz * 0.055 * s);
      P(new THREE.CylinderGeometry(0.11 * s, 0.12 * s, 0.36 * s, 8), govde, 0, 0.64 * s, 0);
      for (const sz of [-1, 1]) P(new THREE.BoxGeometry(0.06 * s, 0.32 * s, 0.06 * s), govde, 0, 0.62 * s, sz * 0.15 * s);
      P(new THREE.SphereGeometry(0.085 * s, 10, 8), ten, 0, 0.91 * s, 0);
      P(new THREE.SphereGeometry(0.088 * s, 10, 6, 0, PI * 2, 0, PI * 0.55), sac, -0.01 * s, 0.925 * s, 0);
      if (ek.sapka) P(new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.05 * s, 10), ek.sapka, 0, 1.0 * s, 0);
    }
  }

  /* ==================== TRAMVAY ==================== */
  // modül yerel ekseni: +x gidiş yönü, y=0 ray üstü, döşeme 0→0.12, tavan 0.69→0.84
  const TR = { YER: 0.12, TAV: 0.69, IC: 0.29, DIS: 0.31, K0: 0.106, K1: 0.606 };
  let TRAM_G = null;   // { gruplar[5], kanatlar[5][4], pano, panoAd }
  function tramKur() {
    const R = window.IST_TRAMVAY, M = malzemeler(), MOD = R.MOD, h = MOD / 2, NM = R.NMOD;
    const { YER, TAV, IC, DIS, K0, K1 } = TR;
    // ortak modül: dış kabuk (dışarıdan bakınca sıradaki tramvaylar gibi), iç döşeme
    const Y = new Yigin(false), K = [], C = new Yigin(false), L = new Yigin(false);
    Y.kutu(-h * 0.98, h * 0.98, 0.02, 0.1, -0.28, 0.28, '#2a2a2a');                 // etek
    ikisi(Y, K, -h - 0.04, h + 0.04, 0.0, YER, -DIS, DIS, '#f3f3f0', 'tramvayIc');   // döşeme (modül arası boşluğu da kapatır)
    Y.kutu(-h + 0.02, h - 0.02, YER, YER + 0.004, -IC, IC, '#5b6670');               // kaymaz döşeme kaplaması
    Y.kutu(-h * 0.6, h * 0.6, YER + 0.004, YER + 0.006, -0.035, 0.035, '#e8c547');   // koridor şeridi
    ikisi(Y, K, -h - 0.04, h + 0.04, TAV, 0.838, -DIS, DIS, '#f3f3f0', 'tramvay');   // tavan
    Y.kutu(-h + 0.02, h - 0.02, TAV - 0.012, TAV, -IC, IC, '#e6e8ea');               // iç tavan kaplaması
    ikisi(Y, K, -h * 0.5, h * 0.5, 0.838, 0.92, -0.186, 0.186, '#9aa0a6', 'tramvay');   // tavandaki cihaz kutusu
    L.kutu(-h * 0.8, h * 0.8, TAV - 0.022, TAV - 0.012, -0.03, 0.03);                // tavan ışık şeridi
    for (const sz of [-1, 1]) {
      const zi = sz * IC, zd = sz * DIS, z0 = Math.min(zi, zd), z1 = Math.max(zi, zd);
      for (const [a, b] of [[-h, K0], [K1, h]]) {
        kat(K, a, b, YER, TAV, z0, z1, 'tasit', false);
        Y.kutu(a, b, YER, 0.40, z0, z1, '#f3f3f0');                                   // alt panel
        Y.kutu(a, b, 0.64, TAV, z0, z1, '#f3f3f0');                                   // üst panel
        Y.kutu(a, b, 0.1 + 0.82 * 0.24, 0.1 + 0.82 * 0.24 + 0.07, sz > 0 ? z1 : z0 - 0.003, sz > 0 ? z1 + 0.003 : z0, '#c8202a');   // kırmızı bel şeridi
        Y.kutu(a, b, 0.31, 0.40, sz > 0 ? z0 - 0.004 : z1, sz > 0 ? z0 : z1 + 0.004, '#d9dde0');   // iç yan kaplama
        C.kutu(a, b, 0.40, 0.64, zi - 0.003, zi + 0.003);
        for (const px of [-0.68, -0.34, 0, 0.68]) if (px > a && px < b) Y.kutu(px - 0.018, px + 0.018, 0.40, 0.64, z0, z1, '#f3f3f0');   // pencere dikmesi
      }
      Y.kutu(K0 - 0.012, K0, YER, TAV, z0 - 0.004, z1 + 0.004, '#4a525a'); Y.kutu(K1, K1 + 0.012, YER, TAV, z0 - 0.004, z1 + 0.004, '#4a525a');   // kapı kasası
      Y.kutu(K0, K1, YER, YER + 0.01, z0, z1, '#e8c547');                                // kapı eşiği (sarı)
      for (const px of [K0 + 0.02, K1 - 0.02]) Y.geo(new THREE.CylinderGeometry(0.008, 0.008, TAV - YER, 6), '#d8d8d8', px, (YER + TAV) / 2, sz * (IC - 0.05));   // kapı yanı direkleri
    }
    // koltuklar: tek sıra, iki yana dönüşümlü (koridor geniş kalsın); dron üstlerine konabilir
    const KOLTUK = [[-0.74, -0.44, 1], [-0.34, -0.04, -1]];
    for (const [a, b, sz] of KOLTUK) {
      const zi = sz * 0.29, zk = sz * 0.12, z0 = Math.min(zi, zk), z1 = Math.max(zi, zk);
      ikisi(Y, K, a, b, YER, 0.24, z0, z1, '#2c4f8c', 'koltuk');                     // oturak
      Y.kutu(a + 0.01, b - 0.01, 0.235, 0.245, z0 + 0.01, z1 - 0.01, '#c8202a');      // döşemelik
      ikisi(Y, K, a, b, 0.24, 0.40, sz > 0 ? 0.255 : -0.29, sz > 0 ? 0.29 : -0.255, '#2c4f8c', 'koltuk');   // sırtlık
      Y.geo(new THREE.CylinderGeometry(0.008, 0.008, TAV - 0.24, 6), '#d8d8d8', (a + b) / 2, (0.24 + TAV) / 2, sz * 0.1);   // tutunma direği
    }
    for (let x = -0.7; x <= 0.7; x += 0.2) for (const sz of [-1, 1]) Y.geo(new THREE.TorusGeometry(0.018, 0.004, 4, 10), '#f2f2f2', x, TAV - 0.07, sz * 0.17, PI / 2);   // tutamaklar
    Y.geo(new THREE.CylinderGeometry(0.006, 0.006, 1.5, 6), '#d8d8d8', 0, TAV - 0.045, 0.17, 0, 0, PI / 2);
    Y.geo(new THREE.CylinderGeometry(0.006, 0.006, 1.5, 6), '#d8d8d8', 0, TAV - 0.045, -0.17, 0, 0, PI / 2);
    const geoModul = Y.mesh(M.v).geometry, geoCam = C.mesh(M.cam).geometry, geoIsik = L.mesh(M.isik).geometry;
    // kapı kanadı (iki yanda iki kanat): alt ve üst gri, ortası camlı
    const KY = new Yigin(false);
    KY.kutu(-0.125, 0.125, YER, 0.40, -0.008, 0.008, '#6b747d'); KY.kutu(-0.125, 0.125, 0.62, TAV, -0.008, 0.008, '#6b747d');
    KY.kutu(-0.125, -0.105, 0.40, 0.62, -0.008, 0.008, '#6b747d'); KY.kutu(0.105, 0.125, 0.40, 0.62, -0.008, 0.008, '#6b747d');
    KY.kutu(-0.105, 0.105, 0.40, 0.62, -0.003, 0.003, '#33414c');
    const geoKanat = KY.mesh(M.v).geometry;
    const burunGeo = R.burunGeo(), burunMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15 });
    // "Sıradaki durak" panosu (bütün modüllerde aynı doku)
    const panoTuval = document.createElement('canvas'); panoTuval.width = 320; panoTuval.height = 48;
    const panoDoku = new THREE.CanvasTexture(panoTuval); panoDoku.anisotropy = 4;
    const panoMat = new THREE.MeshBasicMaterial({ map: panoDoku, side: THREE.DoubleSide });
    const gruplar = [], kanatlar = [], KUT = [];
    for (let m = 0; m < NM; m++) {
      const g = new THREE.Group(); g.visible = false;
      g.add(new THREE.Mesh(geoModul, M.v), new THREE.Mesh(geoCam, M.cam), new THREE.Mesh(geoIsik, M.isik));
      g.children.forEach((c) => { c.frustumCulled = false; });
      // yolcular: her modülde başka
      const YY = new Yigin(false); let k = m * 3;
      for (const [a, b, sz] of KOLTUK) if ((m + (sz > 0 ? 0 : 1)) % 3 !== 2) insan(YY, (a + b) / 2, 0.24, sz * 0.21, sz > 0 ? PI / 2 : -PI / 2, 0.42, true, k++, { diz: 0.11 });   // sırtı duvara, yüzü koridora
      if (m % 2 === 0) insan(YY, 0.02, YER, -0.12, PI * 0.1, 0.42, false, k++);       // ayakta yolcu
      if (m === 2) { insan(YY, -0.25, YER, 0.12, -PI / 2, 0.3, false, 4, { govde: '#e0a23a' }); YY.geo(new THREE.SphereGeometry(0.03, 8, 6), '#e33', -0.2, 0.38, 0.12); YY.geo(new THREE.CylinderGeometry(0.002, 0.002, 0.16, 4), '#fff', -0.2, 0.3, 0.12); }   // balonlu çocuk
      const yolcu = YY.mesh(M.v); g.add(yolcu);
      // yolcular da çarpışır (üstlerine konulmaz)
      const Km = K.slice();
      for (const [a, b, sz] of KOLTUK) if ((m + (sz > 0 ? 0 : 1)) % 3 !== 2) kat(Km, (a + b) / 2 - 0.1, (a + b) / 2 + 0.08, 0.24, 0.47, sz > 0 ? 0.12 : -0.27, sz > 0 ? 0.27 : -0.12, 'yolcu', false);
      if (m % 2 === 0) kat(Km, -0.05, 0.09, YER, 0.52, -0.2, -0.04, 'yolcu', false);
      if (m === 2) kat(Km, -0.3, -0.18, YER, 0.42, 0.06, 0.18, 'yolcu', false);
      if (m === 0) { kat(Km, h - 0.02, h + 0.34, 0.1, 0.84, -DIS, DIS, 'tramvay'); kat(Km, h - 0.03, h, YER, TAV, -IC, IC, 'tasit', false); }   // burun ve sürücü bölmesi duvarı
      if (m === NM - 1) { kat(Km, -h - 0.34, -h + 0.02, 0.1, 0.84, -DIS, DIS, 'tramvay'); kat(Km, -h, -h + 0.03, YER, TAV, -IC, IC, 'tasit', false); }
      if (m === 0 || m === NM - 1) {   // sürücü bölmesinin camlı duvarı ve sürücü
        const s = m === 0 ? 1 : -1, b = new THREE.Mesh(burunGeo, burunMat); b.position.x = s * h; b.rotation.y = s > 0 ? 0 : PI; b.frustumCulled = false; g.add(b);
        const DY = new Yigin(false); DY.kutu(s * h - 0.03, s * h, YER, 0.4, -IC, IC, '#d9dde0'); DY.kutu(s * h - 0.03, s * h, 0.62, TAV, -IC, IC, '#d9dde0');
        if (m === 0) insan(DY, h + 0.12, 0.2, 0, PI, 0.4, true, 6, { govde: '#1d3557', diz: 0.08 });
        g.add(DY.mesh(M.v)); const dc = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.22), M.cam); dc.position.set(s * h - 0.015, 0.51, 0); dc.rotation.y = PI / 2; g.add(dc);
      }
      // pano: modül ortasında tavandan sarkar, iki yüzlü
      const pn = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.06), panoMat); pn.position.set(0.0, TAV - 0.07, 0); pn.rotation.y = PI / 2; g.add(pn);
      const kk = [];
      for (const sz of [-1, 1]) for (const yan of [0, 1]) { const kn = new THREE.Mesh(geoKanat, M.v); kn.frustumCulled = false; kn.userData = { sz, yan }; g.add(kn); kk.push(kn); }
      sahne.add(g); gruplar.push(g); kanatlar.push(kk); KUT.push(Km);
    }
    TRAM_G = { gruplar, kanatlar, K: KUT, panoTuval, panoDoku, panoAd: '' };
  }
  function panoYaz(ad) {
    if (!TRAM_G || TRAM_G.panoAd === ad) return;
    TRAM_G.panoAd = ad;
    const c = TRAM_G.panoTuval, x = c.getContext('2d');
    x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#ffb21e'; let f = 26; const t = 'Sıradaki: ' + ad; x.font = 'bold ' + f + 'px sans-serif';
    while (x.measureText(t).width > c.width - 12 && f > 10) { f -= 2; x.font = 'bold ' + f + 'px sans-serif'; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, c.width / 2, c.height / 2 + 1);
    TRAM_G.panoDoku.needsUpdate = true;
  }
  function kanatKoy(acik) {
    const { K0, K1 } = TR, w = (K1 - K0) / 2;
    TRAM_G.kanatlar.forEach((kk, m) => {
      const Km = TRAM_G.K[m];
      for (let i = Km.length - 1; i >= 0; i--) if (Km[i].kanat) Km.splice(i, 1);
      for (const kn of kk) {
        const { sz, yan } = kn.userData, x = yan ? K1 - w / 2 + acik * w * 0.96 : K0 + w / 2 - acik * w * 0.96;
        kn.position.set(x, 0, sz * 0.3);
        if (acik < 0.97) { const k = { x0: x - w / 2, x1: x + w / 2, y0: TR.YER, y1: TR.TAV, z0: sz * 0.3 - 0.012, z1: sz * 0.3 + 0.012, ad: 'tasit', inis: false, kanat: true }; Km.push(k); }
      }
    });
  }

  /* ==================== VAPUR ==================== */
  // yerel eksen (ölçeksiz, OLC.vapur ile küçülür): +x baş; alt salon döşemesi 1.05, tavanı 1.95
  const VP = { X0: -5.85, X1: 4.65, B: 1.55, Y0: 1.05, Y1: 1.95, T: 0.08, KAPI_Y: 1.8 };
  function vapurKur() {
    const D = window.IST_DENIZ, M = malzemeler();
    const g = new THREE.Group(); g.visible = false;
    const mdl = D.MODEL.vapur(true), dis = new THREE.Mesh(mdl.geo, M.v); dis.frustumCulled = false; g.add(dis);
    const Y = new Yigin(true), K = [], C = new Yigin(true), L = new Yigin(true);
    const { X0, X1, B, Y0, Y1, T, KAPI_Y } = VP;
    // gövde: kıç güverte, salon döşemesi, baş güverte
    kat(K, -6.9, X0, -1, Y0, -1.7, 1.7, 'kic'); kat(K, X0, X1, -1, Y0, -1.7, 1.7, 'salon'); kat(K, X1, 6.1, -1, Y0, -1.5, 1.5, 'bas'); kat(K, 6.1, 6.9, -1, Y0, -0.8, 0.8, 'bas');
    Y.kutu(X0 + T, X1 - T, Y0, Y0 + 0.01, -B + T, B - T, '#8a5a34');                                  // ahşap döşeme
    for (let z = -B + 0.2; z < B; z += 0.22) Y.kutu(X0 + T, X1 - T, Y0 + 0.01, Y0 + 0.012, z, z + 0.01, '#6b4426');   // tahta aralıkları
    Y.kutu(-6.85, X0, Y0, Y0 + 0.01, -1.62, 1.62, '#a77a4d'); Y.kutu(X1, 6.1, Y0, Y0 + 0.01, -1.45, 1.45, '#a77a4d');   // güverte tahtası
    // salon duvarları: yanlarda kapı, kıçta ve başta ortada kapı; pencere bandı camlı
    const duvar = (x0, x1, z0, z1, kapi) => {
      kat(K, x0, x1, Y0, Y1, z0, z1, 'tasit', false);
      Y.kutu(x0, x1, Y0, 1.35, z0, z1, '#f4f3ef'); Y.kutu(x0, x1, 1.70, Y1, z0, z1, '#f4f3ef');
      const uzun = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      if (uzun) { C.kutu(x0, x1, 1.35, 1.70, (z0 + z1) / 2 - 0.004, (z0 + z1) / 2 + 0.004); for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.9) Y.kutu(x - 0.04, x + 0.04, 1.35, 1.70, z0, z1, '#f4f3ef'); }
      else { C.kutu((x0 + x1) / 2 - 0.004, (x0 + x1) / 2 + 0.004, 1.35, 1.70, z0, z1); for (let z = z0 + 0.45; z < z1 - 0.2; z += 0.8) Y.kutu(x0, x1, 1.35, 1.70, z - 0.04, z + 0.04, '#f4f3ef'); }
      Y.kutu(x0, x1, 1.10, 1.14, z0, z1, '#2b3b4a');
    };
    for (const sz of [-1, 1]) {
      const z0 = sz > 0 ? B - T : -B, z1 = sz > 0 ? B : -B + T;
      duvar(X0, -4.7, z0, z1); duvar(-3.7, X1, z0, z1);
      ikisi(Y, K, -4.7, -3.7, KAPI_Y, Y1, z0, z1, '#f4f3ef', 'tasit', false);                     // kapı üstü
      Y.kutu(-4.72, -4.68, Y0, KAPI_Y, z0 - 0.01, z1 + 0.01, '#8a5a34'); Y.kutu(-3.72, -3.68, Y0, KAPI_Y, z0 - 0.01, z1 + 0.01, '#8a5a34');
      // kıç ve baş duvarları (kapı ortada)
      duvar(X0, X0 + T, sz > 0 ? 0.55 : -B, sz > 0 ? B : -0.55); duvar(X1 - T, X1, sz > 0 ? 0.5 : -B, sz > 0 ? B : -0.5);
      // can simitleri (kıç duvarının dışında)
      for (const zc of [sz * 1.05]) { Y.geo(new THREE.TorusGeometry(0.17, 0.05, 6, 16), '#e8e6e0', X0 - 0.06, 1.48, zc, PI / 2); for (let i = 0; i < 4; i++) Y.geo(new THREE.TorusGeometry(0.17, 0.052, 6, 3, PI / 4), '#d1342b', X0 - 0.065, 1.48, zc, PI / 2, 0, i * PI / 2); }
      // kıç güverte korkuluğu
      ikisi(Y, K, -6.88, X0, Y0, Y0 + 0.32, sz * 1.6 - 0.025, sz * 1.6 + 0.025, '#d9d6cf', 'korkuluk');
    }
    ikisi(Y, K, X0, X0 + T, KAPI_Y, Y1, -0.55, 0.55, '#f4f3ef', 'tasit', false);
    ikisi(Y, K, X1 - T, X1, KAPI_Y, Y1, -0.5, 0.5, '#f4f3ef', 'tasit', false);
    ikisi(Y, K, -6.95, -6.88, Y0, Y0 + 0.32, -1.6, 1.6, '#d9d6cf', 'korkuluk');
    // salon tavanı ve gezinti güvertesi (alt salonun damı)
    ikisi(Y, K, X0, X1, Y1, 2.0, -B, B, '#e3e0d8', 'gezinti');
    Y.kutu(X0 + T, X1 - T, Y1 - 0.012, Y1, -B + T, B - T, '#f7f4ea');
    // üst salon (kapalı), üst güverte, kaptan köşkü, baca
    kat(K, -5, 3, 2.0, 2.75, -1.4, 1.4, 'vapurUst');
    kat(K, -5.3, 3.7, 2.75, 2.85, -1.65, 1.65, 'vapurUst');
    kat(K, 2.7, 4.1, 2.85, 3.55, -1.1, 1.1, 'vkosk'); kat(K, 2.675, 4.125, 3.55, 3.6, -1.125, 1.125, 'vkosk');
    kat(K, -1.7, -0.7, 2.75, 4.55, -0.5, 0.5, 'baca');
    // ahşap sıralar: iki blok, ortada koridor; yolcular başa bakar
    const SIRA = [-5.4, -3.3, -2.35, -1.4, -0.45, 0.5, 1.45, 2.4];
    let k = 0; const SY = new Yigin(true);
    SIRA.forEach((x, i) => {
      for (const [z0, z1] of [[-1.42, -0.38], [0.38, 1.42]]) {
        ikisi(Y, K, x, x + 0.34, Y0, 1.25, z0, z1, '#9c6b3f', 'sira');
        ikisi(Y, K, x - 0.05, x, 1.25, 1.48, z0, z1, '#9c6b3f', 'sira');
        Y.kutu(x + 0.02, x + 0.32, 1.25, 1.26, z0 + 0.02, z1 - 0.02, '#b8874f');
        for (const zc of [z0 + 0.22, (z0 + z1) / 2, z1 - 0.22]) {
          if ((i * 3 + Math.round(zc * 10) + 7) % 4 === 0) continue;
          insan(SY, x + 0.1, 1.25, zc, 0, 0.5, true, k++, { diz: 0.19 });
          if (k % 5 === 0) SY.geo(new THREE.CylinderGeometry(0.018, 0.014, 0.05, 8), '#b5431b', x + 0.2, 1.36, zc - 0.06);   // elinde çay
          if (k % 7 === 0) SY.geo(new THREE.TorusGeometry(0.04, 0.014, 6, 12), '#c58a3d', x + 0.19, 1.37, zc + 0.05, 0, PI / 2);   // simit
          kat(K, x + 0.04, x + 0.22, 1.25, 1.52, zc - 0.08, zc + 0.08, 'yolcu', false);
        }
      }
    });
    // çay ocağı (ön tarafta): tezgâh, çaycı, ince belli bardaklar, demlik, simit sepeti, ÇAY tabelası
    ikisi(Y, K, 3.55, 3.95, Y0, 1.45, -1.45, -0.6, '#7a4a2a', 'cay');
    Y.kutu(3.53, 3.97, 1.45, 1.48, -1.47, -0.58, '#d9cfc0');
    for (let i = 0; i < 6; i++) { const z = -1.36 + i * 0.1; SY.geo(new THREE.CylinderGeometry(0.02, 0.015, 0.06, 8), '#b0401a', 3.66 + (i % 2) * 0.08, 1.51, z); SY.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 10), '#e8e8e8', 3.66 + (i % 2) * 0.08, 1.483, z); }
    SY.geo(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 12), '#c9ccce', 4.35, 1.62, -1.25); SY.geo(new THREE.CylinderGeometry(0.06, 0.07, 0.11, 12), '#d7dadc', 4.35, 1.75, -1.25);   // çaydanlık (iki katlı)
    SY.kutu(4.2, 4.55, Y0, 1.54, -1.45, -1.05, '#5b5f63');                                           // ocak
    SY.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.07, 12), '#8a5a2e', 3.75, 1.515, -0.78);           // simit sepeti
    for (let i = 0; i < 4; i++) SY.geo(new THREE.TorusGeometry(0.045, 0.016, 6, 12), '#c58a3d', 3.72 + (i % 2) * 0.06, 1.56 + i * 0.012, -0.8 + (i >> 1) * 0.05, 0, PI / 2);
    insan(SY, 4.2, Y0, -0.85, PI, 0.55, false, 7, { govde: '#f2f2f2', alt: '#222', sac: '#1a120c' });   // çaycı (beyaz önlük)
    kat(K, 4.08, 4.32, Y0, 1.6, -0.97, -0.73, 'yolcu', false);
    const tab = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: yaziDoku('ÇAY · SİMİT', '#7a1f12', '#ffe9b0') }));
    tab.position.set(X1 - T - 0.005, 1.8, -1.0); tab.rotation.y = -PI / 2; g.add(tab);
    // kıç güvertede yolcular ve bayrak
    insan(SY, -6.3, Y0, 1.2, PI / 2, 0.5, false, 2); insan(SY, -6.5, Y0, -0.9, -PI / 2, 0.5, false, 5);
    insan(SY, -6.1, Y0, -1.3, PI * 0.8, 0.36, false, 9, { govde: '#f0c419' });   // martılara simit atan çocuk
    SY.geo(new THREE.TorusGeometry(0.04, 0.014, 6, 12), '#c58a3d', -6.2, Y0 + 0.36, -1.37, 0, PI / 2);
    kat(K, -6.42, -6.18, Y0, Y0 + 0.5, 1.08, 1.32, 'yolcu', false); kat(K, -6.62, -6.38, Y0, Y0 + 0.5, -1.02, -0.78, 'yolcu', false); kat(K, -6.2, -6.0, Y0, Y0 + 0.36, -1.4, -1.2, 'yolcu', false);
    Y.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), '#d9d6cf', -6.8, Y0 + 0.65, 0);
    const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshBasicMaterial({ map: bayrakDoku(), side: THREE.DoubleSide }));
    bayrak.position.set(-7.12, Y0 + 1.1, 0); g.add(bayrak);
    // tavan lambaları
    for (let x = X0 + 0.8; x < X1 - 0.4; x += 1.4) L.geo(new THREE.SphereGeometry(0.07, 10, 6, 0, PI * 2, 0, PI / 2), '#fff', x, Y1 - 0.012, 0, 0, PI);
    for (const m of [Y.mesh(M.v), SY.mesh(M.v), C.mesh(M.cam), L.mesh(M.isik)]) g.add(m);
    sahne.add(g);
    return { grup: g, K, bayrak, f: D.OLC.vapur, L: 14, B: 3.5, ic: [{ x0: X0 + T, x1: X1 - T, y0: Y0, y1: Y1, z0: -B + T, z1: B - T }], hava: [{ x0: -7.6, x1: 7.2, y0: 0.9, y1: 3.9, z0: -2.9, z1: 2.9 }], cikis: [-3.6, 2.85, 0], ad: 'vapur' };
  }

  /* ==================== GEMİ KÖPRÜÜSTÜ ==================== */
  function gemiKur(tip) {
    const D = window.IST_DENIZ, M = malzemeler();
    const g = new THREE.Group(); g.visible = false;
    const mdl = D.MODEL[tip](true), dis = new THREE.Mesh(mdl.geo, M.v); dis.frustumCulled = false; g.add(dis);
    const Y = new Yigin(true), K = [], C = new Yigin(true), SY = new Yigin(true);
    const o = tip === 'tanker' ? { X0: -15, X1: -10, B: 2.3, Y0: 4.75, Y1: 5.8, gL: 32, gB: 2.6, gY: 1.8, baca: [-14.7, -13.3, -0.8, 0.8, 5.8, 8.1] }
      : { X0: -15.5, X1: -11.5, B: 2.5, Y0: 4.35, Y1: 5.4, gL: 34, gB: 2.75, gY: 1.6, baca: [-16, -14.8, -0.7, 0.7, 5.4, 7.4] };
    const { X0, X1, B, Y0, Y1 } = o, T = 0.08, KP0 = X1 - 1.1, KP1 = X1 - 0.4, KY = Y1 - 0.25;
    // gövde, güverte, üst yapı
    const yL = o.gL / 2;
    kat(K, -yL + 0.3, yL * 0.7, -1, o.gY, -o.gB, o.gB, 'gemi'); kat(K, yL * 0.7, yL - 0.2, -1, o.gY, -o.gB * 0.6, o.gB * 0.6, 'gemi');
    kat(K, X0, X1, 1.6, Y0, -B, B, 'kopruustu');   // üst yapı: damı köprüüstünün döşemesi
    kat(K, o.baca[0], o.baca[1], o.baca[4], o.baca[5], o.baca[2], o.baca[3], 'baca');
    if (tip === 'konteyner') {   // konteynerler (modeldeki dizilişle aynı)
      let i = 0;
      for (let x = -9; x <= 13; x += 2.5) for (let z = -2; z <= 2; z += 1.0) { const h = 1 + ((i++ * 7) % 3) * 0.55; kat(K, x - 1.15, x + 1.15, 1.6, 1.6 + h, z - 0.475, z + 0.475, 'konteyner'); }
    } else kat(K, -10, 13, o.gY, 2.1, -2.1, 2.1, 'gemi');   // boru köprüleri
    // köprüüstü: döşeme, duvarlar (ön duvar baştan sona cam), yan kapılar
    Y.kutu(X0 + T, X1 - T, Y0, Y0 + 0.01, -B + T, B - T, '#6b7a86');
    for (const sz of [-1, 1]) {
      const z0 = sz > 0 ? B - T : -B, z1 = sz > 0 ? B : -B + T;
      for (const [a, b] of [[X0, KP0], [KP1, X1]]) { kat(K, a, b, Y0, Y1, z0, z1, 'tasit', false); Y.kutu(a, b, Y0, Y0 + 0.4, z0, z1, '#f1efe9'); Y.kutu(a, b, Y1 - 0.12, Y1, z0, z1, '#f1efe9'); C.kutu(a, b, Y0 + 0.4, Y1 - 0.12, (z0 + z1) / 2 - 0.004, (z0 + z1) / 2 + 0.004); }
      ikisi(Y, K, KP0, KP1, KY, Y1, z0, z1, '#f1efe9', 'tasit', false);
      Y.kutu(KP0 - 0.03, KP0, Y0, KY, z0 - 0.01, z1 + 0.01, '#3a4a58'); Y.kutu(KP1, KP1 + 0.03, Y0, KY, z0 - 0.01, z1 + 0.01, '#3a4a58');
      // köprü kanadı: dışarı uzanan küçük balkon (iniş yeri), korkuluklu
      ikisi(Y, K, X1 - 1.25, X1 - 0.15, Y0 - 0.1, Y0, sz * B, sz * (B + 0.75), '#d6d2c6', 'kanat');
      Y.kutu(X1 - 1.25, X1 - 0.15, Y0, Y0 + 0.28, sz * (B + 0.72), sz * (B + 0.75), '#e9e6de');
    }
    kat(K, X0, X0 + T, Y0, Y1, -B, B, 'tasit', false); Y.kutu(X0, X0 + T, Y0, Y1, -B, B, '#f1efe9');
    kat(K, X1 - T, X1, Y0, Y1, -B, B, 'tasit', false); Y.kutu(X1 - T, X1, Y0, Y0 + 0.35, -B, B, '#f1efe9'); Y.kutu(X1 - T, X1, Y1 - 0.1, Y1, -B, B, '#f1efe9');
    C.kutu(X1 - 0.044, X1 - 0.036, Y0 + 0.35, Y1 - 0.1, -B, B);
    for (let z = -B + 0.6; z < B - 0.3; z += 0.75) Y.kutu(X1 - T, X1, Y0 + 0.35, Y1 - 0.1, z - 0.03, z + 0.03, '#f1efe9');
    ikisi(Y, K, X0 - 0.1, X1 + 0.15, Y1, Y1 + 0.1, -B - 0.1, B + 0.1, '#e2ded4', 'kosk');           // dam (güneşlikli)
    Y.kutu(X0 + T, X1 - T, Y1 - 0.012, Y1, -B + T, B - T, '#f5f5f2');
    // konsol, ekranlar, dümen, harita masası, kaptan, gemi kedisi
    ikisi(Y, K, X1 - 0.5, X1 - 0.1, Y0, Y0 + 0.45, -1.7, 1.7, '#3d4a55', 'konsol');
    const ekr = new Yigin(true), ekr2 = new Yigin(true);
    for (let z = -1.4; z <= 1.41; z += 0.7) { (Math.round(z / 0.7) % 2 ? ekr2 : ekr).kutu(X1 - 0.42, X1 - 0.4, Y0 + 0.47, Y0 + 0.72, z - 0.2, z + 0.2); SY.kutu(X1 - 0.43, X1 - 0.38, Y0 + 0.45, Y0 + 0.74, z - 0.22, z + 0.22, '#1d2329'); }
    for (let z = -1.5; z <= 1.5; z += 0.25) SY.kutu(X1 - 0.35, X1 - 0.25, Y0 + 0.45, Y0 + 0.47, z - 0.05, z + 0.05, ['#d33', '#3c3', '#fc3', '#39f'][Math.abs(Math.round(z * 4)) % 4]);   // düğmeler
    const dx = X1 - 1.0;
    ikisi(Y, K, dx - 0.08, dx + 0.08, Y0, Y0 + 0.4, -0.08, 0.08, '#4a3a2a', 'dumen');
    SY.geo(new THREE.TorusGeometry(0.2, 0.025, 6, 20), '#7a4a22', dx + 0.1, Y0 + 0.55, 0, PI / 2);
    for (let i = 0; i < 4; i++) SY.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), '#7a4a22', dx + 0.1, Y0 + 0.55, 0, 0, i * PI / 4, 0);
    SY.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 8), '#5a3a1a', dx + 0.03, Y0 + 0.55, 0, 0, 0, PI / 2);
    kat(K, dx + 0.07, dx + 0.13, Y0 + 0.32, Y0 + 0.78, -0.23, 0.23, 'dumen', false);
    const hx0 = X0 + 1.2, hx1 = X0 + 2.1, hz0 = B - 1.05, hz1 = B - 0.15;
    ikisi(Y, K, hx0, hx1, Y0, Y0 + 0.45, hz0, hz1, '#6b4a2e', 'harita');
    Y.kutu(hx0 + 0.04, hx1 - 0.04, Y0 + 0.45, Y0 + 0.455, hz0 + 0.04, hz1 - 0.3, '#e9dfb8');          // deniz haritası
    SY.kutu(hx0 + 0.3, hx1 - 0.25, Y0 + 0.455, Y0 + 0.46, hz0 + 0.1, hz0 + 0.12, '#c33');            // rota çizgisi
    // gemi kedisi: harita masasının köşesinde kıvrılmış turuncu tekir
    const kx = hx0 + 0.25, kz = hz1 - 0.15, ky = Y0 + 0.45;
    SY.geo(new THREE.SphereGeometry(0.13, 12, 8), '#e08a2e', kx, ky + 0.09, kz, 0, 0, 0); SY.geo(new THREE.SphereGeometry(0.085, 10, 8), '#e08a2e', kx + 0.13, ky + 0.16, kz);
    for (const s of [-1, 1]) SY.geo(new THREE.ConeGeometry(0.03, 0.06, 4), '#c06a1e', kx + 0.14, ky + 0.25, kz + s * 0.045);
    for (const s of [-1, 1]) SY.geo(new THREE.SphereGeometry(0.014, 6, 4), '#2a6a2a', kx + 0.2, ky + 0.18, kz + s * 0.03);
    for (let i = 0; i < 3; i++) SY.kutu(kx - 0.08 + i * 0.07, kx - 0.05 + i * 0.07, ky + 0.2, ky + 0.205, kz - 0.06, kz + 0.06, '#9a5418');   // tekir çizgileri
    const kuyruk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.24, 6), new THREE.MeshStandardMaterial({ color: '#e08a2e', roughness: 0.8 }));
    kuyruk.geometry.translate(0, 0.12, 0); kuyruk.position.set(kx - 0.11, ky + 0.06, kz); kuyruk.rotation.z = PI / 2.6; g.add(kuyruk);
    kat(K, kx - 0.13, kx + 0.22, ky, ky + 0.26, kz - 0.13, kz + 0.13, 'kedi');
    insan(SY, X1 - 1.55, Y0, 0.55, 0, 0.6, false, 3, { govde: '#f4f4f4', alt: '#1b2a44', sapka: '#f4f4f4', sac: '#8a8a8a' });   // kaptan
    SY.kutu(X1 - 1.6, X1 - 1.5, Y0 + 0.4, Y0 + 0.44, 0.45, 0.65, '#1b2a44');
    kat(K, X1 - 1.7, X1 - 1.4, Y0, Y0 + 0.63, 0.42, 0.68, 'yolcu', false);
    insan(SY, X0 + 1.0, Y0, -1.2, PI / 3, 0.6, false, 6, { govde: '#2b4a7a' });                     // vardiya zabiti
    kat(K, X0 + 0.85, X0 + 1.15, Y0, Y0 + 0.63, -1.35, -1.05, 'yolcu', false);
    // dam: radar direği ve dönen anten, sis düdüğü, ışıklar
    const rx = (X0 + X1) / 2;
    Y.kutu(rx - 0.06, rx + 0.06, Y1 + 0.1, Y1 + 0.85, -0.06, 0.06, '#d9d6cf');
    kat(K, rx - 0.07, rx + 0.07, Y1 + 0.1, Y1 + 0.85, -0.07, 0.07, 'kosk');
    const radar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: '#f2f2f0', roughness: 0.5 }));
    radar.position.set(rx, Y1 + 0.92, 0); g.add(radar);
    for (const sz of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), sz > 0 ? new THREE.MeshBasicMaterial({ color: '#2cff6a' }) : new THREE.MeshBasicMaterial({ color: '#ff3a2a' })); f.position.set(X1 - 0.6, Y0 + 0.4, sz * (B + 0.75)); g.add(f); }   // seyir fenerleri: sancak yeşil, iskele kırmızı
    for (const m of [Y.mesh(M.v), SY.mesh(M.v), C.mesh(M.cam), ekr.mesh(M.ekran), ekr2.mesh(M.ekranM)]) g.add(m);
    sahne.add(g);
    return { grup: g, K, radar, kuyruk, f: D.OLC[tip], L: o.gL, B: o.gB * 2, ic: [{ x0: X0 + T, x1: X1 - T, y0: Y0, y1: Y1, z0: -B + T, z1: B - T }], hava: [{ x0: X0 - 0.6, x1: X1 + 0.6, y0: Y0 - 0.4, y1: Y1 + 1.4, z0: -B - 1.1, z1: B + 1.1 }], cikis: [rx - 0.8, Y1 + 0.1, 0], ad: tip };
  }

  /* ==================== açık taşıtlar: parça = { grup, K, f, x, y, z, yaw, once } ==================== */
  const ACIK = { tram: null, vapur: null, gemi: null };
  const GEMI_G = {};
  const PARCA = [];   // o karede açık bütün parçalar (çarpışma, zemin, kamera)
  function poz(pr, x, y, z, yaw, sal) {
    if (!pr.once) pr.once = { x, y, z, yaw }; else { pr.once.x = pr.x; pr.once.y = pr.y; pr.once.z = pr.z; pr.once.yaw = pr.yaw; }
    pr.x = x; pr.y = y; pr.z = z; pr.yaw = yaw;
    pr.grup.position.set(x, y, z); pr.grup.rotation.set(sal || 0, yaw, 0, 'YXZ'); pr.grup.scale.setScalar(pr.f);
  }
  function yerel(pr, p, o) {   // dünya → parçanın yerel ekseni (ölçeksiz)
    const q = o || pr, c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = p.x - q.x, dz = p.z - q.z;
    return { x: (dx * c - dz * s) / pr.f, y: (p.y - q.y) / pr.f, z: (dx * s + dz * c) / pr.f };
  }
  // hava: taşıtın üstündeki ve yanındaki alçak hava; burada asılı duran dron da taşıtla gider (yürüyen vapura yetişip kapısından girebilmek için)
  function havada(pr, l) { for (const b of pr.hava || []) if (l.x > b.x0 && l.x < b.x1 && l.y > b.y0 && l.y < b.y1 && l.z > b.z0 && l.z < b.z1) return true; return false; }
  function icinde(pr, l, pay = 0) { for (const b of pr.ic || []) if (l.x > b.x0 - pay && l.x < b.x1 + pay && l.y > b.y0 - pay && l.y < b.y1 + pay && l.z > b.z0 - pay && l.z < b.z1 + pay) return b; return null; }
  function tasi(pr, p) {   // dron parçanın içindeyse ya da üstüne konmuşsa parçayla birlikte gider
    if (!pr.once || typeof uc === 'undefined' || !uc || uc.dustu) return false;
    const l = yerel(pr, p, pr.once);
    const ic = icinde(pr, l, 0.02) || havada(pr, l);
    let ustte = false;
    if (!ic && uc.yerde) for (const b of pr.K) if (b.inis && l.x > b.x0 - 0.02 && l.x < b.x1 + 0.02 && l.z > b.z0 - 0.02 && l.z < b.z1 + 0.02 && Math.abs(l.y - b.y1) < 0.25 / pr.f) { ustte = true; break; }
    if (!ic && !ustte) return false;
    const c = Math.cos(pr.yaw), s = Math.sin(pr.yaw), X = l.x * pr.f, Z = l.z * pr.f;
    p.x = pr.x + X * c + Z * s; p.z = pr.z - X * s + Z * c; p.y += pr.y - pr.once.y; uc.yaw += pr.yaw - pr.once.yaw;
    if (uc._son) uc._son.copy(p);   // taşıtla taşınmak ışınlanma sayılmasın
    return true;
  }

  function tramAc(t) {
    const R = window.IST_TRAMVAY;
    if (ACIK.tram && ACIK.tram.t !== t) { ACIK.tram.t.acik = false; }
    if (!TRAM_G) tramKur();
    t.acik = true;
    ACIK.tram = { t, parcalar: TRAM_G.gruplar.map((g, m) => ({ grup: g, K: TRAM_G.K[m], f: 1, ic: [{ x0: -R.MOD / 2 - 0.03, x1: R.MOD / 2 + 0.03, y0: TR.YER, y1: TR.TAV, z0: -TR.IC, z1: TR.IC }], cikis: [0.5, 0.84, 0] })), kapi: 0, kapiHedef: 0, uzat: 0, durakAd: '' };
    ACIK.tram.parcalar.forEach((pr) => { pr.grup.visible = true; });
  }
  function tramKapat() { if (!ACIK.tram) return; ACIK.tram.t.acik = false; TRAM_G.gruplar.forEach((g) => { g.visible = false; }); ACIK.tram = null; }
  function tekneAc(tur, t) {
    const tip = t.tip;
    if (ACIK[tur] && ACIK[tur].t !== t) tekneKapat(tur);
    if (!GEMI_G[tip]) GEMI_G[tip] = tip === 'vapur' ? vapurKur() : gemiKur(tip);
    const pr = GEMI_G[tip]; pr.once = null;
    t.acik = true; pr.grup.visible = true;
    ACIK[tur] = { t, pr };
  }
  function tekneKapat(tur) { const a = ACIK[tur]; if (!a) return; a.t.acik = false; a.pr.grup.visible = false; ACIK[tur] = null; }

  /* ---------- ekrandaki "neredesin" hapı ---------- */
  let HUD = null;
  function hud(metin) {
    if (!HUD) {
      HUD = document.createElement('div'); HUD.id = 'tsHud'; HUD.setAttribute('aria-live', 'polite');
      HUD.style.cssText = 'position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:6;background:rgba(10,17,18,.74);color:#fff;font:600 13px/1.3 system-ui,sans-serif;padding:5px 12px;border-radius:999px;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;display:none';
      document.body.appendChild(HUD);
    }
    if (!metin) { if (HUD.style.display !== 'none') HUD.style.display = 'none'; return; }
    if (HUD.textContent !== metin) HUD.textContent = metin;
    if (HUD.style.display === 'none') HUD.style.display = 'block';
  }
  const ISKELE = { eminonu: ['Eminönü', "'ne", "'nde"], karakoy: ['Karaköy', "'e", "'de"], kabatas: ['Kabataş', "'a", "'ta"], besiktas: ['Beşiktaş', "'a", "'ta"], uskudar: ['Üsküdar', "'a", "'da"],
    kadikoy: ['Kadıköy', "'e", "'de"], haydarpasa: ['Haydarpaşa', "'ya", "'da"], kanlica: ['Kanlıca', "'ya", "'da"], sariyer: ['Sarıyer', "'e", "'de"], rkavak: ['Rumeli Kavağı', "'na", "'nda"],
    akavak: ['Anadolu Kavağı', "'na", "'nda"], bebek: ['Bebek', "'e", "'te"], cengelkoy: ['Çengelköy', "'e", "'de"] };
  const bil = (m, s) => { if (typeof bildir === 'function') bildir(m, s || 2600); };
  const ses = (ad, x, y, z) => { if (window.ISTANBUL_SES && ISTANBUL_SES[ad]) ISTANBUL_SES[ad](x, y, z); };

  /* ---------- her kare (istanbul.js, taşıtlar yürüdükten sonra) ---------- */
  let zaman = 0, ipucu = 0;
  TS.adim = function (dt, p) {
    if (!I) { I = window.ISTANBUL; sahne = I && I.ctx && I.ctx.sahne; GECE = I && I.ctx && I.ctx.GECE; if (!sahne) { I = null; return; } }
    zaman += dt;
    const R = window.IST_TRAMVAY, D = window.IST_DENIZ;
    PARCA.length = 0;
    let hudMetin = '', tasindi = false;
    // --- tramvay: dronun en yakınındaki ---
    if (R && R.TRAM && R.TRAM.length && R.MOD) {
      let en = null, enD = Infinity;
      for (const t of R.TRAM) {
        if (!t.mod || Math.abs(t.x - p.x) > 12 || Math.abs(t.z - p.z) > 12) continue;
        for (const m of t.mod) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < enD && Math.abs(p.y - m.y) < 3) { enD = d; en = t; } }
      }
      const a = ACIK.tram;
      if (a) { let d = Infinity; for (const m of a.t.mod) d = Math.min(d, Math.hypot(m.x - p.x, m.z - p.z)); if (d > 6 || Math.abs(p.y - a.t.y) > 5) tramKapat(); }
      if (en && enD < 3.5 && (!ACIK.tram || (ACIK.tram.t !== en && enD < 2.5 && !TS.icMekan(p)))) tramAc(en);
      const A = ACIK.tram;
      if (A) {
        const t = A.t, ici = A.parcalar.some((pr) => pr.once && icinde(pr, yerel(pr, p), 0.02));
        // kapılar: durakta açılır, kalkmadan bir saniye önce bip bip bip ile kapanır. Dron kapının önündeyse biraz bekler
        const durakta = R.kapiAcik(t) && !t.donecek;
        if (durakta && t.bekle < 1.6 && A.uzat < 12) {
          let yakin = false;
          for (const pr of A.parcalar) { if (!pr.once) continue; const l = yerel(pr, p); if (l.x > TR.K0 - 0.3 && l.x < TR.K1 + 0.3 && Math.abs(l.z) < 1.4 && Math.abs(l.z) > 0.2 && l.y < 1.2) yakin = true; }
          if (yakin) { t.bekle += 1.5; A.uzat += 1.5; }
        }
        if (!durakta) A.uzat = 0;
        const hedef = durakta && t.bekle > 1.1 ? 1 : 0;
        if (hedef && !A.kapiHedef) {
          const d = R.sonrakiDurak(t), ad = d ? d.ad : '';
          A.durakAd = ad;
          if (enD < 6) { ses('gong', t.x, t.y + 0.6, t.z); bil(ici ? ad + ' durağı. Kapılar açıldı.' : ad + ' durağı. Kapılar açıldı: içeri girebilirsin!', 2400); }
        }
        if (!hedef && A.kapiHedef && enD < 6) ses('kapi', t.x, t.y + 0.6, t.z);
        A.kapiHedef = hedef;
        A.kapi += Math.max(-dt * 1.6, Math.min(dt * 1.6, hedef - A.kapi));
        // modülleri yerleştir, dronu taşı
        t.mod.forEach((m, i) => { const pr = A.parcalar[i]; poz(pr, m.x, m.y, m.z, m.yaw); });
        kanatKoy(A.kapi);
        for (const pr of A.parcalar) { if (!tasindi && tasi(pr, p)) tasindi = true; PARCA.push(pr); }
        const sd = R.sonrakiDurak(t); panoYaz(sd ? sd.ad : '');
        if (ici) hudMetin = 'T1 Tramvayı · ' + (durakta && sd ? sd.ad + ' durağındayız' : 'Sıradaki durak: ' + (sd ? sd.ad : '…'));
        else if (!durakta && enD < 1.6 && zaman > ipucu && typeof uc !== 'undefined' && uc && !uc.yerde && p.y < t.y + 0.8) { ipucu = zaman + 12; bil('Tramvayın kapıları durakta açılır. Durakta bekle, kapı açılınca içeri gir!', 3200); }
      }
    }
    // --- vapur ve gemi ---
    if (D && D.TEKNE) {
      for (const [tur, tipler, acR, kapR] of [['vapur', ['vapur'], 3.5, 7], ['gemi', ['tanker', 'konteyner'], 4, 9]]) {
        let en = null, enD = Infinity;
        for (const t of D.TEKNE) {
          if (!tipler.includes(t.tip)) continue;
          const T = D.TIPLER[t.tip]; if (!T) continue;
          const d = Math.hypot(t.x - p.x, t.z - p.z) - T.L / 2;
          if (d < enD && p.y < T.L * 0.5) { enD = d; en = t; }
        }
        const a = ACIK[tur];
        let suan = Infinity;
        if (a) { const T = D.TIPLER[a.t.tip]; suan = Math.hypot(a.t.x - p.x, a.t.z - p.z) - T.L / 2; if (suan > kapR) { tekneKapat(tur); suan = Infinity; } }
        if (en && enD < acR && (!ACIK[tur] || (ACIK[tur].t !== en && !TS.icMekan(p) && !havada(ACIK[tur].pr, yerel(ACIK[tur].pr, p)) && enD < suan - 1.5))) tekneAc(tur, en);
        const A = ACIK[tur];
        if (!A) continue;
        const t = A.t, pr = A.pr;
        poz(pr, t.x, t.py != null ? t.py : 0.05, t.z, t.yaw, t.sal || 0);
        if (!tasindi && tasi(pr, p)) tasindi = true;
        PARCA.push(pr);
        if (pr.radar) pr.radar.rotation.y = zaman * 1.8;
        if (pr.kuyruk) pr.kuyruk.rotation.x = Math.sin(zaman * 2.2) * 0.4;
        if (pr.bayrak) { pr.bayrak.rotation.y = Math.sin(zaman * 3.1) * 0.25; }
        if (icinde(pr, yerel(pr, p), 0.02)) {
          if (t.tip === 'vapur') {
            const k = D.sonrakiIskele(t), is = ISKELE[k];
            hudMetin = 'Vapurdasın · ' + (is ? (t.bekle > 0 ? is[0] + is[2] + ' iskelede' : is[0] + is[1] + ' gidiyor') : 'Boğaz\'da') + ' · Çay ocağı önde';
          } else hudMetin = 'Kaptan köşkündesin · Gemi ' + (t.yon > 0 ? 'Karadeniz\'e' : 'Marmara\'ya') + ' gidiyor';
        }
      }
    }
    hud(hudMetin);
  };

  /* ---------- çarpışma (index.html engelKontrol): kürenin parçaların kutularıyla teması ---------- */
  const _n = new THREE.Vector3();
  TS.carp = function (p, rD, temas) {
    let enYakin = Infinity;
    if (!PARCA.length) return enYakin;
    const rI = Math.min(rD, 0.16);   // içeride pervaneler koruma kafesinde gibi (dar koridor)
    for (const pr of PARCA) {
      const ref = pr.ic && pr.ic[0];
      if (Math.abs(p.x - pr.x) > (pr.L || 3) * pr.f + 2 || Math.abs(p.z - pr.z) > (pr.L || 3) * pr.f + 2) continue;
      const c = Math.cos(pr.yaw), s = Math.sin(pr.yaw);
      for (const B of pr.K) {
        const l = yerel(pr, p), r = (icinde(pr, l, 0.05) ? rI : rD) / pr.f;
        if (l.x < B.x0 - r || l.x > B.x1 + r || l.z < B.z0 - r || l.z > B.z1 + r) continue;
        if ((B.inis && l.y > B.y1 - 0.05 / pr.f) || l.y < B.y0 - r || l.y > B.y1 + r) continue;
        const qx = Math.min(Math.max(l.x, B.x0), B.x1), qy = Math.min(Math.max(l.y, B.y0), B.y1), qz = Math.min(Math.max(l.z, B.z0), B.z1);
        const dx = l.x - qx, dy = l.y - qy, dz = l.z - qz, d = Math.hypot(dx, dy, dz);
        let nx, ny, nz, pen;
        if (d > 1e-6) { enYakin = Math.min(enYakin, (d - r) * pr.f); if (d >= r) continue; nx = dx / d; ny = dy / d; nz = dz / d; pen = r - d; }
        else {   // merkez kutunun içinde: en kısa yoldan dışarı
          const sec = [[l.x - B.x0, -1, 0, 0], [B.x1 - l.x, 1, 0, 0], [l.z - B.z0, 0, 0, -1], [B.z1 - l.z, 0, 0, 1], [l.y - B.y0, 0, -1, 0]];
          if (!B.inis) sec.push([B.y1 - l.y, 0, 1, 0]);
          const e = sec.sort((a, b) => a[0] - b[0])[0]; nx = e[1]; ny = e[2]; nz = e[3]; pen = e[0] + r; enYakin = -1;
        }
        _n.set(nx * c + nz * s, ny, -nx * s + nz * c);
        temas(_n, pen * pr.f, 'tasit');
      }
    }
    return enYakin;
  };
  // zemin (index.html zeminY): dronun altındaki en yüksek taşıt yüzeyi
  TS.zemin = function (x, z, y) {
    let en = null;
    for (const pr of PARCA) {
      if (Math.abs(x - pr.x) > (pr.L || 3) * pr.f || Math.abs(z - pr.z) > (pr.L || 3) * pr.f) continue;
      const l = yerel(pr, { x, y: 0, z });
      for (const B of pr.K) {
        if (!B.inis || l.x <= B.x0 || l.x >= B.x1 || l.z <= B.z0 || l.z >= B.z1) continue;
        const h = pr.y + B.y1 * pr.f;   // tavan döşemesi zemin sayılmasın: kutunun altı dronun altında olmalı (index.html'deki 0,3'lük basamak payı içeride tavana ışınlıyordu)
        if (h <= y + 0.3 && pr.y + B.y0 * pr.f < y - 0.01 && (!en || h > en.h)) en = { h, ad: B.ad };
      }
    }
    return en;
  };
  TS.icMekan = function (p) { for (const pr of PARCA) if (icinde(pr, yerel(pr, p))) return true; return false; };
  // takip kamerası taşıtın duvarlarının dışına çıkmasın
  TS.kameraEngel = function (p, k) {
    let tmin = 1;
    for (const pr of PARCA) {
      const a = yerel(pr, p); if (!icinde(pr, a, 0.3)) continue;
      const b = yerel(pr, k), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      for (const B of pr.K) {
        let t0 = 0, t1 = tmin;
        for (const [o, d, lo, hi] of [[a.x, dx, B.x0, B.x1], [a.y, dy, B.y0, B.y1], [a.z, dz, B.z0, B.z1]]) {
          if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
          let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) [ta, tb] = [tb, ta];
          t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) break;
        }
        if (t0 <= t1 && t0 > 0.02 && t0 < tmin) tmin = t0;
      }
    }
    if (tmin < 1) { const t = Math.max(0.05, tmin - 0.08), dx = k.x - p.x, dy = k.y - p.y, dz = k.z - p.z; k.set(p.x + dx * t, p.y + dy * t, p.z + dz * t); }
  };
  // "Dışarı çık": taşıtın içindeysen damına (tramvayın tavanı, vapurun üst güvertesi, geminin köprü damı) çıkar
  TS.disari = function (p) {
    for (const pr of PARCA) {
      if (!icinde(pr, yerel(pr, p), 0.05) || !pr.cikis || typeof dronuKoy !== 'function') continue;
      const [lx, ly, lz] = pr.cikis, c = Math.cos(pr.yaw), s = Math.sin(pr.yaw), X = lx * pr.f, Z = lz * pr.f;
      const ayak = typeof fz !== 'undefined' && fz ? fz.ayak : 0.05;
      dronuKoy(pr.x + X * c + Z * s, pr.y + ly * pr.f + ayak, pr.z - X * s + Z * c, null, 'Dışarı çıktın: taşıtın damındasın, seni taşıyor. Kalkmak için yüksel.');
      return true;
    }
    return false;
  };
  // iniş cümleleri (index.html iniş bildirimi). '' = bildirim yok (araba kendi cümlesini söyledi)
  const SOZ = {
    tramvayIc: 'Tramvayın içine kondun! Sıradaki durağı tavandaki panodan izle.',
    tramvay: 'Tramvayın tavanına kondun: seni de götürüyor!',
    koltuk: 'Tramvayda bir koltuğa oturdun! İyi yolculuklar.',
    salon: 'Vapurun salonuna kondun. Çay ocağı ön tarafta!',
    sira: 'Vapurda ahşap bir sıraya oturdun. Martıları camdan izle!',
    cay: 'Çay tezgâhına kondun! Çaycı ince belli bardağa bir çay koydu.',
    kic: 'Vapurun kıç güvertesine kondun: martılar peşinde!',
    bas: 'Vapurun baş güvertesine kondun: rüzgâr yüzüne çarpıyor!',
    gezinti: 'Vapurun gezinti güvertesine kondun. Boğaz manzarası senin!',
    vapurUst: 'Vapurun üst güvertesine kondun (vapurla gidiyorsun!)',
    vkosk: 'Vapurun kaptan köşkünün damına kondun.',
    baca: 'Bacanın tepesine kondun! Dikkat, altından sıcak duman çıkar.',
    korkuluk: 'Korkuluğa tünedin, tıpkı bir martı gibi!',
    kopruustu: 'Geminin kaptan köşkündesin!',
    kosk: 'Kaptan köşkünün damına kondun: radar başının üstünde dönüyor!',
    konsol: 'Kumanda masasına kondun. Radar ekranında Boğaz\'daki gemiler görünüyor!',
    kanat: 'Köprü kanadına kondun. Yan kapıdan kaptan köşküne girebilirsin!',
    harita: 'Harita masasına kondun. Kırmızı çizgi geminin rotası.',
    kedi: 'Gemi kedisinin yanına kondun. Miyav!',
    dumen: 'Dümene kondun! Kaptan gülümsedi: "Rota sende!"',
    gemi: 'Geminin güvertesine kondun (gemiyle gidiyorsun!)',
    konteyner: 'Bir konteynerin üstüne kondun! İçinde neler taşınıyor acaba?',
  };
  TS.inisSozu = function (ad) {
    if (ad === 'otomobil' || ad === 'taksi' || ad === 'otobus') { const T = window.IST_TRAFIK; return T && T.binilen ? '' : (T && T.SOZ && T.SOZ[ad]) || undefined; }
    return SOZ[ad];
  };
  TS.acik = ACIK;
  window.IST_TASIT = TS;
})();
