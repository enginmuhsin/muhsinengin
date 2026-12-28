// Dinleme videosu: uçuş sanal saatle kare kare çizilir, sesler sayfanın kendi ses.js'iyle çevrimdışı bağlamda aynı anlarda üretilir.
// Kullanım: node onizleme/video.cjs <parkur> <kademe> [en çok sn]
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'); const C = 'onizleme-cikti', K = 'http://localhost:8765/fpv-yaris/';
const [parkur, kademe, enCok = '60', BAS = '0'] = process.argv.slice(2), FPS = 30, G = 960, Y = 540;
(async () => {
  const t = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const c = await t.newContext({ viewport: { width: G, height: Y } }), s = await c.newPage(); s.on('pageerror', (e) => console.log('HATA', e.message));
  await s.addInitScript(() => { localStorage.setItem('fpvYaris.ucus', '{"yardimli":3,"yari":6,"tam":5}'); window.__vt = 0; const r = window.requestAnimationFrame.bind(window); window.__kare = null; window.__sanal = false; const pn = performance.now.bind(performance); performance.now = () => (window.__sanal ? window.__vt : pn()); window.requestAnimationFrame = (f) => { if (window.__sanal) { window.__kare = f; return 1; } return r(f); }; });
  await s.goto(K + `#parkur=${parkur}&kademe=${kademe}`); await s.waitForFunction(() => typeof P !== 'undefined' && P && D, null, { timeout: 60000 }); await s.waitForTimeout(500);
  await s.evaluate(() => { window.kaliteOlc = () => {}; window.__sanal = true; window.__vt = 0; son = 0; window.setTimeout = () => 0; window.__log = []; window.__k = 0;
    const G0 = {}; for (const a of ['ucus', 'basla', 'dal', 'sonuc', 'cal', 'sus', 'guncelle']) { G0[a] = Ses[a]; Ses[a] = (...x) => { const u = x[0]; __log.push([__k, a, a === 'guncelle' ? [{ kirik: u.kirik, gaz: u.gaz, v: u.hiz.length(), turbo: u.turbo }, x[1].t.pervaneCap, x[2]] : x.map((q) => (q === undefined ? null : q))]); }; }
    const b = document.createElement('canvas'); b.width = innerWidth; b.height = innerHeight; window.__b = b; ucusBaslat(); __kare = dongu; window.__rr = renderer.render.bind(renderer); window.__oc = window.osdCiz; });
  await s.waitForTimeout(600);
  const f = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '29', '-maxrate', '1800k', '-bufsize', '3600k', '-pix_fmt', 'yuv420p', `/tmp/${parkur}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let n = 0, bitis = 0; const b0 = Date.now();
  for (; n < +enCok * FPS; n++) {
    const r = await s.evaluate(([n, ciz]) => { renderer.render = ciz ? __rr : () => {}; __k = n; __vt = n * 1000 / 30; const u = uc, k0 = P.kapilar[u.sira];
      if (k0) { let en = null; P.oduller.forEach((q, i) => { if (u.od.alindi[i] || q.s < u.s + 4 || q.s > k0.s - 1) return; if (!en || q.s < en.s) en = { s: q.s, m: q.p }; }); for (const q of u.od.soru) if (q.durum === 1 && q.yer.s > u.s + 4 && q.yer.s < k0.s) en = { s: q.yer.s, m: q.yer.halka[q.dogru] }; const m = en ? en.m : k0.merkez;
        _e.setFromQuaternion(u.q, 'YXZ'); const e = sar(Math.atan2(-(m.x - u.poz.x), -(m.z - u.poz.z)) - _e.y), dy = m.y - u.poz.y - u.hiz.y * .3; for (const q in tus) tus[q] = false; tus.KeyA = e > .08; tus.KeyD = e < -.08; if (ayar.kademe !== 'yardimli') { tus.KeyW = dy > .4; tus.KeyS = dy < -.4; } tus.ArrowUp = Math.abs(k0.merkez.y - u.poz.y) < 1.2 || u.sira > 0; for (const q of ['KeyA', 'KeyD', 'ArrowUp', 'KeyW', 'KeyS']) tusYak(q, !!tus[q]); }
      const g = __kare || dongu; __kare = null; g(__vt); if (!ciz) return ['', u.bitti, u.sira]; const x = __b.getContext('2d'); x.drawImage(tuval, 0, 0, __b.width, __b.height); const z = x.createRadialGradient(480, 270, 230, 480, 270, 560); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = z; x.fillRect(0, 0, __b.width, __b.height); x.drawImage(osd, 0, 0, __b.width, __b.height);
      return [__b.toDataURL('image/jpeg', .86).slice(23), u.bitti, u.sira]; }, [n, n >= +BAS * FPS]);
    if (r[0]) if (!f.stdin.write(Buffer.from(r[0], 'base64'))) await new Promise((ok) => f.stdin.once('drain', ok)); if (r[1] && !bitis) bitis = n; if (bitis && n > bitis + 2.8 * FPS) break;
  }
  f.stdin.end(); await new Promise((ok) => f.on('close', ok)); const log = await s.evaluate(() => __log), SN = n / FPS; console.log(parkur, 'kare', n, 'bitiş', (bitis / FPS).toFixed(1), 'çizim', ((Date.now() - b0) / 1000).toFixed(0), 'sn', 'olay', log.filter((q) => q[1] !== 'guncelle').map((q) => (q[0] / FPS).toFixed(1) + ' ' + q[1] + ' ' + q[2].slice(0, 2).join(',')).join(' | '));
  // ses: aynı ses.js, çevrimdışı bağlam; olaylar kendi karesinde yeniden çağrılır
  const s2 = await c.newPage(); s2.on('pageerror', (e) => console.log('HATA2', e.message)); await s2.goto('http://localhost:8765/robots.txt');
  const wav = await s2.evaluate(async ({ log, SN, FPS }) => {
    const HZ = 44100, o = new OfflineAudioContext(2, Math.ceil(SN * HZ), HZ); window.AudioContext = function () { return o; }; const kod = await (await fetch('/fpv-yaris/ses.js')).text(); const b = new Blob([kod.replace('document.currentScript ? document.currentScript.src : location.href', "'http://localhost:8765/fpv-yaris/ses.js'") + '\nwindow.Ses = Ses;']), e = document.createElement('script'); e.src = URL.createObjectURL(b); await new Promise((ok) => { e.onload = ok; document.documentElement.appendChild(e); });
    const yap = (q) => { const [, a, x] = q; if (a === 'guncelle') Ses.guncelle({ kirik: x[0].kirik, gaz: x[0].gaz, hiz: { length: () => x[0].v }, turbo: x[0].turbo }, { t: { pervaneCap: x[1] } }, x[2]); else Ses[a](...x.map((v) => (v === null ? undefined : v))); };
    const K = new Map(); for (const q of log) { if (!K.has(q[0])) K.set(q[0], []); K.get(q[0]).push(q); }
    for (const q of K.get(0) || []) if (q[1] === 'ucus') yap(q); for (let i = 0; i < 300 && !(Ses._ic().efekt && Ses._ic().calan); i++) await new Promise((ok) => setTimeout(ok, 50));
    for (const q of K.get(0) || []) if (q[1] !== 'ucus') yap(q); for (const [k, L] of K) if (k > 0 && k / FPS < SN - .01) o.suspend(k / FPS).then(() => { L.forEach(yap); o.resume(); });
    const r = await o.startRendering(), A = r.getChannelData(0), B = r.getChannelData(1), v = new Int16Array(A.length * 2); let tepe = 0; for (let i = 0; i < A.length; i++) { tepe = Math.max(tepe, Math.abs(A[i]), Math.abs(B[i])); v[2 * i] = Math.max(-1, Math.min(1, A[i])) * 32767; v[2 * i + 1] = Math.max(-1, Math.min(1, B[i])) * 32767; }
    const u8 = new Uint8Array(v.buffer); let m = ''; for (let i = 0; i < u8.length; i += 32768) m += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return { tepe, calan: Ses._ic().calan, b: btoa(m) };
  }, { log, SN, FPS });
  fs.writeFileSync(`/tmp/${parkur}.raw`, Buffer.from(wav.b, 'base64')); console.log('ses tepe', wav.tepe.toFixed(3), 'çalan', wav.calan);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `/tmp/${parkur}.mp4`, '-f', 's16le', '-ar', '44100', '-ac', '2', '-ss', BAS, '-i', `/tmp/${parkur}.raw`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', `${C}/ucus-${parkur}.mp4`]);
  fs.writeFileSync(`${C}/olay-${parkur}.json`, JSON.stringify(log.filter((q) => q[1] !== 'guncelle'))); await t.close(); process.exit(0);
})().catch((e) => { console.log('ÇÖKTÜ', e.stack); process.exit(1); });
