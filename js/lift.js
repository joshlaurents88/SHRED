import { html, icon, act, sheet, closeAll, ask, toast, $, $$, num, r0, r1, fmt, uid, dkey, dparse, dfmt, addDays, relDay, clock, setClock, clamp, DAYS } from './util.js';
import { planDay, savePlan, get, set, flush, settings, workouts, saveWorkout, deleteWorkout, saveWorkoutBulk, day, health } from './store.js';
import { EXERCISES, SPLIT, TICKED } from './data.js';
import { line, yearHeat, monthGrid } from './charts.js';
import { totals } from './food.js';
import { mount, perform, playReel, reelTo, reelPause, reelNow } from './figure.js';
import { moveOf, ALSO, LIKE } from './rig.js';
import { ZOO, DOES, STILL, animalOf, face } from './zoo.js';
import { beast, beastGo, hasBeast } from './beast.js';
import { bottles } from './daily.js';
import { energy, netWord, hm } from './ring.js';
import { render, state, go, figure } from './main.js';

export const allEx = () => { const own = get('exercises', []); for (const e of own) LIKE[e.id] = e.like; return [...EXERCISES, ...own]; };
const mineEx = id => get('exercises', []).find(e => e.id === id);
export const exOf = id => allEx().find(e => e.id === id) || { id, name: id, muscle: '', note: '' };
export const split = () => get('split', SPLIT);
/** Workouts in weekday order, Monday first. */
export const inOrder = () => [...split()].sort((a, b) => (a.dow + 6) % 7 - (b.dow + 6) % 7);
export const zooOf = p => animalOf(p, split());
/** Colour class for a trained day, from the workout you did. Empty when the workout is not known. */
export const toneOf = k => { const w = doneOn(k).at(-1), p = w && split().find(x => x.id === w.pid || x.name === w.name); return p ? 'z-' + zooOf(p) : ''; };
/** The workout that belongs to that weekday. If you already did it this week, the earliest one still open. */
export function suggest(k) {
  if (trained(k)) return ''; const wk = monday(k), did = p => [...Array(7)].map((_, i) => addDays(wk, i)).some(d => trained(d) && (doneOn(d).some(w => w.pid === p.id || w.name === p.name) || !doneOn(d).length && planFor(d)?.id === p.id));
  const own = split().find(p => p.dow === dparse(k).getDay()); if (!own) return 'rest'; return did(own) ? inOrder().find(p => !did(p))?.id || 'rest' : own.id;
}
/** The day's workout: your change for that day if you made one, otherwise the split. */
export const planFor = k => { const w = planDay(k).w; return w === 'rest' ? undefined : w && split().find(p => p.id === w) || split().find(p => p.dow === dparse(k).getDay()); };
const setPlan = (k, w) => savePlan(k, { ...planDay(k), w });
/** Sessions from the last six days that were planned, not done since, and not already dealt with. */
export function missed() {
  const t = dkey(), off = get('skips', []); if (![...Array(10)].some((_, i) => trained(addDays(t, -i)))) return [];
  return [6, 5, 4, 3, 2, 1].map(i => addDays(t, -i)).map(k => ({ k, p: planFor(k) })).filter(({ k, p }) => p && !trained(k) && !off.includes(k) && !workouts().some(w => w.day >= monday(k) && (w.pid === p.id || w.name === p.name)));
}
const skip = k => set('skips', [...new Set([...get('skips', []), k])].slice(-30));
/** Runs a change to the plan and hands back a way to undo it. */
function change(fn) {
  const t = dkey(), days = [...Array(21)].map((_, i) => addDays(t, i - 6)).map(k => [k, planDay(k).w]), off = get('skips', []); fn(); render();
  return () => { for (const [k, w] of days) if (planDay(k).w !== w) setPlan(k, w); set('skips', off); render(); };
}
/** Where everything lands if a missed session goes in at the next free day and the rest slide back until a rest day soaks it up. */
export function slide(id) {
  const out = []; const held = get('skips', []); let k = dkey(), carry = id; while (trained(k) || held.includes('made ' + k)) k = addDays(k, 1);   // earlier catch-ups keep their day
  for (let i = 0; i < 14; i++, k = addDays(k, 1)) { const p = planFor(k); out.push([k, carry]); if (!p || p.id === carry) break; carry = p.id; }
  return out;
}
const nameOf = id => split().find(p => p.id === id)?.name || 'Rest';
const when = k => k === dkey() ? 'today' : k === addDays(dkey(), 1) ? 'tomorrow' : dfmt(k, { weekday: 'long' });
export const slideText = id => { const [, ...rest] = slide(id); return rest.length ? `${rest.slice(0, 3).map(([k, w]) => `${nameOf(w)} moves to ${when(k)}`).join(', ')}${rest.length > 3 ? ', and so on' : ''}.` : 'Nothing else has to move.'; };
export const missCard = ({ k, p }) => html`<div class="miss"><p><b>You missed ${p.name} on ${dfmt(k, { weekday: 'long' })}</b><small>${slideText(p.id)}</small></p><div class="row2"><button class="btn" data-act="miss-do" data-day="${k}">Do it ${when(slide(p.id)[0][0])}</button><button class="btn glass" data-act="miss-skip" data-day="${k}">Skip it</button></div></div>`;
/** Puts a workout on a day. If it was coming up later that week, the two days trade places so nothing is lost or doubled. */
export function assign(k, id, more) {
  let note = `${nameOf(id)} is on for ${when(k)}`;
  const undo = change(() => {
    const was = planFor(k), end = addDays(monday(k), 6); if (was?.id === id) return;
    if (id !== 'rest' && k >= dkey()) {
      for (let d = dkey(); d <= end; d = addDays(d, 1)) if (d !== k && !trained(d) && planFor(d)?.id === id) { setPlan(d, was ? was.id : 'rest'); note += was ? `, ${was.name} moved to ${when(d)}` : `, ${when(d)} is now rest`; break; }
      missed().filter(m => m.p.id === id).forEach(m => skip(m.k));
    }
    setPlan(k, id);
  });
  toast(note, more ? () => { undo(); more(); } : undo);
}
const checked = a => a ? a.ex.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0) : 0;
/** One tap on a workout makes it that day's workout. If another one is already running today, it takes its place. */
async function switchTo(k, id) {
  const a = A(), p = split().find(x => x.id === id); if (a && a.pid === id) return openWo(); if (!a && (planFor(k)?.id || 'rest') === id) return;
  if (!a || k !== dkey()) return assign(k, id); const n = checked(a);
  if (!await ask(p ? `Switch to ${p.name}?` : 'Make today a rest day?', n ? `${a.name} is running with ${n} ${n > 1 ? 'sets' : 'set'} checked off. Switching cancels it.` : `${a.name} is running with nothing checked off yet. Switching cancels it.`, p ? 'Switch' : 'Rest today', !!n)) return;
  drop(); if (p) start(p); assign(k, id, () => back(a));
}
export const doneOn = k => workouts().filter(w => w.day === k);
export const ticked = k => get('ticked', TICKED).includes(k);
export const trained = k => doneOn(k).length > 0 || ticked(k);
const nSets = w => w.ex.reduce((n, e) => n + e.sets.filter(s => s.t !== 'w').length, 0);
const volume = w => w.ex.reduce((n, e) => n + e.sets.reduce((a, s) => a + (s.t === 'w' ? 0 : s.w * s.r), 0), 0);
const e1 = s => s.w * (1 + s.r / 30);
const best = sets => Math.max(0, ...sets.filter(s => s.t !== 'w' && s.w && s.r).map(e1));
export const monday = k => addDays(k, -((dparse(k).getDay() + 6) % 7));

act({
  'miss-do': ({ day: d }) => { const m = missed().find(x => x.k === d); if (!m) return; const to = slide(m.p.id), text = slideText(m.p.id), undo = change(() => { to.forEach(([k, w]) => setPlan(k, w)); skip(d); skip('made ' + to[0][0]); }); closeAll(); toast(`${m.p.name} is on for ${when(to[0][0])}. ${to.length > 1 ? text : ''}`.trim(), undo); },
  'miss-skip': ({ day: d }) => { const undo = change(() => skip(d)); closeAll(); toast('Skipped', undo); },
});

function sessions(ex, before = Infinity) { return workouts().filter(w => w.start < before && w.ex.some(e => e.ex === ex)).map(w => ({ day: w.day, sets: w.ex.filter(e => e.ex === ex).flatMap(e => e.sets) })); }
/** Working sets per muscle for a list of planned or logged exercises. */
export const muscleSets = ex => ex.reduce((o, e) => { const m = exOf(e.ex).muscle || 'Other', n = Array.isArray(e.sets) ? e.sets.filter(s => s.t !== 'w').length : e.sets; o[m] = (o[m] || 0) + n; return o; }, {});
const lastSets = ex => (sessions(ex).at(-1)?.sets || []).filter(s => s.t !== 'w');

// ---- page ----
export const LEVELS = {
  lifts: k => { const n = doneOn(k).reduce((a, w) => a + nSets(w), 0); return n ? (n < 10 ? 1 : n < 16 ? 2 : n < 21 ? 3 : 4) : ticked(k) ? 3 : 0; },
  protein: k => { const p = totals(day(k).items).p / settings().protein; return !p ? 0 : p < .5 ? 1 : p < .8 ? 2 : p < 1 ? 3 : 4; },
  calories: k => { const c = totals(day(k).items).k; if (!c) return 0; const off = Math.abs(c / settings().kcal - 1); return off <= .1 ? 4 : off <= .2 ? 3 : off <= .35 ? 2 : 1; },
};
const LEGEND = { lifts: ['Fewer sets', 'More'], protein: ['Low', 'Hit target'], calories: ['Far off', 'On target'] };

