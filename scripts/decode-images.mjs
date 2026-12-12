// Gambar resmi disimpan di repo sebagai teks base64 (images-src/*.webp.b64)
// karena jalur push yang tersedia hanya menerima file teks UTF-8.
// Skrip ini mengubahnya kembali menjadi file .webp di public/images/
// sebelum Vite jalan (dev maupun build).
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'images-src');
const outDir = join(root, 'public', 'images');
mkdirSync(outDir, { recursive: true });

let count = 0;
for (const name of readdirSync(srcDir)) {
  if (!name.endsWith('.b64')) continue;
  const b64 = readFileSync(join(srcDir, name), 'utf8').replace(/\s+/g, '');
  writeFileSync(join(outDir, name.slice(0, -4)), Buffer.from(b64, 'base64'));
  count += 1;
}
console.log(`decode-images: ${count} gambar ditulis ke public/images/`);
