// Builds the admin guide booklet (HTML, then PDF through Chrome).
//   node .tools/admin-guide/shoot.mjs     take the screenshots first
//   node .tools/admin-guide/guide.mjs     -> "ARMERA Ltd/ARMERA Website Admin Guide.pdf"
// The words live here; the pictures and label positions come from shots/.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..', '..', '..');                     // the "ARMERA Ltd" folder
const OUT_PDF = join(root, 'ARMERA Website Admin Guide.pdf');
const FONT = '/Users/harrywilliams/Library/Fonts/segoe-ui-light.ttf';
const LOGO = join(root, 'logo.png');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// **bold** in the text below
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

/* ---------------- the content ----------------
   Each section: number, title, a line of introduction, then blocks:
     { shot, caption, steps: [...] }   a screenshot; step n matches label n
     { tip | warn | note: '…' }         a boxed note
     { list: [...] }                    a plain list                          */
const SECTIONS = [
  { title: 'Getting started', intro: 'Signing in, finding your way around, and the few habits that keep the website right.', blocks: [
    { shot: 'login', caption: 'Signing in', steps: [
      'Type the email address your account was set up with.',
      'Type your password. If you have forgotten it, ask whoever manages the Team screen for a new sign-in link.',
      'Press **Sign in**. You stay signed in on this computer for up to two weeks.'] },
    { note: 'The admin lives at the website address followed by **/admin/** — for example www.armera.co.uk/admin/. There is no link to it on the website itself, so bookmark it.' },
    { shot: 'home', caption: 'The home screen: quick access', steps: [
      'Each tile opens one part of the admin. Click anywhere on it.',
      'The star takes a tile off this screen (it stays in the menu).',
      '**Add a tile** opens the menu so you can star the parts you use most.',
      '**Menu** lists every part of the admin you have access to.',
      '**Sign out** when you finish, especially on a shared computer.'] },
    { shot: 'menu', caption: 'The menu', steps: [
      '**Quick access** takes you back to the home screen.',
      'Click a name to open that part of the admin.',
      'Click the star next to it to pin it to the home screen.'] },
    { list: [
      '**Changes go live straight away.** When you press a Save button, the website changes within seconds — there is no separate “publish” step.',
      '**Always press Save.** Each section has its own Save button. Leaving the page without saving loses what you typed.',
      '**Look for the message.** After saving, a message appears at the bottom of the screen. A red message means it was not saved and says why.',
      '**Hover over a ? for help** with any box.',
      '**If something looks out of date, refresh the page** (Cmd+R on a Mac, Ctrl+R or F5 on Windows).'] }
  ] },

  { title: 'Finding and arranging products', intro: 'Products are grouped into categories (such as Furniture & Basins) and ranges (such as Atoll).', blocks: [
    { shot: 'products-list', caption: 'Products: choosing a range', steps: [
      'Choose the **category**.',
      'Choose the **range**. Its products are listed underneath.',
      '**↑ ↓** move a product up or down. This is the order customers see on the range page — it saves straight away.',
      '**Edit** opens the product underneath the list.',
      '**Remove** takes the product off the website. You are asked to confirm first.',
      '**Add product** asks for a name, then opens the new product ready to fill in.',
      '**↑ Range / ↓ Range** change the order of the ranges within the category.'] },
    { tip: 'A brand-new product appears on the website as soon as you save it. Ask your web contact to run a quick update afterwards so Google can find its page too.' }
  ] },

  { title: 'Editing a product', intro: 'Everything about one product is on a single screen. Work down it, then press Save product at the bottom.', blocks: [
    { shot: 'product-details', caption: 'Name, size and notes', steps: [
      '**Name** — as it should appear on the website.',
      '**Dimensions** — in the catalogue format, e.g. 600w x 520h x 460d. “mm” is added for you.',
      '**Note** — shown in a box under the prices. Good for “Price excludes basin” or “Requires ARMERA DOCK TH.310”.',
      '**Links in the notes** — any order code typed in the note (TH.310 here) becomes a link to that product. The drop-down shows which product it links to; choose a different one, or **No link**.'] },
    { shot: 'product-options', caption: 'Options and prices', steps: [
      '**Order code** — e.g. AT.620.800.11.',
      '**Colour or finish name** — what customers read.',
      '**Colour code** — e.g. 11. Type it and the colour name fills itself in, with its swatch shown in the box. (Codes are set up under Range details → Colours.)',
      '**Price** — the RRP in pounds, numbers only.',
      '**×** removes that option.',
      '**Add option** adds another row.'] },
    { tip: 'An order code that ends in a colour code (AT.620.800.17) fills in the colour code and name by itself.' },
    { shot: 'product-photos', caption: 'Photos', steps: [
      '**Tile photo** — the picture used wherever the product is listed. Click a colour to use that option’s photo.',
      'Or upload a different tile photo here.',
      '**Choose framing** — how the photo sits in its frame (see section 5).',
      '**Photos — one per option** — upload a photo for each colour or finish. Customers see it when they click that colour.',
      '**Choose framing** for that option’s photo.'] },
    { shot: 'product-more', caption: 'More photos and the dimensional drawing', steps: [
      '**More photos of this product** — upload close-ups or the parts of a set. They appear as small pictures under the main photo. You can choose several at once.',
      '**↑ ↓** change their order.',
      '**Remove** takes a photo off the product (the file itself is kept).',
      '**Dimensional drawing** — upload the PDF. It appears under Downloads and becomes page two of the specification sheet.'] },
    { shot: 'product-flow', caption: 'Flow rates (taps, valves and showers)', steps: [
      '**Line name** — only needed when there is more than one line, e.g. Spout and Hand shower.',
      'Type litres per minute under each pressure. Leave a box empty if there is no figure.',
      '**Add a line of figures** for another outlet or setting.',
      'The chart draws itself as you type — this is exactly what customers will see, and it goes on the specification sheet too.',
      '**Pressures measured at** — only change these if a product was tested at different pressures.'] },
    { shot: 'product-pairs', caption: '“Complete the look” and saving', steps: [
      'The products currently suggested under this one.',
      '**Choose products** opens the list.',
      'Search by name, range or order code.',
      'Tick or untick products. Choose things from other categories — a tap and a waste for a basin, a flush plate for a WC.',
      '**Save product** — saves everything on this product and puts it live.'] }
  ] },

  { title: 'Ranges and categories', intro: 'The wording, pictures and colours that belong to a whole range, or a whole category.', blocks: [
    { shot: 'range-details', caption: 'Range details (click to open)', steps: [
      '**Range name** — and the page title below it.',
      '**Tagline** — the sentence under the range name.',
      '**Hero image** — the wide photo across the top of the range page. **Choose framing** sets which part shows.',
      '**Banner film** — upload an MP4 to play across the top instead of the photo. It plays silently, with a Sound on button for visitors.',
      '**Colours** — code, name and a small picture of each colour. Upload a new picture to replace one.',
      '**Add colour** adds another.',
      '**Save range details.**'] },
    { shot: 'category-details', caption: 'Category details (click to open)', steps: [
      'The category’s picture, used on its tile on the Products page.',
      '**Choose framing** for that picture.',
      'Upload a new picture to replace it.',
      '**Caption** — the description of the photograph.',
      '**Save category details.**'] }
  ] },

  { title: 'Framing a picture', intro: 'Pictures appear in frames of different shapes around the site. This chooses what shows in each — nothing is cut from the file itself.', blocks: [
    { shot: 'framing', caption: 'The framing window', steps: [
      'Each box is a real frame from the website. **Drag** the picture to move it.',
      '**Used on** — where on the website this frame appears.',
      '**Zoom** — drag the slider (or scroll on the picture). For product photos, keep the whole product in view.',
      '**Whole picture** (or **Centre**) puts it back to how it started.',
      '**Same as…** copies the framing from another frame.',
      '**Save framing.**'] }
  ] },

  { title: 'The homepage and page wording', intro: 'Pages holds the wording of the main pages, the homepage pictures and the news banner.', blocks: [
    { shot: 'pages-banner', caption: 'News banner', steps: [
      'Tick to show a strip across the top of the homepage — for a show, a lead time or a seasonal message.',
      'Type the wording.',
      'Choose the background and text colours. The admin tells you if they are hard to read.',
      '**Save banner.**'] },
    { shot: 'pages-hero', caption: 'Top of the homepage', steps: [
      'Choose **Photographs** (they slide one after another) or **Video**.',
      '**← →** change the order of the photographs.',
      '**×** removes a photograph.',
      '**Browse site files** picks a photo already on the website, so you do not have to upload it again.',
      'Tick to let the photographs zoom in slowly.',
      '**Save top of homepage.**'] },
    { shot: 'pages-text', caption: 'About page and other wording', steps: [
      'The heading at the top of the About page.',
      'Each section has a short title and its paragraphs. Leave a blank line between paragraphs.',
      '**Remove section** deletes that section.',
      '**Add section** adds another.'] },
    { note: 'Further down are the support line and the contact details (phone, email, address). Press **Save page text** at the very bottom when you have finished.' }
  ] },

  { title: 'Photo gallery and Inspiration', intro: 'Room photographs. Every photo here appears on the Inspiration page, and on the pages of the products it shows.', blocks: [
    { shot: 'gallery', caption: 'Photo gallery', steps: [
      'Upload one or more photographs.',
      '**Caption** — describes the room, e.g. the products shown.',
      '**Tags** — words to help you find it later, separated by commas.',
      '**Show on the Inspiration page** — untick to leave a photo off that page.',
      '**Products in this photo** — tick the products shown. The photo then appears on each of their pages.',
      'Press **Save photo** when you have changed it.'] }
  ] },

  { title: 'Instructions and videos', intro: 'Fitting instructions and how-to films, shown on the Support pages and on product pages.', blocks: [
    { shot: 'instructions', caption: 'Instruction PDFs', steps: [
      'Upload a PDF. Files are listed in name order — start names with “01 - ”, “02 - ” to set the order (the number is hidden from customers).',
      '**Show on products…** — tick the product pages this document should also appear on.',
      '**View** opens the PDF.',
      '**Remove** takes it off the website.'] },
    { tip: 'Uploading a PDF with exactly the same name as an existing one replaces it everywhere it is used.' },
    { shot: 'videos', caption: 'How-to videos', steps: [
      '**Show on products…** — tick the product pages the video should appear on.',
      '**On How-to page / Product pages only** — click to choose whether it is also listed on the How-to videos page.',
      '**Remove** takes the video off the website. (↑ ↓ change the order.)',
      '**Title** of the video.',
      '**YouTube link** — paste the full link…',
      '…**or upload the film itself** as an MP4.',
      '**Thumbnail image** — the picture shown before it plays.',
      '**Add video.**'] }
  ] },

  { title: 'Find a retailer', intro: 'Every retailer here is a pin on the map and an entry in the list beside it.', blocks: [
    { shot: 'retailers', caption: 'Editing a retailer', steps: [
      'Type a name, town or postcode to find a retailer, then press **Edit**. (Type “inactive” to list the hidden ones.)',
      'The retailer’s name, then address, phone and website below.',
      'The **postcode** places the pin on the map…',
      '…press **Locate from postcode** to look it up.',
      '**Show this retailer on the website** — untick to hide them without deleting their details.',
      '**Save retailer.** To add a new one, press **New retailer** at the bottom of the list.'] }
  ] },

  { title: 'The catalogue PDF', intro: 'One upload changes every “View the catalogue” link on the website, with its cover picture.', blocks: [
    { shot: 'catalogue', caption: 'Catalogue', steps: [
      'The current catalogue and its cover.',
      'Choose the new PDF.',
      'Name the edition, e.g. “Main catalogue 2027”.',
      'Press the button to upload. The cover picture is made from the first page automatically.'] }
  ] },

  { title: 'Guarantee registrations', intro: 'Everything customers send in from the Register your guarantee page. (The pictures use made-up examples.)', blocks: [
    { shot: 'guarantees', caption: 'Guarantees', steps: [
      'Search by name, email, postcode, retailer or product code.',
      '**Export CSV** downloads everything shown as a spreadsheet.',
      'Click a registration to open it.',
      'Mark its progress: **New → Checked → Registered**.',
      '**Email customer** starts an email to them. (If they attached a receipt, **Open proof** shows it.)'] },
    { warn: 'These are customers’ personal details. Do not forward them or save exports anywhere shared, and delete exported spreadsheets when you no longer need them.' }
  ] },

  { title: 'Swatch requests', intro: 'Colour samples asked for on the Order a colour swatch page — your record of who has had what. (Made-up examples shown.)', blocks: [
    { shot: 'swatches', caption: 'Swatch requests', steps: [
      '**Export CSV** downloads every request as a spreadsheet.',
      'Whether the customer ticked the box to say they are **happy to be contacted** about the samples.',
      '**Mark as sent** once the samples are in the post — the date is recorded.',
      '**Copy address** for the envelope.',
      '**Email customer** about their request.'] },
    { warn: 'Only follow up (to ask how they got on, or with marketing) with people marked **happy to be contacted**. Anyone else may only be contacted about sending their samples.' }
  ] },

  { title: 'Dashboard', intro: 'A quick check that the website is working, and what visitors are looking at. (Made-up figures shown.)', blocks: [
    { shot: 'dashboard', caption: 'Dashboard', steps: [
      '**Site health** — green means everything is working. If anything needs attention it is listed underneath, in plain words.',
      'Page views and separate visits over the last 30 days.',
      'Page views per day. Further down: the most viewed products and ranges, where visitors came from, and phone, tablet or computer.'] },
    { note: 'Visitor figures are counted by the website itself, without cookies or personal details. Visitors who ask not to be counted are not.' }
  ] },

  { title: 'Your account and the team', intro: 'Changing your password, and — if you look after the team — who can use which parts of the admin.', blocks: [
    { shot: 'account', caption: 'Account', steps: [
      'Your name, used for the greeting on the home screen. Press **Save** under it.',
      'Your **current password**, to confirm it is you.',
      'Your **new password** (at least 10 characters), typed twice.',
      '**Update password.** You are signed out on any other computer.'] },
    { shot: 'team', caption: 'Team (only if you have access to it)', steps: [
      'What each person can use: **Everything**, or the parts listed.',
      '**Access** opens the choices for that person.',
      'Tick the parts of the admin they need — for example just Guarantees and Swatch requests.',
      '**Save access.** They are asked to sign in again.'] },
    { note: 'To add someone, fill in **Add someone** at the bottom of the Team screen. You are given a one-time link to send them; they use it to choose their own password. Nobody else ever sees it.' }
  ] },

  { title: 'If something goes wrong', intro: 'Most problems have a simple answer.', blocks: [
    { list: [
      '**“Someone else has saved changes here since you opened this page.”** Another person saved the same thing while you were working. Refresh the page to see their version, then make your change again — nothing of theirs is lost.',
      '**“You have been signed out.”** Your changes are still on the screen. Sign in again in another browser tab, come back, and press Save again.',
      '**A red “Upload failed” message.** Check your internet connection and try again. Large files take longer and are more likely to fail on a slow connection — photos and PDFs are best kept under about 10 MB.',
      '**The website does not show my change.** Refresh the page. If it still does not show, check you pressed the right Save button and saw the green message.',
      '**A product photo looks cut off or too small.** Use Choose framing on that photo (section 5).',
      '**I removed something by mistake.** Tell your web contact straight away. The last 25 saved versions of the catalogue and of each page’s wording are kept, and can be put back.',
      '**I cannot see a part of the admin in the menu.** Your account has not been given access to it — ask whoever looks after the Team screen.'] }
  ] }
];

