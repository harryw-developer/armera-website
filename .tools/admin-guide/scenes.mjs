// Every screenshot in the admin guide: how to reach the screen, what to
// photograph, and which things on it get a numbered label. Each `run` is
// executed inside the admin page, with `g` = window.__g (see helpers.js).
// It returns { clip, marks } — rectangles in page coordinates — and the
// marks are numbered in the order given, matching the steps in guide.mjs.

export const DEMO = {
  name: 'Marketing team',
  // Clearly made-up records, so no real customer appears in the guide.
  guarantees: [
    { id: 9001, created_at: '2026-12-09T10:24:00Z', status: 'new', title: 'Mrs', first_name: 'Sample', last_name: 'Customer',
      email: 'sample.customer@example.com', address1: '1 Example Street', address2: '', town: 'Bath', postcode: 'BA1 1AA', country: 'United Kingdom',
      retailer_name: 'Example Bathrooms', purchase_date: '2026-11-28', developer_name: '', moved_in_date: null,
      installer_name: 'Example Plumbing', installer_address1: '', installer_address2: '', installer_town: '', installer_postcode: '', installer_country: '',
      products: [{ code: 'AT.620.800.17', description: 'Atoll 800mm 2 drawer unit, matt white' }, { code: 'OC.110.4', description: 'Oculus monobasin mixer' }],
      proof_file: null, notes: null },
    { id: 9000, created_at: '2026-12-02T15:02:00Z', status: 'checked', title: 'Mr', first_name: 'Example', last_name: 'Person',
      email: 'example.person@example.com', address1: '2 Sample Road', address2: '', town: 'Frome', postcode: 'BA11 1AA', country: 'United Kingdom',
      retailer_name: 'Sample Showroom', purchase_date: '2026-11-15', developer_name: '', moved_in_date: null,
      installer_name: '', installer_address1: '', installer_address2: '', installer_town: '', installer_postcode: '', installer_country: '',
      products: [{ code: 'PI.342.66.4', description: 'Pivot 2 outlet valve' }], proof_file: null, notes: null }
  ],
  swatches: [
    { id: 501, created_at: '2026-12-10T09:12:00Z', name: 'Sample Customer', company: '', email: 'sample.customer@example.com', phone: '',
      address1: '1 Example Street', address2: '', town: 'Bath', postcode: 'BA1 1AA', notes: 'Choosing between two finishes.',
      swatches: [{ name: 'Potter’s clay', code: '22', range: 'Palladium' }, { name: 'Natural oak', code: '16', range: 'Palladium' }],
      emailed: 1, status: 'new', follow_up: 1, sent_at: null },
    { id: 500, created_at: '2026-12-04T14:40:00Z', name: 'Example Designs Ltd', company: 'Example Designs Ltd', email: 'hello@example.com', phone: '',
      address1: '5 Studio Lane', address2: '', town: 'Bristol', postcode: 'BS1 1AA', notes: '',
      swatches: [{ name: 'Graphite grey', code: '11', range: 'Atoll' }], emailed: 1, status: 'sent', follow_up: 0, sent_at: '2026-12-05T11:00:00Z' }
  ],
  users: [
    { email: 'you@armera.co.uk', display_name: 'You', has_password: 1, access: 'all', you: true, last_seen: '2026-12-15T09:00:00Z' },
    { email: 'sample.person@armera.co.uk', display_name: 'Sample Person', has_password: 1, access: ['guarantees', 'swatches'], last_seen: '2026-12-12T16:20:00Z' }
  ]
};

