"""Musik latar buatan sendiri (bebas hak cipta), loop mulus per suasana.
Pakai:  python3 sfx/music.py  → menulis sfx/music/<suasana>.mp3 (dimuat widget saat ekspor lewat assetUrl)
Suasana: happy (ceria), calm (tenang), sad (sedih), tense (tegang), horror (seram), epic (sejarah/megah)
"""
import numpy as np, subprocess, os, wave, base64

SR = 32000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'music')
rng = np.random.default_rng(11)


def hz(n): return 440 * 2 ** ((n - 69) / 12)  # nomor MIDI → Hz


def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))


class Track:
    def __init__(self, sec): self.n = int(SR * sec); self.buf = np.zeros(self.n)

    def add(self, at, x, g=1.0):
        """tambahkan bunyi; ekor yang melewati akhir dibungkus ke awal (loop mulus)"""
        a = int(SR * at) % self.n; L = len(x); i = 0
        while i < L:
            pos = (a + i) % self.n; take = min(L - i, self.n - pos)
            self.buf[pos:pos + take] += g * x[i:i + take]; i += take


def env_ad(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def pluck(f, dur=1.2):
    """Karplus-Strong (gitar/ukulele)"""
    N = max(2, int(SR / f)); buf = rng.uniform(-1, 1, N); out = np.zeros(int(SR * dur))
    for i in range(len(out)):
        out[i] = buf[i % N]; buf[i % N] = .5 * (buf[i % N] + buf[(i + 1) % N]) * .996
    return out


def piano(f, dur=2.0, bright=1.0):
    t = np.arange(int(SR * dur)) / SR
    x = sum(np.sin(2 * np.pi * f * k * t) * (bright / k ** 1.6) * np.exp(-t * (1.2 + k * .8)) for k in range(1, 7))
    return x * env_ad(len(t), .005, 10)


def pad(freqs, dur, bright=1500):
    t = np.arange(int(SR * dur)) / SR; x = np.zeros(len(t))
    for f in freqs:
        for d in (-.004, .004):
            ph = 2 * np.pi * f * (1 + d) * t; x += (2 * ((ph / (2 * np.pi)) % 1) - 1) * .5
    x = lowpass(x, bright); a = min(len(t) // 3, int(SR * .6))
    e = np.ones(len(t)); e[:a] = np.linspace(0, 1, a); e[-a:] = np.linspace(1, 0, a); return x * e / len(freqs)


def bass(f, dur):
    t = np.arange(int(SR * dur)) / SR; return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * env_ad(len(t), .01, dur * .8)


def kick():
    t = np.arange(int(SR * .35)) / SR; f = 50 + 90 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def snare():
    t = np.arange(int(SR * .2)) / SR; return (rng.standard_normal(len(t)) * .7 + np.sin(2 * np.pi * 190 * t) * .5) * np.exp(-t * 22)


def hat():
    t = np.arange(int(SR * .05)) / SR; x = rng.standard_normal(len(t)); return (x - np.convolve(x, np.ones(4) / 4, 'same')) * np.exp(-t * 80)


def tom():
    t = np.arange(int(SR * .8)) / SR; f = 60 + 40 * np.exp(-t * 8); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)


CH = {  # akor (nomor MIDI)
    'C': [60, 64, 67], 'G': [55, 59, 62], 'Am': [57, 60, 64], 'F': [53, 57, 60], 'Dm': [62, 65, 69], 'Em': [64, 67, 71],
    'Cm': [60, 63, 67], 'Ab': [56, 60, 63], 'Eb': [63, 67, 70], 'Bb': [58, 62, 65], 'Fm': [53, 56, 60], 'Gm': [55, 58, 62],
}


def happy():
    bpm = 112; b = 60 / bpm; prog = ['C', 'G', 'Am', 'F']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; notes = CH[c]
        T.add(t0, bass(hz(notes[0] - 24), 4 * b), .5)
        for k in range(8):  # ukulele petik
            n = notes[[0, 1, 2, 1, 0, 2, 1, 2][k]]; T.add(t0 + k * b / 2, pluck(hz(n + 12), .9), .45)
        for k in range(4): T.add(t0 + k * b, kick() if k % 2 == 0 else snare() * .5, .5)
        for k in range(8): T.add(t0 + k * b / 2, hat(), .15)
        if i % 2 == 0: T.add(t0 + 2 * b, piano(hz(notes[2] + 12), 1.2), .18)  # glokenspiel kecil
    return T.buf


def calm():
    bpm = 76; b = 60 / bpm; prog = ['F', 'C', 'Dm', 'G']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; notes = CH[c]; T.add(t0, pad([hz(n) for n in notes], 4 * b + .6, 1200), .35)
        for k, j in enumerate([0, 1, 2, 1, 2, 1, 0, 1]): T.add(t0 + k * b / 2, piano(hz(notes[j] + 12), 1.6, .8), .28)
        T.add(t0, bass(hz(notes[0] - 24), 4 * b), .35)
    return T.buf


def sad():
    bpm = 66; b = 60 / bpm; prog = ['Am', 'F', 'C', 'G']; T = Track(len(prog) * 4 * b)
    mel = [76, 74, 72, 71, 72, 69, 67, 69]
    for i, c in enumerate(prog):
        t0 = i * 4 * b; notes = CH[c]; T.add(t0, pad([hz(n - 12) for n in notes], 4 * b + .8, 900), .4)
        for k in range(4): T.add(t0 + k * b, piano(hz(notes[k % 3]), 2.2, .7), .22)
        T.add(t0 + b * (i % 2), piano(hz(mel[i * 2]), 2.5, .9), .3); T.add(t0 + 2.5 * b, piano(hz(mel[i * 2 + 1]), 2.5, .9), .26)
    return T.buf


def tense():
    bpm = 100; b = 60 / bpm; prog = ['Dm', 'Dm', 'Bb', 'Gm']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; notes = CH[c]
        for k in range(16):  # ostinato rendah
            T.add(t0 + k * b / 4, bass(hz(notes[0] - 24 + (12 if k % 4 == 3 else 0)), b / 4) * np.hanning(int(SR * b / 4)), .45)
        T.add(t0, pad([hz(n) for n in notes] + [hz(notes[0] + 1)], 4 * b + .4, 2200), .22)
        for k in range(4): T.add(t0 + k * b, kick(), .45)
        for k in range(8): T.add(t0 + k * b / 2 + b / 4, hat(), .12)
    return T.buf


def horror():
    dur = 14.0; T = Track(dur); t = np.arange(int(SR * dur)) / SR
    drone = (np.sin(2 * np.pi * 55 * t) + .6 * np.sin(2 * np.pi * 58.3 * t) + .3 * np.sin(2 * np.pi * 82.4 * t)) * (.7 + .3 * np.sin(2 * np.pi * t / dur * 2))
    wind = lowpass(rng.standard_normal(len(t)), 500) * (.5 + .5 * np.sin(2 * np.pi * t / dur * 3 + 1)) * 3
    T.add(0, drone, .35); T.add(0, wind, .25)
    for at, n in [(1, 84), (4.6, 85), (8.2, 79), (11.5, 90)]: T.add(at, piano(hz(n), 3.5, .6), .2); T.add(at + .02, piano(hz(n + 6), 3.5, .5), .12)  # denting sumbang
    for at in [3, 10]: T.add(at, tom(), .35)
    return T.buf


def epic():
    bpm = 84; b = 60 / bpm; prog = ['Cm', 'Ab', 'Eb', 'Bb']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; notes = CH[c]; T.add(t0, pad([hz(n - 12) for n in notes] + [hz(notes[0])], 4 * b + .5, 2600), .4)
        T.add(t0, bass(hz(notes[0] - 24), 4 * b), .5)
        for k, a in enumerate([0, 1.5, 2, 3, 3.5]): T.add(t0 + a * b, tom(), .5 if k in (0, 2) else .3)
        T.add(t0 + 2 * b, piano(hz(notes[2] + 12), 2, 1.2), .2)
    return T.buf


# ===================== gamelan (wayang): laras slendro / pelog, sintesis sendiri =====================
SLENDRO = {1: 0, 2: 240, 3: 480, 5: 720, 6: 960}          # sen dari nada 1
PELOG = {1: 0, 2: 120, 3: 270, 4: 540, 5: 670, 6: 790, 7: 950}


def laras(n, base=262.0, scale=None, octv=0):
    sc = scale or SLENDRO; return base * 2 ** ((sc[n] + 1200 * octv) / 1200)


def bar(f, dur=1.4, decay=1.6, parts=((1, 1), (2.76, .35), (5.4, .12)), ombak=3.5):
    """bilah logam (saron/demung/gender): parsial tak harmonis + ombak (dua bilah sedikit beda nada)"""
    t = np.arange(int(SR * dur)) / SR; x = np.zeros(len(t))
    for k, g in parts:
        for d in (0, ombak / max(f, 1)):
            x += g * np.sin(2 * np.pi * f * k * (1 + d) * t) * np.exp(-t * decay * k ** .7)
    return x * np.minimum(1, t / .002) * .5


def pencon(f, dur=1.2, decay=2.2):
    """bonang/kenong: gong kecil berpencu"""
    return bar(f, dur, decay, ((1, 1), (1.52, .2), (2.0, .35), (3.0, .1)), 2.5)


def gong(f=46.0, dur=6.0):
    t = np.arange(int(SR * dur)) / SR
    x = np.sin(2 * np.pi * f * t) * (1 + .5 * np.sin(2 * np.pi * 1.6 * t)) + .4 * np.sin(2 * np.pi * f * 2.02 * t) * np.exp(-t * .8) + .2 * np.sin(2 * np.pi * f * 2.9 * t) * np.exp(-t * 1.6)
    return x * np.exp(-t * .55) * np.minimum(1, t / .02)


def kendang(kind):
    """dhung (rendah), dhah (sedang), tak (tepuk), tung (tinggi)"""
    if kind == 'tak':
        t = np.arange(int(SR * .12)) / SR; x = rng.standard_normal(len(t)); return (x - np.convolve(x, np.ones(6) / 6, 'same')) * np.exp(-t * 45) * .8
    f0 = {'dhung': 95, 'dhah': 140, 'tung': 230}[kind]; t = np.arange(int(SR * .5)) / SR
    f = f0 * (1 + .6 * np.exp(-t * 25)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (7 if kind == 'dhung' else 11))


def suling(f, dur):
    t = np.arange(int(SR * dur)) / SR; vib = 1 + .006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .4)
    x = np.sin(2 * np.pi * np.cumsum(f * vib) / SR) + .15 * np.sin(2 * np.pi * np.cumsum(2 * f * vib) / SR) + .05 * lowpass(rng.standard_normal(len(t)), 3000)
    e = np.minimum(1, t / .12) * np.minimum(1, (dur - t) / .2); return x * np.clip(e, 0, 1) * .5


