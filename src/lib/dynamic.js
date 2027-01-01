// Perilaku dinamis dari tanggal perangkat: hitung mundur, label status
// otomatis, penanda entri kedaluwarsa, dan kode redeem yang hangus.
// Elemen ditandai lewat atribut data-* di src/data/content.json.

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

// Satu aturan label status untuk semua kartu, chip filter menu, dan
// panel Fokus/tenggat (arahan pemilik 13 Des 2026, menggantikan ambang
// ≤48 jam dari kritik kemarin): "Segera Berakhir" berlaku mulai
// 7 hari sebelum berakhir, "Akan Datang" mulai 7 hari sebelum
// mulai/ganti. Item yang berakhir >7 hari lagi tetap "Sedang
// Berjalan"; item yang belum mulai tetap "Akan Datang" dan masuk
// filter/panel begitu awalnya masuk jendela 7 hari ini.
// Pengecualian Endgame (arahan pemilik 14 Des 2026): mode endgame tidak
// pernah hilang, periodenya saja yang berganti, jadi badge/filter
// "Segera Berakhir" tidak dipakai di halaman Endgame (data-no-soon).
export const WINDOW_MS = 7 * 24 * 3600 * 1000;
export const SOON_MS = WINDOW_MS;

export function statusOf(startMs, endMs, now = Date.now()) {
  if (!Number.isNaN(endMs) && now >= endMs) return 'done';
  if (!Number.isNaN(startMs) && now < startMs) return 'next';
  if (!Number.isNaN(endMs) && endMs - now <= SOON_MS) return 'soon';
  return 'live';
}

export const STATUS_LABEL = {
  live: 'Sedang Berjalan',
  soon: 'Segera Berakhir',
  next: 'Akan Datang',
  done: 'Sudah Berakhir',
};

// Sisa waktu ringkas bahasa Indonesia: "10 hari", "2 hari 5 jam",
// "7 jam", "45 menit".
export function fmtRemaining(ms) {
  if (ms <= 0) return 'sudah lewat';
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d >= 2) return `${d} hari`;
  if (d === 1) return h % 24 ? `1 hari ${h % 24} jam` : '1 hari';
  if (h >= 1) return m % 60 && h < 6 ? `${h} jam ${m % 60} menit` : `${h} jam`;
  return `${Math.max(m, 1)} menit`;
}

export function progressOf(startMs, endMs, now = Date.now()) {
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return null;
  const pct = Math.min(100, Math.max(0, ((now - startMs) / (endMs - startMs)) * 100));
  let label;
  if (now < startMs) label = `Mulai dalam ${fmtRemaining(startMs - now)}`;
  else if (now >= endMs) label = 'Periode selesai';
  else label = `Sisa ${fmtRemaining(endMs - now)} · ${Math.round(pct)}% periode berjalan`;
  return { pct, label };
}

// Sisipkan bilah progres periode ke tiap kartu entri yang punya
// data-start + data-end pada lencananya. Idempoten; dipanggil setelah
// halaman dirender. Pembaruan berkala lewat refreshDynamic (60 dtk).
export function injectProgress(root) {
  if (!root) return;
  root.querySelectorAll('[data-entry]').forEach((entry) => {
    if (entry.querySelector('.prog')) return;
    const badge = entry.querySelector('.badge[data-start][data-end]');
    if (!badge) return;
    const start = badge.getAttribute('data-start');
    const end = badge.getAttribute('data-end');
    const prog = progressOf(Date.parse(start), Date.parse(end));
    if (!prog) return;
    const wrap = document.createElement('div');
    wrap.className = 'prog';
    wrap.setAttribute('data-start', start);
    wrap.setAttribute('data-end', end);
    wrap.innerHTML =
      '<div class="prog-track" role="progressbar" aria-label="Progres periode" ' +
      `aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog.pct)}">` +
      `<span class="prog-fill" style="width:${prog.pct.toFixed(1)}%"></span></div>` +
      `<span class="prog-label">${prog.label}</span>`;
    const anchor = entry.querySelector(':scope > .dates, :scope > .when');
    if (anchor) anchor.after(wrap);
    else entry.appendChild(wrap);
  });
}

