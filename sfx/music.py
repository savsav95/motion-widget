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

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); lines = ['/** Musik latar tertanam (MP3 mono, loop mulus). Dibuat oleh sfx/music.py — sintesis sendiri, bebas hak cipta. */', 'export const MUSIC_DATA: Record<string, string> = {']
    import sys; only = set(sys.argv[1:])
    for name, fn in MOODS.items():
        mp3 = os.path.join(OUT, name + '.mp3')
        if only and name not in only and os.path.exists(mp3):
            lines.append(f"  '{name}': 'data:audio/mpeg;base64,{base64.b64encode(open(mp3, 'rb').read()).decode()}',"); continue
        x = fn(); x = x / (np.max(np.abs(x)) + 1e-9) * .85; pcm = (x * 32767).astype(np.int16)
        wav = os.path.join(OUT, name + '.wav'); mp3 = os.path.join(OUT, name + '.mp3')
        with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '40k', mp3], check=True); os.remove(wav)
        lines.append(f"  '{name}': 'data:audio/mpeg;base64,{base64.b64encode(open(mp3, 'rb').read()).decode()}',"); print('ok', name, round(len(x) / SR, 1), 's')
    lines.append('};'); open(os.path.join(HERE, '..', 'src', 'music-data.ts'), 'w').write('\n'.join(lines) + '\n')
