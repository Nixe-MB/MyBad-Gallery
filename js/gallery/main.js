/* ============================================================================
   gallery/main.js  -  starts the gallery page, in order
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB;
  MB.protect.guard();
  MB.settings.init();            /* the visitor's saved choices first (colour, seed, performance...) */
  MB.nav.build();
  MB.skins.orderSections();      /* new section order for this visit */
  MB.skins.restyle();            /* new tint, paper, layout and stickers */
  MB.galleryUI.hint();
  MB.effects.title(); MB.effects.drift(); MB.effects.rail();
  MB.gallery.init();
  MB.lightbox.init();
  MB.galleryUI.init();
  MB.ui.wire(document);
  MB.extras.init();              /* greeting, today's pick, weather, tags, play cards, offline support */
  MB.effects.planes();
  MB.lightbox.fromHash();
  MB.protect.unlock();           /* asks for the password right away if the site is password-protected */
})();