// Made-up visitor figures for the Dashboard picture only.
DEMO.pageViews = (() => {
  const out = [], pages = [['product', 'Pivot round concealed thermostatic valve'], ['range', 'Atoll furniture'], ['product', '800mm 2 drawer wall hung unit'], ['range', 'Maya'], ['home', null]];
  for (let d = 0; d < 30; d++) for (let i = 0; i < 6 + ((d * 7) % 9); i++) {
    const p = pages[(d + i) % pages.length];
    out.push({ ts: new Date(Date.UTC(2026, 11, 15) - d * 86400000 - i * 3600000).toISOString(), page_type: p[0], item_name: p[1], item_ref: null,
      path: ['/products/thermostatic-valves/pivot-concealed/pivot-round-concealed-valve/', '/products/furniture-and-basins/atoll-furniture/', '/products/furniture-and-basins/atoll-furniture/800mm-2-drawer-wall-hung-unit/', '/products/wcs/maya/', '/'][(d + i) % 5],
      referrer_host: i % 3 ? 'google.com' : null, device: ['mobile', 'desktop', 'tablet'][i % 3], session_id: 's' + d + '-' + (i % 4) });
  }
  return out;
})();

const R = 'const g = window.__g; const pad = (r, p = 34) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });' +
  ' const wide = r => { const a = g.r(document.querySelector(".adm-panel") || g.adm()); return { x: a.x - 18, y: r.y - 18, w: a.w + 36, h: r.h + 36 }; };';
const scene = (id, body, opts = {}) => ({ id, run: `async () => { ${R} ${body} }`, ...opts });

