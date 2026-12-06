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
- `src/styles.ts`: daftar 7 gaya visual (kartu menu, aturan prompt per gaya, tampilan subtitle, font Google), pembuat subtitle
- Peta nyata: `src/places.ts` (kamus ±300 tempat + nama negara Indonesia) → `autoMap` di validatePlan: nama tempat di kalimat/`map.focus` → kamera terbang+zoom saat disebut (`flyAt`, `keys`), pin berdenyut, perbatasan negara bergerak, zoom pelan terus (DRIFT).
- Penata adegan otomatis `src/enliven.ts` (dipanggil di generatePlanOne setelah tidyPlan, acak): kamera variatif (pan/orbit/zoom-fast/tilt-up), benda masuk/keluar (`exit`), pose baru (type, sit, jump, dance, clap, lookfar, knock), latar luas `scene.set` (2–3 adegan bersambung, tokoh berjalan antar ruang, `drawWideBg`), set interaktif `scene.stage` (house/store bertulisan/ark/cave/hut, tokoh masuk pintu), kata penekanan (`keyword` → `drawEmphasis` flat/papercut), whiteboard `wbFx` erase/line + `plan.wbZoomOut`, peta `label` benda/medali di mid-left/right, kinetic ikon sudut + `hatch`. Benda tak dikenal dicocokkan `matchProp` (props.ts) atau dibuang — tidak ada lagi ikon "?". Uji: `LIVE=7 PLAN=... node test/run.js snap ...`.
- Gaya & mesinnya: flat (`character.ts`), whiteboard (`doodle.ts` + mode rough.js di `core.ts` + `renderWhiteboard` di `motionlib.ts`: satu papan panjang, panah, kata kunci 3D; `plan.board` 'dark'/'white' lewat `setBoard`/`WBP`, default acak di generatePlan), stickman (`drawStickTube` di `stick.ts`, judul besar `drawCaption`), caveman (`drawStickPerson` cave), papercut (mode 'paper' di `core.ts`, tokoh boneka kertas bersendi di `puppet.ts`, stop-motion 12 fps), map (`map.ts` + `renderMap`; data world-atlas 110m; medali kepala = `drawTubeBust` dari `stick.ts`; `plan.mapWorld:'imaginary'` = 6 pulau khayalan A–F), kinetic (`kinetic.ts`)
- Latar khas Indonesia di `backgrounds.ts` (gang, warung, pangkalan-ojek, kos, sawah, masjid, sekolah); benda per grup di `props.ts` (termasuk monumen, purba, indonesia)

## Aturan gaya
Setiap gaya punya aturan di `STYLES[id].promptRules`. Gaya Kartun Flat mengikuti skill "motion-graphic-style-story-adegan": ilustrasi flat pastel dengan outline gelap, tanpa teks layar, satu kalimat satu adegan, jeda lihat 1–2 detik, gerak seperlunya, zoom pelan-cepat-pelan, transisi tanpa slide ke atas, SFX wajib.
Bahasa komunikasi dengan pengguna: Bahasa Indonesia, sederhana (pengguna bukan programmer).

