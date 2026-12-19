# BUILD_NOTES — POS UDARA NUSANTARA

Permainan terbang chase-view di canvas 1280×720: pesawat pos kayu Si Kunang
mengantar surat lewat cincin emas di enam pulau Nusantara saat senja, lalu
mendarat di Makassar. Semua seni prosedural, suara WebAudio tersintesis,
tanpa aset dan tanpa jaringan; rute berbenih (`?seed=`, bawaan 7).

## Struktur

- `game/src/config.js` — rute, konstanta fisika, ambang cincin/pendaratan.
- `game/src/random.js` — PRNG berbenih (mulberry32) + helper.
- `game/src/world.js` — dunia murni tanpa DOM: `createWorld`, `step`,
  `autopilot`. Bot penguji di Node menerbangkan aturan yang sama.
- `game/src/render.js` — langit senja, laut, pulau, cincin, badai, burung,
  landasan, pesawat, HUD + empat dial instrumen, overlay judul/menang/kalah.
- `game/src/input.js` — keyboard (←→/AD, ↑↓/WS, Shift/Ctrl atau R/F, M,
  Enter/Space) dan kemudi tahan-mouse.
- `game/src/audio.js` — dengung prop mengikuti kecepatan, denting cincin,
  pekik burung, jingle menang/kalah.
- `game/src/shots.js` — pementasan screenshot memainkan aturan asli dengan
  autopilot: play (jarak 260, 2 surat), title, win (sentuh landasan),
  loss (menukik ke laut).
- `main.ts` — preflight shots.json ↔ screenshots/ dua arah, cap ukuran,
  whitelist query adegan, modul rujukan ada di bawah game/; menyalin
  game/ + screenshots/ ke `$MAKEFUN_OUTPUT_DIR` (bawaan `/output`) dan
  menulis dossier lewat `vendor/makefun-game.ts`. Direktori keluaran tidak
  pernah dihapus (mount grader milik root) — hanya isinya dibersihkan,
  lalu izin diseragamkan 0755/0644 dan dossier 0644.

## Aturan ringkas

6 cincin (satu per pulau, jarak 100/200/…/600), perlu ≥4 surat. Kecepatan
34–98 kt, stall di bawah 42 kt, bensin dan cahaya senja 210 detik menguras.
Cincin kena bila |x−cincin.x| ≤ 0,24 dan |alt−cincin.alt| ≤ 12 saat jaraknya
terlewati; skor 200 + bonus tengah sampai 150. Menang: mendarat di jarak
670 dengan |x| ≤ 0,34, alt ≤ 14, kecepatan ≤ 58 kt, surat ≥4; bonus akhir
dari sisa bensin, cahaya, dan surat. 7 sel badai mendorong menyamping,
6 kawanan burung memangkas 16 kt bila tertabrak, angin menyamping berayun.

## Verifikasi

- Sapuan bot 300 seed (di luar repo): bot bersih 100% menang, 5,99 surat,
  sisa bensin ±28%; bot terlambat+berisik tetap di pita target rancangan.
- Playtest Chromium headless dengan mouse/keyboard asli: judul → lepas
  landas → roll/pitch/gas menggerakkan pesawat → jarak maju → bisu;
  0 error halaman/konsol/jaringan.
- `main.ts` dua kali jalan menghasilkan dossier byte-identik; uji gaya
  grader (salinan read-only, cwd `/`, keluaran basi) keluar 0.
- 4 screenshot 1280×720 JPEG di bawah cap 262.144 byte, diperiksa visual:
  sampul menampilkan cincin + pesawat + HUD sekaligus.
