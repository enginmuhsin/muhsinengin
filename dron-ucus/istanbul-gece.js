/* Maket İstanbul: GECE IŞIKLARI
   Kullanıcı isteği (7 Ara 2026): "gece ışıklı olması gereken her şey ışıklı olsun". İstanbul'un gece
   görünümünde göze çarpanlar: binaların yanan pencereleri, sokak ve sahil yolu lambaları (eski sodyum
   turuncusu ile yeni LED beyazı karışık), minare şerefelerindeki beyaz ışıklar, aydınlatılmış camiler ve
   saraylar, renkli LED gösterisi yapan Boğaz köprüleri.

   Yöntem: binlerce küçük ışık tek bir "nokta bulutu" ile çizilir (THREE.Points). Bir gece fotoğrafındaki
   şehir ışıkları gibi: tek tek lamba modellemek yerine, ışığın kendisini parlak bir nokta olarak koyarız.
   Nokta uzaktayken küçülür ama hiç kaybolmaz; yakındayken birkaç pikselle sınırlıdır (göz kamaştırmaz).
   Noktalar yalnız gece görünür (GECE.nesne).

   Kullanım: yapıyı kuran betikler G.ekle(tur, x, y, z, renk) ile ışık bırakır; G.kur en sonda çağrılır. */
(function () {
  const G = {};
  const TUR = {
    pencere: { boy: 0.16, min: 1.0, max: 3.2, parlak: 1.0 },
    lamba: { boy: 0.34, min: 1.4, max: 6.0, parlak: 1.15 },
    serefe: { boy: 0.32, min: 1.6, max: 7.0, parlak: 1.4 },
  };
  const VERI = {}; for (const t in TUR) VERI[t] = { p: [], c: [] };
  const _c = new THREE.Color();
  G.ekle = function (tur, x, y, z, renk) {
    const v = VERI[tur]; if (!v || !v.p) return;
    if (tur === 'pencere' && v.p.length >= (G.SINIR || 260000) * 3) return;   // tavan: çok fazla nokta açılışı ve her kareyi yavaşlatır
    v.p.push(x, y, z);
    if (typeof renk === 'string') _c.set(renk); else _c.copy(renk);
    v.c.push(_c.r, _c.g, _c.b);
  };
  G.sayi = function (tur) { return VERI[tur] ? VERI[tur].p.length / 3 : 0; };

  // ışık noktası malzemesi: uzaklığa göre boyut (en az / en çok piksel), yumuşak kenarlı, toplamalı karışım
  G.malzeme = function (o) {
    const m = new THREE.ShaderMaterial({
      uniforms: { boy: { value: o.boy }, minP: { value: o.min }, maxP: { value: o.max }, olc: { value: 400 }, parlak: { value: o.parlak || 1 }, uzak: { value: new THREE.Vector2(o.uzakBas || 700, o.uzakSon || 2000) } },
      vertexShader: `
        attribute vec3 color; varying vec3 vC;
        uniform float boy, minP, maxP, olc; uniform vec2 uzak;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(boy * olc / max(0.05, -mv.z), minP, maxP);
          // uzaklaştıkça sönükleşir: ufukta binlerce nokta üst üste binip beyaz bir şerit olmasın (pus gibi)
          vC = color * mix(1.0, 0.07, smoothstep(uzak.x, uzak.y, -mv.z));
        }`,
      fragmentShader: `
        varying vec3 vC; uniform float parlak;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.15, r);
          gl_FragColor = vec4(vC * parlak * a, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    return m;
  };
  // ölçek: ekran yüksekliği / (2·tan(görüş/2)); her çizimden önce kameradan
  G.olcekGuncelle = function (m) {
    return function (renderer, scene, camera) {
      const h = renderer.getDrawingBufferSize ? renderer.getDrawingBufferSize(new THREE.Vector2()).y : 720;
      m.uniforms.olc.value = h / (2 * Math.tan(camera.fov * Math.PI / 360));
    };
  };

  G.kur = function (I, sahne) {
    const GECE = I.ctx && I.ctx.GECE;
    G.NOKTALAR = [];
    for (const t in TUR) {
      const v = VERI[t]; if (!v.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v.p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(v.c, 3));
      g.computeBoundingSphere();
      const m = G.malzeme(TUR[t]);
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3;
      pts.onBeforeRender = G.olcekGuncelle(m);
      pts.userData.dinamik = true;
      pts.visible = false; sahne.add(pts);
      if (GECE) GECE.nesne.push(pts);
      G.NOKTALAR.push(pts);
      v.p = v.c = null;   // bellek
    }
  };

  /* ---------- yardımcılar ---------- */
  // pencere rengi: çoğu sıcak sarı, bir kısmı beyaz, biraz da televizyon mavisi
  const PENCERE = ['#ffcf87', '#ffcf87', '#ffc46a', '#ffd9a0', '#ffe8c2', '#f2f4ff', '#cfe0ff', '#9fc3ff'];
  G.pencereRengi = function (rnd) { return PENCERE[(rnd() * PENCERE.length) | 0]; };
  // sokak lambası: eski sodyum (turuncu) ve yeni LED (beyaz)
  G.lambaRengi = function (rnd) { return rnd() < 0.55 ? '#ffb45c' : '#fff1d6'; };

  window.IST_GECE = G;
})();
