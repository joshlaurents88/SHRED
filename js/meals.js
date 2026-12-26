import { html, icon, act, sheet, closeAll, ask, toast, $, $$, num, r0, r1, fmt, uid, clamp, dkey, addDays, dfmt } from './util.js';
import { get, set, day, planDay, savePlan } from './store.js';
import { FOODS } from './data.js';
import { DISHES, TINTS, BRANDS, pic, lineOf, ingredient, shopName } from './kitchen.js';
import { STARTER } from './pantry.js';
import { totals, addEntries, nowMeal, MEALS, myFoods } from './food.js';
import { weekDays, addExtras } from './plan.js';
import { takePhoto, myPhotos, isPhoto, dropPhoto } from './photo.js';
import { render, state } from './main.js';

// ---- the library: your meals first, then the starters you have not changed or removed ----
export const library = () => { const own = get('meals', []), ids = new Set(own.map(m => m.id)), hid = get('mealhide', []); return [...own, ...STARTER.filter(m => !ids.has(m.id) && !hid.includes(m.id))]; };
export const mealOf = id => library().find(m => m.id === id) || STARTER.find(m => m.id === id);
export const saveMeal = m => { const own = get('meals', []), { starter, ...x } = m; set('meals', own.some(o => o.id === m.id) ? own.map(o => o.id === m.id ? x : o) : [x, ...own]); };
const GUESS = [[/taco(?!.*bell)/i, 'tacos'], [/protein style|lettuce wrap/i, 'lettuceburger'], [/lamb/i, 'r-lamb'], [/\bcod\b|white fish/i, 'r-cod'], [/muffin/i, 'r-muffins'], [/ice cream/i, 'r-icecream'], [/\bstew\b/i, 'r-stew'], [/steak.*(salad|caesar)/i, 'steaksalad'], [/patt(y|ies).*egg|egg.*patt/i, 'pattyeggs'], [/shake|whey|casein/i, 'shake'], [/protein bar|quest bar/i, 'bar'], [/watermelon/i, 'watermelon'], [/burrito bowl|chipotle/i, 'chipbowl'], [/cava|greens bowl|mediterranean/i, 'cavabowl'], [/kebab|skewer|kabob/i, 'skewers'], [/rotisserie/i, 'rotisserie'], [/egg.*(sausage|bacon)|(sausage|bacon).*egg/i, 'eggsausage'], [/steak.*potato/i, 'steakpotato'], [/chicken.*potato/i, 'chickenpotato'], [/chicken.*rice|rice.*chicken/i, 'chickenrice'], [/salmon.*rice/i, 'salmonrice'], [/greek yog|skyr/i, 'greekyogurt'], [/oat|porridge|cereal/i, 'oats'], [/yog|parfait|granola/i, 'yogurt'], [/pancake|waffle/i, 'pancakes'], [/smoothie|shake/i, 'smoothie'], [/burger/i, 'burger'], [/burrito|wrap|taco|shawarma/i, 'burrito'], [/steak/i, 'steak'], [/beef|korean/i, 'beef'], [/pasta|spag|noodle/i, 'pasta'], [/soup|stew|curry|chili/i, 'soup'], [/salmon|tuna|sushi|poke|fish/i, 'poke'], [/greek/i, 'greek'], [/salad/i, 'avosalad'], [/chicken|turkey/i, 'chicken'], [/rice/i, 'friedrice']];
export const photoOf = m => (/^ph-/.test(m.img || '') ? isPhoto(m.img) && m.img : m.img) || GUESS.find(([r]) => r.test(m.name))?.[1] || 'ricebowl';
export const tintOf = m => m.tint || DISHES[photoOf(m)] || 'peach';
export const dish = (m, cls = '') => html`<img class="dish ${cls}" src="${pic(photoOf(m))}" alt="" loading="lazy" decoding="async">`;
export const brandOf = id => BRANDS.find(b => b.id === id) || get('shop', {}).stores?.find(b => b.id === id);
/** A real logo when there is one, otherwise the first letters of the name. */
export const logo = (b, cls = '') => b?.src ? html`<i class="logo ${cls}" ${b.bg ? html`style="background:${b.bg}"` : ''}><img src="${b.src}" alt="${b.name}" loading="lazy"></i>` : b?.bg ? html`<i class="logo word ${cls}" style="background:${b.bg}" role="img" aria-label="${b.name}"><span style="font-size:${Math.min(31, 148 / Math.max(...b.name.split(' ').map(w => w.length))).toFixed(1)}cqw">${b.name}</span></i>` : html`<i class="logo ${cls}" aria-label="${b?.name || 'Store'}">${(b?.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()}</i>`;
const mac = s => html`<div class="nut4">${[['k', 'kcal', fmt(s.k)], ['p', 'protein', r0(s.p) + ' g'], ['c', 'carbs', r0(s.c) + ' g'], ['f', 'fat', r0(s.f) + ' g']].map(([k, n, v]) => html`<div><b>${v}</b><span>${k === 'k' ? '' : html`<i class="key ${k}"></i>`}${n}</span></div>`)}</div>`;

