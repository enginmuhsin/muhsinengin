# =====================================================================
# FPV YARIŞ MÜZİĞİ: çalgılar ve ses düzeni (araclar/fpv-muzik/calgi.py)
# Parçalar.py ve efektler.py bu dosyadaki çalgılarla çalar. Hiçbir hazır kayıt (örnek ses) kullanılmaz:
# her ses burada formülle üretilir, bu yüzden parçaların telifi sitenindir.
# Gereken: Python 3, numpy, scipy, ffmpeg (yalnız mp3'e çevirmek ve ölçmek için).
# =====================================================================
import re
import subprocess

import numpy as np
from scipy.signal import lfilter, sosfilt

SR = 44100
rng = np.random.default_rng(1927)
NOTA = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def nota(s):
    """'C#5' → 73 (MIDI). Sayı verilirse olduğu gibi döner."""
    if not isinstance(s, str):
        return s
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', s)
    return NOTA[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


def hz(m):
    return 440.0 * 2 ** ((nota(m) - 69) / 12)


def zaman(sure):
    return np.arange(int(sure * SR)) / SR


# ---------------------------------------------------------------- süzgeçler (RBJ)
def _bi(tip, fc, q, db=0.0):
    fc = min(max(fc, 20.0), SR * .46)
    w = 2 * np.pi * fc / SR
    c, a = np.cos(w), np.sin(w) / (2 * q)
    if tip == 'lp':
        b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
        A = [1 + a, -2 * c, 1 - a]
    elif tip == 'hp':
        b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
        A = [1 + a, -2 * c, 1 - a]
    elif tip == 'bp':
        b = [a, 0, -a]
        A = [1 + a, -2 * c, 1 - a]
    elif tip == 'pk':
        k = 10 ** (db / 40)
        b = [1 + a * k, -2 * c, 1 - a * k]
        A = [1 + a / k, -2 * c, 1 - a / k]
    elif tip in ('ls', 'hs'):
        k = 10 ** (db / 40)
        s = 1 if tip == 'hs' else -1
        r = 2 * np.sqrt(k) * a
        b = [k * ((k + 1) + s * (k - 1) * c + r), -2 * s * k * ((k - 1) + s * (k + 1) * c), k * ((k + 1) + s * (k - 1) * c - r)]
        A = [(k + 1) - s * (k - 1) * c + r, 2 * s * ((k - 1) - s * (k + 1) * c), (k + 1) - s * (k - 1) * c - r]
    return np.array([[b[0] / A[0], b[1] / A[0], b[2] / A[0], 1.0, A[1] / A[0], A[2] / A[0]]])


def suz(x, tip, fc, q=.707, db=0.0):
    """fc sayıysa sabit, diziyse zamanla değişen süzgeç (128 örneklik adımlarla)."""
    if np.isscalar(fc):
        return sosfilt(_bi(tip, fc, q, db), x, axis=0)
    y = np.empty_like(x)
    z = np.zeros((1, 2))
    for i in range(0, len(x), 128):
        y[i:i + 128], z = sosfilt(_bi(tip, float(fc[min(i, len(fc) - 1)]), q, db), x[i:i + 128], zi=z)
    return y


# ---------------------------------------------------------------- dalgalar
def _faz(f, n, faz0):
    f = np.broadcast_to(f, (n,))
    return (faz0 + np.cumsum(f) / SR) % 1.0, f / SR


def _blep(p, d):
    y = np.zeros_like(p)
    a = p < d
    t = p[a] / d[a]
    y[a] = t + t - t * t - 1
    b = p > 1 - d
    t = (p[b] - 1) / d[b]
    y[b] = t * t + t + t + 1
    return y


def testere(f, n, faz0=None):
    p, d = _faz(f, n, rng.random() if faz0 is None else faz0)
    return 2 * p - 1 - _blep(p, d)


def kare(f, n, g=.5, faz0=0.0):
    p, d = _faz(f, n, faz0)
    return np.where(p < g, 1.0, -1.0) + _blep(p, d) - _blep((p + 1 - g) % 1.0, d) - (2 * g - 1)


def sinus(f, n, faz0=0.0):
    p, _ = _faz(f, n, faz0)
    return np.sin(2 * np.pi * p)


def gurultu(n):
    return rng.uniform(-1, 1, n)


def zarf(n, a=.004, r=.03, sonum=None, dur=1.0):
    """a: açılış, r: kapanış (sn), sonum: üstel sönüm süresi, dur: sönümün indiği düzey."""
    t = np.arange(n) / SR
    e = np.ones(n) if sonum is None else dur + (1 - dur) * np.exp(-t / sonum)
    k = max(1, int(a * SR))
    e[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2 if n >= k else 1
    k = min(n, max(1, int(r * SR)))
    e[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return e


def iki(x, pan=0.0):
    """tek kanalı eşit güçle sağa sola yerleştir (pan −1…1)"""
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * np.sqrt(2) * .7071


# ---------------------------------------------------------------- çalgılar (hepsi (n, 2) dizi döndürür)
def pad(m, sure, parlak=1800, a=.25, r=.5, genis=.8, ses=5):
    n = int((sure + r) * SR)
    y = np.zeros((n, 2))
    for i in range(ses):
        d = (i - (ses - 1) / 2) / max(1, (ses - 1) / 2)
        y += iki(testere(hz(m) * 2 ** (d * 13 / 1200), n), d * genis * (1 if i % 2 else -1)) / np.sqrt(ses)
    f = parlak * (1 + .25 * np.sin(2 * np.pi * .21 * np.arange(n) / SR + rng.random() * 6))
    y = np.stack([suz(y[:, 0], 'lp', f, .8), suz(y[:, 1], 'lp', f, .8)], 1)
    return y * zarf(n, a, r)[:, None] * .5


def vurgu(m, sure, parlak=4200, dip=500, sonum=.12):
    """kısa akor vuruşu: parlak açılıp kapanan testere"""
    n = int((sure + .08) * SR)
    t = np.arange(n) / SR
    y = np.zeros((n, 2))
    f = dip + (parlak - dip) * np.exp(-t / sonum)
    for d in (-9, 0, 8):
        x = suz(testere(hz(m) * 2 ** (d / 1200), n), 'lp', f, 1.1)
        y += iki(x, d / 12)
    return y * zarf(n, .003, .08, .35, .35)[:, None] * .42


def basgitar(m, sure, parlak=1100, q=2.2, dip=160, sonum=.09, tip='testere'):
    n = int((sure + .03) * SR)
    t = np.arange(n) / SR
    f0 = hz(m)
    x = testere(f0, n, 0) * .6 + kare(f0, n, .5) * .25 if tip == 'testere' else kare(f0, n, .32) * .5
    x = suz(x, 'lp', dip + (parlak - dip) * np.exp(-t / sonum), q)
    x = x + .55 * sinus(f0, n)
    return iki(np.tanh(x * 1.3) * zarf(n, .003, .03, .5, .6), 0) * .7


def nabizbas(m, sure, v=1.0):
    """kısa, yuvarlak bas (dip)"""
    n = int((sure + .05) * SR)
    x = sinus(hz(m), n) + .22 * sinus(2 * hz(m), n) + .08 * sinus(3 * hz(m), n)
    return iki(np.tanh(x * 1.2) * zarf(n, .006, .05), 0) * .75


def marimba(m, sure=.5):
    n = int(max(.35, sure) * SR * 1.6)
    t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / .22) + .38 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .055) + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / .02)
    return iki(x * zarf(n, .002, .05), 0) * .7