/** The select screen: the workout's animal, him, and what the day holds. */
function arena(p, sel, pet) {
  const live = hasBeast(pet), fresh = seen !== pet; seen = pet;
  return html`<div class="arena b-${pet} ${fresh ? 'fresh' : ''}">${land(pet)}<i class="glow"></i><i class="rays"></i><i class="floor"></i>
    <button class="beast" id="beast" data-act="beast-go" aria-label="${ZOO[pet]} ${DOES[pet] || ''}">${live ? '' : face(pet)}</button>
    <div class="fig ${reelList.length ? 'moves' : ''}" id="plan-fig"></div>
    <header><p class="sub">${sel === dkey() ? 'Today' : dfmt(sel, { weekday: 'long' })}</p><h2>${p.name}</h2></header>
    <dl><div><dd>${p.ex.reduce((n, e) => n + e.sets, 0)}</dd><dt>sets</dt></div><div><dd>${p.ex.length}</dd><dt>lifts</dt></div></dl></div>`;
}
let seen;
/** The animal's home behind it. */
const land = pet => html`<i class="land"></i>${pet === 'cheetah' ? html`<i class="track"></i>` : ''}`;
/** Says what the week calls for on that day. You can still tap any workout. */
function tipRow(sel, p, tip) {
  if (!tip || sel < dkey()) return ''; const on = (p?.id || 'rest') === tip, day = dfmt(sel, { weekday: 'long' });
  return html`<div class="tipr z-${zooOf(split().find(x => x.id === tip)) || 'rest'}"><p><small>Suggested for ${day}</small><b>${nameOf(tip)}</b></p>${on ? html`<span>${icon('check', 15)} Selected</span>` : html`<button data-act="day-switch" data-id="${tip}">Switch to it</button>`}</div>`;
}
const podIcon = () => html`<svg class="podi" viewBox="0 0 44 52" aria-hidden="true"><rect x="8" y="3" width="28" height="44" rx="14" class="t"/><path d="M8 21h28v12a14 14 0 0 1-28 0z" class="l"/><circle cx="17" cy="28" r="2"/><circle cx="25" cy="34" r="2.600"/><circle cx="26" cy="25" r="1.500"/><path d="M5 48h34" class="b"/></svg>`;
/** Rest day: he floats in a recovery tank while the muscles from the last three days glow. */
function tank(sel) {
  const h = [0, -1].map(n => health(addDays(sel, n))), sl = h.find(x => x.sleepH)?.sleepH, worn = Object.keys(recent3(sel)).slice(0, 3);
  seen = 'rest'; return html`<div class="arena pod-rest"><i class="glow"></i>
    <div class="tank" aria-hidden="true"><i class="cap"></i><div class="tube"><i class="liquid"></i><div class="bob"><div class="fig" id="plan-fig" data-front="1"></div>
      <svg class="mask" viewBox="0 0 60 90"><path class="hose" d="M34 17c16 3 21 18 15 34s-3 26 3 39"/><path class="hose" d="M25 17C9 20 5 36 10 50s2 26-4 40"/><path class="strap" d="M19 9c7 4 16 4 23 0"/><path class="cup" d="M22 9c5-3 11-3 16 0l-1 8c-3 6-11 6-14 0z"/><circle class="vent" cx="30" cy="14" r="2.600"/></svg></div>
      ${[...Array(16)].map((_, i) => html`<i class="bub" style="--x:${(i * 37 + 9) % 92}%;--s:${3 + i * 7 % 9}px;--d:${(3.2 + i * 1.7 % 3.4).toFixed(1)}s;--w:-${(i * 1.3 % 6).toFixed(1)}s"></i>`)}<i class="shine"></i></div><i class="base"><b></b><b></b><b></b></i></div>
    <header><p class="sub">${sel === dkey() ? 'Today' : dfmt(sel, { weekday: 'long' })}</p><h2>Rest day</h2><p class="kind">Recovery tank</p></header>
    <ul class="vitals">${sl ? html`<li><b>${r1(sl)}<small>h</small></b><span>last sleep</span></li>` : ''}${worn.length ? html`<li class="w"><span>Repairing</span><strong>${worn.join(', ')}</strong></li>` : ''}<li class="w"><span>Next up</span><strong>${nextPlan(sel)}</strong></li></ul></div>`;
}
const recent3 = k => { const d = muscleSets([1, 2, 3].flatMap(i => doneOn(addDays(k, -i))).flatMap(w => w.ex)), top = Math.max(1, ...Object.values(d)); return Object.fromEntries(Object.entries(d).sort((a, b) => b[1] - a[1]).map(([m, n]) => [m, .35 + .65 * n / top])); };

