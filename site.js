(function () {
  var d = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // intro veil on the first visit, plain brand cover on repeat visits
  // the veil hides the page, so Chrome would not ask for the fonts until it lifts: load them now
  var fontsIn = document.fonts ? Promise.all(['16px Montserrat', '600 16px Montserrat', '16px "DM Serif Display"', '40px "Pinyon Script"', '40px "Sips Amp"']
    .map(function (f) { return document.fonts.load(f, 'Sips &'); })).catch(function () {}) : Promise.resolve();
  var veil = document.getElementById('veil');
  var first = d.classList.contains('veil'), hold = d.classList.contains('hold');
  if (veil && (first || hold)) {
    if (hold) veil.classList.add('is-hold');
    var min = first ? 1200 : 0, cap = first ? 2500 : 3000, lifted = false;
    var line = veil.querySelector('.veil-line i');
    var imgs = [].filter.call(document.querySelectorAll('img[data-first]'), function (i) { return i.getClientRects().length > 0; });
    var total = imgs.length + 1, done = 0;
    var step = function () { done++; if (line) line.style.transform = 'scaleX(' + (done / total) + ')'; };
    var ready = function (i) {
      return (i.complete ? Promise.resolve() : new Promise(function (r) { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))
        .then(function () { return i.decode ? i.decode().catch(function () {}) : 0; }).then(step);
    };
    var lift = function () {
      if (lifted) return; lifted = true;
      try { localStorage.setItem('sipsSeen', '1'); } catch (e) {}
      if (reduce) { d.classList.remove('veil', 'hold'); veil.remove(); return; }
      veil.classList.add('out'); d.classList.remove('veil', 'hold');
      setTimeout(function () { veil.remove(); }, 900);
    };
    Promise.all(imgs.map(ready).concat([fontsIn.then(step)])).then(function () {
      setTimeout(lift, Math.max(0, min - performance.now()) + (first ? 150 : 0));
    });
    setTimeout(lift, Math.max(0, cap - performance.now()));
  }

  // warm every lazy image about a second after load
  addEventListener('load', function () {
    setTimeout(function () { [].forEach.call(document.querySelectorAll('img[loading="lazy"]'), function (i) { i.loading = 'eager'; }); }, 1000);
  });

  // open status, computed in Cairo time
  try {
    var h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
    var txt = (h >= 18 || h < 2) ? 'Open till 2 AM tonight' : (h < 7 ? 'Opens at 7 AM' : 'Open daily till 2 AM');
    [].forEach.call(document.querySelectorAll('[data-status]'), function (s) { s.textContent = txt; });
  } catch (e) {}

  // the one language control
  var note = document.getElementById('ar-note');
  [].forEach.call(document.querySelectorAll('[data-ar]'), function (b) {
    b.addEventListener('click', function () { if (note && note.showModal) note.showModal(); });
  });
  if (note) {
    note.addEventListener('click', function (e) { if (e.target === note) note.close(); });
  }

  // phone bar: hides on scroll down and over the footer, returns on scroll up
  var bar = document.querySelector('.bar'), foot = document.querySelector('.foot');
  if (bar) {
    var lastY = scrollY, overFoot = false, ticking = false;
    var upd = function () {
      ticking = false;
      var y = scrollY, down = y > lastY + 6, up = y < lastY - 6;
      if (overFoot) bar.classList.add('away');
      else if (down && y > 160) bar.classList.add('away');
      else if (up || y < 160) bar.classList.remove('away');
      if (down || up) lastY = y;
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    if (foot && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { overFoot = es[0].isIntersecting; upd(); }, { rootMargin: '0px 0px -40px 0px' }).observe(foot);
    }
  }

  // the sticky order button shows once the intro's own button has scrolled away
  var chipsBar = document.getElementById('chips'), intro = document.querySelector('.m-intro');
  if (chipsBar && intro && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { chipsBar.classList.toggle('stuck', !es[0].isIntersecting); }).observe(intro);
  }

  // menu chips follow the section in view
  var chips = [].slice.call(document.querySelectorAll('.chip'));
  if (chips.length && 'IntersectionObserver' in window) {
    var row = document.querySelector('.chips-in');
    var mark = function (id) {
      chips.forEach(function (c) {
        var on = c.getAttribute('href') === '#' + id;
        c.classList.toggle('on', on);
        if (on) { c.setAttribute('aria-current', 'true'); if (row) row.scrollTo({ left: c.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' }); }
        else c.removeAttribute('aria-current');
      });
    };
    var pages = chips.map(function (c) { return document.getElementById(c.getAttribute('href').slice(1)); }).filter(Boolean);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); }); }, { rootMargin: '-30% 0px -60% 0px' });
    pages.forEach(function (p) { io.observe(p); });
  }
})();
