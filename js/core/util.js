/* ============================================================================
   core/util.js  -  small helpers, shared state, a seedable random generator, a tiny event bus
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB;
  MB.$ = function (s, r) { return (r || document).querySelector(s); };
  MB.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  MB.h = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  MB.plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };

  /* randomness: normally truly random; with "same look every visit" it is seeded, so the page repeats itself */
  var rng = Math.random;
  MB.rand = function () { return rng(); };
  MB.seed = function (s) {
    if (s == null) { rng = Math.random; return; }
    var a = s >>> 0;
    rng = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  };
  MB.rnd = function (a, b) { return a + MB.rand() * (b - a); };
  MB.pick = function (a) { return a[Math.floor(MB.rand() * a.length)]; };
  MB.shuffleArray = function (a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(MB.rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };

  MB.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  /* a tiny event bus: MB.bus.on('setting', fn) / MB.bus.emit('setting', key, value) */
  var handlers = {};
  MB.bus = {
    on: function (n, f) { (handlers[n] = handlers[n] || []).push(f); },
    emit: function (n) { var a = Array.prototype.slice.call(arguments, 1); (handlers[n] || []).forEach(function (f) { try { f.apply(null, a); } catch (e) {} }); }
  };
  /* keeps Tab inside an open pop-up */
  MB.trap = function (e, root) {
    var f = MB.$$('button,input,select,a[href]', root).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  };
  MB.state = {
    calm: MB.store.get('pg-motion', MB.config.motion) === 'calm',
    sound: MB.store.get('pg-snd', MB.config.sound ? 'on' : 'off') !== 'off',
    lite: false, gesture: false, filter: 'all', q: ''
  };
  MB.pages = MB.pages || {};   /* every page registers itself here: MB.pages.match = { mount, unmount } */
})();
