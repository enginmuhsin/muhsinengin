/* Ders notu içeriği: kazanım başına kural kartı, adımlar ve dikkat notları.
   Çözümlü örnekler ve "Şimdi sen" görevleri üreteçten gelir (her pakette yeni sayılar).
   Benzetme kullanılmaz. */
(function (G) {
  'use strict';
  // Konu dosyaları kendi ders notlarını Object.assign ile ekleyebilir.
  G.DersNotu = Object.assign(G.DersNotu || {}, {
    'TM01.1': {
      kacin: [[null, null, 9], [null, null, null, null, 2, 3]],
      baslik: 'Sayı kümeleri',
      kural: [
        '\\(\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{Q}\\subset\\mathbb{R}\\) ve \\(\\mathbb{I}\\subset\\mathbb{R}\\). Bir sayı ya rasyoneldir ya irrasyoneldir, ikisi birden olamaz.',
        'Rasyonel: \\(\\dfrac{a}{b}\\) biçiminde yazılabilen sayı (\\(a,b\\) tam sayı, \\(b\\ne 0\\)). Sonlu ondalıklar ve devirli ondalıklar rasyoneldir.',
        'İrrasyonel: kesir olarak yazılamayan sayı. Tam kare olmayan sayıların karekökü ve \\(\\pi\\) irrasyoneldir.'
      ],
      adimlar: ['Kök varsa önce hesapla: tam kareyse kök gider.', 'Devirli ondalığı kesre çevrilebilir diye işaretle.', 'Kalan sayıları tek tek sınıflandır.'],
      dikkat: ['\\(\\sqrt{0{,}09}=0{,}3\\) rasyoneldir.', '\\(0{,}\\overline{3}=\\dfrac{1}{3}\\) rasyoneldir.', '\\(\\dfrac{\\sqrt{18}}{\\sqrt{2}}=3\\): kök görmek irrasyonel demek değildir.']
    },
    'TM01.2': {
      baslik: 'Tek-çift ve işaret kuralları',
      kural: [
        'Toplama ve çıkarma: tek ± tek = çift, çift ± çift = çift, tek ± çift = tek.',
        'Çarpma: çarpanlardan biri çiftse sonuç çifttir. Tek · tek = tek.',
        'İşaret: çift kuvvet her zaman pozitiftir (\\(a\\ne0\\)), tek kuvvet tabanın işaretini korur. Çift sayıda eksi çarpanı artı yapar; bu kural yalnız çarpma ve bölmede geçerlidir.'
      ],
      adimlar: ['"Kesinlikle" soruluyorsa iki farklı örnekle dene.', 'Örnek seçerken kolay sayılar al: \\(a=1, b=0\\) ya da \\(a=-1, b=2\\).', 'Bir örnekte bile koşulu bozan şık elenir.'],
      dikkat: ['\\(2a\\) her zaman çifttir.', '\\(a-b\\) ile \\(b-a\\) işaretçe zıttır.', '\\(+1\\) eklemek tek/çifti değiştirir.']
    },
    'TM01.3': {
      kacin: [[360]],
      baslik: 'Asal sayılar ve asal çarpanlar',
      kural: [
        'Asal sayı: yalnız 1\'e ve kendisine bölünen, 1\'den büyük doğal sayı. 1 asal değildir; 2 tek çift asaldır.',
        'Bir sayının asal olup olmadığını anlamak için karekökünden küçük asallara (2, 3, 5, 7, 11, …) böl.',
        'Asal çarpanlara ayırma: \\(360=2^3\\cdot 3^2\\cdot 5\\). Farklı asal çarpanlar 2, 3, 5\'tir.'
      ],
      adimlar: ['Sayıyı en küçük asaldan başlayarak böl.', 'Bölüm 1 olana kadar devam et.', 'Soru "farklı" diyorsa her asalı bir kez say.'],
      dikkat: ['"Arasında" uçları dahil etmez.', 'Tek sayıların hepsi asal değildir: 9, 15, 21, 49.', 'Asal çarpan sayısı ile asal çarpanların toplamını karıştırma.']
    },
    'TM01.4': {
      baslik: 'Ardışık sayılar',
      kural: [
        'Terim sayısı \\(=\\dfrac{\\text{son}-\\text{ilk}}{\\text{artış}}+1\\).',
        'Toplam \\(=\\dfrac{(\\text{ilk}+\\text{son})\\cdot\\text{terim sayısı}}{2}\\).',
        'Tek sayıda ardışık terimde ortanca terim \\(=\\dfrac{\\text{toplam}}{\\text{terim sayısı}}\\).'
      ],
      adimlar: ['Artışı belirle (ardışık tam sayıda 1, ardışık tek/çiftte 2).', 'Terim sayısını formülle bul; +1\'i unutma.', 'Toplamı ya da ortanca terimi hesapla.'],
      dikkat: ['Ardışık çiftlerde terim sayısı \\((\\text{son}-\\text{ilk})+1\\) değildir.', 'En büyük terim = ortanca + (yarım terim sayısı) · artış.']
    },
    'TM01.5': {
      kacin: [[8, 6]],
      baslik: 'Faktöriyel',
      kural: [
        '\\(n!=1\\cdot 2\\cdot 3\\cdots n\\). Özel değerler: \\(0!=1\\), \\(1!=1\\).',
        'Sadeleştirme: \\(\\dfrac{8!}{6!}=\\dfrac{8\\cdot 7\\cdot 6!}{6!}=8\\cdot 7\\).',
        '\\((n+1)!=(n+1)\\cdot n\\cdot (n-1)!\\): büyük faktöriyeli küçüğe kadar aç.'
      ],
      adimlar: ['Büyük faktöriyeli küçük olana kadar aç.', 'Ortak faktöriyeli sadeleştir.', 'Kalan çarpımı hesapla.'],
      dikkat: ['\\(0!=1\\), sıfır değildir.', '\\(\\dfrac{8!}{6!}\\ne 2!\\).']
    },
    'TM01.6': {
      baslik: 'Koşula göre en büyük ve en küçük değer',
      kural: [
        'Tam sayı aralığında önce alınabilecek değerleri yaz: \\(-4\\lt x\\le 3\\Rightarrow x\\in\\{-3,\\dots,3\\}\\).',
        '\\(x^2\\) en büyük değerini mutlak değeri en büyük olan uçta alır; negatif uç daha uzaksa oradadır.',
        '\\(-ky\\) teriminin en büyük olması için \\(y\\) en küçük seçilir.',
        'Çarpımı sabit iki sayının toplamı, sayılar birbirine yakınken küçülür: bütün bölenleri tabloyla dene.'
      ],
      adimlar: ['Her değişkenin alabileceği değerleri yaz (açık/kapalı uçlara dikkat).', 'İfadenin her terimini ayrı ayrı en büyük/en küçük yap.', 'Gerekirse tablo kurup bütün adayları dene.'],
      dikkat: ['\\(\\lt\\) ucu dahil değildir.', 'En büyük \\(x\\) her zaman en büyük \\(x^2\\)\'yi vermez.', 'Ortak böleni yalnız EBOB alma; hepsini dene.']
    },
    'TM05.1': {
      baslik: 'Rasyonel sayılarla dört işlem',
      kural: [
        'İşlem sırası: parantez → üs → çarpma/bölme (soldan sağa) → toplama/çıkarma.',
        'Toplama-çıkarma: paydaları eşitle, payları topla. Payları ve paydaları ayrı ayrı toplamak yanlıştır.',
        'Bölme: ikinci kesri ters çevir, çarp: \\(\\dfrac{a}{b}:\\dfrac{c}{d}=\\dfrac{a}{b}\\cdot\\dfrac{d}{c}\\).',
        '"Kalanın \\(\\dfrac{2}{5}\\)\'i": önce kalanı bul, sonra kalanın kesrini al.'
      ],
      adimlar: ['İşlem sırasını işaretle.', 'Bölmeyi çarpmaya çevir, sadeleştir.', 'Problemde her adımda "neyin kesri?" diye sor; kalanı yaz.'],
      dikkat: ['Kalanın kesri, bütünün kesri değildir.', 'Son adımda sorunun ne istediğini yeniden oku.']
    },
    'TM05.2': {
      baslik: 'Rasyonel sayıları sıralama',
      kural: [
        'Paydaları eşitle ya da ondalığa çevir, sonra karşılaştır.',
        'Payları eşitse paydası küçük olan büyüktür.',
        '1\'e yakın kesirlerde (\\(\\dfrac{n-k}{n}\\)) 1\'den farka bak: fark \\(\\dfrac{k}{n}\\) küçük olan büyüktür.'
      ],
      adimlar: ['Kesirleri aynı biçime getir.', 'Karşılaştır, sırayı yaz.', 'Sorunun "küçükten büyüğe" mi istediğini kontrol et.'],
      dikkat: ['Yalnız paya ya da yalnız paydaya bakarak sıralama yapılmaz.']
    },
    'TM05.3': {
      baslik: 'Ondalık sayılarla işlem',
      kural: [
        'Çarpma: virgülleri yok sayıp çarp, sonuçta virgülden sonraki basamak sayısı çarpanlarınkinin toplamıdır.',
        'Bölme: bölen ve bölüneni aynı \\(10^k\\) ile genişlet, virgülden kurtul.',
        'Kesir → ondalık: paydayı 10, 100, 1000\'e tamamla (\\(\\dfrac{3}{8}=\\dfrac{375}{1000}=0{,}375\\)).'
      ],
      adimlar: ['Virgülleri say ve not et.', 'Tam sayılarla işlem yap.', 'Virgülü yerine koy ve sonucun büyüklüğünü kabaca kontrol et.'],
      dikkat: ['Bir basamaklık virgül hatası sonucu 10 kat değiştirir.']
    },
    'TM05.4': {
      kacin: [[1, 6]],
      baslik: 'Devirli ondalık sayıyı kesre çevirme',
      kural: [
        'Pay = (virgülsüz bütün sayı) − (devretmeyen kısım).',
        'Payda: devreden her basamak için 9, virgülden sonra devretmeyen her basamak için 0.',
        'Örnek: \\(0{,}1\\overline{6}=\\dfrac{16-1}{90}=\\dfrac{15}{90}=\\dfrac{1}{6}\\).'
      ],
      adimlar: ['Devreden ve devretmeyen basamakları ayır.', 'Payı ve paydayı kurala göre yaz.', 'Sadeleştir.'],
      dikkat: ['Devretmeyen kısmı paydan çıkarmayı unutma.', 'Payda: devreden basamak sayısı kadar 9, ardından devretmeyen basamak sayısı kadar 0. 90 ile 99\'u karıştırma.', 'Virgülden önceki tam kısım paydaya 0 eklemez.']
    },
    'TM05.5': {
      kacin: [[3]],
      baslik: 'Merdiven (çok katlı) kesirler',
      kural: [
        'En alttaki kattan başla, yukarı doğru sadeleştir.',
        '\\(\\dfrac{1}{\\frac{a}{b}}=\\dfrac{b}{a}\\): bir kesrin tersi.',
        'Denklemde merdiveni dıştan içe çöz: her adımda bir işlemi geri al (çıkar, ters çevir).'
      ],
      adimlar: ['En alt katı tek kesre çevir.', 'Bir üst katta tersini al ve işlemi yap.', 'Son adımda ters çevirmeyi kontrol et.'],
      dikkat: ['\\(1+\\dfrac{1}{3}\\ne\\dfrac{2}{3}\\).', '\\(\\dfrac{1}{x}=\\dfrac{2}{3}\\) ise \\(x=\\dfrac{3}{2}\\).']
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
