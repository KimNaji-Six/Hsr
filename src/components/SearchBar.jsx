import { useMemo, useState } from 'react';
import { STATUS_LABEL } from '../lib/dynamic.js';

// Pencarian + filter status. Hasil menunjuk ke sebaran yang memuatnya;
// memilih hasil membalik buku ke sebaran itu dan menyorot entrinya.
const FILTERS = ['all', 'live', 'soon', 'next', 'done'];

export default function SearchBar({ spreads, spreadStatuses, onJump }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && filter === 'all') return [];
    const out = [];
    spreads.forEach((sp, i) => {
      const textHit = !q || sp.text.toLowerCase().includes(q);
      const statusHit = filter === 'all' || spreadStatuses[i].has(filter);
      if (textHit && statusHit) {
        out.push({
          spread: i,
          label: sp.toc || `Lembar ${i * 2 + 1}–${i * 2 + 2}`,
          snippet: q ? snippet(sp.text, q) : '',
        });
      }
    });
    return out.slice(0, 12);
  }, [query, filter, spreads, spreadStatuses]);

  return (
    <div className="search-wrap">
      <div className="search">
        <input
          type="search"
          value={query}
          placeholder="Cari banner, event, karakter…"
          aria-label="Cari di dalam buku"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
        />
      </div>
      <div className="filter" role="group" aria-label="Filter status">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip${filter === f ? ' active' : ''}`}
            onClick={() => {
              setFilter(f);
              setOpen(true);
            }}
          >
            {f === 'all' ? 'Semua' : STATUS_LABEL[f]}
          </button>
        ))}
      </div>
      {open && (query.trim() || filter !== 'all') && (
        <div className="search-results" role="listbox" aria-label="Hasil pencarian">
          {results.length === 0 && <p className="search-status">Tidak ada yang cocok.</p>}
          {results.map((r) => (
            <button
              key={r.spread}
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onJump(r.spread, query.trim());
                setOpen(false);
              }}
            >
              <b>{r.label}</b>
              <span>Lembar {r.spread * 2 + 1}–{r.spread * 2 + 2}</span>
              {r.snippet && <small>{r.snippet}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function snippet(text, q) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return '';
  const start = Math.max(0, i - 36);
  return (start > 0 ? '…' : '') + text.slice(start, i + q.length + 48) + '…';
}
