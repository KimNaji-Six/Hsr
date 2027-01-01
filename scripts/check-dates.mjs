// Pemeriksa konsistensi tanggal di src/data/content.json.
//
// Isi halaman menyimpan tanggal dua kali: nilai mesin di atribut
// data-start / data-end / data-countdown / data-expire (dipakai hitung
// mundur dan label status) dan tanggal yang ditulis sebagai teks
// ("13 Jan 2027", "1 Feb 2027 03:59 UTC+8") untuk dibaca manusia. Kedua
// salinan itu tidak dijaga apa pun, jadi teks bisa tertinggal saat data
// diperbarui. Skrip ini membandingkannya per entri.
//
// Jalankan: npm run check        (laporan saja)
//           npm run check -- --strict   (keluar dengan kode 1 bila ada temuan)
import { readFileSync } from 'node:fs';

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6,
  jul: 7, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12,
};
const SERVER_OFFSET_MS = 8 * 3600 * 1000; // waktu server HSR = UTC+8
const strict = process.argv.includes('--strict');

const content = JSON.parse(
  readFileSync(new URL('../src/data/content.json', import.meta.url), 'utf8'),
);
const pages = content.spreads.flatMap((s) => [s.left.html, s.right.html]);

// Kembalikan indeks tepat setelah tag penutup yang sepadan.
function tagEnd(html, start) {
  const name = html.slice(start).match(/^<([a-zA-Z]+)/)?.[1];
  if (!name) return html.length;
  const re = new RegExp(`<(/?)${name}\\b[^>]*>`, 'gi');
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].endsWith('/>')) continue;
    if (m[1] === '/') {
      depth -= 1;
      if (depth === 0) return re.lastIndex;
    } else depth += 1;
  }
  return html.length;
}

const dayKey = (ms) => new Date(ms + SERVER_OFFSET_MS).toISOString().slice(0, 10);
const textOf = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const entries = [];
for (const html of pages) {
  let at = html.indexOf('data-entry');
  while (at !== -1) {
    const start = html.lastIndexOf('<', at);
    const end = tagEnd(html, start);
    entries.push(html.slice(start, end));
    at = html.indexOf('data-entry', end);
  }
}

const problems = [];
for (const block of entries) {
  const text = textOf(block);
  const title =
    text.slice(0, 70) || 'entri tanpa judul';

  const isoKeys = new Map();
  for (const m of block.matchAll(/data-(start|end|countdown|expire)="([^"]+)"/g)) {
    const ms = Date.parse(m[2]);
    if (!Number.isNaN(ms)) isoKeys.set(dayKey(ms), m[1]);
  }

  for (const m of text.matchAll(
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\w*\.?\s+(\d{4})/gi,
  )) {
    const month = MONTHS[m[2].toLowerCase().slice(0, 3)];
    if (!month) continue;
    const key = `${m[3]}-${String(month).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
    if (isoKeys.size && !isoKeys.has(key)) {
      problems.push({
        kind: 'tanggal teks tanpa padanan data-*',
        title,
        detail: `"${m[0]}" — nilai mesin: ${
          [...isoKeys.keys()].join(', ') || '(tidak ada)'
        }`,
      });
    }
  }

  // Kode yang bisa disalin harus berada di dalam wadah ber-`data-expire`,
  // karena hanya wadah itulah yang membuat dynamic.js mematikan tombolnya
  // saat tenggat lewat. Kode tanpa tenggat akan bisa disalin selamanya.
  if (/data-copy="/.test(block) && !/data-expire="/.test(block)) {
    problems.push({
      kind: 'kode bisa disalin tanpa data-expire',
      title,
      detail: 'bungkus dengan <div class="codes" data-expire="…"> agar kedaluwarsa ikut diatur',
    });
  }
}

if (!problems.length) {
  console.log(`OK — ${entries.length} entri diperiksa, tanggal teks cocok dengan data-*.`);
  process.exit(0);
}

console.log(`Ditemukan ${problems.length} ketidakcocokan pada ${entries.length} entri:\n`);
for (const p of problems) {
  console.log(`- [${p.kind}]`);
  console.log(`  entri : ${p.title}`);
  console.log(`  detail: ${p.detail}\n`);
}
if (strict) process.exit(1);
