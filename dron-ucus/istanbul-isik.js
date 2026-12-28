/* Maket İstanbul: TARİHÎ YAPILARIN GECE AYDINLATMASI
   Kullanıcı isteği (28 Ara 2026): "gece uçuşlarında veya gece görünümünde Ortaköy Camisi, Dolmabahçe Sarayı, Çırağan Sarayı,
   diğer köşkler, kıyıdaki camiler, saraylar özel bir ışıkla ışıklandırsın. Gecede o tarihi mekanlar kendini göstersin."

   Gerçekte bir yapı gece "her yeri eşit parlak" değildir: duvarın dibine dizilen projektörler yukarı bakar. Işık dipte
   güçlüdür, yükseldikçe söner; projektörlerin arası biraz karanlık kalır (duvarda yelpaze izleri). Kubbeyi kasnağın
   çevresindeki, minareyi şerefedeki lambalar aydınlatır. Burada da öyle hesaplanır.

   Yöntem: sahneye gerçek ışık kaynağı EKLENMEZ (telefonda her ışık bütün şehri yavaşlatır). Her yapının malzemesinin bir gece
   kopyası vardır; ışığın şiddeti gölgelendiricide yapının kendi ölçülerinden (metre) hesaplanır. Gündüz eski malzeme durur,
   yani gündüz hiçbir şey değişmez. Sudaki yansıma, kıyıdaki yapıların önüne serilen ışık şeritleridir: hepsi tek çizim.

   Yapının biçimine karışılmaz: parçalar (duvar, kubbe, minare, pencere) kutu ve silindirlerin ölçüsünden, minareler şerefe
   işaretlerinden (userData.serefe) tanınır. Yapının modeli değişse de ışık kendiliğinden uyar.
   Zaman yolculuklarında (eski dönemler) elektrik ışığı yoktur: bu dosya o zaman hiçbir şey yapmaz. */
