import { html, icon, act, sheet, closeAll, toast, $, $$, r0, r1, fmt, uid, dkey, dfmt, addDays } from './util.js';
import { get, set, day, planDay, savePlan, settings } from './store.js';
import { totals } from './food.js';
import { askMeal } from './ask.js';
import { planFor, inOrder, zooOf, split, trained, monday, start, assign, missed, missCard } from './lift.js';
import { face } from './zoo.js';
import { library, mealOf, tintOf, photoOf, dish, logo, brandOf, mealTile, pickBrand, openMeal, logMeal, editMeal } from './meals.js';
import { BRANDS, pic, ingredient, shopName } from './kitchen.js';
import { takePhoto, isPhoto } from './photo.js';
import { listShelf, usd } from './lists.js';
import { render, state } from './main.js';

export const SLOTS = ['Breakfast', 'Lunch', 'Dinner'];
export const weekDays = (n = 0) => [...Array(7)].map((_, i) => addDays(monday(dkey()), n * 7 + i));
const cur = () => weekDays(state.week || 0);
export const planned = (k, s) => { const v = planDay(k).m[s]; return !v ? null : v.out ? { out: v.out, b: brandOf(v.out) || { name: v.name || 'Dinner out' } } : (m => m ? { m } : null)(mealOf(v)); };
const isLogged = (k, s, m) => day(k).items.some(e => e.meal === s && (!m || e.pm === m.id));
const setSlot = (k, s, v) => { const p = planDay(k), m = { ...p.m }; if (v) m[s] = v; else delete m[s]; savePlan(k, { ...p, m }); };
const weekName = () => ({ 0: 'This week', 1: 'Next week', '-1': 'Last week' })[state.week || 0] || `Week of ${dfmt(cur()[0], { month: 'short', day: 'numeric' })}`;
const steps = html`<span class="steps2"><button class="round sm" data-act="week-step" data-n="-1" aria-label="Previous week">${icon('left', 16)}</button><button class="round sm" data-act="week-step" data-n="1" aria-label="Next week">${icon('right', 16)}</button></span>`;

function workTile(k) {
  const p = planFor(k), done = trained(k), z = zooOf(p);
  return html`<button class="wt z-${z || 'rest'}" data-act="plan-w" data-day="${k}">${done ? html`<i class="ok">${icon('check', 12)}</i>` : ''}${p ? face(z) : icon('moon', 20)}<b>${p ? p.name : 'Rest'}</b><small>${done ? 'Done' : p ? `${p.ex.length} lifts` : planFor(addDays(k, 1)) ? `${planFor(addDays(k, 1)).name} next` : 'Recover'}</small></button>`;
}
function slotTile(k, s) {
  const x = planned(k, s);
  if (!x) return html`<button class="mt open" data-act="slot" data-day="${k}" data-slot="${s}" aria-label="Plan ${s.toLowerCase()}, ${dfmt(k)}">${icon('plus', 18)}<b>${s}</b></button>`;
  if (x.out) return html`<button class="mt open" data-act="slot" data-day="${k}" data-slot="${s}">${logo(x.b)}<b>${x.b.name}</b></button>`;
  return html`<button class="mt ${tintOf(x.m)}" data-act="slot" data-day="${k}" data-slot="${s}">${dish(x.m)}${isLogged(k, s, x.m) ? html`<i class="ok">${icon('check', 12)}</i>` : ''}<b>${x.m.name}</b></button>`;
}
const dayTotal = k => SLOTS.reduce((t, s) => { const m = planned(k, s)?.m; if (m) { const q = totals(m.items); t.k += q.k; t.p += q.p; t.n++; } return t; }, { k: 0, p: 0, n: 0 });