function refreshProgress(root, now) {
  root.querySelectorAll('.prog[data-start][data-end]').forEach((wrap) => {
    const prog = progressOf(
      Date.parse(wrap.getAttribute('data-start')),
      Date.parse(wrap.getAttribute('data-end')),
      now,
    );
    if (!prog) return;
    const fill = wrap.querySelector('.prog-fill');
    const label = wrap.querySelector('.prog-label');
    const track = wrap.querySelector('.prog-track');
    const width = `${prog.pct.toFixed(1)}%`;
    if (fill && fill.style.width !== width) fill.style.width = width;
    if (label && label.textContent !== prog.label) label.textContent = prog.label;
    if (track) track.setAttribute('aria-valuenow', String(Math.round(prog.pct)));
  });
}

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
    let st = statusOf(start, end, now);
    // data-no-soon (kartu Endgame): mode-nya tidak pernah hilang,
    // periodenya saja yang berganti, jadi badge tidak pernah
    // "Segera Berakhir" — tetap Sedang Berjalan, hitung mundur
    // ganti periodenya yang menunjukkan tenggatnya.
    if (st === 'soon' && el.hasAttribute('data-no-soon')) st = 'live';
    const label =
      el.getAttribute(`data-label-${st === 'done' ? 'done' : st === 'next' ? 'before' : st}`) ||
      STATUS_LABEL[st];
    el.className =
      el.className.replace(/\bb-(new|live|soon|next|est|done)\b/g, '').trim() + ` b-${st}`;
    el.textContent = label;
  });

  // Badge generik tanpa data-auto-status di kartu yang punya hitung
  // mundur (mis. kartu "Empat Jam Pasir") mengikuti aturan yang sama
  // dari jam akhir hitung mundurnya — tidak ada lagi label hardcoded
  // "Segera Berakhir" untuk tenggat yang masih 9 hari.
  root.querySelectorAll('[data-entry]').forEach((entry) => {
    const badge = entry.querySelector('.badge:not([data-auto-status])');
    const timer = entry.querySelector('[data-countdown]');
    if (!badge || !timer) return;
    if (!/^(Sedang Berjalan|Segera Berakhir|Akan Datang|Sudah Berakhir)$/.test(badge.textContent.trim())) return;
    const st = statusOf(NaN, Date.parse(timer.getAttribute('data-countdown')), now);
    badge.className =
      badge.className.replace(/\bb-(new|live|soon|next|est|done)\b/g, '').trim() + ` b-${st}`;
    badge.textContent = STATUS_LABEL[st];
  });

  root.querySelectorAll('.u-row[data-end]').forEach((r) => {
    r.classList.toggle('is-expired', Date.parse(r.getAttribute('data-end')) <= now);
  });

  root.querySelectorAll('[data-expire]').forEach((box) => {
    const expireAt = Date.parse(box.getAttribute('data-expire') || '');
    const expired = !Number.isNaN(expireAt) && now >= expireAt;
    box.classList.toggle('is-expired', expired);
    // Kode yang sudah lewat tenggat bukan hanya dicoret: tombolnya juga
    // tidak boleh menyalin apa pun lagi. `data-copy` dilepas supaya
    // penanganan klik di App tidak menemukan sasarannya, tombolnya
    // dinonaktifkan, dan statusnya diumumkan ke pembaca layar.
    box.querySelectorAll('.code').forEach((el) => {
      el.classList.toggle('live', !expired);
      if (!expired) return;
      el.removeAttribute('data-copy');
      el.setAttribute('aria-disabled', 'true');
      if (el.tagName === 'BUTTON') el.disabled = true;
      if (!el.getAttribute('aria-label')) {
        el.setAttribute(
          'aria-label',
          `Kode ${el.textContent.trim()} sudah kadaluarsa, tidak bisa disalin`,
        );
      }
    });
  });

  refreshProgress(root, now);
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
