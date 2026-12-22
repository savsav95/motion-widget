/**
 * 3D Sinematik — jalan tahap 4: gang kampung, jalan desa (sawah + gunung), pantai, taman kota.
 * Dipanggil dari streets.ts (Object.assign) setelah alat-alatnya siap.
 */
import { THREE, mat, texMat, T, box, cyl, M, group, pick } from './kit';
import { FURN } from './furniture';
import type { StreetDef } from './streets';
import { flat, slab, road, kerb, oppRow, traffic, treesAlong, obstAt } from './streets';

export function moreStreets(): Record<string, StreetDef> {
  return {
    // gang kampung: jalan beton sempit, selokan, rumah berhadapan, kabel semrawut, pos ronda, jemuran
    kampung: { camY: 1.9, name: 'gang kampung', words: ['gang', 'kampung', 'gang sempit', 'lorong', 'tetangga', 'pos ronda', 'ronda', 'luar', 'depan rumah'], walk: [.22, 2.9], front: 1.0, gap: .35, fill: ['rumah-kampung', 'rumah-kampung', 'kelontong'],
      spots: { gang: { x: 1.2, z: 1.5, face: Math.PI / 2, act: 'stand' }, 'pos-ronda': { x: -5.2, z: 2.35, face: Math.PI, act: 'sit', seat: .35 }, 'depan-rumah': { x: -.4, z: 1.2, face: 0, act: 'look' }, jemuran: { x: 4.4, z: 1.2, face: 0, act: 'wash' } },
      build(W, c) { const { L, R } = c;
        slab(W, texMat(T.concrete(), .9, [L / 1.5, 1]), L * 2, 2.6, 1.3, 0, .1); flat(W, mat('#3a3a32', .4), L * 2, .22, 0, -.08, 2.72); box(mat('#a8a49c', .9), [L * 2, .1, .06], [0, -.04, 2.62], W.scene);
        oppRow(W, 3.0, c, ['house']);
        FURN['pos-ronda'](group(W.scene, -5.2, 0, 2.35, Math.PI), W, {}); obstAt(W, -5.2, 2.35, .7, 1.6);
        for (let x = -L + 2; x < L; x += 5.6) { FURN['power-pole'](group(W.scene, x, 0, 2.55), W, {}); obstAt(W, x, 2.55, .1); }
        const wire = mat('#2a2a2a', .6); for (let x = -L + 2; x < L - 5.6; x += 5.6) for (let k = 0; k < 3; k++) { const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(x + .3, 2.95 - k * .08, 2.55), new THREE.Vector3(x + 2.8, 2.45 - k * .12 - R() * .2, 2.55 + (R() - .5) * .3), new THREE.Vector3(x + 5.3, 2.95 - k * .08, 2.55)]); M(new THREE.TubeGeometry(cv, 12, .007, 4), wire, [1, 1, 1], [0, 0, 0], W.scene); }
        FURN.clothesline(group(W.scene, 4.4, 0, .45), W, {}); FURN.motorbike(group(W.scene, 2.6, 0, .7, Math.PI / 2), W, { col: '#c83a3a' }); obstAt(W, 2.6, .7, .55, 1);
        FURN.chickens(group(W.scene, -2.6, 0, 2.0), W, { n: 4, seed: 9 }); FURN['flower-pot'](group(W.scene, -1.4, 0, .4), W, { seed: 4 });
        FURN.gapura(group(W.scene, Math.min(L - 4, c.xmax + 2.2), 0, 1.4, Math.PI / 2), W, { w: 2.4, text: 'GANG MAWAR' });
        FURN['food-cart'](group(W.scene, 7.2, 0, 1.8, -.2), W, { text: 'BAKSO' }); obstAt(W, 7.2, 1.8, .7, 1.8); } },
    // jalan desa: tanah berbatu, pohon kelapa & bambu, sawah di seberang, gunung di kejauhan
    desa: { name: 'jalan desa', words: ['desa', 'kampung halaman', 'sawah', 'pedesaan', 'pematang', 'petani', 'gunung', 'luar', 'halaman', 'mudik'], walk: [.22, 7.6], front: 1.3, gap: 1.6, fill: ['rumah-desa', 'rumah-desa', 'kelontong'],
      spots: { halaman: { x: .6, z: 1.6, face: 0, act: 'look' }, 'jalan-desa': { x: 1.2, z: 3.1, face: Math.PI / 2, act: 'stand' }, sawah: { x: .4, z: 5.3, face: 0, act: 'look' }, pematang: { x: 3.6, z: 7.2, face: Math.PI / 2, act: 'stand' }, saung: { x: -3.6, z: 8.6, face: Math.PI, act: 'sit', seat: .42 } },
      build(W, c) { const { L, R } = c;
        flat(W, texMat(T.grass(), .95, [L / 2, 1]), L * 2, 2.2, 0, -.005, 1.1); flat(W, texMat(T.dirt(), .95, [L / 2, 1]), L * 2, 2.4, 0, -.002, 3.4);
        flat(W, texMat(T.grass(), .95, [L / 2, .4]), L * 2, .8, 0, -.005, 5.0); FURN['paddy-field'](group(W.scene, -L / 2, 0, 9.4), W, { w: L, d: 7.6, seed: 1 }); FURN['paddy-field'](group(W.scene, L / 2, 0, 9.4), W, { w: L, d: 7.6, seed: 2, col: '#8ac84a' });
        box(mat('#6a8a3a', .95), [.35, .1, 7.6], [3.6, -.02, 9.4], W.scene); flat(W, texMat(T.grass(), .95, [L, 4]), L * 4, 40, 0, -.03, 33);
        FURN.hut(group(W.scene, -3.6, 0, 9.0), W, {}); FURN.scarecrow(group(W.scene, 5.5, 0, 10.5), W, {}); FURN.mountains(group(W.scene, 0, 0, 52), W, { w: 140, seed: 5 });
        for (let x = -L + 3; x < L; x += 7 + R() * 3) { FURN.palm(group(W.scene, x, 0, 1.9), W, { seed: x | 0, h: 3 + R() }); obstAt(W, x, 1.9, .15); }
        for (let x = -L + 6; x < L; x += 13) FURN['bamboo-clump'](group(W.scene, x, 0, 13.6), W, { seed: x | 0 });
        treesAlong(W, [-L + 4, -8, 9, L - 5].map(v => v + 0), 14.5, 'round-tree', 1.5);
        FURN.well(group(W.scene, -2.4, 0, .9), W, {}); obstAt(W, -2.4, .9, .35); FURN.chickens(group(W.scene, 1.8, 0, 1.0), W, { n: 4, seed: 2 });
        FURN.gapura(group(W.scene, Math.min(L - 4, c.xmax + 2.6), 0, 3.4, Math.PI / 2), W, { w: 2.6, text: 'DESA SUKAMAJU' });
        traffic(W, L, [{ z: 3.0, dir: 1, n: 1, y: 0 }, { z: 3.9, dir: -1, n: 1, y: 0 }], R); } },
    // pantai: pasir, laut, payung, perahu nelayan, menara penjaga, gerobak kelapa
    pantai: { name: 'pantai', words: ['pantai', 'laut', 'pasir', 'ombak', 'berenang', 'nelayan', 'perahu', 'liburan', 'senja', 'luar', 'pesisir'], walk: [.22, 9.4], front: 1.2, gap: .8, fill: ['kelontong', 'warung-makan', 'restoran'],
      spots: { 'tepi-pantai': { x: .6, z: 8.2, face: 0, act: 'look' }, payung: { x: -3.2, z: 5.0, face: .3, act: 'sit', seat: .05 }, perahu: { x: 5.6, z: 6.6, face: -Math.PI / 2, act: 'fix' }, 'gerobak-kelapa': { x: 2.6, z: 2.6, face: Math.PI, act: 'shop' }, pasir: { x: -.8, z: 4.2, face: .2, act: 'look' } },
      build(W, c) { const { L, R } = c;
        slab(W, texMat(T.paving('#d8ccb0'), .9, [L / 1.1, 1]), L * 2, 1.2, .6, 0, .08); flat(W, texMat(T.sand(), .95, [L / 2, 3]), L * 2, 9, 0, -.01, 5.6);
        const wet = new THREE.MeshStandardMaterial({ color: '#b8a07a', roughness: .3 }); flat(W, wet, L * 2, 1.2, 0, -.012, 9.6);
        const sea = new THREE.MeshPhysicalMaterial({ map: T.water(), color: '#3a9ac8', roughness: .08, metalness: .1, transparent: true, opacity: .92 }); (sea.map as THREE.Texture).repeat.set(L / 3, 12);
        flat(W, sea, L * 6, 90, 0, -.03, 55); for (let k = 0; k < 3; k++) flat(W, new THREE.MeshStandardMaterial({ color: '#f4f8fa', transparent: true, opacity: .55 - k * .12 }), L * 2, .14, 0, -.02, 10.2 + k * .7);
        for (let x = -L + 2; x < L; x += 6 + R() * 3) { FURN.palm(group(W.scene, x, 0, 1.6 + R() * .6), W, { seed: x | 0, h: 3 + R() * .8 }); obstAt(W, x, 1.9, .15); }
        for (const [x, z, col] of [[-3.2, 4.4, '#e83a3a'], [-.2, 5.6, '#2a7ac8'], [-6.4, 5.2, '#f2b020'], [8.6, 4.8, '#3a9a5a']] as [number, number, string][]) FURN['beach-umbrella'](group(W.scene, x, 0, z), W, { col, col2: pick(R, ['#f4f4f0', '#3a8ac8', '#e8a0b0']) });
        { const bp = group(W.scene, 5.6, 0, 6.8, -Math.PI / 2 + .08); bp.name = 'boat-push'; FURN.boat(bp, W, { col: '#2a6ac8' }); } obstAt(W, 5.6, 6.8, .6, 2.2); FURN.boat(group(W.scene, 9.4, 0, 7.6, -.3), W, { col: '#c83a3a' }); obstAt(W, 9.4, 7.6, 1.1, 1);
        FURN.lifeguard(group(W.scene, -9, 0, 6.4), W, {}); obstAt(W, -9, 6.4, .45, 2.2); FURN['coconut-cart'](group(W.scene, 2.6, 0, 2.0), W, {}); obstAt(W, 2.6, 2.0, .5, 1.2);
        FURN['sand-castle'](group(W.scene, -1.6, 0, 7.4), W, {}); FURN.trash(group(W.scene, 1.2, 0, 1.3), W, {});
        const b = group(W.scene, 0, -.05, 18, Math.PI); FURN.boat(group(b, 0, 0, 0), W, { col: '#e8c030' }); W.movers.push({ o: b, z: 18, speed: .9, off: 4, span: L * 2, dir: -1, wheels: [] }); } },
    // taman kota: jalur paving, rumput, air mancur, bangku, ayunan & perosotan, bunga
    taman: { name: 'taman kota', words: ['taman', 'taman kota', 'air mancur', 'jogging', 'lari pagi', 'bangku taman', 'ayunan', 'perosotan', 'piknik', 'luar', 'jalan-jalan sore'], walk: [.22, 11.6], front: 1.0, fill: ['kedai-kopi', 'toko-roti', 'apotek', 'minimarket'],
      spots: { 'air-mancur': { x: .2, z: 4.6, face: 0, act: 'look' }, 'bangku-taman': { x: -3.4, z: 5.62, face: Math.PI, act: 'sit', seat: .28 }, ayunan: { x: 5.85, z: 8.6, face: Math.PI, act: 'sit', seat: .38 }, jalur: { x: -1.2, z: 1.2, face: Math.PI / 2, act: 'stand' }, rumput: { x: -5.2, z: 8.4, face: .4, act: 'sit', seat: .05 }, bunga: { x: 2.8, z: 2.8, face: 0, act: 'look' } },
      build(W, c) { const { L, R } = c;
        slab(W, texMat(T.paving('#c8c0b0'), .9, [L / 1.1, 1.6 / 1.1]), L * 2, 1.6, .8, 0, .08); flat(W, texMat(T.grass(), .95, [L / 2, 5]), L * 2, 10.4, 0, -.005, 6.8);
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.2, 40), texMat(T.paving('#d8d0c0'), .9, [3, 3])); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .004, 6.2); W.scene.add(ring);
        flat(W, texMat(T.paving('#d8d0c0'), .9, [1, 2]), 1.4, 3.6, 0, .003, 3.0); flat(W, texMat(T.paving('#d8d0c0'), .9, [6, 1]), L * 2, 1.2, 0, .003, 9.4);
        FURN.fountain(group(W.scene, 0, 0, 6.2), W, {}); obstAt(W, 0, 6.2, 1.05, 1.3);
        for (const [x, z, ry] of [[-3.4, 5.4, 0], [3.4, 5.4, 0], [-3.4, 7.2, Math.PI], [3.4, 7.2, Math.PI]] as [number, number, number][]) { FURN.bench(group(W.scene, x, 0, z, ry + Math.PI), W, { col: '#6a4a32' }); obstAt(W, x, z, .45, .6); }
        FURN.swing(group(W.scene, 6.2, 0, 8.6), W, {}); obstAt(W, 6.2, 8.2, .8, 1.6); FURN.slide(group(W.scene, 9.0, 0, 8.4, -Math.PI / 2), W, {}); obstAt(W, 9.0, 8.4, .9, 1.2); FURN['kids-play'](group(W.scene, 8, 0, 6.2), W, {});
        for (const [x, z] of [[-2.8, 2.8], [2.8, 2.8], [-7, 4.2], [7, 4.2]] as [number, number][]) { FURN['flower-bed'](group(W.scene, x, 0, z), W, { w: 2, seed: (x * 7) | 0 }); obstAt(W, x, z, .9, .4); }
        const tx: number[] = []; for (let x = -L + 3; x < L; x += 5.5 + R() * 2) if (Math.abs(x) > 3.5) tx.push(x); treesAlong(W, tx, 10.8, 'round-tree', 1.5); tx.forEach(x => obstAt(W, x, 10.8, .3));
        treesAlong(W, [-10, -6.5, 11.5], 7.4, 'round-tree', 1.3); [-10, -6.5, 11.5].forEach(x => obstAt(W, x, 7.4, .3));
        for (let x = -L + 2; x < L; x += 7) { FURN['street-lamp'](group(W.scene, x, 0, 1.75), W, {}); obstAt(W, x, 1.75, .08); }
        road(W, L, 12.2, 16.2, { center: 'dash' }); kerb(W, L, 12.2); oppRow(W, 17.4, c, ['shop', 'tower', 'shop']); FURN.fence(group(W.scene, 0, 0, 11.9), W, { w: L * 2, col: '#3a5a3a' });
        FURN.trash(group(W.scene, 1.6, 0, 1.5), W, {}); traffic(W, L, [{ z: 13.2, dir: 1, n: 2 }, { z: 15.2, dir: -1, n: 2 }], R); void cyl; } },
  };
}
