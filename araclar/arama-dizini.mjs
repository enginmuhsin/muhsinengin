// Site araması için dizin üretir: ortak/arama-dizini.js
// Kaynaklar:
//   1) Sitedeki sayfalar (git'teki .html dosyaları): <title>, açıklama ve ara başlıklar.
//      "noindex" yazan sayfalar (yönetim panelleri, föyler, Teşhis Defteri) aramaya girmez.
//   2) Alt alan adlarındaki bölümler (Master Class, Haftanın Soruları, Birebir Ders...): aşağıdaki ELLE listesi.
//   3) Ana sayfanın Bağlantılar bölümündeki dış bağlantılar (e-Okul, TYBS, GeoGebra...).
//   4) ortak/yenilikler.js'teki duyurular.
// Kullanım (depo kökünde): node araclar/arama-dizini.mjs
// Yeni sayfa ya da duyuru ekleyince yeniden çalıştır; "Site kontrolü" dizin eskiyse uyarır (--denetle).
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const DENETLE = process.argv.includes('--denetle');
const CIKTI = 'ortak/arama-dizini.js';

const varlik = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const duz = (s) => varlik(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const kisalt = (s, n = 150) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s);

/* Sayfa türleri: adres başına göre */
function tur(yol) {
  if (yol.startsWith('zeka-oyunlari') || yol.startsWith('medar')) return 'Oyun';
  if (yol.startsWith('dron') || yol.startsWith('fpv') || yol.startsWith('pid') || yol.startsWith('istanbul')) return 'Dron';
  if (yol.startsWith('kriptoloji') || yol.startsWith('kasif')) return 'Eğitim';
  return 'Sayfa';
}

/* Başlıktaki site adını at: "Go · Zekâ Oyunları · Muhsin ENGİN" → "Go · Zekâ Oyunları" */
const baslikSade = (t) => t.replace(/\s*·\s*(Muhsin ENGİN|muhsinengin\.com)\s*$/i, '').trim();

/* Sayfalara elle eklenen arama sözcükleri (sayfada geçmeyen ama aranabilecek adlar) */
const EK_SOZCUK = {
  '': 'ana sayfa muhsin engin',
  'dron-ucus/': 'maket istanbul simülatör uçuş dron uçur görev gece kurtarma kargo tcg anadolu akıncı kızılelma tb2 tb3 siha iha boğaz köprü cami zaman yolculuğu pilot karnesi',
  'istanbul/': 'maket istanbul uygulama telefon kur boğaz dron',
  'dron/': 'drone quadcopter hangar mühendislik',
  'zeka-oyunlari/salon/': 'günün gizli kodu günün sudokusu bulmaca bilgisayara karşı oyna',
  'medar/': 'kendi oyunum altıgen strateji tescil',
  'kriptoloji/': 'şifreleme kriptografi casus',
  'kasif/': 'hazine avı pamuk kasa görev takım',
  'gorus/': 'öneri şikayet hata bildir iletişim',
  'yenilikler/': 'güncelleme duyuru yeni ne değişti',
};

