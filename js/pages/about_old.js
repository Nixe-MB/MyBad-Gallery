/* about.js  -  the small amount of script the About page needs: saved theme, sound switch, drifting bits */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$, root = document.documentElement;
  if (MB.state.calm) root.classList.add('calm');
  MB.effects.drift();
  var b = $('#themeBtn');
  function isDark() { var t = root.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function label() { b.textContent = isDark() ? MB.text.labels.themeLight : MB.text.labels.themeDark; }
  b.onclick = function () { var t = isDark() ? 'light' : 'dark'; root.dataset.theme = t; MB.store.set('pg-theme', t); label(); MB.sfx('toggle'); };
  label();
  /* optional "say hello" form: shows only when a Formspree-style link is set in config.js */
  var form = $('#hello'), endpoint = MB.config.contact && MB.config.contact.endpoint;
  if (form && endpoint) {
    form.hidden = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = $('.hellostatus', form), data = new FormData(form);
      if (data.get('_gotcha')) return;
      status.textContent = MB.text.contact.sending;
      fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name') || '', message: data.get('message') || '' }) })
        .then(function (r) { if (!r.ok) throw 0; form.reset(); status.textContent = MB.text.contact.thanks; MB.sfx('spark'); })
        .catch(function () { status.textContent = MB.text.contact.fail; });
    });
  }
})();