export function liftPage() {
  const today = dkey(), sel = state.liftDay || today, p = planFor(sel), wk = monday(today), a = get('active');
  const week = [...Array(7)].map((_, i) => addDays(wk, i)), count = week.filter(trained).length;
  const year = state.heatYear ||= +today.slice(0, 4), ym = state.month ||= today.slice(0, 7), L = LEVELS[state.heat ||= 'lifts'], recent = workouts().slice(-6).reverse();
  figSets = p ? muscleSets(p.ex) : {}; reelList = p ? p.ex.map(e => ({ id: e.ex, muscle: exOf(e.ex).muscle })).filter(q => moveOf(q.id)) : []; const miss = a ? undefined : missed()[0], tip = suggest(sel), pet = zooOf(p);
  return html`<header class="top"><div><h1>Lift</h1><p class="sub">${count} of ${split().length} sessions this week</p></div><button class="round" data-act="lift-menu" aria-label="Lift options">${icon('dots')}</button></header>
  <div class="week" style="--i:${week.indexOf(sel)}">${week.map(k => html`<button data-act="lift-day" data-day="${k}" class="${k === sel ? 'on' : ''} ${k === today ? 'today' : ''}" aria-label="${dfmt(k)}, ${planFor(k)?.name || 'rest'}${trained(k) ? ', done' : ''}"><small>${DAYS[dparse(k).getDay()][0]}</small><b>${+k.slice(8)}</b><i class="${trained(k) ? 'done' : planFor(k) ? 'due' : ''} ${toneOf(k) || (planFor(k) ? 'z-' + zooOf(planFor(k)) : '')}"></i></button>`)}</div>
  <section class="plan z-${pet || 'rest'}">${p ? arena(p, sel, pet) : tank(sel)}
  ${a ? '' : tipRow(sel, p, tip)}
  <div class="dayp" role="group" aria-label="Workout for ${sel === today ? 'today' : dfmt(sel, { weekday: 'long' })}">${[...inOrder(), { id: 'rest', name: 'Rest' }].map(x => { const on = (p?.id || 'rest') === x.id, did = workouts().some(w => w.day >= wk && w.pid === x.id), z = x.id === 'rest' ? 'rest' : zooOf(x); return html`<button data-act="day-switch" data-id="${x.id}" class="z-${z}" aria-pressed="${String(on)}">${tip === x.id ? html`<em>Suggested</em>` : did ? html`<u aria-label="Done">${icon('check', 13)}</u>` : ''}${z === 'rest' ? podIcon() : face(z)}<b>${x.name}</b></button>`; })}</div>
  ${p ? html`
    ${reelList.length ? html`<div class="now" id="now"><button class="round sm tint nowp" data-act="reel-x" aria-label="Pause">${icon('pause', 16)}</button><button class="nowx" data-act="ex-history" data-id="${reelList[0].id}"><b>${exOf(reelList[0].id).name}</b><small></small></button><button class="round sm tint" data-act="reel-next" aria-label="Next lift">${icon('right', 18)}</button></div>` : ''}
    ${a ? html`<div class="gorow"><button class="btn fire" data-act="wo-open">Resume ${a.name}</button><button class="btn glass" data-act="wo-end">End</button></div>` : html`<button class="btn fire" data-act="wo-start" data-id="${p.id}">Start workout</button>`}
    <ol>${p.ex.map(e => html`<li data-x="${e.ex}"><button data-act="ex-history" data-id="${e.ex}"><i class="playb">${icon('play', 13)}</i><span><b>${exOf(e.ex).name}</b><small>${(t => t ? html`<em class="tgt">Aim ${say(t)}</em>` : exOf(e.ex).muscle)(target(e, lastSets(e.ex)))}</small></span><span class="kc"><b>${e.sets} x ${e.reps}</b><small>${e.rir} RIR</small></span></button></li>`)}</ol><div class="row2"><button class="btn glass" data-act="day-edit" data-id="${p.id}">${icon('edit', 18)} Edit workout</button><button class="btn glass" data-act="split-edit">${icon('week', 18)} Edit split</button></div>`
    : html`<div class="row2"><button class="btn glass" data-act="${a ? 'wo-open' : 'wo-pick'}">${a ? 'Resume ' + a.name : 'Train anyway'}</button><button class="btn glass" data-act="split-edit">${icon('week', 18)} Edit split</button></div>`}</section>
  ${miss ? missCard(miss) : ''}
  ${progressCard(p)}
  <section class="card vault"><header><h2 class="h">Exercise vault</h2><button class="link" data-act="ex-new">Add your own</button></header><p class="soft">${allEx().length} lifts, each with a demo, cues and your history.</p><div class="chips">${GROUPS.map(([g]) => html`<button class="chip" data-act="ex-browse" data-g="${g}">${g}</button>`)}</div></section>
  <section class="card heat m-${state.heat}"><header><h2 class="h">${year}</h2><div class="tabs">${Object.keys(LEVELS).map(m => html`<button data-act="heat" data-m="${m}" class="${m === state.heat ? 'on' : ''}">${m[0].toUpperCase() + m.slice(1)}</button>`)}</div></header>
    ${yearHeat(year, L)}<div class="legend"><button class="link" data-act="heat-year" data-n="-1">${year - 1}</button><span>${LEGEND[state.heat][0]} ${[1, 2, 3, 4].map(n => html`<i class="h${n}"></i>`)} ${LEGEND[state.heat][1]}</span>${year <= +today.slice(0, 4) ? html`<button class="link" data-act="heat-year" data-n="1">${year + 1}</button>` : html`<span></span>`}</div>
    <header class="mh"><button class="round sm" data-act="month" data-n="-1" aria-label="Previous month">${icon('left', 16)}</button><h2 class="h">${dfmt(ym + '-01', { month: 'long', year: 'numeric' })}</h2><button class="round sm" data-act="month" data-n="1" aria-label="Next month">${icon('right', 16)}</button></header>${monthGrid(ym, L, state.heat === 'lifts' ? k => { const c = toneOf(k); return c ? [c, face(c.slice(2))] : []; } : undefined)}</section>
  ${muscleCard(week)}
  <section class="card"><header><h2 class="h">History</h2></header>${recent.length ? recent.map(woRow) : html`<p class="soft">Finished workouts show up here. If you used Strong, you can bring your history over.</p><button class="btn glass" data-act="strong">Import from Strong</button>`}</section>`;
}
let figSets = {};
const GROUPS = [['Chest', ['Chest']], ['Back', ['Lats', 'Upper back']], ['Shoulders', ['Front delts', 'Side delts', 'Rear delts']], ['Arms', ['Biceps', 'Triceps', 'Brachialis', 'Forearms']], ['Legs', ['Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Calves']], ['Core', ['Abs']], ['Yours', null]];
const MUSCLES = [...GROUPS.flatMap(g => g[1] || []), 'Other'];
const spark = h => { const v = h.map(q => q.v), lo = Math.min(...v), hi = Math.max(...v), X = i => v.length > 1 ? 3 + i / (v.length - 1) * 60 : 33, Y = x => hi === lo ? 13 : 22 - (x - lo) / (hi - lo) * 18; return html`<svg class="spark" viewBox="0 0 66 26" aria-hidden="true"><path d="M${v.map((x, i) => `${X(i).toFixed(1)} ${Y(x).toFixed(1)}`).join('L')}"/><circle cx="${X(v.length - 1)}" cy="${Y(v.at(-1)).toFixed(1)}" r="2.500"/></svg>`; };
const trend = q => q.h.length < 2 ? ['', 'First session'] : q.stall ? ['stall', 'Stuck'] : q.d >= 1 ? ['up', `Up ${r1(q.d)}%`] : q.d <= -1 ? ['down', `Down ${r1(-q.d)}%`] : ['', 'Holding'];
const progRow = ({ id, q }) => { const [c, t] = trend(q); return html`<button class="prog" data-act="ex-history" data-id="${id}"><span><b>${exOf(id).name}</b><small class="${c}">${t}${q.next ? `, aim ${say(q.next)}` : ''}</small></span>${spark(q.h)}<span class="kc"><b>${r0(q.now)}</b><small>${q.body ? 'reps' : 'est. max'}</small></span></button>`; };
const planReps = id => split().flatMap(p => p.ex).find(e => e.ex === id)?.reps;
const progAll = ids => ids.map(id => ({ id, q: progress(id, planReps(id)) })).filter(x => x.q);
function progressCard(p) {
  const seen = [...new Set(workouts().slice(-60).reverse().flatMap(w => w.ex.map(e => e.ex)))], all = progAll(seen), here = p ? all.filter(x => p.ex.some(e => e.ex === x.id)) : [], rows = (here.length ? here : all).slice(0, 5), multi = all.filter(x => x.q.h.length > 1), up = multi.filter(x => x.q.d >= 1 && !x.q.stall).length, stuck = multi.filter(x => x.q.stall).length;
  const wk = monday(dkey()), vols = [...Array(8)].map((_, i) => { const a = addDays(wk, (i - 7) * 7), z = addDays(a, 6); return { a, v: workouts().filter(w => w.day >= a && w.day <= z).reduce((n, w) => n + volume(w), 0) }; }), top = Math.max(...vols.map(x => x.v));
  return html`<section class="card progress"><header><h2 class="h">Progressive overload</h2>${all.length > rows.length ? html`<button class="link" data-act="prog-all">See all ${all.length}</button>` : ''}</header>${!all.length ? html`<p class="soft">Finish a workout and each lift gets a trend line, an estimated max and the exact weight and reps to beat next time.</p>` : html`
    ${multi.length ? html`<p class="ser">${up} of ${multi.length} ${multi.length > 1 ? 'lifts' : 'lift'} going up${stuck ? `, ${stuck} stuck` : ''}</p>` : ''}
    <div>${rows.map(progRow)}</div>
    ${rows.some(x => x.q.stall) ? html`<p class="note">Stuck on a lift? Take about 10% off, own every rep, then build back past your old weight.</p>` : ''}
    <div class="vols" role="img" aria-label="Weight moved per week: ${vols.map(x => `${dfmt(x.a, { month: 'short', day: 'numeric' })} ${fmt(x.v)}`).join(', ')}">${vols.map((x, i) => html`<span class="${i === 7 ? 'now' : ''}"><small>${x.v ? x.v >= 1000 ? r1(x.v / 1000) + 'k' : r0(x.v) : ''}</small><i style="height:${top ? Math.max(3, x.v / top * 64).toFixed(0) : 3}px"></i><small>${dparse(x.a).getMonth() + 1}/${dparse(x.a).getDate()}</small></span>`)}</div><p class="soft tiny">${settings().unit} moved per week</p>`}</section>`;
}
export function liftFigure(fresh) {
  const el = $('#plan-fig'), box = $('#now'); if (!el) return; const a = $('#beast'), pet = zooOf(planFor(state.liftDay || dkey()));
  if (a && hasBeast(pet)) beast(a, pet, () => $('.arena .glow')?.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 1.6, transform: 'scale(1.18)', offset: .25 }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' })).then(ok => { if (!ok && !a.querySelector('.face')) a.innerHTML = face(pet).s; });
  if (el.dataset.front) return void mount(el, recent3(state.liftDay || dkey()), [0, 1.06], fresh);
  if (box) return void playReel(el, reelList, showNow).then(ok => { if (!ok) box.hidden = true; });
  const max = Math.max(1, ...Object.values(figSets)); mount($('#plan-fig'), Object.fromEntries(Object.entries(figSets).map(([k, v]) => [k, .6 + .4 * v / max])), [0, 1.05], fresh); }
/** Sets in the last 7 days against the weekly plan, 0 to 1. */
export function weekLoad() { const goal = muscleSets(split().flatMap(p => p.ex)), done = muscleSets([...Array(7)].flatMap((_, i) => doneOn(addDays(dkey(), -i))).flatMap(w => w.ex)); return Object.fromEntries(Object.entries(done).map(([m, n]) => [m, clamp(.3 + .7 * n / (goal[m] || n), 0, 1)])); }
export const nextPlan = k => { for (let i = 1; i < 8; i++) { const p = planFor(addDays(k, i)); if (p) return `${p.name} on ${dfmt(addDays(k, i), { weekday: 'long' })}`; } return 'nothing planned'; };
const petOf = w => zooOf(split().find(p => p.id === w.pid || p.name === w.name));
const woRow = w => html`<button class="item wor" data-act="wo-view" data-id="${w.id}"><i class="pic z-${petOf(w) || 'rest'}">${petOf(w) ? face(petOf(w)) : icon('lift', 18)}</i><span><b>${w.name}</b><small>${relDay(w.day)}${w.dur ? ', ' + clock(w.dur) : ''}</small></span><span class="kc"><b>${nSets(w)}</b><small>sets</small></span></button>`;
function muscleCard(week) {
  const goal = muscleSets(split().flatMap(p => p.ex)), done = muscleSets(week.flatMap(doneOn).flatMap(w => w.ex)), ms = [...new Set([...Object.keys(goal), ...Object.keys(done)])].sort((a, b) => (goal[b] || 0) - (goal[a] || 0));
  return html`<section class="card"><header><h2 class="h">Sets this week</h2><span>Done of planned</span></header><div class="muscles">${ms.map(m => html`<div><span>${m}</span><u class="pips" aria-hidden="true">${[...Array(Math.max(goal[m] || 0, done[m] || 0))].map((_, i) => html`<i class="${i < (done[m] || 0) ? 'on' : ''}"></i>`)}</u><b>${done[m] || 0} / ${goal[m] || 0}</b></div>`)}</div></section>`;
}

