/* Esther Jael Sau — site behaviour. No framework, no tracking. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;

  document.addEventListener('DOMContentLoaded', function () {
    var y = document.querySelector('[data-year]');
    if (y) y.textContent = new Date().getFullYear();

    /* header border once scrolled */
    var top = document.querySelector('.top');
    var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* mobile menu */
    var menu = document.querySelector('.menu'), nav = document.getElementById('nav');
    menu.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? 'Close' : 'Menu';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.classList.contains('open')) menu.click();
    });

    /* gentle reveal */
    var rev = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      rev.forEach(function (el) { io.observe(el); });
    } else { rev.forEach(function (el) { el.classList.add('in'); }); }

    /* hero film: the right cut for the screen shape, only while visible */
    var hv = document.querySelector('[data-hero]');
    if (hv && !reduce && !saveData && 'IntersectionObserver' in window) {
      var tall = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
      hv.src = tall ? hv.dataset.tall : hv.dataset.wide;
      hv.addEventListener('playing', function () { hv.classList.add('on'); });
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) hv.play().catch(function () {}); else hv.pause(); });
      }, { threshold: 0.1 }).observe(hv);
    }

    /* work filter */
    var work = document.querySelector('[data-gallery]');
    document.querySelectorAll('[data-filter]').forEach(function (btn, _, all) {
      btn.addEventListener('click', function () {
        var f = btn.dataset.filter;
        all.forEach(function (o) { o.setAttribute('aria-pressed', String(o === btn)); });
        work.classList.toggle('filtered', f !== 'all');
        work.querySelectorAll('.piece').forEach(function (p) {
          p.hidden = f !== 'all' && p.dataset.cat !== f;
          p.classList.add('in');
        });
      });
    });

    /* mobile quick-contact dock: after the hero, hidden over the form */
    var dock = document.querySelector('.dock'), hero = document.querySelector('.hero'), enq = document.getElementById('enquire');
    if (dock && 'IntersectionObserver' in window) {
      var pastHero = false, atForm = false;
      var upd = function () { dock.classList.toggle('show', pastHero && !atForm); };
      new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting; upd(); }).observe(hero);
      new IntersectionObserver(function (e) { atForm = e[0].isIntersecting; upd(); }, { rootMargin: '0px 0px -30% 0px' }).observe(enq);
    }

    viewer();
    enquiry();
  });

  /* ---------- viewer for photos and films ---------- */
  function viewer() {
    var dlg = document.querySelector('dialog.viewer');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var stage = dlg.querySelector('.stage'), cap = dlg.querySelector('.cap');
    var prev = dlg.querySelector('.prev'), next = dlg.querySelector('.next');
    var items = [], i = 0, opener = null;

    function show() {
      var it = items[i];
      stage.innerHTML = '';
      if (it.type === 'img') {
        var im = document.createElement('img');
        im.src = it.src; im.alt = it.alt;
        stage.appendChild(im);
      } else {
        var v = document.createElement('video');
        v.src = it.src; v.controls = true; v.playsInline = true; v.autoplay = true;
        stage.appendChild(v);
      }
      cap.innerHTML = '<b></b> <span></span>';
      cap.firstChild.textContent = it.title;
      cap.lastChild.textContent = items.length > 1 ? '  ' + (i + 1) + ' / ' + items.length : '';
      prev.hidden = next.hidden = items.length < 2;
    }
    function open(list, at, from) { items = list; i = at; opener = from; show(); dlg.showModal(); }
    function close() { stage.innerHTML = ''; dlg.close(); }
    function go(d) { i = (i + d + items.length) % items.length; show(); }

    dlg.querySelector('.x').addEventListener('click', close);
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    dlg.addEventListener('close', function () { stage.innerHTML = ''; if (opener) opener.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === stage) close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });
    var tx = null;
    dlg.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50 && items.length > 1) go(dx < 0 ? 1 : -1);
    });

    /* photos */
    var pieces = Array.prototype.slice.call(document.querySelectorAll('[data-gallery] .piece'));
    function photo(p) {
      var im = p.querySelector('img');
      var big = (im.getAttribute('srcset') || '').split(',').map(function (s) { return s.trim().split(' ')[0]; }).pop() || im.src;
      return { type: 'img', src: big, alt: im.alt, title: p.querySelector('figcaption span').textContent };
    }
    pieces.forEach(function (p) {
      p.querySelector('button').addEventListener('click', function () {
        var shown = pieces.filter(function (q) { return !q.hidden; });
        open(shown.map(photo), shown.indexOf(p), this);
      });
    });

    /* films: preview on hover, full film with sound on click */
    var clips = Array.prototype.slice.call(document.querySelectorAll('[data-reel] .clip'));
    var films = clips.map(function (c) {
      var b = c.querySelector('button');
      return { type: 'video', src: b.dataset.src, title: b.dataset.title };
    });
    clips.forEach(function (c, k) {
      var b = c.querySelector('button');
      b.addEventListener('click', function () { open(films, k, b); });
      if (reduce || saveData || !window.matchMedia('(hover: hover)').matches) return;
      var pv = null;
      b.addEventListener('mouseenter', function () {
        if (!pv) {
          pv = document.createElement('video');
          pv.muted = true; pv.loop = true; pv.playsInline = true; pv.preload = 'auto'; pv.src = b.dataset.src;
          pv.setAttribute('aria-hidden', 'true');
          b.insertBefore(pv, b.querySelector('.play'));
        }
        pv.play().then(function () { c.classList.add('on'); }).catch(function () {});
      });
      b.addEventListener('mouseleave', function () { if (pv) { pv.pause(); c.classList.remove('on'); } });
    });
  }

  /* ---------- enquiry form (EmailJS, same templates as before) ---------- */
  var EMAILJS = { key: 'ZwI-3-r8MnNYNiq4T', service: 'service_b1wompt', toEsther: 'template_z7xgjzp', toClient: 'template_zbc7wbi' };

  function priority(type) {
    if (type === 'Wedding') return { text: 'HIGH PRIORITY - Wedding', cls: 'urgent' };
    if (type === 'Corporate Event') return { text: 'BUSINESS - Corporate', cls: 'business' };
    if (['Birthday', 'Anniversary', 'Graduation', 'Baby Shower'].indexOf(type) > -1) return { text: 'Standard Priority', cls: 'standard' };
    return { text: 'Standard', cls: 'standard' };
  }

  function send(template, params) {
    return fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: EMAILJS.service, template_id: template, user_id: EMAILJS.key, template_params: params })
    }).then(function (r) { if (!r.ok) throw new Error('EmailJS ' + r.status); return r; });
  }

  function enquiry() {
    var form = document.getElementById('enquiry');
    if (!form) return;
    var status = form.querySelector('.status'), btn = form.querySelector('button[type=submit]');

    function setErr(el, msg) {
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      var e = el.parentNode.querySelector('.err'); if (e) e.textContent = msg || '';
    }
    function check() {
      var ok = true, first = null;
      [['f-name', 'Please add your name.'], ['f-email', 'Please add an email address I can reply to.'], ['f-type', 'Please choose the type of event.'], ['f-msg', 'A line or two about the event, please.']].forEach(function (p) {
        var el = document.getElementById(p[0]), v = el.value.trim(), msg = '';
        if (!v) msg = p[1];
        else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'That email address does not look right.';
        setErr(el, msg); if (msg) { ok = false; first = first || el; }
      });
      if (first) first.focus();
      return ok;
    }
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, ''); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'status';
      if (form.company.value) return; /* bots fill the hidden field */
      if (!check()) return;
      var d = new FormData(form), get = function (k) { return String(d.get(k) || '').trim(); };
      var pr = priority(get('eventType'));
      var params = {
        from_name: get('name'), from_email: get('email'), client_email: get('email'), phone: get('phone') || 'Not given',
        event_date: get('eventDate') || 'Not set', event_type: get('eventType'), guests: get('guests') || 'Not sure yet',
        budget: get('budget') || 'Prefer to discuss', venue: get('venue') || 'Not decided', source: get('source') || 'Not given',
        message: get('message') + '\n\nVenue or area: ' + (get('venue') || 'Not decided') + '\nFound Esther through: ' + (get('source') || 'Not given'), website: location.href,
        timestamp: new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' }), priority: pr.text, priority_class: pr.cls
      };
      btn.disabled = true; btn.firstChild.textContent = 'Sending… ';
      send(EMAILJS.toEsther, params)
        .then(function () {
          send(EMAILJS.toClient, Object.assign({}, params, { to_email: params.from_email, recipient_email: params.from_email })).catch(function () {});
          form.reset();
          status.textContent = 'Thank you, ' + params.from_name.split(' ')[0] + '. Your enquiry has reached me, and a copy is on its way to your inbox. I’ll reply within a day.';
          status.className = 'status show';
        })
        .catch(function () {
          status.innerHTML = 'Sorry, that did not send. Please WhatsApp me on <a href="https://wa.me/254722740513">+254 722 740 513</a> or email <a href="mailto:esthersau57@gmail.com">esthersau57@gmail.com</a>.';
          status.className = 'status show bad';
        })
        .then(function () { btn.disabled = false; btn.firstChild.textContent = 'Send enquiry '; });
    });
  }
})();
