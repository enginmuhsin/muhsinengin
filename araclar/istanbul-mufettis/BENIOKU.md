# İstanbul maketi müfettişi

Bir bina müfettişi gibi çalışır: önce kat planına (yol ağına) bakar, sonra şehri 256 m'lik karelere bölüp
her kareyi yukarıdan "fotoğraflar" ve gözün gördüğü yüzeyi dronun çarptığı yüzeyle karşılaştırır.

```
python3 -m http.server 8765        # depo kökünde
node araclar/istanbul-mufettis/mufettis.cjs --cikti /tmp/muf --res 2     # ~2 dk
node araclar/istanbul-mufettis/foto.cjs '[["ad",x,z,null,25]]' /tmp/foto  # bulgunun 3B fotoğrafı
```

Çıktı: `rapor.md` (bölgelere göre tablo), `rapor.json`, `harita.png` (bütün harita, bulgular renkli halka), `bolge-N.png` (numaralı yakın görünüm).

Denetimler:
- Yol ağı (ISTANBUL.YOLLAR): kesik uç (8 m içinde başka yol yok), karşı şeridi olmayan şerit (trafik betiği sanal ters şerit uydurur: ters yönde araç), ağdan kopuk küçük adalar, köprü şeritlerinin yönleri ve karaya bağlanması.
- Araç şeridi ↔ görünen yüzey: binanın içinden geçen, havada, gömülü, denizde araç.
- Gemiler: IST_DENIZ 2 dakikalık benzetim, karaya/kıyıya değme.
- Görünen ↔ çarpılan yüzey: çarpışma boşluğu (dron yapının içine girer), görünmez engel, zemin boşluğu. Girilebilir yapılar (IST_IC) bilerek boş olduğundan atlanır.
