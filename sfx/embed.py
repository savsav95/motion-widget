"""Tulis ulang src/sfx-data.ts dari semua sfx/*.mp3 (base64)."""
import base64, glob, os

HERE = os.path.dirname(os.path.abspath(__file__))
out = ['/** Bank SFX tertanam (MP3, base64). Sumber: uisfx (CC0 1.0) dan sintesis buatan sendiri (sfx/synth.py). */',
       'export const SFX_DATA: Record<string, string> = {']
for f in sorted(glob.glob(os.path.join(HERE, '*.mp3'))):
    name = os.path.basename(f)[:-4]
    out.append(f"  '{name}': 'data:audio/mpeg;base64,{base64.b64encode(open(f, 'rb').read()).decode()}',")
out.append('};')
open(os.path.join(HERE, '..', 'src', 'sfx-data.ts'), 'w').write('\n'.join(out) + '\n')
print('ok', len(out) - 3)
