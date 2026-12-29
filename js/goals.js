// The goal planner: maintenance calories, a deficit you set by percent, then the protein and carb split. No AI.
import { html, act, icon, sheet, closeAll, toast, $, num, r0, r1, fmt, dkey, dparse, dfmt, addDays, clamp } from './util.js';
import { get, set, day, health, settings, saveSettings } from './store.js';
import { totals } from './food.js';
import { weightTrend } from './body.js';
import { monday } from './lift.js';
import { render, state, go } from './main.js';

const kgU = () => settings().unit === 'kg', toKg = v => kgU() ? v : v * .453592, fromKg = v => kgU() ? v : v / .453592;
const ACT = [['1.4', 'Mostly sitting'], ['1.55', 'On my feet some'], ['1.7', 'On my feet a lot'], ['1.85', 'Physical job']];
const FOOD_DAYS = 10, WEIGHINS = 5, SPAN = 14;

/** What you really burn: calories eaten against how the scale moved over the last four weeks. */
export function measured() {
  const t = dkey(), all = [...Array(29)].map((_, i) => ({ x: i - 28, k: addDays(t, i - 28) })), w = all.map(d => ({ x: d.x, v: health(d.k).weight })).filter(d => d.v), a = w[0]?.x ?? 0, z = w.at(-1)?.x ?? 0;
  const food = all.filter(d => d.x < 0 && (w.length < 2 || d.x >= a && d.x <= z)).map(d => totals(day(d.k).items).k).filter(k => k >= 800);   // half-logged days would drag it down
  const got = { food: food.length, weigh: w.length, span: z - a, ready: false }; if (food.length < FOOD_DAYS || w.length < WEIGHINS || z - a < SPAN) return got;
  const mx = w.reduce((s, d) => s + d.x, 0) / w.length, my = w.reduce((s, d) => s + d.v, 0) / w.length, slope = w.reduce((s, d) => s + (d.x - mx) * (d.v - my), 0) / w.reduce((s, d) => s + (d.x - mx) ** 2, 0);
  const eaten = food.reduce((s, k) => s + k, 0) / food.length, tdee = eaten - toKg(slope) * 7700;
  return { ...got, ready: tdee > 1200 && tdee < 6000, tdee: r0(tdee / 10) * 10, eaten, slope: slope * 7 };
}
/** Oura's own average over the last four weeks, once there are ten days of it. */
export function ringAvg() { const t = dkey(), l = [...Array(28)].map((_, i) => health(addDays(t, i - 28)).burn).filter(v => v > 1000); return { ready: l.length >= 10, n: l.length, v: l.length ? r0(l.reduce((a, v) => a + v, 0) / l.length / 10) * 10 : 0 }; }
const draft = () => ({ sex: 'm', act: '1.4', pct: -20, ...get('body', {}) });

/** Everything on the page comes from this one function. */
export function solve(b, real = measured()) {
  const w = toKg(num(b.w)), cm = num(b.cm), age = num(b.age); if (!w || !cm || !age) return { need: true }; if (age < 18) return { young: true };
  const bf = num(b.bf), lean = bf >= 4 && bf <= 60, bmr = lean ? 370 + 21.6 * w * (1 - bf / 100) : 10 * w + 6.25 * cm - 5 * age + (b.sex === 'm' ? 5 : -161);
  const formula = bmr * num(b.act), logs = b.base === 'logs' && real.ready, ring = b.base === 'oura' && ringAvg(), oura = !!ring && ring.ready, tdee = logs ? real.tdee : oura ? ring.v : formula, raw = tdee * (1 + b.pct / 100), floor = Math.max(bmr, b.sex === 'm' ? 1500 : 1200), held = b.pct < 0 && raw < floor - 5, kcal = r0((held ? Math.min(floor, tdee) : raw) / 10) * 10;
  const pp = b.mp ?? clamp(r0(w * 2 * 4 / kcal * 100), 20, 45), cp = clamp(b.mc ?? 73 - pp, 10, 85 - pp), fp = 100 - pp - cp, week = (kcal - tdee) * 7 / 7700;
  const gw = toKg(num(b.goalW)), low = gw && gw / (cm / 100) ** 2 < 18.5, days = gw && !low && Math.abs(week) > .02 && (gw - w) * week > 0 ? (gw - w) / week * 7 : 0;
  return { w, bmr, lean, formula, logs, oura, tdee, held, kcal, pp, cp, fp, p: r0(kcal * pp / 400), c: r0(kcal * cp / 400), f: r0(kcal * fp / 900), week, gw, low, days, real };
}
/** This week's weigh-ins averaged, else the last one, else what was typed in the planner. */
function nowWeight(b) { const t = dkey(), l = [...Array(120)].map((_, i) => ({ k: addDays(t, -i), v: health(addDays(t, -i)).weight })).filter(x => x.v), wk = l.filter(x => x.k > addDays(t, -7)); return wk.length ? { v: wk.reduce((a, x) => a + x.v, 0) / wk.length, fresh: true } : { v: l[0]?.v || num(b.w), fresh: false }; }
const daysTo = k => Math.round((dparse(k) - dparse(dkey())) / 864e5);
/** What to eat this week so today's weight meets the goal weight on the goal date, inside safe limits:
 *  at most 1% of body weight lost a week, 30% under maintenance, never under resting burn; at most half a percent gained. */
