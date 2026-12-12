import { useEffect, useMemo, useRef, useState } from 'react';
import content from './data/content.json';
import { refreshDynamic, refreshCountdowns } from './lib/dynamic.js';

// Dashboard info HSR — desain ulang ringan (bukan buku lagi).
// Design system dari skill UI/UX Pro Max: pola Feature-Rich Showcase,
// gaya Minimalism & Swiss (biaya performa rendah) dalam palet gaming
// gelap neon ungu + rose, tipografi Russo One + Chakra Petch.
// Isi tetap seluruhnya dari src/data/content.json (format tidak diubah);
// potongan HTML per bab dirender sebagai kartu, gambar lazy, dan tidak
// ada kerja per-frame: hitung mundur hanya memperbarui teks angkanya.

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
    .replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" decoding="async" ');
}

export default function App() {
  const { meta, chapters, spreads } = content;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState('');
  const [noResult, setNoResult] = useState(false);
  const mainRef = useRef(null);
  const toastTimer = useRef(null);

  const sections = useMemo(() => {
    const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));
    return SECTION_IDS.map((id, i) => {
      const ch = byId[id];
      if (!ch) return null;
      const nextId = SECTION_IDS[i + 1];
      const end = nextId && byId[nextId] ? byId[nextId].spread : spreads.length;
      const html = spreads
        .slice(ch.spread, end)
        .flatMap((sp) => [sp.left.html, sp.right.html])
        .map(cleanHtml)
        .join('\n');
      return { id, label: ch.label, title: ch.title || ch.label, html };
    }).filter(Boolean);
  }, [chapters, spreads]);

  const heroImg = useMemo(() => {
    const m = spreads[0].right.html.match(/<img src="([^"]+)" alt="([^"]*)"/);
    return m ? { src: m[1], alt: m[2] } : null;
  }, [spreads]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  // Status otomatis + hitung mundur. Interval 1 detik hanya menyentuh
  // teks angka hitung mundur; label status disegarkan tiap 60 detik.
  useEffect(() => {
    const root = mainRef.current;
    refreshDynamic(root);
    const tick = setInterval(() => {
      if (!document.hidden) refreshCountdowns(root);
    }, 1000);
    const slow = setInterval(() => refreshDynamic(root), 60000);
    return () => {
      clearInterval(tick);
      clearInterval(slow);
    };
  }, []);

  // Pencarian + filter status: sembunyikan entri yang tidak cocok.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const q = query.trim().toLowerCase();
    let anyVisible = false;
    root.querySelectorAll('section[data-section]').forEach((sec) => {
      let secVisible = false;
      sec.querySelectorAll('[data-entry]').forEach((el) => {
        const textOk = !q || el.textContent.toLowerCase().includes(q);
        let statusOk = true;
        if (filter !== 'all') {
          statusOk = !!el.querySelector(`.badge.b-${filter}`);
        }
        const show = textOk && statusOk;
        el.classList.toggle('hidden-entry', !show);
        if (show) secVisible = true;
      });
      const hasEntries = sec.querySelector('[data-entry]');
      const showSec = !hasEntries || secVisible || (!q && filter === 'all');
      sec.classList.toggle('hidden-section', !showSec);
      if (showSec && secVisible) anyVisible = true;
    });
    setNoResult((!!q || filter !== 'all') && !anyVisible);
  }, [query, filter]);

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
      navigator.clipboard.writeText(code).then(done, () =>
        showToast(`Salin manual kode ini: ${code}`),
      );
    } else showToast(`Salin manual kode ini: ${code}`);
  };

  const onMainClick = (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      copyCode(copyBtn.getAttribute('data-copy'), copyBtn);
      return;
    }
    const moreBtn = e.target.closest('.more-btn');
    if (moreBtn) {
      moreBtn.closest('[data-entry]')?.classList.toggle('open');
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#atas">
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
        <a className="cta" href="#livestream">
          Redeem 300 Jade
        </a>
      </header>

      <nav className="tabs" aria-label="Kategori">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`}>
            {s.label.replace(/^Bab \d+ · /, '')}
          </a>
        ))}
      </nav>

      <main ref={mainRef} onClick={onMainClick} id="atas">
        <section className="hero">
          <div className="hero-text">
            <p className="kicker">Honkai: Star Rail · Versi {meta.version}</p>
            <h1>Now, Lay Laughter to All Stars</h1>
            <p className="lede">
              Banner, event, endgame, dan kode redeem versi {meta.version} —
              karakter baru <b>Aeon ★ Aha</b> (Quantum · Elation), map baru{' '}
              <b>Starfroster</b>, versi berakhir <b>23 Des 2026, 06:00 UTC+8</b>.
            </p>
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
              <a className="cta big" href="#mendesak">
                Lihat tenggat terdekat
              </a>
              <a className="ghost big" href="#banner">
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

        {noResult && (
          <p className="no-result">
            Tidak ada yang cocok. Coba kata kunci lain, atau tampilkan lagi semuanya.
          </p>
        )}

        {sections.map((s) => (
          <section key={s.id} id={s.id} data-section className="section">
            <h2 className="section-title">{s.label}</h2>
            <div
              className="section-body"
              dangerouslySetInnerHTML={{ __html: s.html }}
            />
          </section>
        ))}

        <footer className="footer">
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
