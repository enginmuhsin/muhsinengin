/* İki pilot: aynı ekranda iki dron, iki oyun kolu.
   Benzetme: aynı sınıfta iki öğrenci, iki kumanda, tek gökyüzü. Ekran ikiye bölünür; her yarı bir pilotun
   "kendi gözü"dür. Fizik aynıdır: ikinci dron da aynı fizikAdim() ile uçar. Bunun için her karede bir anlığına
   sahneye ikinci pilot "oturur" (uc, girdi onunkiyle değiştirilir), adımlar atılır, sonra yer eski sahibine geri verilir.
   Görev, puan ve sonuç ekranı 1. pilotundur; 2. pilot serbest uçar, düşerse 3 saniyede başlangıçta yeniden doğar.
   Kol eşleme: iki kol takılıysa 1. kol 1. pilotun, 2. kol 2. pilotun. Tek kol takılıysa 1. pilot dokunmatik/klavye,
   kol 2. pilotun. index.html'deki genel değişkenleri ve fonksiyonları kullanır. */
(() => {
  'use strict';
  const ANAHTAR = 'ucus-iki-pilot';
  let acik = !!(oku(ANAHTAR) || {}).acik;
  const body = document.body;

  /* ---------- kol eşleme ---------- */
  const kollarListe = () => (navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected).sort((a, b) => a.index - b.index) : []);
  const kol1 = () => { const k = kollarListe(); return k.length >= 2 ? k[0] : null; };
  const kol2 = () => { const k = kollarListe(); return k.length >= 2 ? k[1] : (k[0] || null); };

  /* ---------- durum ---------- */
  const P = { u: null, sahip: null, model: null, perv: null, birikim: 0, yeniden: 0, basla: null, girdi: { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 }, A: false, hak: null, hud: 0 };
  const kamera2 = new THREE.PerspectiveCamera(62, 1, 0.02, kamera.far);
  const kam2Poz = new THREE.Vector3(), kam2Hedef = new THREE.Vector3();
  const leke2 = leke.clone(); leke2.material = leke.material.clone(); leke2.visible = false; sahne.add(leke2);

  const aktif = () => acik && !!uc && (durum === 'ucus' || durum === 'sonuc') && !(window.GEZINTI && GEZINTI.aktif);

  function yeniDurum(poz, yaw) {
    return {
      poz: poz.clone(), hiz: new THREE.Vector3(), onceki: poz.clone(),
      roll: 0, pitch: 0, yaw, rRoll: 0, rPitch: 0,
      gazK: 0, gaz: 0, soc: 1, Vh: Voc(1), I: 0, T: 0, ruzgar: new THREE.Vector3(),
      yerde: true, integ: 0, zaman: 0, dustu: false, pervaneAci: 0, enkaz: null, inisHizi: 0, maksIrt: 0,
      hRoll: 0, hPitch: 0, iRoll: 0, iPitch: 0, tauRoll: 0, tauPitch: 0,
      hak: KORUMA_HAK(), darbeBekle: 0, pid: ayar.denge === 'pid' ? pidKazanc() : null, ikinci: true,
    };
  }
  // 1. pilotun sağına, aynı yöne bakan bir başlangıç noktası (zemin yüksekliği orada ölçülür)
  function baslangic() {
    const u = uc, yan = Math.max(1.4, fz.kol * 8);
    const x = u.poz.x + Math.cos(u.yaw) * yan, z = u.poz.z - Math.sin(u.yaw) * yan;
    const y = zeminY(x, z, u.poz.y + 0.5) + fz.ayak;
    return { poz: new THREE.Vector3(x, y, z), yaw: u.yaw };
  }
  function modelKur() {
    if (P.model) { gorevGrubu.remove(P.model); sahne.remove(P.model); }
    // aynı tasarım, başka renk ve 2 numara: hangisinin kimin olduğu uzaktan bile belli olsun
    const { m, p } = dronModeli({ ...ayar.tasarim, gRenk: 3, gVurgu: 5, gLed: 4, gNo: 2 });
    sahne.add(m); P.model = m; P.perv = p;
  }
  function kur() {
    P.sahip = uc; P.basla = baslangic(); P.u = yeniDurum(P.basla.poz, P.basla.yaw);
    P.birikim = 0; P.yeniden = 0; P.hak = P.u.hak; P.girdi = { gaz: 0, tirman: 0, yaw: 0, pitch: 0, roll: 0 };
    modelKur(); kam2Ani = true;
    p2Mesaj(kol2() ? '2. pilot hazır · A/✕ ile kalk' : '2. pilot için oyun kolu tak', 2200);
  }

  /* ---------- 2. pilotun girdisi ---------- */
  function girdi2() {
    const gp = kol2(), gi = P.girdi, u = P.u;
    if (!gp || gp.axes.length < 4) { gi.roll = gi.pitch = gi.yaw = gi.tirman = 0; return; }
    const ol = (v) => (Math.abs(v) < 0.08 ? 0 : v), a = gp.axes.map(ol);
    gi.yaw = a[0]; gi.roll = a[2]; gi.pitch = -a[3];
    if (ayar.mod === 'normal') gi.gaz = sinirla((-gp.axes[1] + 1) / 2, 0, 1); else gi.tirman = -a[1];
    const A = !!(gp.mapping === 'standard' && gp.buttons[0] && gp.buttons[0].pressed);
    if (A && !P.A && !u.dustu) {
      if (u.oto && u.oto.faz === 'inis') u.oto = null;
      else if (u.yerde) { u.oto = { faz: 'arm', t: 0, hedefY: u.poz.y + OTO_IRTIFA, gpKilit: true }; p2Mesaj('Motorlar çalıştı · otomatik kalkış', 1400); }
      else { u.oto = { faz: 'inis', t: 0, gpKilit: false }; p2Mesaj('Otomatik iniş', 1200); }
    }
    P.A = A;
    if (u.oto) {
      const o = u.oto, kipir = a.some((v) => Math.abs(v) > 0.3);
      if (o.gpKilit && !kipir) o.gpKilit = false;
      if (o.faz === 'arm' || o.faz === 'kalkis') { gi.roll = gi.pitch = gi.yaw = gi.tirman = 0; }
      else if (kipir && !o.gpKilit) { u.oto = null; p2Mesaj('Kontrol sende', 1000); }
      else if (o.faz === 'inis') gi.tirman = 0;
      if (u.oto && ayar.mod === 'normal') gi.gaz = u.gazK;
    }
  }

  /* ---------- yer değiştirme: 2. pilot bir anlığına "uc" olur ---------- */
  function p2Dus(neden) {
    const u = uc; u.dustu = true; u.gaz = 0; u.gazK = 0; u.oto = null;
    P.yeniden = 3;
    const ad = { sert: 'sert indi', yan: 'yan yattı', engel: 'çarptı', su: 'denize düştü', kararsiz: 'dengeyi kaybetti', batarya: 'bataryası bitti' }[neden] || 'düştü';
    p2Mesaj(`2. pilot ${ad} · 3 sn sonra yeniden`, 2600);
    titret(kol2(), 0.8, 1, 450);
  }
  function p2Adim(dt) {
    const k = { uc, gorevAdim: window.gorevAdim, dus: window.dus, bildir: window.bildir, sesSus: window.sesSus, enkazBaslat: window.enkazBaslat, zeminAd };
    const g0 = { ...girdi };
    uc = P.u; Object.assign(girdi, P.girdi);
    window.gorevAdim = () => {}; window.dus = p2Dus; window.bildir = p2Mesaj; window.sesSus = () => {}; window.enkazBaslat = () => {};
    try {
      P.birikim += dt;
      while (P.birikim >= ADIM) { fizikAdim(ADIM); sinirUygula(ADIM); P.birikim -= ADIM; if (uc.dustu) break; }
      if (uc.soc <= 0 && !uc.dustu) p2Dus('batarya');
    } finally {
      Object.assign(P.girdi, { gaz: girdi.gaz });
      uc = k.uc; Object.assign(girdi, g0);
      window.gorevAdim = k.gorevAdim; window.dus = k.dus; window.bildir = k.bildir; window.sesSus = k.sesSus; window.enkazBaslat = k.enkazBaslat;
      zeminAd = k.zeminAd;
    }
  }
  // iki dron birbirine değerse: pervaneler çarpışmasın diye yumuşakça itişirler
  function carpisma() {
    const a = uc, b = P.u; if (a.dustu || b.dustu) return;
    const r = 2 * (fz.kol + fz.t.pervaneCap * 0.0254 / 2), d = _fark.subVectors(b.poz, a.poz), L = d.length();
    if (L >= r || L < 1e-6) return;
    d.multiplyScalar(1 / L); const pen = (r - L) / 2;
    a.poz.addScaledVector(d, -pen); b.poz.addScaledVector(d, pen);
    const vn = _fark2.subVectors(b.hiz, a.hiz).dot(d);
    if (vn < 0) { a.hiz.addScaledVector(d, vn * 0.6); b.hiz.addScaledVector(d, -vn * 0.6); }
    if (performance.now() - P.dokunus > 1500) { P.dokunus = performance.now(); bildir('Dronlar birbirine değdi: arayı aç!', 1200); }
  }
  const _fark = new THREE.Vector3(), _fark2 = new THREE.Vector3(); P.dokunus = 0;

  /* ---------- çizim ---------- */
  let kam2Ani = true;
  function p2Ciz(dt) {
    const u = P.u, m = P.model;
    m.visible = true;
    m.position.copy(u.poz); m.position.y -= fz.ayak * 0.2;
    if (u.dustu) { u.roll += dt * 3; u.poz.y = Math.max(zeminY(u.poz.x, u.poz.z, u.poz.y) + fz.ayak * 0.3, u.poz.y - dt * 4); }
    _e.set(-u.pitch, u.yaw, -u.roll, 'YXZ'); m.quaternion.setFromEuler(_e);
    const devir = u.dustu ? 0 : (u.gaz > 0.01 || !u.yerde ? Math.max(u.gaz, 0.15) : 0.06);
    P.perv.forEach((p) => { p.rotation.y += p.userData.yon * devir * 70 * dt; if (p.userData.disk) p.userData.disk.material.opacity = sinirla((devir - 0.1) * 0.5, 0, 0.32); });
    const zy = zeminY(u.poz.x, u.poz.z, u.poz.y), h = Math.max(0, u.poz.y - zy), s = fz.kol * 1.3 * (1 + h * 0.08);
    leke2.visible = true; leke2.scale.set(s, s, s); leke2.position.set(u.poz.x, zy + 0.012, u.poz.z); leke2.material.opacity = 0.32 / (1 + h * 0.25);
    // takip kamerası (1. pilotunkiyle aynı ölçüler)
    const p = u.poz, d = 0.6 + fz.kol * 7, hk = 0.22 + fz.kol * 2.4;
    kam2Poz.set(p.x + Math.sin(u.yaw) * d, Math.max(p.y + hk, 0.25), p.z + Math.cos(u.yaw) * d);
    kameraEngel(p, kam2Poz);
    const k = kam2Ani ? 1 : 1 - Math.exp(-dt * 5);
    kamera2.position.lerp(kam2Poz, k);
    kam2Hedef.lerp(_fark2.set(p.x - Math.sin(u.yaw) * 2, p.y + hk * 0.15, p.z - Math.cos(u.yaw) * 2), kam2Ani ? 1 : 1 - Math.exp(-dt * 8));
    kamera2.lookAt(kam2Hedef); kam2Ani = false;
  }

  /* ---------- HUD ---------- */
  const css = document.createElement('style');
  css.textContent = `
#ikiAyrac,#p2Hud,#p2Bildirim,#p1Etiket{display:none}
body.ikiPilot #ikiAyrac{display:block;position:fixed;top:0;bottom:0;left:50%;width:4px;margin-left:-2px;background:var(--gece,#0c1415);z-index:9;pointer-events:none}
body.ikiPilot #p1Etiket,body.ikiPilot #p2Hud{display:block;position:absolute;z-index:11;pointer-events:none;background:var(--gece,#0c1415);color:#fff;font:600 13px/1.4 var(--f-govde,system-ui)}
body.ikiPilot #p1Etiket{left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));padding:4px 10px;border-left:4px solid var(--itki,#ffb04a)}
body.ikiPilot #p2Hud{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));padding:9px 13px;border-left:4px solid #3d8bff;min-width:170px}
#p2Hud b{color:#9fc4ff;letter-spacing:.1em;font-size:11px;display:block;margin-bottom:3px}
#p2Hud span{display:flex;justify-content:space-between;gap:14px;font-weight:500}
body.ikiPilot #p2Bildirim{display:block;position:absolute;left:75%;top:38%;transform:translate(-50%,-50%);font-family:var(--f-baslik,inherit);font-weight:800;font-size:clamp(18px,2.6vw,28px);text-shadow:0 2px 12px rgba(0,0,0,.55);opacity:0;transition:opacity .25s;text-align:center;white-space:nowrap;pointer-events:none;color:#fff}
body.ikiPilot #p2Bildirim.goster{opacity:1}
body.ikiPilot #bildirim{left:25%;font-size:clamp(18px,2.6vw,28px)}
body.ikiPilot #ok{left:25%}
body.ikiPilot #telem{right:auto;left:calc(12px + env(safe-area-inset-left,0px));top:calc(118px + env(safe-area-inset-top,0px));bottom:auto;transform:none}
body.ikiPilot #gazG{top:auto;bottom:calc(52px + env(safe-area-inset-bottom,0px));transform:none}
/* 1. pilotun dokunmatik kolları sol yarıda; iki oyun kolu takılıysa dokunmatik kollar gizlenir */
body.ikiPilot #hud{--kx:25vw!important}
body.ikiPilot:not(.bitisik) #kolSag{right:calc(50% + 22px)}
body.ikiPilot.ikiKol .kol,body.ikiPilot.ikiKol #kolTasi{display:none!important}
body.ikiPilot #fizikP{display:none}
#ikiNot{font-size:12.5px;color:var(--soluk);margin:4px 0 0;line-height:1.45}
`;
  document.head.append(css);
  const hud = $('hud');
  const ayrac = document.createElement('div'); ayrac.id = 'ikiAyrac'; hud.append(ayrac);
  const p1e = document.createElement('div'); p1e.id = 'p1Etiket'; p1e.textContent = '1. PİLOT'; hud.append(p1e);
  const p2h = document.createElement('div'); p2h.id = 'p2Hud'; hud.append(p2h);
  const p2b = document.createElement('div'); p2b.id = 'p2Bildirim'; p2b.setAttribute('aria-live', 'polite'); hud.append(p2b);
  let p2bZaman = 0;
  function p2Mesaj(m, ms = 1200) { p2b.textContent = m; p2b.classList.add('goster'); p2bZaman = performance.now() + ms; }
  function hudYaz(dt) {
    if (performance.now() > p2bZaman) p2b.classList.remove('goster');
    P.hud += dt; if (P.hud < 0.12) return; P.hud = 0;
    const u = P.u, hz = Math.hypot(u.hiz.x, u.hiz.y, u.hiz.z) * 3.6, zy = zeminY(u.poz.x, u.poz.z, u.poz.y);
    const kh = KORUMA_HAK();
    p2h.innerHTML = `<b>2. PİLOT${kol2() ? '' : ' · KOL YOK'}</b><span>İrtifa <i>${tr(Math.max(0, u.poz.y - zy - fz.ayak), 1)} m</i></span><span>Hız <i>${tr(hz, 0)} km/sa</i></span>` +
      `<span>Batarya <i>%${tr(Math.max(0, u.soc) * 100, 0)}</i></span><span>Koruma <i>${'■'.repeat(Math.max(0, u.hak)) + '□'.repeat(Math.max(0, kh - u.hak))}</i></span>`;
  }

  function titret(gp, zayif, guclu, ms) {
    const v = gp && gp.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, weakMagnitude: zayif, strongMagnitude: guclu }).catch(() => {});
  }

  /* ---------- kare adımı: dongu() 1. pilotun fiziğinden sonra çağırır ---------- */
  let oncekiAktif = false;
  function adim(dt) {
    const ak = aktif();
    body.classList.toggle('ikiPilot', ak); body.classList.toggle('ikiKol', ak && !!kol1());
    if (!ak) { if (oncekiAktif) { gizle(); boyutla(); } oncekiAktif = false; return; }
    if (!oncekiAktif || P.sahip !== uc || !P.u) kur();
    oncekiAktif = true;
    if (durum === 'ucus') {
      if (P.yeniden > 0) { P.yeniden -= dt; if (P.yeniden <= 0) { const b = baslangic(); P.u = yeniDurum(b.poz, b.yaw); P.hak = P.u.hak; kam2Ani = true; p2Mesaj('2. pilot yeniden hazır', 1200); } }
      else if (!P.u.dustu) {
        girdi2(); p2Adim(dt); carpisma();
        if (P.hak !== null && P.u.hak < P.hak) titret(kol2(), 0.5, 0.4, 220);
        P.hak = P.u.hak;
      }
      hudYaz(dt);
    }
    p2Ciz(dt);
    // 1. pilotun kamerası ekranın sol yarısına göre (kameraGuncelle bundan sonra çalışır)
    const w = innerWidth / 2, h = innerHeight;
    kamera.aspect = w / h; kamera2.aspect = w / h; kamera2.fov = 62; kamera2.updateProjectionMatrix();
  }
  function gizle() { if (P.model) P.model.visible = false; leke2.visible = false; body.classList.remove('ikiPilot', 'ikiKol'); }

  // bölünmüş ekran: sol yarı 1. pilot, sağ yarı 2. pilot. true dönerse tam ekran çizimi atlanır.
  function ciz() {
    if (!oncekiAktif || !aktif() || !P.model) {
      if (oncekiAktif && durum === 'menu') { gizle(); oncekiAktif = false; boyutla(); }   // menüde tam ekran önizleme
      return false;
    }
    const w = innerWidth, h = innerHeight, yw = Math.floor(w / 2);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, yw, h); renderer.setScissor(0, 0, yw, h);
    renderer.render(sahne, kamera);
    const gk = gokKure && gokKure.position.clone(), yk = yildizlar && yildizlar.position.clone();
    if (gokKure) gokKure.position.copy(kamera2.position); if (yildizlar) yildizlar.position.copy(kamera2.position);
    renderer.setViewport(yw, 0, w - yw, h); renderer.setScissor(yw, 0, w - yw, h);
    renderer.render(sahne, kamera2);
    if (gk) gokKure.position.copy(gk); if (yk) yildizlar.position.copy(yk);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
    return true;
  }

  /* ---------- menü: "Pilot" seçimi ---------- */
  const yer = document.querySelector('[data-tahta]') ? document.querySelector('[data-tahta]').closest('.secim') : (document.querySelector('[data-zaman]') || {}).closest && document.querySelector('[data-zaman]').closest('.secim');
  const kolNot = document.createElement('p'); kolNot.id = 'ikiNot';
  function notYaz() {
    const n = kollarListe().length;
    kolNot.textContent = !acik ? 'İki pilot: iki öğrenci aynı ekranda, iki dronla uçar (ekran ikiye bölünür).'
      : n >= 2 ? `İki kol takılı: 1. kol 1. pilotun (sol yarı), 2. kol 2. pilotun (sağ yarı).`
      : n === 1 ? 'Bir kol takılı: kol 2. pilotun (sağ yarı); 1. pilot dokunmatik kollarla ya da klavyeyle uçar. İkinci kolu takıp bir tuşuna bas.'
      : '2. pilot için oyun kolu tak ve bir tuşuna bas. Görev ve puan 1. pilotundur; 2. pilot serbest uçar.';
  }
  if (yer) {
    const s = document.createElement('div');
    s.className = 'secim'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Pilot sayısı');
    s.innerHTML = '<span>Pilot</span><button class="cip" type="button" data-iki="0">Tek pilot</button><button class="cip" type="button" data-iki="1">İki pilot · iki kol</button>';
    let son = yer; while (son.nextElementSibling && son.nextElementSibling.tagName === 'P') son = son.nextElementSibling;   // tahta notlarının altına
    son.after(s, kolNot);
    const isaretle = () => s.querySelectorAll('[data-iki]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.iki === '1') === acik)));
    s.addEventListener('click', (e) => { const b = e.target.closest('[data-iki]'); if (!b) return; acik = b.dataset.iki === '1'; yaz(ANAHTAR, { acik }); isaretle(); notYaz(); });
    isaretle();
  }
  notYaz();
  addEventListener('gamepadconnected', notYaz); addEventListener('gamepaddisconnected', notYaz);

  window.IKI = { get aktif() { return aktif(); }, kol1, kol2, adim, ciz, get pilot2() { return P.u; } };
})();