(function () {
  'use strict';
  const L = {};
  const PI = Math.PI;

  /* ---------- hangi yapı hangi ışıkla ----------
     Renkler gerçek gece fotoğraflarına bakılarak seçildi (fotoğraf kullanılmaz, yalnız renk ve ışığın yönü örnek alındı).
     cephe: duvar projektörü, kubbe, minare; ic: pencereden görünen iç ışık, icOran: yanan pencere payı
     guc: genel şiddet, ara: projektör aralığı (gerçek metre) */
  const ALTIN = '#ffc169', SICAK = '#ffd493', BEYAZ = '#fff2dc', SOGUK = '#e6f2ee';
  const GENEL = {   // türe göre: aşağıda adı geçmeyen yapılar
    cami: { cephe: '#ffd08a', kubbe: '#e9e4d2', minare: '#ffdca0', ic: '#ffb45e', icOran: 0.8, guc: 0.85, ara: 7 },
    saray: { cephe: SICAK, kubbe: SICAK, minare: SICAK, ic: '#ffb45e', icOran: 0.25, guc: 0.9, ara: 7 },
    diger: { cephe: '#ffcf8c', kubbe: '#ffcf8c', minare: SICAK, ic: '#ffb45e', icOran: 0.2, guc: 0.8, ara: 7 },
  };
  const AYAR = {
    // Ortaköy: cepheler serin beyaz, kubbe ile minareler altın sarısı (gerçekteki ikili ışık)
    ortakoy: { cephe: '#e4f1ea', kubbe: '#ffbe62', minare: '#ffc877', ic: '#ffae52', icOran: 1, guc: 1.15, ara: 5 },
    // Dolmabahçe: bütün deniz cephesi boydan boya altın sarısı; Muayede Salonu biraz daha parlak
    dolmabahce: { cephe: '#ffb95c', kubbe: '#ffcf8a', minare: SICAK, ic: '#ff9d3c', icOran: 0.16, guc: 1.15, ara: 8 },
    // Çırağan: beyaz ışık, her pencere arasında dipten vuran projektör; otel olduğu için pencerelerin çoğu yanar
    ciragan: { cephe: '#fff0dc', kubbe: BEYAZ, minare: BEYAZ, ic: '#ffb050', icOran: 0.6, guc: 1.25, ara: 6 },
    beylerbeyi: { cephe: '#ffe3ac', kubbe: SICAK, minare: SICAK, ic: '#ffad50', icOran: 0.2, guc: 1.1, ara: 5.2 },
    kucuksu: { cephe: '#fff0d4', kubbe: SICAK, minare: SICAK, ic: '#ffae52', icOran: 0.7, guc: 1.15, ara: 4.8 },
    hidiv: { cephe: '#ffdfa6', kubbe: SICAK, minare: SICAK, ic: '#ffae52', icOran: 0.6, guc: 1.05, ara: 5 },
    kuleli: { cephe: '#fff3df', kubbe: '#f3f3e6', minare: BEYAZ, ic: '#ffb050', icOran: 0.45, guc: 1.2, ara: 6 },
    // Kız Kulesi (2024 gece fotoğrafları): taş kule şeftali sıcağı, ahşap fener katı ile direk beyaz, kurşun kubbe turkuaz
    kizkulesi: { cephe: '#ffd2a2', kubbe: '#8fe0ff', minare: '#fffaf0', kule: '#fbf4ee', ic: '#ffb452', icOran: 1, guc: 1.35, ara: 5 },
    rumelihisari: { cephe: '#ffc77c', kubbe: BEYAZ, minare: BEYAZ, ic: ALTIN, icOran: 0, guc: 0.95, ara: 11, kule: '#f2efe2' },
    anadoluhisari: { cephe: '#ffc77c', kubbe: BEYAZ, minare: BEYAZ, ic: ALTIN, icOran: 0, guc: 0.95, ara: 8, kule: '#f2efe2' },
    haydarpasa: { cephe: '#ffdca0', kubbe: SICAK, minare: SICAK, ic: '#ffb050', icOran: 0.35, guc: 1.1, ara: 6 },
    selimiye: { cephe: '#ffdfae', kubbe: SICAK, minare: SICAK, ic: '#ffb050', icOran: 0.3, guc: 0.9, ara: 9 },
    topkapi: { cephe: '#ffcf88', kubbe: '#e8e2cf', minare: SICAK, ic: '#ffb050', icOran: 0.2, guc: 0.95, ara: 7 },
    galata: { cephe: '#ffd596', kubbe: '#ffe6bd', minare: SICAK, ic: '#ffb452', icOran: 1, guc: 1.15, ara: 5 },
    // Tarihî Yarımada: duvarlar sıcak, kurşun kubbeler ay ışığı gibi serin; Yeni Cami baştan sona altın
    ayasofya: { cephe: '#ffe2c6', kubbe: '#f2dcc0', minare: '#fff0d2', ic: '#ffb050', icOran: 0.7, guc: 0.9, ara: 9 },
    sultanahmet: { cephe: '#ffcb80', kubbe: '#cfdcf2', minare: '#ffd48c', ic: '#ffb050', icOran: 0.8, guc: 1.0, ara: 8 },
    suleymaniye: { cephe: '#fff0d2', kubbe: '#dbe6f0', minare: '#ffe9c4', ic: '#ffb050', icOran: 0.8, guc: 1.0, ara: 8 },
    yenicami: { cephe: '#ffc873', kubbe: '#ffd99c', minare: '#ffd083', ic: '#ffb050', icOran: 0.8, guc: 1.1, ara: 6 },
    camlica: { cephe: '#f6f2e4', kubbe: '#dfe9f5', minare: '#fff0d6', ic: '#ffb866', icOran: 0.8, guc: 1.0, ara: 9 },
  };
  // ışıklandırılmayanlar: çatı denizi (Kapalıçarşı), anıt meydanı, fenerler ve kendi gösterisi olan kule
  const YOK = { kapalicarsi: 1, hipodrom: 1, camlicakule: 1, yoros: 1 };
  // geceye katılmayan malzemeler (yeşillik, su, kaya, demir)
  const HARIC = ['cimen', 'cimenD', 'selvi', 'cinar', 'kutuk', 'yesil', 'havuz', 'kaya', 'koyu', 'doseme', 'asfalt', 'kablo', 'okKoyu', 'okDoseme', 'kkKaya'];

  /* ---------- parçaları tanı: her köşeye ışığın nereden geldiği yazılır ----------
     aIsik (4 × Int16): [tür, taban (dm), boy (dm), çarpan (binde)]
     tür 0 duvar · 1 kubbe · 2 minare (1–2 şerefe) · 3 minare (3 şerefe) · 4 pencere camı · 5 çatı ve döşeme · 6 kule */
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _b = new THREE.Box3();
  function parcalar(dis, y) {
    const g = dis.children[0]; dis.updateMatrixWorld(true); _t.copy(g.matrixWorld).invert();   // dünya → yerel metre
    const L0 = [], S = [];
    dis.traverse((o) => {
      if (o.userData.serefe) { _m.multiplyMatrices(_t, o.matrixWorld); S.push([_m.elements[12], _m.elements[13], _m.elements[14], o.userData.serefe]); }
      if (!o.isMesh || o.isInstancedMesh || o.userData.ayri) return;   // I.birlestir ile aynı sıra ve aynı eleme
      const q = o.geometry; if (!q.boundingBox) q.computeBoundingBox();
      _m.multiplyMatrices(_t, o.matrixWorld); _b.copy(q.boundingBox).applyMatrix4(_m);
      const a = _b.min, b = _b.max;
      L0.push({ m: o.material, n: q.index ? q.index.count : q.attributes.position.count, tip: q.type, x0: a.x, x1: b.x, y0: a.y, y1: b.y, z0: a.z, z1: b.z, temel: !!o.userData.temel });
    });
    // minare eksenleri: aynı eksendeki şerefeler bir araya
    const eks = [];
    for (const [x, yy, z, r] of S) { let e = eks.find((q) => Math.hypot(q.x - x, q.z - z) < 0.6); if (!e) eks.push(e = { x, z, r, s: [] }); e.s.push(yy); e.r = Math.max(e.r, r); }
    for (const e of eks) { e.s.sort((a, b) => a - b); e.tepe = e.s[e.s.length - 1]; }
    return { L0, eks };
  }
  function siniflandir(P, id, tur, M) {
    const { L0, eks } = P;
    const kaba = [];   // yapının ana kütleleri
    for (const q of L0) {
      const w = q.x1 - q.x0, d = q.z1 - q.z0, h = q.y1 - q.y0; q.w = w; q.d = d; q.h = h; q.cx = (q.x0 + q.x1) / 2; q.cz = (q.z0 + q.z1) / 2;
      const e = eks.find((k) => Math.hypot(k.x - q.cx, k.z - q.cz) < k.r * 1.3 && Math.max(w, d) < k.r * 4);
      if (e) { q.e = e; q.t = e.s.length > 2 ? 3 : 2; continue; }
      if (q.m === M.cam) { q.t = 4; continue; }
      if (q.tip === 'SphereGeometry' && Math.max(w, d) > 2.2 && q.m === M.kursun) { q.t = 1; continue; }
      if (h < 0.9 && Math.min(w, d) > 1.5) { q.t = 5; continue; }                                     // döşeme, saçak, çatı levhası
      q.t = (tur === 'hisar' && q.tip === 'CylinderGeometry' && w > 8) ? 6 : 0;
      if (Math.min(w, d) >= 5 && h >= 3 && q.y0 < 60) kaba.push(q);
    }
    // ışık katları: yerden (0) ve büyük çatıların üstünden (kasnak, ikinci kademe)
    const kat = [0];
    for (const q of kaba.slice().sort((a, b) => a.y0 - b.y0)) if (q.y0 > kat[kat.length - 1] + 5) kat.push(q.y0);
    const tepe = kaba.reduce((a, q) => Math.max(a, q.y1), 6);
    const katOf = (yy) => { let k = 0; for (let i = 0; i < kat.length; i++) if (kat[i] <= yy + 0.8) k = i; return k; };
    for (const q of L0) if (q.t === 0 || q.t === 4 || q.t === 5 || q.t === 6) { const k = katOf(q.y0); q.taban = kat[k]; let u = 0; for (const b of kaba) if (Math.abs(b.y0 - kat[k]) < 5 || (k === 0 && b.y0 < 5)) u = Math.max(u, b.y1); q.boy = Math.max(4, (u || tepe) - q.taban); }
    // minarenin alt lambası: gövdenin çıktığı çatının üstü
    for (const e of eks) { let a = 0; for (const b of kaba) if (e.x > b.x0 - 3 && e.x < b.x1 + 3 && e.z > b.z0 - 3 && e.z < b.z1 + 3 && b.y1 < e.s[0] - 3) a = Math.max(a, b.y1); e.alt = a; }
    // ince süslerin (sütun, pilastr) hangi cepheye ait olduğu: en yakın ana kütlenin yüzü
    for (const q of L0) {
      if (q.t !== 0 || Math.min(q.w, q.d) >= 5 || Math.max(q.w, q.d) > 24) continue;
      let en = 1e9;
      for (const b of kaba) {
        if (q.y0 > b.y1 + 1 || q.y1 < b.y0 - 1) continue;
        for (const [u, nx, nz] of [[q.cx - b.x1, 1, 0], [b.x0 - q.cx, -1, 0], [q.cz - b.z1, 0, 1], [b.z0 - q.cz, 0, -1]]) {
          const yan = nx ? Math.max(0, b.z0 - q.cz, q.cz - b.z1) : Math.max(0, b.x0 - q.cx, q.cx - b.x1);
          const s = Math.abs(u) + yan * 3; if (u > -1.2 && s < en && s < 5) { en = s; q.nx = nx; q.nz = nz; }
        }
      }
    }
    return { kaba, kat, tepe };
  }
  function kosele(b, L0, y) {   // birleşik ağların köşelerine yaz
    const kova = new Map(); for (const q of L0) { if (!kova.has(q.m)) kova.set(q.m, []); kova.get(q.m).push(q); }
    const c = Math.cos(y.aci), sn = Math.sin(y.aci), sonuc = [];
    for (const mesh of b.children) {
      const qs = kova.get(mesh.material); if (!qs || !mesh.isMesh) continue;
      const g = mesh.geometry, N = g.attributes.normal.array, n = g.attributes.position.count;
      let top = 0; for (const q of qs) top += q.n; if (top !== n) continue;   // eşleşmiyorsa o parça eski hâliyle kalır
      const A = new Int16Array(n * 4); let o = 0;
      qs.forEach((q, qi) => {
        let t = q.t, a = 0, h = 0, w = 1000;
        if (t === 2 || t === 3) { const s = q.e.s; a = q.e.alt; h = s[0]; w = s[s.length - 1]; if (q.y1 < q.e.alt + 0.5) { t = 0; a = 0; h = q.e.alt; w = 1000; } else w = Math.round(w * 10); }
        else if (t === 1) { a = q.y0; h = q.h; }
        else { a = q.taban || 0; h = q.boy || 6; if (q.y1 < 3.4 && Math.max(q.w, q.d) > 25) w = 420;   // rıhtım ve teras duvarı: projektörün artan ışığı
          if (t === 4) w = ((qi * 7919 + (Math.round(q.cx * 3) * 31 + Math.round(q.y0) * 17 + Math.round(q.cz * 3) * 57)) % 1000 + 1000) % 1000; }
        const ta = Math.round(a * 10), th = Math.round(h * 10);
        for (let i = 0; i < q.n; i++, o++) {
          let ww = w;
          if (q.nx != null || q.nz != null) { const nx = N[o * 3], nz = N[o * 3 + 2], lx = nx * c - nz * sn, lz = nx * sn + nz * c; ww = 330 + 870 * Math.max(0, lx * (q.nx || 0) + lz * (q.nz || 0)); }
          if ((t === 0 || t === 6) && q.tip === 'CylinderGeometry' && q.w > 0.4 && Math.abs(q.w - q.d) < 0.2) ww = -Math.abs(ww);
          A[o * 4] = t; A[o * 4 + 1] = ta; A[o * 4 + 2] = th; A[o * 4 + 3] = ww;
        }
      });
      g.setAttribute('aIsik', new THREE.BufferAttribute(A, 4)); sonuc.push(mesh);
    }
    return sonuc;
  }

  /* Tek ağ hâlinde gelen yapı (bütün parçaları malzeme başına birleşmiş model, ör. fotoğraftan ölçülen Ortaköy Camii): kutu ve
     silindir yoktur; her üçgenin ışığı yerinden, yüzünün yönünden ve malzemesinden çıkarılır. */
  const adBul = (M, m) => Object.keys(M).find((k) => M[k] === m) || '';
  function tekAg(b, P, y, M) {
    const c = Math.cos(y.aci), sn = Math.sin(y.aci), s = y.olcek, U = [], { eks } = P;
    for (const mesh of b.children) {   // üçgen merkezleri, yerel metre
      if (!mesh.isMesh || mesh.geometry.index) continue; const ad = adBul(M, mesh.material); if (HARIC.includes(ad)) continue;
      const p = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array, n = p.length / 9, T = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) {
        let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9, X = 0, Y = 0, Z = 0, mz = 1e9;
        for (let j = 0; j < 3; j++) { const o = i * 9 + j * 3, qx = p[o] - y.x, qz = p[o + 2] - y.z, lx = (qx * c - qz * sn) / s, ly = (p[o + 1] - y.taban) / s, lz = (qx * sn + qz * c) / s; X += lx / 3; Y += ly / 3; Z += lz / 3; if (lx < mx) mx = lx; if (lx > Mx) Mx = lx; if (ly < my) my = ly; if (ly > My) My = ly; if (lz < mz) mz = lz; }
        T.set([X, Y, Z, mx, Mx, My], i * 6);
      }
      U.push({ mesh, ad, T, n, N, kursun: /kursun/i.test(ad) });
    }
    const eksen = (x, z, k) => eks.find((e) => Math.hypot(e.x - x, e.z - z) < e.r * k), gez = (f) => { for (const u of U) for (let i = 0; i < u.n; i++) f(u, u.T[i * 6], u.T[i * 6 + 1], u.T[i * 6 + 2], i); };
    // kubbe: minare dışındaki en yüksek kurşun; eteği, yarıçapın en büyük olduğu yer
    const K = { x: 0, z: 0, tepe: -1e9, R: 0, y0: 0 };
    gez((u, x, yy, z) => { if (u.kursun && yy > K.tepe && !eksen(x, z, 2.2)) { K.tepe = yy; K.x = x; K.z = z; } });
    gez((u, x, yy, z) => { if (!u.kursun || yy < K.tepe * 0.55 || eksen(x, z, 2.2)) return; const h = Math.hypot(x - K.x, z - K.z); if (h > K.R && h < K.tepe * 0.42) { K.R = h; K.y0 = yy; } });
    const ust = K.y0 * 0.84;   // kasnağın oturduğu çatı
    for (const e of eks) { e.alt = 0; gez((u, x, yy, z) => { const h = Math.hypot(e.x - x, e.z - z); if (yy > e.alt && yy < e.s[0] * 0.6 && h > e.r * 1.6 && h < e.r * 3.4) e.alt = yy; }); }
    // yansıma için cephe dilimleri: 3 m'lik her dilimin ön yüzü ve yüksekliği
    const dl = new Map();
    for (const u of U) if (!u.kursun) for (let i = 0; i < u.n; i++) {
      const [x, yy, z, mx, Mx, My] = u.T.subarray(i * 6, i * 6 + 6); if (yy < 1 || yy > ust + 1 || eksen(x, z, 1.6)) continue;
      for (let k = Math.floor(mx / 3); k <= Math.floor((Mx - 0.01) / 3); k++) { let d = dl.get(k); if (!d) dl.set(k, d = { x0: k * 3, x1: k * 3 + 3, y0: 0, y1: 0, z0: 1e9, z1: -1e9 }); d.y1 = Math.max(d.y1, Math.min(My, ust)); d.z0 = Math.min(d.z0, z); d.z1 = Math.max(d.z1, z); }
    }
    const kaba = [...dl.values()].filter((q) => q.y1 > 3).sort((a, d) => a.x0 - d.x0).map((q) => Object.assign(q, { w: 3, d: q.z1 - q.z0, h: q.y1, cx: q.x0 + 1.5, cz: (q.z0 + q.z1) / 2 }));
    const kutup = { t: 1, w: K.R * 2, d: K.R * 2, h: K.tepe - K.y0, cx: K.x, cz: K.z, y0: K.y0, y1: K.tepe };
    const aglar = U.map((u) => {
      const A = new Int16Array(u.n * 12), yivli = /yiv/i.test(u.ad);
      for (let i = 0; i < u.n; i++) {
        const x = u.T[i * 6], yy = u.T[i * 6 + 1], z = u.T[i * 6 + 2], e = eksen(x, z, 1.6); let t = 0, a = 0, h = ust, w = 1000;
        if (e && yy > e.alt - 0.5) { t = 2; a = e.alt; h = e.s[0]; w = e.s[e.s.length - 1] * 10; }
        else if (u.kursun) { if (yy > K.y0 - 0.6 && Math.hypot(x - K.x, z - K.z) < K.R + 1) { t = 1; a = K.y0; h = kutup.h; } else t = 5; }
        else { if (yy > ust) { a = ust; h = Math.max(4, K.y0 - ust); } else if (yy < 0) w = 420; if (yivli) w = -w; }
        for (let j = 0; j < 3; j++) A.set([t, Math.round(a * 10), Math.round(h * 10), Math.round(w)], i * 12 + j * 4);
      }
      u.mesh.geometry.setAttribute('aIsik', new THREE.BufferAttribute(A, 4)); return u.mesh;
    });
    P.L0 = [kutup]; return { aglar, K: { kaba, kat: [0], tepe: ust } };
  }

  /* Işığını kendisi söyleyen model (Kız Kulesi): her köşenin aIsik değeri modelle birlikte yazılmıştır (g.userData.isik). */
  function hazirAg(b, P, hz, M) {
    const aglar = [];
    for (const mesh of b.children) { const A = mesh.isMesh && hz.ag[adBul(M, mesh.material)]; if (!A || A.length !== mesh.geometry.attributes.position.count * 4) continue; mesh.geometry.setAttribute('aIsik', new THREE.BufferAttribute(A, 4)); aglar.push(mesh); }
    P.L0 = hz.kubbe ? [hz.kubbe] : []; return { aglar, K: { kaba: hz.kaba, kat: [0], tepe: hz.tepe } };
  }

  /* ---------- gece malzemesi ---------- */
  const lin = (r) => new THREE.Color(r).convertSRGBToLinear();
  const VS_BAS = 'attribute vec4 aIsik; varying vec4 isA; varying vec3 isP, isN; uniform vec3 isO; uniform vec3 isK;\n';
  const VS = `#include <begin_vertex>
    { vec3 q = position - isO; isP = vec3(q.x * isK.x - q.z * isK.y, q.y, q.x * isK.y + q.z * isK.x) / isK.z;
      isN = vec3(normal.x * isK.x - normal.z * isK.y, normal.y, normal.x * isK.y + normal.z * isK.x); isA = aIsik; }`;
  const FS_BAS = `varying vec4 isA; varying vec3 isP, isN; uniform vec3 isCephe, isKubbe, isMinare, isIc, isKule; uniform vec4 isS; uniform vec2 isH;
    float isDus(float h, float b) { float x = max(h, 0.0) / b; return 1.0 / (1.0 + x * sqrt(x)); }   // yukarı çıktıkça sönen ışık
    float isRas(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 isikHesap(vec3 alb, vec2 uv) {
      float t = floor(isA.x + 0.5), taban = isA.y * 0.1, boy = isA.z * 0.1, k = isA.w * 0.001; vec3 N = normalize(isN); bool yuvar = k < 0.0; k = abs(k);   // yuvarlak kule: yelpaze izi yok
      float alt = max(0.0, -N.y), ust = max(0.0, N.y); vec3 r;
      if (t > 3.5 && t < 4.5) {   // pencere camı: içerideki avizeler
        float h = clamp((isP.y - taban) / boy, 0.0, 1.0); vec2 yon = vec2(-N.z, N.x); float cita = max(smoothstep(0.80, 0.98, cos(isP.y * 6.28318 / 1.05)), smoothstep(0.80, 0.98, cos(dot(isP.xz, yon) * 6.28318 / 0.95)));   // pencere çıtaları
        return isIc * step(k, isS.z) * (0.20 + 0.18 * fract(k * 7.31)) * (1.2 - 0.75 * h) * (1.0 - 0.55 * cita);
      }
      if (t > 1.5 && t < 3.5) {   // minare: ışık çatıdan ve her şerefeden yukarı
        float s0 = isA.z * 0.1, s1 = isA.w * 0.1, y = isP.y, b = taban, ort = t > 2.5 ? (s0 + s1) * 0.5 : s1;
        if (y > s0 - 0.2) b = s0; if (y > ort - 0.2) b = ort; if (y > s1 - 0.2) b = s1;
        float e = 0.22 + 0.95 * isDus(y - b, 7.0) + alt * 0.6; r = isMinare * alb * e * (1.0 - 0.5 * ust);
      } else if (t > 0.5 && t < 1.5) {   // kubbe: kasnak çevresindeki lambalar, tepeye doğru söner
        float a = clamp(1.0 - N.y, 0.0, 1.0); r = isKubbe * alb * (0.10 + 1.15 * a * a + 0.55 * isDus(isP.y - taban, 1.8));
      } else {
        float h = isP.y - taban;
        if (t > 4.5 && t < 5.5) k = 0.75;
        vec2 yon = vec2(-N.z, N.x); float yl = length(yon), u = yl > 0.05 ? dot(isP.xz, yon / yl) : 0.0;
        float w = 0.8 + 0.17 * max(h, 0.0), q = 3.14159 * w / isS.y, m = yuvar ? 0.0 : 0.9 / (1.0 + q * q * (1.0 + 0.6 * q * q));   // yelpaze: yukarıda birbirine karışır
        float e = 0.10 + 0.90 * isDus(h, clamp(boy * 0.36, 2.4, 9.0));
        e *= 1.0 + m * cos(6.28318 * u / isS.y); e *= mix(0.55, 1.0, smoothstep(0.0, 0.9, h));
        e = mix(e, 0.06 + 0.14 * isDus(h, 3.0), smoothstep(0.35, 0.8, ust)); e += alt * 0.4;
        vec3 renk = t > 5.5 ? isKule : isCephe; r = renk * alb * e * k;
        #ifdef USE_MAP
        if (isH.x > 0.5 && yl > 0.5) {   // dokuya çizili pencereler: içi loş ya da yanan oda
          float cam = 1.0 - smoothstep(0.035, 0.12, dot(alb, vec3(0.2126, 0.7152, 0.0722))); vec2 hc = floor(uv * isH);
          r = mix(r, isIc * (0.16 + 0.30 * isRas(hc + 3.7)) * step(isRas(hc), isS.z) + isCephe * 0.012, cam);
        }
        #endif
      }
      return 1.0 - exp(-r * isS.x);   // projektör dibinde taşmasın: beyaza yumuşak yaklaşır
    }\n`;
  const HUCRE = { sarayCephe: [2, 2], ortakoyDuvar: [2, 2], kuleliCephe: [2, 2], garCephe: [2, 2], camiDuvar: [6, 3], ayasofyaCephe: [8, 2], kasnak: [1, 1], ayasofyaKasnak: [1, 1], okResim: [1, 1], okSebeke: [1, 1], kkResim: [1, 1] };   // okResim, okSebeke: Ortaköy'ün fotoğraftan ölçülen modeli
  function geceMalz(m, U, hucre) {
    const g = m.clone(); g.emissive = new THREE.Color(0); g.emissiveMap = null; g.emissiveIntensity = 1;
    const H = { value: new THREE.Vector2(hucre ? hucre[0] : 0, hucre ? hucre[1] : 0) };
    g.onBeforeCompile = (sh, rn) => {
      if (m.userData.kapiKes) m.onBeforeCompile(sh, rn);   // içine girilen yapıların kapı delikleri (istanbul-ic.js) gece de açık kalır
      Object.assign(sh.uniforms, U, { isH: H });
      sh.vertexShader = VS_BAS + sh.vertexShader.replace('#include <begin_vertex>', VS);
      sh.fragmentShader = FS_BAS + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#ifdef USE_MAP\n  totalEmissiveRadiance = isikHesap(diffuseColor.rgb, vUv);\n#else\n  totalEmissiveRadiance = isikHesap(diffuseColor.rgb, vec2(0.0));\n#endif');
    };
    g.customProgramCacheKey = () => 'istIsik1' + (m.userData.kapiKes ? m.customProgramCacheKey() : '');
    return g;
  }

  /* ---------- bir yapıyı ışıklandır (istanbul-yapilar.js çağırır: birleştirmeden hemen sonra) ---------- */
  const DEGIS = [], KIYI = [], HALE = [];   // [ağ, gündüz malzemesi, gece malzemesi]; kıyıdakiler (yansıma için)
  L.yapilar = [];
  L.yapi = function (I, id, tur, y, dis, b, M) {
    if (I.DONEM || YOK[id] || tur === 'fener' || !(I.ctx && I.ctx.GECE)) return;
    const A = Object.assign({}, GENEL[tur === 'cami' ? 'cami' : tur === 'saray' ? 'saray' : 'diger'], AYAR[id]);
    const P = parcalar(dis, y), hz = dis.children[0].userData.isik; let K, aglar;
    if (hz) ({ K, aglar } = hazirAg(b, P, hz, M));
    else if (P.eks.length && P.L0.length < 24 && P.L0.some((q) => q.n > 3000)) ({ K, aglar } = tekAg(b, P, y, M)); else { K = siniflandir(P, id, tur, M); aglar = kosele(b, P.L0, y); }
    const U = { isO: { value: new THREE.Vector3(y.x, y.taban, y.z) }, isK: { value: new THREE.Vector3(Math.cos(y.aci), Math.sin(y.aci), y.olcek) },
      isCephe: { value: lin(A.cephe) }, isKubbe: { value: lin(A.kubbe) }, isMinare: { value: lin(A.minare) }, isIc: { value: lin(A.ic) }, isKule: { value: lin(A.kule || A.cephe) },
      isS: { value: new THREE.Vector4(1.05 * A.guc, A.ara, A.icOran, 0) } };
    const haric = new Set(HARIC.map((k) => M[k])), onb = new Map();
    for (const mesh of aglar) {
      const m = mesh.material; if (haric.has(m) || !m.isMeshStandardMaterial || m.transparent) continue;
      let g = onb.get(m); if (!g) { const ad = adBul(M, m); onb.set(m, g = geceMalz(m, U, HUCRE[ad])); }
      DEGIS.push([mesh, m, g]);
    }
    L.yapilar.push(id);
    const kiyida = y.kiyi != null || y.su || I.kiyiUzak(y.x, y.z) < 14; if (kiyida) KIYI.push({ id, y, A, P, K }); HALE.push({ y, A, K, uzak: !kiyida });
  };

  /* ---------- sudaki yansıma ----------
     Düz suda h yüksekliğindeki bir ışık, bakanla yapının arasında D·h/(h + göz yüksekliği) uzaklığında görünür. Her cephe,
     kubbe ve minare için suya bir şerit serilir; dalgalar şeridi parçalar ve uzatır. Şerit suyun üstünde durduğu için kıyı ve
     tekneler onu kendiliğinden örter. Bütün yapılar tek ağ, tek çizim. */
  const SU = { v: { value: 0 }, u: { value: 1100 } };   // zaman; görüş uzaklığı (gezintide sis ve yağış kısaltır)
  function yansimaKur(I, sahne) {
    const F = [], Yn = [], H = [], C = [], ix = []; const _c = new THREE.Color();
    const ekle = (ax, az, bx, bz, bil, h0, h1, renk, k, hw = 0) => {   // cephe çizgisi a→b (ya da a'da bakana dönen şerit)
      if (!bil) { const L1 = Math.hypot(bx - ax, bz - az) || 1, ex = (bx - ax) / L1 * 0.6, ez = (bz - az) / L1 * 0.6; ax -= ex; az -= ez; bx += ex; bz += ez; }   // komşu şeritlerin yumuşak kenarları üst üste biner
      const nx = bil ? 1 : Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 8)); _c.copy(lin(renk)); const yum = bil ? 0.45 : Math.min(0.45, 1.2 / Math.max(0.1, Math.hypot(bx - ax, bz - az)));   // kenar yumuşaklığı (şeridin payı)
      for (let i = 0; i < nx; i++) for (let j = 0; j < 1; j++) {
        const o = F.length / 3, u0 = i / nx, u1 = (i + 1) / nx;
        for (const [u, v] of [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]) {
          F.push(ax + (bx - ax) * (bil ? 0 : u), v, az + (bz - az) * (bil ? 0 : u)); Yn.push(bil ? (u * 2 - 1) * hw : 0, bil ? 1 : 0, u);
          H.push(h0, h1, yum); C.push(_c.r * k, _c.g * k, _c.b * k);
        }
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    };
    for (const { y, A, P, K } of KIYI) {
      const s = y.olcek, c = Math.cos(y.aci), sn = Math.sin(y.aci), d = (lx, lz) => [y.x + (lx * c + lz * sn) * s, y.z + (-lx * sn + lz * c) * s];
      const duv = K.kaba.filter((q) => q.y0 < 6);
      if (y.kiyi != null && duv.length) {   // cephesi denize dönük (yerel −z): duvarları boylu boyunca dilimle
        const x0 = Math.min(...duv.map((q) => q.x0)), x1 = Math.max(...duv.map((q) => q.x1)), n = Math.max(1, Math.round((x1 - x0) / 3)), D = [];
        for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; let h = 0, z = 1e9; for (const q of duv) if (x > q.x0 && x < q.x1 && q.z0 < 25) { h = Math.max(h, q.y1); z = Math.min(z, q.z0); } D.push([Math.round(h), z]); }
        for (let i = 1; i < n - 1; i++) if (D[i][0] <= 2) D[i] = D[i - 1];   // iki kütle arasındaki dar boşluk

        for (let i = 0; i < n;) { let j = i; while (j < n && D[j][0] === D[i][0] && Math.abs(D[j][1] - D[i][1]) < 3) j++; if (D[i][0] > 2) { const a = d(x0 + (x1 - x0) * i / n, D[i][1]), b = d(x0 + (x1 - x0) * j / n, D[i][1]); ekle(a[0], a[1], b[0], b[1], false, 0, D[i][0] * s + y.taban, A.cephe, A.guc); } i = j; }
      } else for (const q of duv.sort((a, b) => b.w * b.d * b.h - a.w * a.d * a.h).slice(0, 2)) { const p = d(q.cx, q.cz); ekle(p[0], p[1], p[0], p[1], true, 0, q.y1 * s + y.taban, A.cephe, A.guc * 0.9, Math.min(q.w, q.d) / 2 * s); }
      const kb = P.L0.filter((q) => q.t === 1).sort((a, b) => b.w - a.w)[0];
      if (kb && kb.w > 5) { const p = d(kb.cx, kb.cz); ekle(p[0], p[1], p[0], p[1], true, kb.y0 * s + y.taban, kb.y1 * s + y.taban, A.kubbe, A.guc * 0.5, kb.w * 0.36 * s); }
      for (const e of P.eks) { const p = d(e.x, e.z); ekle(p[0], p[1], p[0], p[1], true, e.alt * s + y.taban, e.tepe * 1.25 * s + y.taban, A.minare, A.guc * 0.85, Math.max(0.22, e.r * 0.8 * s)); }
    }
    for (const [x, z, hw, h0, h1, renk, k] of SERIT) ekle(x, z, x, z, true, h0, h1, renk, k, hw);   // yalılar, köşkler ve kıyı camileri
    if (!F.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('aY', new THREE.Float32BufferAttribute(Yn, 3));
    g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      uniforms: { zaman: SU.v, gorus: SU.u }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `attribute vec3 aY, aC; attribute vec3 aH; varying float vY; varying vec3 vC; varying vec4 vS; varying vec2 vH, vP; varying vec3 vK;
        void main() {
          vec2 F = position.xz, K = cameraPosition.xz, d = normalize(K - F + 1e-4); if (aY.y > 0.5) F += vec2(-d.y, d.x) * aY.x;
          float D = distance(K, F), yc = max(cameraPosition.y, 0.3); d = (K - F) / max(D, 1e-3);
          float s0 = D * aH.x / (aH.x + yc) * 0.7, s1 = D * aH.y / (aH.y + yc), s = mix(s0, min(D * 0.97, s1 * 1.45 + 0.4), position.y);
          vec3 p = vec3(F.x + d.x * s, 0.035, F.y + d.y * s);
          float q = max(1.0 - s / D, 0.02); vC = aC; vS = vec4(D * q, aY.z * q, q, yc);   // şerit bakana doğru daralır: q ile oranlanınca kenarları her yerde aynı yumuşaklıkta kalır
          vY = aH.z; vH = aH.xy; vP = p.xz; vK = vec3(d, distance(cameraPosition, p));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      extensions: { derivatives: true },
      fragmentShader: `varying float vY; varying vec3 vC; varying vec4 vS; varying vec2 vH, vP; varying vec3 vK; uniform float zaman, gorus;
        void main() {
          float D = vS.x / vS.z, us = vS.y / vS.z, yc = vS.w, kalan = max(distance(cameraPosition.xz, vP), 0.05), s = max(D - kalan, 0.0), g = 1.0 / (1.0 + vK.z * 0.012);
          float t = zaman;
          vec2 w = vP + 0.35 * vec2(sin(vP.y * 1.1 + t * 0.6), sin(vP.x * 0.9 - t * 0.5)), fp = fwidth(vP); float fb = max(fp.x, fp.y) + 1e-4;
          #define DALGA(ax, az, hiz) sin(w.x * ax + w.y * az + t * hiz) * clamp(1.8 - fb * length(vec2(ax, az)) * 1.2, 0.0, 1.0)   // uzakta piksele sığmayan dalga söner: titremez
          float n = DALGA(1.9, 1.2, 1.1) + DALGA(-1.3, 2.2, -1.3) + 0.8 * DALGA(4.3, -3.4, 1.9) + 0.8 * DALGA(3.1, 4.9, -1.7) + 0.6 * DALGA(8.7, 6.1, 2.6) + 0.6 * DALGA(-7.3, 9.2, 2.9);
          // dalganın yüzü eğilince yansıma yukarı ya da aşağı kayar: şerit kırık kırık uzar
          float h = yc * s / kalan; h *= 1.0 + 0.16 * n * g;
          float yk = clamp((h - vH.x) / max(vH.y - vH.x, 0.01), 0.0, 2.0);
          float isik = 0.35 + 0.9 / (1.0 + pow(yk / 0.5, 1.6)), uc = (1.0 - smoothstep(0.7, 1.42, yk)) * smoothstep(vH.x * 0.62 - 0.02, vH.x * 1.12 + 0.01, h);
          float parca = 0.35 + 1.1 * smoothstep(-0.8, 1.9, n);
          float cosA = yc / max(vK.z, 0.01), fr = mix(0.16, 0.85, pow(1.0 - clamp(cosA, 0.0, 1.0), 3.0));
          float u = us + n * 0.09 * vY, kenar = smoothstep(0.0, vY, u) * (1.0 - smoothstep(1.0 - vY, 1.0, u));
          float sis = 1.0 - smoothstep(gorus * 0.11, gorus, vK.z);
          vec3 r = vC * isik * parca * fr * 0.5;
          vec3 q = pow(clamp(r, 0.0, 1.0), vec3(0.4545)) * 0.74 * uc * kenar * sis; gl_FragColor = vec4(q, 0.85 * max(q.r, max(q.g, q.b)));   // ışığın düştüğü yerde suyun mavisi çekilir: altın altın kalır
        }`,
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; mesh.userData.dinamik = true; mesh.name = 'gece-yansima';
    mesh.onBeforeRender = () => { SU.v.value = performance.now() / 1000 % 1000; SU.u.value = sahne.fog && sahne.fog.far ? Math.min(1100, sahne.fog.far) : 1100; };
    sahne.add(mesh); return mesh;
  }
  /* ışık halesi: aydınlık yapının çevresinde nemli gece havasının parlaması; uzaktan da "burada bir saray var" dedirtir. Tek çizim. */
  function haleKur(I, sahne) {
    const F = [], K0 = [], R = [], C = [], ix = [];
    for (const { y, A, K, uzak } of HALE) {
      const s = y.olcek, c = Math.cos(y.aci), sn = Math.sin(y.aci), duv = K.kaba.filter((q) => q.y0 < 6); if (!duv.length) continue;
      const x0 = Math.min(...duv.map((q) => q.x0)), x1 = Math.max(...duv.map((q) => q.x1)), z0 = Math.min(...duv.map((q) => q.z0)), z1 = Math.max(...duv.map((q) => q.z1)), h = Math.max(...duv.map((q) => q.y1));
      const W = Math.max(x1 - x0, 1), D = Math.max(z1 - z0, 1), yatik = W > D * 1.8, n = yatik ? Math.max(1, Math.round(W / 90)) : 1, r = Math.min(60, Math.max(D, h, yatik ? W / n : W) * 0.95), k = lin(A.cephe).multiplyScalar(A.guc * (uzak ? 0.6 : 1));
      for (let i = 0; i < n; i++) {
        const lx = x0 + W * (i + 0.5) / n, lz = (z0 + z1) / 2, o = F.length / 3;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { F.push(y.x + (lx * c + lz * sn) * s, y.taban + h * 0.5 * s, y.z + (-lx * sn + lz * c) * s); K0.push(a, b); R.push(r * s); C.push(k.r, k.g, k.b); }
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    if (!F.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K0, 2));
    g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: { gorus: SU.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float gorus; attribute vec2 aK; attribute float aR; attribute vec3 aC; varying vec2 vK; varying vec3 vC;
        void main() { vec4 p = viewMatrix * vec4(position, 1.0); float d = length(p.xyz); vK = aK;
          vC = aC * smoothstep(aR * 1.2, aR * 5.0, d) * (1.0 - smoothstep(gorus * 0.27, gorus * 1.18, d));   // yakında kaybolur (yapının kendisi görünür), ufukta da
          p.xyz *= max(0.2, 1.0 - aR * 0.9 / d); p.xy += aK * aR * 1.45 * max(0.2, 1.0 - aR * 0.9 / d); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 vK; varying vec3 vC; void main() { float r = length(vK); float a = exp(-r * r * 3.2) - 0.04; if (a <= 0.0) discard; gl_FragColor = vec4(vC * a * 0.11, 1.0); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; mesh.userData.dinamik = true; mesh.name = 'gece-kabuk'; sahne.add(mesh); return mesh;
  }

  /* ---------- kıyıdaki yalılar, köşkler ve mahalle camileri (istanbul-osm.js çağırır) ----------
     Bunlar şehrin ortak bina ağının içindedir; malzemesi değiştirilemez. Suya yakın olanların duvarına, kubbesine ve minaresine
     yalnız gece görünen ince bir "ışık kabuğu" giydirilir: duvarın kendi rengi × projektör ışığı, toplamalı karışımla eklenir.
     Pencereler karanlık kalsın diye şehrin pencere dokusu okunur. Bütün kabuklar tek çizim. */
  const KB = { p: [], c: [], uv: [], h: [] }, SERIT = [];
  const KIYI_UZAK = { cami: 9, kosk: 6, yali: 2.6 };   // suya en çok bu kadar uzak (maket metresi; 1 = 10 m)
  const IK = { cami: [lin('#ffd592'), 1.0], kosk: [lin('#ffe6bd'), 1.0], yali: [lin('#ffd9a2'), 0.62] };
  const BOS_UV = [1 / 64, 1 - 1 / 64];
  function kabukUcgen(a, b, c, ta, tb, tc, ha, hb, hc, r, g, bl, boy) {
    KB.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); KB.uv.push(ta[0], ta[1], tb[0], tb[1], tc[0], tc[1]);
    KB.h.push(ha, boy, hb, boy, hc, boy); for (let i = 0; i < 3; i++) KB.c.push(r, g, bl);
  }
  L.sayac = { cami: 0, kosk: 0, yali: 0 };
  L.bina = function (I, tur, yali, p, y0, ust, cx, cz, A, renk, pu, pv) {   // tür 2 cami, 3 kilise, 9 tarihî yapı (OpenStreetMap)
    const t = tur === 2 ? 'cami' : tur === 9 || tur === 3 ? 'kosk' : yali ? 'yali' : null; if (!t || !(I.ctx && I.ctx.GECE)) return;
    const uz = I.kiyiUzak(cx, cz); if (uz > KIYI_UZAK[t]) return;
    const [k, g] = IK[t], lu = renk.r * 0.30 + renk.g * 0.56 + renk.b * 0.14, ka = (q, w) => (q * 0.62 + lu * 0.38 + 0.03) * w * g, R = ka(renk.r, k.r), G = ka(renk.g, k.g), B = ka(renk.b, k.b), n = p.length, o = 0.025, vA = (ust - y0) / pv, H = ust - y0;
    let cevre = 0;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], Lk = Math.hypot(dx, dz); if (Lk < 0.01) continue;
      const nx = dz / Lk * o, nz = -dx / Lk * o, u0 = cevre / pu, u1 = (cevre + Lk) / pu; cevre += Lk;
      const A0 = [a[0] + nx, y0, a[1] + nz], B0 = [b[0] + nx, y0, b[1] + nz], B1 = [b[0] + nx, ust, b[1] + nz], A1 = [a[0] + nx, ust, a[1] + nz];
      kabukUcgen(A0, B0, B1, [u0, 1 - vA], [u1, 1 - vA], [u1, 1], 0, 0, H, R, G, B, H); kabukUcgen(A0, B1, A1, [u0, 1 - vA], [u1, 1], [u0, 1], 0, H, H, R, G, B, H);
    }
    L.sayac[t]++; if (uz < 5) SERIT.push([cx, cz, Math.min(3.2, Math.sqrt(A) * 0.42), 0, ust, t === 'yali' ? '#ffcf90' : '#ffd592', t === 'yali' ? 0.38 : 0.7]);
  };
  L.camiler = function (I, kubbe, minare) {   // kıyı camilerinin kubbesi ve minaresi
    if (I.DONEM || !(I.ctx && I.ctx.GECE)) return;
    const ku = lin('#e6e6da'), mi = lin('#ffd592');
    const nok = (x, z, r, y, i, n) => { const a = i / n * PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
    const kusak = (x, z, r0, y0, h0, r1, y1, h1, n, k, g, boy) => {   // iki halka arasındaki yüzey
      for (let i = 0; i < n; i++) {
        const a = nok(x, z, r0, y0, i, n), b = nok(x, z, r0, y0, i + 1, n), c = nok(x, z, r1, y1, i + 1, n), d = nok(x, z, r1, y1, i, n);
        kabukUcgen(a, b, c, BOS_UV, BOS_UV, BOS_UV, h0, h0, h1, k.r * g, k.g * g, k.b * g, boy); kabukUcgen(a, c, d, BOS_UV, BOS_UV, BOS_UV, h0, h1, h1, k.r * g, k.g * g, k.b * g, boy);
      }
    };
    for (const [x, y, z, r] of kubbe) {
      if (I.kiyiUzak(x, z) > KIYI_UZAK.cami) continue;
      for (let j = 0; j < 4; j++) { const f0 = j / 4 * PI / 2, f1 = (j + 1) / 4 * PI / 2; kusak(x, z, r * 1.02 * Math.cos(f0), y + r * 0.92 * Math.sin(f0), r * Math.sin(f0), r * 1.02 * Math.cos(f1), y + r * 0.92 * Math.sin(f1), r * Math.sin(f1), 14, ku, 0.16, r); }
    }
    for (const [x, y, z, h, r] of minare) {
      const u = I.kiyiUzak(x, z); if (u > KIYI_UZAK.cami) continue; const s = h * 0.78;   // şerefe yüksekliği (istanbul-osm.js camiKur ile aynı)
      kusak(x, z, r * 1.14, y, 0, r * 1.06, y + s, s, 10, mi, 0.34, h * 0.7); kusak(x, z, r * 1.06, y + s + 0.08, 0, r * 1.05, y + h, h - s, 10, mi, 0.4, h * 0.3); kusak(x, z, r * 1.1, y + h, h - s, 0, y + h + r * 4.6, h - s + r * 4.6, 8, mi, 0.2, h * 0.3);
      if (u < 7) SERIT.push([x, z, Math.max(0.2, r * 1.3), 0.3, y + h, '#ffd592', 0.7]);
    }
  };
  function kabukKur(I, sahne) {
    if (!KB.p.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(KB.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(KB.uv, 2));
    g.setAttribute('aH', new THREE.Float32BufferAttribute(KB.h, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(KB.c, 3));
    const m = new THREE.ShaderMaterial({ uniforms: { doku: { value: I.pencereDoku() }, gorus: SU.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: 'attribute vec2 aH; attribute vec3 aC; varying vec2 vU, vH; varying vec3 vC; varying float vD; void main() { vec4 p = viewMatrix * vec4(position, 1.0); vU = uv; vH = aH; vC = aC; vD = length(p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform sampler2D doku; uniform float gorus; varying vec2 vU, vH; varying vec3 vC; varying float vD;
        void main() {
          vec3 t = texture2D(doku, vU).rgb; t *= t;   // sRGB → doğrusal (yaklaşık)
          float e = 0.12 + 0.95 / (1.0 + pow(max(vH.x, 0.0) / max(vH.y * 0.42, 0.25), 1.6));
          vec3 r = 1.0 - exp(-vC * t * e * 1.1); gl_FragColor = vec4(pow(r, vec3(0.4545)) * (1.0 - smoothstep(gorus * 0.11, gorus, vD)) * 0.85, 1.0);
        }` });
    KB.p = KB.uv = KB.h = KB.c = [];   // bellek
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; mesh.name = 'gece-kabuk'; mesh.userData.dinamik = true; sahne.add(mesh); return mesh;
  }

  /* ---------- KUR (istanbul.js, en sonda) ---------- */
  L.kur = function (I, sahne) {
    const GECE = I.ctx && I.ctx.GECE; if (!GECE || I.DONEM || !DEGIS.length) return;
    for (const m of [yansimaKur(I, sahne), haleKur(I, sahne), kabukKur(I, sahne)]) if (m) GECE.nesne.push(m);
    if (typeof renderer !== 'undefined' && renderer.capabilities.maxVaryings < 12) return;   // çok eski ekran kartı: yapılar eski gece hâliyle kalır
    // gece / gündüz: zamanUygula, GECE.nesne içindeki her nesnenin visible değerini yazar; burada malzeme değişir
    let acik = false;
    GECE.nesne.push({ get visible() { return acik; }, set visible(v) { if (v === acik) return; acik = v; for (const [mesh, gunduz, gece] of DEGIS) mesh.material = v ? gece : gunduz; } });
  };
  window.IST_ISIK = L;
})();
