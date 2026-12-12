# Buku Cerita HSR 4.7

Halaman info Honkai: Star Rail 4.7 berbahasa Indonesia dalam bentuk buku
cerita dua lembar terbuka: banner, event, endgame, livestream & kode
redeem, versi 4.8, dan linimasa. Dibangun dengan Vite + React 18, daun
halaman dibalik memakai render WebGL (GPU) dengan fallback CSS bersegmen.

Situs: https://kimnaji-six.github.io/Hsr/

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev     # pengembangan
npm run build   # hasil akhir di folder dist/
```

## Struktur

- `src/data/content.json` — **seluruh isi buku** (meta, daftar bab, dan
  23 sebaran dua lembar). Refresh informasi cukup edit file ini.
  Atribut `data-countdown`, `data-start`/`data-end` (label status
  otomatis), `data-copy` (tombol salin kode), dan `data-expire`
  menggerakkan perilaku dinamis mengikuti tanggal perangkat pembaca.
- `src/components/` — `Book` (mesin buku: balik halaman, tarik jari,
  lompat bab), `Spread` (dua lembar), `PageLeaf` (daun WebGL + fallback),
  `SearchBar` (pencarian + filter status), `TocPanel` (daftar isi),
  `Countdown` (penyegar hitung mundur/status tiap detik).
- `src/lib/` — `dynamic.js` (hitung mundur & status), `snapshot.js`
  (potret lembar jadi tekstur daun WebGL).
- `src/styles/book.css` — gaya buku cerita (kertas krem, sampul burgundy,
  tipografi Playfair Display + Lora + Caveat); `app.css` pelengkapnya.
- `images-src/*.webp.b64` — gambar resmi HoYoverse disimpan sebagai teks
  base64 karena jalur push yang tersedia hanya menerima file teks.
  `scripts/decode-images.mjs` mengubahnya menjadi `public/images/*.webp`
  secara otomatis sebelum `dev`/`build` (folder hasil tidak di-commit).

## Terbit ke GitHub Pages

Workflow `.github/workflows/deploy.yml` membangun proyek dan menerbitkan
`dist/` setiap push ke `main`. Sumber Pages di Settings repo harus
diatur ke **GitHub Actions** (bukan "Deploy from a branch").

Gambar adalah artwork resmi HoYoverse untuk keperluan informasi penggemar
(fan-made, bukan situs resmi).
