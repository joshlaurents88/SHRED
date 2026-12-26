// The small daily habits: water by the bottle, creatine, and the streak.
import { html, act, icon, r1, fmt, dkey, dfmt, addDays, toast } from './util.js';
import { day, saveDay, settings, workouts, health, waterRec } from './store.js';
import { goalNow } from './goals.js';
import { latest, series } from './body.js';
import { ticked } from './lift.js';
import { render, state } from './main.js';

const n1 = v => +v.toFixed(1);
export const bottles = ml => n1(ml / settings().bottle);
let bid = 0;
/** A 16.9 oz water bottle, filled to p (0 to 1). */
export const bottle = (p, cls = '') => { const id = 'bt' + bid++ % 60, y = 96 - 74 * Math.max(0, Math.min(1, p)), shape = 'M15 13h14v5c0 4 8 7 8 16v7l-2 3 2 3v8l-2 3 2 3v8l-2 3 2 3v14a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7V77l2-3-2-3v-8l2-3-2-3v-8l2-3-2-3v-7c0-9 8-12 8-16z'; return html`<svg class="bottle ${cls}" viewBox="0 0 44 100" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath><linearGradient id="${id}g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9be7ff"/><stop offset="1" stop-color="#2b8de0"/></linearGradient></defs><rect class="cap" x="14" y="3" width="16" height="9" rx="2.500"/><g clip-path="url(#${id})"><rect class="glass" width="44" height="100"/><rect class="wet" y="${y}" width="44" height="80" fill="url(#${id}g)"/><rect class="tag" y="46" width="44" height="22"/><rect class="tagline" y="62" width="44" height="3"/><path class="shine" d="M12 34v52"/></g><path class="rim" d="${shape}"/><text x="22" y="58">16.9</text></svg>`; };
/** Creatine tub with a scoop. */
export const tub = on => html`<svg class="tub ${on ? 'on' : ''}" viewBox="0 0 84 84" aria-hidden="true"><defs><linearGradient id="tb" x1="0" x2="1"><stop offset="0" stop-color="#f7f8fa"/><stop offset=".55" stop-color="#d5d9df"/><stop offset="1" stop-color="#9aa1ab"/></linearGradient><linearGradient id="tl" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ff8f7f"/><stop offset=".55" stop-color="#ff6f8c"/><stop offset="1" stop-color="#ffc46b"/></linearGradient><linearGradient id="tk" x1="0" x2="1"><stop offset="0" stop-color="#3a3f47"/><stop offset=".4" stop-color="#5a616b"/><stop offset="1" stop-color="#1d2025"/></linearGradient></defs>
  <rect x="12" y="20" width="50" height="56" rx="9" fill="url(#tb)"/><rect x="9" y="8" width="56" height="15" rx="5" fill="url(#tk)"/><path d="M16 10v11M22 10v11M28 10v11M34 10v11M40 10v11M46 10v11M52 10v11M58 10v11" stroke="rgba(255,255,255,.16)" stroke-width="1.500"/><rect x="12" y="32" width="50" height="33" fill="url(#tl)"/><text x="37" y="46" class="t1">CREATINE</text><text x="37" y="58" class="t2">5 g</text>
  <path d="M55 62h17a0 0 0 0 1 0 0v5a9 9 0 0 1-9 9h0a8 8 0 0 1-8-8z" fill="#2a2e35"/><path d="M55 62c2-6 6-8 9-7s6 3 8 7z" fill="#fff"/><path d="M71 64l10-7" stroke="#2a2e35" stroke-width="4" stroke-linecap="round"/></svg>`;

const took = k => day(k).cre > 0;
const run = (t, fn) => { let n = 0, k = fn(t) ? t : addDays(t, -1); while (fn(k)) { n++; k = addDays(k, -1); } return n; };   // today only counts once it is done
export const creStreak = (t = dkey()) => run(t, took);
export function streak(t = dkey()) { const w = new Set(workouts().map(x => x.day)); return run(t, k => { const d = day(k); return d.items.length > 0 || d.cre > 0 || w.has(k) || ticked(k); }); }
const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;
const week = k => html`<span class="wk7">${[...Array(7)].map((_, i) => addDays(k, i - 6)).map(x => html`<i class="${took(x) ? 'on' : ''}"></i>`)}</span>`;

