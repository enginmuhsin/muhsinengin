/* =====================================================================
   FPV YARIŞ — rekor kitabı (fpv-yaris/kitap.js)
   Biten her uçuşun puanı buraya yazılır. Kayıt yalnız bu tarayıcıda durur (localStorage); isim sorulmaz, hiçbir yere gönderilmez.

   fpvYaris.kitap = { v: 1,
     en:   { '<parkur>.<kademe>': [puan, süre, altın, elmas, zaman damgası, dron] },   en yüksek puanlı uçuş
     ilk10:[ { p: parkur, k: kademe, d: dron, n: puan, s: süre, t: zaman damgası } ],  bütün parkurların en iyi on uçuşu
     say:  { ucus, altin, elmas, yildiz, soru, soruY, yol },                          bugüne kadar toplananlar
     hazine: { <parkur>: zaman damgası } }
   Kupalar ayrıca yazılmaz: fpvYaris.yildiz'da o kademede yıldızı olan parkur bitirilmiş demektir; eski kayıtlar da böylece sayılır.
   ===================================================================== */
'use strict';

const RUTBE = [[0, 'Çırak pilot'], [10000, 'Pilot'], [40000, 'Usta pilot'], [100000, 'Kaptan pilot'], [200000, 'Efsane pilot']];
function kitapOku() { const k = oku('fpvYaris.kitap') || {}, say = k.say || {}; return { v: 1, en: k.en || {}, ilk10: Array.isArray(k.ilk10) ? k.ilk10 : [], say: Object.assign({ ucus: 0, altin: 0, elmas: 0, yildiz: 0, soru: 0, soruY: 0, yol: 0 }, say), hazine: k.hazine || {} }; }
const kitapPuani = (K) => Object.values(K.en).reduce((a, q) => a + (+q[0] || 0), 0);   // her parkurun her kademedeki en iyi puanlarının toplamı
function rutbeBul(p) { let i = 0; while (i < RUTBE.length - 1 && p >= RUTBE[i + 1][0]) i++; const s = RUTBE[i + 1]; return { i, ad: RUTBE[i][1], sonraki: s ? s[1] : null, kalan: s ? s[0] - p : 0, oran: s ? (p - RUTBE[i][0]) / (s[0] - RUTBE[i][0]) : 1 }; }
const kupaVar = (parkur, kademe) => (yildizlariOku(kademe)[parkur] || 0) > 0;
const aynaAcik = (taban) => kupaVar(taban, 'yari') || kupaVar(taban, 'tam');  // Yarı yardımlı ya da Tam bağımsız'da bitirene açılır
const kupaSay = (kademe) => Object.values(yildizlariOku(kademe)).filter((n) => n > 0).length;

// Biten uçuşu işler; yeni kazanılanları döndürür. Yıldızlar yazılmadan ÖNCE çağrılır (yeni kupa böyle anlaşılır).
function ucusIsle(u, puan, parkur, dron, simdi = Date.now()) {
  const K = kitapOku(), k = u.ayar.kademe, a = parkur + '.' + k, eski = K.en[a], once = kitapPuani(K), taban = tabanAd(parkur), s = u.od.say, r = { yeniKupa: !kupaVar(parkur, k), yeniAyna: !aynaMi(parkur) && k !== 'yardimli' && !aynaAcik(taban), eskiPuan: eski ? eski[0] : 0 };
  r.yeniEn = !eski || puan > eski[0]; if (r.yeniEn) K.en[a] = [puan, +u.sure.toFixed(2), s.altin, s.elmas, simdi, dron];
  const bu = { p: parkur, k, d: dron, n: puan, s: +u.sure.toFixed(2), t: simdi }; K.ilk10.push(bu); K.ilk10.sort((x, y) => y.n - x.n || x.s - y.s); K.ilk10.length = Math.min(10, K.ilk10.length); r.sira = K.ilk10.indexOf(bu) + 1;   // 0: ilk onda değil
  K.say.ucus++; for (const q of ['altin', 'elmas', 'yildiz', 'soru', 'soruY']) K.say[q] += s[q]; K.say.yol += Math.round(u.hizTop);
  r.yeniHazine = s.hazine > 0 && !K.hazine[taban]; if (r.yeniHazine) K.hazine[taban] = simdi;
  const R0 = rutbeBul(once), R1 = rutbeBul(kitapPuani(K)); r.rutbe = R1; r.yeniRutbe = R1.i > R0.i; yazK('fpvYaris.kitap', K); return r;
}

/* ---------- Görünüş ---------- */
const binlik = (n) => trs(Math.round(n), 0);
const KUPA_RENK = { yardimli: '#d08a4e', yari: '#cfd9e8', tam: '#ffcf4a' };
const kupaCiz = (kademe, var1, boy = 20) => { const c = var1 ? KUPA_RENK[kademe] : 'rgba(214,226,245,.2)'; return kademe === 'yardimli'
  ? `<svg width="${boy}" height="${boy}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1 5-3 1zM17 2h-4l-1 5 3 1z" fill="${var1 ? '#8fb3ff' : c}"/><circle cx="12" cy="15" r="6.5" fill="${c}"/><circle cx="12" cy="15" r="4.2" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.2"/></svg>`
  : `<svg width="${boy}" height="${boy}" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h11v5.5a5.5 5.5 0 0 1-11 0z" fill="${c}"/><path d="M6.5 4.8H3.6c0 3.4 1.4 5 3.5 5.4M17.5 4.8h2.9c0 3.4-1.4 5-3.5 5.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M11 13.5h2V17h-2zM8 17h8v1.6H8zM6.8 18.6h10.4V21H6.8z" fill="${c}"/></svg>`; };
