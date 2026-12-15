// Screenshots for the one-page footnotes sheet.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
import { DEMO } from './scenes.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
const server = spawn(process.execPath, ['../admin-harness/server.mjs'], { cwd: here, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const helpers = readFileSync(here + 'helpers.js', 'utf8');
const css = `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='header.site{position:static!important}';document.head.appendChild(s);});`;
const c = await launch({ width: 1280, height: 900, scale: 2 });
async function save(id, res) {
  const clip = { x: Math.round(res.clip.x), y: Math.round(res.clip.y), width: Math.round(res.clip.w), height: Math.round(res.clip.h) };
  writeFileSync(here + `shots/${id}.png`, await c.shot(clip));
  writeFileSync(here + `shots/${id}.json`, JSON.stringify({ width: clip.width, height: clip.height,
    marks: res.marks.map(m => ({ x: (m.x - clip.x) / clip.width, y: (m.y - clip.y) / clip.height, w: m.w / clip.width, h: m.h / clip.height })) }));
  console.log('ok', id, clip.width + '×' + clip.height);
}
const pre = 'const g = window.__g; const pad = (r, p = 30) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });';
try {
  // 1. product editor: Note, Footnote and the links list
  await c.goto('http://localhost:4174/admin/?a' + Date.now(), `window.__demo=${JSON.stringify(DEMO)};${helpers};${css}`);
  await c.sleep(3200);
  await save('fn-product', await c.eval(new Function(`return async () => { ${pre}
    await g.go('Products'); await g.choose(0, 'Thermostatic'); await g.edit('Pivot round concealed');
    const fn = [...g.adm().querySelectorAll('label')].find(l => /^Footnote/.test(l.textContent.trim()) && g.r(l).y > g.r(g.find('Note (optional)', 'label')).y);
    const ta = fn.nextElementSibling;
    ta.value = 'Also available as a horizontal valve, PI.342.66H.'; ta.dispatchEvent(new Event('input')); await g.w(300);
    const links = g.adm().querySelector('.codelinks');
    return { clip: pad(g.union(g.field('Note (optional)'), g.r(links))), marks: [g.field('Note (optional)'), g.union(g.r(fn), g.r(ta)), g.r(links)] };
  }`)()));
  // 2. range details: Footnote
  await c.goto('http://localhost:4174/admin/?b' + Date.now(), `window.__demo=${JSON.stringify(DEMO)};${helpers};${css}`);
  await c.sleep(3200);
  await save('fn-range', await c.eval(new Function(`return async () => { ${pre}
    await g.go('Products'); await g.choose(0, 'Furniture'); await g.choose(1, 'Holloway furniture');
    const sum = g.find('Range details', 'summary'); sum.parentNode.open = true; await g.w(400);
    const d = sum.parentNode;
    const tag = g.field('Tagline', d), fn = g.field('Footnote (optional)', d);
    return { clip: pad(g.union(tag, fn)), marks: [fn] };
  }`)()));
  // 3. the live dev site: range page with its footnote
  await c.setSize(1280, 900);
  await c.goto('https://armera.hayesbrow.com/products/furniture-and-basins/holloway-furniture/?fn=' + Date.now());
  await c.sleep(4500);
  await save('fn-site-range', await c.eval(async () => {
    const p = [...document.querySelectorAll('main p')].find(x => /handles to be ordered separately/.test(x.textContent));
    p.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1500));
    const b = p.getBoundingClientRect(), y = b.top + scrollY;
    const grid = [...document.querySelectorAll('main .grid')].pop().getBoundingClientRect();
    return { clip: { x: b.left + scrollX - 40, y: y - 250, w: 700, h: 250 + b.height + 36 },
      marks: [{ x: b.left + scrollX - 10, y: y - 8, w: Math.min(b.width, 520) + 20, h: b.height + 16 }] };
  }));
  // 4. the live dev site: a product in that range, showing the same footnote at the bottom
  await c.goto('https://armera.hayesbrow.com/products/furniture-and-basins/holloway-furniture/?fn=' + Date.now());
  await c.sleep(3500);
  const href = await c.eval(() => document.querySelector('main a.tile[href*="holloway-furniture/"]').href);
  await c.goto(href + '?fn=' + Date.now());
  await c.sleep(5000);
  await save('fn-site-product', await c.eval(async () => {
    const p = [...document.querySelectorAll('main p')].find(x => /handles to be ordered separately/.test(x.textContent));
    p.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1500));
    const b = p.getBoundingClientRect(), y = b.top + scrollY;
    return { clip: { x: b.left + scrollX - 40, y: y - 220, w: 700, h: 220 + b.height + 36 },
      marks: [{ x: b.left + scrollX - 10, y: y - 8, w: Math.min(b.width, 520) + 20, h: b.height + 16 }] };
  }));
} finally { c.close(); server.kill(); }
