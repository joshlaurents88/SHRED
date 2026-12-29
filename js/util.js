// Small shared helpers: safe templates, dates, numbers, actions, sheets, toasts.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ESC[c]);
const part = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('') : v == null || v === false || v === true ? '' : esc(v);
/** Tagged template that escapes every value unless it came from html`` or raw(). */
export const html = (s, ...v) => new Raw(s.reduce((o, p, i) => o + p + (i < v.length ? part(v[i]) : ''), ''));
export const raw = s => new Raw(s);

export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
export const r0 = n => Math.round(n || 0);
export const r1 = n => Math.round((n || 0) * 10) / 10;
export const fmt = n => r0(n).toLocaleString('en-US');
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

// Dates are always local. A day key is YYYY-MM-DD.
const p2 = n => String(n).padStart(2, '0');
export const dkey = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
export const dfmt = (k, o = { weekday: 'long', month: 'short', day: 'numeric' }) => dparse(k).toLocaleDateString('en-US', o);
export const relDay = k => k === dkey() ? 'Today' : k === addDays(dkey(), -1) ? 'Yesterday' : k === addDays(dkey(), 1) ? 'Tomorrow' : dfmt(k, { weekday: 'short', month: 'short', day: 'numeric' });
export const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + p2(m) : m) + ':' + p2(s % 60); };
/** Writes a running time in equal width digits, so it does not jitter. */
export const setClock = (el, s) => { if (el && el.textContent !== s) el.innerHTML = [...s].map(c => `<i class="${c === ':' ? 'co' : 'dg'}">${esc(c)}</i>`).join(''); };
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Icons: one 24px stroke set.
const I = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', food: 'M4 11h16a8 8 0 0 1-16 0zM8 20h8M9 7c0-1.500 1-1.500 1-3M14 7c0-1.500 1-1.500 1-3',
  lift: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', body: 'M3 12h4l2-6 4 13 3-9 1.500 2H21', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.500l4.500 4.500L19 7.500', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7', dots: 'M5 12h.01M12 12h.01M19 12h.01',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M11 8v8M13.500 8v8M16 8v8',
  label: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h3', spark: 'M12 3l2 6.500 6.500 2.500-6.500 2.500L12 21l-2-6.500L3.500 12 10 9.500z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500',
  camera: 'M4 8h3l1.500-2.500h7L17 8h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z', drop: 'M12 3.500s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z',
  scale: 'M5 4h14v16H5zM9 8a4 4 0 0 1 6 0l-2 2h-2z', chart: 'M4 17l5-5 4 3 7-8M4 20h16', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 13V9M9 2h6',
  star: 'M12 4l2.500 5.200 5.500.8-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.8z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', moon: 'M19 14.500A7.500 7.500 0 1 1 9.500 5a6 6 0 0 0 9.500 9.500z',
  flag: 'M6 21V4M6 5h11l-2.500 4 2.500 4H6', flame: 'M12 2c4 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-4 2.5-5 0 1.5 1 2.5 2 2.5 1.5 0 1-4-1.5-6.5z', leaf: 'M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19c4-4 7-6 11-7',
  cart: 'M3 4h2.500l2.300 11h10.200l2-8H6.500M9 20h.01M17 20h.01', week: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', wand: 'M5 19L16 8M14 4v3M19 9h-3M18 4l-1 1M20 14v2M9 4v2', play: 'M8 5l11 7-11 7z', pause: 'M9 6v12M15 6v12', minus: 'M5 12h14', bag: 'M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4', edit: 'M5 19l1-4L16 5l3 3L9 18z', ring: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', steps: 'M5 20v-6M12 20V9M19 20V4', heart: 'M12 20s-8-5-8-10.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15 12 20 12 20z', swap: 'M4 8h14l-3-3M20 16H6l3 3', phone: 'M7 2.500h10v19H7zM11 18.500h2',
};
export const icon = (n, size = 22) => raw(`<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`);

// Click actions: any element with data-act="name" runs actions.name(dataset, element, event).
export const actions = {};
export const act = o => Object.assign(actions, o);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) Promise.resolve(fn(el.dataset, el, e)).catch(err => { console.error(err); toast(err.message || 'Something went wrong'); });
});

let toastT;
export function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = html`<span>${msg}</span>${undo ? html`<button id="toast-undo">Undo</button>` : ''}`.s;
  if (undo) $('#toast-undo').onclick = () => { undo(); hide(); };
  const hide = () => { try { t.hidePopover(); } catch {} t.classList.remove('on'); };
  try { t.hidePopover?.(); t.showPopover?.(); } catch {}
  t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(hide, undo ? 6000 : 2600);
}

