/* ============================================================================
   extras.js  -  the "nice to have" layer. Everything here is optional and fails quietly:
   greeting, today's pick, weather chip (Open-Meteo, free, no key), quick-search tags,
   install-as-app button, offline support, privacy-friendly analytics.
   Switch things on or off in config.js.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, h = MB.h, T = MB.text, C = MB.config, S = MB.state;

  function greeting() { var el = $('#greet'); if (el) el.textContent = T.greet(new Date().getHours()); }

  function todaysPick() {                      /* the same photo for everyone on the same day */
    var b = $('#pickBtn'); if (!b || !C.todaysPick) return;
    var list = MB.gallery.prints().slice().sort(function (a, c) { return a.dataset.id < c.dataset.id ? -1 : 1; }); if (!list.length) return;
    var d = new Date(), f = list[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % list.length];
    b.textContent = T.labels.pick(f.dataset.cap); b.hidden = false;
    b.onclick = function () { if (f.hidden || f.closest('.sheet').hidden) MB.gallery.reset(); MB.lightbox.open(f); };
  }

  function weather() {                         /* api.open-meteo.com: free, no account, no key */
    var el = $('#wx'); if (!el || !C.weather || typeof fetch !== 'function') return;
    function show(d) { var w = T.weatherWord(d.c); el.textContent = w.icon(d.day) + ' ' + T.weather(C.place.city, d.t, w.word); el.hidden = false; }
    var cached = null; try { cached = JSON.parse(sessionStorage.getItem('mb-wx') || 'null'); } catch (e) {}
    if (cached && Date.now() - cached.t < 18e5) return show(cached.d);
    var ctl = 'AbortController' in window ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + C.place.lat + '&longitude=' + C.place.lon + '&current=temperature_2m,weather_code,is_day&timezone=auto', { signal: ctl && ctl.signal })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) {
        clearTimeout(timer); var c = j && j.current; if (!c) return;
        var d = { t: Math.round(c.temperature_2m), c: c.weather_code, day: c.is_day };
        try { sessionStorage.setItem('mb-wx', JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
        show(d);
      }).catch(function () {});
  }

  function tags() {                            /* one-tap searches built from your captions and alt text */
    var box = $('#tags'); if (!box) return;
    var prints = MB.gallery.prints(), words = ['cat', 'flower', 'sky', 'night', 'tower', 'light', 'green', 'dog', 'rain', 'tree'];
    var found = words.filter(function (w) { return prints.filter(function (f) { return (f.dataset.cap + ' ' + $('img', f).alt).toLowerCase().indexOf(w) > -1; }).length >= 2; });
    if (!found.length) return;
    box.appendChild(h('span', 'tagl', T.tagsLabel));
    function sync() { $$('.tag', box).forEach(function (b) { b.setAttribute('aria-pressed', String(S.q === b.textContent)); }); }
    found.forEach(function (w) {
      var b = h('button', 'tag', w); b.type = 'button';
      b.onclick = function () { MB.gallery.setQuery(S.q === w ? '' : w); MB.sfx('tick'); sync(); }; box.appendChild(b);
    });
    $('#q').addEventListener('input', sync);
  }

  function install() {
    var b = $('#installBtn'), ev = null; if (!b) return;
    addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; b.hidden = false; });
    b.onclick = function () { if (ev) { ev.prompt(); ev.userChoice.then(function () { ev = null; b.hidden = true; }); } };
    addEventListener('appinstalled', function () { b.hidden = true; });
  }
  function offline() {                         /* works only when the site is online (http/https), never from a local folder */
    if (C.pwa && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  function analytics() {                       /* GoatCounter: free, cookie-free. Put your code in config.js */
    var code = C.analytics && C.analytics.goatcounter; if (!code) return;
    var s = document.createElement('script'); s.async = true; s.src = '//gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', 'https://' + code + '.goatcounter.com/count'); document.head.appendChild(s);
  }
  function playCards() {                       /* little taped cards that link to the other pages */
    var box = $('#cards'); if (!box || !MB.photos) return;
    var pool = MB.shuffleArray(MB.photos);
    C.pages.filter(function (p) { return p.blurb; }).forEach(function (g, i) {
      var a = h('a', 'card'), img = new Image(), p = pool[i % pool.length];
      a.href = g.href; a.dataset.page = g.id; a.style.setProperty('--r', MB.rnd(-2.2, 2.2).toFixed(2) + 'deg'); a.style.setProperty('--tr', MB.rnd(-8, 8).toFixed(1) + 'deg');
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
      MB.images.thumbOf(p).then(function (u) { img.src = u; }).catch(function () {});
      a.appendChild(img); a.appendChild(h('b', null, g.icon + ' ' + g.title)); a.appendChild(h('span', null, g.blurb)); box.appendChild(a);
    });
  }
  function init() { greeting(); todaysPick(); weather(); tags(); playCards(); install(); offline(); analytics(); }
  MB.extras = { init: init };
})();
