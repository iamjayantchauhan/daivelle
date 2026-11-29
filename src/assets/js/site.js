/* DAIVELLE: progressive enhancement. All content is pre-rendered; this only adds interaction. */
(function () {
  'use strict';
  var d = document, w = window;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  if (menu && 'inert' in menu) menu.inert = true;
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-menu]')) setMenu(true);
    else if (e.target.closest('[data-close-drawers]')) setMenu(false);
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Sticky header ---------- */
  var header = $('.header'), ticking = false;
  function onScroll() { header && header.classList.toggle('is-scrolled', w.scrollY > 40); ticking = false; }
  w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Image loading state (removes shimmer) ---------- */
  $$('.card__media').forEach(function (m) {
    var img = $('.card__img--main', m); if (!img) return;
    var done = function () { m.classList.add('is-loaded'); };
    if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
  });

  /* ---------- Scroll reveal ---------- */
  var els = $$('.reveal, .reveal-img');
  if (reduce || !('IntersectionObserver' in w)) els.forEach(function (el) { el.classList.add('is-visible'); });
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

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

  /* ---------- Product gallery ---------- */
  var pdp = $('[data-pdp]');
  if (pdp) {
    var main = $('[data-main-img]', pdp), zoom = $('[data-zoom]', pdp), thumbs = $$('[data-thumb]', pdp), idx = 0;
    var go = function (i) {
      if (!thumbs.length) return;
      idx = (i + thumbs.length) % thumbs.length;
      var t = thumbs[idx];
      $('source', main.parentElement).srcset = t.dataset.avif; main.srcset = t.dataset.webp; main.src = t.dataset.src; main.alt = t.dataset.alt;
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
    var body = function () { var f = cf.elements; return 'Name: ' + f.name.value.trim() + '\nEmail: ' + f.email.value.trim() + '\nPhone: ' + (f.phone.value.trim() || 'Not provided') + '\n\n' + f.message.value.trim(); };
    var status = $('.form__status');
    cf.addEventListener('submit', function (e) {
      e.preventDefault(); if (!validate()) return;
      status.textContent = 'Opening your email app with your message ready to send…';
      location.href = 'mailto:' + cf.dataset.email + '?subject=' + encodeURIComponent('Website enquiry from ' + cf.elements.name.value.trim()) + '&body=' + encodeURIComponent(body());
    });
    $('[data-wa-send]').addEventListener('click', function () {
      if (!validate()) return;
      w.open('https://wa.me/917874464819?text=' + encodeURIComponent('Hello Daivelle!\n\n' + body()), '_blank', 'noopener');
      status.textContent = 'Opening WhatsApp with your message ready to send…';
    });
  }
})();
