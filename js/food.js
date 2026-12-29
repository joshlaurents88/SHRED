import { html, icon, act, sheet, setBody, closeSheet, closeAll, ask, toast, $, $$, num, r0, r1, fmt, uid, dkey, addDays, relDay, r2, servRow, servings } from './util.js';
import { get, set, day, saveDay, settings } from './store.js';
import { FOODS } from './data.js';
import { waterCard } from './daily.js';
import { pasteBar } from './paste.js';
import { goalsPage, paintGoals } from './goals.js';
import { library, mealsPage, saveMeal, photoOf, tintOf, mealOf, brandOf, logo } from './meals.js';
import { shopPage, planned, SLOTS } from './plan.js';
import { planFor } from './lift.js';
import { pic, BRANDS } from './kitchen.js';
import { scanBarcode, lookup, searchOnline } from './scan.js';
import { runAI, aiState } from './ai.js';
import { savePhoto } from './photo.js';
import { ingredient } from './kitchen.js';
import { energyCard } from './ring.js';
import { render, state, go } from './main.js';

export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const NUT = ['k', 'p', 'c', 'f', 'fi', 'su', 'na'];
const NAMES = { k: 'Calories', p: 'Protein', c: 'Carbs', f: 'Fat', fi: 'Fiber', su: 'Sugar', na: 'Sodium' };
export const nowMeal = () => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 21 ? 'Dinner' : 'Snacks'; };
export const totals = items => items.reduce((t, e) => { NUT.forEach(n => t[n] += e[n] || 0); return t; }, { k: 0, p: 0, c: 0, f: 0, fi: 0, su: 0, na: 0 });
const scale = (per, g) => Object.fromEntries(NUT.map(n => [n, (per[n] || 0) * g / 100]));

// ---- food library (everything logged once is reusable offline, without AI) ----
const mine = () => get('foods', []);
export const myFoods = mine;
function remember(food, g) {
  const old = mine().find(f => f.id === food.id);
  const f = { ...food, last: g || old?.last, n: (old?.n || 0) + (g ? 1 : 0), at: Date.now() };
  set('foods', [f, ...mine().filter(x => x.id !== f.id)].slice(0, 600));
  return f;
}
const find = id => mine().find(f => f.id === id) || FOODS.find(f => f.id === id);
let online = [];
const findAny = id => find(id) || online.find(f => f.id === id);

export function addEntries(dayKey, list, name) {
  const d = day(dayKey), add = list.map(e => ({ ...e, id: uid(), t: Date.now() }));
  saveDay(dayKey, { ...d, items: [...d.items, ...add] });
  const ids = new Set(add.map(e => e.id));
  toast(`Added ${name || (add.length > 1 ? add.length + ' items' : add[0].name)}`, () => { const n = day(dayKey); saveDay(dayKey, { ...n, items: n.items.filter(e => !ids.has(e.id)) }); render(); });
  render();
}
export const addWater = (k, ml) => { const d = day(k); saveDay(k, { ...d, water: Math.max(0, d.water + ml) }); render(); };

// ---- page ----
export const macroBars = (s, t, rows) => html`<div class="macros ${rows ? 'rows' : ''}">${[['p', 'Protein', t.protein], ['c', 'Carbs', t.carbs], ['f', 'Fat', t.fat]].map(([k, n, g]) => html`<div><span><i class="key ${k}"></i>${n}</span><b><em data-n="m${k}">${r0(s[k])}</em><small> / ${g} g</small></b><u class="bar"><i class="${k}" data-w="m${k}" style="width:${Math.min(100, s[k] / (g || 1) * 100)}%"></i></u></div>`)}</div>`;

