// Meals Claude wrote out in a chat, pasted in with one tap. Nothing leaves the phone and no AI runs here.
// One line per food, the date and brand can be left out:
//   MEAL 2026-12-28 Dinner | Caramelized Garlic Steak | Sweetgreen | 900 cal 36p 95c 41f
import { html, act, sheet, closeAll, ask, toast, $, dkey, dparse, fmt } from './util.js';
import { day } from './store.js';
import { MEALS, nowMeal, addEntries } from './food.js';
import { state, go } from './main.js';

const realDay = k => dkey(dparse(k)) === k;
/** Text to [{ day, entry }]. Lines that are not whole, sensible meals are left out. */
export function readMeals(text) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = line.match(/^[\s`>*-]*MEAL\b\s*(\d{4}-\d\d-\d\d)?\s*(breakfast|lunch|dinner|snacks?)?\s*\|(.+)$/i); if (!m) continue;
    const parts = m[3].split('|').map(s => s.trim()), nums = parts.pop(), [name, brand = ''] = parts, n = re => { const x = nums.match(re); return x ? +x[1].replace(/,/g, '') : null; };
    const k = n(/([\d,]+(?:\.\d+)?)\s*k?cal/i), p = n(/([\d.]+)\s*p\b/i), c = n(/([\d.]+)\s*c\b/i), f = n(/([\d.]+)\s*f\b/i);
    if (!name || !(k > 0 && k < 10000) || [p, c, f].some(x => x === null || !(x >= 0 && x < 1000)) || m[1] && !realDay(m[1])) continue;
    out.push({ day: m[1] || dkey(), entry: { meal: MEALS.find(x => m[2] && x[0] === m[2][0].toUpperCase()) || nowMeal(), name: name.slice(0, 80), brand: brand.slice(0, 40), g: null, k, p, c, f } });
  }
  return out;
}
async function take(text) {
  const list = readMeals(text); if (!list.length) return false;
  const same = list.filter(({ day: k, entry: e }) => day(k).items.some(i => i.name === e.name && i.meal === e.meal && i.k === e.k));
  closeAll();
  if (same.length && !await ask('Already logged', `${same[0].entry.name} (${fmt(same[0].entry.k)} kcal) is already in that day. Add it again?`, 'Add again')) return true;
  const by = {}; for (const x of list) (by[x.day] ||= []).push(x.entry);
  for (const k in by) addEntries(k, by[k]);
  state.day = list.at(-1).day; state.food = 'log'; go('food'); return true;
}
function box(note) {
  const d = sheet('Paste from Claude', html`<p class="soft">${note}</p><textarea id="pm-t" rows="4" aria-label="Meal line from Claude" placeholder="MEAL Dinner | Steak bowl | 900 cal 36p 95c 41f"></textarea><button class="btn" id="pm-go">Add meal</button>`, { cls: 'small' });
  $('#pm-go', d).onclick = async () => { if (!await take($('#pm-t', d).value)) toast('No meal line found in that text'); };
}
act({ 'paste-meal': async () => {
  let text; try { text = await navigator.clipboard.readText(); } catch { return box('Paste the line here.'); }
  if (!await take(text)) box('What you copied is not a meal line. Copy it from Claude, then paste it here.');
} });
