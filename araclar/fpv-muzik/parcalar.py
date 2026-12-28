# =====================================================================
# FPV YARIŞ MÜZİĞİ: altı özgün parça (araclar/fpv-muzik/parcalar.py)
# Kullanım:  python3 araclar/fpv-muzik/parcalar.py [parça adı…]     → fpv-yaris/muzik/<ad>.mp3
#
# sinus    "Sinüs Ezgisi"       Do majör, 120 vuruş/dk. Ezginin notaları gerçekten sinüs eğrisinden okunur.
# kanyon   "Kanyon Rüzgârı"     La hicaz, 112. Tel, üfleme, darbuka.
# bulut    "Bulut Zıplayışı"    Do majör, 124. Çanlar, geniş akorlar.
# kristal  "Kristal Yankı"      La minör, 140. Kırık davul, cam çanlar, seken yankı.
# neon     "Neon Nabız"         La minör, 128. Koşan bas, yarış ezgisi.
# yaris    "Yarış Günü"         Mi minör, 132. Bozuk sesli gitar, rock davulu.
#
# Dosyanın içinde döngünün önünde ve ardında 0,4 sn fazlalık vardır: döngünün kendi devamı. Oynatıcı (ses.js) tam
# döngü boyu kadar bir pencereyi çevirir; mp3 kodlayıcısının başa eklediği sessizlik bu yüzden duyulmaz.
# =====================================================================
import json
import os
import sys

from calgi import *

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'fpv-yaris', 'muzik'))
PAY = .4
HEDEF = -16.0                                                 # LUFS


def dizi(s):
    """'E5 - G5 -' → [(sıra, nota, uzunluk)]; '-' önceki notayı uzatır, '.' susar"""
    y = []
    for i, k in enumerate(s.split()):
        if k == '-':
            if y and y[-1][3]:
                y[-1][2] += 1
        elif k == '.':
            if y:
                y[-1][3] = False
        else:
            y.append([i, k, 1, True])
    return [(a, b, c) for a, b, c, _ in y]


def cal(D, yol, bas, metin, calgi, adim=.5, oran=.95, v=1.0, bagla=False, **k):
    """ezgi satırını çal. bas: ölçü, adim: bir hanenin vuruşu"""
    once = None
    for i, m, n in dizi(metin):
        ek = {'onceki': once} if bagla else {}
        D.ekle(yol, bas * 4 + i * adim, calgi(m, n * adim * D.v * oran, **ek, **k), v * (1.0 if i % 4 == 0 else .86))
        once = m


def doldur(D, olcu, tur=0):
    """bölüm sonu davul geçişi (son ölçünün son iki vuruşu)"""
    b = olcu * 4 + 2
    if tur == 0:
        for i, m in enumerate(('G3', 'G3', 'E3', 'E3', 'C3', 'C3', 'A2', 'A2')):
            D.ekle('trampet', b + i * .25, tom(m, .55 + .05 * i))
    else:
        for i in range(8):
            D.ekle('trampet', b + i * .25, trampet(.35 + .08 * i))


def dengele(D, duzey):
    for k, hedef in duzey.items():
        if k in D.yol:
            D.yol[k] = D.yol[k] * 10 ** ((hedef - etkin_rms(D.yol[k])) / 20)
    fazla = set(D.yol) - set(duzey)
    assert not fazla, fazla


