// One-page guide to footnotes, as a JPEG.
//   node .tools/admin-guide/footnote-shots.mjs   (pictures)
//   node .tools/admin-guide/footnotes-sheet.mjs  -> "ARMERA Ltd/ARMERA Admin - Footnotes.jpg"
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..', '..', '..');
const OUT = join(root, 'ARMERA Admin - Footnotes.jpg');
const FONT = '/Users/harrywilliams/Library/Fonts/segoe-ui-light.ttf';

const fig = (id, opts = {}) => {
  const m = JSON.parse(readFileSync(join(here, 'shots', id + '.json'), 'utf8'));
  const start = opts.start || 1;
  const marks = m.marks.map((k, i) => {
    const x0 = Math.max(.4, k.x * 100), y0 = Math.max(.4, k.y * 100);
    const w = Math.min(99.6, (k.x + k.w) * 100) - x0, h = Math.min(99.6, (k.y + k.h) * 100) - y0;
    return `<span class="box" style="left:${x0}%;top:${y0}%;width:${w}%;height:${h}%"></span>` +
      `<span class="pin" style="left:${Math.max(2.4, x0)}%;top:${Math.max(4, y0)}%">${opts.letter || (start + i)}</span>`;
  }).join('');
  return `<div class="frame"><img src="shots/${id}.png">${marks}</div>`;
};

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Segoe Light'; src: url('file://${FONT}'); }
:root { --ink:#232220; --soft:#55524c; --muted:#8a867e; --line:#e4e0d8; --paper:#faf9f6; --tile:#f1eee8; --accent:#a5553a; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { width: 794px; height: 1123px; overflow: hidden; background: #fff; font-family: 'Segoe Light', 'Segoe UI', sans-serif; font-weight: 300; color: var(--ink); font-size: 10.6px; line-height: 1.45; }
.page { padding: 34px 40px 26px; height: 100%; display: flex; flex-direction: column; }
b { font-weight: 600; }
.top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid var(--ink); padding-bottom: 12px; }
.top img { height: 17px; }
.eyebrow { font-size: 8.5px; letter-spacing: .3em; text-transform: uppercase; color: var(--muted); }
h1 { font-weight: 300; font-size: 30px; margin: 4px 0 0; line-height: 1.05; }
.intro { margin: 11px 0 14px; font-size: 11.6px; color: var(--soft); max-width: 640px; }
.kinds { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
.kind { background: var(--paper); padding: 11px 14px 12px; border-top: 2px solid var(--accent); }
.kind h2 { font-weight: 300; font-size: 15px; margin: 0 0 5px; }
.kind dl { margin: 0; display: grid; grid-template-columns: 64px 1fr; row-gap: 3px; }
.kind dt { font-size: 8px; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); padding-top: 2px; }
.kind dd { margin: 0; }
.sec { display: flex; align-items: baseline; gap: 9px; margin: 0 0 7px; }
.sec .no { font-size: 8.5px; letter-spacing: .28em; color: var(--accent); }
.sec h3 { font-weight: 300; font-size: 15px; margin: 0; }
.row { display: grid; grid-template-columns: 1.45fr 1fr; gap: 16px; align-items: start; margin-bottom: 15px; }
.frame { position: relative; border: 1px solid var(--line); box-shadow: 0 3px 10px rgba(35,34,32,.07); }
.frame img { display: block; width: 100%; }
.box { position: absolute; border: 1.5px solid var(--accent); border-radius: 3px; box-shadow: 0 0 0 1.2px rgba(255,255,255,.85); }
.pin { position: absolute; transform: translate(-125%,-15%); width: 17px; height: 17px; border-radius: 50%; background: var(--accent); color: #fff; font: 600 9px/17px 'Helvetica Neue', Arial, sans-serif; text-align: center; box-shadow: 0 0 0 1.3px #fff; }
ol { list-style: none; margin: 0; padding: 0; }
ol li { display: grid; grid-template-columns: 22px 1fr; margin-bottom: 6px; }
ol .n { width: 15px; height: 15px; border-radius: 50%; background: var(--accent); color: #fff; font: 600 8.5px/15px 'Helvetica Neue', Arial, sans-serif; text-align: center; margin-top: 1px; }
.cap { font-size: 7.8px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); margin: 5px 0 0; }
.shows { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
.tips { margin-top: auto; background: var(--tile); padding: 11px 16px 9px; display: grid; grid-template-columns: 1fr 1fr; column-gap: 22px; }
.tips h4 { grid-column: 1 / -1; margin: 0 0 6px; font-weight: 400; font-size: 8.5px; letter-spacing: .22em; text-transform: uppercase; color: var(--accent); }
.tips p { margin: 0 0 6px; padding-left: 11px; position: relative; }
.tips p::before { content: ''; position: absolute; left: 0; top: 7px; width: 6px; height: 1px; background: var(--accent); }
.foot { margin-top: 9px; font-size: 8px; color: var(--muted); display: flex; justify-content: space-between; }
</style></head><body><div class="page">
  <div class="top"><div><div class="eyebrow">Website admin · Quick guide</div><h1>Footnotes</h1></div>
    ${existsSync(join(root, 'logo.png')) ? `<img src="file://${join(root, 'logo.png')}">` : ''}</div>
  <p class="intro">A footnote is a line of small print — a reminder, a condition or a pointer to something else. It is optional: leave the box empty and nothing shows. There are two kinds.</p>

  <div class="kinds">
    <div class="kind"><h2>Product footnote</h2><dl>
      <dt>Type it in</dt><dd>Products → choose the range → <b>Edit</b> the product → <b>Footnote</b></dd>
      <dt>Shows</dt><dd>On that product’s page only, in small print under the prices and any note</dd>
      <dt>Use for</dt><dd>Something about this one product</dd></dl></div>
    <div class="kind"><h2>Range footnote</h2><dl>
      <dt>Type it in</dt><dd>Products → choose the range → open <b>Range details</b> → <b>Footnote</b></dd>
      <dt>Shows</dt><dd>At the bottom of the range page <b>and</b> of every product page in that range</dd>
      <dt>Use for</dt><dd>Something true of the whole range</dd></dl></div>
  </div>

  <div class="sec"><span class="no">A</span><h3>A product footnote</h3></div>
  <div class="row">
    <div>${fig('fn-product')}<p class="cap">Products → Thermostatic valves → Pivot round concealed valve → Edit</p></div>
    <ol>
      <li><span class="n">1</span><span><b>Note</b> — for anything important. It shows in a box under the prices, where it is hard to miss.</span></li>
      <li><span class="n">2</span><span><b>Footnote</b> — smaller print below that. Type the wording, then press <b>Save product</b> at the bottom of the product.</span></li>
      <li><span class="n">3</span><span>Any order code you type becomes a link to that product, and appears here. Use the drop-down to point it somewhere else, or choose <b>No link</b>.</span></li>
    </ol>
  </div>

  <div class="sec"><span class="no">B</span><h3>A range footnote</h3></div>
  <div class="row">
    <div>${fig('fn-range', { start: 4 })}<p class="cap">Products → Furniture &amp; Basins → Holloway furniture → Range details</p></div>
    <ol>
      <li><span class="n">4</span><span>Click <b>Range details</b> to open it, type in <b>Footnote</b>, then press <b>Save range details</b> at the bottom of that panel.</span></li>
      <li><span class="n">5</span><span>It appears in two places on the website — see below. One change updates every product in the range.</span></li>
    </ol>
  </div>
  <div class="shows">
    <div>${fig('fn-site-range', { letter: '5' })}<p class="cap">On the website: bottom of the Holloway range page</p></div>
    <div>${fig('fn-site-product', { letter: '5' })}<p class="cap">…and the bottom of each Holloway product page</p></div>
  </div>

  <div class="tips"><h4>Good to know</h4>
    <p><b>To remove a footnote</b>, delete the wording so the box is empty, then save.</p>
    <p><b>Changes go live straight away</b> once you see the green “saved” message. Refresh the website page to see it.</p>
    <p><b>Keep it short</b> — one or two sentences. Anything customers must not miss belongs in the Note instead.</p>
    <p><b>Order codes</b> such as TH.310 become links automatically. On a product, check them under <b>Links in the notes</b>.</p>
  </div>
  <div class="foot"><span>ARMERA website admin · Footnotes</span><span>Full guide: ARMERA Website Admin Guide, section 3</span></div>
</div></body></html>`;

const page = join(here, 'footnotes-sheet.html');
writeFileSync(page, html);
const png = join(here, 'shots', 'footnotes-sheet.png');
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files',
  '--window-size=794,1123', '--force-device-scale-factor=3', '--virtual-time-budget=4000', `--screenshot=${png}`, `file://${page}`], { stdio: 'ignore', timeout: 60000 });
const py = join(here, '..', 'venv', 'bin', 'python');
execFileSync(py, ['-I', '-c', `from PIL import Image; im=Image.open(${JSON.stringify(png)}).convert('RGB'); im.save(${JSON.stringify(OUT)}, 'JPEG', quality=92, dpi=(300,300)); print(im.size)`], { stdio: 'inherit' });
console.log('Written: ' + OUT);
