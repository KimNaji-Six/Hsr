// Pemeriksa integritas isi: nama berkas gambar, field meta yang wajib,
// dan tautan rute yang dipakai navigasi. Menangkap kelas kesalahan yang
// dulu membuat kartu tampil kosong ("gambar banner kok gak ada") atau
// panel kode gagal dirender.
//
// Jalankan: npm run check
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const content = JSON.parse(read('src/data/content.json'));
const app = read('src/App.jsx');
const contentText = read('src/data/content.json');

const problems = [];
const note = (kind, detail) => problems.push({ kind, detail });

// 1. Field meta wajib (dipakai App.jsx dan panel kode).
for (const field of ['title', 'version', 'codes', 'codesExpire', 'codesUpdated', 'latestCodes', 'expiredCodes', 'codeSources']) {
  if (content.meta[field] == null) note('meta kurang', `meta.${field} tidak ada di content.json`);
}

// 2. Setiap kode punya bentuk yang benar dan `expire` bisa dibaca.
for (const [listName, list] of Object.entries({
  latestCodes: content.meta.latestCodes || [],
  expiredCodes: content.meta.expiredCodes || [],
})) {
  list.forEach((item, i) => {
    if (!item.code || !item.reward) {
      note(`${listName} tidak lengkap`, `entri ke-${i + 1}: butuh "code" dan "reward"`);
    }
    if (item.expire != null && Number.isNaN(Date.parse(item.expire))) {
      note(`${listName} tanggal rusak`, `${item.code}: expire="${item.expire}" tidak bisa dibaca`);
    }
  });
}

// 3. Kode aktif tidak boleh bertabrakan dengan arsip.
const active = new Set((content.meta.latestCodes || []).map((c) => c.code));
for (const item of content.meta.expiredCodes || []) {
  if (active.has(item.code)) {
    note('kode ganda', `${item.code} ada di latestCodes dan expiredCodes sekaligus`);
  }
}

// 4. Semua gambar yang dirujuk harus ada di images-src (sumber base64
//    yang didekode saat build). Ini mencegah kartu tanpa artwork.
const files = readdirSync(join(root, 'images-src'))
  .filter((n) => n.endsWith('.b64'))
  .map((n) => n.slice(0, -4));
const available = new Set(files);
const referenced = new Set(
  [...`${contentText}\n${app}`.matchAll(/images\/([a-zA-Z0-9._-]+\.webp)/g)].map((m) => m[1]),
);
for (const img of referenced) {
  if (!available.has(img)) note('gambar hilang', `images/${img} dirujuk tetapi tidak ada di images-src/`);
}

// 5. Rute di PAGES harus punya seksi di SECTION_PAGE dan sebaliknya.
const pages = [...app.matchAll(/\{\s*route:\s*'([^']+)'[\s\S]*?sections:\s*\[([^\]]*)\]/g)].map((m) => ({
  route: m[1],
  sections: [...m[2].matchAll(/'([^']+)'/g)].map((s) => s[1]),
}));
const chapters = new Set(content.chapters.map((c) => c.id));
for (const page of pages) {
  for (const section of page.sections) {
    if (!chapters.has(section)) {
      note('seksi hilang', `rute "${page.route}" memakai seksi "${section}" yang tidak ada di chapters`);
    }
  }
}

// 6. Unggahan build: service worker tidak boleh mencampur nama cache lama.
const sw = read('public/sw.js');
if (!/const CACHE = 'hsr-v\d+'/.test(sw)) {
  note('service worker', 'nama CACHE di public/sw.js tidak mengikuti pola hsr-vN');
}

if (!problems.length) {
  console.log(`OK — ${pages.length} rute, ${referenced.size} gambar, ${(content.meta.latestCodes || []).length} kode aktif diperiksa.`);
  process.exit(0);
}

console.log(`Ditemukan ${problems.length} masalah isi:\n`);
for (const p of problems) console.log(`- [${p.kind}] ${p.detail}`);
process.exit(1);
