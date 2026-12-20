/* Maket İstanbul: insanlar, esnaf, balıkçılar, güvercinler, nostaljik tramvay, balık-ekmek tekneleri.
   Kullanıcı (7 Ara 2026): "İstanbul kalabalık bir yer, insan detaylarını unutma. İstiklal ve Kapalıçarşı esnafı,
   Yeni Cami ve Eminönü canlansın, Galata Köprüsü'nde ve Haliç'te balık tutanlar, tarihi balıkçı tekneleri olsun."
   Herkes özgün, basit (alçak çokgen) figür; gerçek kişi ya da marka yok. Ölçek araçlarla aynı (≈1:4, boy 0,42).
   Yalnız dronun yakınındaki bölgeler canlandırılır (performans); uzaktaki bölgelerin insanları gizlenir.
   Başka modüller (camiler, çarşı) IST_INSAN.ekle ile duran figür ekleyebilir. */
(function () {
  'use strict';
  const H = {}, PI = Math.PI;
  let I = null, sahne = null;
  const rnd = (() => { let t = 90210; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; })();
  const sec = (a) => a[(rnd() * a.length) | 0];

  /* ---------- figür geometrileri (yerel: +x ileri, ayak tabanı y=0) ---------- */
  function renkliKutu(ps, w, h, d, x, y, z, renk) { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.translate(x, y + h / 2, z); boya(b, renk); ps.push(b); }
  function boya(g, renk) { const c = new THREE.Color(renk), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  function birlestir(ps) {
    let n = 0; ps.forEach((p) => (n += p.attributes.position.count));
    const pz = new Float32Array(n * 3), no = new Float32Array(n * 3), co = new Float32Array(n * 3); let o = 0;
    for (const p of ps) { if (!p.attributes.normal) p.computeVertexNormals(); pz.set(p.attributes.position.array, o * 3); no.set(p.attributes.normal.array, o * 3); co.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); return g;
  }
  const BOY = 0.42, INSAN_K = 0.62;
  // deri: 1 olan köşeler örnek rengiyle çarpılmaz (eller, boyun, ayakkabı); gölgelendiricide istanbul-insan deriYama
  function deriIsaretle(g, deri) { const n = g.attributes.position.count; g.setAttribute('deri', new THREE.BufferAttribute(new Float32Array(n).fill(deri ? 1 : 0), 1)); return g; }
  function birlestirD(ps) { const g = birlestir(ps); let n = 0; const d = new Float32Array(g.attributes.position.count); for (const p of ps) { const a = p.attributes.deri, c = p.attributes.position.count; if (a) d.set(a.array, n); n += c; } g.setAttribute('deri', new THREE.BufferAttribute(d, 1)); return g; }
  function deriYama(m) {   // örnek rengi deri köşelerine uygulanmaz
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float deri;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n  vColor.xyz = mix(vColor.xyz, color.xyz, deri);\n#endif');
    };
    m.customProgramCacheKey = () => 'insanDeri';
    return m;
  }
  const TEN_R = '#d6a384';
  function govdeGeo() {   // gövde: omuzlar geniş, bel dar (gömlek/ceket rengi örnekten); boyun ten rengi
    const ps = [];
    const g = new THREE.CylinderGeometry(0.088, 0.068, 0.17, 7, 1, true).toNonIndexed(); g.scale(0.58, 1, 1); g.translate(0, 0.275, 0); boya(g, '#ffffff'); ps.push(deriIsaretle(g, 0));
    const o = new THREE.SphereGeometry(0.088, 7, 2, 0, PI * 2, 0, PI * 0.32).toNonIndexed(); o.scale(0.58, 0.35, 1); o.translate(0, 0.355, 0); boya(o, '#ffffff'); ps.push(deriIsaretle(o, 0));   // omuz yuvarlağı
    const k = new THREE.CylinderGeometry(0.075, 0.07, 0.035, 7, 1, true).toNonIndexed(); k.scale(0.6, 1, 1); k.translate(0, 0.205, 0); boya(k, '#2b2b30'); ps.push(deriIsaretle(k, 1));   // kemer
    const b = new THREE.CylinderGeometry(0.021, 0.024, 0.04, 5, 1, true).toNonIndexed(); b.translate(0, 0.375, 0); boya(b, TEN_R); ps.push(deriIsaretle(b, 1));   // boyun
    return birlestirD(ps);
  }
  function kolGeo() {   // tek kol, omuzdan sarkar (y: 0 → −0,17): kol örnek renginde, el ten rengi
    const ps = [];
    const k = new THREE.CylinderGeometry(0.02, 0.017, 0.14, 5, 1, true).toNonIndexed(); k.translate(0, -0.07, 0); boya(k, '#ffffff'); ps.push(deriIsaretle(k, 0));
    const e = new THREE.BoxGeometry(0.026, 0.036, 0.022).toNonIndexed(); e.translate(0, -0.155, 0); boya(e, TEN_R); ps.push(deriIsaretle(e, 1));
    return birlestirD(ps);
  }
  function bacakGeo() {   // tek bacak, kalçadan sarkar (y: 0 → −0,2); ayakkabı koyu
    const ps = [];
    const b = new THREE.CylinderGeometry(0.03, 0.024, 0.185, 5, 1, true).toNonIndexed(); b.translate(0, -0.1, 0); boya(b, '#ffffff'); ps.push(deriIsaretle(b, 0));
    const a = new THREE.BoxGeometry(0.075, 0.025, 0.045).toNonIndexed(); a.translate(0.014, -0.195, 0); boya(a, '#262220'); ps.push(deriIsaretle(a, 1));
    return birlestirD(ps);
  }
  function basGeo() {   // baş: hafif uzun yüz, burun; ten tonu örnekten (saç ayrı)
    const ps = [];
    const g = new THREE.SphereGeometry(0.043, 8, 6).toNonIndexed(); g.scale(0.95, 1.1, 0.9); g.translate(0, 0.418, 0); boya(g, '#e2b394'); ps.push(g);
    const n = new THREE.BoxGeometry(0.012, 0.018, 0.012).toNonIndexed(); n.translate(0.041, 0.415, 0); boya(n, '#d29a7a'); ps.push(n);
    return birlestir(ps);
  }
  function sacGeo(uzun) {   // saç: kısa (başın üstü ve arkası) ya da uzun (omuza iner); renk örnekten
    const ps = [];
    const s = new THREE.SphereGeometry(0.047, 8, 4, 0, PI * 2, 0, PI * 0.5).toNonIndexed(); s.scale(0.98, 1.0, 0.94);
    const p = s.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.02 && p.getY(i) < 0.018) p.setY(i, 0.018);   // alın açık
    s.translate(-0.003, 0.421, 0); boya(s, '#ffffff'); ps.push(s);
    const a = new THREE.SphereGeometry(0.046, 5, 3, PI * 0.5, PI, PI * 0.3, PI * 0.45).toNonIndexed(); a.scale(0.95, 1, 0.93); a.translate(-0.004, 0.418, 0); boya(a, '#ffffff'); ps.push(a);   // ense
    if (uzun) { const u = new THREE.CylinderGeometry(0.045, 0.05, 0.11, 5, 1, true, PI * 0.5, PI).toNonIndexed(); u.scale(0.8, 1, 1); u.translate(-0.008, 0.37, 0); boya(u, '#ffffff'); ps.push(u); }
    return birlestir(ps);
  }
  function ortuGeo() {   // başörtüsü: başı ve boynu saran, omuza inen
    const ps = [];
    const s = new THREE.SphereGeometry(0.052, 8, 5, 0, PI * 2, 0, PI * 0.62).toNonIndexed(); s.scale(0.98, 1.08, 0.94); s.translate(0, 0.414, 0);
    const p = s.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.025 && p.getY(i) < 0.432) p.setX(i, 0.025);   // yüz açık
    boya(s, '#ffffff'); ps.push(s);
    const c = new THREE.CylinderGeometry(0.05, 0.088, 0.065, 8, 1, true).toNonIndexed(); c.scale(0.7, 1, 1); c.translate(-0.005, 0.36, 0); boya(c, '#ffffff'); ps.push(c);
    return birlestir(ps);
  }
  function etekGeo() {   // uzun etek / pardösü eteği: bacakları örter
    const g = new THREE.CylinderGeometry(0.068, 0.105, 0.21, 8, 1, true).toNonIndexed(); g.scale(0.75, 1, 1); g.translate(0, 0.1, 0); boya(g, '#ffffff'); return birlestir([g]);
  }
  /* eşyalar (yerel: gövdeye ya da sağ kola bağlı) */
  function sirtGeo() { const ps = []; renkliKutu(ps, 0.05, 0.11, 0.1, -0.072, 0.235, 0, '#ffffff'); renkliKutu(ps, 0.02, 0.05, 0.08, -0.1, 0.24, 0, '#dddddd'); return birlestir(ps); }   // sırt çantası
  function cantaGeo() { const ps = []; renkliKutu(ps, 0.05, 0.06, 0.022, 0.0, 0.19, 0.105, '#ffffff'); const k = new THREE.BoxGeometry(0.008, 0.2, 0.006).toNonIndexed(); k.rotateX(0.5); k.translate(0, 0.29, 0.05); boya(k, '#bbbbbb'); ps.push(k); return birlestir(ps); }   // omuz çantası
  function posetGeo() { const ps = []; renkliKutu(ps, 0.03, 0.075, 0.06, 0, -0.245, 0, '#ffffff'); const s = new THREE.BoxGeometry(0.004, 0.04, 0.03).toNonIndexed(); s.translate(0, -0.165, 0); boya(s, '#e0e0e0'); ps.push(s); return birlestir(ps); }   // elde poşet
  function tepsiGeo() {   // çaycının askılı tepsisi: elde halka, üç zincir, tepside ince belli bardaklar
    const ps = [];
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2, z = new THREE.CylinderGeometry(0.0015, 0.0015, 0.09, 3).toNonIndexed(); z.rotateZ(Math.cos(a) * 0.35); z.rotateX(Math.sin(a) * 0.35); z.translate(Math.cos(a) * 0.016, -0.2, Math.sin(a) * 0.016); boya(z, '#c9c9c9'); ps.push(z); }
    const t = new THREE.CylinderGeometry(0.045, 0.045, 0.006, 9).toNonIndexed(); t.translate(0, -0.245, 0); boya(t, '#cfd2d4'); ps.push(t);
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, b = new THREE.CylinderGeometry(0.008, 0.006, 0.02, 4, 1, true).toNonIndexed(); b.translate(Math.cos(a) * 0.026, -0.232, Math.sin(a) * 0.026); boya(b, '#9e2a14'); ps.push(b); }
    return birlestir(ps);
  }
  function yukGeo() {   // hamalın sırtındaki yük: semer ve üst üste denkler
    const ps = []; renkliKutu(ps, 0.05, 0.13, 0.13, -0.075, 0.22, 0, '#5a4030');
    renkliKutu(ps, 0.13, 0.12, 0.17, -0.125, 0.3, 0, '#ffffff'); renkliKutu(ps, 0.11, 0.09, 0.15, -0.12, 0.42, 0.01, '#e8e0d0');
    return birlestir(ps);
  }
  function oltaGeo() {   // olta kamışı ve misina (yerel +x ileri, eldeki noktadan)
    const ps = [];
    const k = new THREE.CylinderGeometry(0.006, 0.01, 1.3, 4).toNonIndexed(); k.rotateZ(-PI / 2 + 0.55); k.translate(0.54, 0.55, 0); boya(k, '#3a3027'); ps.push(k);
    const m = new THREE.CylinderGeometry(0.002, 0.002, 1, 3).toNonIndexed(); m.translate(0, -0.5, 0); m.scale(1, 1, 1); m.translate(1.08, 0.86, 0); boya(m, '#e8e8e8'); ps.push(m);
    return birlestir(ps);
  }

  const RENK_UST = ['#2f3d52', '#6b1f2a', '#1f4e5a', '#d8d2c6', '#3c3c3c', '#7a5a3a', '#4b5d33', '#b04a30', '#284a8a', '#f0ede6', '#9c7a4a', '#5a2f5f', '#c9a23a', '#264d3b', '#8a8f96'];
  const RENK_ALT = ['#22252b', '#2d3442', '#3b3a36', '#4a4036', '#1f2630', '#5b5148', '#272320'];
  const RENK_ORTU = ['#e8d6c0', '#3a5a7a', '#7a2f3a', '#d9c3a0', '#2e4a3a', '#b98aa0', '#f2efe8', '#5d4a6b', '#a7b3bd'];
  const TEN = [1.0, 0.96, 0.9, 0.84, 1.03, 0.78];
  const SAC_R = ['#1e1714', '#1e1714', '#2e211a', '#3b2a20', '#5a3d28', '#7a5a3c', '#a98458'];

  /* ---------- kişiler ---------- */
  const KISI = [];   // { x, z, y, yaw, v, tip, bolge, faz, ... }
  const BOLGE = [];  // { ad, x, z, r, aktif, kisiler: [] }
  function kisi(o) {
    const k = Object.assign({ y: 0, yaw: rnd() * PI * 2, v: 0, faz: rnd() * 10, tip: 'duran', kadin: rnd() < 0.48 }, o);
    k.ortu = o.ortu != null ? o.ortu : k.kadin && rnd() < 0.55; k.etek = k.kadin && (k.ortu ? rnd() < 0.75 : rnd() < 0.35);
    k.ust = k.ust || sec(RENK_UST); k.alt = sec(RENK_ALT); k.ortuR = sec(RENK_ORTU); k.ten = sec(TEN);
    // saç: renk ve boy; eşya: sırt çantası, omuz çantası, elde poşet (esnaf, balıkçı, oturan ve görevlide yok)
    k.sacR = sec(SAC_R); if (rnd() < 0.12) k.sacR = sec(['#8e8c88', '#b5b3ae', '#d3d1cb']);   // kır saçlı
    k.sacU = k.kadin && !k.ortu && rnd() < 0.8;
    if (o.esya === undefined && !o.esnaf && !o.gorevli && k.tip !== 'balikci' && k.tip !== 'oturan' && k.tip !== 'esnaf') {
      const r = rnd(); k.esya = r < (k.cocuk ? 0.45 : 0.1) ? 'sirt' : r < 0.1 + (k.kadin ? 0.32 : 0.07) ? 'canta' : r < 0.32 + (k.kadin ? 0.12 : 0.05) ? 'poset' : null;
    }
    if (k.esya) k.esyaR = k.esya === 'poset' ? sec(['#f4f1ea', '#e9e2cf', '#c79a5a', '#d6403a', '#2e6db0', '#f4f1ea']) : k.esya === 'yuk' ? sec(['#b49a72', '#8a6a48', '#c9b28a', '#6f7f5a']) : sec(['#2a2a2e', '#6a3a28', '#2e4a6b', '#7a2f3a', '#3d3d3d', '#a87a4a', '#264d3b']);
    if (I && I.DONEM) {   // zaman yolculuğu: kaftan, entari, cepken renkleri; uzun giysi, kadınlar ferace ve yaşmaklı
      if (!o.ust || !o.gorevli) k.ust = sec(['#7a2e24', '#2f4a6b', '#5e6b3a', '#8a6a45', '#a3352a', '#3e3a52', '#c9a46a', '#efe9dc']);
      k.alt = sec(['#3b3026', '#4a3a2a', '#2f3440', '#6b4a30']); k.etek = k.kadin || rnd() < 0.7; if (k.kadin) { k.ortu = true; k.ortuR = sec(['#efe9dc', '#e8d6c0', '#2f3440', '#5e3f28']); }
    }
    // INSAN_K: öğretmen isteği (15 Ara 2026), insanlar binaların yanında iri duruyordu; boy 0,42 → ≈0,26 maket m (1:6,7'de 1,75 m)
    k.olcek = INSAN_K * (k.kadin ? 0.93 : 1) * (0.94 + rnd() * 0.12) * (k.cocuk ? 0.72 : 1);
    KISI.push(k); return k;
  }
  H.ekle = function (o) { return kisi(Object.assign({ bolge: H.bolgeBul(o.x, o.z) }, o)); };
  H.bolgeBul = function (x, z) { let en = null; for (const b of BOLGE) { const d = Math.hypot(b.x - x, b.z - z); if (d < b.r + 20 && (!en || d < en.d)) en = { b, d }; } if (en) return en.b; const b = { ad: 'ek', x, z, r: 30, aktif: false }; BOLGE.push(b); return b; };

  /* ---------- yürünebilirlik: deniz değil, bina/yapı kutusu yok ---------- */
  let EVIZ = null;
  function evIzgara() {
    EVIZ = new Map(); const C = 8;
    const ekle = (e) => { for (let i = Math.floor(e.x0 / C); i <= Math.floor(e.x1 / C); i++) for (let j = Math.floor(e.z0 / C); j <= Math.floor(e.z1 / C); j++) { const k = i * 100003 + j; if (!EVIZ.has(k)) EVIZ.set(k, []); EVIZ.get(k).push(e); } };
    for (const e of I.EVLER || []) ekle(e);
    for (const e of I.ctx.KUTULAR) if (!e.gecici && !e.arac && !e.gemi && !e.tramvay) ekle(e);
    EVIZ.C = C;
  }
  function yurunur(x, z) {
    const g = I.zemin(x, z); if (g.su) return null;
    if (I.bosMu && I.bosMu(x, z, 0)) { /* simge yapı avlusu: kutulara bak */ }
    const C = EVIZ.C, l = EVIZ.get(Math.floor(x / C) * 100003 + Math.floor(z / C)) || [];
    for (const e of l) if (x > e.x0 - 0.15 && x < e.x1 + 0.15 && z > e.z0 - 0.15 && z < e.z1 + 0.15 && e.ust > g.y + 0.12) return null;
    if (window.IST_IC && IST_IC.icMekan && IST_IC.icMekan({ x, y: g.y + 0.3, z })) return null;   // içi gezilen camiler: şehir kalabalığı içeri yerleşmez (içeride kendi cemaati var)
    return g.y;
  }
  const P = (la, lo) => I.P(la, lo);

  /* ---------- bölgeler ---------- */
  // kalabalık tek tek değil: kimi çocuğuyla, kimi arkadaşıyla yürür (yanındakini izler)
  function eslik(B, ana) {
    if (ana.cocuk || ana.tip === 'esnaf') return;
    const r = rnd();
    if (r < 0.1) kisi({ bolge: B, x: ana.x, z: ana.z, y: ana.y, tip: 'takip', ebeveyn: ana, ox: -0.03, oz: (rnd() < 0.5 ? 1 : -1) * 0.12, cocuk: true, esya: null, v: ana.v });
    else if (r < 0.26) kisi({ bolge: B, x: ana.x, z: ana.z, y: ana.y, tip: 'takip', ebeveyn: ana, ox: (rnd() - 0.5) * 0.06, oz: (rnd() < 0.5 ? 1 : -1) * 0.17, v: ana.v });
  }
  function alanKalabalik(ad, cx, cz, R, n, ek = {}) {
    const B = { ad, x: cx, z: cz, r: R, aktif: false, noktalar: [] };
    for (let t = 0; t < n * 12 && B.noktalar.length < n * 4; t++) { const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = yurunur(x, z); if (y != null) B.noktalar.push([x, z, y]); }
    BOLGE.push(B);
    if (B.noktalar.length < 8) return B;
    for (let i = 0; i < n; i++) {
      const q = sec(B.noktalar), yuru = rnd() < (ek.yuru || 0.7);
      const ana = kisi({ bolge: B, x: q[0], z: q[1], y: q[2], tip: yuru ? 'yuruyen' : 'duran', v: 0.2 + rnd() * 0.12, hedef: yuru ? sec(B.noktalar) : null, cocuk: rnd() < 0.06, esya: ek.esya ? ek.esya() : undefined });
      eslik(B, ana);
    }
    return B;
  }
  function hatKalabalik(ad, hat, n, gen, ek = {}) {   // cadde boyunca iki yöne yürüyenler
    const kum = [0]; for (let i = 1; i < hat.length; i++) kum.push(kum[i - 1] + Math.hypot(hat[i][0] - hat[i - 1][0], hat[i][1] - hat[i - 1][1]));
    const L = kum[kum.length - 1], m = hat[(hat.length / 2) | 0];
    const B = { ad, x: m[0], z: m[1], r: L / 2 + 10, aktif: false, hat, kum, L };
    BOLGE.push(B);
    for (let i = 0; i < n; i++) eslik(B, kisi({ bolge: B, tip: 'hat', s: rnd() * L, yon: rnd() < 0.5 ? 1 : -1, yan: (rnd() - 0.5) * gen, v: 0.18 + rnd() * 0.14, cocuk: rnd() < 0.05, esya: ek.esya ? ek.esya() : undefined }));
    return B;
  }
  H.hatNokta = function (B, s, yan) {
    s = Math.max(0, Math.min(B.L, s)); let i = 0; while (i < B.kum.length - 2 && B.kum[i + 1] < s) i++;
    const a = B.hat[i], b = B.hat[i + 1], l = (B.kum[i + 1] - B.kum[i]) || 1, u = (s - B.kum[i]) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    return [a[0] + (b[0] - a[0]) * u - tz * yan, a[1] + (b[1] - a[1]) * u + tx * yan, Math.atan2(-tz, tx)];
  };

  /* ---------- seyyar satıcı arabaları (simit, kestane-mısır) ---------- */
  const ARABA = [];
  function satici(x, z, y, yaw, tur, B) {
    ARABA.push({ x, z, y, yaw, tur });
    const ox = -Math.sin(yaw) * 0.32 * INSAN_K, oz = -Math.cos(yaw) * 0.32 * INSAN_K;
    kisi({ bolge: B, x: x + ox, z: z + oz, y, yaw: yaw + PI / 2, tip: 'esnaf', kadin: false, ust: tur === 'simit' ? '#f4f1ea' : '#7a2f22' });
    I.donukKutu(I.ctx.KUTULAR, x, z, 0.5 * INSAN_K, 0.3 * INSAN_K, yaw, y, y + 0.36 * INSAN_K, 'araba');
  }
  function saticiGeo(tur) {
    const ps = [];
    renkliKutu(ps, 0.5, 0.2, 0.3, 0, 0.12, 0, tur === 'simit' ? '#b7202a' : '#7a3a1f');   // gövde
    renkliKutu(ps, 0.46, 0.13, 0.27, 0, 0.32, 0, tur === 'simit' ? '#f2e6c6' : '#3a3a3a');  // vitrin / ocak
    for (const s of [-1, 1]) { renkliKutu(ps, 0.02, 0.24, 0.02, s * 0.22, 0.32, 0.12, '#cfcfcf'); }
    renkliKutu(ps, 0.56, 0.02, 0.34, 0, 0.56, 0, tur === 'simit' ? '#d43a33' : '#e8c34a');  // tente
    for (const s of [-1, 1]) { const w = new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10).toNonIndexed(); w.rotateX(PI / 2); w.translate(s * 0.16, 0.06, 0.16); boya(w, '#222'); ps.push(w); }
    if (tur === 'simit') for (let i = 0; i < 6; i++) { const t = new THREE.TorusGeometry(0.035, 0.013, 4, 8).toNonIndexed(); t.rotateX(PI / 2); t.translate(-0.15 + i * 0.06, 0.46, (i % 2) * 0.06 - 0.03); boya(t, '#b8742f'); ps.push(t); }
    else for (let i = 0; i < 5; i++) { const t = new THREE.SphereGeometry(0.025, 5, 4).toNonIndexed(); t.translate(-0.12 + i * 0.06, 0.46, 0); boya(t, i % 2 ? '#e2c240' : '#5a3020'); ps.push(t); }
    return birlestir(ps).scale(INSAN_K, INSAN_K, INSAN_K);   // satıcı arabası insanlarla aynı ölçekte
  }

  /* ---------- Galata Köprüsü ve Haliç: olta balıkçıları ---------- */
  function koprubalikcilari() {
    // köprünün yeri ve tabla yüksekliği istanbul-halic.js'ten (I.GALATA); balıkçılar korkuluğun dibinde, yalnız suyun üstünde
    const GK = I.GALATA; if (!GK) return;
    const A = GK.A, B2 = GK.B, yuk = GK.yuk, [d0, d1] = GK.duz;
    const dx = B2[0] - A[0], dz = B2[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const BB = { ad: 'kopru', x: (A[0] + B2[0]) / 2, z: (A[1] + B2[1]) / 2, r: L / 2 + 15, aktif: false };
    BOLGE.push(BB);
    for (const yan of [-1, 1]) for (let t = d0; t < d1; t += 0.75 + rnd() * 0.9) {
      if (I.zemin(A[0] + ux * t + nx * yan * 4, A[1] + uz * t + nz * yan * 4).su === false) continue;   // kıyı üstündeki kısım
      const x = A[0] + ux * t + nx * yan * GK.balikci, z = A[1] + uz * t + nz * yan * GK.balikci, y = yuk(t) + 0.06;
      kisi({ bolge: BB, x, z, y, yaw: Math.atan2(-nz * yan, nx * yan), tip: 'balikci', kadin: rnd() < 0.08, ust: sec(['#3c4a5e', '#5a4a3a', '#2f2f2f', '#6b6b4a', '#1f3a55', '#7a2a24']) });
      if (rnd() < 0.5) KOVA.push([x - nx * yan * 0.2 + ux * 0.15, y, z - nz * yan * 0.2 + uz * 0.15]);
    }
    // köprüde yürüyenler (kaldırım: araç şeritlerinin dışında, tablanın düz kısmında)
    const hat = [[A[0] + ux * d0, A[1] + uz * d0], [A[0] + ux * d1, A[1] + uz * d1]];
    for (const yan of [-1, 1]) { const B = hatKalabalik('kopru-yaya', hat, 16, 0.3); B.y = yuk((d0 + d1) / 2) + 0.06; B.ofset = yan * GK.kaldirim; }
  }
  const KOVA = [];
  function halicBalikcilari() {
    const kiyi = (I.KIYI && I.KIYI.HALIC_G) || []; let n = 0;
    const B = { ad: 'halic', x: -150, z: -40, r: 80, aktif: false }; BOLGE.push(B);
    for (let i = 0; i < kiyi.length && n < 46; i++) {
      const q = kiyi[i]; if (q === '|' || !Array.isArray(q)) continue;
      const [x0, z0] = q.length > 2 ? I.P(q[0], q[1]) : q;
      if (x0 < -210 || x0 > -100 || rnd() < 0.55) continue;
      const k = I.kiyiNokta(x0, z0), x = k.x - k.nx * 0.45, z = k.z - k.nz * 0.45, y = yurunur(x, z); if (y == null) continue;
      kisi({ bolge: B, x, z, y, yaw: Math.atan2(-k.nz, k.nx), tip: 'balikci', kadin: false, ust: sec(['#3c4a5e', '#5a4a3a', '#2f2f2f', '#1f3a55']) }); n++;
    }
  }

  /* ---------- Eminönü balık-ekmek tekneleri: süslü, sallanan, ızgaradan duman ---------- */
  const TEKNE = [];
  function balikEkmek() {
    const merkez = P(41.0176, 28.9707), k = I.kiyiNokta(merkez[0], merkez[1]);
    const B = { ad: 'balikekmek', x: k.x, z: k.z, r: 30, aktif: false }; BOLGE.push(B);
    const yaw = Math.atan2(-k.tz, k.tx);
    for (let i = -1; i <= 1; i++) {
      const x = k.x + k.tx * i * 4.2 + k.nx * 1.3, z = k.z + k.tz * i * 4.2 + k.nz * 1.3;
      if (!I.suMu(x, z)) continue;
      TEKNE.push({ x, z, yaw, faz: rnd() * 6 });
      // tezgâhtaki aşçılar
      for (const s of [-1, 1]) kisi({ bolge: B, x: x + k.tx * s * 0.8, z: z + k.tz * s * 0.8, y: 0.45, yaw: yaw + PI / 2 + PI, tip: 'esnaf', kadin: false, ust: '#f4f1ea', tekne: TEKNE[TEKNE.length - 1], tx: s * 0.8 });
      I.donukKutu(I.ctx.KUTULAR, x, z, 3.4, 1.4, yaw, -0.5, 0.45, 'tekne');
    }
    // kıyıda tabureler ve oturanlar
    for (let t = -6; t <= 6; t += 0.9) {
      const x = k.x + k.tx * t - k.nx * 1.1, z = k.z + k.tz * t - k.nz * 1.1, y = yurunur(x, z); if (y == null) continue;
      TABURE.push([x, y, z]);
      if (rnd() < 0.7) kisi({ bolge: B, x, z, y, yaw: Math.atan2(-k.nz, k.nx), tip: 'oturan' });
    }
  }
  const TABURE = [];
  function tekneGeo() {
    const ps = [];
    const s = new THREE.Shape(); s.moveTo(-1.7, -0.55); s.lineTo(1.2, -0.6); s.quadraticCurveTo(1.85, -0.3, 1.9, 0); s.quadraticCurveTo(1.85, 0.3, 1.2, 0.6); s.lineTo(-1.7, 0.55); s.lineTo(-1.7, -0.55);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false }).toNonIndexed(); g.rotateX(-PI / 2); g.translate(0, -0.05, 0); boya(g, '#8c1d22'); ps.push(g);
    const g2 = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).toNonIndexed(); g2.rotateX(-PI / 2); g2.scale(1.01, 1, 1.04); g2.translate(0, 0.33, 0); boya(g2, '#d6a93a'); ps.push(g2);   // yaldızlı küpeşte
    renkliKutu(ps, 2.6, 0.06, 1.0, -0.2, 0.37, 0, '#6a4a2c');   // güverte
    // köşk: kırmızı direkler, yaldız saçaklı kubbemsi çatı
    for (const sx of [-1.2, 0.8]) for (const sz of [-0.42, 0.42]) renkliKutu(ps, 0.05, 0.75, 0.05, sx, 0.43, sz, '#b8262c');
    renkliKutu(ps, 2.3, 0.08, 1.05, -0.2, 1.18, 0, '#d6a93a');
    { const c = new THREE.CylinderGeometry(0.25, 0.75, 0.3, 4, 1).toNonIndexed(); c.rotateY(PI / 4); c.scale(1.6, 1, 0.75); c.translate(-0.2, 1.4, 0); boya(c, '#9c1f26'); ps.push(c); }
    { const a = new THREE.ConeGeometry(0.05, 0.22, 6).toNonIndexed(); a.translate(-0.2, 1.66, 0); boya(a, '#e3bd4a'); ps.push(a); }
    renkliKutu(ps, 1.1, 0.32, 0.5, -0.2, 0.43, -0.12, '#3a3a3a');   // ızgara tezgâhı
    renkliKutu(ps, 1.0, 0.03, 0.42, -0.2, 0.76, -0.12, '#7a7a7a');
    for (let i = 0; i < 6; i++) renkliKutu(ps, 0.14, 0.025, 0.05, -0.55 + i * 0.14, 0.79, -0.12 + (i % 2) * 0.08, '#c9a57a');   // balıklar
    // fenerler
    for (const sx of [-1.2, 0.8]) for (const sz of [-0.45, 0.45]) renkliKutu(ps, 0.07, 0.1, 0.07, sx, 1.05, sz, '#ffd77a');
    // pruva süsü
    renkliKutu(ps, 0.35, 0.08, 0.06, 2.0, 0.45, 0, '#d6a93a');
    return birlestir(ps);
  }

  /* ---------- güvercinler (Yeni Cami önü): dron yaklaşınca havalanır ---------- */
  const KUS = [];
  function guvercinler(cx, cz, n) {
    const B = H.bolgeBul(cx, cz);
    for (let i = 0; i < n * 3 && KUS.length < n; i++) { const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * 6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = yurunur(x, z); if (y == null) continue; KUS.push({ B, x0: x, z0: z, y0: y, x, z, y, yaw: rnd() * PI * 2, uc: 0, faz: rnd() * 6 }); }
  }
  function kusGeo() {
    const ps = [];
    { const b = new THREE.SphereGeometry(0.03, 6, 4).toNonIndexed(); b.scale(1.5, 0.9, 0.9); b.translate(0, 0.035, 0); boya(b, '#8e939c'); ps.push(b); }
    { const h = new THREE.SphereGeometry(0.017, 5, 4).toNonIndexed(); h.translate(0.045, 0.06, 0); boya(h, '#5d6b78'); ps.push(h); }
    for (const s of [-1, 1]) { const w = new THREE.BoxGeometry(0.04, 0.005, 0.06).toNonIndexed(); w.translate(-0.005, 0.045, s * 0.045); boya(w, '#a2a7ae'); ps.push(w); }
    return birlestir(ps);
  }

  /* ---------- İstiklal: nostaljik tramvay (kırmızı, tek vagon, Taksim–Tünel) ---------- */
  let NOST = null;
  function nostaljik(B) {
    NOST = { B, s: 5, yon: 1, bekle: 0 };
    const ps = [];
    renkliKutu(ps, 1.9, 0.08, 0.5, 0, 0.06, 0, '#2a2a2a');
    renkliKutu(ps, 1.8, 0.24, 0.52, 0, 0.14, 0, '#a3141c');
    renkliKutu(ps, 1.82, 0.03, 0.53, 0, 0.38, 0, '#e8d9a8');
    renkliKutu(ps, 1.76, 0.2, 0.53, 0, 0.41, 0, '#2a3138');
    for (let i = -3; i <= 3; i++) renkliKutu(ps, 0.04, 0.2, 0.54, i * 0.26, 0.41, 0, '#a3141c');
    renkliKutu(ps, 1.84, 0.06, 0.55, 0, 0.61, 0, '#a3141c');
    renkliKutu(ps, 1.6, 0.05, 0.4, 0, 0.67, 0, '#e8e2d2');
    renkliKutu(ps, 0.03, 0.3, 0.03, 0.2, 0.72, 0, '#222');   // pantograf
    renkliKutu(ps, 0.3, 0.02, 0.05, 0.2, 1.0, 0, '#222');
    for (const s of [-1, 1]) renkliKutu(ps, 0.03, 0.06, 0.08, s * 0.93, 0.3, 0, '#fff2c0');
    NOST.m = new THREE.Mesh(birlestir(ps), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    sahne.add(NOST.m);
    // raylar
    const pos = [];
    for (const r of [-0.11, 0.11]) for (let i = 0; i + 1 < B.hat.length; i++) { const a = B.hat[i], b = B.hat[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / la, nz = (b[0] - a[0]) / la, ya = yurunur(a[0], a[1]) ?? I.zemin(a[0], a[1]).y, yb = yurunur(b[0], b[1]) ?? I.zemin(b[0], b[1]).y; pos.push(a[0] + nx * r, ya + 0.02, a[1] + nz * r, b[0] + nx * r, yb + 0.02, b[1] + nz * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sahne.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#8a8d90' })));
  }

  /* ---------- kurulum ---------- */
  H.kur = function (I_, sahne_) {
    I = I_; sahne = sahne_;
    evIzgara();
    const ISTIKLAL = [[-79.8, -140.9], [-77.7, -144.2], [-76.0, -146.7], [-73.8, -150.6], [-71.9, -157.0], [-71.2, -159.7], [-70.2, -163.5], [-69.1, -167.3], [-68.1, -171.5], [-66.8, -175.8], [-65.8, -179.6], [-64.8, -182.3], [-63.8, -185.2], [-62.5, -188.7], [-61.0, -192.8], [-59.2, -195.1], [-56.9, -196.5], [-52.2, -198.8], [-48.3, -200.7], [-45.2, -202.4], [-36.2, -207.2], [-33.9, -208.5], [-28.6, -211.2], [-25.7, -212.8], [-21.7, -214.9], [-17.2, -217.3], [-14.5, -218.7], [-6.3, -223.0], [3.4, -226.6], [4.7, -227.0]];
    const tam = I.KADEME === 'tam', K = tam ? 1 : 0.45;
    // Eminönü meydanı ve Yeni Cami önü
    const em = P(41.0171, 28.9722); const BE = alanKalabalik('eminonu', em[0], em[1], 16, Math.round(260 * K), { esya: () => (rnd() < 0.04 ? 'yuk' : undefined) });
    // Mısır Çarşısı önü
    const mc = P(41.0165, 28.9705); alanKalabalik('misir', mc[0], mc[1], 9, Math.round(120 * K), { esya: () => (rnd() < 0.05 ? 'yuk' : rnd() < 0.2 ? 'poset' : undefined) });
    // Sultanahmet meydanı, Ayasofya önü
    const sa = P(41.0072, 28.9775); const BS = alanKalabalik('sultanahmet', sa[0], sa[1], 15, Math.round(210 * K), { yuru: 0.65, esya: () => (rnd() < 0.25 ? 'sirt' : undefined) });
    // Kapalıçarşı kapıları ve Beyazıt meydanı
    const kc = P(41.0104, 28.9658); alanKalabalik('carsi', kc[0], kc[1], 10, Math.round(130 * K), { esya: () => (rnd() < 0.05 ? 'yuk' : rnd() < 0.25 ? 'poset' : undefined) });
    const bm = P(41.0102, 28.9640); alanKalabalik('beyazit', bm[0], bm[1], 10, Math.round(100 * K), { esya: () => (rnd() < 0.3 ? 'sirt' : undefined) });   // üniversite kapısı: öğrenciler
    // Üsküdar ve Kadıköy iskele meydanları, Ortaköy, Karaköy
    for (const [la, lo, n] of [[41.0258, 29.0153, 100], [40.9915, 29.0245, 120], [41.0475, 29.0270, 90], [41.0228, 28.9775, 90], [41.0420, 29.0060, 90]]) { const q = P(la, lo); alanKalabalik('iskele', q[0], q[1], 11, Math.round(n * K)); }
    // semt meydanları ve çarşılar (18 Ara 2026, öğretmen: "İstanbul'da gerçek bir insan kalabalığı var, makette de olsun")
    for (const [ad, la, lo, R, n] of [['taksim', 41.0369, 28.9851, 14, 170], ['galata', 41.0257, 28.9741, 8, 80], ['kadikoycarsi', 40.9905, 29.0262, 10, 130], ['besiktascarsi', 41.0432, 29.0048, 9, 100],
      ['sirkeci', 41.0148, 28.9768, 8, 70], ['tahtakale', 41.0160, 28.9668, 8, 90], ['uskudarcarsi', 41.0242, 29.0168, 8, 80], ['ortakoymeydan', 41.0473, 29.0266, 6, 50]]) {
      const q = P(la, lo); alanKalabalik(ad, q[0], q[1], R, Math.round(n * K), { esya: () => (rnd() < 0.18 ? 'poset' : undefined) });
    }
    // İstiklal Caddesi
    const BI = hatKalabalik('istiklal', ISTIKLAL, Math.round(520 * K), 1.5);
    if (!I.DONEM) nostaljik(BI);   // 1632: tramvay yok
    // seyyar satıcılar
    for (const [B, sayi] of [[BE, 4], [BS, 3]]) for (let i = 0; i < sayi && B.noktalar && B.noktalar.length; i++) { const q = sec(B.noktalar); satici(q[0], q[1], q[2], rnd() * PI * 2, i % 2 && !I.DONEM ? 'misir' : 'simit', B); }
    for (let i = 0; i < 7; i++) { const s = 8 + i * 17, [x, z, yaw] = H.hatNokta(BI, s, (i % 2 ? 1 : -1) * 0.75), y = I.zemin(x, z).y; satici(x, z, y, yaw, i % 3 === 1 && !I.DONEM ? 'misir' : 'simit', BI); }
    if (!I.DONEM) { koprubalikcilari(); balikEkmek(); }   // 1632: Galata Köprüsü ve balık-ekmek teknesi yok
    halicBalikcilari();
    guvercinler(em[0] - 6, em[1] + 3, tam ? 140 : 60);
    // ESNAF: İstiklal'de dükkân önleri (tente, vitrin tezgâhı, kapıda esnaf), Kapalıçarşı kapılarında tezgâhlar
    const TEZ = [], TENTE = [], MAL = [], LAMBA = [];
    const TENTE_R = ['#b8322a', '#1f6b4f', '#2c5aa0', '#d49a2a', '#7a2f55', '#3e3e46', '#c4552b'];
    const MAL_R = ['#a8322b', '#c98b2b', '#2f5f8a', '#6f2a4e', '#d9c27a', '#3d6b3a', '#8a5a3a', '#e3dccb'];
    const dukkan = (x, z, yaw, y, tur) => {   // yaw: insanın yüzü (caddeye bakar)
      const fx = Math.cos(yaw), fz = -Math.sin(yaw), yx = -fz, yz = fx;
      TENTE.push([x + fx * 0.1, y + 0.78, z + fz * 0.1, yaw, 0.45, 0.03, 0.6, sec(TENTE_R)]);   // ölçüler: [caddeye doğru, yükseklik, dükkân boyunca]
      TEZ.push([x + fx * 0.22 + yx * 0.32, y, z + fz * 0.22 + yz * 0.32, yaw, 0.24, 0.26, 0.42, '#6b4a30']);
      for (let i = 0; i < 4; i++) MAL.push([x + fx * (0.16 + (i % 2) * 0.1) + yx * (0.2 + (i >> 1) * 0.22), y + 0.27, z + fz * (0.16 + (i % 2) * 0.1) + yz * (0.2 + (i >> 1) * 0.22), yaw, 0.1, 0.07, 0.1, sec(MAL_R)]);
      if (tur === 'lamba') for (let i = 0; i < 5; i++) LAMBA.push([x + yx * (-0.35 + i * 0.17) + fx * 0.05, y + 0.62 - (i % 2) * 0.06, z + yz * (-0.35 + i * 0.17) + fz * 0.05, sec(['#e0503a', '#3a7be0', '#e8b23a', '#3ab07a', '#b04ac0'])]);
      if (tur === 'hali') TEZ.push([x - fx * 0.02 + yx * -0.36, y, z - fz * 0.02 + yz * -0.36, yaw, 0.06, 0.4, 0.55, sec(['#8f2a2a', '#7a3a1e', '#2a3f7a'])]);
      const pz = rnd() < (I.KADEME === 'tam' ? 0.45 : 0.25);   // müşteriyle pazarlık: el kol hareketi
      H.ekle({ x: x + fx * 0.1 - yx * 0.1, y, z: z + fz * 0.1 - yz * 0.1, yaw, tip: 'duran', kadin: rnd() < 0.2, esnaf: true, pazar: pz && rnd() < 0.6 });
      if (pz) { const mx = x + fx * 0.42 - yx * 0.1, mz = z + fz * 0.42 - yz * 0.1; if (yurunur(mx, mz) != null) H.ekle({ x: mx, y: I.zemin(mx, mz).y, z: mz, yaw: yaw + PI, tip: 'duran', pazar: true, esya: rnd() < 0.4 ? 'poset' : undefined }); }
    };
    for (let sb = 6; sb < BI.L - 4; sb += tam ? 7 : 12) for (const yan of [-1, 1]) {
      // dükkân önü: caddenin kenarı (İstiklal maket ölçeğinde yaklaşık 2,4 birim geniş); bina duvarına girerse içeri alınır
      let x, z, yaw; for (const g of [1.05, 0.9, 0.75]) { [x, z, yaw] = H.hatNokta(BI, sb + (yan > 0 ? 3 : 0), yan * g); if (yurunur(x, z) != null) break; }
      const y = I.zemin(x, z).y;
      dukkan(x, z, yaw + (yan > 0 ? PI / 2 : -PI / 2), y, rnd() < 0.3 && !I.DONEM ? 'lamba' : 'vitrin');
    }
    const KC = window.IST_YAPILAR && IST_YAPILAR.YER.kapalicarsi;
    if (KC) {
      const s = KC.olcek, c = Math.cos(KC.aci), sn = Math.sin(KC.aci);
      for (const [lx, lz] of [[0, -101], [0, 101], [-121, 0], [121, 0]]) {
        const L = Math.hypot(lx, lz), ox = lx / L, oz = lz / L;
        for (let i = -5; i <= 5; i++) {
          if (Math.abs(i) < 3 && window.IST_CARSI) continue;   // kapının önü ve ayakları açık (çarşının içine yürünüyor)
          if (i === 0) continue;   // kapının önü açık
          const px = lx + ox * 4 + oz * i * 4.2, pz = lz + oz * 4 - ox * i * 4.2;   // kapının iki yanında, duvar boyunca
          const x = KC.x + (px * c + pz * sn) * s, z = KC.z + (-px * sn + pz * c) * s, y = I.zemin(x, z).y;
          const wx = ox * c + oz * sn, wz = -ox * sn + oz * c;   // dışarı bakış
          dukkan(x, z, Math.atan2(-wz, wx), y, Math.abs(i) % 3 === 1 ? 'lamba' : Math.abs(i) % 3 === 2 ? 'hali' : 'vitrin');
        }
        // kapıdan girip çıkan alışverişçiler
        const gx = KC.x + ((lx + ox * 7) * c + (lz + oz * 7) * sn) * s, gz = KC.z + (-(lx + ox * 7) * sn + (lz + oz * 7) * c) * s;
        for (let i = 0; i < Math.round(6 * K) + 2; i++) { const x = gx + (rnd() - 0.5) * 3, z = gz + (rnd() - 0.5) * 3; if (yurunur(x, z) != null) H.ekle({ x, y: I.zemin(x, z).y, z, yaw: rnd() * PI * 2, tip: 'duran' }); }
      }
    }
    // Kapalıçarşı'nın içi: sokak sokak alışverişçiler, dükkân eşiğinde esnaf, pazarlık eden müşteriler, tepsiyle çay taşıyan çaycılar, yük taşıyan hamallar
    if (window.IST_CARSI && IST_CARSI.sokaklar && !(I.DONEM && I.DONEM < 1461)) {
      for (const so of IST_CARSI.sokaklar()) {
        const B = hatKalabalik('carsi-ic', so.hat, Math.round((so.ana ? 85 : 45) * K), so.gen, { esya: () => (rnd() < 0.04 ? 'yuk' : rnd() < 0.3 ? 'poset' : rnd() < 0.12 ? 'canta' : undefined) });
        B.y = so.y;
        for (let i = 0; i < (so.ana ? 3 : 2); i++) kisi({ bolge: B, tip: 'hat', s: rnd() * B.L, yon: rnd() < 0.5 ? 1 : -1, yan: (rnd() - 0.5) * so.gen, v: 0.32 + rnd() * 0.08, kadin: false, esya: 'tepsi', ust: '#f4f1ea' });   // çaycı
      }
      const BE = { ad: 'carsi-esnaf', x: IST_CARSI.DUKKAN[0] ? IST_YAPILAR.YER.kapalicarsi.x : 0, z: IST_YAPILAR.YER.kapalicarsi.z, r: 22, aktif: false, noktalar: [] };
      BOLGE.push(BE);
      const oran = tam ? 0.75 : 0.4;
      for (const d of IST_CARSI.DUKKAN || []) {
        if (rnd() > oran) continue;
        const pz = rnd() < 0.4;
        kisi({ bolge: BE, x: d.x, z: d.z, y: d.y, yaw: d.yaw, tip: 'duran', esnaf: true, kadin: rnd() < 0.12, pazar: pz && rnd() < 0.6, esya: null });
        if (pz) { const mx = d.x + d.fx * 0.17, mz = d.z + d.fz * 0.17; kisi({ bolge: BE, x: mx, z: mz, y: d.y, yaw: d.yaw + PI, tip: 'duran', pazar: true, esya: rnd() < 0.4 ? 'poset' : undefined }); }
      }
    }
    H.ESNAF = { TEZ, TENTE, MAL, LAMBA };
    // tarihi camiler: kapıda görevli, harem kapısında kadınlar, selamlık önünde girip çıkan cemaat
    for (const k of I.CAMI_KAPI || []) {
      if (k.ozel) continue;   // kendi düzeni olan kapı (Ayasofya güvenlik noktası)
      const dx = Math.sin(k.yaw), dz = Math.cos(k.yaw), yuz = Math.atan2(-dz, dx), yx = dz, yz = -dx;   // dışarı bakış ve kapıya paralel yön
      const y = I.zemin(k.x, k.z).y;
      if (k.tur !== 'avlu') H.ekle({ x: k.x + yx * 0.28, y, z: k.z + yz * 0.28, yaw: yuz, tip: 'duran', kadin: false, ust: '#262b36', gorevli: true });   // koyu takım: cami görevlisi
      const n = Math.round((k.tur === 'harem' ? 3 : k.tur === 'selam' ? 5 : 4) * K + 1);
      for (let i = 0; i < n; i++) {
        const u = 0.6 + rnd() * 2.2, a = (rnd() - 0.5) * 2.4;
        const x = k.x + dx * u + yx * a, z = k.z + dz * u + yz * a;
        if (yurunur(x, z) == null) continue;
        H.ekle({ x, y: I.zemin(x, z).y, z, yaw: rnd() * PI * 2, tip: 'duran', kadin: k.tur === 'harem' ? true : k.tur === 'selam' ? false : rnd() < 0.4, ortu: k.tur === 'harem' ? true : undefined });   // camiye girenler başörtülü
      }
    }
    // örnekli ağlar
    const n = KISI.length + 200;   // sonradan eklenecek (cami görevlileri, çarşı esnafı) için pay
    const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    const deriMat = () => deriYama(mat());
    H.M = {
      govde: new THREE.InstancedMesh(govdeGeo(), deriMat(), n), bacak: new THREE.InstancedMesh(bacakGeo(), deriMat(), n * 2), kol: new THREE.InstancedMesh(kolGeo(), deriMat(), n * 2),
      bas: new THREE.InstancedMesh(basGeo(), mat(), n), sacK: new THREE.InstancedMesh(sacGeo(false), mat(), n), sacU: new THREE.InstancedMesh(sacGeo(true), mat(), n),
      ortu: new THREE.InstancedMesh(ortuGeo(), mat(), n), etek: new THREE.InstancedMesh(etekGeo(), mat(), n), olta: new THREE.InstancedMesh(oltaGeo(), mat(), n),
      sirt: new THREE.InstancedMesh(sirtGeo(), mat(), n), canta: new THREE.InstancedMesh(cantaGeo(), mat(), n), poset: new THREE.InstancedMesh(posetGeo(), mat(), n),
      tepsi: new THREE.InstancedMesh(tepsiGeo(), mat(), 64), yuk: new THREE.InstancedMesh(yukGeo(), mat(), 64),
    };
    // renk tamponu baştan kurulur: sonradan eklenirse gölgelendirici renksiz derlenmiş kalır (insanlar siyah görünüyordu)
    for (const m of Object.values(H.M)) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.dinamik = true; m.frustumCulled = false; m.count = 0; sahne.add(m); }
    H.arabaM = {};
    for (const tur of ['simit', 'misir']) { const l = ARABA.filter((a) => a.tur === tur); if (!l.length) continue; const m = new THREE.InstancedMesh(saticiGeo(tur), mat(), l.length); const o = new THREE.Object3D(); l.forEach((a, i) => { o.position.set(a.x, a.y, a.z); o.rotation.set(0, a.yaw, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); sahne.add(m); }
    if (TEKNE.length) { H.tekneM = new THREE.InstancedMesh(tekneGeo(), mat(), TEKNE.length); H.tekneM.frustumCulled = false; H.tekneM.userData.dinamik = true; sahne.add(H.tekneM); H.duman = dumanKur(); }
    if (TABURE.length || KOVA.length) {
      const l = [...TABURE.map((t) => [...t, 0]), ...KOVA.map((t) => [...t, 1])];
      const g1 = new THREE.CylinderGeometry(0.06, 0.06, 0.12, 6), m1 = new THREE.InstancedMesh(g1, new THREE.MeshStandardMaterial({ color: '#ffffff' }), l.length), o = new THREE.Object3D();
      l.forEach(([x, y, z, kova], i) => { o.position.set(x, y + 0.06 * INSAN_K, z); o.scale.set(kova ? 0.7 : 1, kova ? 0.9 : 1, kova ? 0.7 : 1).multiplyScalar(INSAN_K); o.updateMatrix(); m1.setMatrixAt(i, o.matrix); m1.setColorAt(i, new THREE.Color(kova ? '#3a7bd5' : '#c23a2a')); });
      sahne.add(m1);
    }
    if (KUS.length) { H.kusM = new THREE.InstancedMesh(kusGeo(), mat(), KUS.length); H.kusM.frustumCulled = false; H.kusM.userData.dinamik = true; sahne.add(H.kusM); }
    // esnaf tezgâhları, tenteler, mallar ve renkli lambalar (hareketsiz)
    { const o = new THREE.Object3D(), cc = new THREE.Color(), kutuG = new THREE.BoxGeometry(1, 1, 1); kutuG.translate(0, 0.5, 0);
      for (const [l, m] of [[H.ESNAF.TEZ, null], [H.ESNAF.TENTE, null], [H.ESNAF.MAL, null]]) {
        if (!l.length) continue;
        const im = new THREE.InstancedMesh(kutuG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), l.length);
        l.forEach(([x, y, z, yaw, w, h, d, r], i) => { o.position.set(x, y, z); o.rotation.set(0, yaw, l === H.ESNAF.TENTE ? -0.35 : 0, 'YXZ'); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.set(r).convertSRGBToLinear()); });
        im.castShadow = l !== H.ESNAF.MAL; sahne.add(im);
      }
      if (H.ESNAF.LAMBA.length) {
        const lm = new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.35 }); lm.userData.gunduz = 0.35;
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), lm, H.ESNAF.LAMBA.length);
        H.ESNAF.LAMBA.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1.2, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.set(r).convertSRGBToLinear()); });
        sahne.add(im); if (I.ctx && I.ctx.GECE) I.ctx.GECE.malz.push([lm, 1.6]);
      }
    }
    H.sayi = () => KISI.length;
  };
  function dumanKur() {
    const N = TEKNE.length * 10, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.9, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#d9d4cc', opacity: 0.55 }));
    p.frustumCulled = false; sahne.add(p); return { p, pos, N };
  }

  /* ---------- her kare ---------- */
  const _o = new THREE.Object3D(), _c = new THREE.Color(), _mB = new THREE.Matrix4(), _mL = new THREE.Matrix4(), _mR = new THREE.Matrix4(), _mX = new THREE.Matrix4(), _mT = new THREE.Matrix4();
  let zaman = 0, sayac = 0;
  H.adim = function (dt, p, KUTULAR) {
    if (!H.M) return;
    dt = Math.min(dt, 0.1); zaman += dt;
    for (const B of BOLGE) B.aktif = Math.hypot(B.x - p.x, B.z - p.z) < B.r + 140 && p.y < 160;
    const tamK = I.KADEME === 'tam', CIZ2 = tamK ? 48 * 48 : 32 * 32, AYR2 = tamK ? 18 * 18 : 12 * 12; const UYU2 = (tamK ? 56 : 40) ** 2 + p.y * p.y;
    const M = H.M; let ng = 0, nb = 0, nh = 0, no = 0, ne = 0, nt = 0, nl = 0, nk = 0, nu = 0, nsr = 0, nca = 0, npo = 0, ntp = 0, ny = 0;
    for (const k of KISI) {
      if (!k.bolge || !k.bolge.aktif) continue;
      if (!k.tekne && (k.x - p.x) * (k.x - p.x) + (k.z - p.z) * (k.z - p.z) > UYU2) continue;   // görüş dışındakiler bekler, yaklaşınca yürümeye devam eder
      // hareket
      let adim = 0;
      if (k.tip === 'yuruyen' && k.hedef) {
        const dx = k.hedef[0] - k.x, dz = k.hedef[1] - k.z, d = Math.hypot(dx, dz);
        if (d < 0.2) { if (rnd() < 0.3) { k.tip = 'duran'; k.dur = 2 + rnd() * 6; } k.hedef = sec(k.bolge.noktalar); }
        else { const s = Math.min(d, k.v * dt), nx = k.x + dx / d * s, nz = k.z + dz / d * s, y = yurunur(nx, nz); if (y == null) k.hedef = sec(k.bolge.noktalar); else { k.x = nx; k.z = nz; k.y += (y - k.y) * 0.5; adim = 1; let f = Math.atan2(-dz, dx) - k.yaw; f = Math.atan2(Math.sin(f), Math.cos(f)); k.yaw += f * Math.min(1, dt * 6); } }
      } else if (k.tip === 'duran' && k.dur != null) { k.dur -= dt; if (k.dur <= 0) { k.tip = 'yuruyen'; k.dur = null; } }
      else if (k.tip === 'takip') {   // çocuk ya da arkadaş: yanındakiyle birlikte yürür
        const A = k.ebeveyn, c = Math.cos(A.yaw), sn = Math.sin(A.yaw); k.x = A.x + k.ox * c + k.oz * sn; k.z = A.z - k.ox * sn + k.oz * c; k.y = A.y; k.yaw = A.yaw; adim = A._adim || 0;
      }
      else if (k.tip === 'hat') {
        const B = k.bolge; k.s += k.yon * k.v * dt; if (k.s > B.L) { k.s = B.L; k.yon = -1; } if (k.s < 0) { k.s = 0; k.yon = 1; }
        const [x, z, yaw] = H.hatNokta(B, k.s, k.yan + (B.ofset || 0)); k.x = x; k.z = z; k.yaw = k.yon > 0 ? yaw : yaw + PI; k.y = B.y != null ? B.y : I.zemin(x, z).y; adim = 1;
      }
      k._adim = adim;
      let x = k.x, y = k.y, z = k.z, yaw = k.yaw;
      if (k.tekne) { const T = k.tekne, s = Math.sin(zaman * 1.3 + T.faz) * 0.04; x = T.x + Math.cos(T.yaw) * k.tx; z = T.z - Math.sin(T.yaw) * k.tx; y = 0.45 + s * 0.5; }
      const dd = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) * 0.5 + (z - p.z) * (z - p.z);   // uzaktakiler çizilmez, orta uzaklıkta kol, saç ve eşya atlanır (telefonda akıcılık)
      if (dd > CIZ2) continue;
      const ayr = dd < AYR2;
      const S = k.olcek, oturan = k.tip === 'oturan', sal = adim ? Math.sin(zaman * 7 * (k.v > 0.26 ? 1.15 : 1) + k.faz) : 0;
      const yy = y + (oturan ? -0.08 : 0) * S + Math.abs(sal) * 0.008 * S;
      const egim = k.tip === 'balikci' ? 0.05 : k.esya === 'yuk' ? -0.28 : adim ? -0.04 : 0;
      _o.position.set(x, yy, z); _o.rotation.set(0, yaw, egim); _o.scale.setScalar(S); _o.updateMatrix(); _mB.copy(_o.matrix);
      M.govde.setMatrixAt(ng, _mB); M.govde.setColorAt(ng, _c.set(k.ust)); ng++;
      M.bas.setMatrixAt(nh, _mB); M.bas.setColorAt(nh, _c.setScalar(k.ten)); nh++;
      if (k.ortu) { M.ortu.setMatrixAt(no, _mB); M.ortu.setColorAt(no, _c.set(k.ortuR)); no++; }
      else if (ayr) { const m = k.sacU ? M.sacU : M.sacK, i = k.sacU ? nu++ : nk++; m.setMatrixAt(i, _mB); m.setColorAt(i, _c.set(k.sacR)); }
      if (k.etek && !oturan) { M.etek.setMatrixAt(ne, _mB); M.etek.setColorAt(ne, _c.set(k.alt === '#22252b' ? '#3a3a48' : k.ortuR)); ne++; }
      if (ayr && (k.esya === 'sirt' || k.esya === 'canta' || (k.esya === 'yuk' && ny < 64))) { const m = M[k.esya], i = k.esya === 'sirt' ? nsr++ : k.esya === 'canta' ? nca++ : ny++; m.setMatrixAt(i, _mB); m.setColorAt(i, _c.set(k.esyaR)); }
      if (k.tip === 'balikci') { const c = Math.sin(zaman * 0.7 + k.faz) * 0.03; _o.rotation.set(c, yaw, 0); _o.updateMatrix(); M.olta.setMatrixAt(nt, _o.matrix); M.olta.setColorAt(nt, _c.setScalar(1)); nt++; }
      // bacaklar kalçadan, kollar omuzdan salınır (karşılıklı)
      for (const s of [-1, 1]) {
        const a = oturan ? PI / 2.2 : sal * 0.45 * s;
        _mL.makeTranslation(0, 0.2, -0.045 * s).multiply(_mR.makeRotationZ(a)); _mT.multiplyMatrices(_mB, _mL);
        M.bacak.setMatrixAt(nb, _mT); M.bacak.setColorAt(nb, _c.set(k.alt)); nb++;
        if (!ayr) continue;
        let ka = -sal * 0.38 * s;
        if (oturan) ka = -0.55; else if (k.tip === 'balikci' || k.esya === 'yuk') ka = -0.8;
        else if (k.pazar && s > 0) ka = -1.0 - 0.35 * Math.sin(zaman * 2.6 + k.faz);
        else if (k.esya === 'tepsi' && s > 0) ka = -0.15;
        _mL.makeTranslation(0, 0.352, -0.104 * s).multiply(_mR.makeRotationZ(ka)).multiply(_mX.makeRotationX(-0.07 * s)); _mT.multiplyMatrices(_mB, _mL);
        M.kol.setMatrixAt(nl, _mT); M.kol.setColorAt(nl, _c.set(k.ust)); nl++;
        if (s > 0 && (k.esya === 'poset' || (k.esya === 'tepsi' && ntp < 64))) { const m = M[k.esya], i = k.esya === 'poset' ? npo++ : ntp++; m.setMatrixAt(i, _mT); m.setColorAt(i, _c.set(k.esya === 'tepsi' ? '#ffffff' : k.esyaR)); }
      }
    }
    for (const [m, n] of [[M.govde, ng], [M.bacak, nb], [M.bas, nh], [M.ortu, no], [M.etek, ne], [M.olta, nt], [M.kol, nl], [M.sacK, nk], [M.sacU, nu], [M.sirt, nsr], [M.canta, nca], [M.poset, npo], [M.tepsi, ntp], [M.yuk, ny]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    // nostaljik tramvay
    if (NOST && NOST.B.aktif) {
      const N = NOST; if (N.bekle > 0) N.bekle -= dt; else { N.s += N.yon * 0.55 * dt; if (N.s > N.B.L - 1.2 || N.s < 1.2) { N.yon = -N.yon; N.bekle = 8; N.s = Math.max(1.2, Math.min(N.B.L - 1.2, N.s)); } }
      const [x, z, yaw] = H.hatNokta(N.B, N.s, 0), y = I.zemin(x, z).y; N.m.position.set(x, y, z); N.m.rotation.y = yaw; N.m.visible = true;
      for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].nost) KUTULAR.splice(i, 1);
      if (Math.hypot(p.x - x, p.z - z) < 6) { const b = KUTULAR.length; I.donukKutu(KUTULAR, x, z, 1.9, 0.53, yaw, y, y + 0.7, 'tramvay'); for (let j = b; j < KUTULAR.length; j++) KUTULAR[j].nost = true; }
    } else if (NOST) NOST.m.visible = false;
    // balık-ekmek tekneleri ve ızgara dumanı
    if (H.tekneM) {
      TEKNE.forEach((t, i) => { const s = Math.sin(zaman * 1.3 + t.faz); _o.position.set(t.x, 0.02 + s * 0.04, t.z); _o.rotation.set(s * 0.04, t.yaw, Math.sin(zaman * 0.9 + t.faz) * 0.03, 'YXZ'); _o.scale.setScalar(1); _o.updateMatrix(); H.tekneM.setMatrixAt(i, _o.matrix); });
      H.tekneM.instanceMatrix.needsUpdate = true;
      const D = H.duman; for (let i = 0; i < D.N; i++) { const t = TEKNE[(i / 10) | 0], u = ((zaman * 0.35 + i * 0.1) % 1); D.pos[i * 3] = t.x - Math.cos(t.yaw) * 0.2 + u * 0.6; D.pos[i * 3 + 1] = 0.85 + u * 2.2; D.pos[i * 3 + 2] = t.z + Math.sin(t.yaw) * 0.2 - 0.12 + u * 0.3; }
      D.p.geometry.attributes.position.needsUpdate = true;
    }
    // güvercinler: dron 3 m'den yakına gelince havalanır, sonra yerine konar
    if (H.kusM && KUS[0].B.aktif) {
      KUS.forEach((k, i) => {
        const d = Math.hypot(p.x - k.x, p.z - k.z), yakin = d < 3.2 && p.y - k.y0 < 6;
        if (yakin && k.uc <= 0) k.uc = 6 + rnd() * 4;
        if (k.uc > 0) { k.uc -= dt; const a = zaman * 0.9 + k.faz, r = 3 + (k.faz % 2); k.x = k.x0 + Math.cos(a) * r; k.z = k.z0 + Math.sin(a) * r; k.y = k.y0 + Math.min(2.5, (8 - Math.max(0, k.uc - 2)) * 0.6) * (k.uc > 0.6 ? 1 : k.uc / 0.6); k.yaw = -a - PI / 2; }
        else { k.x += (k.x0 - k.x) * 0.1; k.z += (k.z0 - k.z) * 0.1; k.y = k.y0; if (rnd() < dt * 0.4) k.yaw += (rnd() - 0.5) * 2; }
        const ucuyor = k.uc > 0, kanat = ucuyor ? 1 + Math.sin(zaman * 20 + k.faz) * 0.8 : 1, gaga = ucuyor ? 0 : Math.max(0, Math.sin(zaman * 3 + k.faz)) * 0.4;
        _o.position.set(k.x, k.y, k.z); _o.rotation.set(0, k.yaw, -gaga); _o.scale.set(1, kanat, 1); _o.updateMatrix(); H.kusM.setMatrixAt(i, _o.matrix);
      });
      H.kusM.instanceMatrix.needsUpdate = true; H.kusM.visible = true;
    } else if (H.kusM) H.kusM.visible = false;
    // çarpışma: dronun yakınındaki insanlar (yürüyenler saniyede birkaç kez)
    if ((sayac = (sayac + 1) % 6) === 0) {
      for (let i = KUTULAR.length - 1; i >= 0; i--) if (KUTULAR[i].insan) KUTULAR.splice(i, 1);
      for (const k of KISI) { if (!k.bolge || !k.bolge.aktif || Math.abs(k.x - p.x) > 2.5 || Math.abs(k.z - p.z) > 2.5) continue; const r = 0.09 * k.olcek; KUTULAR.push({ x0: k.x - r, x1: k.x + r, z0: k.z - r, z1: k.z + r, y0: k.y, ust: k.y + BOY * k.olcek, ad: 'insan', insan: true }); }
    }
  };
  window.IST_INSAN = H;
})();
