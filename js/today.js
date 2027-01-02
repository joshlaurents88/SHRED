import { html, icon, act, sheet, dkey, dfmt, fmt, r0, r1, addDays, $, $$ } from './util.js';
import { day, settings, get } from './store.js';
import { totals, macroBars, nowMeal, MEALS } from './food.js';
import { fuelDial } from './charts.js';
import { pods, streakPill } from './daily.js';
import { ZOO, face } from './zoo.js';
import { weekCard, planned, SLOTS } from './plan.js';
import { photoOf, tintOf } from './meals.js';
import { pic } from './kitchen.js';
import { missed, missCard, planFor, doneOn, trained, monday, split, LEVELS, muscleSets, nextPlan, zooOf, toneOf } from './lift.js';
import { bodyRows, recovery } from './body.js';
import { weekDue } from './goals.js';
import { hm } from './ring.js';
import { orbs, follow } from './orb.js';
import { render, state } from './main.js';
import { mount } from './figure.js';

/** Plain rules over today's data. No AI. */
function headline(k, s, t, p, done, a) {
  const pl = r0(t.protein - s.p), protein = pl > 0 ? `${pl} g of protein to go` : 'Protein target met';
  if (a) return [a.name, 'In progress'];
  if (done.length) return [`${done.at(-1).name} done`, protein];
  if (p) return [`${p.name} today`, protein];
  return ['Rest day', `Next: ${nextPlan(k)}`];
}
const time = ms => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** What happened today in order, the current time, then what is left. */
function rhythm(k, d, s, t, p, done, a) {
  const past = MEALS.map(m => { const it = d.items.filter(e => e.meal === m); return it.length && { at: Math.min(...it.map(e => e.t || Infinity)), n: m, s: `${fmt(totals(it).k)} kcal, ${r0(totals(it).p)} g protein` }; }).filter(Boolean)
    .concat(done.map(w => ({ at: w.start, n: w.name, s: `${w.ex.reduce((n, e) => n + e.sets.filter(x => x.t !== 'w').length, 0)} sets` }))).sort((x, y) => x.at - y.at);
  const now = MEALS.indexOf(nowMeal()), meals = MEALS.slice(0, 3).filter((m, i) => i >= now && !d.items.some(e => e.meal === m)), left = t.kcal - s.k, pl = t.protein - s.p;
  return html`<section class="card rhythm"><header><h2 class="h">Today</h2></header><ol>
    ${past.map(x => html`<li class="was"><time>${Number.isFinite(x.at) ? time(x.at) : ''}</time><i></i><span><b>${x.n}</b><small>${x.s}</small></span>${icon('check', 18)}</li>`)}
    <li class="now"><time>${time(Date.now())}</time><i></i><span></span></li>
    ${p && !done.length ? html`<li><time></time><i></i><button data-act="${a ? 'wo-open' : 'tab'}" data-t="lift"><b>${p.name}</b><small>${p.ex.length} lifts, ${p.ex.reduce((n, e) => n + e.sets, 0)} sets</small></button>${icon('right', 18)}</li>` : ''}
    ${meals.map(m => { const x = SLOTS.includes(m) && planned(k, m), q = x?.m; return q ? html`<li><time></time><i></i><button data-act="slot" data-day="${k}" data-slot="${m}"><b>${q.name}</b><small>${m}, ${fmt(totals(q.items).k)} kcal, ${r0(totals(q.items).p)} g protein</small></button><i class="thumb ${tintOf(q)}"><img src="${pic(photoOf(q))}" alt=""></i></li>` : html`<li><time></time><i></i><button data-act="add-food" data-meal="${m}"><b>${m}</b><small>${t.targetsSet && left > 0 ? `About ${fmt(left / meals.length)} kcal${pl > 0 ? ` and ${r0(pl / meals.length)} g protein` : ''}` : 'Not logged yet'}</small></button>${icon('plus', 18)}</li>`; })}</ol></section>`;
}