// The closed sheet slides away as a plain, inert copy, so a new sheet can open straight over it.
function leave(d) {
  if (calm.matches || !d.firstElementChild) return;
  const g = document.createElement('div'); g.className = 'sheet gone ' + (d.classList.contains('tall') ? 'tall' : ''); g.inert = true; g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--y', d.style.getPropertyValue('--y') || '0px');
  const c = d.firstElementChild.cloneNode(true); c.querySelectorAll('[id],[data-act],[name]').forEach(n => ['id', 'data-act', 'name'].forEach(a => n.removeAttribute(a))); g.append(c); document.body.append(g);
  setTimeout(() => g.remove(), 300);
}
const calm = matchMedia('(prefers-reduced-motion:reduce)');
/** Pull the sheet down by its header to dismiss it. */
function dragClose(d) {
  const h = $('header', d); let y0 = null, y = 0, t0 = 0;
  h.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; t0 = e.timeStamp; y = 0; h.setPointerCapture(e.pointerId); d.classList.add('drag'); });
  h.addEventListener('pointermove', e => { if (y0 == null) return; y = e.clientY - y0; if (y < 0) y *= .15; d.style.setProperty('--y', y + 'px'); });
  const up = e => { if (y0 == null) return; y0 = null; d.classList.remove('drag'); if (y > 120 || y / Math.max(1, e.timeStamp - t0) > .6 && y > 30) d.close(); else d.style.setProperty('--y', '0px'); };
  h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
}

/** Bottom sheet built on <dialog>. Returns the element; close with closeSheet(). */
const stack = [];
export function sheet(title, body, { onClose, cls = '' } = {}) {
  const d = document.createElement('dialog');
  d.className = 'sheet ' + cls;
  d.setAttribute('aria-label', title);
  d.innerHTML = html`<div class="sheet-in"><header><h2>${title}</h2><button class="round" data-act="sheet-close" aria-label="Close">${icon('x', 18)}</button></header><div class="sheet-body">${body}</div></div>`.s;
  d.addEventListener('close', () => { const i = stack.indexOf(d); if (i >= 0) stack.splice(i, 1); onClose?.(); leave(d); d.remove(); });
  dragClose(d);
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  document.body.append(d); stack.push(d); d.showModal();
  return d;
}
export const closeSheet = () => stack.at(-1)?.close();
export const closeAll = () => { while (stack.length) { const d = stack.at(-1); d.close(); if (stack.at(-1) === d) stack.pop(); } };
export const setBody = (d, body) => { $('.sheet-body', d).innerHTML = body.s; };
act({ 'sheet-close': () => closeSheet() });

export function ask(title, text, yes, danger) {
  return new Promise(res => {
    let ok = false;
    const d = sheet(title, html`<p class="soft">${text}</p><div class="row2"><button class="btn glass" data-act="sheet-close">Cancel</button><button class="btn ${danger ? 'danger' : ''}" id="ask-yes">${yes}</button></div>`, { onClose: () => res(ok), cls: 'small' });
    $('#ask-yes', d).onclick = () => { ok = true; d.close(); };
  });
}

export const r2 = v => Math.round(v * 100) / 100;
/** Servings: tap for halves, or type any amount. */
export const servRow = (v = 1, note = '') => html`<div class="step srv"><span>Servings${note ? html`<small>${note}</small>` : ''}</span><button type="button" class="round sm" data-sv="-1" aria-label="Fewer servings">${icon('minus', 16)}</button><input class="svn" type="text" inputmode="decimal" autocomplete="off" aria-label="Servings" value="${r2(v)}"><button type="button" class="round sm" data-sv="1" aria-label="More servings">${icon('plus', 16)}</button></div>`;
/** Wires the row up. `on(v)` hears every change; the returned function sets the number without calling it. */
export function servings(d, on) {
  const i = $('.svn', d), step = (v, up) => up ? v < .5 ? .5 : Math.floor(v * 2 + .001) / 2 + .5 : v <= .5 ? .25 : Math.ceil(v * 2 - .001) / 2 - .5;
  i.oninput = () => on(num(i.value)); i.onfocus = () => i.select();
  $$('[data-sv]', d).forEach(b => b.onclick = () => { const v = Math.min(50, step(num(i.value), b.dataset.sv === '1')); i.value = r2(v); on(v); });
  return v => { i.value = v > 0 ? r2(v) : ''; };
}
