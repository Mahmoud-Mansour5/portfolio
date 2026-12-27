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
    const card = params.get('card');
    if (card) {
      window.setTimeout(() => {
        const t = card === '1'
          ? document.querySelector('.room.is-current [data-lb]')
          : document.querySelector(`.arch__row[data-slug="${card}"] [data-lb]`);
        if (t) t.click();
      }, 700);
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

/* ------------------------------------------------------------------ *
 * Project card. Click a project image, get the plate and its story.
 * The card is one element reused for every project; the words come from
 * the page markup itself, so there is only ever one copy of them.
 * ------------------------------------------------------------------ */
const lb = $('#lb');

if (lb) {
  const lbCard = $('.lb__card', lb);
  const lbImg = $('.lb__img', lb);
  const lbKicker = $('.lb__kicker', lb);
  const lbTitle = $('.lb__title', lb);
  const lbText = $('.lb__text', lb);
  const lbTags = $('.lb__tags', lb);
  const lbLink = $('.lb__link', lb);
  const lbCount = $('.lb__count', lb);
  const lbPrev = $('[data-lb-prev]', lb);
  const lbNext = $('[data-lb-next]', lb);

  let triggers = [];
  let index = 0;
  let lastTrigger = null;
  let lbOpen = false;
  let closeTimer = 0;

  const textOf = (el, sel) => ($(sel, el)?.textContent || '').replace(/\s+/g, ' ').trim();

  const pageData = (page) => {
    const sub = textOf(page, '.proj__sub');
    const para = textOf(page, '.proj__block p');
    const img = $('.proj__shot', page);
    return {
      kicker: textOf(page, '.proj__kicker'),
      title: textOf(page, '.proj__title'),
      text: [sub ? sub + '.' : '', para].filter(Boolean).join(' '),
      tags: $$('.tags li', page).map((li) => li.textContent.trim()),
      src: img?.getAttribute('src') || '',
      alt: img?.getAttribute('alt') || '',
      href: $('.proj__links a[href^="http"]', page)?.href || '',
    };
  };

  const rowData = (row) => ({
    kicker: [textOf(row, '.arch__cat'), textOf(row, '.arch__year')].filter(Boolean).join(' · '),
    title: textOf(row, '.arch__name'),
    text: textOf(row, '.arch__blurb') + '.',
    tags: [],
    src: row.dataset.full || '',
    alt: textOf(row, '.arch__name') + ' plate.',
    href: $('.arch__name a[href^="http"]', row)?.href || '',
  });

  /* a row points at the same project as a page: use the page's longer text */
  const pages = new Map();
  $$('.proj--page').forEach((page) => {
    const src = $('.proj__shot', page)?.getAttribute('src') || '';
    const slug = (src.match(/cover-([a-z]+)\./) || [])[1];
    if (slug) pages.set(slug, page);
  });

  const dataFor = (trigger) => {
    const row = trigger.closest('.arch__row');
    if (row) {
      const data = rowData(row);
      const page = pages.get(row.dataset.slug);
      if (page) {
        const rich = pageData(page);
        data.text = rich.text;
        data.kicker = rich.kicker;
        if (!data.href) data.href = rich.href;
        data.tags = rich.tags;
      }
      return data;
    }
    return pageData(trigger.closest('.proj--page') || document);
  };

  const fill = (data) => {
    lbImg.src = data.src;
    lbImg.alt = data.alt;
    lbKicker.textContent = data.kicker;
    lbTitle.textContent = data.title;
    lbText.textContent = data.text;
    lbTags.innerHTML = '';
    data.tags.forEach((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      lbTags.appendChild(li);
    });
    lbTags.hidden = !data.tags.length;
    if (data.href) {
      lbLink.href = data.href;
      lbLink.hidden = false;
    } else {
      lbLink.removeAttribute('href');
      lbLink.hidden = true;
    }
    lbCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(triggers.length).padStart(2, '0')}`;
    const many = triggers.length > 1;
    lbPrev.hidden = !many;
    lbNext.hidden = !many;
    lbCard.scrollTop = 0;
    $('.lb__body', lb).scrollTop = 0;
  };

  const show = (i) => {
    if (!triggers.length) return;
    index = (i + triggers.length) % triggers.length;
    fill(dataFor(triggers[index]));
  };

  const open = (trigger) => {
    const group = trigger.closest('.room--project') || trigger.closest('.arch__list');
    triggers = group
      ? $$('[data-lb]', group)
      : $$('[data-lb]');
    lastTrigger = trigger;
    show(triggers.indexOf(trigger));
    window.clearTimeout(closeTimer);
    lb.hidden = false;
    lbOpen = true;
    html.classList.add('is-locked');
    lenis?.stop();
    requestAnimationFrame(() => {
      lb.classList.add('is-open');
      lbCard.focus({ preventScroll: true });
    });
  };

  const close = () => {
    if (!lbOpen) return;
    lbOpen = false;
    lb.classList.remove('is-open');
    if (!sheetOpen) {
      html.classList.remove('is-locked');
      lenis?.start();
    }
    closeTimer = window.setTimeout(() => {
      lb.hidden = true;
      lbImg.removeAttribute('src');
      lastTrigger?.focus({ preventScroll: true });
    }, 380);
  };

  /* every project image becomes a button; the archive thumbnails too */
  $$('.proj__shot').forEach((img) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shot__btn';
    btn.setAttribute('data-lb', '');
    btn.setAttribute('aria-label', `Open the card for ${textOf(img.closest('.proj--page') || document, '.proj__title') || 'this project'}`);
    img.replaceWith(btn);
    btn.appendChild(img);
  });
  $$('.arch__thumb img').forEach((img) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-lb', '');
    btn.setAttribute('aria-label', `Open the card for ${textOf(img.closest('.arch__row') || document, '.arch__name') || 'this project'}`);
    img.replaceWith(btn);
    btn.appendChild(img);
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lb]');
    if (trigger) {
      e.preventDefault();
      open(trigger);
      return;
    }
    if (e.target.closest('[data-lb-close]')) close();
  });

  lbPrev?.addEventListener('click', () => show(index - 1));
  lbNext?.addEventListener('click', () => show(index + 1));

  /* Escape and the arrow keys belong to the card while it is open, so the
     key handler that closes the room sheet never sees them first */
  document.addEventListener('keydown', (e) => {
    if (!lbOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === 'Tab') {
      const focusables = $$('button, a[href], [tabindex]:not([tabindex="-1"])', lb)
        .filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  /* the light behind the plate follows the pointer */
  lbCard.addEventListener('pointermove', (e) => {
    const r = lbCard.getBoundingClientRect();
    lbCard.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    lbCard.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  });

  /* swiping sideways on the plate moves between projects */
  let touchX = null;
  lbCard.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lbCard.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 60 && triggers.length > 1) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
}
