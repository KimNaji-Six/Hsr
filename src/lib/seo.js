// Meta per halaman: judul tab, deskripsi, canonical, dan kartu pratinjau
// saat tautan dibagikan (Open Graph/Twitter).
//
// Situs ini satu dokumen HTML dengan routing hash, jadi nilai-nilai ini
// diperbarui setiap rute berubah — bukan saat build. Nilai bawaan yang
// sama juga ditulis statis di index.html supaya perayap dan pembaca
// pratinjau tautan (WhatsApp/Discord/X) yang tidak menjalankan JS tetap
// mendapat judul, deskripsi, dan gambar.

export const SITE_URL = 'https://kimnaji-six.github.io/Hsr/';
export const SITE_NAME = 'HSR 4.8 — Patch, Banner, dan Event';
export const SITE_DESC =
  'Info Honkai: Star Rail 4.8 — banner kolaborasi ZZZ, event, endgame, kode redeem, dan tenggat.';
export const OG_IMAGE = {
  url: `${SITE_URL}images/key-visual-kolaborasi-hsr-zenless-lg.webp`,
  width: '1048',
  height: '589',
  alt: 'Key visual kolaborasi HSR × Zenless Zone Zero — Ellen Joe dan Astra Yao',
};

// Buat tag kalau belum ada, lalu perbarui atributnya. Tag statis di
// index.html akan dipakai ulang, jadi tidak ada duplikat di <head>.
function upsert(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(selector.slice(0, selector.indexOf('[')));
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => {
    if (value != null) el.setAttribute(key, value);
  });
}

export function applySeo({ title, description, path }) {
  const desc = description || SITE_DESC;
  const fullTitle = title || SITE_NAME;
  document.title = fullTitle;

  upsert('meta[name="description"]', { content: desc });
  upsert('link[rel="canonical"]', { href: SITE_URL });
  upsert('meta[name="robots"]', { content: 'index, follow' });

  upsert('meta[property="og:type"]', { content: 'website' });
  upsert('meta[property="og:site_name"]', { content: SITE_NAME });
  upsert('meta[property="og:locale"]', { content: 'id_ID' });
  upsert('meta[property="og:title"]', { content: fullTitle });
  upsert('meta[property="og:description"]', { content: desc });
  upsert('meta[property="og:url"]', { content: `${SITE_URL}${path || ''}` });
  upsert('meta[property="og:image"]', { content: OG_IMAGE.url });
  upsert('meta[property="og:image:width"]', { content: OG_IMAGE.width });
  upsert('meta[property="og:image:height"]', { content: OG_IMAGE.height });
  upsert('meta[property="og:image:alt"]', { content: OG_IMAGE.alt });

  upsert('meta[name="twitter:card"]', { content: 'summary_large_image' });
  upsert('meta[name="twitter:title"]', { content: fullTitle });
  upsert('meta[name="twitter:description"]', { content: desc });
  upsert('meta[name="twitter:image"]', { content: OG_IMAGE.url });
  upsert('meta[name="twitter:image:alt"]', { content: OG_IMAGE.alt });
}
