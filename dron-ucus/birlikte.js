/* =====================================================================
   BİRLİKTE UÇUŞ — sınıf odası (dron-ucus/birlikte.js)
   Benzetme: öğretmen bir kontrol kulesidir. Öğrenciler kuleye telsizle bağlanır; herkesin
   konumunu kule toplar, saniyede on kez "hava durumu raporu" gibi bütün uçaklara dağıtır.
   Öğrenciler birbirine doğrudan konuşmaz, kule üzerinden haberleşir (yıldız ağ).

   • Sohbet YOK. Ağdan gelen hiçbir yazı ekrana basılmaz. Yalnızca sayılar gider gelir:
     konum, açı, hazır işaretin sıra numarası (👋 📍 ⭐ 🆘 👍 🎉), kuş adının sıra numarası.
     Adlar ve işaret yazıları bu dosyadaki sabit listelerden okunur.
   • Oda kodu öğretmen cihazının imza anahtarından türetilir (6 harf). Öğrenci kuleden gelen
     teklifin imzasını doğrular: kodu bilmeyen kule kuramaz, başkası öğretmen kılığına giremez.
   • Konum verisi sunucuya uğramaz: öğretmen ile öğrenci arasında doğrudan WebRTC hattı.
     Supabase Realtime yalnızca "kapıyı çalma" (tanışma) için kullanılır; öğrenci bağlanınca
     bu kanalı kapatır. Böylece ücretsiz plandaki 200 eşzamanlı bağlantı ve aylık mesaj kotası
     neredeyse hiç harcanmaz. Hiçbir veri veritabanına yazılmaz.
   • Doğrudan hat kurulamazsa (bazı kurum ağları) "yavaş hat": 1-2 saniyede bir konum, kanal
     üzerinden. Oda başına en çok 3 öğrenci; kotayı korumak için.
   • Kapatma anahtarı: birlikte-ayar.json içinde "acik": false yapılırsa özellik herkeste kapanır.
   • Öğretmen: kilitle (yeni kimse giremez), çıkar, "Toplan" ışığı, odayı kapat.
   index.html'deki genel değişkenleri (THREE, sahne, uc, durum, IST, $) kullanır; döngüden
   BIRLIKTE.adim(dt) ile çağrılır. Odaya girilmedikçe hiçbir bağlantı açılmaz.
   ===================================================================== */
