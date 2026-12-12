import { forwardRef } from 'react';

// Satu sebaran: dua lembar terbuka berdampingan (kiri + kanan).
// Isi lembar berasal dari src/data/content.json (HTML per lembar).

export const Page = forwardRef(function Page({ page, folio, hidden }, ref) {
  return (
    <article
      ref={ref}
      className={page.class}
      style={hidden ? { visibility: 'hidden' } : undefined}
      aria-hidden={hidden || undefined}
    >
      <div dangerouslySetInnerHTML={{ __html: page.html }} />
      <span className="folio folio-react">{folio}</span>
    </article>
  );
});

export default function Spread({ spread, index, leftRef, rightRef, hideLeft, hideRight }) {
  return (
    <>
      <Page page={spread.left} folio={index * 2 + 1} ref={leftRef} hidden={hideLeft} />
      <Page page={spread.right} folio={index * 2 + 2} ref={rightRef} hidden={hideRight} />
    </>
  );
}
