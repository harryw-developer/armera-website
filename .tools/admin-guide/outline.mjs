import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
const server = spawn(process.execPath, ['../admin-harness/server.mjs'], { cwd: here, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const c = await launch();
try {
  await c.goto('http://localhost:4174/admin/', 'window.__demo={name:"Marketing team"};' + readFileSync(here + 'helpers.js', 'utf8'));
  await c.sleep(3500);
  const out = await c.eval(new Function('return (' + process.argv[2] + ')')());
  console.log(out);
} finally { c.close(); server.kill(); }
