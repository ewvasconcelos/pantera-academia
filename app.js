/* Pantera Academia — progressive enhancement, no framework required. */
(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, String(value)); } catch { /* Preferences are optional. */ } }
  };

  /* Only the official domain sends measurements to the accounts in the supplied site. */
  const analytics = {
    measurementId: 'G-63T7RPGY0E',
    adsId: 'AW-18235208738',
    officialHosts: ['www.panteraacademia.com.br', 'panteraacademia.com.br'],
    // Optional: paste the real Google Ads conversion label for WhatsApp clicks.
    // Leave empty when importing click_whatsapp from GA4, to avoid double counting.
    whatsappConversionLabel: ''
  };
  const isProduction = analytics.officialHosts.includes(window.location.hostname);
  window.dataLayer = window.dataLayer || [];
  if (isProduction) {
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', analytics.measurementId);
    window.gtag('config', analytics.adsId);
    const loadAnalytics = () => {
      if (document.querySelector('script[data-pantera-analytics]')) return;
      const script = document.createElement('script');
      script.async = true;
      script.dataset.panteraAnalytics = 'true';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(analytics.measurementId);
      document.head.append(script);
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(loadAnalytics, { timeout: 2200 });
    else window.setTimeout(loadAnalytics, 1200);
  } else {
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
  }

  function track(name, params) {
    if (isProduction && typeof window.gtag === 'function') {
      window.gtag('event', name, params);
    } else {
      // Useful for local validation. Never sent to the production accounts.
      window.dataLayer.push({ event: name, ...params, debug_mode: true });
    }
  }

  /* Menu retains normal anchor navigation and never intercepts external links. */
  const menu = document.querySelector('#menu');
  const menuButton = document.querySelector('.menu-button');
  const mobileQuery = window.matchMedia('(max-width: 720px)');
  function setMenu(open, restoreFocus = false) {
    menu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (restoreFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
  });
  mobileQuery.addEventListener('change', () => setMenu(false));

  /* Themes and text enlargement are local preferences, also available on mobile. */
  function setTheme(theme, persist = true) {
    root.dataset.theme = theme;
    document.querySelectorAll('[data-theme-set]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.themeSet === theme));
    });
    if (persist) storage.set('pantera-theme', theme);
  }
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);
  document.querySelectorAll('[data-theme-set]').forEach((button) => {
    button.addEventListener('click', () => setTheme(button.dataset.themeSet));
  });
  const textSizes = [100, 112, 125, 150];
  let textIndex = Math.max(0, textSizes.indexOf(Number(storage.get('pantera-font-size'))));
  function setTextSize(persist = true) {
    root.style.fontSize = textSizes[textIndex] + '%';
    root.classList.toggle('text-enlarged', textIndex > 1);
    document.querySelector('[data-font="down"]').disabled = textIndex === 0;
    document.querySelector('[data-font="up"]').disabled = textIndex === textSizes.length - 1;
    document.querySelector('[data-font="reset"]').textContent = textSizes[textIndex] + '%';
    if (persist) storage.set('pantera-font-size', textSizes[textIndex]);
  }
  setTextSize(false);
  document.querySelectorAll('[data-font]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.font === 'reset') textIndex = 0;
      else textIndex = Math.max(0, Math.min(textSizes.length - 1, textIndex + (button.dataset.font === 'up' ? 1 : -1)));
      setTextSize();
    });
  });

  /* Manual galleries support buttons, swipe, trackpad and arrow keys. No autoplay. */
  document.querySelectorAll('[data-gallery]').forEach((gallery) => {
    const trackElement = gallery.querySelector('.gallery-track');
    const items = Array.from(trackElement.querySelectorAll('figure'));
    const previous = gallery.querySelector('[data-prev]');
    const next = gallery.querySelector('[data-next]');
    const counter = gallery.querySelector('[data-count]');
    let pending = false;
    function syncGallery() {
      pending = false;
      if (!trackElement.clientWidth) return;
      const boundary = trackElement.getBoundingClientRect();
      const visible = items.map((item, index) => ({ index, rect: item.getBoundingClientRect() }))
        .filter(({ rect }) => rect.left < boundary.right - 24 && rect.right > boundary.left + 24);
      if (visible.length) {
        const first = String(visible[0].index + 1).padStart(2, '0');
        const last = String(visible[visible.length - 1].index + 1).padStart(2, '0');
        counter.textContent = (first === last ? first : first + '–' + last) + ' / ' + String(items.length).padStart(2, '0');
      }
      const end = trackElement.scrollWidth - trackElement.clientWidth;
      previous.disabled = trackElement.scrollLeft <= 2;
      next.disabled = trackElement.scrollLeft >= end - 2;
    }
    function queueSync() {
      if (!pending) { pending = true; window.requestAnimationFrame(syncGallery); }
    }
    function move(direction) {
      const step = items[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(trackElement).columnGap) || 0);
      const target = Math.max(0, Math.min(trackElement.scrollWidth - trackElement.clientWidth, trackElement.scrollLeft + direction * step));
      trackElement.scrollTo({ left: target, behavior: prefersReducedMotion.matches ? 'instant' : 'smooth' });
    }
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    trackElement.addEventListener('scroll', queueSync, { passive: true });
    trackElement.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    if ('ResizeObserver' in window) new ResizeObserver(queueSync).observe(trackElement);
    else window.addEventListener('resize', queueSync, { passive: true });
    if (gallery.tagName === 'DETAILS') gallery.addEventListener('toggle', queueSync);
    syncGallery();
  });

  /* Keep anchored sections clear of the header when text is enlarged. */
  if ('ResizeObserver' in window) {
    new ResizeObserver(([entry]) => {
      root.style.scrollPaddingTop = Math.ceil(entry.target.getBoundingClientRect().height + 20) + 'px';
    }).observe(document.querySelector('.site-header'));
  }

  document.querySelectorAll('[data-year]').forEach((element) => { element.textContent = String(new Date().getFullYear()); });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.dataset.contact === 'whatsapp') {
      // A click signals intent to contact; it is not proof of a sent message or enrollment.
      track('click_whatsapp', {
        link_location: link.dataset.location || 'site',
        plan_name: link.dataset.plan || 'nao_selecionado',
        contact_method: 'whatsapp'
      });
      if (isProduction && analytics.whatsappConversionLabel) {
        window.gtag('event', 'conversion', { send_to: analytics.adsId + '/' + analytics.whatsappConversionLabel });
      }
    } else if (link.dataset.track) {
      track(link.dataset.track, { link_location: link.dataset.location || 'site' });
    }
  });
})();