const HIGH = ['Front delts', 'Side delts', 'Rear delts', 'Upper back', 'Chest', 'Triceps', 'Biceps', 'Brachialis', 'Lats', 'Abs', 'Forearms', 'Glutes', 'Adductors', 'Quads', 'Hamstrings', 'Calves'];   // top to bottom, so callout lines never cross
let stage;
export function todayPage() {
  const k = dkey(), d = day(k), s = totals(d.items), t = settings(), p = planFor(k), done = doneOn(k), a = get('active'), miss = a ? undefined : missed()[0], [h1, h2] = headline(k, s, t, p, done, a);
  const src = a?.ex || (done.length ? done.flatMap(w => w.ex) : p?.ex || planFor(nextDay(k))?.ex || []), m = muscleSets(src), top = Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 3).sort((x, y) => HIGH.indexOf(x[0]) - HIGH.indexOf(y[0]));
  const wk = [...Array(7)].map((_, i) => addDays(monday(k), i)), six = [...Array(35)].map((_, i) => addDays(monday(k), i - 28)), low = ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Adductors'].some(x => m[x] > 2), dim = !p && !a && !done.length;
  stage = { m, low, dim, top };
  const pet = zooOf(a ? split().find(x => x.id === a.pid) : done.length ? split().find(x => x.id === done.at(-1).pid) || p : p), big = state.big ||= 'train', rec = recovery(), setsDone = done.reduce((n, w) => n + w.ex.reduce((q, e) => q + e.sets.filter(x => x.t !== 'w').length, 0), 0) + (a ? a.ex.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0) : 0), plan = p?.ex.reduce((n, e) => n + e.sets, 0) || 0, left = t.kcal - s.k, gear = html`<button class="round" data-act="settings" aria-label="Settings">${icon('gear')}</button>`;
  const hero = big === 'eat' ? eatHero(k, s, t, left, gear) : big === 'sleep' ? sleepHero(k, rec, gear) : html`<section class="stage hero ${pet ? 'z-' + pet : ''}">${rays('train')}<div class="fig" id="stage-fig" data-foot=".28"></div><svg class="leads" aria-hidden="true">${top.map(() => html`<g><path/><circle r="2.500"/></g>`)}</svg>
    <header class="top"><div><p class="date">${dfmt(k)}</p><h1>${h1}</h1><p class="sub">${h2}</p><p class="tags">${streakPill()}${pet ? html`<span class="pet" role="img" aria-label="${ZOO[pet]} day">${face(pet)}</span>` : ''}</p></div>${gear}</header>
    <ul class="calls">${top.map(([n, c]) => html`<li><b>${n}</b><small>${c} ${c > 1 ? 'sets' : 'set'}${dim ? ' next' : ''}</small></li>`)}</ul>
    ${a ? html`<div class="gorow"><button class="btn fire" data-act="wo-open">Resume workout</button><button class="btn glass" data-act="wo-end">End</button></div>` : p && !done.length ? html`<div class="gorow"><button class="btn fire" data-act="wo-start" data-id="${p.id}">Start workout</button><button class="btn glass" data-act="plan-w" data-day="${k}">Change</button></div>` : html`<button class="btn glass" data-act="wo-pick">${done.length ? 'Start another workout' : 'Train anyway'}</button>`}</section>`;
  const tile = (id, orb, n, v, w) => html`<button class="${id}" data-act="big" data-b="${id}" aria-pressed="${String(big === id)}"><span class="obj"><img src="icons/${orb}.webp" width="104" height="84" alt=""></span><b>${n}</b><small>${v}</small><u class="bar"><i data-w="b${id}" style="width:${Math.min(100, w * 100).toFixed(0)}%"></i></u></button>`;
  return html`${hero}
  <div class="big3" role="group" aria-label="The big three">${tile('train', 'bell', 'Train', a ? 'In progress' : done.length ? 'Done' : p ? `${plan} sets` : 'Rest day', plan ? setsDone / plan : done.length ? 1 : 0)}${tile('eat', 'bowl', 'Eat', `${fmt(Math.abs(left))} ${left < 0 ? 'over' : 'left'}`, s.k / (t.kcal || 1))}${tile('sleep', 'moon', 'Sleep', rec.last ? hm(rec.last) : 'Not logged', (rec.last || 0) / rec.goal)}</div>
  ${miss ? missCard(miss) : ''}
  ${!t.targetsSet ? html`<button class="card setup" data-act="targets"><span><b>Set your calorie and macro targets</b><small>2,400 kcal is a placeholder until you do.</small></span>${icon('right', 20)}</button>` : ''}
  ${dueCard(weekDue())}
  ${pods(k)}
  ${weekCard()}
  <section class="card fuel"><header><h2 class="h">Fuel</h2><button class="link" data-act="tab" data-t="food">Open log</button></header><div class="fuel-row">${fuelDial(s, t)}${macroBars(s, t, true)}</div><div class="row2"><button class="btn glass" data-act="add-food">Log food</button><button class="btn glass" data-act="eatout">Eating out</button></div></section>
  ${rhythm(k, d, s, t, p, done, a)}
  <section class="card crimson"><header><h2 class="h">Recovery</h2><button class="link" data-act="checkin">Log numbers</button></header><p>${rec.today}</p>${bodyRows(['sleepH', 'burn', 'weight'])}</section>
  <section class="card m-lifts" data-act="tab" data-t="lift"><header><h2 class="h">Last five weeks</h2><span>${wk.filter(trained).length} of ${split().length} this week</span></header><div class="mini-heat">${six.map(x => html`<i class="${x > k ? 'hf' : toneOf(x) || 'h' + LEVELS.lifts(x)}${x === k ? ' now' : ''}"></i>`)}</div></section>`;
}
const dueCard = d => d ? html`<button class="card setup" data-act="targets"><span><b>${fmt(d.kcal)} kcal a day this week</b><small>${Math.abs(d.diff) < 5 ? 'Same as your target now' : `${fmt(Math.abs(d.diff))} ${d.diff < 0 ? 'less' : 'more'} than your target now`}${d.hold ? ', to hold your goal weight' : `, to reach ${r1(d.to)} ${settings().unit} by ${dfmt(d.by, { month: 'short', day: 'numeric' })}`}. Tap to use it.</small></span>${icon('right', 20)}</button>` : '';
/** Light streaks behind the hero. A still picture, so it costs nothing at rest. */
const rays = n => html`<img class="rays" src="zoo/streak-${n}.webp" alt="">`;
const moonLit = r => r.last ? Math.max(.12, Math.min(1, r.last / r.goal)) : .3;
const eatHero = (k, s, t, left, gear) => html`<section class="stage hero food3">${rays('eat')}<div class="fig orbfig"><canvas data-orb="bowl" data-key="hero-bowl" data-drag aria-hidden="true"></canvas></div><svg class="leads" aria-hidden="true">${['f', 'p', 'c'].map(q => html`<g class="${q}"><path/><circle r="3"/></g>`)}</svg>
    <header class="top"><div><p class="date">${dfmt(k)}</p><h1>${fmt(Math.abs(left))} kcal ${left < 0 ? 'over' : 'left'}</h1><p class="sub">${fmt(s.k)} eaten of ${fmt(t.kcal)}</p></div>${gear}</header>
    <ul class="calls">${[['f', 'Fat', t.fat], ['p', 'Protein', t.protein], ['c', 'Carbs', t.carbs]].map(([q, n, g]) => html`<li><b><i class="key ${q}"></i>${n}</b><small>${g - s[q] > .5 ? `${r0(g - s[q])} g left` : 'Target met'}</small></li>`)}</ul>
    <button class="btn" data-act="add-food">Log food</button></section>`;
