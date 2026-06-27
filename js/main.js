/* ============================================================
   main.js — entry point. Imports every behaviour module.
   Each module self-initialises on import and is a no-op if its
   target markup is absent, so order is not load-bearing.
   ============================================================ */

import { initNav } from './modules/nav.js';
import { initReveal } from './modules/reveal.js';
import { initBento } from './modules/bento.js';
import { initForm } from './modules/form.js';

const boot = () => {
  initNav();
  initReveal();
  initBento();
  initForm();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