export function advise(b = draft()) {
  const now = nowWeight(b), real = measured(), src = real.ready ? 'logs' : ringAvg().ready ? 'oura' : '', me = { ...b, w: now.v, base: src }, m = solve({ ...me, pct: 0 }, real); if (m.need || m.young) return null;
  if (!num(b.goalW)) return { ask: 'Add a goal weight and a date. Every Monday this works out what to eat that week.' }; if (m.low) return { ask: 'That goal is under a healthy weight for your height. Pick a higher one.' };
  const go = m.gw - m.w, hold = Math.abs(go) < .25, left = b.by ? daysTo(b.by) : 0; if (!hold && !b.by) return { ask: 'Now add the date you want to be there by.' }; if (!hold && left < 1) return { ask: 'That date has passed. Pick a new one.' };
  const wks = left / 7, need = hold ? 0 : go / wks, rate = go < 0 ? Math.max(need, -m.w * .01) : Math.min(need, m.w * .005), floor = Math.min(m.tdee, Math.max(m.bmr, b.sex === 'm' ? 1500 : 1200)), raw = m.tdee + rate * 1100, want = m.tdee + need * 1100;
  const kcal = hold ? r0(m.tdee / 10) * 10 : r0((go < 0 ? Math.max(raw, floor, m.tdee * .7) : Math.min(raw, m.tdee * 1.15)) / 10) * 10, pct = hold ? 0 : (kcal / m.tdee - 1) * 100, s = solve({ ...me, pct }, real), wk = (s.kcal - m.tdee) / 1100;
  return { ...s, src, me, pct, hold, now, left, week: wk, short: !hold && Math.abs(want - s.kcal) > 30, end: m.w + wk * wks, eta: !hold && Math.abs(wk) > .03 && wk * go > 0 ? Math.ceil(go / wk * 7) : 0, want };
}
const past = () => get('weekly', []);
/** Already taken for this week, for this same goal, and still the target. */
const taken = (b = draft()) => { const p = past()[0]; return !!p && p.wk === monday(dkey()) && p.to === num(b.goalW) && p.by === (b.by || '') && settings().kcal === p.kcal && p; };
/** Something new to look at this week, for Today. */
export function weekDue() { const b = draft(); if (!settings().targetsSet || !num(b.goalW) || taken(b)) return null; const a = advise(b); return a && !a.ask ? { kcal: a.kcal, diff: a.kcal - settings().kcal, to: num(b.goalW), by: b.by, hold: a.hold } : null; }
const DAY = { month: 'short', day: 'numeric' }, SRC = { logs: 'worked out from your food log and weigh-ins', oura: 'your average Oura burn', '': 'from a formula. It switches to your own numbers after ten days of Oura burn, or two weeks of food and weigh-ins' };
function weekOut(b) {
  const a = advise(b); if (!a) return ''; if (a.ask) return html`<p class="soft">${a.ask}</p>`;
  const u = settings().unit, t = settings(), on = taken(b), kcal = on ? on.kcal : a.kcal, d = kcal - t.kcal, w = v => `${r1(fromKg(v))} ${u}`, by = b.by && dfmt(b.by, DAY), left = a.left >= 14 ? [r0(a.left / 7), 'weeks left'] : [a.left, a.left === 1 ? 'day left' : 'days left'];
  const why = !a.short ? '' : a.eta ? `Making ${by} would take ${fmt(Math.max(0, r0(a.want / 10) * 10))} kcal a day, which is too ${a.week < 0 ? 'low to hold on to muscle' : 'high to stay lean'}. This is the fastest safe pace: about ${w(a.end)} by ${by}, and ${r1(num(b.goalW))} ${u} around ${dfmt(addDays(dkey(), a.eta), { ...DAY, year: 'numeric' })}.` : 'You burn too little right now to eat less than this safely. Move more, or pick a later date.';
  return html`<p class="mega"><b>${fmt(kcal)}</b><small>kcal a day</small></p>
    ${a.hold ? html`<p>You are at your goal weight. This holds it.</p>` : html`<div class="nut3"><div><b>${r1(Math.abs(fromKg(a.gw - a.w)))}</b><span>${u} to go</span></div><div><b>${left[0]}</b><span>${left[1]}</span></div><div><b>${a.week > 0 ? '+' : '-'}${r1(Math.abs(fromKg(a.week)))}</b><span>${u} a week</span></div></div>`}
    ${why ? html`<p class="note">${why}</p>` : ''}
    ${on ? html`<p class="set">${icon('check', 18)}Set for this week. Next one Monday, ${dfmt(addDays(monday(dkey()), 7), DAY)}.</p>` : html`<button class="btn" data-act="week-use">Use ${fmt(kcal)} kcal this week</button>${t.targetsSet && d ? html`<p class="soft tiny mid">${fmt(Math.abs(d))} ${d < 0 ? 'less' : 'more'} than your target now</p>` : ''}`}
    <p class="soft tiny">Based on ${w(a.w)} and about ${fmt(r0(a.tdee / 10) * 10)} kcal burned a day, ${SRC[a.src]}.${a.now.fresh ? '' : html` No weigh-in in the last week. <button class="link" data-act="metric-log" data-f="weight">Weigh in</button>`}</p>
    ${past().length > (on ? 1 : 0) ? html`<ul class="wks">${past().slice(on ? 1 : 0, on ? 5 : 4).map(p => html`<li><span>${dfmt(p.wk, DAY)}</span><b>${fmt(p.kcal)} kcal</b><small>${r1(p.w)} ${u}</small></li>`)}</ul>` : ''}`;
}
/** Resting burn and maintenance calories, or null until the calculator knows you. */
export function base() { const b = draft(); if (!b.w) b.w = weightTrend().at(-1)?.v; const s = solve(b); return s.need || s.young ? null : { bmr: s.bmr, tdee: s.tdee }; }
const pace = p => p <= -23 ? 'Hard cut. Keep it under 6 weeks.' : p <= -13 ? 'Steady cut' : p < 0 ? 'Slow cut' : p === 0 ? 'Maintain' : p <= 10 ? 'Lean bulk' : 'Fast bulk';
const PRESETS = [['Suggested', null, null], ['High protein', 40, 35], ['Balanced', 30, 40], ['Lower carb', 40, 20]];