def gamelan_piece(balungan, beat, scale=None, base=262.0, bonang=True, kendang_pat=None, slow=False, sul=None):
    n = len(balungan); T = Track(n * beat)
    for i, note in enumerate(balungan):
        t0 = i * beat
        if note: T.add(t0, bar(laras(note, base, scale), 1.6 if slow else 1.2, 1.2 if slow else 1.8), .55)                 # saron
        if note and i % 2 == 1: T.add(t0, bar(laras(note, base, scale, -1), 2.4, 1.0), .4)                                 # demung
        if bonang and note:  # bonang: imbal dua kali lebih cepat, bergantian nada & nada tetangga
            nxt = balungan[(i + 1) % n] or note; T.add(t0, pencon(laras(note, base, scale, 1), .7), .22); T.add(t0 + beat / 2, pencon(laras(nxt, base, scale, 1), .7), .18)
        if i % 4 == 3: T.add(t0, pencon(laras(note or 5, base, scale, 0) * .5, 2.4, 1.1), .45)                              # kenong
        if i % 8 == 5: T.add(t0, pencon(laras(note or 5, base, scale, -1) * .5, 2.6, .9), .35)                             # kempul
        if kendang_pat:
            k = kendang_pat[i % len(kendang_pat)]
            for j, ch in enumerate(k):
                if ch != '.': T.add(t0 + j * beat / len(k), kendang({'D': 'dhung', 'd': 'dhah', 't': 'tak', 'T': 'tung'}[ch]), .5)
    T.add(n * beat - .02, gong(), .9)                                                                                  # gong di akhir gongan
    if sul:
        for at, note, d in sul: T.add(at * beat, suling(laras(note, base * 2, scale), d * beat), .22)
    return T.buf


