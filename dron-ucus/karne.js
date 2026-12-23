/* =====================================================================
   PİLOT KARNESİ — dron ve İHA lisans yolu (23 Ara 2026, sahibin seçtiği "Pilot Karnesi" paketi)
   Lisanslar: Çırak → Bronz → Gümüş → Altın → Elmas. Toplanan yıldız bir sonraki lisansı açar.
   Yıldız kaynakları (hepsi bu cihazda, isim ya da sıralama yok):
     • Parkurlar ve kapışma (kapisma.js): Boğaz köprüleri 3 zorluk, hız koridoru 3 zorluk, TCG Anadolu 4 basamak → en çok 30
     • Pilot okulu (pilot-okulu.js, Kahramankazan): 6 alıştırma → en çok 18
     • Gizli altın halkalar (Maket İstanbul, serbest uçuş ve Boğaz keşfi): 9 halka, her biri 1 yıldız → en çok 9
   Araçlar lisansa bağlı: Bronz TB2, Gümüş TB3 (ve gemi inişi), Altın Akıncı, Elmas Kızılelma. Eski İHA pilot belgesiyle
   açılmış araç kapanmaz (iha.js acikMi: lisans YA DA görev basamağı).
   Kozmetik ödüller: lisans boyası (dronun gövde rengi) ve duman izi. Para, reklam ve satın alma yok.
   Karne tek sayfa yazdırılabilir; öğrencinin adı yalnız bu cihazda tutulur.
   Ana betikten ÖNCE yüklenir (iha.js'ten sonra); dronYap'ı yalnız oyuncunun dronu için sarar (boya).
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const oku = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yildizYaz = (n, m = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, m - n));
  const AYAR = 'pilot-karne-v1';
  let ayarOn = null;   // her karede localStorage okumamak için kısa ömürlü kopya
  function ayarOku() { if (!ayarOn) ayarOn = Object.assign({ boya: 'kendi', iz: 'yok', ad: '', sonLisans: 0 }, oku(AYAR) || {}); return Object.assign({}, ayarOn); }
  function ayarYaz(a) { ayarOn = Object.assign({}, a); yaz(AYAR, a); }

  /* ---------------- lisanslar ---------------- */
  const LISANS = [
    { id: 'cirak', ad: 'Çırak', esik: 0, renk: '#9fb3c6', arac: null, yazi: 'Pilot okulunda ve Boğaz köprüleri parkurunda yıldız topla.' },
    { id: 'bronz', ad: 'Bronz', esik: 5, renk: '#cd7f32', arac: 'tb2', yazi: 'Bayraktar TB2 uçurma yetkisi, bronz boya ve beyaz duman izi.' },
    { id: 'gumus', ad: 'Gümüş', esik: 14, renk: '#c9d1db', arac: 'tb3', yazi: 'Bayraktar TB3 ve TCG Anadolu iniş sınavı, gümüş boya ve turuncu duman izi.' },
    { id: 'altin', ad: 'Altın', esik: 26, renk: '#f2c14e', arac: 'akinci', yazi: 'Bayraktar Akıncı, altın boya ve kırmızı-beyaz duman izi.' },
    { id: 'elmas', ad: 'Elmas', esik: 40, renk: '#7fd8ff', arac: 'kizilelma', yazi: 'Bayraktar Kızılelma, elmas boya ve gökkuşağı duman izi.' },
  ];
  const IHA_LISANS = { tb2: 1, tb3: 2, akinci: 3, kizilelma: 4 };
  const IHA_AD = { tb2: 'TB2', tb3: 'TB3', akinci: 'Akıncı', kizilelma: 'Kızılelma' };

  /* ---------------- gizli altın halkalar (Maket İstanbul) ----------------
     Yerler simge yapıların üstünde ya da köprünün altında; yükseklikler yapının tepesinden en az 3 birim yukarıda
     (ölçüm: 23 Ara 2026, ISTANBUL.YER ve KUTULAR). 80 birimden yakına gelince görünür. */
  const GIZLI = [
    { id: 'kizkulesi', yer: 'kizkulesi', y: 10.5, ipucu: 'Denizin ortasındaki kulenin tepesinde.' },
    { id: 'galata', yer: 'galata', y: 22.5, ipucu: 'Hezarfen\'in kalktığı kulenin hemen üstünde.' },
    { id: 'ayasofya', yer: 'ayasofya', y: 19.5, ipucu: 'Bin beş yüz yıllık büyük kubbenin üstünde.' },
    { id: 'beyazit', yer: 'beyazit', y: 29, ipucu: 'Yangın gözcüsünün nöbet tuttuğu kulenin tepesinde.' },
    { id: 'rumelihisari', yer: 'rumelihisari', y: 8, ipucu: 'Boğaz\'ın en dar yerindeki hisarın üstünde.' },
    { id: 'camlica', yer: 'camlicakule', y: 97, ipucu: 'Şehrin en yüksek kulesinin ucunda. Bataryana dikkat!' },
    { id: 'yss', yer: 'kopru3', y: 7, ipucu: 'Karadeniz\'e en yakın köprünün altında, suyun hemen üstünde.' },
    { id: 'haydarpasa', yer: 'haydarpasa', y: 14.5, ipucu: 'Anadolu\'ya giden trenlerin garının çatısında.' },
    { id: 'rumelifeneri', yer: 'rumelifeneri', y: 13.5, ipucu: 'Boğaz\'ın Karadeniz ağzındaki fenerin tepesinde.' },
  ];
  const GIZLI_DEPO = 'gizli-halka-v1';
  const gizliOku = () => Object.assign({ bulunan: {} }, oku(GIZLI_DEPO) || {});

  /* ---------------- yıldız sayımı ---------------- */
  function parkurYildiz() {
    const d = oku('kapisma-v1'), y = (d && d.yildiz) || {}, grup = {};
    for (const k of Object.keys(y)) {
      const [p, z] = k.split('.');
      if (!['bogaz', 'koridor', 'tcg'].includes(p)) continue;   // günün görevi ayrı sayılır
      const g = p + '.' + z; grup[g] = Math.max(grup[g] || 0, +y[k] || 0);
    }
    const tek = (p) => Object.keys(grup).filter((g) => g.startsWith(p + '.')).reduce((s, g) => s + Math.min(3, grup[g]), 0);
    return { bogaz: tek('bogaz'), koridor: tek('koridor'), tcg: tek('tcg') };
  }
  function okulYildiz() { const d = oku('pilot-okulu-v1'), y = (d && d.yildiz) || {}; return Object.values(y).reduce((s, n) => s + Math.min(3, +n || 0), 0); }
  function gizliYildiz() { return Object.keys(gizliOku().bulunan).filter((id) => GIZLI.some((h) => h.id === id)).length; }
  let sayimOn = null, sayimT = 0;
  function sayim() {
    const t = performance.now();
    if (sayimOn && t - sayimT < 1000) return sayimOn;   // izKare ve İHA kilidi sık sorar: saniyede bir say
    sayimT = t; return (sayimOn = say0());
  }
  function say0() {
    const p = parkurYildiz(), o = okulYildiz(), g = gizliYildiz();
    const toplam = p.bogaz + p.koridor + p.tcg + o + g;
    let li = 0; for (let i = 0; i < LISANS.length; i++) if (toplam >= LISANS[i].esik) li = i;
    return { p, o, g, toplam, li, enCok: 30 + 18 + GIZLI.length };
  }

  /* ---------------- rozetler ---------------- */
  function rozetler(s) {
    const b = oku('dron-iha-v1') || { gorev: {}, gemi: {} };
    const zaman = Object.keys(b.gorev || {}).filter((k) => k.startsWith('zaman:')).length;
    const gemi = Object.values(b.gemi || {}).reduce((t, n) => t + (+n || 0), 0);
    const kart = Object.values(oku('dronSim.istanbul.kartlar') || {}).filter((k) => k && k.gordu).length;
    const okul = oku('pilot-okulu-v1'), okul3 = okul && okul.yildiz ? Object.values(okul.yildiz).filter((n) => n >= 3).length : 0;
    const kp = oku('kapisma-v1') || {}, seri = (kp.gunluk && kp.gunluk.seri) || 0;
    return [
      { ad: 'Boğaz Ustası', tamam: s.p.bogaz >= 9, yazi: 'Boğaz köprüleri parkurunda üç zorlukta da üç yıldız', ilerle: `${s.p.bogaz}/9` },
      { ad: 'Gemi Pilotu', tamam: gemi >= 5, yazi: 'TCG Anadolu\'ya 5 iniş', ilerle: `${Math.min(gemi, 5)}/5` },
      { ad: 'Okul Birincisi', tamam: okul3 >= 6, yazi: 'Pilot okulunda bütün alıştırmalarda üç yıldız', ilerle: `${okul3}/6` },
      { ad: 'Hazine Avcısı', tamam: s.g >= GIZLI.length, yazi: 'Bütün gizli altın halkalar', ilerle: `${s.g}/${GIZLI.length}` },
      { ad: 'Kâşif', tamam: kart >= 50, yazi: 'Maket İstanbul\'daki 50 Kâşif kartının hepsi', ilerle: `${Math.min(kart, 50)}/50` },
      { ad: 'Zaman Yolcusu', tamam: zaman >= 8, yazi: '8 zaman yolculuğu', ilerle: `${Math.min(zaman, 8)}/8` },
      { ad: 'Her Gün Pilot', tamam: seri >= 7, yazi: 'Günün Görevi\'ni 7 gün üst üste bitir', ilerle: `${Math.min(seri, 7)}/7` },
    ];
  }

  /* ---------------- kozmetik ---------------- */
  const BOYA = [
    { id: 'kendi', ad: 'Kendi rengin', li: 0 },
    { id: 'bronz', ad: 'Bronz', li: 1, renk: '#b8733a', metal: 0.75, puruz: 0.3 },
    { id: 'gumus', ad: 'Gümüş', li: 2, renk: '#d3dae3', metal: 0.9, puruz: 0.2 },
    { id: 'altin', ad: 'Altın', li: 3, renk: '#e2b23c', metal: 0.95, puruz: 0.18 },
    { id: 'elmas', ad: 'Elmas', li: 4, renk: '#7fd8ff', metal: 0.35, puruz: 0.06 },
  ];
  const IZ = [
    { id: 'yok', ad: 'İz yok', li: 0 },
    { id: 'beyaz', ad: 'Beyaz', li: 1, renk: ['#ffffff'] },
    { id: 'turuncu', ad: 'Turuncu', li: 2, renk: ['#ffb04a'] },
    { id: 'bayrak', ad: 'Kırmızı-beyaz', li: 3, renk: ['#e30a17', '#ffffff'] },
    { id: 'gokkusagi', ad: 'Gökkuşağı', li: 4, renk: ['#ff5a4a', '#ffb04a', '#f2e14e', '#3ddc97', '#4aa8ff', '#9b6bff'] },
  ];
  const secili = (liste, id, li) => { const x = liste.find((o) => o.id === id); return x && x.li <= li ? x : liste[0]; };

  // lisans boyası: dronYap oyuncunun dronunu kurunca gövde ve vurgu rengini (laboratuvarda seçilen) metalik lisans rengine çevir
  function boyaUygula(f) {
    if (typeof dron === 'undefined' || !dron) return;
    const s = sayim(), b = secili(BOYA, ayarOku().boya, s.li); if (b.id === 'kendi') return;
    const GR = window.DronGorunum, t = f && f.t; if (!GR || !t) return;
    // gövde rengi ve vurgu rengi (yarış gövdesinde gövde çoğunlukla karbon, renk vurgularda): ikisi de lisans rengine
    let hedef; try { hedef = [new THREE.Color(GR.sec(GR.renk, t.gRenk, '#e7ecf2')).getHex(), new THREE.Color(GR.sec(GR.vurgu, t.gVurgu, '#e08a1e')).getHex(), 0x262b33]; } catch (e) { return; }   // 0x262b33: parlak karbon gövde plakası
    dron.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || !m.color || m.userData.lisansBoya || !hedef.includes(m.color.getHex())) continue;
        m.color.set(b.renk); if ('metalness' in m) m.metalness = b.metal; if ('roughness' in m) m.roughness = b.puruz;
        m.userData.lisansBoya = true; m.needsUpdate = true;
      }
    });
  }
  function dronSar() {
    if (typeof window.dronYap !== 'function' || window.dronYap.karne) return;
    const asil = window.dronYap;
    const sarili = function (f) { const r = asil.apply(this, arguments); try { if (typeof fz !== 'undefined' && f === fz) boyaUygula(f); } catch (e) { } return r; };
    sarili.karne = true; window.dronYap = sarili;
  }

  // duman izi: dronun arkasından süzülen renkli noktalar
  const IZ_N = 70;   // ~2,3 saniyelik iz: kısa tutulur ki takip kamerasının önünü kapatmasın
  let izDoku = null;
  function yuvarlakDoku() {   // yumuşak kenarlı yuvarlak duman tanesi
    if (izDoku) return izDoku;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    if (x && x.createRadialGradient) { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    izDoku = new THREE.CanvasTexture(c); return izDoku;
  }
  let izObj = null, izBas = 0, izSon = 0;
  function izKur(renkler) {
    if (typeof sahne === 'undefined' || !sahne) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(IZ_N * 3).fill(-9999), 3));
    const col = new Float32Array(IZ_N * 3), c = new THREE.Color();
    for (let i = 0; i < IZ_N; i++) { c.set(renkler[Math.floor(i / 3) % renkler.length]); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, sizeAttenuation: true, map: yuvarlakDoku(), alphaTest: 0.02 });
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 2; sahne.add(p);
    return { p, id: null };
  }
  function izKare() {
    requestAnimationFrame(izKare);
    const ucusta = typeof durum !== 'undefined' && durum === 'ucus' && typeof uc !== 'undefined' && uc && !uc.dustu && !(window.IHA && IHA.aktif);
    const s = ucusta ? sayim() : null, z = s ? secili(IZ, ayarOku().iz, s.li) : null;
    if (!z || z.id === 'yok') { if (izObj) izObj.p.visible = false; return; }
    if (!izObj || izObj.id !== z.id) { if (izObj) { sahne.remove(izObj.p); izObj.p.geometry.dispose(); } izObj = izKur(z.renk); if (!izObj) return; izObj.id = z.id; izBas = 0; }
    izObj.p.visible = true;
    const t = performance.now();
    if (t - izSon < 33 || uc.yerde) return;   // saniyede 30 nokta; yerdeyken iz bırakma
    izSon = t;
    const f = typeof fz !== 'undefined' && fz ? fz : null, k = f ? Math.max(0.08, f.kol) : 0.15;
    izObj.p.material.size = k * 0.9;
    const a = izObj.p.geometry.attributes.position;
    a.setXYZ(izBas, uc.poz.x + (Math.random() - 0.5) * k * 0.5, uc.poz.y - k * 0.3, uc.poz.z + (Math.random() - 0.5) * k * 0.5);
    a.needsUpdate = true; izBas = (izBas + 1) % IZ_N;
  }

  /* ---------------- gizli halkalar ---------------- */
  let gizli = null;   // [{h, mesh, c}]
  function gizliKur() {
    const I = window.ISTANBUL; if (!I || !I.YER || typeof gorevGrubu === 'undefined') return null;
    const bul = gizliOku().bulunan;
    return GIZLI.map((h) => {
      const y = I.YER[h.yer]; if (!y) return null;
      const c = new THREE.Vector3(y.x, h.y, y.z);
      const m = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.16, 12, 48), new THREE.MeshStandardMaterial({ color: '#f2c14e', emissive: '#7a5200', metalness: 0.9, roughness: 0.25 }));
      m.position.copy(c); m.visible = false; m.userData.gizli = true;
      return { h, m, c, bulundu: !!bul[h.id] };
    }).filter(Boolean);
  }
  function gizliKare(dt) {
    const IST = window.ISTANBUL && ISTANBUL.etkin && !ISTANBUL.DONEM;
    const aktif = IST && typeof durum !== 'undefined' && durum === 'ucus' && typeof ayar !== 'undefined' && (ayar.gorev === 'serbest' || ayar.gorev === 'bogaz') && typeof uc !== 'undefined' && uc && !(window.IHA && IHA.aktif);
    if (!aktif) { if (gizli) for (const o of gizli) o.m.visible = false; return; }
    if (!gizli) gizli = gizliKur(); if (!gizli) return;
    for (const o of gizli) {
      if (o.bulundu) { o.m.visible = false; continue; }
      if (o.m.parent !== gorevGrubu) gorevGrubu.add(o.m);   // görev değişince grup temizlenir: geri ekle
      const d = uc.poz.distanceTo(o.c);
      o.m.visible = d < 80; o.m.rotation.y += dt * 1.4;
      if (d < 1.9) {
        o.bulundu = true; o.m.visible = false;
        const g = gizliOku(); g.bulunan[o.h.id] = Date.now(); yaz(GIZLI_DEPO, g);
        const n = gizli.filter((x) => x.bulundu).length;
        if (typeof bildir === 'function') bildir(`Gizli altın halka! ${n}/${GIZLI.length} · Pilot Karnesi'ne 1 yıldız`, 3200);
        yildizEklendi();
      }
    }
  }
  let sonT = 0;
  function kare(t) { requestAnimationFrame(kare); const dt = Math.min(0.1, (t - (sonT || t)) / 1000); sonT = t; try { gizliKare(dt); } catch (e) { } }

  /* ---------------- lisans yükselince ---------------- */
  function yildizEklendi() {
    sayimOn = null;
    const a = ayarOku(), s = sayim();
    if (s.li > (a.sonLisans || 0)) {
      a.sonLisans = s.li; ayarYaz(a);
      const L = LISANS[s.li];
      if (typeof bildir === 'function') setTimeout(() => bildir(`Pilot Karnesi: ${L.ad} lisansı! ${L.yazi}`, 6500), 1200);
    }
    rozetYaz();
  }

  /* ---------------- menü rozeti ve karne paneli ---------------- */
  const css = document.createElement('style');
  css.textContent = `
#krRozet{display:flex;align-items:center;gap:12px;margin-top:14px;padding:10px 12px;border:1px solid var(--cizgi,#2d3e50);border-left:4px solid var(--kr,#9fb3c6);border-radius:8px;background:rgba(255,255,255,.04);cursor:pointer;color:inherit;font:inherit;text-align:left;width:100%}
#krRozet:hover{background:rgba(255,255,255,.08)}
#krRozet .kr-rumuz{font:800 15px/1.2 var(--f-baslik,inherit)}
#krRozet small{display:block;color:var(--soluk,#9fb3c6);font-size:12.5px;margin-top:2px}
#krRozet .kr-cubuk{flex:1;min-width:80px;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
#krRozet .kr-cubuk i{display:block;height:100%;background:var(--kr,#9fb3c6)}
#krPanel{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-start;justify-content:center;background:rgba(6,10,16,.72);overflow:auto;padding:24px 12px}
#krPanel[hidden]{display:none}
#krPanel .kr-kart{width:min(820px,100%);background:var(--gece,#0c1415);color:#fff;border-radius:10px;padding:18px 18px 16px;border-top:5px solid var(--kr,#9fb3c6);box-shadow:0 20px 60px rgba(0,0,0,.5)}
#krPanel h2{margin:0;font-size:22px}
#krPanel h3{margin:16px 0 6px;font-size:15px;color:#f2d58e}
#krPanel .kr-ust{display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap}
#krPanel .kr-lisans{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px}
#krPanel .kr-l{border:1px solid var(--cizgi,#2d3e50);border-radius:8px;padding:8px;text-align:center;font-size:12.5px;opacity:.55}
#krPanel .kr-l.acik{opacity:1;border-color:var(--lr)}
#krPanel .kr-l b{display:block;font-size:14px;color:var(--lr)}
#krPanel table{width:100%;border-collapse:collapse;font-size:13.5px}
#krPanel td{padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.08)}
#krPanel td.y{color:#f2c14e;white-space:nowrap;text-align:right}
#krPanel .kr-cip{display:flex;flex-wrap:wrap;gap:6px}
#krPanel .kr-cip button{border-radius:999px;padding:6px 11px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.06);color:inherit;font:600 13px/1.2 inherit;cursor:pointer}
#krPanel .kr-cip button[aria-pressed="true"]{background:var(--itki,#ffb04a);border-color:var(--itki,#ffb04a);color:#1a0d02}
#krPanel .kr-cip button:disabled{opacity:.4;cursor:default}
#krPanel .kr-rozetler{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}
#krPanel .kr-rz{border:1px solid var(--cizgi,#2d3e50);border-radius:8px;padding:7px 9px;font-size:12.5px;opacity:.6}
#krPanel .kr-rz.tamam{opacity:1;border-color:#f2c14e}
#krPanel .kr-rz b{display:block;font-size:13.5px}
#krPanel .kr-gizli li{font-size:13px;margin:2px 0}
#krPanel .kr-gizli li.bulundu{color:#3ddc97}
#krPanel .kr-alt{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center}
#krPanel .kr-alt input{flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.06);color:inherit;font:inherit}
#krPanel .kr-alt button{padding:9px 14px;border-radius:8px;border:1px solid var(--cizgi,#2d3e50);background:rgba(255,255,255,.08);color:inherit;font:700 14px/1 inherit;cursor:pointer}
#krPanel .kr-alt button.ana{background:var(--itki,#ffb04a);border-color:var(--itki,#ffb04a);color:#1a0d02}
#krPanel .kr-not{font-size:12.5px;color:var(--soluk,#9fb3c6)}
@media (max-width:600px){#krPanel .kr-lisans{grid-template-columns:repeat(3,1fr)}}
`;
  document.head.append(css);

  let rozet = null, panel = null;
  function rozetKur() {
    if (rozet) return;
    const yer = document.querySelector('#menu .ic > div'); if (!yer) return;
    rozet = document.createElement('button'); rozet.type = 'button'; rozet.id = 'krRozet';
    rozet.addEventListener('click', panelAc); yer.append(rozet); rozetYaz();
  }
  function rozetYaz() {
    if (!rozet) return;
    const s = sayim(), L = LISANS[s.li], N = LISANS[s.li + 1];
    const oran = N ? (s.toplam - L.esik) / (N.esik - L.esik) : 1;
    rozet.style.setProperty('--kr', L.renk);
    rozet.innerHTML = `<div><span class="kr-rumuz">Pilot Karnesi · ${L.ad}</span><small>${s.toplam} yıldız${N ? ` · ${N.ad} için ${N.esik - s.toplam} yıldız daha` : ' · en yüksek lisans'}</small></div><div class="kr-cubuk" aria-hidden="true"><i style="width:${Math.round(Math.min(1, oran) * 100)}%"></i></div>`;
    rozet.setAttribute('aria-label', `Pilot Karnesi: ${L.ad} lisansı, ${s.toplam} yıldız. Karneyi aç.`);
  }
  function panelKur() {
    if (panel) return;
    panel = document.createElement('div'); panel.id = 'krPanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'krBaslik');
    document.body.append(panel);
    panel.addEventListener('click', (e) => {
      if (e.target === panel) return panelKapat();
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const a = ayarOku();
      if (b.dataset.boya) { a.boya = b.dataset.boya; ayarYaz(a); panelYaz(); boyaYenile(); }
      else if (b.dataset.iz) { a.iz = b.dataset.iz; ayarYaz(a); panelYaz(); }
      else if (b.id === 'krYazdir') yazdir();
      else if (b.id === 'krKapat') panelKapat();
    });
    panel.addEventListener('input', (e) => { if (e.target.id === 'krAd') { const a = ayarOku(); a.ad = e.target.value.slice(0, 40); ayarYaz(a); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel && !panel.hidden) panelKapat(); });
  }
  function boyaYenile() { if (typeof durum !== 'undefined' && durum === 'menu' && typeof menuOnizle === 'function') { try { menuOnizle(); } catch (e) { } } }
  function satir(ad, n, m) { return `<tr><td>${ad}</td><td class="y">${yildizYaz(Math.min(n, m), m).replace(/(.{3})(?=.)/g, '$1 ')} ${n}/${m}</td></tr>`; }
  function panelYaz() {
    const s = sayim(), a = ayarOku(), L = LISANS[s.li], N = LISANS[s.li + 1];
    const okul = oku('pilot-okulu-v1') || { yildiz: {} };
    const ALIS = (window.PILOT_OKULU && PILOT_OKULU.ALIS) || [];
    const bul = gizliOku().bulunan;
    panel.style.setProperty('--kr', L.renk);
    panel.innerHTML = `<div class="kr-kart">
<div class="kr-ust"><h2 id="krBaslik">Pilot Karnesi · ${L.ad} lisansı</h2><span>${s.toplam} / ${s.enCok} yıldız</span></div>
<p class="kr-not">${N ? `${N.ad} lisansına ${N.esik - s.toplam} yıldız kaldı: ${N.yazi}` : 'En yüksek lisansa ulaştın. Bütün araçlar ve ödüller açık.'}</p>
<div class="kr-lisans">${LISANS.map((l, i) => `<div class="kr-l${i <= s.li ? ' acik' : ''}" style="--lr:${l.renk}"><b>${l.ad}</b>${l.esik} yıldız${l.arac ? `<br>${IHA_AD[l.arac]}` : ''}</div>`).join('')}</div>
<h3>Yıldızlar</h3>
<table>
${satir('Boğaz köprüleri (3 zorluk)', s.p.bogaz, 9)}
${satir('Boğaz hız koridoru (3 zorluk)', s.p.koridor, 9)}
${satir('TCG Anadolu iniş sınavı (4 basamak)', s.p.tcg, 12)}
${ALIS.map((x) => satir('Pilot okulu: ' + x.ad, Math.min(3, okul.yildiz[x.id] || 0), 3)).join('')}
${satir('Gizli altın halkalar', s.g, GIZLI.length)}
</table>
<h3>İHA yetkileri</h3>
<table>${Object.keys(IHA_LISANS).map((id) => { const acik = window.IHA && IHA.acikMi ? IHA.acikMi(id) : IHA_LISANS[id] <= s.li; return `<tr><td>Bayraktar ${IHA_AD[id]}</td><td class="y">${acik ? 'Uçurma yetkin var' : `${LISANS[IHA_LISANS[id]].ad} lisansıyla açılır`}</td></tr>`; }).join('')}</table>
<h3>Rozetler</h3>
<div class="kr-rozetler">${rozetler(s).map((r) => `<div class="kr-rz${r.tamam ? ' tamam' : ''}"><b>${r.tamam ? '🏅 ' : ''}${r.ad}</b>${r.yazi} · ${r.ilerle}</div>`).join('')}</div>
<h3>Ödüller</h3>
<div class="kr-cip" role="group" aria-label="Dron boyası"><span class="kr-not" style="min-width:90px">Dron boyası</span>${BOYA.map((b) => `<button type="button" data-boya="${b.id}" aria-pressed="${secili(BOYA, a.boya, s.li).id === b.id}" ${b.li > s.li ? `disabled title="${LISANS[b.li].ad} lisansıyla açılır"` : ''}>${b.ad}${b.li > s.li ? ' 🔒' : ''}</button>`).join('')}</div>
<div class="kr-cip" role="group" aria-label="Duman izi" style="margin-top:6px"><span class="kr-not" style="min-width:90px">Duman izi</span>${IZ.map((z) => `<button type="button" data-iz="${z.id}" aria-pressed="${secili(IZ, a.iz, s.li).id === z.id}" ${z.li > s.li ? `disabled title="${LISANS[z.li].ad} lisansıyla açılır"` : ''}>${z.ad}${z.li > s.li ? ' 🔒' : ''}</button>`).join('')}</div>
<h3>Gizli altın halkalar · Maket İstanbul</h3>
<p class="kr-not">Serbest uçuşta ya da Boğaz keşfinde dronla ara; 80 birimden yakına gelince görünür.</p>
<ol class="kr-gizli">${GIZLI.map((h) => `<li class="${bul[h.id] ? 'bulundu' : ''}">${bul[h.id] ? '✓ ' : ''}${h.ipucu}</li>`).join('')}</ol>
<div class="kr-alt"><input id="krAd" type="text" maxlength="40" placeholder="Karnede yazacak ad (yalnız bu cihazda kalır)" value="${esc(a.ad)}" aria-label="Karnede yazacak ad"><button type="button" class="ana" id="krYazdir">Karneyi yazdır</button><button type="button" id="krKapat">Kapat</button></div>
<p class="kr-not">Yıldızların ve rekorların yalnız bu cihazda saklanır; hesap ya da sıralama yok.</p>
</div>`;
  }
  function panelAc() { panelKur(); panelYaz(); panel.hidden = false; const b = $('krKapat'); if (b) b.focus(); }
  function panelKapat() { if (panel) panel.hidden = true; rozetYaz(); if (rozet) rozet.focus(); }

  /* ---------------- yazdırılabilir karne ---------------- */
  function yazdir() {
    const s = sayim(), a = ayarOku(), L = LISANS[s.li];
    const okul = oku('pilot-okulu-v1') || { yildiz: {} }, ALIS = (window.PILOT_OKULU && PILOT_OKULU.ALIS) || [];
    const tarih = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const sat = (ad, n, m) => `<tr><td>${esc(ad)}</td><td class="y">${'★'.repeat(Math.min(n, m))}${'☆'.repeat(Math.max(0, m - n))}</td><td class="n">${n}/${m}</td></tr>`;
    const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Pilot Karnesi</title><style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#14202b;margin:0;padding:28px}
.k{max-width:720px;margin:0 auto;border:3px solid ${L.renk};border-radius:12px;padding:24px 28px}
h1{margin:0;font-size:26px}h2{font-size:16px;margin:18px 0 6px;color:#5a4410}
.ust{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.lis{display:inline-block;padding:6px 14px;border-radius:999px;background:${L.renk};color:#14202b;font-weight:800;font-size:18px}
table{width:100%;border-collapse:collapse;font-size:14px}td{padding:4px 6px;border-bottom:1px solid #e3e7ec}td.y{color:#c9940e;letter-spacing:1px;white-space:nowrap}td.n{text-align:right;white-space:nowrap}
.alt{margin-top:18px;font-size:12px;color:#5b6b7a;display:flex;justify-content:space-between}
@media print{body{padding:0}}
</style></head><body><div class="k">
<div class="ust"><h1>Pilot Karnesi</h1><span class="lis">${L.ad} lisansı</span></div>
<p style="font-size:17px;margin:12px 0 0"><b>${esc(a.ad || 'Pilot')}</b> · ${s.toplam} / ${s.enCok} yıldız</p>
<h2>Parkurlar ve kapışma (Maket İstanbul)</h2><table>${sat('Boğaz köprüleri', s.p.bogaz, 9)}${sat('Boğaz hız koridoru', s.p.koridor, 9)}${sat('TCG Anadolu iniş sınavı', s.p.tcg, 12)}</table>
<h2>Pilot okulu (Kahramankazan)</h2><table>${ALIS.map((x) => sat(x.ad, Math.min(3, okul.yildiz[x.id] || 0), 3)).join('')}</table>
<h2>Gizli altın halkalar</h2><table>${sat('Bulunan halka', s.g, GIZLI.length)}</table>
<h2>Rozetler</h2><p style="font-size:14px;margin:0">${rozetler(s).filter((r) => r.tamam).map((r) => esc(r.ad)).join(' · ') || 'Henüz yok: sıradaki rozet seni bekliyor.'}</p>
<div class="alt"><span>Dron Uçuş Simülatörü · muhsinengin.com</span><span>${tarih}</span></div>
</div><script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) { if (typeof bildir === 'function') bildir('Karneyi açmak için açılır pencereye izin ver.', 3000); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }

  /* ---------------- dışa açılan ---------------- */
  window.KARNE = {
    LISANS, GIZLI, sayim, rozetler,
    ihaAcik: (id) => IHA_LISANS[id] != null && sayim().li >= IHA_LISANS[id],
    ihaLisans: (id) => (LISANS[IHA_LISANS[id]] || {}).ad,
    yildizEklendi, panelAc, rozetYaz,
  };
  function hazir() { dronSar(); rozetKur(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hazir); else setTimeout(hazir, 0);
  window.addEventListener('load', () => { dronSar(); rozetKur(); rozetYaz(); });
  // menüye her dönüşte rozeti tazele
  setInterval(() => { if (rozet && typeof durum !== 'undefined' && durum === 'menu') rozetYaz(); }, 3000);
  requestAnimationFrame(kare); requestAnimationFrame(izKare);
})();