export const SCENES = [
  scene('login', `
    const form = document.querySelector('form.adm');
    return { clip: pad(g.r(form), 40), marks: [g.field('Email', form), g.field('Password', form), g.r(g.find('Sign in', 'button', form))] };`,
    { demo: { signedOut: true } }),

  scene('home', `
    const head = g.r(document.querySelector('.adm-head'));
    const foot = g.r(document.querySelector('.qa-foot'));
    const tile = document.querySelector('.qa-grid .qa-tile');
    return { clip: pad(g.union(head, foot), 24), marks: [
      g.r(tile), g.r(tile.querySelector('.qa-pin')), g.r(document.querySelector('.qa-tile--add')),
      g.r(g.find('Menu', 'button')), g.r(g.find('Sign out', 'button'))] };`),

  scene('menu', `
    g.find('Menu', 'button').click(); await g.w(400);
    const m = document.querySelector('.adm-menu');
    const rows = [...m.querySelectorAll('.mrow')];
    const prod = rows.find(r => /Products/.test(r.textContent));
    return { clip: pad(g.union(g.r(m), g.r(g.find('Menu', 'button'))), 30), marks: [
      g.r(rows[0]), g.r(prod.querySelector('.mrow-go')), g.r(prod.querySelector('.qa-pin'))] };`),

  scene('products-list', `
    await g.go('Products'); await g.choose(0, 'Furniture');
    const a = g.adm(); const sel = a.querySelectorAll('select');
    const item = a.querySelector('.adm-list .item');
    const btn = t => [...item.querySelectorAll('button')].find(b => b.textContent.trim() === t);
    const add = g.find('Add product', 'button');
    return { clip: pad(g.union(g.r(sel[0]), g.r(add), g.r(item))), marks: [
      g.r(sel[0]), g.r(sel[1]), g.union(g.r(btn('↑')), g.r(btn('↓'))), g.r(btn('Edit')), g.r(btn('Remove')), g.r(add),
      g.union(g.r(g.find('↑ Range', 'button')), g.r(g.find('↓ Range', 'button')))] };`),

  scene('product-details', `
    await g.go('Products'); await g.choose(0, 'Thermostatic'); await g.edit('Pivot round concealed');
    const h = g.r(g.find('Edit —', 'h3'));
    const links = g.adm().querySelector('.codelinks');
    return { clip: pad(g.union(h, g.r(links))), marks: [
      g.field('Name'), g.field('Dimensions'), g.field('Note (optional)'), g.r(links.querySelector('.codelink-row'))] };`),

  scene('product-options', `
    await g.go('Products'); await g.choose(0, 'Furniture'); await g.edit('800mm 2 drawer');
    const lab = g.find('Options & pricing', 'label');
    const rows = [...g.adm().querySelectorAll('.vrow')];
    const add = g.find('Add option', 'button');
    const ins = rows[0].querySelectorAll('input');
    const hint = add.nextElementSibling;
    return { clip: pad(g.union(g.r(lab), g.r(add), g.r(hint))), marks: [
      g.r(ins[0]), g.r(ins[1]), g.r(ins[2]), g.r(ins[3]), g.r(rows[0].querySelector('button')), g.r(add)] };`),

  scene('product-photos', `
    await g.go('Products'); await g.choose(0, 'Furniture'); await g.edit('800mm 2 drawer');
    const tile = g.find('Tile photo', 'label');
    const side = g.adm().querySelector('.tile-pick-side');
    const rows = [...g.adm().querySelectorAll('.imgrow')];
    const last = rows[3] || rows[rows.length - 1];
    return { clip: pad(g.union(g.r(tile), g.r(last))), marks: [
      g.r(side.querySelector('.adm-row')), g.r(side.querySelector('input[type=file]')), g.r([...side.querySelectorAll('button')].find(b => /framing/i.test(b.textContent))),
      g.r(rows[0].querySelector('input[type=file]')), g.r([...rows[0].querySelectorAll('button')].find(b => /framing/i.test(b.textContent)))] };`),

  scene('product-more', `
    await g.go('Products'); await g.choose(0, 'Showering'); await g.choose(1, 'Showering sets'); await g.edit('Index sliderail set');
    const lab = g.find('More photos of this product', 'label');
    const dwg = g.find('Dimensional drawing', 'label');
    const rows = [...g.adm().querySelectorAll('.imgrow')].filter(r => r.getBoundingClientRect().top > lab.getBoundingClientRect().top);
    const r0 = rows[0];
    const btn = t => [...r0.querySelectorAll('button')].find(b => b.textContent.trim() === t);
    let fileIn = lab; for (let n = lab.nextElementSibling; n; n = n.nextElementSibling) { if (n.matches('input[type=file]')) { fileIn = n; break; } }
    let dwgFile = dwg; for (let n = dwg.nextElementSibling; n; n = n.nextElementSibling) { if (n.matches('input[type=file]')) { dwgFile = n; break; } }
    return { clip: pad(g.union(g.r(lab), g.r(dwgFile))), marks: [
      g.r(fileIn), g.union(g.r(btn('↑')), g.r(btn('↓'))), g.r(btn('Remove')), g.r(dwgFile)] };`),

  scene('product-flow', `
    await g.go('Products'); await g.choose(0, 'Taps'); await g.edit('Deck mounted bath shower mixer');
    const lab = g.find('Flow rates', 'label');
    const t = g.adm().querySelector('.flow-edit');
    const prev = g.adm().querySelector('.flow-preview');
    const note = g.field('Note under the figures');
    return { clip: pad(g.union(g.r(lab), note)), marks: [
      g.r(t.querySelectorAll('tr')[1].querySelector('input')), g.r(t.querySelectorAll('tr')[1].querySelectorAll('input')[1]),
      g.r(g.find('Add a line of figures', 'button')), g.r(prev), g.field('Pressures measured at (bar)')] };`),

  scene('product-pairs', `
    await g.go('Products'); await g.choose(0, 'Furniture'); await g.edit('800mm 2 drawer');
    const lab = g.find('Complete the look', 'label');
    g.find('Choose products', 'button').click(); await g.w(500);
    const picker = g.adm().querySelector('.link-picker');
    const save = g.find('Save product', 'button');
    picker.querySelector('.lp-list').style.maxHeight = '260px';
    return { clip: pad(g.union(g.r(lab), g.r(save))), marks: [
      g.r(lab.nextElementSibling), g.r(g.find('Choose products', 'button')), g.r(picker.querySelector('input[type=search]')),
      g.r(picker.querySelector('.lp-row')), g.r(save)] };`),

  scene('framing', `
    await g.go('Products'); await g.choose(0, 'Furniture'); await g.edit('800mm 2 drawer');
    [...g.adm().querySelectorAll('.tile-pick-side button')].find(b => /framing/i.test(b.textContent)).click(); await g.w(1500);
    window.scrollTo(0, 0); await g.w(300);
    const box = document.querySelector('.crop-box');
    const st = box.querySelector('.crop-stage');
    return { clip: pad(g.r(box), 6), fixed: true, marks: [
      g.r(st.querySelector('.crop-frame')), g.r(st.querySelector('.crop-where')), g.r(st.querySelector('.crop-zoom')),
      g.r([...st.querySelectorAll('button')][0]), g.r(st.querySelector('.crop-same')), g.r(g.find('Save framing', 'button', box))] };`),

  scene('range-details', `
    await g.go('Products'); await g.choose(0, 'Furniture');
    const sum = g.find('Range details', 'summary'); sum.parentNode.open = true; await g.w(400);
    const d = sum.parentNode;
    const heroLab = g.find('Hero image', 'label', d);
    let heroFile = heroLab; for (let n = heroLab.nextElementSibling; n; n = n.nextElementSibling) { if (n.matches('input[type=file]')) { heroFile = n; break; } }
    const film = g.find('Banner film', 'label', d);
    let filmFile = film; for (let n = film.nextElementSibling; n; n = n.nextElementSibling) { if (n.matches('input[type=file]')) { filmFile = n; break; } }
    const sw = d.querySelector('.srow');
    const save = g.find('Save range details', 'button', d);
    return { clip: pad(g.union(g.r(sum), g.r(save))), marks: [
      g.field('Range name', d), g.field('Tagline', d), g.union(g.r(heroLab), g.r(heroFile)), g.union(g.r(film), g.r(filmFile)),
      g.r(sw), g.r(g.find('Add colour', 'button', d)), g.r(save)] };`),

  scene('category-details', `
    await g.go('Products'); await g.choose(0, 'Furniture');
    const sum = g.find('Category details', 'summary'); sum.parentNode.open = true; await g.w(800);
    const d = sum.parentNode;
    const lab = g.find('Category picture', 'label', d);
    const save = g.find('Save category details', 'button', d);
    const fr = [...d.querySelectorAll('button')].find(b => /framing/i.test(b.textContent));
    return { clip: pad(g.union(g.r(sum), g.r(save))), marks: [
      g.r(d.querySelector('img')), g.r(fr), g.r(d.querySelector('input[type=file]')), g.field('Caption', d), g.r(save)] };`),

  scene('pages-banner', `
    await g.go('Pages');
    const h = g.find('News banner', 'h3') || g.find('News banner', 'h4,h3,p,span');
    const save = g.find('Save banner', 'button');
    return { clip: pad(g.union(g.r(h), g.r(save))), marks: [
      g.r(g.find('Show the banner on the homepage', 'label')), g.field('Banner wording'), g.union(g.field('Background'), g.field('Text')), g.r(save)] };`),

  scene('pages-hero', `
    await g.go('Pages');
    const lab = g.find('Top of the homepage', 'label');
    const save = g.find('Save top of homepage', 'button');
    const kind = lab.nextElementSibling;
    const shots = g.adm().querySelector('.hero-shots');
    const btn = t => [...shots.querySelectorAll('button')].find(b => b.textContent.trim() === t);
    return { clip: pad(g.union(g.r(lab), g.r(save))), marks: [
      g.r(kind), g.r(btn('→')), g.r(btn('×')),
      g.r(g.find('Browse site files', 'button')), g.r(g.find('Slowly zoom in', 'label')), g.r(save)] };`),

  scene('pages-text', `
    await g.go('Pages');
    const h = g.find('About page', 'h3') || g.find('About page', 'h4,p,span');
    const add = g.find('Add section', 'button');
    const s1 = g.find('Section 1', 'label');
    const rem = [...document.querySelectorAll('.adm button')].find(b => b.textContent.trim() === 'Remove section');
    // show the first section only: hide the others, which look the same
    const labs = [...document.querySelectorAll('.adm label')].filter(l => /^Section [2-9]/.test(l.textContent.trim()));
    labs.forEach(l => { let n = l; const stop = l.parentNode; while (n && n !== add) { const nx = n.nextElementSibling; if (n !== s1) n.style.display = 'none'; n = nx; if (n && n.tagName === 'LABEL' && /^Section 1/.test(n.textContent)) break; } });
    await g.w(300);
    return { clip: pad(g.union(g.r(h), g.r(add))), marks: [g.field('Heading'), g.field('Section 1'), g.r(rem), g.r(add)] };`),

  scene('gallery', `
    await g.go('Photo gallery');
    const card = g.adm().querySelector('.gal-card');
    const up = g.adm().querySelector('input[type=file]');
    const body = card.querySelector('.gal-body');
    const ins = body.querySelectorAll('input[type=text]');
    const insp = [...body.querySelectorAll('label')].find(l => /Inspiration/.test(l.textContent));
    const prod = [...body.querySelectorAll('button')].find(b => /Products in this photo/.test(b.textContent));
    const save = [...body.querySelectorAll('button')].find(b => /^Save/.test(b.textContent.trim()));
    return { clip: pad(g.union(g.r(g.find('Photo gallery', 'h3')), g.r(card))), marks: [
      g.r(up), g.r(ins[0]), g.r(ins[1]), g.r(insp), g.r(prod), save ? g.r(save) : g.r(card)] };`),

  scene('instructions', `
    await g.go('Instructions'); await g.w(1500);
    const a = g.adm();
    const up = a.querySelector('input[type=file]');
    const show = g.find('Show on products…', 'button');
    const row = show.parentNode;
    // only the first two files are needed to show how it works
    [...g.adm().querySelectorAll('.item')].filter(n => /Show on products/.test(n.textContent)).slice(2).forEach(n => { n.style.display = 'none'; if (n.parentNode.children.length <= 3) n.parentNode.style.display = 'none'; });
    await g.w(300);
    const view = [...row.querySelectorAll('a,button')].find(b => b.textContent.trim() === 'View');
    const rem = [...row.querySelectorAll('button')].find(b => b.textContent.trim() === 'Remove');
    return { clip: pad(g.union(g.r(g.find('Instruction PDFs', 'h3')), g.r(up), g.r(row))), marks: [g.r(up), g.r(show), g.r(view), g.r(rem)] };`),

  scene('videos', `
    await g.go('Videos');
    const a = g.adm();
    const item = [...a.querySelectorAll('.adm-list .item')].find(i => /MAYA seat/i.test(i.textContent)) || a.querySelector('.adm-list .item');
    const b = t => [...item.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(t));
    const add = g.find('Add video', 'button');
    item.scrollIntoView();
    return { clip: pad(g.union(g.r(item), g.r(add), g.r(g.find('Add a video', 'h3')))), marks: [
      g.r(b('On ') || b('Show on')), g.r(b('On How-to') || b('Product pages only')), g.r(b('Remove')),
      g.field('Title'), g.field('YouTube link'), g.field('…or upload the film itself'), g.field('Thumbnail image'), g.r(add)] };`),

  scene('retailers', `
    await g.go('Retailers');
    const a = g.adm();
    const filter = a.querySelector('input[type=text]');
    const item = a.querySelector('.adm-list .item');
    const edit = [...item.querySelectorAll('button')].find(b => b.textContent.trim() === 'Edit');
    edit.click(); await g.w(500);
    const box = item.nextElementSibling;
    const loc = g.find('Locate from postcode', 'button', box);
    const show = [...box.querySelectorAll('label')].find(l => /Show this retailer/.test(l.textContent));
    const save = g.find('Save retailer', 'button', box);
    return { clip: pad(g.union(g.r(filter), g.r(box))), marks: [
      g.r(filter), g.field('Retailer name', box), g.field('Postcode', box), g.r(loc), g.r(show), g.r(save)] };`),

  scene('catalogue', `
    await g.go('Catalogue');
    const a = g.adm();
    const h = g.find('Catalogue', 'h3');
    const files = a.querySelectorAll('input[type=file]');
    const btns = [...a.querySelectorAll('button')].filter(b => !/Quick access|Menu|Sign out/.test(b.textContent));
    const last = btns[btns.length - 1];
    const label = [...a.querySelectorAll('input[type=text]')].pop();
    return { clip: pad(g.union(g.r(h), g.r(last))), marks: [g.r(a.querySelector('.imgrow') || h), g.r(files[0]), g.r(label), g.r(last)] };`),

  scene('guarantees', `
    await g.go('Guarantees'); await g.w(800);
    const a = g.adm();
    const search = a.querySelector('input[type=search]');
    const exp = g.find('Export CSV', 'button');
    const row = a.querySelector('tr.guar-row');
    row.click(); await g.w(500);
    const openRow = a.querySelector('tr.guar-row.open') || a.querySelector('tr.guar-row');
    const det = a.querySelector('tr.guar-detail') || openRow.nextElementSibling;
    const st = [...det.querySelectorAll('button')].filter(b => /^(New|Checked|Registered)$/.test(b.textContent.trim()));
    const mail = [...det.querySelectorAll('a,button')].find(b => /Email customer/.test(b.textContent));
    return { clip: pad(g.union(g.r(search), g.r(det))), marks: [g.r(search), g.r(exp), g.r(openRow), g.union(...st.map(b => g.r(b))), g.r(mail)] };`),

  scene('swatches', `
    await g.go('Swatch requests'); await g.w(800);
    const a = g.adm();
    const card = a.querySelector('.guar-detail-inner');
    const b = t => [...card.querySelectorAll('a,button')].find(x => x.textContent.trim().startsWith(t));
    const consent = [...card.querySelectorAll('p')].find(p => /contacted/.test(p.textContent));
    return { clip: pad(g.union(g.r(g.find('Swatch requests', 'h3')), g.r(card))), marks: [
      g.r(g.find('Export CSV', 'button')), g.r(consent), g.r(b('Mark as sent')), g.r(b('Copy address')), g.r(b('Email customer'))] };`),

  scene('dashboard', `
    await g.go('Dashboard'); await g.w(1500);
    const a = g.adm();
    const top = a.querySelector('.tab-intro');
    const chart = a.querySelector('svg.chart');
    const chartCard = chart.closest('.dash-card');
    const health = a.querySelector('.tick-wrap').closest('.dash-card, div');
    const vis = g.r(g.find('Visitors', 'h3,h4'));
    const cc = g.r(chartCard);
    const nums = { x: cc.x, y: vis.y + vis.h + 8, w: cc.w, h: cc.y - (vis.y + vis.h) - 16 };
    return { clip: wide(g.union(g.r(top), cc)), marks: [g.r(health), nums, cc] };`),

  scene('account', `
    await g.go('Account');
    const a = g.adm();
    const save = g.find('Update password', 'button');
    return { clip: pad(g.union(g.r(a.querySelector('.tab-intro') || a), g.r(save))), marks: [
      g.field('Display name') || g.r(a.querySelector('input')), g.field('Current password'), g.field('New password'), g.r(save)] };`),

  scene('team', `
    await g.go('Team'); await g.w(800);
    const a = g.adm();
    const t = a.querySelector('.team-table');
    const accessBtn = [...t.querySelectorAll('button')].find(b => b.textContent.trim() === 'Access');
    accessBtn.click(); await g.w(400);
    const pick = a.querySelector('.team-access-row');
    const addBtn = g.find('Add and create their link', 'button');
    return { clip: pad(g.union(g.r(t), g.r(pick))), marks: [
      g.r(t.querySelectorAll('tr')[2].querySelectorAll('td')[3]), g.r(accessBtn), g.r(pick.querySelector('.access-grid')),
      g.r(g.find('Save access', 'button', pick))] };`)
];
