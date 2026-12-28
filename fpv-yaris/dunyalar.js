/* =====================================================================
   FPV YARIŞ — dünyalar (fpv-yaris/dunyalar.js)
   Her parkurun görünüşü: gökyüzü, zemin, kapılar, çevre, renk ve küçük canlandırmalar.
   Yolun ve kapıların yeri parkurlar.js'ten gelir; burada yalnız çizilir. Çarpılabilen cisimler
   P.engeller listesine yazılır (ucus.js onları okur).

   Başarım: durağan süslerin hepsi köşe renkli tek örgüde birleşir (Yigin), çok tekrar edenler
   InstancedMesh'tir. Bir dünyada çizim çağrısı ~40-70, üçgen sayısı ~20-90 bindir.
   Renkler: lin('#…') ekranda yazıldığı gibi görünür (sRGB → doğrusal). Sis rengi olduğu gibi verilir.
   Bütün dünyalar özgündür; bilinen bir filmden, oyundan ya da kitaptan alınmış öğe yoktur.
   ===================================================================== */
'use strict';

const lin = (h) => new THREE.Color(h).convertSRGBToLinear();
const kar = (a, b, t) => a.clone().lerp(b, t);
function tohumlu(t) { let s = t % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function tuvalDoku(w, h, ciz, tekrar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; if (tekrar) d.wrapS = d.wrapT = THREE.RepeatWrapping; return d;
}
const YAZI = '"Bricolage","Arial Black",sans-serif';

/* ---------- Yigin: durağan parçaları tek örgüde toplar (köşe rengi, düz yüzey) ---------- */
const _m4 = new THREE.Matrix4(), _nk = new THREE.Object3D(), _p3 = new THREE.Vector3(), _c1 = new THREE.Color();
class Yigin {
  constructor() { this.p = []; this.c = []; }
  // geo: herhangi bir BufferGeometry; renk: THREE.Color ya da (x,y,z,yerel) => Color
  ekle(geo, x, y, z, { dx = 0, dy = 0, dz = 0, b = 1, bx, by, bz, m, renk, oyna = 0, rnd } = {}) {
    if (!m) { _nk.position.set(x, y, z); _nk.rotation.set(dx, dy, dz); _nk.scale.set(bx ?? b, by ?? b, bz ?? b); _nk.updateMatrix(); m = _nk.matrix; }
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, fn = typeof renk === 'function'; let ton = 1;
    for (let i = 0; i < n; i++) {
      const j = I ? I.getX(i) : i; _p3.fromBufferAttribute(P, j); const yy = _p3.y; _p3.applyMatrix4(m); this.p.push(_p3.x, _p3.y, _p3.z);
      if (oyna && i % 3 === 0) ton = 1 - oyna + 2 * oyna * (rnd || Math.random)();
      const c = fn ? renk(_p3.x, _p3.y, _p3.z, yy) : renk; this.c.push(c.r * ton, c.g * ton, c.b * ton);
    }
    return this;
  }
  ucgen(a, b, c, r1, r2, r3) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (const r of [r1, r2 || r1, r3 || r1]) this.c.push(r.r, r.g, r.b); }
  dortgen(a, b, c, d, ra, rb, rc, rd) { this.ucgen(a, b, c, ra, rb, rc); this.ucgen(a, c, d, ra, rc || ra, rd || ra); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
  mesh(isikli = true, ek = {}) {
    const g = this.geo(); if (isikli) g.computeVertexNormals();
    return new THREE.Mesh(g, isikli ? new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, ek)) : new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true }, ek)));
  }
}
// hazır biçimler (birim boyutlu; tekrar tekrar kullanılır)
const KUTU = new THREE.BoxGeometry(1, 1, 1), SIL6 = new THREE.CylinderGeometry(1, 1, 1, 6), SIL12 = new THREE.CylinderGeometry(1, 1, 1, 12), KONI6 = new THREE.ConeGeometry(1, 1, 6), KONI10 = new THREE.ConeGeometry(1, 1, 10),
  KURE1 = new THREE.IcosahedronGeometry(1, 1), KURE2 = new THREE.IcosahedronGeometry(1, 2), KURE0 = new THREE.IcosahedronGeometry(1, 0), SEKIZ = new THREE.OctahedronGeometry(1, 0), YARIM = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
// a'dan b'ye uzanan çubuk
const _y1 = new THREE.Vector3(0, 1, 0), _qq = new THREE.Quaternion(), _s3 = new THREE.Vector3(), _d3 = new THREE.Vector3(), _o3 = new THREE.Vector3();
function cubuk(Y, a, b, r, renk, geo) { _d3.subVectors(b, a); const L = _d3.length(); _qq.setFromUnitVectors(_y1, _d3.divideScalar(L || 1)); _o3.addVectors(a, b).multiplyScalar(.5); Y.ekle(geo || SIL6, 0, 0, 0, { m: _m4.compose(_o3, _qq, _s3.set(r, L, r)), renk }); }

/* ---------- Yol boyunca yer bulma ---------- */
function yolda(P, s, yan, y) { const o = P.nokta(s, new THREE.Vector3()), a = P.yon(s); o.x += Math.cos(a) * yan; o.z -= Math.sin(a) * yan; if (y !== undefined) o.y = y; o.yon = a; return o; }   // yan > 0: sağ
// (x, y, z) yolun hiçbir yerine "pay"dan yakın değil mi?
function bosMu(P, x, y, z, pay) {
  if (!P._ilmek) { P._ilmek = []; for (let s = P.bas - 6; s < P.uzunluk + 20; s += 3) P._ilmek.push(P.nokta(s, new THREE.Vector3())); }
  for (const q of P._ilmek) if ((q.x - x) ** 2 + (q.z - z) ** 2 + (y === null ? 0 : (q.y - y) ** 2) < pay * pay) return false; return true;
}
// yol boyunca uzanan yatay şerit
function serit(P, Y, s0, s1, yan0, yan1, y, renk, adim = 1.5) {
  let o = null; for (let s = s0; s <= s1 + 1e-6; s += adim) { const a = yolda(P, s, yan0, y), b = yolda(P, s, yan1, y); if (o) Y.dortgen([o[0].x, y, o[0].z], [o[1].x, y, o[1].z], [b.x, y, b.z], [a.x, y, a.z], renk); o = [a, b]; }
}
/* ---------- Gökyüzü ---------- */
function gokKubbe(ust, orta, alt, { us = .55, gunes, gunesRenk = '#ffffff', gunesBoy = 0, isi = 0 } = {}) {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { ust: { value: new THREE.Color(ust) }, orta: { value: new THREE.Color(orta) }, alt: { value: new THREE.Color(alt) }, gy: { value: (gunes || new THREE.Vector3(0, 1, 0)).clone().normalize() }, gr: { value: new THREE.Color(gunesRenk) }, gb: { value: gunesBoy }, isi: { value: isi }, us: { value: us } },
    vertexShader: 'varying vec3 y; void main(){ y = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 ust,orta,alt,gy,gr; uniform float gb,isi,us; varying vec3 y;
      void main(){ vec3 d = normalize(y); float h = pow(clamp(d.y,0.0,1.0),us); vec3 c = h<.45 ? mix(alt,orta,h/.45) : mix(orta,ust,(h-.45)/.55);
        float g = max(dot(d,gy),0.0); c += gr*isi*(pow(g,6.0)*.35+pow(g,60.0)*.5); if(gb>0.0) c = mix(c,gr,smoothstep(1.0-gb,1.0-gb*.82,g)); gl_FragColor = vec4(c,1.0); }`,
  }));
}
function yildizlar(n, renk, boy, tohum, alt = .02) {
  const r = tohumlu(tohum), p = [], c = [], k = renk.map(lin); for (let i = 0; i < n; i++) { const a = r() * 6.283, y = alt + (1 - alt) * r(), q = Math.sqrt(1 - y * y); p.push(Math.cos(a) * q * 800, y * 800, Math.sin(a) * q * 800); const s = k[Math.floor(r() * k.length)], g = .35 + .65 * r(); c.push(s.r * g, s.g * g, s.b * g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: boy, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false }));
}
// yumuşak ışık lekesi dokusu (parlama, hale, ateş böceği)
let _leke = null; const lekeDoku = () => _leke || (_leke = tuvalDoku(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
_leke = null;
const parlama = (renk, boy, op = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lekeDoku(), color: lin(renk), blending: THREE.AdditiveBlending, transparent: true, opacity: op, depthWrite: false })); s.scale.setScalar(boy); return s; };
function noktaBulutu(liste, renk, boy, op = .9) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(liste, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ map: lekeDoku(), color: lin(renk), size: boy, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); }
// uzakta duran manzara halkası: a (açı) → yükseklik
function ufukHalkasi(r, f, renk, alt = -12, n = 180) {
  const Y = new Yigin(), c = lin(renk); for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, A = [Math.cos(a) * r, 0, Math.sin(a) * r], B = [Math.cos(b) * r, 0, Math.sin(b) * r]; Y.dortgen([A[0], alt, A[2]], [B[0], alt, B[2]], [B[0], f(b), B[2]], [A[0], f(a), A[2]], c); }
  return Y.mesh(false, { fog: false, side: THREE.DoubleSide, depthWrite: false });
}
// pilota dönük yazı ya da resim levhası (kapının önünden gelene okunur)
function levha(doku, w, h, o, ek) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(Object.assign({ map: doku, transparent: true, depthWrite: false, side: THREE.DoubleSide }, ek))); m.position.copy(o); m.rotation.y = o.yon || 0; return m; }
const yaziDoku = (s, renk, { w = 256, h = 96, boy = 64, kontur = 'rgba(0,0,0,.35)', kal = 8, font = `800 $px ${YAZI}` } = {}) => tuvalDoku(w, h, (x) => { x.font = font.replace('$', boy); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (kal) { x.strokeStyle = kontur; x.lineWidth = kal; x.strokeText(s, w / 2, h / 2); } x.fillStyle = renk; x.fillText(s, w / 2, h / 2); });

/* ---------- Kapı çerçevesi: çokgenin her kenarına bir çubuk, her köşesine bir küre ---------- */
function cerceveGeo(kose, r, kalinlik = 6) {
  const Y = new Yigin(), b = new THREE.Color(1, 1, 1), g = new THREE.CylinderGeometry(1, 1, 1, kalinlik), a = new THREE.Vector3(), c = new THREE.Vector3(), cok = kose.length > 12;
  kose.forEach((k, i) => { const l = kose[(i + 1) % kose.length]; cubuk(Y, a.set(k[0], k[1], 0), c.set(l[0], l[1], 0), r, b, g); if (!cok) Y.ekle(KURE1, k[0], k[1], 0, { b: r * 1.35, renk: b }); });
  const q = Y.geo(); q.deleteAttribute('color'); q.computeVertexNormals(); return q;
}
const genislet = (kose, k) => kose.map(([x, y]) => [x * k, y * k]);
function kapiGrubu(k) { const g = new THREE.Group(); g.position.copy(k.merkez); g.rotation.y = Math.atan2(k.n.x, k.n.z); return g; }   // yerel +z: uçuş yönü, +x: k.sag
function ayaklar(k, g, renk, r = .05) { const alt = Math.min(...k.kose.map((p) => p[1])), y = k.merkez.y; const Y = new Yigin(), c = lin(renk); for (const u of [-.55, .55]) { let enAlt = 9; for (let i = 0; i < k.kose.length; i++) { const a = k.kose[i], b = k.kose[(i + 1) % k.kose.length], x = u * k.w; if (a[0] !== b[0] && (a[0] - x) * (b[0] - x) <= 0) enAlt = Math.min(enAlt, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } const ust = Math.min(enAlt, 9) === 9 ? alt : enAlt; cubuk(Y, new THREE.Vector3(u * k.w, -y, 0), new THREE.Vector3(u * k.w, ust, 0), r, c); } g.add(Y.mesh()); }

/* =====================================================================
   Dünya kurucuları. Her biri { sis, isik, gok[], don(t, dt, kam, u) } döndürür, grup'a ekler,
   ve her kapıya k.boya(durum) (0 bekliyor, 1 sırada, 2 geçildi) verir.
   ===================================================================== */
const YESIL = lin('#3ddc97');
function boyaYap(k, mat, renk, parlak) { const r = lin(renk), b = lin(parlak || '#ffffff'); k.boya = (d, nabiz) => { if (d === 2) mat.color.copy(YESIL); else if (d === 1) mat.color.copy(r).lerp(b, nabiz * .55); else mat.color.copy(r); }; k.boya(0); }

/* ---------- Klasik: tarla ve orman (ilk günkü görünüş) ---------- */
function klasik(P, grup, en) {
  const UFUK = '#d9ecfa', ad = P.taban, p = P.p, d = { sis: [UFUK, 80, 520], isik: ['#e6f1ff', '#4c6630', .8, '#fff3df', 1.1, [-60, 120, 40]] };
  d.gok = [new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ust: { value: new THREE.Color('#3d7cc9') }, alt: { value: new THREE.Color(UFUK) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 ust; uniform vec3 alt; varying float h; void main(){ float k = pow(clamp(h,0.0,1.0),0.5); gl_FragColor = vec4(mix(alt,ust,k),1.0); }' }))];
  // tarla: ileri doğru uzanan ekin şeritleri (gözlük görüntüsündeki gibi)
  { const r = tohumlu(5), t = tuvalDoku(64, 512, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#6c9c47' : '#5a8a39'; x.fillRect(0, i * 32, 64, 32); } for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${40 + r() * 50},${90 + r() * 60},${30 + r() * 20},0.35)`; x.fillRect(r() * 64, r() * 512, 2, 2); } }, true); t.repeat.set(220, 20); t.anisotropy = en;
    const z = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshLambertMaterial({ map: t })); z.rotation.x = -Math.PI / 2; grup.add(z); }
  // uzak tepeler
  { const Y = new Yigin(), c = new THREE.Color('#7d9fb4'); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = 600 + (i % 3) * 40, h = 50 + ((i * 37) % 60); Y.ekle(new THREE.ConeGeometry(90 + (i % 4) * 20, h, 5), Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r - 200, { renk: c }); } grup.add(Y.mesh()); }
  // kapılar: turuncu üstüne beyaz şeritli çubuklar; ilk ve son kapı damalı
  const seritDoku = (dik) => { const t = tuvalDoku(128, 8, (x) => { x.fillStyle = '#ff6a10'; x.fillRect(0, 0, 128, 8); x.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) x.fillRect(i * 16 + 4, 0, 8, 8); }, true); if (dik) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; } return t; };
  const seritY = seritDoku(false), seritD = seritDoku(true), dama = tuvalDoku(64, 16, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f5f5f5'; x.fillRect(i * 4, j * 4, 4, 4); } }); dama.magFilter = THREE.NearestFilter;
  const yat = new THREE.BoxGeometry(KAPI_W + 2 * CUBUK, CUBUK, CUBUK), dik = new THREE.BoxGeometry(CUBUK, KAPI_H, CUBUK);
  P.kapilar.forEach((k, i) => {
    const g = kapiGrubu(k), m = new THREE.MeshLambertMaterial({ map: k.ilkSon ? dama : seritY }), md = new THREE.MeshLambertMaterial({ map: k.ilkSon ? dama : seritD });
    for (const s of [-1, 1]) { const a = new THREE.Mesh(yat, m); a.position.y = s * (KAPI_H / 2 + CUBUK / 2); g.add(a); const b = new THREE.Mesh(dik, md); b.position.x = s * (KAPI_W / 2 + CUBUK / 2); g.add(b);
      const u = k.merkez.y - KAPI_H / 2 - CUBUK, y = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, u), new THREE.MeshLambertMaterial({ color: '#8a94a3' })); y.position.set(s * (KAPI_W / 2 + CUBUK / 2), -k.merkez.y + u / 2, 0); g.add(y); }
    const no = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: yaziDoku(i === 0 ? 'S' : i === p.kapi - 1 ? 'B' : String(i), '#fff', { w: 128, h: 128, boy: 96, kal: 0 }), transparent: true, depthWrite: false }));
    no.rotation.set(-Math.PI / 2, 0, Math.PI); no.position.set(0, 0.03 - k.merkez.y, -1.6); g.add(no); grup.add(g);
    const beyaz = new THREE.Color('#ffffff'), yes = new THREE.Color('#3ddc97'), sicak = new THREE.Color('#ffe9a8');
    k.boya = (du, n) => { const c = du === 2 && !k.ilkSon ? yes : du === 1 ? _c1.copy(beyaz).lerp(sicak, n) : beyaz; m.color.copy(c); md.color.copy(c); };
  });
  // toprak patika
  { const Y = new Yigin(), c = new THREE.Color('#b0926a'); serit(P, Y, -10, 18 + (p.kapi + 1) * p.ara, -1.3, 1.3, 0.02, c, 3); const m = Y.mesh(true, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); m.position.x = -1.1 + 1.1; grup.add(m); }
  // ağaçlar
  { const n = P.agaclar.length, gov = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6), new THREE.MeshLambertMaterial({ color: '#6b4a2f' }), n), tg = new THREE.ConeGeometry(1.3, 3.6, 7).toNonIndexed(); tg.computeVertexNormals();
    const tac = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: '#3f6b35' }), n), o = new THREE.Object3D();
    P.agaclar.forEach((a, k) => { o.position.set(a.x, 0.8 * a.s, a.z); o.scale.setScalar(a.s); o.rotation.y = a.don; o.updateMatrix(); gov.setMatrixAt(k, o.matrix); o.position.y = 3.2 * a.s; o.updateMatrix(); tac.setMatrixAt(k, o.matrix); });
    gov.frustumCulled = tac.frustumCulled = false; grup.add(gov, tac); }
  d.vurgu = '#ffb04a'; return d;
}

