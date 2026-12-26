import { html, icon, act, sheet, closeAll, toast, $, $$, num, r0, uid } from './util.js';
import { get, set } from './store.js';
import { TINTS, pic, ingredient } from './kitchen.js';
import { LISTS } from './pantry.js';
import { logo, brandOf, pickBrand } from './meals.js';
import { addExtras, listNow } from './plan.js';
import { takePhoto, isPhoto } from './photo.js';
import { render } from './main.js';

// ---- premade lists: yours first, then the bundled ones you have not changed or deleted ----
const own = () => get('lists', []), hidden = () => get('listhide', []);
export const lists = () => { const ids = new Set(own().map(l => l.id)), hid = hidden(); return [...own(), ...LISTS.filter(l => !ids.has(l.id) && !hid.includes(l.id))]; };
const listOf = id => lists().find(l => l.id === id);
const save = ({ starter, ...l }) => set('lists', own().some(o => o.id === l.id) ? own().map(o => o.id === l.id ? l : o) : [l, ...own()]);
const face = (i, cls = '') => { const im = isPhoto(i.img) ? i.img : ingredient(i.name).img; return im ? html`<img class="${cls}" src="${pic(im)}" alt="" loading="lazy" decoding="async">` : html`<i class="mono ${cls}">${(i.name || '?')[0]}</i>`; };
const cost = l => { const t = l.items.reduce((n, i) => n + (i.price || 0), 0), all = l.items.length && l.items.every(i => i.price); return !t ? '' : all ? `$${r0(t)}` : `from $${r0(t)}`; };
export const usd = n => '$' + (n % 1 ? n.toFixed(2) : n);
const count = n => `${n} ${n === 1 ? 'item' : 'items'}`;

export function listShelf() {
  const hid = hidden().filter(id => LISTS.some(l => l.id === id)).length;
  return html`<section class="shelf"><header><h2>Premade lists</h2><button class="link" data-act="list-new">New list</button></header><div class="shelfrow">${lists().map(l => { const seen = new Set(), top = l.items.filter(i => { const p = isPhoto(i.img) || ingredient(i.name).img; return p && !seen.has(p) && seen.add(p); }).slice(0, 3); return html`<button class="plist ${l.tint}" data-act="list-open" data-id="${l.id}"><span class="heap n${top.length}">${top.map(i => face(i))}</span>${l.store ? logo(brandOf(l.store), 'tag') : ''}<b>${l.name}</b><small>${count(l.items.length)}${cost(l) ? `, ${cost(l)}` : ''}</small></button>`; })}${hid ? html`<button class="plist back" data-act="list-back">${icon('swap', 22)}<b>Restore ${hid} deleted</b></button>` : ''}</div></section>`;
}

function openList(id) {
  const l = listOf(id); if (!l) return; const off = new Set(), b = l.store && brandOf(l.store), priced = l.items.some(i => i.price);
  const d = sheet(l.name, html`<div class="lhead">${b ? logo(b) : ''}<p class="ser">${l.note || count(l.items.length)}</p></div>
    <ul class="pick">${l.items.map((i, n) => html`<li><button data-n="${n}" aria-pressed="true"><span class="tickc">${icon('check', 14)}</span>${face(i)}<span><b>${i.name}</b><small>${i.qty}</small></span>${i.price ? html`<em>${usd(i.price)}</em>` : ''}</button></li>`)}</ul>
    ${priced ? html`<p class="soft tiny">${l.starter ? 'Prices are what the video showed that day. Expect yours to differ.' : 'Prices are the ones saved with this list.'}</p>` : ''}
    <button class="btn" id="li-add"></button><div class="row2"><button class="btn glass" id="li-edit">${icon('edit', 18)} Edit</button><button class="btn red" id="li-del">${icon('trash', 18)} Delete</button></div>`, { cls: 'tall' });
  const show = () => { const n = l.items.length - off.size; $('#li-add', d).textContent = n ? `Add ${count(n)} to groceries` : 'Pick something first'; $('#li-add', d).disabled = !n; }; show();
  $('.pick', d).onclick = e => { const q = e.target.closest('[data-n]'); if (!q) return; const n = +q.dataset.n; off.has(n) ? off.delete(n) : off.add(n); q.setAttribute('aria-pressed', !off.has(n)); show(); };
  $('#li-add', d).onclick = () => { closeAll(); addExtras(l.items.filter((_, n) => !off.has(n)).map(i => ({ ...i, from: l.name })), b || null); };
  $('#li-edit', d).onclick = () => { closeAll(); editList(l); };
  $('#li-del', d).onclick = () => { closeAll(); dropList(l); };
}
function dropList(l) {
  const a = own(), h = hidden(); set('lists', a.filter(x => x.id !== l.id)); if (LISTS.some(x => x.id === l.id)) set('listhide', [...h, l.id]);
  render(); toast(`Deleted ${l.name}`, () => { set('lists', a); set('listhide', h); render(); });
}

