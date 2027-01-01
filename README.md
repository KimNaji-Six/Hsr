# Info HSR 4.8 — Dashboard

Halaman info Honkai: Star Rail 4.8 berbahasa Indonesia dalam bentuk
dashboard ringan multi-halaman: Beranda hanya ringkasan (prioritas
minggu ini, kode redeem + hitung mundur, tenggat terdekat, pintasan
kategori), konten lengkap per kategori di halaman sendiri lewat
routing hash — `#/patch`, `#/banner`, `#/endgame`, `#/event`,
`#/livestream`, `#/versi-4-8`, `#/linimasa` — sehingga URL bisa
dibagikan/di-refresh dan tombol kembali browser bekerja. Pencarian
global menemukan entri di kategori mana pun lalu melompat ke halaman
+ entri itu; filter status bekerja di dalam tiap halaman kategori.
Beranda punya panel **Fokus Hari Ini** (tenggat berakhir/mulai ≤7 hari
dan kode yang belum hangus, diringkas dari tanggal di `content.json`),
bilah progres periode di hero versi dan tiap kartu banner/event/
endgame, serta chip karakter berwarna menurut elemen. Situs ini juga
**PWA ringan**: bisa dipasang di layar utama HP (`public/manifest.webmanifest`
+ `public/sw.js`; HTML network-first supaya konten tidak terkunci,
aset ber-hash cache-first).
Dibangun dengan Vite + React 18.
Penyajian gambar+teks bergaya **banner gacha** seperti layar Warp
dalam game: artwork karakter besar dominan dengan teks di atas
gradien gelap, bintang kelangkaan ★★★★★ emas, chip elemen/path
berwarna elemen, pita Rate Up/Akan Datang, hitung mundur besar,
barisan potret karakter rate-up yang bisa diketuk, dan tile event/
endgame ber-artwork lebar; penjelasan panjang di balik tombol
"Lihat detail" supaya permukaan bersih seperti UI game. Entri
`content.json` diparsing jadi data terstruktur di `src/App.jsx`
(`parseBlocks`/`GachaEntry`) — format file isi tidak berubah.
Desain memakai skill UI/UX Pro Max (pola Feature-Rich Showcase, gaya
Minimalism & Swiss berperforma rendah, palet gaming gelap neon ungu +
rose, tipografi Be Vietnam Pro + Playfair Display — lihat `index.html`;
beberapa blok CSS lama masih menyebut Russo One/Chakra Petch dan jatuh ke
font sistem, lihat bagian "Sisa desain lama" di bawah). Konsep buku cerita
sebelumnya dibuang atas perintah pemilik repo (12 Des 2026) karena
berat di PC maupun HP.

Setiap rute memperbarui `<title>`, deskripsi, `canonical`, dan kartu
pratinjau tautan (Open Graph/Twitter) lewat `src/lib/seo.js`. Nilai
bawaan yang sama juga ditulis statis di `index.html` supaya perayap dan
pembaca pratinjau yang tidak menjalankan JS tetap mendapat judul,
deskripsi, dan gambar. `public/robots.txt` + `public/sitemap.xml`
mendaftarkan situs ke mesin pencari.

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev     # pengembangan
npm run build   # hasil akhir di folder dist/
```

## Struktur

- `src/data/content.json` — **seluruh isi halaman** (meta, daftar bab,
  dan potongan HTML per bab). Refresh informasi cukup edit file ini;
  formatnya jangan diubah, dashboard membaca file yang sama.
  Atribut `data-countdown`, `data-start`/`data-end` (label status
  otomatis), `data-copy` (tombol salin kode), dan `data-expire`
  menggerakkan perilaku dinamis mengikuti tanggal perangkat pembaca.
- `src/App.jsx` — seluruh dashboard multi-halaman (routing hash,
  Beranda ringkasan, halaman per kategori, pencarian global + lompat
  ke entri, filter status per halaman, salin kode).
- `src/lib/dynamic.js` — hitung mundur & label status otomatis.
- `src/styles/dashboard.css` — gaya dashboard.
- File lama era buku (`src/components/*`, `src/lib/snapshot.js`,
  `src/styles/book.css`, `src/styles/app.css`) tinggal stub kosong
  karena jalur push tidak bisa menghapus file.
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

## Catatan: file workflow harus ditambahkan manual sekali

GitHub App yang dipakai untuk push tidak punya izin *workflows*, jadi
`.github/workflows/deploy.yml` tidak bisa ikut ter-push otomatis.
Isinya sudah disiapkan di `docs/deploy-workflow.yml`. Sekali saja:

1. Buka repo di GitHub → **Add file → Create new file**.
2. Nama file: `.github/workflows/deploy.yml`
3. Salin seluruh isi `docs/deploy-workflow.yml`, tempel, lalu **Commit**.
4. **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Setelah itu workflow jalan sendiri setiap push ke `main`, dan
`docs/deploy-workflow.yml` boleh dihapus.

> Deploy: GitHub Actions (`.github/workflows/deploy.yml`) build + publish ke GitHub Pages setiap push ke `main`.

> Banner gacha: ketuk potret karakter untuk mengganti artwork banner; kartu Light Cone pendamping tampil di banner terkait. Tombol redeem membuka panel kode livestream terbaru. Artwork banner tersedia varian 800/1280px (srcset) supaya tidak buram.
