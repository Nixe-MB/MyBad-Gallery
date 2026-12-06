/* ============================================================================
   pages/desk.js  -  Scrapbook Desk
   Pin photos on a desk, then drag, turn and resize them. Add stickers and notes, change the background,
   scatter or tidy everything, and save the desk as a picture. Your desk is kept on this device.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, h = MB.h, G = MB.text.games.desk;
  var W = 1200, H = 760, KEY = 'mb-desk-v1', CARD_W = 220;
  var STICKERS = ['🍀', '✿', '★', '♥', '☁', '✦', '🌼', '📷', '🎞️', '🎵', '☕', '🌙'];
  var BGS = [['paper', 'Paper'], ['cork', 'Cork'], ['grid', 'Grid'], ['night', 'Night']];
  var root, ui, items = [], sel = null, zTop = 1, k = 1, bg = 'paper', saveT = 0, ro = null, drag = null, subs = [], nid = 1;

  function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); subs.push([t, ev, fn, opt]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      MB.store.set(KEY, JSON.stringify({ bg: bg, z: zTop, items: items.map(function (i) { return { id: i.id, t: i.t, pid: i.pid, e: i.e, txt: i.txt, x: i.x, y: i.y, r: i.r, s: i.s, z: i.z, pc: i.pc }; }) }));
    }, 400);
  }

  function mount(r) {
    root = r; root.replaceChildren(); ui = {}; subs = []; items = []; sel = null; nid = 1;
    var sec = h('section', 'game desk'), head = h('header', 'ghead');
    head.appendChild(h('h1', null, G.title)); head.appendChild(h('p', 'note', G.sub));
    var bar = h('div', 'gbar'), bgs = h('div', 'grow'), acts = h('div', 'grow');
    BGS.forEach(function (b) { var c = h('button', 'chip', b[1]); c.type = 'button'; c.dataset.bg = b[0]; c.onclick = function () { setBg(b[0]); MB.sfx('tick'); save(); }; bgs.appendChild(c); });
    function btn(label, fn, primary) { var b = h('button', 'btn' + (primary ? ' primary' : ''), label); b.type = 'button'; b.onclick = fn; acts.appendChild(b); return b; }
    btn('Scatter', scatter); btn('Tidy', tidy); btn('Add a note', function () { addNote('Little moments ✿'); }); btn('Save as picture', exportPng, true);
    btn('Clear', function () { items.slice().forEach(removeItem); MB.ui.toast(G.cleared); MB.sfx('paper'); save(); });
    bar.appendChild(bgs); bar.appendChild(acts);
    ui.view = h('div', 'dview'); ui.board = h('div', 'dboard'); ui.view.appendChild(ui.board);
    var tray = h('div', 'dtray');
    STICKERS.forEach(function (e) { var b = h('button', 'st', e); b.type = 'button'; b.setAttribute('aria-label', 'Add sticker ' + e); b.onclick = function () { addSticker(e); }; tray.appendChild(b); });
    tray.appendChild(h('span', 'sep'));
    MB.photos.forEach(function (p) {
      var b = h('button', 'ph'), i = new Image(); b.type = 'button'; b.title = p.cap; b.setAttribute('aria-label', 'Add ' + p.cap);
      i.alt = ''; i.loading = 'lazy'; i.draggable = false; MB.images.thumbOf(p).then(function (u) { i.src = u; }).catch(function () {});
      b.appendChild(i); b.onclick = function () { addPhoto(p); }; tray.appendChild(b);
    });
    sec.appendChild(head); sec.appendChild(bar); sec.appendChild(ui.view); sec.appendChild(tray); root.appendChild(sec);

    on(ui.board, 'pointerdown', down); on(window, 'pointermove', move); on(window, 'pointerup', up); on(window, 'pointercancel', up);
    on(ui.board, 'dblclick', function (e) { var n = e.target.closest('.di-note'); if (n) editNote(n); });
    on(window, 'keydown', keydown); on(window, 'resize', fit);
    if ('ResizeObserver' in window) { ro = new ResizeObserver(fit); ro.observe(ui.view); }

    var saved = null; try { saved = JSON.parse(MB.store.get(KEY, 'null')); } catch (e) {}
    if (saved && saved.items && saved.items.length) { bg = saved.bg || 'paper'; zTop = saved.z || 1; saved.items.forEach(function (i) { i.id = nid++; add(i); }); }
    else { bg = 'paper'; MB.shuffleArray(MB.photos).slice(0, 5).forEach(addPhoto); addSticker('🍀'); addSticker('✿'); addNote('Little moments ✿'); }
    setBg(bg); fit(); select(null);
  }
  function unmount() {
    clearTimeout(saveT); subs.forEach(function (s) { s[0].removeEventListener(s[1], s[2], s[3]); }); subs = []; if (ro) ro.disconnect(); ro = null;
    if (root) root.replaceChildren(); items = []; sel = null;
  }
  function fit() { if (!ui || !ui.view) return; k = (ui.view.clientWidth || W) / W; ui.board.style.transform = 'scale(' + k + ')'; ui.view.style.height = (H * k) + 'px'; }
  function setBg(b) { bg = b; ui.board.className = 'dboard bg-' + b; $$('.chip', root).forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.bg === b)); }); }

  /* ---------- items ---------- */
  function add(it) {
    it.id = it.id || nid++; it.z = it.z || ++zTop; it.s = it.s || 1; it.r = it.r || 0;
    var el = h('div', 'deskitem ' + it.t); el.dataset.id = it.id;
    if (it.t === 'p') {
      var p = MB.photoById(it.pid); if (!p) return;
      it.pc = it.pc || 'var(--p' + Math.floor(MB.rnd(0, 12)) + ')';
      var card = h('div', 'di-card'), img = new Image(); card.style.setProperty('--pc', it.pc);
      img.alt = ''; img.draggable = false; img.width = p.w; img.height = p.h; MB.images.thumbOf(p).then(function (u) { img.src = u; }).catch(function () {});
      card.appendChild(img); card.appendChild(h('span', 'cap', p.cap)); el.appendChild(card);
    } else if (it.t === 's') el.appendChild(h('div', 'di-sticker', it.e));
    else el.appendChild(h('div', 'di-note', it.txt));
    it.el = el; ui.board.appendChild(el); items.push(it); paint(it); return it;
  }
  function paint(it) {
    it.el.style.transform = 'translate(' + it.x + 'px,' + it.y + 'px) rotate(' + it.r + 'deg) scale(' + it.s + ')';
    it.el.style.zIndex = it.z; it.el.style.setProperty('--inv', (1 / it.s).toFixed(3));
  }
  function spot() { return { x: Math.round(W / 2 - 110 + MB.rnd(-300, 300)), y: Math.round(H / 2 - 150 + MB.rnd(-170, 150)), r: Math.round(MB.rnd(-14, 14)), s: 1 }; }
  function addPhoto(p) { var it = add(Object.assign({ t: 'p', pid: p.id }, spot())); if (!it) return; MB.sfx('pop'); select(it); save(); }
  function addSticker(e) { var it = add(Object.assign({ t: 's', e: e }, spot())); MB.sfx('pop'); select(it); save(); }
  function addNote(txt) { var it = add(Object.assign({ t: 'n', txt: txt }, spot())); MB.sfx('pop'); select(it); save(); }
  function removeItem(it) { it.el.remove(); items.splice(items.indexOf(it), 1); if (sel === it) sel = null; }
  function byEl(el) { var c = el && el.closest && el.closest('.deskitem'); return c ? items.filter(function (i) { return i.el === c; })[0] : null; }

  function select(it) {
    if (sel && sel.el) { sel.el.classList.remove('sel'); $$('.hd', sel.el).forEach(function (x) { x.remove(); }); }
    sel = it; if (!it) return;
    it.z = ++zTop; paint(it); it.el.classList.add('sel');
    [['rot', '↻'], ['sz', '⤡'], ['del', '×']].forEach(function (b) { var e = h('i', 'hd ' + b[0], b[1]); e.dataset.h = b[0]; it.el.appendChild(e); });
  }
  function editNote(n) {
    var it = byEl(n); n.contentEditable = 'true'; n.focus();
    n.onblur = function () { n.contentEditable = 'false'; it.txt = n.textContent; n.onblur = null; save(); };
  }

  /* ---------- dragging, turning, resizing ---------- */
  function pt(e) { var r = ui.board.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }
  function down(e) {
    if (e.target.closest('[contenteditable="true"]')) return;
    var hd = e.target.closest('.hd'), it = byEl(e.target), p = pt(e);
    if (!it) { select(null); return; }
    if (hd && it === sel) {
      if (hd.dataset.h === 'del') { removeItem(it); MB.sfx('paper'); save(); return; }
      var w = it.el.offsetWidth, hg = it.el.offsetHeight, cx = it.x + w / 2, cy = it.y + hg / 2;
      drag = { mode: hd.dataset.h, it: it, cx: cx, cy: cy, d0: Math.hypot(p.x - cx, p.y - cy) || 1, s0: it.s };
    } else { select(it); drag = { mode: 'move', it: it, px: p.x, py: p.y, ix: it.x, iy: it.y }; }
    e.preventDefault();
  }
  function move(e) {
    if (!drag) return; var p = pt(e), it = drag.it;
    if (drag.mode === 'move') { it.x = Math.round(clamp(drag.ix + p.x - drag.px, -120, W - 100)); it.y = Math.round(clamp(drag.iy + p.y - drag.py, -120, H - 80)); }
    else if (drag.mode === 'rot') { var a = Math.atan2(p.y - drag.cy, p.x - drag.cx) * 180 / Math.PI + 90; a = Math.round(((a + 540) % 360) - 180); it.r = Math.abs(a) < 4 ? 0 : a; }
    else if (drag.mode === 'sz') it.s = clamp(drag.s0 * Math.hypot(p.x - drag.cx, p.y - drag.cy) / drag.d0, .35, 2.8);
    paint(it);
  }
  function up() { if (drag) { drag = null; save(); } }
  function keydown(e) {
    if (!sel || MB.ui.panelOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.isContentEditable)) return;
    var step = e.shiftKey ? 40 : 10, handled = true;
    if (e.key === 'Delete' || e.key === 'Backspace') { removeItem(sel); MB.sfx('paper'); }
    else if (e.key === 'ArrowLeft') sel.x -= step; else if (e.key === 'ArrowRight') sel.x += step;
    else if (e.key === 'ArrowUp') sel.y -= step; else if (e.key === 'ArrowDown') sel.y += step;
    else if (e.key === '[') sel.r -= 5; else if (e.key === ']') sel.r += 5;
    else if (e.key === '+' || e.key === '=') sel.s = clamp(sel.s * 1.08, .35, 2.8); else if (e.key === '-') sel.s = clamp(sel.s / 1.08, .35, 2.8);
    else if (e.key === 'Escape') { select(null); handled = false; } else handled = false;
    if (handled) { e.preventDefault(); if (sel) paint(sel); save(); }
  }

  /* ---------- layout helpers ---------- */
  function scatter() { items.forEach(function (it) { var s = spot(); it.x = s.x; it.y = s.y; it.r = s.r; paint(it); }); MB.sfx('shuffle'); save(); }
  function tidy() {
    var ph = items.filter(function (i) { return i.t === 'p'; }), n = ph.length; if (!n) return;
    var cols = Math.min(6, Math.ceil(Math.sqrt(n * W / H))), rows = Math.ceil(n / cols), cw = (W - 60) / cols, ch = (H - 60) / rows, s = Math.min(1, cw / 250, ch / 330);
    ph.forEach(function (it, i) {
      it.s = s; it.r = 0; var cx = 30 + (i % cols) * cw + cw / 2, cy = 30 + Math.floor(i / cols) * ch + ch / 2;
      it.x = Math.round(cx - (it.el.offsetWidth || CARD_W) / 2); it.y = Math.round(cy - (it.el.offsetHeight || 300) / 2); paint(it);
    });
    MB.sfx('roll'); save();
  }

  /* ---------- save as a picture ---------- */
  function exportPng() {
    var sc = 1.5, c = document.createElement('canvas'); c.width = W * sc; c.height = H * sc;
    var x = c.getContext('2d'); if (!x) { MB.ui.toast(G.exportFail); return; }
    var fills = { paper: '#f4efe2', cork: '#b98f5c', grid: '#f1ece0', night: '#1d2230' };
    x.fillStyle = fills[bg] || '#f4efe2'; x.fillRect(0, 0, c.width, c.height);
    var list = items.slice().sort(function (a, b) { return a.z - b.z; });
    Promise.all(list.map(function (it) {
      if (it.t !== 'p') return null; var p = MB.photoById(it.pid);
      return MB.images.thumbOf(p).then(function (u) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = u; }); });
    })).then(function (imgs) {
      list.forEach(function (it, n) {
        x.save(); x.scale(sc, sc);
        var w = it.el.offsetWidth || CARD_W, hg = it.el.offsetHeight || 300; x.translate(it.x + w / 2, it.y + hg / 2); x.rotate(it.r * Math.PI / 180); x.scale(it.s, it.s);
        if (it.t === 'p' && imgs[n]) {
          var p = MB.photoById(it.pid), ih = (CARD_W - 20) * p.h / p.w;
          x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.fillStyle = '#fbf8ef'; x.fillRect(-w / 2, -hg / 2, w, hg); x.shadowColor = 'transparent';
          x.drawImage(imgs[n], -w / 2 + 10, -hg / 2 + 10, CARD_W - 20, ih);
          x.fillStyle = '#3a372f'; x.font = '24px Caveat, "Bradley Hand", cursive'; x.textAlign = 'center'; x.fillText(p.cap, 0, -hg / 2 + 10 + ih + 30);
        } else if (it.t === 's') { x.font = '72px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.e, 0, 0); }
        else if (it.t === 'n') {
          x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 14; x.shadowOffsetY = 6; x.fillStyle = '#f6e7a8'; x.fillRect(-w / 2, -hg / 2, w, hg); x.shadowColor = 'transparent';
          x.fillStyle = '#3a372f'; x.font = '28px Caveat, "Bradley Hand", cursive'; x.textAlign = 'left'; x.textBaseline = 'top';
          String(it.txt || '').split('\n').forEach(function (line, i) { x.fillText(line, -w / 2 + 18, -hg / 2 + 14 + i * 32); });
        }
        x.restore();
      });
      try {
        c.toBlob(function (b) {
          if (!b) { MB.ui.toast(G.exportFail); return; }
          var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-desk.png'; document.body.appendChild(a); a.click(); a.remove();
          MB.sfx('spark'); MB.ui.toast(G.saved);
        });
      } catch (e) { MB.ui.toast(G.exportFail); }
    });
  }
  MB.pages.desk = { mount: mount, unmount: unmount };
})();
