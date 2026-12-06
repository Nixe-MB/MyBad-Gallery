/* ============================================================================
   pages/match.js  -  Memory Match
   Flip two cards at a time; every round deals different photos. Three sizes, a peek, personal bests.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, $$ = MB.$$, h = MB.h, G = MB.text.games.match;
  var LEVELS = [{ id: 'easy', n: 'Easy', pairs: 6, cols: 4 }, { id: 'medium', n: 'Medium', pairs: 8, cols: 4 }, { id: 'hard', n: 'Hard', pairs: 12, cols: 6 }];
  var root, ui, g, timer = 0, waits = [];

  function fmt(t) { return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
  function later(fn, ms) { waits.push(setTimeout(fn, ms)); }
  function bestOf(l) { try { return JSON.parse(MB.store.get('mb-match-' + l.id, 'null')); } catch (e) { return null; } }

  function mount(r) {
    root = r; root.replaceChildren(); ui = {};
    var sec = h('section', 'game match');
    var head = h('header', 'ghead'); head.appendChild(h('h1', null, G.title)); head.appendChild(h('p', 'note', G.sub));
    var bar = h('div', 'gbar'), lv = h('div', 'grow'), stats = h('div', 'gstats');
    LEVELS.forEach(function (l) { var b = h('button', 'chip', l.n); b.type = 'button'; b.dataset.l = l.id; b.onclick = function () { MB.store.set('mb-match-lv', l.id); start(l); MB.sfx('tick'); }; lv.appendChild(b); });
    var peek = h('button', 'btn', G.peek), again = h('button', 'btn primary', G.again); peek.type = again.type = 'button';
    peek.onclick = doPeek; again.onclick = function () { start(g.lv); MB.sfx('paper'); };
    ['moves', 'time', 'pairs'].forEach(function (k) { var s = h('span'); s.appendChild(document.createTextNode(G[k] + ' ')); ui[k] = h('b', null, '0'); s.appendChild(ui[k]); stats.appendChild(s); });
    bar.appendChild(lv); bar.appendChild(peek); bar.appendChild(again); bar.appendChild(stats);
    ui.wrap = h('div', 'paper'); ui.board = h('div', 'mboard'); ui.wrap.appendChild(ui.board); ui.wrap.style.position = 'relative';
    ui.best = h('p', 'gbest');
    sec.appendChild(head); sec.appendChild(bar); sec.appendChild(ui.wrap); sec.appendChild(ui.best); root.appendChild(sec);
    ui.board.addEventListener('click', function (e) { var c = e.target.closest('.mcard'); if (c) flip(c); });
    ui.board.addEventListener('keydown', function (e) { var c = e.target.closest && e.target.closest('.mcard'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(c); } });
    ui.peek = peek;
    var saved = MB.store.get('mb-match-lv', 'easy');
    start(LEVELS.filter(function (l) { return l.id === saved; })[0] || LEVELS[0]);
  }
  function unmount() { clearInterval(timer); waits.forEach(clearTimeout); waits = []; if (root) root.replaceChildren(); g = null; }

  function start(lv) {
    clearInterval(timer); waits.forEach(clearTimeout); waits = [];
    var old = $('.gwin', ui.wrap); if (old) old.remove();
    $$('.chip', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.l === lv.id)); });
    var pool = MB.shuffleArray(MB.photos).slice(0, lv.pairs), deck = MB.shuffleArray(pool.concat(pool));
    g = { lv: lv, moves: 0, time: 0, found: 0, first: null, lock: false, started: false, peeked: false, cards: [] };
    ui.board.replaceChildren();
    ui.board.style.setProperty('--cols', innerWidth < 640 ? Math.min(lv.cols, 4) : lv.cols);
    deck.forEach(function (p, i) {
      var c = h('div', 'mcard'); c.setAttribute('role', 'button'); c.tabIndex = 0; c.style.setProperty('--r', MB.rnd(-2, 2).toFixed(2) + 'deg'); c.style.setProperty('--i', i);
      c.setAttribute('aria-label', 'Card ' + (i + 1));
      c.innerHTML = '<span class="mflip"><span class="mface mback"></span><span class="mface mfront"><img alt=""><span class="mcap"></span></span></span>';
      $('.mfront', c).style.setProperty('--pc', 'var(--p' + Math.floor(MB.rnd(0, 12)) + ')');
      $('.mcap', c).textContent = p.cap; var img = $('img', c); img.draggable = false;
      MB.images.thumbOf(p).then(function (u) { img.src = u; }).catch(function () {});
      c._p = p; g.cards.push(c); ui.board.appendChild(c);
    });
    ui.moves.textContent = '0'; ui.time.textContent = '0:00'; ui.pairs.textContent = '0/' + lv.pairs; ui.peek.disabled = false;
    var b = bestOf(lv); ui.best.textContent = b ? 'Best on ' + lv.n + ': ' + b.moves + ' moves in ' + fmt(b.time) : '';
  }

  function flip(c) {
    if (!g || g.lock || c.classList.contains('up') || c.classList.contains('done')) return;
    if (!g.started) { g.started = true; timer = setInterval(function () { g.time++; ui.time.textContent = fmt(g.time); }, 1000); }
    c.classList.add('up'); c.setAttribute('aria-label', c._p.cap); MB.sfx('flip', g.cards.indexOf(c));
    if (!g.first) { g.first = c; return; }
    var a = g.first; g.first = null; g.moves++; ui.moves.textContent = g.moves; g.lock = true;
    if (a._p.id === c._p.id) {
      later(function () {
        [a, c].forEach(function (x) { x.classList.add('done'); });
        g.found++; ui.pairs.textContent = g.found + '/' + g.lv.pairs; MB.sfx('match', g.found); MB.ui.buzz(12);
        var r = c.getBoundingClientRect(); MB.effects.burst(r.left + r.width / 2, r.top + r.height / 2);
        g.lock = false; if (g.found === g.lv.pairs) win();
      }, 420);
    } else {
      later(function () { a.classList.add('shake'); c.classList.add('shake'); MB.sfx('miss'); }, 380);
      later(function () {
        [a, c].forEach(function (x) { x.classList.remove('up', 'shake'); x.setAttribute('aria-label', 'Card'); });
        g.lock = false;
      }, 1000);
    }
  }
  function doPeek() {                           /* once per round: every card shows for a moment */
    if (!g || g.peeked || g.lock) return; g.peeked = true; g.lock = true; ui.peek.disabled = true; MB.sfx('shuffle');
    g.cards.forEach(function (c) { c.classList.add('peek'); });
    later(function () { g.cards.forEach(function (c) { c.classList.remove('peek'); }); g.lock = false; }, 1500);
  }
  function win() {
    clearInterval(timer); MB.sfx('win'); MB.effects.confetti(); MB.ui.buzz(40);
    var best = bestOf(g.lv), isBest = !best || g.moves < best.moves || (g.moves === best.moves && g.time < best.time);
    if (isBest) MB.store.set('mb-match-' + g.lv.id, JSON.stringify({ moves: g.moves, time: g.time }));
    var w = h('div', 'gwin'), card = h('div', 'paper');
    card.appendChild(h('span', 'star', '🍀')); card.appendChild(h('h2', null, G.win));
    card.appendChild(h('p', null, g.moves + ' moves · ' + fmt(g.time))); if (isBest) card.appendChild(h('p', 'note', G.best));
    var row = h('div', 'grow'), a = h('button', 'btn primary', G.again), nx = LEVELS[Math.min(LEVELS.indexOf(g.lv) + 1, LEVELS.length - 1)], lv = g.lv;
    a.type = 'button'; a.onclick = function () { start(lv); MB.sfx('paper'); }; row.appendChild(a);
    if (nx !== lv) { var n = h('button', 'btn', 'Try ' + nx.n); n.type = 'button'; n.onclick = function () { MB.store.set('mb-match-lv', nx.id); start(nx); MB.sfx('paper'); }; row.appendChild(n); }
    card.appendChild(row); w.appendChild(card); ui.wrap.appendChild(w); $('button', w).focus();
  }
  MB.pages.match = { mount: mount, unmount: unmount };
})();
