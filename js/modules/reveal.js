/* ============================================================
   reveal.js — scroll-reveal, bulletproof (single-observer + forced
   fallbacks so nothing can ever stay hidden).
     [data-reveal-head] → clip-path wipe left→right (headlines)
     [data-reveal]      → opacity + translateY rise (blocks)
   Both get the SAME token .is-revealed; base.css decides the motion.

   Strategy — one reliable IntersectionObserver PLUS three forced
   safety passes, so fast wheel/swipe/programmatic scroll can never
   strand an element at opacity:0:
     1) IntersectionObserver (threshold 0, rootMargin bottom -5%) —
        reveals the moment any pixel crosses in.
     2) Timed fallback ~500ms after DOMContentLoaded: force-reveal
        every element already within 1.5× the viewport height.
     3) On window 'load' and once via requestIdleCallback: force a
        final rect check on whatever remains.
     4) A light rAF-throttled scroll/resize sweep with the SAME
        1.5×vh rule, self-detaching once everything is revealed —
        covers mid-scroll positions the timed passes can't see.

   Respects prefers-reduced-motion: everything shown immediately.
   ============================================================ */

export function initReveal() {
  const items = [...document.querySelectorAll('[data-reveal], [data-reveal-head]')];
  if (!items.length) return;

  const reveal = (el) => el.classList.add('is-revealed');
  const isDone = (el) => el.classList.contains('is-revealed');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(reveal);
    return;
  }

  /* ---- 1) Primary IntersectionObserver ---- */
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { reveal(e.target); obs.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ---- Forced pass: reveal anything within 1.5× viewport height ---- */
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const forcePass = () => {
    let remaining = false;
    for (const el of items) {
      if (isDone(el)) continue;
      const r = el.getBoundingClientRect();
      /* Reveal anything at or above 1.5× the viewport height. No lower
         bound: an element scrolled ABOVE the viewport (top very negative)
         has already been passed and MUST be shown — excluding it was what
         stranded elements at opacity:0 during fast/stepped scrolling. */
      if (r.top < vh() * 1.5) {
        reveal(el);
        if (io) io.unobserve(el);
      } else {
        remaining = true;
      }
    }
    return remaining;
  };

  /* ---- 4) Light scroll/resize sweep — self-detaches when done ----
     Two-stage: a rAF pass while scrolling (catches most), plus a
     debounced trailing pass ~120ms after motion stops (catches
     anything whose settled rect the mid-scroll pass measured a frame
     too early — e.g. a single hard jump to the page bottom). */
  let ticking = false;
  let settleTimer = 0;
  const detachIfDone = () => {
    if (!forcePass()) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      clearTimeout(settleTimer);
    }
  };
  const onScroll = () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(detachIfDone, 120);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; detachIfDone(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* Run once now (catches above-the-fold on load). */
  forcePass();

  /* ---- 2) Timed fallback ~500ms after DOMContentLoaded ---- */
  setTimeout(forcePass, 500);

  /* ---- 3) On full load + one idle tick, final rect checks ---- */
  window.addEventListener('load', forcePass, { once: true });
  if ('requestIdleCallback' in window) {
    requestIdleCallback(forcePass, { timeout: 1200 });
  } else {
    setTimeout(forcePass, 1200);
  }
}