def gamelan():  # lancaran slendro: keraton, cerita, legenda
    bal = [3, 5, 3, 2, 3, 5, 6, 5, 6, 5, 3, 2, 1, 2, 3, 5] * 2
    pat = ['D..d', '.t.d', 'D.t.', 'd.D.']
    return gamelan_piece(bal, .48, kendang_pat=pat)


def gamelan_war():  # sampak: perang, tegang
    bal = [2, 2, 2, 2, 3, 3, 3, 3, 5, 5, 5, 5, 6, 6, 6, 6, 5, 5, 5, 5, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1]
    pat = ['DtdT', 'tDtd', 'DdtT', 'tTDd']
    return gamelan_piece(bal, .27, kendang_pat=pat)


def gamelan_sad():  # pelog lirih: sedih, seram, malam
    bal = [0, 5, 0, 6, 0, 5, 0, 4, 0, 2, 0, 1, 0, 2, 0, 3] * 2
    sul = [(0, 5, 3), (3.5, 6, 2), (6, 5, 2), (9, 4, 3), (13, 2, 2.5), (16, 1, 4), (21, 2, 2), (24, 3, 4), (29, 2, 3)]
    return gamelan_piece(bal, .9, scale=PELOG, base=220.0, bonang=False, kendang_pat=['D...', '....', '..d.', '....'], slow=True, sul=sul)


MOODS = {'happy': happy, 'calm': calm, 'sad': sad, 'tense': tense, 'horror': horror, 'epic': epic, 'gamelan': gamelan, 'gamelan-war': gamelan_war, 'gamelan-sad': gamelan_sad}


# ---------------- musik khusus Cerita Horor
def _breath_noise(t, lo, hi, rate, depth=.6, seed=0):
    x = lowpass(rng.standard_normal(len(t)), hi) - lowpass(rng.standard_normal(len(t)), lo) * 0
    return x * (1 - depth + depth * (.5 + .5 * np.sin(2 * np.pi * rate * t + seed)))


def horror_drone():  # dengung gelap + desis angin + denting piano sumbang + gesekan logam
    dur = 24.0; T = Track(dur); t = np.arange(int(SR * dur)) / SR; L = 2 * np.pi / dur
    drone = sum(g * np.sin(2 * np.pi * f * t + 2 * np.sin(L * k * t)) for f, g, k in ((41.2, 1, 1), (43.65, .7, 2), (61.7, .45, 3), (82.4, .25, 1), (87.3, .2, 2)))
    T.add(0, drone * (.75 + .25 * np.sin(L * 2 * t)), .42)
    T.add(0, lowpass(rng.standard_normal(len(t)), 380) * (.5 + .5 * np.sin(L * 3 * t + 1)) * 2.6, .24)
    for at, n in [(1.5, 88), (6.8, 89), (11, 83), (15.2, 94), (19.4, 87)]:
        T.add(at, piano(hz(n), 4, .5), .16); T.add(at + .03, piano(hz(n + 1), 4, .45), .11); T.add(at + 1.1, piano(hz(n - 12), 4, .4), .07)
    for at in (4, 13.5, 21):  # gesekan logam (bowed metal)
        d = 5.0; u = np.arange(int(SR * d)) / SR
        m = sum(np.sin(2 * np.pi * f * u * (1 + .002 * np.sin(2 * np.pi * .7 * u))) * g for f, g in ((622, 1), (1531, .5), (2789, .25)))
        T.add(at, m * np.sin(np.pi * u / d) ** 2, .07)
    for at in (8.5, 20): T.add(at, tom(), .3)
    return T.buf


def horror_jawa():  # mistis Jawa: pelog sumbang lambat, gender berombak lebar, gong jauh, suling lirih
    beat = 1.25; bal = [0, 6, 0, 5, 0, 0, 4, 0, 0, 2, 0, 1, 0, 0, 2, 0] * 1
    dur = len(bal) * beat; T = Track(dur); t = np.arange(int(SR * dur)) / SR
    T.add(0, (np.sin(2 * np.pi * 49 * t) + .5 * np.sin(2 * np.pi * 51.9 * t)) * (.7 + .3 * np.sin(2 * np.pi * t / dur * 2)), .3)
    T.add(0, lowpass(rng.standard_normal(len(t)), 420) * (.5 + .5 * np.sin(2 * np.pi * t / dur * 3)) * 2.4, .2)
    for i, nt in enumerate(bal):
        if nt:
            f = laras(nt, 196.0, PELOG); T.add(i * beat, bar(f, 3.6, .7, ombak=9), .42); T.add(i * beat + beat * .5, bar(f * 2, 2.4, 1.1, ombak=11), .14)
    T.add(0, gong(41.0, 8.0), .7); T.add(dur / 2, pencon(laras(5, 196.0, PELOG) * .5, 3, .8), .35)
    for at, nt, d in [(1.5, 6, 4), (7.5, 4, 3.5), (12.5, 2, 5)]: T.add(at * beat, suling(laras(nt, 392.0, PELOG) * 1.012, d * beat), .16)
    return T.buf


