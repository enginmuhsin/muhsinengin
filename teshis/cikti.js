/* Teşhis · çıktı modülü
   Yapay zekâ gerektirmeden, tarayıcıda:
   - Teşhis raporu → PDF (sade) ve Word (.docx)
   - Gelişim planı → PDF (sade)
   - Ders paketi → ön test, ders notu, son test, ödev, kalıcılık (defter PDF) + öğretmen rehberi (sade PDF)
   Kütüphaneler ilk kullanımda CDN'den yüklenir. */
(function (G) {
  'use strict';
  const LIBS = {
    h2c: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    docx: 'https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js'
  };
  const FONTLAR = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Kalam:wght@400;700&display=swap';
  const yuklu = {};
  function script(url) {
    if (yuklu[url]) return yuklu[url];
    return (yuklu[url] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => { delete yuklu[url]; no(new Error('Kütüphane yüklenemedi: ' + url)); }; document.head.appendChild(s); }));
  }
  async function fontlar() {
    if (!document.querySelector('link[data-defter-font]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTLAR; l.dataset.defterFont = '1'; document.head.appendChild(l); }
    try { await Promise.all(['400 16px Kalam', '700 16px Kalam', '700 30px Caveat', '400 14px "IBM Plex Sans"', '600 14px "IBM Plex Sans"'].map(f => document.fonts.load(f))); await document.fonts.ready; } catch (e) { /* font yoksa da devam */ }
  }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // TeX'i düz metne çevir (Word ve dosya adları için)
  function duz(s) {
    return String(s || '').replace(/\\\(|\\\)/g, '').replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
      .replace(/\\sqrt\{([^}]*)\}/g, '√$1').replace(/\\overline\{([^}]*)\}/g, '($1 devirli)').replace(/\{,\}/g, ',').replace(/\\cdot/g, '·').replace(/\\lt/g, '<').replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥').replace(/\\gt/g, '>').replace(/\\pi/g, 'π').replace(/\\to/g, '→').replace(/\\ne/g, '≠').replace(/\\quad|\\,|\\ /g, ' ').replace(/\^\{([^}]*)\}/g, '^$1').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').replace(/&nbsp;/g, ' ').replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
  }
  const dosyaAdi = s => String(s || 'ogrenci').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().replace(/\s+/g, '_') || 'ogrenci';

  /* ---------------- sayfa stilleri ---------------- */
  const CSS = `
  .pdf-kok{position:fixed;left:0;top:0;z-index:-5;pointer-events:none}
  .pdf-perde{position:fixed;inset:0;z-index:9999;background:rgba(20,28,39,.82);color:#fff;display:flex;align-items:center;justify-content:center;font:600 16px system-ui,sans-serif;text-align:center;padding:24px}
  .sayfa{width:794px;height:1123px;position:relative;overflow:hidden;box-sizing:border-box;margin-bottom:12px}
  .sayfa *{box-sizing:border-box}
  .sayfa .govde{position:absolute;overflow:hidden}
  .sayfa .ayak{position:absolute;bottom:22px;left:0;right:0;text-align:center;font-size:11px}
  /* defter */
  .defter{background-color:#fdfaf1;background-image:linear-gradient(#dfe7f1 1px,transparent 1px),linear-gradient(90deg,#dfe7f1 1px,transparent 1px);background-size:22px 22px;font-family:Kalam,'Comic Sans MS',cursive;color:#1f2b3a;font-size:15.5px;line-height:1.5}
  .defter .kenar{position:absolute;left:74px;top:0;bottom:0;width:2px;background:#e36a6a}
  .defter .ust{position:absolute;top:22px;left:96px;right:40px;display:flex;justify-content:space-between;font-size:12.5px;color:#55657a}
  .defter .govde{top:58px;left:96px;right:44px;bottom:56px}
  .defter .ayak{color:#7a8798}
  .defter h1{font-family:Caveat,cursive;font-weight:700;font-size:36px;margin:0 0 4px;line-height:1.1}
  .defter h1 span,.defter h2 span{background:linear-gradient(transparent 55%,#fff07a 55%);padding:0 4px}
  .defter h2{font-family:Caveat,cursive;font-weight:700;font-size:27px;margin:14px 0 6px;line-height:1.15}
  .defter h2 span.mavi{background:linear-gradient(transparent 55%,#bfe3ff 55%)}
  .defter h2 span.pembe{background:linear-gradient(transparent 55%,#ffd0e0 55%)}
  .defter .alt{color:#55657a;font-size:14px;margin:0 0 10px}
  .defter .yonerge{border:1.5px dashed #8aa0b8;border-radius:8px;padding:6px 12px;margin:6px 0 12px;font-size:14.5px}
  .defter .not{background:#fff3a6;padding:10px 14px;margin:10px 0 12px;box-shadow:2px 3px 6px rgba(0,0,0,.12);transform:rotate(-.5deg);border-radius:2px}
  .defter .not.mavi{background:#dff0ff;transform:rotate(.4deg)}
  .defter .not b{font-family:Caveat,cursive;font-size:21px}
  .defter .kirmizi{border:2px solid #d64545;border-radius:8px;padding:8px 12px 8px 44px;margin:8px 0;color:#7d1d1d;position:relative}
  .defter .kirmizi .no{position:absolute;left:10px;top:7px;width:24px;height:24px;border-radius:50%;background:#d64545;color:#fff;font:700 14px/24px system-ui;text-align:center}
  .defter .soru{margin:10px 0 14px;padding-left:34px;position:relative}
  .defter .soru .sn{position:absolute;left:0;top:0;width:26px;height:26px;border:2px solid #2c4a6e;border-radius:50%;text-align:center;font:700 14px/22px system-ui;color:#2c4a6e}
  .defter .siklar{display:grid;grid-template-columns:repeat(var(--kol,5),1fr);gap:10px 12px;margin-top:6px}
  .defter .siklar div{white-space:nowrap}
  .defter .bos{height:var(--bosluk,70px)}
  .defter .kontrol{list-style:none;padding:0;margin:6px 0}
  .defter .kontrol li{padding-left:28px;position:relative;margin:4px 0}
  .defter .kontrol li:before{content:'';position:absolute;left:2px;top:4px;width:15px;height:15px;border:2px solid #2c4a6e;border-radius:3px}
  .defter .imza{font-family:Caveat,cursive;font-size:24px;margin-top:18px;text-align:right;padding-right:10px}
  .defter .kural{border-left:4px solid #2c7be5;padding:4px 0 4px 12px;margin:6px 0}
  .defter ol,.defter ul{margin:4px 0 8px;padding-left:22px}
  .defter .cozum{border-top:1.5px dotted #8aa0b8;margin-top:6px;padding-top:4px;color:#20476e}
  /* sade */
  .sade{background:#fff;font-family:'IBM Plex Sans',system-ui,sans-serif;color:#141c27;font-size:12.5px;line-height:1.45}
  .sade .ust{position:absolute;top:24px;left:48px;right:48px;display:flex;justify-content:space-between;font-size:10.5px;color:#566273;border-bottom:1px solid #d8dee6;padding-bottom:6px}
  .sade .govde{top:56px;left:48px;right:48px;bottom:52px}
  .sade .ayak{color:#8592a3}
  .sade h1{font-size:21px;margin:4px 0 2px}
  .sade h2{font-size:14.5px;margin:14px 0 6px;padding-bottom:3px;border-bottom:1.5px solid #141c27}
  .sade h3{font-size:12.5px;margin:10px 0 4px}
  .sade .alt{color:#566273;margin:0 0 8px}
  .sade table{border-collapse:collapse;width:100%;margin:4px 0 8px;font-size:11.5px}
  .sade th,.sade td{border:1px solid #cfd6df;padding:3px 6px;text-align:left;vertical-align:top}
  .sade th{background:#eef2f6;font-weight:600}
  .sade td.n{text-align:right;font-variant-numeric:tabular-nums}
  .sade .kutu{border:1px solid #cfd6df;border-left:4px solid #2c7be5;padding:6px 10px;margin:6px 0;background:#f7f9fb}
  .sade .kutu.uyari{border-left-color:#d68a00;background:#fff8ec}
  .sade ul,.sade ol{margin:3px 0 6px;padding-left:20px}
  .sade li{margin:1px 0}
  .sade .chip{display:inline-block;padding:0 6px;border-radius:9px;font-size:10.5px;font-weight:600}
  .sade .c-Hakim{background:#dcf3e4;color:#11603a}.sade .c-Gelişiyor{background:#fff1cc;color:#7a5200}.sade .c-Eksik{background:#ffe2cc;color:#8a3c00}.sade .c-Kritik{background:#ffd6d6;color:#8a1111}
  .sade .soru{margin:6px 0 8px;padding-left:26px;position:relative}
  .sade .soru .sn{position:absolute;left:0;top:0;font-weight:700}
  .sade .siklar{display:grid;grid-template-columns:repeat(var(--kol,5),1fr);gap:6px 10px;margin-top:3px}
  .sade .mono{font-family:'IBM Plex Mono',monospace;font-size:11px}
  .sade .kucuk{font-size:10.5px;color:#566273}
  mjx-container{display:inline-block!important;margin:0!important}
  mjx-container[display="true"]{display:block!important;text-align:center;margin:4px 0!important}
  `;
  function stil() { if (!document.getElementById('cikti-css')) { const s = document.createElement('style'); s.id = 'cikti-css'; s.textContent = CSS; document.head.appendChild(s); } }

  /* ---------------- sayfalama ve PDF ---------------- */
  // belge: {tur:'defter'|'sade', ust:[sol, sag], baslikAyak, bloklar:[html]}
  async function sayfala(kok, belge) {
    const pages = [];
    const yeni = () => {
      const p = document.createElement('div'); p.className = 'sayfa ' + belge.tur;
      p.innerHTML = (belge.tur === 'defter' ? '<div class="kenar"></div>' : '') + `<div class="ust"><span>${belge.ust[0] || ''}</span><span>${belge.ust[1] || ''}</span></div><div class="govde"></div><div class="ayak"></div>`;
      kok.appendChild(p); pages.push(p); return p.querySelector('.govde');
    };
    // ölçüm alanı: blokları önce bir sayfa gövdesinde dizip MathJax ile işle
    let g = yeni();
    // her blok tek parça taşınır (başlık içeriğinden ayrılmaz); sayfaya hiç sığmayan blok çocuklarına ayrılır
    const tmp = document.createElement('div'); tmp.innerHTML = belge.bloklar.map(b => `<div class="blok">${b}</div>`).join(''); const parcalar = [...tmp.children];
    g.append(...parcalar);
    if (G.MathJax && G.MathJax.typesetPromise) { try { await (G.MathJax.startup && G.MathJax.startup.promise); await G.MathJax.typesetPromise([g]); } catch (e) { console.warn(e); } }
    // svg'leri resme çevir (html2canvas uyumu)
    g.querySelectorAll('mjx-container svg').forEach(svg => {
      try {
        const r = svg.getBoundingClientRect(); const clone = svg.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', r.width); clone.setAttribute('height', r.height);
        const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
        img.style.width = r.width + 'px'; img.style.height = r.height + 'px'; img.style.verticalAlign = svg.style.verticalAlign || getComputedStyle(svg).verticalAlign;
        svg.replaceWith(img);
      } catch (e) { }
    });
    await Promise.all([...g.querySelectorAll('img')].map(im => im.decode ? im.decode().catch(() => { }) : null));
    // akıt
    const kuyruk = [...g.children]; g.innerHTML = '';
    while (kuyruk.length) {
      const el = kuyruk.shift();
      g.appendChild(el);
      if (g.scrollHeight <= g.clientHeight + 1) continue;
      if (g.children.length > 1) { g.removeChild(el); g = yeni(); g.appendChild(el); }
      if (g.scrollHeight > g.clientHeight + 1 && el.children.length > 1) {   // boş sayfaya da sığmıyor: parçala
        g.removeChild(el); kuyruk.unshift(...el.children);
      }
    }
    pages.forEach((p, i) => { p.querySelector('.ayak').textContent = (belge.baslikAyak ? belge.baslikAyak + ' · ' : '') + (i + 1) + ' / ' + pages.length; });
    return pages;
  }
  async function pdfOlustur(belgeler, ilerleme) {
    stil(); await fontlar();
    await Promise.all([script(LIBS.h2c), script(LIBS.jspdf)]);
    const perde = document.createElement('div'); perde.className = 'pdf-perde'; perde.textContent = 'PDF hazırlanıyor…'; document.body.appendChild(perde);
    const kok = document.createElement('div'); kok.className = 'pdf-kok'; document.body.appendChild(kok);
    const sonuc = [];
    try {
      for (const b of belgeler) {
        perde.textContent = 'PDF hazırlanıyor: ' + b.dosya; if (ilerleme) ilerleme(b.dosya);
        kok.innerHTML = '';
        const pages = await sayfala(kok, b);
        const pdf = new G.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
        for (let i = 0; i < pages.length; i++) {
          pages.forEach((p, j) => { p.style.display = j === i ? '' : 'none'; });   // yakalanan sayfa en üstte dursun
          const c = await G.html2canvas(pages[i], { scale: 2, useCORS: true, backgroundColor: null, logging: false, scrollX: 0, scrollY: 0, windowWidth: 900, windowHeight: 1200 });
          if (i) pdf.addPage();
          pdf.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, 595.28, 841.89);
        }
        sonuc.push({ dosya: b.dosya, blob: pdf.output('blob'), sayfa: pages.length });
      }
    } finally { kok.remove(); perde.remove(); }
    return sonuc;
  }
  async function indir(dosya, blob) {
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = dosya; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }

  /* ---------------- ortak parçalar ---------------- */
  const sikHTML = (q, kol) => {
    const uzun = q.opts.some(o => duz(o).length > 14) ? 2 : q.opts.some(o => duz(o).length > 7) ? 3 : 5;
    return `<div class="siklar" style="--kol:${kol || uzun}">${q.opts.map((o, i) => `<div><b>${'ABCDE'[i]})</b> ${o}</div>`).join('')}</div>`;
  };
  // q.fig: soruya ait SVG şekil (geometri). Şekiller ölçekli değildir.
  const figHTML = q => q.fig ? `<div class="fig" style="margin:6px 0 4px;max-width:300px">${q.fig}</div>` : '';
  const soruHTML = (q, no, bosluk) => `<div class="soru"><span class="sn">${no}</span><div>${q.stem}</div>${figHTML(q)}${sikHTML(q)}${bosluk ? `<div class="bos" style="--bosluk:${bosluk}px"></div>` : ''}</div>`;
  const imza = '<div class="imza">Başarılar dilerim, Muhsin ENGİN</div>';
  const yonerge = 'Bilmediğin soruyu boş bırak, tahmin yapma. Her sorunun altına işlemini yaz.';

  /* ================= TEŞHİS RAPORU ================= */
  // A = analyze(sid) çıktısı; ctx: {S, ogrenci, stOf, scoreAttempt}
  function raporVerisi(A, ctx) {
    const { S } = ctx;
    const tested = Object.keys(A.topicM).sort();
    const testler = tested.map(tid => {
      const a = A.topicM[tid].a, sc = A.topicM[tid].sc, T = S.tests[tid];
      const kd = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
      sc.per.forEach(p => { const d = p.q.d || 2; kd[d][1]++; if (p.ok) kd[d][0]++; });
      const bit = new Date(a.date), bas = a.dur ? new Date(bit - a.dur * 1000) : null;
      return { tid, ad: S.topics[tid].name, a, sc, T, kd, bas, bit, dk: a.dur ? a.dur / 60 : null };
    });
    const top = testler.reduce((s, t) => { s.D += t.sc.D; s.Y += t.sc.Y; s.B += t.sc.B; s.N += t.sc.N; [1, 2, 3].forEach(k => { s.kd[k][0] += t.kd[k][0]; s.kd[k][1] += t.kd[k][1]; }); return s; }, { D: 0, Y: 0, B: 0, N: 0, kd: { 1: [0, 0], 2: [0, 0], 3: [0, 0] } });
    // soru düzeyi gözlemler
    const yanlis = [], bos = [], hizliDogru = [], yavasDogru = [], aceleci = [];
    testler.forEach(t => t.sc.per.forEach(p => {
      const tm = (t.a.times || [])[p.i], q = p.q;
      if (p.blank) bos.push({ q, tm, tid: t.tid });
      else if (!p.ok) { yanlis.push({ q, x: p.x, tm, not: (q.dist || {})[p.x], tid: t.tid }); if (tm && q.t && tm < 0.45 * q.t) aceleci.push({ q, tm }); }
      else if (tm && q.t) { if (tm < 0.35 * q.t) hizliDogru.push({ q, tm }); else if (tm > 1.6 * q.t) yavasDogru.push({ q, tm }); }
    }));
    // otomatik gözlemler
    const goz = [];
    const yz = k => top.kd[k][1] ? top.kd[k][0] / top.kd[k][1] : null;
    if (yz(1) != null && yz(2) != null && yz(1) + 0.1 < yz(2)) goz.push(`Temel kademe başarısı (%${Math.round(100 * yz(1))}) orta kademenin (%${Math.round(100 * yz(2))}) altında. Temel sorulardaki kayıplar çoğunlukla bir kural ya da tanım bilgisine dayanıyorsa eksik genel temel değil, belirli araçlardır; yanlış ve boş listesine bakarak karar verin.`);
    else if (yz(1) != null && yz(1) < 0.6) goz.push(`Temel kademe başarısı %${Math.round(100 * yz(1))}: ortaokul temelinde eksik olabilir; plan ön koşullardan başlamalı.`);
    const hb = bos.filter(b => b.tm != null && b.tm < 25);
    if (hb.length) goz.push(`${hb.length} boş soruya 25 saniyeden kısa bakılmış (denenmemiş): ${hb.map(b => b.q.id).join(', ')}. Bunlar bilgi eksiği kadar sebat ya da süre yönetimiyle de ilgili olabilir.`);
    if (hizliDogru.length >= 3) goz.push(`${hizliDogru.length} soru beklenen sürenin %35'inden kısa sürede doğru yanıtlanmış (${hizliDogru.map(h => h.q.id).join(', ')}). Site süreyi ekranda açık olan soruya yazar; öğrenci kâğıtta önden çözdüyse süreler kayar. İlk derste bu soruların denk formunu sesli çözdürerek doğrulayın.`);
    if (yavasDogru.length >= 3) goz.push(`${yavasDogru.length} soru doğru ama beklenen sürenin 1,6 katından uzun sürede çözülmüş: bilgi var, akıcılık eksik. Derslere süreli kısa bloklar ekleyin.`);
    const asim = testler.filter(t => t.dk && t.T && t.dk > t.T.minutes);
    if (asim.length) goz.push(`Önerilen süre ${asim.map(t => t.tid).join(', ')} testlerinde aşılmış.`);
    const erken = testler.filter(t => t.dk && t.T && t.dk < 0.6 * t.T.minutes && t.sc.B >= 2);
    const cok = testler.filter(t => (t.a.starts || 0) > 1);
    if (cok.length) goz.push(`Link birden çok kez başlatılmış: ${cok.map(t => `${t.tid} (${t.a.starts} kez)`).join(', ')}. Öğrenci testi açıp kapatmış ve yeniden başlamış; ilk açılışta soruları görmüş olabilir.`);
    const sunucu = testler.filter(t => t.a.started && t.a.dur).map(t => ({ t, dk: (new Date(t.a.date) - new Date(t.a.started)) / 60000 })).filter(x => x.dk > x.t.a.dur / 60 + 5);
    if (sunucu.length) goz.push(`İlk başlatmadan gönderime geçen süre ekrandaki süreden uzun: ${sunucu.map(x => `${x.t.tid} ${Math.round(x.dk)} dk (ekranda ${Math.round(x.t.a.dur / 60)} dk)`).join(', ')}.`);
    if (erken.length) goz.push(`${erken.map(t => t.tid).join(', ')}: süre dolmadan bitirilmiş ve boş bırakılmış. Sorun bilgi kadar sebat olabilir.`);
    // oturum düzeni
    const sirali = testler.filter(t => t.bas).sort((a, b) => a.bas - b.bas);
    const molalar = []; for (let i = 1; i < sirali.length; i++) { const ara = (sirali[i].bas - sirali[i - 1].bit) / 60000; if (ara > 30 && ara < 12 * 60) molalar.push(`${sirali[i - 1].tid} ile ${sirali[i].tid} arasında ${Math.round(ara)} dk`); }
    // ön koşul
    const onk = tested.map(tid => ({ tid, pre: S.topics[tid].pre.map(p => ({ p, m: A.topicM[p] ? A.topicM[p].m : null })) }));
    const zayifKok = tested.filter(t => A.topicM[t].m < 0.5);
    const bekle = S.cur.topics.filter(t => !A.topicM[t.id] && t.pre.some(p => zayifKok.includes(p))).map(t => t.id);
    const uygulanmamis = S.ready.filter(id => !A.topicM[id]);
    return { tested, testler, top, yanlis, bos, hizliDogru, yavasDogru, aceleci, goz, molalar, zayifKok, bekle, uygulanmamis, onk };
  }
  const saat = d => d ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
  const gun = d => d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const yuzde = x => x == null ? '—' : '%' + Math.round(100 * x);
  const virg = x => String(x).replace('.', ',');

  function raporBloklari(A, ctx) {
    const { S, ogrenci, stOf } = ctx; const R = raporVerisi(A, ctx); const B = [];
    const tarihler = [...new Set(R.testler.map(t => gun(t.bit)))];
    B.push(`<h1>Teşhis Raporu · ${esc(ogrenci)}</h1><p class="alt">${R.tested.length} test · ${tarihler.join(', ')} · Rapor tarihi ${gun(new Date())}</p>`);
    B.push(`<div class="kutu"><b>Genel:</b> ${R.top.D}/${R.top.N} doğru (${yuzde(R.top.D / R.top.N)}), ${R.top.Y} yanlış, ${R.top.B} boş · net ${virg((R.top.D - R.top.Y / 4).toFixed(2))}. Kademe (doğru/soru): temel ${R.top.kd[1][0]}/${R.top.kd[1][1]}, orta ${R.top.kd[2][0]}/${R.top.kd[2][1]}, zor ${R.top.kd[3][0]}/${R.top.kd[3][1]}.</div>`);
    B.push(`<h2>Test özeti</h2><table><tr><th>Test</th><th>D</th><th>Y</th><th>B</th><th>Net</th><th>Süre</th><th>Saat</th><th>Temel · orta · zor</th><th>Hakimiyet</th></tr>${R.testler.map(t => `<tr><td>${t.tid} ${esc(t.ad)}</td><td class="n">${t.sc.D}/${t.sc.N}</td><td class="n">${t.sc.Y}</td><td class="n">${t.sc.B}</td><td class="n">${virg(t.sc.net.toFixed(2))}</td><td class="n">${t.dk ? virg(t.dk.toFixed(1)) + ' / ' + (t.T ? t.T.minutes : '?') + ' dk' : '—'}</td><td>${t.bas ? saat(t.bas) + '–' + saat(t.bit) : ''}</td><td>${[1, 2, 3].map(k => t.kd[k][0] + '/' + t.kd[k][1]).join(' · ')}</td><td>${yuzde(A.topicM[t.tid].m)}</td></tr>`).join('')}</table>`);
    if (R.goz.length || R.molalar.length) B.push(`<h2>Otomatik gözlemler</h2><ul>${R.goz.map(g => `<li>${esc(g)}</li>`).join('')}${R.molalar.length ? `<li>Oturum araları: ${R.molalar.join('; ')}.</li>` : ''}</ul>`);
    // kazanım karnesi, konu konu (her konu ayrı blok → sayfa bölünmesi temiz)
    R.testler.forEach(t => {
      const Tp = S.topics[t.tid];
      B.push(`<h3>${t.tid} ${esc(t.ad)} · kazanım karnesi</h3><table><tr><th style="width:62px">Kazanım</th><th>Açıklama</th><th style="width:78px">Durum</th><th style="width:118px">Sorular</th></tr>${Tp.k.map(k => {
        const kk = A.K[k.id]; if (!kk || kk.m == null) return '';
        const s = stOf(kk.m).t; const sorular = t.sc.per.filter(p => p.q.k.includes(k.id)).map(p => (p.ok ? '✓' : p.blank ? '·' : '✗') + 'd' + p.q.d).join(' ');
        return `<tr><td class="mono">${k.id}</td><td>${esc(k.t)}</td><td><span class="chip c-${s}">${s} ${yuzde(kk.m)}</span></td><td class="mono">${sorular}</td></tr>`;
      }).join('')}</table>`);
    });
    B.push(`<p class="kucuk">✓ doğru · ✗ yanlış · · boş; d1 temel, d2 orta, d3 zor. Hakimiyet: kademe ağırlıklı, az soruya karşı düzeltilmiş oran (Hakim ≥ %75, Gelişiyor %55–74, Eksik %35–54, Kritik < %35).</p>`);
    if (A.pri.length) B.push(`<h2>Öncelikli kazanımlar</h2><table><tr><th>#</th><th>Kazanım</th><th>Durum</th><th>P</th><th>Gerekçe</th></tr>${A.pri.slice(0, 10).map((p, i) => `<tr><td class="n">${i + 1}</td><td><span class="mono">${p.id}</span> ${esc(p.t)}</td><td><span class="chip c-${stOf(p.m).t}">${stOf(p.m).t}</span></td><td class="n">${virg(p.P.toFixed(2))}</td><td>${p.reasons.map(r => esc(r.t)).join('; ') || '—'}</td></tr>`).join('')}</table>`);
    if (R.yanlis.length) B.push(`<h2>Yanlışlar</h2><p class="kucuk">Şıktan çıkarılan yanılgılar tahmindir.</p><ul>${R.yanlis.map(w => `<li><span class="mono">${w.q.id}</span> (${['', 'temel', 'orta', 'zor'][w.q.d]}) ${w.x} işaretledi, doğrusu ${w.q.ans}${w.tm != null ? ', ' + w.tm + ' sn' : ''}. ${w.not ? 'Seçtiği şık şunu düşündürüyor: ' + w.not + '.' : ''}</li>`).join('')}</ul>`);
    if (R.bos.length) {
      const den = R.bos.filter(b => b.tm != null && b.tm < 25), ugr = R.bos.filter(b => !(b.tm != null && b.tm < 25));
      B.push(`<h2>Boşlar</h2><ul>${den.length ? `<li><b>Denemedi (25 sn'den kısa):</b> ${den.map(b => `${b.q.id} (${b.tm} sn)`).join(', ')}</li>` : ''}${ugr.length ? `<li><b>Denedi, bıraktı:</b> ${ugr.map(b => `${b.q.id}${b.tm != null ? ' (' + b.tm + ' sn)' : ''}`).join(', ')}</li>` : ''}</ul>`);
    }
    if (R.hizliDogru.length || R.yavasDogru.length || R.aceleci.length) B.push(`<h2>Süre okuması</h2><ul>${R.yavasDogru.length ? `<li><b>Yavaş doğru:</b> ${R.yavasDogru.map(x => `${x.q.id} (${x.tm}/${x.q.t} sn)`).join(', ')}</li>` : ''}${R.hizliDogru.length ? `<li><b>Çok hızlı doğru:</b> ${R.hizliDogru.map(x => `${x.q.id} (${x.tm}/${x.q.t} sn)`).join(', ')}</li>` : ''}${R.aceleci.length ? `<li><b>Aceleci yanlış:</b> ${R.aceleci.map(x => `${x.q.id} (${x.tm}/${x.q.t} sn)`).join(', ')}</li>` : ''}</ul><p class="kucuk">Parantez içi: harcanan / beklenen saniye.</p>`);
    if (A.miscon.length) {
      const by = {}; A.miscon.forEach(m => { (by[m.text] = by[m.text] || []).push(m.qid); });
      B.push(`<h2>Kavram yanılgıları (tahmin)</h2><ul>${Object.entries(by).map(([t, ids]) => `<li>${esc(t)} <span class="kucuk">(${ids.join(', ')})</span></li>`).join('')}</ul>`);
    }
    B.push(`<h2>Ön koşul durumu ve sonraki adım</h2><ul>${R.zayifKok.length ? `<li>%50'nin altındaki konular: ${R.zayifKok.join(', ')}. ${R.bekle.filter(x => S.ready.includes(x)).length ? `Bunlara dayanan ve henüz uygulanmamış testler (${R.bekle.filter(x => S.ready.includes(x)).join(', ')}) bu konular güçlenene kadar bekletilebilir.` : ''}</li>` : '<li>Test edilen konuların hiçbiri %50\'nin altında değil; ön koşul ağacında ilerlemeye engel yok.</li>'}${R.uygulanmamis.length ? `<li>Henüz uygulanmamış hazır testler: ${R.uygulanmamis.join(', ')}.</li>` : ''}</ul>`);
    return { bloklar: B, veri: R };
  }

  async function raporPDF(A, ctx) {
    const { bloklar } = raporBloklari(A, ctx);
    const dosya = `${dosyaAdi(ctx.ogrenci)}_Teshis_Raporu.pdf`;
    const [r] = await pdfOlustur([{ tur: 'sade', dosya, ust: ['Teşhis Raporu · ' + esc(ctx.ogrenci), 'Hazırlayan: Muhsin ENGİN'], baslikAyak: 'Teşhis Raporu', bloklar }]);
    await indir(r.dosya, r.blob); return r;
  }

  async function raporDOCX(A, ctx) {
    await script(LIBS.docx); const D = G.docx; const { S, ogrenci, stOf } = ctx; const R = raporVerisi(A, ctx);
    const P = (t, o = {}) => new D.Paragraph({ children: [new D.TextRun({ text: duz(t), bold: o.b, size: o.size, color: o.color })], heading: o.h, spacing: { after: 80 } });
    const hucre = (t, o = {}) => new D.TableCell({ children: [new D.Paragraph({ children: [new D.TextRun({ text: duz(String(t)), bold: o.b, size: 18 })] })], shading: o.b ? { fill: 'EEF2F6' } : undefined });
    const tablo = (bas, satirlar) => new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: [new D.TableRow({ children: bas.map(b => hucre(b, { b: true })) }), ...satirlar.map(s => new D.TableRow({ children: s.map(x => hucre(x)) }))] });
    const C = [];
    C.push(P('Teşhis Raporu · ' + ogrenci, { h: D.HeadingLevel.TITLE }));
    C.push(P(`${R.tested.length} test · Rapor tarihi ${gun(new Date())} · Hazırlayan: Muhsin ENGİN`, { color: '566273' }));
    C.push(P(`Genel: ${R.top.D}/${R.top.N} doğru (${yuzde(R.top.D / R.top.N)}), ${R.top.Y} yanlış, ${R.top.B} boş. Kademe: temel ${R.top.kd[1][0]}/${R.top.kd[1][1]}, orta ${R.top.kd[2][0]}/${R.top.kd[2][1]}, zor ${R.top.kd[3][0]}/${R.top.kd[3][1]}.`, { b: true }));
    C.push(P('Test özeti', { h: D.HeadingLevel.HEADING_1 }));
    C.push(tablo(['Test', 'D', 'Y', 'B', 'Net', 'Süre', 'Saat', 'Temel · orta · zor', 'Hakimiyet'], R.testler.map(t => [t.tid + ' ' + t.ad, t.sc.D + '/' + t.sc.N, t.sc.Y, t.sc.B, virg(t.sc.net.toFixed(2)), t.dk ? virg(t.dk.toFixed(1)) + ' / ' + (t.T ? t.T.minutes : '?') + ' dk' : '—', t.bas ? saat(t.bas) + '–' + saat(t.bit) : '', [1, 2, 3].map(k => t.kd[k][0] + '/' + t.kd[k][1]).join(' · '), yuzde(A.topicM[t.tid].m)])));
    if (R.goz.length || R.molalar.length) { C.push(P('Otomatik gözlemler', { h: D.HeadingLevel.HEADING_1 })); R.goz.forEach(g => C.push(new D.Paragraph({ text: duz(g), bullet: { level: 0 } }))); if (R.molalar.length) C.push(new D.Paragraph({ text: 'Oturum araları: ' + R.molalar.join('; '), bullet: { level: 0 } })); }
    C.push(P('Kazanım karnesi', { h: D.HeadingLevel.HEADING_1 }));
    C.push(tablo(['Kazanım', 'Açıklama', 'Durum', 'Sorular'], R.testler.flatMap(t => S.topics[t.tid].k.filter(k => A.K[k.id] && A.K[k.id].m != null).map(k => [k.id, k.t, stOf(A.K[k.id].m).t + ' ' + yuzde(A.K[k.id].m), t.sc.per.filter(p => p.q.k.includes(k.id)).map(p => (p.ok ? '✓' : p.blank ? '·' : '✗') + 'd' + p.q.d).join(' ')]))));
    if (A.pri.length) { C.push(P('Öncelikli kazanımlar', { h: D.HeadingLevel.HEADING_1 })); C.push(tablo(['#', 'Kazanım', 'Durum', 'P', 'Gerekçe'], A.pri.slice(0, 10).map((p, i) => [i + 1, p.id + ' ' + p.t, stOf(p.m).t, virg(p.P.toFixed(2)), p.reasons.map(r => r.t).join('; ') || '—']))); }
    if (R.yanlis.length) { C.push(P('Yanlışlar (yanılgılar tahmindir)', { h: D.HeadingLevel.HEADING_1 })); R.yanlis.forEach(w => C.push(new D.Paragraph({ text: duz(`${w.q.id} (${['', 'temel', 'orta', 'zor'][w.q.d]}) ${w.x} işaretledi, doğrusu ${w.q.ans}${w.tm != null ? ', ' + w.tm + ' sn' : ''}. ${w.not ? 'Seçtiği şık şunu düşündürüyor: ' + w.not + '.' : ''}`), bullet: { level: 0 } }))); }
    if (R.bos.length) { C.push(P('Boşlar', { h: D.HeadingLevel.HEADING_1 })); R.bos.forEach(b => C.push(new D.Paragraph({ text: `${b.q.id}${b.tm != null ? ' (' + b.tm + ' sn)' : ''} · ${b.tm != null && b.tm < 25 ? 'denemedi' : 'denedi, bıraktı'}`, bullet: { level: 0 } }))); }
    C.push(P('Ön koşul durumu ve sonraki adım', { h: D.HeadingLevel.HEADING_1 }));
    C.push(new D.Paragraph({ text: R.zayifKok.length ? `%50'nin altındaki konular: ${R.zayifKok.join(', ')}. Dayanan testler bekletilebilir: ${R.bekle.filter(x => S.ready.includes(x)).join(', ') || '—'}.` : 'Test edilen konuların hiçbiri %50\'nin altında değil.', bullet: { level: 0 } }));
    if (R.uygulanmamis.length) C.push(new D.Paragraph({ text: 'Henüz uygulanmamış hazır testler: ' + R.uygulanmamis.join(', '), bullet: { level: 0 } }));
    const doc = new D.Document({ styles: { default: { document: { run: { font: 'Calibri', size: 21 } } } }, sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 900, right: 900 } } }, children: C }] });
    const blob = await D.Packer.toBlob(doc); const dosya = `${dosyaAdi(ogrenci)}_Teshis_Raporu.docx`; await indir(dosya, blob); return { dosya, blob };
  }

  /* ================= GELİŞİM PLANI PDF ================= */
  async function planPDF(p, ctx) {
    const { S, ogrenci, stOf, fmtDay } = ctx; const B = [];
    B.push(`<h1>Gelişim Planı · ${esc(ogrenci)}</h1><p class="alt">${p.settings.weeks} hafta · haftada ${p.settings.per} ders · ${p.settings.len} dk · oluşturma ${gun(new Date(p.created))}</p>`);
    if ((p.surum || 1) < 2) B.push(`<div class="kutu uyari">Bu plan teşhis sisteminin eski sürümüyle oluşturuldu: benzetmeler ve eski ödev tarifleri içerebilir. Panelde planı yeniden oluşturun.</div>`);
    if (p.tips.length) B.push(`<div class="kutu">${p.tips.map(esc).join('<br>')}</div>`);
    if (p.untested.length) B.push(`<div class="kutu uyari">Henüz uygulanmamış hazır testler: ${p.untested.join(', ')}. Sonuçlar gelince plan yeniden oluşturulur.</div>`);
    const weeks = {}; p.lessons.forEach((l, i) => { const w = Math.floor(i / p.settings.per); (weeks[w] = weeks[w] || []).push(l); });
    Object.entries(weeks).forEach(([w, ls]) => {
      B.push(`<h2>${+w + 1}. hafta</h2>`);
      ls.forEach(l => B.push(`<div style="border:1px solid #cfd6df;border-radius:6px;padding:6px 10px;margin:6px 0"><b>${l.i + 1}. ders · ${fmtDay(new Date(l.date))}</b> ${l.free ? '· Karma tekrar ve süreli deneme' : ''}<div class="kucuk">Isınma: ${l.review.join(', ') || 'önceki dersin ödev kontrolü'}</div>${l.blocks.map(b => `<div style="margin-top:4px"><span class="mono">${b.id}</span> ${esc(b.t)} <span class="chip c-${stOf(b.m).t}">${stOf(b.m).t}</span> <span class="kucuk">${b.cost} dk</span><ul>${b.phases.map(([m, t]) => `<li>${m} dk · ${esc(t)}</li>`).join('')}</ul></div>`).join('')}${l.hw.length ? `<div><b>Ödev:</b> ${esc(l.hw.join('; '))}</div>` : ''}${l.retest.length ? `<div><b>Yeniden ölçüm:</b> ${l.retest.join(', ')} kazanımları denk formla (aynı teşhis testi tekrar verilmez)</div>` : ''}${G.Uretec && l.blocks.some(b => G.Uretec.KALIPLAR[b.id]) ? '<div class="kucuk">Bu dersin paketi (ön test, ders notu, son test, ödev, kalıcılık) panelden üretilebilir.</div>' : ''}</div>`));
    });
    const dosya = `${dosyaAdi(ogrenci)}_Gelisim_Plani.pdf`;
    const [r] = await pdfOlustur([{ tur: 'sade', dosya, ust: ['Gelişim Planı · ' + esc(ogrenci), 'Hazırlayan: Muhsin ENGİN'], baslikAyak: 'Gelişim Planı', bloklar: B }]);
    await indir(r.dosya, r.blob); return r;
  }

  /* ================= DERS PAKETİ ================= */
  // Bir dersin bütün sorularını tek imza kümesiyle üretir (denk form, sayı tekrarı yok).
  const temizle = a => a.filter(Boolean);
  const aralik = (h, n) => n <= 1 ? h + '1' : h + '1–' + h + n;
  function paketVerisi(plan, ders, ctx) {
    const U = G.Uretec, DN = G.DersNotu || {};
    const surum = ((plan.paket || {})[ders.i] || 1);
    const tohum = `${ctx.sid}|${ders.i}|${surum}`;
    const yasak = new Set();
    const kaz = ders.blocks.filter(b => U.KALIPLAR[b.id]);
    const eksik = ders.blocks.filter(b => !U.KALIPLAR[b.id]).map(b => b.id);
    const u = (k, d, rol, j, kalip) => U.uret(k, d, `${tohum}|${rol}|${j}`, yasak, kalip);
    // ön, son ve kalıcılık aynı kalıptan (denk form): kalıp kazanım+kademe başına bir kez seçilir
    const kalipNo = (k, d) => U.hash(`${tohum}|olcum|${k}|${d}`);
    const ol = (k, d, rol, j) => u(k, d, rol, j, kalipNo(k, d));
    // Ders içi alıştırma, plandaki aşamalarla birebir: Kritik → 2 örnek + 3 kolay birlikte + 2 orta kendin;
    // Eksik → 1 örnek + 2 orta birlikte + 4 orta kendin; Gelişiyor → 1 örnek + 5 orta süreli blok.
    const PL = { Kritik: { ornek: [1, 2], birlikte: [1, 1, 1], kendin: [2, 2] }, Eksik: { ornek: [2], birlikte: [2, 2], kendin: [2, 2, 2, 2] }, 'Gelişiyor': { ornek: [2], birlikte: [], kendin: [2, 2, 2, 2, 2] } };
    const kazVeri = kaz.map(b => {
      const pl = PL[b.status] || PL.Eksik;
      const ornek = pl.ornek.map((d, j) => u(b.id, d, 'ornek', j)).filter(Boolean);
      const birlikte = pl.birlikte.map((d, j) => u(b.id, d, 'birlikte', j)).filter(Boolean);
      const kendin = pl.kendin.map((d, j) => u(b.id, d, 'kendin', j)).filter(Boolean);
      const tesh = ctx.A && ctx.A.K[b.id] ? ctx.A.K[b.id].wrongs.map(w => w.q.id) : [];
      return { b, dn: DN[b.id] || { baslik: b.t, kural: [], adimlar: [], dikkat: [] }, ornek, birlikte, kendin, sureli: b.status === 'Gelişiyor', tesh };
    });
    const tekil = kaz.length <= 2;
    const on = kaz.flatMap(b => [ol(b.id, 1, 'on', 1), ol(b.id, 2, 'on', 2)]);
    const son = kaz.flatMap(b => [ol(b.id, 1, 'son', 1), ol(b.id, 2, 'son', 2)]);
    const kal = kaz.flatMap(b => tekil ? [ol(b.id, 1, 'kal', 1), ol(b.id, 2, 'kal', 2)] : [ol(b.id, 2, 'kal', 1)]);
    // ısınma: plandaki aralıklı tekrar kazanımlarından önceki dersin kalıcılığına girmeyenler (kazanım başına 2 soru)
    const oncekiK = new Set(((ctx.oncekiDers || {}).blocks || []).map(b => b.id));
    const isinmaK = (ders.review || []).filter(k => !oncekiK.has(k) && U.KALIPLAR[k]);
    const isinma = temizle(isinmaK.flatMap(k => [u(k, 1, 'isinma', 1), u(k, 2, 'isinma', 2)]));
    const tekrarKalicilikta = (ders.review || []).filter(k => oncekiK.has(k));
    const odevSay = { Kritik: [4, 4], Eksik: [2, 6], 'Gelişiyor': [0, 8] };   // plandaki HW tarifiyle aynı
    const odev = kaz.flatMap(b => { const [x, y] = odevSay[b.status] || [2, 2]; return [...Array(x)].map((_, j) => u(b.id, 1, 'odev', j)).concat([...Array(y)].map((_, j) => u(b.id, 2, 'odev', 10 + j))); });
    return { surum, kaz: kazVeri, eksik, on: temizle(on), son: temizle(son), kal: temizle(kal), odev: temizle(odev), isinma, isinmaK, tekrarKalicilikta };
  }

  function paketBelgeleri(plan, ders, ctx) {
    const U_ = G.Uretec;
    const V = paketVerisi(plan, ders, ctx);
    const n = ders.i + 1, ad = ctx.ogrenci, hitap = ctx.hitap || ad, dn = dosyaAdi(ad);
    const konu = [...new Set(V.kaz.map(k => k.dn.baslik))].join(', ');
    const ust = sag => ['Hazırlayan: Muhsin ENGİN', sag];
    const testBel = (no, baslik, sag, sorular, giris, dosyaEk) => ({
      tur: 'defter', dosya: `${dn}_D${n}_${no}_${dosyaEk}.pdf`, ust: ust(sag), baslikAyak: `Ders ${n} · ${baslik}`,
      bloklar: [`<h1><span>Ders ${n} · ${baslik}</span></h1><p class="alt">${esc(konu)}</p>`, `<div class="yonerge">${giris}</div>`, ...sorular.map((q, i) => soruHTML(q, i + 1, 64)), imza]
    });
    const belgeler = [];
    belgeler.push(testBel(1, 'Ön Kontrol', 'Dersin başında', V.on, `${esc(hitap)}, bu kısa kontrol derse nereden başlayacağımızı gösterecek. ${yonerge}`, 'OnTest'));
    // ders notu
    const dnB = [`<h1><span>Ders ${n} · Ders Notu</span></h1><p class="alt">${esc(konu)}</p>`];
    if (V.isinma.length) dnB.push(`<div><div class="not mavi"><b>Isınma</b><div>Daha önce öğrendiklerimizi hatırlayalım.</div></div>${soruHTML(V.isinma[0], 'I1', 56)}</div>`, ...V.isinma.slice(1).map((q, j) => soruHTML(q, 'I' + (j + 2), 56)));
    V.kaz.forEach((k, ki) => {
      dnB.push(`<h2><span class="${ki % 2 ? 'pembe' : 'mavi'}">${ki + 1}. ${esc(k.dn.baslik)}</span></h2>`);
      if (k.dn.kural.length) dnB.push(`<div class="not"><b>Kural kartı</b>${k.dn.kural.map(x => `<div class="kural">${x}</div>`).join('')}</div>`);
      if (k.dn.adimlar.length) dnB.push(`<div><b>Adım adım</b><ol>${k.dn.adimlar.map(x => `<li>${x}</li>`).join('')}</ol></div>`);
      k.ornek.forEach((q, j) => { if (q) dnB.push(`<div class="soru"><span class="sn" style="font-size:11px">Ö${j + 1}</span><div><b>Çözümlü örnek.</b> ${q.stem}</div>${figHTML(q)}${sikHTML(q)}<div class="cozum"><b>Çözüm:</b> ${q.sol} <b>Cevap: ${q.ans}</b></div></div>`); });
      const tuzak = [...new Set([...(k.b.ms || []), ...(k.dn.dikkat || [])])].slice(0, 4);
      if (tuzak.length) dnB.push(`<div><b>Dikkat</b>${tuzak.map((t, i) => `<div class="kirmizi"><span class="no">${i + 1}</span>${t}</div>`).join('')}</div>`);
      if (k.birlikte.length) dnB.push(`<div><div class="not mavi"><b>Şimdi sen (birlikte)</b><div>Önce kural kartına bak, sonra adımları sırayla uygula. Her adımı sesli söyle.</div></div>${soruHTML(k.birlikte[0], 'B1', 64)}</div>`, ...k.birlikte.slice(1).map((q, j) => soruHTML(q, 'B' + (j + 2), 64)));
      if (k.kendin.length) dnB.push(`<div><div class="not"><b>${k.sureli ? 'Süreli blok' : 'Kendin dene'}</b><div>${k.sureli ? 'Soru başına yaklaşık 90 saniye. Süre bitince kalemi bırak.' : 'Bu kez yardım yok. Bitirince son adımı yeniden oku: soru ne istiyordu?'}</div></div>${soruHTML(k.kendin[0], 'K1', 64)}</div>`, ...k.kendin.slice(1).map((q, j) => soruHTML(q, 'K' + (j + 2), 64)));
    });
    dnB.push(`<h2><span>Kontrol listesi</span></h2><ul class="kontrol">${V.kaz.map(k => `<li>${esc(k.dn.baslik)}: kuralı kendi cümlemle söyleyebiliyorum.</li>`).join('')}<li>Soruyu bitirince "soru ne istiyordu?" diye son adımı yeniden okudum.</li></ul>`, imza);
    belgeler.push({ tur: 'defter', dosya: `${dn}_D${n}_2_DersNotu.pdf`, ust: ust('Ders ' + n), baslikAyak: `Ders ${n} · Ders Notu`, bloklar: dnB });
    belgeler.push(testBel(3, 'Son Kontrol', 'Dersin sonunda', V.son, `${esc(hitap)}, bugün öğrendiklerini bu sorularla kontrol edelim. ${yonerge}`, 'SonTest'));
    belgeler.push(testBel(4, 'Ödev', 'Ders sonunda verilir', V.odev, `${esc(hitap)}, ödevi bir sonraki derse kadar çöz. Takıldığın soruyu boş bırakma; nerede takıldığını kısaca yaz.`, 'Odev'));
    belgeler.push(testBel(5, 'Kalıcılık Kontrolü', `Ders ${U_.ek.nin(n + 1)} başında`, V.kal, `${esc(hitap)}, Ders ${U_.ek.de(n)} öğrendiklerin aklında kaldı mı? ${yonerge}`, 'Kalicilik'));
    // öğretmen rehberi
    const anahtar = (baslik, sorular) => `<div><h3>${baslik}</h3><table><tr><th>#</th><th>Kazanım</th><th>Kademe</th><th>Cevap</th><th>Çeldiriciler</th></tr>${sorular.map((q, i) => `<tr><td class="n">${i + 1}</td><td class="mono">${q.k[0]}</td><td>${['', 'temel', 'orta', 'zor'][q.d]}</td><td><b>${q.ans}</b></td><td class="kucuk">${Object.entries(q.dist).map(([L, t]) => `${L}: ${esc(duz(t))}`).join(' · ') || '—'}</td></tr>`).join('')}</table></div>`;
    const R = [];
    R.push(`<h1>Öğretmen Rehberi · Ders ${n}</h1><p class="alt">${esc(ad)} · ${esc(konu)} · Plan tarihi: ${ders.date} · Paket sürümü ${V.surum}</p>`);
    R.push(`<h2>Dosyalar ve ne zaman gönderilecekleri</h2><table><tr><th>Dosya</th><th>Ne zaman</th></tr>
      ${n > 1 ? `<tr><td>${dn}_D${n - 1}_5_Kalicilik</td><td>Dersin ilk dakikası (önceki paketten)</td></tr>` : ''}
      <tr><td>${dn}_D${n}_1_OnTest</td><td>Dersin başında, kalıcılıktan sonra</td></tr>
      <tr><td>${dn}_D${n}_2_DersNotu</td><td>Ön testten sonra; anlatım bununla yapılır</td></tr>
      <tr><td>${dn}_D${n}_3_SonTest</td><td>Dersin son 8 dakikası</td></tr>
      <tr><td>${dn}_D${n}_4_Odev</td><td>Ders bitince</td></tr>
      <tr><td>${dn}_D${n}_5_Kalicilik</td><td>Ders ${U_.ek.nin(n + 1)} başında (şimdi gönderme)</td></tr>
      <tr><td>${dn}_D${n}_0_OgretmenRehberi</td><td>Hiç gönderilmez</td></tr></table>`);
    R.push(`<h2>Akış</h2><ol>${n > 1 ? `<li>Ders ${n - 1} kalıcılık kontrolü (yaklaşık 6 dk)</li>` : ''}<li>Ön kontrol: ${V.on.length} soru (yaklaşık 8 dk)</li>${ders.blocks.map(b => { const k = V.kaz.find(x => x.b.id === b.id); return `<li><span class="mono">${b.id}</span> ${esc(b.t)} (${b.cost} dk)<ul>${b.phases.map(([m, t]) => `<li>${m} dk · ${esc(t)}</li>`).join('')}</ul>${k ? `<div class="kucuk">Ders notunda: ${[k.ornek.length ? `${aralik('Ö', k.ornek.length)} çözümlü örnek` : '', k.birlikte.length ? `${aralik('B', k.birlikte.length)} birlikte` : '', k.kendin.length ? `${aralik('K', k.kendin.length)} ${k.sureli ? 'süreli blok' : 'kendin dene'}` : ''].filter(Boolean).join(' · ')}${k.tesh.length ? ` · Teşhiste yanlış/boş: ${k.tesh.join(', ')} (hata analizi için)` : ''}</div>` : ''}</li>`; }).join('')}<li>Son kontrol: ${V.son.length} soru (yaklaşık 8 dk)</li><li>Ödev ver: ${V.odev.length} soru</li></ol>`);
    if (ders.review.length) R.push(`<div class="kutu">Isınmada aralıklı tekrar: ${ders.review.join(', ')}.${V.tekrarKalicilikta.length ? ` ${V.tekrarKalicilikta.join(', ')} önceki dersin kalıcılık kontrolüyle yoklanır.` : ''}${V.isinma.length ? ` ${V.isinmaK.join(', ')} için ders notunun başındaki ${aralik('I', V.isinma.length)} soruları kullanılır.` : ''}${ders.review.filter(k => !V.tekrarKalicilikta.includes(k) && !V.isinmaK.includes(k)).length ? ` Üreteci olmayanlar (${ders.review.filter(k => !V.tekrarKalicilikta.includes(k) && !V.isinmaK.includes(k)).join(', ')}) için soruları elle sorun.` : ''}</div>`);
    if (V.eksik.length) R.push(`<div class="kutu uyari">Bu kazanımlar için henüz üreteç yok, soruları elle hazırlayın: ${V.eksik.join(', ')}.</div>`);
    R.push(`<h2>Cevap anahtarları</h2>`, ...(V.isinma.length ? [anahtar('Isınma (ders notunun başı)', V.isinma)] : []), anahtar('Ön kontrol', V.on), anahtar('Son kontrol', V.son), anahtar('Ödev', V.odev), anahtar(`Ders ${n} kalıcılık (Ders ${n + 1} başında)`, V.kal));
    if (n > 1 && ctx.oncekiDers) { const Vp = paketVerisi(plan, ctx.oncekiDers, ctx); R.push(anahtar(`Ders ${n - 1} kalıcılık (bu dersin başında)`, Vp.kal)); }
    V.kaz.forEach(k => { if (k.birlikte.length || k.kendin.length) R.push(`<h3>Ders notu alıştırmaları · ${k.b.id}</h3><ol>${k.birlikte.map((q, j) => `<li><b>B${j + 1}: ${q.ans}</b> · ${q.sol}</li>`).join('')}${k.kendin.map((q, j) => `<li><b>K${j + 1}: ${q.ans}</b> · ${q.sol}</li>`).join('')}</ol>`); });
    R.push(`<h2>Çözümler (ön, son, ödev, kalıcılık)</h2>${[['Ön', V.on], ['Son', V.son], ['Ödev', V.odev], ['Kalıcılık', V.kal]].map(([t, qs]) => `<h3>${t}</h3><ol>${qs.map(q => `<li><b>${q.ans}</b> · ${q.sol}</li>`).join('')}</ol>`).join('')}`);
    R.push(`<h2>Ölçüm çizelgesi</h2><table><tr><th>Kazanım</th><th>Ön</th><th>Son</th><th>Ödev</th><th>Kalıcılık (Ders ${n + 1} başında)</th></tr>${V.kaz.map(k => `<tr><td><span class="mono">${k.b.id}</span> ${esc(k.dn.baslik)}</td><td>&nbsp;/${V.on.filter(q => q.k[0] === k.b.id).length}</td><td>&nbsp;/${V.son.filter(q => q.k[0] === k.b.id).length}</td><td>&nbsp;/${V.odev.filter(q => q.k[0] === k.b.id).length}</td><td>&nbsp;/${V.kal.filter(q => q.k[0] === k.b.id).length}</td></tr>`).join('')}</table>`);
    R.push(`<p class="kucuk">Sorular parametrik üreteçle üretildi. Ön, son ve kalıcılık testleri denk formdur: aynı kazanım, aynı kalıp ve çeldirici mantığı, farklı sayılar. Paket içinde hiçbir soru başka bir sorunun parametrelerini, oranını ya da ayırt edici sayısını (ör. devirli ondalık) tekrar etmez; cevap değerleri tekrar edebilir. Ders notunun kural kartındaki sabit örnekler ölçümde kullanılmaz. "Yeni sayılarla üret" sürüm numarasını artırır.</p>`);
    belgeler.unshift({ tur: 'sade', dosya: `${dn}_D${n}_0_OgretmenRehberi.pdf`, ust: ['Öğretmen Rehberi · Ders ' + n + ' · ' + esc(ad), 'Öğrenciye gönderilmez'], baslikAyak: `Ders ${n} · Öğretmen Rehberi`, bloklar: R });
    return { belgeler, V };
  }

  /* ================= TEŞHİS TESTİ: öğrenci kitapçığı ve öğretmen anahtarı ================= */
  async function testPDF(T, konu, ogretmen) {
    const tid = konu.id, B = [];
    if (!ogretmen) {
      B.push(`<h1><span>${esc(tid)} · ${esc(konu.name)}</span></h1><p class="alt">Teşhis testi · ${T.questions.length} soru · ${T.minutes} dakika</p>`,
        `<div class="yonerge">Ad Soyad: ______________________ &nbsp; Bilmediğin soruyu boş bırak, tahmin yapma. Bu test not için değil, eksiklerini bulmak için.</div>`,
        ...T.questions.map((q, i) => soruHTML(q, i + 1, 40)),
        `<h2><span>Cevap kâğıdı</span></h2><table style="border-collapse:collapse">${T.questions.map((q, i) => `<tr><td style="padding:2px 8px">${i + 1}.</td>${'ABCDE'.split('').map(L => `<td style="padding:2px 8px">${L} ○</td>`).join('')}</tr>`).join('')}</table>`, imza);
      const [r] = await pdfOlustur([{ tur: 'defter', dosya: `${tid}-ogrenci.pdf`, ust: ['Hazırlayan: Muhsin ENGİN', tid + ' teşhis testi'], baslikAyak: tid, bloklar: B }]);
      return indir(r.dosya, r.blob);
    }
    B.push(`<h1>${esc(tid)} · ${esc(konu.name)} · öğretmen anahtarı</h1><p class="alt">${T.questions.length} soru · ${T.minutes} dakika · öğrenciye gönderilmez</p>`);
    B.push(`<table><tr><th>#</th><th>Soru</th><th>Kazanım</th><th>Kademe</th><th>Cevap</th><th>Süre</th></tr>${T.questions.map((q, i) => `<tr><td class="n">${i + 1}</td><td class="mono">${q.id}</td><td class="mono">${(q.k || []).join(', ')}</td><td>${['', 'temel', 'orta', 'zor'][q.d] || ''}</td><td><b>${q.ans}</b></td><td class="n">${q.t || ''} sn</td></tr>`).join('')}</table>`);
    T.questions.forEach((q, i) => B.push(`<div style="border-top:1px solid #cfd6df;padding-top:6px;margin-top:6px"><div class="soru"><span class="sn">${i + 1}.</span><div>${q.stem}</div>${figHTML(q)}${sikHTML(q)}</div><div><b>Cevap ${q.ans}.</b> ${q.sol || ''}</div><div class="kucuk">${Object.entries(q.dist || {}).map(([L, t]) => `${L}: ${esc(duz(t))}`).join(' · ')}</div></div>`));
    const [r] = await pdfOlustur([{ tur: 'sade', dosya: `${tid}-ogretmen.pdf`, ust: [tid + ' · öğretmen anahtarı', 'Öğrenciye gönderilmez'], baslikAyak: tid + ' anahtar', bloklar: B }]);
    return indir(r.dosya, r.blob);
  }

  G.Cikti = { testPDF, raporPDF, raporDOCX, raporVerisi, planPDF, paketVerisi, paketBelgeleri, pdfOlustur, indir, duz, dosyaAdi };
})(window);