(() => {
  'use strict';
  const SB_WS = 'wss://kfpziysmsajqidkzaawh.supabase.co/realtime/v1/websocket?apikey=sb_publishable_jzoa489kAPGEComqCF2JSQ_N8gjKPjC&vsn=1.0.0';
  const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const ALF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // karışan harfler (I, O, 0, 1) yok
  const KUSLAR = ['Martı', 'Kartal', 'Leylek', 'Şahin', 'Turna', 'Kumru', 'Atmaca', 'Doğan', 'Serçe', 'Bülbül', 'Ebabil', 'Balıkçıl', 'Flamingo', 'Puhu', 'İbibik', 'Saka'];
  const RENKLER = ['#ffcf3d', '#ff6b5e', '#3d8bff', '#3ecf8e', '#b77bff', '#ff8fd0', '#4fd6e8', '#ff9a3d', '#9be15d', '#f2f2f2', '#c08b5c', '#7aa2ff', '#ff5fa2', '#60e0b0', '#f4d35e', '#a0a0ff', '#ffb3a7'];
  const ISARETLER = [['👋', 'Selam'], ['📍', 'Buraya gel'], ['⭐', 'Buldum!'], ['🆘', 'Yardım'], ['👍', 'Tamam'], ['🎉', 'Yaşasın']];
  const ANAHTAR_OGR = 'ucus-ogretmen-anahtar', ANAHTAR_KUS = 'ucus-birlikte-kus';
  const MAKS_YAVAS = 3;
  let AYAR = { acik: true, maksKisi: 16 };

  const enc = new TextEncoder();
  const b64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8)));
  const ub64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const hex = (u8) => [...new Uint8Array(u8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const sha = async (veri) => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof veri === 'string' ? enc.encode(veri) : veri));
  function kod30(h) {   // özetin ilk 30 biti → 6 harf
    let n = 0; const s = [];
    for (let i = 0; i < 4; i++) n = n * 256 + h[i];
    n = Math.floor(n / 4);
    for (let i = 0; i < 6; i++) { s.unshift(ALF[n % 32]); n = Math.floor(n / 32); }
    return s.join('');
  }
  const kodTemiz = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1').split('').filter((c) => ALF.includes(c)).join('').slice(0, 6);
  const kodGoster = (k) => k.slice(0, 3) + '-' + k.slice(3);
  const konu = async (kod) => 'ucus-' + hex(await sha('muhsinengin-ucus|' + kod)).slice(0, 24);
  const yeniId = () => hex(crypto.getRandomValues(new Uint8Array(6)));
  // cihaz kimliği bu tarayıcıda kalır: odadan çıkarılan öğrenci sayfayı yenileyip yeniden giremesin
  function cihazId() { let i = oku('ucus-cihaz'); if (typeof i !== 'string' || !/^[0-9a-f]{12}$/.test(i)) { i = yeniId(); yaz('ucus-cihaz', i); } return i; }
  const say = (v, l) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= l;
  const parmakIzi = (sdp) => ((String(sdp).match(/a=fingerprint:[^\r\n]+/g) || []).join('|'));
  const haritaAd = () => (IST ? 'istanbul' : 'ev');

  /* ---------- öğretmen anahtarı (cihazda kalır) ---------- */
  async function ogretmenAnahtari(yenile) {
    let k = yenile ? null : oku(ANAHTAR_OGR);
    if (!k || !k.priv || !k.pub) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      k = { priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64(await crypto.subtle.exportKey('raw', kp.publicKey)) };
      yaz(ANAHTAR_OGR, k);
    }
    const priv = await crypto.subtle.importKey('jwk', k.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    return { priv, pub: k.pub, kod: kod30(await sha(ub64(k.pub))) };
  }
  async function imzala(priv, metin) { return b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, enc.encode(metin))); }
  async function dogrula(kod, pubB64, metin, imza) {
    try {
      const ham = ub64(pubB64);
      if (ham.length !== 65 || kod30(await sha(ham)) !== kod) return false;
      const pub = await crypto.subtle.importKey('raw', ham, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, ub64(imza), enc.encode(metin));
    } catch (e) { return false; }
  }

  /* ---------- tanışma kanalı: Supabase Realtime (Phoenix protokolü, kütüphanesiz) ---------- */
  function Kanal(topic, gelince, durumDegis) {
    let ws = null, ref = 1, kalp = 0, kapandi = false, hazir = false, kuyruk = [];
    const gonderHam = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
    function ac() {
      ws = new WebSocket(SB_WS);
      ws.onopen = () => {
        gonderHam({ topic: 'realtime:' + topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: String(ref++) });
        clearInterval(kalp); kalp = setInterval(() => gonderHam({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(ref++) }), 25000);
      };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.event === 'phx_reply' && m.payload && m.topic === 'realtime:' + topic && !hazir) {
          if (m.payload.status === 'ok') { hazir = true; durumDegis('acik'); kuyruk.splice(0).forEach(gonder); }
          else durumDegis('ret', m.payload.response && m.payload.response.reason);
        } else if (m.event === 'broadcast' && m.payload && m.payload.payload && typeof m.payload.payload === 'object') gelince(m.payload.payload);
        else if (m.event === 'system' && m.payload && m.payload.status === 'error') durumDegis('ret', m.payload.message);
      };
      ws.onclose = () => { clearInterval(kalp); hazir = false; if (!kapandi) { durumDegis('koptu'); setTimeout(() => { if (!kapandi) ac(); }, 3000); } };
      ws.onerror = () => {};
    }
    function gonder(p) {
      if (!hazir) { if (kuyruk.length < 20) kuyruk.push(p); return; }
      const s = JSON.stringify(p); if (s.length > 60000) return;
      gonderHam({ topic: 'realtime:' + topic, event: 'broadcast', payload: { type: 'broadcast', event: 'b', payload: p }, ref: String(ref++) });
    }
    ac();
    return { gonder, kapat() { kapandi = true; clearInterval(kalp); try { ws.close(); } catch (e) {} }, get hazir() { return hazir; } };
  }

  function iceBekle(pc, ms = 3000) {
    return new Promise((r) => {
      if (pc.iceGatheringState === 'complete') return r();
      const t = setTimeout(r, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } });
    });
  }

  /* =====================================================================
     ODA DURUMU (iki rol ortak)
     ===================================================================== */
  const O = {
    rol: null,          // null | 'ogretmen' | 'ogrenci'
    kod: '', id: yeniId(), kanal: null, durum: '', benSlot: -1,
    kilit: false, toplan: null,         // toplan: {x,y,z}
    uyeler: new Map(),  // öğretmen: slot → {id, kus, pc, u, g, son, yavas, isaretZ, durumDizi}
    kus: Math.max(0, Math.min(KUSLAR.length - 1, +(oku(ANAHTAR_KUS) || 0) || 0)),
    liste: [],          // [[slot, kus]] (öğrenci ve öğretmen aynı listeyi çizer)
    yasakli: new Set(), sonGonder: 0, sonIsaret: 0, sonYavasYayin: 0,
    pc: null, u: null, g: null, bekleme: 0, kapiSay: 0, teklifAlindi: false, yavas: false, otomatik: false,
  };
  const uzak = new Map();   // slot → çizim nesnesi

  /* ---------- kendi durumumu diziye dök: [x, y, z, yaw, pitch, roll, bayrak] ---------- */
  function benimDurum() {
    if (!uc || durum === 'menu' || uc.dustu) return [0, 0, 0, 0, 0, 0, 0];
    const r = (v, k) => Math.round(v * k) / k;
    return [r(uc.poz.x, 100), r(uc.poz.y, 100), r(uc.poz.z, 100), r(uc.yaw, 1000), r(uc.pitch, 1000), r(uc.roll, 1000), 1];
  }
  function durumGecerli(d) {
    return Array.isArray(d) && d.length === 7 && say(d[0], 5000) && say(d[1], 2000) && say(d[2], 5000) && say(d[3], 1000) && say(d[4], 10) && say(d[5], 10) && (d[6] === 0 || d[6] === 1);
  }
  const ad = (slot, kus) => (slot === 0 ? 'Öğretmen' : KUSLAR[kus] || 'Pilot');
  const renk = (slot) => RENKLER[slot % RENKLER.length];
  const dcGonder = (dc, o) => { if (dc && dc.readyState === 'open' && dc.bufferedAmount < 65536) try { dc.send(JSON.stringify(o)); } catch (e) {} };
  const jsonOku = (s) => { if (typeof s !== 'string' || s.length > 20000) return null; try { const o = JSON.parse(s); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };

  /* =====================================================================
     ÖĞRETMEN: kule
     ===================================================================== */
  let anahtar = null;
  async function odaAc(yeniKod) {
    if (O.rol) return;
    if (!(await ayarOku())) return;
    anahtar = await ogretmenAnahtari(yeniKod);
    O.rol = 'ogretmen'; O.kod = anahtar.kod; O.benSlot = 0; O.kilit = false; O.yasakli.clear(); O.uyeler.clear();
    O.kanal = Kanal(await konu(O.kod), ogretmenKanal, kanalDurum);
    listeGuncelle(); arayuz();
  }
  function bosSlot() {
    const maks = Math.min(16, Math.max(2, AYAR.maksKisi | 0 || 16));
    for (let s = 1; s < maks; s++) if (!O.uyeler.has(s)) return s;
    return -1;
  }
  async function ogretmenKanal(m) {
    if (O.rol !== 'ogretmen') return;
    if (m.t === 'kapi' && typeof m.id === 'string' && /^[0-9a-f]{12}$/.test(m.id)) {
      if (O.yasakli.has(m.id)) return O.kanal.gonder({ t: 'ret', to: m.id, n: 'cikarildi' });
      for (const [, u] of O.uyeler) if (u.id === m.id) { if (u.teklif && performance.now() - u.teklifZ > 9000 && !u.bagli) teklifYolla(u); return; }
      if (O.kilit) return O.kanal.gonder({ t: 'ret', to: m.id, n: 'kilit' });
      const s = bosSlot(); if (s < 0) return O.kanal.gonder({ t: 'ret', to: m.id, n: 'dolu' });
      const kus = Number.isInteger(m.k) && m.k >= 0 && m.k < KUSLAR.length ? m.k : s % KUSLAR.length;
      const u = { id: m.id, slot: s, kus: kusSec(kus, s), d: null, son: performance.now(), yavas: false, isaretZ: 0, bagli: false };
      O.uyeler.set(s, u); teklifYolla(u); arayuz();
    } else if (m.t === 'cevap' && typeof m.from === 'string' && typeof m.sdp === 'string' && m.sdp.length < 20000) {
      for (const [, u] of O.uyeler) if (u.id === m.from && u.pc && u.pc.signalingState === 'have-local-offer') {
        try { await u.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); } catch (e) {}
      }
    } else if (m.t === 'yavas' && typeof m.from === 'string') {   // doğrudan hat kurulamadı: kanal üzerinden yavaş hat
      for (const [, u] of O.uyeler) if (u.id === m.from && !u.bagli) {
        const yavasSay = [...O.uyeler.values()].filter((x) => x.yavas).length;
        if (yavasSay >= MAKS_YAVAS) { O.kanal.gonder({ t: 'ret', to: u.id, n: 'ag' }); uyeSil(u.slot); return; }
        u.yavas = true; u.son = performance.now(); listeGuncelle(); arayuz();
        O.kanal.gonder({ t: 'yavasOk', to: u.id, s: u.slot, liste: O.liste, kilit: O.kilit, harita: haritaAd() });
      }
    } else if (m.t === 'yd' && typeof m.from === 'string' && durumGecerli(m.d)) {
      for (const [, u] of O.uyeler) if (u.id === m.from && u.yavas) { u.d = m.d; u.yeni = true; u.son = performance.now(); }
    } else if (m.t === 'yi' && typeof m.from === 'string') {
      for (const [, u] of O.uyeler) if (u.id === m.from && u.yavas) isaretAl(u, m.k);
    }
  }
  function kusSec(istek, slot) {   // aynı kuştan iki tane olmasın
    const dolu = new Set([...O.uyeler.values()].map((u) => u.kus));
    if (!dolu.has(istek)) return istek;
    for (let i = 0; i < KUSLAR.length; i++) { const k = (istek + i) % KUSLAR.length; if (!dolu.has(k)) return k; }
    return slot % KUSLAR.length;
  }
  async function teklifYolla(u) {
    try { if (u.pc) u.pc.close(); } catch (e) {}
    const pc = new RTCPeerConnection({ iceServers: ICE });
    u.pc = pc; u.teklif = true; u.teklifZ = performance.now();
    u.u = pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 });
    u.g = pc.createDataChannel('g', { ordered: true });
    u.u.onmessage = (e) => { const d = jsonOku(e.data); if (d && durumGecerli(d.d)) { u.d = d.d; u.yeni = true; u.son = performance.now(); } };
    u.g.onmessage = (e) => { const d = jsonOku(e.data); if (d && d.t === 'i') isaretAl(u, d.k); };
    u.g.onopen = () => { u.bagli = true; u.yavas = false; u.son = performance.now(); listeGuncelle(); arayuz(); tost(`${ad(u.slot, u.kus)} odaya katıldı`); if (O.toplan) dcGonder(u.g, { t: 'toplan', ...O.toplan }); };
    u.g.onclose = () => { if (u.bagli && O.uyeler.get(u.slot) === u) { tost(`${ad(u.slot, u.kus)} ayrıldı`); uyeSil(u.slot); } };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { if (u.bagli && O.uyeler.get(u.slot) === u) { tost(`${ad(u.slot, u.kus)} ayrıldı`); uyeSil(u.slot); } } };
    await pc.setLocalDescription(await pc.createOffer());
    await iceBekle(pc);
    const sdp = pc.localDescription.sdp, ts = Date.now();
    const imza = await imzala(anahtar.priv, `${u.id}|${parmakIzi(sdp)}|${ts}`);
    O.kanal.gonder({ t: 'teklif', to: u.id, sdp, ts, pub: anahtar.pub, imza, s: u.slot, harita: haritaAd() });
  }
  function uyeSil(slot) {
    const u = O.uyeler.get(slot); if (!u) return;
    try { u.pc && u.pc.close(); } catch (e) {}
    O.uyeler.delete(slot); uzakSil(slot); listeGuncelle(); arayuz();
  }
  function listeGuncelle() {
    if (O.rol !== 'ogretmen') return;
    O.liste = [[0, 0], ...[...O.uyeler.values()].filter((u) => u.bagli || u.yavas).map((u) => [u.slot, u.kus])];
    const m = { t: 'liste', liste: O.liste, kilit: O.kilit };
    for (const [, u] of O.uyeler) if (u.bagli) dcGonder(u.g, m);
    if ([...O.uyeler.values()].some((u) => u.yavas)) O.kanal.gonder(m);
  }
  function isaretAl(u, k) {
    if (!Number.isInteger(k) || k < 0 || k >= ISARETLER.length) return;
    const t = performance.now(); if (t - u.isaretZ < 1200) return;   // hız sınırı: kişi başı 1,2 saniyede bir
    u.isaretZ = t;
    yayinIsaret(u.slot, k);
  }
  function yayinIsaret(slot, k) {
    const m = { t: 'i', s: slot, k };
    for (const [, u] of O.uyeler) if (u.bagli) dcGonder(u.g, m);
    if ([...O.uyeler.values()].some((u) => u.yavas)) O.kanal.gonder(m);
    isaretGoster(slot, k);
  }
  function ogretmenKomut(k) {
    if (O.rol !== 'ogretmen') return;
    if (k === 'kilit') { O.kilit = !O.kilit; listeGuncelle(); tost(O.kilit ? 'Oda kilitlendi: yeni kimse giremez' : 'Oda kilidi açıldı'); }
    else if (k === 'toplan') {
      if (O.toplan) { O.toplan = null; herkese({ t: 'toplan', yok: 1 }); tost('Toplanma ışığı kaldırıldı'); }
      else if (uc && durum !== 'menu') { const p = uc.poz; O.toplan = { x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z) }; herkese({ t: 'toplan', ...O.toplan }); tost('Toplanma ışığı yakıldı: herkes ışığa!'); }
      else tost('Toplanma ışığı için önce uçuşa başla');
    }
    isikKur(); arayuz();
  }
  function herkese(m) {
    for (const [, u] of O.uyeler) if (u.bagli) dcGonder(u.g, m);
    if ([...O.uyeler.values()].some((u) => u.yavas)) O.kanal.gonder(m);
  }
  function cikar(slot) {
    const u = O.uyeler.get(slot); if (!u) return;
    O.yasakli.add(u.id);
    if (u.bagli) dcGonder(u.g, { t: 'cikar' }); else O.kanal.gonder({ t: 'ret', to: u.id, n: 'cikarildi' });
    tost(`${ad(slot, u.kus)} odadan çıkarıldı${O.kilit ? '' : ' · gerekirse odayı kilitle 🔒'}`);
    setTimeout(() => uyeSil(slot), 300);
  }
  let sonSnap = 0;
  function ogretmenAdim() {
    const t = performance.now();
    for (const [s, u] of O.uyeler) {   // sessiz kalanları düşür
      if (!u.bagli && !u.yavas && t - u.teklifZ > 30000) uyeSil(s);
      else if (u.yavas && t - u.son > 15000) { tost(`${ad(s, u.kus)} bağlantısı koptu`); uyeSil(s); }
    }
    if (t - sonSnap < 100) return; sonSnap = t;
    const d = [[0, ...benimDurum()]];
    for (const [s, u] of O.uyeler) if (u.d && (u.bagli || u.yavas)) d.push([s, ...u.d]);
    for (const [, u] of O.uyeler) if (u.bagli) dcGonder(u.u, { t: 's', d });
    if (t - O.sonYavasYayin > 2000 && [...O.uyeler.values()].some((u) => u.yavas)) { O.sonYavasYayin = t; O.kanal.gonder({ t: 's', d }); }
    for (const [s, u] of O.uyeler) if (u.yeni && (u.bagli || u.yavas)) { u.yeni = false; uzakHedef(s, u.kus, u.d, u.yavas); }
  }

  /* =====================================================================
     ÖĞRENCİ: yolcu
     ===================================================================== */
  async function katil(kodHam) {
    if (O.rol) return;
    const kod = kodTemiz(kodHam);
    if (kod.length !== 6) return durumYaz('Kod 6 harf olmalı (ör. KXR-7TA).', true);
    if (!(await ayarOku())) return;
    O.rol = 'ogrenci'; O.kod = kod; O.id = cihazId(); O.benSlot = -1; O.teklifAlindi = false; O.yavas = false; O.kapiSay = 0; O.liste = []; O.kilit = false;
    O.kanal = Kanal(await konu(kod), ogrenciKanal, kanalDurum);
    durumYaz('Öğretmenin odası aranıyor…'); kapiCal(); arayuz();
  }
  function kapiCal() {
    if (O.rol !== 'ogrenci' || O.teklifAlindi) return;
    if (O.kapiSay++ > 15) { ayril(); return durumYaz('Oda bulunamadı. Kodu kontrol et; öğretmenin odayı açmış olması gerekir.', true); }
    O.kanal.gonder({ t: 'kapi', id: O.id, k: O.kus });
    clearTimeout(O.bekleme); O.bekleme = setTimeout(kapiCal, 4000);
  }
  async function ogrenciKanal(m) {
    if (O.rol !== 'ogrenci') return;
    if (m.to !== O.id && !(m.t === 's' || m.t === 'liste' || m.t === 'i' || m.t === 'toplan')) return;
    if (m.t === 'ret' && m.to === O.id) {
      const n = { kilit: 'Oda kilitli: öğretmen yeni girişi kapattı.', dolu: 'Oda dolu.', cikarildi: 'Bu odaya giriş kapalı.', ag: 'Okul ağı doğrudan bağlantıya izin vermiyor; oda şu an daha fazla yavaş hat kaldıramıyor.' }[m.n] || 'Odaya girilemedi.';
      ayril(); return durumYaz(n, true);
    }
    if (m.t === 'teklif' && m.to === O.id && !O.teklifAlindi) {
      if (typeof m.sdp !== 'string' || m.sdp.length > 20000 || !Number.isInteger(m.s) || m.s < 1 || m.s > 15) return;
      if (Math.abs(Date.now() - m.ts) > 5 * 60 * 1000) return;
      if (!(await dogrula(O.kod, m.pub, `${O.id}|${parmakIzi(m.sdp)}|${m.ts}`, m.imza))) return;   // sahte kule
      if (m.harita !== haritaAd()) return haritaFarkli(m.harita);
      O.teklifAlindi = true; clearTimeout(O.bekleme); O.benSlot = m.s;
      const pc = new RTCPeerConnection({ iceServers: ICE }); O.pc = pc;
      pc.ondatachannel = (e) => {
        const dc = e.channel;
        if (dc.label === 'u') { O.u = dc; dc.onmessage = (x) => ogrenciVeri(jsonOku(x.data)); }
        if (dc.label === 'g') { O.g = dc; dc.onmessage = (x) => ogrenciVeri(jsonOku(x.data)); dc.onopen = () => { durumYaz('Bağlandın. Uçuşa başla, arkadaşların gökyüzünde!'); setTimeout(() => { if (O.g && O.g.readyState === 'open' && O.kanal) { O.kanal.kapat(); O.kanal = null; } }, 1500); arayuz(); }; }
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' && O.rol === 'ogrenci' && !O.yavas) {
          if (O.g && O.g.readyState === 'open') { kopus(); } else yavasaGec();
        } else if (pc.connectionState === 'disconnected') setTimeout(() => { if (O.pc === pc && pc.connectionState !== 'connected' && O.rol === 'ogrenci') kopus(); }, 6000);
      };
      await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await iceBekle(pc);
      O.kanal && O.kanal.gonder({ t: 'cevap', from: O.id, sdp: pc.localDescription.sdp });
      durumYaz('Öğretmene bağlanılıyor…');
      setTimeout(() => { if (O.rol === 'ogrenci' && O.pc === pc && !(O.g && O.g.readyState === 'open') && !O.yavas) yavasaGec(); }, 12000);
      return;
    }
    if (m.t === 'yavasOk' && m.to === O.id) { O.yavas = true; O.benSlot = m.s; ogrenciVeri({ t: 'liste', liste: m.liste, kilit: m.kilit }); durumYaz('Yavaş hatla bağlandın (ağ doğrudan bağlantıya izin vermedi). Arkadaşların biraz kesik görünebilir.'); arayuz(); return; }
    if (O.yavas && (m.t === 's' || m.t === 'liste' || m.t === 'i' || m.t === 'toplan')) ogrenciVeri(m);
  }
  function yavasaGec() {
    if (!O.kanal) return kopus();
    try { O.pc && O.pc.close(); } catch (e) {}
    O.pc = null; O.kanal.gonder({ t: 'yavas', from: O.id }); durumYaz('Doğrudan bağlantı kurulamadı, yavaş hat deneniyor…');
  }
  function kopus() { const r = O.rol; ayril(); if (r === 'ogrenci') durumYaz('Öğretmenle bağlantı koptu. Kodla yeniden katılabilirsin.', true); }
  function haritaFarkli(h) {
    const ist = h === 'istanbul', kod = O.kod; ayril();
    durumYaz(`Bu oda ${ist ? 'Maket İstanbul' : 'Kahramankazan'} haritasında. Harita değiştirilip yeniden katılınıyor…`);
    try { sessionStorage.setItem('ucus-oda-otomatik', kod); } catch (e) {}
    const u = new URL(location.href); if (ist) u.searchParams.set('harita', 'istanbul'); else u.searchParams.delete('harita');
    u.searchParams.set('oda', kod); setTimeout(() => { location.href = u.toString(); }, 900);
  }
  function ogrenciVeri(m) {
    if (!m || O.rol !== 'ogrenci') return;
    if (m.t === 's' && Array.isArray(m.d) && m.d.length <= 17) {
      for (const r of m.d) {
        if (!Array.isArray(r) || !Number.isInteger(r[0]) || r[0] < 0 || r[0] > 15 || r[0] === O.benSlot) continue;
        const d = r.slice(1); if (!durumGecerli(d)) continue;
        const k = (O.liste.find((x) => x[0] === r[0]) || [0, 0])[1];
        uzakHedef(r[0], k, d, O.yavas);
      }
    } else if (m.t === 'liste' && Array.isArray(m.liste) && m.liste.length <= 17) {
      O.liste = m.liste.filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] <= 15 && Number.isInteger(x[1]) && x[1] >= 0 && x[1] < KUSLAR.length);
      O.kilit = !!m.kilit;
      for (const s of [...uzak.keys()]) if (!O.liste.some((x) => x[0] === s)) uzakSil(s);
      arayuz();
    } else if (m.t === 'i' && Number.isInteger(m.s) && m.s >= 0 && m.s <= 15 && Number.isInteger(m.k) && m.k >= 0 && m.k < ISARETLER.length) isaretGoster(m.s, m.k);
    else if (m.t === 'toplan') {
      if (m.yok) O.toplan = null;
      else if (say(m.x, 5000) && say(m.y, 2000) && say(m.z, 5000)) { O.toplan = { x: m.x, y: m.y, z: m.z }; tost('Öğretmen: herkes toplanma ışığına!'); }
      isikKur();
    } else if (m.t === 'cikar') { ayril(); durumYaz('Öğretmen seni odadan çıkardı.', true); }
    else if (m.t === 'bitir') { ayril(); durumYaz('Öğretmen odayı kapattı. Teşekkürler pilot!'); }
  }
  function ogrenciAdim() {
    const t = performance.now();
    if (O.yavas) {
      if (t - O.sonGonder < 1500) return; O.sonGonder = t;
      O.kanal && O.kanal.gonder({ t: 'yd', from: O.id, d: benimDurum() });
      return;
    }
    if (t - O.sonGonder < 100) return; O.sonGonder = t;
    dcGonder(O.u, { d: benimDurum() });
  }

  /* ---------- ortak ---------- */
  function isaretYolla(k) {
    if (!O.rol) return;
    const t = performance.now(); if (t - O.sonIsaret < 1200) return; O.sonIsaret = t;
    if (O.rol === 'ogretmen') return yayinIsaret(0, k);
    if (O.yavas) O.kanal && O.kanal.gonder({ t: 'yi', from: O.id, k });
    else dcGonder(O.g, { t: 'i', k });
    isaretGoster(O.benSlot, k);
  }
  function ayril() {
    clearTimeout(O.bekleme);
    if (O.rol === 'ogretmen') { herkese({ t: 'bitir' }); for (const s of [...O.uyeler.keys()]) uyeSil(s); }
    try { O.pc && O.pc.close(); } catch (e) {}
    const k = O.kanal; O.kanal = null; if (k) setTimeout(() => k.kapat(), 400);
    O.rol = null; O.pc = O.u = O.g = null; O.liste = []; O.toplan = null; O.yavas = false; O.benSlot = -1;
    for (const s of [...uzak.keys()]) uzakSil(s);
    isikKur(); arayuz();
  }
  function kanalDurum(d, neden) {
    if (d === 'ret') { const r = O.rol; ayril(); durumYaz('Bağlantı sunucusu şu an yoğun ya da kapalı. Biraz sonra yeniden dene.' + (r ? '' : ''), true); console.warn('birlikte: kanal reddedildi', neden); }
    else if (d === 'acik' && O.rol === 'ogretmen') durumYaz('Oda açık. Öğrenciler kodu yazıp katılabilir.');
  }
  async function ayarOku() {
    try { const r = await fetch('birlikte-ayar.json', { cache: 'no-cache' }); if (r.ok) AYAR = Object.assign(AYAR, await r.json()); } catch (e) {}
    if (AYAR.acik === false) { durumYaz('Birlikte uçuş şu an bakımda. Tek başına uçmaya devam edebilirsin.', true); return false; }
    if (!window.RTCPeerConnection || !crypto.subtle) { durumYaz('Bu tarayıcı birlikte uçuşu desteklemiyor (güncel Chrome, Edge ya da Safari gerekir).', true); return false; }
    return true;
  }

  /* =====================================================================
     ÇİZİM: diğer dronlar hafif modellerle (akıllı tahtada kasmasın)
     ===================================================================== */
  const GEO = {};
  function geo() {
    if (GEO.govde) return GEO;
    GEO.govde = new THREE.BoxGeometry(0.16, 0.05, 0.2);
    GEO.kol = new THREE.BoxGeometry(0.34, 0.018, 0.022);
    GEO.perv = new THREE.CylinderGeometry(0.075, 0.075, 0.006, 14);
    GEO.burun = new THREE.SphereGeometry(0.025, 8, 6);
    GEO.kolMat = new THREE.MeshLambertMaterial({ color: '#2a2f38' });
    GEO.pervMat = new THREE.MeshBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.35, depthWrite: false });
    GEO.burunMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    return GEO;
  }
  function etiketDoku(yazi, renkK) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.font = '700 30px system-ui, sans-serif'; const w = Math.min(248, x.measureText(yazi).width + 34);
    x.fillStyle = 'rgba(12,20,21,.82)'; x.beginPath(); x.roundRect ? x.roundRect(128 - w / 2, 8, w, 46, 12) : x.rect(128 - w / 2, 8, w, 46); x.fill();
    x.fillStyle = renkK; x.beginPath(); x.arc(128 - w / 2 + 17, 31, 7, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(yazi, 136, 32);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  const emojiDoku = {};
  function isaretDoku(k) {
    if (emojiDoku[k]) return emojiDoku[k];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
    x.font = '76px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ISARETLER[k][0], 64, 70);
    return (emojiDoku[k] = new THREE.CanvasTexture(c));
  }
  function uzakKur(slot, kus) {
    const g = geo(), r = renk(slot), grup = new THREE.Group();
    const govde = new THREE.Mesh(g.govde, new THREE.MeshLambertMaterial({ color: r, emissive: r, emissiveIntensity: 0.25 }));
    const k1 = new THREE.Mesh(g.kol, g.kolMat); k1.rotation.y = Math.PI / 4;
    const k2 = new THREE.Mesh(g.kol, g.kolMat); k2.rotation.y = -Math.PI / 4;
    const burun = new THREE.Mesh(g.burun, g.burunMat); burun.position.set(0, 0.01, -0.11);
    grup.add(govde, k1, k2, burun);
    const pervaneler = [];
    for (const [px, pz] of [[0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]]) { const p = new THREE.Mesh(g.perv, g.pervMat); p.position.set(px, 0.025, pz); grup.add(p); pervaneler.push(p); }
    grup.scale.setScalar(Math.max(0.8, Math.min(3, typeof fz !== 'undefined' && fz && fz.kol ? fz.kol / 0.12 : 1)));
    const etiket = new THREE.Sprite(new THREE.SpriteMaterial({ map: etiketDoku(ad(slot, kus), r), sizeAttenuation: false, depthTest: false, transparent: true }));
    etiket.scale.set(0.16, 0.04, 1); etiket.renderOrder = 20; etiket.center.set(0.5, -0.4);
    const isaret = new THREE.Sprite(new THREE.SpriteMaterial({ sizeAttenuation: false, depthTest: false, transparent: true }));
    isaret.scale.set(0.06, 0.06, 1); isaret.center.set(0.5, -1.6); isaret.visible = false; isaret.renderOrder = 21;
    sahne.add(grup, etiket, isaret);
    const o = { grup, etiket, isaret, pervaneler, kus, hedef: null, poz: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, ilk: true, isaretSon: 0, gorunur: false, hiz: new THREE.Vector3(), sonHedef: null, sonZ: 0 };
    uzak.set(slot, o); return o;
  }
  function uzakSil(slot) {
    const o = uzak.get(slot); if (!o) return;
    sahne.remove(o.grup, o.etiket, o.isaret);
    o.grup.children[0].material.dispose(); o.etiket.material.map.dispose(); o.etiket.material.dispose(); o.isaret.material.dispose();
    uzak.delete(slot);
  }
  function uzakHedef(slot, kus, d, yavas) {
    let o = uzak.get(slot);
    if (o && o.kus !== kus) { uzakSil(slot); o = null; }
    if (!o) o = uzakKur(slot, kus);
    const t = performance.now();
    if (o.sonHedef && d[6] && o.sonHedef[6]) {   // hız tahmini: yavaş hatta arada kalan zamanı doldurur
      const sn = Math.max(0.05, (t - o.sonZ) / 1000);
      o.hiz.set((d[0] - o.sonHedef[0]) / sn, (d[1] - o.sonHedef[1]) / sn, (d[2] - o.sonHedef[2]) / sn);
      if (o.hiz.length() > 60) o.hiz.set(0, 0, 0);
    } else o.hiz.set(0, 0, 0);
    o.sonHedef = d; o.sonZ = t; o.yavas = !!yavas; o.hedef = d;
  }
  const _e = new THREE.Euler(), _h = new THREE.Vector3();
  function ciz(dt) {
    const uçusta = durum === 'ucus' || durum === 'sonuc', t = performance.now();
    for (const [, o] of uzak) {
      const d = o.hedef, gor = uçusta && d && d[6] === 1 && t - o.sonZ < 8000;
      o.grup.visible = o.etiket.visible = gor; if (!gor) { o.isaret.visible = false; o.ilk = true; continue; }
      const gecen = Math.min(2.5, (t - o.sonZ) / 1000);
      _h.set(d[0], d[1], d[2]); if (o.yavas) _h.addScaledVector(o.hiz, gecen);
      if (o.ilk) { o.poz.copy(_h); o.yaw = d[3]; o.ilk = false; }
      const k = 1 - Math.exp(-dt * (o.yavas ? 3 : 12));
      o.poz.lerp(_h, k);
      let fy = d[3] - o.yaw; fy = Math.atan2(Math.sin(fy), Math.cos(fy)); o.yaw += fy * k;
      o.pitch += (d[4] - o.pitch) * k; o.roll += (d[5] - o.roll) * k;
      o.grup.visible = o.poz.distanceToSquared(kamera.position) > 1.4;   // kameranın dibindeki dron görüşü kapatmasın (herkes aynı pistten kalkar)
      o.grup.position.copy(o.poz); _e.set(-o.pitch, o.yaw, -o.roll, 'YXZ'); o.grup.quaternion.setFromEuler(_e);
      o.etiket.position.copy(o.poz); o.isaret.position.copy(o.poz);
      for (const p of o.pervaneler) p.rotation.y += dt * 40;
      o.isaret.visible = t < o.isaretSon;
    }
    // kendi işaretim kendi dronumun üstünde
    if (benIsaret && benIsaret.visible) { if (uc && uçusta && t < benIsaret.userData.son) benIsaret.position.copy(uc.poz); else benIsaret.visible = false; }
    isikAdim(dt);
  }
  let benIsaret = null;
  function isaretGoster(slot, k) {
    const [e, a] = ISARETLER[k];
    const kim = slot === O.benSlot ? 'Sen' : ad(slot, slot === 0 ? 0 : (O.rol === 'ogretmen' ? (O.uyeler.get(slot) || {}).kus : (O.liste.find((x) => x[0] === slot) || [0, 0])[1]));
    tost(`${e} ${kim}: ${a}`, renk(slot));
    if (slot === O.benSlot) {
      if (!benIsaret) { benIsaret = new THREE.Sprite(new THREE.SpriteMaterial({ sizeAttenuation: false, depthTest: false, transparent: true })); benIsaret.scale.set(0.06, 0.06, 1); benIsaret.center.set(0.5, -1.2); benIsaret.renderOrder = 21; sahne.add(benIsaret); }
      benIsaret.material.map = isaretDoku(k); benIsaret.material.needsUpdate = true; benIsaret.visible = true; benIsaret.userData.son = performance.now() + 3500;
      if (k === 1 && uc) isaretIsigi(uc.poz, renk(slot));
      return;
    }
    const o = uzak.get(slot); if (!o) return;
    o.isaret.material.map = isaretDoku(k); o.isaret.material.needsUpdate = true; o.isaretSon = performance.now() + 3500;
    if (k === 1) isaretIsigi(o.poz, renk(slot));   // "Buraya gel": o noktada kısa süreli renkli ışık
  }

  /* ---------- ışık sütunları: öğretmenin toplanma ışığı, "Buraya gel" işaretleri ---------- */
  const isiklar = [];
  function isikMesh(r, yar, renkK) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(yar, yar, 260, 20, 1, true), new THREE.MeshBasicMaterial({ color: renkK, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 5; sahne.add(m); return m;
  }
  function isaretIsigi(p, renkK) {
    const m = isikMesh(0, 1.2, renkK); m.position.set(p.x, p.y + 100, p.z);
    isiklar.push({ m, son: performance.now() + 20000 });
  }
  let toplanIsik = null;
  function isikKur() {
    if (O.toplan && !toplanIsik) toplanIsik = isikMesh(0, 6, '#ffcf3d');
    if (!O.toplan && toplanIsik) { sahne.remove(toplanIsik); toplanIsik.geometry.dispose(); toplanIsik.material.dispose(); toplanIsik = null; }
    if (toplanIsik) toplanIsik.position.set(O.toplan.x, O.toplan.y + 100, O.toplan.z);
  }
  function isikAdim() {
    const t = performance.now(), uçusta = durum === 'ucus' || durum === 'sonuc';
    for (let i = isiklar.length - 1; i >= 0; i--) {
      const s = isiklar[i]; s.m.visible = uçusta; s.m.material.opacity = 0.22 * Math.min(1, (s.son - t) / 3000);
      if (t > s.son) { sahne.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); isiklar.splice(i, 1); }
    }
    if (toplanIsik) { toplanIsik.visible = uçusta; toplanIsik.material.opacity = 0.18 + 0.08 * Math.sin(t / 300); }
  }
  function toplananSay() {
    if (!O.toplan) return null;
    let n = 0, top = 0;
    for (const [, o] of uzak) { if (!o.hedef || o.hedef[6] !== 1) continue; top++; if (Math.hypot(o.poz.x - O.toplan.x, o.poz.z - O.toplan.z) < 14) n++; }
    return { n, top };
  }

  /* =====================================================================
     ARAYÜZ: menüde "Birlikte uç" kutusu, uçuşta işaret düğmeleri
     ===================================================================== */
  const css = document.createElement('style');
  css.textContent = `
#birKutu{border-top:1px solid var(--cizgi,rgba(255,255,255,.12));padding-top:14px}
#birKutu .bir-sira{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
#birKutu input{font:700 18px/1 var(--f-govde,system-ui);letter-spacing:.18em;text-transform:uppercase;width:9.5em;padding:9px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit}
#birKutu select{font:500 14px var(--f-govde,system-ui);padding:8px;border-radius:8px;background:transparent;color:inherit;border:1px solid rgba(127,127,127,.5)}
#birKutu select option{color:#111}
#birKutu button.bir-d{font:600 14px var(--f-govde,system-ui);padding:9px 14px;border-radius:8px;border:1px solid rgba(127,127,127,.5);background:rgba(127,127,127,.12);color:inherit;cursor:pointer}
#birKutu button.bir-ana{background:var(--itki,#ffb04a);color:#1a1205;border-color:transparent}
#birKutu .bir-kod{font:800 30px/1.1 var(--f-baslik,system-ui);letter-spacing:.12em}
#birKutu .bir-durum{font-size:13px;margin:6px 0;color:var(--soluk,#9aa)}
#birKutu .bir-durum.hata{color:#ff8a7a}
#birKutu ul{list-style:none;padding:0;margin:6px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 10px;font-size:14px}
#birKutu li{display:flex;align-items:center;gap:6px}
#birKutu li i{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}
#birKutu li button{margin-left:auto;font-size:12px;padding:2px 8px;border-radius:6px;border:1px solid rgba(127,127,127,.5);background:none;color:inherit;cursor:pointer}
#birHud{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:none;gap:6px;align-items:center;pointer-events:auto;z-index:12;background:rgba(12,20,21,.72);padding:6px 8px;border-radius:14px}
body.birlikte #birHud{display:flex}
#birHud button{font-size:24px;line-height:1;width:46px;height:46px;border-radius:12px;border:0;background:rgba(255,255,255,.1);cursor:pointer;color:#fff}
#birHud button:active{transform:scale(.92)}
#birHud button.bir-y{font:600 13px var(--f-govde,system-ui);width:auto;padding:0 12px}
#birHud button.bir-y[aria-pressed="true"]{background:#ffcf3d;color:#1a1205}
#birHud .bir-say{font:600 13px var(--f-govde,system-ui);color:#fff;padding:0 6px;white-space:nowrap}
#birTost{position:absolute;left:50%;bottom:calc(74px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;flex-direction:column-reverse;align-items:center;gap:4px;pointer-events:none;z-index:12}
#birTost div{background:rgba(12,20,21,.82);color:#fff;font:600 15px var(--f-govde,system-ui);padding:6px 12px;border-radius:10px;border-left:4px solid #ffcf3d;transition:opacity .4s}
body.ikiPilot #birHud,body.ikiPilot #birTost{display:none}
@media (max-width:700px){#birHud button{width:38px;height:38px;font-size:20px}#birHud{bottom:calc(150px + env(safe-area-inset-bottom,0px))}#birTost{bottom:calc(205px + env(safe-area-inset-bottom,0px))}}
`;
  document.head.append(css);

  const kutu = document.createElement('div'); kutu.id = 'birKutu';
  const ayarlar = document.querySelector('#menu .ayarlar');
  if (ayarlar) ayarlar.after(kutu);
  const hud = $('hud');
  const birHud = document.createElement('div'); birHud.id = 'birHud'; birHud.setAttribute('role', 'toolbar'); birHud.setAttribute('aria-label', 'Hazır işaretler');
  const birTost = document.createElement('div'); birTost.id = 'birTost'; birTost.setAttribute('aria-live', 'polite');
  hud.append(birHud, birTost);

  let durumMetin = '', durumHata = false;
  function durumYaz(m, hata) { durumMetin = m; durumHata = !!hata; const e = kutu.querySelector('.bir-durum'); if (e) { e.textContent = m; e.classList.toggle('hata', !!hata); } }
  function tost(m, renkK) {
    const d = document.createElement('div'); d.textContent = m; if (renkK) d.style.borderLeftColor = renkK;
    birTost.prepend(d); while (birTost.children.length > 3) birTost.lastChild.remove();
    setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 450); }, 3200);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let kodOn = '';
  try { kodOn = kodTemiz(new URLSearchParams(location.search).get('oda') || ''); } catch (e) {}

  function uyeListesi() {
    if (O.rol === 'ogretmen') {
      const s = [...O.uyeler.values()].sort((a, b) => a.slot - b.slot);
      if (!s.length) return '<p class="bir-durum">Henüz kimse yok. Öğrenciler menüde "Birlikte uç"a kodu yazar.</p>';
      return '<ul>' + s.map((u) => `<li><i style="background:${renk(u.slot)}"></i>${esc(ad(u.slot, u.kus))}${u.yavas ? ' <small>(yavaş hat)</small>' : u.bagli ? '' : ' <small>(bağlanıyor)</small>'}<button type="button" data-cikar="${u.slot}" title="Odadan çıkar">Çıkar</button></li>`).join('') + '</ul>';
    }
    if (O.liste.length) return '<ul>' + O.liste.map(([s, k]) => `<li><i style="background:${renk(s)}"></i>${esc(s === O.benSlot ? ad(s, k) + ' (sen)' : ad(s, k))}</li>`).join('') + '</ul>';
    return '';
  }
  function arayuz() {
    const bagli = O.rol === 'ogretmen' || (O.rol === 'ogrenci' && ((O.g && O.g.readyState === 'open') || O.yavas));
    document.body.classList.toggle('birlikte', !!bagli);
    let h = '<h2><span>👥</span> Birlikte uç · sınıf odası</h2>';
    if (!O.rol) {
      h += '<p class="alt-not">Aynı haritada arkadaşlarınla uç. Yazışma yok; yalnızca hazır işaretler (👋 📍 ⭐ 🆘 👍 🎉). Kodu öğretmenin verir.</p>' +
        `<div class="bir-sira"><input id="birKod" maxlength="7" autocomplete="off" spellcheck="false" placeholder="KOD" aria-label="Oda kodu" value="${esc(kodOn ? kodGoster(kodOn) : '')}">` +
        `<select id="birKus" aria-label="Çağrı adın">${KUSLAR.map((k, i) => `<option value="${i}"${i === O.kus ? ' selected' : ''}>${k}</option>`).join('')}</select>` +
        '<button class="bir-d bir-ana" type="button" id="birKatil">Odaya katıl</button></div>' +
        '<details><summary>Öğretmenim: oda aç</summary><p class="alt-not">Bu cihaz kule olur: öğrencilerin konumunu toplar ve dağıtır. Akıllı tahtada ya da öğretmen bilgisayarında aç, uçuş sırasında sayfayı kapatma. Kod bu cihaza bağlıdır; her derste aynı kalır.</p>' +
        '<div class="bir-sira"><button class="bir-d" type="button" id="birAc">Oda aç</button></div></details>';
    } else if (O.rol === 'ogretmen') {
      const n = O.uyeler.size;
      h += `<div class="bir-sira"><span>Sınıf kodu</span> <span class="bir-kod">${kodGoster(O.kod)}</span></div>` +
        `<div class="bir-sira"><button class="bir-d" type="button" id="birKilit" aria-pressed="${O.kilit}">${O.kilit ? '🔒 Kilitli · aç' : '🔓 Kilitle'}</button>` +
        '<button class="bir-d" type="button" id="birKapat">Odayı kapat</button><button class="bir-d" type="button" id="birYeniKod" title="Kod sızdıysa: yeni kod üretir, eski kod bir daha çalışmaz">Yeni kod üret</button></div>' +
        `<p class="alt-not">Odada ${n} öğrenci (en çok ${Math.min(16, AYAR.maksKisi || 16) - 1}). Uçuşta alttaki ⭐ çubuğunda "Toplan" ışığı ve kilit var.</p>` + uyeListesi();
    } else {
      h += `<div class="bir-sira"><span>Oda</span> <span class="bir-kod">${kodGoster(O.kod)}</span>${O.kilit ? ' <small>🔒</small>' : ''}<button class="bir-d" type="button" id="birAyril">Ayrıl</button></div>` + uyeListesi();
    }
    h += `<p class="bir-durum${durumHata ? ' hata' : ''}" role="status">${esc(durumMetin)}</p>`;
    kutu.innerHTML = h;
    // uçuş çubuğu
    let b = ISARETLER.map(([e, a], i) => `<button type="button" data-isaret="${i}" title="${a}" aria-label="${a}">${e}</button>`).join('');
    if (O.rol === 'ogretmen') b += `<button type="button" class="bir-y" data-komut="toplan" aria-pressed="${!!O.toplan}" title="Bulunduğun yere herkesin göreceği bir ışık sütunu diker">Toplan</button><button type="button" class="bir-y" data-komut="kilit" aria-pressed="${O.kilit}">${O.kilit ? '🔒' : '🔓'}</button>`;
    b += '<span class="bir-say" id="birSay"></span>';
    birHud.innerHTML = b;
  }
  kutu.addEventListener('click', (e) => {
    const t = e.target;
    if (t.id === 'birKatil') { const s = kutu.querySelector('#birKus'); O.kus = +s.value || 0; yaz(ANAHTAR_KUS, O.kus); katil(kutu.querySelector('#birKod').value); }
    else if (t.id === 'birAc') odaAc(false);
    else if (t.id === 'birKapat' || t.id === 'birAyril') { ayril(); durumYaz(t.id === 'birKapat' ? 'Oda kapatıldı.' : 'Odadan ayrıldın.'); }
    else if (t.id === 'birKilit') ogretmenKomut('kilit');
    else if (t.id === 'birYeniKod') { if (confirmYok()) { ayril(); odaAc(true); } }
    else if (t.dataset && t.dataset.cikar) cikar(+t.dataset.cikar);
  });
  function confirmYok() {   // tarayıcı onay kutusu yerine iki dokunuş: ilkinde düğme sorar
    const b = kutu.querySelector('#birYeniKod'); if (b.dataset.emin) return true;
    b.dataset.emin = '1'; b.textContent = 'Emin misin? Eski kod çalışmaz · tekrar dokun'; setTimeout(() => { if (b.isConnected) { delete b.dataset.emin; b.textContent = 'Yeni kod üret'; } }, 4000);
    return false;
  }
  kutu.addEventListener('input', (e) => { if (e.target.id === 'birKod') { const k = kodTemiz(e.target.value); e.target.value = k.length > 3 ? kodGoster(k) : k; } });
  kutu.addEventListener('keydown', (e) => { if (e.target.id === 'birKod' && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); kutu.querySelector('#birKatil').click(); } else e.stopPropagation(); });
  birHud.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.isaret) isaretYolla(+b.dataset.isaret);
    else if (b.dataset.komut) ogretmenKomut(b.dataset.komut);
    b.blur();
  });
  birHud.addEventListener('pointerdown', (e) => e.stopPropagation());

  let sayZ = 0;
  function adim(dt) {
    if (!O.rol && !uzak.size) return;
    if (O.rol === 'ogretmen') ogretmenAdim();
    else if (O.rol === 'ogrenci' && ((O.g && O.g.readyState === 'open') || O.yavas)) ogrenciAdim();
    ciz(dt);
    sayZ += dt; if (sayZ > 0.5) {
      sayZ = 0; const e = document.getElementById('birSay'); if (!e) return;
      const ts = toplananSay(), n = [...uzak.values()].filter((o) => o.grup.visible).length;
      e.textContent = ts && O.rol === 'ogretmen' ? `Işıkta ${ts.n}/${ts.top}` : `${n} pilot görünüyor`;
    }
  }

  arayuz();
  // harita değiştirip yeniden katılma (yalnız bu sekmede, kullanıcının az önceki tıklamasından sonra)
  try {
    const oto = sessionStorage.getItem('ucus-oda-otomatik');
    if (oto) { sessionStorage.removeItem('ucus-oda-otomatik'); if (oto === kodOn) setTimeout(() => katil(oto), 600); }
  } catch (e) {}
  addEventListener('pagehide', () => { if (O.rol) ayril(); });
  // öğretmen sekmesi arka plana düşerse (ekran çizilmez) kule yine de dağıtmaya devam etsin
  setInterval(() => { if (document.hidden && O.rol === 'ogretmen') ogretmenAdim(); }, 250);

  window.BIRLIKTE = { adim, get rol() { return O.rol; }, get kod() { return O.kod; }, get uyeSayisi() { return O.rol === 'ogretmen' ? O.uyeler.size : O.liste.length; } };
})();