export const mealTile = (m, a, extra = '') => { const s = totals(m.items); return html`<button class="tile ${tintOf(m)}" data-act="${a}" data-id="${m.id}">${dish(m)}${m.store ? logo(brandOf(m.store), 'tag') : ''}<b>${m.name}</b><small>${fmt(s.k)} kcal, ${r0(s.p)} g protein</small>${extra}</button>`; };

export function mealsPage() {
  const f = state.mealSlot || 'All', all = library(), den = m => { const s = totals(m.items); return s.p * 4 / (s.k || 1); }, hid = get('mealhide', []).length, list = f === 'Cookbook' ? all.filter(m => m.steps?.length) : f === 'Eating out' ? all.filter(m => m.store) : f === 'Cut' ? all.filter(m => den(m) >= .33 && totals(m.items).k <= 680).sort((a, b) => den(b) - den(a)) : all.filter(m => f === 'All' || (m.slot || 'Snacks') === f);
  return html`<div class="chips flush">${['All', 'Cut', 'Cookbook', 'Eating out', ...MEALS].map(s => html`<button class="chip ${s === f ? 'on' : ''}" data-act="meal-filter" data-s="${s}">${s}</button>`)}</div>
  ${f === 'Cut' ? html`<p class="ser">A third or more of the calories from protein, 680 kcal or less</p>` : f === 'Cookbook' ? html`<p class="ser">Meals with steps. Write your own with Edit</p>` : f === 'Eating out' ? html`<p class="ser">Orders to log in one tap, with estimated macros</p>` : ''}
  <div class="grid2"><button class="tile new" data-act="meal-new">${icon('plus', 26)}<b>New meal</b><small>Your photo, ingredients or typed macros</small></button>${list.map(m => mealTile(m, 'meal-open'))}</div>
  ${list.some(m => m.starter) ? html`<p class="soft tiny pad">The starter meals use typical values for raw or cooked weights as named. Open one and tap Edit to match how you make it.</p>` : ''}${hid ? html`<button class="btn glass" data-act="meal-back">Restore ${hid} removed ${hid > 1 ? 'meals' : 'meal'}</button>` : ''}`;
}

/** One meal, large, with what to do about it. */
export function openMeal(id, { slot, k } = {}) {
  const m = mealOf(id); if (!m) return; let x = 1; const buy = m.buy || m.items.filter(i => i.g).map(i => ({ name: shopName(i.name), qty: `${r0(i.g)} g` })); const s = totals(m.items), at = k || (state.tab === 'food' ? state.day : dkey()), where = slot || m.slot || nowMeal();
  const d = sheet(m.name, html`<div class="show ${tintOf(m)}">${dish(m, 'fall')}${m.store ? logo(brandOf(m.store), 'tag') : ''}</div>${m.serves ? html`<p class="meta"><span>Makes ${m.serves}</span><span>${m.mins >= 90 ? r1(m.mins / 60) + ' h' : m.mins + ' min'}</span><span>Macros for one</span></p>` : ''}${m.note ? html`<p class="soft">${m.note}${m.order ? ' Macros are an estimate.' : ''}</p>` : ''}<div id="mo-n"></div>
    <div class="step"><span>Servings</span><button class="round sm" data-x="-.5" aria-label="Less">${icon('minus', 16)}</button><b id="mo-x">1</b><button class="round sm" data-x=".5" aria-label="More">${icon('plus', 16)}</button></div>
    <button class="btn" id="mo-log">Log as ${where.toLowerCase()}${at === dkey() ? '' : `, ${dfmt(at, { weekday: 'long' })}`}</button><div class="row2"><button class="btn glass" id="mo-plan">${icon('week', 18)} Plan it</button><button class="btn glass" id="mo-edit">${icon('edit', 18)} Edit</button></div>
    ${m.order ? '' : html`<ul class="ing">${m.items.map(i => { const p = ingredient(i.name).img; return html`<li>${p ? html`<img src="${pic(p)}" alt="" loading="lazy">` : html`<i></i>`}<span>${i.name}</span><small>${i.g ? r0(i.g) + ' g' : `${fmt(i.k)} kcal`}</small></li>`; })}</ul>`}${buy.length ? html`<button class="btn glass" id="mo-buy">${icon('cart', 18)} Add ingredients to groceries</button>` : ''}
    ${m.steps?.length ? html`<h4>How to make it</h4><ol class="steps">${m.steps.map(t => html`<li>${t}</li>`)}</ol>` : ''}${m.src ? html`<p class="soft tiny pad">Adapted from ${m.src}.</p>` : ''}`);
  if (buy.length) $('#mo-buy', d).onclick = () => { closeAll(); addExtras(buy.map(i => ({ ...i, from: m.name }))); };
  const show = () => { $('#mo-x', d).textContent = x; $('#mo-n', d).innerHTML = mac({ k: s.k * x, p: s.p * x, c: s.c * x, f: s.f * x }).s; }; show();
  $$('[data-x]', d).forEach(b => b.onclick = () => { x = clamp(x + +b.dataset.x, .5, 6); show(); });
  $('#mo-log', d).onclick = () => { closeAll(); logMeal(m, at, where, x); };
  $('#mo-plan', d).onclick = () => planMeal(m); $('#mo-edit', d).onclick = () => { closeAll(); editMeal(m); };
}
export const logMeal = (m, k, slot, x = 1) => addEntries(k, m.items.map(({ id, t, ...i }) => ({ ...i, ...Object.fromEntries(['g', 'k', 'p', 'c', 'f', 'fi', 'su', 'na'].map(n => [n, i[n] == null ? i[n] : i[n] * x])), meal: slot, pm: m.id })), m.name);

