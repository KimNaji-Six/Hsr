import { useEffect, useMemo, useRef, useState } from 'react';
import content from './data/content.json';
import {
  refreshDynamic,
  refreshCountdowns,
  statusOf,
  injectProgress,
  fmtRemaining,
  progressOf,
} from './lib/dynamic.js';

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
  'linimasa',
  'penutup',
];

// Halaman kategori: id rute -> seksi content.json yang ditampilkan.
const PAGES = [
  { route: 'patch', art: 'images/map-baru-starfroster-taman-hiburan.webp', label: 'Patch 4.7', sections: ['patch'], desc: 'Karakter baru Aha, map Starfroster, hadiah gratis versi ini.' },
  { route: 'banner', art: 'images/artwork-resmi-aeon-aha-karakter.webp', label: 'Banner / Warp', sections: ['banner'], desc: 'Banner Aha sepanjang versi dan rerun Fase 2 pilih satu.' },
  { route: 'endgame', art: 'images/artwork-resmi-mode-pure-fiction.webp', label: 'Endgame', sections: ['endgame'], desc: 'MoC, Pure Fiction, Apocalyptic Shadow, Anomaly Arbitration.' },
  { route: 'event', art: 'images/cuplikan-event-the-fluffy-movie.webp', label: 'Event', sections: ['event'], desc: 'Event pendamping 4.7 dan double drop yang sedang berjalan.' },
  { route: 'livestream', art: 'images/key-visual-kolaborasi-hsr-zenless.webp', label: 'Livestream & Kode', sections: ['livestream'], desc: 'Kode redeem livestream 4.7 dan 4.8, ketuk untuk menyalin.' },
  { route: 'versi-4-8', art: 'images/artwork-resmi-ellen-joe-dari.webp', label: 'Versi 4.8', sections: ['next'], desc: 'Kolaborasi ZZZ: Ellen Joe, Astra Yao gratis, rerun Robin & Aventurine.' },
  { route: 'linimasa', art: 'images/map-baru-starfroster-taman-hiburan.webp', label: 'Linimasa', sections: ['linimasa', 'penutup'], desc: 'Seluruh jadwal dari livestream 4.7 sampai rilis 4.8, plus catatan.' },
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
  linimasa: 'linimasa',
  mendesak: '',
  prioritas: '',
  'hitung-mundur': '',
  atas: '',
};

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'live', label: 'Sedang Berjalan' },
  { id: 'soon', label: 'Segera Berakhir' },
  { id: 'next', label: 'Akan Datang' },
  { id: 'done', label: 'Sudah Berakhir' },
];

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
    // class "chip" di isi adalah label karakter, bukan tombol filter.
    .replace(/class="chip"/g, 'class="char-chip"')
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
// banner/warp dalam game. Format content.json tidak diubah; urutan
// entri dipertahankan persis supaya pencarian/filter tetap cocok.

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
  const teaserP = [...clone.querySelectorAll(':scope > p')].find(
    (p) => !p.classList.contains('dates') && p.textContent.trim().length > 30,
  );
  let teaser = teaserP ? teaserP.textContent.trim().replace(/\s+/g, ' ') : '';
  if (teaser.length > 150) teaser = `${teaser.slice(0, 147)}…`;

  // Sisa isi = detail di balik tombol "Lihat detail".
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
    codes, reward, teaser,
    detailHtml: hasDetail ? detailHtml : '',
  };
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
      blocks.push({ type: 'entry', entry: parseEntry(node, pendingArt, pendingPortraits) });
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
  next: 'Versi 4.8',
  patch: 'Patch 4.7',
  event: 'Event',
  endgame: 'Endgame',
  livestream: 'Livestream',
};

