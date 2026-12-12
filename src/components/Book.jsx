import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import HTMLFlipBook from 'react-pageflip';
import Countdown from './Countdown.jsx';

// Mesin buku: react-pageflip (StPageFlip), sama seperti demo
// https://nodlik.github.io/react-pageflip/ — daun kertas menekuk
// mengikuti sudut tarik jari, bayangan realistis, flip maju/mundur
// seperti buku sungguhan. Selalu dua lembar terbuka berdampingan
// (usePortrait mati), termasuk di HP; isi dari content.json.

const FlipPage = memo(
  forwardRef(function FlipPage({ page, folio }, ref) {
    return (
      <article ref={ref} className={`${page.class} flip-page`}>
        <div dangerouslySetInnerHTML={{ __html: page.html }} />
        <span className="folio folio-react">{folio}</span>
      </article>
    );
  }),
);

const Book = forwardRef(function Book({ spreads, chapters, onIndexChange, onToast }, ref) {
  const wrapRef = useRef(null);
  const flipBookRef = useRef(null);
  const pageRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [dims, setDims] = useState(null);

  const pages = useMemo(
    () =>
      spreads.flatMap((sp, i) => [
        { page: sp.left, folio: i * 2 + 1, key: `${i}-left` },
        { page: sp.right, folio: i * 2 + 2, key: `${i}-right` },
      ]),
    [spreads],
  );

  const startSpread = useMemo(() => {
    const id = location.hash.replace('#', '');
    const ch = chapters.find((c) => c.id === id);
    return ch ? ch.spread : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ukur panggung: lebar lembar = setengah panggung, tinggi = penuh,
  // persis geometri dua lembar sebelumnya di HP maupun desktop.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    let timer = null;
    const measure = () => {
      const w = Math.floor(el.clientWidth / 2);
      const h = Math.floor(el.clientHeight);
      if (w < 80 || h < 200) return;
      setDims((prev) =>
        prev && Math.abs(prev.w - w) < 8 && Math.abs(prev.h - h) < 8
          ? prev
          : { w, h },
      );
    };
    measure();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, 160);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const syncIndex = useCallback(
    (pageIndex) => {
      pageRef.current = pageIndex;
      const spread = Math.min(spreads.length - 1, Math.floor(pageIndex / 2));
      setIndex(spread);
      onIndexChange(spread);
      const ch = [...chapters].reverse().find((c) => c.spread <= spread);
      if (ch) history.replaceState(null, '', `#${ch.id}`);
    },
    [chapters, onIndexChange, spreads.length],
  );

  const pf = () => flipBookRef.current?.pageFlip();

  const highlightEntries = useCallback((query) => {
    const root = wrapRef.current;
    if (!root) return;
    root.querySelectorAll('.search-hit').forEach((el) => el.classList.remove('search-hit'));
    if (!query) return;
    const q = query.toLowerCase();
    root.querySelectorAll('[data-entry]').forEach((el) => {
      if (el.textContent.toLowerCase().includes(q)) {
        el.classList.add('search-hit');
        setTimeout(() => el.classList.remove('search-hit'), 3200);
      }
    });
  }, []);

  const goTo = useCallback(
    (target, highlight = '') => {
      const book = pf();
      if (!book) return;
      const current = Math.floor(pageRef.current / 2);
      if (target === current) {
        highlightEntries(highlight);
        return;
      }
      if (Math.abs(target - current) === 1) {
        if (target > current) book.flipNext();
        else book.flipPrev();
        setTimeout(() => highlightEntries(highlight), 780);
      } else {
        book.turnToPage(target * 2);
        syncIndex(target * 2);
        setTimeout(() => highlightEntries(highlight), 120);
      }
    },
    [highlightEntries, syncIndex],
  );

  useImperativeHandle(ref, () => ({
    next: () => pf()?.flipNext(),
    prev: () => pf()?.flipPrev(),
    goTo,
    index: () => Math.floor(pageRef.current / 2),
  }));

  // daftar isi di dalam buku (halaman Isi Buku Ini)
  useEffect(() => {
    if (!dims) return undefined;
    const fill = () => {
      const list = wrapRef.current?.querySelector('#toc-page-list');
      if (!list || list.children.length) return;
      list.innerHTML = chapters
        .map(
          (c) =>
            `<li><a href="#${c.id}"><span>${c.title}</span><span class="toc-folio">${c.spread * 2 + 1}</span></a></li>`,
        )
        .join('');
    };
    fill();
    const t = setTimeout(fill, 400);
    return () => clearTimeout(t);
  }, [dims, chapters]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') pf()?.flipNext();
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') pf()?.flipPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // klik di dalam buku: salin kode, buka entri, tautan bab
  // (clickEventForward meneruskan klik button/a dari library)
  const onBookClick = (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      const code = copyBtn.getAttribute('data-copy');
      const done = () => {
        copyBtn.classList.add('copied');
        copyBtn.textContent = 'Tersalin ✓';
        onToast(`Kode ${code} tersalin`);
        if (navigator.vibrate) navigator.vibrate(30);
        setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyBtn.textContent = code;
        }, 1800);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).then(done, () => onToast(`Salin manual kode ini: ${code}`));
      } else onToast(`Salin manual kode ini: ${code}`);
      return;
    }
    const moreBtn = e.target.closest('.more-btn');
    if (moreBtn) {
      const entry = moreBtn.closest('[data-entry]');
      if (entry) entry.classList.toggle('open');
      return;
    }
    const link = e.target.closest('a[href^="#"]');
    if (link) {
      const ch = chapters.find((c) => c.id === link.getAttribute('href').slice(1));
      if (ch) {
        e.preventDefault();
        goTo(ch.spread);
      }
    }
  };

  return (
    <div className="book flip-book-wrap" ref={wrapRef} onClick={onBookClick}>
      {dims && (
        <HTMLFlipBook
          key={`${dims.w}x${dims.h}`}
          ref={flipBookRef}
          width={dims.w}
          height={dims.h}
          size="fixed"
          minWidth={150}
          maxWidth={700}
          minHeight={300}
          maxHeight={900}
          drawShadow
          flippingTime={700}
          usePortrait={false}
          startZIndex={0}
          autoSize={false}
          maxShadowOpacity={0.5}
          showCover={false}
          mobileScrollSupport={false}
          swipeDistance={24}
          clickEventForward
          useMouseEvents
          renderOnlyPageLengthChange
          startPage={Math.max(startSpread * 2, pageRef.current)}
          onFlip={(e) => syncIndex(e.data)}
          onInit={(e) => syncIndex(e.data.page)}
          className="flip-book"
          style={{ width: dims.w * 2, height: dims.h }}
        >
          {pages.map(({ page, folio, key }) => (
            <FlipPage key={key} page={page} folio={folio} />
          ))}
        </HTMLFlipBook>
      )}
      <button
        type="button"
        className="side-arrow prev"
        aria-label="Lembar sebelumnya"
        onClick={() => pf()?.flipPrev()}
        disabled={index === 0}
      >
        ‹
      </button>
      <button
        type="button"
        className="side-arrow next"
        aria-label="Lembar berikutnya"
        onClick={() => pf()?.flipNext()}
        disabled={index >= spreads.length - 1}
      >
        ›
      </button>
      <Countdown rootRef={wrapRef} deps={[index]} />
    </div>
  );
});

export default Book;
