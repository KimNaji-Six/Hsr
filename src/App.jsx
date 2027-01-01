import { useEffect, useMemo, useRef, useState } from 'react';
import content from './data/content.json';
import {
  refreshDynamic,
  refreshCountdowns,
  statusOf,
  fmtRemaining,
  WINDOW_MS,
} from './lib/dynamic.js';
import { applySeo, SITE_NAME, SITE_DESC } from './lib/seo.js';

// Dashboard info HSR multi-halaman — desain skill UI/UX Pro Max
// (Feature-Rich Showcase, Minimalism & Swiss, palet gaming gelap
// neon ungu + rose, Russo One + Chakra Petch).
// Beranda hanya ringkasan; konten lengkap per kategori di halaman
// sendiri lewat routing hash (#/banner, #/event, dst.) supaya URL
// bisa dibagikan/di-refresh dan tombol kembali browser bekerja.
// Isi seluruhnya dari src/data/content.json (format tidak diubah).
// Hanya halaman aktif yang dirender; gambar lazy; tidak ada kerja
// per-frame: hitung mundur hanya memperbarui teks angkanya.

const SECTION_IDS = [
  'prioritas',
  'hitung-mundur',
  'mendesak',
  'patch',
  'banner',
  'endgame',
  'event',
  'livestream',
  'next',
  'seputar-info',
  'linimasa',
  'penutup',
];

// Halaman kategori: id rute -> seksi content.json yang ditampilkan.
const PAGES = [
  { route: 'patch', icon: 'planet', accent: '#00ff9d', burst: 'march7', art: 'images/key-visual-kolaborasi-hsr-zenless.webp', label: 'Patch 4.8', short: 'Patch', sections: ['patch'], desc: 'Kolaborasi ZZZ: Ellen Joe, Astra Yao gratis via login, cerita dan area baru.' },
  { route: 'banner', icon: 'ticket', accent: '#ff2e88', burst: 'aha', art: 'images/artwork-resmi-ellen-joe-dari.webp', label: 'Banner / Warp', short: 'Banner', sections: ['banner'], desc: 'Fase 1: Ellen & Astra Yao sepanjang versi, rerun Robin • Summeretto sampai 13 Jan.' },
  { route: 'endgame', icon: 'trophy', accent: '#b388ff', burst: 'jing-yuan', art: 'images/artwork-resmi-mode-pure-fiction.webp', label: 'Endgame', short: 'Endgame', sections: ['endgame'], desc: 'MoC, Pure Fiction, Apocalyptic Shadow, Anomaly Arbitration.' },
  { route: 'event', icon: 'gift', accent: '#fcee0a', burst: 'huohuo', art: 'images/cuplikan-event-the-fluffy-movie.webp', label: 'Event', short: 'Event', sections: ['event'], desc: 'Event kolaborasi 4.8, Gift of Odyssey, dan double drop yang akan datang.' },
  { route: 'livestream', icon: 'play', accent: '#ff7ab8', burst: 'robin', art: 'images/key-visual-kolaborasi-hsr-zenless.webp', label: 'Livestream & Kode', short: 'Kode', sections: ['livestream'], desc: 'Ada kode redeem aktif terbaru; kode livestream 4.7 dan 4.8 sudah kadaluarsa — arsip tercoret, tidak bisa disalin.' },
  { route: 'versi-4-8', icon: 'rocket', accent: '#7deeff', burst: 'eous', art: 'images/splash-art-aventurine-duduk-di.webp', label: 'Fase 2 & 5.0', short: 'Fase 2', sections: ['next'], desc: 'Fase 2 Aventurine • Waveflair mulai 13 Jan, plus kabar versi 5.0.' },
  { route: 'seputar-info', icon: 'news', accent: '#69f0ae', burst: 'march7', art: 'images/key-visual-kolaborasi-hsr-zenless.webp', label: 'Seputar Info', short: 'Info', sections: ['seputar-info'], desc: 'Dokumen blog kabar resmi yang belum ada di halaman lain: kode HoYoFair, giveaway, toko 4.8, merchandise.' },
  { route: 'linimasa', icon: 'rail', accent: '#ffb454', burst: 'welt', art: 'images/map-baru-starfroster-taman-hiburan.webp', label: 'Linimasa', short: 'Linimasa', sections: ['linimasa', 'penutup'], desc: 'Seluruh jadwal versi 4.8 dari rilis 23 Des sampai berakhir 1 Feb 2027, plus catatan.' },
];

const SECTION_PAGE = {
  prioritas: '',
  'hitung-mundur': '',
  mendesak: '',
  patch: 'patch',
  banner: 'banner',
  endgame: 'endgame',
  event: 'event',
  livestream: 'livestream',
  next: 'versi-4-8',
  'seputar-info': 'seputar-info',
  linimasa: 'linimasa',
  penutup: 'linimasa',
};

// Hash lama era satu halaman (#banner, #livestream, ...) dipetakan
// ke rute halaman baru supaya tautan lama tetap bekerja.
const LEGACY_HASH = {
  patch: 'patch',
  banner: 'banner',
  endgame: 'endgame',
  event: 'event',
  livestream: 'livestream',
  next: 'versi-4-8',
  'seputar-info': 'seputar-info',
  linimasa: 'linimasa',
  mendesak: '',
  prioritas: '',
  'hitung-mundur': '',
  atas: '',
};

// ---------- penyampaian "jawaban dulu, detail sesudahnya" ----------
// pemilik 23 Des 2026: lelahnya bukan warna, tapi isi konten tidak
// tersampaikan — harus menggali sendiri mana intinya. Sama dengan
// ruang: Beranda membuka dengan fakta banner + panel "Baca ini
// dulu", tiap halaman kategori punya panel "Inti halaman", kartu
// membuka dengan ringkasan "Intinya" + tenggat/hadiah menonjol, dan
// detail lengkap jadi lapisan kedua. Fakta/tanggal sama persis
// dengan content.json; panel ini hanya mengurutkan ulang penyajian.
const READ_FIRST = [
  {
    tag: 'Klaim dulu',
    title: 'Astra Yao ★5 gratis via login',
    sub: 'Login setelah update untuk klaim + material sampai Lv. 60. Klaimnya bisa sampai akhir versi 5.0 — banner-nya hanya untuk Eidolon.',
    href: '#/event',
  },
  {
    tag: 'Baru berganti',
    title: 'Apocalyptic Shadow “Militant Celestial” sudah live',
    sub: 'Berjalan 28 Des 04:00 — 8 Feb 2027 03:59 waktu server. Buff-nya Basic ATK DMG +25% dan Elation DMG +15%, cocok untuk Ellen. Tenggat endgame berikutnya: Pure Fiction tutup 11 Jan.',
    href: '#/endgame',
  },
  {
    tag: 'Banner',
    title: 'Robin tutup 13 Jan, Aventurine mulai sesudahnya',
    sub: 'Robin • Summeretto berakhir 13 Jan 11:59 waktu server, Aventurine • Waveflair mulai 13 Jan 12:00. Ellen & Astra Yao tetap jalan sampai 1 Feb 2027.',
    href: '#/banner',
  },
  {
    tag: 'Check-in',
    title: 'Gift of Odyssey: 10 Special Pass + pet Eous',
    sub: 'Check-in kumulatif 7 hari selama 4.8, sampai 31 Jan 03:59 waktu server. Hari terakhir check-in 30 Jan.',
    href: '#/event',
  },
];

const PAGE_CORE = {
  patch: [
    'Versi 4.8 live 23 Des 2026 — kolaborasi Zenless Zone Zero: Ellen Joe dan Astra Yao.',
    'Astra Yao ★5 gratis via login, klaim sampai akhir versi 5.0; banner-nya hanya untuk Eidolon.',
    'Cerita baru “Traveler from the Film Reel” + “Planarcadia Reverie”, area ASC Center.',
    'Hadiah versi: Gift of Odyssey (10 Special Pass + pet Eous) dan kompensasi total 600 Stellar Jade.',
  ],
  banner: [
    'Ellen Joe & Astra Yao: banner sepanjang versi, tutup 1 Feb 2027 03:59 UTC+8 — tidak ikut berganti fase.',
    'Robin • Summeretto (Fase 1) tutup 13 Jan 11:59 waktu server.',
    'Aventurine • Waveflair (Fase 2) mulai 13 Jan 12:00 sampai 1 Feb 2027.',
    'Rate-up ★4 semua banner: Natasha, Pela, Hanya. Astra Yao gratis via login, warp hanya untuk Eidolon.',
  ],
  endgame: [
    'Apocalyptic Shadow “Militant Celestial” sudah live sejak 28 Des 04:00 waktu server, sampai 8 Feb 2027 — buff Basic ATK +25% dan Elation +15%.',
    'Pure Fiction “Fiction Made Truth” sampai 11 Jan; Memory of Chaos “Echo of Darkness” sampai 25 Jan.',
    'Anomaly Arbitration “Glee and Gloom” baru di 4.8; hadiahnya bukan Stellar Jade.',
    'Periode berikutnya sudah terjadwal: Pure Fiction 11 Jan, MoC 25 Jan.',
  ],
  event: [
    'Event utama “En-nah” Arcadia Symphony: 1.360 Stellar Jade, sampai 1 Feb 2027.',
    'Gift of Odyssey: check-in 7 hari = 10 Special Pass + pet Eous, sampai 31 Jan.',
    'Astra Yao gratis via login (Intersecting Melodies), klaim sampai akhir 5.0.',
    'Yang akan datang: Planar Fissure 4–18 Jan, Containment 13 Jan, Ready to Move Out 20 Jan.',
  ],
  livestream: [
    'Ada kode redeem aktif: 5A5VAMGNBAV3 dan STARRAILZZZERO yang terbaru, plus OMEGA, CREATIONNYMPH, FAREWELL, IFYOUAREREADINGTHIS, dan STARRAILGIFT — ketuk untuk menyalin di panel Code Redeem Terbaru.',
    'Kode livestream 4.8 (total 300 Stellar Jade) berakhir 14 Des 00:00 UTC+8.',
    'Kode livestream 4.7 (total 300 Stellar Jade) berakhir 31 Okt 23:59 UTC+8.',
  ],
  'versi-4-8': [
    'Fase 2 mulai 13 Jan 12:00: Aventurine • Waveflair sampai 1 Feb 2027; Ellen & Astra Yao tetap jalan.',
    'Robin • Summeretto Fase 1 tutup 13 Jan 11:59 waktu server.',
    'Versi 5.0: toko Starlit Promenade untuk ★5 gratis pilihan, Isee’s Odyssey menggantikan Pure Fiction.',
    'Tanggal rilis & livestream 5.0 belum diumumkan; klaim Astra Yao gratis tetap bisa sampai akhir 5.0.',
  ],
  'seputar-info': [
    'Inti edisi ini: Developer Radio 5.0 — ★5 gratis pilihan lewat Starlit Promenade dan Isee’s Odyssey menggantikan Pure Fiction di 5.0. Jadwal 4.8 tidak berubah.',
    'Dua kode HoYoFair sudah kadaluarsa 17 Des; kode aktif terbaru 5A5VAMGNBAV3 dan STARRAILZZZERO ada di panel Code Redeem Terbaru.',
    'Sisanya kabar resmi di luar halaman lain: giveaway komunitas, isi toko 4.8, Astral Market, Currency Wars, merchandise.',
    'Setiap tulisan ditutup daftar sumber bertautan.',
  ],
  linimasa: [
    'Apocalyptic Shadow “Militant Celestial” sudah live 28 Des; tenggat terdekat berikutnya Pure Fiction tutup 11 Jan 03:59 waktu server.',
    '13 Jan: Robin tutup 11:59, Fase 2 Aventurine mulai 12:00 waktu server.',
    '31 Jan Gift of Odyssey berakhir; 1 Feb 2027 03:59 UTC+8 versi 4.8 dan banner kolaborasi tutup.',
  ],
};