function planMeal(m) {
  const days = weekDays().concat(weekDays(1)).filter(k => k >= dkey()).slice(0, 7), on = new Set(); let slot = MEALS.includes(m.slot) && m.slot !== 'Snacks' ? m.slot : 'Dinner';
  const d = sheet('Plan ' + m.name, html`<div class="seg s3" role="radiogroup" aria-label="Meal">${MEALS.slice(0, 3).map(s => html`<label><input type="radio" name="pslot" value="${s}"><span>${s}</span></label>`)}</div><div class="days7">${days.map(k => html`<button data-k="${k}" aria-pressed="false"><small>${dfmt(k, { weekday: 'short' })}</small><b>${+k.slice(8)}</b></button>`)}</div><button class="btn" id="pm-ok">Add to plan</button>`, { cls: 'small' });
  $(`[value="${slot}"]`, d).checked = true;
  $$('[data-k]', d).forEach(b => b.onclick = () => { const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k); b.setAttribute('aria-pressed', on.has(k)); });
  $('#pm-ok', d).onclick = () => { if (!on.size) return toast('Pick at least one day'); slot = $('[name=pslot]:checked', d).value; on.forEach(k => { const p = planDay(k); savePlan(k, { ...p, m: { ...p.m, [slot]: m.id } }); }); closeAll(); render(); toast(`Planned for ${on.size} ${on.size > 1 ? 'days' : 'day'}`); };
}

/** Choose a logo. kind: shop or eat. Typing a name that is not listed makes a plain badge. */
export function pickBrand(title, kind, fn, none) {
  const d = sheet(title, html`<div class="search">${icon('search', 18)}<input id="br-q" type="search" placeholder="Search or type any name" autocomplete="off"></div><div class="brands" id="br-r"></div>`, { cls: 'tall' }), q = $('#br-q', d);
  const show = () => { const s = q.value.trim(), own = (get('shop', {}).stores || []).filter(b => !b.src && !BRANDS.some(x => x.id === b.id)), l = [...BRANDS.filter(b => b.kind === kind), ...own].filter(b => b.name.toLowerCase().includes(s.toLowerCase())); $('#br-r', d).innerHTML = html`${none && !s ? html`<button data-b=""><i class="logo">${icon('x', 20)}</i><small>None</small></button>` : ''}${l.map(b => html`<button data-b="${b.id}">${logo(b)}<small>${b.name}</small></button>`)}${s && !l.some(b => b.name.toLowerCase() === s.toLowerCase()) ? html`<button data-b="+">${logo({ name: s })}<small>Add ${s}</small></button>` : ''}`.s; };
  q.oninput = show; show();
  $('#br-r', d).onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; const v = b.dataset.b; d.close(); fn(v === '+' ? { id: 'x' + uid(), name: q.value.trim(), kind } : v ? brandOf(v) : null); };
}

