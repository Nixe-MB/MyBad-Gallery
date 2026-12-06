/* ============================================================================
   boot.js  -  starts every page except the gallery: settings, tabs, then the page itself.
   A page registers itself as MB.pages.<name> = { mount(root), unmount() } and <body data-page="name"> picks it.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, name = document.body.dataset.page;
  MB.protect.guard();
  MB.settings.init();
  MB.nav.build();
  MB.effects.drift(); MB.effects.rail();
  MB.ui.wire(document);
  var root = document.getElementById('page');
  if (root && MB.pages[name]) MB.pages[name].mount(root);
  MB.protect.unlock();
})();
