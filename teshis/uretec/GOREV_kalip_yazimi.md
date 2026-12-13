# GÖREV · Teşhis soru üreteci kalıpları (diğer oturum için)

Muhsin ENGİN'in teşhis sistemine (muhsinengin.com/teshis) yapay zekâ gerektirmeden ders notu ve ölçme testi üreten **parametrik soru kalıpları** yazacaksın. Siteye ve depoya erişimin yok; gerek de yok. Yazdığın dosyaları, siteye erişimi olan oturum alıp entegre edecek, test edecek, bağımsız denetimden geçirecek ve öğretmen onayıyla yayına alacak.

## 0. Başlamadan önce oku
Bu projedeki şu belgeler: `claude/uretec/cekirdek.js` (çekirdek API), `claude/uretec/TM01.js` ve `claude/uretec/TM05.js` (örnek kalıplar), `claude/uretec/dersnotu.js` (ders notu örneği), `claude/uretec/kalip_dene.js` (denetim betiği), `claude/uretec/curriculum.json` (52 konu, 223 kazanım, yaygın yanılgılar), `claude/paket_kalite_kurallari.md`.
Bu dosyaları çalışma klasörüne kopyala: `cekirdek.js`, `dersnotu.js`, `kalip_dene.js`, `curriculum.json` aynı klasörde olsun.

## 1. Ne teslim edeceksin
Konu başına **tek bir dosya**: `<KONU>.js` (ör. `TM02.js`). İçinde:
1. O konunun **her kazanımı için kademe 1, 2 ve 3** (temel, orta, zor) kalıpları. Bir kazanım-kademeye birden çok kalıp yazabilirsin (çeşitlilik için önerilir).
2. O konunun ders notu girdileri, dosyanın sonunda:
```js
G.DersNotu = Object.assign(G.DersNotu || {}, {
  'TM02.1': { baslik: '...', kacin: [[...]], kural: ['...'], adimlar: ['...'], dikkat: ['...'] },
  ...
});
```
Dosya iskeleti `TM01.js` ile aynıdır: `(function (G) { 'use strict'; const { ... } = G.Uretec; ... })(typeof window !== 'undefined' ? window : globalThis);`

**Kabul ölçütü:** `node kalip_dene.js TM02.js` → `SONUÇ: 0 hata`. Uyarıları da mümkün olduğunca kapat. Teslimde betik çıktısını da ver.

## 2. API (cekirdek.js)
- `kaydet(kazanım, kademe, fn)` · `fn(R)` bir soru nesnesi döndürür ya da uygun olmayan sayılar çıktıysa `null` (çekirdek yeniden dener).
- `R`: tohumlu rastgele: `R.int(a,b)`, `R.pick(dizi)`, `R.shuffle`, `R.sample(dizi,k)`, `R.bool()`. **Math.random kullanma.**
- Kesir: `new Fr(pay, payda)` → `.add .sub .mul .div .inv .neg .eq .v .isInt .tex()`; `gcd`, `lcm`.
- Biçim: `m(tex)` satır içi formül `\( \)`; `dec(x)` Türkçe ondalık (`0{,}25`).
- Şık nesneleri: `sv(tamSayı, not)`, `sf(kesir, not)`, `sd(ondalık, not)`, `st(metinTeX, not)` (sayısal olmayan şık). `not` = öğrencinin o şıkka götüren yanılgısı (öğretmen rehberine gider).
- `siklar(R, dogru, yanlislar, ops)` → `{opts, ans, dist}` ya da `null`. `ops`: `{ yedek: yon => şık, kontrol: [şık...], min, max, sirali }`.
  - `yanlislar` yanılgı sırasına göre önemli olandan başlar; çekirdek doğru cevabın yerini A–E'ye dağıtmak için en çok 2'sini düşürüp yakın değer ekleyebilir.
  - `kontrol`: iki yanılgının **birlikte** uygulanmasıyla çıkan değerler; doğruya eşitse soru reddedilir (telafi eden hata).
  - `min/max`: imkânsız şıkları eler (ör. "kaç tane" sorusunda eleman sayısından büyük değer).