function GachaEntry({ entry, sectionId, variant }) {
  const now = Date.now();
  const prog = progressOf(entry.start, entry.end, now);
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
      className={`entry gacha gacha-${variant}${entry.status === 'done' ? ' is-done' : ''}`}
    >
      <div className="gacha-art">
        {entry.art ? (
          <img
            src={entry.art.src}
            alt={entry.art.alt}
            loading="lazy"
            decoding="async"
            style={entry.art.pos ? { objectPosition: entry.art.pos } : undefined}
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
          {entry.fiveStar && (
            <div className="gacha-stars" aria-label="Kelangkaan 5 bintang">
              ★★★★★
            </div>
          )}
          <h3 className="gacha-title">{entry.title}</h3>
          {(entry.chips.length > 0 || entry.elemLabel) && (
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
        {entry.art?.note && <p className="gacha-note">{entry.art.note}</p>}
        {entry.teaser && <p className="gacha-teaser">{entry.teaser}</p>}
        {entry.portraits.length > 0 && (
          <div className="portrait-row" aria-label="Karakter rate-up">
            {entry.portraits.map((p) => (
              <button
                key={p.src + p.caption}
                type="button"
                className="portrait"
                title={p.caption}
                aria-label={`Lihat detail — ${p.caption}`}
              >
                <img
                  src={p.src}
                  alt={p.alt}
                  loading="lazy"
                  decoding="async"
                  style={p.pos ? { objectPosition: p.pos } : undefined}
                />
                <span>{p.caption}</span>
              </button>
            ))}
          </div>
        )}
        {entry.gallery.length > 0 && (
          <div className="portrait-row">
            {entry.gallery.map((g) => (
              <figure key={g.src} className="portrait static">
                <img src={g.src} alt={g.alt} loading="lazy" decoding="async" />
                <span>{g.caption}</span>
              </figure>
            ))}
          </div>
        )}
        {entry.codes && (
          <div dangerouslySetInnerHTML={{ __html: entry.codes }} />
        )}
        {entry.reward && (
          <div dangerouslySetInnerHTML={{ __html: entry.reward }} />
        )}
        {prog && (
          <div
            className="prog"
            data-start={new Date(entry.start).toISOString()}
            data-end={new Date(entry.end).toISOString()}
          >
            <div
              className="prog-track"
              role="progressbar"
              aria-label="Progres periode"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={Math.round(prog.pct)}
            >
              <span className="prog-fill" style={{ width: `${prog.pct.toFixed(1)}%` }} />
            </div>
            <span className="prog-label">{prog.label}</span>
          </div>
        )}
        {entry.detailHtml && (
          <>
            <div
              className="more gacha-detail"
              dangerouslySetInnerHTML={{ __html: entry.detailHtml }}
            />
            <button type="button" className="more-btn" aria-expanded="false">
              <span>Lihat detail</span>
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
  const mainRef = useRef(null);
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
  const entryIndex = useMemo(() => {
    const parser = new DOMParser();
    const list = [];
    const byKey = {};
    for (const id of SECTION_IDS) {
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
    for (const id of ['patch', 'banner', 'endgame', 'event', 'livestream', 'next']) {
      if (sections[id]) map[id] = parseBlocks(sections[id]);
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
    const horizon = now + 7 * 86400 * 1000;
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
        prog: progressOf(e.start, e.end, now),
      });
    }
    items.sort((a, b) => a.when - b.when);
    return items.slice(0, 5);
  }, [entryIndex, meta.codesExpire]);

  const codesAlive = Date.now() < Date.parse(meta.codesExpire);

  // Progres versi berjalan: mulai rilis 4.7 sampai versi berakhir,
  // tanggal yang sama dengan yang tertulis di isi content.json.
  const versionProg = progressOf(
    Date.parse('2026-11-11T11:00:00+08:00'),
    Date.parse('2026-12-23T06:00:00+08:00'),
  );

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

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  // Routing hash: dengarkan perubahan (termasuk tombol kembali).
  useEffect(() => {
    const onHash = () => {
      const r = parseRoute();
      if (r.legacy) {
        window.history.replaceState(null, '', `#/${r.page}`);
      }
      setRoute(r);
      setFilter('all');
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
        el.setAttribute('data-key', `${sid}:${i}`);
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
    refreshDynamic(root);
    injectProgress(root);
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
  // 60 detik label status.
  useEffect(() => {
    const tick = setInterval(() => {
      if (!document.hidden) refreshCountdowns(mainRef.current);
    }, 1000);
    const slow = setInterval(() => refreshDynamic(mainRef.current), 60000);
    return () => {
      clearInterval(tick);
      clearInterval(slow);
    };
  }, []);

  // Filter status di dalam halaman kategori.
  useEffect(() => {
    const root = mainRef.current;
    if (!root || searching) return;
    root.querySelectorAll('[data-entry][data-key]').forEach((el) => {
      const item = entryIndex.byKey[el.getAttribute('data-key')];
      const show = filter === 'all' || (item && item.status === filter);
      el.classList.toggle('hidden-entry', !show);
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
    if (copyBtn) {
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
    const portrait = e.target.closest('.portrait:not(.static)');
    if (portrait) {
      const entry = portrait.closest('[data-entry]');
      entry?.classList.add('open');
      const btn = entry?.querySelector('.more-btn');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      return;
    }
    const moreBtn = e.target.closest('.more-btn');
    if (moreBtn) {
      const entry = moreBtn.closest('[data-entry]');
      const open = entry?.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      const label = moreBtn.querySelector('span');
      if (label) label.textContent = open ? 'Tutup detail' : 'Lihat detail';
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
      <section key={id} data-section-id={id} className="section">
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
            <img src={block.art.src} alt={block.art.alt} loading="lazy" decoding="async" />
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
    <div className="app">
      <a className="skip-link" href="#konten">
        Lewati ke konten
      </a>
      <div className="sticky-head">
        <header className="topbar">
          <a className="brand" href="#/">
            HSR <span>{meta.version}</span>
          </a>
          <div className="search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari banner, event, karakter…"
              aria-label="Cari informasi"
            />
          </div>
          <a className="cta" href="#/livestream">
            Redeem 300 Jade
          </a>
        </header>
        <nav className="tabs" aria-label="Halaman">
          <a
            href="#/"
            className={route.page === '' && !searching ? 'active' : undefined}
            aria-current={route.page === '' && !searching ? 'page' : undefined}
          >
            Beranda
          </a>
          {PAGES.map((p) => (
            <a
              key={p.route}
              href={`#/${p.route}`}
              className={route.page === p.route && !searching ? 'active' : undefined}
              aria-current={route.page === p.route && !searching ? 'page' : undefined}
            >
              {p.label}
            </a>
          ))}
        </nav>
      </div>

      <main id="konten" ref={mainRef} onClick={onMainClick}>
        <div key={searching ? 'search' : route.page || 'beranda'} className="page-enter">
        {searching ? (
          <section className="section search-results">
            <h2 className="section-title">
              Hasil pencarian “{query.trim()}” ({results.length})
            </h2>
            {results.length === 0 ? (
              <p className="no-result">
                Tidak ada yang cocok. Coba kata kunci lain.
              </p>
            ) : (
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
                      {item.snippet.slice(0, 140)}…
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : route.page === '' ? (
          <>
            <section className="hero-banner">
              {heroImg && (
                <img
                  className="hero-banner-art"
                  src={heroImg.src}
                  alt={heroImg.alt}
                  fetchPriority="high"
                />
              )}
              <div className="hero-banner-shade" aria-hidden="true" />
              <div className="hero-banner-content">
                <p className="kicker">Honkai: Star Rail · Versi {meta.version} · Warp</p>
                <div className="gacha-stars" aria-label="Kelangkaan 5 bintang">★★★★★</div>
                <h1>“A Comedy of Stars”</h1>
                <p className="hero-banner-sub">
                  Aeon ★ Aha — Aeon pertama yang bisa dimainkan
                </p>
                <div className="gacha-chips">
                  <span className="gacha-chip" data-el="quantum">Quantum · Elation</span>
                  <span className="gacha-chip">Rate Up ★4: Asta · Lynx · Yukong</span>
                </div>
                <p className="lede">
                  Banner Aha berjalan sepanjang versi sampai{' '}
                  <b>22 Des 15:00 waktu server</b> · map baru <b>Starfroster</b> ·
                  versi berakhir <b>23 Des 2026, 06:00 UTC+8</b>.
                </p>
                {versionProg && (
                  <div className="version-prog">
                    <div
                      className="prog-track"
                      role="progressbar"
                      aria-label={`Progres versi ${meta.version}`}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow={Math.round(versionProg.pct)}
                    >
                      <span
                        className="prog-fill"
                        style={{ width: `${versionProg.pct.toFixed(1)}%` }}
                      />
                    </div>
                    <span className="prog-label">
                      Versi {meta.version}: {versionProg.label}
                    </span>
                  </div>
                )}
                <div className="hero-codes">
                  <p>
                    Kode livestream 4.8 berakhir{' '}
                    <b className="timer-inline" data-countdown={meta.codesExpire}>
                      —
                    </b>{' '}
                    — ketuk untuk menyalin:
                  </p>
                  <div className="code-row">
                    {meta.codes.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className="code-btn"
                        onClick={(e) => copyCode(code, e.currentTarget)}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="hero-actions">
                  <a className="cta big" href="#/banner">
                    Lihat banner
                  </a>
                  <a className="ghost big" href="#/livestream">
                    Semua kode redeem
                  </a>
                </div>
                <p className="hero-banner-credit">
                  Artwork resmi HoYoverse · Light Cone ★5: Upon the First Echo of Aha
                </p>
              </div>
            </section>

            <section className="section focus-panel" aria-label="Fokus hari ini">
              <h2 className="section-title">Fokus Hari Ini</h2>
              {focus.length === 0 && !codesAlive ? (
                <p className="no-result">
                  Tidak ada tenggat yang berakhir dalam 7 hari ke depan.
                </p>
              ) : (
                <div className="focus-list">
                  {codesAlive && (
                    <a className="focus-item" href="#/livestream">
                      <span className="focus-tag">Kode redeem</span>
                      <span className="focus-main">
                        <span className="focus-title">
                          3 kode livestream 4.8 belum hangus
                        </span>
                        <span className="focus-sub">
                          Sisa{' '}
                          <b className="timer-inline" data-countdown={meta.codesExpire}>
                            —
                          </b>{' '}
                          — ketuk untuk menyalin
                        </span>
                      </span>
                    </a>
                  )}
                  {focus.map((item) => (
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
                          {item.kind === 'end' && item.prog
                            ? ` · ${Math.round(item.prog.pct)}% periode berjalan`
                            : ''}
                        </span>
                        {item.kind === 'end' && item.prog && (
                          <span className="prog-track" aria-hidden="true">
                            <span
                              className="prog-fill"
                              style={{ width: `${item.prog.pct.toFixed(1)}%` }}
                            />
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {renderSection('prioritas')}
            {renderSection('hitung-mundur')}
            {renderSection('mendesak')}

            <section className="section">
              <h2 className="section-title">Jelajahi Kategori</h2>
              <div className="cat-grid">
                {PAGES.map((p) => (
                  <a key={p.route} className="cat-card" href={`#/${p.route}`}>
                    <span className="cat-art">
                      <img src={p.art} alt="" loading="lazy" decoding="async" />
                      <span className="cat-name">{p.label}</span>
                    </span>
                    <span className="cat-desc">{p.desc}</span>
                    <span className="cat-count">
                      {entryIndex.list.filter((e) => e.page === p.route).length} entri →
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="page-head">
              <p className="kicker">Honkai: Star Rail · Versi {meta.version}</p>
              <h1 className="page-title">{currentPage.label}</h1>
              <p className="lede">{currentPage.desc}</p>
              <div className="filters" role="group" aria-label="Filter status">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={filter === f.id ? 'chip active' : 'chip'}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {visibleCount !== null && (
                <p className="filter-note">
                  {visibleCount === 0
                    ? 'Tidak ada entri dengan status itu di halaman ini.'
                    : `Menampilkan ${visibleCount} entri berstatus itu.`}
                </p>
              )}
            </div>
            {currentPage.sections.map((id) =>
              sectionBlocks[id]
                ? renderSectionGacha(id)
                : renderSection(id, id === 'penutup' ? 'Penutup & Catatan' : false),
            )}
            <nav className="page-nav" aria-label="Halaman lain">
              <a className="ghost" href="#/">
                ← Beranda
              </a>
              {PAGES.filter((p) => p.route !== route.page)
                .slice(0, 3)
                .map((p) => (
                  <a key={p.route} className="ghost" href={`#/${p.route}`}>
                    {p.label} →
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
            adalah milik HoYoverse. Status dan hitung mundur mengikuti tanggal
            perangkatmu.
          </p>
        </footer>
      </main>

      <div id="toast" className={toast ? 'show' : undefined} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
