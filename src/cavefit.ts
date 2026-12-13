/**
 * Manusia Gua (caveman): pengisi otomatis dari kalimat.
 * - kegiatan zaman purba (berburu, memancing, membuat api, memanggang, melukis gua, memetik buah,
 *   membuat alat batu, makan daging, tidur, menangis) → Actor.chore + perabotnya digambar chores.ts
 * - efek ekspresi (emote) seperti gaya lain
 * - ibu menggendong bayi (bedong kulit binatang)
 * - benda purba dari kata di kalimat (rusa, harimau, serigala, keranjang, gubuk, kulit binatang …)
 */
import type { Plan, Scene, Actor } from './motionlib';
import type { ChoreName } from './chores';
import { CHORE_PROPS, CHORE_WIDE } from './chores';
import { emoteFor, EMOTE_EXPR } from './emote';
import type { ExprName } from './character';

type R = () => number;
const CAVE_RULES: [RegExp, ChoreName][] = [
  [/(memancing|menombak ikan|menangkap ikan|mencari ikan)/i, 'fish'],
  [/(membuat api|menyalakan api|menggosok(kan)? (kayu|ranting|batu)|api pertama|menemukan api|percikan api)/i, 'firemake'],
  [/(memanggang|membakar daging|memasak daging|memasak|dipanggang|panggang)/i, 'roast'],
  [/(melukis|lukisan|menggambar di (dinding|gua)|cap tangan|menggambar)/i, 'paint'],
  [/(memetik|mengumpulkan (buah|makanan|biji|umbi)|meramu|mencari buah|buah beri|beri liar)/i, 'gather'],
  [/(membuat (kapak|alat|tombak|pisau)( dari)? batu|memahat batu|mengasah batu|alat dari batu|alat batu|kapak genggam|memukul batu)/i, 'knap'],
  [/(berburu|memburu|menombak|melempar tombak|mengejar (rusa|mamut|hewan|buruan)|buruan)/i, 'hunt'],
  [/(makan daging|menggigit|melahap|makan|menyantap)/i, 'gnaw'],
  [/(tidur|terlelap|beristirahat malam)/i, 'sleep'],
  [/(menangis|tersedu|air mata)/i, 'cry'],
];
const CAVE_SFX: Partial<Record<ChoreName, string>> = { hunt: 'whoosh', fish: 'splash', firemake: 'crunch', roast: 'sizzle', paint: 'scribble', gather: 'pop', knap: 'hit', gnaw: 'crunch', sleep: 'snore' };
const BABY_RE = /(menggendong|menimang|bayi|bayinya|anak kecilnya)/i;
const NOUNS: [RegExp, string][] = [
  [/\b(rusa|kijang)\b/i, 'deer'], [/(harimau|macan)/i, 'sabertooth'], [/serigala/i, 'wolf'], [/(mamut|gajah purba)/i, 'mammoth'], [/dinosaurus/i, 'dino'],
  [/(keranjang)/i, 'basket'], [/(gubuk|pondok)/i, 'leaf-hut'], [/(kulit binatang|kulit hewan|bulu binatang)/i, 'fur'], [/(api unggun|unggun)/i, 'campfire'],
  [/(alat batu|kapak genggam)/i, 'stone-tools'], [/(semak|buah beri)/i, 'berry-bush'],
];