let reelList = [];
/** Names the lift the statue is doing, and marks it in the list below. */
function showNow(i) {
  const box = $('#now'), q = reelList[i]; if (!box || !q) return; const n = reelNow();
  $('b', box).textContent = exOf(q.id).name; $('small', box).textContent = `${i + 1} of ${reelList.length}, ${exOf(q.id).muscle.toLowerCase()}`; $('.nowx', box).dataset.id = q.id;
  const t = $('.nowp', box); t.setAttribute('aria-label', n.pause ? 'Play' : 'Pause'); t.innerHTML = icon(n.pause ? 'play' : 'pause', 16).s;
  $$('.plan ol li').forEach(l => l.classList.toggle('now', l.dataset.x === q.id));
}
// ---- live workout ----
const A = () => get('active');
const saveA = a => set('active', a);
let audio, lock;
export function resumeActive() { if (A()) { tick(); keepAwake(); } }
const keepAwake = async () => { try { if (A() && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && A()) keepAwake(); });

export function start(p) {
  saveA({ id: uid(), name: p?.name || 'Workout', pid: p?.id, start: Date.now(), rest: null, ex: (p?.ex || []).map(e => ({ ex: e.ex, reps: e.reps, rir: e.rir, sets: Array.from({ length: e.sets }, () => ({ w: '', r: '', t: 'n', done: false })) })) });
  flush(); keepAwake(); openWo(); render();
}
function openWo() { const w = $('#workout'); w.hidden = false; drawWo(); document.body.classList.add('lock'); }
/** Throws the running workout away. back() puts it back. */
const drop = () => { saveA(null); flush(); lock?.release?.(); $('#workout').hidden = true; document.body.classList.remove('lock'); render(); tickOnce(); };
const back = a => { saveA(a); flush(); $('#workout').hidden = true; document.body.classList.remove('lock'); render(); tick(); keepAwake(); };
const cancelWo = () => { const a = A(); closeAll(); drop(); toast(`${a.name} cancelled`, () => back(a)); };
/** Every way out of a workout: save what was done, cancel it, or keep going. */
function endSheet() {
  const a = A(); if (!a) return; const n = checked(a), all = a.ex.reduce((q, e) => q + e.sets.length, 0);
  sheet(n ? 'End workout early?' : 'Cancel workout?', html`<p class="soft">${n ? `${n} of ${all} sets are checked off. Save just those, or cancel and keep nothing.` : 'No sets are checked off, so there is nothing to save.'}</p>${n ? html`<button class="btn" data-act="wo-save">Save ${n} ${n > 1 ? 'sets' : 'set'}</button>` : ''}<button class="btn danger" data-act="wo-drop">Cancel workout</button><button class="btn glass" data-act="sheet-close">Keep going</button>`, { cls: 'small' });
}
const minimise = () => { $('#workout').hidden = true; document.body.classList.remove('lock'); render(); };

const goalHi = reps => +String(reps || '').split('-').at(-1) || 0;
const step = () => settings().unit === 'kg' ? 2.5 : 5;
/** Double progression: add reps until every set hits the top of the range, then add weight. */
export function target(e, last) {
  const hi = goalHi(e.reps), lo = parseInt(e.reps) || hi, w = Math.max(0, ...last.map(s => s.w)); if (!hi || !last.length) return null;
  if (last.every(s => s.r >= hi)) return w ? { w: r1(w + step()), r: lo, up: true, say: `All sets hit ${hi} last time. Try ${r1(w + step())} ${settings().unit}.` } : { w: 0, r: hi + 1, up: true, say: `All sets hit ${hi} last time. Add a rep or some weight.` };
  const i = last.findIndex(s => s.r < hi), q = last[i]; return { w: q.w, r: q.r + 1, say: `Beat last time: ${q.w ? `${r1(q.w)} x ` : ''}${q.r + 1}${q.w ? '' : ' reps'} on set ${i + 1}.` };
}
const say = t => t.w ? `${r1(t.w)} x ${t.r}` : `${t.r} reps`;
/** Sessions of one lift with their best estimated max, and how it has moved. */
export function progress(id, reps) {
  const h = sessions(id).map(q => { const b = best(q.sets), work = q.sets.filter(x => x.t !== 'w'); return { k: q.day, v: b || Math.max(0, ...work.map(x => x.r)), body: !b }; }).filter(q => q.v), n = h.length; if (!n) return null;
  const rec = h.slice(-12), now = rec.at(-1).v, first = rec[0].v, old = Math.max(0, ...h.slice(0, -3).map(q => q.v)), stall = n > 4 && Math.max(...h.slice(-3).map(q => q.v)) <= old * 1.001;
  return { h: rec, now, first, body: rec.at(-1).body, d: first ? (now / first - 1) * 100 : 0, stall, next: reps && target({ reps }, lastSets(id)), pr: n > 1 && now >= Math.max(...h.map(q => q.v)) };
}
const setLabel = (e, i) => e.sets[i].t === 'w' ? 'W' : e.sets[i].t === 'f' ? 'F' : e.sets.slice(0, i + 1).filter(s => s.t !== 'w').length;
const prevOf = (e, last, i) => e.sets[i].t === 'w' ? null : last[e.sets.slice(0, i).filter(s => s.t !== 'w').length];
const restOf = e => e.rest || settings().rest;

const doneIn = e => e.sets.filter(s => s.done).length, full = e => e.sets.length > 0 && doneIn(e) === e.sets.length;
/** The lift that is open, and the next set to do. */
const openEx = a => clamp(a.at ?? Math.max(0, a.ex.findIndex(e => !full(e))), 0, Math.max(0, a.ex.length - 1));
const nextSet = a => { const o = openEx(a), i = [o, ...a.ex.keys()].find(n => a.ex[n]?.sets.some(s => !s.done)); return i == null ? null : [i, a.ex[i].sets.findIndex(s => !s.done)]; };
function drawWo(just) {
  const a = A(), el = $('#workout'); if (!a) return;
  const y = $('.wo-body', el)?.scrollTop || 0, all = a.ex.reduce((n, e) => n + e.sets.length, 0), n = checked(a), o = openEx(a), pet = zooOf(split().find(p => p.id === a.pid));
  el.className = 'z-' + (pet || 'rest');
  el.innerHTML = html`<header class="wo-top"><button class="round" data-act="wo-min" aria-label="Minimise">${icon('down')}</button><b class="wo-clock"></b><button class="btn go" data-act="wo-finish">Finish</button></header>
  <div class="segs" role="img" aria-label="${n} of ${all} sets done">${a.ex.map((e, i) => html`<i class="${i === o ? 'at' : ''}" style="flex:${Math.max(1, e.sets.length)}"><b style="transform:scaleX(${e.sets.length ? doneIn(e) / e.sets.length : 0})"></b></i>`)}</div>
  <p class="held">${icon('check', 15)}No signal. Saved on this phone, syncs when you are back.</p>
  <div class="wo-body"><div class="wo-title">${hasBeast(pet) ? html`<img src="zoo/${STILL[pet] || 'live-' + pet}.webp" class="wp-${pet}" alt="">` : ''}<input id="wo-name" value="${a.name}" aria-label="Workout name"><p><b>${n}</b> of ${all} sets</p></div>
  ${a.ex.map((e, ei) => ei === o ? exCard(e, ei, just) : exRow(e, ei))}
  <div class="row2"><button class="btn glass" data-act="ex-add">${icon('plus', 18)} Add lift</button><button class="btn red" data-act="wo-cancel">Cancel</button></div></div>
  <footer class="dock" id="dock"></footer>`.s;
  $('.wo-body', el).scrollTop = y; dock(); tickOnce();
}
const exRow = (e, ei) => html`<button class="ex shut ${full(e) ? 'fin' : ''}" data-ei="${ei}" data-act="ex-open"><i class="num">${full(e) ? icon('check', 17) : ei + 1}</i><span><b>${exOf(e.ex).name}</b><small>${full(e) ? e.sets.map(s => `${s.w && num(s.w) ? r1(num(s.w)) + ' x ' : ''}${s.r}`).join(', ') : `${e.sets.length} sets${e.reps ? `, ${e.reps} reps` : ''}`}</small></span><u class="dots">${e.sets.map(s => html`<i class="${s.done ? 'on' : ''}"></i>`)}</u></button>`;
function exCard(e, ei, just) {
  const x = exOf(e.ex), last = lastSets(e.ex), h = target(e, last), note = get('exnotes', {})[e.ex] ?? x.note, at = e.sets.findIndex(s => !s.done);
  return html`<section class="ex open" data-ei="${ei}"><header><button class="exname" data-act="ex-history" data-id="${e.ex}"><b>${x.name}</b><small>${x.muscle}${e.reps ? `, ${e.reps} reps${e.rir != null ? `, ${e.rir} RIR` : ''}` : ''}</small></button><button class="round tint" data-act="ex-history" data-id="${e.ex}" aria-label="How to do it, and history">${icon('play', 18)}</button><button class="round tint" data-act="ex-menu" data-ei="${ei}" aria-label="Options for ${x.name}">${icon('dots', 18)}</button></header>
  ${h ? html`<p class="hint ${h.up ? '' : 'beat'}">${icon(h.up ? 'up' : 'flag', 16)}${h.say}</p>` : ''}${note ? html`<p class="exnote">${note}</p>` : ''}
  <div class="sets"><div class="sh"><span>Set</span><span>Last time</span><span>${settings().unit === 'kg' ? 'kg' : 'lbs'}</span><span>Reps</span><span></span></div>
  ${e.sets.map((s, si) => { const p = prevOf(e, last, si); return html`<div class="s ${s.done ? 'ok' : si === at ? 'cur' : ''} ${just === `${ei}-${si}` ? 'just' : ''}"><button class="sn t-${s.t}" data-act="set-menu" data-ei="${ei}" data-si="${si}" aria-label="Set ${si + 1} type">${setLabel(e, si)}</button>
    <button class="pv" data-act="set-prev" data-ei="${ei}" data-si="${si}" ${p ? '' : 'disabled'}>${p ? `${r1(p.w)} x ${p.r}` : '-'}</button>
    <input id="w-${ei}-${si}" inputmode="decimal" autocomplete="off" value="${s.w}" placeholder="${p ? r1(p.w) : ''}" aria-label="Weight set ${si + 1}"><input id="r-${ei}-${si}" inputmode="numeric" autocomplete="off" value="${s.r}" placeholder="${p ? p.r : String(e.reps || '').split('-')[0]}" aria-label="Reps set ${si + 1}">
    <button class="ck" data-act="set-done" data-ei="${ei}" data-si="${si}" aria-pressed="${String(s.done ? 'true' : 'false')}" aria-label="Complete set ${si + 1}">${icon('check', 20)}</button></div>`; })}</div>
  <button class="addset" data-act="set-add" data-ei="${ei}">${icon('plus', 16)} Add set</button></section>`;
}
const redrawEx = () => drawWo();
/** Bottom bar: the rest countdown while you rest, otherwise one big button for the next set. */
function dock() {
  const a = A(), d = $('#dock'); if (!a || !d) return; const q = nextSet(a), e = q && a.ex[q[0]], s = e?.sets[q[1]], p = e && prevOf(e, lastSets(e.ex), q[1]);
  const w = s && (s.w || (p ? r1(p.w) : '')), r = s && (s.r || (p ? p.r : String(e.reps || '').split('-')[0])), what = q ? `Set ${q[1] + 1}, ${num(w) ? `${w} ${settings().unit === 'kg' ? 'kg' : 'lbs'} x ` : ''}${r ? `${r}${num(w) ? '' : ' reps'}` : 'enter reps'}` : 'Every set is done';
  d.className = 'dock' + (a.rest ? ' rest' : '');
  d.innerHTML = a.rest ? html`<svg viewBox="0 0 72 72" class="rd" aria-hidden="true"><circle cx="36" cy="36" r="32"/><circle cx="36" cy="36" r="32" class="v" pathLength="100"/></svg><div class="rt"><b id="rest-n"></b><small>${q ? a.rest.at.startsWith(q[0] + '-') ? what : `Next: ${exOf(e.ex).name}` : what}</small></div><div class="rb"><button data-act="rest-adj" data-n="-15" aria-label="15 seconds less">-15</button><button data-act="rest-adj" data-n="15" aria-label="15 seconds more">+15</button><button class="sk" data-act="rest-adj" data-n="0">Skip</button></div>`.s
    : q ? html`<button class="logit" data-act="set-next"><span><b>${what}</b><small>${exOf(e.ex).name}</small></span><i>${icon('check', 24)}</i></button><button class="round" data-act="rest-go" aria-label="Start the rest timer">${icon('timer', 20)}</button>`.s : html`<button class="logit" data-act="wo-finish"><span><b>Finish workout</b><small>${what}</small></span><i>${icon('flag', 22)}</i></button>`.s;
}