export function goalsPage() {
  const b = draft(), u = settings().unit, inch = b.cm ? Math.round(b.cm / 2.54) : 0, w = b.w || r1(weightTrend().at(-1)?.v || 0) || '', done = !solve({ ...b, w }).need;
  const you = html`<section class="card you g-sea"><header><h2 class="h">About you</h2></header><div class="form">
    <label>Sex<select data-g="sex">${[['m', 'Male'], ['f', 'Female']].map(([v, n]) => html`<option value="${v}" ${b.sex === v ? 'selected' : ''}>${n}</option>`)}</select></label><label>Age<input id="tg-age" data-g="age" inputmode="numeric" value="${b.age || ''}"></label>
    ${kgU() ? html`<label>Height cm<input id="tg-cm" data-g="cm" inputmode="numeric" value="${b.cm ? r0(b.cm) : ''}"></label>` : html`<label>Height ft / in<span class="duo"><input id="tg-ft" data-g="ft" inputmode="numeric" aria-label="Feet" value="${inch ? Math.floor(inch / 12) : ''}"><input id="tg-in" data-g="in" inputmode="numeric" aria-label="Inches" value="${inch ? inch % 12 : ''}"></span></label>`}
    <label>Weight ${u}<input id="tg-w" data-g="w" inputmode="decimal" value="${w}"></label><label class="wide">Body fat %<input id="tg-bf" data-g="bf" inputmode="decimal" value="${b.bf || ''}" placeholder="If you know it"></label>
    <label class="wide">Outside the gym<select data-g="act">${ACT.map(([v, n]) => html`<option value="${v}" ${String(b.act) === v ? 'selected' : ''}>${n}</option>`)}</select></label></div><p class="soft tiny" id="g-how"></p></section>`;
  const mon = monday(dkey()), plan = html`<section class="card calc g-week" id="g-weekly"><header><h2 class="h">This week</h2><span>${dfmt(mon, DAY)} to ${dfmt(addDays(mon, 6), DAY)}</span></header>
    <div class="form"><label>Goal weight ${u}<input id="tg-goal" data-g="goalW" inputmode="decimal" value="${b.goalW || ''}" placeholder="${kgU() ? '72' : '160'}"></label><label>Goal date<input type="date" id="tg-by" data-g="by" value="${b.by || ''}" min="${addDays(dkey(), 1)}"></label></div><div id="g-wk"></div></section>
  <section class="card calc g-ice" id="g-plan"><header><h2 class="h">Set it yourself</h2><span id="g-pace"></span></header>
    <p class="mega"><b id="g-kcal"></b><small>kcal a day</small></p>
    <label class="slide"><span>Deficit or surplus<b id="g-pct"></b></span><input type="range" id="tg-pct" data-g="pct" min="-30" max="15" step="1" value="${b.pct}"></label>
    <div class="nut3"><div><b id="g-tdee"></b><span>maintenance</span></div><div><b id="g-cut"></b><span id="g-cutl"></span></div><div><b id="g-week"></b><span>${u} a week</span></div></div>
    <div id="g-road"></div><p class="note" id="g-note" hidden></p></section>
  <section class="card split3 g-rose" id="g-mac"><header><h2 class="h">Macro split</h2><span id="g-lb"></span></header>
    <u class="tri" aria-hidden="true"><i class="p"></i><i class="c"></i><i class="f"></i></u>
    <div class="tri3">${[['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']].map(([k, n]) => html`<div><span><i class="key ${k}"></i>${n}</span><b id="g-${k}"></b><small id="g-${k}p"></small></div>`)}</div>
    <label class="slide p"><span>Protein<b id="g-ps"></b></span><input type="range" id="tg-mp" data-g="mp" min="15" max="50" step="1"></label>
    <label class="slide c"><span>Carbs<b id="g-cs"></b></span><input type="range" id="tg-mc" data-g="mc" min="10" max="65" step="1"></label>
    <p class="soft tiny">Fat takes what is left, never under 15%.</p><div class="chips">${PRESETS.map(([n], i) => html`<button class="chip" data-act="g-preset" data-i="${i}">${n}</button>`)}</div></section>
  <button class="btn" id="g-save" data-act="g-save"></button>`;
  return html`<div id="goals" class="goals">${done ? '' : you}<div id="g-out">${plan}</div>${done ? you : ''}${realCard()}<button class="link pad" data-act="targets-hand">Type my own numbers instead</button></div>`;
}
function realCard() {
  const m = measured(), b = draft(), bar = (n, of, t) => html`<div><span>${t}</span><b>${Math.min(n, of)} of ${of}</b><u class="bar"><i style="width:${Math.min(100, n / of * 100)}%"></i></u></div>`;
  return html`<section class="card real g-mint"><header><h2 class="h">Your real burn</h2></header>${m.ready ? html`<p class="mega sm"><b>${fmt(m.tdee)}</b><small>kcal a day</small></p><p class="soft">From ${m.food} logged days averaging ${fmt(m.eaten)} kcal while your weight moved ${m.slope > 0 ? '+' : ''}${r1(m.slope)} ${settings().unit} a week. This beats any formula.</p><button class="btn glass" data-act="g-base">${b.base === 'logs' ? 'Go back to the formula' : 'Use this as my maintenance'}</button>`
    : html`<p class="soft">A formula can miss by a few hundred calories. Log food and weigh in for two weeks, and this works out what you burn from your own numbers.</p><div class="unlock">${bar(m.food, FOOD_DAYS, 'Full food days')}${bar(m.weigh, WEIGHINS, 'Weigh-ins')}${bar(m.span, SPAN, 'Days covered')}</div>`}</section>`;
}
/** The road from today's weight to the goal weight. */
function road(b, s) {
  const u = settings().unit, now = num(b.w), to = num(b.goalW); if (!to) return html`<p class="soft tiny">Add a goal weight to see when you would reach it.</p>`; if (s.low) return html`<p class="soft tiny">That goal is under a healthy weight for your height, so there is no date for it.</p>`; if (Math.abs(to - now) < .5) return html`<p class="soft tiny">You are at your goal weight. Set the slider to 0 to hold it.</p>`; if (!s.days) return html`<p class="soft tiny">This setting does not move you toward ${r1(to)} ${u}. Slide it the other way.</p>`; if (s.days > 1100) return html`<p class="soft tiny">More than three years at this pace.</p>`;
  const down = to < now, y0 = down ? 16 : 66, y1 = down ? 66 : 16;
  return html`<div class="road"><svg viewBox="0 0 320 92" role="img" aria-label="${r1(now)} to ${r1(to)} ${u} by ${dfmt(addDays(dkey(), r0(s.days)), { month: 'short', day: 'numeric' })}"><defs><linearGradient id="rd" x1="0" x2="1"><stop offset="0" stop-color="#ff7d72"/><stop offset=".5" stop-color="#f3cf5c"/><stop offset="1" stop-color="#5fe0b4"/></linearGradient><linearGradient id="rf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9fd8ff" stop-opacity=".28"/><stop offset="1" stop-color="#9fd8ff" stop-opacity="0"/></linearGradient></defs>
    <path d="M8 ${y0}C110 ${y0} 170 ${y1} 312 ${y1}V90H8Z" fill="url(#rf)"/><path d="M8 ${y0}C110 ${y0} 170 ${y1} 312 ${y1}" fill="none" stroke="url(#rd)" stroke-width="4" stroke-linecap="round"/><circle cx="8" cy="${y0}" r="5" fill="#ff7d72"/><circle cx="312" cy="${y1}" r="6" fill="#5fe0b4"/></svg><p><span><b>${r1(now)} ${u}</b><small>Today</small></span><span><b>${r1(to)} ${u}</b><small>About ${dfmt(addDays(dkey(), r0(s.days)), { month: 'short', day: 'numeric', year: 'numeric' })}</small></span></p></div>`;
}
const put = (id, v) => { const e = $('#' + id); if (e && e.textContent !== String(v)) e.textContent = v; };
const read = () => { const b = draft(); if (!b.w) b.w = num($('#tg-w')?.value); return b; };
const same = s => { const t = settings(); return t.targetsSet && t.kcal === s.kcal && t.protein === s.p && t.carbs === s.c && t.fat === s.f; };
/** Fills the numbers in place, so sliders never lose your finger. */
export function paintGoals() {
  const root = $('#goals'); if (!root) return; const b = read(), s = solve(b), u = settings().unit, out = $('#g-out'); out.hidden = !!(s.need || s.young);
  put('g-how', s.young ? 'This calculator is for adults. Type your own numbers below, ideally from a doctor or dietitian.' : s.need ? 'Fill in age, height and weight.' : s.logs ? 'Maintenance comes from your own logs.' : s.oura ? 'Maintenance is your average Oura burn over the last four weeks.' : `${s.lean ? 'Katch-McArdle, which uses your body fat' : 'Mifflin-St Jeor'}: ${fmt(s.bmr)} kcal at rest, times ${num(b.act)} for your day.`); if (out.hidden) return;
  const wo = String(weekOut(b)), box = $('#g-wk'); if (box._h !== wo) box.innerHTML = box._h = wo;
  put('g-kcal', fmt(s.kcal)); put('g-pace', pace(b.pct)); put('g-pct', `${b.pct > 0 ? '+' : ''}${r0(b.pct)}%`); put('g-tdee', fmt(s.tdee)); put('g-cut', fmt(Math.abs(s.kcal - s.tdee))); put('g-cutl', s.kcal > s.tdee ? 'surplus a day' : 'deficit a day'); const wk = fromKg(s.week); put('g-week', `${wk > .05 ? '+' : wk < -.05 ? '-' : ''}${r1(Math.abs(wk))}`);
  $('#g-road').innerHTML = road(b, s).s; const n = $('#g-note'); n.hidden = !s.held; if (s.held) n.textContent = `Held at ${fmt(s.kcal)} kcal. Going lower than your resting burn costs muscle.`;
  for (const k of 'pcf') { put('g-' + k, s[k] + ' g'); put(`g-${k}p`, s[k + 'p'] + '%'); $(`.tri .${k}`, root).style.width = s[k + 'p'] + '%'; } put('g-ps', s.pp + '%'); put('g-cs', s.cp + '%'); put('g-lb', `${(s.p / (kgU() ? s.w : s.w / .453592)).toFixed(kgU() ? 1 : 2)} g protein per ${u}`);
  const fill = (id, v) => { const e = $('#' + id); if (+e.value !== v) e.value = v; e.style.setProperty('--at', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }; fill('tg-pct', b.pct); fill('tg-mp', s.pp); fill('tg-mc', s.cp);
  const sv = $('#g-save'); sv.disabled = same(s); put('g-save', sv.disabled ? 'These are your targets' : `Use ${fmt(s.kcal)} kcal, ${s.p}P ${s.c}C ${s.f}F`);
}
addEventListener('input', e => {
  const g = e.target.dataset?.g; if (!g || !e.target.closest('#goals')) return; const b = read(), v = e.target.value;
  if (g === 'ft' || g === 'in') b.cm = (num($('#tg-ft').value) * 12 + num($('#tg-in').value)) * 2.54; else if (g === 'pct') b.pct = +v; else if (g === 'mp' || g === 'mc') { const s = solve(b); b.mp = g === 'mp' ? +v : s.pp; b.mc = Math.min(g === 'mc' ? +v : s.cp, 85 - b.mp); } else b[g] = ['sex', 'act', 'by'].includes(g) ? v : num(v);
  set('body', b); paintGoals();
});
/** Today's reminder of where this is going. */
export function goalNow() {
  const g = get('goal'), now = weightTrend().at(-1)?.v; if (!g?.to || !now) return null; const all = g.from - g.to; return { now, to: g.to, from: g.from, p: all ? clamp((g.from - now) / all, 0, 1) : 1, left: Math.abs(now - g.to) };
}
act({
  targets: () => { closeAll(); state.food = 'goals'; if (state.tab !== 'food') go('food'); else render(); scrollTo(0, 0); },
  'g-preset': ({ i }) => { const [, p, c] = PRESETS[i], b = read(); if (p) { b.mp = p; b.mc = c; } else { delete b.mp; delete b.mc; } set('body', b); paintGoals(); },
  'g-base': () => { const b = read(); b.base = b.base === 'logs' ? '' : 'logs'; set('body', b); render(); toast(b.base ? 'Maintenance now comes from your logs' : 'Back to the formula'); },
  'g-save': () => { const b = read(), s = solve(b); if (s.need || s.young) return; const was = get('goal'), to = num(b.goalW); saveSettings({ kcal: s.kcal, protein: s.p, carbs: s.c, fat: s.f, targetsSet: true }); set('body', b); if (to && !s.low) set('goal', was?.to === to ? { ...was, pct: b.pct } : { from: num(b.w), to, at: dkey(), pct: b.pct }); else set('goal', null); paintGoals(); toast('Targets saved'); },
  'week-use': () => {
    const b = read(), a = advise(b); if (!a || a.ask) return; const was = get('goal'), to = num(b.goalW), w = r1(fromKg(a.w)), wk = monday(dkey()), n = { ...b, w, base: a.src, pct: a.pct };
    saveSettings({ kcal: a.kcal, protein: a.p, carbs: a.c, fat: a.f, targetsSet: true }); set('body', n); set('goal', { ...(was?.to === to ? was : { from: w, to, at: dkey() }), pct: r0(a.pct) });
    set('weekly', [{ wk, kcal: a.kcal, w, to, by: b.by || '' }, ...past().filter(p => p.wk !== wk)].slice(0, 60)); render(); toast(`${fmt(a.kcal)} kcal a day this week, ${a.p}P ${a.c}C ${a.f}F`);
  },
  'targets-hand': () => { const s = settings(), d = sheet('Your own targets', html`<form id="tg" class="form">${[['kcal', 'Calories'], ['protein', 'Protein g'], ['carbs', 'Carbs g'], ['fat', 'Fat g']].map(([k, n]) => html`<label>${n}<input id="tg-${k}" inputmode="numeric" value="${s[k]}"></label>`)}<p class="soft tiny wide" id="tg-sum"></p><button class="btn wide">Save targets</button></form>`), q = k => num($('#tg-' + k, d).value);
    const sum = () => { const c = q('protein') * 4 + q('carbs') * 4 + q('fat') * 9; $('#tg-sum', d).textContent = Math.abs(c - q('kcal')) > 60 ? `Those macros add up to ${fmt(c)} kcal, not ${fmt(q('kcal'))}.` : `Macros add up to ${fmt(c)} kcal.`; }; d.oninput = sum; sum();
    $('#tg', d).onsubmit = e => { e.preventDefault(); if (!q('kcal')) return toast('Enter calories'); saveSettings({ kcal: r0(q('kcal')), protein: r0(q('protein')), carbs: r0(q('carbs')), fat: r0(q('fat')), targetsSet: true }); closeAll(); render(); toast('Targets saved'); }; },
});