def horror_tension():  # tegang: denyut rendah, detak jantung, senar tremolo naik
    dur = 16.0; T = Track(dur); t = np.arange(int(SR * dur)) / SR
    T.add(0, np.sin(2 * np.pi * 36.7 * t) * (.6 + .4 * np.sin(2 * np.pi * 1.1 * t) ** 2), .4)
    for k in range(int(dur / .8)):
        T.add(k * .8, kick() * .8, .32); T.add(k * .8 + .2, kick() * .5, .2)
    trem = (.5 + .5 * np.sin(2 * np.pi * 13 * t))
    for f, g in ((220, 1), (233.1, .8), (329.6, .5)):
        ph = 2 * np.pi * np.cumsum(f * (1 + .06 * (t % 8) / 8) * np.ones(len(t))) / SR; v = 2 * ((ph / (2 * np.pi)) % 1) - 1
        T.add(0, lowpass(v, 1800) * trem * (np.clip((t % 8) / 8, 0, 1) ** 1.5), .09 * g)
    for at in (3.9, 11.9): T.add(at, tom(), .35)
    return T.buf


MOODS.update({'horror-drone': horror_drone, 'horror-jawa': horror_jawa, 'horror-tension': horror_tension})


# ---------------- variasi per suasana (dipilih acak-tetap per video oleh trackFor di music.ts)
def marimba(f, dur=.9):
    t = np.arange(int(SR * dur)) / SR
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18)) * env_ad(len(t), .002, .32)


def clap():
    t = np.arange(int(SR * .18)) / SR; x = lowpass(rng.standard_normal(len(t)), 2600)
    e = np.exp(-t * 30) + .6 * np.exp(-np.maximum(0, t - .012) * 40) * (t > .012) + .5 * np.exp(-np.maximum(0, t - .024) * 30) * (t > .024)
    return x * e * .7


def strings(freqs, dur, bright=1100, vib=5.2):
    t = np.arange(int(SR * dur)) / SR; x = np.zeros(len(t))
    for f in freqs:
        for d in (-.003, 0, .003):
            ph = 2 * np.pi * np.cumsum(f * (1 + d) * (1 + .004 * np.sin(2 * np.pi * vib * t))) / SR; x += (2 * ((ph / (2 * np.pi)) % 1) - 1) * .33
    x = lowpass(x, bright); a = min(len(t) // 2, int(SR * 1.0))
    e = np.ones(len(t)); e[:a] = np.linspace(0, 1, a) ** 1.5; e[-a:] = np.linspace(1, 0, a); return x * e / len(freqs)


def epiano(f, dur=1.8):
    t = np.arange(int(SR * dur)) / SR; m = np.sin(2 * np.pi * f * t) * 1.2 * np.exp(-t * 3)
    return np.sin(2 * np.pi * f * t + m) * env_ad(len(t), .004, .9) * (1 + .15 * np.sin(2 * np.pi * 4.5 * t))


def musicbox(f, dur=1.6):
    t = np.arange(int(SR * dur)) / SR
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6) + .2 * np.sin(2 * np.pi * f * 5.2 * t) * np.exp(-t * 12)) * env_ad(len(t), .001, .55)


def brass(f, dur):
    t = np.arange(int(SR * dur)) / SR; ph = 2 * np.pi * f * t; x = sum(np.sin(ph * k) / k * (1 if k < 4 else .5) for k in range(1, 9))
    br = lowpass(x, 1800); return br * env_ad(len(t), .06, dur * .9)


def vinyl(dur):
    n = int(SR * dur); x = lowpass(rng.standard_normal(n), 3000) * .03
    for i in rng.integers(0, n, int(dur * 6)): x[i:i + 30] += rng.uniform(-.5, .5) * np.exp(-np.arange(min(30, n - i)) / 6)
    return x


def happy_2():  # marimba riang + tepuk tangan (tutorial, tips)
    bpm = 118; b = 60 / bpm; prog = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C']; T = Track(len(prog) * 4 * b)
    CH.setdefault('Bb', [58, 62, 65])
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]
        T.add(t0, bass(hz(nt[0] - 24), 2 * b), .45); T.add(t0 + 2.5 * b, bass(hz(nt[0] - 24), 1.5 * b), .35)
        for k, j in enumerate([0, 2, 1, 2, 0, 2, 1, 2]): T.add(t0 + k * b / 2, marimba(hz(nt[j] + 12)), .4 if k % 2 == 0 else .28)
        if i % 2 == 1: T.add(t0 + 3 * b, marimba(hz(nt[2] + 24), .6), .25); T.add(t0 + 3.5 * b, marimba(hz(nt[1] + 24), .6), .22)
        for k in range(4): T.add(t0 + k * b, kick() if k % 2 == 0 else clap(), .45)
        for k in range(8): T.add(t0 + k * b / 2 + b / 4, hat(), .1)
    return T.buf


def happy_3():  # gitar petik santai + piano ringan (vlog, keluarga)
    bpm = 98; b = 60 / bpm; prog = ['G', 'D', 'Em', 'C']; T = Track(len(prog) * 2 * 4 * b)
    CH.setdefault('D', [62, 66, 69]); CH.setdefault('Em', [64, 67, 71])
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            T.add(t0, bass(hz(nt[0] - 24), 3 * b), .4)
            for k, j in enumerate([0, 1, 2, 1, 2, 1, 0, 2]): T.add(t0 + k * b / 2, pluck(hz(nt[j]), .8), .38)
            mel = [nt[2] + 12, nt[1] + 12, nt[0] + 12, nt[1] + 12]
            if r == 1: T.add(t0 + b, piano(hz(mel[i % 4]), 1.4, .9), .18); T.add(t0 + 2.5 * b, piano(hz(mel[(i + 1) % 4]), 1.4, .9), .15)
            for k in range(4): T.add(t0 + k * b, kick() * .8 if k in (0, 2) else snare() * .35, .35)
    return T.buf