// Typing updates memory straight away; nothing redraws under the keyboard.
document.addEventListener('input', e => {
  const a = A(); if (!a) return;
  if (e.target.id === 'wo-name') { a.name = e.target.value; return saveA(a); }
  const m = /^([wr])-(\d+)-(\d+)$/.exec(e.target.id); if (!m) return;
  a.ex[m[2]].sets[m[3]][m[1]] = e.target.value; saveA(a); if (!a.rest) dock();
});
document.addEventListener('focusin', e => { if (/^[wr]-\d+-\d+$/.test(e.target.id)) e.target.select(); });

const beep = () => { try { [0, .22, .44].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .16); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .18); }); } catch {} navigator.vibrate?.([200, 80, 200]); };
let tm;
function tick() { clearInterval(tm); tm = setInterval(tickOnce, 250); tickOnce(); }
function tickOnce() {
  const a = A(), bar = $('#mini');
  if (!a) { clearInterval(tm); tm = null; bar.hidden = true; return; }
  if (!tm) return tick();
  const el = clock((Date.now() - a.start) / 1000); $$('.wo-clock').forEach(n => setClock(n, el));
  let left = 0;
  if (a.rest) { left = Math.ceil((a.rest.end - Date.now()) / 1000); if (left <= 0) { if (left > -3) { beep(); toast('Rest is over. Next set.'); } a.rest = null; saveA(a); left = 0; } }
  const d = $('#dock'); if (d && d.classList.contains('rest') !== !!a.rest) dock();
  if (a.rest && d) { setClock($('#rest-n'), clock(left)); $('.rd .v', d).style.strokeDashoffset = 100 - clamp((a.rest.end - Date.now()) / a.rest.total / 10, 0, 100); }
  bar.hidden = !$('#workout').hidden; bar.classList.toggle('rest', !!a.rest);
  $('b', bar).textContent = a.name; setClock($('span', bar), a.rest ? clock(left) : el); bar.setAttribute('aria-label', a.rest ? 'Resting' : 'Workout time');
}