/** Find an ingredient, then set its grams in the editor. */
function pickFood(fn) {
  const d = sheet('Add ingredient', html`<div class="search">${icon('search', 18)}<input id="pf-q" type="search" placeholder="Search foods" autocomplete="off"></div><div id="pf-r"></div>`, { cls: 'tall' }), q = $('#pf-q', d), all = () => [...myFoods(), ...FOODS.filter(f => !myFoods().some(m => m.id === f.id))];
  const show = () => { const w = q.value.toLowerCase().split(/\s+/).filter(Boolean); $('#pf-r', d).innerHTML = html`${all().filter(f => { const s = (f.name + ' ' + (f.brand || '')).toLowerCase(); return w.every(x => s.includes(x)); }).slice(0, 40).map(f => html`<button class="item" data-f="${f.id}"><span><b>${f.name}</b><small>${f.brand || `${f.serv.label}, ${r0(f.serv.g)} g`}</small></span><span class="kc"><b>${r0(f.per.k)}</b><small>per 100 g</small></span></button>`)}<p class="soft tiny pad">Not here? Scan its barcode or label once from the Today list and it shows up in this search.</p>`.s; };
  q.oninput = show; show();
  $('#pf-r', d).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = all().find(x => x.id === b.dataset.f); d.close(); fn(lineOf(f, f.last || f.serv.g || 100)); };
}

