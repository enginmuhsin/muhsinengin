/* =====================================================================
   PİLOT OKULU — Kahramankazan haritası (23 Ara 2026, sahibin seçtiği "Pilot Karnesi" paketi)
   Altı kısa alıştırma: her biri 30-60 saniyelik tek bir beceri (asılı kalma, yükseklik basamakları, kare,
   sekiz, rüzgârda hassas iniş, rüzgârda yerinde durma). Her alıştırmada 1-3 yıldız; yıldızlar Pilot Karnesi'ne
   (karne.js) sayılır ve lisansları açar. Kayıt bu cihazda ('pilot-okulu-v1'); isim ya da sıralama yok.

   Alan: kalkış pedinin kuzeyi (x −14…16, z −30…2). Ölçüm (23 Ara 2026): bu alanda yapı ve ağaç yok.
   Halkalar engel değil (çerçeveye değmek dronu düşürmez); içinden geçmek gerekir.
   Ana betikten ÖNCE yüklenir; EK_GOREVLER.pilotokulu kancalarıyla görev listesine girer.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const say = (x, b = 1) => Number(x).toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
  const DEPO = 'pilot-okulu-v1';
  function depo() { try { const d = JSON.parse(localStorage.getItem(DEPO) || 'null'); if (d && d.yildiz) return d; } catch (e) { } return { yildiz: {}, rekor: {}, son: 'askida' }; }
  function depoYaz(d) { try { localStorage.setItem(DEPO, JSON.stringify(d)); } catch (e) { } }
  const yildizYaz = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const SINIR = 75;   // saniye: süre dolunca alıştırma kalır
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* Yıldız sınırları (23 Ara 2026): başsız denemede iyi ayarlı bir otopilotun süresinin ~1,35 katı üç yıldız, ~2 katı iki yıldız
     (askıda 11,2 s · basamak 18 s · kare 14,3 s · sekiz 23,6 s · rüzgâr 10,1 s · hassas iniş 23 cm). */

  /* ---------------- sahne parçaları ---------------- */
  function bolge(c, R, H, renk) {   // asılı kalma silindiri
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    m.position.copy(c); gorevGrubu.add(m);
    for (const dy of [-H / 2, H / 2]) { const k = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: renk })); k.rotation.x = Math.PI / 2; k.position.set(c.x, c.y + dy, c.z); gorevGrubu.add(k); }
    return m;
  }
  function halka(c, n, R) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(R, 0.08, 10, 48), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#000000', roughness: 0.4 }));
    h.position.copy(c); h.lookAt(c.clone().add(n)); gorevGrubu.add(h);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, Math.max(0.2, c.y - R), 6), new THREE.MeshStandardMaterial({ color: '#8a94a3' }));
    d.position.set(c.x, (c.y - R) / 2, c.z); gorevGrubu.add(d);
    return { c, n, R, mesh: h, gecti: false, taraf: null };
  }
  function halkalarKur(noktalar, R, bas) {
    const P = [bas, ...noktalar];
    return noktalar.map((c, i) => {
      const once = P[i], sonra = P[i + 2] || c.clone().add(c.clone().sub(once));
      return halka(c, sonra.clone().sub(once).setY(0).normalize(), R);
    });
  }
  function halkaBoya(L, sira) { L.forEach((h, i) => { h.mesh.material.color.set(i < sira ? '#3ddc97' : i === sira ? '#ffb04a' : '#ffffff'); h.mesh.material.emissive.set(i === sira ? '#5a3300' : '#000000'); }); }
  // halkanın düzleminden geçiş: önce arkasında, sonra önünde; geçerken merkeze uzaklık R'den az
  function gecti(h, p) {
    const d = p.clone().sub(h.c), s = d.dot(h.n);
    const once = h.taraf; h.taraf = s;
    if (once == null || !(once < 0 && s >= 0)) return false;
    const yan = d.clone().addScaledVector(h.n, -s).length();
    return yan < h.R * 0.95;
  }
  function hedefDisk(c) {   // hassas iniş hedefi: iç içe halkalar
    const grup = new THREE.Group(); grup.position.copy(c);
    [[2, '#ffffff'], [0.9, '#ffb04a'], [0.4, '#e2483d']].forEach(([r, renk], i) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.85, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.012 + i * 0.004; grup.add(m);
    });
    gorevGrubu.add(grup); return grup;
  }
  function dikme(x, z, h) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, h, 12), new THREE.MeshStandardMaterial({ color: '#e2483d', roughness: 0.5 }));
    m.position.set(x, h / 2, z); gorevGrubu.add(m);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 12), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    s.position.set(x, h * 0.75, z); gorevGrubu.add(s);
  }
  const pedde = (u, R = 1.2) => Math.hypot(u.poz.x, u.poz.z) < R;
  const durdu = (u) => u.yerde && u.hiz.length() < 0.3;
  const zaman = (t, a3, a2) => (t <= a3 ? 3 : t <= a2 ? 2 : 1);

  /* ---------------- alıştırmalar ---------------- */
  const ALIS = [
    {
      id: 'askida', ad: 'Askıda kal', kisa: 'Pedin üstündeki turuncu silindirin içinde, 3 m yükseklikte 10 saniye kıpırdamadan dur.',
      ders: 'Hover gazı', yildiz3: 15, yildiz2: 22,
      kur(S) { S.c = V(0, 3, 0); S.zon = bolge(S.c, 1.0, 1.2, '#ffb04a'); S.asili = 0; return S.c; },
      kare(S, dt, u) {
        const ic = Math.abs(u.poz.y - S.c.y) < 0.6 && Math.hypot(u.poz.x - S.c.x, u.poz.z - S.c.z) < 1.0;
        S.asili = ic ? S.asili + dt : Math.max(0, S.asili - dt * 0.5);
        S.zon.material.opacity = ic ? 0.34 : 0.16;
        if (ic) { S.gazT = (S.gazT || 0) + u.gaz * dt; S.gazN = (S.gazN || 0) + dt; }
        return S.asili >= 10 ? 'tamam' : null;
      },
      durum: (S) => `Sabit <b>${say(Math.min(10, S.asili), 1)}/10 s</b>`,
      hedef: () => 'Turuncu silindirin içinde kal: gaz ve eğim küçük ve sakin.',
      sonuc(S) {
        const f = fz, g = S.gazN ? S.gazT / S.gazN : 0;
        return { metin: `Dron asılı kalırken itkisi ağırlığına eşitti. Silindirde ortalama gazın <b>%${say(g * 100, 0)}</b>, laboratuvar tahmini <b>%${say(f.hoverGaz * 100, 0)}</b>.`, formul: `hover gazı ≈ √(W / T_maks) = √(${say(f.W, 2)} N / ${say(f.Ttoplam, 1)} N) = ${say(f.hoverGaz, 2)}`, olcum: [['Ortalama gaz', '%' + say(g * 100, 0)]] };
      },
    },
    {
      id: 'basamak', ad: 'Yükseklik basamakları', kisa: '3, 6 ve 9 m yükseklikteki disklerde sırayla 2 saniye dur, sonra pede in.',
      ders: 'Potansiyel enerji E = m·g·h', yildiz3: 24, yildiz2: 34,
      kur(S) { S.h = [3, 6, 9]; S.i = 0; S.bek = 0; S.zon = S.h.map((h) => bolge(V(0, h, 0), 1.3, 0.9, '#7fd8ff')); return V(0, 3, 0); },
      kare(S, dt, u) {
        if (S.i < 3) {
          const ic = Math.abs(u.poz.y - S.h[S.i]) < 0.45 && Math.hypot(u.poz.x, u.poz.z) < 1.3;
          S.bek = ic ? S.bek + dt : 0;
          S.zon.forEach((z, i) => { z.material.opacity = i < S.i ? 0.06 : i === S.i ? (ic ? 0.36 : 0.2) : 0.1; });
          if (S.bek >= 2) { S.i++; S.bek = 0; bildir(S.i < 3 ? `${S.h[S.i - 1]} m tamam · sıradaki ${S.h[S.i]} m` : 'Üç basamak tamam · şimdi pede yavaşça in', 1600); }
          S.hedefN = V(0, S.i < 3 ? S.h[S.i] : 0.5, 0);
          return null;
        }
        S.hedefN = V(0, 0.5, 0);
        return durdu(u) && pedde(u) ? 'tamam' : null;
      },
      durum: (S) => S.i < 3 ? `Basamak <b>${S.i + 1}/3</b> · ${S.h[S.i]} m · <b>${say(S.bek, 1)}/2 s</b>` : 'Pede in',
      hedef: (S) => S.i < 3 ? `Mavi diskte dur: ${S.h[S.i]} m.` : 'Pede yavaşça in.',
      sonuc() {
        const f = fz, E = f.m * 9.81 * 9;
        return { metin: `9 metreye çıkarken dron bataryasından en az <b>${say(E, 0)} J</b> enerjiyi yüksekliğe çevirdi. İnerken bu enerji geri gelmez: pervaneler yine çalışır, enerji ısıya gider.`, formul: `E = m·g·h = ${say(f.m, 3)} kg · 9,81 m/s² · 9 m = ${say(E, 0)} J`, olcum: [['En yüksek basamak', '9 m'], ['Potansiyel enerji', say(E, 0) + ' J']] };
      },
    },
    {
      id: 'kare', ad: 'Kare çiz', kisa: 'Kenarı 14 m olan karenin üç köşesindeki halkalardan geç, sonra pede in.',
      ders: 'Dönüş: hızı kes, yönü çevir', yildiz3: 20, yildiz2: 29,
      kur(S) { S.L = halkalarKur([V(0, 3, -14), V(14, 3, -14), V(14, 3, 0)], 1.1, V(0, 1, 0)); S.i = 0; halkaBoya(S.L, 0); return S.L[0].c; },
      kare(S, dt, u) {
        if (S.i < S.L.length) {
          if (gecti(S.L[S.i], u.poz)) { S.i++; halkaBoya(S.L, S.i); bildir(S.i < S.L.length ? `Köşe ${S.i}/3` : 'Kare tamam · pede in', 900); }
          S.hedefN = S.i < S.L.length ? S.L[S.i].c : V(0, 0.5, 0);
          return null;
        }
        S.hedefN = V(0, 0.5, 0);
        return durdu(u) && pedde(u) ? 'tamam' : null;
      },
      durum: (S) => S.i < S.L.length ? `Köşe <b>${S.i}/3</b>` : 'Pede in',
      hedef: (S) => S.i < S.L.length ? 'Turuncu halkadan geç.' : 'Kalkış pedine in.',
      sonuc(S) { return { metin: `Kare 4 × 14 = 56 m. Her köşede yön 90° değişir: köşeden önce yavaşlarsan dar döner, hızlı girersen geniş savrulursun. Ortalama hızın <b>${say(56 / S.t, 1)} m/s</b>.`, formul: 'ortalama hız = yol / süre = 56 m / ' + say(S.t, 1) + ' s', olcum: [['Ortalama hız', say(56 / S.t, 1) + ' m/s']] }; },
    },
    {
      id: 'sekiz', ad: 'Sekiz çiz', kisa: 'İki kırmızı dikmenin çevresinde 8 çiz: sağdakini saat yönünde, soldakini ters yönde dön.',
      ders: 'Dönüş yarıçapı r = v² / (g·tan θ)', yildiz3: 32, yildiz2: 45,
      kur(S) {
        dikme(7, -20, 5); dikme(-7, -20, 5);
        S.L = halkalarKur([V(0, 3, -12), V(7, 3, -26), V(13, 3, -20), V(7, 3, -14), V(0, 3, -20), V(-7, 3, -26), V(-13, 3, -20), V(-7, 3, -14), V(0, 3, -8)], 1.2, V(0, 1, 0));
        S.i = 0; halkaBoya(S.L, 0); return S.L[0].c;
      },
      kare(S, dt, u) {
        if (S.i < S.L.length && gecti(S.L[S.i], u.poz)) { S.i++; halkaBoya(S.L, S.i); if (S.i < S.L.length) bildir(`Halka ${S.i}/${S.L.length}`, 700); }
        S.hedefN = S.i < S.L.length ? S.L[S.i].c : null;
        return S.i >= S.L.length ? 'tamam' : null;
      },
      durum: (S) => `Halka <b>${S.i}/${S.L.length}</b>`,
      hedef: () => 'Turuncu halkayı izle: dikmelerin çevresinde 8 çiz.',
      sonuc(S) { const v = 9.81 * Math.tan(25 * Math.PI / 180) * 6; return { metin: `Dikmenin çevresindeki çember yaklaşık 6 m yarıçaplı. 25° eğimle bu çemberi en çok <b>${say(Math.sqrt(v), 1)} m/s</b> hızla dönebilirsin; daha hızlı girersen çember büyür ve halkayı kaçırırsın.`, formul: `v = √(r·g·tan θ) = √(6 · 9,81 · tan 25°) = ${say(Math.sqrt(v), 1)} m/s`, olcum: [['Halka', `${S.L.length}/${S.L.length}`]] }; },
    },
    {
      id: 'hassas', ad: 'Rüzgârda hassas iniş', kisa: 'Yan rüzgâr esiyor (3 m/s). 26 m ötedeki hedefin kırmızı merkezine in.',
      ders: 'Rüzgâr sürüklemesi: eğimle karşıla', yildiz3: 0.5, yildiz2: 1.0, uzaklik: true,
      kur(S, g) { S.c = V(14, 0, -22); hedefDisk(S.c); g.ruzgarHiz = 3; g.ruzgarYon = V(1, 0, 0.2).normalize(); S.havada = false; return V(14, 3, -22); },
      kare(S, dt, u) {
        if (!u.yerde) S.havada = true;
        S.d = Math.hypot(u.poz.x - S.c.x, u.poz.z - S.c.z);
        S.hedefN = V(S.c.x, 2, S.c.z);
        if (S.havada && durdu(u) && S.t > 2) return S.d <= 2 ? 'tamam' : 'kacti';
        return null;
      },
      durum: (S) => `Hedefe <b>${say(S.d || 0, 1)} m</b>`,
      hedef: () => 'Hedefin üstüne gel, rüzgâra doğru hafif eğil, yavaşça in.',
      sonuc(S) { return { metin: `Hedefin merkezine <b>${say(S.d * 100, 0)} cm</b> uzağa indin. Rüzgâr dronu sürekli iter; yerinde durmak için rüzgâra doğru eğilip itkinin yatay payını rüzgâra karşı kullanırsın.`, formul: 'tan θ = F_rüzgâr / W', olcum: [] }; },
    },
    {
      id: 'ruzgar', ad: 'Rüzgârda yerinde dur', kisa: 'Değişken, sert rüzgârda (4-6 m/s) mavi silindirin içinde 8 saniye kal.',
      ders: 'Kuvvet dengesi tan θ = F/W', yildiz3: 14, yildiz2: 21,
      kur(S, g) { S.c = V(0, 3.5, -8); S.zon = bolge(S.c, 1.3, 1.4, '#7fd8ff'); S.asili = 0; g.ruzgarHiz = 5; g.ruzgarYon = V(-1, 0, 0.3).normalize(); S.g = g; return S.c; },
      kare(S, dt, u) {
        S.g.ruzgarHiz = 5 + Math.sin(S.t * 0.9) * 0.8 + Math.sin(S.t * 2.3 + 1) * 0.4;
        const ic = Math.abs(u.poz.y - S.c.y) < 0.7 && Math.hypot(u.poz.x - S.c.x, u.poz.z - S.c.z) < 1.3;
        S.asili = ic ? S.asili + dt : Math.max(0, S.asili - dt * 0.5);
        S.zon.material.opacity = ic ? 0.34 : 0.16;
        if (ic) { S.egT = (S.egT || 0) + Math.hypot(u.roll || 0, u.pitch || 0) * dt; S.egN = (S.egN || 0) + dt; }
        return S.asili >= 8 ? 'tamam' : null;
      },
      durum: (S) => `Sabit <b>${say(Math.min(8, S.asili), 1)}/8 s</b> · rüzgâr <b>${say(S.g.ruzgarHiz, 1)} m/s</b>`,
      hedef: () => 'Mavi silindirde kal: rüzgâr seni batıya itiyor, ona doğru eğil.',
      sonuc(S) { const e = S.egN ? S.egT / S.egN * 180 / Math.PI : 0; return { metin: `Rüzgârda yerinde dururken dron ortalama <b>${say(e, 0)}°</b> eğildi. Eğim büyüdükçe itkinin yatay payı artar; rüzgâr sertleşince daha çok eğilmek gerekir.`, formul: 'tan θ = F_rüzgâr / W', olcum: [['Ortalama eğim', say(e, 0) + '°']] }; },
    },
  ];
  const ALIS_ID = ALIS.map((a) => a.id);
  const bul = (id) => ALIS.find((a) => a.id === id) || ALIS[0];

  /* ---------------- panel ---------------- */
  const css = document.createElement('style');
  css.textContent = `
#okPanel{width:min(760px,calc(100% - 24px))}
#okPanel .ok-liste{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
@media (max-width:640px){#okPanel .ok-liste{grid-template-columns:1fr 1fr}}
#okPanel .ok-a{text-align:left;padding:10px 11px;border-radius:10px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.05);color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:3px}
#okPanel .ok-a[aria-pressed="true"]{border-color:var(--itki,#ffb04a);background:rgba(255,176,74,.12)}
#okPanel .ok-a b{font-size:14.5px}
#okPanel .ok-a small{font-size:12.5px;color:var(--soluk,#9fb3c6);line-height:1.4}
#okPanel .ok-y{color:#f2c14e;letter-spacing:2px;font-size:15px}
#okPanel .ok-not{font-size:12.5px;color:#f2d58e;min-height:1em}
#okPanel .ok-ipucu{font-size:12px;opacity:.7}
`;
  document.head.append(css);
  let panel = null, sec = depo().son || 'askida', S = null;
  if (!ALIS_ID.includes(sec)) sec = 'askida';
  function panelKur() {
    if (panel) return;
    panel = document.createElement('div'); panel.id = 'okPanel'; panel.className = 'panel ek-panel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'okBaslik');
    panel.innerHTML = `<h3 id="okBaslik">Pilot okulu</h3>
<p>Kısa alıştırmalar: her biri tek bir beceri. Bitirince bir yıldız, hızlı ya da isabetli olursan iki ya da üç. Yıldızların Pilot Karnesi'ne sayılır.</p>
<div class="ok-liste" id="okListe"></div>
<p class="ok-not" id="okNot"></p>
<div class="ek-dugmeler"><button type="button" class="ana" id="okBasla">Başla</button><button type="button" id="okMenu">Menüye dön</button></div>
<p class="ok-ipucu">Oyun kolu: A başlat · yön tuşları alıştırma seç</p>`;
    $('hud').append(panel);
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a) { sec = b.dataset.a; panelYaz(); }
      else if (b.id === 'okBasla') baslaTik();
      else if (b.id === 'okMenu' && typeof menuyeDon === 'function') menuyeDon();
    });
  }
  function panelYaz() {
    const d = depo();
    $('okListe').innerHTML = ALIS.map((a) => `<button type="button" class="ok-a" data-a="${a.id}" aria-pressed="${a.id === sec}"><b>${a.ad}</b><span class="ok-y" aria-label="${d.yildiz[a.id] || 0} yıldız">${yildizYaz(d.yildiz[a.id] || 0)}</span><small>${a.kisa}</small></button>`).join('');
    const a = bul(sec), rk = d.rekor[a.id];
    $('okNot').textContent = (a.uzaklik ? `Yıldızlar: merkeze ${say(a.yildiz2 * 100, 0)} cm ve ${say(a.yildiz3 * 100, 0)} cm.` : `Yıldızlar: ${a.yildiz2} s ve ${a.yildiz3} s.`)
      + (rk != null ? (a.uzaklik ? ` En iyin ${say(rk * 100, 0)} cm.` : ` Rekorun ${say(rk, 1)} s.`) : '') + ` Ders: ${a.ders}.`;
  }
  function panelAc() { panelKur(); panelYaz(); panel.hidden = false; const b = $('okBasla'); if (b) b.focus(); }
  function panelKapat() { if (panel) panel.hidden = true; }

  function baslaTik() {
    const g = gorevD; if (!g) return;
    const a = bul(sec), d = depo(); d.son = sec; depoYaz(d);
    panelKapat();
    S = { a, t: 0 };
    const ilk = a.kur(S, g);
    g.hedef = ilk ? ilk.clone() : null; g.bekle = false; g.sure = 0;
    bildir(`${a.ad}: ${a.kisa}`, 3600);
  }

  /* ---------------- oyun kolu (panel açıkken) ---------------- */
  let kolOnce = [];
  function kolOku() {
    requestAnimationFrame(kolOku);
    if (!panel || panel.hidden) { kolOnce = []; return; }
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((x) => x && x.connected) : null; if (!gp) return;
    const yeni = (i) => gp.buttons[i] && gp.buttons[i].pressed && !kolOnce[i];
    if (yeni(0)) baslaTik();
    const i = ALIS_ID.indexOf(sec);
    if (yeni(15) || yeni(13)) { sec = ALIS_ID[(i + 1) % ALIS_ID.length]; panelYaz(); }
    if (yeni(14) || yeni(12)) { sec = ALIS_ID[(i + ALIS_ID.length - 1) % ALIS_ID.length]; panelYaz(); }
    kolOnce = gp.buttons.map((b) => b.pressed);
  }
  requestAnimationFrame(kolOku);

  /* ---------------- görev kancaları ---------------- */
  const gorev = {
    kart: { ad: 'Pilot okulu', kisa: 'Altı kısa alıştırma: askıda kal, yükseklik basamakları, kare, sekiz, rüzgârda hassas iniş, rüzgârda yerinde dur. Yıldızlar Pilot Karnesi\'ne sayılır.', ders: 'Hover, enerji, dönüş, kuvvet dengesi' },
    kur(g) { g.ruzgarHiz = 0; g.bekle = true; return null; },
    basla(g) { S = null; g.bekle = true; panelAc(); },
    adim(g, dt) {
      if (!S) return;
      const u = uc; S.t = g.sure;
      const r = S.a.kare(S, dt, u);
      if (S.hedefN !== undefined) g.hedef = S.hedefN ? S.hedefN.clone() : null;
      if (r === 'tamam') { S.sonuc = 'tamam'; bitir(true); }
      else if (r === 'kacti') { S.sonuc = 'kacti'; bitir(false); }
      else if (S.t > SINIR) { S.sonuc = 'sure'; bitir(false); }
    },
    hud(g) {
      if (!S) return { hedef: 'Bir alıştırma seç.', ek: '' };
      return { hedef: S.a.hedef(S), ek: `${S.a.ad} · ${S.a.durum(S)} · <b>${say(Math.min(S.t, SINIR), 0)}/${SINIR} s</b>` };
    },
    bitir(g, olcum, basarili) {
      if (!S) return {};
      const a = S.a, d = depo();
      if (!basarili) {
        return S.sonuc === 'kacti'
          ? { baslik: 'Hedefin dışına indin', metin: `Hedefin merkezinden ${say(S.d, 1)} m uzağa indin; yıldız için 2 metrenin içine inmelisin. Rüzgâra doğru hafif eğilerek hedefin tam üstüne gel, sonra yavaşça alçal.`, formul: null }
          : { baslik: 'Süre doldu', metin: `${a.ad} alıştırması ${SINIR} saniyede bitmedi. Tekrar dene: önce sakin ol, küçük kumanda hareketleriyle başla.`, formul: null };
      }
      const olc = a.uzaklik ? S.d : S.t;
      const y = a.uzaklik ? (olc <= a.yildiz3 ? 3 : olc <= a.yildiz2 ? 2 : 1) : zaman(olc, a.yildiz3, a.yildiz2);
      const eskiY = d.yildiz[a.id] || 0, eskiR = d.rekor[a.id];
      const hile = !!g.hile;
      if (!hile) {
        d.yildiz[a.id] = Math.max(eskiY, y);
        if (eskiR == null || olc < eskiR) d.rekor[a.id] = Math.round(olc * 100) / 100;
        depoYaz(d);
      }
      const r = a.sonuc(S) || {};
      olcum.splice(0, olcum.length, ['Yıldız', yildizYaz(y)], a.uzaklik ? ['Merkeze uzaklık', say(olc * 100, 0) + ' cm'] : ['Süre', say(olc, 1) + ' s'], ...(r.olcum || []));
      if (window.KARNE && KARNE.yildizEklendi) KARNE.yildizEklendi();
      const rekor = !hile && (eskiR == null || olc < eskiR) && eskiR != null;
      return { baslik: (y > eskiY && !hile ? 'Yeni yıldız! ' : rekor ? 'Yeni rekor! ' : '') + `${a.ad}: ${yildizYaz(y)}`, metin: r.metin || '', formul: r.formul || null };
    },
    kapat() { panelKapat(); S = null; },
  };
  window.PILOT_OKULU = { ALIS, depo, _durum: () => S, _sec: (id) => { sec = id; }, _basla: baslaTik };
  window.EK_GOREVLER = Object.assign(window.EK_GOREVLER || {}, { pilotokulu: gorev });
})();
