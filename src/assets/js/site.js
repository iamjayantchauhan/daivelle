/* DAIVELLE — progressive enhancement. All content is pre-rendered; this only adds interaction. */
(function () {
  'use strict';
  var d = document, w = window;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = d.documentElement.getAttribute('data-wa');

  /* ---------- Mobile menu ---------- */
  var menu = $('.mobile-menu'), overlay = $('.drawer-overlay'), lastFocus;
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open); overlay.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if ('inert' in menu) menu.inert = !open;
    d.body.classList.toggle('is-locked', open);
    $$('[data-open-menu]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
    if (open) { lastFocus = d.activeElement; setTimeout(function () { var f = $('button, a', menu); f && f.focus(); }, 50); }
    else if (lastFocus) lastFocus.focus();
  }
  function setFilters(open) {
    var f = $('.filters'); if (!f) return;
    f.classList.toggle('is-open', open); overlay.classList.toggle('is-open', open); d.body.classList.toggle('is-locked', open);
  }
  if (menu && 'inert' in menu) menu.inert = true;
  d.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-menu],[data-close-drawers],[data-sub-toggle],[data-open-filters]');
    if (!t) return;
    if (t.hasAttribute('data-open-menu')) setMenu(true);
    else if (t.hasAttribute('data-open-filters')) setFilters(true);
    else if (t.hasAttribute('data-close-drawers')) { setMenu(false); setFilters(false); }
    else if (t.hasAttribute('data-sub-toggle')) {
      var open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open)); t.nextElementSibling.classList.toggle('is-open', open);
    }
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); setFilters(false); } });

  /* ---------- Sticky header ---------- */
  var header = $('.header'), ticking = false;
  function onScroll() { header && header.classList.toggle('is-scrolled', w.scrollY > 40); ticking = false; }
  w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Image loading state ---------- */
  function hydrate(root) {
    $$('.card__media', root).forEach(function (m) {
      var img = $('.card__img--main', m); if (!img) return;
      var done = function () { m.classList.add('is-loaded'); };
      if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
    });
  }
  hydrate();

  /* ---------- Scroll reveal ---------- */
  var els = $$('.reveal, .reveal-img');
  if (reduce || !('IntersectionObserver' in w)) els.forEach(function (el) { el.classList.add('is-visible'); });
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Tabs (home) ---------- */
  $$('[role="tablist"][data-tabs]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        var panel = d.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) $$('.reveal', panel).forEach(function (el) { el.classList.add('is-visible'); });
      });
    }
    list.addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) select(t); });
    list.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(d.activeElement); if (i < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; n.focus(); select(n); }
    });
  });

  /* ---------- Editorial parallax ---------- */
  var par = $$('[data-parallax]');
  if (par.length && !reduce) {
    var pt = false;
    var tick = function () {
      var vh = w.innerHeight;
      par.forEach(function (img) {
        var r = img.closest('.editorial__panel').getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        img.style.transform = 'translate3d(0,' + (((r.top + r.height / 2 - vh / 2) / vh) * -6).toFixed(2) + '%,0)';
      });
      pt = false;
    };
    w.addEventListener('scroll', function () { if (!pt) { pt = true; requestAnimationFrame(tick); } }, { passive: true });
  }

  /* ---------- Shop filtering (pre-rendered cards) ---------- */
  var grid = $('[data-shop-grid]'), form = $('#filters-form');
  if (grid && form) {
    var cards = $$('.card', grid);
    var params = new URLSearchParams(location.search);
    var q = $('#shop-q'), sort = $('#sort'), empty = $('[data-empty]');
    ['category', 'collection', 'size'].forEach(function (n) {
      params.getAll(n).forEach(function (v) { var el = form.querySelector('[name="' + n + '"][value="' + v.replace(/"/g, '') + '"]'); if (el) el.checked = true; });
    });
    if (params.get('instock') && form.instock) form.instock.checked = true;
    if (params.get('q')) q.value = params.get('q');
    if (params.get('sort')) sort.value = params.get('sort');

    var apply = function () {
      var fd = new FormData(form);
      var cat = fd.getAll('category'), col = fd.getAll('collection'), size = fd.getAll('size'), instock = !!fd.get('instock');
      var terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      cards.forEach(function (c) {
        var ds = c.dataset, ok = true;
        if (cat.length && cat.indexOf(ds.category) < 0) ok = false;
        if (ok && col.length && !col.some(function (x) { return ds.collections.split(' ').indexOf(x) >= 0; })) ok = false;
        if (ok && size.length && !size.some(function (x) { return ds.sizes.split('|').indexOf(x) >= 0; })) ok = false;
        if (ok && instock && ds.stock === 'out') ok = false;
        if (ok && terms.length) ok = terms.every(function (t) { return ds.search.indexOf(t.replace(/s$/, '')) >= 0; });
        c.hidden = !ok; if (ok) shown++;
      });
      var key = sort.value;
      var sorted = cards.slice().sort(function (a, b) {
        if (key === 'popular') return b.dataset.pop - a.dataset.pop;
        if (key === 'name') return a.dataset.name.localeCompare(b.dataset.name);
        return b.dataset.added.localeCompare(a.dataset.added);
      });
      var current = $$('.card', grid);
      // Only touch the DOM when the order really changes (avoids repaint / late LCP on load)
      if (sorted.some(function (c, i) { return c !== current[i]; })) sorted.forEach(function (c) { grid.appendChild(c); });
      empty.hidden = shown > 0;
      $$('[data-result-count]').forEach(function (el) { el.textContent = shown + (shown === 1 ? ' piece' : ' pieces'); });
      var active = cat.length + col.length + size.length + (instock ? 1 : 0);
      var badge = $('[data-filter-badge]'); if (badge) { badge.textContent = active; badge.hidden = !active; }
      var sp = new URLSearchParams();
      cat.forEach(function (v) { sp.append('category', v); }); col.forEach(function (v) { sp.append('collection', v); });
      size.forEach(function (v) { sp.append('size', v); }); if (instock) sp.set('instock', '1');
      if (q.value.trim()) sp.set('q', q.value.trim()); if (key !== 'latest') sp.set('sort', key);
      history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : ''));
    };
    form.addEventListener('change', apply);
    form.addEventListener('submit', function (e) { e.preventDefault(); apply(); setFilters(false); });
    sort.addEventListener('change', apply);
    var qt; q.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(apply, 200); });
    $$('[data-clear-all]').forEach(function (b) { b.addEventListener('click', function () { form.reset(); q.value = ''; apply(); }); });
    if (location.hash === '#search') q.focus();
    apply();
  }

  /* ---------- Product page: gallery + enquiry builder ---------- */
  var pdp = $('[data-pdp]');
  if (pdp) {
    var main = $('[data-main-img]', pdp), zoom = $('[data-zoom]', pdp), thumbs = $$('[data-thumb]', pdp), idx = 0;
    var go = function (i) {
      if (!thumbs.length) return;
      idx = (i + thumbs.length) % thumbs.length;
      var t = thumbs[idx], pic = main.parentElement;
      $('source', pic).srcset = t.dataset.avif; main.srcset = t.dataset.webp; main.src = t.dataset.src; main.alt = t.dataset.alt;
      thumbs.forEach(function (x, j) { x.setAttribute('aria-current', String(j === idx)); });
    };
    pdp.addEventListener('click', function (e) {
      var t = e.target.closest('[data-thumb]'); if (t) go(thumbs.indexOf(t));
      var s = e.target.closest('[data-gal-step]'); if (s) go(idx + Number(s.dataset.galStep));
    });
    if (zoom && w.matchMedia('(hover: hover)').matches) {
      zoom.addEventListener('mousemove', function (e) {
        var r = zoom.getBoundingClientRect();
        zoom.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%');
        zoom.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%');
      });
      zoom.addEventListener('click', function (e) { if (!e.target.closest('button')) zoom.classList.toggle('is-zoom'); });
      zoom.addEventListener('mouseleave', function () { zoom.classList.remove('is-zoom'); });
    }
    var sx = null;
    zoom && zoom.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    zoom && zoom.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); sx = null; });

    var state = { color: pdp.dataset.color || '', size: pdp.dataset.size || '' };
    var link = $('[data-enquire]', pdp);
    var update = function () {
      var msg = 'Hello Daivelle! I’m interested in the ' + pdp.dataset.name +
        (state.color ? ' in ' + state.color : '') + (state.size ? ', size ' + state.size : '') +
        '. Is it available?\n' + location.origin + location.pathname;
      link.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    };
    pdp.addEventListener('click', function (e) {
      var c = e.target.closest('[data-color]'), s = e.target.closest('[data-size]');
      if (c) { state.color = c.dataset.color; $$('[data-color]', pdp).forEach(function (b) { b.setAttribute('aria-checked', String(b === c)); }); $('[data-color-name]', pdp).textContent = state.color; update(); }
      if (s && !s.disabled) { state.size = s.dataset.size; $$('[data-size]', pdp).forEach(function (b) { b.setAttribute('aria-checked', String(b === s)); }); update(); }
    });
    if (link) update();
  }

  /* ---------- Contact form → email / WhatsApp ---------- */
  var cf = $('#contact-form');
  if (cf) {
    var rules = {
      name: function (v) { return v.trim().length >= 2 || 'Please enter your name.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Please enter a valid email address.'; },
      phone: function (v) { return !v.trim() || /^[+\d][\d\s-]{7,15}$/.test(v.trim()) || 'Please enter a valid phone number.'; },
      message: function (v) { return v.trim().length >= 10 || 'Please write a short message (10+ characters).'; }
    };
    var validate = function () {
      var ok = true;
      Object.keys(rules).forEach(function (n) {
        var el = cf.elements[n], r = rules[n](el.value), f = el.closest('.field');
        f.classList.toggle('has-error', r !== true); $('.error', f).textContent = r === true ? '' : r;
        el.setAttribute('aria-invalid', String(r !== true));
        if (r !== true && ok) { el.focus(); ok = false; }
      });
      return ok;
    };
    var body = function () { var f = cf.elements; return 'Name: ' + f.name.value.trim() + '\nEmail: ' + f.email.value.trim() + '\nPhone: ' + (f.phone.value.trim() || '—') + '\n\n' + f.message.value.trim(); };
    var status = $('.form__status');
    cf.addEventListener('submit', function (e) {
      e.preventDefault(); if (!validate()) return;
      status.textContent = 'Opening your email app with your message ready to send…';
      location.href = 'mailto:' + cf.dataset.email + '?subject=' + encodeURIComponent('Website enquiry from ' + cf.elements.name.value.trim()) + '&body=' + encodeURIComponent(body());
    });
    $('[data-wa-send]').addEventListener('click', function () {
      if (!validate()) return;
      w.open('https://wa.me/' + WA + '?text=' + encodeURIComponent('Hello Daivelle!\n\n' + body()), '_blank', 'noopener');
      status.textContent = 'Opening WhatsApp with your message ready to send…';
    });
  }
})();
