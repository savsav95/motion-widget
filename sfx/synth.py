"""Sintesis SFX tambahan (buatan sendiri, bebas hak cipta).
Pakai:  python3 sfx/synth.py   → menulis sfx/<nama>.mp3 (perlu ffmpeg)
Lalu:   commit file sfx/*.mp3 (dimuat malas lewat assetUrl, tidak dibundel); tambahkan nama baru ke SFX_NAMES.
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


# ---------- suara khas gaya Peta ----------
def pin():
    # pin jatuh menancap di peta: ketukan kayu + 'tok' rendah
    d = .4; t = t_(d); x = (np.sin(2 * np.pi * 900 * t) * .5 + np.sin(2 * np.pi * 1700 * t) * .25) * np.exp(-t / .03)
    x += np.sin(2 * np.pi * 180 * t) * np.exp(-t / .07) * .8 + band(noise(d), 2000, 8000) * np.exp(-t / .008) * .4
    return x


def march():
    # langkah pasukan berbaris: hentakan sepatu teratur + gemerincing
    d = 2.4; t = t_(d); x = np.zeros(len(t))
    for i in range(8):
        st = i * .3; n = int(SR * .16); a = int(SR * st); tt = np.arange(n) / SR
        k = band(noise(.16), 80, 900) * np.exp(-tt / .03) + np.sin(2 * np.pi * 70 * tt) * np.exp(-tt / .05) * .7
        k += band(noise(.16), 3000, 9000) * np.exp(-tt / .02) * .15
        x[a:a + n] += k * (1 if i % 2 == 0 else .75)
    return x


def gallop():
    # derap kuda: tiga ketukan cepat berulang
    d = 2.0; t = t_(d); x = np.zeros(len(t))
    for c in range(5):
        for j, off in enumerate([0, .09, .16]):
            st = c * .4 + off; n = int(SR * .1); a = int(SR * st); tt = np.arange(n) / SR
            if a + n > len(x): continue
            x[a:a + n] += (band(noise(.1), 150, 1500) * np.exp(-tt / .02) + np.sin(2 * np.pi * (110 + 20 * j) * tt) * np.exp(-tt / .03)) * (1 - .15 * j)
    return x


def jet():
    # pesawat melintas: desis jet naik-turun + sedikit efek Doppler
    d = 3.0; t = t_(d); e = np.exp(-((t - 1.4) / .8) ** 2)
    x = band(noise(d), 300, 5000) * e + band(noise(d), 60, 300) * e * .8
    f = 220 * (1 + .12 * np.tanh((1.4 - t) * 2)); ph = 2 * np.pi * np.cumsum(f) / SR
    x += np.sin(ph) * e * .25
    return x * env(len(t), .05, .3)


def horn():
    # klakson kapal: nada rendah panjang dua lapis
    d = 2.2; t = t_(d); f = 110
    x = sum(a * np.sin(2 * np.pi * f * m * t) for a, m in [(1, 1), (.5, 2), (.35, 3), (.2, 4), (.6, 1.5)])
    x *= env(len(t), .12, .5) * (1 + .05 * np.sin(2 * np.pi * 5 * t))
    return x + band(noise(d), 400, 2500) * env(len(t), .1, .5) * .08


def wardrum():
    # genderang perang: dua pukulan bass dalam + gema
    d = 2.2; t = t_(d); x = np.zeros(len(t))
    for st, g in [(0, 1), (.42, .85), (1.1, 1)]:
        n = int(SR * .9); a = int(SR * st); tt = np.arange(n) / SR
        if a + n > len(x): n = len(x) - a; tt = tt[:n]
        f = 62 + 40 * np.exp(-tt / .04)
        k = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .35) + band(noise(len(tt) / SR), 100, 1200) * np.exp(-tt / .03) * .35
        x[a:a + n] += k * g
    return x


def boom():
    # ledakan: hantaman rendah + derak + gemuruh panjang
    d = 3.0; t = t_(d); f = 45 + 80 * np.exp(-t / .08)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .6) * 1.2
    x += band(noise(d), 40, 400) * np.exp(-t / .9) + band(noise(d), 800, 6000) * np.exp(-t / .12) * .6
    return x * env(len(t), .002, .8)


def rumble():
    # gemuruh gempa / tsunami: dengung sangat rendah bergetar
    d = 3.0; t = t_(d); x = band(noise(d), 25, 180) * (1 + .6 * np.sin(2 * np.pi * 7 * t)) + band(noise(d), 180, 800) * .25
    return x * env(len(t), .4, 1.0)


def radar():
    # sapuan radar: 'ping' bergema dua kali
    d = 2.0; t = t_(d); x = np.zeros(len(t))
    for st in (0, 1.0):
        n = int(SR * .9); a = int(SR * st); tt = np.arange(n) / SR
        x[a:a + n] += np.sin(2 * np.pi * 1320 * tt) * np.exp(-tt / .25) * .7 + np.sin(2 * np.pi * 2640 * tt) * np.exp(-tt / .1) * .2
    return x


def ocean():
    # ombak laut: desis pecah ombak yang naik-turun pelan (±6 dtk)
    d = 6.0; t = t_(d); sw = (.55 + .45 * np.sin(2 * np.pi * t / 3.0 - 1.2)) ** 2
    x = band(noise(d), 120, 2600) * sw + band(noise(d), 40, 160) * .5 * (.6 + .4 * np.sin(2 * np.pi * t / 3.0))
    return x * env(len(t), .8, 1.4)


def wind():
    # angin di ketinggian: desau bernada yang berubah pelan
    d = 6.0; t = t_(d); x = np.zeros(len(t))
    for lo, hi, f, ph in ((250, 700, .21, 0), (600, 1500, .33, 1.7), (90, 260, .13, 3.1)):
        x += band(noise(d), lo, hi) * (.5 + .5 * np.sin(2 * np.pi * f * t + ph)) ** 1.5
    return x * env(len(t), 1.2, 1.6)


def hum():
    # dengung ruang komando: nada rendah listrik + desis halus + bip jauh
    d = 6.0; t = t_(d)
    x = (np.sin(2 * np.pi * 60 * t) + .5 * np.sin(2 * np.pi * 120 * t) + .25 * np.sin(2 * np.pi * 180 * t)) * (.85 + .15 * np.sin(2 * np.pi * .4 * t))
    x = x * .5 + band(noise(d), 1500, 6000) * .08
    for st in (1.3, 4.1):
        n = int(SR * .12); a = int(SR * st); tt = np.arange(n) / SR; x[a:a + n] += np.sin(2 * np.pi * 1760 * tt) * np.exp(-tt / .05) * .18
    return x * env(len(t), 1.0, 1.5)


NEW.update({'ocean': ocean, 'wind': wind, 'hum': hum})
PEAK.update({'ocean': .55, 'wind': .5, 'hum': .45})
NEW.update({'pin': pin, 'march': march, 'gallop': gallop, 'jet': jet, 'horn': horn, 'wardrum': wardrum, 'boom': boom, 'rumble': rumble, 'radar': radar})
PEAK.update({'horn': .6, 'rumble': .7, 'radar': .5, 'jet': .7})


# ---------------- SFX horor (Cerita Horor)
def sting():  # hentakan seram: cluster disonan + cakar biola tinggi
    d = 2.2; t = t_(d); e = np.exp(-t * 1.6) * (1 - np.exp(-t * 60))
    x = sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 5.3 * t)) for f in (196, 207.6, 277.2, 415.3, 830.6)) * e
    x += .6 * band(noise(d), 2500, 9000) * np.exp(-t * 3) * (1 - np.exp(-t * 80))
    x += .9 * np.sin(2 * np.pi * 48 * t) * np.exp(-t * 2.5)
    return x
def thunder():
    d = 3.6; t = t_(d); x = band(noise(d), 25, 400) * (np.exp(-t * 1.1) * (1 - np.exp(-t * 30)))
    x += .5 * band(noise(d), 400, 3000) * np.exp(-t * 6); x *= 1 + .5 * np.sin(2 * np.pi * 3 * t + rng.random() * 6)
    return x
def rain():
    d = 3.2; x = band(noise(d), 1200, 9000) * .6
    for k in range(120):
        a = int(rng.random() * (len(x) - 900)); L = 600; u = np.arange(L) / SR; x[a:a + L] += np.sin(2 * np.pi * (2000 + rng.random() * 3000) * u) * np.exp(-u * 160) * rng.random()
    return x * env(len(x), .3, .3)
def drip():
    d = .7; t = t_(d); f = 900 + 1400 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * (1 - np.exp(-t * 900))
def steps():
    d = 2.6; x = np.zeros(int(SR * d))
    for k, s in enumerate([0, .55, 1.1, 1.65, 2.2]):
        a = int(SR * s); L = int(SR * .22); u = np.arange(L) / SR
        x[a:a + L] += (band(noise(.22), 80, 900) * 1.0 + .5 * band(noise(.22), 1500, 5000)) * np.exp(-u * 22) * (.8 + .3 * rng.random())
    return x
def laugh():  # tawa melengking kuntilanak: deret "hi" bernada tinggi + gema
    d = 2.6; x = np.zeros(int(SR * d))
    for k in range(9):
        s = .12 + k * .2; a = int(SR * s); L = int(SR * .16); u = np.arange(L) / SR; f0 = 980 - k * 22 + 40 * np.sin(k)
        v = sum(np.sin(2 * np.pi * f0 * h * u + .6 * np.sin(2 * np.pi * 7 * u)) / h for h in (1, 2, 3, 4)) + .35 * band(noise(.16), 2500, 8000)
        x[a:a + L] += v * np.sin(np.pi * u / .16) ** 1.5
    y = x.copy(); D = int(SR * .19)
    for g in (.45, .25, .12): y[D:] += g * x[:-D]; x = np.concatenate([np.zeros(D), x[:-D]]) if False else x; D += int(SR * .19)
    return y
def bell():  # genta kecil kemenyan
    d = 2.8; t = t_(d); return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((1320, 1, 1.4), (3220, .5, 2.8), (5170, .25, 5), (1328, .7, 1.4)))
def owl():
    d = 1.8; x = np.zeros(int(SR * d))
    for s, L, f in ((.05, .38, 420), (.6, .2, 390), (.9, .6, 380)):
        a = int(SR * s); n = int(SR * L); u = np.arange(n) / SR; x[a:a + n] += np.sin(2 * np.pi * (f + 25 * np.sin(np.pi * u / L)) * u) * np.sin(np.pi * u / L) ** 2 + .05 * band(noise(L), 300, 900)
    return x
def crow():
    d = 1.6; x = np.zeros(int(SR * d))
    for s in (.05, .55, 1.0):
        L = .32; a = int(SR * s); u = t_(L); f = 520 - 120 * u / L
        v = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + band(noise(L), 600, 2600)
        x[a:a + len(u)] += band(v, 300, 3500) * np.sin(np.pi * u / L) ** .7
    return x
def howl():
    d = 3.4; t = t_(d); f = 420 + 240 * np.sin(np.pi * np.clip(t / 2.4, 0, 1)) ** .6 - 120 * np.clip((t - 2.4) / 1, 0, 1)
    ph = 2 * np.pi * np.cumsum(f + 6 * np.sin(2 * np.pi * 5 * t)) / SR
    return (np.sin(ph) + .3 * np.sin(2 * ph) + .1 * np.sin(3 * ph)) * env(len(t), .4, 1.0)
def cat():
    d = 1.2; t = t_(d); f = 600 + 500 * np.sin(np.pi * t / d) ** 2; ph = 2 * np.pi * np.cumsum(f) / SR
    return band(sum(np.sin(h * ph) / h for h in (1, 2, 3, 4, 5)), 300, 5000) * np.sin(np.pi * t / d) ** 1.2
def breath():
    d = 2.4; t = t_(d); return band(noise(d), 300, 3000) * (strokes(d, [0, 1.2], 1.0, 2) * (1 + .3 * np.sin(2 * np.pi * 9 * t)))
def growl():
    d = 2.0; t = t_(d); f = 70 + 15 * np.sin(2 * np.pi * 1.3 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    v = np.sign(np.sin(ph)) * (1 + .6 * np.sin(2 * np.pi * 23 * t)) + 1.2 * band(noise(d), 60, 600)
    return band(v, 40, 1500) * env(len(t), .3, .6)
def creak():  # derit pintu: gesekan stik-slip bernada naik-turun
    d = 1.6; t = t_(d); f = 9 + 30 * np.sin(np.pi * t / d) ** 2; ph = np.cumsum(f) / SR
    pulses = (np.sin(2 * np.pi * ph) > .96).astype(float)
    res = band(pulses * 1.0, 300, 2500) + .4 * band(pulses, 2500, 5000)
    return res * np.sin(np.pi * t / d) ** .5
def slam():
    d = 1.8; t = t_(d); x = band(noise(d), 40, 700) * np.exp(-t * 9) + .8 * np.sin(2 * np.pi * 62 * t) * np.exp(-t * 7)
    x += .4 * band(noise(d), 1500, 6000) * np.exp(-t * 40); return x * (1 - np.exp(-t * 2000))
def musicbox():  # kotak musik sumbang (melodi minor turun, sedikit fals)
    notes = [76, 74, 71, 72, 69, 71, 68, 69, 64]; d = .32 * len(notes) + 1.2; x = np.zeros(int(SR * d))
    for k, m in enumerate(notes):
        f = 440 * 2 ** ((m - 69) / 12) * (1 + .006 * np.sin(k)); a = int(SR * k * .32); L = int(SR * 1.2); u = np.arange(L) / SR
        x[a:a + L] += (np.sin(2 * np.pi * f * u) + .3 * np.sin(2 * np.pi * f * 4.2 * u) * np.exp(-u * 8)) * np.exp(-u * 3.2)
    return x
def knock():
    d = 1.6; x = np.zeros(int(SR * d))
    for s in (0, .28, .56):
        a = int(SR * s); L = int(SR * .2); u = np.arange(L) / SR
        x[a:a + L] += (band(noise(.2), 100, 1400) + .8 * np.sin(2 * np.pi * 180 * u)) * np.exp(-u * 35)
    return x
def heartbeat():
    d = .9; x = np.zeros(int(SR * d))
    for s, g in ((0, 1), (.2, .7)):
        a = int(SR * s); L = int(SR * .25); u = np.arange(L) / SR; x[a:a + L] += g * np.sin(2 * np.pi * (55 - 20 * u) * u) * np.exp(-u * 18) * (1 - np.exp(-u * 300))
    return x
def whisper():
    d = 2.6; t = t_(d); sy = strokes(d, [0, .35, .7, 1.1, 1.45, 1.9], .38, 1.5)
    x = band(noise(d), 1800, 7500) * sy * (1 + .5 * np.sin(2 * np.pi * 4 * t)) + .4 * band(noise(d), 500, 1500) * sy
    y = x.copy(); D = int(SR * .23); y[D:] += .4 * x[:-D]; return y * env(len(t), .3, .6)
HORROR = {'sting': sting, 'thunder': thunder, 'rain': rain, 'drip': drip, 'steps': steps, 'laugh': laugh, 'bell': bell, 'owl': owl, 'crow': crow, 'howl': howl, 'cat': cat,
          'breath': breath, 'growl': growl, 'creak': creak, 'slam': slam, 'musicbox': musicbox, 'knock': knock, 'heartbeat': heartbeat, 'whisper': whisper}
NEW.update(HORROR)
PEAK.update({'rain': .5, 'drip': .55, 'steps': .65, 'breath': .5, 'whisper': .55, 'bell': .55, 'musicbox': .55, 'heartbeat': .9, 'creak': .7})


# ---------------- SFX kesehatan (Cerita Kesehatan)
def lighter():  # korek gas: klik roda + desis api
    d = .9; t = t_(d); x = np.zeros(len(t))
    for st, g in ((.02, 1), (.1, .6)):
        a = int(SR * st); n = int(SR * .03); x[a:a + n] += band(noise(.03), 2000, 9000) * np.exp(-np.arange(n) / SR / .006) * g
    f = band(noise(d), 600, 3500) * env(len(t), .05, .3); f[:int(SR * .14)] = 0
    return x + f * .35


def cough():  # batuk dua kali: hembusan berbentuk formant
    d = 1.0; x = np.zeros(int(SR * d))
    for st, g in ((.0, 1), (.42, .8)):
        n = int(SR * .3); tt = np.arange(n) / SR; e = np.exp(-tt / .07) * (1 - np.exp(-tt / .008))
        y = band(noise(.3), 250, 2200) * e + np.sin(2 * np.pi * (180 - tt * 200) * tt) * e * .6
        a = int(SR * st); x[a:a + n] += y * g
    return x


def gulp():  # tegukan: bloop turun + klik
    d = .5; t = t_(d); f = 520 * np.exp(-t * 6) + 140
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .08) * (1 - np.exp(-t / .004))
    return x + band(noise(d), 200, 900) * np.exp(-t / .04) * .3


def chime():  # denting lembut 3 nada naik
    d = 1.6; t = t_(d); x = np.zeros(len(t))
    for i, f in enumerate((1046.5, 1318.5, 1568.0)):
        a = int(SR * i * .09); tt = t[:len(t) - a]
        x[a:] += (np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * f * 2.01 * tt)) * np.exp(-tt / .5)
    return x


def scan():  # pindai: sapuan sinus naik berdenyut
    d = .9; t = t_(d); f = 400 + 1600 * t / d
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.sin(2 * np.pi * 22 * t))
    return x * env(len(t), .05, .3) + band(noise(d), 3000, 9000) * .05


def bubble():  # gelembung-gelembung
    d = 1.0; x = np.zeros(int(SR * d))
    for i in range(7):
        st = rng.uniform(0, .8); n = int(SR * .09); tt = np.arange(n) / SR; f0 = rng.uniform(500, 1100)
        y = np.sin(2 * np.pi * np.cumsum(f0 * (1 + tt * 12)) / SR) * np.exp(-tt / .025)
        a = int(SR * st); x[a:a + n] += y * rng.uniform(.4, 1)
    return x


def alarm():  # alarm medis: dua nada bergantian
    d = 1.2; t = t_(d); f = np.where((t * 4).astype(int) % 2 == 0, 880, 660)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + np.sin(2 * np.pi * np.cumsum(f) / SR) * .7
    return band(x, 300, 4000) * env(len(t), .02, .2)


def buzz():  # bunyi salah
    d = .45; t = t_(d); x = np.sign(np.sin(2 * np.pi * 140 * t)) * .5 + np.sin(2 * np.pi * 147 * t) * .5
    return band(x, 100, 2500) * env(len(t), .01, .12)


def ding():  # bunyi benar
    d = .9; t = t_(d); x = np.zeros(len(t))
    for st, f in ((0, 1318.5), (.08, 1975.5)):
        a = int(SR * st); tt = t[:len(t) - a]; x[a:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt / .25)
    return x


NEW.update({'lighter': lighter, 'cough': cough, 'gulp': gulp, 'chime': chime, 'scan': scan, 'bubble': bubble, 'alarm': alarm, 'buzz': buzz, 'ding': ding})
PEAK.update({'scan': .45, 'alarm': .5, 'buzz': .55, 'chime': .6, 'ding': .6, 'bubble': .7})


def siren():  # sirene ambulans: nada naik-turun
    d = 2.4; t = t_(d); f = 760 + 340 * np.sin(2 * np.pi * .9 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) * .7 + np.sign(np.sin(ph)) * .15
    return band(x, 300, 3500) * env(len(t), .15, .4)


def sigh():  # hela napas panjang
    d = 1.4; t = t_(d); n = np.random.randn(len(t)); a = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return band(n, 250, 1800) * a * .8


def click():  # klik alat medis
    d = .12; t = t_(d); return np.sin(2 * np.pi * 2400 * t) * np.exp(-t / .012) + band(np.random.randn(len(t)), 2000, 6000) * np.exp(-t / .008) * .4


NEW.update({'siren': siren, 'sigh': sigh, 'click': click})
PEAK.update({'siren': .45, 'sigh': .5, 'click': .5})


def rocket():  # roket meluncur: dentum nyala + gemuruh bergetar + desis panas, makin keras
    d = 6.0; t = t_(d); grow = np.clip(t / 1.2, 0, 1)
    x = band(noise(d), 25, 220) * (1 + .5 * np.sin(2 * np.pi * 9 * t)) * 1.4 + band(noise(d), 200, 1600) * .55 + band(noise(d), 1600, 7000) * .18
    ig = np.zeros(len(t)); n = int(SR * .5); ig[:n] = np.sin(2 * np.pi * 50 * t[:n]) * np.exp(-t[:n] / .15)
    return (x * grow + ig) * env(len(t), .05, 1.2)


def radio():  # suara radio misi: desis statis + bip "roger" dua nada + derak
    d = 1.8; t = t_(d); x = band(noise(d), 1200, 4500) * .22 * env(len(t), .02, .3)
    for st, f in ((.05, 1500), (1.45, 1100)):
        a = int(SR * st); n = int(SR * .16); tt = np.arange(n) / SR; x[a:a + n] += np.sin(2 * np.pi * f * tt) * .6 * np.minimum(1, tt / .005)
    for _ in range(6):
        a = np.random.randint(0, len(t) - 400); x[a:a + 300] += band(np.random.randn(300), 2000, 6000) * .5
    return x


NEW.update({'rocket': rocket, 'radio': radio})
PEAK.update({'rocket': .85, 'radio': .55})

if __name__ == '__main__':
    COMP = {'thunder': 2.5, 'slam': 3, 'heartbeat': 2, 'growl': 2, 'sizzle': 4, 'crunch': 3, 'glass': 2.5, 'boom': 2.5, 'wardrum': 2}  # tekan puncak supaya tidak terlalu pelan
    import sys
    only = set(sys.argv[1:])
    for n, fn in NEW.items():
        if only and n not in only: continue
        x = fn()
        if n in COMP: x = np.tanh(norm(x, 1) * COMP[n])
        save(n, x, PEAK.get(n, .75)); print('ok', n)