def calm_2():  # lo-fi piano elektrik + derak piringan hitam (belajar, renungan)
    bpm = 72; b = 60 / bpm; prog = ['Am', 'F', 'C', 'G']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(3): T.add(t0 + k * .03, epiano(hz(nt[k]), 4 * b), .22)
            T.add(t0 + 2.5 * b, epiano(hz(nt[2] + 12), 1.4), .14)
            T.add(t0, bass(hz(nt[0] - 24), 3.5 * b), .35)
            for k in range(4): T.add(t0 + k * b + (.03 if k % 2 else 0), kick() * .7 if k in (0, 2) else snare() * .25, .3)
            for k in range(8): T.add(t0 + k * b / 2 + (.04 if k % 2 else 0), hat(), .07)
    T.add(0, vinyl(T.n / SR), 1.0)
    return T.buf


def calm_3():  # dawai lembut + harpa (alam, kesehatan)
    bpm = 64; b = 60 / bpm; prog = ['C', 'Am', 'F', 'G']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]; T.add(t0, strings([hz(n) for n in nt], 4 * b + 1.0, 1000), .4)
        for k, j in enumerate([0, 1, 2, 1, 2, 1]): T.add(t0 + k * b * 2 / 3, pluck(hz(nt[j] + 12), 1.6), .2)
    return T.buf


def sad_2():  # dawai sedih panjang + cello (duka, kehilangan)
    bpm = 60; b = 60 / bpm; prog = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'Bb', 'A']; T = Track(len(prog) * 4 * b)
    CH.setdefault('A', [57, 61, 64])
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]; T.add(t0, strings([hz(n) for n in nt], 4 * b + 1.2, 900, 4.6), .45)
        T.add(t0, strings([hz(nt[0] - 24)], 4 * b + 1.0, 600, 4.0), .3)
        if i % 2 == 0: T.add(t0 + b, piano(hz(nt[2] + 12), 3, .6), .16)
    return T.buf


def sad_3():  # kotak musik sendu (kenangan, anak, perpisahan)
    bpm = 70; b = 60 / bpm; prog = ['Am', 'Em', 'F', 'E']; T = Track(len(prog) * 2 * 4 * b)
    CH.setdefault('Em', [64, 67, 71]); CH.setdefault('E', [64, 68, 71])
    mel = [[81, 79, 76, 79], [79, 76, 74, 76], [77, 76, 72, 74], [76, 74, 71, 68]]
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, pad([hz(n - 12) for n in nt], 4 * b + .6, 700), .22)
            for k, n in enumerate(mel[i]): T.add(t0 + k * b, musicbox(hz(n - (12 if r else 0))), .32)
    return T.buf


def tense_2():  # detak jam + denyut synth (misteri, investigasi, tenggat)
    bpm = 108; b = 60 / bpm; prog = ['Am', 'Am', 'F', 'E']; T = Track(len(prog) * 2 * 4 * b)
    CH.setdefault('E', [64, 68, 71])
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, marimba(hz(nt[0] + 12 + (7 if k % 4 == 2 else 0)), .25), .22)
            for k in range(4): T.add(t0 + k * b, hat() * 2, .12)
            T.add(t0, pad([hz(n - 12) for n in nt], 4 * b + .4, 1400), .25)
            if r == 1: T.add(t0, kick(), .5); T.add(t0 + 2.5 * b, kick(), .35)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .35)
    return T.buf


def tense_3():  # pizzicato mengendap (rahasia, rencana, penipuan)
    bpm = 120; b = 60 / bpm; prog = ['Dm', 'Dm', 'Gm', 'A']; T = Track(len(prog) * 2 * 4 * b)
    CH.setdefault('A', [57, 61, 64])
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k, j in enumerate([0, 1, 2, 1, 0, 2, 1, 2]): T.add(t0 + k * b / 2, pluck(hz(nt[j] - (12 if k % 2 == 0 else 0)), .35), .45 if k % 4 == 0 else .3)
            T.add(t0, bass(hz(nt[0] - 24), b), .4); T.add(t0 + 2 * b, bass(hz(nt[0] - 24), b), .35)
            if r == 1: T.add(t0, strings([hz(n) for n in nt], 4 * b + .5, 1600, 6), .2)
    return T.buf


def epic_2():  # drum sinematik + tiupan brass (sejarah, perang, prestasi)
    bpm = 90; b = 60 / bpm; prog = ['Dm', 'Bb', 'F', 'C']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            T.add(t0, strings([hz(n - 12) for n in nt], 4 * b + .8, 1500, 5), .4)
            for k, a in enumerate([0, .75, 1.5, 2, 3, 3.5]): T.add(t0 + a * b, tom() * 1.2 if k % 3 == 0 else tom() * .7, .5)
            T.add(t0, kick(), .6)
            if r == 1: T.add(t0, brass(hz(nt[0]), 1.6 * b), .3); T.add(t0 + 2 * b, brass(hz(nt[2]), 1.6 * b), .26)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .45)
    return T.buf


def epic_3():  # mayor heroik (inspirasi, keberhasilan, tokoh besar)
    bpm = 96; b = 60 / bpm; prog = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]
        T.add(t0, strings([hz(n) for n in nt] + [hz(nt[0] + 12)], 4 * b + .6, 2200, 5.5), .38)
        for k in range(8): T.add(t0 + k * b / 2, piano(hz(nt[k % 3] + 12), .8, 1.1), .14)
        for k in range(4): T.add(t0 + k * b, kick() if k % 2 == 0 else snare() * .6, .45)
        if i >= 4: T.add(t0, brass(hz(nt[2] + 12), 3 * b), .22)
        T.add(t0, bass(hz(nt[0] - 24), 4 * b), .45)
    return T.buf


MOODS.update({'happy-2': happy_2, 'happy-3': happy_3, 'calm-2': calm_2, 'calm-3': calm_3, 'sad-2': sad_2, 'sad-3': sad_3,
              'tense-2': tense_2, 'tense-3': tense_3, 'epic-2': epic_2, 'epic-3': epic_3})

