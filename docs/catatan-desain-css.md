# Catatan desain CSS

Dipindahkan otomatis dari `src/styles/dashboard.css` oleh
`scripts/prune-css.mjs` supaya tidak ikut terkirim ke pembaca.
Urutannya mengikuti posisi aslinya di berkas.

## 1. global

/* Dashboard HSR multi-halaman — design system UI/UX Pro Max:
   pola Feature-Rich Showcase, gaya Minimalism & Swiss (performa rendah)
   dalam palet gaming gelap neon ungu + rose.
   Russo One (judul) + Chakra Petch (isi). Tanpa efek mahal yang
   berjalan terus: tidak ada backdrop-filter, animasi tak henti,
   atau bayangan berlapis besar. */

## 2. global

/* ---------- gaya banner gacha ----------
   Penyajian seperti layar Warp/event dalam game: artwork besar jadi
   pusat, teks di atas gradien gelap, bintang kelangkaan emas, chip
   elemen/path, pita Rate Up, potret karakter rate-up. Tetap ringan:
   tanpa backdrop-filter, tanpa animasi per-frame. */

## 3. global

/* ---------- modern & nyaman (palet slate lembut) ----------
   Generator skill memberi neon ungu+rose yang sama; pemilik minta lebih
   nyaman, jadi dipakai slate biru-abu lembut + indigo tenang +
   amber hangat. Kontras teks utama 15,4:1, muted 9,2:1 di latar. */

## 4. global

/* ---------- fluid: tidak ada ukuran fixed untuk HP ----------
   Arahan pemilik: "ukuran layar buat hp jangan fixed" + teks HP tidak
   beraturan/tidak lengkap. Semua lebar memakai persen/vw dengan
   batas maks, tipografi clamp() diskalakan viewport, grid
   minmax/auto-fit, gambar aspect-ratio + object-fit, spasi
   diskalakan. Di HP teks banner TIDAK lagi menimpa artwork:
   artwork jadi pita atas, judul/chip/tanggal di bawahnya di atas
   latar solid — selalu utuh dan terbaca di lebar berapa pun. */

## 5. global

/* ---------- tema cyberpunk (13 Des 2026) ----------
   Arahan pemilik: tema cyberpunk; tampilan sebelumnya (slate lembut)
   dibackup di ~/workspace/hsr-react-backup-2026-12-13/.
   Dasar skill UI/UX Pro Max: gaya Cyberpunk UI + HUD/FUI —
   neon cyan/magenta di latar gelap, sudut terpotong (chamfer),
   chip HUD, Orbitron (judul) + Chakra Petch (isi).
   Neon hanya aksen: permukaan tetap gelap pekat supaya nyaman,
   teks HP tetap di atas latar solid, glow box-shadow statis
   (tanpa animasi filter/per-frame). Kontras terukur di latar
   #070a12: teks 17,9:1, muted 9,3:1, cyan 11,3:1, magenta 5,7:1. */

## 6. global

/* ---------- hiasan background HSR: rel bintang, rasi, stiker ----------
   Lapisan tetap di belakang konten (z-index 0), tidak menerima klik.
   Gerak melayang transform saja; mati saat prefers-reduced-motion. */

## 7. global

/* ---------- menu berhias + animasi lucu saat dipencet ----------
   Ikon SVG inline per kategori dengan aksen neon sendiri; stiker
   Pom-Pom/Eous memantul keluar dari tombol (overlay fixed,
   pointer-events none, 650 ms, transform/opacity saja). */

## 8. global

/* ---------- background lebih rapat: nebula, bintang, stiker mini ----------
   Arahan pemilik: background jangan terasa kosong, tapi jangan
   menutupi. Semua lapisan tetap di belakang konten (z-index 0,
   pointer-events none); kartu/teks solid di atasnya tidak berubah
   kontrasnya. Pola CSS/SVG inline + stiker aset lama terkompresi. */

## 9. global

/* ---------- keterbacaan status berakhir (keluhan pemilik 13 Des) ----------
   "tulisan sudah lewat atau berakhir tidak terbaca jelas".
   Akar masalah: badge status berlatar tembus pandang (b-done tanpa
   bingkai sama sekali) sehingga tenggelam di atas artwork terang
   (kontras terukur 1,66:1), baris tenggat lewat kena opacity 0,55
   (teks muted efektif 3,47:1), kode hangus opacity 0,5–0,55
   (3,39–4,31:1). Perbaikan: semua badge status berlatar pekat
   dengan teks terang + bingkai neon (kontras ≥9:1), status
   berakhir dibedakan warna perak baja + tanda ✓, bukan dengan
   meredupkan teks. Tidak ada opacity pada teks status lagi. */

