# motion-widget

Widget fitur **Motion** untuk aplikasi CineDigital Studio: naskah + voiceover → AI menyusun adegan →
animasi motion graphic digambar di browser → MP4 siap download. Semua berjalan di perangkat pengguna.

## Cara pakai

```js
const m = await import('https://cdn.jsdelivr.net/gh/savsav95/motion-widget@v1.0.0/motion-widget.js');
const stop = m.mount(document.getElementById('motion-root')); // opsional: m.mount(el, { apiKey, defaultModel })
// stop() untuk melepas widget
```

- `mount(el, opts?)`: memasang widget ke elemen, mengembalikan fungsi untuk melepasnya
- `unmount(el)`: melepas widget dari elemen
- `version`: versi widget

Widget membawa React sendiri dan tidak butuh dependensi lain. Setiap pengguna mengisi API key Gemini miliknya sendiri, dan key itu hanya disimpan di browser pengguna.

## Isi pustaka

10 tokoh, 17 pose, 12 ekspresi, 32 latar, 12 lapisan depan, dan 128 benda (keuangan, sejarah, monumen, mitos, horor, kesehatan, alam, umum).
Kamera, transisi, dan 16 SFX sudah tertanam di dalam widget.

## Lisensi SFX

- uisfx (CC0 1.0)
- sintesis buatan sendiri
