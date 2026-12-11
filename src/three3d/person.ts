/**
 * Tokoh 3D generik (kartun bulat bergaris tepi). Badan disusun dari bentuk dasar; gerak memakai data pose 2D
 * (tangan/kaki dalam satuan badan, kaki di y=0, sumbu x ke arah hadap) lalu diterjemahkan dengan IK 3D.
 */
import { THREE, G, part, span, ik2, toonU, outlineMat, lerp, clamp01 } from './core';

export type HairKind = 'short' | 'long' | 'bun' | 'pony' | 'quiff' | 'gray' | 'hijab' | 'baby' | 'bald' | 'curly' | 'cave';
export interface PLook {
  skin: string; hair: HairKind; hairCol: string; top: string; bottom: string; shoe?: string; coat?: 'doctor' | 'nurse'; tie?: string; wide?: number; belly?: number; hunch?: number;
  sleeve?: 'short' | 'long' | 'none'; helmet?: boolean; head?: number; hs?: number; skirt?: boolean; beard?: boolean; glasses?: boolean; pelt?: boolean; barefoot?: boolean; steth?: boolean;
}
export interface PPose {
  hands: [[number, number], [number, number]]; feet: [[number, number], [number, number]]; lean: number; bob: number; headTilt: number; seat: number; mouth: number; eyes: string; brow: number; sway?: number;
  /** fase langkah (radian) bila berjalan/berlari; amplitudo langkah */ walk?: number; stride?: number;
  /** sasaran tangan di koordinat dunia (mengalahkan hands[i]) */ reachW?: [THREE.Vector3 | null, THREE.Vector3 | null];
  /** tangan didorong ke depan (z lokal) */ handZ?: [number, number];
}
const SH = new THREE.Vector3(), EL = new THREE.Vector3(), HA = new THREE.Vector3(), HP = new THREE.Vector3(), KN = new THREE.Vector3(), FT = new THREE.Vector3();

