import { html, icon, act, $, $$, dkey, addDays } from './util.js';
import { open, onRemote, inClaude, mode, get, del } from './store.js';
import { todayPage, todayFigure } from './today.js';
import { foodPage, foodFigure, addWater } from './food.js';
import { showToday } from './plan.js';
import { liftPage, liftFigure, resumeActive } from './lift.js';
import { bodyPage, bodyFigure } from './body.js';
import { orbs } from './orb.js';
import { warm } from './figure.js';
import './settings.js';
import './daily.js';
import './paste.js';
import { asked, waiting } from './ask.js';
import { autoSync } from './sync.js';

export const state = { tab: 'today', day: dkey() };
const reduce = matchMedia('(prefers-reduced-motion:reduce)');

// Numbers, bars and dials move from what they last showed to what they show now.
const seenN = {}, seenW = {}, seenD = {}, ease = p => 1 - Math.pow(1 - p, 4);
const run = (ms, f) => { const t0 = performance.now(), go = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); f(p); if (p < 1) requestAnimationFrame(go); }; f(0); requestAnimationFrame(go); };
function roll(el) {
  const node = el.firstChild, text = node?.nodeValue ?? '', to = parseFloat(text.replace(/,/g, '')), k = el.dataset.n, from = seenN[k] ?? 0; if (!isFinite(to)) return; seenN[k] = to;
  if (reduce.matches || from === to) return; const dec = (text.split('.')[1] || '').length;
  run(900, p => { node.nodeValue = p === 1 ? text : (from + (to - from) * ease(p)).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: text.includes(',') || to >= 1000 }); });
}
function sweep(el) {
  const k = el.dataset.dial, to = +el.dataset.on, from = seenD[k] ?? 0; seenD[k] = to; if (reduce.matches || from === to) return;
  const ticks = [...el.children]; run(1100, p => { const at = Math.round(from + (to - from) * ease(p)); ticks.forEach((x, i) => x.classList.toggle('on', i < at)); });
}
function grow(el) { const k = el.dataset.w, to = el.style.width, from = seenW[k] ?? '0%'; seenW[k] = to; if (!reduce.matches && from !== to) el.animate([{ width: from }, { width: to }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }); }

const PAGES = { today: todayPage, food: foodPage, lift: liftPage, body: bodyPage }, FIG = { today: todayFigure, food: foodFigure, lift: liftFigure, body: bodyFigure }, ORDER = ['today', 'food', 'lift', 'body'];
let entered, sub;
export const figure = fresh => FIG[state.tab]?.(fresh);
function arc(el) { const c = +el.dataset.c, to = c * (1 - el.dataset.arc), from = seenD.arc ?? c; seenD.arc = to; if (!reduce.matches && from !== to) el.animate([{ strokeDashoffset: from }, { strokeDashoffset: to }], { duration: 1500, easing: 'cubic-bezier(.16,1,.3,1)' }); }

export function render() {
  const v = $('#view'), hs = $('.heat-scroll', v)?.scrollLeft, cs = $('.cols', v)?.scrollLeft, wk = state.week || 0, was = entered, switched = was !== state.tab, lit = $('.fig-canvas', v), fig = lit?.parentNode.id;
  v.innerHTML = PAGES[state.tab]().s; v.dataset.tab = state.tab; entered = state.tab;
  if (lit && $('#' + fig)) $('#' + fig).append(lit);           // keep the picture on screen between redraws
  $('#nav').style.setProperty('--i', ORDER.indexOf(state.tab));
  $$('#nav [data-t]').forEach(b => b.setAttribute('aria-current', b.dataset.t === state.tab ? 'page' : 'false'));
  const h = $('.heat-scroll', v), now = $('.now', h || v);
  if (h) h.scrollLeft = hs ?? (now ? now.getAttribute('x') - h.clientWidth + 60 : 0);
  $$('b[data-n],em[data-n]', v).forEach(roll); $$('[data-dial]', v).forEach(sweep); $$('[data-w]', v).forEach(grow);
  if (switched && was && !reduce.matches) v.animate([{ opacity: 0, transform: `translateX(${ORDER.indexOf(state.tab) > ORDER.indexOf(was) ? 28 : -28}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  $$('[data-arc]', v).forEach(arc); const c = $('.cols', v); if (c) { if (cs != null && !switched && render.wk === wk) c.scrollLeft = cs; else wk ? c.scrollLeft = 0 : showToday(); } render.wk = wk;
  const view = state.tab + (state.food || 'log'), moved = view !== sub; sub = view; FIG[state.tab]?.(switched || moved && state.tab === 'food');
}
export function go(t) { if (t !== state.tab) { state.tab = t; scrollTo(0, 0); } render(); }
act({ tab: ({ t }) => { if (t === 'food') { state.day = dkey(); if (state.food === 'goals') state.food = 'log'; } go(t); }, 'water-now': ({ n }) => addWater(dkey(), +n) });

// Roll over at midnight if the app stayed open.
let seen = dkey();
document.addEventListener('visibilitychange', () => { const k = dkey(); if (!document.hidden && k !== seen) { if (state.day === seen) state.day = k; state.liftDay = null; seen = k; render(); } });

warm();
open().then(() => {
  for (const k of ['apikey', 'usage']) if (get(k) !== undefined) del(k);   // the app no longer calls an AI
  render(); resumeActive(); $('#boot')?.remove(); autoSync(); if (asked()) waiting();   // the phone closed the app while you were in Claude
  if (mode === 'held') $('#view').insertAdjacentHTML('beforebegin', '<p class="offnote ok" role="status">No connection. This is the copy on your phone. You can keep logging, and it syncs the next time the page opens with signal.</p>');
  else if (inClaude && mode !== 'claude') $('#view').insertAdjacentHTML('beforebegin', '<p class="offnote" role="alert">Your saved log could not be reached. Reopen the page before logging anything, or it may not be kept.</p>');
  onRemote(() => { if (!document.activeElement?.matches('input,textarea,select')) render(); });
  if (!inClaude && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(console.warn);
});
