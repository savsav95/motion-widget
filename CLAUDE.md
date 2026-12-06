# motion-widget — catatan kerja untuk Claude

Repositori ini berisi fitur **Motion** untuk aplikasi CineDigital Studio milik pengguna (dibuat di Google AI Studio).
Aplikasi memuat file `motion-widget.js` dari jsDelivr, dengan URL yang dikunci ke kode commit:
`https://cdn.jsdelivr.net/gh/savsav95/motion-widget@<COMMIT>/motion-widget.js`
Aplikasi memanggil `mount(el, { generate, tts })`. `generate` (teks) dan `tts` (suara, API key pengguna) adalah pemanggil Gemini milik aplikasi, karena pratinjau AI Studio menolak panggilan Gemini langsung. `tts` mengembalikan audio base64 (PCM 24 kHz/WAV), Blob, atau ArrayBuffer; diubah di `toAudioBlob`.

## Alur update (pengguna hanya prompting di AI Studio)
1. Ubah kode di `src/` (aset, aturan, prompt) atau `widget/`.
2. `npm install`, lalu `npm run typecheck`, lalu `npm run build` (menghasilkan `motion-widget.js` di akar repo).
3. Cek visual: `npm run test:bundle`, `npm run serve`, lalu jalankan `test/*shot.js` dengan Playwright dan lihat gambar hasilnya. Untuk render penuh, pakai `test/run.js` (contoh rencana ada di `examples/`).
4. Commit dan push ke `main`. Tag diblokir oleh proxy sesi, jadi pakai kode commit.
5. Beri pengguna kalimat untuk ditempel ke chat AI Studio: "ganti WIDGET_URL menjadi https://cdn.jsdelivr.net/gh/savsav95/motion-widget@<COMMIT_BARU>/motion-widget.js".

## Struktur
- `src/core.ts`: palet dan alat gambar (outline, bayangan, sorotan)
- `src/character.ts`: tokoh, pose, ekspresi
- `src/backgrounds.ts`: latar dan lapisan depan
- `src/props.ts`: benda per topik (umum, keuangan, sejarah, monumen, mitos, horor, kesehatan, alam)
- `src/motionlib.ts`: mesin adegan, slot posisi, kamera, transisi, validatePlan, autoSfx
- `src/director.ts`: penyelaras naskah↔VO, prompt Gemini (dibangun dari daftar aset), generatePlan, tidyPlan
- `src/exporter.ts`: mixing audio dan ekspor MP4 (mediabunny/WebCodecs)
- `src/sfx-data.ts`: SFX base64 (sumber MP3 ada di `sfx/`)
- `src/writer.ts`: ide → naskah (prompt per gaya), suara Gemini TTS (VOICES, STYLE_VOICE); naskah panjang dipecah per ±140 kata (`splitForTts`) lalu disambung (`concatAudio`).
- Video panjang (maks. 3 menit, `MAX_SEC` di MotionFeature): `generatePlan` memecah kalimat per ±55 dtk, memanggil Gemini per bagian, menggeser waktu (`shiftTimes`) lalu menyambung. Whiteboard hanya menggambar area papan yang terlihat. Bitrate sedang bila durasi > 70 dtk.
- `src/MotionFeature.tsx`: UI React (tema gelap navy senada aplikasi; tab "Dari Ide" / "Naskah & Suara Sendiri"). `widget/widget.tsx`: pembungkus mount/unmount.
- `src/styles.ts`: daftar 8 gaya visual (kartu menu, aturan prompt per gaya, tampilan subtitle, font Google), pembuat subtitle
- Peta nyata: `src/places.ts` (kamus ±300 tempat + nama negara Indonesia) → `autoMap` di validatePlan: nama tempat di kalimat/`map.focus` → kamera terbang+zoom saat disebut (`flyAt`, `keys`), pin berdenyut, perbatasan negara bergerak, zoom pelan terus (DRIFT).
- Penata adegan otomatis `src/enliven.ts` (dipanggil di generatePlanOne setelah tidyPlan, acak): kamera variatif (pan/orbit/zoom-fast/tilt-up), benda masuk/keluar (`exit`), pose baru (type, sit, jump, dance, clap, lookfar, knock), latar luas `scene.set` (2–3 adegan bersambung, tokoh berjalan antar ruang, `drawWideBg`), set interaktif `scene.stage` (house/store bertulisan/ark/cave/hut, tokoh masuk pintu), kata penekanan (`keyword` → `drawEmphasis` flat/papercut), whiteboard `wbFx` erase/line + `plan.wbZoomOut`, peta `label` benda/medali di mid-left/right, kinetic ikon sudut + `hatch`. Benda tak dikenal dicocokkan `matchProp` (props.ts) atau dibuang — tidak ada lagi ikon "?". Uji: `LIVE=7 PLAN=... node test/run.js snap ...`.
- Gaya & mesinnya: flat (`character.ts`), whiteboard (`doodle.ts` + mode rough.js di `core.ts` + `renderWhiteboard` di `motionlib.ts`: satu papan panjang, panah, kata kunci 3D; `plan.board` 'dark'/'white' lewat `setBoard`/`WBP`, default acak di generatePlan), stickman (`drawStickTube` di `stick.ts`, judul besar `drawCaption`), caveman (`drawStickPerson` cave), papercut (mode 'paper' di `core.ts`, tokoh boneka kertas bersendi di `puppet.ts`, stop-motion 12 fps), map (`map.ts` + `renderMap`; data world-atlas 110m; medali kepala = `drawTubeBust` dari `stick.ts`; `plan.mapWorld:'imaginary'` = 6 pulau khayalan A–F), kinetic (`kinetic.ts`)
- Latar khas Indonesia di `backgrounds.ts` (gang, warung, pangkalan-ojek, kos, sawah, masjid, sekolah); benda per grup di `props.ts` (termasuk monumen, purba, indonesia)

