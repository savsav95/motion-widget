// @ts-nocheck
// Dari Lemo-Opuscar (styles/crayon-book/demo/pal.js) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// a limited box of crayons (11 sticks) + one tube of watercolour
export const PAL = {
  paper: [0.957, 0.937, 0.890],        // #f4efe3 warm-white drawing paper
  crayon: {
    ink: '#2d3263',      // indigo: all outlines (no pure black, for bedtime softness)
    yellow: '#f5c63c',   // moon
    orange: '#ec8a3c',   // craters, window-light edges
    red: '#d4483c',      // roof
    pink: '#ee8ea4',     // nightdress, blush
    peach: '#f4c7a4',    // skin (light pressure)
    brown: '#7a4b31',    // hair, door, ladder
    ochre: '#e7b867',    // walls
    green: '#62a24c',    // grass
    sky: '#79acd9',      // blanket, the lamb's blue
    violet: '#6a5aa6',   // the moon's "blanket", shadows
    white: '#fbfaf4',    // white wax: stars (almost invisible before the watercolour wash)
  },
  wash: [0.15, 0.19, 0.44],              // transmitted colour of the ultramarine watercolour
};

// Motion: teks diisi sutradara Motion (judul 2 baris, keterangan, halaman buku & kartu akhir); gl = kanvas WebGL
export const OVR = { t1: '', t2: '', tsize: 140, sub: null, left: [], end2: '', gl: null };
