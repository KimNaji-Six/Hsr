import { useMemo, useRef, useState } from 'react';
import content from './data/content.json';
import Book from './components/Book.jsx';
import SearchBar from './components/SearchBar.jsx';
import TocPanel from './components/TocPanel.jsx';
import { statusOf } from './lib/dynamic.js';

// Kerangka aplikasi: bilah atas (judul, pencarian/filter, daftar isi,
// tombol redeem), panggung buku cerita, dan bilah bawah (navigasi,
// indikator lembar, progres baca). Isi seluruhnya dari content.json.
export default function App() {
  const { spreads, chapters } = content;
  const [index, setIndex] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [toast, setToast] = useState('');
  const bookRef = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  // status tiap sebaran untuk filter: dari atribut data-start/data-end
  const spreadStatuses = useMemo(
    () =>
      spreads.map((sp) => {
        const set = new Set();
        const html = sp.left.html + sp.right.html;
        for (const m of html.matchAll(/data-auto-status[^>]*>/g)) {
          const tag = m[0];
          const start = Date.parse((tag.match(/data-start="([^"]+)"/) || [])[1] || '');
          const end = Date.parse((tag.match(/data-end="([^"]+)"/) || [])[1] || '');
          set.add(statusOf(start, end));
        }
        return set;
      }),
    [spreads],
  );

  const chapterLabel =
    [...chapters].reverse().find((c) => c.spread <= index)?.label || '';
  const livestream = chapters.find((c) => c.id === 'livestream');

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-title">Buku Cerita HSR 4.7</span>
          <span className="brand-sub">{chapterLabel}</span>
        </div>
        <SearchBar
          spreads={spreads}
          spreadStatuses={spreadStatuses}
          onJump={(spread, q) => bookRef.current?.goTo(spread, q)}
        />
        <button type="button" className="bar-btn" onClick={() => setTocOpen(true)}>
          Daftar Isi
        </button>
        {livestream && (
          <button
            type="button"
            className="bar-btn redeem-btn"
            onClick={() => bookRef.current?.goTo(livestream.spread)}
          >
            Redeem 300 Jade
          </button>
        )}
      </header>

      <main className="stage">
        <Book
          ref={bookRef}
          spreads={spreads}
          chapters={chapters}
          onIndexChange={setIndex}
          onToast={showToast}
        />
      </main>

      <footer className="bottombar">
        <button
          type="button"
          className="bar-btn"
          onClick={() => bookRef.current?.prev()}
          disabled={index === 0}
        >
          ‹ Sebelumnya
        </button>
        <div className="indicator" aria-live="polite">
          <span>
            Lembar {index * 2 + 1}–{index * 2 + 2} dari {spreads.length * 2}
          </span>
          <div className="progress" aria-hidden="true">
            <div style={{ width: `${((index + 1) / spreads.length) * 100}%` }} />
          </div>
        </div>
        <button
          type="button"
          className="bar-btn"
          onClick={() => bookRef.current?.next()}
          disabled={index >= spreads.length - 1}
        >
          Berikutnya ›
        </button>
      </footer>

      {tocOpen && (
        <TocPanel
          chapters={chapters}
          currentSpread={index}
          onClose={() => setTocOpen(false)}
          onJump={(spread) => {
            setTocOpen(false);
            bookRef.current?.goTo(spread);
          }}
        />
      )}
      <div id="toast" className={toast ? 'show' : undefined} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
