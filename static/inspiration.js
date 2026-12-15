// The Inspiration page shows every photograph in the admin's Photo gallery, so
// adding a room photo there adds it here. (A photo can be kept off this page
// with its "Show on the Inspiration page" tick box.) The pictures baked into
// the page stay underneath, and are all there is if the gallery cannot be read.
(function () {
  var cfg = window.ARMERA;
  var wall = document.getElementById('inspiration-wall');
  if (!cfg || !wall) return;
  fetch(cfg.dataUrl + '/rest/v1/site_content?key=eq.gallery&select=data')
    .then(function (r) { return r.json(); }).then(function (rows) {
      var shots = (rows && rows[0] && rows[0].data) || [];
      if (!Array.isArray(shots)) return;
      var have = {};
      Array.prototype.forEach.call(wall.querySelectorAll('img'), function (im) { have[im.getAttribute('src')] = true; });
      var first = wall.firstChild;
      shots.filter(function (g) { return g && g.file && g.inspiration !== false; }).forEach(function (g) {
        var url = cfg.assets + '/gallery/' + String(g.file).split('/').map(encodeURIComponent).join('/');
        if (have[url]) return;
        var fig = document.createElement('figure');
        var im = document.createElement('img');
        im.src = url;
        im.setAttribute('data-full', url);
        im.alt = g.caption || 'ARMERA bathroom inspiration';
        im.loading = 'lazy';
        fig.appendChild(im);
        wall.insertBefore(fig, first);       // the gallery comes first, in the order set in the admin
      });
    }).catch(function () { /* the baked-in pictures remain */ });
})();
