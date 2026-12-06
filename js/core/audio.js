/* ============================================================================
   core/audio.js  -  every sound is made in the browser (no audio files), with a soft echo
   MB.sfx(kind, note?)   kinds: tick hover paper open close shuffle roll spark toggle flip match miss win slide pickup step pop
   MB.audio.setVolume(0..100)         MB.music.start() / stop()   a gentle, never-repeating background tune
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, S = MB.state, AC = null, NB = null, MASTER = null, SEND = null, lastHover = 0, volume = .7;
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];   /* a gentle pentatonic scale */
  ['pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, function () { S.gesture = true; }, { capture: true, once: true }); });

  function ctx() {
    if (!S.sound || !S.gesture) return null;
    try {
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        var comp = AC.createDynamicsCompressor(); comp.connect(AC.destination);
        MASTER = AC.createGain(); MASTER.gain.value = .9 * volume; MASTER.connect(comp);
        var n = Math.floor(AC.sampleRate * 1.4), ib = AC.createBuffer(2, n, AC.sampleRate);
        for (var c = 0; c < 2; c++) { var d = ib.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
        var rv = AC.createConvolver(); rv.buffer = ib;
        var wet = AC.createGain(); wet.gain.value = .3; rv.connect(wet); wet.connect(comp);
        SEND = AC.createGain(); SEND.connect(rv);
      }
      if (AC.state === 'suspended') { var r = AC.resume(); if (r && r.catch) r.catch(function () {}); }
    } catch (e) { return null; }
    return AC;
  }
  function out(node, reverb) {
    node.connect(MASTER);
    if (reverb) { var s = AC.createGain(); s.gain.value = reverb; node.connect(s); s.connect(SEND); }
  }
  function tone(c, f0, f1, dur, type, gain, delay, reverb) {
    var t = c.currentTime + (delay || 0), o = c.createOscillator(), v = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain, t + Math.min(.015, dur / 3)); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(v); out(v, reverb == null ? .5 : reverb); o.start(t); o.stop(t + dur + .05);
  }
  function puff(c, f0, f1, dur, gain, delay) {          /* filtered noise = paper rustle */
    if (!NB) { NB = c.createBuffer(1, c.sampleRate, c.sampleRate); var a = NB.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (delay || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = NB; f.type = 'bandpass'; f.Q.value = .9;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain, t + dur * .3); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(v); out(v, .25); s.start(t, Math.random() * .4, dur + .05);
  }
  function note(i) { return SCALE[i % 7] * (i >= 7 ? 2 : 1); }

  MB.sfx = function (kind, n) {
    var c = ctx(); if (!c) return;
    var now = performance.now();
    n = n == null ? Math.floor(Math.random() * 7) : Math.abs(n) % 9;
    switch (kind) {
      case 'hover': if (now - lastHover < 110) return; lastHover = now; tone(c, note(n), note(n), .24, 'sine', .022, 0, .8); break;
      case 'tick': tone(c, note(n), note(n) * .98, .18, 'triangle', .07, 0, .6); break;
      case 'paper': puff(c, 3200, 1400, .22, .2); break;
      case 'open': puff(c, 1500, 3600, .28, .2); tone(c, note(n) / 2, note(n) / 2, .4, 'sine', .05, .02, .9); break;
      case 'close': puff(c, 3600, 1200, .24, .18); tone(c, note(n) / 2, note(n) / 3, .32, 'sine', .04, 0, .9); break;
      case 'shuffle': puff(c, 700, 5200, .55, .24); for (var i = 0; i < 7; i++) tone(c, note(6 - i), note(6 - i), .32, 'triangle', .05, .06 * i + .05, .8); break;
      case 'roll': for (var j = 0; j < 5; j++) puff(c, 2200 + j * 500, 1200, .1, .16, j * .07); break;
      case 'spark': [2, 4, 6, 8].forEach(function (x, k) { tone(c, note(x), note(x) * 1.01, .3, 'sine', .055, k * .07, .9); }); break;
      case 'toggle': tone(c, 420, 840, .16, 'sine', .06, 0, .6); break;
      case 'flip': puff(c, 2600, 1700, .08, .13); tone(c, note(n + 1), note(n + 1), .09, 'triangle', .035, .02, .4); break;
      case 'match': [n, n + 2, n + 4].forEach(function (x, k) { tone(c, note(x), note(x), .34, 'sine', .06, k * .08, .9); }); break;
      case 'miss': tone(c, 240, 170, .2, 'triangle', .06, 0, .4); break;
      case 'win': [0, 2, 4, 6, 8, 6, 8].forEach(function (x, k) { tone(c, note(x), note(x), .5, 'sine', .06, k * .1, 1); }); puff(c, 900, 5200, .6, .2); break;
      case 'slide': puff(c, 1800, 900, .12, .12); tone(c, note(n) / 2, note(n) / 2.2, .08, 'triangle', .04, 0, .3); break;
      case 'pickup': [4, 6, 8].forEach(function (x, k) { tone(c, note(x), note(x) * 1.02, .22, 'sine', .06, k * .06, .9); }); break;
      case 'step': tone(c, 95, 60, .08, 'sine', .05, 0, .2); break;
      case 'pop': tone(c, 500, 900, .08, 'sine', .05, 0, .4); break;
    }
  };
  MB.audio = { setVolume: function (v) { volume = Math.max(0, Math.min(1, v / 100)); if (MASTER) MASTER.gain.value = .9 * volume; } };

  /* a soft, never-repeating background tune: one slow chord underneath and a few notes floating on top */
  var mus = { on: false, notes: null, pad: null };
  var ROOTS = [130.81, 146.83, 164.81, 196, 174.61];
  function padOnce() {
    var c = ctx(); if (!c) return;
    var r = ROOTS[Math.floor(Math.random() * ROOTS.length)];
    [r, r * 1.5, r * 2].forEach(function (f, i) {
      var o = c.createOscillator(), v = c.createGain(), t = c.currentTime;
      o.type = 'triangle'; o.frequency.value = f * (1 + (i - 1) * .002);
      v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.012, t + 5); v.gain.exponentialRampToValueAtTime(.0001, t + 11);
      o.connect(v); out(v, .8); o.start(t); o.stop(t + 11.5);
    });
  }
  function floatNote() {
    if (!mus.on) return;
    var c = ctx();
    if (c) { var f = SCALE[Math.floor(Math.random() * 5)] / (Math.random() < .35 ? 2 : 1); tone(c, f, f, 3.2, 'sine', .028, 0, 1); }
    mus.notes = setTimeout(floatNote, 2200 + Math.random() * 3200);
  }
  MB.music = {
    isOn: function () { return mus.on; },
    start: function () { if (mus.on) return; mus.on = true; padOnce(); mus.pad = setInterval(padOnce, 9500); floatNote(); },
    stop: function () { mus.on = false; clearTimeout(mus.notes); clearInterval(mus.pad); }
  };
})();
