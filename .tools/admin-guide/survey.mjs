// Prints the visible text of each admin screen, to plan the guide's labels.
import { spawn } from 'node:child_process';
import { launch } from './cdp.mjs';
import { fileURLToPath } from 'node:url';
const server = spawn(process.execPath, ['../admin-harness/server.mjs'], { cwd: fileURLToPath(new URL('.', import.meta.url)), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const c = await launch();
try {
  await c.goto('http://localhost:4174/admin/', 'window.__demo={name:"Marketing team"}');
  await c.sleep(3500);
  const sections = process.argv.slice(2);
  for (const s of sections) {
    const out = await c.eval(async (s) => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const find = l => [...document.querySelectorAll('.adm-menu-wrap button')].find(b => b.textContent.trim().replace(/\s+/g, ' ') === l);
      [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Menu').click(); await w(300);
      const b = find(s); if (!b) return 'NO SECTION ' + s; b.click(); await w(2500);
      const adm = document.querySelector('.adm');
      return adm.innerText.replace(/\n{2,}/g, '\n').slice(0, 1800) + '\n[buttons] ' + [...adm.querySelectorAll('button')].map(x => x.textContent.trim()).filter(Boolean).join(' | ').slice(0, 700) + '\n[height] ' + document.documentElement.scrollHeight;
    }, s);
    console.log('\n=========== ' + s + '\n' + out);
  }
} finally { c.close(); server.kill(); }