/* ---------------- build the page ---------------- */
const shot = id => {
  const meta = JSON.parse(readFileSync(join(here, 'shots', id + '.json'), 'utf8'));
  return { src: 'shots/' + id + '.png', ...meta };
};

function figure(block, secNo, figNo) {
  const s = shot(block.shot);
  const ratio = s.height / s.width;
  const marks = s.marks.map((m, i) => {
    // keep every box inside the picture
    const x0 = Math.max(0.4, m.x * 100), y0 = Math.max(0.4, m.y * 100);
    const cx = x0, cy = y0, w = Math.min(99.6, (m.x + m.w) * 100) - x0, h = Math.min(99.6, (m.y + m.h) * 100) - y0;
    // the number sits just outside the top-left corner of its box, kept inside the picture
    const nx = Math.max(2.4, Math.min(98, cx)), ny = Math.max(2.4 / ratio, Math.min(98, cy));
    return `<span class="box" style="left:${cx}%;top:${cy}%;width:${w}%;height:${h}%"></span>` +
           `<span class="pin" style="left:${nx}%;top:${ny}%">${i + 1}</span>`;
  }).join('');
  // tall pictures are narrowed so a figure never takes more than about two thirds of a page
  const maxH = 150; // mm
  const width = Math.min(180, maxH / ratio);
  const steps = block.steps.map((t, i) => `<li><span class="n">${i + 1}</span><span>${md(t)}</span></li>`).join('');
  return `<figure class="shot" style="--w:${width.toFixed(1)}mm">
    <div class="frame"><img src="${s.src}" alt="">${marks}</div>
    <figcaption><span class="fig">${secNo}.${figNo}</span>${esc(block.caption)}</figcaption>
  </figure>
  <ol class="steps">${steps}</ol>`;
}

