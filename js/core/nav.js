/* ============================================================================
   core/nav.js  -  the paper index tabs at the top of every page, plus quick tools
   Pages come from MB.config.pages. Put <div id="nav"></div> on a page and it appears.
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, h = MB.h, C = MB.config, S = MB.state, built = [];

  function tool(label, icon, on) { var b = h('button', 'ib', icon); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.onclick = on; return b; }
  function build(el, current) {
    el = el || $('#nav'); if (!el) return;
    current = current || document.body.dataset.page || 'gallery';
    el.className = 'topnav'; el.replaceChildren();
    var brand = h('a', 'brand'); brand.href = C.pages[0].href; brand.dataset.page = 'gallery'; brand.innerHTML = 'MyBad_<b>🍀</b>';
    var tabs = h('nav', 'pgtabs'); tabs.setAttribute('aria-label', 'Pages');
    C.pages.forEach(function (p) {
      var a = h('a', 'pgtab'); a.href = p.href; a.dataset.page = p.id; a.innerHTML = '<span aria-hidden="true">' + p.icon + '</span>' + p.title;
      if (p.id === current) a.setAttribute('aria-current', 'page'); tabs.appendChild(a);
    });
    var tools = h('div', 'navtools');
    var snd = tool('Sound', '🔊', function () { MB.settings.toggleSound(); });
    var mus = tool('Background music', '♪', function () { MB.settings.toggleMusic(); });
    var thm = tool('Light or dark paper', '◐', function () { MB.theme.toggle(); });
    var set = tool('Settings', '⚙', function () { MB.settings.open(); });
    [snd, mus, thm, set].forEach(function (b) { tools.appendChild(b); });
    el.appendChild(brand); el.appendChild(tabs); el.appendChild(tools);
    function sync() { snd.textContent = S.sound ? '🔊' : '🔇'; snd.setAttribute('aria-pressed', String(S.sound)); mus.setAttribute('aria-pressed', String(!!MB.settings.get('music'))); }
    MB.bus.on('sound', sync); MB.bus.on('setting', sync); sync();
    if (built.indexOf(el) < 0) {
      built.push(el);
      el.addEventListener('click', function (e) {
        var a = e.target.closest('[data-page]'); if (!a) return;
        MB.sfx('tick');
        if (MB.router) { e.preventDefault(); MB.router.go(a.dataset.page); }   /* the one-file preview opens pages in place */
      });
    }
  }
  MB.nav = { build: build };
})();
