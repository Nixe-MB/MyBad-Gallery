/* ============================================================================
   core/ui.js  -  toast, vibration, pop-up panels (open / close / Escape / Tab trap)
   Panels are any element with class "panel" and the attribute data-closable.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, root = document.documentElement, toastTimer, lastFocus = null;

  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 18); } catch (e) {} }
  function openEl() { return $$('.panel[data-closable]').filter(function (p) { return !p.hidden; })[0]; }
  function openPanel(id) {
    var p = typeof id === 'string' ? document.getElementById(id) : id; if (!p) return;
    lastFocus = document.activeElement; p.hidden = false; root.style.overflow = 'hidden';
    var b = $('button', p); if (b) b.focus(); MB.sfx('paper');
  }
  function closePanels() {
    var any = false;
    $$('.panel[data-closable]').forEach(function (p) { if (!p.hidden) { p.hidden = true; any = true; } });
    if (any) { root.style.overflow = ((MB.lightbox && MB.lightbox.isOpen()) || document.querySelector('.view:not([hidden])')) ? 'hidden' : ''; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
    return any;
  }
  function wire(scope) {                       /* makes [data-close] buttons and backdrop clicks close panels */
    $$('.panel[data-closable]', scope).forEach(function (p) {
      if (p._wired) return; p._wired = true;
      p.addEventListener('click', function (e) { if (e.target === p) closePanels(); });
      $$('[data-close]', p).forEach(function (b) { b.onclick = closePanels; });
    });
  }
  document.addEventListener('keydown', function (e) {
    var p = openEl(); if (!p) return;
    if (e.key === 'Escape') { e.preventDefault(); closePanels(); } else if (e.key === 'Tab') MB.trap(e, p);
  });
  MB.ui = { toast: toast, buzz: buzz, openPanel: openPanel, closePanels: closePanels, wire: wire, panelOpen: function () { return !!openEl(); } };
})();
