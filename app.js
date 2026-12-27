/* Mahmoud Mansour — portfolio behaviour.
   Vanilla ES modules. Lenis for smooth scroll, IntersectionObserver for the
   scroll-driven bits. Nothing here needs a build step. */

import Lenis from 'lenis';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const html = document.documentElement;
html.classList.add('js');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ------------------------------------------------------------------ *
 * Smooth scroll
 * ------------------------------------------------------------------ */
let lenis = null;
if (!reduce.matches) {
  lenis = new Lenis({ duration: 1.05, lerp: 0.11, wheelMultiplier: 0.95, touchMultiplier: 1.6 });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

/* the bar is one row on desktop and two on a phone, so the offset is measured
   instead of hard-coded, or headings land under it */
const barOffset = () => (document.querySelector('.bar')?.offsetHeight || 68) + 6;

const scrollToTarget = (target) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -barOffset(), duration: 1.2 });
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  const id = link.getAttribute('href');
  if (!id || id === '#') return;
  const el = $(id);
  if (!el) return;
  e.preventDefault();
  if (sheetOpen) closeSheet();
  scrollToTarget(el);
  history.replaceState(null, '', id);
});

/* ------------------------------------------------------------------ *
 * Theme — light / dark, remembered
 * ------------------------------------------------------------------ */
const themeBtn = $('[data-theme-toggle]');
const metaTheme = $('meta[name="theme-color"]');

const applyTheme = (mode) => {
  html.dataset.mode = mode;
  try { localStorage.setItem('mm-mode', mode); } catch (e) {}
  if (themeBtn) themeBtn.setAttribute('aria-pressed', String(mode === 'dark'));
  if (metaTheme) metaTheme.setAttribute('content', mode === 'dark' ? '#131311' : '#F4F1EA');
};
applyTheme(html.dataset.mode === 'dark' ? 'dark' : 'light');
themeBtn?.addEventListener('click', () => {
  applyTheme(html.dataset.mode === 'dark' ? 'light' : 'dark');
});

/* ------------------------------------------------------------------ *
 * Local time in Alexandria
 * ------------------------------------------------------------------ */
const clock = $('[data-clock]');
if (clock) {
  const tick = () => {
    const now = new Date();
    clock.textContent = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: true,
    }).format(now).toLowerCase().replace(/\s/g, ' ');
  };
  tick();
  setInterval(tick, 30000);
}

/* ------------------------------------------------------------------ *
 * The specimen card — one field at a time
 * ------------------------------------------------------------------ */
const specimen = $('[data-specimen]');
if (specimen) {
  const items = $$('.specimen__list li', specimen);
  const num = $('[data-specimen-num]', specimen);
  const foot = $('[data-specimen-foot]', specimen);
  const notes = [
    'Anomaly detection on factory images',
    'Fake news, dialects, dialogue models',
    'Customers, dashboards, messy tables',
    'n8n workflows and small web apps',
    'ESP32 boards that answer a button',
  ];
  let i = 0;
  let timer = null;
  const step = () => {
    i = (i + 1) % items.length;
    specimen.style.setProperty('--i', String(i));
    num.textContent = String(i + 1).padStart(2, '0');
    foot.textContent = notes[i];
  };
  const start = () => { if (!timer && !reduce.matches) timer = setInterval(step, 3200); };
  const stop = () => { clearInterval(timer); timer = null; };
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold: 0.2 })
    .observe(specimen);
}

/* ------------------------------------------------------------------ *
 * Doors → rooms
 * ------------------------------------------------------------------ */
const sheet = $('#sheet');
const sheetScroll = $('[data-sheet-scroll]');
const sheetLabel = $('[data-sheet-label]');
const rooms = $$('[data-room-panel]');
const labels = {
  cv: '01 — Computer Vision',
  nlp: '02 — Arabic NLP',
  data: '03 — Data Analysis',
  build: '04 — Automation & Web',
  iot: '05 — Embedded & IoT',
};
let sheetOpen = false;
let lastDoor = null;

const openSheet = (key, door) => {
  const room = rooms.find((r) => r.dataset.roomPanel === key);
  if (!room || !sheet) return;
  lastDoor = door || null;
  rooms.forEach((r) => r.classList.toggle('is-current', r === room));
  if (sheetLabel) sheetLabel.textContent = labels[key] || '';
  sheet.hidden = false;
  sheetScroll.scrollTop = 0;
  html.classList.add('is-locked');
  lenis?.stop();
  requestAnimationFrame(() => {
    sheet.classList.add('is-open');
    sheetScroll.focus({ preventScroll: true });
  });
  sheetOpen = true;
};

