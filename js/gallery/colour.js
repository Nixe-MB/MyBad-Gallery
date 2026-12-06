/* ============================================================================
   colour.js  -  finds the colours of a photo (all in the browser, no API)
   MB.colour.of(img)         -> Promise of { avg, palette:[hex x5], h, s, l }  (or null when the browser blocks it)
   MB.colour.sortKeys(prints) -> works out a rainbow position for every print (used by "Colour order")
   Note: browsers keep local files private, so this needs the site to be online (or the one-file preview).
   ============================================================================ */
(function () {
  'use strict';
  var MB = window.MB, cache = new Map();
  function sample(url) {
    return new Promise(function (res) {
      var i = new Image(); i.decoding = 'async';
      i.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = c.height = 32;
          var x = c.getContext('2d', { willReadFrequently: true }); if (!x) return res(null);
          x.drawImage(i, 0, 0, 32, 32); res(x.getImageData(0, 0, 32, 32).data);
        } catch (e) { res(null); }
      };
      i.onerror = function () { res(null); };
      setTimeout(function () { res(null); }, 12000);   /* never wait forever */
      i.src = url;
    });
  }
  function hex(r, g, b) { return '#' + [r, g, b].map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, h = 0, d = mx - mn;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function analyse(d) {
    var n = d.length / 4, r = 0, g = 0, b = 0, buckets = {}, i;
    for (i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1]; b += d[i + 2];
      var k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4), o = buckets[k] || (buckets[k] = { n: 0, r: 0, g: 0, b: 0 });
      o.n++; o.r += d[i]; o.g += d[i + 1]; o.b += d[i + 2];
    }
    var list = Object.keys(buckets).map(function (k) { return buckets[k]; }).sort(function (a, b) { return b.n - a.n; }), pal = [];
    list.forEach(function (o) {
      if (pal.length >= 5) return;
      var c = [o.r / o.n, o.g / o.n, o.b / o.n];
      if (pal.every(function (p) { return Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) > 90; })) pal.push(c);
    });
    var avg = [r / n, g / n, b / n], hsl = toHsl(avg);
    return { avg: 'rgb(' + avg.map(Math.round).join(',') + ')', palette: pal.map(function (c) { return hex(c[0], c[1], c[2]); }), h: hsl[0], s: hsl[1], l: hsl[2] };
  }
  MB.colour = {
    of: function (img) {
      var p = img.closest && img.closest('.print'), id = p ? p.dataset.id : img.src;
      if (!cache.has(id)) cache.set(id, MB.images.thumb(img).then(sample).then(function (d) { return d ? analyse(d) : null; }).catch(function () { return null; }));
      return cache.get(id);
    },
    sortKeys: function (prints) {               /* greys go last, colours run around the rainbow */
      return Promise.all(prints.map(function (f) {
        return MB.colour.of(f.querySelector('img')).then(function (c) { f._ck = c ? (c.s < .14 ? 2000 + c.l * 100 : (c.h + 20) % 360) : null; });
      })).then(function () { return prints.every(function (f) { return f._ck != null; }); });
    }
  };
})();
