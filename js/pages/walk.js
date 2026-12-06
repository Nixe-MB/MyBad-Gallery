/* ============================================================================
   pages/walk.js  -  The Long Hall
   A 3D hall built with CSS 3D (no libraries). Walk with W A S D / arrows (Q E or drag to look, wheel to move),
   tap a frame to see it up close, and find the hidden clovers. Every visit builds a new hall from random photos.
   The camera glides (eased every frame), far things fade into the distance, and unseen things are hidden for speed.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, h = MB.h, G = MB.text.games.walk, S = MB.state;
  var HW = 760, HH = 620, GAP = 440, Z0 = -620, PERSP = 800;       /* hall width, height, frame spacing, first frame, camera lens */
  var KEYMAP = { w: 'w', arrowup: 'w', s: 's', arrowdown: 's', a: 'a', d: 'd', q: 'left', arrowleft: 'left', e: 'right', arrowright: 'right' };
  var root, ui, cam, k = 1, raf = 0, frames = [], clovers = [], zEnd = 0, zMin = 0, st, keys = {}, drag = null, moved = false, last = 0, stepAcc = 0,
      got = 0, seen = 0, paused = false, over = false, t0 = 0, subs = [];

  function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); subs.push([t, ev, fn, opt]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function mount(r) {
    root = r; root.replaceChildren(); ui = {}; subs = []; keys = {}; paused = false; cam = null;
    var sec = h('section', 'game walk'), head = h('header', 'ghead');
    head.appendChild(h('h1', null, G.title)); head.appendChild(h('p', 'note', G.sub));
    var bar = h('div', 'gbar'), nw = h('button', 'btn primary', G.again); nw.type = 'button'; nw.onclick = function () { MB.sfx('shuffle'); hall(); };
    bar.appendChild(nw);
    var sc = ui.scene = h('div', 'wscene'); sc.tabIndex = 0; sc.setAttribute('role', 'application'); sc.setAttribute('aria-label', G.title);
    ui.world = h('div', 'wworld'); sc.appendChild(ui.world);
    var hud = h('div', 'whud'); ui.c = h('span'); ui.f = h('span'); hud.appendChild(ui.c); hud.appendChild(ui.f); sc.appendChild(hud);
    var mp = h('div', 'wmap'); ui.dots = h('span'); ui.mark = h('i'); mp.appendChild(ui.dots); mp.appendChild(ui.mark); sc.appendChild(mp);
    ui.help = h('div', 'whelp', G.hint); sc.appendChild(ui.help);
    var pad = h('div', 'wpad');
    [['up', '▲', 'w'], ['lt', '◀', 'left'], ['dn', '▼', 's'], ['rt', '▶', 'right']].forEach(function (b) {
      var e = h('button', b[0], b[1]); e.type = 'button'; e.setAttribute('aria-label', b[0]);
      e.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); keys[b[2]] = 1; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { e.addEventListener(n, function () { keys[b[2]] = 0; }); }); pad.appendChild(e);
    });
    sc.appendChild(pad);
    ui.view = h('div', 'wview'); ui.view.hidden = true; sc.appendChild(ui.view);
    sec.appendChild(head); sec.appendChild(bar); sec.appendChild(sc); root.appendChild(sec);

    on(window, 'keydown', function (e) {
      var kk = e.key.toLowerCase();
      if (e.key === 'Escape' && !ui.view.hidden) { closeView(); return; }
      if (MB.ui.panelOpen() || e.ctrlKey || e.metaKey || e.altKey || !KEYMAP[kk] || !ui.view.hidden) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      e.preventDefault(); keys[KEYMAP[kk]] = 1;
    });
    on(window, 'keyup', function (e) { var m = KEYMAP[e.key.toLowerCase()]; if (m) keys[m] = 0; });
    on(window, 'blur', function () { keys = {}; });
    on(window, 'resize', size);
    on(sc, 'pointerdown', function (e) { if (e.target.closest('.wpad,.wview')) return; drag = { x: e.clientX, y: e.clientY, yaw: st.tyaw, z: st.tz }; moved = false; });
    on(window, 'pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      st.tyaw = clamp(drag.yaw - dx * .16, -60, 60);
      if (e.pointerType === 'touch') st.tz = clamp(drag.z + dy * 2.2, zMin, 120);
    });
    on(window, 'pointerup', function () { drag = null; setTimeout(function () { moved = false; }, 0); });
    on(sc, 'wheel', function (e) { e.preventDefault(); st.tz = clamp(st.tz - e.deltaY * 1.2, zMin, 120); hideHelp(); }, { passive: false });
    hall(); size(); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function unmount() {
    cancelAnimationFrame(raf); raf = 0; subs.forEach(function (s) { s[0].removeEventListener(s[1], s[2], s[3]); }); subs = [];
    if (root) root.replaceChildren(); frames = []; clovers = []; cam = null;
  }
  function size() { if (!ui || !ui.scene) return; var hg = ui.scene.clientHeight || 600; k = Math.max(.5, hg / 700); ui.scene.style.perspective = (PERSP * k) + 'px'; ui.scene.style.perspectiveOrigin = '50% 46%'; place(); }
  function hideHelp() { ui.help.classList.add('gone'); }

  function hall() {                             /* build a brand new hall */
    if (cam) cam.remove();
    var old = $('.gwin', ui.scene); if (old) old.remove(); closeView();
    frames = []; clovers = []; got = 0; seen = 0; over = false; t0 = 0; ui.dots.replaceChildren(); ui.help.classList.remove('gone');
    st = { x: 0, z: 0, yaw: 0, tx: 0, tz: 0, tyaw: 0 };
    var count = S.lite ? 10 : 16, per = count / 2, pics = MB.shuffleArray(MB.photos).slice(0, count), zStart = 300;
    zEnd = Z0 - (per - 1) * GAP - GAP / 2 - 700; zMin = zEnd + 450;
    var Lw = zStart - zEnd, zc = (zStart + zEnd) / 2;
    cam = h('div', 'wcam'); ui.world.appendChild(cam);
    function plane(cls, w, hg, tf) {
      var e = h('div', 'wp ' + cls); e.style.cssText = 'width:' + w + 'px;height:' + hg + 'px;left:' + (-w / 2) + 'px;top:' + (-hg / 2) + 'px;transform:' + tf; cam.appendChild(e); return e;
    }
    plane('wfloor', HW, Lw, 'translate3d(0,' + HH / 2 + 'px,' + zc + 'px) rotateX(90deg)');
    plane('wceil', HW, Lw, 'translate3d(0,' + (-HH / 2) + 'px,' + zc + 'px) rotateX(-90deg)');
    plane('wwall', Lw, HH, 'translate3d(' + (-HW / 2) + 'px,0,' + zc + 'px) rotateY(90deg)');
    plane('wwall', Lw, HH, 'translate3d(' + (HW / 2) + 'px,0,' + zc + 'px) rotateY(-90deg)');
    plane('wend', HW, HH, 'translate3d(0,0,' + zEnd + 'px)').innerHTML = '<div class="door">🍀</div>';
    pics.forEach(function (p, i) {
      var side = i % 2, z = Z0 - Math.floor(i / 2) * GAP - (side ? GAP / 2 : 0), f = h('button', 'wf');
      f.type = 'button'; f.style.transform = 'translate3d(' + (side ? HW / 2 - 6 : -HW / 2 + 6) + 'px,-20px,' + z + 'px) rotateY(' + (side ? -90 : 90) + 'deg)';
      f.style.setProperty('--pc', 'var(--p' + (i % 12) + ')'); f.innerHTML = '<img alt=""><span class="cap"></span>';
      $('.cap', f).textContent = p.cap; f.setAttribute('aria-label', p.cap); var img = $('img', f); img.draggable = false;
      MB.images.thumbOf(p).then(function (u) { img.src = u; }).catch(function () {});
      f.addEventListener('click', function () { if (!moved) openFrame(p); });
      cam.appendChild(f); frames.push({ el: f, z: z, v: null, o: null, seen: false });
    });
    var n = S.lite ? 8 : 12, span = -zEnd - 1000;
    for (var i = 0; i < n; i++) {
      var c = h('div', 'wc'), z2 = -520 - (i + MB.rnd(.1, .9)) * (span / n), x2 = MB.rnd(-260, 260), y2 = MB.rnd(-120, 170);
      c.style.transform = 'translate3d(' + x2 + 'px,' + y2 + 'px,' + z2 + 'px)'; c.innerHTML = '<span>🍀</span>'; cam.appendChild(c);
      var d = document.createElement('u'); d.style.left = (-z2 / -zEnd * 100) + '%'; ui.dots.appendChild(d);
      clovers.push({ el: c, x: x2, y: y2, z: z2, got: false, dot: d, v: null, o: null });
    }
    hud(); place(); cull(true);
  }
  function hud() { ui.c.textContent = '🍀 ' + got + '/' + clovers.length; ui.f.textContent = '🖼 ' + seen + '/' + frames.length; }
  function place() {                             /* camera: look around the eye, then walk through the world */
    if (!cam) return;
    cam.style.transform = 'scale3d(' + k + ',' + k + ',' + k + ') translateZ(' + PERSP + 'px) rotateY(' + st.yaw.toFixed(2) + 'deg) translateZ(' + (-PERSP) + 'px) translate3d(' + (-st.x).toFixed(1) + 'px,0,' + (-st.z).toFixed(1) + 'px)';
  }
  function cull(force) {                         /* things behind you or far away are hidden; distance fades into fog */
    function apply(o, dz) {
      var vis = dz < 240 && dz > -2800, op = dz > -1500 ? 1 : clamp((2800 + dz) / 1300, 0, 1);
      if (force || o.v !== vis) { o.el.style.visibility = vis ? 'visible' : 'hidden'; o.v = vis; }
      op = Math.round(op * 20) / 20; if (force || o.o !== op) { o.el.style.opacity = op; o.o = op; }
    }
    frames.forEach(function (f) { apply(f, f.z - st.z); });
    clovers.forEach(function (c) { if (!c.got) apply(c, c.z - st.z); });
  }
  function interact() {
    clovers.forEach(function (c) {
      if (c.got || Math.abs(c.z - st.z) > 120 || Math.abs(c.x - st.x) > 130) return;
      c.got = true; got++; c.el.classList.add('got'); c.dot.classList.add('got'); MB.sfx('pickup', got); MB.ui.buzz(12); hud();
      var r = c.el.getBoundingClientRect(); MB.effects.burst(r.left + r.width / 2, r.top + r.height / 2);
      if (got === clovers.length) setTimeout(win, 700);
    });
    frames.forEach(function (f) { if (!f.seen && Math.abs(f.z - st.z) < 380) { f.seen = true; f.el.classList.add('seen'); seen++; hud(); MB.sfx('tick', seen); } });
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || !cam) return;
    if (!paused && !over) {
      var fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0), str = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), turn = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (fwd) { st.tz = clamp(st.tz - fwd * 640 * dt, zMin, 120); if (fwd > 0 && !turn && !drag) st.tyaw -= st.tyaw * Math.min(1, dt * 1.2); }
      if (str) st.tx = clamp(st.tx + str * 420 * dt, -300, 300);
      if (turn) st.tyaw = clamp(st.tyaw + turn * 90 * dt, -60, 60);
      if (fwd || str || turn) hideHelp();
    }
    var pz = st.z; st.z += (st.tz - st.z) * Math.min(1, dt * 7); st.x += (st.tx - st.x) * Math.min(1, dt * 7); st.yaw += (st.tyaw - st.yaw) * Math.min(1, dt * 8);
    if (!t0 && Math.abs(st.z) > 30) t0 = now;
    stepAcc += Math.abs(st.z - pz); if (stepAcc > 150) { stepAcc = 0; MB.sfx('step'); }
    place(); cull(false); interact();
    ui.mark.style.left = clamp(-st.z / -zEnd * 100, 0, 100) + '%';
  }
  function openFrame(p) {
    paused = true; keys = {}; ui.view.hidden = false; ui.view.replaceChildren();
    var img = new Image(), cap = h('div', 'cap', p.cap), b = h('button', 'btn primary', 'Back to the hall'); b.type = 'button'; b.onclick = closeView;
    img.alt = p.alt || p.cap; img.draggable = false; MB.images.fullOf(p).then(function (u) { img.src = u; }).catch(function () {});
    ui.view.appendChild(img); ui.view.appendChild(cap); ui.view.appendChild(b); MB.sfx('open'); b.focus();
  }
  function closeView() { if (!ui || !ui.view || ui.view.hidden) return; ui.view.hidden = true; paused = false; MB.sfx('close'); }
  function win() {
    if (over || !ui || !ui.scene) return; over = true; MB.sfx('win'); MB.effects.confetti(); MB.ui.buzz(40);
    var secs = t0 ? Math.round((performance.now() - t0) / 1000) : 0, w = h('div', 'gwin'), card = h('div', 'paper');
    card.appendChild(h('span', 'star', '🍀')); card.appendChild(h('h2', null, G.win));
    card.appendChild(h('p', null, 'All ' + clovers.length + ' clovers · ' + seen + ' of ' + frames.length + ' frames seen · ' + Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2)));
    var row = h('div', 'grow'), a = h('button', 'btn primary', G.again); a.type = 'button'; a.onclick = function () { MB.sfx('shuffle'); hall(); }; row.appendChild(a);
    card.appendChild(row); w.appendChild(card); ui.scene.appendChild(w); a.focus();
  }
  MB.pages.walk = { mount: mount, unmount: unmount };
})();
