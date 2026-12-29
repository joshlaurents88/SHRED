// Two numbers typed in from the Oura app: hours slept and calories burned. Burned minus eaten is the day's deficit. No AI.
import { html, icon, act, sheet, closeAll, toast, $, num, r0, r1, fmt, dkey, addDays, dfmt, relDay } from './util.js';
import { day, health, saveHealth, settings } from './store.js';
import { totals } from './food.js';
import { base } from './goals.js';
import { twoLine } from './charts.js';
import { monday } from './lift.js';
import { render } from './main.js';

/** 7.53 hours as "7h 32m", the way Oura writes it. */
export const hm = h => { const m = Math.round(h * 60); return [m >= 60 && `${Math.floor(m / 60)}h`, m % 60 && `${m % 60}m`].filter(Boolean).join(' ') || '0h'; };
/** How much of a day has gone by. Only today is ever part way. */
const gone = k => { if (k !== dkey()) return 1; const d = new Date(); return (d.getHours() * 60 + d.getMinutes()) / 1440; };
/** Oura starts its count at 4 AM, so that much less of today is in its number. */
const rung = k => k === dkey() ? Math.max(0, gone(k) - 1 / 6) : 1;
/** Total calories burned that day. Apple Health only sends active calories, so your resting burn goes on top. */
export function burnOf(k, b = base()) { const h = health(k); return h.burn || (h.active && b ? r0(h.active + b.bmr * gone(k)) : 0); }
/** Burned against eaten, and against the deficit in your plan. */
export function energy(k, b = base()) {
  const d = day(k), eaten = r0(totals(d.items).k), burn = r0(burnOf(k, b)), t = settings();
  return { burn, eaten, fed: d.items.length > 0, net: burn ? burn - eaten : null, plan: b && t.targetsSet ? r0((b.tdee - t.kcal) / 10) * 10 : null, live: k === dkey() };
}
export const netWord = e => `${e.net < 0 ? 'surplus' : 'deficit'}${e.live ? ' so far' : ''}`;
function say(e) {
  const p = e.plan, cut = p > 20;
  if (e.net === null) return `Add calories burned from Oura to see your real deficit.${cut ? ` Your plan is ${fmt(p)} a day.` : ''}`;
  if (!e.fed) return 'No food logged, so nothing has been taken off yet.';
  if (!cut) return p === null ? 'Set your targets in Goals to compare this with a plan.' : p < -20 ? `Your plan is a ${fmt(-p)} kcal surplus.` : 'Your plan is to hold your weight.';
  if (e.live) return Math.abs(e.net - p) < 40 ? `Right on your planned ${fmt(p)}.` : e.net > p ? `You can eat ${fmt(e.net - p)} more and still hit your planned ${fmt(p)}.` : `${fmt(p - e.net)} short of your planned ${fmt(p)}. Update it later as you burn more.`;
  return e.net > Math.max(1000, p + 300) ? `Well past your planned ${fmt(p)}. Eat more on days like this to keep your muscle.` : e.net >= p - 50 ? `Hit your planned ${fmt(p)}.` : `${fmt(p - e.net)} short of your planned ${fmt(p)}.`;
}
/** Seven days of deficit up to today. The total leaves out today and days with a number missing. */
function weekBars(b) {
  const t = dkey(), wk = [...Array(7)].map((_, i) => ({ k: addDays(t, i - 6) })).map(x => ({ ...x, ...energy(x.k, b) })).map(x => ({ ...x, on: x.net !== null && x.fed })), done = wk.filter(x => x.on && !x.live); if (!wk.some(x => x.on)) return '';
  const plan = Math.max(0, wk[0].plan || 0), top = Math.max(plan * 1.25, 200, ...wk.filter(x => x.on).map(x => Math.abs(x.net))), sum = done.reduce((a, x) => a + x.net, 0), lb = Math.abs(sum) / 7700 * (settings().unit === 'kg' ? 1 : 2.20462);
  return html`<div class="nights burnbars" style="--gn:${(plan / top).toFixed(3)}">${plan ? html`<em></em>` : ''}${wk.map(x => html`<button data-act="checkin" data-day="${x.k}" aria-label="${dfmt(x.k)}: ${x.on ? `${fmt(Math.abs(x.net))} calorie ${netWord(x)}` : 'not logged'}"><span>${x.on ? `${x.net < 0 ? '+' : ''}${fmt(Math.abs(x.net))}` : ''}</span><i class="${!x.on ? '' : x.net < 0 ? 'neg' : x.net >= plan - 50 ? 'hit' : 'near'}" style="height:${x.on ? Math.max(3, Math.abs(x.net) / top * 100).toFixed(1) : 2}%"></i><small>${dfmt(x.k, { weekday: 'narrow' })}</small></button>`)}</div>
    ${plan ? html`<p class="soft tiny dash">Your planned ${fmt(plan)} kcal</p>` : ''}${done.length ? html`<p class="soft">${fmt(Math.abs(sum))} kcal ${sum < 0 ? 'surplus' : 'deficit'} over ${done.length} full ${done.length > 1 ? 'days' : 'day'}, about ${r1(lb)} ${settings().unit} of fat.</p>` : ''}`;
}
export function energyCard(k, week) {
  const b = base(), e = energy(k, b), has = e.net !== null;
  return html`<section class="card energy"><header><h2 class="h">${icon('flame', 18)}${e.net < 0 ? 'Surplus' : 'Deficit'}</h2>${has ? html`<button class="link" data-act="checkin" data-day="${k}">Update burn</button>` : ''}</header>
    ${has ? html`<p class="mega sm"><b data-n="net">${fmt(Math.abs(e.net))}</b><small>kcal ${netWord(e)}</small></p>
    <div class="nut3"><div><b>${fmt(e.burn)}</b><span>burned</span></div><div><b>${fmt(e.eaten)}</b><span>eaten</span></div><div><b>${e.plan === null ? '-' : fmt(Math.abs(e.plan))}</b><span>${e.plan < 0 ? 'planned surplus' : 'planned deficit'}</span></div></div>` : ''}
    <p>${say(e)}</p>${has ? '' : html`<button class="btn glass" data-act="checkin" data-day="${k}">Add calories burned</button>`}${week ? weekBars(b) : ''}</section>`;
}
/** Averages over the last 90 full days. Today and half-logged food days are left out, since they would drag it down. */
export function ninety(b = base()) {
  const t = dkey(), all = [...Array(90)].map((_, i) => { const k = addDays(t, i - 90), a = burnOf(k, b), e = totals(day(k).items).k; return { k, a: a || 0, b: e >= 800 ? e : 0 }; });
  const mean = (l, q) => l.length ? l.reduce((s, x) => s + x[q], 0) / l.length : 0, A = all.filter(x => x.a), B = all.filter(x => x.b), both = all.filter(x => x.a && x.b), wk = {}; for (const x of all) (wk[monday(x.k)] ||= []).push(x);
  const rows = Object.entries(wk).map(([k, l]) => ({ k, a: r0(mean(l.filter(x => x.a), 'a')), b: r0(mean(l.filter(x => x.b), 'b')) })), from = rows.findIndex(r => r.a || r.b);
  return { burn: r0(mean(A, 'a')), eaten: r0(mean(B, 'b')), nb: A.length, ne: B.length, both: both.length, net: r0(mean(both, 'a') - mean(both, 'b')), rows: from < 0 ? [] : rows.slice(from) };
}
export function ninetyCard() {
  const n = ninety(), days = x => `${x} ${x === 1 ? 'day' : 'days'}`, u = settings().unit, lb = Math.abs(n.net) * 7 / 7700 * (u === 'kg' ? 1 : 2.20462), chart = n.rows.filter(r => r.a || r.b).length > 1;
  return html`<section class="card ninety"><header><h2 class="h">90 day average</h2></header>${!n.nb && !n.ne ? html`<p>Your averages start after the first full day you log.</p>` : html`
    <div class="avg2"><div><span><i class="key burn"></i>Burned</span><b>${n.nb ? fmt(n.burn) : '-'}</b><small>kcal a day, ${days(n.nb)}</small></div><div><span><i class="key ate"></i>Eaten</span><b>${n.ne ? fmt(n.eaten) : '-'}</b><small>kcal a day, ${days(n.ne)}</small></div></div>
    ${chart ? twoLine(n.rows, ['burned', 'eaten']) : ''}
    <p>${n.both ? `On the ${days(n.both)} with both, you ${n.net < 0 ? 'ate' : 'burned'} ${fmt(Math.abs(n.net))} more than you ${n.net < 0 ? 'burned' : 'ate'}. That is about ${r1(lb)} ${u} ${n.net < 0 ? 'gained' : 'lost'} a week.` : n.nb ? 'Log your food to see your average deficit.' : 'Add calories burned from Oura to see your average deficit.'}</p>`}
    <p class="soft tiny">Leaves out today and any day with under 800 kcal logged.</p></section>`;
}
/** The widget on Today. */
export function burnPod(k) {
  const b = base(), e = energy(k, b), y = energy(addDays(k, -1), b), on = e.net !== null, p = Math.max(1, e.plan || 500);
  return html`<div class="pod sun"><button data-act="checkin"><h3>${e.net < 0 ? 'Surplus' : 'Deficit'}</h3><b>${on ? html`${fmt(Math.abs(e.net))}<small>kcal${e.live ? ' so far' : ''}</small>` : html`Log<small>burn</small>`}</b><span>${on ? `${fmt(e.burn)} burned, ${fmt(e.eaten)} eaten` : y.net !== null && y.fed ? `Yesterday: ${fmt(Math.abs(y.net))} ${y.net < 0 ? 'over' : 'deficit'}` : 'Calories burned from Oura'}</span><u class="bar"><i data-w="burn" style="width:${on ? Math.max(0, Math.min(100, e.net / p * 100)).toFixed(0) : 0}%"></i></u></button></div>`;
}

