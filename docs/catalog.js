// Renders the /products tree from the live catalogue (the armera-api Worker).
// Content is editable in the admin area; changes appear here without a rebuild.
(function () {
  var cfg = window.ARMERA;
  var root = document.getElementById('catalog');
  if (!root || !cfg) return;

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  // Addresses are built from names held in the catalogue. Each is encoded
  // piece by piece, so a name can only ever be a name: it cannot close the
  // attribute or the url('…') it sits in and start something else.
  var seg = function (s) {
    return encodeURIComponent(String(s == null ? '' : s)).replace(/['()]/g, function (c) {
      return '%' + c.charCodeAt(0).toString(16).toUpperCase();
    });
  };
  var filePath = function (f) { return String(f == null ? '' : f).split('/').map(seg).join('/'); };
  var u = function (p) { return (cfg.base || '') + p.split('/').map(seg).join('/'); };
  var money = function (n) { return '£' + Number(n).toLocaleString('en-GB'); };
  var prodImg = function (f) { return cfg.assets + '/products/' + filePath(f); };
  var swatchImg = function (f) { return cfg.assets + '/swatches/' + filePath(f); };
  var lifeImg = function (f) { return cfg.assets + '/lifestyle/' + filePath(String(f == null ? '' : f).replace(/\.png$/, '.jpg')); };

  function spread(p) {
    var prices = p.variants.map(function (v) { return v.price; });
    var min = Math.min.apply(null, prices), max = Math.max.apply(null, prices);
    return { min: min, max: max, single: min === max };
  }
  function fromLabel(p) {
    var s = spread(p);
    return s.single ? money(s.min) : 'From ' + money(s.min);
  }
  function mainImage(p) {
    // The tile photo, if one has been chosen. Otherwise fall back through the
    // colour photos to the first option's photo, so a product added in the
    // admin shows something rather than a blank tile.
    if (p.image) return p.image;
    if (p.imagesByCode) {
      var codes = Object.keys(p.imagesByCode);
      for (var i = 0; i < codes.length; i++) if (p.imagesByCode[codes[i]]) return p.imagesByCode[codes[i]];
    }
    var vs = p.variants || [];
    for (var j = 0; j < vs.length; j++) if (vs[j].image) return vs[j].image;
    return null;
  }
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  function prodImgSafe(f) { return f ? prodImg(f) : BLANK; }
  // The name a crop is saved under: folder and file, e.g. "products/sku-at-620.jpg".
  var cropKey = function (f) { return f ? 'products/' + f : ''; };
  // An <img> for a product photo in a frame of a given shape; the chosen crop
  // (if any) is applied by armeraFocus once the page has drawn.
  function prodPic(f, frame, alt, extra) {
    return '<img src="' + prodImgSafe(f) + '"' + (f ? ' data-img="' + esc(cropKey(f)) + '" data-frame="' + frame + '"' : '') +
      ' alt="' + esc(alt || '') + '"' + (extra || '') + '>';
  }
  function codeImage(p, code) { return (p.imagesByCode && p.imagesByCode[code]) || mainImage(p); }
  // Each variant carries its own photo; fall back through colour code then product.
  function variantImage(p, v) {
    return v.image || (v.code && p.imagesByCode && p.imagesByCode[v.code]) || mainImage(p);
  }
  // Generic finish swatches for brassware and accessories.
  function finishSwatch(name) {
    var f = String(name || '').toLowerCase();
    if (/matt\s*white/.test(f)) return 'metal-matt-white.png';
    if (/matt\s*black/.test(f)) return 'metal-matt-black.png';
    if (/brushed\s*black/.test(f)) return 'metal-brushed-black.png';
    if (/brushed\s*gold|^gold/.test(f)) return 'metal-brushed-gold.png';
    if (/stainless/.test(f)) return 'metal-brushed-stainless.png';
    if (/chrome/.test(f)) return 'metal-chrome.png';
    if (/white/.test(f)) return 'finish-white.png';
    return null;
  }
  // Swatches suit finishes, not sizes or tap-hole options. Where a product
  // repeats a finish (a valve in four finishes across three outlet counts),
  // show each finish once, pointing at its first option.
  function finishSwatches(p) {
    if (p.variants.length < 2) return null;
    var seen = {}, out = [];
    for (var i = 0; i < p.variants.length; i++) {
      var file = finishSwatch(p.variants[i].finish);
      if (!file) return null;                 // a size or fitting option, not a finish
      if (!seen[file]) {
        seen[file] = true;
        out.push({ file: file, index: i, name: p.variants[i].finish });
      }
    }
    return (out.length >= 2 && out.length <= 6) ? out : null;
  }

  // Do the variants actually differ visually? (drives the picker's thumbnails)
  function variantsDiffer(p) {
    var seen = {}, n = 0;
    p.variants.forEach(function (v) {
      var f = variantImage(p, v);
      if (f && !seen[f]) { seen[f] = 1; n++; }
    });
    return n > 1;
  }

  // Only water-using products carry the WRAS line.
  function isWaterUsing(cat, range, p) {
    if (['taps', 'thermostatic-valves', 'showering', 'wcs'].indexOf(cat.slug) !== -1) return true;
    if (cat.slug === 'concealed-cisterns-and-flush-plates') return range.slug === 'concealed-cisterns';
    if (cat.slug === 'wastes') return /filler/.test(p.slug) || /filler/i.test(p.name);
    return false;
  }
  function guaranteeLine(cat, range) {
    if (cat.slug === 'furniture-and-basins') {
      if (/basins|slabs|counter-top/.test(range.slug)) {
        return /slabs/.test(range.slug) ? 'Quality guaranteed' : '25 year guarantee when registered';
      }
      return '10 year guarantee when registered';
    }
    var map = {
      'wcs': '25 year guarantee when registered',
      'concealed-cisterns-and-flush-plates': '5 year guarantee when registered',
      'taps': '15 year guarantee when registered',
      'wastes': '15 year guarantee when registered',
      'thermostatic-valves': '15 year guarantee when registered',
      'showering': '15 year guarantee when registered'
    };
    if (cat.slug === 'accessories-and-mirrors') {
      return range.slug === 'scene'
        ? '5 year guarantee when registered (2 years on electrical components)'
        : '15 year guarantee when registered';
    }
    return map[cat.slug] || 'Quality guaranteed';
  }

  function crumbs(items) {
    return '<nav class="crumbs" aria-label="Breadcrumb">' + items.map(function (c, i) {
      return i === items.length - 1
        ? '<em>' + esc(c.label) + '</em>'
        : '<a href="' + u(c.href) + '">' + esc(c.label) + '</a><span class="sep">/</span>';
    }).join('') + '</nav>';
  }

  // Furniture colours can have a sample posted out.
  function swatchLink(cat, range) {
    if (cat.slug !== 'furniture-and-basins') return '';
    if (!range.swatches || !range.swatches.some(function (s) { return s && s.img; })) return '';
    return '<p class="swatch-order"><a href="' + u('/order-swatch/') + '?range=' + seg(range.slug) + '">Order a colour swatch</a></p>';
  }

  // A note that names another product by its order code ("requires an ARMERA
  // DOCK TH.310") links that code to the product's page. The code is matched
  // against every option's order code, in full or by its leading parts; where
  // the same product sits in several ranges, the one in this range is used,
  // and a code that could mean two different products is left as plain text.
  var CODES = null, BYKEY = {};
  function indexCodes(cats) {
    CODES = {}; BYKEY = {};
    cats.forEach(function (c) {
      c.ranges.forEach(function (rg) {
        rg.products.forEach(function (x) {
          BYKEY[c.slug + '/' + rg.slug + '/' + x.slug] = { cat: c, rng: rg, p: x };
          var seen = {};
          x.variants.forEach(function (v) {
            var parts = String(v.sku || '').toUpperCase().split('.');
            for (var n = parts.length; n >= 2; n--) {
              var code = parts.slice(0, n).join('.');
              if (seen[code]) continue;
              seen[code] = true;
              (CODES[code] = CODES[code] || []).push({ cat: c, rng: rg, p: x });
            }
          });
        });
      });
    });
  }
  function linkCodes(text, cat, range, self) {
    var safe = esc(text);
    if (!CODES) return safe;
    var own = (self && self.codeLinks && typeof self.codeLinks === 'object') ? self.codeLinks : {};
    var linkTo = function (pick, code) {
      return '<a class="code-link" href="' + u('/products/' + pick.cat.slug + '/' + pick.rng.slug + '/' + pick.p.slug + '/') +
        '" title="' + esc(pick.p.name) + '">' + code + '</a>';
    };
    return safe.replace(/\b[A-Z]{2}\.\d{3}(?:\.[0-9A-Z]+)*\b/g, function (code) {
      // a choice made in the admin for this product: a chosen page, or no link at all
      if (Object.prototype.hasOwnProperty.call(own, code)) {
        if (own[code] === false) return code;
        if (BYKEY[own[code]]) return linkTo(BYKEY[own[code]], code);
      }
      var hits = (CODES[code] || []).filter(function (h) { return h.p !== self; });
      if (!hits.length) return code;
      var slugs = {};
      hits.forEach(function (h) { slugs[h.p.slug] = true; });
      if (Object.keys(slugs).length > 1) return code;            // ambiguous: say nothing rather than guess
      var pick = hits.filter(function (h) { return h.rng === range; })[0] ||
                 hits.filter(function (h) { return h.cat === cat; })[0] || hits[0];
      return linkTo(pick, code);
    });
  }

  /* ---------- views ---------- */
  function productsIndex(cats) {
    document.title = 'Products — ARMERA';
    return crumbs([{ label: 'Home', href: '/' }, { label: 'Products' }]) +
      '<section class="pad--tight">' +
      '<span class="eyebrow">The collection</span>' +
      '<h1 style="max-width:16ch;margin:14px 0 18px">Products</h1>' +
      '<p class="lede" style="max-width:60ch">A coordinated collection of furniture, ceramics, brassware, showering and accessories, designed to work together across the room.</p>' +
      '</section><section class="pad--tight"><div class="grid grid--2">' +
      cats.map(function (c) {
        return '<a class="tile" href="' + u('/products/' + c.slug + '/') + '">' +
          '<div class="frame"><img data-frame="tile" src="' + lifeImg(c.hero.img) + '" data-img="' + esc(c.hero.img) + '" alt="' + esc(c.name) + '" loading="lazy"></div>' +
          '<div class="meta"><div class="name">' + esc(c.name) + '</div>' +
          '<div class="sub">' + c.ranges.map(function (r) { return esc(r.name); }).join(' · ') + '</div>' +
          '<span class="cue">View</span></div></a>';
      }).join('') + '</div></section>';
  }

  function categoryView(cat) {
    document.title = cat.name + ' — ARMERA';
    return crumbs([{ label: 'Home', href: '/' }, { label: 'Products', href: '/products/' }, { label: cat.name }]) +
      '<section class="pad--tight">' +
      '<span class="eyebrow">The collection</span>' +
      '<h1 style="margin:14px 0 0">' + esc(cat.name) + '</h1>' +
      '</section><section class="pad--tight"><div class="grid grid--3">' +
      cat.ranges.map(function (r) {
        return '<a class="tile" href="' + u('/products/' + cat.slug + '/' + r.slug + '/') + '">' +
          '<div class="frame"><img data-frame="tile" src="' + lifeImg(r.hero.img) + '" data-img="' + esc(r.hero.img) + '" alt="' + esc(r.hero.caption || r.name) + '" loading="lazy"></div>' +
          '<div class="meta"><div class="name">' + esc(r.title) + '</div>' +
          '<div class="sub">' + esc(r.tagline) + '</div>' +
          '<span class="cue">View range</span></div></a>';
      }).join('') + '</div></section>';
  }

  function rangeView(cat, range) {
    document.title = range.title + ' — ' + cat.name + ' — ARMERA';
    var swatches = '';
    var features = (range.features && range.features.length)
      ? '<div style="margin-top:28px"><span class="eyebrow">In the detail</span><ul style="list-style:none;margin-top:16px">' +
        range.features.map(function (f) {
          return '<li style="padding:9px 0;border-bottom:1px solid var(--line);font-size:14.5px;color:var(--ink-soft)">' + esc(f) + '</li>';
        }).join('') + '</ul></div>' : '';
    if (range.swatches && range.swatches.length) {
      swatches = '<div><span class="eyebrow" style="margin-bottom:16px">Colours</span><div class="swatches" style="margin-top:16px">' +
        range.swatches.map(function (s) {
          var chip = s.img ? '<div class="chip" style="background-image:url(\'' + swatchImg(s.img) + '\')"></div>' : '<div class="chip chip--plain"></div>';
          return '<div class="swatch">' + chip + '<p>' + esc(s.name) + '</p></div>';
        }).join('') + '</div></div>' + features;
    } else {
      swatches = features.replace('margin-top:28px', 'margin-top:0');
    }

    return crumbs([{ label: 'Home', href: '/' }, { label: 'Products', href: '/products/' }, { label: cat.name, href: '/products/' + cat.slug + '/' }, { label: range.name }]) +
      '<figure class="range-hero' + (range.hero.video ? ' range-hero--film' : '') + '">' + (range.hero.video
        // A film as the banner: it starts by itself, silently (browsers only
        // allow that without sound), with a button to turn the sound on.
        ? '<video class="range-film" autoplay muted loop playsinline preload="metadata" poster="' + lifeImg(range.hero.img) + '" src="' +
          cfg.assets + '/videos/' + filePath(range.hero.video) + '" aria-label="' + esc(range.hero.caption || range.name) + '"></video>' +
          '<button type="button" class="film-sound" aria-pressed="false">Sound on</button>'
        : '<img data-frame="banner" src="' + lifeImg(range.hero.img) + '" data-img="' + esc(range.hero.img) + '" alt="' + esc(range.hero.caption || range.name) + '">') +
      // the caption describes the photograph, so it is not laid over a film
      (range.hero.caption && !range.hero.video ? '<figcaption>' + esc(range.hero.caption) + '</figcaption>' : '') + '</figure>' +
      '<section class="pad--tight"><div class="range-intro"><div>' +
      '<span class="eyebrow">' + esc(cat.name) + '</span>' +
      '<h1 style="margin:14px 0 18px">' + esc(range.title) + '</h1>' +
      '<p class="lede" style="max-width:48ch">' + esc(range.tagline) + '</p></div>' +
      '<div>' + swatches + swatchLink(cat, range) + '</div></div></section>' +
      '<section class="pad--tight"><div class="grid grid--3">' +
      range.products.map(function (p) {
        return '<a class="tile" href="' + u('/products/' + cat.slug + '/' + range.slug + '/' + p.slug + '/') + '">' +
          '<div class="frame cutout">' + prodPic(mainImage(p), 'card', p.name, ' loading="lazy"') + '</div>' +
          '<div class="meta"><div class="name">' + esc(p.name) + '</div>' +
          (p.dims ? '<div class="sub">' + esc(p.dims) + (/x/.test(p.dims) ? ' mm' : '') + '</div>' : '') +
          '<div class="pricefrom">' + fromLabel(p) + ' <span class="small">RRP</span></div>' +
          '<span class="cue">View details</span></div></a>';
      }).join('') + '</div>' +
      (range.footnote ? '<p class="small" style="margin-top:38px;max-width:90ch">' + linkCodes(range.footnote, cat, range, null) + '</p>' : '') +
      '</section>';
  }

  function productView(cat, range, p) {
    document.title = p.name + ' — ' + range.title + ' — ARMERA';
    var hasColours = !!(range.swatches && range.swatches.length && p.variants[0].code);
    var heroImg = variantImage(p, p.variants[0]);

    // Round swatches: a range's own colours, or generic finish swatches
    var swatchButtons = '';
    if (!hasColours && variantsDiffer(p)) {
      var fs = finishSwatches(p);
      if (fs) {
        swatchButtons = '<div class="variant-swatches"><p class="label">Finish — <b>' + esc(p.variants[0].finish) + '</b></p><div class="row">' +
          fs.map(function (f, n) {
            return '<button type="button" class="' + (n === 0 ? 'on' : '') + '" style="background-image:url(\'' + swatchImg(f.file) + '\')" data-v="' + f.index + '" aria-label="' + esc(f.name) + '" title="' + esc(f.name) + '"></button>';
          }).join('') + '</div></div>';
      }
    }
    if (hasColours) {
      swatchButtons = '<div class="variant-swatches"><p class="label">Colour — <b>' + esc(p.variants[0].finish) + '</b></p><div class="row">' +
        p.variants.map(function (v, i) {
          var sw = (range.swatches || []).filter(function (x) { return x.code === v.code; })[0];
          var bg = sw && sw.img ? 'background-image:url(\'' + swatchImg(sw.img) + '\')' : 'background:#fff';
          return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" style="' + bg + '" data-v="' + i + '" data-name="' + esc(v.finish) + '" aria-label="' + esc(v.finish) + '"></button>';
        }).join('') + '</div></div>';
    }

    // Pricing table, as before — every row clickable to preview that variation
    var finishCol = hasColours ? 'Colour' : 'Finish / option';
    var table = '<table class="pricing"><caption>Options &amp; pricing</caption>' +
      '<thead><tr><th>Code</th><th>' + finishCol + '</th><th class="price">RRP</th></tr></thead><tbody>' +
      p.variants.map(function (v, i) {
        return '<tr data-v="' + i + '"' + (i === 0 ? ' class="hl"' : '') + (v.code ? ' data-code="' + esc(v.code) + '"' : '') + '>' +
          '<td class="sku">' + esc(v.sku) + '</td><td>' + esc(v.finish) + '</td>' +
          '<td class="price">' + money(v.price) + '</td></tr>';
      }).join('') + '</tbody></table>';

    var gallery = '';
    if (p.gallery && p.gallery.length) {
      gallery = '<div class="thumbs"><button type="button" class="on" data-file="' + esc(heroImg || '') + '"><img src="' + prodImgSafe(heroImg) + '" alt=""></button>' +
        p.gallery.map(function (g) {
          return '<button type="button" data-file="' + esc(g) + '"><img src="' + prodImg(g) + '" alt=""></button>';
        }).join('') + '</div>';
    }

    var notes = [p.note].concat(p.notes || []).filter(Boolean).map(function (n) {
      return '<p class="note">' + linkCodes(n, cat, range, p) + '</p>';
    }).join('');

    var basinNote = '';
    if (p.basinLink) {
      var basinName = p.basinLink === 'in-cabinet-ceramic-basins' ? 'in-cabinet ceramic basins' : 'Reef/Holloway ceramic basins';
      basinNote = '<p class="footnote">Pair with a ceramic basin from the <a href="' + u('/products/furniture-and-basins/' + p.basinLink + '/') + '" style="border-bottom:1px solid var(--line-dark)">' + basinName + '</a> range.</p>';
    }

    var assure = '<div class="assure"><span>' + esc(guaranteeLine(cat, range)) + '</span>' +
      (isWaterUsing(cat, range, p) ? '<span>WRAS compliant</span>' : '') +
      '<span>Available through ARMERA retail partners</span></div>';

    var related = range.products.filter(function (x) { return x.slug !== p.slug; }).slice(0, 4);
    var relatedHtml = related.length ? '<section class="pad--tight"><div class="section-head"><div>' +
      '<span class="eyebrow">More from this range</span>' +
      '<h2 style="font-size:clamp(24px,2.6vw,34px)">' + esc(range.title) + '</h2></div>' +
      '<a class="more" href="' + u('/products/' + cat.slug + '/' + range.slug + '/') + '">View all</a></div>' +
      '<div class="grid grid--4">' + related.map(function (x) {
        return '<a class="tile" href="' + u('/products/' + cat.slug + '/' + range.slug + '/' + x.slug + '/') + '">' +
          '<div class="frame cutout">' + prodPic(mainImage(x), 'card', x.name, ' loading="lazy"') + '</div>' +
          '<div class="meta"><div class="name" style="font-size:16px">' + esc(x.name) + '</div>' +
          '<div class="pricefrom">' + fromLabel(x) + '</div></div></a>';
      }).join('') + '</div></section>' : '';

    return crumbs([{ label: 'Home', href: '/' }, { label: 'Products', href: '/products/' }, { label: cat.name, href: '/products/' + cat.slug + '/' }, { label: range.name, href: '/products/' + cat.slug + '/' + range.slug + '/' }, { label: p.name }]) +
      '<section class="pad--tight pdp-sec"><div class="pdp">' +
      '<div class="stage"><div class="inner">' + prodPic(heroImg, 'stage', range.name + ' ' + p.name) + '</div>' + gallery + '</div>' +
      '<div class="info"><span class="eyebrow">' + esc(range.title) + '</span>' +
      '<h1>' + esc(p.name) + '</h1>' +
      (p.dims ? '<p class="dims">' + esc(p.dims) + (/x/.test(p.dims) ? ' mm' : '') + '</p>' : '') +
      '<p class="from">' + fromLabel(p) + '<span class="inc">RRP inc. VAT</span></p>' +
      swatchButtons + (hasColours ? swatchLink(cat, range) : '') + table + notes + basinNote +
      (p.footnote ? '<p class="footnote">' + linkCodes(p.footnote, cat, range, p) + '</p>' : '') +
      assure + '</div>' +
      '<div id="product-docs"></div></div>' +
      (window.armeraFlow ? window.armeraFlow.block(p.flow) : '') +
      '<div id="product-pairs"></div>' +
      (range.footnote ? '<p class="small" style="margin-top:30px;max-width:90ch">' + esc(range.footnote) + '</p>' : '') +
      '</section>' + relatedHtml;
  }

  // Documents, photo-gallery shots and hand-picked pairings for this product.
  function loadProductDocs(cats, segs, p) {
    var holder = root.querySelector('#product-docs');
    var key = segs[1] + '/' + segs[2] + '/' + p.slug;
    var title = function (n) {
      return n.replace(/\.pdf$/i, '').replace(/^\s*\d+[\s._-]+/, '').replace(/_+/g, ' ').trim();
    };
    var docRow = function (url, label, kind) {
      return '<a class="doc-link" href="' + esc(url) + '" target="_blank" rel="noopener">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>' +
        '<span>' + esc(label) + '</span><span class="kind">' + esc(kind) + '</span></a>';
    };

    // Documents that come straight from the product record
    var docs = [];
    // Built on request from the catalogue as it stands, so it is never stale
    // and a newly added product has one straight away.
    docs.push(docRow(cfg.dataUrl + '/spec/' + segs.slice(1, 4).map(encodeURIComponent).join('/') + '.pdf',
                     'Specification sheet', 'PDF'));
    if (p.drawing) docs.push(docRow(cfg.assets + '/drawings/' + encodeURIComponent(p.drawing), 'Dimensional drawing', 'PDF'));

    function paint() {
      if (!holder) return;
      holder.innerHTML = docs.length
        ? '<div class="prod-docs"><p class="label">Downloads</p>' + docs.join('') + '</div>'
        : '';
    }
    paint();

    fetch(cfg.dataUrl + '/rest/v1/site_content?key=in.(instruction_links,gallery,videos)&select=key,data', {
      headers: {}
    }).then(function (r) { return r.json(); }).then(function (rows) {
      rows = rows || [];
      var links = (rows.filter(function (r) { return r.key === 'instruction_links'; })[0] || {}).data || {};
      var gallery = (rows.filter(function (r) { return r.key === 'gallery'; })[0] || {}).data || [];

      // Listed simply as "Instructions" — the filenames are internal and mean
      // nothing to a customer. Numbered only if a product ever has more than one.
      var sheets = Object.keys(links).filter(function (f) {
        return (links[f] || []).indexOf(key) !== -1;
      }).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
      sheets.forEach(function (f, i) {
        var label = sheets.length > 1 ? 'Instructions ' + (i + 1) : 'Instructions';
        docs.push(docRow(cfg.instructionsUrl + '/' + encodeURIComponent(f), label, 'PDF'));
      });
      // How-to videos ticked for this product in the admin
      var vids = (rows.filter(function (r) { return r.key === 'videos'; })[0] || {}).data || [];
      (Array.isArray(vids) ? vids : []).forEach(function (v) {
        if (!v || (v.products || []).indexOf(key) === -1) return;
        if (!/^https?:\/\//i.test(String(v.url || ''))) return;
        docs.push(docRow(v.url, v.title || 'Video', 'Video'));
      });
      paint();

      // Photo-gallery shots tagged with this product join the image strip
      var shots = (Array.isArray(gallery) ? gallery : []).filter(function (g) {
        return g && g.file && (g.products || []).indexOf(key) !== -1;
      });
      if (shots.length) addGalleryStrip(p, shots);
      addStageArrows();
      wireFilms();
    }).catch(function () {});

    // Hand-picked pairings chosen in the admin
    if (p.goesWith && p.goesWith.length) renderPairs(cats, p);
    addStageArrows();
  }

  // Room photographs tagged with this product join a strip under the photo.
  // They are shown whole — never cropped to the frame — so the product in the
  // room is always fully in view; the frame keeps its shape so nothing on the
  // page moves when you switch between them.
  function addGalleryStrip(p, shots) {
    var stage = root.querySelector('.pdp .stage');
    var stageImg = root.querySelector('.pdp .stage .inner img');
    if (!stage || !stageImg) return;
    var strip = document.createElement('div');
    strip.className = 'gallery-strip';

    var mk = function (getSrc, cropName, isLifestyle, label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.title = label || '';
      if (isLifestyle) b.className = 'portrait';
      var im = document.createElement('img');
      im.src = getSrc(); im.alt = label || '';
      im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(strip.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
        showOnStage(getSrc(), cropName(), !!isLifestyle);
      });
      return b;
    };
    // the first button is whichever product photo is current, so it follows the colour chosen
    var first = mk(function () { return stageImg.getAttribute('data-product-src') || stageImg.src; },
                   function () { return stageImg.getAttribute('data-product-crop') || ''; }, false, 'Product photograph');
    first.classList.add('on', 'product-shot');
    strip.appendChild(first);
    shots.forEach(function (g) {
      var path = 'gallery/' + g.file;
      strip.appendChild(mk(function () { return cfg.assets + '/' + filePath(path); },
                           function () { return path; }, true, g.caption || 'In a bathroom'));
    });
    stage.appendChild(strip);
  }

  // The banner film's sound button, and a nudge for browsers that hold back autoplay.
  function wireBannerFilm() {
    var v = root.querySelector('.range-film'), b = root.querySelector('.film-sound');
    if (!v) return;
    v.muted = true;
    var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; });   // autoplay refused: show the controls
    if (!b) return;
    b.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted) { v.loop = false; v.currentTime = 0; v.play(); }
      b.textContent = v.muted ? 'Sound on' : 'Sound off';
      b.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
    });
    v.addEventListener('ended', function () { v.muted = true; v.loop = true; v.play(); b.textContent = 'Sound on'; b.setAttribute('aria-pressed', 'false'); });
  }

  // A film held on the site itself (not YouTube) plays over the page, so the
  // visitor is not sent away to a bare video tab.
  function wireFilms() {
    Array.prototype.forEach.call(root.querySelectorAll('#product-docs a.doc-link'), function (a) {
      if (a.getAttribute('data-film') || !/\.(mp4|webm|m4v)(\?|$)/i.test(a.getAttribute('href') || '')) return;
      a.setAttribute('data-film', '1');
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var back = document.createElement('div');
        back.className = 'film-back';
        var v = document.createElement('video');
        v.src = a.href; v.controls = true; v.autoplay = true; v.playsInline = true;
        v.setAttribute('playsinline', '');
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'film-x'; x.setAttribute('aria-label', 'Close video'); x.textContent = '×';
        var shut = function () { v.pause(); back.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
        var onKey = function (ev) { if (ev.key === 'Escape') shut(); };
        back.addEventListener('click', function (ev) { if (ev.target === back) shut(); });
        x.addEventListener('click', shut);
        document.addEventListener('keydown', onKey);
        back.appendChild(v); back.appendChild(x);
        document.body.style.overflow = 'hidden';
        document.body.appendChild(back);
      });
    });
  }

  // Arrows either side of the photo, to step through its pictures without
  // aiming at the small thumbnails. Only shown when there is more than one.
  function addStageArrows() {
    var inner = root.querySelector('.pdp .stage .inner');
    if (!inner || inner.querySelector('.stage-arrow')) return;
    var buttons = function () {
      return [].slice.call(root.querySelectorAll('.pdp .gallery-strip button, .pdp .thumbs button'));
    };
    if (buttons().length < 2) return;
    var step = function (by) {
      var list = buttons(), at = 0;
      list.forEach(function (b, i) { if (b.classList.contains('on')) at = i; });
      // two rows of thumbnails can each have one lit; start from the last one lit
      list[(at + by + list.length) % list.length].click();
    };
    [['prev', -1, 'Previous picture', 'M15 5l-7 7 7 7'], ['next', 1, 'Next picture', 'M9 5l7 7-7 7']].forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'stage-arrow stage-arrow--' + a[0];
      b.setAttribute('aria-label', a[2]);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + a[3] + '"/></svg>';
      b.addEventListener('click', function () { step(a[1]); });
      inner.appendChild(b);
    });
  }

  // Put a picture on the product photo frame, with its own crop for that frame.
  function showOnStage(src, crop, isLifestyle) {
    var stageImg = root.querySelector('.pdp .stage .inner img');
    if (!stageImg) return;
    stageImg.classList.toggle('lifestyle', !!isLifestyle);
    if (crop) { stageImg.setAttribute('data-img', crop); stageImg.setAttribute('data-frame', 'stage'); }
    else stageImg.removeAttribute('data-img');
    stageImg.style.transform = ''; stageImg.style.transformOrigin = '';
    var pre = new Image();
    pre.onload = function () {
      stageImg.src = src;
      if (window.armeraFocus) window.armeraFocus(stageImg.parentNode);
    };
    pre.src = src;
  }

  // "Complete the look": the products chosen in the admin to go with this one.
  // A name, a picture and a link — prices and codes are on each product's own page.
  function renderPairs(cats, p) {
    var holder = root.querySelector('#product-pairs');
    if (!holder) return;
    var byKey = {};
    cats.forEach(function (c) {
      (c.ranges || []).forEach(function (rg) {
        (rg.products || []).forEach(function (x) {
          byKey[c.slug + '/' + rg.slug + '/' + x.slug] = { cat: c, rng: rg, p: x };
        });
      });
    });
    var picks = (p.goesWith || []).map(function (k) { return byKey[k]; }).filter(Boolean);
    if (!picks.length) return;
    holder.innerHTML = '<div class="pairs"><span class="eyebrow">Complete the look</span>' +
      '<h3 style="margin-top:12px">Looks good with</h3>' +
      '<div class="pair-list">' + picks.map(function (o) {
        return '<a class="pair" href="' + u('/products/' + o.cat.slug + '/' + o.rng.slug + '/' + o.p.slug + '/') + '">' +
          '<span class="pair-pic">' + prodPic(mainImage(o.p), 'card', '', ' loading="lazy"') + '</span>' +
          '<span class="pair-txt"><span class="pair-range">' + esc(o.rng.title || o.rng.name) + '</span>' +
          '<span class="pair-name">' + esc(o.p.name) + '</span></span></a>';
      }).join('') + '</div></div>';
    if (window.armeraFocus) window.armeraFocus(holder);
  }

  function notFound() {
    document.title = 'Page not found — ARMERA';
    return '<section class="pad"><span class="eyebrow">ARMERA</span>' +
      '<h1 style="margin:14px 0 18px">Page not found</h1>' +
      '<p class="lede" style="max-width:50ch">The page you are looking for is no longer here. Browse the collection instead.</p>' +
      '<a class="btn" href="' + u('/products/') + '">Explore the collection</a></section>';
  }

  function bind(p) {
    var stageImg = root.querySelector('.pdp .stage .inner img');
    if (!stageImg || !p) return;

    // Remember which product photo is current, so the strip's first button
    // and any later switch back always return to it.
    var heroFile = variantImage(p, p.variants[0]);
    stageImg.setAttribute('data-product-src', prodImgSafe(heroFile));
    stageImg.setAttribute('data-product-crop', cropKey(heroFile));

    function selectVariant(i) {
      var v = p.variants[i];
      if (!v) return;
      var f = variantImage(p, v);
      stageImg.setAttribute('data-product-src', prodImgSafe(f));
      stageImg.setAttribute('data-product-crop', cropKey(f));
      // whatever was on show — a room photograph included — gives way to the product in this colour
      showOnStage(prodImgSafe(f), cropKey(f), false);
      var strip = root.querySelector('.pdp .gallery-strip');
      if (strip) {
        Array.prototype.forEach.call(strip.children, function (c) { c.classList.remove('on'); });
        var firstBtn = strip.querySelector('.product-shot');
        if (firstBtn) { firstBtn.classList.add('on'); var fi = firstBtn.querySelector('img'); if (fi) fi.src = prodImgSafe(f); }
      }
      Array.prototype.forEach.call(root.querySelectorAll('.variant-swatches button'), function (b) {
        b.classList.toggle('on', +b.getAttribute('data-v') === i);
      });
      Array.prototype.forEach.call(root.querySelectorAll('table.pricing tbody tr'), function (tr) {
        tr.classList.toggle('hl', +tr.getAttribute('data-v') === i);
      });
      var label = root.querySelector('.variant-swatches .label b');
      if (label) label.textContent = v.finish;
    }

    Array.prototype.forEach.call(root.querySelectorAll('.variant-swatches button, table.pricing tbody tr'), function (btn) {
      btn.addEventListener('click', function () { selectVariant(+btn.getAttribute('data-v')); });
    });

    var thumbs = root.querySelectorAll('.pdp .thumbs button');
    Array.prototype.forEach.call(thumbs, function (btn) {
      btn.addEventListener('click', function () {
        Array.prototype.forEach.call(thumbs, function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        var f = btn.getAttribute('data-file');
        showOnStage(prodImgSafe(f), cropKey(f), false);
      });
    });
  }

  // One malformed record must never take every product page down with it.
  // Anything the pages rely on is given a safe shape here, and a product with
  // no priced option — which cannot be shown sensibly — is left out.
  function tidy(cats) {
    return (Array.isArray(cats) ? cats : []).filter(function (c) { return c && typeof c === 'object' && c.slug; }).map(function (c) {
      c.name = String(c.name || '');
      c.hero = (c.hero && typeof c.hero === 'object') ? c.hero : {};
      c.ranges = (Array.isArray(c.ranges) ? c.ranges : []).filter(function (r) { return r && typeof r === 'object' && r.slug; }).map(function (r) {
        r.name = String(r.name || '');
        r.title = String(r.title || r.name);
        r.tagline = r.tagline == null ? '' : String(r.tagline);
        r.hero = (r.hero && typeof r.hero === 'object') ? r.hero : {};
        r.swatches = Array.isArray(r.swatches) ? r.swatches.filter(function (s) { return s && typeof s === 'object'; }) : null;
        r.products = (Array.isArray(r.products) ? r.products : []).filter(function (p) {
          if (!p || typeof p !== 'object' || !p.slug) return false;
          p.name = String(p.name || '');
          p.variants = (Array.isArray(p.variants) ? p.variants : []).filter(function (v) {
            return v && typeof v === 'object' && isFinite(Number(v.price)) && v.price !== null && v.price !== '';
          });
          p.variants.forEach(function (v) { v.price = Number(v.price); v.sku = String(v.sku || ''); v.finish = v.finish == null ? '' : String(v.finish); });
          if (p.goesWith && !Array.isArray(p.goesWith)) p.goesWith = [];
          if (p.gallery && !Array.isArray(p.gallery)) p.gallery = [];
          return p.variants.length > 0;
        });
        return r;
      });
      return c;
    });
  }

  /* ---------- route + render ---------- */
  fetch(cfg.dataUrl + '/rest/v1/site_content?select=key,data&order=key', {
    headers: {}
  }).then(function (r) { return r.json(); }).then(function (rows) {
    var cats = tidy(rows.filter(function (r) { return /^\d\d-/.test(r.key); }).map(function (r) { return r.data; }));
    if (!cats.length) { root.innerHTML = notFound(); return; }
    indexCodes(cats);

    var path = location.pathname;
    if (cfg.base && path.indexOf(cfg.base) === 0) path = path.slice(cfg.base.length);
    var segs = path.replace(/\/+$/, '').split('/').filter(Boolean); // e.g. ['products','taps','aeres','slug']

    var html, bound = null, catSeen = null, rangeSeen = null;
    if (segs[0] !== 'products') {
      html = notFound();
    } else if (segs.length === 1) {
      html = productsIndex(cats);
    } else {
      var cat = cats.filter(function (c) { return c.slug === segs[1]; })[0];
      catSeen = cat || null;
      if (!cat) html = notFound();
      else if (segs.length === 2) html = categoryView(cat);
      else {
        var range = cat.ranges.filter(function (r) { return r.slug === segs[2]; })[0];
        rangeSeen = range || null;
        if (!range) html = notFound();
        else if (segs.length === 3) html = rangeView(cat, range);
        else {
          var p = range.products.filter(function (x) { return x.slug === segs[3]; })[0];
          html = p ? productView(cat, range, p) : notFound();
          bound = p || null;
        }
      }
    }
    root.innerHTML = html;
    wireBannerFilm();
    bind(bound);
    if (bound) loadProductDocs(cats, segs, bound);
    if (window.armeraFocus) window.armeraFocus(root);
    if (window.armeraTrack) {
      if (bound) window.armeraTrack({ page_type: 'product', item_ref: bound.slug, item_name: bound.name });
      else if (segs.length === 3) window.armeraTrack({ page_type: 'range', item_ref: segs[2], item_name: (rangeSeen && rangeSeen.title) || segs[2] });
      else if (segs.length === 2) window.armeraTrack({ page_type: 'category', item_ref: segs[1], item_name: (catSeen && catSeen.name) || segs[1] });
      else window.armeraTrack();
    }
  }).catch(function () {
    root.innerHTML = '<section class="pad--tight"><p class="small">The collection could not be loaded. Please refresh, or call 01225 251204.</p></section>';
  });
})();