## 10. global

/* ---------- perbaikan kritik 15 poin (13 Des 2026) ----------
   Urutan: pencarian/filter/eyebrow, aturan status, HP (header,
   petunjuk geser, target sentuh, info mendesak, potret, tanggal),
   desktop/visual (label, dekorasi, hero, Beranda ringkas). */

## 11. global

/* dekorasi samping tidak terpotong / tidak menimpa menu dan konten
   (kritik #13): stiker besar hanya utuh di margin lebar ≥1500px;
   di bawah itu mengecil masuk margin, caption disembunyikan
   supaya tidak ada label terpotong */

## 12. global

/* ---------- sisa kritik: cek ulang 13 Des 20:39 WIB ----------
   10/15 sudah beres; bagian ini hanya membereskan #13, #14
   (desktop), #6, #9, #10-sisa (HP), dan #15 (pengulangan +
   kekosongan hasil pencarian). Yang sudah beres tidak disentuh. */

## 13. global

/* #13 dekorasi samping tuntas di semua lebar desktop.
   Terukur sebelum: 1024px semua stiker terpotong tepi layar dan
   menimpa konten (konten selebar layar, margin 0); 1280-1440px
   stiker menempel tepi layar (x=2..98) jauh dari konten sehingga
   terbaca terpotong. Sekarang stiker hanya tampil bila margin
   samping cukup untuk utuh di dalamnya, ukurannya mengikuti
   lebar margin, dan posisinya menempel ke sisi konten (bukan
   tepi layar). Di lebar tanpa margin, stiker + glif tepi hilang
   dan background dihidupkan nebula/bintang/rel/peta yang aman. */

## 14. global

/* #14 hero desktop: artwork jadi panel kanan, teks di zona gelap.
   Sebelum: artwork menutup seluruh hero dan di-crop ke kanan
   (84%), wajah karakter utama terpotong di belakang blok teks,
   subtitle/tag duduk di atas artwork ramai. Sekarang artwork
   hanya panel kanan 64% dengan wajah di kanan-tengah panel,
   gradasi gelap pekat menutup seluruh blok teks di kiri, dan
   lebar blok teks dibatasi supaya tidak masuk zona wajah. */

## 15. global

/* #6 + #9 HP: header ringkas, tombol redeem utuh di dalam layar
   saat header menyusut (sebelum: jarak tepi kanan hanya 5px di
   360px dan sudutnya terbaca terpotong), dan kode redeem +
   hitung mundur masuk layar pertama 390x844 (sebelum: bawah
   kotak kode 895px; artwork dipendekkan, jarak hero dirapatkan,
   tombol kode 2 per baris bukan 3 tumpuk). */

## 16. global

/* ---------- judul tidak menutupi pita/badge (13 Des, "semuanya") ----------
   Akar masalah (tangkapan layar pemilik, tile Endgame desktop):
   .gacha-art tingginya tetap (tile 240px), baris pita+badge
   absolut di atas, kepala judul absolut di bawah — judul 4 baris
   (Apocalyptic Shadow, Memory of Chaos) tumbuh ke atas menutupi
   pita ENDGAME dan badge status (gap terukur -9px di 1280-1920px).
   Perbaikan akarnya, berlaku semua kartu banner/tile di semua
   halaman: baris atas dan kepala judul mengalir (flex kolom) di
   dalam artwork, artwork memanjang mengikuti isi (min-height,
   bukan height tetap), gambar+gradasi tetap absolut menutup
   seluruhnya. Judul sepanjang apa pun mendorong artwork lebih
   tinggi, tidak pernah menabrak baris atas; jarak minimum
   baris atas ke judul = padding kepala. Di HP tata letak lama
   dipertahankan (artwork pita atas, teks di bawahnya latar
   solid) karena di sana judul memang tidak bisa menutupi. */

## 17. global

/* pola yang sama di kartu kategori dan potret karakter: nama/label
   mengalir di bawah artwork (flex), bukan absolut menempel bawah,
   jadi label panjang memanjangkan kartu, tidak meluber ke atas
   menutupi judul bagian / keluar kartu. Terukur sebelum: nama
   "Banner / Warp" di kartu kategori hasil pencarian HP menimpa
   judul "Jelajahi kategori" 6-8px. */

## 18. global