- Ekler: `ek.dir(423)` → `423'tür`, `ek.nin(36)` → `36'nın`, `ek.nin('Emre')` → `Emre'nin`, `ek.de(3)` → `3'te`, `ek.payIni(2)` → `sini` (kesrin payına göre: `2/5'sini`). **Sayıya ya da isme sabit ek yazma.**
- Soru nesnesi alanları: `stem` (HTML + TeX), `...s` (siklar sonucu), `sol` (adım adım çözüm, TeX), `sig` (parametre dizisi: aynı pakette aynı sayılar ya da aynı oran tekrar etmesin diye), isteğe bağlı `iz` (pakette tekrar etmemesi gereken ayırt edici sayılar, ör. `['0,3(6)']`), isteğe bağlı `fig` (SVG metni, geometri).

## 3. Kurallar (hepsi zorunlu)
1. **Doğruluk:** doğru cevabı kodla hesapla; mümkünse kaba kuvvetle (tarama) doğrula. İkinci doğru şık olmasın.
2. **Çeldiriciler yanılgıdan gelir:** her yanlış şık gerçek bir öğrenci hatasının sonucudur ve `not` o hatayı **o şıkka götürecek biçimde** anlatır. `curriculum.json` içindeki `my` (yaygın yanılgılar) listesini kullan. Ortalama en az 2,5 yanılgı çeldiricisi.
3. **İnandırıcılık:** tuhaf kesirler (paydası doğru cevabınkinin 2 katından ve 100'den büyük), negatif "kaç tane", eleman sayısından büyük sayım gibi kendini ele veren şıklar üretme.
4. **Sayı havuzu:** her kazanım-kademe için en az 40 farklı soru (imza) ve aynı pakette 22 farklı soru üretilebilmeli. Küçük aralık seçme.
5. **Kademe:** 1 = tanım/tek adım (ortaokul temeli dahil), 2 = TYT orta, 3 = ÖSYM zor (iki-üç adım, koşul, tablo, "en az/en çok", ters soru). AYT konularında 3, AYT zor düzeyidir.
6. **Benzetme yok.** Soru, çözüm ve ders notunda benzetme kullanılmaz.
7. **Dil:** Türkçe yazım kuralları; kök soru cümlesiyle biter ("kaçtır?", "hangisidir?"). Sözel problemlerde isimleri çeşitlendir (Elif, Mert, Zeynep, Can, Ayşe, Emre…), eki `ek.nin` ile ver.
8. **Ders notu:** `kural` (2–4 kural kartı satırı, TeX), `adimlar` (3 adım), `dikkat` (2–3 tuzak). Kural kartındaki sayısal örneklerin parametrelerini `kacin` ile yasakla (ölçmede kullanılmasın). Ödev ya da test cevabı ders notunda yazmaz.
9. **Geometri (TG, AG):** `fig` alanına küçük bir SVG (genişlik ≤ 300 px, siyah çizgi, harfler `<text>` ile). Şekiller hafif bozuk ve ölçeksiz çizilir; kökün sonuna "(Şekil ölçekli değildir.)" eklenir. Paralellik ok başlarıyla (`>`, `>>`), eşit uzunluk çentikle (|, ||) gösterilir; çentik paralellik için kullanılmaz. Açı ve uzunluk etiketleri şekildeki doğru yere konur; metindeki her harf şekilde aynı noktadadır.
10. **Telafi eden hata:** "kaç tane / toplam" sorularında iki yanılgının birlikte doğruya götürüp götürmediğini `kontrol` ile denetle.
11. **Sayısal şıklar sıralı:** çekirdek sıralar; sen sıralama.

## 4. Sıra (öncelik)
1. **TM02, TM03, TM04, TM06, TM07, TM08, TM09, TM10, TM11, TM12** (sitede yayında olan teşhis testleri; öğrenciler bunlarla çalışıyor).
2. **TM01 ve TM05'e kademe 3 kalıpları** ve havuz genişletme: `kalip_dene.js` şu hataları veriyor: TM01.5 d1/d2 ve TM05.5 d2 havuzu küçük; TM01.6 d2 ve TM05.5 d1 bir pakette 22 soru çıkaramıyor. Bu iki dosyayı güncelleyip yeniden teslim et (dosya adı aynı kalsın).
3. **TM13–TM16** (problemler), **TM17–TM23**.
4. **AM01–AM15**.
5. **TG01–TG10**, **AG01–AG04** (şekilli).

Her konu bitince teslim et; hepsini biriktirme. Konu başına teslim: `<KONU>.js` + `kalip_dene.js` çıktısı + 3 örnek soru (her kademeden bir) düz metin.

## 5. Teslim yeri
Bu projeye `claude/uretec/<KONU>.js` olarak yaz (Projects aracı varsa `project_write`). Aracın yoksa dosyayı öğretmene ver; öğretmen bu projeye yükler.