export function weekCard() {
  const days = cur(), t = dkey(), n = days.reduce((a, k) => a + dayTotal(k).n, 0), w = days.filter(k => planFor(k)).length;
  return html`<section class="planner"><header><div><h2>${weekName()}</h2><p class="ser">${w} ${w === 1 ? 'session' : 'sessions'}, ${n ? `${n} ${n === 1 ? 'meal' : 'meals'} planned` : 'no meals planned yet'}</p></div>${steps}</header>
  <div class="cols" tabindex="0" role="group" aria-label="Week plan">${days.map(k => { const q = dayTotal(k); return html`<article class="col ${k === t ? 'today' : ''} ${k < t ? 'past' : ''}"><h3>${dfmt(k, { weekday: 'short' })} <b>${+k.slice(8)}</b></h3>${workTile(k)}${SLOTS.map(s => slotTile(k, s))}<p>${q.n ? html`<b>${fmt(q.k)}</b> kcal, ${r0(q.p)} g P` : html`&nbsp;`}</p></article>`; })}</div>
  <div class="row2"><button class="btn glass" data-act="plan-fill">${icon('wand', 18)} Fill my week</button><button class="btn glass" data-act="food-tab" data-v="shop">${icon('cart', 18)} Groceries</button></div></section>`;
}
/** Bring today to the front when the planner first shows. */
export const showToday = () => { const c = $('.cols'), t = c && $('.col.today', c); if (t) c.scrollLeft = t.offsetLeft - c.offsetLeft - 16; };

