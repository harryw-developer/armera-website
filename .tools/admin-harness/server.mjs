// A local copy of the admin for testing changes without signing in or saving.
//
//   .tools/admin-harness/build.sh     then open http://localhost:4174/admin/
//
// It serves a fresh build with the same content policy as the live site. The
// sign-in is pretended and every save is caught and kept in window.__posts —
// nothing is ever sent to the real API. Public reads still come from live.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'site');
const csp = readFileSync(join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(400); return res.end(); }
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  let status = 200;
  if (!existsSync(f)) { f = join(ROOT, '404.html'); status = 404; }
  res.writeHead(status, { 'content-type': TYPES[extname(f)] || 'application/octet-stream',
    'content-security-policy': csp.replace('; upgrade-insecure-requests', ''), 'cache-control': 'no-store' });
  res.end(readFileSync(f));
}).listen(4174, () => console.log('admin harness on http://localhost:4174/admin/'));
