/* ============================================================
   form.js — project-brief form · «КОНТУР»

   Features:
   - Validates on submit AND on blur; re-validates on input if
     the field is already marked invalid (live correction).
   - Accepts e-mail OR Russian/international phone in the
     "email" field (named for autocomplete, accepts both).
   - aria-invalid + per-field .field__err text for AT.
   - role=status status line with data-state ("ok" | "err").
   - Submit button disabled during the simulated request to
     prevent double-sends.
   - Reduced-motion aware: skips the artificial 700ms delay
     and resolves immediately so users aren't penalised.
   - No network call — simulates submission, then resets.
   - No-op if [data-form] is absent in the DOM.
   ============================================================ */

export function initForm() {
  const form = document.querySelector('[data-form]');
  if (!form) return;

  const statusEl = form.querySelector('[data-form-status]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Helpers ---- */

  const setStatus = (msg, state) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    if (state) {
      statusEl.setAttribute('data-state', state);
    } else {
      statusEl.removeAttribute('data-state');
    }
  };

  /**
   * Set or clear the accessible error for one input.
   * @param {HTMLElement} input
   * @param {string} msg  — empty string clears the error
   */
  const setFieldError = (input, msg) => {
    const wrap = input.closest('.field');
    const errEl = wrap && wrap.querySelector('.field__err');
    if (errEl) {
      errEl.textContent = msg || '';
    }
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', errEl ? errEl.id || _ensureId(errEl, input) : '');
    } else {
      input.setAttribute('aria-invalid', 'false');
      input.removeAttribute('aria-describedby');
    }
  };

  /** Give the error span a stable id if it lacks one, for aria-describedby. */
  const _ensureId = (errEl, input) => {
    if (!errEl.id) errEl.id = (input.id || input.name) + '-err';
    return errEl.id;
  };

  /* ---- Validators ---- */

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // Accepts 7+ digit strings with optional +, spaces, dashes, parens — covers RU/intl phones.
  const PHONE_RE = /^[+\d][\d\s\-().]{6,}$/;

  /**
   * Validate a single field.
   * @returns {string} Error message, or '' if valid.
   */
  const validate = (input) => {
    const v = input.value.trim();

    // Required check first
    if (input.required && !v) return 'Заполните поле';

    // Optional fields with no value are fine
    if (!v) return '';

    switch (input.name) {
      case 'email': {
        // Contact field: accepts e-mail OR phone
        const ok = EMAIL_RE.test(v) || PHONE_RE.test(v.replace(/\s/g, ''));
        if (!ok) return 'Укажите e-mail или номер телефона';
        break;
      }
      case 'name': {
        if (v.length < 2) return 'Слишком коротко';
        break;
      }
      case 'message': {
        if (v.length < 10) return 'Опишите задачу подробнее';
        break;
      }
      default:
        break;
    }

    return '';
  };

  /* ---- Wire up fields ---- */

  const fields = [...form.querySelectorAll('input, textarea, select')].filter(
    (el) => el.type !== 'submit' && el.name
  );

  // Give each error span a stable id on init
  fields.forEach((input) => {
    const wrap = input.closest('.field');
    const errEl = wrap && wrap.querySelector('.field__err');
    if (errEl && !errEl.id) _ensureId(errEl, input);
  });

  fields.forEach((input) => {
    // Validate on blur
    input.addEventListener('blur', () => {
      setFieldError(input, validate(input));
    });

    // Re-validate on input only if already flagged invalid (live correction)
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') {
        setFieldError(input, validate(input));
      }
    });
  });

  /* ---- Submit handler ---- */

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Validate all fields, collect first error
    let firstInvalid = null;
    for (const input of fields) {
      const msg = validate(input);
      setFieldError(input, msg);
      if (msg && !firstInvalid) firstInvalid = input;
    }

    if (firstInvalid) {
      setStatus('Проверьте выделенные поля', 'err');
      firstInvalid.focus();
      return;
    }

    // Optimistic send
    const btn = form.querySelector('[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
    }
    setStatus('Отправляем…', null);

    // Simulate async request; skip artificial delay for reduced-motion users.
    const delay = reducedMotion ? 0 : 700;

    window.setTimeout(() => {
      setStatus('Заявка отправлена. Свяжемся в течение рабочего дня.', 'ok');

      form.reset();

      // Clear all error states after reset
      fields.forEach((input) => {
        input.setAttribute('aria-invalid', 'false');
        input.removeAttribute('aria-describedby');
        const wrap = input.closest('.field');
        const errEl = wrap && wrap.querySelector('.field__err');
        if (errEl) errEl.textContent = '';
      });

      if (btn) {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
      }
    }, delay);
  });
}
