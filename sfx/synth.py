"""Sintesis SFX tambahan (buatan sendiri, bebas hak cipta).
Pakai:  python3 sfx/synth.py   → menulis sfx/<nama>.mp3 (perlu ffmpeg)
Lalu:   python3 sfx/embed.py   → menulis ulang src/sfx-data.ts
"""
import numpy as np, subprocess, os, wave

SR = 44100
rng = np.random.default_rng(7)
HERE = os.path.dirname(os.path.abspath(__file__))


def t_(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))


def band(x, lo, hi):
    """saring frekuensi (FFT), lo/hi dalam Hz"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    # tepi lembut
    k = np.exp(-((f - lo) / (lo * .25 + 1)) ** 2) * (f < lo) + np.exp(-((f - hi) / (hi * .25 + 1)) ** 2) * (f > hi)
    return np.fft.irfft(X * np.maximum(m, k), len(x))


def env(n, a, r, d=None):
    """naik a detik, turun r detik"""
    e = np.ones(n); A = int(SR * a); R = int(SR * r)
    if A: e[:A] = np.linspace(0, 1, A)
    if R: e[-R:] *= np.linspace(1, 0, R) ** 1.5
    return e


def norm(x, peak=.8): return x / (np.max(np.abs(x)) + 1e-9) * peak


def save(name, x, peak=.8):
    x = norm(x, peak); pcm = (x * 32767).astype(np.int16)
    wav = os.path.join(HERE, name + '.wav')
    with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '48k', os.path.join(HERE, name + '.mp3')], check=True)
    os.remove(wav)


def strokes(d, starts, ln, shape=2.0):
    """amplop beberapa gesekan"""
    n = int(SR * d); e = np.zeros(n)
    for s in starts:
        a = int(SR * s); L = int(SR * ln); L = min(L, n - a)
        if L <= 0: continue
        u = np.linspace(0, 1, L); e[a:a + L] = np.maximum(e[a:a + L], np.sin(np.pi * u) ** shape)
    return e


# 1. sapu menggesek lantai: 3 sapuan, desis menengah-tinggi
def sweep():
    d = 2.0; x = band(noise(d), 1500, 7000) * strokes(d, [0, .65, 1.3], .6, 1.4)
    x += .35 * band(noise(d), 300, 1200) * strokes(d, [0, .65, 1.3], .6, 3)
    return x


# 2. air keran mengalir + gelembung
def water():
    d = 2.4; t = t_(d); x = band(noise(d), 400, 4500) * (.7 + .3 * np.sin(2 * np.pi * 7 * t + rng.random() * 6))
    for _ in range(40):
        s = rng.uniform(0, d - .08); L = int(SR * rng.uniform(.02, .05)); a = int(SR * s)
        f0 = rng.uniform(500, 1400); u = np.arange(L) / SR
        x[a:a + L] += .9 * np.sin(2 * np.pi * (f0 * u + f0 * 1.6 * u ** 2 / (2 * u[-1]))) * np.exp(-u * 60)
    return x * env(len(x), .15, .4)


# 3. wajan mendesis (menggoreng) + letupan minyak
def sizzle():
    d = 2.4; x = band(noise(d), 3000, 12000) * (.8 + .2 * band(noise(d), 1, 6) / .05)
    for _ in range(70):
        a = int(SR * rng.uniform(0, d - .02)); L = int(SR * .008)
        x[a:a + L] += rng.uniform(2, 6) * rng.standard_normal(L) * np.exp(-np.arange(L) / (SR * .002))
    return x * env(len(x), .08, .5)


# 4. mesin cuci berputar: dengung rendah + air berkecipak berirama
def washer():
    d = 2.6; t = t_(d)
    hum = sum(np.sin(2 * np.pi * f * t) / (k + 1) for k, f in enumerate([55, 110, 165, 220]))
    slosh = band(noise(d), 150, 900) * (.5 + .5 * np.sin(2 * np.pi * 1.4 * t)) ** 2
    return (.35 * hum + 1.2 * slosh) * env(len(t), .3, .5)


# 5. dengkur: tarikan napas bergetar + hembusan
def snore():
    d = 2.6; t = t_(d); e1 = strokes(d, [.05], 1.1, 1.2); e2 = strokes(d, [1.3], 1.1, 1.6)
    rasp = (1 + np.sign(np.sin(2 * np.pi * 34 * t))) / 2
    inh = band(noise(d), 80, 700) * rasp * e1
    exh = band(noise(d), 300, 2500) * e2 * .45
    return inh + exh


# 6. suara TV: celoteh (suku kata) + musik tipis
def tv():
    d = 2.4; t = t_(d); syl = np.zeros(len(t)); p = 0.0
    while p < d - .1:
        L = rng.uniform(.08, .2); a = int(SR * p); n = int(SR * L); u = np.linspace(0, 1, n)
        syl[a:a + n] = np.sin(np.pi * u) ** 2 * rng.uniform(.4, 1); p += L + rng.uniform(.0, .12)
    f0 = 170 + 25 * np.sin(2 * np.pi * .7 * t)
    voice = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * .5
    voice = band(voice + .3 * noise(d), 250, 3200) * syl
    music = .15 * (np.sin(2 * np.pi * 392 * t) + np.sin(2 * np.pi * 494 * t)) * (.6 + .4 * np.sin(2 * np.pi * 2 * t))
    return band(voice + music, 200, 4000) * env(len(t), .1, .3)


# 7. gelas pecah: benturan + denting serpihan
def glass():
    d = 1.6; t = t_(d); x = band(noise(d), 1500, 14000) * np.exp(-t * 18) * 1.5
    for _ in range(60):
        a = int(SR * (abs(rng.normal(0, .25)))); a = min(a, len(t) - 2000); n = len(t) - a; u = np.arange(n) / SR
        f = rng.uniform(2500, 9000); x[a:] += rng.uniform(.1, .4) * np.sin(2 * np.pi * f * u) * np.exp(-u * rng.uniform(15, 45))
    return x


# 8. uap setrika: desis
def steam():
    d = 1.2; t = t_(d); return band(noise(d), 2500, 12000) * env(len(t), .05, .7) * (1 - .3 * np.exp(-t * 6))


# 9. sikat gigi: gosok cepat
def brush():
    d = 1.6; t = t_(d); return band(noise(d), 2000, 8000) * (.25 + .75 * np.abs(np.sin(2 * np.pi * 4.5 * t))) * env(len(t), .05, .2)


# 10. motor: mesin 1 silinder, gas naik
def motor():
    d = 2.6; t = t_(d); f = 28 + 30 * np.clip((t - .4) / 1.4, 0, 1) ** 1.5
    ph = np.cumsum(f) / SR; x = np.zeros(len(t))
    for k in range(1, 14): x += np.sin(2 * np.pi * k * ph) / k ** .8
    x *= 1 + .35 * np.sin(2 * np.pi * ph * .5)
    x += .4 * band(noise(d), 100, 1500) * (1 + np.sin(2 * np.pi * ph))
    return band(x, 25, 3000) * env(len(t), .15, .5)


# 11. pemindai kasir: bip
def beep():
    d = .6; t = t_(d); e = np.zeros(len(t)); e[:int(SR * .12)] = 1
    return np.sin(2 * np.pi * 2100 * t) * e * env(len(t), .002, .45)


# 12. dering ponsel (trill)
def ring():
    d = 1.4; t = t_(d); g = ((t % .7) < .5).astype(float) * env(len(t), .01, .1)
    return (np.sin(2 * np.pi * 880 * t) + .6 * np.sin(2 * np.pi * 1320 * t)) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 18 * t))) * g


# 13. mengunyah / kres
def crunch():
    d = 1.5; x = np.zeros(int(SR * d))
    for s in [0, .38, .74, 1.08]:
        a = int(SR * s); L = int(SR * .16); u = np.arange(L) / SR
        x[a:a + L] += band(rng.standard_normal(L), 300, 4000) * np.exp(-u * 30) * (rng.random(L) > .4)
    return x


# 14. halaman buku dibalik / menulis di buku (gesekan pendek)
def page():
    d = .9; t = t_(d); return band(noise(d), 800, 6000) * strokes(d, [.05], .55, 1.5) * (1 + .5 * np.sin(2 * np.pi * 20 * t))


def gong():
    # gong gamelan: nada rendah inharmonik + dengung (ombak) panjang
    d = 4.2; t = t_(d); f0 = 92
    x = sum(a * np.sin(2 * np.pi * f0 * m * t + p) * np.exp(-t / dk) for a, m, p, dk in
            [(1, 1, 0, 2.6), (.55, 1.006, 1, 2.6), (.35, 2.02, .5, 1.3), (.22, 2.76, 2, .9), (.12, 4.07, 1.2, .5), (.08, 5.4, .3, .3)])
    x *= 1 + .25 * np.sin(2 * np.pi * 3.1 * t)
    hit = band(noise(.06), 200, 2500) * np.linspace(1, 0, int(SR * .06)) * .3
    x[:len(hit)] += hit
    return x * env(len(t), .004, .6)


def keprak():
    # keprak/cempala dalang: dua ketukan kayu kering
    d = .55; t = t_(d); x = np.zeros(len(t))
    for st, g in [(0, 1), (.16, .8)]:
        n = int(SR * .09); i = int(SR * st); tt = np.arange(n) / SR
        k = (np.sin(2 * np.pi * 1180 * tt) * .6 + np.sin(2 * np.pi * 2350 * tt) * .3) * np.exp(-tt / .018) + band(noise(.09), 1500, 7000) * np.exp(-tt / .006) * .5
        x[i:i + n] += k * g
    return x


NEW = {'sweep': sweep, 'water': water, 'sizzle': sizzle, 'washer': washer, 'snore': snore, 'tv': tv, 'glass': glass,
       'steam': steam, 'brush': brush, 'motor': motor, 'beep': beep, 'ring': ring, 'crunch': crunch, 'page': page, 'gong': gong, 'keprak': keprak}
PEAK = {'beep': .5, 'ring': .55, 'motor': .7, 'tv': .55, 'water': .6, 'washer': .6, 'snore': .6}

if __name__ == '__main__':
    COMP = {'sizzle': 4, 'crunch': 3, 'glass': 2.5}  # tekan puncak supaya tidak terlalu pelan
    import sys
    only = set(sys.argv[1:])
    for n, fn in NEW.items():
        if only and n not in only: continue
        x = fn()
        if n in COMP: x = np.tanh(norm(x, 1) * COMP[n])
        save(n, x, PEAK.get(n, .75)); print('ok', n)