## Aturan gaya
Setiap gaya punya aturan di `STYLES[id].promptRules`. Gaya Kartun Flat mengikuti skill "motion-graphic-style-story-adegan": ilustrasi flat pastel dengan outline gelap, tanpa teks layar, satu kalimat satu adegan, jeda lihat 1–2 detik, gerak seperlunya, zoom pelan-cepat-pelan, transisi tanpa slide ke atas, SFX wajib.
Bahasa komunikasi dengan pengguna: Bahasa Indonesia, sederhana (pengguna bukan programmer).

- Tokoh pendukung: `scene.crowd` {mode walk/stand, n} → `drawCrowd` (motionlib); `scene.stage2` + `small` = dua toko berhadapan, orang berjalan dari pintu toko A ke toko B. Deteksi otomatis di enliven langkah 1b (CROWD_RE).
- Peta: bendera asli per negara di `src/flags.ts` (Eropa → bendera UE); rute `convoy` (soldier/ship/tank/horse) + `style` (dash/solid/dots/double), jalur melengkung, mulai dari dalam perbatasan negara asal (`countryAt`).
- Gaya Editorial Explainer (`src/editorial.ts`, dari skill "Motion Graphics by Nalarka"): tipografi hitam tebal (Archivo Black + Inter Tight), satu aksen per adegan, layout headline/number/split/list/quote/compare, ikon cut-out bertepi putih, transisi wipe/circle/whip/scale/bars, kartu judul (`plan.title`, selama voOffset) & penutup (`plan.outro`, setelah kalimat terakhir). Pengisi otomatis `enlivenEditorial`. Musik latar sintetis + ducking di `addPad` (exporter.ts) hanya untuk gaya ini (`plan.music:'none'` mematikan).
- Cek kecocokan topik–gaya: Gemini mengisi `fit` (ok/weak + saran gaya), `cleanFit` di `director.ts`, peringatan kuning di `MotionFeature.tsx`.
- Gaya port Lemo-Opuscar (MIT, kredit di `src/lemo/LICENSE-lemo-opuscar.txt`): `src/lemo/<gaya>/` = mesin & aset demo aslinya (JANGAN pakai tokoh/latar/benda flat) + `index.ts` (sutradara: `render<Gaya>`, `clean<Gaya>`, `<gaya>Cues`). Pola umum: satu kalimat = satu adegan berisi objek `<kunci>: {shot}`; shot = jendela waktu [a,b] film demo yang diputar ulang dengan laju menyesuaikan durasi kalimat (rate dibatasi .55–1.6); kartu pembuka sampai `voOffset`, penutup setelah kalimat terakhir. Gaya: pixel-rpg (`pixel`), watercolor, neon, blueprint, dataviz (sutradara grafik sendiri; angka HANYA dari naskah, diperiksa `enlivenDataviz`), silent-film (`silent` {shot, card, cardText}; kartu judul art-deco). Tahap 2: ukiyoe (`ukiyoe`, field `ukSub`), shadow-puppet (`shadow`, `spSub`), stained-glass (`glass`), risograph (`riso`; subtitle dicetak di pelat), ink-wash (`ink`; subtitle = prasasti di ruang kosong per shot `SUBXY`), woodcut (`woodcut`; meja kayu = tekstur kode, bukan foto). Tahap 3: rubber-hose (`rubber`), crayon-book (`crayon`), papercut-red (`paperRed`), art-deco (`deco`; teks plakat/amplop diterjemahkan), cel-anime-80s (`cel`; subtitle ikut efek CRT di lapisan `ov`), urban-sketch (`sketch`; satu adegan panjang, judul = catatan tulisan tangan). Kanvas besar dibuat malas: `bigCanvas`/`sizeBig` atau bungkus `make()`/`init()` agar memori baru terpakai saat gaya dipilih. Teks demo diganti lewat objek `OVR` di film/story tiap gaya (judul, penutup); JANGAN tampilkan teks kartu akhir demo ("LemoLab × …"). Fungsi bantu bersama: `src/lemo/lib.ts`. Vertikal: potong tengah render 1920×1080, judul di atas & subtitle di bawah digambar sutradara. Jebakan: kanvas yang sudah punya konteks 2D mengembalikan null untuk `getContext('webgl2')` → buat kanvas baru untuk WebGL. Hindari demo three.js/model 3D/foto (paper-popup dilewati) dan demo bergambar AI (manga dilewati). Penyambung: `LEMO_KEY` (director), `LEMO_RULES` (enliven), STYLES/FIT_USE/STYLE_VOICE. Menu dikelompokkan lewat `STYLE_GROUPS` (styles.ts). Kunci regex non-ASCII: pakai `new RegExp('\\u....')` (bundel uji esbuild).
