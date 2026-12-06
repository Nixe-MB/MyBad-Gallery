/* ============================================================================
   text.js  -  every sentence the site says, in one place. Edit freely.
   (Section notes and photo captions live in index.html.)
   ============================================================================ */
MB.text = {
  labels: {
    shuffle: 'Mix them up', reroll: 'Fresh paper', surprise: 'Surprise me',
    soundOn: 'Sound: on', soundOff: 'Sound: off', motionOn: 'Motion: lively', motionOff: 'Motion: calm',
    themeDark: 'Dark paper', themeLight: 'Light paper', layouts: ['Cozy', 'Roomy', 'Compact'], layout: 'Layout: ',
    help: 'Shortcuts', top: 'Back to the top ↑', colour: 'Colour order', install: 'Install as an app',
    pick: function (c) { return 'Today’s pick: “' + c + '” →'; },
    keep: '♡ Keep this one', kept: '♥ Kept close', play: 'Play slideshow', pause: 'Pause slideshow', share: 'Share this photo'
  },
  sub: function (n, s, f) {
    return n + ' photographs tucked into ' + s + ' little corners' + (f ? ', ' + f + ' of them kept close' : '') + '. Tap any print to take a closer look.';
  },
  hints: [
    'Every time you visit, the prints land in a different order, like finding them for the first time.',
    'New desk, new paper, new order. No two visits look the same.',
    'Take your time. Nothing here is in a hurry.',
    'A fresh pile of prints, just for you.',
    'Everything moves around a little each visit. Try mixing them up yourself.'
  ],
  none: {
    fav: 'Nothing kept yet. Tap the little heart on any print and it will wait for you here.',
    search: 'Hmm, nothing by that name. Try another word?'
  },
  toast: {
    shuffle: 'Mixed up. New order, new paper.',
    reroll: 'Fresh paper, just for you.',
    copied: 'Link copied. Send it to someone you like.',
    copyFail: 'Could not copy here, but you can grab the link from the address bar.',
    gateBad: 'That password did not work. Want to try again?',
    colour: 'Sorted by colour, like a small rainbow.',
    colourHost: 'Colour order needs the site to be online, because browsers keep local files private. It works as soon as it is hosted.',
    swatch: function (hx) { return 'Copied ' + hx; }
  },
  gate: { title: 'A little privacy', body: 'These photos are kept private. Enter the password to look around.', button: 'Open the gallery' },
  greet: function (h) { return (h < 5 ? 'Still up? Welcome' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Late-night visitor, welcome') + ' ✦ MyBad’s photographs'; },
  weather: function (city, t, word) { return 'Right now in ' + city + ': ' + t + '°C and ' + word + '.'; },
  weatherWord: function (code) {
    var w = code === 0 ? ['clear', '☀️'] : code <= 2 ? ['partly cloudy', '🌤️'] : code === 3 ? ['cloudy', '☁️'] : code <= 48 ? ['foggy', '🌫️'] : code <= 57 ? ['drizzly', '🌦️'] : code <= 67 ? ['rainy', '🌧️'] : code <= 77 ? ['snowy', '❄️'] : code <= 82 ? ['showery', '🌦️'] : ['stormy', '⛈️'];
    return { word: w[0], icon: function (day) { return code === 0 && !day ? '🌙' : w[1]; } };
  },
  tagsLabel: 'Try:',
  contact: { sending: 'Sending…', thanks: 'Thank you. Your note made it through, and I will read it with a smile.', fail: 'Hmm, that did not send. Please try again in a moment.' },
  games: {
    match:  { title: 'Memory Match', sub: 'Flip two cards at a time. Find every pair.', win: 'You found them all!', best: 'New personal best!', peek: 'Peek', again: 'Play again', moves: 'Moves', time: 'Time', pairs: 'Pairs' },
    puzzle: { title: 'Slide Puzzle', sub: 'Slide the pieces into place. Tap a piece next to the gap, swipe, or use the arrow keys.', win: 'Put back together!', again: 'Shuffle again', peek: 'Hold to peek', pick: 'Pick a photo' },
    walk:   { title: 'The Long Hall', sub: 'Walk with W A S D or the arrow keys, drag to look around, and tap a frame to see it up close.', win: 'Every clover found!', again: 'Walk a new hall', hint: 'Walk, look, collect.' },
    desk:   { title: 'Scrapbook Desk', sub: 'Tap photos below to pin them, then drag, turn and resize them. Add stickers and notes too.', saved: 'Saved on this device.', cleared: 'The desk is clear.', exportFail: 'Could not make the picture here. It works once the site is online.' }
  },
  settings: { title: 'Make it yours', sub: 'Everything is saved on this device only.', reset: 'Reset everything', resetDone: 'Back to the way it started.' },
  perfLite: 'Switched to a lighter look so everything stays smooth. You can change this in Settings.',
  footer: 'Made with luck 🍀 Thanks for stopping by.'
};
