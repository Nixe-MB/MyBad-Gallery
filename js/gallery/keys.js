/* ============================================================================
   gallery/keys.js  -  the gallery page's own buttons, shortcuts and wording
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, T = MB.text, L = MB.text.labels, S = MB.state, root = document.documentElement;

  function hint() { var e = $('.hint'); if (e) e.textContent = MB.pick(T.hints); }
  function keys(e) {
    if (MB.ui.panelOpen() || MB.lightbox.isOpen() || document.querySelector('.view:not([hidden])') || e.ctrlKey || e.metaKey || e.altKey) return;
    var el = e.target; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) { if (e.key === 'Escape') el.blur(); return; }
    var k = e.key.toLowerCase();
    if (k === 's') MB.gallery.shuffle();
    else if (k === 'r') MB.gallery.reroll();
    else if (k === 'c') MB.gallery.rainbow();
    else if (k === 'm') MB.settings.toggleSound();
    else if (k === 't') MB.theme.toggle();
    else if (k === 'f') { S.filter = S.filter === 'fav' ? 'all' : 'fav'; MB.gallery.apply(); MB.sfx('tick'); }
    else if (k === '/') { e.preventDefault(); $('#q').focus(); }
    else if (k === '?') MB.ui.openPanel('help');
  }
  function init() {
    $('#helpBtn').onclick = function () { MB.ui.openPanel('help'); };
    $('#topBtn').onclick = function () { MB.sfx('tick'); scrollTo({ top: 0, behavior: S.calm ? 'auto' : 'smooth' }); };
    $('#footText').textContent = T.footer; $('#topBtn').textContent = L.top;
    $('#shufBtn').textContent = L.shuffle; $('#rollBtn').textContent = L.reroll; $('#surBtn').textContent = L.surprise; $('#helpBtn').textContent = L.help;
    document.addEventListener('keydown', keys);
    document.addEventListener('visibilitychange', function () { root.classList.toggle('paused', document.hidden); });   /* pause animations in background tabs */
  }
  MB.galleryUI = { init: init, hint: hint };
})();