export function editMeal(src, after) {
  const m = structuredClone(src || { id: uid(), name: '', items: [], slot: nowMeal() }), fresh = !src; let typed = m.items.length === 1 && !m.items[0].g;
  m.img = photoOf(m); m.tint = tintOf(m); m.slot ||= 'Dinner';
  const d = sheet(fresh ? 'New meal' : 'Edit meal', html`<div class="show" id="em-show"></div><button class="btn glass" id="em-photo">${icon('camera', 18)} Use my own photo</button><div class="picks" id="em-pics"></div>
    <div class="swatches" id="em-tint">${TINTS.map(t => html`<button class="${t}" data-tint="${t}" aria-label="${t} tile"></button>`)}<button class="chip" id="em-brand"></button></div>
    <label class="field">Name<input id="em-name" value="${m.name}" placeholder="Post-lift rice bowl" autocomplete="off"></label>
    <div class="seg" role="radiogroup" aria-label="Usually for">${MEALS.map(s => html`<label><input type="radio" name="eslot" value="${s}"><span>${s}</span></label>`)}</div>
    <div class="seg s2" role="radiogroup" aria-label="How to enter it"><label><input type="radio" name="emode" value="i"><span>Ingredients</span></label><label><input type="radio" name="emode" value="m"><span>Just macros</span></label></div>
    <div id="em-body"></div><div id="em-sum"></div><label class="field">Steps, one per line (optional)<textarea id="em-steps" rows="3">${(m.steps || []).join('\n')}</textarea></label><button class="btn" id="em-save">Save meal</button>${fresh ? '' : html`<button class="btn red" id="em-del">Remove from Meals</button>`}`, { cls: 'tall' });
  $(`[name=eslot][value="${m.slot}"]`, d).checked = true; $(`[name=emode][value="${typed ? 'm' : 'i'}"]`, d).checked = true;
  const one = () => m.items[0] || { k: 0, p: 0, c: 0, f: 0 }, sum = () => { $('#em-sum', d).innerHTML = typed ? '' : mac(totals(m.items)).s; };
  const pics = () => { $('#em-pics', d).innerHTML = html`${[...myPhotos(), ...Object.keys(DISHES)].map(n => html`<button data-img="${n}" aria-label="${/^ph-/.test(n) ? 'Your' : n.replace(/^r-/, '')} photo"><img src="${pic(n)}" alt="" loading="lazy"></button>`)}`.s; };
  const look = () => { $('#em-show', d).className = 'show ' + m.tint; $('#em-show', d).innerHTML = html`${dish(m)}${m.store ? logo(brandOf(m.store) || m.brand, 'tag') : ''}`.s; $$('[data-img]', d).forEach(b => b.setAttribute('aria-pressed', b.dataset.img === m.img)); $$('[data-tint]', d).forEach(b => b.setAttribute('aria-pressed', b.dataset.tint === m.tint)); $('#em-photo', d).innerHTML = html`${icon('camera', 18)} ${isPhoto(m.img) ? 'Change or delete photo' : 'Use my own photo'}`.s; $('#em-brand', d).textContent = m.store ? 'Change restaurant' : 'Add restaurant logo'; };
  const body = () => { $('#em-body', d).innerHTML = (typed ? html`<div class="form">${[['k', 'Calories'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g']].map(([k, n]) => html`<label>${n}<input data-m="${k}" inputmode="decimal" value="${one()[k] ? r1(one()[k]) : ''}" placeholder="0"></label>`)}</div>`
    : html`${m.items.map((i, n) => html`<div class="part"><span>${i.name}</span><input inputmode="decimal" data-g="${n}" value="${r0(i.g)}" aria-label="Grams of ${i.name}"><small>g</small><button class="round sm bare" data-rm="${n}" aria-label="Remove ${i.name}">${icon('x', 16)}</button></div>`)}<button class="btn glass" id="em-add">${icon('plus', 18)} Add ingredient</button>`).s; sum(); };
  pics(); look(); body();
  d.addEventListener('input', e => { const { m: k, g } = e.target.dataset; if (k) { m.items = [{ name: 'Meal', brand: '', g: null, ...one(), [k]: num(e.target.value) }]; } if (g) { const i = m.items[g], v = num(e.target.value), b = i._ ||= { ...i }; if (b.g) for (const n of ['k', 'p', 'c', 'f', 'fi', 'su', 'na']) i[n] = (b[n] || 0) * v / b.g; i.g = v; sum(); } });
  d.addEventListener('change', e => { if (e.target.name === 'eslot') m.slot = e.target.value; if (e.target.name === 'emode') { const s = totals(m.items); typed = e.target.value === 'm'; d._keep = typed ? m.items : null; m.items = typed ? (s.k ? [{ name: 'Meal', brand: '', g: null, k: r0(s.k), p: r0(s.p), c: r0(s.c), f: r0(s.f) }] : []) : (m._list || []); if (typed) m._list = d._keep; body(); } });
  d.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { img, tint, rm } = b.dataset;
    if (img) { m.img = img; m.tint = DISHES[img] || m.tint; look(); }
    if (b.id === 'em-photo') { const got = id => { m.img = id; pics(); look(); $('#em-pics', d).scrollLeft = 0; }; if (!isPhoto(m.img)) return takePhoto(got); const s = sheet('Your photo', html`<div class="menu"><button data-m="new">${icon('camera')} Take or choose another</button><button class="red" data-m="x">${icon('trash')} Delete this photo</button></div>`, { cls: 'small' }); $('.menu', s).onclick = q => { const v = q.target.closest('[data-m]')?.dataset.m; if (!v) return; s.close(); if (v === 'new') return takePhoto(got); dropPhoto(m.img, () => { if (d.open) { m.img = photoOf(m); pics(); look(); } else render(); }); }; } if (tint) { m.tint = tint; look(); } if (rm) { m.items.splice(rm, 1); body(); }
    if (b.id === 'em-add') pickFood(i => { m.items.push(i); body(); });
    if (b.id === 'em-brand') pickBrand('Restaurant', 'eat', x => { if (x && !brandOf(x.id)) { const s = get('shop', {}); set('shop', { ...s, stores: [...(s.stores || []), { ...x, off: true }] }); } m.store = x?.id || null; look(); }, true);
    if (b.id === 'em-save') {
      m.name = $('#em-name', d).value.trim(); if (!m.name) { $('#em-name', d).focus(); return toast('Give it a name'); }
      if (typed && m.items[0]) { const i = m.items[0]; i.name = m.name; i.k ||= i.p * 4 + i.c * 4 + i.f * 9; } if (!totals(m.items).k) return toast(typed ? 'Enter calories or macros' : 'Add an ingredient first');
      const st = $('#em-steps', d).value.split('\n').map(t => t.trim()).filter(Boolean); if (st.length) m.steps = st; else delete m.steps;
      m.items.forEach(i => delete i._); delete m._list; saveMeal(m); closeAll(); render(); toast('Saved to Meals'); after?.(m);
    }
  });
  if (!fresh) $('#em-del', d).onclick = async () => { if (!await ask(`Remove ${m.name}?`, 'Days you already logged keep their numbers. It also leaves your plan.', 'Remove', true)) return; set('meals', get('meals', []).filter(x => x.id !== m.id)); if (STARTER.some(x => x.id === m.id)) set('mealhide', [...get('mealhide', []), m.id]); for (let i = 0; i < 14; i++) { const k = addDays(dkey(), i), p = planDay(k); if (Object.values(p.m).includes(m.id)) savePlan(k, { ...p, m: Object.fromEntries(Object.entries(p.m).filter(([, v]) => v !== m.id)) }); } closeAll(); render(); };
}
act({ 'meal-back': () => { set('mealhide', []); render(); toast('Meals are back'); }, 'meal-filter': ({ s }) => { state.mealSlot = s; render(); }, 'meal-open': ({ id, slot, day: k }) => { closeAll(); openMeal(id, { slot, k }); }, 'meal-new': () => { closeAll(); editMeal(); } });