function slotSheet(k, s) {
  const x = planned(k, s), title = `${s}, ${dfmt(k, { weekday: 'long' })}`;
  if (!x) return pickMeal(k, s);
  const q = x.m && totals(x.m.items), done = x.m && isLogged(k, s, x.m);
  const d = sheet(title, html`${x.m ? html`<div class="show ${tintOf(x.m)}">${dish(x.m, 'fall')}</div><h3>${x.m.name}</h3><p class="soft">${fmt(q.k)} kcal, ${r0(q.p)} g protein, ${r0(q.c)} g carbs, ${r0(q.f)} g fat</p>` : html`<div class="show open">${logo(x.b, 'xl')}</div><h3>${x.b.name}</h3>`}
    ${x.m ? k <= dkey() && !done ? html`<button class="btn" data-m="log">Log it</button>` : done ? html`<p class="good-line">${icon('check', 18)} Logged</p>` : '' : k <= dkey() ? html`<button class="btn" data-m="ai">${icon('spark', 18)} Ask Claude for the macros</button>` : ''}
    <div class="row2"><button class="btn glass" data-m="swap">Swap</button>${x.m ? html`<button class="btn glass" data-m="open">Details</button>` : ''}<button class="btn red" data-m="x">Remove</button></div>`, { cls: 'small' });
  d.addEventListener('click', e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; closeAll(); if (m === 'log') logMeal(x.m, k, s); if (m === 'ai') askMeal({ meal: s, brand: x.b, day: k }); if (m === 'swap') pickMeal(k, s); if (m === 'open') openMeal(x.m.id, { slot: s, k }); if (m === 'x') { setSlot(k, s, null); render(); } });
}
function pickMeal(k, s) {
  const all = library(), mine = all.filter(m => m.slot === s), rest = all.filter(m => m.slot !== s), eat = BRANDS.filter(b => b.kind === 'eat').slice(0, 14);
  const d = sheet(`${s}, ${dfmt(k, { weekday: 'long' })}`, html`<div class="grid2">${mine.map(m => mealTile(m, ''))}</div><h4>Eating out</h4><div class="brands row">${eat.map(b => html`<button data-out="${b.id}">${logo(b)}<small>${b.name}</small></button>`)}<button data-out="+"><i class="logo">${icon('search', 20)}</i><small>More</small></button></div><h4>Other meals</h4><div class="grid2">${rest.map(m => mealTile(m, ''))}</div><button class="btn glass" data-new="1">${icon('plus', 18)} New meal</button>`, { cls: 'tall' });
  const out = b => { const shop = get('shop', {}); if (b && !brandOf(b.id)) set('shop', { ...shop, stores: [...(shop.stores || []), { ...b, off: true }] }); closeAll(); if (b) { setSlot(k, s, { out: b.id, name: b.name }); render(); } };
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { closeAll(); setSlot(k, s, b.dataset.id); render(); } if (b.dataset.out) b.dataset.out === '+' ? pickBrand('Where', 'eat', out) : out(brandOf(b.dataset.out)); if (b.dataset.new) { closeAll(); editMeal(null, m => { setSlot(k, s, m.id); render(); }); } });
}
function workSheet(k) {
  const p = planFor(k), o = planDay(k).w, set1 = v => { savePlan(k, { ...planDay(k), w: v }); closeAll(); render(); };
  const d = sheet(dfmt(k, { weekday: 'long', month: 'short', day: 'numeric' }), html`${p && k === dkey() && !trained(k) ? html`<button class="btn fire" data-go="${p.id}">Start ${p.name}</button>` : ''}${k === dkey() ? missed().map(missCard) : ''}<p class="soft">${k >= dkey() ? 'Pick what this day is. If that workout was coming up later this week, the two days trade places.' : 'What this day was meant to be.'}</p><div class="menu">${split().map(x => html`<button data-w="${x.id}">${icon('lift')}<span><b>${x.name}</b><small>${x.ex.length} lifts, ${x.ex.reduce((n, e) => n + e.sets, 0)} sets</small></span>${p?.id === x.id ? icon('check', 18) : ''}</button>`)}<button data-w="rest">${icon('moon')}<span><b>Rest</b><small>No lifting this day</small></span>${!p ? icon('check', 18) : ''}</button>${o ? html`<button data-w="">${icon('swap')}<span><b>Back to my split</b><small>Undo the change for this day</small></span></button>` : ''}</div>`, { cls: 'small' });
  d.addEventListener('click', e => { const b = e.target.closest('[data-w],[data-go]'); if (!b) return; if (b.dataset.go) { closeAll(); return start(split().find(x => x.id === b.dataset.go)); } closeAll(); if (b.dataset.w) return assign(k, b.dataset.w); set1(undefined); });
}
/** Fills empty slots from the library. Aims at your targets, avoids the same dish two days running, and repeats a dish up to three times so groceries go further. No AI. */
/** The everyday cut meals and anything you saved yourself come up first. */
const STAPLES = new Set('s-chickenrice s-shake s-eggsausage s-steakpotato s-rotisserie s-chickenpotato s-grilled s-greekyogurt s-salmonrice'.split(' ')), stap = m => STAPLES.has(m.id) || !/^s-/.test(m.id);
export function fillWeek(days, lib = library()) {
  const t = settings(), used = {}, by = Object.fromEntries(SLOTS.map(s => [s, lib.filter(m => m.slot === s && !m.order).map(m => ({ m, q: totals(m.items) }))])), out = [];
  for (const k of days) SLOTS.forEach(s => { const m = planned(k, s)?.m; if (m) used[m.id] = (used[m.id] || 0) + 1; });
  let prev = new Set(SLOTS.map(s => planned(addDays(days[0], -1), s)?.m?.id));
  for (const k of days) {
    const opt = SLOTS.map(s => { const x = planned(k, s); return x ? [x.m ? { m: x.m, q: totals(x.m.items), kept: 1 } : { kept: 1, q: { k: t.kcal * .3, p: t.protein * .28 } }] : by[s]; }); let best, low = 1e9;
    for (const a of opt[0]) for (const b of opt[1]) for (const c of opt[2]) { const all = [a, b, c], kc = a.q.k + b.q.k + c.q.k, p = a.q.p + b.q.p + c.q.p; let v = Math.abs(kc - t.kcal * .88) / t.kcal * 1.4 + Math.max(0, t.protein * .92 - p) / t.protein * 1.6; for (const x of all) if (x.m && !x.kept) { const u = used[x.m.id] || 0; v += prev.has(x.m.id) ? .22 : 0; v += u >= (stap(x.m) ? 4 : 3) ? .8 : u === 2 && !stap(x.m) ? .12 : 0; v -= stap(x.m) ? .13 : 0; } if (v < low) { low = v; best = all; } }
    if (!best) continue; prev = new Set(best.map(x => x.m?.id)); best.forEach((x, i) => { if (x.kept) return; used[x.m.id] = (used[x.m.id] || 0) + 1; out.push([k, SLOTS[i], x.m.id]); });
  }
  return out;
}