// Ringkasan satu-dua kalimat per kartu, ditulis dari fakta kartu itu
// sendiri di content.json. Kartu yang tidak ada di peta memakai
// kalimat pertama teaser-nya.
const CARD_SUMMARY = [
  [/ellen joe/i, 'Banner kolaborasi sepanjang versi 4.8, tidak ikut berganti fase. Light Cone khas No Shifts on Rainy Days; rate-up ★4 Natasha, Pela, Hanya.'],
  [/astra yao/i, 'Satu kopi ★5 gratis via login sampai akhir versi 5.0 — warp banner ini hanya untuk Eidolon. Light Cone khas Shine Bright Like Her.'],
  [/robin/i, 'Rerun Fase 1. Sesudah tutup, digantikan Aventurine • Waveflair pada 13 Jan 12:00. Light Cone khas Rise and Sing.'],
  [/aventurine/i, 'Rerun Fase 2 mulai 13 Jan 12:00. Ellen dan Astra Yao tetap jalan; hanya rerun yang berganti. Light Cone khas Summer Rides the Surf.'],
  [/light cone · fase 1/i, 'Tiga Light Cone ★5 Fase 1: No Shifts on Rainy Days (Ellen), Shine Bright Like Her (Astra), Rise and Sing (Robin, sampai 13 Jan).'],
  [/konten baru 4\.8/i, 'Cerita “Traveler from the Film Reel” + “Planarcadia Reverie”, area baru ASC Center, dan Anomaly Arbitration “Glee and Gloom”.'],
  [/hadiah gratis versi ini/i, 'Astra Yao gratis via login, Gift of Odyssey 10 Special Pass + pet Eous, dan kompensasi total 600 Stellar Jade via mail.'],
  [/pure fiction — “fiction made truth”/i, 'Mode gelombang: skor dari seberapa cepat gelombang habis. Buff: tiap Punchline memberi +2 Grit, meteran penuh membuka fase burst Surging Grit.'],
  [/apocalyptic shadow — “navigator/i, 'Mode bos 2 tim, 4 stage. Pecahkan Weakness bos untuk melepas perisai Steadfast Safeguard (−50% damage masuk selama perisai utuh).'],
  [/memory of chaos — “echo of darkness”/i, 'Mode 12 stage, 2 tim, menang dalam batas Cycle. Buff: Basic ATK DMG +50% dan tiap Basic ATK menambah hit Memory Turbulence.'],
  [/anomaly arbitration/i, 'Periode baru di 4.8 menggantikan “Hidden Stage”. Mode tersulit; hadiahnya bukan Stellar Jade.'],
  [/militant celestial/i, 'Periode Apocalyptic Shadow yang sedang berjalan sampai 8 Feb 2027. Musuh menerima Basic ATK DMG +25% dan Elation DMG +15%.'],
  [/painted mortal realm/i, 'Periode Pure Fiction berikutnya. Basic ATK dan Ultimate membangun Grit Value ekstra.'],
  [/lotus of afterlife/i, 'Periode Memory of Chaos berikutnya. Basic ATK menambah hit ke Memory Turbulence (maks. 15).'],
  [/arcadia symphony/i, 'Event utama kolaborasi: komisi Astra Yao, pimpin Bangboo melawan wispae. Hadiah 1.360 Stellar Jade + Resin + Tracks of Destiny.'],
  [/gift of odyssey/i, 'Check-in kumulatif 7 hari selama 4.8. Hadiah 10 Star Rail Special Pass + pet Eous.'],
  [/intersecting melodies/i, 'Login untuk klaim Astra Yao ★5 + material sampai Lv. 60. Klaim bisa sampai akhir versi 5.0.'],
  [/planar fissure/i, 'Double Planar Ornament selama periode ini.'],
  [/containment starts/i, 'Event dadu melawan musuh. Hadiah 500 Stellar Jade + Tracks of Destiny ×1.'],
  [/ready to move out/i, 'Stage tantangan: akses awal sebagian Relic/material 5.0 dan +120 Trailblaze Power per hari.'],
  [/livestream 4\.7/i, 'Sudah tayang 30 Okt 2026. Tiga kodenya (300 Stellar Jade) kadaluarsa 31 Okt — hanya arsip tercoret.'],
  [/livestream 4\.8/i, 'Sudah tayang 11 Des 2026. Tiga kodenya (300 Stellar Jade) kadaluarsa 14 Des — hanya arsip tercoret.'],
  [/diumumkan untuk 5\.0/i, 'Starlit Promenade untuk ★5 gratis pilihan dan Isee’s Odyssey menggantikan Pure Fiction. Tanggal rilis 5.0 belum diumumkan.'],
];

function summaryOf(entry) {
  const hit = CARD_SUMMARY.find(([re]) => re.test(entry.title || ''));
  if (hit) return hit[1];
  return cutText(entry.teaser || '', 150);
}

const STATUS_TEXT = {
  live: 'Sedang berjalan',
  soon: 'Segera berakhir',
  next: 'Belum mulai',
  done: 'Sudah berakhir',
};

function fmtDay(ms) {
  return new Date(ms).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

// Tanggal yang disebut di halaman selalu memakai waktu server (UTC+8),
// bukan zona waktu perangkat pembaca.
function fmtServerDay(ms) {
  return new Date(ms).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Shanghai',
  });
}

// Panel inti: jawaban dulu di atas halaman, sebelum kartu-kartunya.
function CorePanel({ title, items, className }) {
  if (!items?.length) return null;
  return (
    <section className={`core-panel${className ? ` ${className}` : ''}`} aria-label={title}>
      <h2 className="core-title">{title}</h2>
      <ul className="core-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

// Indeks kategori teks: mudah dipindai, tanpa kartu gambar besar
// yang mengulang artwork banner.
function CatIndex({ pages, counts, onNav }) {
  return (
    <div className="cat-index">
      {pages.map((p) => (
        <a
          key={p.route}
          className="cat-row menu-pop"
          href={`#/${p.route}`}
          style={{ '--menu-accent': p.accent }}
          onClick={onNav(p)}
        >
          <span className="cat-row-icon"><MenuIcon name={p.icon} /></span>
          <span className="cat-row-main">
            <span className="cat-row-name">{p.label}</span>
            <span className="cat-row-desc">{p.desc}</span>
          </span>
          <span className="cat-row-count">{counts(p.route)} entri →</span>
        </a>
      ))}
    </div>
  );
}

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'live', label: 'Sedang Berjalan' },
  { id: 'soon', label: 'Segera Berakhir' },
  { id: 'next', label: 'Akan Datang' },
  { id: 'done', label: 'Sudah Berakhir' },
];

// Menu berhias HSR/cyberpunk: ikon SVG inline ringan per kategori
// (tanpa unduhan gambar baru) + aksen neon dan stiker burst khas.
const HOME_MENU = { icon: 'home', accent: '#00d5ff', burst: 'stelle' };
const REDEEM_MENU = { icon: 'gem', accent: '#fcee0a', burst: 'topaz-numby' };
// Daftar kode redeem untuk panel samping kini ada di content.json
// (meta.latestCodes / meta.expiredCodes / meta.codeSources), jadi
// menambah atau menghapus kode tidak perlu menyentuh App.jsx lagi.
// Kode dengan `expire` yang sudah lewat otomatis tampil tercoret dan
// tidak bisa disalin, sama seperti arsip di halaman Livestream.
const codeExpired = (item, now = Date.now()) => {
  const ms = item?.expire ? Date.parse(item.expire) : NaN;
  return !Number.isNaN(ms) && now >= ms;
};
// Stiker chibi resmi per menu (beragam, bukan Pom-Pom/Eous saja).
const BURST_ART = Object.fromEntries(
  ['march7', 'aha', 'jing-yuan', 'huohuo', 'robin', 'eous', 'welt', 'stelle', 'topaz-numby']
    .map((k) => [k, `images/stiker-${k}.webp`]),
);

function MenuIcon({ name }) {
  const paths = {
    home: <><path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.2H9.4V20H4z" /><path d="m12 8.1.8 1.7 1.9.3-1.4 1.3.3 1.9-1.6-.9-1.6.9.3-1.9-1.4-1.3 1.9-.3z" fill="currentColor" stroke="none" /></>,
    planet: <><circle cx="12" cy="12" r="5.2" /><path d="M3.2 15.2c4.8 2.5 12.8 2.5 17.6 0" /><path d="M17.8 5.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor" stroke="none" /></>,
    ticket: <><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.2a2.3 2.3 0 0 0 0 4.6V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.2a2.3 2.3 0 0 0 0-4.6z" /><path d="m12 8.7 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="currentColor" stroke="none" /></>,
    trophy: <><path d="M7 4h10v5.2a5 5 0 0 1-10 0z" /><path d="M7 6H4.8a2.7 2.7 0 0 0 2.8 4.4M17 6h2.2a2.7 2.7 0 0 1-2.8 4.4M12 14.2V18M8.5 20h7M10 18h4" /></>,
    gift: <><path d="M4.5 10h15v10h-15zM3.5 6.5h17V10h-17zM12 6.5V20" /><path d="M12 6.5C9.8 6.5 7.8 5.5 7.8 3.9c0-1.2 1-1.9 2-1.5 1.4.6 2.2 2.4 2.2 4.1zm0 0c2.2 0 4.2-1 4.2-2.6 0-1.2-1-1.9-2-1.5-1.4.6-2.2 2.4-2.2 4.1z" /></>,
    play: <><rect x="3.5" y="6" width="17" height="13" rx="2.5" /><path d="m8 3 4 3 4-3M10.2 9.7l5 2.8-5 2.8z" fill="currentColor" stroke="none" /></>,
    rocket: <><path d="M12 3c3.2 2.2 4.8 5.7 4.8 9.7l-4.8 4.8-4.8-4.8C7.2 8.7 8.8 5.2 12 3z" /><circle cx="12" cy="9" r="2" /><path d="M7.5 13.5 4.8 15l1.2 3.2M16.5 13.5l2.7 1.5-1.2 3.2M10 19.2c.5 1 .9 1.5 2 2 1.1-.5 1.5-1 2-2" /></>,
    rail: <><path d="M7 3v18M17 3v18M4.5 7h15M4.5 12h15M4.5 17h15" /><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" /></>,
    gem: <><path d="m7 4h10l3.5 5L12 20 3.5 9z" /><path d="M3.5 9h17M12 20 8.8 9 12 4l3.2 5z" /></>,
    news: <><path d="M5 4h13v16H6a1 1 0 0 1-1-1z" /><path d="M18 8h1.5A1.5 1.5 0 0 1 21 9.5V18a2 2 0 0 1-2 2" /><path d="M8 8h6M8 12h7M8 16h5" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.6 15.6 4.4 4.4" /><path d="m10.8 7.8.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="currentColor" stroke="none" /></>,
  };
  return (
    <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name] || paths.home}
    </svg>
  );
}

// Animasi lucu saat menu dipencet: stiker Pom-Pom/Eous memantul
// keluar dari tombol dengan percikan bintang. Overlay tetap di
// tempat (fixed), tidak menerima klik dan tidak menghalangi
// navigasi; ketukan cepat hanya mengganti burst, tidak menumpuk.
function MenuBurst({ burst }) {
  if (!burst) return null;
  return (
    <div
      key={burst.id}
      className="menu-burst"
      style={{ left: burst.x, top: burst.y, '--burst-accent': burst.accent }}
      aria-hidden="true"
    >
      <span className="menu-burst-ring" />
      <span className="menu-burst-sticker">
        <img src={BURST_ART[burst.kind]} alt="" decoding="async" />
      </span>
      {[-72, -38, -8, 24, 56, 88].map((angle, i) => (
        <span
          key={angle}
          className="menu-burst-spark"
          style={{ '--spark-angle': `${angle}deg`, '--spark-delay': `${i * 18}ms` }}
        >
          {i % 2 ? '◆' : '✦'}
        </span>
      ))}
    </div>
  );
}

// Hiasan background beragam per halaman: stiker chibi resmi
// berganti set tiap rute, bingkai bervariasi (polaroid, tiket,
// lencana, gelembung chat, kartu HUD, polos melayang), ikon item
// HSR, ukuran/rotasi/warna tidak seragam. Semua di margin belakang
// konten; di HP hanya ikon kecil samar di tepi.
const DECOR_SETS = {
  '': [
    ['march7', 'polaroid', 'MARCH 7TH'], ['stelle', 'chat'], ['himeko', 'badge'],
    ['dan-heng', 'plain'], ['welt', 'ticket', 'EXPRESS'], ['herta', 'hud'],
  ],
  patch: [
    ['aha', 'badge'], ['cyrene', 'polaroid', 'CYRENE'], ['phainon', 'plain'],
    ['castorice', 'chat'], ['aglaea', 'ticket', 'AMPHOREUS'], ['tribbie', 'hud'],
  ],
  banner: [
    ['kafka', 'polaroid', 'KAFKA'], ['silver-wolf', 'hud'], ['aventurine', 'ticket', 'WARP'],
    ['topaz-numby', 'plain'], ['fu-xuan', 'badge'], ['jing-yuan', 'chat'],
  ],
  endgame: [
    ['jing-yuan', 'badge'], ['huohuo', 'chat'], ['boothill', 'polaroid', 'BOOTHILL'],
    ['rappa', 'plain'], ['sunday', 'ticket', 'PENACONY'], ['kafka', 'hud'],
  ],
  event: [
    ['huohuo', 'polaroid', 'HUOHUO'], ['march7', 'plain'], ['robin', 'chat'],
    ['firefly', 'badge'], ['stelle', 'ticket', 'EVENT'], ['topaz-numby', 'hud'],
  ],
  livestream: [
    ['robin', 'badge'], ['sunday', 'polaroid', 'SUNDAY'], ['aha', 'plain'],
    ['march7', 'chat'], ['herta', 'ticket', 'LIVE'], ['silver-wolf', 'hud'],
  ],
  'versi-4-8': [
    ['eous', 'polaroid', 'EOUS'], ['firefly', 'plain'], ['robin', 'ticket', 'ZZZ × HSR'],
    ['aventurine', 'chat'], ['cyrene', 'badge'], ['stelle', 'hud'],
  ],
  'seputar-info': [
    ['march7', 'polaroid', 'MARCH 7TH'], ['silver-wolf', 'hud'], ['herta', 'chat'],
    ['stelle', 'plain'], ['kafka', 'ticket', 'INFO'], ['huohuo', 'badge'],
  ],
  linimasa: [
    ['welt', 'badge'], ['dan-heng', 'polaroid', 'DAN HENG'], ['himeko', 'plain'],
    ['fu-xuan', 'chat'], ['phainon', 'ticket', 'TRAILBLAZE'], ['castorice', 'hud'],
  ],
};
const DECOR_ITEMS = {
  '': ['stellar-jade', 'special-pass'], patch: ['oneiric-shard', 'trailblaze-power'],
  banner: ['special-pass', 'stellar-jade'], endgame: ['undying-starlight', 'credit'],
  event: ['credit', 'stellar-jade'], livestream: ['special-pass', 'oneiric-shard'],
  'versi-4-8': ['star-rail-pass', 'stellar-jade'], 'seputar-info': ['stellar-jade', 'credit'], linimasa: ['trailblaze-power', 'undying-starlight'],
};
function BgDecor({ route }) {
  const set = DECOR_SETS[route] || DECOR_SETS[''];
  const items = DECOR_ITEMS[route] || DECOR_ITEMS[''];
  return (
    <>
      <figure className="sticker sticker-pompom">
        <img src="images/pom-pom-kondektur-astral-express.webp" alt="" loading="lazy" decoding="async" />
        <figcaption>POM-POM · KONDEKTUR</figcaption>
      </figure>
      <figure className="sticker sticker-bangboo">
        <img src="images/stiker-eous.webp" alt="" loading="lazy" decoding="async" />
        <figcaption>EOUS · BANGBOO</figcaption>
      </figure>
      <span className="bg-glyph glyph-quantum">◆</span>
      <span className="bg-glyph glyph-ice">✦</span>
      <span className="bg-glyph glyph-star">★</span>
      <span className="bg-glyph glyph-fire">◆</span>
      <span className="bg-glyph glyph-wind">✦</span>
      <span className="bg-glyph glyph-lightning">★</span>
      <span className="bg-glyph glyph-imaginary">◆</span>
      {set.map(([slug, frame, label], i) => (
        <figure key={`${route}-${slug}-${i}`} className={`deco deco-${frame} deco-slot-${i + 1}`}>
          <img src={`images/stiker-${slug}.webp`} alt="" loading="lazy" decoding="async" />
          {label && <figcaption>{label}</figcaption>}
        </figure>
      ))}
      {items.map((slug, i) => (
        <img key={`${route}-item-${slug}`} className={`deco-item deco-item-${i + 1}`}
          src={`images/ikon-${slug}.webp`} alt="" loading="lazy" decoding="async" />
      ))}
    </>
  );
}