def can(m, sure=1.2, oran=3.01, sertlik=2.4, sonum=.5):
    """FM çan: cam gibi parlak başlar, sinüs gibi söner"""
    n = int(sure * SR)
    t = np.arange(n) / SR
    f = hz(m)
    x = np.sin(2 * np.pi * f * t + sertlik * np.exp(-t / .16) * np.sin(2 * np.pi * f * oran * t)) * np.exp(-t / sonum)
    x += .3 * np.sin(2 * np.pi * 2.003 * f * t) * np.exp(-t / (sonum * .5))
    return iki(x * zarf(n, .002, .08), 0) * .55


def tel(m, sure=.6, parlak=.5, sonum=.996, vurus=3200):
    """çekilen tel (Karplus-Strong): tel boyu kadar geciken ses her turda biraz söner. Bağlama tınısı için iki tel hafif ayrık."""
    n = int(sure * SR)
    y = np.zeros(n)
    for c, g in ((-3, .55), (4, .45), (1203, .22)):
        per = SR / (hz(m) * 2 ** (c / 1200))
        s = .5 * (1 - parlak) + .06
        N = int(per - s)
        fr = per - s - N
        a = np.zeros(N + 3)
        a[0] = 1
        d = sonum ** (hz(m) / 220 * .6 + .5)
        a[N] -= d * (1 - fr) * (1 - s)
        a[N + 1] -= d * ((1 - fr) * s + fr * (1 - s))
        a[N + 2] -= d * fr * s
        u = np.zeros(n)
        k = min(n, N)
        z = suz(gurultu(k), 'lp', vurus, .7)
        z -= z.mean()
        u[:k] = z - .7 * np.roll(z, max(1, N // 7))          # mızrap telin 1/7'sinden vurur
        y += g * lfilter([1.0], a, u)
    y = suz(suz(y, 'hp', 90), 'pk', 900, 1.2, 3)               # tekne
    return iki(y * zarf(n, .001, .06), 0) * 1.1


def nefes(m, sure, onceki=None):
    """neye benzer üflemeli: sinüs ağırlıklı ton + nefes hışırtısı + geç gelen titreşim"""
    n = int((sure + .1) * SR)
    t = np.arange(n) / SR
    vib = .0055 * np.clip((t - .18) / .3, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    kay = np.zeros(n) if onceki is None else (nota(onceki) - nota(m)) * np.exp(-t / .025) / 12
    f = hz(m) * 2 ** (kay + vib)
    x = sinus(f, n) + .34 * sinus(2 * f, n) + .2 * sinus(3 * f, n) + .05 * sinus(5 * f, n)
    h = suz(gurultu(n), 'bp', hz(m) * 2, 2.5) * (.35 + .9 * np.exp(-t / .05))
    return iki((x + .55 * h) * zarf(n, .035, .1), 0) * .5


def solist(m, sure, onceki=None, parlak=3400, tip='testere', kayma=.03):
    """yarış ezgisini taşıyan parlak ses; bir önceki notadan kayarak gelir"""
    n = int((sure + .09) * SR)
    t = np.arange(n) / SR
    vib = .004 * np.clip((t - .2) / .3, 0, 1) * np.sin(2 * np.pi * 5.6 * t)
    kay = np.zeros(n) if onceki is None else (nota(onceki) - nota(m)) * np.exp(-t / kayma) / 12
    f = hz(m) * 2 ** (kay + vib)
    if tip == 'testere':
        L = testere(f * 2 ** (6 / 1200), n) + .5 * testere(f * 2 ** (-7 / 1200), n)
        R = testere(f * 2 ** (-5 / 1200), n) + .5 * testere(f * 2 ** (8 / 1200), n)
    else:                                                     # yumuşak kare: retro oyun sesi
        L = kare(f, n, .5) + .25 * sinus(2 * f, n)
        R = kare(f * 2 ** (3 / 1200), n, .5) + .25 * sinus(2 * f, n)
    fc = parlak * (.55 + .45 * np.exp(-t / .22))
    y = np.stack([suz(L, 'lp', fc, .9), suz(R, 'lp', fc, .9)], 1)
    return y * zarf(n, .006, .09, .4, .75)[:, None] * .3


# ---------------------------------------------------------------- vurmalılar
def tekme(ton=48, sonum=.17, v=1.0):
    t = zaman(.42)
    f = ton + 130 * np.exp(-t / .022) + 40 * np.exp(-t / .07)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / sonum)
    x += .35 * suz(gurultu(len(t)), 'hp', 2500) * np.exp(-t / .004)
    return iki(np.tanh(1.7 * x) * zarf(len(t), .0006, .05), 0) * .85 * v


def trampet(v=1.0, uzun=.13):
    t = zaman(.34)
    ton = (np.sin(2 * np.pi * (188 + 60 * np.exp(-t / .01)) * t) * .7 + .4 * np.sin(2 * np.pi * 331 * t)) * np.exp(-t / .06)
    h = suz(suz(gurultu(len(t)), 'hp', 1400), 'lp', 6500) * np.exp(-t / uzun)
    return iki(np.tanh(1.4 * (ton + .75 * h)) * zarf(len(t), .0006, .06), 0) * .62 * v


def alkis(v=1.0):
    t = zaman(.3)
    e = sum(np.where(t >= g, np.exp(-(t - g) / .006), 0) for g in (0, .011, .021)) + np.where(t >= .03, np.exp(-(t - .03) / .075), 0)
    y = np.stack([suz(gurultu(len(t)), 'bp', 1500 + 250 * k, .9) for k in (0, 1)], 1)
    return y * (e * zarf(len(t), .0005, .05))[:, None] * .95 * v


def zil(v=1.0, acik=False):
    t = zaman(.34 if acik else .07)
    x = suz(suz(gurultu(len(t)), 'hp', 6800), 'lp', 11500)
    return iki(x * np.exp(-t / (.11 if acik else .022)) * zarf(len(t), .0006, .02), .18) * .5 * v


def calkala(v=1.0):
    t = zaman(.09)
    x = suz(gurultu(len(t)), 'bp', 6200, 1.1)
    return iki(x * np.sin(np.pi * np.clip(t / .075, 0, 1)) ** 1.5, -.25) * .7 * v


def dum(v=1.0):
    t = zaman(.34)
    f = 96 + 60 * np.exp(-t / .02)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .13) + .25 * np.sin(2 * np.pi * 212 * t) * np.exp(-t / .05) + .2 * suz(gurultu(len(t)), 'lp', 1200) * np.exp(-t / .008)
    return iki(np.tanh(1.3 * x) * zarf(len(t), .0008, .05), -.08) * .8 * v


def tek(v=1.0, ton=1.0):
    t = zaman(.16)
    x = sum(g * np.sin(2 * np.pi * f * ton * t + p) * np.exp(-t / s) for f, g, s, p in ((520, .5, .035, 0), (1180, .55, .028, 1), (1910, .4, .02, 2), (3150, .25, .012, 3)))
    x += .8 * suz(gurultu(len(t)), 'bp', 3600, .8) * np.exp(-t / .009)
    return iki(x * zarf(len(t), .0005, .03), .16) * .55 * v


def tom(m, v=1.0):
    t = zaman(.4)
    f = hz(m) * (1 + .55 * np.exp(-t / .03))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .14) + .15 * suz(gurultu(len(t)), 'lp', 2500) * np.exp(-t / .02)
    return iki(np.tanh(1.2 * x) * zarf(len(t), .001, .06), (nota(m) - 48) / 24) * .7 * v


