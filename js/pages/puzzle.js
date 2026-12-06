/* ============================================================================
   pages/puzzle.js  -  Slide Puzzle
   Pick any photo, choose 3x3, 4x4 or 5x5, and slide the pieces back into place.
   Tap a piece beside the gap (or a whole row of them), swipe, use the arrow keys, or hold Peek.
   The shuffle is made by real moves, so every puzzle can always be solved.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, h = MB.h, G = MB.text.games.puzzle;
  var root, ui, N = 4, photo = null, url = '', tiles = [], cellOf = [], moves = 0, time = 0, timer = 0, started = false, solved = false, onKey = null, waits = [];

  function fmt(t) { return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
  function later(fn, ms) { waits.push(setTimeout(fn, ms)); }

  function mount(r) {
    root = r; root.replaceChildren(); ui = {};
    var sec = h('section', 'game puzzle'), head = h('header', 'ghead');
    head.appendChild(h('h1', null, G.title)); head.appendChild(h('p', 'note', G.sub));
    var bar = h('div', 'gbar'), sz = h('div', 'grow'), stats = h('div', 'gstats');
    [3, 4, 5].forEach(function (n) { var b = h('button', 'chip', n + '×' + n); b.type = 'button'; b.dataset.n = n; b.onclick = function () { N = n; MB.sfx('tick'); build(); }; sz.appendChild(b); });
    var peek = h('button', 'btn', G.peek), again = h('button', 'btn primary', G.again); peek.type = again.type = 'button';
    again.onclick = function () { MB.sfx('shuffle'); build(); };
    function showPeek(on) { ui.board.classList.toggle('peek', on); }
    peek.addEventListener('pointerdown', function () { showPeek(true); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { peek.addEventListener(e, function () { showPeek(false); }); });
    peek.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') showPeek(true); }); peek.addEventListener('keyup', function () { showPeek(false); });
    ['moves', 'time'].forEach(function (k) { var s = h('span'); s.appendChild(document.createTextNode(MB.text.games.match[k] + ' ')); ui[k] = h('b', null, k === 'time' ? '0:00' : '0'); s.appendChild(ui[k]); stats.appendChild(s); });
    bar.appendChild(sz); bar.appendChild(peek); bar.appendChild(again); bar.appendChild(stats);
    var wrap = h('div', 'pwrap'), frame = h('div', 'paper pframe'); ui.board = h('div', 'pboard'); frame.appendChild(ui.board); ui.frame = frame;
    var pick = h('aside', 'ppick paper'); pick.appendChild(h('h3', null, G.pick)); ui.grid = h('div', 'pgrid'); pick.appendChild(ui.grid);
    wrap.appendChild(frame); wrap.appendChild(pick); ui.best = h('p', 'gbest');
    sec.appendChild(head); sec.appendChild(bar); sec.appendChild(wrap); sec.appendChild(ui.best); root.appendChild(sec);
    MB.shuffleArray(MB.photos).slice(0, 15).forEach(function (p) {          /* a handful of photos to choose from */
      var b = h('button', 'pthumb'), i = new Image(); b.type = 'button'; b.style.setProperty('--r', MB.rnd(-3, 3).toFixed(1) + 'deg'); b.title = p.cap; b.setAttribute('aria-label', 'Use ' + p.cap);
      i.alt = ''; i.draggable = false; i.loading = 'lazy'; MB.images.thumbOf(p).then(function (u) { i.src = u; }).catch(function () {});
      b.appendChild(i); b._p = p; b.onclick = function () { MB.sfx('tick'); setPhoto(p); }; ui.grid.appendChild(b);
    });
    ui.board.addEventListener('click', function (e) { var t = e.target.closest('.tile'); if (t) slideTo(cellOf.indexOf(+t.dataset.i)); });
    var sx = null, sy = null;                                                  /* swipe on touch screens */
    ui.board.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    ui.board.addEventListener('pointerup', function (e) {
      if (sx == null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
      Math.abs(dx) > Math.abs(dy) ? key(dx < 0 ? 'ArrowLeft' : 'ArrowRight') : key(dy < 0 ? 'ArrowUp' : 'ArrowDown');
    });
    onKey = function (e) {
      if (MB.ui.panelOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^Arrow/.test(e.key)) { e.preventDefault(); key(e.key); } else if (e.key.toLowerCase() === 'r') { MB.sfx('shuffle'); build(); }
    };
    window.addEventListener('keydown', onKey);
    setPhoto(MB.pick(MB.photos));
  }
  function unmount() { clearInterval(timer); waits.forEach(clearTimeout); waits = []; if (onKey) window.removeEventListener('keydown', onKey); onKey = null; if (root) root.replaceChildren(); }

  function setPhoto(p) {
    photo = p; $$('.pthumb', ui.grid).forEach(function (b) { b.setAttribute('aria-pressed', String(b._p === p)); });
    MB.images.thumbOf(p).then(function (u) { if (photo !== p) return; url = u; build(); }).catch(function () {});
  }
  function pos(cell) { return { x: (cell % N) * 100 / N, y: Math.floor(cell / N) * 100 / N }; }
  function place(i) { var t = tiles[i], p = pos(cellOf.indexOf(i)); t.style.left = p.x + '%'; t.style.top = p.y + '%'; }

  function build() {                            /* lay out a fresh, shuffled board */
    clearInterval(timer); waits.forEach(clearTimeout); waits = []; moves = 0; time = 0; started = false; solved = false;
    ui.moves.textContent = '0'; ui.time.textContent = '0:00';
    $$('.chip', root).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.n === N)); });
    var old = $('.gwin', ui.frame); if (old) old.remove();
    ui.board.className = 'pboard nofx'; ui.board.replaceChildren(); tiles = []; cellOf = [];
    var full = h('img', 'pfull'); full.alt = ''; full.draggable = false; full.src = url; ui.board.appendChild(full);
    for (var i = 0; i < N * N; i++) {
      var t = h('button', 'tile' + (i === N * N - 1 ? ' last' : '')), home = pos(i), im = new Image();
      t.type = 'button'; t.dataset.i = i; t.setAttribute('aria-label', 'Piece ' + (i + 1));
      t.style.width = t.style.height = 100 / N + '%';
      im.alt = ''; im.draggable = false; im.src = url; im.style.width = im.style.height = N * 100 + '%'; im.style.left = -home.x * N + '%'; im.style.top = -home.y * N + '%';
      t.appendChild(im); tiles.push(t); cellOf.push(i); ui.board.appendChild(t);
    }
    var last = -1, empty = N * N - 1, steps = N * N * 28;                      /* shuffle by legal moves from the solved picture */
    for (var s = 0; s < steps || isSolved(); s++) {
      var nb = neighbours(empty).filter(function (c) { return c !== last; }), c = nb[Math.floor(MB.rand() * nb.length)];
      swap(c, empty); last = empty; empty = c;
    }
    tiles.forEach(function (_, i) { place(i); });
    requestAnimationFrame(function () { ui.board.classList.remove('nofx'); });
    var b = MB.store.get('mb-puzzle-' + N, ''); ui.best.textContent = b ? 'Best for ' + N + '×' + N + ': ' + b : '';
  }
  function neighbours(c) {
    var r = Math.floor(c / N), q = c % N, a = [];
    if (r > 0) a.push(c - N); if (r < N - 1) a.push(c + N); if (q > 0) a.push(c - 1); if (q < N - 1) a.push(c + 1); return a;
  }
  function swap(a, b) { var t = cellOf[a]; cellOf[a] = cellOf[b]; cellOf[b] = t; }
  function emptyCell() { return cellOf.indexOf(N * N - 1); }
  function isSolved() { return cellOf.every(function (t, c) { return t === c; }); }

  function slideTo(cell) {                      /* move the piece at "cell" (and any pieces in the way) toward the gap */
    if (solved || cell < 0) return;
    var e = emptyCell(); if (cell === e) return;
    var sameRow = Math.floor(cell / N) === Math.floor(e / N), sameCol = cell % N === e % N; if (!sameRow && !sameCol) return;
    var step = sameRow ? (cell < e ? 1 : -1) : (cell < e ? N : -N), path = [];
    for (var c = e; c !== cell; c -= step) path.push(c);                        /* gap travels toward the piece */
    path.forEach(function (c) { swap(c, c - step); });
    path.forEach(function (c) { place(cellOf[c]); }); path.push(cell); place(cellOf[cell]);
    moves++; ui.moves.textContent = moves; MB.sfx('slide', moves);
    if (!started) { started = true; timer = setInterval(function () { time++; ui.time.textContent = fmt(time); }, 1000); }
    if (isSolved()) finish();
  }
  function key(k) {                             /* an arrow moves the piece that sits on the far side of the gap into it */
    var e = emptyCell(), r = Math.floor(e / N), q = e % N, c = -1;
    if (k === 'ArrowLeft' && q < N - 1) c = e + 1; else if (k === 'ArrowRight' && q > 0) c = e - 1;
    else if (k === 'ArrowUp' && r < N - 1) c = e + N; else if (k === 'ArrowDown' && r > 0) c = e - N;
    if (c >= 0) slideTo(c);
  }
  function finish() {
    solved = true; clearInterval(timer); ui.board.classList.add('solved'); MB.sfx('win'); MB.effects.confetti(); MB.ui.buzz(40);
    var prev = MB.store.get('mb-puzzle-' + N, ''), txt = moves + ' moves · ' + fmt(time);
    var pm = prev ? parseInt(prev, 10) : 1e9; if (moves < pm) MB.store.set('mb-puzzle-' + N, txt);
    later(function () {
      var w = h('div', 'gwin'), card = h('div', 'paper'); w.style.cssText = 'position:absolute;inset:0';
      card.appendChild(h('span', 'star', '🧩')); card.appendChild(h('h2', null, G.win)); card.appendChild(h('p', null, txt));
      if (moves < pm) card.appendChild(h('p', 'note', MB.text.games.match.best));
      var row = h('div', 'grow'), a = h('button', 'btn primary', G.again), n = h('button', 'btn', 'Another photo'); a.type = n.type = 'button';
      a.onclick = function () { w.remove(); MB.sfx('shuffle'); build(); }; n.onclick = function () { w.remove(); MB.sfx('paper'); setPhoto(MB.pick(MB.photos)); };
      row.appendChild(a); row.appendChild(n); card.appendChild(row); w.appendChild(card); ui.frame.appendChild(w); a.focus();
    }, 900);
  }
  MB.pages.puzzle = { mount: mount, unmount: unmount };
})();