/** Four glass widgets on Today. */
export function pods(k) {
  const d = day(k), t = settings(), g = goalNow(), st = latest('steps', 2), w = series('weight', 30), up = st ? st.v / 10000 : 0, cs = creStreak(k), dw = w.length > 1 ? w.at(-1).v - w[0].v : 0;
  return html`<div class="pods">
    <div class="pod sea"><button data-act="water-now" data-n="${t.bottle}" aria-label="Add one bottle of water, ${bottles(d.water)} of ${bottles(t.water)} so far"><h3>Water</h3><b>${bottles(d.water)}<small>of ${bottles(t.water)}</small></b><span>${d.water >= t.water ? 'Goal reached' : `${fmt(d.water)} ml so far`}</span>${bottle(d.water / (t.water || 1))}</button>${d.water ? html`<button class="less" data-act="water-now" data-n="-${t.bottle}" aria-label="Remove one bottle">${icon('minus', 15)}</button>` : ''}</div>
    <div class="pod coral"><button data-act="creatine" data-day="${k}" aria-pressed="${String(took(k))}"><h3>Creatine</h3><b>${took(k) ? html`${d.cre}<small>g taken</small>` : html`${t.cre}<small>g to take</small>`}</b><span>${cs ? `${days(cs)} in a row` : 'Tap when you take it'}</span>${tub(took(k))}${took(k) ? html`<i class="okd">${icon('check', 14)}</i>` : ''}</button></div>
    <div class="pod moss"><button data-act="targets"><h3>${g ? 'Goal' : 'Weight'}</h3><b>${g ? r1(g.left) : w.length ? r1(w.at(-1).v) : 'Set'}<small>${g ? `${t.unit} to go` : w.length ? t.unit : 'a goal'}</small></b><span>${g ? `${r1(g.now)} now, ${r1(g.to)} goal` : 'Plan your cut'}</span>${g ? html`<u class="bar"><i data-w="goal" style="width:${(g.p * 100).toFixed(0)}%"></i></u>` : ''}</button>${w.length > 1 ? html`<em>${dw > 0 ? '+' : dw < 0 ? '-' : ''}${r1(Math.abs(dw))} in 30 d</em>` : ''}</div>
    <div class="pod sun"><button data-act="${st ? 'metric' : 'sync'}" data-f="steps"><h3>Steps</h3><b>${st ? fmt(st.v) : 'Sync'}<small>${st ? '' : 'your ring'}</small></b><span>${st ? st.k === k ? 'of 10,000' : dfmt(st.k, { weekday: 'long' }) : 'Oura or Apple Health'}</span><u class="bar"><i data-w="steps" style="width:${Math.min(100, up * 100).toFixed(0)}%"></i></u></button></div></div>`;
}
/** Water as a row of bottles. Tap one to fill up to it. */
export function waterCard(k) {
  const d = day(k), t = settings(), size = t.bottle, n = Math.min(12, Math.max(1, Math.ceil(t.water / size))), left = bottles(Math.max(0, t.water - d.water));
  return html`<section class="card water"><header><h2 class="h">${icon('drop', 18)}Water</h2><span>${fmt(d.water)} of ${fmt(t.water)} ml</span></header>
    <div class="shelf" style="--n:${Math.min(n, 8)}">${[...Array(n)].map((_, i) => html`<button data-act="water-to" data-day="${k}" data-n="${i + 1}" aria-label="${i + 1} ${i ? 'bottles' : 'bottle'}">${bottle((d.water - i * size) / size)}</button>`)}</div>
    <p class="soft">${left ? `${left} ${left === 1 ? 'bottle' : 'bottles'} to go. ` : 'Goal reached. '}${t.water === waterRec() ? `${bottles(t.water)} ${size === 500 ? 'Kirkland bottles' : 'bottles'} is the recommended ${+(t.water / 1000).toFixed(2)} L a day. Drink more on hot days and hard sessions.` : `Your goal is ${+(t.water / 1000).toFixed(2)} L. The recommended amount is ${waterRec() / 1000} L.`}</p><div class="row3"><button class="chip" data-act="water" data-n="${size}">Add bottle</button><button class="chip" data-act="water" data-n="${size / 2}">Add half</button><button class="chip bare" data-act="water" data-n="-${size}" ${d.water ? '' : 'disabled'}>Remove one</button></div></section>
  <button class="card crea" data-act="creatine" data-day="${k}" aria-pressed="${String(took(k))}">${tub(took(k))}<span><b>Creatine, ${d.cre || t.cre} g</b><small>${took(k) ? 'Taken' : 'Not taken yet'}${creStreak() ? `, ${days(creStreak())} in a row` : ''}</small>${week(k)}</span><i class="tog">${took(k) ? icon('check', 20) : icon('plus', 20)}</i></button>`;
}
/** Five seconds of a scoop going into a glass of water. It never blocks the page, and a tap clears it. */
function mix(g) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; document.querySelector('.mix')?.remove();
  const el = document.createElement('div'); el.className = 'mix'; el.setAttribute('aria-hidden', 'true');
  const pour = [...Array(64)].map((_, i) => { const x = 104 + (i * 29 % 23) - 11, r = 1.1 + i * 13 % 5 * .42; return html`<circle class="gr" cx="${x}" cy="86" r="${r.toFixed(1)}" style="--dl:${(.92 + i * .019).toFixed(2)}s;--dx:${(i * 17 % 25) - 12}px"/>`; }), cloud = [[86, 158, 15], [112, 170, 19], [98, 188, 21], [122, 196, 16], [82, 204, 18], [106, 214, 20]].map(([x, y, r], i) => html`<circle class="cl" cx="${x}" cy="${y}" r="${r}" style="--dl:${(1.3 + i * .16).toFixed(2)}s;--tx:${i % 2 ? -26 : 26}px"/>`), fizz = [...Array(12)].map((_, i) => html`<circle class="fz" cx="${70 + i * 41 % 66}" cy="232" r="${(1.2 + i % 3 * .7).toFixed(1)}" style="--dl:${(2.3 + i * .13).toFixed(2)}s"/>`);
  el.innerHTML = html`<svg viewBox="0 0 208 262"><defs><linearGradient id="mxw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c4efff" stop-opacity=".85"/><stop offset="1" stop-color="#4fa9e6" stop-opacity=".85"/></linearGradient><linearGradient id="mxg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".14" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".42"/></linearGradient><linearGradient id="mxs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff9a8a"/><stop offset="1" stop-color="#d84a5c"/></linearGradient><clipPath id="mxc"><path d="M56 112h96l-9 128a10 10 0 0 1-10 9H75a10 10 0 0 1-10-9z"/></clipPath><filter id="mxb" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <g clip-path="url(#mxc)"><rect class="mxw" x="50" y="128" width="110" height="126" fill="url(#mxw)"/><rect class="milk" x="50" y="128" width="110" height="126" fill="#eef8ff"/><g filter="url(#mxb)">${cloud}</g>${fizz}<ellipse cx="104" cy="129" rx="47" ry="5" fill="#e8f9ff" opacity=".8"/><ellipse class="rip" cx="104" cy="129" rx="16" ry="2.600"/><ellipse class="rip two" cx="104" cy="129" rx="16" ry="2.600"/></g>
    ${pour}<path d="M54 96h100l-10 146a12 12 0 0 1-12 11H76a12 12 0 0 1-12-11z" fill="url(#mxg)" stroke="#fff" stroke-opacity=".6" stroke-width="1.500"/><ellipse cx="104" cy="96" rx="50" ry="6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.600"/><path d="M69 122l7 104" stroke="#fff" stroke-opacity=".6" stroke-width="3.500" stroke-linecap="round"/>
    <g class="scoop"><path d="M128 47l66-22" stroke="#d84a5c" stroke-width="9" stroke-linecap="round"/><path class="heap" d="M86 45c6-15 15-21 23-20s17 8 21 20z" fill="#fff"/><path d="M84 44h48l-4 22a11 11 0 0 1-11 9H99a11 11 0 0 1-11-9z" fill="url(#mxs)"/></g></svg><p><b>${g} g</b> creatine mixed in</p>`.s;
  el.addEventListener('animationend', e => { if (e.target === el && e.animationName === 'mixout') el.remove(); }); document.body.append(el);
  addEventListener('pointerdown', () => el.remove(), { once: true, capture: true });
}
export const streakPill = () => { const n = streak(); return n ? html`<span class="streak">${icon('flame', 15)}${days(n)} streak</span>` : ''; };
act({
  creatine: ({ day: k }) => { const d = day(k), on = d.cre > 0; saveDay(k, { ...d, cre: on ? 0 : settings().cre }); navigator.vibrate?.(12); render(); if (!on) { mix(d.cre || settings().cre); const n = creStreak(); toast(n > 1 ? `Creatine taken, ${n} days in a row` : 'Creatine taken'); } },
  'water-to': ({ day: k, n }) => { const d = day(k), s = settings().bottle, v = n * s; saveDay(k, { ...d, water: d.water >= v && d.water < v + s ? v - s : v }); render(); },
});