let body = '';
SECTIONS.forEach((sec, i) => {
  const no = i + 1;
  let fig = 0;
  const parts = sec.blocks.map(b => {
    if (b.shot) return `<div class="block">${figure(b, no, ++fig)}</div>`;
    if (b.tip) return `<aside class="tip"><span class="lab">Tip</span>${md(b.tip)}</aside>`;
    if (b.note) return `<aside class="note">${md(b.note)}</aside>`;
    if (b.warn) return `<aside class="warn"><span class="lab">Please note</span>${md(b.warn)}</aside>`;
    if (b.list) return `<ul class="plain">${b.list.map(t => `<li>${md(t)}</li>`).join('')}</ul>`;
    return '';
  });
  // join each boxed note onto the picture before it
  const blocks = [];
  parts.forEach((h, k) => {
    const b = sec.blocks[k];
    if ((b.tip || b.note || b.warn) && k > 0 && sec.blocks[k - 1].shot) blocks[blocks.length - 1] = blocks[blocks.length - 1].replace(/<\/div>$/, h + '</div>');
    else blocks.push(h);
  });
  body += `<section class="sec" id="s${no}">
    <header class="sec-head"><span class="sec-no">${String(no).padStart(2, '0')}</span><h2>${esc(sec.title)}</h2><p>${esc(sec.intro)}</p></header>
    ${blocks.join('')}
  </section>`;
});