/* ---------- gambar tajam, animasi terkurung, hiasan beragam ----------
   Keluhan pemilik 13 Des malam: sebagian gambar buram/terpotong,
   animasi klik karakter lewat dari kotak menembus kotak hitam,
   hiasan monoton. Perbaikan:
   1) .gacha-art overflow hidden + panel hero dibungkus clip:
      animasi scale artwork terkurung di kotaknya.
   2) Potret banner desktop dibatasi 168px (sebelum sampai 319px
      dari thumbnail 360px = buram 2,1x), srcset 360/800.
   3) Infografis potret ditampilkan contain utuh, tidak di-crop
      paksa jadi landscape buram.
   4) Dekorasi: set stiker chibi berganti per halaman, bingkai
      polaroid/tiket/lencana/chat/HUD/polos, ikon item HSR. */

## 19. global

/* ---------- potret duo landscape tidak terpotong (13 Des 22:19) ----------
   Keluhan pemilik: potret "Yao Guang & Sparxie" masih terpotong.
   Artwork-nya landscape 16:9 dua panel berdampingan, tapi kotak
   potret tegak 3/4 + object-fit cover hanya menampilkan ~42%
   lebarnya — kedua karakter kepotong kiri-kanan (desktop
   168x224; di HP malah 322x429 memanjang karena sendirian di
   barisnya). Perbaikan: potret duo (kelas .portrait-wide dari
   penanda wide di CHARACTERS) memakai kotak lebar mengikuti
   rasio artwork dan gambar ditampilkan contain UTUH di atas
   latar gradasi cyberpunk, jadi tidak ada bagian yang terpotong.
   Di HP kotaknya selebar baris (rasio 16/9 persis, tanpa
   letterbox); di desktop selebar dua kolom potret (348px,
   tinggi 224px sama dengan potret tegak di sebelahnya,
   letterbox gradasi ~14px atas-bawah). */

## 20. global

/* ---------- Seputar Info: dokumen blog (arahan pemilik 14 Des 2026) ----------
   Formatnya sengaja BEDA dari menu lain: bukan tile/kartu gacha,
   melainkan satu lembar kertas terang huruf serif dengan masthead,
   daftar isi, tulisan mengalir, tabel harga, dan daftar sumber
   bertautan di akhir tiap tulisan. Isinya kabar resmi yang belum
   tercantum di halaman lain. */

## 21. global

/* ---------- Perapian Seputar Info + Code Redeem Terbaru (pemilik 14 Des 2026) ----------
   Masalah screenshot pemilik: kertas blog hanya membungkus masthead +
   daftar isi, kesembilan tulisan tumpah ke latar gelap, kotak
   sumber abu-abu tembus pandang, dekorasi menimpa teks. Perbaikan:
   seluruh isi seksi blog jadi SATU kertas terang utuh (section-body
   adalah kertasnya; .blog-sheet di dalamnya dinetralkan), blok
   sumber/tabel solid terbaca, dekorasi ditenangkan di rute ini,
   kepala halaman sejajar lebar kertas. Isi tulisan tidak berubah. */

## 22. global

/* ---------- Panel Code Redeem Terbaru di bawah bar menu (pemilik 14 Des 2026) ----------
   Screenshot pemilik: tepi atas panel tertutup bar menu navigasi
   lengket, judul kepotong. Penyebab: overlay panel dirender di
   dalam <main> (position:relative; z-index:1), jadi z-index:80
   overlay terkurung di bawah .sticky-head (z-index:50); panel
   yang rata tengah/bawah dan lebih tinggi dari sisa layar naik
   sampai ke bawah bar menu. Perbaikan sama seperti ruang: overlay
   mulai tepat di bawah header lengket memakai --sticky-head-h
   (tinggi header aktual, diisi ResizeObserver di App.jsx), panel
   rata atas dengan max-height sisa layar dan gulir internal bila
   isinya lebih tinggi. Tetap pas saat header HP menyusut, layar
   diputar, atau ukuran berubah. Isi panel tidak berubah. */

## 23. global

/* Tampilan HP konsisten (pemilik 15 Des 2026): header tidak lagi
   berubah tinggi saat scroll. Sebelumnya topbar 102px di 390px
   dan 152px di 360px menyusut jadi 52px saat scroll, seluruh
   isi halaman meloncat naik 50-100px dan letaknya terasa
   berubah-ubah. Sekarang topbar HP selalu satu baris ringkas
   (brand + ikon cari + redeem); kotak cari tampil sebagai
   panel melayang di bawah header, tidak mendorong isi. */

## 24. global