function cleanHtml(html) {
  return html
    .replace(/<div class="running-head">[\s\S]*?<\/div>/g, '')
    .replace(/<span class="folio">[\s\S]*?<\/span>/g, '')
    .replace(/<p class="chapter-no">[\s\S]*?<\/p>/g, '')
    // Sisa frasa era buku cerita disesuaikan dengan dashboard.
    .replace(/Ketuk salah satunya, bukunya langsung membuka babnya\./g, 'Ketuk salah satunya untuk membuka halamannya.')
    .replace(/Catatan di Akhir Buku/g, 'Catatan Penutup')
    .replace(/Kalau hanya sempat membaca satu lembar dari/g, 'Kalau hanya sempat membaca satu halaman dari')
    .replace(/di Bab 6/g, 'di halaman Livestream & Kode')
    .replace(/\s*\(Bab \d+\)/g, '')
    .replace(/redeem di Bab 6/g, 'redeem di halaman Livestream & Kode')
    // Baris tenggat kode di Beranda cukup menunjuk ke kode lengkap
    // di hero/panel Redeem, tidak mengulang info kode (kritik #15).
    .replace(
      /Tiga kode senilai total 300 Stellar Jade dari livestream 11 Des — redeem di halaman Livestream & Kode sebelum hangus\./g,
      'Total 300 Stellar Jade — kode lengkapnya ada di hero Beranda dan panel Redeem di atas.',
    )
    // class "chip" di isi adalah label karakter, bukan tombol filter.
    .replace(/class="chip"/g, 'class="char-chip"')
    // Badge klaim ★5 gratis mengikuti aturan 7 hari yang sama:
    // "segera berakhir" hanya mulai 7 hari sebelum 23 Des 05:59
    // UTC+8; sebelum itu "sedang berjalan", sesudahnya berakhir.
    // Teks tenggatnya tetap persis.
    .replace(
      '<span class="badge b-soon">Klaim sebelum 23 Des 05:59 UTC+8</span>',
      () => {
        const end = Date.parse('2026-12-23T05:59:00+08:00');
        const cls = Date.now() >= end ? 'b-done' : end - Date.now() <= WINDOW_MS ? 'b-soon' : 'b-live';
        return `<span class="badge ${cls}">Klaim sebelum 23 Des 05:59 UTC+8</span>`;
      },
    )
    .replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" decoding="async" ');
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/') return { page: '', entry: null };
  if (!raw.startsWith('/')) {
    const mapped = LEGACY_HASH[raw];
    return { page: mapped ?? '', entry: null, legacy: true };
  }
  const [path, qs] = raw.slice(1).split('?');
  const page = PAGES.some((p) => p.route === path) ? path : '';
  const entry = new URLSearchParams(qs || '').get('e');
  return { page, entry };
}

// ---------- penyajian gaya banner gacha ----------
// Entri content.json diparsing jadi data terstruktur (artwork besar,
// chip karakter, potret rate-up, detail) lalu dirender seperti layar
// banner/warp dalam game. Format content.json tidak diubah; tiap
// entri membawa indeks urutan aslinya supaya pencarian/filter tetap
// cocok walau urutan tampil diubah (Endgame: paling baru di depan).

const ELEM_RE = /^(quantum|ice|fire|lightning|wind|physical|imaginary)$/;

function imgData(fig) {
  const img = fig?.querySelector('img');
  if (!img) return null;
  return {
    src: img.getAttribute('src'),
    alt: img.getAttribute('alt') || '',
    caption: fig.querySelector('figcaption')?.textContent.trim() || '',
    pos: img.style.objectPosition || '',
  };
}

function parseEntry(el, pendingArt, pendingPortraits) {
  const clone = el.cloneNode(true);
  const badge = clone.querySelector('.badge');
  const start = badge ? Date.parse(badge.getAttribute('data-start') || '') : NaN;
  const end = badge ? Date.parse(badge.getAttribute('data-end') || '') : NaN;
  let status = null;
  if (badge) {
    if (badge.hasAttribute('data-auto-status')) status = statusOf(start, end);
    else status = badge.className.match(/\bb-(live|soon|next|done)\b/)?.[1] || null;
  }
  const chips = [...clone.querySelectorAll('.char-chip')].map((chip) => {
    const small = chip.querySelector('small')?.textContent.trim() || '';
    const star = chip.querySelector('.star')?.textContent.trim() || '';
    const name = chip.textContent
      .replace(star, '')
      .replace(small, '')
      .trim();
    const elem = small.split('·')[0].trim().toLowerCase();
    return { star, name, small, elem: ELEM_RE.test(elem) ? elem : '' };
  });
  const elemEl = clone.querySelector('.elem');
  const pathEl = clone.querySelector('.path');
  const elemName = elemEl?.textContent.trim() || '';
  const portraits = [
    ...clone.querySelectorAll('.trio figure, .duo figure'),
  ].map(imgData).filter(Boolean);
  const thumbs = [...clone.querySelectorAll('figure.thumb')].map(imgData).filter(Boolean);
  const allPortraits = [...pendingPortraits, ...portraits];
  const art = pendingArt || thumbs[0] || allPortraits[0] || null;
  const gallery = thumbs.filter((t) => t !== art);

  const codes = clone.querySelector('.codes')?.outerHTML || '';
  const reward = clone.querySelector('.reward')?.outerHTML || '';
  const rewardText =
    clone.querySelector('.reward')?.textContent.trim().replace(/\s+/g, ' ') || '';
  const teaserP = [...clone.querySelectorAll(':scope > p')].find(
    (p) => !p.classList.contains('dates') && p.textContent.trim().length > 30,
  );
  let teaser = teaserP ? teaserP.textContent.trim().replace(/\s+/g, ' ') : '';
  teaser = cutText(teaser, 190);

  // Paragraf teaser sudah diringkas jadi "Intinya" di muka kartu,
  // jadi tidak diulang lagi di lapisan detail.
  if (teaserP) teaserP.remove();
  // Sisa isi = detail di balik tombol "Detail lengkap".
  clone.querySelectorAll(
    '.top, .dates, .char-chip, figure.thumb, .trio, .duo, .more-btn, .codes, .reward, .elem, .path',
  ).forEach((n) => {
    // chip dibungkus div polos: buang pembungkusnya sekalian
    if (n.classList.contains('char-chip') && n.parentElement !== clone) {
      n.parentElement.remove();
    } else n.remove();
  });
  // Baris elemen/path menyisakan <p> kosong/“· ★5”: bersihkan.
  clone.querySelectorAll(':scope > p').forEach((p) => {
    if (p.textContent.replace(/[·★5\s]/g, '') === '') p.remove();
  });
  const detailHtml = clone.innerHTML.trim();
  const hasDetail = clone.textContent.trim().length > 0;

  return {
    title:
      el.querySelector('h3')?.textContent.trim() ||
      el.querySelector('.t1')?.textContent.trim() ||
      '',
    badgeHtml: badge ? badge.outerHTML : '',
    dates: clone.querySelector('.dates')?.textContent.trim() ||
      el.querySelector('.dates')?.textContent.trim() || '',
    start, end, status, chips,
    elem: ELEM_RE.test(elemName.toLowerCase()) ? elemName.toLowerCase() : '',
    elemLabel: elemName,
    pathLabel: pathEl?.textContent.trim() || '',
    fiveStar: /★5/.test(el.textContent),
    art, portraits: allPortraits, gallery,
    codes, reward, rewardText, teaser,
    detailHtml: hasDetail ? detailHtml : '',
  };
}

// Potong teks di akhir kalimat/kata — tidak pernah di tengah kata,
// supaya teks tidak terlihat "tidak complete" di HP.
function cutText(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (sentence > max * 0.45) return head.slice(0, sentence + 1);
  const word = head.lastIndexOf(' ');
  return `${head.slice(0, word > 0 ? word : max).replace(/[,;:·—-]+$/, '')}…`;
}

function parseBlocks(sec) {
  const doc = new DOMParser().parseFromString(sec.html, 'text/html');
  const nodes = [];
  const walk = (parent) => {
    [...parent.children].forEach((node) => {
      if (node.classList.contains('page-inner')) walk(node);
      else nodes.push(node);
    });
  };
  walk(doc.body);
  const blocks = [];
  let pendingArt = null;
  let pendingPortraits = [];
  // Indeks entri menurut urutan asli content.json. Kunci ini yang
  // dipakai pencarian/filter (entryIndex), jadi tetap dibawa walau
  // urutan tampil diubah (mis. Endgame paling baru di depan).
  let entrySeq = 0;
  const flushArt = () => {
    if (!pendingArt) return;
    blocks.push({ type: 'art', art: pendingArt });
    pendingArt = null;
  };
  for (const node of nodes) {
    if (node.matches('figure.plate, figure.inset')) {
      flushArt();
      pendingArt = imgData(node);
    } else if (node.classList.contains('plate-note')) {
      if (pendingArt) pendingArt = { ...pendingArt, note: node.textContent.trim() };
    } else if (node.matches('.duo, .trio')) {
      pendingPortraits = [...node.querySelectorAll('figure')].map(imgData).filter(Boolean);
    } else if (node.hasAttribute('data-entry')) {
      const entry = parseEntry(node, pendingArt, pendingPortraits);
      entry.entryIndex = entrySeq;
      entrySeq += 1;
      blocks.push({ type: 'entry', entry });
      pendingArt = null;
      pendingPortraits = [];
    } else if (node.classList.contains('ornament')) {
      // hiasan era buku: lewati
    } else {
      blocks.push({ type: 'html', html: node.outerHTML });
    }
  }
  flushArt();
  // Gambar ekstra yang keterangannya sama dengan judul entri berikutnya
  // yang belum punya artwork dipindah jadi artwork entri itu
  // (mis. gambar Phantasia Showstage di entri Myriad Symphony).
  const entries = blocks.filter((b) => b.type === 'entry').map((b) => b.entry);
  for (const entry of entries) {
    if (entry.art) continue;
    for (const donor of entries) {
      const idx = donor.gallery.findIndex(
        (g) => g.caption && entry.title && g.caption.includes(entry.title),
      );
      if (idx >= 0) {
        entry.art = donor.gallery.splice(idx, 1)[0];
        break;
      }
    }
  }
  return blocks;
}

const RIBBON = {
  banner: 'Warp',
  next: 'Fase 2 & 5.0',
  patch: 'Patch 4.8',
  event: 'Event',
  endgame: 'Endgame',
  livestream: 'Livestream',
  'seputar-info': 'Seputar Info',
};


