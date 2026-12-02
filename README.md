# motion-widget

Widget fitur **Motion** untuk aplikasi CineDigital Studio: naskah + voiceover → AI menyusun adegan →
animasi motion graphic digambar di browser → MP4 siap download. Semua berjalan di perangkat pengguna.

## Cara pakai

Ganti `<KODE-COMMIT>` dengan kode commit versi yang dipakai. URL yang memakai kode commit bersifat permanen, jadi aplikasi tidak berubah tanpa sengaja.

```js
const m = await import('https://cdn.jsdelivr.net/gh/savsav95/motion-widget@<KODE-COMMIT>/motion-widget.js');
// Disarankan (AI Studio): berikan pemanggil Gemini milik aplikasi
const stop = m.mount(document.getElementById('motion-root'), {
  generate: async ({ system, user, model }) => '...teks JSON balasan Gemini...',
});
// Tanpa `generate`, widget menampilkan kolom API key dan memanggil Gemini langsung.
// stop() untuk melepas widget
```

- `mount(el, opts?)`: memasang widget ke elemen, mengembalikan fungsi untuk melepasnya. Opsi: `generate`, `apiKey`, `defaultModel`
- `unmount(el)`: melepas widget dari elemen
- `version`: versi widget

Widget membawa React sendiri dan tidak butuh dependensi lain. Bila `generate` diberikan, widget memakai koneksi Gemini milik aplikasi. Bila tidak, pengguna mengisi API key sendiri, dan key itu hanya disimpan di browser pengguna.

## Isi pustaka

10 tokoh, 17 pose, 12 ekspresi, 32 latar, 12 lapisan depan, dan 128 benda (keuangan, sejarah, monumen, mitos, horor, kesehatan, alam, umum).
Kamera, transisi, dan 16 SFX sudah tertanam di dalam widget.

## Lisensi SFX

- uisfx (CC0 1.0)
- sintesis buatan sendiri