# ---------------------------------------------------------------- 1. Sinüs Ezgisi
def sinus_parca():
    D = Dongu(120, 24)
    AK = [('C2', 'C4 E4 G4 B4'), ('G1', 'B3 D4 G4 A4'), ('A1', 'C4 E4 G4 A4'), ('F1', 'C4 F4 A4 E4')]
    BES = [0, 2, 4, 7, 9]                                     # Do majör beşli dizi

    def sinusnota(t, kat, genlik):                            # t: sekizlik; 16 sekizlikte (iki ölçü) bir tam dalga
        x = 2 * np.pi * t / 16
        k = int(round(genlik * (np.sin(x) + (.5 * np.sin(kat * x) if kat else 0)))) + 7
        return 48 + 12 * (k // 5) + BES[k % 5]
    for o in range(24):
        kok, ak = AK[o % 4]
        bolum = o // 8
        kirik = bolum == 2 and o < 20                         # son bölümün ilk dört ölçüsü dinlenme
        for i in range(8):                                    # ezgi: y = A·sin x, sonra y = A·(sin x + ½·sin 3x)
            if i in (2, 5) and not kirik:
                continue
            m = sinusnota(o * 8 + i, 0 if o % 8 < 4 else 3, 4.4 if o % 8 < 4 else 4)
            D.ekle('ezgi', o * 4 + i * .5, marimba(m + 12, .4), .95 if i % 4 == 0 else .7, -.22 if i % 2 else .22)
        for v in (.5, 1.5, 2.5, 3.5) if not kirik else (0,):
            for m in ak.split():
                D.ekle('akor', o * 4 + v, vurgu(m, .24 if not kirik else 1.7, 3000 if bolum else 2300, 420, .1 if not kirik else .7))
        if not kirik:
            for v, d, n in ((0, 0, .75), (.75, 0, .5), (1.5, 12, .4), (2, 0, .75), (2.75, 7, .5), (3.5, 12, .4)):
                D.ekle('bas', o * 4 + v, basgitar(nota(kok) + d, n * D.v, 850, 1.6))
            for v in range(4):
                D.vur(o * 4 + v, .95)
                D.ekle('zil', o * 4 + v + .5, zil(.95, True))
            for v in (1, 3):
                D.ekle('alkis', o * 4 + v, alkis())
            for i in range(16):
                D.ekle('zil', o * 4 + i * .25, zil((.5, .22, .34, .22)[i % 4]))
        else:
            D.ekle('bas', o * 4, nabizbas(kok, 3.6 * D.v))
            D.ekle('alkis', o * 4 + 3, alkis(.7))
            for i in range(16):
                D.ekle('zil', o * 4 + i * .25, calkala((.6, .3, .45, .3)[i % 4]))
        for m in ak.split()[:3]:
            D.ekle('pad', o * 4, pad(m, 3.6 * D.v, 1300 if not kirik else 1900, .12, .4))
    H = ['E5 - G5 - A5 G5 E5 -', 'D5 - D5 E5 - D5 B4 -', 'C5 - E5 - G5 E5 C5 -', 'A4 - C5 D5 - C5 . .',
         'E5 - G5 - C6 B5 G5 -', 'B5 - A5 G5 - D5 G5 -', 'C6 - B5 A5 - G5 E5 -', 'F5 - E5 D5 - C5 . .']
    for i, s in enumerate(H):
        cal(D, 'solo', 8 + i, s, solist, tip='kare', parlak=3000, bagla=True, kayma=.018)
        if i >= 4:
            cal(D, 'solo', 16 + i, s, solist, tip='kare', parlak=3300, bagla=True, kayma=.018)
    for o in (0, 8, 20):
        D.ekle('carpma', o * 4, carpma())
    doldur(D, 7)
    doldur(D, 23)
    D.ekle('gecis', 18 * 4, yukselen(8 * D.v))
    dengele(D, dict(tekme=-13.5, bas=-17, trampet=-20, alkis=-20.5, zil=-33, ezgi=-19, akor=-25, pad=-31, solo=-19.5, carpma=-27, gecis=-30))
    D.yanki('ezgi', .75, .35, .3)
    D.yanki('solo', .75, .3, .2)
    D.pompa(['akor', 'pad', 'bas', 'gecis'], .5, .13)
    D.oda(dict(ezgi=.8, solo=.7, akor=.5, alkis=.8, trampet=.5, pad=.4), 1.3, .3)
    return D, -2.0


# ---------------------------------------------------------------- 2. Kanyon Rüzgârı
def kanyon_parca():
    D = Dongu(112, 24)
    RIF = ['A4 - C#5 D5 E5 - D5 C#5', 'D5 C#5 Bb4 - C#5 - Bb4 A4', 'Bb4 - D5 - F5 E5 D5 C#5', 'E5 D5 C#5 Bb4 A4 - A4 -',
           'A4 - C#5 D5 E5 - F5 E5', 'G5 F5 E5 - F5 E5 D5 -', 'D5 - F5 E5 D5 C#5 Bb4 -', 'C#5 Bb4 A4 - A4 A4 A4 -']
    UFL = ['F5 - - E5 D5 - E5 F5', 'G5 - - F5 E5 - - -', 'F5 - E5 D5 - C#5 D5 E5', 'C#5 - - - E5 - - -',
           'A5 - - G5 F5 - G5 A5', 'G5 - F5 E5 - D5 E5 -', 'F5 - E5 D5 C#5 - Bb4 -', 'A4 - - - - - . .']
    # her ölçünün akoru: A bölümü La üstünde durur, B bölümü Re min, Do, Si♭, La (bilinen iniş)
    A = [('A1', 'A3 E4'), ('A1', 'A3 E4'), ('Bb1', 'Bb3 F4'), ('A1', 'A3 E4')]
    B = [('D2', 'D4 F4 A4'), ('C2', 'C4 E4 G4'), ('Bb1', 'Bb3 D4 F4'), ('A1', 'A3 C#4 E4')]
    for o in range(24):
        bolum = o // 8
        kok, ak = (A if bolum == 0 else B)[o % 4]
        for i, k in enumerate('D.T.' '..Tk' 'D.k.' 'T.k.' if o % 2 == 0 else 'D.T.' '..T.' 'D.D.' 'Tkkk'):
            if k == 'D':
                D.ekle('darbuka', o * 4 + i * .25, dum(1.0 if i == 0 else .85))
            elif k in 'Tk':
                D.ekle('darbuka', o * 4 + i * .25, tek(.95 if k == 'T' else .5, 1 if k == 'T' else 1.12))
        for i in range(16):
            D.ekle('zil', o * 4 + i * .25, calkala((.75, .3, .5, .3)[i % 4]))
        for v in (0, 2) if bolum == 0 else (0, 1, 2, 3):
            D.vur(o * 4 + v, .9 if v % 2 == 0 else .75, ton=46)
        if bolum:
            for v in (1, 3):
                D.ekle('alkis', o * 4 + v, alkis(.9))
        for v, d, n in ((0, 0, .7), (.75, 0, .45), (1.5, 7, .45), (2, 0, .7), (3, 12, .4), (3.5, 7, .4)):
            D.ekle('bas', o * 4 + v, basgitar(nota(kok) + d, n * D.v, 700, 1.4))
        for m in ak.split():
            D.ekle('pad', o * 4, pad(m, 3.7 * D.v, 1000, .3, .5))
        if bolum != 1:                                        # bağlama: rif, uzun notalarda çift vuruş (tezene)
            s = RIF[o % 8]
            for i, m, n in dizi(s):
                for j in range(2 if n > 1 else 1):
                    D.ekle('tel', o * 4 + i * .5 + j * .25, tel(m, .7, .62), (1 if i % 4 == 0 else .82) * (.6 if j else 1), -.12)
                if bolum == 2:
                    D.ekle('tel', o * 4 + i * .5, tel(nota(m) - 12, .7, .5), .5, .3)
        else:                                                 # B bölümünde tel, akorun notalarını dolaşır
            n = ak.split()
            for i in range(8):
                D.ekle('tel', o * 4 + i * .5, tel(n[(0, 1, 2, 1, 2, 1, 0, 1)[i] % len(n)], .6, .5), .8 if i % 4 == 0 else .62, .2)
    for i, s in enumerate(UFL):
        cal(D, 'ufleme', 8 + i, s, nefes, bagla=True)
    for i in range(4, 8):
        cal(D, 'ufleme', 16 + i, UFL[i - 4] if i < 7 else UFL[7], nefes, bagla=True, v=.7)
    for o in (0, 8, 16):
        D.ekle('carpma', o * 4, carpma(.9, 1.1))
    doldur(D, 7)
    doldur(D, 15)
    doldur(D, 23)
    dengele(D, dict(tekme=-15.5, darbuka=-18, trampet=-20, alkis=-23, zil=-34, bas=-17.5, pad=-29, tel=-19, ufleme=-18.5, carpma=-28))
    D.yanki('ufleme', .75, .35, .28)
    D.yanki('tel', .75, .25, .14)
    D.pompa(['pad', 'bas'], .35, .11)
    D.oda(dict(tel=.6, ufleme=1.0, darbuka=.45, alkis=.7, pad=.5), 1.9, .34)
    return D, -3.5


# ---------------------------------------------------------------- 3. Bulut Zıplayışı
def bulut_parca():
    D = Dongu(124, 24)
    AK = [('F2', 'A3 C4 E4 G4'), ('G2', 'B3 D4 G4 A4'), ('E2', 'B3 D4 E4 G4'), ('A1', 'C4 E4 G4 B4'),
          ('F2', 'A3 C4 E4 G4'), ('G2', 'B3 D4 G4 A4'), ('A1', 'C4 E4 A4 B4'), ('C2', 'C4 E4 G4 D5')]
    EZ = ['A5 - G5 - E5 - G5 -', 'D5 - E5 - G5 - - -', 'B5 - A5 G5 - E5 - -', 'C6 - B5 - A5 - E5 -',
          'A5 - C6 - B5 A5 G5 -', 'B5 - A5 - G5 - D5 -', 'E5 - A5 - C6 - B5 A5', 'G5 - - - E5 G5 . .']
    for o in range(24):
        bolum = o // 8
        kok, ak = AK[o % 8]
        n = ak.split()
        sakin = bolum == 1 and o < 12
        for m in n:                                           # genişleyen akorlar; vurguda sekerek girer
            for v, u in ((0, 1.4), (1.5, 1.4), (3, .9)) if not sakin else ((0, 3.8),):
                D.ekle('pad', o * 4 + v, pad(m, u * D.v, 2600 if bolum == 2 else 2000, .02 if not sakin else .4, .12 if not sakin else .6))
        for i in range(16):                                   # çan dizisi: akorun notaları iki oktav boyunca
            q = n + [nota(x) + 12 for x in n]
            if (i * 3) % 16 < 12:
                D.ekle('can', o * 4 + i * .25, can(nota(q[(i * 3) % 8]) + 12, .5, 3.01, 1.5, .16), .8 if i % 4 == 0 else .5, .5 * np.sin(i * 1.3))
        for v, u in ((0, 1.2), (1.5, 1.2), (3, .8)):
            D.ekle('bas', o * 4 + v, nabizbas(kok, u * D.v))
            if not sakin:
                D.ekle('bas', o * 4 + v, basgitar(nota(kok) + 12, u * D.v * .5, 900, 1.2), .3)
        if not sakin:
            for v in (0, 1, 2, 3):
                D.vur(o * 4 + v, .9)
                D.ekle('zil', o * 4 + v + .5, zil(.9, True))
            for v in (1, 3):
                D.ekle('alkis', o * 4 + v, alkis())
                D.ekle('trampet', o * 4 + v, trampet(.5, .09))
        else:
            D.ekle('alkis', o * 4 + 3, alkis(.7))
        for i in range(16):
            D.ekle('zil', o * 4 + i * .25, calkala((.6, .3, .45, .35)[i % 4]))
    for i, s in enumerate(EZ):
        cal(D, 'ezgi', i, s, lambda m, u: can(m, 1.1, 2.0, 1.1, .38))
        cal(D, 'ezgi', 8 + i, s, lambda m, u: marimba(m, .6))
        cal(D, 'solo', 16 + i, s, solist, parlak=3600, bagla=True, kayma=.02)
        cal(D, 'ezgi', 16 + i, s, lambda m, u: can(m, 1.1, 2.0, 1.1, .38), v=.7)
    for o in (0, 12, 16):
        D.ekle('carpma', o * 4, carpma(1, 1.2))
    doldur(D, 7)
    doldur(D, 15, 1)
    doldur(D, 23)
    D.ekle('gecis', 10 * 4, yukselen(8 * D.v))
    dengele(D, dict(tekme=-14, bas=-17, trampet=-23, alkis=-21, zil=-33.5, pad=-24, can=-28, ezgi=-18.5, solo=-20, carpma=-27, gecis=-30))
    D.yanki('ezgi', .75, .4, .32)
    D.yanki('can', 1.25, .35, .3)
    D.yanki('solo', .75, .3, .2)
    D.pompa(['pad', 'bas', 'can', 'gecis'], .6, .15)
    D.oda(dict(ezgi=.9, solo=.7, can=.8, pad=.6, alkis=.8), 2.2, .34)
    return D, -2.0


# ---------------------------------------------------------------- 4. Kristal Yankı
def kristal_parca():
    D = Dongu(140, 28)
    AK = [('A1', 'A3 C4 E4 B4'), ('A1', 'A3 C4 E4 B4'), ('F1', 'A3 C4 F4 G4'), ('F1', 'A3 C4 F4 G4'),
          ('D2', 'A3 D4 F4 E5'), ('D2', 'A3 D4 F4 E5'), ('E2', 'B3 E4 G#4 D5'), ('E2', 'B3 E4 G#4 D5')]
    EZ = ['E5 - - A5 - - B5 -', 'C6 - - B5 - - E5 -', 'C6 - - A5 - - F5 -', 'G5 - - A5 - - C5 -',
          'D5 - - F5 - - A5 -', 'D6 - - C6 - - A5 -', 'G#5 - - B5 - - E5 -', 'D6 - - B5 - - G#5 -']
    for o in range(28):
        kok, ak = AK[o % 8]
        n = ak.split()
        bolum = o // 8 if o < 24 else 3                       # 0: davul + dizi, 1: + ezgi, 2: dinlenme ve kuruluş, 3: son dört ölçü tam
        sakin = bolum == 2 and o < 20
        for i in range(16):                                   # kristal dizisi: 16'lıklar, akorun içinde üçer adım
            q = [nota(x) + 12 * k for k in (0, 1) for x in n]
            D.ekle('can', o * 4 + i * .25, can(q[(i * 3 + o) % 8] + 12, .45, 3.53, 1.9, .13), (.95, .5, .7, .5)[i % 4], .6 * (-1) ** i)
        for m in n[:3]:
            D.ekle('pad', o * 4, pad(m, 3.8 * D.v, 900 if not sakin else 1500, .3, .6))
        if not sakin:
            for i, k in enumerate('K.h.S.hKh.K.S.hh' if o % 2 == 0 else 'K.h.S.hKhKK.S.ss'):
                v = o * 4 + i * .25
                if k == 'K':
                    D.vur(v, .95, ton=50, sonum=.12)
                elif k == 'S':
                    D.ekle('trampet', v, trampet(1))
                elif k == 's':
                    D.ekle('trampet', v, trampet(.42, .07))
                D.ekle('zil', v, zil(.75 if i % 2 == 0 else .4))
            for v, u in ((0, 1.6), (1.75, .7), (2.5, 1.2)):
                D.ekle('bas', o * 4 + v, basgitar(nota(kok), u * D.v, 650, 2.6, 130, .14))
        else:
            D.ekle('bas', o * 4, nabizbas(kok, 3.8 * D.v))
            D.ekle('zil', o * 4 + 2, zil(.8, True))
            for i in range(0, 16, 2):
                D.ekle('zil', o * 4 + i * .25, calkala(.5))
        if bolum in (1, 3) or sakin:
            s = EZ[o % 8]
            if sakin:
                cal(D, 'ezgi', o, s, lambda m, u: can(m, 1.8, 2.76, 1.6, .7))
            else:
                cal(D, 'solo', o, s, solist, parlak=2700, tip='kare', bagla=True, kayma=.02)
                cal(D, 'ezgi', o, s, lambda m, u: can(m, 1.2, 2.76, 1.4, .4), v=.7)
    for o in (0, 8, 24):
        D.ekle('carpma', o * 4, carpma(1, 1.1))
    doldur(D, 7, 1)
    doldur(D, 23, 1)
    doldur(D, 27)
    D.ekle('gecis', 20 * 4, yukselen(16 * D.v))
    dengele(D, dict(tekme=-14, trampet=-18.5, bas=-17, zil=-34, pad=-27.5, can=-24, ezgi=-20.5, solo=-20, carpma=-27, gecis=-30))
    D.yanki('can', .75, .45, .36)
    D.yanki('ezgi', .75, .45, .36)
    D.yanki('solo', .75, .3, .2)
    D.pompa(['pad', 'bas'], .45, .1)
    D.oda(dict(can=.8, ezgi=1.0, solo=.7, pad=.6, trampet=.4), 2.6, .36)
    return D, -3.5


# ---------------------------------------------------------------- 5. Neon Nabız
def neon_parca():
    D = Dongu(128, 24)
    A = [('A1', 'A3 C4 E4'), ('F1', 'A3 C4 F4'), ('C2', 'G3 C4 E4'), ('G1', 'G3 B3 D4')]
    B = [('A1', 'A3 C4 E4'), ('C2', 'G3 C4 E4'), ('G1', 'G3 B3 D4'), ('D2', 'A3 D4 F#4')]
    EZ = ['A4 - C5 - E5 - D5 C5', 'A4 - - C5 - - A4 G4', 'G4 - C5 - E5 - G5 E5', 'D5 - - B4 - - D5 -',
          'A5 - G5 E5 - D5 E5 -', 'G5 - E5 - C5 - D5 E5', 'D5 - B4 - G4 - B4 D5', 'F#5 - E5 D5 - - A4 -']
    for o in range(24):
        bolum = o // 8
        kok, ak = (A if o % 8 < 4 else B)[o % 4]
        n = ak.split()
        sakin = bolum == 2 and o < 20
        for i in range(16):                                   # koşan bas: her vuruşun üçüncü 16'lığı bir oktav yukarıda
            D.ekle('bas', o * 4 + i * .25, basgitar(nota(kok) + (12 if i % 4 == 2 else 0), .21 * D.v, (1500 if not sakin else 500 + 60 * (o - 16) * 4 + 15 * i), 2.6, 170, .07), 1.0 if i % 4 == 0 else .78)
        for m in n:
            D.ekle('pad', o * 4, pad(m, 3.8 * D.v, 1500 if not sakin else 2200, .05, .3))
        if not sakin:
            for v in range(4):
                D.vur(o * 4 + v, 1)
                D.ekle('zil', o * 4 + v + .5, zil(1, True))
            for v in (1, 3):
                D.ekle('trampet', o * 4 + v, trampet(1, .16))
                D.ekle('alkis', o * 4 + v, alkis(.8))
            for i in range(16):
                D.ekle('zil', o * 4 + i * .25, zil((.5, .25, .4, .25)[i % 4]))
        else:
            D.ekle('trampet', o * 4 + 3, trampet(.7, .2))
        if bolum != 1:                                        # dizi: akor notaları, 16'lık
            q = [nota(x) + 12 * k for k in (1, 2) for x in n]
            for i in range(16):
                D.ekle('dizi', o * 4 + i * .25, vurgu(q[(0, 2, 4, 1, 3, 5, 2, 4)[i % 8]], .1, 3800, 500, .05), (.9, .5, .7, .5)[i % 4], .45 * (-1) ** i)
        if bolum == 1 or o >= 20:
            cal(D, 'solo', o, EZ[o % 8], solist, parlak=4200, bagla=True)
            if o % 8 >= 4:
                cal(D, 'solo2', o, EZ[o % 8], lambda m, u: solist(nota(m) - 12, u, parlak=2200))
        elif bolum == 0 and o >= 4:
            cal(D, 'solo2', o, ' '.join(f'{x} - - {x} - - {x} -' for x in (n[1],)), lambda m, u: solist(nota(m) + 12, u, parlak=2400))
    for o in (0, 8, 20):
        D.ekle('carpma', o * 4, carpma(1, 1.1))
    doldur(D, 7)
    doldur(D, 15)
    doldur(D, 19, 1)
    D.ekle('gecis', 16 * 4, yukselen(16 * D.v))
    dengele(D, dict(tekme=-13.5, bas=-16.5, trampet=-18.5, alkis=-23, zil=-34, pad=-26, dizi=-25.5, solo=-18.5, solo2=-24, carpma=-27, gecis=-29))
    D.yanki('dizi', .75, .4, .3)
    D.yanki('solo', .75, .35, .26)
    D.pompa(['pad', 'bas', 'dizi', 'gecis'], .55, .13)
    D.oda(dict(solo=.8, solo2=.5, dizi=.6, trampet=.8, alkis=.6, pad=.4), 1.8, .3)
    return D, -3.5


# ---------------------------------------------------------------- 6. Yarış Günü
def yaris_parca():
    D = Dongu(132, 24)
    A = ['E2', 'G2', 'D2', 'A2']
    B = ['C2', 'G2', 'D2', 'E2', 'C2', 'G2', 'D2', 'B1']
    EZ = ['E5 - G5 - E5 D5 E5 -', 'D5 - B4 - G4 - B4 D5', 'F#5 - E5 D5 - E5 F#5 -', 'G5 - F#5 E5 B4 - - -',
          'E5 - G5 - A5 G5 E5 -', 'B5 - A5 G5 - D5 G5 -', 'A5 - F#5 - D5 - F#5 A5', 'B5 - - - F#5 - D#5 -']

    def gitar(kok, sure, sus):
        """beşli akor: üç tel birlikte bozulur (tanh), hoparlör kutusu gibi 4 kHz'de kesilir"""
        x = sum(g * tel(nota(kok) + 12 + k, sure + .06, .8, .9985, 4200).mean(1) for k, g in ((0, 1), (7, .8), (12, .6)))
        if sus:                                               # el ayasıyla susturma
            x = suz(x, 'lp', 900) * np.exp(-np.arange(len(x)) / SR / .06)
        x = np.tanh(9 * x / (np.max(np.abs(x)) + 1e-9)) * zarf(len(x), .002, .04)
        return suz(suz(suz(x, 'hp', 110), 'pk', 1800, .9, 4), 'lp', 3900)
    for o in range(24):
        bolum = o // 8
        kok = A[o % 4] if bolum != 1 else B[o % 8]
        sakin = bolum == 2 and o < 20
        kal = 'A.xxA.xxA.A.xxAx' if o % 2 == 0 else 'A.xxA.xxA.A.A.A.'
        if not sakin:
            for i, k in enumerate(kal):
                if k == '.':
                    continue
                s = (.22 if k == 'A' else .11) * 1.0
                for pan in (-.75, .75):                       # iki gitar: biri solda, biri sağda, ayrı ayrı çalınmış
                    D.ekle('gitar', o * 4 + i * .25 + rng.normal(0, .006), iki(gitar(kok, s, k == 'x'), pan), 1 if k == 'A' else .6)
        else:
            for i in range(16):
                q = [0, 7, 12, 7, 15 if kok == 'E2' else 16, 12, 7, 12]
                D.ekle('tel', o * 4 + i * .25, tel(nota(kok) + 24 + q[i % 8], .5, .6), 1 if i % 4 == 0 else .7, .3 * (-1) ** i)
        for i in range(8):
            D.ekle('bas', o * 4 + i * .5, basgitar(kok, .42 * D.v, 1300 if not sakin else 600, 1.3, 220, .12), 1 if i % 2 == 0 else .85)
        if not sakin:
            for i, k in enumerate('K..K..K.K.K.....' if o % 2 == 0 else 'K..K..K.K..K..K.'):
                if k == 'K':
                    D.vur(o * 4 + i * .25, .95, ton=52, sonum=.13)
            for v in (1, 3):
                D.ekle('trampet', o * 4 + v, trampet(1, .15))
            for i in range(8):
                D.ekle('zil', o * 4 + i * .5, zil((.9, .6)[i % 2], bolum == 1))
        else:
            D.vur(o * 4, .8)
            D.vur(o * 4 + 2, .8)
            for i in range(8):
                D.ekle('zil', o * 4 + i * .5, zil(.6))
            for v in (1, 3):
                D.ekle('alkis', o * 4 + v, alkis(.8))
        if bolum == 1 or o >= 20:
            cal(D, 'solo', o, EZ[o % 8], solist, parlak=3300, bagla=True, kayma=.025)
        n = {'E2': 'G3 B3 E4', 'G2': 'G3 B3 D4', 'D2': 'A3 D4 F#4', 'A2': 'A3 C#4 E4', 'C2': 'G3 C4 E4', 'B1': 'F#3 B3 D#4'}[kok]
        for m in n.split():
            D.ekle('pad', o * 4, pad(m, 3.8 * D.v, 1300, .1, .3))
    for o in (0, 8, 16, 20):
        D.ekle('carpma', o * 4, carpma(1, 1.2))
    doldur(D, 7)
    doldur(D, 15)
    doldur(D, 19, 1)
    doldur(D, 23)
    dengele(D, dict(tekme=-14, trampet=-17.5, bas=-17.5, gitar=-20.5, tel=-20, zil=-33, alkis=-22, solo=-18, pad=-29, carpma=-27))
    D.yanki('solo', .75, .3, .2)
    D.yanki('tel', .75, .35, .25)
    D.pompa(['pad', 'bas'], .3, .09)
    D.oda(dict(solo=.7, tel=.7, trampet=.6, alkis=.7, gitar=.15, pad=.4), 1.3, .3)
    return D, -2.0


PARCA = dict(sinus=sinus_parca, kanyon=kanyon_parca, bulut=bulut_parca, kristal=kristal_parca, neon=neon_parca, yaris=yaris_parca)


def uret(ad, klasor=KOK):
    D, ust = PARCA[ad]()
    y = ustabaski(sum(D.yol.values()), 1.35, ust)
    p = int(PAY * SR)
    kayit = lambda g: mp3yaz(yolu, np.concatenate([y[-p:], y, y[:p]]) * g, '112k')
    os.makedirs(klasor, exist_ok=True)
    yolu = os.path.join(klasor, ad + '.mp3')
    g = .7
    kayit(g)
    for _ in range(2):                                        # hedef yüksekliğe ölçerek yaklaş
        g *= 10 ** ((HEDEF - olc(yolu)[0]) / 20)
        kayit(g)
    lufs, tepe = olc(yolu)
    return dict(ad=ad, sure=D.N / SR, bpm=D.bpm, lufs=lufs, tepe=tepe, kb=round(os.path.getsize(yolu) / 1024)), D, y * g


if __name__ == '__main__':
    for ad in sys.argv[1:] or PARCA:
        print(json.dumps(uret(ad)[0], ensure_ascii=False), flush=True)