# ---------------- variasi 4–6 per suasana (Des 2026)
CH.update({'D': [62, 66, 69], 'A': [57, 61, 64], 'E': [64, 68, 71], 'Bm': [59, 62, 66], 'Cmaj7': [60, 64, 67, 71], 'Am7': [57, 60, 64, 67],
           'Fmaj7': [53, 57, 60, 64], 'G7': [55, 59, 62, 65], 'Dm7': [62, 65, 69, 72], 'Em7': [64, 67, 71, 74], 'Gsus': [55, 60, 62], 'Csus': [60, 65, 67]})


def whistle(f, dur):  # siulan: sinus + vibrato + napas
    t = np.arange(int(SR * dur)) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + .006 * np.sin(2 * np.pi * 5.5 * t))) / SR
    return (np.sin(ph) + lowpass(rng.standard_normal(len(t)), 4000) * .04) * env_ad(len(t), .05, dur * .8)


def sawlead(f, dur, cut=2200):  # synth pop
    t = np.arange(int(SR * dur)) / SR; x = sum((2 * ((f * (1 + d) * t) % 1) - 1) for d in (-.004, .004)) / 2
    return lowpass(x, cut) * env_ad(len(t), .01, dur * .7)


def flute(f, dur):
    t = np.arange(int(SR * dur)) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + .005 * np.sin(2 * np.pi * 4.8 * t))) / SR
    x = np.sin(ph) + .25 * np.sin(2 * ph) + lowpass(rng.standard_normal(len(t)), 2500) * .08
    a = min(len(t) // 3, int(SR * .12)); e = np.ones(len(t)); e[:a] = np.linspace(0, 1, a); e[-a:] = np.linspace(1, 0, a); return x * e


def bell(f, dur=2.4):
    t = np.arange(int(SR * dur)) / SR
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 6)) * np.exp(-t * 1.6)


def shaker():
    t = np.arange(int(SR * .09)) / SR; return lowpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * 45) * .5


def power(f, dur):  # gitar listrik terdistorsi (kunci kuint)
    t = np.arange(int(SR * dur)) / SR; x = sum((2 * ((f * m * (1 + d) * t) % 1) - 1) for m in (1, 1.5, 2) for d in (-.003, .003))
    return lowpass(np.tanh(x * 1.6), 2600) * env_ad(len(t), .005, dur * .9) * .3


def timpani(f=55.0):
    t = np.arange(int(SR * 1.2)) / SR; return np.sin(2 * np.pi * f * t * (1 + .1 * np.exp(-t * 20))) * np.exp(-t * 3.5) + lowpass(rng.standard_normal(len(t)), 300) * np.exp(-t * 30) * .4


def choir(freqs, dur):  # paduan suara "aah": dawai + formant
    x = strings(freqs, dur, 900, 4.5); t = np.arange(len(x)) / SR
    return x + np.convolve(x, np.ones(8) / 8, 'same') * .3 * (1 + .2 * np.sin(2 * np.pi * .3 * t))


def happy_4():  # siulan riang + petik ukulele cepat (anak, keluarga, liburan)
    bpm = 126; b = 60 / bpm; prog = ['C', 'Am', 'F', 'G']; T = Track(len(prog) * 2 * 4 * b)
    mel = [[72, 76, 79, 76], [72, 76, 74, 72], [69, 72, 77, 76], [74, 71, 74, 79]]
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, bass(hz(nt[0] - 24), 2 * b), .4); T.add(t0 + 2 * b, bass(hz(nt[0] - 17), 2 * b), .3)
            for k in range(8): T.add(t0 + k * b / 2, pluck(hz(nt[k % 3] + 12), .5), .3 if k % 2 else .4)
            if r == 1:
                for k, n in enumerate(mel[i]): T.add(t0 + k * b, whistle(hz(n), b * .9), .22)
            for k in range(4): T.add(t0 + k * b, kick() if k % 2 == 0 else clap() * .8, .4)
            for k in range(8): T.add(t0 + k * b / 2 + b / 4, shaker(), .25)
    return T.buf


def happy_5():  # synth pop terang + ketukan dansa (teknologi, anak muda, motivasi)
    bpm = 116; b = 60 / bpm; prog = ['Am', 'F', 'C', 'G']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, bass(hz(nt[0] - 24 + (12 if k % 2 else 0)), b / 2), .35)
            for k, j in enumerate([2, 1, 0, 1, 2, 1, 0, 2]):
                if r == 1 or k % 2 == 0: T.add(t0 + k * b / 2, sawlead(hz(nt[j] + 12), b * .45), .16)
            T.add(t0, pad([hz(n) for n in nt], 4 * b + .3, 1800), .15)
            for k in range(4): T.add(t0 + k * b, kick(), .5); T.add(t0 + k * b + b / 2, hat() * 1.5, .16)
            T.add(t0 + b, clap(), .35); T.add(t0 + 3 * b, clap(), .35)
    return T.buf


def happy_6():  # bossa santai piano elektrik (kuliner, kafe, gaya hidup)
    bpm = 104; b = 60 / bpm; prog = ['Cmaj7', 'Am7', 'Dm7', 'G7']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for a in (0, 1.5, 2.5): T.add(t0 + a * b, sum(epiano(hz(n), 1.1) for n in nt[1:]) / 3, .3)
            T.add(t0, bass(hz(nt[0] - 24), 1.5 * b), .4); T.add(t0 + 2 * b, bass(hz(nt[0] - 17), 1.5 * b), .35)
            for k in range(8): T.add(t0 + k * b / 2, shaker(), .3 if k % 2 else .18)
            for a in (0, 1.5, 3): T.add(t0 + a * b, tom() * .35, .3)
            if r == 1: T.add(t0 + .5 * b, flute(hz(nt[3] + 12), 1.2 * b), .14); T.add(t0 + 2 * b, flute(hz(nt[2] + 12), 1.5 * b), .12)
    return T.buf