const contents = SECTIONS.map((s, i) =>
  `<li><span class="c-no">${String(i + 1).padStart(2, '0')}</span><span class="c-t">${esc(s.title)}</span><span class="c-i">${esc(s.intro)}</span></li>`).join('');

const logo = existsSync(LOGO) ? `<img class="logo" src="file://${LOGO}" alt="ARMERA">` : '<div class="logo-text">ARMERA</div>';
const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>ARMERA Website Admin Guide</title>
<style>
@font-face { font-family: 'Segoe Light'; src: url('file://${FONT}'); }
@page { size: A4; margin: 16mm 15mm 18mm; }
@page :first { margin: 0; }
:root { --ink: #232220; --soft: #55524c; --muted: #8a867e; --line: #e4e0d8; --paper: #faf9f6; --tile: #f1eee8; --accent: #a5553a; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Segoe Light', 'Segoe UI', 'Helvetica Neue', sans-serif; font-weight: 300; color: var(--ink); font-size: 10.8pt; line-height: 1.5; }
b { font-weight: 600; }
h1, h2 { font-weight: 300; margin: 0; }

/* cover */
.cover { height: 297mm; padding: 34mm 24mm 26mm; background: var(--paper); display: flex; flex-direction: column; page-break-after: always; position: relative; }
.cover .logo { width: 62mm; }
.cover .eyebrow { margin-top: auto; font-size: 9pt; letter-spacing: .32em; text-transform: uppercase; color: var(--muted); }
.cover h1 { font-size: 40pt; line-height: 1.08; margin: 6mm 0 8mm; letter-spacing: -.005em; }
.cover .rule { width: 26mm; height: 1px; background: var(--ink); margin-bottom: 8mm; }
.cover p { font-size: 12pt; color: var(--soft); max-width: 120mm; margin: 0; }
.cover .foot { margin-top: 26mm; font-size: 8.5pt; color: var(--muted); letter-spacing: .06em; }
.cover .band { position: absolute; right: 0; top: 0; bottom: 0; width: 9mm; background: var(--ink); }

/* contents */
.contents { page-break-after: always; }
.contents h2 { font-size: 24pt; margin: 4mm 0 9mm; }
.contents ol { list-style: none; padding: 0; margin: 0; }
.contents li { display: grid; grid-template-columns: 14mm 1fr; column-gap: 2mm; padding: 3.2mm 0; border-bottom: 1px solid var(--line); break-inside: avoid; }
.c-no { font-size: 9pt; letter-spacing: .18em; color: var(--accent); grid-row: span 2; padding-top: 1mm; }
.c-t { font-size: 13pt; }
.c-i { font-size: 9pt; color: var(--muted); }
.howto { margin-top: 10mm; padding: 5mm 6mm; background: var(--paper); border-left: 2px solid var(--ink); font-size: 9.6pt; color: var(--soft); }
.howto .demo { display: inline-flex; align-items: center; justify-content: center; width: 5.2mm; height: 5.2mm; border-radius: 50%; background: var(--accent); color: #fff; font-size: 8pt; font-weight: 600; vertical-align: -1mm; margin-right: 1.5mm; }

/* sections */
.sec { page-break-before: always; }
.sec-head { margin: 0 0 7mm; padding-bottom: 5mm; border-bottom: 1px solid var(--ink); }
.sec-no { display: block; font-size: 9pt; letter-spacing: .3em; color: var(--accent); margin-bottom: 2mm; }
.sec-head h2 { font-size: 22pt; line-height: 1.15; }
.sec-head p { margin: 2.5mm 0 0; color: var(--soft); font-size: 10.6pt; max-width: 150mm; }

.block { break-inside: avoid; page-break-inside: avoid; margin: 0 0 8mm; }
figure.shot { margin: 0 auto 4mm; width: var(--w); max-width: 100%; }
.frame { position: relative; border: 1px solid var(--line); box-shadow: 0 1.5mm 4mm rgba(35,34,32,.07); background: #fff; }
.frame img { display: block; width: 100%; height: auto; }
.box { position: absolute; border: 1.6px solid var(--accent); border-radius: 1.2mm; box-shadow: 0 0 0 1.4px rgba(255,255,255,.85); }
.pin { position: absolute; transform: translate(-82%, -82%); width: 6mm; height: 6mm; border-radius: 50%; background: var(--accent); color: #fff;
  font-size: 8.5pt; font-weight: 600; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 1.4px #fff, 0 .6mm 1.6mm rgba(0,0,0,.25); font-family: 'Helvetica Neue', Arial, sans-serif; }
figcaption { margin-top: 2.4mm; font-size: 8.6pt; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
figcaption .fig { color: var(--accent); margin-right: 2.5mm; }

ol.steps { list-style: none; padding: 0; margin: 0; columns: 2; column-gap: 9mm; }
ol.steps li { display: grid; grid-template-columns: 7.5mm 1fr; align-items: start; margin: 0 0 2.4mm; break-inside: avoid; font-size: 10.2pt; }
ol.steps .n { width: 5.4mm; height: 5.4mm; border-radius: 50%; background: var(--accent); color: #fff; font-size: 8pt; font-weight: 600; display: flex; align-items: center; justify-content: center; margin-top: .4mm; font-family: 'Helvetica Neue', Arial, sans-serif; }

aside { break-inside: avoid; margin: 5mm 0 0; padding: 4mm 5.5mm; font-size: 10.2pt; }
section > aside { margin: 0 0 7mm; }
aside.tip { background: var(--paper); border-left: 2px solid var(--ink); }
aside.note { background: var(--tile); }
aside.warn { border: 1px solid var(--accent); background: #fbf5f2; }
aside .lab { display: block; font-size: 8.4pt; letter-spacing: .2em; text-transform: uppercase; color: var(--accent); font-weight: 400; margin-bottom: 1mm; }
ul.plain { padding: 0; margin: 0 0 6mm; list-style: none; }
ul.plain li { padding: 3mm 0 3mm 6mm; border-bottom: 1px solid var(--line); position: relative; break-inside: avoid; }
ul.plain li::before { content: ''; position: absolute; left: 0; top: 5.2mm; width: 2.2mm; height: 1px; background: var(--accent); }
.end { margin-top: 12mm; padding-top: 5mm; border-top: 1px solid var(--line); font-size: 9pt; color: var(--muted); }
</style></head><body>
<section class="cover">
  <div class="band"></div>
  ${logo}
  <div class="eyebrow">Website admin</div>
  <h1>How to update<br>the ARMERA website</h1>
  <div class="rule"></div>
  <p>A step-by-step guide to the admin: products, pictures, page wording, retailers, guarantees and swatch requests.</p>
  <div class="foot">For the ARMERA marketing team · December 2026</div>
</section>
<section class="contents">
  <h2>Contents</h2>
  <ol>${contents}</ol>
  <div class="howto">Throughout this guide, a numbered circle like <span class="demo">1</span> on a picture matches step 1 in the list beneath it. Pictures are taken from the real admin; customer details shown are made up.</div>
</section>
${body}
<p class="end">ARMERA website admin guide · December 2026. If the admin changes, this guide can be produced again with up-to-date pictures.</p>
</body></html>`;

const htmlPath = join(here, 'guide.html');
writeFileSync(htmlPath, html);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files',
  `--print-to-pdf=${OUT_PDF}`, `file://${htmlPath}`], { stdio: 'ignore', timeout: 120000 });
console.log('Written: ' + OUT_PDF);
