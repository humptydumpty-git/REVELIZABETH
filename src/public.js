// Shared shell behaviour: navigation, hero carousel, read progress, utilities.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/* ---------- year ---------- */
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

/* ---------- mobile navigation ---------- */
const menu = $('.menu-toggle');
const nav = $('#primary-nav');
if (menu && nav) {
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!open));
    menu.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
    nav.classList.toggle('open', !open);
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Open navigation');
      nav.classList.remove('open');
    }
  });
}

/* ---------- About dropdown ---------- */
$$('.nav-drop').forEach(drop => {
  const toggle = $('.nav-drop-toggle', drop);
  if (!toggle) return;
  toggle.addEventListener('click', event => {
    event.stopPropagation();
    const open = drop.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
});
document.addEventListener('click', event => {
  $$('.nav-drop.open').forEach(drop => {
    if (!drop.contains(event.target)) {
      drop.classList.remove('open');
      const toggle = $('.nav-drop-toggle', drop);
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }
  });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  $$('.nav-drop.open').forEach(drop => {
    drop.classList.remove('open');
    const toggle = $('.nav-drop-toggle', drop);
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  });
  if (nav) {
    nav.classList.remove('open');
    if (menu) {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Open navigation');
    }
  }
});

/* ---------- hero photo carousel ---------- */
const heroMedia = $('.hero-media');
if (heroMedia) {
  const slides = $$('.hero-slide', heroMedia);
  const dots = $$('.hero-dots button');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = null;
  const show = index => {
    current = index % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
  };
  const start = () => {
    if (reduce || slides.length < 2) return;
    stop();
    timer = window.setInterval(() => show(current + 1), 6500);
  };
  const stop = () => { if (timer) { window.clearInterval(timer); timer = null; } };
  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); start(); }));
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
  if (slides.length > 1) start();
}

/* ---------- reading progress ---------- */
const progress = $('.read-progress');
if (progress) {
  const update = () => {
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0;
    progress.style.width = `${(ratio * 100).toFixed(2)}%`;
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

/* ---------- copy link buttons ---------- */
$$('#copy-link').forEach(button => {
  button.addEventListener('click', async () => {
    const original = button.innerHTML;
    try {
      await navigator.clipboard.writeText(window.location.href);
      button.innerHTML = 'LINK COPIED <span>✓</span>';
    } catch {
      window.prompt('Copy this link:', window.location.href);
    }
    window.setTimeout(() => { button.innerHTML = original; }, 2400);
  });
});

/* ---------- service worker ---------- */
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}
