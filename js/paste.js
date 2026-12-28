// Meals Claude wrote out in a chat, pasted in with one tap. Nothing leaves the phone and no AI runs here.
// Plain text works too: "steak bowl 900 cal 36p 95c 41f", or a nutrition block copied from a menu (see readLoose).
// One line per food, the date and brand can be left out:
//   MEAL 2026-12-28 Dinner | Caramelized Garlic Steak | Sweetgreen | 900 cal 36p 95c 41f
import { html, icon, act, closeAll, ask, toast, $, dkey, dparse, fmt } from './util.js';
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
const LAB = { k: 'kcals?|calories|calorie|cals?', p: 'protein|prot|p', c: 'total carbohydrates?|carbohydrates?|total carbs|net carbs|carbs?|c', f: 'total fat|fats?|f' }, N = '(\\d[\\d,]*(?:\\.\\d+)?)', NOT = '(?<!saturated |trans |sat )';
const ANY = `(?:${Object.values(LAB).join('|')})`, numFirst = l => new RegExp(`${N}\\s*(?:g|grams?)?\\s*(?:of\\s+)?${NOT}(?:${l})\\b`, 'i'), labFirst = l => new RegExp(`${NOT}\\b(?:${l})\\b\\s*[:=-]?\\s*${N}`, 'i');
/** One food out of ordinary words, or null when it holds no calories and no full set of macros. */
function loose(text, k0) {
  const t = text.replace(/\*\*|[`_|]/g, ' ').replace(/[ \t]+/g, ' '), a = t.search(numFirst(ANY.slice(3, -1))), b = t.search(labFirst(ANY.slice(3, -1)));
  if (a < 0 && b < 0) return null; const form = a >= 0 && (b < 0 || a <= b) ? numFirst : labFirst, v = {}; let at = t.length;
  for (const q in LAB) { const m = t.match(form(LAB[q])); if (m) { v[q] = +m[1].replace(/,/g, ''); at = Math.min(at, m.index); } }
  if (v.k == null && ['p', 'c', 'f'].every(q => v[q] != null)) v.k = v.p * 4 + v.c * 4 + v.f * 9;
  if (!(v.k > 0 && v.k < 10000) || ['p', 'c', 'f'].some(q => v[q] >= 1000)) return null;
  let name = t.slice(0, at).replace(/\s+/g, ' ').trim(), slot = name.match(/^(?:(?:log|add|for|had|ate|i)\s+)*(breakfast|lunch|dinner|snacks?)\b\s*[:,-]?\s*/i);
  if (slot) name = name.slice(slot[0].length); name = name.replace(/^(?:(?:i|log|add|had|ate)\s+)+/i, '').replace(/^[\s\-:,.(~]+|[\s\-:,.(~]+$/g, '');
  return { day: k0, entry: { meal: slot ? MEALS.find(x => x[0] === slot[1][0].toUpperCase()) : nowMeal(), name: (name || 'Quick add').slice(0, 80), brand: '', g: null, k: v.k, p: v.p || 0, c: v.c || 0, f: v.f || 0 } };
}
/** Anything pasted: lines in Claude's format, else one food per line, else the whole text as one food. */
export function readLoose(text, k0 = state.day) {
  const t = String(text || '').slice(0, 5000), strict = readMeals(t); if (strict.length || /^[\s`>*-]*MEAL\b.*\|/im.test(t)) return strict;
  const lines = t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), each = lines.map(l => loose(l, k0)), whole = each.filter(Boolean);
  if (whole.length && whole.every(x => x.entry.name !== 'Quick add') && (whole.length > 1 || lines.length === 1)) return whole;
  const one = loose(lines.join('\n'), k0); return one ? [one] : [];
}
async function take(text) {
  const list = readLoose(text); if (!list.length) return false;
  const same = list.filter(({ day: k, entry: e }) => day(k).items.some(i => i.name === e.name && i.meal === e.meal && i.k === e.k));
  closeAll();
  if (same.length && !await ask('Already logged', `${same[0].entry.name} (${fmt(same[0].entry.k)} kcal) is already in that day. Add it again?`, 'Add again')) return true;
  const by = {}; for (const x of list) (by[x.day] ||= []).push(x.entry);
  document.activeElement?.blur?.(); for (const k in by) addEntries(k, by[k]);
  state.day = list.at(-1).day; state.food = 'log'; go('food'); return true;
}
/** The box at the top of the Food page. */
export const pasteBar = () => html`<form class="pastebar" id="pb"><input id="pb-t" type="text" placeholder="Paste or type a meal" aria-label="Paste or type a meal with its calories" autocomplete="off" enterkeyhint="done"><button type="button" data-act="paste-meal">${icon('copy', 18)} Paste</button></form>`;
const HELP = 'Needs calories, like: steak bowl 900 cal 36p 95c 41f';
const typed = async text => { if (!text.trim()) return; if (!await take(text)) { toast(HELP); const i = $('#pb-t'); if (i) { i.value = text.replace(/\s+/g, ' ').trim().slice(0, 300); i.focus(); } } };
document.addEventListener('submit', e => { if (e.target.id === 'pb') { e.preventDefault(); typed($('#pb-t').value); } });
document.addEventListener('paste', e => { if (e.target.id !== 'pb-t') return; const t = e.clipboardData?.getData('text') || ''; if (!e.target.value && readLoose(t).length) { e.preventDefault(); typed(t); } });
act({ 'paste-meal': async () => {
  let text; try { text = await navigator.clipboard.readText(); } catch { $('#pb-t')?.focus(); return toast('Hold the box and tap Paste'); }
  if (text.trim()) await typed(text); else toast('Nothing copied yet');
} });
