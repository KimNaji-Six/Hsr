// Hapus aturan CSS yang tidak mungkin cocok dengan DOM mana pun.
//
// Berkas gaya ini menumpuk beberapa generasi desain (era "buku cerita",
// "gacha", "editorial"), jadi ada kelas yang sudah tidak dipakai lagi.
// Skrip ini hanya MEMBUANG aturan yang seluruh selectornya memuat nama
// kelas yang tidak pernah muncul di sumber (src/**), sehingga tidak ada
// perubahan cascade untuk aturan yang tersisa — teks aturan lain
// dipertahankan apa adanya.
//
// Pemakaian:
//   node scripts/prune-css.mjs          # laporan saja
//   node scripts/prune-css.mjs --write  # tulis ulang dashboard.css
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cssPath = join(root, 'src/styles/dashboard.css');
const write = process.argv.includes('--write');

// ---------- kumpulkan nama kelas yang mungkin dipakai ----------
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (['.jsx', '.js', '.json', '.html'].includes(extname(p))) out.push(p);
  }
  return out;
}

const sourceText = walk(join(root, 'src'))
  .concat([join(root, 'index.html')])
  .map((p) => readFileSync(p, 'utf8'))
  .join('\n');

const used = new Set(sourceText.match(/[a-zA-Z][a-zA-Z0-9_-]{2,}/g) || []);

// Daftar kelas yang benar-benar muncul di DOM (direkam dari semua rute +
// keadaan terbuka). Sumber statis tidak melihat kelas yang dirakit saat
// runtime, jadi daftar ini jadi jaring pengaman: kelas di sini tidak akan
// pernah dianggap mati. Perbarui bila menambah komponen baru.
try {
  const crawled = JSON.parse(
    readFileSync(join(root, 'scripts/used-classes.json'), 'utf8'),
  );
  crawled.forEach((name) => used.add(name));
} catch {
  console.warn('scripts/used-classes.json tidak terbaca, memakai pindaian sumber saja.');
}

// Kelas yang dibentuk dari template literal (`glyph-${elem}`): pertahankan
// semua nama yang berawalan sama supaya elemen baru tetap bergaya.
for (const m of sourceText.matchAll(/\b([a-z][a-z0-9]*)-\$\{/g)) {
  const prefix = `${m[1]}-`;
  for (const m2 of sourceText.matchAll(/\.([a-z][a-z0-9-]*)/g)) {
    if (m2[1].startsWith(prefix)) used.add(m2[1]);
  }
  used.add(`${prefix}*`); // penanda: cocokkan lewat awalan
}
const templatePrefixes = [...used]
  .filter((t) => t.endsWith('-*'))
  .map((t) => t.slice(0, -1));

const isUsedClass = (name) =>
  used.has(name) || templatePrefixes.some((p) => name.startsWith(p));

// ---------- baca CSS menjadi potongan ----------
const css = readFileSync(cssPath, 'utf8');
const cssWithoutComments = css.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));

const rules = []; // { start, end, selector, mediaStart|null }
function scan(start, end, mediaStart) {
  let i = start;
  while (i < end) {
    while (i < end && /\s/.test(cssWithoutComments[i])) i += 1;
    if (i >= end) break;

    let j = i;
    let quote = null;
    while (j < end) {
      const ch = cssWithoutComments[j];
      if (quote) {
        if (ch === quote && cssWithoutComments[j - 1] !== '\\') quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{' || ch === ';') break;
      j += 1;
    }
    if (j >= end) break;
    if (cssWithoutComments[j] === ';') {
      i = j + 1;
      continue;
    }

    const head = css.slice(i, j).trim();
    let k = j + 1;
    let depth = 1;
    quote = null;
    while (k < end && depth > 0) {
      const ch = cssWithoutComments[k];
      if (quote) {
        if (ch === quote && cssWithoutComments[k - 1] !== '\\') quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      k += 1;
    }

    if (/^@(media|supports|layer)\b/i.test(head)) {
      scan(j + 1, k - 1, mediaStart ?? i);
    } else if (!head.startsWith('@')) {
      rules.push({ start: i, end: k, selector: head, mediaStart });
    }
    i = k;
  }
}
scan(0, css.length, null);

// ---------- nilai apakah aturan mungkin cocok ----------
const classTokens = (selector) =>
  [...selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);

function selectorCanMatch(selector) {
  const classes = classTokens(selector);
  if (!classes.length) return true; // selektor tag/atribut: jangan sentuh
  return classes.every(isUsedClass);
}

const dead = rules.filter(
  (rule) =>
    !rule.selector
      .split(',')
      .map((s) => s.trim())
      .some(selectorCanMatch),
);

const bytes = dead.reduce((sum, r) => sum + (r.end - r.start), 0);
const deadClasses = new Set(dead.flatMap((r) => classTokens(r.selector)));

console.log(`aturan total : ${rules.length}`);
console.log(`aturan mati  : ${dead.length} (${Math.round(bytes / 1024)} KB)`);
console.log(`kelas mati   : ${deadClasses.size}`);
console.log(`contoh kelas : ${[...deadClasses].slice(0, 25).join(', ')}`);

if (!write) {
  console.log('\nJalankan dengan --write untuk menerapkan.');
  process.exit(0);
}

// Hapus dari belakang agar offset tidak bergeser.
let out = css;
for (const rule of [...dead].sort((a, b) => b.start - a.start)) {
  out = out.slice(0, rule.start) + out.slice(rule.end);
}
// Rapikan blok @media yang jadi kosong.
out = out.replace(/@media[^{]*\{\s*\}/g, '').replace(/\n{3,}/g, '\n\n');
writeFileSync(cssPath, out, 'utf8');
console.log(`\ndashboard.css: ${Math.round(css.length / 1024)} KB -> ${Math.round(out.length / 1024)} KB`);