const tarihYaz = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const parkurAd = (k) => { const p = parkurTanim(k); return p ? p.ad : k; };
function kitapCiz() {
  const K = kitapOku(), p = kitapPuani(K), R = rutbeBul(p), sat = [];
  const hucre = (k, kd) => { const e = K.en[k + '.' + kd], v = kupaVar(k, kd), y = yildizlariOku(kd)[k] || 0, es = oku(rekorAnahtar(k, 'yaris5', kd)); return `<td>${kupaCiz(kd, v)}${e ? `<b>${binlik(e[0])}</b><small>${trs(e[1], 1)} s</small>` : v ? `<b>${'★'.repeat(y)}</b><small>${es ? trs(es, 1) + ' s' : 'bitti'}</small>` : '<b class="bos">·</b>'}</td>`; };
  for (const k of PARKUR_SIRA) { sat.push(`<tr><th scope="row">${PARKURLAR[k].ad}</th>${KADEME_SIRA.map((q) => hucre(k, q)).join('')}</tr>`); if (aynaAcik(k)) sat.push(`<tr class="ayna"><th scope="row">ayna hâli</th>${KADEME_SIRA.map((q) => hucre(k + AYNA, q)).join('')}</tr>`); }
  const S = K.say, top = S.soru + S.soruY;
  $('kIc').innerHTML = `<div class="k-rutbe"><div><small>Rütben</small><b>${R.ad}</b></div><div><small>Kitap puanı</small><b>${binlik(p)}</b></div></div>
    <div class="k-cubuk" role="img" aria-label="Sonraki rütbeye ilerleme"><i style="width:${Math.round(R.oran * 100)}%"></i></div>
    <p class="bilgi">${R.sonraki ? `<b>${R.sonraki}</b> olmak için ${binlik(R.kalan)} puan daha. ` : 'En yüksek rütbedesin. '}Kitap puanı, her parkurun her kademedeki en iyi puanlarının toplamıdır: yeni parkur ve zor kademe onu en çok yükseltir.</p>
    <h2>Parkurlar</h2><div class="k-tablo"><table><thead><tr><th scope="col">Parkur</th>${KADEME_SIRA.map((q) => `<th scope="col">${KADEME[q].ad}<small>${q === 'yardimli' ? 'puan ×1' : 'puan ×' + CARPAN[q]}</small></th>`).join('')}</tr></thead><tbody>${sat.join('')}</tbody></table></div>
    <h2>Hazineler <small>${Object.keys(K.hazine).length}/${PARKUR_SIRA.length}</small></h2><ul class="k-hazine">${PARKUR_SIRA.map((k) => `<li class="${K.hazine[k] ? 'var' : ''}"><i style="--r:${HAZINE_RENK[k]}"></i>${K.hazine[k] ? HAZINE[k] : '?'}<small>${PARKURLAR[k].ad}</small></li>`).join('')}</ul>
    <h2>En iyi on uçuş</h2>${K.ilk10.length ? `<ol class="k-on">${K.ilk10.map((q) => `<li><b>${binlik(q.n)}</b><span>${parkurAd(q.p)}<small>${KADEME[q.k] ? KADEME[q.k].ad : ''} · ${trs(q.s, 1)} s · ${tarihYaz(q.t)}</small></span></li>`).join('')}</ol>` : '<p class="bilgi">Henüz puanlı uçuş yok. Bir parkuru bitir, ilk satır senin olsun.</p>'}
    <h2>Bugüne kadar</h2><div class="olcumler k-say">${[['Biten uçuş', S.ucus], ['Altın', S.altin], ['Elmas', S.elmas], ['Kayan yıldız', S.yildiz], ['Doğru yanıt', top ? `${S.soru}/${top}` : 0], ['Uçulan yol', trs(S.yol / 1000, 1) + ' km']].map(([a, b]) => `<div><b>${typeof b === 'number' ? binlik(b) : b}</b><small>${a}</small></div>`).join('')}</div>
    <p class="bilgi">Kayıtlar yalnız bu cihazda durur.</p>`;
}
function kitapAc() { kitapCiz(); $('kitap').hidden = false; $('menu').inert = true;   // Tab arkadaki menüye kaçmasın
  $('kitap').scrollTop = 0; $('kKapat').focus(); }
function kitapKapat() { $('kitap').hidden = true; $('menu').inert = false; const b = $('kitapAc'); if (durum === 'menu' && b) b.focus(); }

if (typeof module !== 'undefined') module.exports = { RUTBE, rutbeBul, kitapPuani };