/* ---------- Matematik: Sinüs Ovası (kareli defter) ---------- */
const CISIMLER = [['Dörtyüzlü', 4, 6, 4, () => new THREE.TetrahedronGeometry(1.7)], ['Küp', 8, 12, 6, () => new THREE.BoxGeometry(2, 2, 2)], ['Sekizyüzlü', 6, 12, 8, () => new THREE.OctahedronGeometry(1.7)], ['Onikiyüzlü', 20, 30, 12, () => new THREE.DodecahedronGeometry(1.6)], ['Yirmiyüzlü', 12, 30, 20, () => new THREE.IcosahedronGeometry(1.65)]];   // ad, köşe, ayrıt, yüz
const SIN60 = ['0', '√3/2', '√3/2', '0', '−√3/2', '−√3/2'];                    // sin(0°), sin(60°), sin(120°), sin(180°), sin(240°), sin(300°)
function matematik(P, grup, en) {
  const R = { mav: '#2f56b8', kir: '#d0414a', tur: '#ec8f22', yes: '#239a66' }, ey = P.ayna ? '−' : '', r = tohumlu(314), d = { sis: ['#f3efe8', 70, 430], isik: ['#ffffff', '#cdd8ea', .95, '#fff1d8', .75, [-60, 90, 30]] }, yuru = [];
  const gy = new THREE.Vector3(.52, .33, -1).normalize();
  d.gok = [gokKubbe('#7fb0ea', '#c6ddf6', '#fbf1e2', { gunes: gy, gunesRenk: '#ffdca6', isi: .42 })];
  // birim çember güneşi: çemberin içine çizilmiş düzgün altıgen (kenarı yarıçapa eşittir)
  { const t = tuvalDoku(512, 512, (x) => { const c = 256, q = 170; x.fillStyle = '#fff6df'; x.beginPath(); x.arc(c, c, q, 0, 7); x.fill(); x.strokeStyle = '#ec8f22'; x.lineWidth = 9; x.stroke(); x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.28319; x[i ? 'lineTo' : 'moveTo'](c + q * Math.cos(a), c - q * Math.sin(a)); } x.stroke(); x.globalAlpha = .7; x.lineWidth = 4; x.beginPath(); x.moveTo(c - 215, c); x.lineTo(c + 215, c); x.moveTo(c, c - 215); x.lineTo(c, c + 215); x.moveTo(c, c); x.lineTo(c + q * .5, c - q * .8660254); x.stroke(); x.globalAlpha = 1; x.fillStyle = '#c86f10'; x.font = `800 40px ${YAZI}`; x.textAlign = 'center'; x.fillText('60°', c + 74, c - 18); x.fillText('1', c + 24, c - 84); });
    const m = levha(t, 190, 190, gy.clone().multiplyScalar(640), { fog: false }); m.lookAt(0, 0, 0); m.renderOrder = -8; d.gok.push(m); }
  // ufukta sinüs tepeleri
  { const a = ufukHalkasi(560, (q) => 26 + 20 * Math.sin(7 * q) + 9 * Math.sin(16 * q + 1), '#c4d4ec'), b = ufukHalkasi(500, (q) => 14 + 13 * Math.sin(11 * q + 2) + 5 * Math.sin(23 * q), '#a9bfe0'); a.renderOrder = -7; b.renderOrder = -6; d.gok.push(a, b); }
  // zemin: kareli kâğıt (küçük kare 1 m, kalın çizgi 5 m)
  { const t = tuvalDoku(512, 512, (x) => { x.fillStyle = '#f8fafd'; x.fillRect(0, 0, 512, 512); const k = 512 / 5; for (let i = 0; i <= 5; i++) { const kalin = i % 5 === 0; x.fillStyle = kalin ? '#7f9cc9' : '#b7c8e0'; const w = kalin ? 14 : 5; x.fillRect(i * k - w / 2, 0, w, 512); x.fillRect(0, i * k - w / 2, 512, w); } }, true); t.repeat.set(240, 240); t.anisotropy = en;
    const z = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshBasicMaterial({ map: t })); z.rotation.x = -Math.PI / 2; z.position.set(0, 0, -150); grup.add(z); }
  // yol: sinüs eğrisi; ortada θ ekseni
  { const Y = new Yigin(), tur = lin(R.tur), ic = lin('#fff0d9'); serit(P, Y, 0, P.uzunluk, -1.75, 1.75, .02, ic); serit(P, Y, 0, P.uzunluk, -1.95, -1.7, .035, tur); serit(P, Y, 0, P.uzunluk, 1.7, 1.95, .035, tur);
    const mv = lin(R.mav); const cz = (x0, z0, x1, z1) => Y.dortgen([x0, .03, z0], [x1, .03, z0], [x1, .03, z1], [x0, .03, z1], mv); cz(-.09, 12, .09, -325); for (let i = 0; i <= 24; i++) cz(i % 3 ? -.45 : -.9, -i * 12.5 + .07, i % 3 ? .45 : .9, -i * 12.5 - .07); Y.ucgen([-.7, .03, -324], [.7, .03, -324], [0, .03, -327], mv);
    grup.add(Y.mesh(false, { side: THREE.DoubleSide }));
    for (let i = 1; i <= 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.65), new THREE.MeshBasicMaterial({ map: yaziDoku(`${ey}${i * 90}°`, R.mav, { kal: 0, boy: 70 }), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((i % 4 === 1 ? -3.4 : i % 4 === 3 ? 3.4 : i % 2 ? 3.4 : 5.6) * (P.ayna ? -1 : 1), .05, -i * 37.5); grup.add(m); } }
  // kapılar: düzgün çokgenler. Üstünde bir iç açısı, önünde yerde sin θ değeri
  const kr = [R.tur, R.mav, R.kir, R.yes, R.mav, R.tur];
  P.kapilar.forEach((k, i) => {
    const g = kapiGrubu(k), renk = k.ilkSon ? '#1b2433' : kr[i % 6], m = new THREE.MeshLambertMaterial({ emissive: lin(renk), emissiveIntensity: .35 }); g.add(new THREE.Mesh(cerceveGeo(k.kose, k.cr, 8), m)); ayaklar(k, g, '#7c8798'); grup.add(g);
    boyaYap(k, m, renk, '#ffc21a'); const b0 = k.boya; k.boya = (du, n) => { b0(du, n); m.emissive.copy(m.color); };
    const N = k.sekil, ust = Math.max(...k.kose.map((q) => q[1])), y = N ? `${icAci(N)}°` : 'π', o = k.merkez.clone(); o.y += ust + .75; o.yon = P.yon(k.s); grup.add(levha(yaziDoku(y, renk, { kontur: 'rgba(255,255,255,.9)', kal: 12, boy: 72 }), 2.9, 1.1, o));
    const yer = yolda(P, k.s - 5, 0, .06), w = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.35), new THREE.MeshBasicMaterial({ map: yaziDoku(P.ayna && i ? `sin(−${i * 60}°) = ${SIN60[(6 - i % 6) % 6]}` : `sin ${i * 60}° = ${SIN60[i % 6]}`, '#1d3b8b', { w: 512, h: 128, boy: 62, kal: 0, font: '600 $px "Fraunces",Georgia,serif' }), transparent: true, depthWrite: false })); w.rotation.set(-Math.PI / 2, 0, yer.yon); w.position.copy(yer); grup.add(w);
  });
  // Platon cisimleri: köşe − ayrıt + yüz = 2
  for (let i = 0; i < 19; i++) {
    const [ad, V, E, F, geo] = CISIMLER[i % 5], s = 26 + i * 18.5, yan = (i % 2 ? 1 : -1) * (7.6 + 3.4 * r()), o = yolda(P, s, yan, 4 + 1.3 * r()); if (!bosMu(P, o.x, null, o.z, 6)) continue;
    const g = geo(), renk = lin([R.mav, R.kir, R.tur, R.mav, R.yes][i % 5]), G1 = new THREE.Group(), yz = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: renk, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })), kn = new THREE.EdgesGeometry(g).attributes.position, Y = new Yigin(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j < kn.count; j += 2) cubuk(Y, a.fromBufferAttribute(kn, j), b.fromBufferAttribute(kn, j + 1), .075, renk); G1.add(yz, Y.mesh()); G1.position.copy(o); grup.add(G1); P.engeller.push({ tur: 'kure', x: o.x, y: o.y, z: o.z, r: 1.6, B: 1.6 });
    const l = o.clone(); l.y -= 2.55; l.yon = o.yon; grup.add(levha(tuvalDoku(384, 128, (x) => { x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 10; x.fillStyle = '#1b2433'; x.font = `800 46px ${YAZI}`; x.strokeText(ad, 192, 50); x.fillText(ad, 192, 50); x.font = '600 38px "Fraunces",Georgia,serif'; const s2 = `${V} − ${E} + ${F} = 2`; x.strokeText(s2, 192, 102); x.fillStyle = '#c8323b'; x.fillText(s2, 192, 102); }), 3.9, 1.3, l));
    yuru.push((t) => { G1.rotation.set(t * .27 + i, t * .4 + i, 0); G1.position.y = o.y + .22 * Math.sin(t * .9 + i); });
  }
  // havada süzülen simgeler (tek doku, tek çizim)
  { const S = ['π', '∑', '√2', '∞', 'φ', 'e', 'θ', '∫', 'Δ', 'n!', '%', '÷', '∛', 'log', '≈', '∠'], rk = [R.mav, R.kir, '#5c6778', R.tur], t = tuvalDoku(1024, 1024, (x) => { x.textAlign = 'center'; x.textBaseline = 'middle'; S.forEach((s, i) => { x.fillStyle = rk[(i * 3 + (i >> 2)) % 4]; x.font = `${i % 3 ? 800 : 600} ${s.length > 2 ? 104 : 168}px ${i % 3 ? YAZI : '"Fraunces",Georgia,serif'}`; x.fillText(s, 128 + (i % 4) * 256, 134 + (i >> 2) * 256); }); });
    const p = [], uv = [], ix = []; for (let i = 0; i < 170; i++) { const s = 4 + i * 2.3, o = yolda(P, s, (r() < .5 ? -1 : 1) * (4.8 + 13 * r()), 1.3 + 8 * r()); if (!bosMu(P, o.x, null, o.z, 4.2)) continue; const b = .6 + .7 * r(), cx = Math.cos(o.yon) * b, cz = -Math.sin(o.yon) * b, q = i % 16, u = (q % 4) / 4, v = 1 - (q >> 2) / 4, n = p.length / 3; p.push(o.x - cx, o.y - b, o.z - cz, o.x + cx, o.y - b, o.z + cz, o.x + cx, o.y + b, o.z + cz, o.x - cx, o.y + b, o.z - cz); uv.push(u, v - .25, u + .25, v - .25, u + .25, v, u, v); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .1, side: THREE.DoubleSide })); grup.add(m); yuru.push((q) => { m.position.y = .25 * Math.sin(q * .8); }); }
  // kurşun kalemler: ovanın ağaçları
  { const Y = new Yigin(), rk = [R.mav, R.kir, R.tur, R.yes, '#7a57c7'].map(lin), tah = lin('#f0cf9f'), uc = lin('#2a3140'), gum = lin('#c7ccd6'), sil = lin('#f08a92');
    for (let i = 0; i < 70; i++) { const s = -10 + r() * 400, o = yolda(P, s, (r() < .5 ? -1 : 1) * (15 + 48 * r())); if (!bosMu(P, o.x, null, o.z, 12)) continue; const h = 5 + 7 * r(), w = .38 + .25 * r(), ex = (r() - .5) * .25, ez = (r() - .5) * .25, e = { dx: ex, dz: ez }, yk = (y) => [o.x - ez * y * .98, y, o.z + ex * y * .98];   // hafif eğik
      Y.ekle(SIL6, ...yk(h / 2), { ...e, bx: w, by: h, bz: w, renk: rk[i % 5] }); Y.ekle(KONI6, ...yk(h + w * 1.3), { ...e, bx: w, by: w * 2.6, bz: w, renk: tah }); Y.ekle(KONI6, ...yk(h + w * 2.2), { ...e, bx: w * .32, by: w * .84, bz: w * .32, renk: uc }); Y.ekle(SIL6, ...yk(.35), { ...e, bx: w * 1.08, by: .5, bz: w * 1.08, renk: gum }); Y.ekle(SIL6, ...yk(.08), { ...e, bx: w * 1.1, by: .2, bz: w * 1.1, renk: sil });
      P.engeller.push({ tur: 'silindir', x: o.x, z: o.z, r: w, y0: 0, y1: h, B: w }); }
    grup.add(Y.mesh()); }
  // büyük levhalar: Pisagor (3-4-5) ve Fibonacci karesi
  { const kareli = (x, x0, y0, n, b, renk) => { x.fillStyle = renk; x.globalAlpha = .28; x.fillRect(x0, y0, n * b, n * b); x.globalAlpha = 1; x.strokeStyle = renk; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(x0 + i * b, y0); x.lineTo(x0 + i * b, y0 + n * b); x.moveTo(x0, y0 + i * b); x.lineTo(x0 + n * b, y0 + i * b); x.stroke(); } };
    const pis = tuvalDoku(640, 640, (x) => { const b = 40; x.translate(170, 90); const A = [120, 160], B = [120 + 4 * b, 160 + 3 * b];   // dik köşe C = (A.x, B.y): dik kenarlar 3 ve 4 birim
      kareli(x, A[0] - 3 * b, A[1], 3, b, R.kir); kareli(x, A[0], B[1], 4, b, R.mav); x.save(); x.translate(A[0], A[1]); x.rotate(Math.atan2(3, 4)); kareli(x, 0, -5 * b, 5, b, R.tur); x.restore();
      x.strokeStyle = '#1b2433'; x.lineWidth = 6; x.beginPath(); x.moveTo(...A); x.lineTo(A[0], B[1]); x.lineTo(...B); x.closePath(); x.stroke(); x.fillStyle = '#1b2433'; x.font = `800 52px ${YAZI}`; x.textAlign = 'center'; x.fillText('9 + 16 = 25', 150, 520); });
    const fib = tuvalDoku(640, 460, (x) => { const u = 26, ox = 20, oy = 20; x.lineWidth = 5; const K = [[0, 0, 13, '#2f56b8'], [13, 0, 8, '#d0414a'], [16, 8, 5, '#ec8f22'], [13, 10, 3, '#239a66'], [13, 8, 2, '#7a57c7'], [15, 8, 1, '#2f56b8'], [15, 9, 1, '#d0414a']];   // 21 × 13 dikdörtgen: 13² + 8² + 5² + 3² + 2² + 1² + 1² = 273 = 21·13
      for (const [a, b, n, c] of K) { x.fillStyle = c; x.globalAlpha = .2; x.fillRect(ox + a * u, oy + b * u, n * u, n * u); x.globalAlpha = 1; x.strokeStyle = c; x.strokeRect(ox + a * u, oy + b * u, n * u, n * u); if (n > 1) { x.fillStyle = c; x.font = `800 ${Math.min(80, n * 14)}px ${YAZI}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), ox + (a + n / 2) * u, oy + (b + n / 2) * u); } }
      x.fillStyle = '#1b2433'; x.font = `800 40px ${YAZI}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('1, 1, 2, 3, 5, 8, 13, 21 …', 320, 420); });
    const a = yolda(P, 112, 15, 7.2), b = yolda(P, 262, -16, 6.6); grup.add(levha(pis, 13, 13, a, { depthWrite: true, alphaTest: .05 }), levha(fib, 14, 10, b, { depthWrite: true, alphaTest: .05 })); }
  // Sierpinski dörtyüzlüsü: her adımda 4 küçük kopya
  { const Y = new Yigin(), T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => new THREE.Vector3(...v)), q = new THREE.Quaternion().setFromUnitVectors(T[0].clone().normalize(), new THREE.Vector3(0, 1, 0)), K = T.map((v) => v.clone().applyQuaternion(q)), rk = [R.mav, R.tur, R.kir, R.yes].map(lin), yer = yolda(P, 205, -34, 0);
    const bol = (m, b, n, c) => { if (!n) { const k = K.map((v) => v.clone().multiplyScalar(b).add(m).toArray()); Y.ucgen(k[0], k[1], k[2], c); Y.ucgen(k[0], k[3], k[1], c); Y.ucgen(k[0], k[2], k[3], c); Y.ucgen(k[1], k[3], k[2], c); return; } K.forEach((v, i) => bol(m.clone().addScaledVector(v, b / 2), b / 2, n - 1, c || rk[i])); };
    const B = 9; bol(new THREE.Vector3(yer.x, B * Math.sqrt(3) / 3, yer.z), B, 4); grup.add(Y.mesh(true, { side: THREE.DoubleSide })); }
  d.yuru = yuru; d.isikRenk = '#ffb23e'; d.vurgu = R.tur; return d;
}

