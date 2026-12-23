/* =====================================================================
   PARKURLAR VE KAPIŞMA — Maket İstanbul (23 Ara 2026, sahibin seçtiği "Kapışma Paketi")
   Sahibin isteği: "Bu İHA'larla, hızlı uçan dronlarla Maket İstanbul'u ... çocukları çeken bir hem oyun hem
   öğrenme platformuna dönüştürebiliriz ... görevler, heyecan verici parkurlar, zor görevler, kapışmalı oyunlar."

   Üç parkur:
   1) Boğaz köprüleri (dron): Sarayburnu'ndan 15 Temmuz ve Fatih Sultan Mehmet köprülerinin altından geçen 12 halka.
      Tek pilot ya da iki oyun koluyla kafa kafaya (bölünmüş ekran, iki-pilot.js).
   2) Boğaz hız koridoru (İHA): Marmara'dan Karadeniz'e 17 kapı, üç köprünün de altından. TB2, TB3, Akıncı, Kızılelma.
   3) TCG Anadolu iniş sınavı (TB3, Kızılelma): seyreden geminin güvertesine yaklaşma ve iniş, 4 basamak, 100 üstünden puan.

   Her parkurda 1-3 yıldız, kişisel rekor ve en iyi turun hayaleti (bu cihazda saklanır; isimli sıralama yok).
   Halkalar Boğaz'ın su hattından seçildi: kıyıdan en az ~25 m uzak, köprü halkaları tablanın altında (ölçüm: 23 Ara 2026).

   Ana betikten ÖNCE, iha.js'ten SONRA yüklenir. EK_GOREVLER.parkur kancalarıyla (kur/basla/hud/bitir/kapat) görev listesine
   girer; İHA uçuşunu izlemek için IHA.adim'i sarar (iha.js'e dokunmaz), yarışta 1. pilotun düşüşünü yeniden doğuşa çevirmek
   için dus()'u yalnız o yarış süresince sarar. Ana betiğin değişkenlerine (uc, fz, gorevD, gorevGrubu, sahne, ayar, bildir,
   bitir, sonucGoster …) yalnızca çağrı anında erişir.
   ===================================================================== */