export function enlivenCave(plan: Plan, r: R, textOf: (sc: Scene) => string) {
  const S = plan.scenes; let emotes = 0; const maxEm = Math.max(2, Math.ceil(S.length * .6));
  S.forEach(sc => {
    const tx = textOf(sc); if (!tx || sc.interact) return;
    const ps = () => sc.actors.filter(a => a.kind === 'person');
    // 1) kegiatan purba
    const hit = CAVE_RULES.find(([re]) => re.test(tx)); const ch = hit?.[1];
    if (ch && sc.stage && ch !== 'sleep' && /^(cave|hut)$/.test(sc.stage.kind) && sc.stage.enterAt == null) delete sc.stage;
    if (ch && sc.end - sc.start >= 1.6 && !sc.stage) {
      let p = ps().find(a => !a.carry && (a.shot ?? 'full') === 'full');
      if (!p) { p = { kind: 'person', character: 'man', slot: 'center', expr: 'neutral' } as Actor; sc.actors.unshift(p); }
      p.chore = ch; p.choreAt = sc.start + .25; p.holds = undefined; p.events = (p.events ?? []).filter(e => !e.pose); p.anim = 'none'; p.shot = 'full';
      if (ch === 'cry') p.expr = 'sad'; else if (ch !== 'sleep' && (!p.expr || p.expr === 'neutral')) p.expr = ch === 'hunt' || ch === 'knap' ? 'angry' : 'happy';
      if (CHORE_WIDE.has(ch)) { p.slot = 'left'; p.flip = false; }
      // benda yang sudah digambar kegiatan & benda besar di jalur dibuang; tokoh lain menepi
      const own = new Set(CHORE_PROPS[ch]);
      sc.actors = sc.actors.filter(a => a.kind === 'person' || !own.has(a.name ?? ''));
      if (CHORE_WIDE.has(ch)) sc.actors = sc.actors.filter(a => a.kind === 'person' || !/^(center|right|ground-right|mid-right|ground|bottom-right)$/.test(a.slot));
      if (CHORE_WIDE.has(ch)) sc.actors = sc.actors.filter(a => a === p || a.kind === 'prop');
      else if (ch === 'gnaw' && /(mereka|bersama|semua)/i.test(tx)) for (const o of ps()) if (o !== p && !o.carry) { o.chore = 'gnaw'; o.choreAt = sc.start + .45; o.events = (o.events ?? []).filter(e => !e.pose); }
      else for (const o of ps()) if (o !== p && o.slot === p.slot) o.slot = (p.slot === 'left' ? 'right' : 'left') as any;
      if (sc.end - sc.start >= 2.8) sc.camera = 'action';
      const nm = CAVE_SFX[ch]; plan.sfx = plan.sfx ?? [];
      if (nm) for (let tt = sc.start + .5; tt < sc.end - .6; tt += ch === 'knap' || ch === 'gnaw' ? 1.2 : 2.4) plan.sfx.push({ t: +tt.toFixed(2), name: nm as any, gain: nm === 'hit' ? .3 : .45 });
      if (ch === 'firemake' && sc.end - sc.start > 2.6) plan.sfx.push({ t: +(sc.start + 1.45).toFixed(2), name: 'sizzle' as any, gain: .4 });
      if (ch === 'sleep') sc.actors = sc.actors.filter(a => a === p || a.kind === 'prop' && /^(top|sky|moon|fire|campfire)/.test(a.slot + a.name));
    }
    // 2) menggendong bayi
    const lead = ps().find(a => !a.chore);
    if (lead && BABY_RE.test(tx) && !lead.carry && /^(woman|man)$/.test(lead.character ?? 'man')) { lead.carry = 'baby'; lead.holds = undefined; lead.events = (lead.events ?? []).filter(e => !e.pose); lead.pose = 'idle'; if (!lead.expr || lead.expr === 'neutral') lead.expr = 'happy'; }
    // 3) benda purba yang disebut kalimat
    const names = new Set(sc.actors.map(a => a.name));
    const busy = sc.actors.some(a => a.chore && CHORE_WIDE.has(a.chore));
    for (const [re, nm] of NOUNS) { if (busy || !re.test(tx) || names.has(nm) || sc.actors.filter(a => a.kind === 'prop').length >= 2) continue;
      const free = ['ground-right', 'ground-left', 'mid-right', 'mid-left'].find(sl => !sc.actors.some(a => a.slot === sl)); if (!free) break;
      sc.actors.push({ kind: 'prop', name: nm, slot: free as any, size: /^(deer|sabertooth|wolf|mammoth|dino|leaf-hut)$/.test(nm) ? .85 : .6, anim: 'pop', enterAt: sc.start + .4 } as Actor); names.add(nm); }
    // 4) efek ekspresi
    const who = ps()[0]; if (!who || emotes >= maxEm || who.chore === 'sleep' || who.chore === 'cry') return;
    const em = emoteFor(tx, r); if (!em || who.emote) return;
    who.emote = em; who.emoteAt = sc.start + Math.min(1, (sc.end - sc.start) * .3); if (!who.chore) who.expr = EMOTE_EXPR[em] as ExprName; emotes++;
  });
  return plan;
}
