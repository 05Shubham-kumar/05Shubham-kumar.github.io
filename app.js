'use strict';
(() => {
  const CONFIG = Object.freeze({
    api: 'https://interview-assistant.shubham0singh05.workers.dev',
    mode: 'live',
    amount: 100000,
    currency: 'INR',
    productName: 'AI Interview Assistant',
    installerName: 'AIInterviewAssistant-Setup.exe',
    storageKey: 'iaa.order.v2',
    unpaidTtlMs: 7 * 24 * 3600 * 1000,
    contactUser: 'shubham0singh05',
    contactHost: 'gmail.com'
  });

  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const safe = fn => {
    try { fn(); } catch (e) { console.warn(e); }
  };

  class ApiError extends Error {
    constructor(message, status = 0) {
      super(message);
      this.status = status;
    }
  }

  function initCursor() {
    const cursor = $('cursor');
    if (!cursor) return;

    if (!matchMedia('(pointer: fine)').matches) {
      cursor.hidden = true;
      return;
    }

    let x = 0, y = 0, raf = 0;

    document.addEventListener('mousemove', e => {
      x = e.clientX;
      y = e.clientY;

      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          cursor.style.left = x + 'px';
          cursor.style.top = y + 'px';
        });
      }
    }, { passive: true });

    const sel = 'a, button, .feature-card';

    document.addEventListener('mouseover', e => {
      if (e.target.closest(sel)) {
        cursor.classList.add('is-hover');
      }
    }, { passive: true });

    document.addEventListener('mouseout', e => {
      const from = e.target.closest(sel);
      const to = e.relatedTarget &&
        e.relatedTarget.closest
        ? e.relatedTarget.closest(sel)
        : null;

      if (from && from !== to) {
        cursor.classList.remove('is-hover');
      }
    }, { passive: true });
  }

  function initReveals() {
    const els = [...document.querySelectorAll('.reveal')];

    if (!els.length) return;

    if (
      !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      els.forEach(el => el.classList.add('visible'));
      return;
    }

    document.documentElement.classList.add('js-reveal');

    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          obs.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });

    els.forEach(el => io.observe(el));
  }

  function initMisc() {
    const y = $('year');
    if (y) y.textContent = new Date().getFullYear();

    const m = $('emailLink');

    if (m) {
      m.href = 'mailto:' +
        CONFIG.contactUser + '@' + CONFIG.contactHost;
    }
  }

  async function updateDownloadCount() {
    const row = $('downloadCount');
    const value = $('downloadCountValue');
    const baseline = $('downloadCountBaseline');
    if (!row || !value || !baseline || CONFIG.mode !== 'live') return;

    try {
      const response = await fetch(CONFIG.api + '/download-count', {
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) return;
      const { count, starting_count } = await response.json();
      if (!Number.isSafeInteger(count) || !Number.isSafeInteger(starting_count) ||
          starting_count < 0 || count < starting_count) return;

      const format = new Intl.NumberFormat('en-IN');
      value.textContent = format.format(count);
      baseline.textContent = starting_count > 0
        ? '(includes a starting count of ' + format.format(starting_count) + ')'
        : '';
      row.hidden = false;
    } catch {
      // The counter is optional and independent of checkout.
    }
  }

  function initPayments() {
    const buy = $('purchase');
    const buyLabel = $('purchaseLabel');
    const download = $('installer');
    const statusEl = $('paymentStatus');

    if (!buy || !buyLabel || !download || !statusEl) return;

    const symbol = CONFIG.currency === 'INR'
      ? '₹'
      : CONFIG.currency + ' ';

    const priceText = new Intl.NumberFormat('en-IN')
      .format(CONFIG.amount / 100);

    const defaultLabel = `BUY NOW — ${symbol}${priceText}`;

    const priceEl = $('productPrice');
    const curEl = $('priceCurrency');

    if (priceEl) priceEl.textContent = priceText;
    if (curEl) curEl.textContent = symbol.trim();

    buyLabel.textContent = defaultLabel;

    const modeBanner = $('modeBanner');
    if (modeBanner) {
      modeBanner.textContent = CONFIG.mode === 'test'
        ? 'Test checkout · No real charges'
        : 'Razorpay live checkout · Real payment when completed';
      modeBanner.hidden = false;
    }

    const say = (text, kind = '') => {
      statusEl.textContent = text;
      statusEl.dataset.kind = kind;
    };

    const label = t => {
      buyLabel.textContent = t;
    };

    const store = {
      load() {
        try {
          const s = JSON.parse(
            sessionStorage.getItem(CONFIG.storageKey) || 'null'
          );

          if (
            !s ||
            typeof s.order_id !== 'string' ||
            typeof s.session_token !== 'string'
          ) return null;

          if (
            !s.paid &&
            Date.now() - (s.created_at || 0) > CONFIG.unpaidTtlMs
          ) {
            this.clear();
            return null;
          }

          return s;
        } catch {
          return null;
        }
      },

      save(s) {
        try {
          sessionStorage.setItem(
            CONFIG.storageKey,
            JSON.stringify(s)
          );
        } catch {}
      },

      clear() {
        try {
          sessionStorage.removeItem(CONFIG.storageKey);
        } catch {}
      }
    };

    // Migrate older payment sessions.
    try {
      const old = localStorage.getItem(CONFIG.storageKey);

      if (
        old &&
        !sessionStorage.getItem(CONFIG.storageKey)
      ) {
        sessionStorage.setItem(CONFIG.storageKey, old);
      }

      localStorage.removeItem(CONFIG.storageKey);
    } catch {}

    let session = store.load();
    let busy = false;
    let verifying = false;
    let downloading = false;

    const creds = () => ({
      order_id: session.order_id,
      session_token: session.session_token
    });

    async function post(path, data = {}) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);

      try {
        const res = await fetch(CONFIG.api + path, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data),
          cache: 'no-store',
          credentials: 'omit',
          signal: ctrl.signal
        });

        let json = null;

        try {
          json = await res.json();
        } catch {}

        if (!res.ok) {
          throw new ApiError(
            (json && (json.error || json.message)) ||
            `Request failed (${res.status})`,
            res.status
          );
        }

        if (json === null) {
          throw new ApiError(
            'Unexpected server response.',
            res.status
          );
        }

        return json;

      } catch (e) {
        if (e instanceof ApiError) throw e;

        if (e.name === 'AbortError') {
          throw new ApiError(
            'The server took too long to respond. Please try again.'
          );
        }

        throw new ApiError(
          'Network error. Check your connection and try again.'
        );

      } finally {
        clearTimeout(timer);
      }
    }

    function unlock() {
      if (session) {
        session.paid = true;
        store.save(session);
      }

      download.hidden = false;
      buy.disabled = true;

      label('PURCHASED ✓');

      say(
        'Payment verified. Your installer is ready to download.',
        'ok'
      );
    }

    async function check() {
      if (!session) return false;

      const r = await post('/payment-status', creds());

      if (r.paid === true) {
        unlock();
        return true;
      }

      return false;
    }

    async function poll() {
      say('Confirming your payment…');

      for (let i = 0; i < 12; i++) {
        try {
          if (await check()) return true;
        } catch {}

        await sleep(2500);
      }

      say(
        'Payment not confirmed yet. Click “Check payment”.',
        'warn'
      );

      label('CHECK PAYMENT');
      buy.disabled = false;

      return false;
    }

    async function createOrder() {
      say('Creating your order…');

      const o = await post('/create-order');

      const prefix = CONFIG.mode === 'live'
        ? 'rzp_live_'
        : 'rzp_test_';

      if (
        typeof o.key_id !== 'string' ||
        !o.key_id.startsWith(prefix)
      ) {
        throw new Error(
          CONFIG.mode === 'live'
            ? 'Payments are temporarily unavailable.'
            : 'Test mode: the server is not using Razorpay test keys.'
        );
      }

      if (
        o.amount !== CONFIG.amount ||
        o.currency !== CONFIG.currency
      ) {
        throw new Error(
          'The order total does not match the listed price.'
        );
      }

      if (!o.order_id || !o.session_token) {
        throw new Error('Unexpected server response.');
      }

      session = {
        order_id: o.order_id,
        session_token: o.session_token,
        key_id: o.key_id,
        amount: o.amount,
        currency: o.currency,
        created_at: Date.now(),
        paid: false
      };

      store.save(session);
    }

    async function onDismiss() {
      if (verifying || (session && session.paid)) return;

      label('RESUME PAYMENT');
      buy.disabled = false;

      say(
        'Checkout closed. Your order is saved. Click “Resume payment” to continue.'
      );

      try {
        await check();
      } catch {}
    }

    function openCheckout() {
      const rzp = new window.Razorpay({
        key: session.key_id,
        amount: session.amount,
        currency: session.currency,
        order_id: session.order_id,
        name: CONFIG.productName,
        description: 'Windows desktop application (lifetime license)',

        theme: {
          color: '#f5a623'
        },

        handler: async result => {
          verifying = true;
          say('Verifying payment…');

          try {
            const v = await post('/verify-payment', {
              ...result,
              session_token: session.session_token
            });

            if (v.verified === true) {
              unlock();
              return;
            }

          } catch {
            // Fall back to payment status polling.
          } finally {
            verifying = false;
          }

          await poll();
        },

        modal: {
          confirm_close: true,
          ondismiss: onDismiss
        }
      });

      rzp.on('payment.failed', r => {
        const d = r && r.error && r.error.description;

        say(
          'Payment failed' +
          (d ? ': ' + d : '') +
          '. You can retry in the checkout window.',
          'error'
        );
      });

      rzp.open();
    }

    buy.addEventListener('click', async () => {
      if (busy) return;

      busy = true;
      buy.disabled = true;
      buy.setAttribute('aria-busy', 'true');

      try {
        if (!window.Razorpay) {
          throw new Error(
            'The payment window could not load. Please refresh.'
          );
        }

        if (!session) {
          await createOrder();
        } else {
          say('Checking payment status…');

          if (await check()) return;
        }

        const prefix = CONFIG.mode === 'live'
          ? 'rzp_live_'
          : 'rzp_test_';

        if (
          typeof session.key_id !== 'string' ||
          !session.key_id.startsWith(prefix)
        ) {
          throw new Error(
            'Saved order belongs to a different payment mode.'
          );
        }

        openCheckout();

      } catch (e) {
        say(e.message, 'error');
        buy.disabled = false;

      } finally {
        busy = false;
        buy.removeAttribute('aria-busy');
      }
    });

    function saveBlobLink(href, name) {
      const a = document.createElement('a');

      a.href = href;
      if (name) a.download = name;

      a.rel = 'noopener';

      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    download.addEventListener('click', async () => {
      if (!session || downloading) return;

      downloading = true;
      download.disabled = true;

      try {
        say('Preparing secure download…');

        const tok = await post('/download-token', creds());

        if (!tok.download_token) {
          throw new Error('Unexpected server response.');
        }

        const res = await fetch(CONFIG.api + '/download', {
          headers: {
            Authorization: 'Bearer ' + tok.download_token
          },
          cache: 'no-store',
          credentials: 'omit'
        });

        if (!res.ok) {
          throw new Error(
            res.status === 403 || res.status === 429
              ? 'Download limit reached or authorization expired.'
              : 'Download failed. Please try again.'
          );
        }

        const total = Number(
          res.headers.get('Content-Length')
        ) || 0;

        let blob;

        if (res.body && total) {
          const reader = res.body.getReader();
          const chunks = [];
          let got = 0;

          for (;;) {
            const { done, value } = await reader.read();

            if (done) break;

            chunks.push(value);
            got += value.length;

            say(
              `Receiving installer… ${
                Math.min(100, Math.round(got / total * 100))
              }%`
            );
          }

          blob = new Blob(chunks, {
            type: 'application/octet-stream'
          });

        } else {
          say('Receiving installer…');
          blob = await res.blob();
        }

        const url = URL.createObjectURL(blob);

        saveBlobLink(url, CONFIG.installerName);

        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60000);

        say('Installer download started.', 'ok');
        void updateDownloadCount();

      } catch (e) {
        say(e.message || 'Download failed.', 'error');

      } finally {
        downloading = false;
        download.disabled = false;
      }
    });

    // Initial payment state.
    buy.disabled = Boolean(session);

    if (session) {
      label('CHECK PAYMENT');

      check().then(paid => {
        if (!paid) {
          buy.disabled = false;
          label('RESUME PAYMENT');

          say(
            'You have an unfinished order. Click “Resume payment” to continue.'
          );
        }
      }).catch(() => {
        buy.disabled = false;

        say(
          'Could not check payment status. Please retry.',
          'warn'
        );
      });

    } else if (CONFIG.mode === 'test') {
      say('Test checkout only — no live payments.');
    }
  }

  safe(initCursor);
  safe(initReveals);
  safe(initMisc);
  safe(initPayments);
  void updateDownloadCount();
})();
