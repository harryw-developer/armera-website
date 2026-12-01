
/* ---- TEST HARNESS ONLY: pretend sign-in; saves are caught, never sent ---- */
(function () {
  var real = window.armeraClient;
  function chain(rows) {
    var q = {}; ['select', 'order', 'limit', 'eq', 'gte'].forEach(function (m) { q[m] = function () { return q; }; });
    q.then = function (a, b) { return Promise.resolve({ data: rows, error: null }).then(a, b); };
    q.update = function () { return { eq: function () { return Promise.resolve({ data: null, error: null }); } }; };
    return q;
  }
  try { var a = localStorage.getItem('harness_access'); if (a) window.__access = JSON.parse(a); } catch (e) {}
  window.armeraClient = function (cfg) {
    var c = real(cfg), from = c.from;
    c.auth.getSession = function () { return Promise.resolve({ data: { session: { access_token: 'harness' } } }); };
    c.auth.getUser = function () { return Promise.resolve({ data: { user: { email: 'harness@example.test', access: window.__access || 'all', user_metadata: { display_name: 'Harness' } } } }); };
    c.auth.updateUser = function () { return Promise.resolve({ data: { user: null }, error: null }); };
    c._token = function () { return 'harness'; };
    c.from = function (name) {
      if (name === 'guarantee_registrations' || name === 'page_views' || name === 'swatch_requests') return chain([]);
      return from(name);
    };
    return c;
  };
  var realFetch = window.fetch.bind(window);
  window.__posts = [];
  window.fetch = function (url, opts) {
    var u = String(url);
    var json = function (o) { return Promise.resolve(new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } })); };
    if (/\/admin\/(content|users|upload|file)/.test(u) && opts && opts.method && opts.method !== 'GET') {
      var body = null; try { body = JSON.parse(opts.body); } catch (e) {}
      window.__posts.push({ url: u, method: opts.method, body: body });
      return json({ ok: true });
    }
    if (/\/admin\/users/.test(u)) return json([{ email: 'harness@example.test', display_name: 'You', has_password: 1, access: 'all', you: true }]);
    return realFetch(url, opts);
  };
})();