(function () {
  'use strict';
  const KP = { aktif: false };
  window.KAPISMA = KP;
  const $ = (id) => document.getElementById(id);
  const PI = Math.PI, G = 9.81;
  const IST = () => !!(window.ISTANBUL && ISTANBUL.etkin && !ISTANBUL.DONEM);
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v));
  const say = (x, b = 1) => Number(x).toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
  const simdi = () => performance.now() / 1000;

  /* ---------------- kayıt (bu cihaz) ---------------- */
  const DEPO = 'kapisma-v1', IZ = 'kapisma-iz-';
  function depo() { try { const d = JSON.parse(localStorage.getItem(DEPO) || 'null'); if (d && d.yildiz) return d; } catch (e) { } return { yildiz: {}, rekor: {}, son: null }; }
  function depoYaz(d) { try { localStorage.setItem(DEPO, JSON.stringify(d)); } catch (e) { } }
  function izOku(k) { try { return JSON.parse(localStorage.getItem(IZ + k) || 'null'); } catch (e) { return null; } }
  function izYaz(k, v) { try { localStorage.setItem(IZ + k, JSON.stringify(v)); } catch (e) { } }
  KP.depo = depo;

  /* ---------------- parkurlar (maket metresi: x doğu, z güney; y su üstü) ---------------- */
  const PARKUR = {
    bogaz: {
      ad: 'Boğaz köprüleri', arac: 'dron', iki: true,
      kisa: 'Sarayburnu\'ndan kalk, 15 Temmuz Şehitler ve Fatih Sultan Mehmet köprülerinin altından geçen 12 halkayı sırayla geç. Vapurlara ve gemilere dikkat.',
      bas: [0, 0],
      kapilar: [[95, -20, 4], [112, -82, 5], [150, -140, 5], [225, -205, 4], [310, -270, 5], [422, -330, 5, 'kopru1'],
        [495, -405, 4], [560, -535, 5], [585, -605, 4], [628, -735, 5], [650, -837, 6, 'kopru2'], [652, -934, 4, 'bitis']],
    },
    koridor: {
      ad: 'Boğaz hız koridoru', arac: 'iha',
      kisa: 'Marmara\'dan Karadeniz\'e 17 kapı: üç köprünün de altından geç. Kapılar hem yön hem yükseklik ister; keskin dönüşte yatış açını iyi ayarla.',
      bas: [116, 140, 7],
      kapilar: [[124, 64, 6], [122, -60, 7], [180, -172, 8], [300, -265, 6], [422, -330, 6, 'kopru1'], [515, -468, 8], [585, -601, 7],
        [626, -734, 6], [650, -837, 7, 'kopru2'], [712, -1023, 9], [775, -1200, 8], [762, -1378, 7], [745, -1556, 8], [772, -1733, 7],
        [880, -1895, 8], [1075, -2077, 7, 'kopru3'], [1171, -2177, 8, 'bitis']],
    },
    tcg: {
      ad: 'TCG Anadolu iniş sınavı', arac: 'gemi',
      kisa: 'Seyreden TCG Anadolu\'nun kıçından yaklaş, kısa güverteye in ve dur. Puan: değme anındaki alçalma hızı, güverte çizgisinden sapma ve değdiğin yer.',
    },
  };
  const SIRA_P = ['bogaz', 'koridor', 'tcg'], PARKUR_ADLARI = SIRA_P;
  KP.PARKUR = PARKUR;
  const ZORLUK = {
    kolay: { ad: 'Kolay', Rd: 2.6, Ri: 6.0, ruzgar: 0, iRuz: 0, ceza: 3 },
    normal: { ad: 'Normal', Rd: 1.9, Ri: 4.6, ruzgar: 1.5, iRuz: 0.6, ceza: 5 },
    usta: { ad: 'Usta', Rd: 1.35, Ri: 3.4, ruzgar: 3.0, iRuz: 1.3, ceza: 8 },
  };
  const SIRA_Z = ['kolay', 'normal', 'usta'];
  const BASAMAK = [
    { ad: 'Sakin deniz', kisa: 'Rüzgâr yok, uzaktan düz yaklaşma.', yan: 0, ani: 0, D: 60, h: 4.5 },
    { ad: 'Yan rüzgâr', kisa: 'Rüzgâr seni sürekli güverteden yana iter: burnu rüzgâra doğru biraz çevir.', yan: 0.9, ani: 0, D: 60, h: 4.5 },
    { ad: 'Sert rüzgâr', kisa: 'Güçlü ve değişken yan rüzgâr: ani itişlere hazır ol.', yan: 1.4, ani: 1.0, D: 60, h: 4.5 },
    { ad: 'Kısa yaklaşma', kisa: 'Gemiye yakın ve yüksekten başlarsın, yan rüzgâr da var: hızla alçalıp hizalan.', yan: 0.9, ani: 0.5, D: 34, h: 6 },
  ];
  const IHA_ADLAR = { tb2: 'TB2', tb3: 'TB3', akinci: 'Akıncı', kizilelma: 'Kızılelma' };

  /* ---------------- durum ---------------- */
  let S = null;          // bu uçuşun parkur durumu
  const SECIM0 = { p: 'bogaz', z: 'kolay', b: 0, arac: { koridor: 'tb2', tcg: 'tb3' }, iki: false, hayalet: true };
  let secim = Object.assign({}, SECIM0, depo().son || {});
  secim.arac = Object.assign({}, SECIM0.arac, secim.arac || {});
  if (!PARKUR_ADLARI.includes(secim.p)) secim.p = 'bogaz';
  let panel = null, bant = null, dusAsil = null;

  function ihaAcik(id) { return !!(window.IHA && IHA.acikMi && IHA.acikMi(id)); }
  function aracListe(p) { return p === 'koridor' ? ['tb2', 'tb3', 'akinci', 'kizilelma'] : p === 'tcg' ? ['tb3', 'kizilelma'] : ['dron']; }
  function aracSec(p) {
    if (p === 'bogaz') return 'dron';
    const l = aracListe(p), s = secim.arac && secim.arac[p];
    if (s && ihaAcik(s)) return s;
    return l.find(ihaAcik) || null;
  }
  function anahtar(p, z, arac) { return p === 'tcg' ? `tcg.${z}.${arac}` : `${p}.${z}.${arac === 'dron' ? 'dron-' + ((typeof ayar !== 'undefined' && ayar.sablon) || 'ozel') : arac}`; }
  function basamakAcik(b) { if (b === 0) return true; const d = depo(); return Object.keys(d.yildiz).some((k) => k.startsWith(`tcg.${b - 1}.`) && d.yildiz[k] >= 1); }
  function enIyiYildiz(p, z) { const d = depo(); let m = 0; for (const k of Object.keys(d.yildiz)) if (k.startsWith(`${p}.${z}.`)) m = Math.max(m, d.yildiz[k]); return m; }
  const yildizYaz = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

  /* ---------------- Günün Görevi (Pilot Karnesi paketi, 23 Ara 2026) ----------------
     Herkese aynı gün aynı parkur ve aynı rüzgâr: tarih tohumundan seçilir (sunucu yok, her cihaz aynı sonucu bulur).
     Halkalar Normal boyda; günün rekoru ve kaç gün üst üste bitirildiği (seri) bu cihazda tutulur. Yıldızları karneye sayılmaz. */
  const ikiHane = (n) => String(n).padStart(2, '0');
  const tarihYaz = (t) => `${t.getFullYear()}-${ikiHane(t.getMonth() + 1)}-${ikiHane(t.getDate())}`;
  function oncekiGun(g) { const t = new Date(g + 'T12:00:00'); t.setDate(t.getDate() - 1); return tarihYaz(t); }
  const YONLER = ['kuzeyden', 'kuzeydoğudan', 'doğudan', 'güneydoğudan', 'güneyden', 'güneybatıdan', 'batıdan', 'kuzeybatıdan'];
  function gununGorevi() {
    const tarih = tarihYaz(new Date());
    let h = 2166136261; for (const c of 'gunun-gorevi:' + tarih) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const koridorGunu = h % 3 === 0, ihaVar = aracListe('koridor').some(ihaAcik);
    const aci = (h >>> 4) % 360, rad = aci * PI / 180;
    return { tarih, p: koridorGunu && ihaVar ? 'koridor' : 'bogaz', koridorGunu, ihaVar, aci, yonAd: YONLER[Math.round(aci / 45) % 8],
      ruz: 1 + ((h >>> 12) % 25) / 10, iRuz: 0.3 + ((h >>> 17) % 8) / 10, yon: [-Math.sin(rad), Math.cos(rad)] };   // yon: rüzgârın gittiği yön (x doğu, z güney)
  }
  function gunlukOku() { const g = depo().gunluk || {}; return { tarih: g.tarih || null, rekor: g.rekor, yildiz: g.yildiz || 0, seri: g.seri || 0, sonGun: g.sonGun || null }; }
  KP.gununGorevi = gununGorevi;

  /* ---------------- yol uzunluğu ve yıldız süreleri ---------------- */
  function yolUzun(p) {
    const P = PARKUR[p]; let x = P.bas[0], z = P.bas[1], L = 0;
    for (const k of P.kapilar) { L += Math.hypot(k[0] - x, k[1] - z); x = k[0]; z = k[1]; }
    return L;
  }
  // dron: eğim θ ile düz uçuşta denge hızı. Yatayda itkinin payı (W·tan θ) sürüklenmeyi dengeler: W·tan θ = ½ρC_dA·v² + k·m·v
  function dengeHiz(f, derece) {
    const a = 0.5 * f.rho * f.CdA, b = f.kLin * f.m, c = f.m * G * Math.tan(derece * PI / 180);
    return a > 1e-9 ? (-b + Math.sqrt(b * b + 4 * a * c)) / (2 * a) : c / Math.max(b, 1e-6);
  }
  function hedefSureler(p, arac) {
    const L = yolUzun(p);
    if (p === 'bogaz') {
      const f = typeof fz !== 'undefined' && fz ? fz : null; if (!f) return null;
      // en büyük eğim uçuş moduna ve gövdeye bağlı (açı modu: kolay 18-30°, normal 25-55°); akroda normalinki
      const eM = (typeof ayar !== 'undefined' && ayar.mod === 'kolay' ? f.tip.egimK : f.tip.egimN) || 30;
      const a2 = Math.round(eM * 0.55), a3 = Math.round(eM * 0.85), v2 = dengeHiz(f, a2), v3 = dengeHiz(f, a3);
      return { L, gumus: Math.ceil(L / v2 * 1.15 + 8), altin: Math.ceil(L / v3 * 1.1 + 5), v2, v3, a2, a3 };
    }
    if (p === 'koridor') {
      const A = window.IHA && IHA.ARAC[arac]; if (!A) return null;
      // Hızlı araç Boğaz'ın kıvrımlarında yavaşlamak zorunda (dönüş yarıçapı v² ile büyür): ortalama hız payı araca göre.
      // Paylar başsız denemede otopilotla ölçüldü (23 Ara 2026): TB2 kıvrımlarda tam hızını korur, Kızılelma korumaz.
      const PAY = { tb2: [0.6, 0.76], tb3: [0.57, 0.72], akinci: [0.52, 0.66], kizilelma: [0.42, 0.52] }[arac] || [0.55, 0.7];
      const vM = A.vMaks;
      return { L, gumus: Math.ceil(L / (PAY[0] * vM)), altin: Math.ceil(L / (PAY[1] * vM)), vM };
    }
    return null;
  }
  KP.hedefSureler = hedefSureler;

  /* ---------------- halka görselleri ---------------- */
  const RENK_SIRADAKI = '#ffb04a', RENK_SONRA = '#ffffff', RENK_GECTI = '#3ddc97';
  function halkaKur(p, R) {
    const P = PARKUR[p], liste = [];
    const bas = new THREE.Vector3(P.bas[0], P.bas[2] || 3, P.bas[1]);
    P.kapilar.forEach((k, i) => {
      const c = new THREE.Vector3(k[0], k[2], k[1]);
      const once = i ? new THREE.Vector3(P.kapilar[i - 1][0], P.kapilar[i - 1][2], P.kapilar[i - 1][1]) : bas;
      const sonra = P.kapilar[i + 1] ? new THREE.Vector3(P.kapilar[i + 1][0], P.kapilar[i + 1][2], P.kapilar[i + 1][1]) : c.clone().add(c.clone().sub(once));
      const n = sonra.clone().sub(once).setY(0).normalize();
      const bitis = k[3] === 'bitis';
      const mat = new THREE.MeshStandardMaterial({ color: RENK_SONRA, emissive: '#000000', roughness: 0.45, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(R, Math.max(0.08, R * 0.07), 10, 56), mat);
      mesh.position.copy(c); mesh.lookAt(c.clone().add(n)); gorevGrubu.add(mesh);
      if (bitis && typeof damaDoku === 'function') {   // bitiş halkasının üstünde damalı bayrak
        const b = new THREE.Mesh(new THREE.PlaneGeometry(R * 1.6, R * 0.32), new THREE.MeshBasicMaterial({ map: damaDoku(), side: THREE.DoubleSide }));
        b.position.set(0, R * 1.32, 0); mesh.add(b);
      }
      // sıradaki halkayı uzaktan bulmak için yerden halkaya ince ışık sütunu
      const sutun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, Math.max(0.5, c.y - R), 6), new THREE.MeshBasicMaterial({ color: RENK_SIRADAKI, transparent: true, opacity: 0.55, depthWrite: false }));
      sutun.position.set(c.x, (c.y - R) / 2, c.z); sutun.visible = false; gorevGrubu.add(sutun);
      liste.push({ c, n, R, mesh, mat, sutun, bitis, kopru: k[3] && k[3].startsWith('kopru') ? k[3] : null });
    });
    return liste;
  }
  function halkaBoya(H, sira) {
    const t = simdi();
    H.forEach((h, i) => {
      if (i < sira) { h.mesh.visible = false; h.sutun.visible = false; return; }
      h.mesh.visible = i < sira + 4;
      if (i === sira) { const p = 0.5 + 0.5 * Math.sin(t * 6); h.mat.color.set(RENK_SIRADAKI); h.mat.emissive.setRGB(0.55 * p, 0.22 * p, 0); h.mat.opacity = 1; h.sutun.visible = true; }
      else { h.mat.color.set(RENK_SONRA); h.mat.emissive.setRGB(0, 0, 0); h.mat.opacity = i === sira + 1 ? 0.75 : 0.45; h.sutun.visible = false; }
    });
  }
  const _d = new THREE.Vector3(), _a = new THREE.Vector3();
  // önceki → şimdiki konum halkanın düzlemini halkanın içinden kesti mi
  // halkanın yakınından (dışından) geçti mi: 'kacti' → ceza süresi, sıradaki halkaya geçilir (geri dönmek gerekmez)
  function gecti(h, onceki, simdiki, pay = 0.95) {
    const d0 = _d.subVectors(onceki, h.c).dot(h.n), d1 = _a.subVectors(simdiki, h.c).dot(h.n);
    if (!(d0 < 0 && d1 >= 0)) return false;
    const t = d0 / (d0 - d1), x = onceki.x + (simdiki.x - onceki.x) * t, y = onceki.y + (simdiki.y - onceki.y) * t, z = onceki.z + (simdiki.z - onceki.z) * t;
    const r = Math.hypot(x - h.c.x, y - h.c.y, z - h.c.z);
    return r < h.R * pay ? 'gecti' : r < Math.max(h.R * 8, 45) ? 'kacti' : false;
  }

  /* ---------------- hayalet ---------------- */
  // iz: [t, x, y, z, yaw, roll, pitch] 10 Hz; kapı süreleri ayrı
  function hayaletModel(arac) {
    let m;
    if (arac === 'dron') { if (typeof hayaletYap !== 'function') return null; m = hayaletYap(); m.visible = false; return m; }
    if (!window.IHA || !IHA.modelYap) return null;
    m = IHA.modelYap(arac, 0.15);
    m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.3; o.material.depthWrite = false; o.castShadow = false; } });
    m.visible = false; gorevGrubu.add(m); return m;
  }
  const _e = new THREE.Euler();
  function hayaletKoy(S, t) {
    const H = S.hayalet; if (!H || !H.model) return;
    const iz = H.iz, n = iz.length / 7; if (n < 2) return;
    const f = t * 10, a = Math.floor(f);
    if (a >= n - 1 || a < 0) { H.model.visible = false; return; }
    const u = f - a, A = a * 7, B = A + 7, L = (k) => iz[A + k] + (iz[B + k] - iz[A + k]) * u;
    let yw = iz[B + 4] - iz[A + 4]; while (yw > PI) yw -= 2 * PI; while (yw < -PI) yw += 2 * PI;
    H.model.visible = true;
    H.model.position.set(L(1), L(2), L(3));
    if (S.arac === 'dron') { H.model.position.y -= (fz ? fz.ayak * 0.2 : 0); _e.set(-L(6), iz[A + 4] + yw * u, -L(5), 'YXZ'); H.model.quaternion.setFromEuler(_e); H.model.traverse((o) => { if (o.userData && o.userData.yon) o.rotation.y += o.userData.yon * 0.8; }); }
    else H.model.rotation.set(L(6), iz[A + 4] + yw * u, -L(5));
  }

  /* ---------------- panel (parkur seçimi) ---------------- */
  const css = document.createElement('style');
  css.textContent = `
#kpPanel{width:min(760px,calc(100% - 24px))}
#kpPanel .kp-parkurlar{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
@media (max-width:640px){#kpPanel .kp-parkurlar{grid-template-columns:1fr}}
#kpPanel .kp-p{text-align:left;padding:10px 11px;border-radius:10px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.05);color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px}
#kpPanel .kp-p[aria-pressed="true"]{border-color:var(--itki,#ffb04a);background:rgba(255,176,74,.12)}
#kpPanel .kp-p b{font-size:14.5px}
#kpPanel .kp-gun{grid-column:1/-1;border-color:rgba(242,193,78,.55)}
#kpPanel .kp-yol{display:inline-block;margin-top:4px;padding:6px 10px;border-radius:999px;background:var(--itki,#ffb04a);color:#1a0d02;font-weight:700;cursor:pointer}
#kpPanel .kp-p small{font-size:12.5px;color:var(--soluk,#9fb3c6);line-height:1.4}
#kpPanel .kp-p .kp-y{color:#f2c14e;letter-spacing:2px;font-size:15px}
#kpPanel .kp-satir{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#kpPanel .kp-satir>span{font-size:12.5px;color:var(--soluk,#9fb3c6);min-width:64px}
#kpPanel .kp-c{border-radius:999px;padding:6px 11px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.06);color:inherit;font:600 13px/1.2 inherit;cursor:pointer}
#kpPanel .kp-c[aria-pressed="true"]{background:var(--itki,#ffb04a);border-color:var(--itki,#ffb04a);color:#1a0d02}
#kpPanel .kp-c:disabled{opacity:.45;cursor:default}
#kpPanel .kp-not{font-size:12.5px;color:#f2d58e;min-height:1em}
#kpPanel .kp-ipucu{font-size:12px;opacity:.7}
#kpBant{position:absolute;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top,0px));z-index:11;pointer-events:none;background:rgba(10,18,28,.86);color:#fff;padding:7px 14px;font:700 14px/1.35 var(--f-govde,system-ui);display:flex;gap:14px;align-items:center;white-space:nowrap;border-left:3px solid var(--itki,#ffb04a)}
#kpBant[hidden]{display:none}
#kpBant small{font-weight:500;opacity:.75;font-size:12px}
#kpBant .kp-arti{color:#ff8f7a}#kpBant .kp-eksi{color:#6fe0a6}
body.iha #kpBant{top:calc(74px + env(safe-area-inset-top,0px))}
#kpSayac{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:12;pointer-events:none;font:900 clamp(48px,9vw,110px)/1 var(--f-baslik,system-ui);color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.6)}
#kpSayac[hidden]{display:none}
`;
  document.head.append(css);

  function panelKur() {
    if (panel) return panel;
    panel = document.createElement('div'); panel.id = 'kpPanel'; panel.className = 'panel ek-panel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'kpBaslik');
    panel.innerHTML = `<h3 id="kpBaslik">Parkurlar ve kapışma</h3>
<p>Bir parkur seç. Her parkurda 1-3 yıldız var: bitirince bir, gümüş süreyi geçince iki, altın süreyi geçince üç. En iyi turun hayalet olarak seninle uçar.</p>
<div class="kp-parkurlar" id="kpParkurlar"></div>
<div class="kp-satir" id="kpZorluk"></div>
<div class="kp-satir" id="kpArac"></div>
<div class="kp-satir" id="kpMod"></div>
<p class="kp-not" id="kpNot"></p>
<div class="ek-dugmeler kp-satir"><button type="button" class="ana" id="kpBasla">Başla</button><button type="button" id="kpMenu">Menüye dön</button></div>
<p class="kp-ipucu">Oyun kolu: A başlat · yön tuşu ↑↓ parkur · ←→ zorluk</p>`;
    $('hud').append(panel);
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.gun) { secim.gun = true; panelYaz(); }
      else if (b.dataset.p) { secim.p = b.dataset.p; secim.gun = false; panelYaz(); }
      else if (b.dataset.z) { secim.z = b.dataset.z; panelYaz(); }
      else if (b.dataset.b) { secim.b = +b.dataset.b; panelYaz(); }
      else if (b.dataset.a) { secim.arac[secim.gun ? gununGorevi().p : secim.p] = b.dataset.a; panelYaz(); }
      else if (b.dataset.m) { secim.iki = b.dataset.m === 'iki'; panelYaz(); }
      else if (b.dataset.h) { secim.hayalet = !secim.hayalet; panelYaz(); }
      else if (b.id === 'kpBasla') baslaTik();
      else if (b.id === 'kpMenu') { if (typeof menuyeDon === 'function') menuyeDon(); }
    });
    return panel;
  }
  function panelYaz() {
    const d = depo(), p = secim.gun ? gununGorevi().p : secim.p;
    const GG = gununGorevi(), gk = gunlukOku(), bugunRek = gk.tarih === GG.tarih ? gk.rekor : null;
    const gunKart = `<button type="button" class="kp-p kp-gun" data-gun="1" aria-pressed="${!!secim.gun}"><b>Günün Görevi · ${new Date(GG.tarih + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</b><span class="kp-y" aria-label="${gk.tarih === GG.tarih ? gk.yildiz : 0} yıldız">${yildizYaz(gk.tarih === GG.tarih ? gk.yildiz : 0)}</span><small>Bugün herkese aynı: ${PARKUR[GG.p].ad}, rüzgâr ${GG.yonAd} ${GG.p === 'bogaz' ? say(GG.ruz, 1) + ' m/s' : 'esiyor'}. ${bugunRek != null ? `Bugünkü en iyin ${say(bugunRek, 1)} s. ` : ''}${gk.seri ? `Seri: ${gk.seri} gün.` : ''}</small></button>`;
    $('kpParkurlar').innerHTML = gunKart + SIRA_P.map((id) => {
      const P = PARKUR[id];
      const y = id === 'tcg' ? Math.max(0, ...[0, 1, 2, 3].map((b) => enIyiYildiz('tcg', b))) : Math.max(...SIRA_Z.map((z) => enIyiYildiz(id, z)));
      const kilit = id !== 'bogaz' && !aracListe(id).some(ihaAcik);
      return `<button type="button" class="kp-p" data-p="${id}" aria-pressed="${!secim.gun && id === p}"><b>${P.ad}</b><span class="kp-y" aria-label="${y} yıldız">${yildizYaz(y)}</span><small>${P.kisa}</small>${kilit ? '<small>Kilitli: Pilot Karnesi\'nde Bronz lisansı (TB2) ya da İHA pilot belgesiyle bir İHA aç. <span class="kp-yol" role="button" tabindex="0" data-karne-yol="tb2">Nasıl açılır?</span></small>' : ''}</button>`;
    }).join('');
    // zorluk ya da basamak
    if (secim.gun) {
      $('kpZorluk').innerHTML = '<span>Zorluk</span><button type="button" class="kp-c" aria-pressed="true">Normal halkalar</button>';
    } else if (p === 'tcg') {
      $('kpZorluk').innerHTML = '<span>Basamak</span>' + BASAMAK.map((b, i) => `<button type="button" class="kp-c" data-b="${i}" aria-pressed="${secim.b === i}" ${basamakAcik(i) ? '' : 'disabled title="Önceki basamakta en az bir yıldız al"'}>${i + 1}. ${b.ad} ${yildizYaz(enIyiYildiz('tcg', i))}</button>`).join('');
      if (!basamakAcik(secim.b)) secim.b = 0;
    } else {
      $('kpZorluk').innerHTML = '<span>Zorluk</span>' + SIRA_Z.map((z) => `<button type="button" class="kp-c" data-z="${z}" aria-pressed="${secim.z === z}">${ZORLUK[z].ad} ${yildizYaz(enIyiYildiz(p, z))}</button>`).join('');
    }
    // araç
    const arac = aracSec(p);
    if (p === 'bogaz') $('kpArac').innerHTML = '<span>Araç</span><button type="button" class="kp-c" aria-pressed="true">Senin dronun</button>';
    else $('kpArac').innerHTML = '<span>Araç</span>' + aracListe(p).map((a) => `<button type="button" class="kp-c" data-a="${a}" aria-pressed="${arac === a}" ${ihaAcik(a) ? '' : 'disabled title="Kilitli"'}>${IHA_ADLAR[a]}${ihaAcik(a) ? '' : ' 🔒'}</button>`).join('');
    // mod ve hayalet
    let mod = '';
    if (PARKUR[p].iki && !secim.gun) mod += `<span>Mod</span><button type="button" class="kp-c" data-m="tek" aria-pressed="${!secim.iki}">Tek pilot</button><button type="button" class="kp-c" data-m="iki" aria-pressed="${secim.iki}">İki kolla kafa kafaya</button>`;
    if (p !== 'tcg') mod += `<button type="button" class="kp-c" data-h="1" aria-pressed="${!!secim.hayalet}">Hayalet ${secim.hayalet ? 'açık' : 'kapalı'}</button>`;
    $('kpMod').innerHTML = mod;
    // not: hedef süreler, rekor, uyarılar
    let not = '';
    const z = p === 'tcg' ? secim.b : secim.z;
    if (secim.gun) {
      const GG = gununGorevi(), h = arac ? hedefSureler(p, arac) : null;
      not = `Bugünün parkuru ${PARKUR[p].ad}: rüzgâr ${GG.yonAd} ${p === 'bogaz' ? say(GG.ruz, 1) + ' m/s' : 'esiyor'}.` + (h ? ` Gümüş ${say(h.gumus, 0)} s · altın ${say(h.altin, 0)} s.` : '')
        + (GG.koridorGunu && !GG.ihaVar ? ' Bugün İHA günü, ama henüz açık İHA\'n yok: Boğaz köprülerini uçuyorsun.' : '') + ' Yıldızların karneye değil günlük seriye sayılır.';
      $('kpNot').textContent = not; $('kpBasla').disabled = !arac;
      panel.querySelectorAll('[aria-pressed]').forEach((b) => { if (b.dataset.p) b.setAttribute('aria-pressed', 'false'); });
      return;
    }
    if (p === 'tcg') { const B = BASAMAK[secim.b]; not = `${B.kisa} Yıldızlar: 50, 70 ve 85 puan.`; }
    else if (arac) { const h = hedefSureler(p, arac); if (h) not = `Gümüş ${say(h.gumus, 0)} s · altın ${say(h.altin, 0)} s.`; }
    const rk = arac ? d.rekor[anahtar(p, z, arac)] : null;
    if (rk != null) not += p === 'tcg' ? ` En iyi puanın ${say(rk, 0)}.` : ` Rekorun ${say(rk, 1)} s.`;
    if (!arac && p !== 'bogaz') not = 'Bu parkur için açık bir İHA yok. İHA\'lar görev başardıkça İHA pilot belgesiyle açılır.';
    if (p === 'bogaz' && secim.iki) {
      const n = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected).length : 0;
      not += n >= 2 ? ' İki kol takılı: 1. kol sol ekran, 2. kol sağ ekran.' : n === 1 ? ' Bir kol takılı: kol 2. pilotun, 1. pilot klavye ya da dokunmatikle uçar.' : ' 2. pilot için oyun kolu tak ve bir tuşuna bas.';
    }
    $('kpNot').textContent = not.trim();
    $('kpBasla').disabled = !arac;
    panel.querySelectorAll('[aria-pressed]').forEach((b) => { if (b.dataset.p) b.setAttribute('aria-pressed', String(!secim.gun && b.dataset.p === p)); });
  }
  function panelAc() { panelKur(); panelYaz(); panel.hidden = false; const b = $('kpBasla'); if (b && !b.disabled) b.focus(); }
  function panelKapat() { if (panel) panel.hidden = true; }

  /* ---------------- bant (uçuş göstergesi) ---------------- */
  function bantKur() {
    if (bant) return;
    bant = document.createElement('div'); bant.id = 'kpBant'; bant.hidden = true; bant.setAttribute('aria-live', 'off'); $('hud').append(bant);
    const s = document.createElement('div'); s.id = 'kpSayac'; s.hidden = true; s.setAttribute('aria-live', 'assertive'); $('hud').append(s);
  }
  // İHA uçarken ana HUD gizlenir; bant body'nin içinde kalsın diye hud'un dışına da konabilir
  function bantYaz() {
    if (!S || !bant) return;
    const P = PARKUR[S.p];
    let h = '';
    if (S.p === 'tcg') {
      h = `<span>${P.ad} · ${S.b + 1}. basamak</span><small>${S.aracAd}</small>`;
    } else {
      const t = S.basladi ? simdi() - S.t0 + (S.ceza || 0) : 0;
      h = `<span>Halka ${Math.min(S.sira, S.H.length)}/${S.H.length}</span><span>${say(t, 1)} s</span>`;
      if (S.fark != null) h += `<span class="${S.fark > 0 ? 'kp-arti' : 'kp-eksi'}">${S.fark > 0 ? '+' : '−'}${say(Math.abs(S.fark), 1)} s</span>`;
      if (S.iki) h += `<small>2. pilot halka ${Math.min(S.p2.sira, S.H.length)}/${S.H.length}</small>`;
      else if (S.hedef) h += `<small>★★ ${say(S.hedef.gumus, 0)} s · ★★★ ${say(S.hedef.altin, 0)} s</small>`;
    }
    if (bant.innerHTML !== h) bant.innerHTML = h;
  }
  function sayacGoster(m) { const s = $('kpSayac'); if (!s) return; s.textContent = m || ''; s.hidden = !m; }

  /* ---------------- oyun kolu: titreşim ---------------- */
  function titret(gp, zayif = 0.35, guclu = 0.2, ms = 120) {
    const v = gp && gp.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, weakMagnitude: zayif, strongMagnitude: guclu }).catch(() => { });
  }
  const kolBir = () => (window.IKI && IKI.aktif ? IKI.kol1() : null) || (navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null);

  /* ---------------- başlat ---------------- */
  function baslaTik() {
    const GG = secim.gun ? gununGorevi() : null;
    const p = GG ? GG.p : secim.p, arac = aracSec(p); if (!arac) return;
    if (p !== 'bogaz') secim.arac[p] = arac;
    const d = depo(); d.son = secim; depoYaz(d);
    // iki pilot ayarı menüdeki düğmeyle aynı (iki-pilot.js kendi ayarını tutar)
    if (p === 'bogaz') { const b = document.querySelector(`[data-iki="${secim.iki && !GG ? 1 : 0}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }
    panelKapat();
    const g = gorevD; if (!g) return;
    S = { p, z: GG ? 'normal' : p === 'tcg' ? secim.b : secim.z, gun: GG, arac, aracAd: arac === 'dron' ? 'Dron' : IHA_ADLAR[arac], sira: 0, basladi: false, t0: 0, bolum: [], fark: null, iz: [], izT: 0, onceki: null, bitti: false, iki: p === 'bogaz' && secim.iki && !GG, p2: { sira: 0, bitti: null, obj: null, onceki: null } };
    S.key = GG ? 'gunluk' : anahtar(p, S.z, arac);
    S.rekor = GG ? (gunlukOku().tarih === GG.tarih ? gunlukOku().rekor : undefined) : depo().rekor[S.key];
    KP.aktif = true; bantKur();
    if (p === 'tcg') return tcgBasla(g);
    const Z = ZORLUK[S.z];
    S.H = halkaKur(p, arac === 'dron' ? Z.Rd : Z.Ri);
    S.hedef = hedefSureler(p, arac);
    // hayalet
    let kay = secim.hayalet ? izOku(S.key) : null;
    if (GG && kay && (kay.tarih !== GG.tarih || kay.arac !== arac)) kay = null;   // günün görevinin hayaleti yalnız bugünün ve aynı aracın
    if (kay && kay.iz && kay.iz.length > 14) S.hayalet = { iz: kay.iz, bolum: kay.bolum || [], t: kay.t, model: hayaletModel(arac) };
    if (arac === 'dron') {
      g.halkalar = S.H.map((h) => ({ c: h.c, n: h.n, R: h.R, mesh: h.mesh }));   // halkanın çerçevesi engel: içinden geç, kenarına değme
      g.ruzgarHiz = GG ? GG.ruz : Z.ruzgar; g.ruzgarYon = GG ? new THREE.Vector3(GG.yon[0], 0, GG.yon[1]) : new THREE.Vector3(1, 0, 0.35).normalize();   // Boğaz'da poyraz: kuzeydoğudan değil, yandan iter
      const k0 = S.H[0].c; uc.yaw = Math.atan2(-(k0.x - uc.poz.x), -(k0.z - uc.poz.z));
      if (S.iki) {
        dusAsil = window.dus; window.dus = yarisDus;
        g.bekle = true; S.geriSay = 3.99; sayacGoster('3');
      } else { g.bekle = false; bildir(ayar.mod === 'kolay' ? 'W ile yüksel, turuncu halkaya yönel · süre kalkınca başlar' : 'W ile gazı aç · süre kalkınca başlar', 2600); }
    } else {
      // İHA: koridorun güney ucunda, Marmara'nın üstünde uçarken başlar
      g.bekle = true;
      IHA.baslat(arac, 'pist');
      const D = IHA._durum(), s = D.s, A = D.A, k0 = S.H[0].c;
      s.x = PARKUR.koridor.bas[0]; s.z = PARKUR.koridor.bas[1]; s.y = PARKUR.koridor.bas[2];
      s.psi = Math.atan2(-(k0.x - s.x), -(k0.z - s.z)); s.yerde = false; s.gemi = false; s.gam = 0; s.phi = 0;
      s.V = A.v; s.gaz = 0.62; if ('flap' in s) s.flap = 0;
      S.basladi = true; S.t0 = simdi();
      bildir(`${A.ad} havada! Turuncu kapıdan geç. W/S gaz, ← → yatış, ↑ ↓ burun.`, 3600);
    }
    S.onceki = konum().clone();
  }

  // 1. pilotun ya da İHA'nın konumu
  const _k = new THREE.Vector3();
  function konum() {
    if (S && S.arac !== 'dron' && window.IHA && IHA.aktif) { const s = IHA._durum().s; return _k.set(s.x, s.y, s.z); }
    return _k.copy(uc.poz);
  }

  /* ---------------- yarış: 1. pilot düşerse son halkada yeniden doğar ---------------- */
  function yenidenNokta(sira) {
    const P = PARKUR[S.p];
    if (sira <= 0) return { x: P.bas[0], y: null, z: P.bas[1] };
    const h = S.H[Math.min(sira, S.H.length) - 1]; return { x: h.c.x - h.n.x * 3, y: h.c.y, z: h.c.z - h.n.z * 3 };
  }
  function yarisDus(neden, v) {
    if (!S || !S.iki || !uc || uc.ikinci) return dusAsil ? dusAsil(neden, v) : undefined;
    if (uc.dustu) return;
    uc.dustu = true; uc.gaz = 0; uc.gazK = 0; uc.oto = null;
    const ad = { sert: 'sert indi', yan: 'yan yattı', engel: 'çarptı', su: 'denize düştü', kararsiz: 'dengeyi kaybetti', batarya: 'bataryası bitti' }[neden] || 'düştü';
    bildir(`1. pilot ${ad} · 3 sn sonra son halkada`, 2400); titret(kolBir(), 0.8, 1, 400);
    S.p1Yeniden = 3;
  }
  function pilotTasi(u, sira) {
    const n = yenidenNokta(sira), f = fz;
    const y = n.y != null ? n.y : (typeof zeminY === 'function' ? zeminY(n.x, n.z, 5) : 0) + f.ayak;
    u.poz.set(n.x, y, n.z); if (u.onceki) u.onceki.copy(u.poz); if (u._son) u._son.copy(u.poz);
    u.hiz.set(0, 0, 0); u.roll = u.pitch = 0; u.rRoll = u.rPitch = 0; u.dustu = false; u.enkaz = null;
    const k = S.H[Math.min(sira, S.H.length - 1)].c; u.yaw = Math.atan2(-(k.x - u.poz.x), -(k.z - u.poz.z));
    if (n.y != null) { u.yerde = false; u.oto = { faz: 'tut', t: 0, hedefY: y, gpKilit: true }; } else { u.yerde = true; u.oto = null; }
  }

  /* ---------------- her kare ---------------- */
  let sonKare = 0;
  function kare() {
    requestAnimationFrame(kare);
    const t = simdi(), dt = Math.min(0.1, t - (sonKare || t)); sonKare = t;
    // panel açıkken oyun koluyla seçim
    if (panel && !panel.hidden) return kolPanel();
    if (!KP.aktif || !S || S.bitti || typeof durum === 'undefined' || durum !== 'ucus' || !gorevD || gorevD.tip !== 'parkur') { if (bant && !bant.hidden && (!KP.aktif || typeof durum === 'undefined' || durum !== 'ucus')) bant.hidden = true; return; }
    bant.hidden = false;
    if (S.arac !== 'dron' && !(window.IHA && IHA.aktif)) {   // Back ile dronuna döndü: parkur yarıda kaldı
      return kartGoster(false, 'Parkur yarıda kaldı', 'İHA\'dan dronuna döndün, bu yüzden parkur bitmedi. Tekrar dene: Parkurlar ve kapışma görevinden yeniden başlayabilirsin.', null, S.H ? [['Geçilen kapı', `${S.sira}/${S.H.length}`]] : [['Basamak', `${S.b + 1}. ${BASAMAK[S.b].ad}`]]);
    }
    if (S.p === 'tcg') { bantYaz(); return; }   // iniş sınavı IHA.adim sarmalayıcısında izlenir
    if (S.arac === 'dron') dronKare(dt);
    halkaBoya(S.H, S.sira);
    if (S.hayalet && S.basladi) hayaletKoy(S, t - S.t0);
    if (S.arac === 'dron') gorevD.hedef = S.H[S.sira] ? S.H[S.sira].c : null;
    bantYaz();
  }
  function dronKare(dt) {
    const g = gorevD;
    // yarış geri sayımı: 1. pilot girdisi kilitli, 2. pilot başlangıçta tutulur
    if (S.geriSay != null) {
      const once = Math.ceil(S.geriSay); S.geriSay -= dt; const n = Math.ceil(S.geriSay);
      const p2 = window.IKI && IKI.pilot2; if (p2) { const b = PARKUR.bogaz.bas; if (!S.p2.bas) S.p2.bas = p2.poz.clone(); p2.poz.copy(S.p2.bas); p2.hiz.set(0, 0, 0); if (p2.onceki) p2.onceki.copy(p2.poz); void b; }
      if (n !== once) { sayacGoster(n > 0 ? String(n) : 'Başla!'); if (n <= 0) titret(kolBir(), 0.5, 0.5, 250); }
      if (S.geriSay <= 0) { S.geriSay = null; g.bekle = false; S.basladi = true; S.t0 = simdi(); setTimeout(() => sayacGoster(''), 700); }
      return;
    }
    if (!S.basladi && !uc.yerde) { S.basladi = true; S.t0 = simdi(); }
    // 1. pilot halkaları
    const p = konum();
    if (S.p1Yeniden != null) { S.p1Yeniden -= dt; if (S.p1Yeniden <= 0) { S.p1Yeniden = null; pilotTasi(uc, S.sira); bildir('1. pilot yeniden hazır', 1000); } S.onceki.copy(uc.poz); }
    else if (!uc.dustu && S.sira < S.H.length && !S.p1Bitti) {
      const r = gecti(S.H[S.sira], S.onceki, p); if (r) halkaGecti(S.basladi ? simdi() - S.t0 : 0, r === 'kacti');
      S.onceki.copy(p);
    }
    izKaydet(dt, [uc.poz.x, uc.poz.y, uc.poz.z, uc.yaw, uc.roll, uc.pitch]);
    // 2. pilot
    if (S.iki) {
      const p2 = window.IKI && IKI.pilot2;
      if (p2) {
        if (S.p2.obj !== p2) {   // ilk kare ya da düşüp yeniden doğdu: başlangıcın yanına değil, son geçtiği halkaya
          if (S.p2.obj) pilotTasi(p2, S.p2.sira);
          S.p2.obj = p2; S.p2.onceki = p2.poz.clone();
        }
        if (!p2.dustu && S.p2.sira < S.H.length && S.p2.bitti == null) {
          const r2 = gecti(S.H[S.p2.sira], S.p2.onceki, p2.poz);
          if (r2) {
            if (r2 === 'kacti') S.p2.ceza = (S.p2.ceza || 0) + ZORLUK[S.z].ceza;
            S.p2.sira++; titret(window.IKI.kol2 && IKI.kol2(), r2 === 'kacti' ? 0.9 : 0.35, r2 === 'kacti' ? 0.7 : 0.2, r2 === 'kacti' ? 300 : 120);
            if (S.p2.sira >= S.H.length) { S.p2.bitti = simdi() - S.t0 + (S.p2.ceza || 0); bildir(`2. pilot bitirdi: ${say(S.p2.bitti, 1)} s`, 2200); }
          }
          S.p2.onceki.copy(p2.poz);
        }
      }
      // ikisi de bitti ya da biri bitirdikten 20 sn sonra yarış biter
      const p1 = S.p1Bitti;
      if (p1 != null && S.p2.bitti != null) return bitirParkur(true);
      const ilk = Math.min(p1 != null ? p1 : 1e9, S.p2.bitti != null ? S.p2.bitti : 1e9);
      if (ilk < 1e9 && simdi() - S.t0 > ilk + 20) return bitirParkur(true);
    }
  }
  function halkaGecti(t, kacti) {
    const h = S.H[S.sira];
    if (kacti) { S.ceza = (S.ceza || 0) + ZORLUK[S.z].ceza; S.kacan = (S.kacan || 0) + 1; h.mat.color.set('#ff5a4a'); }
    t += S.ceza || 0;   // gösterilen süre cezayı da içerir
    S.bolum.push(t);
    if (S.hayalet && S.hayalet.bolum[S.sira] != null) S.fark = t - S.hayalet.bolum[S.sira];
    S.sira++;
    titret(kolBir(), kacti ? 0.9 : 0.35, kacti ? 0.7 : 0.2, kacti ? 300 : 120);
    const son = S.sira >= S.H.length;
    if (!son && typeof bildir === 'function') bildir(kacti ? `Halkayı ıskaladın: +${ZORLUK[S.z].ceza} s ceza` : h.kopru ? `${({ kopru1: '15 Temmuz Şehitler', kopru2: 'Fatih Sultan Mehmet', kopru3: 'Yavuz Sultan Selim' })[h.kopru]} Köprüsü'nün altından geçtin!` : `Halka ${S.sira}/${S.H.length}`, kacti || h.kopru ? 1600 : 700);
    if (son) {
      S.sure = t;
      if (S.iki) { S.p1Bitti = t; bildir(`1. pilot bitirdi: ${say(t, 1)} s`, 2200); }
      else bitirParkur(true);
    }
  }
  function izKaydet(dt, v) {
    if (!S.basladi) return;
    S.izT -= dt; if (S.izT > 0) return; S.izT += 0.1;
    const t = simdi() - S.t0, r = (x) => Math.round(x * 100) / 100;
    S.iz.push(r(t), r(v[0]), r(v[1]), r(v[2]), Math.round(v[3] * 1000) / 1000, Math.round(v[4] * 1000) / 1000, Math.round(v[5] * 1000) / 1000);
  }

  /* ---------------- İHA: iha.js'in adımını sar ---------------- */
  function ihaSar() {
    if (!window.IHA || IHA._kapismaSarili) return;
    const asil = IHA.adim;
    IHA.adim = function (dt) {
      asil(dt);
      try { if (KP.aktif && S && !S.bitti && S.arac !== 'dron') ihaKare(dt); } catch (e) { if (window.console) console.error(e); }
    };
    IHA._kapismaSarili = true;
  }
  const _r = new THREE.Vector3();
  function ihaKare(dt) {
    const D = IHA._durum(), s = D.s;
    // rüzgâr: havadayken aracı yana sürükler (koridorda zorluğa göre; iniş sınavında basamağa göre)
    if (D.faz === 'ucus' && !s.yerde) {
      let wx = 0, wz = 0;
      if (S.p === 'koridor') { const w = (S.gun ? S.gun.iRuz : ZORLUK[S.z].iRuz) * (1 + 0.5 * Math.sin(simdi() * 0.8)); wx = w * (S.gun ? S.gun.yon[0] : 0.94); wz = w * (S.gun ? S.gun.yon[1] : 0.33); }
      else if (S.p === 'tcg' && S.AN) {
        const B = BASAMAK[S.b], w = B.yan + B.ani * Math.sin(simdi() * 1.3) * Math.sin(simdi() * 0.47 + 1), ps = S.AN.baslik();
        wx = Math.cos(ps) * w; wz = -Math.sin(ps) * w;   // geminin rotasına dik (sancak tarafına doğru)
      }
      s.x += wx * dt; s.z += wz * dt;
    }
    if (S.p === 'tcg') return tcgKare(D, s);
    const p = _r.set(s.x, s.y, s.z);
    if (D.faz === 'ucus' && S.sira < S.H.length) { const r = gecti(S.H[S.sira], S.onceki, p); if (r) halkaGecti(simdi() - S.t0, r === 'kacti'); }
    S.onceki.copy(p);
    izKaydet(dt, [s.x, s.y, s.z, s.psi, s.phi, s.gam]);
    if (D.faz === 'bitti' && !S.bitti) ihaBitti(D);
  }
  function ihaBitti(D) {
    // iha.js kendi sonuç kartını gösterdi (çarpma, denize düşme): parkurun kartıyla değiştir
    const kart = $('ihSonuc'); if (kart) kart.hidden = true;
    const bas = $('ihSonBas') ? $('ihSonBas').textContent : 'Uçuş bitti', metin = $('ihSonMetin') ? $('ihSonMetin').textContent : '';
    S.bitti = true;
    const ok = D.sonuc === 'indi' || D.sonuc === 'gemiye';
    if (S.p === 'tcg' && ok) return;   // başarılı iniş: tcgKare puanlar
    if (S.p === 'tcg') {
      // iha.js'in metinleri pist ve kalkış için; iniş sınavında ne olduğunu kendi sözlerimizle söyleyelim
      const T = {
        dustu: ['Güverte yetmedi', 'Değdikten sonra duramadan güvertenin sonundan düştün. Kıç tarafında, güvertenin ilk üçte birinde değ ve değer değmez gazı tamamen kes (S).'],
        deniz: ['Denize düştün', 'Gemiye varmadan alçaldın. Gemiyi gözünden kaçırma: gaz kısıkken hız düşer, burun aşağıdayken yükseklik hızla gider.'],
        carpti: ['Gemiye çarptın', 'Ada ya da borda gibi yüksek bir yere değdin. Güverte çizgisinin hizasında, adanın solundan yaklaş.'],
        sert: ['Sert iniş', 'Güverteye çok hızlı alçalarak değdin. Son metrelerde burnu hafifçe kaldır, alçalma yavaşlasın.'],
        egri: ['Yamuk iniş', 'Yatarak ya da burun aşağıdayken değdin. Değerken kanatlar düz, burun hafif yukarıda olmalı.'],
        pistdisi: ['Gemiyi kaçırdın', 'Güverte yerine karaya ya da bir yapının üstüne değdin. Rüzgâr seni yana iter: burnunu biraz rüzgâra çevir, gemiyi hep önünde tut.'],
        menzil: ['Gemiden çok uzaklaştın', 'Sınav alanının dışına çıktın. Gemiyi gözden kaçırınca bir tur atıp yeniden arkasından yaklaş.'],
        tekersiz: ['Tekerler kapalıydı', 'İniş takımı toplanmışken güverteye değdin. Yaklaşırken tekerleri aç (A ya da G).'],
      }[D.sonuc];
      return kartGoster(false, T ? T[0] : bas, T ? T[1] : metin, null, [['Basamak', `${S.b + 1}. ${BASAMAK[S.b].ad}`], ['Araç', S.aracAd], ['Süre', say(D.sure, 1) + ' s']]);
    }
    kartGoster(false, bas, `${metin} Parkurda ${S.sira}/${S.H.length} kapı geçmiştin.`, null, [['Geçilen kapı', `${S.sira}/${S.H.length}`], ['Süre', say(D.sure, 1) + ' s']]);
  }

  /* ---------------- TCG Anadolu iniş sınavı ---------------- */
  function tcgBasla(g) {
    const AN = window.IST_DENIZ && IST_DENIZ.anadolu;
    if (!AN) { bildir('TCG Anadolu bu haritada yok', 2500); return; }
    S.b = secim.b; S.AN = AN; g.bekle = true;
    IHA.baslat(S.arac, 'pist');
    const D = IHA._durum(), s = D.s, A = D.A, B = BASAMAK[S.b];
    const lz = AN.serit != null ? AN.serit : 0, w = AN.dunya(-AN.L * 0.5 - B.D, lz);
    s.x = w.x; s.z = w.z; s.y = AN.H + B.h; s.psi = AN.baslik(); s.yerde = false; s.gemi = false; s.gam = -0.04; s.phi = 0;
    s.flap = 2; s.teker = true; s.tk = 0;   // iniş flabı ve teker açık (iha.js v107: flap tutunma hızını düşürür)
    s.V = A.vStall * 1.3; s.gaz = 0.25;   // yaklaşma hızı: tutunma hızının biraz üstü (kısa güvertede durabilmek için)
    S.t0 = simdi(); S.basladi = true; S.havada = true; S.temas = null; S.sonVy = 0;
    bildir(`${A.ad}: TCG Anadolu önünde. Güverte çizgisine hizalan, yavaş ve düz in, sonra gazı kes (S).`, 4200);
  }
  function tcgKare(D, s) {
    const AN = S.AN;
    if (!s.yerde) { S.sonVy = Math.sin(s.gam) * s.V; S.havada = true; }
    else if (S.havada && s.gemi && !S.temas) {   // tekerler güverteye değdi
      const l = AN.yerel(s.x, s.z);
      S.temas = { vy: S.sonVy, lx: l.lx, lz: l.lz, V: s.V };
      S.havada = false;
    }
    if (D.faz === 'bitti' && !S.bitti) {
      ihaBitti(D);
      if (D.sonuc === 'gemiye' && S.temas) tcgPuan(D);
    }
  }
  function tcgPuan(D) {
    const AN = S.AN, T = S.temas, A = D.A, serit = AN.serit != null ? AN.serit : 0;
    const dikey = 40 * sinir(1 - Math.abs(T.vy) / 3.2, 0, 1);
    const sapma = 30 * sinir(1 - Math.abs(T.lz - serit) / (AN.B * 0.5), 0, 1);
    const oran = (T.lx + AN.L * 0.5) / AN.L;   // 0 kıç, 1 baş
    const yer = 30 * sinir(oran <= 0.35 ? 1 : 1 - (oran - 0.35) / 0.4, 0, 1);
    const puan = Math.round(dikey + sapma + yer);
    const y = puan >= 85 ? 3 : puan >= 70 ? 2 : puan >= 50 ? 1 : 0;
    const d = depo(), eskiY = d.yildiz[S.key] || 0, eskiP = d.rekor[S.key];
    if (y > eskiY) d.yildiz[S.key] = y;
    const yeni = eskiP == null || puan > eskiP; if (yeni) d.rekor[S.key] = puan;
    depoYaz(d);
    if (window.KARNE && KARNE.yildizEklendi) KARNE.yildizEklendi();
    if (window.IHA) IHA.basari('parkur:tcg', 'TCG Anadolu iniş sınavı');
    const kmh = (v) => Math.round(Math.abs(v) / A.v * A.seyirKmh);
    const metin = `${A.ad} ile ${S.b + 1}. basamakta (${BASAMAK[S.b].ad}) TCG Anadolu'ya indin: <b>${puan}/100</b> ${yildizYaz(y)}${yeni && eskiP != null ? ' · yeni en iyi puan!' : ''}. `
      + `Değme anında aracın alçalma hızı ileri hızının yalnızca küçük bir parçası olmalı: süzülme açısı tan γ = v_dikey / v_ileri. Kısa güvertede ne kadar erken değersen durmak için o kadar yer kalır.`
      + (y === 0 ? ' Bir yıldız için 50 puan gerekiyor.' : S.b < 3 && y >= 1 && !basamakAcik(S.b + 1) ? '' : S.b < 3 ? ` ${S.b + 2}. basamak açık.` : '');
    const gamma = Math.atan2(Math.abs(T.vy), Math.max(T.V, 0.1)) * 180 / PI;
    kartGoster(true, puan >= 85 ? 'Kusursuz iniş!' : puan >= 70 ? 'Çok iyi iniş' : puan >= 50 ? 'Başarılı iniş' : 'İndin, ama puan düşük', metin,
      `tan γ = v_dikey / v_ileri → γ ≈ ${say(gamma, 1)}°`,
      [['Puan', `${puan}/100`], ['Alçalma hızı', `${say(Math.abs(T.vy) * 10, 1)} m/s (${Math.round(dikey)}/40)`], ['Çizgiden sapma', `${say(Math.abs(T.lz - serit) * 10, 1)} m (${Math.round(sapma)}/30)`], ['Değdiğin yer', `kıçtan %${Math.round(sinir(oran, 0, 1) * 100)} (${Math.round(yer)}/30)`], ['Değme hızı', `${kmh(T.V)} km/s`]]);
  }

  /* ---------------- bitiş ---------------- */
  function kartGoster(basarili, baslik, metin, formul, olcum) {
    const g = gorevD; if (g) g.bitti = true;
    S.bitti = true; sayacGoster('');
    // İHA kapanınca dron İHA'nın son konumunda havada kalır: kart gelene dek fizik çalışmasın (düşüp ikinci bir kart açmasın)
    if (typeof durum !== 'undefined') durum = 'sonuc';
    if (window.IHA && IHA.aktif) IHA.bitir(true);
    if (typeof sesSus === 'function') sesSus();
    setTimeout(() => { if (typeof sonucGoster === 'function') sonucGoster(PARKUR[S.p].ad, baslik, metin, formul, olcum); }, 400);
  }
  function bitirParkur(basarili) {
    if (S.bitti) return;
    S.bitti = true;
    if (S.arac !== 'dron') {   // İHA koridoru: bitir() dronun ölçümlerini yazar; parkurun kartı burada
      const r = sonucMetni();
      if (window.IHA) IHA.basari('parkur:' + S.p, PARKUR[S.p].ad);
      return kartGoster(true, r.baslik, r.metin, r.formul, r.olcum);
    }
    if (typeof bitir === 'function') bitir(basarili);
  }
  function kaydet(t) {
    const d = depo(), h = S.hedef, y = !h ? 1 : t <= h.altin ? 3 : t <= h.gumus ? 2 : 1;
    if (S.gun) {   // günün görevi: yalnız bugünün rekoru ve seri
      const g = d.gunluk || {}, T = S.gun.tarih, bugunMu = g.tarih === T;
      const eski = bugunMu ? g.rekor : undefined, eskiY = bugunMu ? g.yildiz || 0 : 0;
      const yeni = !(gorevD && gorevD.hile) && (eski == null || t < eski);
      if (g.sonGun !== T) g.seri = g.sonGun === oncekiGun(T) ? (g.seri || 0) + 1 : 1;
      if (!bugunMu) { delete g.rekor; g.yildiz = 0; }   // yeni gün: dünün rekoru bugüne taşınmaz
      g.sonGun = T; g.tarih = T; g.yildiz = Math.max(eskiY, y); if (yeni) g.rekor = t;
      d.gunluk = g; depoYaz(d);
      if (yeni) izYaz('gunluk', { t, iz: S.iz, bolum: S.bolum, tarih: T, arac: S.arac });
      return { y, yeni, eski, seri: g.seri };
    }
    const eskiY = d.yildiz[S.key] || 0, eski = d.rekor[S.key];
    if (y > eskiY) d.yildiz[S.key] = y;
    const yeni = !(gorevD && gorevD.hile) && (eski == null || t < eski);
    if (yeni) { d.rekor[S.key] = t; izYaz(S.key, { t, iz: S.iz, bolum: S.bolum }); }
    depoYaz(d);
    if (window.KARNE && KARNE.yildizEklendi) KARNE.yildizEklendi();   // Pilot Karnesi: lisans yükseldiyse haber ver
    return { y, yeni, eski };
  }
  function sonucMetni() {
    const P = PARKUR[S.p], olcum = [];
    let baslik, metin, formul;
    if (S.iki) {
      const t1 = S.p1Bitti, t2 = S.p2.bitti;
      const k = t1 != null && (t2 == null || t1 < t2) ? 1 : t2 != null ? 2 : 0;
      baslik = k === 1 ? '1. pilot kazandı!' : k === 2 ? '2. pilot kazandı!' : 'Yarış bitti';
      metin = `${P.ad}: ${t1 != null ? `1. pilot <b>${say(t1, 1)} s</b>` : '1. pilot bitiremedi'} · ${t2 != null ? `2. pilot <b>${say(t2, 1)} s</b>` : '2. pilot bitiremedi'}. `
        + (t1 != null && t2 != null ? `Fark ${say(Math.abs(t1 - t2), 1)} s. ` : '')
        + 'Halkayı merkezinden geçmek için virajı halkadan önce başlat: hızlı dron daha geniş döner (r = v² / (g·tan θ)).';
      if (t1 != null) { const r = kaydet(t1); olcum.push(['1. pilotun yıldızı', yildizYaz(r.y)]); }
      olcum.push(['1. pilot', t1 != null ? say(t1, 1) + ' s' : `${S.sira}/${S.H.length} halka`], ['2. pilot', t2 != null ? say(t2, 1) + ' s' : `${S.p2.sira}/${S.H.length} halka`]);
      formul = 'r = v² / (g · tan θ)';
      return { baslik, metin, formul, olcum };
    }
    const t = S.sure, r = kaydet(t), h = S.hedef;
    baslik = S.gun ? `Günün Görevi tamam ${yildizYaz(r.y)}` : r.yeni && r.eski != null ? 'Yeni rekor! ' + yildizYaz(r.y) : `${P.ad} tamam ${yildizYaz(r.y)}`;
    metin = `${S.H.length} halkalık parkuru <b>${say(t, 1)} s</b>'de bitirdin${r.eski != null ? ` (önceki en iyi ${say(r.eski, 1)} s)` : ''}. `;
    if (S.kacan) metin += `${S.kacan} halkayı ıskaladın, süreye ${say(S.ceza, 0)} s ceza eklendi. `;
    if (h) metin += r.y === 3 ? 'Altın süreyi geçtin! ' : r.y === 2 ? `Altın için ${say(t - h.altin, 1)} s daha hızlı olmalısın. ` : `Gümüş için ${say(t - h.gumus, 1)} s daha hızlı olmalısın. `;
    if (S.arac === 'dron' && h) {
      metin += `Dronun ne kadar eğilirse o kadar hızlı gider: eğim büyüdükçe itkinin yatay payı artar ve hava direncini daha yüksek hızda dengeler. Bu dronla ${h.a2}° eğimde denge hızı yaklaşık <b>${say(h.v2, 1)} m/s</b>, ${h.a3}° eğimde <b>${say(h.v3, 1)} m/s</b>.`;
      formul = `W·tan θ = ½·ρ·C_dA·v² + k·m·v   →   θ = ${h.a3}°: v ≈ ${say(h.v3, 1)} m/s`;
    } else if (h) {
      const ort = h.L / t, A = IHA.ARAC[S.arac];
      metin += `Ortalama hızın maketin ölçeğinde ${say(ort, 1)} m/s, gerçek boyutta yaklaşık <b>${Math.round(ort / A.v * A.seyirKmh)} km/s</b>. Sabit kanatlı araç dönmek için yatar: yatış açısı φ büyüdükçe dönüş yarıçapı küçülür.`;
      formul = 'r = v² / (g · tan φ)';
      olcum.push(['Araç', A.ad]);
    }
    if (S.gun) { metin = `Günün Görevi (${S.gun.yonAd} esen rüzgârda): ` + metin + ` Seri: <b>${r.seri} gün</b> üst üste. Yarın yeni rüzgârla yeni görev.`; olcum.push(['Seri', r.seri + ' gün']); }
    olcum.push(['Süre', say(t, 1) + ' s'], ['Yıldız', yildizYaz(r.y)]);
    if (S.kacan) olcum.push(['Iskalanan halka', `${S.kacan} (+${say(S.ceza, 0)} s)`]);
    if (h) olcum.push(['Gümüş / altın', `${say(h.gumus, 0)} / ${say(h.altin, 0)} s`]);
    if (S.hayalet && S.hayalet.t) olcum.push(['Hayalet', say(S.hayalet.t, 1) + ' s']);
    return { baslik, metin, formul, olcum };
  }

  /* ---------------- panelde oyun kolu ---------------- */
  let kolOnce = [];
  function kolPanel() {
    const gp = kolBir(); if (!gp || gp.mapping !== 'standard') return;
    const bas = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), yeni = (i) => bas(i) && !kolOnce[i];
    if (yeni(0)) { const b = $('kpBasla'); if (b && !b.disabled) baslaTik(); }
    if (yeni(12) || yeni(13)) { secim.gun = false; const i = SIRA_P.indexOf(secim.p); secim.p = SIRA_P[(i + (yeni(13) ? 1 : 2)) % 3]; panelYaz(); }
    if (yeni(14) || yeni(15)) {
      if (secim.gun) { /* günün görevinde zorluk sabit */ }
      else if (secim.p === 'tcg') { let b = secim.b + (yeni(15) ? 1 : -1); b = sinir(b, 0, 3); if (basamakAcik(b)) secim.b = b; }
      else { const i = SIRA_Z.indexOf(secim.z); secim.z = SIRA_Z[sinir(i + (yeni(15) ? 1 : -1), 0, 2)]; }
      panelYaz();
    }
    kolOnce = gp.buttons.map((b) => b.pressed);
  }

  /* ---------------- görev kancaları ---------------- */
  const gorev = {
    kart: { ad: 'Parkurlar ve kapışma', kisa: 'Üç parkur: Boğaz köprülerinin altından halka yarışı (iki kolla kafa kafaya da), İHA ile Boğaz hız koridoru ve TCG Anadolu iniş sınavı. Yıldızlar, rekorlar, hayalet.', ders: 'Eğim, hız ve dönüş yarıçapı' },
    kur(g) { g.ruzgarHiz = 0; g.bekle = true; return null; },
    basla(g) {
      ihaSar();
      temizle();
      g.bekle = true;
      if (!IST()) { bildir('Parkurlar Maket İstanbul haritasında', 2500); return; }
      panelAc();
    },
    hud(g) {
      if (!S) return { hedef: 'Bir parkur seç.', ek: '' };
      if (S.geriSay != null) return { hedef: 'Hazır ol!', ek: '' };
      const P = PARKUR[S.p];
      if (!S.H) return { hedef: 'TCG Anadolu\'nun güvertesine yavaş ve düz in.', ek: `${P.ad} · ${S.b + 1}. basamak` };
      return { hedef: S.sira < S.H.length ? (S.H[S.sira].kopru ? 'Köprünün altındaki turuncu halkadan geç.' : 'Turuncu halkadan geç, sıradakine yönel.') : 'Bitti!', ek: `${P.ad} · ${ZORLUK[S.z] ? ZORLUK[S.z].ad : ''}` + (S.rekor != null ? ` · Rekor <b>${say(S.rekor, 1)} s</b>` : '') };
    },
    bitir(g, olcum) {
      if (!S) return {};
      const r = sonucMetni();
      olcum.splice(0, olcum.length, ...r.olcum);
      if (window.IHA) IHA.basari('parkur:' + S.p, PARKUR[S.p].ad);
      return { baslik: r.baslik, metin: r.metin, formul: r.formul };
    },
    kapat() { panelKapat(); temizle(); },
  };
  // "Tekrar" düğmesi baslat()'ı doğrudan çağırır (kapat çağrılmaz): her yeni uçuşta önceki parkurun izleri burada silinir
  function temizle() {
    sayacGoster('');
    if (bant) bant.hidden = true;
    if (dusAsil) { window.dus = dusAsil; dusAsil = null; }
    if (S && S.arac !== 'dron' && window.IHA && IHA.aktif) IHA.bitir(true);
    if (S && S.hayalet && S.hayalet.model && S.hayalet.model.parent) S.hayalet.model.parent.remove(S.hayalet.model);
    S = null; KP.aktif = false;
  }
  KP._durum = () => S;
  KP._secim = (s) => { if (s) Object.assign(secim, s); return secim; };
  KP._basla = baslaTik;
  window.EK_GOREVLER = Object.assign(window.EK_GOREVLER || {}, { parkur: gorev });
  ihaSar();
  requestAnimationFrame(kare);
})();