/** Brings the open lift into view. */
const toOpen = () => { const b = $('.wo-body'), c = $('.ex.open'); if (b && c) b.scrollTo({ top: c.offsetTop - b.offsetTop - 12, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
const upd = (ei, fn) => { const a = A(); fn(a.ex[ei], a); saveA(a); };
function finish() {
  const a = A(), ex = a.ex.map(e => ({ ex: e.ex, sets: e.sets.filter(s => s.done).map(s => ({ w: num(s.w), r: num(s.r), t: s.t })) })).filter(e => e.sets.length);
  const prs = ex.map(e => { const old = Math.max(0, ...sessions(e.ex).map(s => best(s.sets))), now = best(e.sets); return old && now > old + .01 ? `${exOf(e.ex).name}: ${r0(now)} ${settings().unit} est. max, up ${r1(now - old)}` : null; }).filter(Boolean);
  const w = { id: a.id, day: dkey(new Date(a.start)), name: a.name.trim() || 'Workout', pid: a.pid, start: a.start, dur: Math.round((Date.now() - a.start) / 1000), ex };
  saveWorkout(w); saveA(null); flush(); lock?.release?.(); minimise(); tickOnce();
  const pet = petOf(w), d = sheet('Workout done', html`${hasBeast(pet) ? html`<div class="arena b-${pet} z-${pet} won fresh">${land(pet)}<i class="glow"></i><i class="rays"></i><i class="floor"></i><div class="beast" id="won"></div></div>` : ''}<div class="sum"><div><b>${clock(w.dur)}</b><span>time</span></div><div><b>${nSets(w)}</b><span>sets</span></div><div><b>${fmt(volume(w))}</b><span>${settings().unit} moved</span></div></div>${prs.length ? html`<h3>New bests</h3><ul class="plain">${prs.map(p => html`<li>${p}</li>`)}</ul>` : ''}<button class="btn" data-act="sheet-close">Done</button>`, { onClose: () => figure() });
  if (hasBeast(pet)) beast($('#won', d), pet);
}

// ---- how to do it: the statue performs the lift ----
function exInfo(id) {
  const x = exOf(id), mv = moveOf(id), hist = sessions(id), u = settings().unit, p = split().flatMap(q => q.ex.filter(e => e.ex === id).map(e => ({ ...e, day: q.name }))), note = get('exnotes', {})[id] ?? x.note, top = Math.max(0, ...hist.map(q => best(q.sets))), next = target({ reps: p[0]?.reps || planReps(id) || '6-10' }, lastSets(id));
  const d = sheet(x.name, html`${mv ? html`<div class="demo"><div class="fig" id="demo-fig"></div><p class="phase"><b id="demo-ph">Lift</b><u><i id="demo-bar"></i></u></p><small>Drag to turn</small></div>` : ''}
    <div class="tags"><span class="hot">${x.muscle}</span>${(ALSO[id] || []).map(m => html`<span>${m}</span>`)}</div>
    ${mv ? html`<ol class="cues">${mv.cues.map(c => html`<li>${c}</li>`)}</ol>` : html`<p class="soft">No demo picked for this one yet.</p>`}<div class="row2"><button class="btn glass" data-act="ex-place" data-id="${id}">${icon('plus', 18)} Add to a day</button><button class="btn glass" data-act="ex-edit" data-id="${id}">${icon('edit', 18)} ${mineEx(id) ? 'Edit' : 'My note'}</button></div>${next ? html`<p class="aim"><span>Next time</span><b>${say(next)}</b><small>${next.say}</small></p>` : ''}${note ? html`<p class="note">${note}</p>` : ''}
    ${p.length ? html`<h3>In your split</h3><ul class="plain">${p.map(e => html`<li>${e.day}<span>${e.sets} x ${e.reps}, ${e.rir} RIR</span></li>`)}</ul>` : ''}
    <h3>Estimated one-rep max</h3>${top ? html`<p class="mega sm"><b>${r0(top)}</b><small>${u}, best so far</small></p>` : ''}${line('h1', hist.map(q => ({ k: q.day, v: best(q.sets) })).filter(q => q.v).slice(-40), { unit: ' ' + u })}<h3>Sessions</h3>${hist.length ? hist.slice(-20).reverse().map(q => html`<div class="hs"><b>${relDay(q.day)}</b><span>${q.sets.map(t => `${t.t === 'w' ? 'W ' : ''}${r1(t.w)} x ${t.r}`).join(', ')}</span></div>`) : html`<p class="soft">No sessions yet.</p>`}`, { cls: 'tall', onClose: () => figure(true) });
  if (mv) perform($('#demo-fig', d), id, x.muscle, (v, phase) => { const b = $('#demo-bar', d), t = $('#demo-ph', d); if (b) b.style.transform = `scaleX(${v})`; if (t && t.textContent !== phase) t.textContent = phase; });
}

// ---- pickers and editors ----
export function pickEx(title, fn, group, stay) {
  let g = group || 'All';
  const d = sheet(title, html`<div class="search">${icon('search', 18)}<input id="ex-q" type="search" placeholder="Search or name a new one" autocomplete="off"></div><div class="chips" id="ex-g">${['All', ...GROUPS.map(x => x[0])].map(n => html`<button class="chip" data-g="${n}">${n}</button>`)}</div><div id="ex-r"></div>`, { cls: 'tall' }), q = $('#ex-q', d);
  const show = () => {
    const s = q.value.trim().toLowerCase(), set1 = GROUPS.find(x => x[0] === g)?.[1], own = new Set(get('exercises', []).map(e => e.id)); $$('[data-g]', d).forEach(b => b.classList.toggle('on', b.dataset.g === g));
    const l = allEx().filter(e => (g === 'All' || (g === 'Yours' ? own.has(e.id) : set1.includes(e.muscle))) && (e.name + ' ' + e.muscle + ' ' + (e.aliases || []).join(' ')).toLowerCase().includes(s)).sort((a, b) => a.name.localeCompare(b.name)), by = [...new Set(MUSCLES.concat(l.map(e => e.muscle)))].map(m => [m, l.filter(e => e.muscle === m)]).filter(x => x[1].length);
    $('#ex-r', d).innerHTML = html`${by.map(([m, x]) => html`<h4>${m}</h4>${x.map(e => html`<button class="item" data-x="${e.id}"><span><b>${e.name}</b><small>${own.has(e.id) ? 'Yours' : (ALSO[e.id] || []).length ? 'Also ' + ALSO[e.id].join(', ').toLowerCase() : m}</small></span>${icon('right', 16)}</button>`)}`)}<button class="btn glass" data-x="+">${icon('plus', 18)} ${s ? `Create "${q.value.trim()}"` : 'Create an exercise'}</button>`.s;
  };
  q.oninput = show; show(); $('#ex-g', d).onclick = e => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; show(); } };
  $('#ex-r', d).onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; const id = b.dataset.x; if (id === '+') return exForm(null, q.value.trim(), x => { if (stay) return show(); d.close(); fn(x); }, GROUPS.find(x => x[0] === g)?.[1]?.[0]); if (!stay) d.close(); fn(id); };
}
/** Make or change an exercise of your own. It can borrow the movement of a built-in lift for its demo. */
function exForm(id, name = '', after, muscle = 'Chest') {
  const x = id ? mineEx(id) : { name, muscle, note: '' }, guess = m => EXERCISES.find(e => e.muscle === m)?.id;
  const d = sheet(id ? 'Edit exercise' : 'New exercise', html`<form id="xf" class="form"><label class="wide">Name<input id="xf-n" value="${x.name}" required placeholder="Seated cable row, wide" autocomplete="off"></label><label class="wide">Main muscle<select id="xf-m">${MUSCLES.map(m => html`<option value="${m}" ${m === x.muscle ? 'selected' : ''}>${m}</option>`)}</select></label><label class="wide">Moves like (for the demo)<select id="xf-l"></select></label><label class="wide">Note<input id="xf-t" value="${x.note || ''}" placeholder="Seat 4, pause at the bottom" autocomplete="off"></label><button class="btn wide">Save exercise</button>${id ? html`<button type="button" class="btn red wide" id="xf-x">Delete exercise</button>` : ''}</form>`);
  const m = $('#xf-m', d), l = $('#xf-l', d), fill = v => { const near = EXERCISES.filter(e => e.muscle === m.value), far = EXERCISES.filter(e => e.muscle !== m.value).sort((a, b) => a.name.localeCompare(b.name)), o = e => html`<option value="${e.id}" ${e.id === v ? 'selected' : ''}>${e.name}</option>`; l.innerHTML = html`<option value="">No demo</option>${near.length ? html`<optgroup label="${m.value}">${near.map(o)}</optgroup>` : ''}<optgroup label="Everything else">${far.map(o)}</optgroup>`.s; };
  fill(id ? x.like : guess(x.muscle)); m.onchange = () => fill(guess(m.value));
  $('#xf', d).onsubmit = e => {
    e.preventDefault(); const n = $('#xf-n', d).value.trim(); if (!n) return toast('Give it a name'); if (allEx().some(q => q.id !== id && q.name.toLowerCase() === n.toLowerCase())) return toast('That name is already in the vault');
    const v = { ...x, id: id || 'x' + uid(), name: n, muscle: m.value, like: l.value || undefined, note: $('#xf-t', d).value.trim(), aliases: [...new Set([...(x.aliases || []), n.toLowerCase()])] }, own = get('exercises', []);
    set('exercises', id ? own.map(q => q.id === id ? v : q) : [...own, v]); d.close(); toast(id ? 'Saved' : 'Added to your vault'); after ? after(v.id) : render();
  };
  if (id) $('#xf-x', d).onclick = async () => { const used = sessions(id).length; if (used) return toast(`It has ${used} logged ${used > 1 ? 'sessions' : 'session'}, so it stays for your history`); if (!await ask(`Delete ${x.name}?`, 'It also leaves your split.', 'Delete', true)) return; set('exercises', get('exercises', []).filter(q => q.id !== id)); set('split', split().map(p => ({ ...p, ex: p.ex.filter(q => q.ex !== id) }))); closeAll(); render(); };
}

const saveSplit = s => set('split', s), nset = p => p.ex.reduce((n, e) => n + e.sets, 0);
function editSplit() {
  const d = sheet('Your split', html``, { cls: 'tall', onClose: render });
  const show = () => { if (d.open) $('.sheet-body', d).innerHTML = html`<p class="soft">Changes apply to the next workout you start. Past workouts stay as they were.</p><div class="menu splitl">${inOrder().map(p => html`<button data-d="${p.id}"><i class="dow1 z-${zooOf(p)}">${DAYS[p.dow]}</i><span><b>${p.name}</b><small>${p.ex.length} lifts, ${nset(p)} sets</small></span>${icon('right', 18)}</button>`)}</div><button class="btn glass" data-m="newday">${icon('plus', 18)} Add a day</button><button class="btn red" data-m="reset">Reset to the 2027 split</button>`.s; };
  d.addEventListener('click', async e => {
    const b = e.target.closest('[data-d],[data-m]'); if (!b) return; if (b.dataset.d) return editDay(b.dataset.d, show);
    if (b.dataset.m === 'newday') { const s = split(), n = { id: uid(), dow: [1, 2, 3, 4, 5, 6, 0].find(n => !s.some(x => x.dow === n)) ?? 1, name: 'New day', ex: [] }; saveSplit([...s, n]); show(); return editDay(n.id, show); }
    if (await ask('Reset the split?', 'Your edits to the plan are replaced by the original 2027 split.', 'Reset', true)) { saveSplit(structuredClone(SPLIT)); show(); }
  });
  show();
}
function editDay(id, after = render) {
  const s = structuredClone(split()), p = s.find(x => x.id === id); if (!p) return; const save = () => saveSplit(s);
  const d = sheet('Edit workout', html``, { cls: 'tall', onClose: () => after() }), stepper = (e, i) => html`<div class="stepr"><button data-m="less" data-e="${i}" aria-label="One set less">${icon('minus', 15)}</button><b>${e.sets}</b><button data-m="more" data-e="${i}" aria-label="One set more">${icon('plus', 15)}</button></div>`;
  const show = () => { const y = $('.sheet-body', d).scrollTop; $('.sheet-body', d).innerHTML = html`<div class="form"><label>Name<input data-f="name" value="${p.name}" autocomplete="off"></label><label>Day<select data-f="dow">${[1, 2, 3, 4, 5, 6, 0].map(n => html`<option value="${n}" ${n === p.dow ? 'selected' : ''}>${dfmt(addDays('2027-01-03', n), { weekday: 'long' })}</option>`)}</select></label></div>
    <div class="zoos" role="group" aria-label="Animal">${Object.entries(ZOO).map(([z, n]) => html`<button data-m="zoo" data-z="${z}" class="z-${z}" aria-label="${n}" aria-pressed="${String(animalOf(p, s) === z)}">${face(z)}</button>`)}</div>
    <p class="ser">${p.ex.length} lifts, ${nset(p)} sets</p>
    <div class="exs">${p.ex.map((e, i) => html`<div class="exe" data-e="${i}"><div class="exh"><button data-m="swap" data-e="${i}" aria-label="Swap ${exOf(e.ex).name}"><b>${exOf(e.ex).name}</b><small>${exOf(e.ex).muscle}, tap to swap</small></button><button class="round sm" data-m="up" data-e="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>${icon('up', 16)}</button><button class="round sm" data-m="down" data-e="${i}" aria-label="Move down" ${i < p.ex.length - 1 ? '' : 'disabled'}>${icon('down', 16)}</button><button class="round sm red" data-m="x" data-e="${i}" aria-label="Remove ${exOf(e.ex).name}">${icon('trash', 16)}</button></div>
      <div class="exf"><label>Sets${stepper(e, i)}</label><label>Reps<input data-f="reps" value="${e.reps}" autocomplete="off"></label><label>RIR<input data-f="rir" inputmode="numeric" value="${e.rir ?? ''}"></label></div></div>`)}</div>
    <button class="btn" data-m="add">${icon('plus', 18)} Add exercise</button><div class="row2"><button class="btn glass" data-m="copy">${icon('copy', 18)} Duplicate day</button><button class="btn red" data-m="delday">Delete day</button></div>`.s; $('.sheet-body', d).scrollTop = y; };
  d.addEventListener('change', e => { const f = e.target.dataset.f; if (!f) return; const r = e.target.closest('.exe'), v = e.target.value.trim(); if (r) p.ex[r.dataset.e][f] = f === 'reps' ? v : clamp(r0(num(v)), 0, 10); else if (f === 'dow') { p.dow = +v; const o = s.find(x => x !== p && x.dow === p.dow); if (o) toast(`${o.name} is on that day too`); } else p.name = v || 'Workout'; save(); });
  d.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m, i = +b.dataset.e, mv = n => p.ex.splice(i + n, 0, p.ex.splice(i, 1)[0]);
    if (m === 'zoo') { p.animal = b.dataset.z; save(); return show(); }
    if (m === 'add') return pickEx('Add exercise', x => { p.ex.push({ ex: x, sets: 3, reps: '6-10', rir: 1 }); save(); show(); $('.sheet-body', d).scrollTop = 1e5; });
    if (m === 'swap') return pickEx('Swap for', x => { p.ex[i].ex = x; save(); show(); }, GROUPS.find(g => g[1]?.includes(exOf(p.ex[i].ex).muscle))?.[0]);
    if (m === 'delday') { if (!await ask(`Delete ${p.name}?`, 'Past workouts are kept.', 'Delete', true)) return; s.splice(s.indexOf(p), 1); save(); return d.close(); }
    if (m === 'copy') { const n = { ...structuredClone(p), id: uid(), name: p.name + ' copy', dow: [1, 2, 3, 4, 5, 6, 0].find(n => !s.some(x => x.dow === n)) ?? p.dow }; s.push(n); save(); d.close(); toast(`Copied to ${DAYS[n.dow]}`); return editDay(n.id, after); }
    if (m === 'less') p.ex[i].sets = Math.max(1, p.ex[i].sets - 1); if (m === 'more') p.ex[i].sets = Math.min(12, p.ex[i].sets + 1); if (m === 'up') mv(-1); if (m === 'down') mv(1);
    if (m === 'x') { const [q] = p.ex.splice(i, 1); toast(`Removed ${exOf(q.ex).name}`, () => { p.ex.splice(i, 0, q); save(); if (d.open) show(); else render(); }); }
    save(); show();
  });
  show();
}

