/* ============================================================================
   config.js  -  the settings you are most likely to change as the site owner
   (Visitors have their own switches in the Settings panel, the gear in the top bar.)
   ============================================================================ */
window.MB = window.MB || {};
MB.config = {
  siteName: 'MyBad_🍀 Gallery',
  motion: 'full',        // starting motion for new visitors: 'full' or 'calm'
  sound: true,           // starting sound on/off
  stripSize: 24,         // how many photos ride along the film strip
  slideshowMs: 3600,     // time per photo in the slideshow
  images: 'files',       // 'files' (normal) or 'inline' (the one-file preview)
  protect: { enabled: false },   // the protected build switches this on (see README)
  place: { city: 'Manila', lat: 14.5995, lon: 120.9842 },   // the weather line uses this place (Open-Meteo: free, no key)
  weather: true,         // show "Right now in Manila..." (set false to hide)
  todaysPick: true,      // a daily featured photo
  pwa: true,             // offline support + "install as an app" (works once the site is hosted)
  analytics: { goatcounter: '' },   // optional: your GoatCounter code, e.g. 'mybad' (free, no cookies)
  contact: { endpoint: '' },        // optional: a Formspree link; shows a "say hello" form on the About page
  /* The tabs at the top of every page. Add a page here and it gets a tab. */
  pages: [
    { id: 'gallery', title: 'Gallery', icon: '🖼️', href: 'index.html', blurb: '' },
    { id: 'match',   title: 'Match',   icon: '🃏', href: 'match.html',  blurb: 'Flip the cards and find the pairs. Every round deals different photos.' },
    { id: 'puzzle',  title: 'Puzzle',  icon: '🧩', href: 'puzzle.html', blurb: 'Slide the pieces back into place and watch the photo come together.' },
    { id: 'walk',    title: 'Walk',    icon: '🚪', href: 'walk.html',   blurb: 'Stroll down a little 3D hall of frames and collect the hidden clovers.' },
    { id: 'desk',    title: 'Desk',    icon: '📌', href: 'desk.html',   blurb: 'Pin photos to a desk, add stickers and notes, and make a scrapbook.' },
    { id: 'about',   title: 'About',   icon: '✎',  href: 'about.html',  blurb: '' }
  ]
};
