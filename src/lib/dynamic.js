// Perilaku dinamis dari tanggal perangkat: hitung mundur, label status
// otomatis, penanda entri kedaluwarsa, dan kode redeem yang hangus.
// Elemen ditandai lewat atribut data-* di src/data/content.json.

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

export function statusOf(startMs, endMs, now = Date.now()) {
  if (!Number.isNaN(endMs) && now >= endMs) return 'done';
  if (!Number.isNaN(startMs) && now < startMs) return 'next';
  if (!Number.isNaN(endMs) && endMs - now <= 3 * 86400 * 1000) return 'soon';
  return 'live';
}

export const STATUS_LABEL = {
  live: 'Sedang Berjalan',
  soon: 'Segera Berakhir',
  next: 'Akan Datang',
  done: 'Sudah Berakhir',
};

export function refreshDynamic(root) {
  if (!root) return;
  const now = Date.now();

  root.querySelectorAll('[data-countdown]').forEach((el) => {
    const ms = Date.parse(el.getAttribute('data-countdown')) - now;
    if (ms <= 0) {
      el.textContent = 'Sudah lewat';
      return;
    }
    let s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    s -= d * 86400;
    const hh = Math.floor(s / 3600);
    s -= hh * 3600;
    const m = Math.floor(s / 60);
    s -= m * 60;
    el.textContent =
      d > 0 ? `${d} hari ${pad(hh)}:${pad(m)}:${pad(s)}` : `${pad(hh)}:${pad(m)}:${pad(s)}`;
  });

  root.querySelectorAll('[data-auto-status]').forEach((el) => {
    const start = Date.parse(el.getAttribute('data-start') || '');
    const end = Date.parse(el.getAttribute('data-end') || '');
    const st = statusOf(start, end, now);
    const label =
      el.getAttribute(`data-label-${st === 'done' ? 'done' : st === 'next' ? 'before' : st}`) ||
      STATUS_LABEL[st];
    el.className =
      el.className.replace(/\bb-(new|live|soon|next|est|done)\b/g, '').trim() + ` b-${st}`;
    el.textContent = label;
  });

  root.querySelectorAll('.u-row[data-end]').forEach((r) => {
    r.classList.toggle('is-expired', Date.parse(r.getAttribute('data-end')) <= now);
  });

  root.querySelectorAll('[data-expire]').forEach((box) => {
    if (now >= Date.parse(box.getAttribute('data-expire'))) {
      box.querySelectorAll('.code.live').forEach((c) => c.classList.remove('live'));
    }
  });
}

// Hanya teks angka hitung mundur (dipanggil tiap detik; murah,
// tidak menyentuh label status atau struktur DOM lain).
export function refreshCountdowns(root) {
  if (!root) return;
  const now = Date.now();
  root.querySelectorAll('[data-countdown]').forEach((el) => {
    const ms = Date.parse(el.getAttribute('data-countdown')) - now;
    if (ms <= 0) {
      if (el.textContent !== 'Sudah lewat') el.textContent = 'Sudah lewat';
      return;
    }
    let s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    s -= d * 86400;
    const hh = Math.floor(s / 3600);
    s -= hh * 3600;
    const m = Math.floor(s / 60);
    s -= m * 60;
    const text =
      d > 0 ? `${d} hari ${pad(hh)}:${pad(m)}:${pad(s)}` : `${pad(hh)}:${pad(m)}:${pad(s)}`;
    if (el.textContent !== text) el.textContent = text;
  });
}
