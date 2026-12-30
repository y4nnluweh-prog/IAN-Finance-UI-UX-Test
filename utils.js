/**
 * IAN Finance — Utilities
 * Semua nominal disimpan dan dihitung sebagai integer Rupiah.
 */

function toIntRupiah(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
  const cleaned = String(val || '').replace(/[^\d-]/g, '');
  const n = parseInt(cleaned, 10);
  return Number.isFinite(n) ? n : 0;
}

function formatRp(amount, withPrefix = true) {
  const n = toIntRupiah(amount);
  const absFormatted = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = n < 0 ? '-' : '';
  return withPrefix ? `${sign}Rp${absFormatted}` : `${sign}${absFormatted}`;
}

function getTodayISO() {
  // Mengikuti zona waktu Asia/Jakarta
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year').value;
  const m = parts.find((p) => p.type === 'month').value;
  const d = parts.find((p) => p.type === 'day').value;
  return `${y}-${m}-${d}`;
}

function getCurrentMonthISO() {
  return getTodayISO().slice(0, 7); // YYYY-MM
}

function formatDateID(isoDate) {
  if (!isoDate) return '-';
  const s = String(isoDate).slice(0, 10);
  const parts = s.split('-');
  if (parts.length !== 3) return s;
  return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
}

function daysBetween(fromISO, toISO) {
  const d1 = new Date(`${String(fromISO).slice(0, 10)}T00:00:00+07:00`);
  const d2 = new Date(`${String(toISO).slice(0, 10)}T00:00:00+07:00`);
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}-${Date.now().toString(36)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info', options = {}) {
  const normalizedType = type === 'warn' ? 'warning' : (type || 'info');
  const duration = typeof options.duration === 'number'
    ? options.duration
    : (normalizedType === 'error' ? 4800 : 3200);

  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-relevant', 'additions');
    document.body.appendChild(container);
  }

  // Batasi maksimal 4 toast aktif agar tidak menumpuk berantakan
  const existing = container.querySelectorAll('.toast');
  if (existing.length >= 4) {
    existing[0].remove();
  }

  const iconMap = {
    success: '✓',
    error: '✕',
    warning: '!',
    info: 'i'
  };

  const el = document.createElement('div');
  el.className = `toast toast-${normalizedType}`;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', normalizedType === 'error' ? 'assertive' : 'polite');

  const iconEl = document.createElement('span');
  iconEl.className = 'toast-icon';
  iconEl.setAttribute('aria-hidden', 'true');
  iconEl.textContent = iconMap[normalizedType] || 'i';

  const msgEl = document.createElement('span');
  msgEl.className = 'toast-msg';
  msgEl.textContent = String(message ?? '');

  const closeEl = document.createElement('button');
  closeEl.type = 'button';
  closeEl.className = 'toast-close';
  closeEl.setAttribute('aria-label', 'Tutup notifikasi');
  closeEl.textContent = '×';

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  };
  closeEl.addEventListener('click', dismiss);

  el.appendChild(iconEl);
  el.appendChild(msgEl);
  el.appendChild(closeEl);
  container.appendChild(el);

  requestAnimationFrame(() => el.classList.add('show'));
  if (duration > 0) {
    setTimeout(dismiss, duration);
  }
}

let __ianScrollObserver = null;
function initScrollAnimations(root = document) {
  const prefersReduced = typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const targets = Array.from(root.querySelectorAll('.card, .bento-card, .chart-box, .panel-section'));
  if (!targets.length) return;

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    targets.forEach((el) => {
      el.classList.add('scroll-reveal', 'is-visible');
    });
    return;
  }

  document.documentElement.classList.add('scroll-anim-ready');

  if (!__ianScrollObserver) {
    __ianScrollObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          __ianScrollObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -24px 0px', threshold: 0.08 });
  }

  targets.forEach((el, idx) => {
    if (!el.classList.contains('scroll-reveal')) {
      el.classList.add('scroll-reveal');
      el.style.setProperty('--reveal-delay', `${Math.min(idx, 6) * 45}ms`);
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
    } else {
      __ianScrollObserver.observe(el);
    }
  });
}

function downloadFile(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

window.IAN_UTIL = {
  toIntRupiah,
  formatRp,
  getTodayISO,
  getCurrentMonthISO,
  formatDateID,
  daysBetween,
  uid,
  escHtml,
  showToast,
  initScrollAnimations,
  downloadFile
};