/* ---------- Macera: Kayıp Kanyon ---------- */
function macera(P, grup, en) {
  const r = tohumlu(77), K = P.koridor, yuru = [], d = { sis: ['#f2d3a4', 50, 330], isik: ['#ffe9c9', '#8a5a3a', .85, '#ffd9a0', 1.05, [40, 80, 50]] }, gy = new THREE.Vector3(-.35, .42, -1).normalize();
  d.gok = [gokKubbe('#3f8fd0', '#a9d3e6', '#fbdca6', { gunes: gy, gunesRenk: '#fff2c4', gunesBoy: .0016, isi: .9 })];
  const g1 = (x, s) => .5 + .5 * Math.sin(x * .13 + s) * Math.sin(x * .047 + s * 2.1), g2 = (x, y) => .5 + .5 * Math.sin(x * .9 + y * 2.3) * Math.cos(x * .37 - y * 1.7);
  // kanyon duvarları: iç yüz tam K.gen uzaklıkta başlar, girinti ve çıkıntılar yalnız dışa doğru (çarpma sınırıyla tutarlı)
  { const Y = new Yigin(), tab = ['#b5532c', '#d8743a', '#e79a55', '#c4602f', '#f0b877', '#cf6a34', '#e08c4a', '#b85a33'].map(lin), H = [-.4, 1.6, 3.4, 5.2, 7.4, 9.6, 12, 14.2, 16.4, K.tepe], ust = lin('#d99a5a'), kum = lin('#e7bd84');
    for (const yn of [-1, 1]) { let once = null; for (let s = -24; s <= P.uzunluk + 8; s += 3.2) {
      const sut = H.map((y, i) => { const cik = 1.6 * g1(s, yn * 3 + i * .35) + .9 * g2(s, y) + y * .1 + (i % 2 ? .75 : 0), o = yolda(P, s, yn * (K.gen + Math.max(0, cik)), y + (i === H.length - 1 ? 1.6 * g1(s * 1.7, yn) : 0)); return [o.x, o.y, o.z]; }); const uz = yolda(P, s, yn * 40, K.tepe + .8 + 3 * g1(s, 9 + yn)); sut.push([uz.x, uz.y, uz.z]);
      if (once) for (let i = 0; i < sut.length - 1; i++) { const son = i === sut.length - 2, c = son ? ust : i === 0 ? kum : tab[(i + (g1(s, i) > .72 ? 1 : 0)) % 8], c2 = kar(c, tab[(i + 3) % 8], .18 * g2(s, i)); if (yn > 0) Y.dortgen(once[i], sut[i], sut[i + 1], once[i + 1], c2); else Y.dortgen(sut[i], once[i], once[i + 1], sut[i + 1], c2); }
      once = sut; } }
    grup.add(Y.mesh(true, { side: THREE.DoubleSide })); }
  // ırmak ve kıyı
  { const Y = new Yigin(), kum = lin('#e9c792'), kum2 = lin('#d9ab6c'); serit(P, Y, -24, P.uzunluk + 8, -K.gen - 3, K.gen + 3, .015, kum, 3); serit(P, Y, -24, P.uzunluk + 8, -4.6, 4.6, .03, kum2, 3); grup.add(Y.mesh(false, { side: THREE.DoubleSide }));
    const t = tuvalDoku(256, 256, (x) => { x.fillStyle = '#2aa79b'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${r() < .5 ? '190,245,235' : '20,120,130'},${.18 + .3 * r()})`; x.lineWidth = 2 + 3 * r(); const a = r() * 256, b = r() * 256, l = 20 + 50 * r(); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 6, b + l / 2, a, b + l); x.stroke(); } }, true); t.anisotropy = en;
    const p = [], uv = [], ix = []; let n = 0; for (let s = -24; s <= P.uzunluk + 8; s += 3) { const g = 3.1 + .7 * g1(s * 2, 1), a = yolda(P, s, -g, .06), b = yolda(P, s, g, .06); p.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(0, s / 7, 1, s / 7); if (n) ix.push(n - 2, n - 1, n + 1, n - 2, n + 1, n); n += 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); grup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }))); yuru.push((q) => { t.offset.y = (q * .22) % 1; }); }
  { const z = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: lin('#dcae72') })); z.rotation.x = -Math.PI / 2; z.position.y = -.05; grup.add(z); }
  // kapılar: üstüne güneş ve yıldız oyulmuş taş kemerler
  const tas = lin('#e3c08c'), tas2 = lin('#c99b62'), oyuk = tuvalDoku(256, 64, (x) => { x.strokeStyle = '#7a4a22'; x.lineWidth = 6; x.lineCap = 'round'; const s = (cx) => { x.beginPath(); x.arc(cx, 32, 11, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const a = i * .785398; x.beginPath(); x.moveTo(cx + 17 * Math.cos(a), 32 + 17 * Math.sin(a)); x.lineTo(cx + 25 * Math.cos(a), 32 + 25 * Math.sin(a)); x.stroke(); } }; s(128); for (const q of [40, 216]) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * .785398, R = i % 2 ? 9 : 23; x[i ? 'lineTo' : 'moveTo'](q + R * Math.cos(a), 32 + R * Math.sin(a)); } x.stroke(); } });
  P.kapilar.forEach((k) => {
    const g = kapiGrubu(k), Y = new Yigin(), ic = k.kose, dis = ic.map(([x, y]) => { const u = kenarUzak(ic, x * 1.2, y * 1.2 + (y > 0 ? .3 : 0)); return [x + Math.sign(x || 0) * k.kalin * Math.min(1, Math.abs(x) / k.w * 1.2) * (y < k.h * .3 ? 1 : .75), y + (y > k.h * .2 ? k.kalin * .8 * (1 - .45 * Math.abs(x) / k.w) + .1 : y < -k.h * .9 ? -k.kalin * .55 : 0)]; }), D = k.derin;
    for (let i = 0; i < ic.length; i++) { const j = (i + 1) % ic.length, a = ic[i], b = ic[j], c = dis[j], e = dis[i], q = i % 2 ? tas : tas2; for (const z of [-D, D]) { const f = z < 0 ? [a, e, c, b] : [a, b, c, e]; Y.dortgen(...f.map((v) => [v[0], v[1], z]), q); } Y.dortgen([a[0], a[1], -D], [b[0], b[1], -D], [b[0], b[1], D], [a[0], a[1], D], tas2); Y.dortgen([e[0], e[1], D], [c[0], c[1], D], [c[0], c[1], -D], [e[0], e[1], -D], q); }
    for (const x of [-1, 1]) { const h = k.merkez.y - k.h - .3; if (h > .1) Y.ekle(KUTU, x * (k.w + .42), -k.h - .3 - h / 2, 0, { bx: 1, by: h, bz: D * 2.1, renk: tas2 }); Y.ekle(KUTU, x * (k.w + .45), -k.h * .95, 0, { bx: 1.25, by: .5, bz: D * 2.6, renk: tas }); }
    g.add(Y.mesh(true, { side: THREE.DoubleSide })); const l = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .62), new THREE.MeshBasicMaterial({ map: oyuk, transparent: true, depthWrite: false })); l.position.set(0, k.h * 1.25 + .42, -D - .02); l.rotation.y = Math.PI; g.add(l);
    // kemerin ağzında ışıklı çizgi: sıradaki kapı uzaktan belli olsun
    const m = new THREE.MeshBasicMaterial(); g.add(new THREE.Mesh(cerceveGeo(genislet(ic, 1.02), .055, 5), m)); boyaYap(k, m, k.ilkSon ? '#ffffff' : '#ff8a1f', '#fff3b0'); grup.add(g);
  });
  // bitki örtüsü, kayalar, yıkıntılar
  { const Y = new Yigin(), gv = lin('#8a5a33'), y1 = lin('#4f9a3c'), y2 = lin('#7dbb45'), kay = lin('#c06a3a'), kay2 = lin('#e0a060');
    for (let s = -8; s < P.uzunluk; s += 5.2) { const yn = r() < .5 ? -1 : 1, yan = yn * (K.gen - .9 - .6 * r()), o = yolda(P, s, yan, 0), kp = P.kapilar.some((k) => Math.abs(k.s - s) < 3.2); const tur = r();
      if (tur < .42 && !kp) { const h = 3.6 + 2.8 * r(), eg = yn * .16, a = new THREE.Vector3(o.x, 0, o.z), b = yolda(P, s, yan + eg * h, h); cubuk(Y, a, b, .16, gv); for (let i = 0; i < 7; i++) { const q = i / 7 * 6.283 + s, L = 1.5; const c = new THREE.Vector3(b.x + Math.cos(q) * L * .55, h + .35, b.z + Math.sin(q) * L * .55), e = new THREE.Vector3(b.x + Math.cos(q) * L, h - .45, b.z + Math.sin(q) * L), yx = -Math.sin(q) * .26, yz = Math.cos(q) * .26; Y.ucgen([b.x, h, b.z], [c.x + yx, c.y, c.z + yz], [c.x - yx, c.y, c.z - yz], i % 2 ? y1 : y2); Y.ucgen([c.x + yx, c.y, c.z + yz], [e.x, e.y, e.z], [c.x - yx, c.y, c.z - yz], i % 2 ? y1 : y2); } P.engeller.push({ tur: 'silindir', x: o.x, z: o.z, r: .18, y0: 0, y1: h * .8, B: .3 }); }
      else if (tur < .7) for (let i = 0; i < 3; i++) Y.ekle(KURE0, o.x + (r() - .5) * 1.4, .25, o.z + (r() - .5) * 1.4, { bx: .5 + .3 * r(), by: .45 + .3 * r(), bz: .5, dy: r() * 6, renk: i % 2 ? y1 : y2 });
      else Y.ekle(KURE0, o.x, .3, o.z, { bx: .7 + .5 * r(), by: .5 + .5 * r(), bz: .7 + .3 * r(), dy: r() * 6, renk: r() < .5 ? kay : kay2 }); }
    // sarmaşıklar: duvarın üstünden sarkar
    for (let i = 0; i < 46; i++) { const s = r() * P.uzunluk, yn = r() < .5 ? -1 : 1, L = 2 + 5 * r(), y = K.tepe - .6; for (let j = 0; j < 3; j++) { const a = yolda(P, s + j * .5, yn * (K.gen + 1.3), y), b = yolda(P, s + j * .5 + .22, yn * (K.gen + 1.2), y - L * (.6 + .4 * r())), c = yolda(P, s + j * .5 + .5, yn * (K.gen + 1.3), y); Y.ucgen(a.toArray(), b.toArray(), c.toArray(), j % 2 ? y1 : y2); } }
    // asma köprüler (gövde kalın: üstünden ve altından geçilir)
    const tah = lin('#a9713c'), ip = lin('#6e4a2a'); for (const s of [94, 178, 262, 350]) { const N = 13; let oa = null; for (let i = 0; i <= N; i++) { const u = i / N, yan = -K.gen - 1 + u * (2 * K.gen + 2), y = 12.6 - 1.5 * 4 * u * (1 - u) + 1.5, a = yolda(P, s, yan, y); Y.ekle(KUTU, a.x, a.y, a.z, { bx: .85, by: .12, bz: 1.9, dy: a.yon, renk: i % 2 ? tah : ip }); const q = [-.95, .95].map((v) => { const e = yolda(P, s + v, yan, y + 1); return e; }); if (oa) for (let j = 0; j < 2; j++) cubuk(Y, oa[j], q[j], .04, ip); if (i % 3 === 0) for (const v of q) cubuk(Y, v, new THREE.Vector3(v.x, v.y - 1, v.z), .03, ip); oa = q; } const o = yolda(P, s, 0, 12.75); P.engeller.push({ tur: 'kutu', x: o.x, y: o.y, z: o.z, hx: K.gen, hy: .25, hz: .95, don: o.yon, B: K.gen + 1, ne: 'kopru' }); }
    // sütunlar ve tapınak: yolun sonunda
    const son = P.uzunluk, st = (s, yan, h, kir) => { const o = yolda(P, s, yan, 0); Y.ekle(KUTU, o.x, .2, o.z, { bx: 1.3, by: .4, bz: 1.3, dy: o.yon, renk: tas2 }); Y.ekle(SIL12, o.x, h / 2, o.z, { bx: .42, by: h, bz: .42, renk: tas }); if (!kir) Y.ekle(KUTU, o.x, h + .15, o.z, { bx: 1.25, by: .35, bz: 1.25, dy: o.yon, renk: tas2 }); P.engeller.push({ tur: 'silindir', x: o.x, z: o.z, r: .45, y0: 0, y1: h, B: .6 }); };
    for (let i = 0; i < 5; i++) for (const yn of [-1, 1]) st(son - 48 + i * 6.5, yn * 5.4, (i + (yn > 0 ? 1 : 0)) % 3 === 1 ? 2.4 : 5.4, (i + (yn > 0 ? 1 : 0)) % 3 === 1);
    const o = yolda(P, son + 22, 0, 0); for (let i = 0; i < 8; i++) { const w = 34 - i * 4, h = 2.6; Y.ekle(KUTU, o.x, h / 2 + i * h, o.z, { bx: w, by: h, bz: w * .8, dy: o.yon, renk: i % 2 ? tas : tas2 }); } const kp = yolda(P, son + 8.2, 0, 0); for (let i = 0; i < 16; i++) { const q = yolda(P, son + 7 + i * 1.05, 0, .65 + i * 1.3); Y.ekle(KUTU, q.x, q.y / 2, q.z, { bx: 6, by: q.y, bz: 1.1, dy: o.yon, renk: i % 2 ? tas : kar(tas, tas2, .5) }); } Y.ekle(KUTU, o.x, 22.4, o.z, { bx: 6, by: 3.4, bz: 5, dy: o.yon, renk: tas });
    grup.add(Y.mesh(true, { side: THREE.DoubleSide })); const gn = yolda(P, son + 19.2, 0, 22.4), gl = parlama('#ffd76a', 9, .9); gl.position.copy(gn); grup.add(gl); yuru.push((t) => { gl.scale.setScalar(8 + 1.2 * Math.sin(t * 2)); }); }
  // şelaleler
  { const t = tuvalDoku(64, 256, (x) => { x.clearRect(0, 0, 64, 256); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${.25 + .5 * r()})`; const w = 2 + 5 * r(); x.fillRect(r() * 64, r() * 256, w, 30 + 80 * r()); } x.fillStyle = 'rgba(150,225,235,.45)'; x.fillRect(0, 0, 64, 256); }, true); t.repeat.set(1, 2.2);
    for (const [s, yn] of [[62, 1], [150, -1], [238, 1], [322, -1]]) { const o = yolda(P, s, yn * (K.gen + .1), K.tepe / 2 + .2), m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, K.tepe + .8), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(o); m.rotation.y = o.yon + Math.PI / 2; grup.add(m); const b = parlama('#e8fbff', 6, .55); b.position.copy(yolda(P, s, yn * (K.gen - .8), .8)); grup.add(b); }
    yuru.push((q) => { t.offset.y = (q * .9) % 1; }); }
  yuru.push(kuslar(P, grup, '#3b2a24', 5, 26)); d.yuru = yuru; d.isikRenk = '#ffe08a'; d.vurgu = '#ff8a1f'; return d;
}
// uzakta çember çizen kuşlar (iki üçgen kanat)
function kuslar(P, grup, renk, n, y) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.35, 0, 0, .3, 1.5, 0, 0, 0, 0, .3, 0, 0, -.35, -1.5, 0, 0], 3)); const L = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: lin(renk), side: THREE.DoubleSide })), o = yolda(P, 50 + i * 77, 0, y + 3 * (i % 3)); grup.add(m); L.push([m, o, 9 + i * 2, i * 2]); }
  return (t) => { for (const [m, o, R, f] of L) { const a = t * .35 + f, k = Math.sin(t * 6 + f) * .7; m.position.set(o.x + Math.cos(a) * R, o.y + Math.sin(t * .7 + f), o.z + Math.sin(a) * R); m.rotation.y = -a; const p = m.geometry.attributes.position; p.setY(2, k); p.setY(5, k); p.needsUpdate = true; } };
}

