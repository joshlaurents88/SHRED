// Meals Claude wrote out in a chat, pasted in with one tap. Nothing leaves the phone and no AI runs here.
// Plain text works too: "steak bowl 900 cal 36p 95c 41f", or a nutrition block copied from a menu (see readLoose).
// One line per food, the date and brand can be left out:
//   MEAL 2026-12-28 Dinner | Caramelized Garlic Steak | Sweetgreen | 450 g | 900 cal 36p 95c 41f
//   LABEL Whey | Brand | 1 scoop | 30 g | 120 cal 24p 3c 1f | 1 fiber 2 sugar 130 sodium
import { html, icon, act, closeAll, ask, toast, $, dkey, dparse, fmt, uid } from './util.js';
import { day } from './store.js';
import { MEALS, nowMeal, addEntries, remember, foodForm, myFoods } from './food.js';
import { asked, answered, isQuestion, askLink, askNow } from './ask.js';
import { state, go } from './main.js';

const realDay = k => dkey(dparse(k)) === k, GRAMS = /^[~]?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:g|grams?|ml)$/i, BLANK = /^(?:blank|none|n\/a|-+)$/i;
/** A nutrition label Claude read out, as the food form wants it. Null when there is none. */
export function readLabel(text) {
  const m = String(text || '').match(/^[\s`>*-]*LABEL\b\s*([^\n]+)$/im); if (!m) return null;
  const parts = m[1].replace(/[\s`|]+$/, '').split('|').map(s => s.trim()), at = parts.findIndex(s => /\d\s*k?cal/i.test(s)); if (at < 1) return null;
  const nums = parts.slice(at).join(' '), n = re => { const x = nums.match(re); return x ? +x[1].replace(/,/g, '') : 0; }, head = parts.slice(0, at), w = head.findIndex(s => GRAMS.test(s)), basis = w > 0 ? +head.splice(w, 1)[0].match(GRAMS)[1].replace(/,/g, '') : 0, [name, brand = '', serving = ''] = head;
  const v = { kcal: n(/([\d,]+(?:\.\d+)?)\s*k?cal/i), protein: n(/([\d.]+)\s*g?\s*p(?:rotein)?\b/i), carbs: n(/([\d.]+)\s*g?\s*c(?:arbs?)?\b/i), fat: n(/([\d.]+)\s*g?\s*f(?:at)?\b/i), fiber: n(/([\d.]+)\s*g?\s*fiber/i), sugar: n(/([\d.]+)\s*g?\s*sugar/i), sodium: n(/([\d,.]+)\s*(?:mg)?\s*sodium/i) };
  if (!name || Object.values(v).some(x => !isFinite(x))) return null;
  return { name: name.slice(0, 80), brand: BLANK.test(brand) ? '' : brand.slice(0, 40), servLabel: BLANK.test(serving) ? '' : serving.slice(0, 30), basis: basis || '', v };
}
/** Text to [{ day, entry }]. Lines that are not whole, sensible meals are left out. */
export function readMeals(text, k0 = dkey()) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = line.match(/^[\s`>*-]*MEAL\b\s*(\d{4}-\d\d-\d\d)?\s*(breakfast|lunch|dinner|snacks?)?\s*\|(.+)$/i); if (!m) continue;
    const parts = m[3].replace(/[\s`|]+$/, '').split('|').map(s => s.trim()), nums = parts.pop(), w = parts.slice(1).findIndex(s => GRAMS.test(s)) + 1, g = w ? +parts.splice(w, 1)[0].match(GRAMS)[1].replace(/,/g, '') : 0, [name, brand = ''] = parts, n = re => { const x = nums.match(re); return x ? +x[1].replace(/,/g, '') : null; };
    const k = n(/([\d,]+(?:\.\d+)?)\s*k?cal/i), p = n(/([\d.]+)\s*p\b/i), c = n(/([\d.]+)\s*c\b/i), f = n(/([\d.]+)\s*f\b/i);
    if (!name || !(k > 0 && k < 10000) || [p, c, f].some(x => x === null || !(x >= 0 && x < 1000)) || m[1] && !realDay(m[1])) continue;
    out.push({ day: m[1] || k0, entry: { meal: MEALS.find(x => m[2] && x[0] === m[2][0].toUpperCase()) || nowMeal(), name: name.slice(0, 80), brand: BLANK.test(brand) ? '' : brand.slice(0, 40), g: g > 0 && g < 10000 ? g : null, k, p, c, f } });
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
export function readLoose(text, k0 = state.day, k1 = dkey()) {
  const t = String(text || '').slice(0, 5000), strict = readMeals(t, k1); if (strict.length || /^[\s`>*-]*MEAL\b.*\|/im.test(t)) return strict;
  const lines = t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), each = lines.map(l => loose(l, k0)), whole = each.filter(Boolean);
  if (whole.length && whole.every(x => x.entry.name !== 'Quick add') && (whole.length > 1 || lines.length === 1)) return whole;
  const one = loose(lines.join('\n'), k0); return one ? [one] : [];
}
/** Saved to your foods, so next time it comes up in Search with no need to ask. */
function keep({ name, brand, g, ...v }) {
  const old = myFoods().find(f => f.src === 'ai' && f.name === name && f.brand === brand);
  return remember({ id: old?.id || 'a' + uid(), name, brand, src: 'ai', per: { ...Object.fromEntries([...'kpcf'].map(n => [n, v[n] * 100 / g])), fi: 0, su: 0, na: 0 }, serv: { g, label: 'whole meal' } }, g).id;
}
async function take(text) {
  const q = asked(), lab = readLabel(text);
  if (lab) { closeAll(); answered(); foodForm({ ...lab, code: q?.kind === 'label' && q.code || undefined, src: 'label' }, { title: 'Check the label', meal: q?.meal, note: lab.basis ? 'Claude read these from your photo. Check them against the label.' : 'The label shows no serving weight in grams. Weigh one serving and enter it.' }); return true; }
  const list = readLoose(text, undefined, q?.kind === 'meal' ? q.day : undefined); if (!list.length) return false;
  const same = list.filter(({ day: k, entry: e }) => day(k).items.some(i => i.name === e.name && i.meal === e.meal && i.k === e.k));
  closeAll(); answered();
  if (same.length && !await ask('Already logged', `${same[0].entry.name} (${fmt(same[0].entry.k)} kcal) is already in that day. Add it again?`, 'Add again')) return true;
  for (const { entry: e } of list) if (e.g) Object.assign(e, { fid: keep(e), est: true });
  const by = {}; for (const x of list) (by[x.day] ||= []).push(x.entry);
  document.activeElement?.blur?.(); for (const k in by) addEntries(k, by[k]);
  state.day = list.at(-1).day; state.food = 'log'; go('food'); return true;
}
/** The box at the top of the Food page. Words go to Claude; words with calories in them go straight in the log. */
export const pasteBar = () => html`<form class="askbar" id="pb"><input id="pb-t" type="text" placeholder="What did you eat?" aria-label="What did you eat" autocomplete="off" enterkeyhint="go"><div><a class="btn" id="pb-ask" href="https://claude.ai/new" target="_blank" rel="noopener">${icon('spark', 20)} <span>Ask Claude</span></a><button type="button" class="btn glass" data-act="paste-meal">${icon('copy', 18)} Paste answer</button></div><p>Got a photo? Tap Ask Claude and add it there.</p></form>`;
const HELP = 'Needs calories, like: steak bowl 900 cal 36p 95c 41f';
const box = () => { const s = $('#pb-s'); if (s) s.hidden = false; return s || $('#pb-t'); };
const typed = async text => { if (!text.trim()) return; if (isQuestion(text)) return toast('That is the question. Copy the answer in Claude first.'); if (!await take(text)) { toast(HELP); const i = box(); if (i) { i.value = text.replace(/\s+/g, ' ').trim().slice(0, 300); i.focus(); } } };
const whole = t => readLabel(t) || readLoose(t).length, mine = e => e.target.id === 'pb-t' || e.target.id === 'pb-s';
const words = () => ({ text: $('#pb-t')?.value.trim(), day: state.day });
document.addEventListener('submit', e => { if (e.target.id !== 'pb') return; e.preventDefault(); const t = $('#pb-t').value; if (!t.trim()) return; whole(t) ? typed(t) : askNow('meal', words()); });
document.addEventListener('input', e => { if (e.target.id === 'pb-t') $('#pb-ask span').textContent = whole(e.target.value) ? 'Log it' : 'Ask Claude'; else if (e.target.id === 'pb-s' && whole(e.target.value)) typed(e.target.value); });
// Runs before the link is followed, on whichever copy of the box is on screen.
document.addEventListener('click', e => { const a = e.target.closest?.('#pb-ask'); if (!a) return; const t = $('#pb-t').value; if (whole(t)) { e.preventDefault(); return void typed(t); } askLink(a, 'meal', words); }, true);
document.addEventListener('paste', e => { if (!mine(e)) return; const t = e.clipboardData?.getData('text') || ''; if (!e.target.value && (whole(t) || isQuestion(t))) { e.preventDefault(); typed(t); } });
act({ 'paste-meal': async () => {
  let text; try { text = await navigator.clipboard.readText(); } catch { box()?.focus(); return toast('Hold the box and tap Paste'); }
  if (text.trim()) await typed(text); else toast('Nothing copied yet');
} });