// ---- Strong CSV import ----
export function parseCSV(t) {
  t = t.replace(/^\uFEFF/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = [[]]; let f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === sep) { rows.at(-1).push(f); f = ''; } else if (c === '\n') { rows.at(-1).push(f); f = ''; rows.push([]); } else if (c !== '\r') f += c; }
  rows.at(-1).push(f); return rows.filter(r => r.length > 1);
}
const durSec = s => { if (/^\d+$/.test(s)) return +s; const g = u => +(new RegExp(`(\\d+)\\s*${u}`).exec(s)?.[1] || 0); return g('h') * 3600 + g('m') * 60 + g('s'); };
export function strongToWorkouts(text, unit = 'lb') {
  const [head, ...rows] = parseCSV(text), h = head.map(x => x.trim().toLowerCase()), col = (...n) => h.findIndex(x => n.some(y => x === y || x.startsWith(y + ' (')));
  const cD = col('date'), cN = col('workout name'), cE = col('exercise name'), cS = col('set order'), cW = col('weight'), cR = col('reps'), cT = col('duration', 'workout duration'), cU = col('weight unit');
  if ([cD, cE, cW, cR].some(c => c < 0)) throw new Error('That is not a Strong export. Look for strong.csv.');
  const fileKg = /kg/.test(h[cW]), map = new Map(allEx().flatMap(e => (e.aliases || []).map(a => [a, e.id]))), by = new Map(), added = [];
  for (const r of rows) {
    const so = String(r[cS] ?? '').trim(); if (/rest|note/i.test(so)) continue;
    const m = /(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(r[cD]); if (!m || !r[cE]) continue;
    const reps = num(r[cR]), kg = cU >= 0 ? /kg/i.test(r[cU]) : fileKg; if (!reps) continue;
    let w = num(r[cW]); if (kg !== (unit === 'kg') && (cU >= 0 || fileKg)) w = r1(kg ? w * 2.20462 : w / 2.20462);
    const key = r[cD] + '|' + (r[cN] || ''); let o = by.get(key);
    if (!o) { const d = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); by.set(key, o = { id: 's' + (+d).toString(36), day: dkey(d), name: r[cN] || 'Workout', start: +d, dur: durSec(String(r[cT] ?? '0').trim()), ex: [] }); }
    const n = r[cE].trim(), low = n.toLowerCase(); let id = map.get(low);
    if (!id) { id = 'x-' + low.replace(/[^a-z0-9]+/g, '-'); map.set(low, id); added.push({ id, name: n, muscle: 'Other', note: '', aliases: [low] }); }
    let e = o.ex.find(x => x.ex === id); if (!e) o.ex.push(e = { ex: id, sets: [] });
    e.sets.push({ w, r: reps, t: /^w/i.test(so) ? 'w' : /^f/i.test(so) ? 'f' : 'n' });
  }
  return { list: [...by.values()], added };
}