/* ---------- Fantastik: Yüzen Adalar ---------- */
function fantastik(P, grup) {
  const r = tohumlu(1907), yuru = [], d = { sis: ['#e9a9c4', 60, 360], isik: ['#e9c9ff', '#7a4a86', .9, '#ffd3a8', .85, [60, 70, -40]] }, gy = new THREE.Vector3(-.8, .16, -.75).normalize();
  d.gok = [gokKubbe('#2a1c66', '#8d54b8', '#ffb9a6', { us: .5, gunes: gy, gunesRenk: '#ffe3b0', gunesBoy: .0022, isi: .75 }), yildizlar(500, ['#ffffff', '#ffe6b8', '#c8b6ff'], 2, 8, .3)];
  // iki ay ve kutup ışığı
  { const ay = (c1, c2, kr) => tuvalDoku(256, 256, (x) => { const g = x.createRadialGradient(100, 96, 10, 128, 128, 118); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < kr; i++) { x.fillStyle = 'rgba(90,50,130,.16)'; x.beginPath(); x.arc(40 + 180 * r(), 40 + 180 * r(), 8 + 20 * r(), 0, 7); x.fill(); } });
    for (const [t, b, v] of [[ay('#fff6e6', '#f0c4d8', 9), 150, [.42, .5, -.9]], [ay('#c9fff2', '#7fc8d8', 6), 62, [.78, .36, -.7]]]) { const m = levha(t, b, b, new THREE.Vector3(...v).normalize().multiplyScalar(700), { fog: false }); m.lookAt(0, 0, 0); m.renderOrder = -8; d.gok.push(m); }
    const Y = new Yigin(), a1 = lin('#53ffc8'), a2 = lin('#7a5bff'), s0 = new THREE.Color(0, 0, 0); for (let k = 0; k < 2; k++) for (let i = 0; i < 60; i++) { const f = (j) => { const a = -2.6 + j / 60 * 2.6 + k * .5, R = 640 + 40 * Math.sin(j * .35 + k); return [Math.cos(a) * R, 250 + 70 * k + 30 * Math.sin(j * .22 + k * 2), Math.sin(a) * R]; }, A = f(i), B = f(i + 1), c = kar(k ? a2 : a1, k ? a1 : a2, i / 60).multiplyScalar(.42 * Math.sin(i / 60 * 3.14)); Y.dortgen(A, B, [B[0], B[1] + 130, B[2]], [A[0], A[1] + 130, A[2]], c, c, s0, s0); }
    const m = Y.mesh(false, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.renderOrder = -7; d.gok.push(m); }
  // bulut denizi
  { const z = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ color: lin('#f3bfd2') })); z.rotation.x = -Math.PI / 2; z.position.y = -.4; grup.add(z);
    const n = 220, m = new THREE.InstancedMesh(KURE1, new THREE.MeshLambertMaterial({ color: '#ffffff' }), n), o = new THREE.Object3D(), c1 = lin('#fff0f4'), c2 = lin('#f2a9c8'), c3 = lin('#cfa6f0'), mrk = P.nokta(P.uzunluk * .45, new THREE.Vector3());
    for (let i = 0; i < n; i++) { const a = r() * 6.283, R = 20 + 190 * Math.sqrt(r()), b = 5 + 9 * r(); o.position.set(mrk.x + Math.cos(a) * R, -1.8 - 1.2 * r(), mrk.z + Math.sin(a) * R); o.scale.set(b * 1.5, b * .42, b * 1.2); o.rotation.y = r() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, kar(kar(c1, c2, r()), c3, r() * .5)); } m.frustumCulled = false; grup.add(m); }
  // ada: üstü çimen, altı ters kaya
  const cim = lin('#7fd08a'), cim2 = lin('#4fb39a'), kaya = lin('#8f6a9e'), kaya2 = lin('#5e4380'), Y = new Yigin(), Yi = new Yigin();
  const mantar = (x, y, z, h, renk) => { Y.ekle(SIL6, x, y + h / 2, z, { bx: h * .11, by: h, bz: h * .11, renk: lin('#fbe9d2') }); Y.ekle(YARIM, x, y + h * .86, z, { bx: h * .5, by: h * .36, bz: h * .5, renk }); for (let i = 0; i < 6; i++) { const a = i / 5 * 6.283, q = i === 5 ? 0 : .3; Yi.ekle(SEKIZ, x + Math.cos(a) * h * q, y + h * (i === 5 ? 1.22 : 1.14), z + Math.sin(a) * h * q, { b: h * .06, renk: lin('#fff3c8') }); } };
  const kristal = (x, y, z, h, renk) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; Yi.ekle(SEKIZ, x + Math.cos(a) * h * .22 * i * .6, y + h * (.42 - i * .07), z + Math.sin(a) * h * .22 * i * .6, { bx: h * .13, by: h * (.55 - i * .1), bz: h * .13, dx: .22 * Math.sin(a), dz: .22 * Math.cos(a), renk: kar(renk, lin('#ffffff'), i * .12) }); } };
  const agac = (x, y, z, h, renk) => { Y.ekle(SIL6, x, y + h * .3, z, { bx: h * .055, by: h * .6, bz: h * .055, renk: lin('#7a5068') }); for (let i = 0; i < 3; i++) { const a = i * 2.09 + x; Y.ekle(i ? KURE0 : KURE1, x + Math.cos(a) * h * .16, y + h * (.66 + .1 * (i % 2)), z + Math.sin(a) * h * .16, { b: h * .26, renk: kar(renk, lin('#fff0d0'), .1 * i) }); } };
  const ada = (x, y, z, R, h) => { Y.ekle(new THREE.CylinderGeometry(R, R * .93, .5, 11), x, y - .25, z, { renk: cim, oyna: .07, rnd: r }); Y.ekle(new THREE.CylinderGeometry(R * .93, R * .55, h * .4, 11), x, y - .5 - h * .2, z, { dy: .2, renk: kaya, oyna: .14, rnd: r }); Y.ekle(new THREE.ConeGeometry(R * .56, h * .65, 9), x, y - .5 - h * .4 - h * .325, z, { dx: Math.PI, renk: kaya2, oyna: .16, rnd: r }); P.engeller.push({ tur: 'silindir', x, z, r: R, y0: y - h * .45, y1: y, B: R }, { tur: 'silindir', x, z, r: R * .5, y0: y - h, y1: y - h * .4, B: R }); };
  const yap = [lin('#ff8fc0'), lin('#ffc46b'), lin('#8fd8ff'), lin('#c79bff')], mk = [lin('#ff5a86'), lin('#9a63ff'), lin('#2fc4c0'), lin('#ff9b3d')], suT = tuvalDoku(32, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(210,250,255,.95)'); g.addColorStop(1, 'rgba(210,250,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,255,255,${.5 * r()})`; x.fillRect(r() * 32, r() * 70, 2, 26); } });
  let sayi = 0; for (let i = 0; i < 120; i++) {
    const s = 4 + (i / 120) * (P.uzunluk + 10), yn = i % 2 ? -1 : 1, R = 2.6 + 4.6 * r() * r() + (i % 7 === 0 ? 3 : 0), h = R * (1.5 + .8 * r()), o = yolda(P, s, yn * (R + 6.5 + 13 * r())); o.y += -3.5 + 6 * r(); if (o.y < 3) o.y = 3 + 2 * r(); if (!bosMu(P, o.x, o.y - h * .25, o.z, R + 5) || !bosMu(P, o.x, o.y + 2, o.z, R + 4.6)) continue; if ((P._ada = P._ada || []).some((q) => Math.hypot(q[0] - o.x, q[2] - o.z) < q[3] + R + 2 && Math.abs(q[1] - o.y) < 9)) continue;
    P._ada.push([o.x, o.y, o.z, R]); ada(o.x, o.y, o.z, R, h); sayi++; const kc = 2 + Math.floor(R); for (let j = 0; j < kc; j++) { const a = j / kc * 6.283 + r(), q = R * (.35 + .4 * r()), x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, t = r(); if (t < .4) mantar(x, o.y, z, 1 + 1.6 * r() + (j === 0 ? R * .3 : 0), mk[Math.floor(r() * 4)]); else if (t < .75) agac(x, o.y, z, 2.2 + 2 * r(), yap[Math.floor(r() * 4)]); else kristal(x, o.y, z, 1.6 + 1.8 * r(), mk[1 + Math.floor(r() * 2)]); }
    if (sayi % 4 === 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 13), new THREE.MeshBasicMaterial({ map: suT, transparent: true, depthWrite: false, side: THREE.DoubleSide })); const e = Math.atan2(P.nokta(s, _p3).x - o.x, _p3.z - o.z); m.position.set(o.x + Math.sin(e) * (R + .05), o.y - 6.5, o.z + Math.cos(e) * (R + .05)); m.rotation.y = e; grup.add(m); }
  }
  // dev ağaç: sarmalın tam ortasında
  { const ilk = P.p.parcalar.slice(0, 3).reduce((a, b) => a + b[0], 0), L = P.p.parcalar[3][0]; let X = 0, Z = 0, n = 0; const tur = L * .88 * 360 / 400; for (let s = 0; s < tur; s += 1) { P.nokta(ilk + L * .06 + s, _p3); X += _p3.x; Z += _p3.z; n++; } X /= n; Z /= n; P.agacMerkez = [X, Z];
    const gv = lin('#6d4a73'), gv2 = lin('#8a6087'), prof = [[0, 8.5], [3, 6.4], [9, 5], [18, 4.3], [28, 4], [38, 4.6], [44, 6]]; for (let i = 0; i < prof.length - 1; i++) { const [y0, r0] = prof[i], [y1, r1] = prof[i + 1]; Y.ekle(new THREE.CylinderGeometry(r1, r0, y1 - y0, 12), X, (y0 + y1) / 2, Z, { dy: i * .2, renk: i % 2 ? gv : gv2, oyna: .1, rnd: r }); } P.engeller.push({ tur: 'silindir', x: X, z: Z, r: 5.4, y0: -2, y1: 44, B: 6 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; cubuk(Y, new THREE.Vector3(X + Math.cos(a) * 4, 3, Z + Math.sin(a) * 4), new THREE.Vector3(X + Math.cos(a) * 13, -1.5, Z + Math.sin(a) * 13), 1.1, gv); cubuk(Y, new THREE.Vector3(X + Math.cos(a) * 3, 40, Z + Math.sin(a) * 3), new THREE.Vector3(X + Math.cos(a) * 13, 48, Z + Math.sin(a) * 13), .8, gv); }
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, q = 17 * Math.sqrt(r()), b = 4.5 + 3 * r(); Y.ekle(KURE1, X + Math.cos(a) * q, 50 + 7 * r() - q * .1, Z + Math.sin(a) * q, { b, renk: yap[i % 4], oyna: .08, rnd: r }); }
    // gövdede yanan pencereler ve kovuk mantarları
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 5 + i * 1.3, R = y < 9 ? 5.7 - (y - 3) * .12 : 4.55; Yi.ekle(KURE1, X + Math.cos(a) * R, y, Z + Math.sin(a) * R, { bx: .5, by: .75, bz: .5, renk: lin(i % 3 ? '#ffd27a' : '#8affe0') }); if (i % 3 === 0) Y.ekle(YARIM, X + Math.cos(a + .9) * (R + .5), y + .4, Z + Math.sin(a + .9) * (R + .5), { bx: 1.3, by: .5, bz: 1.3, renk: mk[i % 4] }); } }
  grup.add(Y.mesh(), Yi.mesh(false));
  // kapılar: ışıklı sarmaşık halkaları
  P.kapilar.forEach((k, i) => { const g = kapiGrubu(k), renk = k.ilkSon ? '#fff3c4' : ['#ff6fb5', '#5ff0d8', '#ffc14d', '#b98cff'][i % 4], m = new THREE.MeshBasicMaterial(); g.add(new THREE.Mesh(cerceveGeo(k.kose, k.cr, 6), m)); boyaYap(k, m, renk); const S = new Yigin(), yp = lin('#3f9d6c'), yp2 = lin('#6cc98a'); for (let j = 0; j < 40; j++) { const a = j / 40 * 6.283, R = k.w * (1.06 + .05 * Math.sin(j * 2.3)); S.ekle(KONI6, Math.cos(a) * R, Math.sin(a) * R, .1 * Math.sin(j * 1.9), { bx: .1, by: .42, bz: .05, dz: a - 1.5708 + .7 * Math.sin(j * 5), renk: j % 2 ? yp : yp2 }); } for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283 + i, R = k.w * 1.1; S.ekle(KURE1, Math.cos(a) * R, Math.sin(a) * R, -.12, { bx: .2, by: .2, bz: .14, renk: j % 2 ? lin('#fff0f6') : yap[j % 4] }); } g.add(S.mesh()); grup.add(g); });
  // ateş böcekleri
  { const l = []; for (let i = 0; i < 420; i++) { const o = yolda(P, r() * P.uzunluk, (r() - .5) * 26); l.push(o.x, o.y + (r() - .4) * 9, o.z); } const p = noktaBulutu(l, '#fff2a8', .55, .85); grup.add(p); yuru.push((t) => { p.position.set(Math.sin(t * .5) * .8, Math.sin(t * .8) * .6, Math.cos(t * .4) * .8); p.material.opacity = .65 + .25 * Math.sin(t * 2.2); }); }
  // gök balinası: ağacın çevresinde ağır ağır yüzer
  { const B = new Yigin(), ust = lin('#4a5fc4'), krn = lin('#f3d9ee'), bn = lin('#ffffff'), prof = [[-7, .15], [-5.4, .9], [-3, 1.9], [0, 2.6], [2.8, 2.5], [5, 1.8], [6.4, .7], [6.9, .1]].map(([a, b]) => new THREE.Vector2(b, a)); B.ekle(new THREE.LatheGeometry(prof, 12), 0, 0, 0, { dx: Math.PI / 2, by: 1, renk: (x, y) => (y < -.55 ? krn : ust) }); for (const s of [-1, 1]) { B.ucgen([s * 2.1, -.7, 1.6], [s * 6.2, -1.7, -1.2], [s * 2, -.8, -1.3], ust); B.ekle(KURE1, s * 2.05, .1, 4.3, { b: .24, renk: lin('#1c1440') }); B.ekle(KURE0, s * 2.18, .2, 4.4, { b: .09, renk: bn }); }
    const g = new THREE.Group(), kuy = new Yigin(); for (const s of [-1, 1]) kuy.ucgen([0, 0, .6], [s * 3.4, .2, -2.8], [0, 0, -1], ust); const kq = kuy.mesh(true, { side: THREE.DoubleSide }), kg = new THREE.Group(); kg.add(kq); kg.position.z = -6.7; g.add(B.mesh(true, { side: THREE.DoubleSide }), kg); g.scale.setScalar(1.7); grup.add(g); const [X, Z] = P.agacMerkez;
    yuru.push((t) => { const a = t * .045, R = 62; g.position.set(X + Math.cos(a) * R, 30 + 3 * Math.sin(t * .3), Z + Math.sin(a) * R); g.rotation.set(0, -a, 0); g.rotation.z = .08 * Math.sin(t * .4); kg.rotation.x = .35 * Math.sin(t * 1.3); }); }
  d.yuru = yuru; d.isikRenk = '#fff0a0'; d.vurgu = '#ff6fb5'; return d;
}

/* ---------- Tünel: Kristal Tünel (maden → kristal mağara → kor ırmağı → gün ışığı) ---------- */
function tunel(P, grup, en) {
  const r = tohumlu(4242), K = P.koridor, yuru = [], d = { sis: ['#cfe4ee', 60, 420], isik: ['#eef6ff', '#5c6b48', .85, '#fff0d8', .95, [40, 100, 30]] }, S0 = K.s0, S1 = K.s1, U = S1 - S0, b1 = S0 + U * .36, b2 = S0 + U * .7;
  d.gok = [gokKubbe('#4b93d6', '#a8d2ee', '#e9f3f2', { gunes: new THREE.Vector3(.3, .7, -.6), gunesRenk: '#fff6da', gunesBoy: .0015, isi: .5 })];
  const yer = (s, aci, R, o = new THREE.Vector3()) => { const a = P.yon(s); P.nokta(s, o); const x = Math.sin(aci) * R; o.x += Math.cos(a) * x; o.z -= Math.sin(a) * x; o.y -= Math.cos(aci) * R; return o; };   // aci 0: taban, π: tavan, π/2: sağ duvar
  const gur = (s, a) => .5 + .25 * Math.sin(s * .9 + 3 * a) + .25 * Math.sin(s * 1.7 - 5 * a + 1.3);
  // ışık kaynakları: köşe renklerine pişirilir (çalışırken ek ışık hesabı yok)
  const lamba = []; for (let s = S0 + 5; s < b1; s += 9) lamba.push([yer(s, Math.PI * .86 * (lamba.length % 2 ? 1 : -1), 3.4), lin('#ffb45e'), 5.2]);
  const krs = []; const kR = ['#58e6ff', '#b36bff', '#ff63c8', '#6dffb8'].map(lin); for (let s = b1 - 4; s < b2 + 3; s += 1.25) { const a = (r() * 1.7 + .35) * (r() < .5 ? -1 : 1) + (r() < .3 ? Math.PI : 0), c = kR[Math.floor(s / 17) % 4 === 0 ? Math.floor(r() * 4) : Math.floor(s / 17) % 4]; krs.push([s, a, c, .8 + .9 * r()]); if (krs.length % 2) lamba.push([yer(s, a, 3.4), c, 5.2]); }
  const kor = lin('#ff6a1c');
  { const Y = new Yigin(), N = 14, tm = [lin('#8a6a4e'), lin('#5a4a72'), lin('#5a3b38')], sut = []; const Q = new THREE.Vector3();
    for (let s = S0; s <= S1 + .1; s += 2) { const h = []; for (let i = 0; i <= N; i++) { const a = -Math.PI + i / N * Math.PI * 2, uc = s < S0 + 1 || s > S1 - 1 ? 0 : 1, q = i === N ? 0 : i; yer(s, a, K.r + uc * (.75 * gur(s, -Math.PI + q / N * Math.PI * 2)), Q); const g1 = sinirla((s - b1 + 8) / 16, 0, 1), g2 = sinirla((s - b2 + 8) / 16, 0, 1), c = kar(kar(tm[0], tm[1], g1), tm[2], g2), I = new THREE.Color(.16, .15, .19), t = .75 + .5 * gur(s * 1.9, a * 2);
        for (const [p, l, R] of lamba) { const u = p.distanceTo(Q); if (u < R * 2.2) { const f = 2.4 / (1 + (u / R * 1.9) ** 2) * (1 - u / (R * 2.2)); I.r += l.r * f; I.g += l.g * f; I.b += l.b * f; } }
        if (g2 > 0) { const f = g2 * (Math.max(0, Math.cos(a)) * 1.5 + .35); I.r += kor.r * f; I.g += kor.g * f; I.b += kor.b * f * .6; } for (const u of [s - S0, S1 - s]) if (u < 14) { const f = 1.4 * (1 - u / 14); I.r += f; I.g += f; I.b += f * .95; }
        h.push([[Q.x, Q.y, Q.z], new THREE.Color(Math.min(1, c.r * I.r * t), Math.min(1, c.g * I.g * t), Math.min(1, c.b * I.b * t))]); } sut.push(h); }
    for (let j = 0; j < sut.length - 1; j++) for (let i = 0; i < N; i++) { const a = sut[j][i], b = sut[j][i + 1], c = sut[j + 1][i + 1], e = sut[j + 1][i], o = kar(kar(a[1], b[1], .5), kar(c[1], e[1], .5), .5), k = (q) => kar(q, o, .55); Y.dortgen(a[0], b[0], c[0], e[0], k(a[1]), k(b[1]), k(c[1]), k(e[1])); }
    const m = Y.mesh(false, { side: THREE.DoubleSide }); grup.add(m); }
  // kor bölümünün duvarlarında parlayan çatlaklar ve tavandan sarkan taşlar
  { const Yi = new Yigin(), Y = new Yigin(), a0 = lin('#ffb02e'), a1 = lin('#ff5a10'), ts = lin('#4a2a2a'), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < 34; i++) { let s = b2 + 3 + r() * (S1 - b2 - 18), a = (r() < .5 ? -1 : 1) * (.75 + 1.5 * r()), da = (r() - .5) * .1; yer(s, a, K.r + .1, v); for (let j = 0; j < 7; j++) { s += .35 + .5 * r(); a += da + (r() - .5) * .13; yer(s, a, K.r + .1, w); cubuk(Yi, v, w, (.055 - Math.abs(j - 3) * .013), j % 2 ? a0 : a1, SIL6); v.copy(w); } }
    for (let s = b2 + 4; s < S1 - 10; s += 2.3) { const a = Math.PI + (r() - .5) * 1.5, L = .5 + .9 * r(); yer(s, a, K.r + .6, v); yer(s, a, K.r + .3 - L, w); _d3.subVectors(w, v); const l = _d3.length(); _qq.setFromUnitVectors(_y1, _d3.divideScalar(l)); Y.ekle(KONI6, 0, 0, 0, { m: _m4.compose(v.clone().add(w).multiplyScalar(.5), _qq.clone(), new THREE.Vector3(.35, l, .35)), renk: kar(ts, a1, .25 * r()) }); }
    grup.add(Yi.mesh(false), Y.mesh(false)); }
  // maden bölümü: ahşap destekler, fenerler, raylar, vagon
  { const Y = new Yigin(), Yi = new Yigin(), ah = lin('#9a6a3c'), ah2 = lin('#6f4726'), dm = lin('#8f98a6');
    for (let s = S0 + 1.5; s < b1; s += 6) { const kp = P.kapilar.some((k) => Math.abs(k.s - s) < 1.4); if (kp) continue; const A = yer(s, -.95, 3.95), B = yer(s, .95, 3.95), C = yer(s, 2.35, 3.95), D = yer(s, -2.35, 3.95); cubuk(Y, A, D, .17, ah); cubuk(Y, B, C, .17, ah); cubuk(Y, D, C, .2, ah2); }
    for (const [p] of lamba.slice(0, Math.floor((b1 - S0 - 5) / 9) + 1)) { Yi.ekle(SEKIZ, p.x, p.y, p.z, { bx: .16, by: .26, bz: .16, renk: lin('#ffe2a0') }); const g = parlama('#ffae4a', 2.6, .8); g.position.copy(p); grup.add(g); }
    const tb = -2.7; let o = null; for (let s = S0 - 6; s < b1 + 4; s += 1.1) { const q = [-.55, .55].map((y) => { const v = yolda(P, s, y); v.y += tb - .75; if (s < S0) v.y = Math.max(v.y, .12); return v; }); if (o) for (let i = 0; i < 2; i++) cubuk(Y, o[i], q[i], .05, dm); cubuk(Y, yolda(P, s, -.95).setY(q[0].y - .07), yolda(P, s, .95).setY(q[1].y - .07), .09, ah2); o = q; }
    const vg = yolda(P, S0 - 4, 0), vy = Math.max(.12, vg.y + tb - .75); Y.ekle(KUTU, vg.x, vy + .75, vg.z, { bx: 1.3, by: .8, bz: 1.7, dy: vg.yon, renk: lin('#7b5a3a') }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = yolda(P, S0 - 4 + b * .55, a * .55); Y.ekle(SIL12, q.x, vy + .22, q.z, { bx: .24, by: .1, bz: .24, dz: Math.PI / 2, dy: vg.yon, renk: dm }); } for (let i = 0; i < 7; i++) Yi.ekle(SEKIZ, vg.x + (r() - .5) * .9, vy + 1.25, vg.z + (r() - .5) * 1.1, { b: .22 + .12 * r(), dx: r(), dz: r(), renk: kR[i % 4] });
    // kristaller: duvardan içeri doğru
    const q = new THREE.Vector3(), w = new THREE.Vector3(), par = []; for (const [s, a, c, b] of krs) { for (let i = 0; i < 4; i++) { const sa = s + (r() - .5) * 1.1, aa = a + (r() - .5) * .34, L = b * (.5 + .55 * r()); yer(sa, aa, K.r + .55, q); yer(sa + (r() - .5) * .4, aa, K.r + .5 - L, w); _d3.subVectors(w, q); const l = _d3.length(); _qq.setFromUnitVectors(_y1, _d3.divideScalar(l)); Yi.ekle(SEKIZ, 0, 0, 0, { m: _m4.compose(w.clone(), _qq.clone(), new THREE.Vector3(.13 + .08 * r(), L * .75, .13 + .08 * r())), renk: kar(c, lin('#ffffff'), .15 + .3 * r()) }); } yer(s, a, K.r - .5, q); par.push(q.x, q.y, q.z, c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(), pp = [], pc = []; for (let i = 0; i < par.length; i += 6) { pp.push(par[i], par[i + 1], par[i + 2]); pc.push(par[i + 3], par[i + 4], par[i + 5]); } g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); const pm = new THREE.Points(g, new THREE.PointsMaterial({ map: lekeDoku(), size: 3.4, vertexColors: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); grup.add(pm); yuru.push((t) => { pm.material.opacity = .48 + .12 * Math.sin(t * 1.7); });
    grup.add(Y.mesh(), Yi.mesh(false)); }
  // kor ırmağı ve kıvılcımlar
  { const t = tuvalDoku(128, 256, (x) => { x.fillStyle = '#ff5a14'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffd24a', '#ff8a1c', '#c5300a', '#7a1a08'][Math.floor(r() * 4)]; x.globalAlpha = .55; x.beginPath(); x.ellipse(r() * 128, r() * 256, 6 + 18 * r(), 4 + 12 * r(), r() * 3, 0, 7); x.fill(); } }, true); const p = [], uv = [], ix = []; let n = 0; for (let s = b2 - 6; s <= S1 - 3; s += 2) { const g = 1.9 * sinirla((s - b2 + 7) / 8, 0, 1) * sinirla((S1 - 2 - s) / 8, .1, 1), a = yolda(P, s, -g), b = yolda(P, s, g); a.y -= K.r - .28; b.y -= K.r - .28; p.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(0, s / 7, 1, s / 7); if (n) ix.push(n - 2, n - 1, n + 1, n - 2, n + 1, n); n += 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); grup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }))); const kv = []; for (let i = 0; i < 90; i++) { const o = yolda(P, b2 + r() * (S1 - b2 - 6), (r() - .5) * 4); kv.push(o.x, o.y - 3 + 6 * r(), o.z); } const K1 = noktaBulutu(kv, '#ffb04a', .3, .95), taban = kv.slice(); grup.add(K1);
    yuru.push((q) => { t.offset.y = (q * .06) % 1; const a = K1.geometry.attributes.position; for (let i = 0; i < 90; i++) a.setY(i, taban[i * 3 + 1] + ((q * (.5 + (i % 5) * .15) + i) % 3)); a.needsUpdate = true; }); }
  // dağ yüzleri: girişte ve çıkışta, ağzı delik kaya duvarı; dışarıda çayır
  const agiz = (s, yn) => { const Y = new Yigin(), o = P.nokta(s, new THREE.Vector3()), a = P.yon(s), sx = Math.cos(a), sz = -Math.sin(a), ix = -Math.sin(a) * yn, iz = -Math.cos(a) * yn, N = 28, hl = [], k1 = lin('#8f8574'), k2 = lin('#a99d86'), yes = lin('#6f9a55');
    const nk = (x, y, z) => [o.x + sx * x + ix * z, y, o.z + sz * x + iz * z]; for (let j = 0; j < 5; j++) { const h = []; for (let i = 0; i <= N; i++) { const q = i / N * 6.28319, R = [K.r * .955, 6.4, 10.5, 20, 46][j], e = i === N ? 0 : i; let x = Math.sin(q) * R * (j > 2 ? 1.5 : 1), y = o.y - Math.cos(q) * R; if (y < 0) y = -.3; const z = j ? (j * 1.3 + 2.2 * Math.abs(Math.sin(e * 2.7 + j * 1.9)) + (j > 2 ? (j - 2) * 9 : 0)) : 0; h.push(nk(x, y, z)); } hl.push(h); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const c = j === 3 ? yes : (i + j) % 3 ? k1 : k2; Y.dortgen(hl[j][i], hl[j][i + 1], hl[j + 1][i + 1], hl[j + 1][i], kar(c, k2, .3 * r())); } grup.add(Y.mesh(true, { side: THREE.DoubleSide })); const T = new Yigin(), ah = lin('#8a5c34'); if (yn > 0) { const q = (x, y) => new THREE.Vector3(...nk(x, y, -.25)); cubuk(T, q(-4.5, 0), q(-3.7, o.y + 3.1), .3, ah); cubuk(T, q(4.5, 0), q(3.7, o.y + 3.1), .3, ah); cubuk(T, q(-4.4, o.y + 3.4), q(4.4, o.y + 3.4), .34, ah); grup.add(T.mesh()); } };
  agiz(S0, 1); agiz(S1, -1);
  { const t = tuvalDoku(128, 128, (x) => { x.fillStyle = '#7fb35c'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${70 + r() * 80},${130 + r() * 70},${50 + r() * 40},.4)`; x.fillRect(r() * 128, r() * 128, 3, 3); } }, true); t.repeat.set(160, 160); t.anisotropy = en; const z = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ map: t })); z.rotation.x = -Math.PI / 2; grup.add(z);
    const Y = new Yigin(), gv = lin('#7a5535'), yp = lin('#4c8f4a'), yp2 = lin('#6fb05a'), kr = lin('#f3f7fb'), dag = lin('#8fa6b8'); for (const [s, a] of [[2, -1], [P.uzunluk - 4, 1]]) for (let i = 0; i < 34; i++) { const o = yolda(P, s + a * (r() * 46 - 12), (r() < .5 ? -1 : 1) * (8 + 40 * r()), 0), ic = a > 0 ? P.uzunluk - 10 : 14; const h = 3 + 4 * r(), u = yolYakin(P, o, s, false); if ((a < 0 && u.s > S0 - 8) || (a > 0 && u.s < S1 + 8) || !bosMu(P, o.x, null, o.z, 6)) continue; Y.ekle(SIL6, o.x, h * .15, o.z, { bx: .2, by: h * .3, bz: .2, renk: gv }); for (let j = 0; j < 3; j++) Y.ekle(KONI6, o.x, h * (.42 + j * .22), o.z, { bx: h * (.3 - j * .07), by: h * .36, bz: h * (.3 - j * .07), dy: j, renk: j % 2 ? yp : yp2 }); P.engeller.push({ tur: 'silindir', x: o.x, z: o.z, r: h * .16, y0: 0, y1: h * .95, B: h * .2 }); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, R = 420 + 60 * r(), h = 70 + 90 * r(), x = Math.cos(a) * R, z2 = Math.sin(a) * R - 150; Y.ekle(new THREE.ConeGeometry(80 + 40 * r(), h, 6), x, h / 2 - 4, z2, { dy: r() * 3, renk: (q, y) => (y > h * .62 ? kr : dag), oyna: .06, rnd: r }); } grup.add(Y.mesh()); }
  // kapılar: ışık çubuklu sekizgen ve altıgenler
  P.kapilar.forEach((k, i) => { const g = kapiGrubu(k), renk = k.ilkSon ? '#ffffff' : k.s < b1 ? '#ffb13d' : k.s < b2 ? ['#54e8ff', '#ff72d2'][i % 2] : '#b9ff5a', m = new THREE.MeshBasicMaterial(); g.add(new THREE.Mesh(cerceveGeo(k.kose, k.cr, 6), m)); boyaYap(k, m, renk); const D = new Yigin(), gri = lin('#39404d'), ic = k.s > S0 && k.s < S1; k.kose.forEach((q) => { const b = 1.12, a = Math.atan2(q[1], q[0]); D.ekle(KUTU, q[0] * b, q[1] * b, 0, { b: .34, dz: a, renk: gri }); if (ic) cubuk(D, new THREE.Vector3(q[0] * b, q[1] * b, 0), new THREE.Vector3(Math.cos(a) * (K.r + .3), Math.sin(a) * (K.r + .3), 0), .05, gri); }); g.add(D.mesh()); if (!ic) ayaklar(k, g, '#5a6270', .07); grup.add(g); });
  // karanlığa uyum: içeride sis koyulaşır, dış ışık kısılır
  const dis = new THREE.Color('#cfe4ee'), icR = new THREE.Color('#0d0a14'); d.karanlik = (s) => sinirla(Math.min((s - S0 + 2) / 16, (S1 - 6 - s) / 14), 0, 1);
  d.sisAyar = (sis, s) => { const k = d.karanlik(s); sis.color.copy(dis).lerp(icR, k); sis.near = 60 - 48 * k; sis.far = 420 - 330 * k; };
  d.yuru = yuru; d.isikRenk = '#c9fbff'; d.vurgu = '#54e8ff'; return d;
}

