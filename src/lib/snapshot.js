// Potret satu lembar halaman menjadi canvas, untuk tekstur daun WebGL.
// Memakai SVG <foreignObject> dengan CSS buku tertanam; gambar di dalam
// lembar diganti data URI (di-cache) karena sumber eksternal tidak
// dimuat di dalam SVG. Gagal potret -> null, pemanggil memakai fallback.
import bookCss from '../styles/book.css?raw';
import appCss from '../styles/app.css?raw';

const imgCache = new Map();

async function imageDataUri(src) {
  if (imgCache.has(src)) return imgCache.get(src);
  try {
    const res = await fetch(src);
    const blob = await res.blob();
    const uri = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    imgCache.set(src, uri);
    return uri;
  } catch {
    return null;
  }
}

export async function snapshotPage(pageEl, scale = 1.5) {
  if (!pageEl) return null;
  try {
    const rect = pageEl.getBoundingClientRect();
    const w = Math.max(2, Math.round(rect.width));
    const h = Math.max(2, Math.round(rect.height));
    const clone = pageEl.cloneNode(true);
    clone.style.position = 'relative';
    clone.style.left = '0';
    clone.style.top = '0';
    clone.style.width = `${w}px`;
    clone.style.height = `${h}px`;
    clone.style.margin = '0';
    // samakan posisi scroll isi lembar dengan aslinya
    const srcInner = pageEl.querySelector('.page-inner');
    const cloneInner = clone.querySelector('.page-inner');
    if (srcInner && cloneInner) {
      cloneInner.style.overflow = 'hidden';
      cloneInner.scrollTop = srcInner.scrollTop;
    }
    const imgs = clone.querySelectorAll('img');
    await Promise.all(
      [...imgs].map(async (img) => {
        const uri = await imageDataUri(img.getAttribute('src'));
        if (uri) img.setAttribute('src', uri);
      }),
    );
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<style>${bookCss}\n${appCss}</style>` +
      `<foreignObject x="0" y="0" width="${w}" height="${h}">` +
      `<div xmlns="http://www.w3.org/1999/xhtml">${xhtml}</div>` +
      `</foreignObject></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
