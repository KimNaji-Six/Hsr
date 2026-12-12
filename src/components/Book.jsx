import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import Spread, { Page } from './Spread.jsx';
import PageLeaf, { CssLeaf, webglSupported } from './PageLeaf.jsx';
import Countdown from './Countdown.jsx';
import { snapshotPage } from '../lib/snapshot.js';

// Mesin buku: sebaran dua lembar, balik halaman WebGL (fallback CSS
// bersegmen), tarik jari mengikuti ujung daun, spring bermomentum,
// lompat bab, sorot hasil pencarian, salin kode, dan buka-tutup entri.
const Book = forwardRef(function Book({ spreads, chapters, onIndexChange, onToast }, ref) {
  const [index, setIndex] = useState(0);
  const [flip, setFlip] = useState(null); // {dir, t, front, back}
  const [staging, setStaging] = useState(null); // {key, page, folio}
  const bookRef = useRef(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const indexRef = useRef(0);
  const flipRef = useRef(null);
  const animRef = useRef(null);
  const dragRef = useRef(null);
  const snapCache = useRef(new Map());
  const stagingWaiter = useRef(null);
  const canWebgl = useRef(webglSupported());

  const setIndexBoth = useCallback(
    (i) => {
      indexRef.current = i;
      setIndex(i);
      onIndexChange(i);
      const ch = [...chapters].reverse().find((c) => c.spread <= i);
      if (ch) history.replaceState(null, '', `#${ch.id}`);
    },
    [chapters, onIndexChange],
  );

  // ---- potret lembar untuk tekstur daun ----
  const snapshotOf = useCallback(
    async (spreadIdx, side) => {
      const key = `${spreadIdx}:${side}`;
      if (snapCache.current.has(key)) return snapCache.current.get(key);
      const sp = spreads[spreadIdx];
      if (!sp) return null;
      let canvas = null;
      if (spreadIdx === indexRef.current && !flipRef.current) {
        canvas = await snapshotPage(side === 'left' ? leftRef.current : rightRef.current);
      } else {
        canvas = await new Promise((resolve) => {
          stagingWaiter.current = { key, resolve };
          setStaging({
            key,
            page: sp[side],
            folio: spreadIdx * 2 + (side === 'left' ? 1 : 2),
          });
        });
      }
      if (canvas) snapCache.current.set(key, canvas);
      return canvas;
    },
    [spreads],
  );

  useEffect(() => {
    if (!staging || !stagingWaiter.current) return;
    const { key, resolve } = stagingWaiter.current;
    if (staging.key !== key) return;
    const raf = requestAnimationFrame(async () => {
      const el = bookRef.current?.querySelector('.sheet-staging article');
      const canvas = el ? await snapshotPage(el) : null;
      stagingWaiter.current = null;
      setStaging(null);
      resolve(canvas);
    });
    return () => cancelAnimationFrame(raf);
  }, [staging]);

  // siapkan potret lembar tetangga saat idle supaya balik halaman instan
  useEffect(() => {
    if (flip) return undefined;
    let cancelled = false;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 350));
    const id = idle(async () => {
      for (const [si, side] of [
        [index, 'right'],
        [index, 'left'],
        [index + 1, 'left'],
        [index - 1, 'right'],
      ]) {
        if (cancelled || flipRef.current) return;
        if (si >= 0 && si < spreads.length) await snapshotOf(si, side);
      }
    });
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) cancelIdleCallback(id);
    };
  }, [index, flip, snapshotOf, spreads.length]);

  useEffect(() => {
    const onResize = () => snapCache.current.clear();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // ---- animasi spring ----
  const stopAnim = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = null;
  };

  const settleFlip = useCallback(
    (completed) => {
      const f = flipRef.current;
      flipRef.current = null;
      setFlip(null);
      if (f && completed) setIndexBoth(indexRef.current + f.dir);
    },
    [setIndexBoth],
  );

  const animateTo = useCallback(
    (target, velocity = 0) => {
      stopAnim();
      let t = flipRef.current ? flipRef.current.t : 0;
      let v = velocity;
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        const k = 90;
        const c = 16;
        v += (k * (target - t) - c * v) * dt;
        t += v * dt;
        if (Math.abs(target - t) < 0.001 && Math.abs(v) < 0.02) {
          settleFlip(target === 1);
          return;
        }
        t = Math.max(0, Math.min(1, t));
        if (flipRef.current) {
          flipRef.current = { ...flipRef.current, t };
          setFlip(flipRef.current);
        }
        animRef.current = requestAnimationFrame(step);
      };
      animRef.current = requestAnimationFrame(step);
    },
    [settleFlip],
  );

  const startFlip = useCallback(
    async (dir, initialT = 0) => {
      if (flipRef.current) return false;
      const i = indexRef.current;
      const target = i + dir;
      if (target < 0 || target >= spreads.length) return false;
      const frontKey = dir > 0 ? [i, 'right'] : [i, 'left'];
      const backKey = dir > 0 ? [target, 'left'] : [target, 'right'];
      let front = snapCache.current.get(frontKey.join(':')) || null;
      let back = snapCache.current.get(backKey.join(':')) || null;
      if (canWebgl.current && (!front || !back)) {
        [front, back] = await Promise.all([snapshotOf(...frontKey), snapshotOf(...backKey)]);
      }
      const f = { dir, t: initialT, front, back };
      flipRef.current = f;
      setFlip(f);
      return true;
    },
    [snapshotOf, spreads.length],
  );

  const turn = useCallback(
    async (dir) => {
      if (await startFlip(dir)) animateTo(1);
    },
    [startFlip, animateTo],
  );

  const goTo = useCallback(
    async (target, highlight = '') => {
      const i = indexRef.current;
      if (target === i) {
        highlightEntries(highlight);
        return;
      }
      if (Math.abs(target - i) === 1 && !flipRef.current) {
        await turn(target > i ? 1 : -1);
        setTimeout(() => highlightEntries(highlight), 750);
      } else {
        stopAnim();
        flipRef.current = null;
        setFlip(null);
        setIndexBoth(target);
        setTimeout(() => highlightEntries(highlight), 80);
      }
    },
    [turn, setIndexBoth],
  );

  function highlightEntries(query) {
    const root = bookRef.current;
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
  }

  useImperativeHandle(ref, () => ({
    next: () => turn(1),
    prev: () => turn(-1),
    goTo,
    index: () => indexRef.current,
  }));

  // hash awal -> bab
  useEffect(() => {
    const id = location.hash.replace('#', '');
    const ch = chapters.find((c) => c.id === id);
    if (ch && ch.spread !== 0) setIndexBoth(ch.spread);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') turn(1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn]);

  // ---- tarik jari / mouse ----
  const onPointerDown = (e) => {
    if (e.target.closest('button, a, input, .search-results')) return;
    dragRef.current = {
      x0: e.clientX,
      t0: performance.now(),
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      active: false,
    };
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const now = performance.now();
    if (now > d.lastT) d.vx = (e.clientX - d.lastX) / (now - d.lastT);
    d.lastX = e.clientX;
    d.lastT = now;
    const half = (bookRef.current?.clientWidth || 600) / 2;
    if (!d.active) {
      if (Math.abs(dx) < 14) return;
      const dir = dx < 0 ? 1 : -1;
      d.active = true;
      d.dir = dir;
      stopAnim();
      startFlip(dir, Math.min(1, Math.abs(dx) / half));
      return;
    }
    if (flipRef.current && flipRef.current.dir === d.dir) {
      const t = Math.max(0, Math.min(1, Math.abs(dx) / half));
      flipRef.current = { ...flipRef.current, t };
      setFlip(flipRef.current);
    }
  };
  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.active || !flipRef.current) return;
    const t = flipRef.current.t;
    const fling = d.dir > 0 ? -d.vx : d.vx; // px/ms searah balik halaman
    animateTo(t > 0.35 || fling > 0.45 ? 1 : 0, fling * 2.2);
  };

  // ---- klik di dalam buku: salin kode, buka entri, tautan bab ----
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

  const spread = spreads[index];
  const target = flip ? spreads[index + flip.dir] : null;
  const underlay = flip
    ? flip.dir > 0
      ? { left: spread.left, right: target.right, li: index, ri: index + 1 }
      : { left: target.left, right: spread.right, li: index - 1, ri: index }
    : null;
  const frontPage = flip ? (flip.dir > 0 ? spread.right : spread.left) : null;
  const backPage = flip ? (flip.dir > 0 ? target.left : target.right) : null;

  return (
    <div
      className="book"
      ref={bookRef}
      onClick={onBookClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {underlay ? (
        <>
          <Page page={underlay.left} folio={underlay.li * 2 + 1} />
          <Page page={underlay.right} folio={underlay.ri * 2 + 2} />
        </>
      ) : (
        <Spread spread={spread} index={index} leftRef={leftRef} rightRef={rightRef} />
      )}
      <div className="spine" aria-hidden="true" />
      {flip && (
        <>
          <div
            className="cast-shadow"
            aria-hidden="true"
            style={{
              opacity: Math.sin(flip.t * Math.PI) * 0.55,
              transform: `translateX(${flip.dir > 0 ? flip.t * -38 : flip.t * 38}%)`,
            }}
          />
          {flip.front && flip.back && canWebgl.current ? (
            <PageLeaf frontCanvas={flip.front} backCanvas={flip.back} progress={flip.t} dir={flip.dir} />
          ) : (
            <CssLeaf
              frontHtml={frontPage.html}
              backHtml={backPage.html}
              frontClass={frontPage.class}
              backClass={backPage.class}
              progress={flip.t}
              dir={flip.dir}
            />
          )}
        </>
      )}
      {staging && (
        <div className="sheet-staging" aria-hidden="true">
          <Page page={staging.page} folio={staging.folio} />
        </div>
      )}
      <button
        type="button"
        className="side-arrow prev"
        aria-label="Lembar sebelumnya"
        onClick={() => turn(-1)}
        disabled={index === 0}
      >
        ‹
      </button>
      <button
        type="button"
        className="side-arrow next"
        aria-label="Lembar berikutnya"
        onClick={() => turn(1)}
        disabled={index >= spreads.length - 1}
      >
        ›
      </button>
      <Countdown rootRef={bookRef} deps={[index, flip === null]} />
    </div>
  );
});

export default Book;