def calm_4():  # ambien lonceng + pad luas tanpa drum (meditasi, alam, tidur)
    bpm = 56; b = 60 / bpm; prog = ['Csus', 'Am', 'Fmaj7', 'Gsus']; T = Track(len(prog) * 4 * b)
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]; T.add(t0, pad([hz(n) for n in nt], 4 * b + 1.5, 900), .35)
        for k, a in enumerate([0, 1.5, 2.5]): T.add(t0 + a * b, bell(hz(nt[(i + k) % len(nt)] + 12)), .14)
    return T.buf


def calm_5():  # gitar akustik petik pelan (renungan, keluarga, kisah)
    bpm = 80; b = 60 / bpm; prog = ['Em', 'C', 'G', 'D']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, pluck(hz(nt[0] - 12), 2.4), .4)
            for k, j in enumerate([1, 2, 0, 2, 1, 2, 0, 2]): T.add(t0 + (k + .5) * b / 2, pluck(hz(nt[j] + (12 if j == 0 else 0)), 1.2), .26)
            if r == 1 and i % 2 == 0: T.add(t0 + 2 * b, piano(hz(nt[2] + 12), 2, .6), .12)
    return T.buf


def calm_6():  # seruling lembut di atas pad (pedesaan, budaya, pagi)
    bpm = 66; b = 60 / bpm; prog = ['F', 'C', 'Dm', 'Bb']; T = Track(len(prog) * 2 * 4 * b)
    mel = [[72, 74, 77, 76], [72, 69, 67, 69], [74, 72, 69, 72], [70, 69, 67, 65]]
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, pad([hz(n - 12) for n in nt], 4 * b + .8, 1000), .3)
            for k, n in enumerate(mel[i]): T.add(t0 + k * b, flute(hz(n + (0 if r else -12) + 12), b * 1.1), .16)
            T.add(t0, pluck(hz(nt[0] - 12), 2), .25)
    return T.buf


def sad_4():  # piano tunggal pelan (kehilangan, renungan, kisah sedih)
    bpm = 58; b = 60 / bpm; prog = ['Am', 'F', 'C', 'E']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, piano(hz(nt[0] - 12), 4, .5), .3)
            for k, j in enumerate([0, 1, 2, 1]): T.add(t0 + k * b, piano(hz(nt[j] + 12), 2.5, .6), .18)
            if r == 1: T.add(t0 + 2.5 * b, piano(hz(nt[2] + 24), 2, .5), .1)
    return T.buf


def sad_5():  # lo-fi sendu + hujan halus (patah hati, rindu, malam)
    bpm = 70; b = 60 / bpm; prog = ['Dm7', 'Am7', 'Bb', 'A']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(len(nt)): T.add(t0 + k * .04, epiano(hz(nt[k]), 4 * b), .18)
            T.add(t0, bass(hz(nt[0] - 24), 3.5 * b), .3)
            for k in range(4): T.add(t0 + k * b, kick() * .6 if k in (0, 2) else snare() * .2, .25)
    n = T.n; T.add(0, lowpass(rng.standard_normal(n), 1800) * .035, 1.0)
    return T.buf


def sad_6():  # cello menyanyi di atas pad (perjuangan, duka mendalam)
    bpm = 54; b = 60 / bpm; prog = ['Em', 'C', 'Am', 'B']; T = Track(len(prog) * 4 * b)
    CH.setdefault('B', [59, 63, 66]); mel = [64, 60, 57, 59]
    for i, c in enumerate(prog):
        t0 = i * 4 * b; nt = CH[c]; T.add(t0, pad([hz(n) for n in nt], 4 * b + 1, 800), .25)
        T.add(t0, strings([hz(mel[i] - 12)], 4 * b + .8, 700, 4.2), .45)
    return T.buf


def tense_4():  # ostinato rendah + detik 16-an (investigasi, kejahatan, hitung mundur)
    bpm = 128; b = 60 / bpm; prog = ['Em', 'Em', 'C', 'B']; T = Track(len(prog) * 2 * 4 * b)
    CH.setdefault('B', [59, 63, 66])
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, bass(hz(nt[0] - 24 + (0 if k % 2 == 0 else 12)), b / 2), .35)
            for k in range(16): T.add(t0 + k * b / 4, hat(), .12 if k % 4 else .2)
            if r == 1: T.add(t0, pad([hz(n) for n in nt], 4 * b, 1600), .18); T.add(t0, kick(), .45); T.add(t0 + 2 * b, kick(), .35)
    return T.buf


def tense_5():  # dawai staccato naik (kejar-kejaran, bencana, darurat)
    bpm = 140; b = 60 / bpm; prog = ['Dm', 'Bb', 'Gm', 'A']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, strings([hz(nt[k % 3] + (12 if r else 0))], .22, 2000, 0) * 2, .25)
            for a in (0, 1.5, 3): T.add(t0 + a * b, timpani(hz(nt[0] - 36)), .45)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .35)
    return T.buf


def tense_6():  # arpeggio synth gelap (teknologi, peretasan, konspirasi)
    bpm = 112; b = 60 / bpm; prog = ['Am', 'F', 'Dm', 'E']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(16): T.add(t0 + k * b / 4, sawlead(hz(nt[[0, 1, 2, 1][k % 4]] + (12 if k >= 8 else 0)), b / 4.5, 1400), .12)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .4)
            if r == 1:
                for k in range(4): T.add(t0 + k * b, kick() * .8, .4)
    return T.buf


def epic_4():  # paduan suara + drum besar (sejarah agung, kerajaan, spiritual)
    bpm = 78; b = 60 / bpm; prog = ['Am', 'F', 'C', 'G']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]; T.add(t0, choir([hz(n) for n in nt], 4 * b + .8), .4)
            T.add(t0, timpani(hz(nt[0] - 36)), .6); T.add(t0 + 2 * b, timpani(hz(nt[0] - 36)), .45)
            if r == 1: T.add(t0 + 3 * b, tom(), .4); T.add(t0 + 3.5 * b, tom(), .45)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .4)
    return T.buf


