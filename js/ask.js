// Hands a question to the Claude app and takes the answer back by copy and paste. This app never calls an AI itself.
//   1. A link opens Claude with the question already typed. The same text is copied, in case the box arrives empty.
//   2. The photo and any extra words are added there. Claude answers with one line to copy.
//   3. The paste sheet is already open here. js/paste.js reads the line.
import { html, icon, act, sheet, closeAll, toast, $, $$, dkey } from './util.js';
import { get, set, del } from './store.js';
import { nowMeal, foodForm } from './food.js';
import { brandOf, logo } from './meals.js';
import { BRANDS } from './kitchen.js';

const MARK = 'Reply with only a code block', HOURS = 3, HOME = 'https://claude.ai/new';
const QUESTION = {
  meal: ({ meal, brand, text }) => `Estimate the calories and macros of what I ate, as eaten. Count cooking oil, sauces and dressings, and use the restaurant's published numbers if there are any. ${MARK}, one line per dish or drink, in this format:
MEAL ${meal} | Food name | Restaurant or blank | 450 g | 900 cal 36p 95c 41f

What I ate${brand ? ` (${brand.name})` : ''}: ${text || ''}`,
  label: () => `Read the nutrition label in my photo. Use the numbers for one serving, as packaged, and its weight in grams. ${MARK}, one line, in this format:
LABEL Product name | Brand or blank | 1 scoop | 30 g | 120 cal 24p 3c 1f | 1 fiber 2 sugar 130 sodium`,
};
export const isQuestion = t => String(t).includes(MARK);
export const askUrl = q => `${HOME}?q=${encodeURIComponent(q)}`;
/** What was last asked, so the answer lands on the right day, meal and barcode. Forgotten after a few hours. */
export const asked = () => { const a = get('ask'); return a && Date.now() - a.at < HOURS * 36e5 ? a : null; };
export const answered = () => del('ask');

/** Call inside a tap. Returns the address to open, or null with no signal. */
function start(kind, o = {}) {
  if (!navigator.onLine) { toast('No signal. Claude needs a connection.'); return null; }
  const meal = o.meal || nowMeal(), q = QUESTION[kind]({ ...o, meal });
  navigator.clipboard?.writeText?.(q).catch(() => {});
  set('ask', { at: Date.now(), kind, meal, day: o.day || dkey(), code: o.code || null, q });
  setTimeout(() => { closeAll(); waiting(); }, 0);   // after the link has been followed
  return askUrl(q);
}
/** A real link, because that is what lets the phone open the Claude app instead of a web page. */
export const askLink = (a, kind, opts) => { a.onclick = e => { const u = start(kind, opts()); if (u) a.href = u; else e.preventDefault(); }; };
/** Same thing from the keyboard's Done key. */
export function askNow(kind, o) { const u = start(kind, o); if (!u) return; const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
export const askButton = (id, text, cls = '') => html`<a class="btn ${cls}" id="${id}" href="${HOME}" target="_blank" rel="noopener">${icon('spark', 20)} ${text}</a>`;

/** What you come back to. */
export function waiting() {
  const a = asked(); if (!a) return; const label = a.kind === 'label';
  const d = sheet('Paste the answer', html`<ol class="steps"><li>In Claude, ${label ? 'add a photo of the label' : 'add a photo or more detail'}, then send.</li><li>Tap the copy button on the answer.</li><li>Come back and paste it here.</li></ol>
    <button class="btn" data-act="paste-meal">${icon('copy', 20)} Paste answer</button><input id="pb-s" type="text" placeholder="Hold here and tap Paste" aria-label="Claude's answer" autocomplete="off" hidden>
    <a class="btn glass" href="${askUrl(a.q)}" target="_blank" rel="noopener">Ask again</a>${label ? html`<button class="btn glass" id="label-type">Type it in instead</button>` : ''}
    <p class="soft tiny">If Claude opens with an empty box, hold the box and tap Paste. Your question is already copied.</p>`);
  if (label) $('#label-type', d).onclick = () => typeLabel(a);
}
const typeLabel = ({ code, meal }) => { closeAll(); answered(); foodForm({ code }, { meal }); };

export function askLabel({ code, meal, day } = {}) {
  const d = sheet('Nutrition label', html`<p class="soft">${code ? 'That barcode is not in the food database. Claude can read the label from a photo, and it is saved to this barcode for next time.' : 'Claude reads the label from a photo. You check the numbers, then enter your grams.'}</p>${askButton('ask-label', 'Read it with Claude')}<button class="btn glass" id="label-type">Type it in instead</button>`);
  askLink($('#ask-label', d), 'label', () => ({ code, meal, day })); $('#label-type', d).onclick = () => typeLabel({ code, meal });
}
/** The longer form: pick the restaurant, describe the meal. */
export function askMeal({ meal, brand, day } = {}) {
  const d = sheet('Ask Claude', html`<div class="brands row" id="ask-brands">${BRANDS.filter(b => b.kind === 'eat').map(b => html`<button data-b="${b.id}" aria-pressed="false">${logo(b)}<small>${b.name}</small></button>`)}</div>
    <textarea id="ask-text" rows="3" placeholder="Bowl, double chicken, white rice, black beans, corn salsa, guac" aria-label="What you ate"></textarea>${askButton('ask-go', 'Ask Claude')}<p class="soft tiny">Have a photo? Leave this empty and add it in Claude.</p>`);
  const mark = b => { brand = b; $$('[data-b]', d).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.b === b?.id))); };
  if (brand) { mark(brand); $(`[data-b="${CSS.escape(brand.id)}"]`, d)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  $('#ask-brands', d).onclick = e => { const b = e.target.closest('[data-b]'); if (b) mark(brand?.id === b.dataset.b ? null : brandOf(b.dataset.b)); };
  askLink($('#ask-go', d), 'meal', () => ({ meal, brand, day, text: $('#ask-text', d).value.trim() }));
}
act({ label: ({ meal }) => { closeAll(); askLabel({ meal }); }, ask: ({ meal }) => { closeAll(); askMeal({ meal }); } });