const sleepHero = (k, r, gear) => html`<section class="stage hero moon3">${rays('sleep')}<div class="fig orbfig"><canvas data-orb="moon" data-key="hero-moon" data-drag data-lit="${moonLit(r)}" aria-hidden="true"></canvas></div>
    <header class="top"><div><p class="date">${dfmt(k)}</p><h1>${r.last ? `${hm(r.last)} slept` : 'How did you sleep?'}</h1><p class="sub">${r.today}</p></div>${gear}</header>
    <ul class="calls">${[['Goal', `${r1(r.goal)} h a night`], ['Short this week', r.n ? `${r1(r.debt)} h` : 'No nights logged'], ['Weekly average', r.n ? hm(r.avg) : 'Not logged']].map(([n, v]) => html`<li><b>${n}</b><small>${v}</small></li>`)}</ul>
    <button class="btn" data-act="checkin">${r.last ? 'Log numbers' : 'Log last night'}</button></section>`;
/** Where the label rows sit. Read once per page draw, not on every frame. */
const measure = (box, fig, rows) => { let m, w; return () => { if (!m || w !== innerWidth) { w = innerWidth; m = { b: box.getBoundingClientRect(), f: fig.getBoundingClientRect(), r: rows.map(x => x.getBoundingClientRect()) }; } return m; }; };
function bowlLeads() {
  const box = $('.food3'); if (!box) return; const rows = $$('.calls li', box), g = $$('.leads g', box);
  const spots = measure(box, $('canvas', box), rows);
  follow('hero-bowl', (put, spot) => { if (!box.isConnected || !spot) return; const { b, f, r } = spots(); ['f', 'p', 'c'].forEach((q, i) => { const l = r[i], e = put(spot[q]), x0 = l.right - b.left + 10, y0 = l.top - b.top + 10, x = e.x + f.left - b.left, y = e.y + f.top - b.top; g[i].style.opacity = 1; g[i].firstElementChild.setAttribute('d', `M${x0} ${y0}H${Math.max(x0 + 12, x0 + (x - x0) * .3)}L${x} ${y}`); g[i].lastElementChild.setAttribute('cx', x); g[i].lastElementChild.setAttribute('cy', y); }); });
}
const nextDay = k => { for (let i = 1; i < 8; i++) if (planFor(addDays(k, i))) return addDays(k, i); return k; };

