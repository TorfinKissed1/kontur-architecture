/* ============================================================
   bento.js — «КОНТУР» · subtle scroll-scale on project images.

   Each [data-scale] img gets a tiny scale tied to its position in
   the viewport, giving the editorial broken grid a gentle
   parallax-on-scroll feel without breaking layout.

   - Pure transform (no layout thrash); rAF-throttled.
   - Only updates images currently in view; skips off-screen ones.
   - Accessible: purely decorative, never gates content visibility,
     never touches focus order or hit targets.
   - Disabled entirely under prefers-reduced-motion (and re-checks
     the media query live, so toggling the OS setting takes effect).
   - No-op when no [data-scale] elements are present.
   ============================================================ */

export function initBento() {
  const items = [...document.querySelectorAll('[data-scale] img')];
  if (!items.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const vh = () => window.innerHeight || document.documentElement.clientHeight;

  let ticking = false;
  let bound = false;

  const clearAll = () => { for (const img of items) img.style.transform = ''; };

  const update = () => {
    ticking = false;
    const h = vh();
    for (const img of items) {
      const r = img.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) continue;        // off-screen → skip
      /* progress 0 (entering bottom) → 1 (leaving top) */
      const p = 1 - (r.top + r.height / 2) / (h + r.height);
      const clamped = p < 0 ? 0 : p > 1 ? 1 : p;
      const scale = 1.02 + clamped * 0.04;             // 1.02 → 1.06
      img.style.transform = `scale(${scale.toFixed(4)})`;
    }
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  const bind = () => {
    if (bound) return;
    bound = true;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  };

  const unbind = () => {
    if (!bound) return;
    bound = false;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    clearAll();
  };

  const apply = () => { reduce.matches ? unbind() : bind(); };

  /* react live to OS reduced-motion changes (addEventListener with
     legacy addListener fallback for older Safari) */
  if (typeof reduce.addEventListener === 'function') {
    reduce.addEventListener('change', apply);
  } else if (typeof reduce.addListener === 'function') {
    reduce.addListener(apply);
  }

  apply();
}
