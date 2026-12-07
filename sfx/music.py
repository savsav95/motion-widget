"""Musik latar buatan sendiri (bebas hak cipta), loop mulus per suasana.
Pakai:  python3 sfx/music.py  → menulis sfx/music/<suasana>.mp3 dan src/music-data.ts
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


MOODS = {'happy': happy, 'calm': calm, 'sad': sad, 'tense': tense, 'horror': horror, 'epic': epic}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); lines = ['/** Musik latar tertanam (MP3 mono, loop mulus). Dibuat oleh sfx/music.py — sintesis sendiri, bebas hak cipta. */', 'export const MUSIC_DATA: Record<string, string> = {']
    for name, fn in MOODS.items():
        x = fn(); x = x / (np.max(np.abs(x)) + 1e-9) * .85; pcm = (x * 32767).astype(np.int16)
        wav = os.path.join(OUT, name + '.wav'); mp3 = os.path.join(OUT, name + '.mp3')
        with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '40k', mp3], check=True); os.remove(wav)
        lines.append(f"  '{name}': 'data:audio/mpeg;base64,{base64.b64encode(open(mp3, 'rb').read()).decode()}',"); print('ok', name, round(len(x) / SR, 1), 's')
    lines.append('};'); open(os.path.join(HERE, '..', 'src', 'music-data.ts'), 'w').write('\n'.join(lines) + '\n')