export function todayFigure(fresh) {
  bowlLeads(); orbs(fresh); if (!$('#stage-fig')) return;
  const { m, low, dim, top } = stage, max = Math.max(1, ...Object.values(m)), box = $('.stage'), rows = $$('.calls li'), g = $$('.leads g');
  const lv = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, (.6 + .4 * v / max) * (dim ? .45 : 1)]));
  const spots = measure(box, $('#stage-fig'), rows);
  mount($('#stage-fig'), lv, low ? [.11, 1.13] : [.425, .715], fresh, at => {
    if (!box.isConnected) return; const { b, f, r } = spots(), f0 = f.width;
    top.forEach(([k], i) => { let q = at(k); if (q && q.x > f0 * .66) q = null; const l = r[i]; if (!l || !g[i]) return; g[i].style.opacity = q ? q.v : 0; if (!q) return; const x0 = l.right - b.left + 10, y0 = l.top - b.top + 10, x = q.x + f.left - b.left, y = q.y + f.top - b.top; g[i].firstElementChild.setAttribute('d', `M${x0} ${y0}H${Math.max(x0 + 14, x0 + (x - x0) * .35)}L${x} ${y}`); g[i].lastElementChild.setAttribute('cx', x); g[i].lastElementChild.setAttribute('cy', y); });
  });
}
act({ big: ({ b }) => { if (state.big === b) return; state.big = b; render(); todayFigure(true); scrollTo({ top: 0, behavior: 'smooth' }); $('.stage')?.animate([{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 520, easing: 'cubic-bezier(.16,1,.3,1)' }); },
  plus: () => sheet('Add', html`<div class="menu">
  ${[['add-food', 'search', 'Search food', 'Your foods and common ones'], ['scan', 'scan', 'Scan a barcode', 'Then enter your grams'], ['label', 'label', 'Read a nutrition label', 'From a photo, with Claude'], ['ask', 'spark', 'Ask Claude', 'Macros from a photo or a description'], ['wo-pick', 'lift', 'Start a workout', 'Works offline'], ['checkin', 'heart', 'Sleep and calories burned', 'Two numbers from Oura']].map(([x, i, n, m]) => html`<button data-act="${x}">${icon(i)}<span><b>${n}</b><small>${m}</small></span></button>`)}</div>`, { cls: 'small' }) });
