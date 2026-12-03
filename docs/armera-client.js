// A stand-in for the Supabase client the admin was written against.
//
// The admin makes about forty calls shaped like sb.from(...).select().eq(...)
// and sb.storage.from(...).list(). Rather than rewrite all of them against the
// new API — forty chances to introduce a bug — this presents the same surface
// and talks to the Worker instead. Only the line that creates the client
// changes.
//
// It implements exactly what the admin actually uses, and nothing else.
(function () {
  function makeClient(cfg) {
    var API = cfg.dataUrl;
    var session = null;
    try { session = localStorage.getItem('armera_session') || null; } catch (e) {}

    // When each stored document was last saved, as of when this page read it.
    // Sent back with a save so the server can refuse to overwrite a newer
    // version someone else has saved in the meantime.
    var stamps = {};
    function saveContent(key, data) {
      var path = '/admin/content/' + encodeURIComponent(key) + (stamps[key] ? '?base=' + encodeURIComponent(stamps[key]) : '');
      return call(path, { method: 'POST', body: JSON.stringify(data) }).then(function (res) {
        if (!res.error && res.data && res.data.updated_at) stamps[key] = res.data.updated_at;
        return res;
      });
    }

    function headers(extra) {
      var h = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
      // Signing in again in another tab should rescue this one, so the latest
      // token is read each time rather than only when the page loaded.
      try { session = localStorage.getItem('armera_session') || session; } catch (e) {}
      if (session) h['Authorization'] = 'Bearer ' + session;
      return h;
    }
    function call(path, opts) {
      opts = opts || {};
      return fetch(API + path, {
        method: opts.method || 'GET',
        headers: headers(opts.headers),
        body: opts.body,
        credentials: 'omit'
      }).then(function (r) {
        return r.text().then(function (t) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) { data = t; }
          if (!r.ok) return { data: null, error: { message: (data && data.error) || r.statusText, status: r.status } };
          return { data: data, error: null };
        });
      }).catch(function (e) {
        return { data: null, error: { message: e.message || String(e) } };
      });
    }

    /* ---- table queries ---- */
    function table(name) {
      var q = { _name: name, _filters: {}, _order: null, _limit: null, _single: false, _cols: '*' };
      q.select = function (cols) { q._cols = cols || '*'; return q; };
      q.eq = function (col, val) { q._filters[col] = val; return q; };
      q.gte = function (col, val) { q._filters['gte:' + col] = val; return q; };
      q.order = function (col, o) { q._order = { col: col, asc: !o || o.ascending !== false }; return q; };
      q.limit = function (n) { q._limit = n; return q; };
      q.maybeSingle = function () { q._single = true; return q.then(function (r) { return r; }); };

      q._run = function () {
        if (name === 'site_content') {
          var cols = q._cols === '*' ? 'key,data' : q._cols;
          if (/\bdata\b/.test(cols) && !/updated_at/.test(cols)) cols += ',updated_at';
          var path = '/rest/v1/site_content?select=' + encodeURIComponent(cols);
          if (q._filters.key) path += '&key=eq.' + encodeURIComponent(q._filters.key);
          if (q._order) path += '&order=' + q._order.col;
          return call(path).then(function (res) {
            if (res.error) return res;
            var rows = res.data || [];
            rows.forEach(function (r) { if (r && r.key && 'updated_at' in r) stamps[r.key] = r.updated_at; });
            if (q._single) return { data: rows[0] || null, error: null };
            return { data: rows, error: null };
          });
        }
        if (name === 'page_views') {
          var since = q._filters['gte:ts'] || '';
          return call('/admin/page_views?since=' + encodeURIComponent(since));
        }
        if (name === 'guarantee_registrations') {
          return call('/admin/guarantees');
        }
        if (name === 'swatch_requests') {
          return call('/admin/swatch-requests');
        }
        return Promise.resolve({ data: [], error: null });
      };

      q.then = function (res, rej) { return q._run().then(res, rej); };
      q.catch = function (fn) { return q._run().catch(fn); };

      q.update = function (patch) {
        var u = {
          eq: function (col, val) {
            if (name === 'site_content') {
              return saveContent(val, patch.data);
            }
            if (name === 'guarantee_registrations') {
              return call('/admin/guarantees/' + val, { method: 'POST', body: JSON.stringify(patch) });
            }
            if (name === 'swatch_requests') {
              return call('/admin/swatch-requests/' + encodeURIComponent(val), { method: 'POST', body: JSON.stringify(patch) });
            }
            return Promise.resolve({ data: null, error: null });
          }
        };
        u.then = function (r) { return u.eq().then(r); };
        return u;
      };
      q.upsert = function (row) {
        return saveContent(row.key, row.data);
      };
      return q;
    }

    /* ---- storage ---- */
    function bucketName(b) { return b === cfg.instructionsBucket ? 'instructions' : b; }
    function storage(bucket) {
      var name = bucketName(bucket);
      return {
        list: function (prefix, opts) {
          // Listing a folder gives names inside that folder ("photo.jpg"), not
          // the full path — callers add the folder themselves.
          var folder = prefix ? String(prefix).replace(/\/+$/, '') + '/' : '';
          return call('/admin/files?bucket=' + encodeURIComponent(name) +
                      '&prefix=' + encodeURIComponent(folder)).then(function (res) {
            if (res.error || !folder || !Array.isArray(res.data)) return res;
            res.data = res.data.filter(function (f) { return f && f.name && f.name.indexOf(folder) === 0 && f.name.length > folder.length; })
              .map(function (f) { return Object.assign({}, f, { name: f.name.slice(folder.length) }); });
            return res;
          });
        },
        remove: function (paths) {
          return Promise.all((paths || []).map(function (p) {
            return call('/admin/file/' + name + '/' + encodeURIComponent(p), { method: 'DELETE' });
          })).then(function () { return { data: null, error: null }; });
        },
        // A private file, fetched with the session and handed back as a local
        // URL. Only types that cannot run script are shown; anything else is
        // refused rather than opened inside the admin's own origin.
        download: function (path) {
          var SAFE = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
          return fetch(API + '/admin/file/' + name + '/' + encodeURIComponent(path), { headers: headers() })
            .then(function (r) {
              if (!r.ok) return { data: null, error: { message: 'not found' } };
              var type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
              if (SAFE.indexOf(type) === -1) return { data: null, error: { message: 'That file type cannot be shown.' } };
              return r.blob().then(function (b) {
                return { data: { url: URL.createObjectURL(new Blob([b], { type: type })) }, error: null };
              });
            }).catch(function (e) { return { data: null, error: { message: String(e) } }; });
        },
        getPublicUrl: function (path) {
          var base = name === 'instructions' ? cfg.instructionsUrl : cfg.assets;
          return { data: { publicUrl: base + '/' + path.split('/').map(encodeURIComponent).join('/') } };
        }
      };
    }

    /* ---- auth ---- */
    var auth = {
      getSession: function () {
        if (!session) return Promise.resolve({ data: { session: null } });
        return call('/auth/me').then(function (r) {
          return { data: { session: r.error ? null : { access_token: session } } };
        });
      },
      getUser: function () {
        return call('/auth/me').then(function (r) {
          if (r.error) return { data: { user: null } };
          return { data: { user: { email: r.data.email, access: r.data.access || 'all',
            user_metadata: Object.assign({ display_name: r.data.display_name }, r.data.prefs || {}) } } };
        });
      },
      signInWithPassword: function (creds) {
        return call('/auth/login', { method: 'POST', body: JSON.stringify(creds) }).then(function (r) {
          if (r.error) return { error: r.error };
          session = r.data.token;
          try { localStorage.setItem('armera_session', session); } catch (e) {}
          return { data: { user: { email: r.data.email } }, error: null };
        });
      },
      signOut: function () {
        // Tell the server first, while we still hold the token, so it is
        // retired there too — then forget it here whatever the answer was.
        var done = function () {
          session = null;
          try { localStorage.removeItem('armera_session'); } catch (e) {}
          return {};
        };
        return call('/auth/logout', { method: 'POST' }).then(done, done);
      },
      updateUser: function (payload) {
        // A new password goes to its own route, with the current one as proof.
        // The server retires every earlier token and returns a fresh one.
        if (payload.password) {
          return call('/auth/change-password', { method: 'POST',
            body: JSON.stringify({ password: payload.password, current: payload.current || '' }) })
            .then(function (r) {
              if (r.error) return { error: r.error };
              if (r.data && r.data.token) {
                session = r.data.token;
                try { localStorage.setItem('armera_session', session); } catch (e) {}
              }
              return { data: { user: null }, error: null };
            });
        }
        var body = {};
        if (payload.data) {
          body.prefs = {};
          Object.keys(payload.data).forEach(function (k) {
            if (k === 'display_name') body.display_name = payload.data[k];
            else body.prefs[k] = payload.data[k];
          });
        }
        return call('/prefs', { method: 'POST', body: JSON.stringify(body) }).then(function (r) {
          if (r.error) return { error: r.error };
          return { data: { user: { email: null, user_metadata: Object.assign({}, body.prefs,
            body.display_name ? { display_name: body.display_name } : {}) } }, error: null };
        });
      }
    };

    return {
      from: table,
      storage: { from: storage },
      auth: auth,
      _token: function () { return session; },
      _api: API
    };
  }

  window.armeraClient = makeClient;
})();