// Data karakter + Light Cone khasnya, nama-namanya persis dari
// content.json. Artwork Light Cone resmi HoYoverse (lihat kredit
// di footer); gambar disimpan di images-src/*.webp.b64.
const LC = {
  echo: { name: 'Upon the First Echo of Aha', path: 'Elation', img: 'images/light-cone-upon-the-first-echo-of-aha.webp' },
  along: { name: 'Along the Passing Shore', path: 'Nihility', img: 'images/light-cone-along-the-passing-shore.webp' },
  brighter: { name: 'Brighter Than the Sun', path: 'Destruction', img: 'images/light-cone-brighter-than-the-sun.webp' },
  dawn: { name: 'Before Dawn', path: 'Erudition', img: 'images/light-cone-before-dawn.webp' },
  noshifts: { name: 'No Shifts on Rainy Days', path: 'Destruction', img: 'images/light-cone-no-shifts-on-rainy-days.webp' },
  shine: { name: 'Shine Bright Like Her', path: 'Harmony', img: 'images/light-cone-shine-bright-like-her.webp' },
  rise: { name: 'Rise and Sing', path: 'Remembrance', img: 'images/light-cone-rise-and-sing.webp' },
  summer: { name: 'Summer Rides the Surf', path: 'Elation', img: 'images/light-cone-summer-rides-the-surf.webp' },
};
const CHARACTERS = {
  aha: { name: 'Aeon ★ Aha', star: '★★★★★', elem: 'quantum', elemLabel: 'Quantum', pathLabel: 'Elation', art: 'images/artwork-resmi-aeon-aha-karakter.webp', pos: 'center 30%', lc: LC.echo },
  asta: { name: 'Asta', star: '★★★★', elem: 'fire', elemLabel: 'Fire', pathLabel: 'Harmony', art: 'images/splash-art-asta-di-observatorium.webp', pos: 'center 22%' },
  lynx: { name: 'Lynx', star: '★★★★', elem: 'quantum', elemLabel: 'Quantum', pathLabel: 'Abundance', art: 'images/splash-art-lynx-berkemah-di.webp', pos: '42% 25%' },
  yukong: { name: 'Yukong', star: '★★★★', elem: 'imaginary', elemLabel: 'Imaginary', pathLabel: 'Harmony', art: 'images/splash-art-yukong-di-atas.webp', pos: 'center 20%' },
  acheron: { name: 'Acheron', star: '★★★★★', elem: 'lightning', elemLabel: 'Lightning', pathLabel: 'Nihility', art: 'images/splash-art-acheron.webp', pos: 'center 20%', lc: LC.along },
  'imbibitor lunae': { name: 'Dan Heng • Imbibitor Lunae', star: '★★★★★', elem: 'imaginary', elemLabel: 'Imaginary', pathLabel: 'Destruction', art: 'images/splash-art-dan-heng-imbibitor.webp', pos: 'center 18%', lc: LC.brighter },
  'jing yuan': { name: 'Jing Yuan', star: '★★★★★', elem: 'lightning', elemLabel: 'Lightning', pathLabel: 'Erudition', art: 'images/splash-art-jing-yuan-bersama.webp', pos: 'center 20%', lc: LC.dawn },
  'ellen joe': { name: 'Ellen Joe', star: '★★★★★', elem: 'ice', elemLabel: 'Ice', pathLabel: 'Destruction', art: 'images/artwork-resmi-ellen-joe-dari.webp', pos: '68% 28%', lc: LC.noshifts },
  'astra yao': { name: 'Astra Yao', star: '★★★★★', elem: 'quantum', elemLabel: 'Quantum', pathLabel: 'Harmony', art: 'images/artwork-resmi-astra-yao-berbaring.webp', pos: 'center 30%', lc: LC.shine },
  robin: { name: 'Robin • Summeretto', star: '★★★★★', elem: 'wind', elemLabel: 'Wind', pathLabel: 'Remembrance', art: 'images/splash-art-robin-di-dalam.webp', pos: 'center 25%', lc: LC.rise },
  aventurine: { name: 'Aventurine • Waveflair', star: '★★★★★', elem: 'quantum', elemLabel: 'Quantum', pathLabel: 'Elation', art: 'images/splash-art-aventurine-duduk-di.webp', pos: '62% 25%', lc: LC.summer },
  'silver wolf': { name: 'Silver Wolf LV.999', star: '★★★★★', art: 'images/artwork-resmi-silver-wolf-lv.webp', pos: 'center 30%' },
  // wide: artwork duo landscape dua panel — potretnya kotak lebar
  // (lihat .portrait-wide), bukan kotak tegak 3/4 yang memotong
  // kedua karakter kiri-kanan (keluhan pemilik 13 Des 22:19).
  sparxie: { name: 'Yao Guang & Sparxie', star: '★★★★★', art: 'images/artwork-yao-guang-dan-sparxie.webp', pos: 'center 30%', wide: true },
};
function charOf(text) {
  const t = (text || '').toLowerCase();
  for (const [key, ch] of Object.entries(CHARACTERS)) {
    if (t.includes(key)) return ch;
  }
  return null;
}

// Gambar banner besar punya varian -lg (1440px) untuk desktop/DPR
// tinggi; HP memakai varian dasar 800px. srcset mencegah buram
// tanpa membebani muatan awal HP.
const HIRES = new Set([
  'artwork-resmi-aeon-aha-karakter','splash-art-acheron','splash-art-dan-heng-imbibitor',
  'splash-art-jing-yuan-bersama','splash-art-asta-di-observatorium','splash-art-lynx-berkemah-di',
  'splash-art-yukong-di-atas','artwork-resmi-ellen-joe-dari','artwork-resmi-astra-yao-berbaring',
  'splash-art-robin-di-dalam','splash-art-aventurine-duduk-di','key-visual-kolaborasi-hsr-zenless',
  'map-baru-starfroster-taman-hiburan','artwork-resmi-silver-wolf-lv',
  'artwork-resmi-event-planar-fissure','artwork-resmi-event-realm-of',
  'artwork-event-relic-recon-dengan','layar-event-interastral-peace-gala',
  'cuplikan-event-the-fluffy-movie','sunday-tampil-di-panggung-phantasia',
  'artwork-konser-honkai-star-rail','artwork-resmi-mode-pure-fiction',
  'artwork-resmi-mode-apocalyptic-shadow','layar-mode-memory-of-chaos',
  'asat-pramad-bos-final-anomaly','bangboo-eous-dari-zenless-zone',
  'artwork-yao-guang-dan-sparxie',
]);
function srcSetFor(src) {
  const m = (src || '').match(/^(images\/)(.+)\.webp$/);
  if (!m || !HIRES.has(m[2])) return undefined;
  return `${src} 720w, ${m[1]}${m[2]}-lg.webp 1280w`;
}
// `sizes` harus sama dengan lebar gambar yang benar-benar dirender.
// Artwork hero mengisi 64% lebar kartu hero (maks. 664px terukur pada
// viewport 1296px). Sebelumnya tertulis 1048px, sehingga browser
// mengunduh varian -lg 1280w (±123 KB) untuk gambar selebar 664px;
// dengan angka yang benar varian 720w (±65 KB) yang dipakai.
const ART_SIZES = '(max-width: 760px) calc(100vw - 32px), min(64vw, 664px)';
const TILE_SIZES = '(max-width: 760px) calc(100vw - 32px), 520px';
// Hanya gambar karakter ini yang punya varian -sm (360px) untuk
// potret; tile Event/Endgame di HIRES hanya punya -lg. Memakai
// HIRES di sini pernah membuat potret Yao Guang & Sparxie rusak
// (404) karena varian -sm-nya belum dibuat.
const HAS_SM = new Set([
  'artwork-resmi-aeon-aha-karakter','splash-art-acheron','splash-art-dan-heng-imbibitor',
  'splash-art-jing-yuan-bersama','splash-art-asta-di-observatorium','splash-art-lynx-berkemah-di',
  'splash-art-yukong-di-atas','artwork-resmi-ellen-joe-dari','artwork-resmi-astra-yao-berbaring',
  'splash-art-robin-di-dalam','splash-art-aventurine-duduk-di','key-visual-kolaborasi-hsr-zenless',
  'map-baru-starfroster-taman-hiburan','artwork-resmi-silver-wolf-lv',
  'artwork-yao-guang-dan-sparxie',
]);
function portraitSrcSet(src) {
  const m = (src || '').match(/^(images\/)(.+)\.webp$/);
  if (!m || !HAS_SM.has(m[2])) return undefined;
  return `${m[1]}${m[2]}-sm.webp 360w, ${src} 800w`;
}
function thumbFor(src) {
  const m = (src || '').match(/^(images\/)(.+)\.webp$/);
  return m && HAS_SM.has(m[2]) ? `${m[1]}${m[2]}-sm.webp` : src;
}

