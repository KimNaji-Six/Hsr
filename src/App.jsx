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
  { route: 'patch', label: 'Patch 4.7', sections: ['patch'], desc: 'Karakter baru Aha, map Starfroster, hadiah gratis versi ini.' },
  { route: 'banner', label: 'Banner / Warp', sections: ['banner'], desc: 'Banner Aha sepanjang versi dan rerun Fase 2 pilih satu.' },
  { route: 'endgame', label: 'Endgame', sections: ['endgame'], desc: 'MoC, Pure Fiction, Apocalyptic Shadow, Anomaly Arbitration.' },
  { route: 'event', label: 'Event', sections: ['event'], desc: 'Event pendamping 4.7 dan double drop yang sedang berjalan.' },
  { route: 'livestream', label: 'Livestream & Kode', sections: ['livestream'], desc: 'Kode redeem livestream 4.7 dan 4.8, ketuk untuk menyalin.' },
  { route: 'versi-4-8', label: 'Versi 4.8', sections: ['next'], desc: 'Kolaborasi ZZZ: Ellen Joe, Astra Yao gratis, rerun Robin & Aventurine.' },
  { route: 'linimasa', label: 'Linimasa', sections: ['linimasa', 'penutup'], desc: 'Seluruh jadwal dari livestream 4.7 sampai rilis 4.8, plus catatan.' },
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
    const moreBtn = e.target.closest('.more-btn');
    if (moreBtn) {
      moreBtn.closest('[data-entry]')?.classList.toggle('open');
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
            <section className="hero">
              <div className="hero-text">
                <p className="kicker">Honkai: Star Rail · Versi {meta.version}</p>
                <h1>Now, Lay Laughter to All Stars</h1>
                <p className="lede">
                  Banner, event, endgame, dan kode redeem versi {meta.version} —
                  karakter baru <b>Aeon ★ Aha</b> (Quantum · Elation), map baru{' '}
                  <b>Starfroster</b>, versi berakhir <b>23 Des 2026, 06:00 UTC+8</b>.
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
                  <a className="cta big" href="#/livestream">
                    Semua kode redeem
                  </a>
                  <a className="ghost big" href="#/banner">
                    Lihat banner
                  </a>
                </div>
              </div>
              {heroImg && (
                <figure className="hero-img">
                  <img src={heroImg.src} alt={heroImg.alt} fetchPriority="high" />
                  <figcaption>Aeon ★ Aha · Quantum · Elation — artwork resmi HoYoverse</figcaption>
                </figure>
              )}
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
                    <span className="cat-name">{p.label}</span>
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
              renderSection(id, id === 'penutup' ? 'Penutup & Catatan' : false),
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
