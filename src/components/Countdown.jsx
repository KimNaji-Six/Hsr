import { useEffect } from 'react';
import { refreshDynamic } from '../lib/dynamic.js';

// Menjalankan refreshDynamic tiap detik pada isi buku yang sedang tampil:
// hitung mundur, label status otomatis, dan penanda kedaluwarsa selalu
// mengikuti tanggal perangkat pembaca. Dijeda selama daun dibalik
// supaya tidak ada mutasi DOM/paint di tengah animasi.
export default function Countdown({ rootRef, deps, pausedRef }) {
  useEffect(() => {
    refreshDynamic(rootRef.current);
    const id = setInterval(() => {
      if (pausedRef && pausedRef.current) return;
      refreshDynamic(rootRef.current);
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return null;
}