// ---- groceries ----
// names: your own name or photo for an ingredient, every week. week: this week's amounts and deletions.
const shop = () => ({ stores: [], map: {}, extra: [], got: {}, names: {}, week: {}, ...get('shop', {}) }), saveShop = o => set('shop', { ...shop(), ...o });
const wkOf = () => cur()[0];
const saveWeek = (k, o) => { const s = shop(), w = wkOf(), was = s.week[w] || {}, keep = Object.fromEntries(Object.entries(s.week).filter(([d]) => d >= addDays(w, -28))); saveShop({ week: { ...keep, [w]: { ...was, [k]: { ...was[k], ...o } } } }); };
/** Takes an item off this week's list, planned or your own, and can put it back. */
function dropItem(k, name) { const before = shop(), x = before.extra.find(q => q.id === k); x ? saveShop({ extra: before.extra.filter(q => q.id !== k) }) : saveWeek(k, { gone: true }); render(); toast(`Deleted ${name}`, () => { x ? saveShop({ extra: [...shop().extra.filter(q => q.id !== k), x] }) : saveWeek(k, { gone: false }); render(); }); }
/** Adds bought-as-is items to the week on screen, skipping ones already there. Names a store that is not on your list yet, and it joins. */
export function addExtras(list, store) {
  const was = shop(), wk = wkOf(), have = new Set(was.extra.filter(x => x.wk === wk).map(x => x.name.toLowerCase())), add = list.filter(i => !have.has(i.name.toLowerCase())).map(({ name, qty: q, price, img, from }) => ({ id: uid(), name, qty: q || '', price: price || null, img, from, wk, ...(store ? { store: store.id } : {}) }));
  if (!add.length) return toast('Those are already on your list');
  const mine = was.stores.find(x => x.id === store?.id), stores = !store ? was.stores : mine ? was.stores.map(x => x === mine ? { ...x, off: false } : x) : [...was.stores, { id: store.id, name: store.name, ...(store.src ? {} : { kind: 'shop' }) }];
  saveShop({ extra: [...was.extra, ...add], stores }); render();
  toast(`Added ${add.length} ${add.length > 1 ? 'items' : 'item'} to ${weekName().toLowerCase()}`, () => { const ids = new Set(add.map(x => x.id)); saveShop({ extra: shop().extra.filter(x => !ids.has(x.id)), stores: was.stores }); render(); });
}
/** What is on the week's list now, ready to save as a premade list. */
export function listNow() {
  const s = shop(), wk = wkOf(), w = s.week[wk] || {};
  return [...needs().list.filter(e => !w[e.key]?.gone).map(e => ({ name: s.names[e.key]?.name || e.name, qty: w[e.key]?.qty || qty(e), price: null, img: s.names[e.key]?.img })), ...s.extra.filter(x => x.wk === wk).map(x => ({ name: x.name, qty: x.qty || '', price: x.price || null, img: x.img }))];
}
/** Every ingredient the planned week needs, added up. */
export function needs(days = cur()) {
  const by = new Map(), count = new Map();
  for (const k of days) for (const s of SLOTS) { const m = planned(k, s)?.m; if (!m) continue; count.set(m.id, (count.get(m.id) || 0) + 1); for (const i of m.items) { if (!i.g) continue; const n = shopName(i.name), e = by.get(n) || { key: n, name: n, src: i.name, g: 0, per: new Map() }; e.g += i.g; e.per.set(m.id, (e.per.get(m.id) || 0) + i.g); by.set(n, e); } }
  return { list: [...by.values()].sort((a, b) => b.g - a.g), meals: [...count.keys()].map(mealOf), total: [...count.values()].reduce((a, b) => a + b, 0) };
}
const qty = e => /^egg$/i.test(e.name) ? `${Math.ceil(e.g / 50)} eggs` : settings().unit === 'lb' && e.g >= 340 ? `${r1(e.g / 453.6)} lb` : `${r0(e.g)} g`;
const WORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
export function shopPage() {
  const s = shop(), { list: every, meals, total } = needs(), wk = wkOf(), wkd = s.week[wk] || {}, list = every.filter(e => !wkd[e.key]?.gone).map(e => ({ ...e, name: s.names[e.key]?.name || e.name, img: s.names[e.key]?.img, amt: wkd[e.key]?.qty })), gone = every.length - list.length, ed = !!state.shopEdit, got = new Set(s.got[wk] || []), stores = s.stores.filter(x => !x.off), home = stores[0]?.id;
  const extra = s.extra.filter(x => x.wk === wk).map(x => ({ key: x.id, name: x.name, extra: 1, st: x.store, img: x.img, amt: x.qty, price: x.price, from: x.from })), of = e => stores.some(x => x.id === (e.st || s.map[e.key])) ? e.st || s.map[e.key] : home, all = [...list, ...extra], share = list.filter(e => e.per.size > 1).sort((a, b) => b.per.size - a.per.size || !!ingredient(b.src).img - !!ingredient(a.src).img || b.g - a.g), star = share.find(e => ingredient(e.src).img), hits = m => share.filter(e => e.per.has(m.id)).length, cols = [...meals].sort((a, b) => hits(b) - hits(a)).slice(0, 6), rows = share.filter(e => cols.filter(m => e.per.has(m.id)).length > 1).slice(0, 7), left = all.filter(e => !got.has(e.key)).length;
  const row = e => { const im = isPhoto(e.img) ? e.img : ingredient(e.src || e.name).img; return html`<li class="${got.has(e.key) && !ed ? 'got' : ''}">${ed ? html`<button class="delb" data-act="shop-del" data-k="${e.key}" data-n="${e.name}" aria-label="Delete ${e.name}">${icon('minus', 16)}</button>` : html`<button class="tickb" data-act="shop-got" data-k="${e.key}" aria-pressed="${String(got.has(e.key))}" aria-label="${e.name}">${icon('check', 14)}</button>`}${im ? html`<img src="${pic(im)}" alt="" loading="lazy">` : html`<i class="mono">${e.name[0]}</i>`}<button class="gi" data-act="shop-item" data-k="${e.key}"><b>${e.name}</b><small>${e.extra ? `${e.from || 'Added by you'}${e.price ? `, ${usd(e.price)}` : ''}` : `${e.per.size} ${e.per.size > 1 ? 'meals' : 'meal'}`}</small></button><button class="amt" data-act="shop-item" data-k="${e.key}" aria-label="Edit ${e.name}">${e.amt || (e.extra ? '' : qty(e))}${icon('edit', 15)}</button></li>`; };
  const u = star && ingredient(star.src).unit;
  return html`<header class="sec"><div><h2>${weekName()}</h2><p class="ser">${all.length ? `${left} left to buy${total ? ` for ${total} ${total > 1 ? 'meals' : 'meal'}` : ''}` : 'Plan meals and this list writes itself'}</p></div>${steps}</header>
  <form class="addrow" id="shop-add"><input id="shop-new" placeholder="Add an item" aria-label="Add an item" autocomplete="off"><input id="shop-qty" placeholder="Amount" aria-label="Amount" autocomplete="off"><button class="btn" aria-label="Add">${icon('plus', 20)}</button></form>
  ${all.length || gone ? html`<div class="editbar"><button class="chip ${ed ? 'on' : ''}" data-act="shop-edit" aria-pressed="${String(ed)}">${icon(ed ? 'check' : 'edit', 16)} ${ed ? 'Done' : 'Edit list'}</button>${all.length && !ed ? html`<button class="chip" data-act="list-jump">${icon('cart', 16)} Premade lists</button>` : ''}${ed && got.size ? html`<button class="chip" data-act="shop-clear">Delete ticked</button>` : ''}${gone ? html`<button class="chip" data-act="shop-back">Restore ${gone} deleted</button>` : ''}</div>` : ''}
  ${!list.length && !extra.length ? html`<section class="bone card empty"><img src="${pic('spinach')}" alt=""><img src="${pic('eggs')}" alt=""><img src="${pic('avocado')}" alt=""><p>Nothing planned for this week.</p><button class="btn" data-act="plan-fill">${icon('wand', 18)} Fill my week</button></section>` : ''}
  ${all.length ? '' : listShelf()}
  <section class="bone card stores"><header><h2 class="h">Your stores</h2><button class="link" data-act="shop-store">Add store</button></header><div class="brands row">${stores.map(b => html`<button data-act="shop-storem" data-id="${b.id}">${logo(brandOf(b.id))}<small>${b.name}</small></button>`)}<button data-act="shop-store"><i class="logo add">${icon('plus', 20)}</i><small>Add</small></button></div></section>
  ${(stores.length ? stores : [{ id: undefined, name: 'Groceries' }]).map(b => { const it = all.filter(e => of(e) === b.id); return it.length ? html`<section class="bone card list"><header>${b.id ? logo(brandOf(b.id), 'sm') : ''}<h2 class="h">${b.name}</h2><span>${it.filter(e => got.has(e.key)).length} of ${it.length}</span></header><ul>${[...it.filter(e => !got.has(e.key)), ...it.filter(e => got.has(e.key))].map(row)}</ul></section>` : ''; })}
  ${all.length ? listShelf() : ''}
  ${star ? html`<section class="bone card share"><img src="${pic(ingredient(star.src).img)}" alt=""><h2>${u ? `One ${u} of ${star.name.split(',')[0].replace(/^(?!Greek)./, c => c.toLowerCase())}` : star.name},<br>${WORD[star.per.size] || star.per.size} meals</h2><div class="splitbar">${[...star.per].map(([id, g]) => html`<i class="${tintOf(mealOf(id))}" style="flex:${r0(g)}" title="${mealOf(id).name}">${r0(g)} g</i>`)}</div><p class="soft tiny">${[...star.per.keys()].map(id => mealOf(id).name).join(', ')}</p></section>` : ''}
  ${rows.length > 1 ? html`<section class="bone card overlap"><h2>Where your meals overlap</h2><table><thead><tr><th><span class="vh">Ingredient</span></th>${cols.map(m => html`<th><span class="th ${tintOf(m)}" title="${m.name}"><img src="${pic(photoOf(m))}" alt="${m.name}"></span></th>`)}</tr></thead><tbody>${rows.map(e => html`<tr><th>${e.name}</th>${cols.map(m => html`<td>${e.per.has(m.id) ? html`<i class="${tintOf(m)}" role="img" aria-label="Yes"></i>` : ''}</td>`)}</tr>`)}</tbody></table></section>` : ''}`;
}
document.addEventListener('submit', e => { if (e.target.id !== 'shop-add') return; e.preventDefault(); const n = $('#shop-new').value.trim(); if (!n) return; saveShop({ extra: [...shop().extra, { id: uid(), name: n, wk: wkOf(), qty: $('#shop-qty').value.trim() }] }); render(); $('#shop-new').focus({ preventScroll: true }); });