/* Alt alan adları ve ana sayfa bölümleri: sayfa dosyası bu depoda olmayan yerler */
const ELLE = [
  { b: 'Master Class: Sayılar ve DNA\'ları', a: 'https://masterclass.muhsinengin.com/', t: 'Matematik', m: 'Asal sayıları, bölenleri ve fonksiyonların büyümesini oyunlarla, 3B görsellerle ve sıralama tablosuyla keşfet.', k: 'asal sayı bölen asal çarpan sayının dna sı oyun sıralama' },
  { b: 'Geometri Atölyesi', a: 'https://masterclass.muhsinengin.com/geometri/', t: 'Matematik', m: 'Cetvel ve pergelle çizim masası, Öklid görevleri, üçgenin merkezleri, katlanıp açılan cisimler ve Soru Masası.', k: 'cetvel pergel öklid üçgen çizim geometri' },
  { b: 'Haftanın Soruları', a: 'https://masterclass.muhsinengin.com/hafta/', t: 'Matematik', m: 'Her pazartesi bir matematik ve bir geometri olimpiyat sorusu, pazar akşamı tam çözümü. Geçmiş sorular soru bankasında.', k: 'haftanın geometri sorusu matematik sorusu olimpiyat soru bankası arşiv çözüm geçmiş sorular' },
  { b: 'Öğretmen Masası', a: 'https://masterclass.muhsinengin.com/ogretmen/', t: 'Eğitim', m: 'Kazanım bazlı ders etkinlikleri; derste akıllı tahtada tam ekran.', k: 'öğretmen etkinlik kazanım akıllı tahta ders' },
  { b: 'Birebir Ders', a: 'https://ders.muhsinengin.com/', t: 'Eğitim', m: 'Ortak tahta ve görüntülü ders.', k: 'özel ders birebir canlı ders tahta görüntülü' },
  { b: 'PİKRAM', a: 'https://pikram.muhsinengin.com/', t: 'Eğitim', m: 'Bilim projesi yazım asistanı.', k: 'tübitak 2204 proje yazım asistanı danışman rapor' },
  { b: 'SekmeÖlçer', a: 'https://sekmeolcer.muhsinengin.com/', t: 'Mühendislik', m: 'Topun sekme katsayısını sesle ölç.', k: 'sekme katsayısı top ses ölçüm fizik deney' },
  { b: 'Maket İstanbul\'da uç', a: 'dron-ucus/?harita=istanbul', t: 'Dron', m: 'Maket İstanbul haritasında dronla uç: Boğaz, köprüler, camiler, zaman yolculukları.', k: 'maket istanbul harita boğaz köprü cami ayasofya topkapı galata' },
  { b: 'Hakkımda', a: '#hakkimda', t: 'Bölüm', m: 'Öğretmenlik, proje danışmanlığı, olimpiyatlar, kitaplar ve ürün tasarımı.', k: 'hakkında özgeçmiş deneyim kitap soru bankası olimpiyat sasmo uamo ugemo kanguru teknofest danışmanlık iletişim', grup: 'hakkimda' },
  { b: 'Kitaplar', a: '#kitaplar', t: 'Bölüm', m: 'Muhsin ENGİN\'in soru bankaları: TYT ve AYT geometri, Maarif Modeli\'ne göre 9, 10, 11. sınıf matematik.', k: 'kitap kitaplar soru bankası yeni nesil tyt geometri ayt geometri yks üniversiteye hazırlık 9. sınıf 10. sınıf 11. sınıf maarif modeli test çözüm kitabı çözümler çeldirici analizi branş denemesi branş denemeleri', grup: 'kitaplar' },
  { b: 'Yaklaşan tarihler', a: '#takvim', t: 'Bölüm', m: 'TÜBİTAK başvuruları, tatiller, LGS ve YKS için geri sayım.', k: 'takvim geri sayım tarih tübitak 2204 lgs yks tatil karne son gün' },
  { b: 'Projeler', a: '#projeler', t: 'Bölüm', m: 'Bütün projeler gruplar hâlinde.', k: 'proje liste hepsi' },
  { b: 'Bağlantılar', a: '#baglantilar', t: 'Bölüm', m: 'Öğretmenlerin ve öğrencilerin sık açtığı resmî sayfalar ve bilim kaynakları.', k: 'bağlantı link resmi site meb tübitak' },
  { b: 'İletişim', a: '#hakkimda', t: 'Bölüm', m: 'Proje iş birliği, atölye ya da sorular için e-posta adresi Hakkımda bölümünün sonunda.', k: 'iletişim e-posta mail yaz iş birliği', grup: 'hakkimda' },
];

/* Aramada çıkması gerekmeyen sayfalar (noindex olanlar zaten atlanır) */
const ATLA = ['404.html', 'istanbul/gizlilik/index.html'];

