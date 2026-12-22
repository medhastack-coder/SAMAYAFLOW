// Shared UI helpers: theme toggle, toasts, dialogs/sheets, dropdowns, avatars, reveal, counters
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- Theme ----------
  function setTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
    document.dispatchEvent(new CustomEvent('themechange', { detail: { dark } }));
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-theme-toggle]')) setTheme(!document.documentElement.classList.contains('dark'));
  });
  // Read a shadcn CSS variable as a usable colour string (for Chart.js etc.)
  const cssVar = (name, alpha = 1) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
    return `hsl(${v} / ${alpha})`;
  };

  // ---------- Avatar (initials fallback, no external images) ----------
  const initials = (name) => name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const avatar = (name, cls = 'h-8 w-8 text-xs') => `<span class="avatar ${cls}" title="${name}">${initials(name)}</span>`;

  // ---------- Reveal on scroll ----------
  function initReveal(root = document) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.1 });
    $$('.reveal:not(.in)', root).forEach((el) => io.observe(el));
  }

  // ---------- Count-up numbers: <span data-count="1200" data-prefix="$" data-suffix="%"> ----------
  function initCounters(root = document) {
    $$('[data-count]', root).forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = (el.dataset.count.split('.')[1] || '').length;
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min((t - start) / 900, 1);
        const v = target * (1 - Math.pow(1 - p, 3));
        el.textContent = (el.dataset.prefix || '') + v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + (el.dataset.suffix || '');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- Toast (sonner style) ----------
  function toast(message, type = 'success') {
    let root = $('#toast-root');
    if (!root) { root = document.createElement('div'); root.id = 'toast-root'; document.body.appendChild(root); }
    const icon = { success: ['circle-check', 'text-success'], error: ['circle-x', 'text-destructive'], info: ['info', 'text-info'], warn: ['triangle-alert', 'text-warning'] }[type];
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<i data-lucide="${icon[0]}" class="${icon[1]}"></i><p class="leading-snug">${message}</p>`;
    root.appendChild(t);
    window.lucide && lucide.createIcons();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3500);
  }

  // ---------- Dialogs & sheets: [data-open="id"], [data-close] ----------
  function openLayer(id) {
    $$('.sheet.open, .dialog.open').forEach((el) => el.classList.remove('open'));
    $('#' + id)?.classList.add('open');
    $('#overlay')?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeLayers() {
    $$('.sheet.open, .dialog.open').forEach((el) => el.classList.remove('open'));
    $('#overlay')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  // ---------- Dropdowns: [data-dropdown="#menuId"] ----------
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) { e.preventDefault(); openLayer(opener.dataset.open); }
    if (e.target.closest('[data-close]') || e.target.id === 'overlay' || e.target.classList.contains('dialog')) closeLayers();

    const dd = e.target.closest('[data-dropdown]');
    $$('.popover[data-menu]').forEach((m) => {
      if (dd && m.matches(dd.dataset.dropdown)) m.classList.toggle('hidden');
      else if (!e.target.closest('.popover[data-menu]') || e.target.closest('.menu-item')) m.classList.add('hidden');
    });

    const tg = e.target.closest('[data-toggle]');
    if (tg) $(tg.dataset.toggle)?.classList.toggle('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeLayers(); $$('.popover[data-menu]').forEach((m) => m.classList.add('hidden')); }
  });

  document.addEventListener('DOMContentLoaded', () => { initReveal(); window.lucide && lucide.createIcons(); });

  window.UI = { $, $$, toast, openLayer, closeLayers, initReveal, initCounters, avatar, initials, cssVar, setTheme };
})();