const closeSheet = () => {
  if (!sheet || !sheetOpen) return;
  sheet.classList.remove('is-open');
  sheetOpen = false;
  html.classList.remove('is-locked');
  lenis?.start();
  window.setTimeout(() => {
    sheet.hidden = true;
    lastDoor?.focus({ preventScroll: true });
  }, 320);
};

$$('.door').forEach((door) => {
  door.addEventListener('click', () => {
    door.classList.add('is-opening');
    window.setTimeout(() => {
      openSheet(door.dataset.room, door);
      window.setTimeout(() => door.classList.remove('is-opening'), 600);
    }, 260);
  });
});

$$('[data-sheet-close]').forEach((btn) => btn.addEventListener('click', closeSheet));

document.addEventListener('keydown', (e) => {
  if (!sheetOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
  if (e.key !== 'Tab' || !sheet) return;
  const focusables = $$('button, a[href], [tabindex]:not([tabindex="-1"])', sheet)
    .filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ------------------------------------------------------------------ *
 * Reveals
 * ------------------------------------------------------------------ */
const revealTargets = $$('.sec-head, .door, .proj, .sv__facts, .sv__foot, .kit__col, .certs, .contact__title, .contact__mail, .contact__social, .hero__lede, .hero__cta');
revealTargets.forEach((el) => el.setAttribute('data-reveal', ''));
if ('IntersectionObserver' in window && !reduce.matches) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealTargets.forEach((el) => io.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('is-in'));
}

/* ------------------------------------------------------------------ *
 * Story meter
 * ------------------------------------------------------------------ */
const storyItems = $$('.story__item');
const storyNum = $('[data-story-num]');
const storyBar = $('[data-story-bar]');
const storyChapter = $('[data-story-chapter]');

if (storyItems.length) {
  const setStory = (index) => {
    storyItems.forEach((item, i) => item.classList.toggle('is-active', i === index));
    const pct = Math.round((index / (storyItems.length - 1)) * 100);
    if (storyNum) storyNum.textContent = String(pct).padStart(2, '0');
    if (storyBar) storyBar.style.width = `${pct}%`;
    if (storyChapter) storyChapter.textContent = storyItems[index].dataset.label || '';
  };
  setStory(0);

  const seen = new Set();
  const storyIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const i = storyItems.indexOf(entry.target);
      if (entry.isIntersecting) seen.add(i);
      else seen.delete(i);
      if (entry.isIntersecting) setStory(i);
      else if (!seen.size) { /* keep the last reading */ }
    });
  }, { rootMargin: '-46% 0px -46% 0px', threshold: 0 });
  storyItems.forEach((item) => storyIO.observe(item));
}

/* ------------------------------------------------------------------ *
 * Header state + back to top
 * ------------------------------------------------------------------ */
const bar = $('.bar');
const onScroll = () => {
  const y = window.scrollY || 0;
  bar?.classList.toggle('is-stuck', y > 24);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();


/* ---------- screenshot mode: ?shot=1&mode=dark&room=build&y=2400 ---------- */
{
  const params = new URLSearchParams(location.search);
  if (params.has('shot')) {
    document.documentElement.classList.add('is-shot');
    const m = params.get('mode');
    if (m === 'dark' || m === 'light') applyTheme(m);
    const room = params.get('room');
    if (room) {
      const btn = document.querySelector('[data-room="' + room + '"]');
      if (btn) btn.click();
    }
    const y = parseInt(params.get('y') || '0', 10);
    const sel = params.get('sel');
    const settle = () => {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      const target = sel ? document.querySelector(sel) : null;
      if (target) {
        const sc = target.closest('.sheet__scroll');
        if (sc) {
          sc.scrollTop = target.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 14;
        } else {
          document.documentElement.scrollTop = target.getBoundingClientRect().top + window.scrollY - barOffset();
          document.body.scrollTop = document.documentElement.scrollTop;
        }
      } else if (y) {
        document.documentElement.scrollTop = y;
      }
    };
    if (lenis) { lenis.destroy(); lenis = null; }
    document.documentElement.style.scrollBehavior = 'auto';
    requestAnimationFrame(settle);
    setTimeout(settle, 400);
    setTimeout(settle, 1200);
  }
}