def epic_5():  # ostinato orkestra cepat (perang, petualangan, aksi)
    bpm = 132; b = 60 / bpm; prog = ['Dm', 'Dm', 'Bb', 'C']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, strings([hz(nt[[0, 0, 2, 0, 1, 0, 2, 1][k]])], .25, 2200, 0) * 2, .25)
            T.add(t0, strings([hz(n - 12) for n in nt], 4 * b + .3, 1200, 5), .25)
            for a in (0, .75, 1.5, 2, 3): T.add(t0 + a * b, timpani(hz(nt[0] - 36)), .4)
            if r == 1: T.add(t0, brass(hz(nt[0]), 2 * b), .25); T.add(t0 + 2 * b, brass(hz(nt[1]), 2 * b), .22)
    return T.buf


def epic_6():  # rock anthem gitar listrik (olahraga, juara, semangat)
    bpm = 120; b = 60 / bpm; prog = ['C', 'G', 'Am', 'F']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            for k in range(8): T.add(t0 + k * b / 2, power(hz(nt[0] - 12), b / 2 * .9), .35 if k % 2 == 0 else .25)
            T.add(t0, bass(hz(nt[0] - 24), 4 * b), .4)
            for k in range(4): T.add(t0 + k * b, kick() if k % 2 == 0 else snare(), .5)
            for k in range(8): T.add(t0 + k * b / 2, hat(), .14)
            if r == 1 and i == 3: T.add(t0 + 3 * b, tom(), .5); T.add(t0 + 3.5 * b, tom(), .5)
    return T.buf


MOODS.update({'happy-4': happy_4, 'happy-5': happy_5, 'happy-6': happy_6, 'calm-4': calm_4, 'calm-5': calm_5, 'calm-6': calm_6,
              'sad-4': sad_4, 'sad-5': sad_5, 'sad-6': sad_6, 'tense-4': tense_4, 'tense-5': tense_5, 'tense-6': tense_6,
              'epic-4': epic_4, 'epic-5': epic_5, 'epic-6': epic_6})


# ---- luar angkasa (gaya Planet): ambien luas, kagum, misteri
def _bell(f, dur=4.0):
    t = np.arange(int(SR * dur)) / SR
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 1.5) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 3)) * env_ad(len(t), .004, 1.9)


def _shimmer(dur, lo=2500, hi=7000, seed=3):
    r = np.random.default_rng(seed); x = r.normal(0, 1, int(SR * dur)); X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, len(x)); t = np.arange(len(y)) / SR
    return y / (np.max(np.abs(y)) + 1e-9) * (.5 + .5 * np.sin(2 * np.pi * t / dur * 2))


def space():  # ambien luas: pad panjang berlapis, denting lonceng kaca, kilau tinggi
    b = 60 / 60; prog = [[50, 57, 62, 66], [47, 54, 59, 64], [43, 50, 55, 62], [45, 52, 57, 64]]; T = Track(len(prog) * 8 * b)
    for i, ch in enumerate(prog):
        t0 = i * 8 * b; T.add(t0, pad([hz(n) for n in ch], 8 * b + 2, 900), .42); T.add(t0, pad([hz(ch[0] - 12)], 8 * b + 2, 300), .3)
        for k, j in enumerate([3, 2, 1, 2, 3, 1]): T.add(t0 + .6 + k * 1.3, _bell(hz(ch[j] + 24), 4), .09)
    T.add(0, _shimmer(T.n / SR), .03)
    return T.buf


def space_wonder():  # kagum/sinematik: senar mengembang, denyut rendah, paduan suara lembut
    bpm = 70; b = 60 / bpm; prog = ['C', 'G', 'Am', 'F']; T = Track(len(prog) * 2 * 4 * b)
    for r in range(2):
        for i, c in enumerate(prog):
            t0 = (r * 4 + i) * 4 * b; nt = CH[c]
            T.add(t0, strings([hz(n) for n in nt], 4 * b + .8, 1300), .34); T.add(t0, pad([hz(n + 12) for n in nt], 4 * b + .8, 2200), .16)
            for k in range(8): T.add(t0 + k * b / 2, bass(hz(nt[0] - 24), b / 2 * .9), .22 if k % 2 == 0 else .12)
            if r == 1:
                for k, j in enumerate([0, 1, 2, 1]): T.add(t0 + k * b, _bell(hz(nt[j] + 24), 3), .08)
    return T.buf


def space_mystery():  # misteri: dengung gelap, ping sonar, desis kosmik
    T = Track(32.0); t = np.arange(T.n) / SR
    drone = (np.sin(2 * np.pi * 55 * t) + .6 * np.sin(2 * np.pi * 55.4 * t) + .3 * np.sin(2 * np.pi * 82.4 * t)) * (.6 + .4 * np.sin(2 * np.pi * t / 16))
    T.add(0, drone, .3); T.add(0, pad([hz(45), hz(52), hz(56)], 32, 500), .3)
    for k in range(8): T.add(2 + k * 4, _bell(hz(81 + (k % 3) * 3), 3.5) * np.exp(-np.arange(int(SR * 3.5)) / SR * .8), .07)
    T.add(0, _shimmer(32, 1500, 5000, 9), .02)
    return T.buf


MOODS.update({'space': space, 'space-wonder': space_wonder, 'space-mystery': space_mystery})

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    import sys; only = set(sys.argv[1:])
    for name, fn in MOODS.items():
        mp3 = os.path.join(OUT, name + '.mp3')
        if only and name not in only and os.path.exists(mp3):
            continue
        x = fn(); x = x / (np.max(np.abs(x)) + 1e-9) * .85; pcm = (x * 32767).astype(np.int16)
        wav = os.path.join(OUT, name + '.wav'); mp3 = os.path.join(OUT, name + '.mp3')
        with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '40k', mp3], check=True); os.remove(wav)
        print('ok', name, round(len(x) / SR, 1), 's')