act({
  'week-step': ({ n }) => { state.week = Math.max(-8, Math.min(8, (state.week || 0) + +n)); render(); },
  slot: ({ day: k, slot }) => { closeAll(); slotSheet(k, slot); }, 'plan-w': ({ day: k }) => workSheet(k),
  'plan-fill': () => {
    const days = cur().filter(k => k >= dkey()); if (!days.length) return toast('That week is over'); const add = fillWeek(days); if (!add.length) return toast('Every meal is already planned');
    add.forEach(([k, s, id]) => setSlot(k, s, id)); render(); toast(`Planned ${add.length} meals`, () => { add.forEach(([k, s]) => setSlot(k, s, null)); render(); });
  },
  'shop-got': ({ k }) => { const wk = cur()[0], g = new Set(shop().got[wk] || []); g.has(k) ? g.delete(k) : g.add(k); navigator.vibrate?.(10); saveShop({ got: { ...shop().got, [wk]: [...g] } }); render(); },
  'shop-store': () => pickBrand('Add a store', 'shop', b => { if (!b) return; const s = shop(); saveShop({ stores: [...s.stores.filter(x => x.id !== b.id), { id: b.id, name: b.name, ...(b.src ? {} : { kind: 'shop' }) }] }); render(); toast(s.stores.some(x => !x.off) ? `Added ${b.name}. Tap an item to move it there.` : `Added ${b.name}`); }),
  'shop-storem': ({ id }) => { const s = shop(), b = s.stores.find(x => x.id === id), d = sheet(b.name, html`<div class="menu"><button data-m="first">${icon('star')}<span><b>Make it my main store</b><small>New items land here first</small></span></button><button class="red" data-m="x">${icon('trash')} Remove store</button></div>`, { cls: 'small' }); $('.menu', d).onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; const r = s.stores.filter(x => x.id !== id); saveShop({ stores: m === 'x' ? r : [b, ...r] }); closeAll(); render(); }; },
  'shop-edit': () => { state.shopEdit = !state.shopEdit; render(); },
  'shop-del': ({ k, n }) => dropItem(k, n),
  'shop-back': () => { const s = shop(), w = wkOf(), o = Object.fromEntries(Object.entries(s.week[w] || {}).map(([k, v]) => [k, { ...v, gone: false }])); saveShop({ week: { ...s.week, [w]: o } }); render(); },
  'shop-clear': () => { const old = shop(), w = wkOf(), g = new Set(old.got[w] || []), wk = { ...old.week[w] }; g.forEach(k => { if (!old.extra.some(x => x.id === k)) wk[k] = { ...wk[k], gone: true }; }); saveShop({ extra: old.extra.filter(x => !g.has(x.id)), week: { ...old.week, [w]: wk }, got: { ...old.got, [w]: [] } }); render(); toast(`Deleted ${g.size} ${g.size > 1 ? 'items' : 'item'}`, () => { saveShop({ extra: old.extra, week: old.week, got: old.got }); render(); }); },
  'shop-item': ({ k }) => {
    const s = shop(), e = needs().list.find(x => x.key === k), x = s.extra.find(q => q.id === k), stores = s.stores.filter(q => !q.off), own = s.names[k] || {}, w = s.week[wkOf()]?.[k] || {}; if (!e && !x) return;
    const name = x?.name || own.name || e.name; let img = x ? x.img : own.img, st = x ? x.store : s.map[k];
    const d = sheet('Edit item', html`<div class="itemtop"><button id="it-pic" aria-label="Change photo"></button><label class="field">Name<input id="it-name" value="${name}" autocomplete="off"></label></div>
      <label class="field">Amount to buy<input id="it-qty" value="${x ? x.qty || '' : w.qty || qty(e)}" placeholder="2 lb" autocomplete="off"></label>
      ${e ? html`<ul class="plain">${[...e.per].map(([id, g]) => html`<li>${mealOf(id).name}<span>${r0(g)} g</span></li>`)}</ul>` : ''}
      <h4>Buy it at</h4>${stores.length ? html`<div class="brands row" id="it-st">${stores.map(b => html`<button data-st="${b.id}" aria-pressed="${String(b.id === (st || stores[0].id))}">${logo(brandOf(b.id))}<small>${b.name}</small></button>`)}</div>` : html`<button class="btn glass" data-act="shop-store">Add a store</button>`}
      <button class="btn" id="it-save">Save</button><button class="btn red" id="it-del">${icon('trash', 18)} Delete from list</button>`);
    const look = () => { const q = isPhoto(img) ? img : ingredient(e?.src || name).img; $('#it-pic', d).innerHTML = html`${q ? html`<img src="${pic(q)}" alt="">` : html`<i class="mono">${name[0]}</i>`}<span>${icon('camera', 14)}</span>`.s; }; look();
    $('#it-pic', d).onclick = () => { const got = id => { img = id; look(); }; if (!isPhoto(img)) return takePhoto(got); const m = sheet('Photo', html`<div class="menu"><button data-m="new">${icon('camera')} Take or choose another</button><button class="red" data-m="x">${icon('trash')} Remove photo</button></div>`, { cls: 'small' }); $('.menu', m).onclick = q => { const v = q.target.closest('[data-m]')?.dataset.m; if (!v) return; m.close(); v === 'new' ? takePhoto(got) : got(null); }; };
    if ($('#it-st', d)) $('#it-st', d).onclick = ev => { const b = ev.target.closest('[data-st]'); if (!b) return; st = b.dataset.st; $$('[data-st]', d).forEach(q => q.setAttribute('aria-pressed', q === b)); };
    $('#it-save', d).onclick = () => {
      const n = $('#it-name', d).value.trim(), q = $('#it-qty', d).value.trim(); if (!n) return toast('Give it a name');
      if (x) saveShop({ extra: s.extra.map(o => o.id === k ? { ...o, name: n, qty: q, img, store: st } : o) });
      else { saveShop({ names: { ...s.names, [k]: { name: n === e.name ? undefined : n, img } }, map: st ? { ...s.map, [k]: st } : s.map }); saveWeek(k, { qty: q && q !== qty(e) ? q : undefined }); }
      closeAll(); render();
    };
    $('#it-del', d).onclick = () => { closeAll(); dropItem(k, name); };
  },
});
