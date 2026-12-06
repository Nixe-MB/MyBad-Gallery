/* ============================================================================
   core/perf.js  -  keeps the site smooth. "Auto" watches the frame rate for a moment
   and switches to lite mode (fewer effects) on slow devices. Visitors can force High or Lite in Settings.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, root = document.documentElement, measuring = false;
  function lite(on, why) {
    var was = MB.state.lite; MB.state.lite = on; root.classList.toggle('lite', on);
    if (on && !was && why && MB.ui) MB.ui.toast(MB.text.perfLite);
    MB.bus.emit('perf', on);
  }
  function detect() {
    if (measuring) return;
    var weak = (navigator.hardwareConcurrency || 8) <= 3 || (navigator.deviceMemory || 8) <= 2;
    if (weak) { lite(true, true); return; }
    if (!window.requestAnimationFrame) return;
    measuring = true;
    setTimeout(function () {                   /* wait for the intro animation, then watch ~1.5 s of frames */
      var n = 0, slow = 0, t0 = performance.now(), last = t0;
      function f(t) {
        n++; if (t - last > 42) slow++; last = t;
        if (t - t0 < 1500 && !document.hidden) requestAnimationFrame(f);
        else { measuring = false; var fps = n / ((t - t0) / 1000); if (document.hidden) return; if (fps < 38 || slow > n * .3) lite(true, true); }
      }
      requestAnimationFrame(f);
    }, 1600);
  }
  function apply() {
    var m = MB.settings.get('perf');
    if (m === 'lite') lite(true, false);
    else if (m === 'high') lite(false, false);
    else detect();
  }
  MB.perf = { apply: apply, isLite: function () { return MB.state.lite; } };
})();