- Tokoh pendukung: `scene.crowd` {mode walk/stand, n} → `drawCrowd` (motionlib); `scene.stage2` + `small` = dua toko berhadapan, orang berjalan dari pintu toko A ke toko B. Deteksi otomatis di enliven langkah 1b (CROWD_RE).
- Peta: bendera asli per negara di `src/flags.ts` (Eropa → bendera UE); rute `convoy` (soldier/ship/tank/horse) + `style` (dash/solid/dots/double), jalur melengkung, mulai dari dalam perbatasan negara asal (`countryAt`).
- Cek kecocokan topik–gaya: Gemini mengisi `fit` (ok/weak + saran gaya), `cleanFit` di `director.ts`, peringatan kuning di `MotionFeature.tsx`.
- Adegan interaktif `src/interact.ts`: `scene.interact {action:'inject', phase: before|during|after|through|all, callouts:[{word, at: tool|target|inner|after}]}` (flat & papercut). `drawScene` menggambar adegan khusus (lengan + jarum suntik bersarung tangan, tembus pandang, cairan, darah/memar); waktu adegan dipetakan ke "waktu cerita" (`storyTime`) supaya fase bersambung antar kalimat (transisi 'cut'). Garis penekanan: `drawCalloutWords` menggambar label kata sendiri (kotak kuning melayang di dekat benda, di atas area subtitle) + garis dari titik benda ke label; muncul saat kata diucapkan (`wordTime` dari subtitle, atau awal adegan bila subtitle mati). Subtitle tidak diberi tanda. Deteksi otomatis di enliven langkah 7 (`autoInteract`: INJECT_RE/PIERCE_RE/AFTER_RE, SFX `interactSfx`). Aturan Gemini di `buildSystemPrompt` (ADEGAN INTERAKTIF). Contoh: `examples/plan-suntik.json` / `-h.json`. Purwarupa asli ada di cabang `proto-interaksi`.
- Kerangka aksi interaktif `src/actions/`: `kit.ts` (tipe `ActionDef`, IMPACT=4.72, alat bersama: roomBg, drawForearm, lens tembus pandang, burst, pain, smoke). Satu file per aksi: inject (suntik), cut (iris pisau), hit (pukul/memar), swallow (telan obat), break (gelas pecah), pour (tuang air; `spill` bila tumpah, via `tune`), burn (korek → api → arang/abu), give (tokoh A memberi benda ke B; `object`/`from`/`to`). Daftar di `ACTIONS` (`interact.ts`). Tiap aksi punya regex trigger/event/after/join (deteksi fase per kalimat), `calls` (kata → titik garis penunjuk), `sfx` per waktu cerita, `cam`. Kalimat sebelumnya yang menyebut bendanya ikut jadi fase "before"; fase sama/berlanjut (during→through, through→after) memakai `cont` supaya tidak mengulang. Uji: `LIVE=7 PLAN=../examples/plan-aksi-<aksi>.json node test/run.js snap 2,5,8`.
- Tokoh baru (flat): youngman/youngwoman (±20 th, `young` mata berkilau, kaos/hoodie, rambut quiff/wavy), toddler (`head` besar), baby (`baby` duduk, `drawBaby`). `Actor.carry` 'baby'|'toddler' → pose gendong (`drawCarried`, bedong/balita di pinggang). Gaya lain: dipetakan ke man/woman/kid di validatePlan. Otomatis di enliven `flatPeople`: naskah keluarga muda/parenting/mahasiswa (YOUNG_RE) → man/woman jadi versi muda; bayi/menimang → carry baby; menggendong anak → carry toddler; balita → toddler ditambahkan.
- Efek ekspresi `src/emote.ts` (flat): steam, cry, bomb, anger, sweat, love, idea, question, shock, zzz, gloom, dizzy, sparkle. `Actor.emote/emoteAt`, event `emote`, `CrowdSpec.emote` (tokoh pendukung). Dipilih dari kalimat (`EMOTE_RULES`/`emoteFor`) di `flatPeople`, ekspresi wajah & pose ikut (`EMOTE_EXPR`). Uji: `examples/plan-tokoh-baru.json`, `plan-keluarga-muda.json`.
- Pintu realistis (flat, house/store): `StageSpec.mode` 'enter'|'exit'; `doorGeom`/`doorState`/`drawRealDoor` (daun pintu berputar di engsel, gagang tuas turun, ruang dalam gelap + cahaya lampu). Masuk: jalan ke pintu → tangan meraih gagang → pintu terbuka → masuk (terpotong kusen, menggelap) → pintu menutup. Keluar: pintu terbuka → tokoh muncul dari gelap → pintu menutup → berjalan pergi. Deteksi EXIT_RE/ENTER_RE di enliven langkah 1 (+SFX). Uji: `examples/plan-pintu.json`.