act({
  'beast-go': beastGo,
  'lift-day': ({ day: k }) => { state.liftDay = k; render(); }, heat: ({ m }) => { state.heat = m; render(); }, 'heat-year': ({ n }) => { state.heatYear += +n; render(); },
  month: ({ n }) => { const d = dparse(state.month + '-01'); d.setMonth(d.getMonth() + +n); state.month = dkey(d).slice(0, 7); render(); },
  'wo-start': ({ id }) => { if (A()) return openWo(); const p = split().find(x => x.id === id); closeAll(); start(p); }, 'wo-empty': () => { closeAll(); A() ? openWo() : start(); },
  'wo-pick': () => sheet('Pick a workout', html`${inOrder().map(p => html`<button class="item wor" data-act="wo-start" data-id="${p.id}"><i class="pic z-${zooOf(p)}">${face(zooOf(p))}</i><span><b>${p.name}</b><small>${DAYS[p.dow]}, ${p.ex.length} lifts</small></span></button>`)}<button class="btn glass" data-act="wo-empty">Empty workout</button>`),
  'wo-open': () => { closeAll(); openWo(); }, 'wo-min': minimise,
  'wo-cancel': endSheet, 'wo-end': endSheet, 'wo-drop': cancelWo, 'wo-save': () => { closeAll(); finish(); },
  'day-switch': ({ id }) => switchTo(state.liftDay || dkey(), id), 'reel-x': () => { reelPause(); showNow(reelNow().i); }, 'reel-next': () => reelTo((reelNow().i + 1) % reelList.length),
  'wo-finish': () => { const s = A().ex.flatMap(e => e.sets), n = s.filter(x => x.done).length; if (n < s.length) return endSheet(); finish(); },
  'set-add': ({ ei }) => { upd(ei, e => e.sets.push({ w: e.sets.at(-1)?.w || '', r: '', t: 'n', done: false })); redrawEx(+ei); },
  'set-prev': ({ ei, si }) => { upd(ei, e => { const p = prevOf(e, lastSets(e.ex), +si); if (p) { e.sets[si].w = String(r1(p.w)); e.sets[si].r = String(p.r); } }); redrawEx(+ei); },
  'set-done': ({ ei, si }, el) => {
    try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
    const a = A(), e = a.ex[ei], s = e.sets[si]; let hop;
    if (!s.done) {
      const wi = $(`#w-${ei}-${si}`), ri = $(`#r-${ei}-${si}`); s.w = wi.value || wi.placeholder || '0'; s.r = ri.value || ri.placeholder;
      if (!num(s.r)) { ri.focus(); return toast('Enter reps first'); }
      s.done = true; const t = restOf(e); a.rest = { end: Date.now() + t * 1000, total: t, at: `${ei}-${si}` }; navigator.vibrate?.(15);
      if (full(e)) { const n = a.ex.findIndex((x, i) => i > ei && !full(x)), m = n < 0 ? a.ex.findIndex(x => !full(x)) : n; if (m < 0) a.rest = null; else { a.at = m; hop = true; } } else a.at = +ei;
    } else { s.done = false; a.at = +ei; if (a.rest?.at === `${ei}-${si}`) a.rest = null; }
    saveA(a); flush(); drawWo(s.done ? `${ei}-${si}` : ''); if (hop) toOpen();
  },
  'set-menu': ({ ei, si }) => { const d = sheet('Set type', html`<div class="menu">${[['n', 'Working set'], ['w', 'Warm-up'], ['f', 'To failure']].map(([t, n]) => html`<button data-t="${t}">${n}</button>`)}<button class="red" data-t="x">${icon('trash')} Delete set</button></div>`, { cls: 'small' }); $('.menu', d).onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; upd(ei, (x, a) => { if (t === 'x') { x.sets.splice(si, 1); a.rest = null; } else x.sets[si].t = t; }); d.close(); redrawEx(+ei); }; },
  'ex-add': () => pickEx('Add exercise', id => { const a = A(); a.ex.push({ ex: id, reps: '', rir: null, sets: [{ w: '', r: '', t: 'n', done: false }] }); a.at = a.ex.length - 1; saveA(a); drawWo(); toOpen(); }),
  'ex-menu': ({ ei }) => {
    ei = +ei; const e = A().ex[ei], d = sheet(exOf(e.ex).name, html`<div class="menu"><button data-m="note">${icon('edit')} Edit note</button><button data-m="rest">${icon('timer')} Rest time: ${clock(restOf(e))}</button><button data-m="swap">${icon('swap')} Replace exercise</button><button data-m="up">${icon('up')} Move up</button><button data-m="down">${icon('down')} Move down</button><button class="red" data-m="x">${icon('trash')} Remove</button></div>`, { cls: 'small' });
    $('.menu', d).onclick = ev => {
      const m = ev.target.closest('[data-m]')?.dataset.m; if (!m) return; d.close(); const a = A(), mv = n => { if (ei + n >= 0 && ei + n < a.ex.length) { a.ex.splice(ei + n, 0, a.ex.splice(ei, 1)[0]); a.at = ei + n; a.rest = null; } };
      if (m === 'note') { const s = sheet('Note', html`<textarea id="exn" rows="4" placeholder="Seat height, cues, setup">${get('exnotes', {})[e.ex] ?? exOf(e.ex).note}</textarea><button class="btn" id="exns">Save</button>`, { cls: 'small' }); $('#exns', s).onclick = () => { set('exnotes', { ...get('exnotes', {}), [e.ex]: $('#exn', s).value.trim() }); s.close(); redrawEx(ei); }; return; }
      if (m === 'rest') { const s = sheet('Rest time', html`<div class="chips">${[60, 90, 120, 150, 180, 240, 300].map(t => html`<button class="chip" data-r="${t}">${clock(t)}</button>`)}</div>`, { cls: 'small' }); s.addEventListener('click', q => { const t = q.target.dataset.r; if (t) { upd(ei, x => x.rest = +t); s.close(); redrawEx(ei); } }); return; }
      if (m === 'swap') return pickEx('Replace with', id => { upd(ei, x => x.ex = id); drawWo(); });
      if (m === 'x') { a.ex.splice(ei, 1); delete a.at; a.rest = null; } if (m === 'up') mv(-1); if (m === 'down') mv(1); saveA(a); drawWo();
    };
  },
  'rest-go': () => { const a = A(), t = settings().rest; a.rest = { end: Date.now() + t * 1000, total: t, at: '' }; saveA(a); dock(); tickOnce(); },
  'ex-open': ({ ei }) => { upd(ei, (_, a) => { a.at = +ei; }); drawWo(); toOpen(); },
  'set-next': () => { const q = nextSet(A()); if (!q) return; if (q[0] !== openEx(A())) { upd(q[0], (_, a) => { a.at = q[0]; }); drawWo(); toOpen(); } $(`[data-act=set-done][data-ei="${q[0]}"][data-si="${q[1]}"]`)?.click(); },
  'rest-adj': ({ n }) => { const a = A(); if (a.rest) { if (+n) { a.rest.end += n * 1000; a.rest.total = Math.max(a.rest.total + +n, 1); } else a.rest = null; saveA(a); tickOnce(); } },
  'ex-history': ({ id }) => exInfo(id), 'ex-browse': ({ g }) => { closeAll(); pickEx('Exercise vault', exInfo, g, true); }, 'ex-new': () => exForm(null, '', id => { render(); exInfo(id); }),
  'prog-all': () => sheet('Progressive overload', html`<p class="soft">Estimated one-rep max over your last 12 sessions of each lift. Tap one for its history.</p><div>${progAll([...new Set(workouts().slice().reverse().flatMap(w => w.ex.map(e => e.ex)))]).map(progRow)}</div>`, { cls: 'tall' }),
  'ex-edit': ({ id }) => { if (mineEx(id)) return closeAll(), exForm(id, '', x => { render(); exInfo(x); }); const s = sheet('My note', html`<textarea id="exn" rows="4" placeholder="Seat height, cues, setup">${get('exnotes', {})[id] ?? exOf(id).note}</textarea><button class="btn" id="exns">Save</button>`, { cls: 'small' }); $('#exns', s).onclick = () => { set('exnotes', { ...get('exnotes', {}), [id]: $('#exn', s).value.trim() }); closeAll(); exInfo(id); }; },
  'ex-place': ({ id }) => { const d = sheet('Add to a day', html`<div class="menu">${split().map(p => html`<button data-d="${p.id}">${icon('lift')}<span><b>${p.name}</b><small>${DAYS[p.dow]}, ${p.ex.length} lifts</small></span>${p.ex.some(e => e.ex === id) ? icon('check', 18) : icon('plus', 18)}</button>`)}</div>`, { cls: 'small' }); $('.menu', d).onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const p = split().find(x => x.id === b.dataset.d); if (p.ex.some(q => q.ex === id)) return toast('Already in that workout'); saveSplit(split().map(x => x === p ? { ...x, ex: [...x.ex, { ex: id, sets: 3, reps: '6-10', rir: 1 }] } : x)); d.close(); render(); toast(`Added to ${p.name}`); }; },
  'day-edit': ({ id }) => { closeAll(); editDay(id); },
  'wo-view': ({ id }) => {
    const w = workouts().find(x => x.id === id), d = sheet(w.name, html`<p class="sub">${dfmt(w.day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p><div class="sum"><div><b>${clock(w.dur || 0)}</b><span>time</span></div><div><b>${nSets(w)}</b><span>sets</span></div><div><b>${fmt(volume(w))}</b><span>${settings().unit} moved</span></div></div>${w.ex.map(e => html`<div class="hs"><b>${exOf(e.ex).name}</b><span>${e.sets.map(t => `${t.t === 'w' ? 'W ' : ''}${r1(t.w)} x ${t.r}`).join(', ')}</span></div>`)}<button class="btn red" id="wd">Delete workout</button>`);
    $('#wd', d).onclick = async () => { if (await ask('Delete this workout?', 'It also leaves your history and heatmap.', 'Delete', true)) { deleteWorkout(w); closeAll(); render(); } };
  },
  'day-open': ({ day: k }) => {
    if (k > dkey()) { const p = planFor(k); return toast(`${dfmt(k)}: ${p ? p.name : 'rest'}`); }
    const f = day(k), t = totals(f.items), h = health(k), w = doneOn(k), en = energy(k);
    sheet(dfmt(k), html`<h3>Lifting</h3>${w.length ? w.map(woRow) : ticked(k) ? html`<p class="soft">Trained. From your Strong calendar screenshot; import Strong to see the sets.</p>` : html`<p class="soft">No workout.</p>`}<h3>Food</h3>${f.items.length ? html`<p>${fmt(t.k)} kcal, ${r0(t.p)} g protein, ${r0(t.c)} g carbs, ${r0(t.f)} g fat</p>` : html`<p class="soft">Nothing logged.</p>`}${f.water || f.cre ? html`<p>${[f.water && `${bottles(f.water)} bottles of water`, f.cre && `${f.cre} g creatine`].filter(Boolean).join(', ')}</p>` : ''}${h.sleepH || h.weight || en.net !== null ? html`<h3>Body</h3><p>${[h.sleepH && `${hm(h.sleepH)} slept`, en.net !== null && `${fmt(en.burn)} kcal burned`, en.net !== null && en.fed && `${fmt(Math.abs(en.net))} kcal ${netWord(en)}`, h.weight && `${r1(h.weight)} ${settings().unit}`].filter(Boolean).join(', ')}</p>` : ''}<button class="btn glass" data-act="day-food" data-day="${k}">Open food log</button>`);
  },
  'day-food': ({ day: k }) => { closeAll(); state.day = k; go('food'); },
  'lift-menu': () => sheet('Lift', html`<div class="menu"><button data-act="split-edit">${icon('edit')} Edit split</button><button data-act="ex-browse">${icon('play')} Exercise vault</button><button data-act="wo-pick">${icon('lift')} Start a different workout</button><button data-act="strong">${icon('copy')} Import from Strong</button></div>`, { cls: 'small' }),
  'split-edit': () => { closeAll(); editSplit(); },
  strong: () => {
    closeAll(); const d = sheet('Import from Strong', html`<ol class="steps"><li>In Strong, open Profile, then the settings gear.</li><li>Tap Export Strong Data and save the file.</li><li>Choose that file here.</li></ol><label class="btn">Choose strong.csv<input type="file" id="strong-file" accept=".csv,text/csv,text/plain" hidden></label><p class="soft tiny">It runs on this device. Importing twice will not make duplicates.</p>`);
    $('#strong-file', d).onchange = async e => {
      const f = e.target.files[0]; if (!f) return; let list, added;
      try { ({ list, added } = strongToWorkouts(await f.text(), settings().unit)); } catch (x) { return toast(x.message); }
      if (!list.length) return toast('No workouts found in that file.');
      if (added.length) { const have = get('exercises', []); set('exercises', [...have, ...added.filter(x => !have.some(y => y.id === x.id))]); }
      saveWorkoutBulk(list); const days = new Set(list.map(w => w.day)); set('ticked', get('ticked', TICKED).filter(k => !days.has(k)));
      closeAll(); render(); toast(`Imported ${list.length} workouts`);
    };
  },
});
