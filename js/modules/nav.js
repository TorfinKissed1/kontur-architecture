/* ============================================================
   nav.js — masthead behaviour for «КОНТУР».

   1. Hairline-on-scroll → toggles .is-scrolled on [data-header]
      (transparent over the hero → 1px hairline + concrete paper).
   2. Accessible mobile burger → [data-burger] drives [data-nav-panel].

   The open state is ALWAYS read from aria-expanded on the burger —
   never from a module-level boolean — so the button, panel and
   .is-active caret can never desync.

   Accessibility:
   - aria-expanded / aria-label kept in sync on the burger
   - focus moves into the panel on open, returns to the burger on close
   - Tab is trapped inside the open panel; Escape closes it
   - background scroll locked via body.nav-locked
   - honours prefers-reduced-motion (instant hide, no transitionend wait)
   - resize back to desktop closes the panel cleanly

   No-op when its markup is absent (safe to import unconditionally).
   ============================================================ */

export function initNav() {
  const header = document.querySelector('[data-header]');
  const burger = document.querySelector('[data-burger]');
  const panel  = document.querySelector('[data-nav-panel]');

  /* ── 1. Hairline header on scroll ─────────────────────────── */
  if (header) {
    let ticking = false;

    const syncScrolled = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(syncScrolled);
    };

    syncScrolled(); // run once — page may restore mid-scroll
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── 2. Mobile burger menu ────────────────────────────────── */
  if (!burger || !panel) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const getFocusable = () =>
    Array.from(panel.querySelectorAll('a[href], button:not([disabled])'));

  /* SINGLE source of truth — the aria-expanded attribute. */
  const isOpen = () => burger.getAttribute('aria-expanded') === 'true';

  const open = () => {
    panel.hidden = false;
    // next frame so the transition runs from the hidden state
    requestAnimationFrame(() => panel.classList.add('is-open'));

    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    burger.classList.add('is-active');
    document.body.classList.add('nav-locked');

    const [first] = getFocusable();
    if (first) first.focus();

    document.addEventListener('keydown', onKeydown);
  };

  const close = ({ returnFocus = true, instant = false } = {}) => {
    panel.classList.remove('is-open');

    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    burger.classList.remove('is-active');
    document.body.classList.remove('nav-locked');

    document.removeEventListener('keydown', onKeydown);

    if (returnFocus) burger.focus();

    const hide = () => {
      panel.hidden = true;
      panel.removeEventListener('transitionend', hide);
    };

    if (instant || reduceMotion.matches ||
        getComputedStyle(panel).transitionDuration === '0s') {
      hide();
    } else {
      panel.addEventListener('transitionend', hide, { once: true });
    }
  };

  const toggle = () => { isOpen() ? close() : open(); };

  function onKeydown(event) {
    if (event.key === 'Escape') { close(); return; }
    if (event.key !== 'Tab') return;

    const items = getFocusable();
    if (!items.length) return;

    const first  = items[0];
    const last   = items[items.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  burger.addEventListener('click', toggle);

  /* tapping any panel link navigates + closes (no focus bounce) */
  panel.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) close({ returnFocus: false });
  });

  /* resize to desktop (burger hidden) → close cleanly, no animation */
  window.addEventListener('resize', () => {
    if (isOpen() && getComputedStyle(burger).display === 'none') {
      close({ returnFocus: false, instant: true });
    }
  }, { passive: true });
}
