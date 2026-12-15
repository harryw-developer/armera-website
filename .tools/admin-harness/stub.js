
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
  // window.__demo (set before the page loads, e.g. for screenshots) can supply
  // a display name, a signed-out start, and clearly made-up sample records.
  var demo = function () { return window.__demo || {}; };
  window.armeraClient = function (cfg) {
    var c = real(cfg), from = c.from;
    c.auth.getSession = function () { return Promise.resolve({ data: { session: demo().signedOut ? null : { access_token: 'harness' } } }); };
    c.auth.getUser = function () { return Promise.resolve({ data: { user: { email: 'harness@example.test', access: window.__access || 'all', user_metadata: { display_name: demo().name || 'Harness', admin_pins: demo().pins } } } }); };
    c.auth.updateUser = function () { return Promise.resolve({ data: { user: null }, error: null }); };
    c._token = function () { return 'harness'; };
    c.from = function (name) {
      if (name === 'guarantee_registrations') return chain(demo().guarantees || []);
      if (name === 'page_views') return chain(demo().pageViews || []);
      if (name === 'swatch_requests') return chain(demo().swatches || []);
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
    if (/\/admin\/users/.test(u)) return json(demo().users || [{ email: 'harness@example.test', display_name: 'You', has_password: 1, access: 'all', you: true }]);
    // file lists need a sign-in on the real API: answer from the public lists instead
    if (/\/admin\/files\?bucket=instructions/.test(u)) return realFetch(u.replace(/\/admin\/files.*$/, '/storage/v1/object/list/instructions'), { method: 'POST' });
    if (/\/admin\/files\?/.test(u)) return json(demo().files || []);
    return realFetch(url, opts);
  };
})();