function editList(src) {
  const l = structuredClone(src || { id: uid(), name: '', note: '', store: null, items: [] }), had = !!listOf(l.id); l.tint ||= TINTS[own().length % TINTS.length]; let brand = l.store && brandOf(l.store);
  const d = sheet(had ? 'Edit list' : 'New list', html`<label class="field">Name<input id="le-name" value="${l.name}" placeholder="Sunday Costco run" autocomplete="off"></label><button class="storepick" id="le-store"></button><ul class="lrows" id="le-rows"></ul><button class="btn glass" id="le-add">${icon('plus', 18)} Add item</button><button class="btn" id="le-save">Save list</button>${had ? html`<button class="btn red" id="le-del">${icon('trash', 18)} Delete list</button>` : ''}`, { cls: 'tall' });
  const store = () => { $('#le-store', d).innerHTML = html`${brand ? logo(brand, 'sm') : html`<i class="logo sm add">${icon('plus', 18)}</i>`}<span><b>${brand ? brand.name : 'Any store'}</b><small>${brand ? 'Tap to change store' : 'Tap to choose a store'}</small></span>`.s; };
  const rows = () => { $('#le-rows', d).innerHTML = html`${l.items.map((i, n) => html`<li><button class="lpic" data-pic="${n}" aria-label="Photo of ${i.name || 'item'}">${face(i)}</button><input data-n="${n}" data-f="name" value="${i.name}" placeholder="Item" aria-label="Item" autocomplete="off"><button class="round sm bare" data-rm="${n}" aria-label="Delete ${i.name || 'item'}">${icon('x', 16)}</button><input data-n="${n}" data-f="qty" value="${i.qty || ''}" placeholder="Amount" aria-label="Amount" autocomplete="off"><label class="usd"><span>$</span><input data-n="${n}" data-f="price" inputmode="decimal" value="${i.price || ''}" placeholder="Price" aria-label="Price" autocomplete="off"></label></li>`)}`.s; };
  store(); rows();
  d.addEventListener('input', e => { const { n, f } = e.target.dataset; if (f) l.items[n][f] = f === 'price' ? num(e.target.value) || null : e.target.value; });
  d.addEventListener('change', e => { if (e.target.dataset.f === 'name') $(`[data-pic="${e.target.dataset.n}"]`, d).innerHTML = face(l.items[e.target.dataset.n]).s; });
  d.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { rm, pic: p } = b.dataset;
    if (rm) { l.items.splice(rm, 1); rows(); }
    if (p) takePhoto(id => { l.items[p].img = id; rows(); });
    if (b.id === 'le-add') { l.items.push({ name: '', qty: '', price: null }); rows(); $$('[data-f=name]', d).at(-1).focus(); }
    if (b.id === 'le-store') pickBrand('Store', 'shop', x => { brand = x; if (x && !brandOf(x.id)) { const s = get('shop', {}); set('shop', { ...s, stores: [...(s.stores || []), { ...x, off: true }] }); } store(); }, true);
    if (b.id === 'le-del') { closeAll(); dropList(l); }
    if (b.id === 'le-save') {
      l.name = $('#le-name', d).value.trim(); l.store = brand?.id || null; l.items = l.items.map(i => ({ ...i, name: i.name.trim() })).filter(i => i.name);
      if (!l.name) { $('#le-name', d).focus(); return toast('Give it a name'); } if (!l.items.length) { rows(); return toast('Add an item first'); }
      save(l); closeAll(); render(); toast('List saved');
    }
  });
}
act({
  'list-jump': () => $('.shelf').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }),
  'list-open': ({ id }) => openList(id),
  'list-new': () => { const now = listNow(); if (!now.length) return editList(); const d = sheet('New list', html`<div class="menu"><button data-m="now">${icon('copy')}<span><b>Copy this list</b><small>${count(now.length)} from the week on screen</small></span></button><button data-m="new">${icon('plus')}<span><b>Start empty</b><small>Type your own items</small></span></button></div>`, { cls: 'small' }); $('.menu', d).onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; closeAll(); editList(m === 'now' ? { id: uid(), name: '', note: '', store: null, items: now } : null); }; },
  'list-back': () => { set('listhide', []); render(); toast('Lists are back'); },
});