/* Menu HP tidak terpotong (pemilik 15 Des 2026): sebelumnya bar menu
   bergulir menyamping, hanya 2,5 menu terlihat dan sisanya
   terpotong sampai harus zoom out. Sekarang kesembilan menu
   tampil semua dalam grid 5 kolom x 2 baris ikon+label pendek,
   dan bilah atas diberi ruang napas: tombol redeem cukup
   "Redeem" di HP, brand dan jarak lebih lega. */

## 25. global

/* Bagian atas dibedakan warnanya dari isi (pemilik 15 Des 2026):
   header lengket sebelumnya tembus pandang 90% + blur, jadi teks
   isi yang lewat di bawahnya terlihat menabrak menu saat scroll.
   Sekarang header solid biru-navy terang dengan garis bawah cyan
   tegas dan bayangan dalam; isi lewat di bawahnya tertutup
   bersih, batas atas dan isi langsung terbaca. */

## 26. global

/* Menu HP diperkecil + panah pemuncul semua menu (pemilik 15 Des
   2026): keadaan tertutup hanya satu baris 5 menu pertama,
   di bawahnya bilah panah "Semua menu"; diketuk, kesembilan
   menu muncul grid 5x2 dan panahnya berputar jadi "Tutup menu".
   Desktop tidak berubah, tombol panah disembunyikan. */

## 27. global

/* ---------- tema 4.8 "Traveler from the Film Reel" (pemilik 23 Des 2026) ----------
   Serasi versi kolaborasi HSR x Zenless Zone Zero, sama dengan ruang:
   latar teal pekat, merah premiere Astra Yao + emas piringan hitam,
   biru es Ellen Joe, teks ivory. Judul serif poster Playfair Display,
   teks Be Vietnam Pro. Hero/kartu banner berbingkai film perforasi,
   potret polaroid, pita Rate Up merah, tab/tombol pil tiket, kode
   redeem tiket emas, header HP merah karpet premiere, stiker polaroid,
   Seputar Info buklet program ivory hangat. Hanya tampilan: isi, menu,
   tenggat, label status, panel redeem, dan fallbackArt tidak berubah. */

## 28. global

/* ---------- keterbacaan tema 4.8 (pemilik 23 Des 2026) ----------
   pemilik: tema bagus, tapi membaca isinya melelahkan. Sama dengan ruang:
   kontras ivory-di-teal dilembutkan, teks lebih besar dan renggang,
   judul kecil tegak Be Vietnam Pro (serif poster Playfair hanya judul
   besar), aksen dibatasi (emas utama; merah premiere hanya tab aktif,
   pita Rate Up, dan fokus), ikon menu diseragamkan, spark dihilangkan,
   dekorasi latar diredupkan dan berhenti melayang, bingkai film
   ditipiskan, Seputar Info buklet lebih tenang. Identitas 4.8 tetap:
   teal-merah-emas, bingkai film berlubang, potret polaroid, tiket
   emas, header HP karpet merah dilembutkan. Isi/menu/banner/tenggat/
   label/panel Code Redeem Terbaru dan fallbackArt tidak berubah. */

## 29. global

/* ---------- penyampaian isi: jawaban dulu (pemilik 23 Des 2026) ----------
   Lelahnya bukan warna, tapi isi tidak tersampaikan. Sama dengan
   ruang: fakta banner tepat di bawah judul hero, panel "Baca ini
   dulu" di Beranda, panel "Inti halaman" di tiap kategori,
   ringkasan "Intinya" + tenggat/hadiah menonjol di muka kartu,
   detail lengkap lapisan kedua, duplikasi (Fokus Hari Ini,
   chip/bintang hero, bilah progres) disembunyikan, kategori jadi
   indeks teks. Tema 4.8 + keterbacaan tetap. */

## 30. global

/* ---------- tampilan profesional editorial (pemilik 23 Des 2026) ----------
   pemilik: "Buat lebih profesional". Sama dengan ruang: lepas stiker/
   rel/glif latar, bingkai film berlubang, polaroid ivory, pil tiket,
   gradien tombol, bayangan besar, dan animasi main-main menu.
   Gantinya sistem editorial tenang: header dan tab datar satu warna
   (termasuk HP, tanpa karpet merah), kartu seragam bergaris 1px
   radius kecil, serif hanya judul besar, label status kecil rapi,
   potret karakter berlabel gelap, panel program ivory seperti
   dokumen. Identitas 4.8 tetap lewat teal pekat, emas redup, merah
   seperlunya, artwork resmi. Isi jawaban-dulu, menu, tenggat,
   label, panel Code Redeem Terbaru, dan fallbackArt tidak berubah. */