/** Sleep, calories burned, and the day before's final burn, all in one sheet. */
function log(k) {
  const b = base(), d = sheet('From Oura', html`<form id="rf" class="form"><label class="wide">Day<input type="date" id="rf-day" value="${k}" max="${dkey()}"></label>
    <div class="wide rfs"><span>${icon('moon', 18)}Hours slept</span><div class="duo"><label><input id="rf-h" inputmode="numeric" placeholder="7" aria-label="Hours slept"><i>h</i></label><label><input id="rf-m" inputmode="numeric" placeholder="30" aria-label="Minutes slept"><i>min</i></label></div></div>
    <div class="wide rfs"><span>${icon('flame', 18)}Calories burned</span><div class="duo"><label><small id="rf-b0"></small><input id="rf-burn" inputmode="numeric"></label><label><small id="rf-b1"></small><input id="rf-prev" inputmode="numeric"></label></div></div>
    <div class="note wide" id="rf-low" hidden><p>That looks like active calories only. Use Total burn from Oura instead${b ? ', or add your resting burn here.' : '.'}</p>${b ? html`<button type="button" class="chip" id="rf-add">Add resting burn</button>` : ''}</div>
    <button class="btn wide">Save</button><p class="soft tiny wide">In the Oura app: Total sleep is on the Sleep screen. Total burn is on the Activity screen, under Key metrics. Burn keeps rising until 4 AM, so put in the day before's final number each morning.</p></form>`), q = s => $('#rf-' + s, d);
  const at = () => q('day').value || dkey(), pair = () => [['burn', at()], ['prev', addDays(at(), -1)]];
  const fill = () => { const h = health(at()).sleepH, m = Math.round((h || 0) * 60); q('h').value = h ? Math.floor(m / 60) : ''; q('m').value = h ? m % 60 : ''; pair().forEach(([f, x], i) => { q(f).value = health(x).burn || ''; q('b' + i).textContent = `${relDay(x)}${x === dkey() ? ' so far' : ', full day'}`; }); check(); };
  const low = ([f, x]) => { const v = num(q(f).value); return v > 0 && v < (b ? b.bmr * rung(x) * .8 : x === dkey() ? 0 : 1000); }, check = () => { q('low').hidden = !pair().some(low); };
  d.oninput = e => { if (e.target.id !== 'rf-day') check(); }; q('day').onchange = fill; fill();
  if (q('add')) q('add').onclick = () => { pair().filter(low).forEach(([f, x]) => { q(f).value = r0(num(q(f).value) + b.bmr * rung(x)); }); check(); };
  $('#rf', d).onsubmit = ev => {
    ev.preventDefault(); const x = at(), sl = num(q('h').value) + num(q('m').value) / 60, nb = pair().map(([f, y]) => [y, r0(num(q(f).value))]);
    if (x > dkey()) return toast('That day has not happened yet'); if (sl < 0 || sl > 18) return toast('Check the hours slept'); if (nb.some(([, v]) => v < 0 || v > 12000)) return toast('Check the calories burned');
    const had = health(x).sleepH || nb.some(([y]) => health(y).burn); if (!sl && !nb.some(([, v]) => v) && !had) return toast('Enter at least one number');
    const old = health(x).sleepH; if (Math.abs((old || 0) - sl) > .008) saveHealth(x, { sleepH: sl ? Math.round(sl * 100) / 100 : null });   // an emptied box clears the number
    for (const [y, v] of nb) if ((health(y).burn || 0) !== v) saveHealth(y, { burn: v || null });
    closeAll(); render(); const e = energy(x); toast(e.net !== null && e.fed ? `Saved. ${fmt(Math.abs(e.net))} kcal ${netWord(e)}` : 'Saved');
  };
}
act({ checkin: ({ day: k }) => log(k && k <= dkey() ? k : dkey()) });