def carpma(v=1.0, uzun=.9):
    """bölüm başındaki zil patlaması"""
    t = zaman(uzun * 2.2)
    y = np.stack([suz(suz(gurultu(len(t)), 'hp', 3400), 'lp', 9500) for _ in (0, 1)], 1)
    return y * (np.exp(-t / (uzun * .45)) * zarf(len(t), .001, .3))[:, None] * .34 * v


def yukselen(sure, v=1.0, f0=400, f1=9000):
    """bölüm geçişini haber veren, giderek incelen hışırtı"""
    n = int(sure * SR)
    x = np.linspace(0, 1, n)
    f = f0 * (f1 / f0) ** x
    y = np.stack([suz(gurultu(n), 'bp', f, 1.6) for _ in (0, 1)], 1)
    return y * (x ** 2.2 * zarf(n, .01, .02))[:, None] * .75 * v


# ---------------------------------------------------------------- döngü tezgâhı
class Dongu:
    """Bütün sesler döngünün üstüne 'sarılarak' eklenir: son ölçüde başlayan bir yankı ilk ölçüye taşar.
    Bu yüzden döngünün sonu ile başı arasında dikiş duyulmaz."""

    def __init__(self, bpm, olcu):
        self.bpm, self.olcu = bpm, olcu
        self.v = 60 / bpm                                     # bir vuruş (sn)
        self.N = int(round(olcu * 4 * self.v * SR))
        self.yol = {}
        self.tekmeler = []

    def ekle(self, yol, vurus, x, g=1.0, pan=0.0):
        """vurus: döngünün başından vuruş sayısı (1 ölçü = 4 vuruş)"""
        b = self.yol.setdefault(yol, np.zeros((self.N, 2)))
        if pan:
            x = x * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * np.sqrt(2)
        i = int(round(vurus * self.v * SR)) % self.N
        x = x * g
        while len(x):
            k = min(len(x), self.N - i)
            b[i:i + k] += x[:k]
            x, i = x[k:], 0

    def vur(self, vurus, v=1.0, **k):
        self.ekle('tekme', vurus, tekme(v=v, **k))
        self.tekmeler.append((vurus * self.v) % (self.N / SR))

    def pompa(self, yollar, derin=.5, sure=.16):
        """tekme vurdukça öbür sesler kısılıp açılır (dans müziğinin nefes alması)"""
        t = np.arange(self.N) / SR
        e = np.zeros(self.N)
        L = self.N / SR
        for k in self.tekmeler:
            d = (t - k) % L
            e = np.maximum(e, np.exp(-(d / sure) ** 2))
        for y in yollar:
            if y in self.yol:
                self.yol[y] *= (1 - derin * e)[:, None]

    def yanki(self, yol, bolu=.75, geri=.38, g=.3, ust=4500):
        """sağa sola seken yankı; bolu: gecikme (vuruş)"""
        k = int(round(bolu * self.v * SR))
        x = self.yol[yol]
        x = np.stack([suz(x[:, 0], 'lp', ust), suz(x[:, 1], 'lp', ust)], 1)
        y = np.zeros_like(x)
        for i in range(1, 7):
            z = np.roll(x, k * i, 0) * g * geri ** (i - 1)
            y += z * (np.array([1.3, .55]) if i % 2 else np.array([.55, 1.3]))
        self.yol[yol] = self.yol[yol] + y

    def oda(self, gonder, sure=1.6, g=.25, ust=6000, alt=220):
        """ortak yankı odası: üstel sönen gürültüyle dairesel evrişim. gonder: {yol: miktar}"""
        n = min(self.N, int(sure * 1.6 * SR))
        t = np.arange(n) / SR
        x = sum(self.yol[k] * v for k, v in gonder.items() if k in self.yol)
        r = np.zeros_like(x)
        for c in (0, 1):
            ir = np.zeros(self.N)
            ir[:n] = suz(suz(rng.standard_normal(n), 'lp', ust), 'hp', alt) * np.exp(-t * 6.9 / sure)
            ir[:int(.012 * SR)] = 0
            ir /= np.sqrt(np.sum(ir ** 2))
            r[:, c] = np.fft.irfft(np.fft.rfft(x[:, c]) * np.fft.rfft(ir), self.N)
        self.yol['oda'] = self.yol.get('oda', 0) + r * g

    def karistir(self, duzey):
        """duzey: {yol: hedef dB (RMS, çaldığı yerlerde)}; ölçerek dengeler, kulakla değil."""
        y = np.zeros((self.N, 2))
        for k, v in self.yol.items():
            if k == 'oda':
                y += v
                continue
            y += v * 10 ** (duzey.get(k, 0) / 20)
        return y


