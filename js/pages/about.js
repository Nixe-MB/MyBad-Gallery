/* pages/about.js  -  the About page's only script: the optional "say hello" form.
   It shows only when a Formspree-style link is set in config.js (contact.endpoint). */
(function () {
  'use strict';
  var MB = window.MB, $ = MB.$;
  var form = $('#hello'), endpoint = MB.config.contact && MB.config.contact.endpoint;
  if (!form || !endpoint) return;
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
})();
