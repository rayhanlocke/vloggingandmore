// Vlogging & More motion layer.
// Lenis (smooth scroll) + GSAP (ScrollTrigger, SplitText), plus vanilla ports of React Bits effects:
// SplitText, ScrollReveal, ScrollVelocity, Magnet, CountUp, VariableProximity and ClickSpark.
// Everything is skipped when the visitor has reduced motion turned on.
import { Lenis } from './lenis/lenis.js';

const { gsap, ScrollTrigger, SplitText } = window;
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const desktop = matchMedia('(min-width: 861px)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function reveal() { html.classList.remove('motion'); window.__motionReady = true; }

if (!gsap || reduce) {
  reveal();
} else {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  window.__motionReady = true;

  /* ---------- Lenis smooth scroll, driven by GSAP's ticker (per the Lenis skill) ---------- */
  const lenis = new Lenis({ autoRaf: false, anchors: { offset: -84 } });
  window.lenis = lenis;
  let velocity = 0;
  lenis.on('scroll', e => { velocity = e.velocity; ScrollTrigger.update(); });
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // pause smooth scroll while the phone menu is open
  new MutationObserver(() => document.body.classList.contains('menu-open') ? lenis.stop() : lenis.start())
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /* ---------- Hero intro (SplitText): wordmark letters, headline lines, then the rest ---------- */
  const intro = ['.hero-top .label', '.wordmark', '.hero h1', '.hero-side', '.hero-foot'].map(s => $(s));
  gsap.set(intro, { autoAlpha: 1 });
  reveal();
  const word = SplitText.create('.wordmark', { type: 'chars', mask: 'chars' });
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
  tl.from('.hero-top .label', { y: 12, autoAlpha: 0, duration: 0.4 })
    .from(word.chars, { yPercent: 105, duration: 0.6, stagger: 0.03 }, 0.05);
  SplitText.create('.hero h1', {
    type: 'lines', mask: 'lines', autoSplit: true,
    onSplit: self => gsap.from(self.lines, { yPercent: 105, duration: 0.6, stagger: 0.08, delay: 0.25, ease: 'power2.out' }),
  });
  tl.from('.hero-side', { y: 20, autoAlpha: 0, duration: 0.5 }, 0.5)
    .from('.hero-foot', { autoAlpha: 0, duration: 0.4 }, 0.7);

  /* ---------- Section headings rise line by line (SplitText, once) ---------- */
  ['.work-head h2', '.calc h2', '.process h2', '.faq h2'].forEach(sel => {
    const el = $(sel); if (!el) return;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: self => gsap.from(self.lines, {
        yPercent: 105, duration: 0.6, stagger: 0.08, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 80%', once: true },
      }),
    });
  });

  /* ---------- Closing "Let's talk.": letters rise in (and later react to the cursor) ---------- */
  let closingChars = [];
  const giant = $('.closing .giant');
  if (giant && giant.firstChild && giant.firstChild.nodeType === 3) {
    const span = document.createElement('span'); span.textContent = giant.firstChild.textContent;
    giant.replaceChild(span, giant.firstChild);
    closingChars = SplitText.create(span, { type: 'chars', mask: 'chars' }).chars;
    gsap.from(closingChars, { yPercent: 105, duration: 0.6, stagger: 0.04, ease: 'power2.out', scrollTrigger: { trigger: giant, start: 'top 80%', once: true } });
    gsap.from($('em', giant), { y: 24, autoAlpha: 0, duration: 0.5, delay: 0.25, ease: 'power2.out', scrollTrigger: { trigger: giant, start: 'top 80%', once: true } });
  }

  /* ---------- ScrollReveal (React Bits): manifesto words light up as you scroll ---------- */
  SplitText.create('.manifesto h2', {
    type: 'words', autoSplit: true,
    onSplit: self => gsap.fromTo(self.words, { opacity: 0.14 }, {
      opacity: 1, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: '.manifesto h2', start: 'top 80%', end: 'bottom 45%', scrub: true },
    }),
  });

  /* ---------- Groups fade up together (stagger, once) ---------- */
  [['.manifesto-cols > div'], ['.rows .row'], ['.stats li'], ['.quotes .quote'], ['.calc .field'], ['.steps li'], ['.faq details'], ['.closing-grid > div']].forEach(([sel]) => {
    const items = $$(sel); if (!items.length) return;
    gsap.from(items, {
      y: 24, autoAlpha: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06,
      scrollTrigger: { trigger: items[0], start: 'top 85%', once: true },
    });
  });

  /* ---------- Service chapters: heading lines and tags rise when a chapter takes over ---------- */
  const chapters = $$('#services .chapter');
  const chapterSplits = chapters.map(c => SplitText.create($('h3', c), { type: 'lines', mask: 'lines', autoSplit: true }));
  function playChapter(i) {
    const c = chapters[i]; if (!c) return;
    gsap.fromTo(chapterSplits[i].lines, { yPercent: 105 }, { yPercent: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out', overwrite: true });
    gsap.fromTo($$('.tags li', c), { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.05, delay: 0.2, ease: 'power2.out', overwrite: true });
  }
  addEventListener('chapter', e => { if (desktop.matches) playChapter(e.detail); });
  if (!desktop.matches) {
    chapters.forEach((c, i) => gsap.from(chapterSplits[i].lines, {
      yPercent: 105, duration: 0.6, stagger: 0.08, ease: 'power2.out',
      scrollTrigger: { trigger: c, start: 'top 70%', once: true },
    }));
  }

  /* ---------- ScrollVelocity (React Bits): the band speeds up and leans with scroll speed ---------- */
  const band = $('.band'), track = $('.band-track');
  if (band && track) {
    let x = 0, dir = 1, skew = 0, half = track.scrollWidth / 2, on = false, hover = false;
    new ResizeObserver(() => { half = track.scrollWidth / 2; }).observe(track);
    band.addEventListener('mouseenter', () => { hover = true; });
    band.addEventListener('mouseleave', () => { hover = false; });
    ScrollTrigger.create({ trigger: band, start: 'top bottom', end: 'bottom top', onToggle: s => { on = s.isActive; } });
    gsap.ticker.add((t, dt) => {
      if (!on) return;
      if (Math.abs(velocity) > 0.5) dir = velocity > 0 ? 1 : -1;
      const speed = hover ? 0 : 70 + Math.min(Math.abs(velocity) * 40, 1400); // px per second
      x -= dir * speed * dt / 1000;
      if (x <= -half) x += half; if (x > 0) x -= half;
      skew += (gsap.utils.clamp(-10, 10, -velocity * 0.6) - skew) * 0.12;
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
    });
  }

  /* ---------- CountUp (React Bits): the savings number counts to its new value ---------- */
  const counts = new WeakMap();
  window.vmCount = (el, value, fmt) => {
    const o = counts.get(el) || { v: parseFloat(el.textContent.replace(/[^\d.]/g, '')) || 0 };
    counts.set(el, o);
    gsap.to(o, { v: value, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => { el.textContent = fmt(Math.round(o.v)); } });
  };
  const money = $('#r-money'), hours = $('#r-hours');
  if (money) ScrollTrigger.create({
    trigger: '.result', start: 'top 85%', once: true,
    onEnter: () => {
      const m = parseInt(money.textContent.replace(/\D/g, ''), 10) || 0, h = parseInt(hours.textContent, 10) || 0;
      money.textContent = '0'; hours.textContent = '0 hours';
      window.vmCount(money, m, v => v.toLocaleString('en'));
      window.vmCount(hours, h, v => v.toLocaleString('en') + ' hours');
    },
  });

  /* client stats count up once when they arrive */
  $$('.js-count').forEach(el => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), o = { v: 0 };
    el.textContent = (0).toFixed(dec);
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 0.8, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toFixed(dec); } }) });
  });

  if (fine) {
    /* ---------- Magnet (React Bits): buttons lean toward the cursor ---------- */
    const pills = $$('.pill').filter(p => !p.closest('.mobile-cta'));
    const magnets = pills.map(p => ({ p, x: gsap.quickTo(p, 'x', { duration: 0.3, ease: 'power2.out' }), y: gsap.quickTo(p, 'y', { duration: 0.3, ease: 'power2.out' }) }));
    addEventListener('pointermove', e => {
      const rects = magnets.map(m => m.p.getBoundingClientRect()); // read everything first, then write
      magnets.forEach((m, i) => {
        const r = rects[i], dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const near = Math.abs(dx) < r.width / 2 + 60 && Math.abs(dy) < r.height / 2 + 60;
        m.x(near ? dx / 4 : 0); m.y(near ? dy / 4 : 0);
      });
    }, { passive: true });

    /* ---------- VariableProximity (React Bits): giant letters thin out near the cursor ---------- */
    const prox = [...word.chars.filter(c => !c.closest('.and')), ...closingChars];
    const level = prox.map(() => 0);
    let px = -9999, py = -9999, running = false;
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!running) { running = true; gsap.ticker.add(tickProx); } }, { passive: true });
    function tickProx() {
      const rects = prox.map(c => c.getBoundingClientRect());
      let moving = false;
      prox.forEach((c, i) => {
        const r = rects[i];
        if (r.bottom < 0 || r.top > innerHeight) { level[i] = 0; return; }
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        const target = d < 220 ? 1 - d / 220 : 0;
        level[i] += (target - level[i]) * 0.2;
        if (Math.abs(target - level[i]) > 0.005) moving = true;
        c.style.fontVariationSettings = `'wght' ${Math.round(900 - level[i] * 500)}`;
      });
      if (!moving) { running = false; gsap.ticker.remove(tickProx); }
    }
  }

  /* ---------- ClickSpark (React Bits): sparks burst where you click ---------- */
  const sc = document.createElement('canvas');
  sc.setAttribute('aria-hidden', 'true');
  sc.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:46';
  document.body.appendChild(sc);
  const sx = sc.getContext('2d');
  let bursts = [], dpr = Math.min(devicePixelRatio || 1, 2);
  const sizeSpark = () => { sc.width = innerWidth * dpr; sc.height = innerHeight * dpr; sx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  sizeSpark(); addEventListener('resize', sizeSpark);
  addEventListener('pointerdown', e => {
    const el = document.elementFromPoint(e.clientX, e.clientY), sec = el && el.closest('[data-ink]');
    bursts.push({ x: e.clientX, y: e.clientY, t: performance.now(), c: sec ? sec.dataset.ink : '#beff3c' });
    if (bursts.length > 12) bursts.shift();
    if (bursts.length === 1) gsap.ticker.add(drawSparks);
  }, { passive: true });
  function drawSparks() {
    const now = performance.now();
    sx.clearRect(0, 0, innerWidth, innerHeight);
    bursts = bursts.filter(b => now - b.t < 450);
    bursts.forEach(b => {
      const p = (now - b.t) / 450, e = 1 - Math.pow(1 - p, 3), dist = e * 34, len = 14 * (1 - e);
      sx.strokeStyle = b.c; sx.lineWidth = 2.5; sx.lineCap = 'round';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        sx.beginPath();
        sx.moveTo(b.x + Math.cos(a) * dist, b.y + Math.sin(a) * dist);
        sx.lineTo(b.x + Math.cos(a) * (dist + len), b.y + Math.sin(a) * (dist + len));
        sx.stroke();
      }
    });
    if (!bursts.length) { sx.clearRect(0, 0, innerWidth, innerHeight); gsap.ticker.remove(drawSparks); }
  }

  // fonts change line breaks: re-measure once they are in
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
}