/* ---------- Bilimkurgu: Neon Yörünge ---------- */
function bilimkurgu(P, grup, en) {
  const r = tohumlu(2099), yuru = [], d = { sis: ['#120c33', 50, 340], isik: ['#8fa6ff', '#2a1450', .75, '#ffd9f2', .7, [-50, 80, -60]] };
  d.gok = [gokKubbe('#03040f', '#0f0f3a', '#3a1a6e', { us: .5, gunes: new THREE.Vector3(-.4, .1, -1), gunesRenk: '#ff5fae', isi: .55 }), yildizlar(1100, ['#ffffff', '#b9d4ff', '#ffd0ee', '#fff0c4'], 1.9, 12, -.05)];
  // bulutsu, halkalı gezegen, uzak ay
  { const bl = tuvalDoku(512, 512, (x) => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const a = 256 + (r() - .5) * 330, b = 256 + (r() - .5) * 170 + (a - 256) * .3, q = 30 + 70 * r(), g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, ['rgba(255,70,170,.13)', 'rgba(70,110,255,.14)', 'rgba(60,230,230,.09)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); } });
    const koy = (t, b, v, op = 1, ek) => { const m = levha(t, b, b, new THREE.Vector3(...v).normalize().multiplyScalar(720), Object.assign({ fog: false, opacity: op }, ek)); m.lookAt(0, 0, 0); m.renderOrder = -8; d.gok.push(m); return m; }; koy(bl, 900, [.5, .42, -1], 1, { blending: THREE.AdditiveBlending }); koy(bl, 700, [-1, .5, .5], .8, { blending: THREE.AdditiveBlending });
    const gz = tuvalDoku(512, 512, (x) => { const halka = (ust) => { x.save(); x.beginPath(); if (ust) x.rect(0, 0, 512, 262); else x.rect(0, 262, 512, 250); x.translate(256, 256); x.rotate(-.32); x.restore(); x.save(); x.translate(256, 256); x.rotate(-.32); x.beginPath(); x.rect(-256, ust ? -200 : 0, 512, 200); x.clip(); for (const [q, w, c] of [[236, 10, 'rgba(255,214,160,.85)'], [216, 16, 'rgba(255,160,190,.75)'], [192, 12, 'rgba(180,150,255,.7)']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.ellipse(0, 0, q, q * .2, 0, 0, 7); x.stroke(); } x.restore(); }; halka(true); const g = x.createRadialGradient(200, 190, 20, 256, 256, 150); g.addColorStop(0, '#ffd9a0'); g.addColorStop(.45, '#ff7f9e'); g.addColorStop(1, '#4a1d72'); x.save(); x.beginPath(); x.arc(256, 256, 132, 0, 7); x.clip(); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.translate(256, 256); x.rotate(-.32); for (let i = -6; i < 7; i++) { x.fillStyle = i % 2 ? 'rgba(255,240,210,.16)' : 'rgba(80,20,110,.14)'; x.fillRect(-200, i * 21 + 5 * Math.sin(i * 3), 400, 10 + 6 * (i % 3 === 0)); } x.restore(); halka(false); });
    koy(gz, 430, [-.42, .3, -1]); koy(tuvalDoku(128, 128, (x) => { const g = x.createRadialGradient(46, 44, 6, 64, 64, 58); g.addColorStop(0, '#d9f7ff'); g.addColorStop(1, '#2b4f86'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); }), 60, [.55, .55, -.7]); }
  // zemin: ışıklı ızgara
  { const t = tuvalDoku(256, 256, (x) => { x.fillStyle = '#0a0824'; x.fillRect(0, 0, 256, 256); for (const [w, a] of [[22, .08], [12, .16], [5, .95]]) { x.fillStyle = `rgba(90,220,255,${a})`; x.fillRect(128 - w / 2, 0, w, 256); x.fillStyle = `rgba(255,80,200,${a})`; x.fillRect(0, 128 - w / 2, 256, w); } }, true); t.repeat.set(150, 150); t.anisotropy = en; const z = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshBasicMaterial({ map: t })); z.rotation.x = -Math.PI / 2; const o = P.nokta(P.uzunluk / 2, _p3); z.position.set(o.x, 0, o.z); grup.add(z); }
  // kuleler: ışıklı pencereler, parlak kenarlar
  { const pen = tuvalDoku(128, 256, (x) => { x.fillStyle = '#151338'; x.fillRect(0, 0, 128, 256); for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) if (r() < .5) { x.fillStyle = ['#ffd98a', '#7fe9ff', '#ff9be0', '#a9b4ff'][Math.floor(r() * 4)]; x.globalAlpha = .35 + .65 * r(); x.fillRect(i * 16 + 4, j * 8 + 2, 9, 4); } x.globalAlpha = 1; }, true);
    const uv = [], pz = [], ix = [], Yi = new Yigin(), nr = ['#3df0ff', '#ff4fc3', '#ffc23d', '#8dff6a', '#9b7bff'].map(lin); let n = 0;
    const yuz = (a, b, h0, h1) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]); pz.push(a[0], h0, a[1], b[0], h0, b[1], b[0], h1, b[1], a[0], h1, a[1]); const u0 = r() * 8 | 0, u = Math.max(1, Math.round(w / 1.6)) / 8, v = (h1 - h0) / 32; uv.push(u0 / 8, 0, u0 / 8 + u, 0, u0 / 8 + u, v, u0 / 8, v); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    let sayi = 0; for (let i = 0; i < 900 && sayi < 130; i++) { const o = yolda(P, r() * (P.uzunluk + 30) - 5, (r() < .5 ? -1 : 1) * (9 + 70 * r())), alti = r() < .3, w = 2.2 + 3 * r(), q = alti ? w : w * 1.42; if (!bosMu(P, o.x, null, o.z, q + 5.2)) continue; if ((P._kule = P._kule || []).some((k) => Math.hypot(k[0] - o.x, k[1] - o.z) < k[2] + q + 1.5)) continue; const h = 9 + 30 * r() * (r() < .25 ? 1.5 : 1), c = nr[Math.floor(r() * 5)], don = r() * 1.57, N = alti ? 6 : 4, ks = []; P._kule.push([o.x, o.z, q]); sayi++;
      for (let j = 0; j < N; j++) { const a = don + j / N * 6.28319 + (N === 4 ? .7854 : 0); ks.push([o.x + Math.cos(a) * q, o.z - Math.sin(a) * q]); } for (let j = 0; j < N; j++) yuz(ks[j], ks[(j + 1) % N], 0, h);
      for (const y of [h, h * .62]) for (let j = 0; j < N; j++) { const a = ks[j], b = ks[(j + 1) % N]; cubuk(Yi, new THREE.Vector3(a[0], y, a[1]), new THREE.Vector3(b[0], y, b[1]), .09, c, SIL6); } for (let j = 0; j < N; j++) cubuk(Yi, new THREE.Vector3(ks[j][0], 0, ks[j][1]), new THREE.Vector3(ks[j][0], h, ks[j][1]), .06, c, SIL6); const kp = lin('#1a1740'); for (let j = 1; j < N - 1; j++) Yi.ucgen([ks[0][0], h, ks[0][1]], [ks[j][0], h, ks[j][1]], [ks[j + 1][0], h, ks[j + 1][1]], kp); if (r() < .4) { cubuk(Yi, new THREE.Vector3(o.x, h, o.z), new THREE.Vector3(o.x, h + 5, o.z), .07, c); Yi.ekle(KURE0, o.x, h + 5, o.z, { b: .28, renk: lin('#ff4a4a') }); }
      P.engeller.push(alti ? { tur: 'silindir', x: o.x, z: o.z, r: q * .93, y0: 0, y1: h, B: q, ne: 'kule' } : { tur: 'kutu', x: o.x, y: h / 2, z: o.z, hx: w, hy: h / 2, hz: w, don, B: q, ne: 'kule' }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pz, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); grup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pen, side: THREE.DoubleSide })), Yi.mesh(false, { side: THREE.DoubleSide })); }
  // kapılar: altıgen neon, çevresinde dönen yaylar
  P.kapilar.forEach((k, i) => { const g = kapiGrubu(k), renk = k.ilkSon ? '#ffffff' : ['#3df0ff', '#ff4fc3', '#ffc23d'][i % 3], m = new THREE.MeshBasicMaterial(); g.add(new THREE.Mesh(cerceveGeo(k.kose, k.cr * .8, 6), m)); boyaYap(k, m, renk); const D = new Yigin(), gr = lin('#4b4a86'); k.kose.forEach((q) => D.ekle(KUTU, q[0] * 1.08, q[1] * 1.08, 0, { bx: .4, by: .22, bz: .4, dz: Math.atan2(q[1], q[0]), renk: gr })); g.add(D.mesh()); const Y = new Yigin(), c = lin(renk), a = new THREE.Vector3(), b = new THREE.Vector3(), R = k.w * 1.62; for (let y = 0; y < 3; y++) for (let j = 0; j < 9; j++) { const q = y * 2.0944 + j * .15, w = q + .15; cubuk(Y, a.set(Math.cos(q) * R, Math.sin(q) * R, 0), b.set(Math.cos(w) * R, Math.sin(w) * R, 0), .035, c); } const yay = Y.mesh(false, { transparent: true, opacity: .85 }); g.add(yay); grup.add(g); yuru.push((t) => { yay.rotation.z = t * (i % 2 ? .8 : -.8); });
    if (!k.ilkSon) { const o = k.merkez.clone(); o.y += k.h + 1.05; o.yon = P.yon(k.s); grup.add(levha(yaziDoku(String(i).padStart(2, '0'), renk, { w: 128, h: 64, boy: 46, kal: 0, font: '700 $px ui-monospace,Consolas,monospace' }), 1.5, .75, o)); } });
  // ışık yolu: kapıların altında, yolun altından akan kesik çizgi
  { const p = [], uv = [], ix = []; let n = 0; for (let s = 0; s <= P.uzunluk; s += 2) { for (const y of [-1.5, -1.2, 1.2, 1.5]) { const o = yolda(P, s, y); p.push(o.x, o.y - P.p.ri - .9, o.z); uv.push(0, s / 6); } if (n) for (const k of [0, 2]) ix.push(n - 4 + k, n - 3 + k, n + 1 + k, n - 4 + k, n + 1 + k, n + k); n += 4; } const t = tuvalDoku(4, 64, (x) => { x.clearRect(0, 0, 4, 64); const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(120,240,255,0)'); g.addColorStop(1, 'rgba(170,250,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 40); }, true); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); grup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); yuru.push((q) => { t.offset.y = (q * -.9) % 1; }); }
  // uzay istasyonu: dönen büyük tekerlek
  { const Y = new Yigin(), Yi = new Yigin(), gr = lin('#c9cfe8'), gr2 = lin('#7c84b0'); Y.ekle(new THREE.TorusGeometry(26, 2.2, 8, 40), 0, 0, 0, { renk: gr, oyna: .06, rnd: r }); Y.ekle(new THREE.CylinderGeometry(4, 4, 8, 12), 0, 0, 0, { dx: Math.PI / 2, renk: gr2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28319; cubuk(Y, new THREE.Vector3(Math.cos(a) * 4, Math.sin(a) * 4, 0), new THREE.Vector3(Math.cos(a) * 24, Math.sin(a) * 24, 0), .8, gr2); } for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28319; Yi.ekle(KUTU, Math.cos(a) * 26, Math.sin(a) * 26, 2.15, { bx: 1.2, by: .7, bz: .2, dz: a, renk: i % 3 ? lin('#ffe29a') : lin('#6ff0ff') }); } const g = new THREE.Group(); g.add(Y.mesh(), Yi.mesh(false)); const o = yolda(P, P.uzunluk * .3, 46, 62); g.position.copy(o); g.rotation.set(-.5, .6, 0); const ic = new THREE.Group(); ic.add(...g.children.slice()); g.add(ic); grup.add(g); yuru.push((t) => { ic.rotation.z = t * .08; }); }
  // uçan mekik trafiği: üç ayrı yükseklikte şeritler
  { const N = 42, gv = new THREE.InstancedMesh(KUTU, new THREE.MeshBasicMaterial(), N), iz = new THREE.InstancedMesh(KUTU, new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }), N), o = new THREE.Object3D(), L = [], mr = P.nokta(P.uzunluk * .5, new THREE.Vector3()).clone(); for (let i = 0; i < N; i++) { const k = i % 3, yn = i % 2 ? 1 : -1; L.push({ k, yn, f: r() * 360, v: 14 + 8 * r(), y: 30 + k * 7, u: (r() - .5) * 90 + (k - 1) * 30 }); const c = lin(yn > 0 ? '#fff0c0' : '#ff5a6e'); gv.setColorAt(i, c); iz.setColorAt(i, c); } gv.frustumCulled = iz.frustumCulled = false; grup.add(gv, iz);
    yuru.push((t) => { L.forEach((a, i) => { const q = ((a.f + t * a.v) % 360 - 180) * a.yn, yat = a.k === 1; o.position.set(mr.x + (yat ? q : a.u), a.y, mr.z + (yat ? a.u : q)); o.rotation.set(0, yat ? Math.PI / 2 : 0, 0); o.scale.set(.9, .45, 2.4); o.updateMatrix(); gv.setMatrixAt(i, o.matrix); o.position[yat ? 'x' : 'z'] -= a.yn * 5; o.scale.set(.25, .12, 8); o.updateMatrix(); iz.setMatrixAt(i, o.matrix); }); gv.instanceMatrix.needsUpdate = iz.instanceMatrix.needsUpdate = true; }); }
  d.yuru = yuru; d.isikRenk = '#8ff6ff'; d.vurgu = '#3df0ff'; return d;
}