function preload(src) {
  if (src) { const i = new Image(); i.src = src; }
}
// Barisan kartu Light Cone pendamping banner.
function LightConeRow({ items }) {
  if (!items.length) return null;
  return (
    <div className="lc-block">
      <p className="lc-heading">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" /><circle cx="12" cy="12" r="3.2" /></svg>
        Light Cone pendamping
      </p>
      <div className="lc-row">
        {items.map(({ lc, owner }) => (
          <figure key={lc.name} className="lc-card">
            <img src={lc.img.includes('upon-the-first-echo') ? lc.img.replace('.webp', '-sm.webp') : lc.img} alt={`Artwork Light Cone ${lc.name}`} loading="lazy" decoding="async" />
            <figcaption>
              <span className="lc-stars" aria-label="Kelangkaan 5 bintang">★★★★★</span>
              <span className="lc-name">{lc.name}</span>
              <span className="lc-meta">{lc.path}{owner ? ` · khas ${owner}` : ''}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

// Entri baru 4.8 di content.json tidak semuanya membawa plate
// artwork sendiri (Robin, Aventurine, Light Cone Fase 1, periode
// endgame berikutnya, dll.), sehingga kartunya tampil gradien
// kosong — keluhan pemilik 23 Des 2026 "gambar banner kok pada gk
// ada". Cadangan ini memakai artwork resmi yang sudah ada di
// images-src supaya tidak ada kartu banner tanpa gambar.
function fallbackArt(entry, mainChar) {
  const t = (entry.title || '').toLowerCase();
  if (/memory of chaos/.test(t))
    return { src: 'images/layar-mode-memory-of-chaos.webp', alt: 'Layar mode Memory of Chaos' };
  if (/pure fiction/.test(t))
    return { src: 'images/artwork-resmi-mode-pure-fiction.webp', alt: 'Artwork mode Pure Fiction' };
  if (/apocalyptic shadow/.test(t))
    return { src: 'images/artwork-resmi-mode-apocalyptic-shadow.webp', alt: 'Artwork mode Apocalyptic Shadow' };
  if (/containment starts with a roll|ready to move out/.test(t))
    return { src: 'images/bangboo-eous-dari-zenless-zone.webp', alt: 'Bangboo Eous dari Zenless Zone Zero' };
  if (/light cone|konten baru|hadiah gratis|diumumkan untuk 5\.0/.test(t))
    return { src: 'images/key-visual-kolaborasi-hsr-zenless.webp', alt: 'Key visual kolaborasi HSR × Zenless Zone Zero' };
  if (mainChar) return { src: mainChar.art, alt: `Artwork ${mainChar.name}`, pos: mainChar.pos };
  return null;
}

function GachaEntry({ entry, sectionId, variant, entryKey }) {
  const [sel, setSel] = useState(null);
  const now = Date.now();
  // Karakter yang bisa diketuk: karakter utama banner + potret
  // rate-up + gambar galeri yang dikenal. Ketuk mengganti artwork
  // utama, nama, bintang, dan chip elemen/path banner.
  const mainChar =
    /comedy of stars|aeon ★ aha/i.test(entry.title) ? CHARACTERS.aha
    : /indelible coterie · fase 2/i.test(entry.title) ? CHARACTERS.acheron
    : charOf(entry.title);
  const selectable = [];
  const addChar = (ch, caption) => {
    if (ch && !selectable.some((c) => c.name === ch.name)) {
      selectable.push({ ...ch, caption: caption || ch.name });
    }
  };
  if (mainChar && (entry.portraits.length || entry.gallery.length)) addChar(mainChar);
  entry.portraits.forEach((p) => addChar(charOf(p.caption) || charOf(p.alt), p.caption));
  entry.gallery.forEach((g) => addChar(charOf(g.caption) || charOf(g.alt), g.caption));
  const active = sel && selectable.some((c) => c.name === sel.name) ? sel : null;
  const fbArt = entry.art ? null : fallbackArt(entry, mainChar);
  const artSrc = active ? active.art : entry.art?.src || fbArt?.src;
  const artPos = active ? active.pos : entry.art?.pos || fbArt?.pos;
  const artAlt = active ? `Artwork ${active.name}` : entry.art?.alt || fbArt?.alt;
  // Light Cone yang ditampilkan: milik karakter terpilih/utama,
  // atau semua khas banner ini (Fase 2, rerun 4.8, entri Light Cone).
  let lcItems = [];
  if (/light cone/i.test(entry.title)) {
    // Fase 1 versi 4.8 sesuai content.json (daftar lama 4.7
    // Acheron/Imbibitor/Jing Yuan/Aha sudah tidak berlaku).
    lcItems = [
      { lc: LC.noshifts, owner: 'Ellen Joe' },
      { lc: LC.shine, owner: 'Astra Yao' },
      { lc: LC.rise, owner: 'Robin • Summeretto' },
    ];
  } else if (active?.lc) lcItems = [{ lc: active.lc, owner: active.name }];
  else if (/indelible coterie · fase 2/i.test(entry.title)) {
    lcItems = [
      { lc: LC.along, owner: 'Acheron' },
      { lc: LC.brighter, owner: 'Imbibitor Lunae' },
      { lc: LC.dawn, owner: 'Jing Yuan' },
    ];
  } else if (/rerun/i.test(entry.title) && sectionId === 'next') {
    lcItems = [
      { lc: LC.rise, owner: 'Robin • Summeretto' },
      { lc: LC.summer, owner: 'Aventurine • Waveflair' },
    ];
  } else if (mainChar?.lc) lcItems = [{ lc: mainChar.lc, owner: mainChar.name }];
  const pick = (ch) => (e) => {
    e.stopPropagation();
    setSel((cur) => (cur && cur.name === ch.name ? null : ch));
  };
  const ribbon =
    (sectionId === 'banner' || sectionId === 'next') && entry.fiveStar
      ? entry.status === 'done'
        ? 'Selesai'
        : entry.status === 'next'
          ? 'Akan Datang'
          : 'Rate Up'
      : RIBBON[sectionId] || '';
  const countdown =
    !Number.isNaN(entry.end) && entry.end > now && entry.status !== 'next'
      ? { label: 'Berakhir dalam', at: entry.end }
      : !Number.isNaN(entry.start) && entry.start > now
        ? { label: 'Mulai dalam', at: entry.start }
        : null;
  return (
    <article
      data-entry
      data-key={entryKey}
      className={`entry gacha gacha-${variant}${entry.status === 'done' ? ' is-done' : ''}`}
    >
      <div className="gacha-art">
        {artSrc ? (
          <img
            key={artSrc}
            className="gacha-art-img"
            src={artSrc}
            srcSet={srcSetFor(artSrc)}
            sizes={variant === 'tile' ? TILE_SIZES : ART_SIZES}
            alt={artAlt}
            loading="lazy"
            decoding="async"
            style={artPos ? { objectPosition: artPos } : undefined}
          />
        ) : (
          <div className="gacha-art-fallback" aria-hidden="true" />
        )}
        <div className="gacha-shade" aria-hidden="true" />
        <div className="gacha-top">
          {ribbon && <span className="gacha-ribbon">{ribbon}</span>}
          {entry.badgeHtml && (
            <span dangerouslySetInnerHTML={{ __html: entry.badgeHtml }} />
          )}
        </div>
        <div className="gacha-head">
          {(active ? active.star : entry.fiveStar) && (
            <div className="gacha-stars" aria-label={`Kelangkaan ${active ? active.star.length : 5} bintang`}>
              {active ? active.star : '★★★★★'}
            </div>
          )}
          <h3 className="gacha-title">{active ? active.name : entry.title}</h3>
          {active && <p className="gacha-subtitle">{entry.title}</p>}
          {active?.elemLabel ? (
            <div className="gacha-chips">
              <span className="gacha-chip" data-el={active.elem}>
                {active.elemLabel} · {active.pathLabel}
              </span>
              {active.lc && <span className="gacha-chip">Light Cone: {active.lc.name}</span>}
            </div>
          ) : (entry.chips.length > 0 || entry.elemLabel) && (
            <div className="gacha-chips">
              {entry.elemLabel && (
                <span className="gacha-chip" data-el={entry.elem || undefined}>
                  {entry.elemLabel}
                  {entry.pathLabel ? ` · ${entry.pathLabel.replace(/^Path · /, '')}` : ''}
                </span>
              )}
              {entry.chips.map((chip) => (
                <span
                  key={chip.name}
                  className="gacha-chip"
                  data-el={chip.elem || undefined}
                >
                  {chip.star && <b className="star">{chip.star}</b>} {chip.name}
                  {chip.small ? <small>{chip.small}</small> : null}
                </span>
              ))}
            </div>
          )}
          {(entry.dates || countdown) && (
            <p className="gacha-dates dates">
              {entry.dates}
              {countdown && (
                <>
                  {' · '}
                  <span className="gacha-count">
                    {countdown.label}{' '}
                    <b
                      className="timer-inline"
                      data-countdown={new Date(countdown.at).toISOString()}
                    >
                      —
                    </b>
                  </span>
                </>
              )}
            </p>
          )}
        </div>
      </div>
      <div className="gacha-body">
        <div className="inti">
          <span className="inti-label">Intinya</span>
          <p className="inti-text">{summaryOf(entry)}</p>
          <p className="inti-meta">
            {entry.status && (
              <b className={`inti-status st-${entry.status}`}>
                {STATUS_TEXT[entry.status] || entry.status}
              </b>
            )}
            {!Number.isNaN(entry.end) && entry.status !== 'next' && (
              <span className="inti-when">
                {entry.status === 'done' ? 'Berakhir' : 'Berakhir'}{' '}
                <b>{fmtDay(entry.end)}</b>
                {countdown && (
                  <>
                    {' · sisa '}
                    <b
                      className="timer-inline"
                      data-countdown={new Date(countdown.at).toISOString()}
                    >
                      —
                    </b>
                  </>
                )}
              </span>
            )}
            {!Number.isNaN(entry.start) && entry.status === 'next' && (
              <span className="inti-when">
                Mulai <b>{fmtDay(entry.start)}</b>
                {countdown && (
                  <>
                    {' · dalam '}
                    <b
                      className="timer-inline"
                      data-countdown={new Date(countdown.at).toISOString()}
                    >
                      —
                    </b>
                  </>
                )}
              </span>
            )}
            {entry.rewardText && (
              <span className="inti-reward">Hadiah: {entry.rewardText}</span>
            )}
          </p>
        </div>
        {entry.codes && (
          <div dangerouslySetInnerHTML={{ __html: entry.codes }} />
        )}
        {(entry.detailHtml || selectable.length > 0 || lcItems.length > 0 || entry.art?.note) && (
          <>
            <div className="more gacha-detail">
              {entry.art?.note && <p className="gacha-note">{entry.art.note}</p>}
              {selectable.length > 0 && (
                <div className="portrait-row" aria-label="Karakter banner — ketuk untuk mengganti gambar">
                  {selectable.map((ch) => (
                    <button
                      key={ch.name}
                      type="button"
                      className={`portrait${ch.wide ? ' portrait-wide' : ''}${active?.name === ch.name ? ' active' : ''}`}
                      title={ch.caption}
                      aria-pressed={active?.name === ch.name}
                      aria-label={`Tampilkan ${ch.name} di banner`}
                      onClick={pick(ch)}
                      onMouseEnter={() => preload(ch.art)}
                      onFocus={() => preload(ch.art)}
                      onTouchStart={() => preload(ch.art)}
                    >
                      <img src={thumbFor(ch.art)} srcSet={portraitSrcSet(ch.art)} sizes={ch.wide ? '(max-width: 760px) calc(100vw - 68px), 360px' : '360px'} alt="" loading="lazy" decoding="async" style={ch.pos ? { objectPosition: ch.pos } : undefined} />
                      <span>{ch.caption}</span>
                    </button>
                  ))}
                </div>
              )}
              <LightConeRow items={lcItems} />
              {entry.detailHtml && (
                <div dangerouslySetInnerHTML={{ __html: entry.detailHtml }} />
              )}
            </div>
            <button type="button" className="more-btn" aria-expanded="false">
              <span>Detail lengkap</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default function App() {
  const { meta, chapters, spreads } = content;
  const [route, setRoute] = useState(() => parseRoute());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState('');
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [heroChar, setHeroChar] = useState(null);
  const [menuBurst, setMenuBurst] = useState(null);
  // Header HP menyusut saat scroll ke bawah (kotak cari sembunyi,
  // diganti tombol ikon cari) supaya tidak memakan seperlima layar.
  const [headCompact, setHeadCompact] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBurstTimer = useRef(null);
  const mainRef = useRef(null);
  const stickyHeadRef = useRef(null);
  const tabsRef = useRef(null);
  const searchInputRef = useRef(null);
  const toastTimer = useRef(null);
  const firstRoute = useRef(true);

  const sections = useMemo(() => {
    const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));
    const map = {};
    SECTION_IDS.forEach((id, i) => {
      const ch = byId[id];
      if (!ch) return;
      const nextId = SECTION_IDS[i + 1];
      const end = nextId && byId[nextId] ? byId[nextId].spread : spreads.length;
      const html = spreads
        .slice(ch.spread, end)
        .flatMap((sp) => [sp.left.html, sp.right.html])
        .map(cleanHtml)
        .join('\n');
      map[id] = { id, label: ch.label.replace(/^Bab \d+ · /, ''), html };
    });
    return map;
  }, [chapters, spreads]);

  // Indeks entri untuk pencarian global + filter status. Dibangun
  // sekali dari string HTML (DOMParser, tidak menempel ke halaman).
  // Seksi prioritas + hitung-mundur tidak lagi dirender di Beranda
  // (isinya duplikat Fokus Hari Ini + Tenggat Terdekat), jadi tidak
  // diindeks supaya hasil pencarian tidak menunjuk entri yang hilang.
  const entryIndex = useMemo(() => {
    const parser = new DOMParser();
    const list = [];
    const byKey = {};
    for (const id of SECTION_IDS) {
      if (id === 'prioritas' || id === 'hitung-mundur') continue;
      const sec = sections[id];
      if (!sec) continue;
      const doc = parser.parseFromString(sec.html, 'text/html');
      doc.querySelectorAll('[data-entry]').forEach((el, i) => {
        const key = `${id}:${i}`;
        const badge = el.querySelector('.badge');
        let status = null;
        let start = NaN;
        let end = NaN;
        if (badge) {
          start = Date.parse(badge.getAttribute('data-start') || '');
          end = Date.parse(badge.getAttribute('data-end') || '');
          if (badge.hasAttribute('data-auto-status')) {
            status = statusOf(start, end);
            // Endgame tidak pernah hilang, periodenya saja berganti:
            // tidak ada status "Segera Berakhir" di sana (arahan pemilik
            // 14 Des 2026), kartunya tetap Sedang Berjalan.
            if (id === 'endgame' && status === 'soon') status = 'live';
          } else {
            const m = badge.className.match(/\bb-(live|soon|next|done)\b/);
            status = m ? m[1] : null;
          }
        }
        const title =
          el.querySelector('h3')?.textContent.trim() ||
          el.querySelector('.t1')?.textContent.trim() ||
          el.textContent.trim().slice(0, 60);
        // Gabung simpul teks dengan spasi supaya cuplikan tidak
        // menempel antar-elemen ("23 DesVersi 4.7...").
        const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const parts = [];
        while (walker.nextNode()) {
          const t = walker.currentNode.textContent.trim();
          if (t) parts.push(t);
        }
        let text = parts.join(' ');
        if (text.startsWith(title)) text = text.slice(title.length).trim();
        const item = {
          key,
          section: id,
          page: SECTION_PAGE[id],
          pageLabel:
            SECTION_PAGE[id] === ''
              ? 'Beranda'
              : PAGES.find((p) => p.route === SECTION_PAGE[id]).label,
          title,
          text: `${title} ${text}`,
          snippet: text,
          status,
          start,
          end,
        };
        list.push(item);
        byKey[key] = item;
      });
    }
    return { list, byKey };
  }, [sections]);

  // Blok terstruktur gaya banner gacha per seksi kategori.
  const sectionBlocks = useMemo(() => {
    const map = {};
    // Seputar Info sengaja TIDAK masuk blok gacha: formatnya dokumen
    // blog satu lembar kertas (arahan pemilik 14 Des 2026), dirender
    // apa adanya lewat renderSection + kelas .blog-section.
    for (const id of ['patch', 'banner', 'endgame', 'event', 'livestream', 'next']) {
      if (!sections[id]) continue;
      const blocks = parseBlocks(sections[id]);
      if (id === 'endgame') {
        // Arahan pemilik 14 Des 2026: urutan Endgame yang paling baru
        // di depan. Diurutkan otomatis dari tanggal mulai periode
        // (data-start badge; kartu dua periode bersambung memakai
        // mulai periode terbarunya) menurun, jadi periode baru
        // berikutnya langsung naik ke depan tanpa ubah data.
        // Blok non-entri (pembuka/penutup) tetap di tempatnya;
        // entri terurut mengisi slot entri yang ada.
        // Mode endgame tidak pernah hilang — periodenya saja yang
        // berganti — jadi status "Segera Berakhir" tidak dipakai
        // di sini: kartu tetap "Sedang Berjalan" dengan hitung
        // mundur ganti periodenya (data-no-soon dibaca dynamic.js).
        const sorted = blocks
          .filter((b) => b.type === 'entry')
          .map((b) => {
            if (b.entry.status === 'soon') b.entry.status = 'live';
            b.entry.badgeHtml = b.entry.badgeHtml.replace(
              'data-auto-status',
              'data-auto-status data-no-soon',
            );
            return b;
          })
          .sort((a, b) => {
            const sa = Number.isNaN(a.entry.start) ? -Infinity : a.entry.start;
            const sb = Number.isNaN(b.entry.start) ? -Infinity : b.entry.start;
            return sb - sa || a.entry.entryIndex - b.entry.entryIndex;
          });
        let next = 0;
        map[id] = blocks.map((b) => (b.type === 'entry' ? sorted[next++] : b));
      } else {
        map[id] = blocks;
      }
    }
    return map;
  }, [sections]);

  const heroImg = useMemo(() => {
    const m = spreads[0].right.html.match(/<img src="([^"]+)" alt="([^"]*)"/);
    return m ? { src: m[1], alt: m[2] } : null;
  }, [spreads]);

  const searching = query.trim().length > 0;
  const results = useMemo(() => {
    if (!searching) return [];
    const q = query.trim().toLowerCase();
    return entryIndex.list.filter((e) => e.text.toLowerCase().includes(q));
  }, [query, searching, entryIndex]);

  // Panel "Fokus hari ini" Beranda: diringkas murni dari tanggal
  // entri di content.json — tenggat berakhir ≤7 hari ke depan dan
  // double-drop yang sedang jalan. Tanpa fakta game baru.
  const focus = useMemo(() => {
    const now = Date.now();
    const horizon = now + WINDOW_MS;
    const codesEnd = Date.parse(meta.codesExpire);
    const seen = new Set();
    const items = [];
    for (const e of entryIndex.list) {
      if (e.section === 'prioritas' || e.section === 'hitung-mundur') continue;
      // Baris kode di panel sudah mewakili tenggat kode livestream.
      if (e.end === codesEnd) continue;
      const ending = !Number.isNaN(e.end) && e.end > now && e.end <= horizon;
      const starting =
        !Number.isNaN(e.start) && e.start > now && e.start <= horizon;
      if (!ending && !starting) continue;
      const when = ending ? e.end : e.start;
      const dedupe = `${e.title}|${when}|${ending ? 'end' : 'start'}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      items.push({
        ...e,
        when,
        kind: ending ? 'end' : 'start',
        tag: /planar fissure|realm of the strange/i.test(e.title)
          ? 'Double drop'
          : starting
            ? 'Mulai'
            : e.pageLabel,
      });
    }
    items.sort((a, b) => a.when - b.when);
    return items.slice(0, 5);
  }, [entryIndex, meta.codesExpire]);

  // Tombol pasang PWA: hanya muncul bila browser menawarkannya.
  const [installEvt, setInstallEvt] = useState(null);
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  // Burst stiker menu: singkat, transform/opacity saja, dan mati
  // total saat pengguna meminta reduced motion.
  const spawnMenuBurst = (event, menu = HOME_MENU) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(rect.left + rect.width / 2, 44), window.innerWidth - 44);
    const y = Math.min(Math.max(rect.top + rect.height / 2, 44), window.innerHeight - 44);
    window.clearTimeout(menuBurstTimer.current);
    setMenuBurst({
      id: `${Date.now()}-${Math.random()}`,
      x,
      y,
      kind: menu.burst || 'march7',
      accent: menu.accent || '#00d5ff',
    });
    menuBurstTimer.current = window.setTimeout(() => setMenuBurst(null), 720);
  };

  // Klik menu apa pun = keluar dari mode pencarian (kritik #1):
  // hasil pencarian tidak lagi menempel saat halaman sudah berpindah,
  // termasuk klik menu halaman yang sama (hash tidak berubah).
  const navClick = (menu) => (e) => {
    spawnMenuBurst(e, menu);
    setQuery('');
    setSearchOpen(false);
  };

  // Header HP menyusut saat scroll ke bawah, kembali penuh di dekat
  // atas. Listener pasif; state hanya berubah saat melewati ambang.
  useEffect(() => {
    let compact = false;
    const onScroll = () => {
      const y = window.scrollY;
      const next = compact ? y > 60 : y > 170;
      if (next !== compact) {
        compact = next;
        setHeadCompact(next);
        if (!next) setSearchOpen(false);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Tinggi header lengket diukur langsung dari tampilan sebenarnya
  // dan disimpan sebagai CSS variable --sticky-head-h. Panel Code
  // Redeem Terbaru mulai tepat di bawah bar menu navigasi memakai
  // nilai ini, jadi tetap pas saat header HP menyusut, layar
  // diputar, atau ukuran jendela berubah (bukan offset tebakan).
  useEffect(() => {
    const head = stickyHeadRef.current;
    if (!head) return undefined;
    const root = document.documentElement;
    const measure = () => {
      const h = Math.ceil(head.getBoundingClientRect().height);
      root.style.setProperty('--sticky-head-h', `${h}px`);
    };
    measure();
    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(head);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      root.style.removeProperty('--sticky-head-h');
    };
  }, []);

  // Menu aktif otomatis digeser masuk layar di HP (kritik #7),
  // tanpa menggeser halaman secara vertikal.
  useEffect(() => {
    const tabs = tabsRef.current;
    const active = tabs?.querySelector('a.active');
    if (!tabs || !active) return;
    const left = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
    tabs.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
    tabs.parentElement?.classList.toggle(
      'at-end',
      tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 4,
    );
  }, [route.page, searching]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  useEffect(() => {
    if (!redeemOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setRedeemOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [redeemOpen]);

  // Routing hash: dengarkan perubahan (termasuk tombol kembali).
  useEffect(() => {
    const onHash = () => {
      const r = parseRoute();
      if (r.legacy) {
        window.history.replaceState(null, '', `#/${r.page}`);
      }
      setRoute(r);
      setFilter('all');
      // Navigasi apa pun (menu, tautan isi, tombol kembali) keluar
      // dari mode pencarian.
      setQuery('');
    };
    onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Setelah halaman berganti: tandai entri dengan kunci indeks,
  // segarkan status/hitung mundur, gulir ke atas atau ke entri tujuan.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    root.querySelectorAll('[data-section-id]').forEach((sec) => {
      const sid = sec.getAttribute('data-section-id');
      sec.querySelectorAll('[data-entry]').forEach((el, i) => {
        // Kartu gacha sudah membawa kunci urutan aslinya (urutan
        // tampil Endgame diurutkan dari yang paling baru); kunci
        // itu jangan ditimpa urutan DOM supaya filter/pencarian
        // tetap menunjuk entri yang benar.
        if (!el.getAttribute('data-key')) {
          el.setAttribute('data-key', `${sid}:${i}`);
        }
      });
    });
    const todayEl = root.querySelector('#today-date');
    if (todayEl) {
      todayEl.textContent = new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    // Baris tenggat Beranda diberi hitung mundur langsung (pengganti
    // seksi "Empat Jam Pasir" yang digabung ke Tenggat Terdekat).
    root.querySelectorAll('.u-row[data-end]').forEach((row) => {
      if (row.querySelector('.u-count')) return;
      const body = row.querySelector('.u-body');
      if (!body) return;
      const count = document.createElement('div');
      count.className = 'u-count';
      count.innerHTML =
        'Berakhir dalam <b class="timer-inline" data-countdown="' +
        row.getAttribute('data-end') +
        '">—</b>';
      body.appendChild(count);
    });
    refreshDynamic(root);
    // Chip karakter: warnai menurut elemen yang tertulis di isi
    // (mis. "Quantum · Elation") — hanya pewarnaan, bukan fakta baru.
    root.querySelectorAll('.char-chip').forEach((chip) => {
      const small = chip.querySelector('small');
      if (!small || chip.dataset.el) return;
      const el = small.textContent.split('·')[0].trim().toLowerCase();
      if (/^(quantum|ice|fire|lightning|wind|physical|imaginary)$/.test(el)) {
        chip.dataset.el = el;
      }
    });
    if (route.entry) {
      const target = root.querySelector(`[data-key="${route.entry}"]`);
      if (target) {
        target.classList.add('open', 'flash');
        target.scrollIntoView({ block: 'center' });
        const t = setTimeout(() => target.classList.remove('flash'), 2400);
        return () => clearTimeout(t);
      }
    }
    if (!firstRoute.current && !searching) window.scrollTo(0, 0);
    firstRoute.current = false;
  }, [route, searching]);

  // Interval ringan: 1 detik hanya teks angka hitung mundur,
  // 60 detik label status. State `codeClock` ikut diperbarui tiap
  // menit supaya kode redeem di panel (dirender React, bukan DOM)
  // berubah jadi "kadaluarsa" tanpa perlu muat ulang halaman.
  const [, setCodeClock] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => {
      if (!document.hidden) refreshCountdowns(mainRef.current);
    }, 1000);
    const slow = setInterval(() => {
      refreshDynamic(mainRef.current);
      setCodeClock((n) => n + 1);
    }, 60000);
    return () => {
      clearInterval(tick);
      clearInterval(slow);
    };
  }, []);

  // Filter status di dalam halaman kategori. Judul bagian (dan
  // artwork pembukanya) yang tidak punya kartu cocok ikut
  // disembunyikan — tidak ada lagi judul yatim dengan area kosong
  // besar (kritik #2).
  useEffect(() => {
    const root = mainRef.current;
    if (!root || searching) return;
    root.querySelectorAll('[data-entry][data-key]').forEach((el) => {
      const item = entryIndex.byKey[el.getAttribute('data-key')];
      const show = filter === 'all' || (item && item.status === filter);
      el.classList.toggle('hidden-entry', !show);
    });
    const visible = (el) => !el.classList.contains('hidden-entry');
    // Seksi gaya banner: kelompok = judul/artwork + entri sesudahnya
    // sampai judul berikutnya.
    root.querySelectorAll('.gacha-section').forEach((sec) => {
      const sectionVisible = [...sec.querySelectorAll('[data-entry]')].some(visible);
      let group = [];
      const flush = () => {
        const entries = group.flatMap((n) =>
          n.matches('[data-entry]') ? [n] : [...n.querySelectorAll('[data-entry]')],
        );
        const hide =
          (entries.length > 0 && !entries.some(visible)) ||
          (filter !== 'all' && !sectionVisible);
        group.forEach((n) => {
          if (!n.matches('[data-entry]')) n.classList.toggle('hidden-entry', hide);
          if (n.classList.contains('tile-grid')) n.classList.toggle('hidden-entry', hide);
        });
        group = [];
      };
      [...sec.children].forEach((node) => {
        // Judul baru memulai kelompok hanya bila kelompok berjalan
        // sudah punya entri (judul + catatan pembuka berurutan tetap
        // satu kelompok dengan entri sesudahnya).
        const groupHasEntry = group.some(
          (n) => n.matches('[data-entry]') || n.querySelector('[data-entry]'),
        );
        if (node.classList.contains('gacha-intro') && groupHasEntry) flush();
        group.push(node);
      });
      flush();
    });
    // Seksi isi biasa (linimasa): judul seksi disembunyikan bila
    // seluruh entrinya tersaring; seksi tanpa entri (penutup) tetap.
    root.querySelectorAll('.section:not(.gacha-section)').forEach((sec) => {
      const entries = [...sec.querySelectorAll('[data-entry]')];
      if (!entries.length) return;
      const hide = !entries.some(visible);
      sec.querySelector('.section-title')?.classList.toggle('hidden-entry', hide);
      sec.classList.toggle('section-filtered-empty', hide);
    });
  }, [filter, route, searching, entryIndex]);

  const copyCode = (code, btn) => {
    const done = () => {
      showToast(`Kode ${code} tersalin`);
      if (navigator.vibrate) navigator.vibrate(30);
      if (btn) {
        const old = btn.textContent;
        btn.textContent = 'Tersalin ✓';
        setTimeout(() => {
          btn.textContent = old;
        }, 1800);
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(done, () => fallbackCopy());
    } else fallbackCopy();
    function fallbackCopy() {
      // Cadangan bila Clipboard API ditolak (mis. dokumen tak fokus).
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      ta.remove();
      if (ok) done();
      else showToast(`Salin manual kode ini: ${code}`);
    }
  };

  const onMainClick = (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn && !copyBtn.disabled && copyBtn.getAttribute('aria-disabled') !== 'true') {
      copyCode(copyBtn.getAttribute('data-copy'), copyBtn);
      return;
    }
    const legacy = e.target.closest('a[href^="#"]');
    if (legacy) {
      const raw = legacy.getAttribute('href').slice(1);
      if (raw && !raw.startsWith('/') && raw in LEGACY_HASH) {
        e.preventDefault();
        window.location.hash = `#/${LEGACY_HASH[raw]}`;
        return;
      }
    }
    const moreBtn = e.target.closest('.more-btn');
    if (moreBtn) {
      const entry = moreBtn.closest('[data-entry]');
      const open = entry?.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      const label = moreBtn.querySelector('span');
      if (label) label.textContent = open ? 'Tutup detail' : 'Detail lengkap';
    }
  };

  const goResult = (item) => {
    setQuery('');
    window.location.hash = `#/${item.page}?e=${encodeURIComponent(item.key)}`;
    // Bila sudah di halaman yang sama, hashchange tetap terpicu karena
    // query berubah; bila hash persis sama, paksa gulir manual.
    setTimeout(() => {
      const target = mainRef.current?.querySelector(`[data-key="${item.key}"]`);
      if (target) {
        target.classList.add('open', 'flash');
        target.scrollIntoView({ block: 'center' });
        setTimeout(() => target.classList.remove('flash'), 2400);
      }
    }, 60);
  };

  const currentPage = PAGES.find((p) => p.route === route.page);

  // Judul tab + deskripsi + kartu pratinjau tautan mengikuti halaman.
  // Tanpa ini semua rute memakai judul yang sama sehingga bookmark,
  // riwayat, hasil pencarian, dan pratinjau share tidak bisa dibedakan.
  useEffect(() => {
    if (searching) {
      const q = query.trim();
      applySeo({
        title: `Cari “${q}” · HSR ${meta.version}`,
        description: `Hasil pencarian “${q}” di info Honkai: Star Rail ${meta.version}: banner, event, endgame, kode redeem, dan tenggat.`,
        path: '',
      });
      return;
    }
    if (!currentPage) {
      applySeo({ title: SITE_NAME, description: SITE_DESC, path: '' });
      return;
    }
    applySeo({
      title: `${currentPage.label} · HSR ${meta.version}`,
      description: currentPage.desc,
      path: `#/${currentPage.route}`,
    });
  }, [searching, query, currentPage, meta.version]);

  const visibleCount =
    filter === 'all' || !currentPage
      ? null
      : entryIndex.list.filter(
          (e) => e.page === route.page && e.status === filter,
        ).length;

  const renderSection = (id, heading) => {
    const sec = sections[id];
    if (!sec) return null;
    return (
      <section
        key={id}
        data-section-id={id}
        className={id === 'seputar-info' ? 'section blog-section' : 'section'}
      >
        {heading !== false && <h2 className="section-title">{heading || sec.label}</h2>}
        <div className="section-body" dangerouslySetInnerHTML={{ __html: sec.html }} />
      </section>
    );
  };

  // Seksi kategori gaya banner gacha: entri banner besar bertumpuk,
  // entri event/endgame sebagai tile dalam grid.
  const renderSectionGacha = (id) => {
    const blocks = sectionBlocks[id];
    if (!blocks) return renderSection(id, false);
    const variant = id === 'event' || id === 'endgame' ? 'tile' : 'banner';
    const out = [];
    let tileRun = [];
    const flushTiles = () => {
      if (tileRun.length) {
        out.push(
          <div key={`tiles-${out.length}`} className="tile-grid">
            {tileRun}
          </div>,
        );
        tileRun = [];
      }
    };
    blocks.forEach((block, i) => {
      if (block.type === 'entry') {
        const el = (
          <GachaEntry
            key={`${id}-${i}`}
            entry={block.entry}
            sectionId={id}
            variant={variant}
            entryKey={`${id}:${block.entry.entryIndex}`}
          />
        );
        if (variant === 'tile') tileRun.push(el);
        else out.push(el);
        return;
      }
      flushTiles();
      if (block.type === 'art') {
        out.push(
          <figure key={`${id}-${i}`} className="gacha-wide-art">
            <img src={block.art.src} srcSet={srcSetFor(block.art.src)} sizes={ART_SIZES} alt={block.art.alt} loading="lazy" decoding="async" />
            {(block.art.caption || block.art.note) && (
              <figcaption>{block.art.note || block.art.caption}</figcaption>
            )}
          </figure>,
        );
      } else {
        out.push(
          <div
            key={`${id}-${i}`}
            className="gacha-intro"
            dangerouslySetInnerHTML={{ __html: block.html }}
          />,
        );
      }
    });
    flushTiles();
    return (
      <section key={id} data-section-id={id} className="section gacha-section">
        {out}
      </section>
    );
  };

  return (
    <div className={`app route-${route.page || 'beranda'}`}>
      {/* Hiasan background HSR: rel bintang + rasi (SVG) dan stiker
          Pom-Pom/Bangboo berbingkai HUD di margin. Di belakang konten,
          tidak menerima klik, gerak melayang transform saja. */}
      <div className="bg-decor" aria-hidden="true">
        <svg className="bg-rail" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
          <g fill="none" strokeLinecap="round">
            <path d="M-80 780 C 360 640, 760 700, 1520 420" stroke="rgba(0,213,255,0.20)" strokeWidth="3" />
            <path d="M-80 812 C 360 672, 760 732, 1520 452" stroke="rgba(255,46,136,0.16)" strokeWidth="3" />
            <path d="M-80 796 C 360 656, 760 716, 1520 436" stroke="rgba(252,238,10,0.20)" strokeWidth="10" strokeDasharray="4 46" />
            <path d="M-60 180 C 420 260, 980 120, 1500 240" stroke="rgba(125,238,255,0.10)" strokeWidth="2" strokeDasharray="2 14" />
            <polyline points="120,140 260,90 420,150 560,80" stroke="rgba(125,238,255,0.28)" strokeWidth="1.5" />
            <polyline points="980,640 1120,560 1260,620 1380,540" stroke="rgba(255,122,184,0.26)" strokeWidth="1.5" />
          </g>
          <g fill="#bff3ff">
            <circle cx="120" cy="140" r="3" /><circle cx="260" cy="90" r="2.4" />
            <circle cx="420" cy="150" r="3" /><circle cx="560" cy="80" r="2.2" />
            <circle cx="980" cy="640" r="2.6" /><circle cx="1120" cy="560" r="3" />
            <circle cx="1260" cy="620" r="2.4" /><circle cx="1380" cy="540" r="3" />
            <circle cx="180" cy="420" r="2" opacity="0.7" /><circle cx="700" cy="180" r="2" opacity="0.6" />
            <circle cx="1180" cy="160" r="2.2" opacity="0.7" /><circle cx="80" cy="640" r="2" opacity="0.6" />
            <circle cx="1320" cy="780" r="2.2" opacity="0.6" /><circle cx="860" cy="820" r="2" opacity="0.5" />
          </g>
          <g fill="#fcee0a" opacity="0.38">
            <path d="M640 300 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4 z" />
            <path d="M220 560 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z" />
            <path d="M1240 300 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z" />
          </g>
          {/* lapisan rapat tambahan: rel silang, rasi, cincin HUD */}
          <g fill="none" strokeLinecap="round">
            <path d="M-60 520 C 300 430, 620 560, 980 470 S 1380 350, 1520 390" stroke="rgba(179,136,255,0.16)" strokeWidth="2.5" />
            <path d="M-60 548 C 300 458, 620 588, 980 498 S 1380 378, 1520 418" stroke="rgba(0,255,157,0.10)" strokeWidth="2" strokeDasharray="3 18" />
            <path d="M120 900 C 360 700, 520 760, 760 610 S 1180 430, 1460 500" stroke="rgba(0,213,255,0.12)" strokeWidth="2" strokeDasharray="10 16" />
            <polyline points="80,300 190,250 300,315 430,255 540,320" stroke="rgba(255,122,184,0.22)" strokeWidth="1.4" />
            <polyline points="900,180 1020,120 1140,190 1270,125 1390,185" stroke="rgba(125,238,255,0.22)" strokeWidth="1.4" />
            <polyline points="240,760 370,690 500,750 640,675" stroke="rgba(252,238,10,0.18)" strokeWidth="1.4" />
            <circle cx="1180" cy="430" r="86" stroke="rgba(0,213,255,0.13)" strokeWidth="1.5" strokeDasharray="8 12" />
            <circle cx="1180" cy="430" r="58" stroke="rgba(255,46,136,0.13)" strokeWidth="1.5" />
            <circle cx="250" cy="470" r="70" stroke="rgba(179,136,255,0.14)" strokeWidth="1.5" strokeDasharray="6 10" />
            <circle cx="720" cy="760" r="96" stroke="rgba(0,255,157,0.10)" strokeWidth="1.5" strokeDasharray="4 14" />
          </g>
          <g fill="#dff8ff">
            <circle cx="80" cy="300" r="2.6" /><circle cx="190" cy="250" r="2.2" />
            <circle cx="300" cy="315" r="2.8" /><circle cx="430" cy="255" r="2.2" />
            <circle cx="540" cy="320" r="2.6" /><circle cx="900" cy="180" r="2.4" />
            <circle cx="1020" cy="120" r="2.8" /><circle cx="1140" cy="190" r="2.2" />
            <circle cx="1270" cy="125" r="2.6" /><circle cx="1390" cy="185" r="2.2" />
            <circle cx="240" cy="760" r="2.4" /><circle cx="370" cy="690" r="2.8" />
            <circle cx="500" cy="750" r="2.2" /><circle cx="640" cy="675" r="2.6" />
            <circle cx="60" cy="90" r="1.8" opacity="0.7" /><circle cx="360" cy="60" r="1.6" opacity="0.6" />
            <circle cx="760" cy="90" r="1.8" opacity="0.7" /><circle cx="1080" cy="70" r="1.6" opacity="0.6" />
            <circle cx="1360" cy="90" r="1.8" opacity="0.7" /><circle cx="140" cy="840" r="1.8" opacity="0.6" />
            <circle cx="980" cy="850" r="1.8" opacity="0.6" /><circle cx="1280" cy="700" r="1.7" opacity="0.65" />
          </g>
          <g fill="#ff7ab8" opacity="0.35">
            <path d="M470 470 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z" />
            <path d="M920 560 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z" />
            <path d="M1120 760 l2.5 7.5 7.5 2.5 -7.5 2.5 -2.5 7.5 -2.5 -7.5 -7.5 -2.5 7.5 -2.5 z" />
          </g>
        </svg>
        <img className="bg-map" src="images/map-baru-starfroster-taman-hiburan.webp" alt="" loading="lazy" decoding="async" />
        <BgDecor route={route.page} />
      </div>
      <a className="skip-link" href="#konten">
        Lewati ke konten
      </a>
      <div ref={stickyHeadRef} className={`sticky-head${headCompact && !searchOpen && !searching ? ' head-compact' : ''}${searchOpen || searching ? ' search-open' : ''}`}>
        <header className="topbar">
          <a
            className="brand menu-pop"
            href="#/"
            style={{ '--menu-accent': HOME_MENU.accent }}
            onClick={navClick(HOME_MENU)}
          >
            <MenuIcon name="home" />
            <span className="brand-text">HSR <span>{meta.version}</span></span>
          </a>
          <button
            type="button"
            className="search-toggle menu-pop"
            style={{ '--menu-accent': '#00d5ff' }}
            aria-label="Buka pencarian"
            onClick={() => {
              setSearchOpen(true);
              setTimeout(() => searchInputRef.current?.focus(), 60);
            }}
          >
            <MenuIcon name="search" />
          </button>
          <div className="search">
            <MenuIcon name="search" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => { if (!query) setSearchOpen(false); }}
              placeholder="Cari banner, event, karakter…"
              aria-label="Cari informasi"
            />
          </div>
          <button
            type="button"
            className="cta menu-pop"
            style={{ '--menu-accent': REDEEM_MENU.accent }}
            onClick={(e) => { spawnMenuBurst(e, REDEEM_MENU); setRedeemOpen(true); }}
            aria-haspopup="dialog"
          >
            <MenuIcon name="gem" />
            <span className="cta-label-full">Code Redeem Terbaru</span><span className="cta-label-short">Redeem</span>
            <span className="menu-spark" aria-hidden="true">✦</span>
          </button>
        </header>
        <div className="scroll-row-wrap tabs-wrap">
        <nav
          className={"tabs" + (menuOpen ? " menu-open" : "")}
          aria-label="Halaman"
          ref={tabsRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            el.parentElement.classList.toggle(
              'at-end',
              el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
            );
          }}
        >
          <a
            href="#/"
            className={`menu-pop${route.page === '' && !searching ? ' active' : ''}`}
            style={{ '--menu-accent': HOME_MENU.accent }}
            aria-current={route.page === '' && !searching ? 'page' : undefined}
            onClick={navClick(HOME_MENU)}
          >
            <MenuIcon name={HOME_MENU.icon} />
            <span className="tab-label-full">Beranda</span><span className="tab-label-short">Beranda</span>
            <span className="menu-spark" aria-hidden="true">✦</span>
          </a>
          {PAGES.map((p) => (
            <a
              key={p.route}
              href={`#/${p.route}`}
              className={`menu-pop${route.page === p.route && !searching ? ' active' : ''}`}
              style={{ '--menu-accent': p.accent }}
              aria-current={route.page === p.route && !searching ? 'page' : undefined}
              onClick={navClick(p)}
            >
              <MenuIcon name={p.icon} />
              <span className="tab-label-full">{p.label}</span><span className="tab-label-short">{p.short || p.label}</span>
              <span className="menu-spark" aria-hidden="true">✦</span>
            </a>
          ))}
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Tutup menu' : 'Munculkan semua menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span>{menuOpen ? 'Tutup menu' : 'Semua menu'}</span>
            <svg className="menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
          </button>
        </nav>
        </div>
      </div>

      <main id="konten" ref={mainRef} onClick={onMainClick}>
        <div key={searching ? 'search' : route.page || 'beranda'} className="page-enter">
        {searching ? (
          <section className="section search-results">
            {/* Hasil pencarian menggantikan halaman yang punya <h1>,
                jadi tampilan ini butuh satu <h1> agar struktur judul
                tidak melompat dari tanpa-h1 ke <h2>. Teksnya cukup
                untuk pembaca layar; judul visualnya tetap <h2>. */}
            <h1 className="sr-only">Pencarian</h1>
            <h2 className="section-title">
              Hasil pencarian “{query.trim()}” ({results.length})
            </h2>
            {results.length === 0 && (
              <p className="no-result">
                Tidak ada yang cocok untuk “{query.trim()}”. Coba salah satu
                kata kunci ini:
              </p>
            )}
            <div className="search-suggest" aria-label="Saran kata kunci">
              {['Ellen', 'Astra Yao', 'Kode redeem', 'Memory of Chaos', 'Event', 'Light Cone', 'Aventurine']
                .filter((s) => s.toLowerCase() !== query.trim().toLowerCase())
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="suggest-chip menu-pop"
                    style={{ '--menu-accent': '#00d5ff' }}
                    onClick={() => setQuery(s)}
                  >
                    <span className="menu-spark" aria-hidden="true">✦</span>
                    <span>{s}</span>
                  </button>
                ))}
            </div>
            {results.length > 0 && (
              <div className="result-list">
                {results.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className="result-item"
                    onClick={() => goResult(item)}
                  >
                    <span className="result-cat">{item.pageLabel}</span>
                    <span className="result-title">{item.title}</span>
                    <span className="result-snippet">
                      {cutText(item.snippet, 170)}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {/* Hasil sedikit/kosong tidak menyisakan area kosong besar
                (kritik #15): tenggat terdekat + kategori populer. */}
            {results.length <= 3 && (
              <div className="search-extra">
                {focus.length > 0 && (
                  <div>
                    <h3>Tenggat terdekat</h3>
                    <div className="focus-list">
                      {focus.slice(0, 3).map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          className="focus-item"
                          onClick={() => goResult(item)}
                        >
                          <span className="focus-tag">{item.tag}</span>
                          <span className="focus-main">
                            <span className="focus-title">{item.title}</span>
                            <span className="focus-sub">
                              {item.kind === 'start' ? 'Mulai dalam ' : 'Berakhir dalam '}
                              {fmtRemaining(item.when - Date.now())}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <h3>Jelajahi kategori</h3>
                  <CatIndex
                      pages={PAGES}
                      counts={(route) => entryIndex.list.filter((e) => e.page === route).length}
                      onNav={navClick}
                    />
                </div>
              </div>
            )}
          </section>
        ) : route.page === '' ? (
          <>
            <section className="hero-banner">
              {(heroChar || heroImg) && (
                <div className="hero-art-clip" aria-hidden="true">
                <img
                  key={heroChar ? heroChar.art : heroImg.src}
                  className="hero-banner-art gacha-art-img"
                  src={heroChar ? heroChar.art : heroImg.src}
                  srcSet={srcSetFor(heroChar ? heroChar.art : heroImg.src)}
                  sizes={ART_SIZES}
                  alt={heroChar ? `Artwork ${heroChar.name}` : heroImg.alt}
                  style={heroChar?.pos ? { objectPosition: heroChar.pos } : undefined}
                  fetchPriority="high"
                />
                </div>
              )}
              <div className="hero-banner-shade" aria-hidden="true" />
              <div className="hero-banner-content">
                <p className="kicker">Honkai: Star Rail · Versi {meta.version} · Warp</p>
                <h1>{heroChar ? heroChar.name : '“Let Sleeping Sharks Lie”'}</h1>
                <p className="hero-banner-sub">
                  {heroChar
                    ? `Rate-up banner Fase 1 versi 4.8${heroChar.lc ? ` · Light Cone: ${heroChar.lc.name}` : ''}`
                    : 'Ellen Joe — kolaborasi Zenless Zone Zero, banner sepanjang versi'}
                </p>
                <p className="lede">
                  Banner Ellen & Astra Yao berjalan sepanjang versi sampai{' '}
                  <b>1 Feb 2027 03:59 UTC+8</b> · Astra Yao <b>gratis via login</b> ·
                  rerun Robin • Summeretto sampai <b>13 Jan 11:59 waktu server</b>.
                </p>
                <div className="portrait-row hero-portraits" aria-label="Karakter banner — ketuk untuk mengganti gambar">
                  {[CHARACTERS['ellen joe'], CHARACTERS['astra yao'], CHARACTERS.robin, CHARACTERS.aventurine].map((ch) => (
                    <button
                      key={ch.name}
                      type="button"
                      className={`portrait${(heroChar?.name || CHARACTERS['ellen joe'].name) === ch.name ? ' active' : ''}`}
                      aria-pressed={(heroChar?.name || CHARACTERS['ellen joe'].name) === ch.name}
                      aria-label={`Tampilkan ${ch.name} di banner`}
                      onClick={() => setHeroChar(ch.name === CHARACTERS['ellen joe'].name ? null : ch)}
                      onMouseEnter={() => preload(ch.art)}
                      onFocus={() => preload(ch.art)}
                      onTouchStart={() => preload(ch.art)}
                    >
                      <img src={thumbFor(ch.art)} srcSet={portraitSrcSet(ch.art)} sizes="300px" alt="" loading="lazy" decoding="async" style={{ objectPosition: ch.pos }} />
                      <span>{ch.name} {ch.star.length === 5 ? '★5' : '★4'}</span>
                    </button>
                  ))}
                </div>
                <div className="hero-actions">
                  <a
                    className="cta big menu-pop"
                    href="#/banner"
                    style={{ '--menu-accent': '#ff2e88' }}
                    onClick={navClick(PAGES.find((p) => p.route === 'banner'))}
                  >
                    <MenuIcon name="ticket" />
                    <span>Lihat banner</span>
                    <span className="menu-spark" aria-hidden="true">✦</span>
                  </a>
                  <button
                    type="button"
                    className="ghost big menu-pop"
                    style={{ '--menu-accent': REDEEM_MENU.accent }}
                    onClick={(e) => { spawnMenuBurst(e, REDEEM_MENU); setRedeemOpen(true); }}
                    aria-haspopup="dialog"
                  >
                    <MenuIcon name="gem" />
                    <span>Code Redeem Terbaru</span>
                    <span className="menu-spark" aria-hidden="true">✦</span>
                  </button>
                </div>
                <p className="hero-banner-credit">
                  Artwork resmi HoYoverse
                </p>
              </div>
            </section>

            <section className="section read-first" aria-label="Baca ini dulu">
              <h2 className="section-title">Baca ini dulu</h2>
              <p className="read-first-lede">
                Empat hal terpenting di versi 4.8 — sisanya detail di
                halaman kategorinya.
              </p>
              <ol className="read-first-list">
                {READ_FIRST.map((item, i) => (
                  <li key={item.title}>
                    <a className="read-first-item" href={item.href}>
                      <span className="read-first-no" aria-hidden="true">{i + 1}</span>
                      <span className="read-first-main">
                        <span className="read-first-tag">{item.tag}</span>
                        <span className="read-first-title">{item.title}</span>
                        <span className="read-first-sub">{item.sub}</span>
                      </span>
                      <span className="read-first-arrow" aria-hidden="true">→</span>
                    </a>
                  </li>
                ))}
              </ol>
              <p className="read-first-codes">
                <b>Ada kode redeem aktif.</b> Terbaru 5A5VAMGNBAV3
                (50 Stellar Jade) dan STARRAILZZZERO — ketuk untuk menyalin
                di panel Code Redeem Terbaru. Kode livestream 4.8 dan
                HoYoFair sudah kadaluarsa, tinggal arsip tercoret.
              </p>
            </section>

            <section className="section">
              <h2 className="section-title">Jelajahi Kategori</h2>
              <CatIndex
                pages={PAGES}
                counts={(route) => entryIndex.list.filter((e) => e.page === route).length}
                onNav={navClick}
              />
            </section>
          </>
        ) : (
          <>
            <div className="page-head">
              <p className="kicker">
                {route.page === 'versi-4-8'
                  ? 'Honkai: Star Rail · Versi 4.8 · Fase 2 & 5.0'
                  : `Honkai: Star Rail · Versi ${meta.version}`}
              </p>
              {/* Seputar Info langsung membuka inti edisinya: judul
                  halamannya tidak diulang di atas masthead blog.
                  Judul blog di content.json memakai <h2>, jadi satu
                  <h1> khusus pembaca layar disediakan di sini supaya
                  halaman tetap punya judul utama. */}
              {route.page === 'seputar-info' && (
                <h1 className="sr-only">{currentPage.label}</h1>
              )}
              {route.page !== 'seputar-info' && (
                <>
                  <h1 className="page-title">{currentPage.label}</h1>
                  <p className="lede">{currentPage.desc}</p>
                </>
              )}
              {/* Halaman Versi 4.8 isinya semua akan datang, filter
                  status di sana tidak berguna (kritik #5). */}
              {route.page !== 'versi-4-8' && route.page !== 'seputar-info' && (
                <div className="scroll-row-wrap filters-wrap">
                  <div
                    className="filters"
                    role="group"
                    aria-label="Filter status"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      el.parentElement.classList.toggle(
                        'at-end',
                        el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
                      );
                    }}
                  >
                    {FILTERS.filter(
                      // Mode endgame tidak pernah hilang, periodenya
                      // saja yang berganti — filter "Segera Berakhir"
                      // dihapus di halaman Endgame saja (arahan pemilik
                      // 14 Des 2026); halaman lain tetap, karena
                      // banner/event memang berakhir.
                      (f) => route.page !== 'endgame' || f.id !== 'soon',
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={filter === f.id ? 'chip active menu-pop' : 'chip menu-pop'}
                        aria-pressed={filter === f.id}
                        style={{ '--menu-accent': ['#00d5ff', '#00ff9d', '#ff2e88', '#fcee0a', '#9fb4c8'][FILTERS.findIndex((x) => x.id === f.id)] }}
                        onClick={() => setFilter(f.id)}
                      >
                        <span className="menu-spark" aria-hidden="true">✦</span>
                        <span>{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {visibleCount !== null && visibleCount > 0 && (
                <p className="filter-note">
                  Menampilkan {visibleCount} entri berstatus itu.
                </p>
              )}
              {visibleCount === 0 && (
                <div className="filter-empty" role="status">
                  <p>
                    Tidak ada entri berstatus “
                    {FILTERS.find((f) => f.id === filter)?.label}” di halaman
                    ini.
                  </p>
                  <button
                    type="button"
                    className="cta menu-pop"
                    style={{ '--menu-accent': '#fcee0a' }}
                    onClick={() => setFilter('all')}
                  >
                    <span>Tampilkan semua</span>
                  </button>
                </div>
              )}
            </div>
            <CorePanel
              title={route.page === 'seputar-info' ? 'Inti edisi ini' : 'Inti halaman'}
              items={PAGE_CORE[route.page]}
              className={route.page === 'seputar-info' ? 'core-blog' : undefined}
            />
            {currentPage.sections.map((id) =>
              sectionBlocks[id]
                ? renderSectionGacha(id)
                : renderSection(id, id === 'penutup' ? 'Penutup & Catatan' : false),
            )}
            <nav className="page-nav" aria-label="Halaman lain">
              <a
                className="ghost menu-pop"
                href="#/"
                style={{ '--menu-accent': HOME_MENU.accent }}
                onClick={navClick(HOME_MENU)}
              >
                <MenuIcon name="home" />
                <span>← Beranda</span>
              </a>
              {PAGES.filter((p) => p.route !== route.page)
                .slice(0, 3)
                .map((p) => (
                  <a
                    key={p.route}
                    className="ghost menu-pop"
                    href={`#/${p.route}`}
                    style={{ '--menu-accent': p.accent }}
                    onClick={navClick(p)}
                  >
                    <MenuIcon name={p.icon} />
                    <span>{p.label} →</span>
                  </a>
                ))}
            </nav>
          </>
        )}
        </div>

        <footer className="footer">
          {installEvt && (
            <p>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  installEvt.prompt();
                  await installEvt.userChoice;
                  setInstallEvt(null);
                }}
              >
                Pasang di layar utama
              </button>
            </p>
          )}
          <p>
            Halaman penggemar, bukan resmi. Honkai: Star Rail dan seluruh artwork
            (termasuk artwork Light Cone, stiker chibi, dan ikon item hiasan) adalah milik HoYoverse; gambar Light Cone
            dan stiker berasal dari materi resmi HoYoverse/HoYoLAB. Status dan hitung mundur mengikuti tanggal
            perangkatmu.
          </p>
        </footer>

        {redeemOpen && (
          <div className="sheet-overlay" onClick={() => setRedeemOpen(false)}>
            <div
              className="redeem-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Code Redeem Terbaru"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-head">
                <div>
                  <p className="kicker">Kode aktif · ketuk untuk menyalin</p>
                  <h2>Code Redeem Terbaru</h2>
                </div>
                <button type="button" className="sheet-close" aria-label="Tutup panel kode redeem" onClick={() => setRedeemOpen(false)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>
              <p className="sheet-sub">
                Kode aktif per {fmtServerDay(Date.parse(meta.codesUpdated))} — ketuk
                kode untuk menyalin. Hadiahnya di sebelah kanan kode:
              </p>
              <div className="sheet-codes">
                {meta.latestCodes.map(({ code, reward, expire }) => {
                  const dead = codeExpired({ expire });
                  return (
                    <div
                      key={code}
                      className={dead ? 'sheet-code-row expired' : 'sheet-code-row'}
                    >
                      {dead ? (
                        <span
                          className="sheet-code-main"
                          aria-label={`Kode kadaluarsa ${code}, hadiah ${reward}`}
                        >
                          {code}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="sheet-code-main"
                          onClick={(e) => copyCode(code, e.currentTarget)}
                          aria-label={`Salin kode ${code}, hadiah ${reward}`}
                        >
                          {code}
                        </button>
                      )}
                      <span className="sheet-code-reward">{reward}</span>
                    </div>
                  );
                })}
              </div>
              <h3 className="sheet-archive-title">Arsip kode HoYoFair — sudah hangus</h3>
              <p className="sheet-sub">
                Berakhir {fmtServerDay(Date.parse(meta.expiredCodes[0]?.expire || meta.codesUpdated))}{' '}
                pukul 23:59 UTC+8, tercoret dan tidak bisa diketuk salin:
              </p>
              <div className="sheet-codes">
                {meta.expiredCodes.map(({ code, reward }) => (
                  <div key={code} className="sheet-code-row expired">
                    <span className="sheet-code-main" aria-label={`Kode kadaluarsa ${code}, hadiah ${reward}`}>
                      {code}
                    </span>
                    <span className="sheet-code-reward">{reward}</span>
                  </div>
                ))}
              </div>
              <p className="sheet-sources">
                Sumber:{' '}
                {meta.codeSources.map(([label, href], i) => (
                  <span key={href}>
                    {i > 0 && ' · '}
                    <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                  </span>
                ))}
              </p>
              <h3 className="sheet-archive-title">Arsip kode livestream 4.8 — sudah hangus</h3>
              <p className="sheet-sub">
                Berakhir {fmtServerDay(Date.parse(meta.codesExpire))} 00:00 UTC+8.
                Kode di bawah hanya arsip, tidak bisa dipakai lagi:
              </p>
              <div className="sheet-codes">
                {meta.codes.map((code) => (
                  <div key={code} className="sheet-code-row expired">
                    <span className="sheet-code-main">{code}</span>
                    <span className="sheet-code-reward">100 Stellar Jade</span>
                  </div>
                ))}
              </div>
              <a className="ghost sheet-link" href="#/livestream" onClick={() => setRedeemOpen(false)}>
                Detail livestream &amp; kode →
              </a>
            </div>
          </div>
        )}
      </main>

      <MenuBurst burst={menuBurst} />
      <div id="toast" className={toast ? 'show' : undefined} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
