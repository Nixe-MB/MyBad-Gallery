/* ============================================================================
   router.js  -  ONLY used by the one-file preview, where there are no separate page files.
   It opens each page as a full-screen view on top of the gallery. (On a real site, tabs are normal links.)
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, cur = 'gallery', root = document.documentElement;
  function view(id) { return document.getElementById('view-' + id); }
  function openView(id) {
    var v = view(id); if (!v) return;
    v.hidden = false; root.style.overflow = 'hidden'; v.scrollTop = 0;
    MB.nav.build($('.topnav', v), id);
    if (MB.pages[id]) MB.pages[id].mount($('.vmain', v));
    cur = id; MB.sfx('paper');
  }
  function closeView(id) {
    var v = view(id); if (!v) return;
    if (MB.pages[id] && MB.pages[id].unmount) MB.pages[id].unmount();
    v.hidden = true;
  }
  MB.router = {
    go: function (id) {
      if (id === cur) return;
      if (cur !== 'gallery') closeView(cur);
      if (id === 'gallery') { cur = 'gallery'; root.style.overflow = ''; scrollTo(0, 0); return; }
      openView(id);
    },
    current: function () { return cur; }
  };
  document.addEventListener('click', function (e) {          /* cards and links outside the tab bar */
    var a = e.target.closest && e.target.closest('[data-page]');
    if (!a || a.closest('.topnav') || (!view(a.dataset.page) && a.dataset.page !== 'gallery')) return;
    e.preventDefault(); MB.router.go(a.dataset.page);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur !== 'gallery' && !MB.ui.panelOpen()) MB.router.go('gallery'); });
})();