/** The plate shows the last photographed meal you logged, then the next one planned, then a full plate. */
function onPlate(k, d) {
  const last = [...d.items].reverse().map(e => e.pm && mealOf(e.pm)).find(Boolean); if (last) return { m: last, note: 'Last logged' };
  const next = SLOTS.map(s => [s, planned(k, s)?.m]).find(([s, m]) => m && !d.items.some(e => e.meal === s)); return next ? { m: next[1], note: `${next[0]} planned` } : {};
}
let plateKey;
export function plateCard(s, t, k) {
  const left = r0(t.kcal - s.k), pct = r0(s.k / (t.kcal || 1) * 100), { m, note } = onPlate(k, day(k)), p = planFor(k), R = 46, C = 2 * Math.PI * R;
  return html`<section class="bone card fueling" id="fueling" data-dish="${m ? photoOf(m) : 'plate'}">
    <header><div><p class="lab">Daily calories</p><p class="cal"><b data-n="kcal">${fmt(s.k)}</b><span>/ ${fmt(t.kcal)} kcal</span></p></div><em class="pill"><b>${fmt(Math.abs(left))} kcal ${left < 0 ? 'over' : 'left'}</b><span>${pct}% fueled</span></em></header>
    <div class="dishrow"><div class="disc"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="rg" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8453a"/><stop offset=".55" stop-color="#ec8a3c"/><stop offset="1" stop-color="#f2b84f"/></linearGradient></defs><circle cx="50" cy="50" r="${R}" class="tr"/><circle cx="50" cy="50" r="${R}" class="arc" data-arc="${clamp01(s.k / (t.kcal || 1))}" data-c="${C.toFixed(2)}" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - clamp01(s.k / (t.kcal || 1)))).toFixed(2)}"/></svg><img id="dish" class="${m ? 'one' : ''}" src="${pic(m ? photoOf(m) : 'plate')}" alt="${m ? m.name : 'A full plate'}"></div>
      <ul class="mac3">${[['p', 'Protein', t.protein], ['c', 'Carbs', t.carbs], ['f', 'Fat', t.fat]].map(([q, n, g]) => html`<li><span><i class="key ${q}"></i>${n}</span><b><em data-n="m${q}">${r0(s[q])}</em>g<small> / ${g}g</small></b><u class="bar"><i class="${q}" data-w="m${q}" style="width:${Math.min(100, s[q] / (g || 1) * 100)}%"></i></u><small>${g - s[q] >= .5 ? `${r0(g - s[q])}g left` : 'Target met'}</small></li>`)}</ul><svg class="wires" aria-hidden="true">${['p', 'c', 'f'].map(q => html`<g class="${q}"><path pathLength="1"/><circle r="4.500"/><circle r="2"/></g>`)}</svg></div>
    ${m ? html`<p class="ser onplate">${note}: ${m.name}</p>` : ''}</section>`;
}
const clamp01 = v => Math.max(0, Math.min(1, v)), calm = matchMedia('(prefers-reduced-motion:reduce)');
/** Draws the callout lines, and drops the plate in when the page opens or the dish changes. */
export function foodFigure(fresh) {
  paintGoals();
  const box = $('#fueling'), row = box && $('.dishrow', box); if (!row) return;
  const wire = () => { if (!row.isConnected) return removeEventListener('resize', wire); const b = row.getBoundingClientRect(), i = $('.disc', row).getBoundingClientRect(), whole = box.dataset.dish === 'plate', at = whole ? { p: [.52, .60], c: [.71, .36], f: [.21, .53] } : { p: [.56, .34], c: [.70, .52], f: [.38, .62] }; $$('.mac3 li', row).forEach((li, n) => { const q = 'pcf'[n], g = $(`.wires .${q}`, row), r = $('span', li).getBoundingClientRect(), x = i.left - b.left + at[q][0] * i.width, y = i.top - b.top + at[q][1] * i.height, lx = r.left - b.left - 7, ly = r.top + r.height / 2 - b.top; g.children[0].setAttribute('d', q === 'c' ? `M${x} ${y}H${(x + lx) / 2 + 8}V${ly}H${lx}` : `M${x} ${y}V${ly}H${lx}`); for (const c of [g.children[1], g.children[2]]) { c.setAttribute('cx', x); c.setAttribute('cy', y); } }); };
  wire(); addEventListener('resize', wire);
  const key = box.dataset.dish, drop = fresh || plateKey !== key; plateKey = key; if (!drop || calm.matches) return;
  const im = $('#dish', row), E = 'cubic-bezier(.2,.9,.25,1)'; im.animate([{ transform: 'translateY(-26px) rotate(0) scale(1.06)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 700, easing: E });
  $$('.wires path', row).forEach((p, i) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, delay: 380 + i * 90, easing: E, fill: 'backwards' })); $$('.wires circle', row).forEach((c, i) => c.animate([{ opacity: 0, r: 0 }, { opacity: 1 }], { duration: 300, delay: 340 + (i >> 1) * 90, fill: 'backwards' }));
  $$('.mac3 li', row).forEach((l, i) => l.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260 + i * 80, easing: E, fill: 'backwards' }));
  if (fresh) ['tomato', 'spinach', 'avocado', 'strawberry', 'garlic'].forEach((n, i) => { const x = new Image(); x.src = pic(n); x.className = 'toss'; x.alt = ''; x.style.left = 4 + i * 13 + '%'; row.append(x); const s = i % 2 ? 1 : -1; x.animate([{ transform: `translate(${s * 20}px,-130px) rotate(${s * -40}deg)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${(2 - i) * 22}px,${54 + i % 3 * 18}px) rotate(${s * 24}deg) scale(.85)`, opacity: 1, offset: .7 }, { transform: `translate(${(2 - i) * 32}px,110px) rotate(${s * 40}deg) scale(.4)`, opacity: 0 }], { duration: 800, delay: i * 45, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' }).onfinish = () => x.remove(); });
}
const VIEWS = [['log', 'Today'], ['goals', 'Goals'], ['meals', 'Meals'], ['shop', 'Groceries']];

export function foodPage() {
  const v = state.food || 'log', p = planFor(state.day);
  return html`<header class="top"><div><h1>${{ log: 'Fueling', goals: 'Goals', meals: 'Meals', shop: 'Groceries' }[v]}</h1><p class="ser">${v === 'log' ? p ? `${p.name} day, fuel it and keep protein high` : 'Rest day, keep protein high' : v === 'goals' ? 'Your calories, worked out properly' : v === 'meals' ? 'Build it once, log it in one tap' : 'One list, sorted by store'}</p></div></header>
  <div class="seg views v4" style="--i:${VIEWS.findIndex(x => x[0] === v)}">${VIEWS.map(([k, n]) => html`<button data-act="food-tab" data-v="${k}" aria-pressed="${String(k === v)}">${n}</button>`)}</div>${v === 'log' ? logPage() : v === 'goals' ? goalsPage() : v === 'meals' ? mealsPage() : shopPage()}`;
}
function logPage() {
  const k = state.day, d = day(k), s = totals(d.items), t = settings();
  return html`
  <div class="daynav"><button class="round sm" data-act="day-step" data-n="-1" aria-label="Previous day">${icon('left', 18)}</button><button class="daybtn" data-act="day-today">${relDay(k)}</button><button class="round sm" data-act="day-step" data-n="1" aria-label="Next day">${icon('right', 18)}</button></div>
  ${pasteBar()}
  ${plateCard(s, t, k)}
  ${k <= dkey() ? energyCard(k) : ''}
  <div class="quick">${[['scan', 'scan', 'Barcode'], ['label', 'label', 'Label'], ['eatout', 'spark', 'Eating out'], ['add-food', 'search', 'Search']].map(([a, i, n]) => html`<button data-act="${a}">${icon(i)}${n}</button>`)}</div>
  <section class="card meals">${MEALS.map(m => { const it = d.items.filter(e => e.meal === m), ms = totals(it), pl = SLOTS.includes(m) && planned(k, m), next = pl?.m && !it.some(e => e.pm === pl.m.id) && pl.m; return html`<div class="meal"><header><h2 class="h">${m}</h2><span>${it.length ? fmt(ms.k) + ' kcal' : ''}</span>${it.length ? html`<button class="round sm bare" data-act="meal-menu" data-meal="${m}" aria-label="${m} options">${icon('dots', 18)}</button>` : ''}<button class="round sm" data-act="add-food" data-meal="${m}" aria-label="Add to ${m}">${icon('plus', 18)}</button></header>
    ${next ? html`<button class="nextup" data-act="slot" data-day="${k}" data-slot="${m}"><i class="${tintOf(next)}"><img src="${pic(photoOf(next))}" alt=""></i><span><b>${next.name}</b><small>Planned, ${fmt(totals(next.items).k)} kcal</small></span>${icon('right', 18)}</button>` : ''}
    ${it.map(e => html`<button class="item" data-act="entry" data-id="${e.id}"><span><b>${e.name}</b><small>${[e.sv && e.sv !== 1 && `${r2(e.sv)} servings`, e.g ? `${r0(e.g)} g` : !(e.sv && e.sv !== 1) && 'Quick add'].filter(Boolean).join(', ')}${e.brand ? ', ' + e.brand : ''}${e.est ? ', estimate' : ''}</small></span><span class="kc"><b>${fmt(e.k)}</b><small>${r0(e.p)}P ${r0(e.c)}C ${r0(e.f)}F</small></span></button>`)}</div>`; })}</section>
  ${!d.items.length && day(addDays(k, -1)).items.length ? html`<button class="btn glass" data-act="copy-day">${icon('copy', 18)} Copy the day before</button>` : ''}
  ${waterCard(k)}
  <section class="card mini3">${[['fi', 'g'], ['su', 'g'], ['na', 'mg']].map(([n, u]) => html`<div><span>${NAMES[n]}</span><b>${fmt(s[n])}<small> ${u}</small></b></div>`)}</section>`;
}

// ---- how much did it weigh ----
function amount(food, { entry, meal } = {}) {
  const s = food.serv?.g ? food.serv : { g: 100, label: '100 g' }, start = entry?.g || food.last || s.g || 100;
  const d = sheet(food.name, html`
    ${food.brand ? html`<p class="soft">${food.brand}</p>` : ''}
    <form id="amt"><div class="big"><input id="grams" type="text" inputmode="decimal" value="${r1(start)}" aria-label="Weight" autocomplete="off"><select id="gunit" aria-label="Unit"><option value="1">grams</option><option value="28.3495">oz</option></select></div>
    ${servRow(start / s.g, `One is ${r1(s.g)} g${/^(serving|100 g)$/.test(s.label) ? '' : ` (${s.label})`}`)}
    <div class="chips">${[50, 100, 150, 200].map(g => html`<button type="button" class="chip" data-g="${g}">${g} g</button>`)}</div>
    <div class="nut" id="nut"></div>
    <div class="seg" role="radiogroup" aria-label="Meal">${MEALS.map(m => html`<label><input type="radio" name="meal" value="${m}" checked-if="${m === (entry?.meal || meal || nowMeal()) ? 1 : 0}"><span>${m}</span></label>`)}</div>
    <button class="btn">${entry ? 'Save' : 'Add to ' + relDay(state.day).toLowerCase()}</button>
    ${entry ? html`<button type="button" class="btn red" id="amt-del">Delete</button>` : ''}
    <p class="soft tiny">Per 100 g: ${r0(food.per.k)} kcal, ${r1(food.per.p)}P ${r1(food.per.c)}C ${r1(food.per.f)}F${!entry ? html`. <button type="button" class="link" data-act="food-edit" data-id="${food.id}">Fix values</button>` : ''}</p></form>`);
  $('[checked-if="1"]', d).checked = true;
  const inp = $('#grams', d), unit = $('#gunit', d), g = () => exact || num(inp.value) * num(unit.value); let last = 1, exact = 0, sv = entry?.sv || 0;   // sv is kept only when servings were what you set
  const show = () => { const v = scale(food.per, g()); $('#nut', d).innerHTML = html`${['k', 'p', 'c', 'f'].map(n => html`<div class="${n}"><b>${n === 'k' ? fmt(v.k) : r1(v[n])}</b><span>${NAMES[n]}</span></div>`)}`.s; };
  const put = servings(d, v => { sv = v; exact = v * s.g; inp.value = v > 0 ? r1(exact / num(unit.value)) : ''; show(); });
  inp.oninput = () => { sv = 0; exact = 0; put(g() / s.g); show(); };
  unit.onchange = () => { const grams = exact || num(inp.value) * last; last = num(unit.value); inp.value = r1(grams / last); show(); };
  $$('[data-g]', d).forEach(b => b.onclick = () => { unit.value = '1'; last = 1; inp.value = b.dataset.g; inp.oninput(); });
  show(); setTimeout(() => { inp.focus(); inp.select(); }, 60);
  $('#amt', d).onsubmit = e => {
    e.preventDefault(); const w = g(); if (!(w > 0)) return toast('Enter a weight first');
    const m = $('[name=meal]:checked', d).value, v = scale(food.per, w);
    if (entry) { const x = day(state.day); saveDay(state.day, { ...x, items: x.items.map(i => i.id === entry.id ? { ...i, ...v, g: w, sv: sv || undefined, meal: m } : i) }); closeAll(); render(); return; }
    remember(food, w); closeAll();
    addEntries(state.day, [{ meal: m, name: food.name, brand: food.brand || '', g: w, ...(sv ? { sv } : {}), fid: food.id, est: food.src === 'ai', ...v }]);
  };
  if (entry) $('#amt-del', d).onclick = () => { closeAll(); removeEntry(entry.id); };
}
function removeEntry(id) {
  const k = state.day, d = day(k), e = d.items.find(i => i.id === id);
  saveDay(k, { ...d, items: d.items.filter(i => i.id !== id) }); render();
  toast(`Deleted ${e.name}`, () => { const n = day(k); saveDay(k, { ...n, items: [...n.items, e] }); render(); });
}

// ---- typed or scanned label: check the numbers, then weigh it ----
function foodForm(f = {}, { title = 'New food', note = '', meal } = {}) {
  const v = f.v || {}, fields = [['kcal', 'Calories', v.kcal], ['protein', 'Protein g', v.protein], ['carbs', 'Carbs g', v.carbs], ['fat', 'Fat g', v.fat], ['fiber', 'Fiber g', v.fiber], ['sugar', 'Sugar g', v.sugar], ['sodium', 'Sodium mg', v.sodium]];
  const d = sheet(title, html`${note ? html`<p class="note">${note}</p>` : ''}<form id="ff" class="form"><label class="wide">Name<input id="ff-name" value="${f.name || ''}" required placeholder="Greek yogurt" autocomplete="off"></label>
    <label class="wide">These numbers are for how many grams?<input id="ff-basis" inputmode="decimal" value="${f.basis || ''}" required placeholder="Serving weight, like 55"></label>
    ${fields.map(([id, n, x]) => html`<label>${n}<input id="ff-${id}" inputmode="decimal" value="${x == null ? '' : r1(x)}" placeholder="0"></label>`)}
    <button class="btn wide">Next: how much did you have</button></form>`);
  $('#ff', d).onsubmit = e => {
    e.preventDefault(); const q = id => num($('#ff-' + id, d).value), b = q('basis'); if (!(b > 0)) return toast('Enter the serving weight in grams');
    const per = { k: q('kcal'), p: q('protein'), c: q('carbs'), f: q('fat'), fi: q('fiber'), su: q('sugar'), na: q('sodium') };
    for (const n in per) per[n] = per[n] * 100 / b;
    const food = { id: f.id || (f.code ? 'c' + f.code : 'm' + uid()), code: f.code, name: $('#ff-name', d).value.trim(), brand: f.brand || '', src: f.src || 'custom', per, serv: { g: b, label: f.servLabel || 'serving' } };
    remember(food); d.close(); amount(food, { meal });
  };
}

const busy = (d, t) => setBody(d, html`<div class="busy"><i></i><p>${t}</p></div>`);
const photoPick = id => html`<div class="row2"><label class="btn">${icon('camera')} Take photo<input id="${id}" type="file" accept="image/*" capture="environment" hidden></label><label class="btn glass">Choose photo<input id="${id}-lib" type="file" accept="image/*" hidden></label></div>`;
const onPhoto = (d, id, fn) => ['', '-lib'].forEach(x => { $('#' + id + x, d).onchange = e => e.target.files[0] && fn(e.target.files[0]); });
const needKey = async () => (await aiState()) === 'nokey' ? html`<p class="note">AI needs a Claude API key. <button class="link" data-act="open-ai">Add it in Settings</button></p>` : '';

async function labelFlow({ code, meal } = {}) {
  const d = sheet('Scan a nutrition label', html`${code ? html`<p class="note">That barcode is not in the food database. Photograph the label once and it is saved to this barcode.</p>` : html`<p class="soft">Fill the frame with the nutrition facts. This uses one AI call. The food is saved after that.</p>`}${await needKey()}${photoPick('label-photo')}<button class="btn glass" id="label-type">Type it in instead</button>`);
  $('#label-type', d).onclick = () => { d.close(); foodForm({ code }, { meal }); };
  onPhoto(d, 'label-photo', async photo => {
    busy(d, 'Reading the label...');
    try {
      const r = await runAI('label', { photo }); if (!d.open) return; d.close();
      if (!r.readable) { toast('No nutrition label found. Try a closer photo.'); return labelFlow({ code, meal }); }
      foodForm({ code, src: 'label', name: r.name, basis: r.basis_g || '', servLabel: r.serving_label, v: { ...r, sodium: r.sodium_mg } }, { title: 'Check the label', meal, note: r.basis_g ? 'AI read these from your photo. Check them before saving.' : 'The label shows no serving weight in grams. Weigh one serving and enter it.' });
    } catch (e) { if (d.open) d.close(); toast(e.message); foodForm({ code }, { meal }); }
  });
}

async function barcodeFlow(meal) {
  const code = await scanBarcode(); if (!code) return;
  const known = mine().find(f => f.code === code);
  if (known) return amount(known, { meal });
  const d = sheet('Looking it up', html`<div class="busy"><i></i><p>Checking Open Food Facts...</p></div>`);
  let f, err;
  try { f = await lookup(code); } catch { err = true; }
  if (!d.open) return; d.close();
  if (f) return amount(f, { meal });
  if (err) toast('Food database not reachable from here. Use the label instead.');
  labelFlow({ code, meal });
}

// ---- eating out: describe it or photograph it ----
export const openEatOut = (meal, brand) => eatOut(meal, brand);
async function eatOut(meal, brand) {
  const d = sheet('Eating out', html`<p class="soft">Describe the meal, add a photo, or both. Detail helps.</p>${await needKey()}<div class="brands row" id="eat-brands">${BRANDS.filter(b => b.kind === 'eat').map(b => html`<button data-b="${b.id}" aria-pressed="false">${logo(b)}<small>${b.name}</small></button>`)}</div>
    <textarea id="eat-text" rows="3" placeholder="Chipotle bowl, double chicken, white rice, black beans, corn salsa, guac"></textarea><div id="eat-prev"></div>${photoPick('eat-photo')}<button class="btn" id="eat-go">Estimate macros</button>`);
  let photo; const mark = b => { brand = b; $$('[data-b]', d).forEach(x => x.setAttribute('aria-pressed', x.dataset.b === b?.id)); }; if (brand) { mark(brand); $(`[data-b="${brand.id}"]`, d)?.scrollIntoView({ inline: 'center', block: 'nearest' }); } $('#eat-brands', d).onclick = e => { const b = e.target.closest('[data-b]'); if (b) mark(brand?.id === b.dataset.b ? null : brandOf(b.dataset.b)); };
  onPhoto(d, 'eat-photo', f => { photo = f; $('#eat-prev', d).innerHTML = html`<p class="note">Photo added: ${f.name}</p>`.s; });
  $('#eat-go', d).onclick = async () => {
    const text = $('#eat-text', d).value.trim(); if (!text && !photo) return toast('Describe the meal or add a photo');
    const old = $('.sheet-body', d), keep = [...old.childNodes]; busy(d, 'Estimating...');
    try {
      const r = await runAI('meal', { text: [brand && `From ${brand.name}.`, text].filter(Boolean).join(' '), photo }); if (!d.open) return;
      if (!r.items?.length) throw new Error('No food found. Add a short description.');
      d.close(); estimate(r, meal, brand, photo);
    } catch (e) { if (d.open) old.replaceChildren(...keep); toast(e.message); }
  };
}
function estimate(r, meal, brand, photo) {
  const items = r.items.map(i => ({ ...i, g0: num(i.grams) || 100, g: num(i.grams) || 100, on: true }));
  let n = 1; const sum = () => items.filter(i => i.on).reduce((t, i) => { const x = i.g / i.g0; t.g += i.g; t.k += num(i.kcal) * x; t.p += num(i.protein) * x; t.c += num(i.carbs) * x; t.f += num(i.fat) * x; return t; }, { g: 0, k: 0, p: 0, c: 0, f: 0 });
  const d = sheet(r.title || 'Meal', html`<p class="mega"><b id="est-k"></b><small>kcal, estimated</small></p><div class="nut" id="est-n"></div>
    <p class="soft tiny"><span id="est-r"></span> ${r.note || ''}</p>
    ${servRow(1, 'Of the whole meal')}<h3>Adjust the portions</h3>${items.map((i, n) => html`<div class="part"><label class="tick"><input type="checkbox" checked data-on="${n}"><span>${i.name}</span></label><input inputmode="decimal" value="${r0(i.g)}" data-gr="${n}" aria-label="Grams of ${i.name}"><small>g</small></div>`)}
    <div class="seg" role="radiogroup" aria-label="Meal">${MEALS.map(m => html`<label><input type="radio" name="emeal" value="${m}"><span>${m}</span></label>`)}</div><label class="tick"><input type="checkbox" id="est-keep" checked><span>Keep it in Meals, so next time costs no AI</span></label>${photo ? html`<label class="tick"><input type="checkbox" id="est-pic" checked><span>Use my photo for it</span></label>` : ''}<button class="btn" id="est-add">Add meal</button>`);
  $(`[value="${meal || nowMeal()}"]`, d).checked = true;
  const times = s => Object.fromEntries(Object.entries(s).map(([q, v]) => [q, v * n])), base = sum().k || 1, show = () => { const s = times(sum()), x = s.k / base; $('#est-k', d).textContent = fmt(s.k); $('#est-r', d).textContent = `Likely between ${fmt(num(r.kcal_low) * x)} and ${fmt(num(r.kcal_high) * x)} kcal.`; $('#est-n', d).innerHTML = html`${[['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']].map(([k, n]) => html`<div class="${k}"><b>${r0(s[k])} g</b><span>${n}</span></div>`)}`.s; };
  servings(d, v => { n = v; show(); });
  d.oninput = e => { const { on, gr } = e.target.dataset; if (on) items[on].on = e.target.checked; if (gr) items[gr].g = num(e.target.value); show(); };
  show();
  $('#est-add', d).onclick = async () => {
    const s = sum(); if (!s.k) return toast('Nothing selected'); if (!(n > 0)) return toast('Enter the servings');
    const per = { k: s.k, p: s.p, c: s.c, f: s.f }, name = r.title || 'Meal'; for (const n in per) per[n] = per[n] * 100 / (s.g || 100);
    const f = remember({ id: 'a' + uid(), name, brand: '', src: 'ai', per, serv: { g: s.g || 100, label: 'whole meal' } }, s.g), z = times(s);
    const m = $('[name=emeal]:checked', d).value, keep = $('#est-keep', d).checked && { id: 'e' + uid(), name, slot: m, store: brand?.id || null, items: [{ name, brand: brand?.name || '', g: s.g, fid: f.id, est: true, k: s.k, p: s.p, c: s.c, f: s.f }] }; if (keep && $('#est-pic', d)?.checked) try { keep.img = await savePhoto(photo); } catch {} if (keep) saveMeal(keep); closeAll();
    addEntries(state.day, [{ meal: m, name, brand: brand?.name || '', g: z.g, ...(n !== 1 ? { sv: n } : {}), fid: f.id, est: true, ...(keep ? { pm: keep.id } : {}), k: z.k, p: z.p, c: z.c, f: z.f }]);
  };
}

// ---- search ----
const row = f => html`<button class="item" data-act="pick" data-id="${f.id}"><span class="rowpic">${ingredient(f.name).img ? html`<i><img src="${pic(ingredient(f.name).img)}" alt="" loading="lazy"></i>` : html`<i class="mono">${f.name[0]}</i>`}</span><span><b>${f.name}</b><small>${f.brand ? f.brand + ', ' : ''}${f.last ? `last ${r0(f.last)} g` : `${f.serv.label}, ${r0(f.serv.g)} g`}</small></span><span class="kc"><b>${r0(f.per.k)}</b><small>per 100 g</small></span></button>`;
let addMeal;
function searchSheet(meal) {
  addMeal = meal; online = [];
  const d = sheet(meal ? 'Add to ' + meal.toLowerCase() : 'Add food', html`<div class="search">${icon('search', 18)}<input id="food-q" type="search" placeholder="Search foods" autocomplete="off" enterkeyhint="search"></div>
    <div class="chips"><button class="chip" data-act="scan" data-meal="${meal}">${icon('scan', 16)} Barcode</button><button class="chip" data-act="label" data-meal="${meal}">${icon('label', 16)} Label</button><button class="chip" data-act="eatout" data-meal="${meal}">${icon('spark', 16)} Eating out</button><button class="chip" data-act="quick-add">Quick add</button><button class="chip" data-act="new-food">New food</button></div><div id="food-r"></div>`, { cls: 'tall' });
  const q = $('#food-q', d), out = $('#food-r', d);
  const show = () => {
    const w = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), hit = f => { const s = (f.name + ' ' + f.brand).toLowerCase(); return w.every(x => s.includes(x)); };
    const meals = (w.length ? library() : get('meals', []).slice(0, 5)).filter(m => w.every(x => m.name.toLowerCase().includes(x)));
    const my = mine().filter(hit), ids = new Set(my.map(f => f.id));
    out.innerHTML = html`${meals.length ? html`<h4>Saved meals</h4>${meals.map(m => html`<button class="item" data-act="meal-open" data-slot="${addMeal || ''}" data-id="${m.id}"><span class="rowpic"><i class="${tintOf(m)}"><img src="${pic(photoOf(m))}" alt=""></i></span><span><b>${m.name}</b><small>${m.items.length} items</small></span><span class="kc"><b>${fmt(totals(m.items).k)}</b><small>kcal</small></span></button>`)}` : ''}
      ${my.length ? html`<h4>${w.length ? 'Your foods' : 'Recent'}</h4>${my.slice(0, 25).map(row)}` : ''}
      ${w.length || !my.length ? html`<h4>Common foods</h4>${FOODS.filter(f => hit(f) && !ids.has(f.id)).slice(0, w.length ? 25 : 12).map(row)}` : ''}
      ${online.length ? html`<h4>Open Food Facts</h4>${online.map(row)}` : ''}${w.length ? html`<button class="btn glass" data-act="search-online">Search packaged foods online</button>` : ''}`.s;
  };
  q.oninput = () => { online = []; show(); }; show();
  d._show = show;
}

act({
  'food-tab': ({ v }) => { state.food = v; if (state.tab !== 'food') go('food'); else { render(); } scrollTo(0, 0); },
  'day-step': ({ n }) => { state.day = addDays(state.day, +n); render(); }, 'day-today': () => { state.day = dkey(); render(); },
  'add-food': ({ meal }) => { closeAll(); searchSheet(meal); },
  scan: ({ meal }) => { closeAll(); return barcodeFlow(meal); }, label: ({ meal }) => { closeAll(); return labelFlow({ meal }); }, eatout: ({ meal }) => { closeAll(); return eatOut(meal); },
  pick: ({ id }) => amount(findAny(id), { meal: addMeal }), 'new-food': () => foodForm({}, { meal: addMeal }),
  entry: ({ id }) => { const e = day(state.day).items.find(i => i.id === id); if (!e) return; e.g ? amount({ name: e.name, brand: e.brand, per: Object.fromEntries(NUT.map(n => [n, (e[n] || 0) * 100 / e.g])), serv: find(e.fid)?.serv || { g: e.g / (e.sv || 1), label: 'what you logged' } }, { entry: e }) : quick(e); },
  'food-edit': ({ id }) => { const f = findAny(id), g = f.serv?.g || 100, v = scale(f.per, g); closeSheet(); foodForm({ ...f, id: f.id, basis: r1(g), servLabel: f.serv?.label, v: { kcal: v.k, protein: v.p, carbs: v.c, fat: v.f, fiber: v.fi, sugar: v.su, sodium: v.na } }, { title: 'Fix values', meal: addMeal }); },
  'quick-add': () => quick(), water: ({ n }) => addWater(state.day, +n),
  'copy-day': () => addEntries(state.day, day(addDays(state.day, -1)).items),
  'search-online': async (_, el) => {
    const d = el.closest('dialog'), q = $('#food-q', d).value; el.disabled = true; el.textContent = 'Searching...';
    try { online = await searchOnline(q); if (!online.length) toast('No packaged foods found'); } catch { toast('Food database not reachable right now'); }
    if (d.open && $('#food-q', d).value === q) d._show();
  },
  'meal-menu': ({ meal }) => sheet(meal, html`<div class="menu"><button data-act="meal-save" data-meal="${meal}">${icon('star')} Save as a meal to reuse</button><button class="red" data-act="meal-clear" data-meal="${meal}">${icon('trash')} Clear ${meal.toLowerCase()}</button></div>`, { cls: 'small' }),
  'meal-save': ({ meal }) => { closeAll(); const items = day(state.day).items.filter(e => e.meal === meal); const d = sheet('Save meal', html`<form id="ms" class="form"><label class="wide">Name<input id="ms-n" required placeholder="Usual ${meal.toLowerCase()}"></label><button class="btn wide">Save</button></form>`, { cls: 'small' }); $('#ms', d).onsubmit = e => { e.preventDefault(); saveMeal({ id: uid(), name: $('#ms-n', d).value.trim(), slot: meal, items: items.map(({ id, t, pm, sv, ...x }) => x) }); d.close(); toast('Saved to Meals'); render(); }; },
  'meal-clear': async ({ meal }) => { closeAll(); if (!await ask('Clear ' + meal.toLowerCase() + '?', 'This removes every item in it for this day.', 'Clear', true)) return; const d = day(state.day); saveDay(state.day, { ...d, items: d.items.filter(e => e.meal !== meal) }); render(); },
});
/** Calories typed by hand or pasted in. The boxes hold one serving; the log gets that times the servings. */
function quick(e) {
  let n = e?.sv || 1; const one = Object.fromEntries([...'kpcf'].map(k => [k, e ? (e[k] || 0) / n : 0])), was = k => e ? String(r1(one[k])) : '';
  const d = sheet(e ? e.name : 'Quick add', html`<form id="qa" class="form"><label class="wide">Name<input id="qa-n" value="${e?.name || ''}" placeholder="Quick add" autocomplete="off"></label>${[['k', 'Calories'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g']].map(([k, t]) => html`<label>${t}<input id="qa-${k}" inputmode="decimal" value="${was(k)}" placeholder="0"></label>`)}<div class="wide">${servRow(n, 'Above is for one')}</div><p class="soft wide" id="qa-t"></p><button class="btn wide">${e ? 'Save' : 'Add'}</button>${e ? html`<button type="button" class="btn red wide" id="qa-del">Delete</button>` : ''}</form>`);
  const q = k => { const x = $('#qa-' + k, d).value; return e && x === was(k) ? one[k] : num(x); }, all = () => { const v = { p: q('p'), c: q('c'), f: q('f') }; v.k = q('k') || v.p * 4 + v.c * 4 + v.f * 9; for (const k in v) v[k] *= n; return v; };
  const show = () => { const v = all(); $('#qa-t', d).textContent = v.k && n !== 1 ? `Logs ${fmt(v.k)} kcal, ${r0(v.p)}P ${r0(v.c)}C ${r0(v.f)}F` : ''; }; d.oninput = show; servings(d, v => { n = v; show(); }); show();
  if (e) $('#qa-del', d).onclick = () => { d.close(); removeEntry(e.id); };
  $('#qa', d).onsubmit = ev => {
    ev.preventDefault(); if (!(n > 0)) return toast('Enter the servings'); const v = all(); if (!v.k) return toast('Enter calories or macros');
    const name = $('#qa-n', d).value.trim() || 'Quick add', sv = n !== 1 ? n : undefined, times = e ? n / (e.sv || 1) : 1; closeAll();
    if (e) { const x = day(state.day), rest = Object.fromEntries(['fi', 'su', 'na'].filter(m => e[m]).map(m => [m, e[m] * times])); saveDay(state.day, { ...x, items: x.items.map(i => i.id === e.id ? { ...i, ...rest, ...v, name, sv } : i) }); render(); } else addEntries(state.day, [{ meal: addMeal || nowMeal(), name, g: null, ...(sv ? { sv } : {}), ...v }]);
  };
}
