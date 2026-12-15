// Photographs every scene in scenes.mjs from the local admin copy.
//   node .tools/admin-guide/shoot.mjs [scene ids…]
// Writes shots/<id>.png and shots/<id>.json (the labels' positions, as
// fractions of the picture, so the booklet can place them).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
import { SCENES, DEMO } from './scenes.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(here + 'shots', { recursive: true });
const only = process.argv.slice(2);
const server = spawn(process.execPath, ['../admin-harness/server.mjs'], { cwd: here, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const helpers = readFileSync(here + 'helpers.js', 'utf8');
// Screenshots should show the admin, not the site's sticky header sitting over it.
const css = `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='header.site{position:static!important}.toast-host,.toasts{display:none!important}.qa-pin{opacity:1!important}';document.head.appendChild(s);});`;

const c = await launch({ width: 1280, height: 900, scale: 2 });
const results = [];
try {
  for (const s of SCENES) {
    if (only.length && !only.includes(s.id)) continue;
    try {
      const demo = { ...DEMO, ...(s.demo || {}) };
      await c.goto('http://localhost:4174/admin/?' + s.id + Date.now(), `window.__demo=${JSON.stringify(demo)};${helpers};${css}`);
      await c.sleep(3200);
      const res = await c.eval(new Function('return (' + s.run + ')')());
      if (!res || !res.clip) throw new Error('no clip');
      const bad = res.marks.map((m, i) => (m && m.w ? null : i + 1)).filter(Boolean);
      if (bad.length) throw new Error('labels not found: ' + bad.join(', '));
      const H = await c.eval(() => document.documentElement.scrollHeight);
      const W = await c.eval(() => document.documentElement.clientWidth);
      const clip = { x: Math.max(0, Math.round(res.clip.x)), y: Math.max(0, Math.round(res.clip.y)) };
      clip.width = Math.min(W - clip.x, Math.round(res.clip.w));
      clip.height = Math.min(H - clip.y, Math.round(res.clip.h));
      const png = await c.shot(clip);
      writeFileSync(here + `shots/${s.id}.png`, png);
      const marks = res.marks.map(m => ({
        x: (m.x - clip.x) / clip.width, y: (m.y - clip.y) / clip.height, w: m.w / clip.width, h: m.h / clip.height
      }));
      writeFileSync(here + `shots/${s.id}.json`, JSON.stringify({ width: clip.width, height: clip.height, marks }, null, 1));
      results.push(`ok    ${s.id}  ${clip.width}×${clip.height}  ${marks.length} labels`);
    } catch (e) {
      results.push(`FAIL  ${s.id}  ${e.message.split('\n')[0]}`);
    }
  }
} finally { c.close(); server.kill(); }
console.log(results.join('\n'));
