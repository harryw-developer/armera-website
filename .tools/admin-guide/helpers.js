// Injected into the admin page: small helpers for finding things on screen.
window.__g = {
  w: ms => new Promise(r => setTimeout(r, ms)),
  norm: s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(),
  adm: () => document.querySelector('.adm'),
  visible: e => !!(e && e.getClientRects().length),
  find(text, sel, root) {
    const t = this.norm(text);
    const all = [...(root || document).querySelectorAll(sel || 'button,a,label,summary,h1,h2,h3,h4,p,span,select,legend,th,.qa-tile,.mrow')].filter(e => this.visible(e));
    return all.find(e => this.norm(e.textContent) === t) || all.find(e => this.norm(e.textContent).startsWith(t)) || null;
  },
  r(el) { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; },
  union(...rs) {
    rs = rs.flat().filter(Boolean);
    const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
    return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
  },
  // a label and the box that follows it
  field(text, root) {
    const l = this.find(text, 'label', root); if (!l) return null;
    let n = l.nextElementSibling; while (n && !this.visible(n)) n = n.nextElementSibling;
    return n ? this.union(this.r(l), this.r(n)) : this.r(l);
  },
  async go(section) {
    if (section === 'home') { const b = this.find('‹  Quick access', 'button') || this.find('‹ Your apps', 'button'); if (b) b.click(); await this.w(800); return; }
    const menu = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Menu');
    if (!document.querySelector('.adm-menu')) { menu.click(); await this.w(350); }
    const item = [...document.querySelectorAll('.adm-menu .mrow-go')].find(b => this.norm(b.textContent) === this.norm(section));
    if (!item) throw new Error('no section ' + section);
    item.click(); await this.w(2200);
  },
  async choose(selectIndex, optionText) {
    const s = this.adm().querySelectorAll('select')[selectIndex];
    const o = [...s.options].find(o => this.norm(o.textContent).startsWith(this.norm(optionText)));
    s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await this.w(1400);
  },
  async edit(productName) {
    const item = [...this.adm().querySelectorAll('.adm-list .item')].find(i => this.norm(i.textContent).startsWith(this.norm(productName)));
    [...item.querySelectorAll('button')].find(b => b.textContent.trim() === 'Edit').click(); await this.w(1600);
  },
  outline() {
    return [...this.adm().querySelectorAll('label,h3,summary,button,.imgrow,.codelink-row')].filter(e => this.visible(e))
      .map(e => Math.round(this.r(e).y) + '  ' + e.tagName.toLowerCase() + '  ' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 70)).join('\n');
  }
};
