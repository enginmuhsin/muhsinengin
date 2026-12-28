# =====================================================================
# FPV YARIŞ SESLERİ: tek dosyada yirmi dört kısa ses (araclar/fpv-muzik/efektler.py)
# Kullanım:  python3 araclar/fpv-muzik/efektler.py    → fpv-yaris/muzik/efekt.mp3 ve ses.js'e yazılacak çizelge
#
# Dosyanın 0,1. saniyesinde bir işaret vuruşu durur: tarayıcının mp3 çözerken eklediği küçük kayma ondan ölçülür.
# Kapı, altın, ışık ve elmas Do5 (523 Hz) olarak kayıtlıdır; oyunda çalan müziğin dizisine göre inceltilir.
# =====================================================================
import json
import os
import sys

from calgi import *

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'fpv-yaris', 'muzik'))


def bos(s):
    return np.zeros(int(s * SR))


def koy(y, t, x, g=1.0):
    x = x.mean(1) if x.ndim == 2 else x
    i = int(t * SR)
    k = min(len(x), len(y) - i)
    y[i:i + k] += x[:k] * g
    return y


def oda1(y, sure=.8, g=.25):
    n = int(sure * SR)
    ir = suz(rng.standard_normal(n), 'lp', 7000) * np.exp(-np.arange(n) / SR * 6.9 / sure)
    ir[:int(.008 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    return y + g * np.convolve(y, ir)[:len(y)]


def supur(sure, f0, f1, q=1.4, us=1.0):
    n = int(sure * SR)
    x = np.linspace(0, 1, n)
    return suz(gurultu(n), 'bp', f0 * (f1 / f0) ** (x ** us), q)


def ton(m, sure, sonum=.12, tip='kare', g=.4):
    n = int(sure * SR)
    x = kare(hz(m), n, g) if tip == 'kare' else sinus(hz(m), n) + .3 * sinus(2 * hz(m), n)
    return suz(x, 'lp', 5200) * zarf(n, .002, .03, sonum, 0)


def kay(sure, f0, f1, tip=sinus, us=1.0):
    n = int(sure * SR)
    return tip(f0 * (f1 / f0) ** (np.linspace(0, 1, n) ** us), n)


def efektler():
    E = {}
    # kapı: yanından geçerken 'vınn' + çan
    y = bos(.62)
    n = int(.2 * SR)
    koy(y, 0, supur(.2, 900, 3600, 1.2) * np.sin(np.linspace(0, np.pi, n)) ** 2, .8)
    koy(y, .02, can('C5', .58, 3.0, 1.2, .2), 1.0)
    koy(y, .02, can('G5', .5, 3.0, .8, .14), .5)
    E['kapi'] = oda1(y, .5, .2)
    # ışık: minik damla
    E['isik'] = koy(bos(.13), 0, ton('C5', .12, .035, 'sinus'))
    # altın: iki kısa parlak nota (beşli)
    y = bos(.34)
    koy(y, 0, ton('C5', .07, .05), .55)
    koy(y, .055, ton('G5', .28, .085), .75)
    koy(y, .055, can('G6', .25, 2.0, .6, .07), .3)
    E['altin'] = y
    # elmas: cam gibi dörtlü yükseliş
    y = bos(.95)
    for i, m in enumerate(('C6', 'E6', 'G6', 'C7')):
        koy(y, i * .062, can(m, .6, 3.51, 1.1, .16), .8 - .08 * i)
    E['elmas'] = oda1(y, .8, .4)
    # hazine: kapak gıcırtısı değil, açılan ışık: gong + yükselen akor
    y = bos(1.9)
    koy(y, 0, dum(1.0), .8)
    for i, m in enumerate(('C4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6', 'G6')):
        koy(y, .05 + i * .07, can(m, 1.2, 2.0, 1.2, .4), .55)
    koy(y, .1, supur(1.1, 2500, 9000, .9) * np.sin(np.linspace(0, np.pi, int(1.1 * SR))) ** 2, .22)
    E['hazine'] = oda1(y, 1.1, .35)
    # kayan yıldız göründü / yakalandı
    y = bos(1.0)
    n = int(.85 * SR)
    koy(y, 0, kay(.85, 2600, 900) * np.sin(np.linspace(0, np.pi, n)) ** 1.5 * (1 + .5 * np.sin(2 * np.pi * 17 * np.arange(n) / SR)), .4)
    koy(y, 0, supur(.85, 7000, 2500, 2) * np.sin(np.linspace(0, np.pi, n)) ** 2, .35)
    E['yildizgel'] = oda1(y, .8, .35)
    y = bos(1.1)
    for i, m in enumerate(('G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7')):
        koy(y, i * .036, can(m, .7, 3.0, .9, .2), .5)
    E['yildiz'] = oda1(y, .9, .4)
    # doğru, yanlış
    y = bos(.75)
    for t, ms, g in ((0, ('E5', 'G5'), .7), (.11, ('G5', 'C6', 'E6'), .8)):
        for m in ms:
            koy(y, t, marimba(m, .4), .5 * g)
            koy(y, t, ton(m, .3, .1), .28 * g)
    E['dogru'] = oda1(y, .5, .2)
    y = bos(.42)
    koy(y, 0, ton('E4', .14, .08, 'kare', .5), .6)
    koy(y, .13, ton('C4', .28, .12, 'kare', .5), .6)
    E['yanlis'] = suz(y, 'lp', 1500)
    # turbo: hızlanan motor + rüzgâr
    y = bos(1.05)
    n = int(.95 * SR)
    koy(y, 0, suz(kay(.95, 130, 1050, testere, .7), 'lp', np.linspace(700, 5200, n)) * zarf(n, .01, .4), .5)
    koy(y, 0, supur(.95, 500, 6500, 1.1, .8) * np.sin(np.linspace(0, np.pi, n)) ** 1.2, .9)
    E['turbo'] = y
    # mıknatıs: titreyen uğultu
    y = bos(.75)
    n = int(.7 * SR)
    koy(y, 0, kay(.7, 220, 660) * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(np.linspace(9, 26, n)) / SR)) * zarf(n, .02, .25), .7)
    koy(y, .02, can('C6', .6, 1.41, 1.5, .25), .35)
    E['miknatis'] = y
    # süre bölümü: zil + tık; tık tek başına da çalar
    y = bos(.75)
    for i in range(4):
        koy(y, i * .085, can('E6', .3, 1.0, .3, .05), .7)
    koy(y, .36, can('A6', .35, 2.0, .5, .1), .7)
    E['sure'] = oda1(y, .4, .15)
    E['tik'] = koy(bos(.07), 0, tek(1, 1.5), 1.0)
    y = bos(.6)
    koy(y, 0, kay(.45, 520, 210) * zarf(int(.45 * SR), .01, .2), .6)
    E['surebitti'] = y
    # geri sarma: hızla geri dönen bant
    y = bos(.6)
    n = int(.55 * SR)
    f = 1500 * (.35 + .65 * np.abs(np.sin(np.pi * 5 * np.linspace(0, 1, n) ** 1.4)))
    koy(y, 0, suz(testere(f * np.linspace(.6, 1.3, n), n), 'bp', 1900, .8) * zarf(n, .02, .08), .55)
    koy(y, 0, supur(.55, 5200, 1500, .9) * zarf(n, .03, .12), .4)
    E['geri'] = y
    # koruma hakkı gitti: kalkan darbesi
    y = bos(.7)
    koy(y, 0, dum(1), .8)
    for f, g in ((610, .5), (977, .4), (1490, .3), (2310, .2)):
        t = zaman(.6)
        koy(y, 0, np.sin(2 * np.pi * f * t) * np.exp(-t / .12), g * .5)
    E['hak'] = oda1(y, .5, .25)
    E['surt'] = supur(.16, 2600, 1100, 1.0) * zarf(int(.16 * SR), .004, .09) * .8
    # çarpma: tok darbe, saçılan parçalar, susan motor
    y = bos(1.15)
    koy(y, 0, tekme(42, .24), 1.0)
    koy(y, 0, suz(gurultu(int(.35 * SR)), 'lp', 2400) * zarf(int(.35 * SR), .001, .1, .07, 0), .9)
    for i in range(7):
        koy(y, .06 + i * .045 + rng.random() * .03, tek(.6, .8 + rng.random() * .9), .5)
    koy(y, .05, suz(kay(1.0, 420, 60, testere, .6), 'lp', 1100) * zarf(int(1.0 * SR), .01, .5), .4)
    E['carp'] = y
    E['kaplumbaga'] = koy(bos(.5), 0, kay(.42, 180, 760, sinus, 1.4) * (1 + .3 * np.sin(2 * np.pi * 14 * zaman(.42))) * zarf(int(.42 * SR), .01, .12), .7)
    # geri sayım ve kalkış
    E['sayim'] = koy(bos(.24), 0, ton('G4', .22, .09, 'kare', .5), .8)
    y = bos(.75)
    for m in ('G5', 'C5', 'E5'):
        koy(y, 0, ton(m, .6, .22, 'kare', .5), .42)
    E['kalk'] = oda1(y, .4, .15)
    # bitiş: üç kısa nefesli vuruş ve uzun akor; kupa: daha uzun kutlama
    def boru(m, s):
        return solist(m, s, parlak=3600)
    y = bos(2.5)
    for t, s, ms in ((0, .1, ('C5', 'E4', 'G4')), (.13, .1, ('C5', 'E4', 'G4')), (.26, .1, ('C5', 'E4', 'G4')), (.4, .3, ('E5', 'G4', 'C5')), (.72, .16, ('D5', 'G4', 'B4')), (.9, 1.0, ('G5', 'E5', 'C5', 'G4', 'C4'))):
        for m in ms:
            koy(y, t, boru(m, s), .55)
    koy(y, .9, tekme(50, .2), .7)
    koy(y, .9, carpma(1, .8), .9)
    for i in range(9):
        koy(y, .95 + i * .07, can(('C6', 'E6', 'G6')[i % 3], .4, 3.0, .8, .12), .22)
    E['bitis'] = oda1(y, 1.0, .25)
    y = bos(3.3)
    adim = .15
    for i, ms in enumerate((('G4', 'C5'), ('C5', 'E5'), ('E5', 'G5'), ('G5', 'C6'))):
        for m in ms:
            koy(y, i * adim, boru(m, adim * .8), .6)
    for t, s, ms in ((.62, .28, ('A5', 'F5', 'C5', 'F4')), (.94, .28, ('B5', 'G5', 'D5', 'G4')), (1.27, 1.4, ('C6', 'G5', 'E5', 'C5', 'C4'))):
        for m in ms:
            koy(y, t, boru(m, s), .5)
    for t in (0, .3, .62, .94, 1.27):
        koy(y, t, tekme(50, .16), .6)
    for i in range(5):
        koy(y, 1.02 + i * .05, trampet(.35 + .1 * i, .07), .6)
    koy(y, 1.27, carpma(1, 1.0), 1.0)
    for i in range(16):
        koy(y, 1.35 + i * .075, can(('C6', 'E6', 'G6', 'C7')[(i * 3) % 4], .5, 3.0, .8, .14), .24)
    E['kupa'] = oda1(y, 1.1, .28)
    # parkur yarım kaldı: iki yumuşak nota, kırıcı değil
    y = bos(1.0)
    for t, m in ((0, 'E5'), (.2, 'C5'), (.4, 'A4')):
        koy(y, t, marimba(m, .5), .6)
    E['olmadi'] = oda1(y, .5, .2)
    return E


# dosyadaki tepe düzeyi (dB); oyundaki asıl denge ses.js'teki çarpanlarla
def uret(klasor=KOK):
    E = efektler()
    y = [bos(.1), np.r_[.9, -.9, .6, -.6, np.zeros(int(.15 * SR) - 4)]]
    cizelge, i = {}, sum(map(len, y))
    for ad, x in E.items():
        x = x - np.mean(x)
        x = np.r_[x, np.zeros(int(.02 * SR))]
        x[-600:] *= np.linspace(1, 0, 600)
        x = x / np.max(np.abs(x)) * .7
        cizelge[ad] = [round(i / SR - .1, 4), round(len(x) / SR, 3)]
        ara = np.zeros(int(.07 * SR))
        y += [x, ara]
        i += len(x) + len(ara)
    os.makedirs(klasor, exist_ok=True)
    yol = os.path.join(klasor, 'efekt.mp3')
    mp3yaz(yol, np.concatenate(y), '64k', 1)
    return yol, cizelge, E


if __name__ == '__main__':
    yol, c, _ = uret()
    print(yol, round(os.path.getsize(yol) / 1024), 'KB')
    print('  ' + ', '.join(f"{k}: [{a}, {b}]" for k, (a, b) in c.items()))