export class Person {
  root = new THREE.Group(); upper = new THREE.Group(); head = new THREE.Group(); organRoot = new THREE.Group(); bones = new THREE.Group();
  look: PLook; mats: THREE.MeshToonMaterial[] = []; headMats: THREE.MeshToonMaterial[] = []; outl: THREE.ShaderMaterial; skinMat: THREE.MeshToonMaterial;
  private arms: { up: THREE.Mesh; lo: THREE.Mesh; hand: THREE.Mesh; sh: THREE.Mesh; el: THREE.Mesh; bu: THREE.Mesh; bl: THREE.Mesh }[] = [];
  private legs: { th: THREE.Mesh; sn: THREE.Mesh; shoe: THREE.Mesh; kn: THREE.Mesh; bt: THREE.Mesh; bs: THREE.Mesh }[] = [];
  private eyes: THREE.Mesh[] = []; private pupils: THREE.Object3D[] = []; private brows: THREE.Mesh[] = []; private mouth!: THREE.Mesh; private smile!: THREE.Mesh; private tears: THREE.Mesh[] = [];
  hipY = .46; handW: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()]; headW = new THREE.Vector3(); mouthW = new THREE.Vector3();
  private boneMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false });
  private boneSegs: [THREE.Mesh, THREE.Mesh, THREE.Mesh, THREE.Mesh] = [] as any;
  constructor(look: PLook, ow = .0065) {
    this.look = look; const L = look; const R = this.root; R.add(this.upper); this.upper.add(this.head);
    this.outl = outlineMat(ow, '#3a2430').clone(); this.outl.uniforms = { w: { value: ow }, col: { value: new THREE.Color('#3a2430') }, op: { value: 1 } };
    const M = (c: string) => { const m = toonU(c); this.mats.push(m); return m; };
    const HM = (c: string) => { const m = toonU(c); this.headMats.push(m); return m; };
    const P = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) => { const x = new THREE.Mesh(g, m); x.castShadow = true; const o = new THREE.Mesh(g, this.outl); o.name = 'outline'; x.add(o); parent.add(x); return x; };
    const skin = M(L.skin); this.skinMat = skin; const top = M(L.coat === 'doctor' ? '#ffffff' : L.top), bot = M(L.bottom), shoe = M(L.shoe ?? (L.barefoot ? L.skin : '#3a3440'));
    const wide = L.wide ?? 1;
    // badan
    const torso = P(G.capsule(), top, this.upper); torso.scale.set(.105 * wide, .085, .082 * Math.max(1, wide * .9)); torso.position.set(0, .6 - this.hipY, 0);
    if (L.coat === 'doctor') { const shirt = P(G.box(), M(L.top), this.upper); shirt.scale.set(.045, .18, .01); shirt.position.set(0, .63 - this.hipY, .079); shirt.rotation.x = -.08;
      const tail = P(G.cyl(20), top, this.upper); tail.scale.set(.118 * wide, .16, .09); tail.position.set(0, .42 - this.hipY, 0); }
    if (L.tie) { const tie = P(G.box(), M(L.tie), this.upper); tie.scale.set(.025, .13, .012); tie.position.set(0, .62 - this.hipY, .082); }
    if (L.belly) { const b = P(G.sphere(), L.coat ? top : M(L.top), this.upper); const r = .09 * (L.belly / .1); b.scale.set(r * 1.05, r, r); b.position.set(0, .54 - this.hipY, .05 + r * .25); }
    if (L.pelt) { const pe = P(G.cyl(9), M('#a8743a'), this.upper); pe.scale.set(.115 * wide, .16, .09); pe.position.set(0, .55 - this.hipY, 0); pe.rotation.z = .12; }
    const pelvis = P(G.sphere(), L.skirt ? top : bot, this.root); pelvis.scale.set(.1 * wide, .07, .08); pelvis.position.set(0, this.hipY, 0); this.pelvis = pelvis;
    if (L.skirt) { const sk = P(G.cone(20), M(L.bottom), this.root); sk.scale.set(.15, .26, .12); sk.position.set(0, .33, 0); this.skirt = sk; }
    const neck = P(G.cyl(), skin, this.upper); neck.scale.set(.032, .08, .032); neck.position.set(0, .755 - this.hipY, 0);
    // kepala
    const hs = L.head ?? 1; this.head.position.set(0, .858 - this.hipY, 0); this.head.scale.setScalar(hs);
    const hskin = HM(L.skin); const skull = P(G.sphere(28), hskin, this.head); skull.scale.set(.108, .112, .1);
    for (const sx of [-1, 1]) { const ear = P(G.sphere(), hskin, this.head); ear.scale.set(.02, .03, .018); ear.position.set(sx * .106, -.005, 0); }
    const nose = P(G.sphere(), hskin, this.head); nose.scale.set(.016, .014, .016); nose.position.set(0, -.012, .1); (nose.children[0] as THREE.Mesh).visible = false;
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x2a1a22 }); const whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(G.sphere(16), eyeM); e.scale.set(.016, .02, .008); e.position.set(sx * .037, .008, .094); this.head.add(e); this.eyes.push(e);
      const hl = new THREE.Mesh(G.sphere(8), whiteM); hl.scale.set(.32, .26, .5); hl.position.set(.3, .35, .8); e.add(hl); this.pupils.push(hl);
      const br = new THREE.Mesh(G.box(), new THREE.MeshBasicMaterial({ color: L.hairCol })); br.scale.set(.03, .007, .006); br.position.set(sx * .038, .05, .095); this.head.add(br); this.brows.push(br);
      const bl = new THREE.Mesh(G.circle(), new THREE.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: .45, depthWrite: false })); bl.scale.set(.018, .011, 1); bl.position.set(sx * .062, -.028, .086); bl.rotation.y = sx * .55; this.head.add(bl);
      const tr = new THREE.Mesh(G.sphere(8), new THREE.MeshBasicMaterial({ color: 0x6cc6ff, transparent: true, opacity: .85 })); tr.scale.setScalar(.009); tr.visible = false; this.head.add(tr); this.tears.push(tr);
    }
    const mouthM = new THREE.MeshBasicMaterial({ color: 0x6a1f2c }); this.mouth = new THREE.Mesh(G.sphere(16), mouthM); this.mouth.position.set(0, -.048, .094); this.head.add(this.mouth);
    this.smile = new THREE.Mesh(G.torus(Math.PI * .8, .18), mouthM); this.smile.scale.setScalar(.022); this.smile.position.set(0, -.038, .097); this.smile.rotation.z = Math.PI + Math.PI * .1; this.head.add(this.smile);
    this.hair(L, HM);
    if (L.glasses) { const gm = new THREE.MeshBasicMaterial({ color: 0x2a2a33 }); for (const sx of [-1, 1]) { const ring = new THREE.Mesh(G.torus(Math.PI * 2, .12), gm); ring.scale.setScalar(.022); ring.position.set(sx * .037, .008, .1); this.head.add(ring); } }
    if (L.beard) { const bd = P(G.sphere(), HM(L.hairCol), this.head); bd.scale.set(.085, .06, .06); bd.position.set(0, -.07, .045); }
    // lengan & kaki
    const sleeveUp = L.sleeve === 'none' ? skin : top, sleeveLo = L.sleeve === 'long' ? top : skin;
    for (let i = 0; i < 2; i++) {
      const up = P(G.cyl(), sleeveUp, this.root), lo = P(G.cyl(), sleeveLo, this.root), hand = P(G.sphere(), skin, this.root), sh = P(G.sphere(), sleeveUp, this.root), el = P(G.sphere(), sleeveLo, this.root);
      hand.scale.setScalar(.034); sh.scale.setScalar(.038); el.scale.setScalar(.03);
      const bu = new THREE.Mesh(G.cyl(8), this.boneMat), bl = new THREE.Mesh(G.cyl(8), this.boneMat); this.bones.add(bu, bl);
      this.arms.push({ up, lo, hand, sh, el, bu, bl });
      const th = P(G.cyl(), L.skirt ? skin : bot, this.root), sn = P(G.cyl(), L.skirt || L.pelt ? skin : bot, this.root), sho = P(G.sphere(), shoe, this.root), kn = P(G.sphere(), L.skirt ? skin : bot, this.root);
      sho.scale.set(.045, .03, .068); kn.scale.setScalar(.041);
      const bt = new THREE.Mesh(G.cyl(8), this.boneMat), bs = new THREE.Mesh(G.cyl(8), this.boneMat); this.bones.add(bt, bs);
      this.legs.push({ th, sn, shoe: sho, kn, bt, bs });
    }
    // kerangka (tampak saat tembus pandang)
    this.root.add(this.bones); const spine = new THREE.Mesh(G.cyl(8), this.boneMat); spine.scale.set(.012, .3, .012); spine.position.set(0, .6 - this.hipY, -.04); this.upperBones.add(spine);
    for (let k = 0; k < 6; k++) { const rib = new THREE.Mesh(G.torus(Math.PI * 1.25, .07), this.boneMat); const r = .085 - Math.abs(k - 2) * .006; rib.scale.set(r * wide, r * .78, .12); rib.rotation.set(Math.PI / 2, 0, -Math.PI * .125 + Math.PI / 2 * 0); rib.position.set(0, .69 - k * .026 - this.hipY, 0); this.upperBones.add(rib); }
    const pel = new THREE.Mesh(G.torus(Math.PI * 2, .18), this.boneMat); pel.scale.set(.07, .05, .05); pel.rotation.x = Math.PI / 2 - .3; pel.position.set(0, .47 - this.hipY, 0); this.upperBones.add(pel);
    this.upper.add(this.upperBones); this.upper.add(this.organRoot); this.organRoot.position.set(0, -this.hipY, 0);
    this.upper.position.set(0, this.hipY, 0);
    R.traverse(o => { if ((o as THREE.Mesh).isMesh && o.name !== 'outline') { (o as THREE.Mesh).castShadow = true; } });
    const s = L.hs ?? 1; R.scale.setScalar(s);
  }
  private pelvis!: THREE.Mesh; private skirt?: THREE.Mesh; upperBones = new THREE.Group();
  private hair(L: PLook, HM: (c: string) => THREE.MeshToonMaterial) {
    const hm = HM(L.hair === 'gray' ? '#d8d8d8' : L.hairCol); const H = this.head; const add = (g: THREE.BufferGeometry, m = hm) => { const x = new THREE.Mesh(g, m); x.castShadow = true; const o = new THREE.Mesh(g, this.outl); o.name = 'outline'; x.add(o); H.add(x); return x; };
    const cap = () => { const c = add(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * .5)); c.scale.set(.116, .12, .11); c.rotation.x = -.42; c.position.set(0, .006, -.004); return c; };
    switch (L.hair) {
      case 'short': case 'gray': cap(); { const b = add(G.sphere()); b.scale.set(.1, .08, .07); b.position.set(0, .0, -.05); } break;
      case 'curly': for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; const b = add(G.sphere()); b.scale.setScalar(.04); b.position.set(Math.cos(a) * .085, .06 + Math.sin(a * 2) * .015, Math.sin(a) * .08 - .02); } cap(); break;
      case 'quiff': cap(); { const q = add(G.sphere()); q.scale.set(.06, .04, .055); q.position.set(0, .1, .045); q.rotation.x = .4; } break;
      case 'long': cap(); { const b = add(G.capsule()); b.scale.set(.105, .07, .05); b.position.set(0, -.06, -.055); const f = add(G.sphere()); f.scale.set(.1, .05, .05); f.position.set(0, .07, .055); f.rotation.x = .5; } break;
      case 'bun': cap(); { const b = add(G.sphere()); b.scale.setScalar(.045); b.position.set(0, .1, -.075); } break;
      case 'pony': cap(); { const b = add(G.sphere()); b.scale.set(.032, .075, .032); b.position.set(0, -.01, -.13); b.rotation.x = .5; const t = add(G.sphere(), HM('#ff5c8a')); t.scale.setScalar(.016); t.position.set(0, .05, -.11); } break;
      case 'baby': { const b = add(G.sphere()); b.scale.set(.025, .03, .025); b.position.set(0, .115, .02); } break;
      case 'cave': cap(); { for (let k = 0; k < 6; k++) { const b = add(G.sphere()); b.scale.set(.05, .07, .04); b.position.set(Math.cos(k) * .07, .02 - k * .005, -.06 + Math.sin(k) * .03); } } break;
      case 'hijab': {
        const sh = add(new THREE.SphereGeometry(1, 28, 18, Math.PI / 2 + .78, Math.PI * 2 - 1.56, 0, Math.PI)); sh.scale.set(.128, .132, .124);
        const band = add(new THREE.TorusGeometry(1, .09, 8, 24, Math.PI * 1.05)); band.scale.set(.098, .118, .1); band.position.set(0, .0, .062); band.rotation.z = -Math.PI * .025;
        const drape = add(G.cone(24)); drape.scale.set(.17, .2, .14); drape.position.set(0, -.15, -.01);
      } break;
      case 'bald': break;
    }
    if (L.helmet) { const h = add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), HM('#ffcc1f')); h.scale.set(.13, .13, .13); h.position.y = .02; const br = add(G.cyl(24), HM('#ffcc1f')); br.scale.set(.15, .008, .15); br.position.y = .02; }
    if (L.coat === 'nurse') { const c = add(G.rbox(.25), HM('#ffffff')); c.scale.set(.09, .035, .05); c.position.set(0, .13, .02); const x = add(G.box(), HM('#ff4d6a')); x.scale.set(.025, .007, .006); x.position.set(0, .13, .046); }
  }
  /** keadaan tembus pandang 0..1 (tubuh kaca kebiruan, kerangka putih tampak) */
  setXray(xr: number, headClear = .35) {
    const op = 1 - xr * .9; const ghost = xr > .02;
    for (const m of this.mats) { m.transparent = ghost; m.opacity = op; m.depthWrite = op > .6; m.emissive.setRGB(.06 * xr, .3 * xr, .45 * xr); }
    const hop = 1 - xr * headClear; for (const m of this.headMats) { m.transparent = ghost; m.opacity = hop; m.depthWrite = hop > .6; m.emissive.setRGB(.1 * xr, .35 * xr, .5 * xr); }
    this.outl.uniforms.col.value.setRGB(lerp(.23, .45, xr), lerp(.14, .9, xr), lerp(.19, 1, xr)); this.outl.uniforms.op.value = 1 - xr * .25; this.outl.transparent = true;
    this.boneMat.opacity = xr * .75; this.bones.visible = this.upperBones.visible = xr > .02;
    for (const e of this.eyes) (e.material as THREE.MeshBasicMaterial).transparent = ghost, (e.material as THREE.MeshBasicMaterial).opacity = hop;
  }
  /** tint wajah (sakit/pucat) 0..1 */
  setTint(col: string | null, k: number) { const base = new THREE.Color(this.look.skin); if (col && k > 0) base.lerp(new THREE.Color(col), k); for (const m of [this.skinMat, ...this.headMats.slice(0, 1)]) m.color.copy(base); }

  pose(P: PPose, t: number, seed = 0) {
    const R = this.root; const hip = this.hipY; const wide = this.look.wide ?? 1;
    // badan atas: condong (lean) dan goyang
    const seat = P.seat ?? 0; const hy = seat === 1 ? .29 : seat === 2 ? .1 : hip - (P.bob ? -P.bob : 0);
    this.upper.position.set(0, hy, seat === 1 ? -.03 : 0); this.upper.rotation.set((P.lean ?? 0) * 1.4 + (this.look.hunch ?? 0) * 2, 0, 0);
    this.pelvis.position.set(0, hy, seat === 1 ? -.03 : 0); if (this.skirt) { this.skirt.position.set(0, hy - .13, seat === 1 ? .04 : 0); this.skirt.rotation.x = seat === 1 ? -1.1 : 0; }
    this.head.rotation.set((P.headTilt ?? 0) * 1.6, Math.sin(t * .6 + seed) * .06, 0);
    this.upper.updateMatrix(); const UM = this.upper.matrix;
    // kaki
    const walk = P.walk != null; const st = P.stride ?? .07;
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1; HP.set(sx * .055 * wide, hy - .02, seat === 1 ? -.03 : 0);
      if (seat === 1) FT.set(sx * .07, .03, .17); else if (seat === 2) FT.set(-sx * .07, .05, .1);
      else if (walk) { const ph = P.walk! + (i ? Math.PI : 0); FT.set(sx * .06, .03 + Math.max(0, Math.sin(ph)) * st * .7, Math.cos(ph) * st); }
      else { const f = P.feet[i]; FT.set(sx * Math.max(.05, Math.abs(f[0])), .03 - f[1], 0); }
      const L = this.legs[i]; ik2(HP, FT, .22, .225, new THREE.Vector3(0, .3, 1), KN);
      span(L.th, HP, KN, .044); span(L.sn, KN, FT, .037); L.kn.position.copy(KN); L.shoe.position.set(FT.x, FT.y - .005, FT.z + .025);
      L.shoe.rotation.x = walk ? Math.sin(P.walk! + (i ? Math.PI : 0)) * .3 : 0;
      span(L.bt, HP, KN, .011); span(L.bs, KN, FT, .01);
    }
    // lengan
    this.root.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1; SH.set(sx * .118 * wide, .695 - hip, 0).applyMatrix4(UM);
      const rw = P.reachW?.[i];
      if (rw) HA.copy(rw).applyMatrix4(new THREE.Matrix4().copy(R.matrixWorld).invert());
      else { const h = P.hands[i]; const x = h[0], y = -h[1]; const zf = (P.handZ?.[i] ?? 0) + .03 + Math.max(0, .17 - Math.abs(x)) * .65 + (walk ? (i ? -1 : 1) * Math.sin(P.walk!) * .06 : 0);
        HA.set(Math.sign(x || sx) * Math.max(Math.abs(x), .02) * (Math.abs(x) < .06 ? 1 : wide), y + (seat === 1 && y < .5 ? hy - hip : 0), zf); if (Math.abs(x) < .06) HA.x = x; }
      const A = this.arms[i]; ik2(SH, HA, .16, .155, new THREE.Vector3(sx * .4, -.5, -1), EL);
      span(A.up, SH, EL, .033); span(A.lo, EL, HA, .029); A.hand.position.copy(HA); A.sh.position.copy(SH); A.el.position.copy(EL);
      span(A.bu, SH, EL, .01); span(A.bl, EL, HA, .009);
      this.handW[i].copy(HA).applyMatrix4(R.matrixWorld);
    }
    // wajah
    const blink = ((t + seed * 1.7) % 3.3) < .12; let ey = 1, pd = 0;
    switch (P.eyes) { case 'shut': ey = .12; break; case 'half': ey = .5; break; case 'happy': ey = .16; break; case 'squint': ey = .3; break; case 'down': ey = .65; pd = -.35; break; case 'spiral': ey = 1.1; break; }
    if (blink && P.eyes !== 'shut') ey = .1;
    for (let i = 0; i < 2; i++) { const e = this.eyes[i]; e.scale.y = .02 * ey; this.pupils[i].visible = ey > .4; this.pupils[i].position.y = .35 + pd; if (P.eyes === 'spiral') e.rotation.z = t * 6; else e.rotation.z = 0;
      const b = this.brows[i]; const sx = i ? 1 : -1; b.position.y = .05 + (P.brow > 0 ? -.006 * P.brow : 0) + (P.eyes === 'happy' ? .006 : 0); b.rotation.z = -sx * (P.brow ?? 0) * .35;
      const tr = this.tears[i]; tr.visible = P.eyes === 'cry'; if (tr.visible) { const k = ((t * 1.3 + i * .4) % 1); tr.position.set(sx * .045, -.005 - k * .07, .095 - k * .01); } }
    const m = clamp01(P.mouth ?? 0); this.mouth.visible = m > .04; this.smile.visible = !this.mouth.visible && P.brow < .5;
    this.mouth.scale.set(.022 + m * .006, .006 + m * .03, .01);
    // jatuh/goyang & berbaring ditangani pemanggil lewat root.rotation
    if (P.sway) { const s = P.sway; if (Math.abs(s) > .3) { R.rotation.x = -Math.min(1.5, Math.abs(s)) ; } else R.rotation.z = s * .7; }
    this.root.updateMatrixWorld(true); this.headW.setFromMatrixPosition(this.head.matrixWorld); this.mouthW.copy(this.mouth.position).applyMatrix4(this.head.matrixWorld);
  }
}