const girdiler = [];

/* 1) Sayfalar */
const dosyalar = execSync("git ls-files '*.html'").toString().trim().split('\n').filter((f) => f && !f.startsWith('fonts/') && !ATLA.includes(f));
for (const f of dosyalar) {
  const html = readFileSync(f, 'utf8');
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) continue;
  const t = html.match(/<title>([^<]*)<\/title>/i);
  if (!t) continue;
  const yol = f.replace(/index\.html$/, '');
  const aciklama = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  // betik ve stil içindeki şablon metinleri ("' + ad + '" gibi) başlık sanılmasın
  const govde = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const ara = [...govde.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) => duz(m[1])).filter((s) => s && s.length < 70);
  girdiler.push({
    b: yol === '' ? 'Ana sayfa' : baslikSade(varlik(t[1])),
    a: yol === '' ? './' : yol,
    t: yol === '' ? 'Sayfa' : tur(yol),
    m: kisalt(varlik(aciklama)),
    k: (yol === '' ? EK_SOZCUK[''] : [EK_SOZCUK[yol] || '', ...new Set(ara)].join(' ')).slice(0, 600).trim(),
  });
}

/* 2) Elle eklenenler */
girdiler.push(...ELLE);

/* 3) Ana sayfadaki dış bağlantılar */
const ana = readFileSync('index.html', 'utf8');
const bag = ana.slice(ana.indexOf('id="baglantilar"'), ana.indexOf('</section>', ana.indexOf('id="baglantilar"')));
for (const g of bag.matchAll(/<details class="bag-grup"[^>]*><summary><h3>([^<]*)<\/h3>[\s\S]*?<\/details>/g)) {
  const grup = varlik(g[1]);
  for (const a of g[0].matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const ic = a[2], kucuk = (ic.match(/<small>([\s\S]*?)<\/small>/) || [])[1];
    const ad = duz(ic.replace(/<small>[\s\S]*?<\/small>/, ''));
    girdiler.push({ b: ad, a: a[1], t: 'Bağlantı', m: kucuk ? `${grup} · ${duz(kucuk)}` : grup, k: grup, dis: 1 });
  }
}

/* 4) Yenilikler */
const yk = readFileSync('ortak/yenilikler.js', 'utf8');
const bas = yk.indexOf('var YENILIKLER = ['), son = yk.indexOf('];', bas);
const YENILIKLER = new Function('return ' + yk.slice(bas + 'var YENILIKLER = '.length, son + 1))();
for (const y of YENILIKLER) {
  girdiler.push({ b: y.baslik, a: y.adres.replace(/^\//, ''), t: 'Yenilik', m: kisalt(y.metin, 140), z: y.tarih });
}

/* Boş alanları at, yaz */
const temiz = girdiler.map((g) => Object.fromEntries(Object.entries(g).filter(([, v]) => v !== '' && v != null)));
const metin = `/* Site araması dizini. ELLE DÜZENLEME: araclar/arama-dizini.mjs üretir (node araclar/arama-dizini.mjs).
   b: başlık · a: adres (site köküne göre) · t: tür · m: kısa açıklama · k: arama sözcükleri · z: tarih (yenilikler) · dis: dış site */
window.ARAMA_DIZINI = ${JSON.stringify(temiz, null, 0).replace(/\},\{/g, '},\n{')};
`;

if (DENETLE) {
  const eski = (() => { try { return readFileSync(CIKTI, 'utf8'); } catch { return ''; } })();
  if (eski !== metin) { console.log(`::warning file=${CIKTI}::Arama dizini güncel değil. Depo kökünde "node araclar/arama-dizini.mjs" çalıştırıp dosyayı yükle.`); }
  else console.log(`Arama dizini güncel (${temiz.length} girdi).`);
} else {
  writeFileSync(CIKTI, metin);
  console.log(`${CIKTI}: ${temiz.length} girdi, ${(metin.length / 1024).toFixed(1)} KB`);
}
