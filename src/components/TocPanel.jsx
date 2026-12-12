// Panel daftar isi: lompat ke bab mana pun.
export default function TocPanel({ chapters, currentSpread, onJump, onClose }) {
  return (
    <div className="toc-backdrop" onClick={onClose} role="presentation">
      <nav
        className="toc-panel"
        aria-label="Daftar isi"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="toc-head">
          <h2>Daftar Isi</h2>
          <button type="button" className="toc-close" onClick={onClose} aria-label="Tutup daftar isi">
            ✕
          </button>
        </div>
        <ol className="toc-list">
          {chapters.map((ch) => (
            <li key={ch.id}>
              <button
                type="button"
                className={ch.spread === currentSpread ? 'active' : undefined}
                onClick={() => onJump(ch.spread)}
              >
                <span>{ch.label}</span>
                <span className="toc-folio">Lembar {ch.spread * 2 + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
