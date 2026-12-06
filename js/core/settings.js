/* ============================================================================
   core/settings.js  -  the "Make it yours" panel and everything it controls
   Visitor choices are saved on their own device. Colours, handwriting, paper, frames, layout size,
   sound + volume, background music, motion, performance, and "same look every visit".
   MB.settings.get(key) / .set(key, value)       MB.theme.toggle()
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, h = MB.h, T = MB.text, S = MB.state, root = document.documentElement, KEY = 'mb-settings';
  var ACCENTS = [{ n: 'Moss', l: '#3d6a56', d: '#8fc4a8' }, { n: 'Rose', l: '#a24b5b', d: '#e29aa8' }, { n: 'Ink', l: '#3a5a8c', d: '#8fb0e6' },
                 { n: 'Amber', l: '#a8701f', d: '#e6b866' }, { n: 'Plum', l: '#6b4a8c', d: '#c3a2e6' }, { n: 'Teal', l: '#2e7a7a', d: '#7fd0cf' }];
  var FONTS = {
    mix: { n: 'Mixed' },
    caveat: { n: 'Caveat', f: 'Caveat,"Bradley Hand","Segoe Print",cursive', z: '1.4rem' },
    kalam: { n: 'Kalam', f: 'Kalam,"Segoe Print",cursive', z: '1.1rem' },
    reenie: { n: 'Reenie', f: '"Reenie Beanie","Bradley Hand",cursive', z: '1.7rem' }
  };
  var FRAMES = [['mixed', 'Mixed'], ['classic', 'Classic'], ['polaroid', 'Polaroid'], ['film', 'Film'], ['kraft', 'Kraft'], ['thin', 'Thin'], ['rounded', 'Rounded'], ['colour', 'Coloured'], ['matte', 'Matte'], ['torn', 'Torn']];
  var PAPERS = [['auto', 'Surprise me'], ['0', 'Plain'], ['1', 'Ruled'], ['2', 'Dots'], ['3', 'Grid'], ['4', 'Lines']];
  var DENSITY = [null, '1.3', '.8'];
  var DEFAULTS = { accent: 0, font: 'mix', paper: 'auto', frames: 'mixed', volume: 70, music: false, perf: 'auto', random: true, density: parseInt(MB.store.get('pg-den', '0'), 10) || 0 };
  var data = load();

  function load() { var o = {}; try { o = JSON.parse(MB.store.get(KEY, '{}')) || {}; } catch (e) {} return Object.assign({}, DEFAULTS, o); }
  function save() { MB.store.set(KEY, JSON.stringify(data)); }

  /* ---------- light / dark paper ---------- */
  var theme = {
    isDark: function () { var t = root.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; },
    toggle: function () { var t = theme.isDark() ? 'light' : 'dark'; root.dataset.theme = t; MB.store.set('pg-theme', t); applyAccent(); MB.sfx('toggle'); MB.bus.emit('theme', t); }
  };
  MB.theme = theme;
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyAccent(); MB.bus.emit('theme'); }); } catch (e) {}

  /* ---------- applying each setting ---------- */
  function applyAccent() { var a = ACCENTS[data.accent] || ACCENTS[0]; root.style.setProperty('--accent', theme.isDark() ? a.d : a.l); }
  function applyFont() {
    var f = FONTS[data.font] || FONTS.mix;
    ['--hand', '--cf', '--cz'].forEach(function (k) { root.style.removeProperty(k); });
    if (f.f) { root.style.setProperty('--hand', f.f); root.style.setProperty('--cf', f.f); root.style.setProperty('--cz', f.z); }
  }
  function applyDensity() { if (DENSITY[data.density]) root.style.setProperty('--cm', DENSITY[data.density]); else root.style.removeProperty('--cm'); }
  function applySeed() {
    if (data.random) { MB.seed(null); return; }
    var sd = parseInt(MB.store.get('mb-seed', '0'), 10);
    if (!sd) { sd = Math.floor(Math.random() * 2e9) + 1; MB.store.set('mb-seed', String(sd)); }
    MB.seed(sd);
  }
  function applyMotion() { root.classList.toggle('calm', S.calm); }
  function apply(k) {
    if (k === 'accent') applyAccent();
    else if (k === 'font') applyFont();
    else if (k === 'density') applyDensity();
    else if (k === 'volume') MB.audio.setVolume(data.volume);
    else if (k === 'music') { if (data.music) MB.music.start(); else MB.music.stop(); }
    else if (k === 'perf') MB.perf.apply();
    else if (k === 'random') applySeed();
  }

  var settings = {
    get: function (k) { return data[k]; },
    set: function (k, v) { data[k] = v; save(); apply(k); MB.bus.emit('setting', k, v); },
    toggleSound: function () { S.sound = !S.sound; MB.store.set('pg-snd', S.sound ? 'on' : 'off'); MB.bus.emit('sound'); MB.sfx('tick'); },
    setMotion: function (calm) { S.calm = calm; MB.store.set('pg-motion', calm ? 'calm' : 'full'); applyMotion(); MB.bus.emit('motion', calm); MB.sfx('toggle'); },
    toggleMusic: function () { settings.set('music', !data.music); },
    reset: function () {
      data = Object.assign({}, DEFAULTS, { density: 0 }); save(); MB.store.set('pg-den', '0');
      S.calm = MB.config.motion === 'calm'; S.sound = !!MB.config.sound; MB.store.set('pg-motion', MB.config.motion); MB.store.set('pg-snd', MB.config.sound ? 'on' : 'off');
      MB.music.stop(); init(); MB.bus.emit('setting', 'reset'); MB.bus.emit('sound'); MB.bus.emit('motion', S.calm);
    },
    ACCENTS: ACCENTS, FRAMES: FRAMES, PAPERS: PAPERS
  };
  MB.settings = settings;

  /* ---------- the panel ---------- */
  var panel = null, groups = [];
  function chips(parent, title, options, get, set) {
    var sec = h('section', 'sg'), row = h('div', 'sgrow');
    sec.appendChild(h('h3', null, title));
    options.forEach(function (o) {
      var b = h('button', 'chip', o[1]); b.type = 'button'; b.dataset.v = String(o[0]);
      b.onclick = function () { set(o[0]); MB.sfx('tick'); refresh(); }; row.appendChild(b);
    });
    sec.appendChild(row); parent.appendChild(sec); return sec;
  }
  function build() {
    var o = h('div', 'overlay panel'); o.id = 'settings'; o.setAttribute('data-closable', ''); o.hidden = true;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', T.settings.title);
    var box = h('div', 'panelbox wide setbox'), body = h('div', 'sbody');
    box.appendChild(h('h2', null, T.settings.title)); box.appendChild(h('p', 'note', T.settings.sub)); box.appendChild(body);

    var sc = h('section', 'sg'), sw = h('div', 'sgrow'); sc.appendChild(h('h3', null, 'Colour'));
    ACCENTS.forEach(function (a, i) {
      var b = h('button', 'swatch'); b.type = 'button'; b.title = a.n; b.setAttribute('aria-label', a.n); b.dataset.v = String(i);
      b.onclick = function () { settings.set('accent', i); MB.sfx('tick'); refresh(); }; sw.appendChild(b);
    });
    sc.appendChild(sw); body.appendChild(sc); groups.push({ sec: sc, get: function () { return String(data.accent); } });

    function add(title, options, get, set) { var s = chips(body, title, options, get, set); groups.push({ sec: s, get: get }); }
    add('Handwriting', Object.keys(FONTS).map(function (k) { return [k, FONTS[k].n]; }), function () { return data.font; }, function (v) { settings.set('font', v); });
    add('Paper', PAPERS, function () { return data.paper; }, function (v) { settings.set('paper', v); });
    add('Frames', FRAMES, function () { return data.frames; }, function (v) { settings.set('frames', v); });
    add('Layout size', T.labels.layouts.map(function (n, i) { return [i, n]; }), function () { return String(data.density); }, function (v) { settings.set('density', v); });
    add('Sound', [['1', 'On'], ['0', 'Off']], function () { return S.sound ? '1' : '0'; }, function (v) { if ((v === '1') !== S.sound) settings.toggleSound(); });
    add('Background music', [['0', 'Off'], ['1', 'On']], function () { return data.music ? '1' : '0'; }, function (v) { settings.set('music', v === '1'); });
    add('Motion', [['0', 'Lively'], ['1', 'Calm']], function () { return S.calm ? '1' : '0'; }, function (v) { settings.setMotion(v === '1'); });
    add('Performance', [['auto', 'Auto'], ['high', 'High'], ['lite', 'Lite']], function () { return data.perf; }, function (v) { settings.set('perf', v); });
    add('Look', [['1', 'New every visit'], ['0', 'Keep this look']], function () { return data.random ? '1' : '0'; }, function (v) { settings.set('random', v === '1'); });

    var vs = h('section', 'sg'), vr = h('input'); vs.appendChild(h('h3', null, 'Volume'));
    vr.type = 'range'; vr.min = 0; vr.max = 100; vr.setAttribute('aria-label', 'Volume'); vr.value = data.volume;
    var vt; vr.oninput = function () { settings.set('volume', +vr.value); clearTimeout(vt); vt = setTimeout(function () { MB.sfx('tick'); }, 150); };
    vs.appendChild(vr); body.appendChild(vs); groups.push({ range: vr });

    var foot = h('div', 'sfoot'), rs = h('button', 'btn', T.settings.reset), cl = h('button', 'btn primary', 'Done');
    rs.type = cl.type = 'button'; cl.setAttribute('data-close', '');
    rs.onclick = function () { settings.reset(); MB.ui.toast(T.settings.resetDone); refresh(); };
    foot.appendChild(rs); foot.appendChild(cl); box.appendChild(foot); o.appendChild(box); document.body.appendChild(o); MB.ui.wire(o);
    return o;
  }
  function refresh() {
    var dark = theme.isDark();
    groups.forEach(function (g) {
      if (g.range) { g.range.value = data.volume; return; }
      var cur = g.get(); $$('[data-v]', g.sec).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === cur)); });
    });
    $$('.swatch', panel).forEach(function (b) { var a = ACCENTS[+b.dataset.v]; b.style.setProperty('--c', dark ? a.d : a.l); });
  }
  settings.open = function () { if (!panel) panel = build(); refresh(); MB.ui.openPanel(panel); };

  function init() {
    applySeed(); applyAccent(); applyFont(); applyDensity(); applyMotion(); MB.audio.setVolume(data.volume);
    if (data.music) { var go = function () { if (data.music) MB.music.start(); }; if (S.gesture) go(); else document.addEventListener('pointerdown', go, { once: true }); }
    MB.perf.apply();
    if (panel) refresh();
  }
  settings.init = init;
})();