def etkin_rms(x):
    """sesin çaldığı yerlerdeki RMS (dB): sessiz bölümler ortalamayı düşürmez"""
    p = np.mean(x[:len(x) // 2205 * 2205].reshape(-1, 2205, 2) ** 2, axis=(1, 2))
    p = p[p > p.max() * .01]
    return 10 * np.log10(p.mean() + 1e-12)


def ustabaski(y, surus=1.0, ust=0.0):
    """son işlem: dipteki gürültüyü kes, tepeleri yumuşak kırp. Döngü bozulmasın diye iki tur işlenip ikincisi alınır."""
    z = np.concatenate([y, y])
    for c in (0, 1):
        z[:, c] = suz(suz(z[:, c], 'hp', 32), 'hs', 7000, .7, ust)
    z = z[len(y):]
    z = z / np.max(np.abs(z)) * surus
    return np.tanh(z * 1.15) / np.tanh(1.15)


def mp3yaz(ad, y, hiz='128k', kanal=2):
    a = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(kanal), '-i', '-', '-c:a', 'libmp3lame', '-b:a', hiz, '-map_metadata', '-1', '-id3v2_version', '0', ad], input=a, check=True)


def olc(ad):
    """(LUFS, gerçek tepe dBTP)"""
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', ad, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', s)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', s)[-1])