/* =====================================================================
   Dünyayı kur: ortak parçalar (yol ışıkları, sıradaki kapının işareti) burada eklenir
   ===================================================================== */
const DUNYA = { tarla: klasik, orman: klasik, matematik, macera, fantastik, tunel, bilimkurgu };
function dunyaKur(P, sahne, isiklar, en) {
  const grup = new THREE.Group(), gokG = new THREE.Group(); _leke = null; const d = DUNYA[P.tema](P, grup, en || 4);
  (d.gok || []).forEach((m, i) => { m.renderOrder = m.renderOrder || -9; m.frustumCulled = false; gokG.add(m); }); grup.add(gokG);
  for (const c of P.engeller) c.B = c.B || Math.max(c.r || 0, Math.hypot(c.hx || 0, c.hz || 0));
  const [ust, alt, hg, gr, gg, gp] = d.isik; isiklar.gok.color.set(ust); isiklar.gok.groundColor.set(alt); isiklar.gok.intensity = hg; isiklar.gunes.color.set(gr); isiklar.gunes.intensity = gg; isiklar.gunes.position.set(...gp);
  sahne.fog = new THREE.Fog(d.sis[0], d.sis[1], d.sis[2]);
  // yol ışıkları: toplanınca söner
  const n = P.isiklar.length, im = new THREE.InstancedMesh(SEKIZ, new THREE.MeshBasicMaterial({ color: lin(d.isikRenk || '#ffe27a') }), n), o = new THREE.Object3D(); im.frustumCulled = false; grup.add(im);
  const koy = (i, b, don) => { const q = P.isiklar[i]; o.position.copy(q.p); o.scale.set(b * .16, b * .26, b * .16); o.rotation.y = don; o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
  // sıradaki kapı: çevresinde ışıklı halka, üstünde aşağı bakan ok
  const vr = lin(d.vurgu || '#ffb04a'), halka = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 40), new THREE.MeshBasicMaterial({ color: vr, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, blending: P.tema === 'matematik' || P.p.yol === 'formul' ? THREE.NormalBlending : THREE.AdditiveBlending })), okG = new THREE.Mesh(new THREE.ConeGeometry(.42, .95, 4), new THREE.MeshBasicMaterial({ color: vr })); okG.rotation.x = Math.PI; const okK = new THREE.Group(); okK.add(okG); grup.add(halka, okK);
  const odul = odulCiz(P, grup);
  sahne.add(grup); let yardim = true;
  return {
    P, d, grup, odul, yardimGoster(v) { yardim = v; im.visible = v; halka.visible = okK.visible = v; },
    sifirla() { for (let i = 0; i < n; i++) { P.isiklar[i].alindi = false; koy(i, 1, 0); } im.instanceMatrix.needsUpdate = true; P.kapilar.forEach((k) => k.boya && k.boya(0, 0)); odul.kur(null); },
    isikSondur(i) { P.isiklar[i].alindi = true; koy(i, .0001, 0); im.instanceMatrix.needsUpdate = true; },
    guncelle(t, dt, kam, u) {
      gokG.position.copy(kam.position); for (const f of d.yuru || []) f(t, dt);
      if (d.sisAyar) d.sisAyar(sahne.fog, u ? u.s : this.menuS || 0);
      const sira = u ? u.sira : -1, nb = .5 + .5 * Math.sin(t * 6), k = P.kapilar[sira]; P.kapilar.forEach((q, i) => { const du = i < sira ? 2 : i === sira && yardim ? 1 : 0; if (du === 1 || q._du !== du) { q.boya(du, nb); q._du = du; } });
      if (k && yardim) { halka.visible = okK.visible = true; const R = (k.tip === 'dik' ? 1.75 : Math.max(...k.kose.map((v) => Math.hypot(v[0], v[1])))) * (k.kalin ? 1.62 : 1.22) + .12 * nb; halka.position.copy(k.merkez).addScaledVector(k.n, -.5); halka.rotation.y = Math.atan2(k.n.x, k.n.z); halka.scale.setScalar(R); halka.material.opacity = .45 + .4 * nb; const y = k.tip === 'dik' ? 1.1 : Math.max(...k.kose.map((v) => v[1])); okK.position.copy(k.merkez); okK.position.y += y + (k.derece !== undefined ? 2.2 : k.kalin ? 2 : 1.7) + .22 * Math.sin(t * 4); okK.rotation.y = t * 1.6; } else { halka.visible = okK.visible = false; }
      im.visible = yardim && !!u;                                              // menüdeki uçuşta ışıklar kamerayı kapatmasın
      if (im.visible) { for (let i = 0; i < n; i++) if (!P.isiklar[i].alindi && Math.abs(P.isiklar[i].s - (u ? u.s : 0)) < 70) koy(i, 1 + .12 * Math.sin(t * 5 + i), t * 2 + i); im.instanceMatrix.needsUpdate = true; }
      odul.guncelle(t, dt, kam, u);
    },
    yokEt() { sahne.remove(grup); const g = new Set([KUTU, SIL6, SIL12, KONI6, KONI10, KURE1, KURE2, KURE0, SEKIZ, YARIM]); grup.traverse((m) => { if (m.geometry && !g.has(m.geometry)) m.geometry.dispose(); const l = m.material ? [].concat(m.material) : []; for (const q of l) { if (q.map) q.map.dispose(); q.dispose(); } if (m.isInstancedMesh && m.dispose) m.dispose(); }); _leke = null; },
  };
}
