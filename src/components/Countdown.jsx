import { useEffect } from 'react';
import { refreshDynamic } from '../lib/dynamic.js';

// Menjalankan refreshDynamic tiap detik pada isi buku yang sedang tampil:
// hitung mundur, label status otomatis, dan penanda kedaluwarsa selalu
// mengikuti tanggal perangkat pembaca.
export default function Countdown({ rootRef, deps }) {
  useEffect(() => {
    refreshDynamic(rootRef.current);
    const id = setInterval(() => refreshDynamic(rootRef.current), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return null;
}
