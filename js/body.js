import { html, icon, act, sheet, setBody, closeAll, toast, $, num, r0, r1, fmt, dkey, addDays, relDay, dfmt } from './util.js';
import { get, set, health, saveHealth, saveHealthBulk, settings } from './store.js';
import { line, dial } from './charts.js';
import { weekLoad } from './lift.js';
import { mount } from './figure.js';
import { runAI, aiState } from './ai.js';
import { syncNote } from './sync.js';
import { render } from './main.js';

export const FIELDS = [['ready', 'Readiness', '/100'], ['sleepScore', 'Sleep score', '/100'], ['sleepH', 'Sleep', ' h'], ['hrv', 'HRV', ' ms'], ['rhr', 'Resting heart rate', ' bpm'], ['steps', 'Steps', ''], ['active', 'Active calories', ' kcal'], ['weight', 'Weight', '']];
export const series = (f, n = 60) => { const out = [], t = dkey(); for (let i = n - 1; i >= 0; i--) { const k = addDays(t, -i), v = health(k)[f]; if (v != null) out.push({ k, v }); } return out; };
export const latest = (f, n = 14) => series(f, n).at(-1);
export const readyWord = v => v >= 85 ? 'Ready for a hard day' : v >= 70 ? 'Good to train' : v >= 60 ? 'Take it steady' : 'Keep today light';
/** Last night, the week, and what to do about it. Plain rules, no AI. */
export function recovery() {
  const goal = settings().sleep, t = dkey(), wk = [...Array(7)].map((_, i) => { const k = addDays(t, i - 6); return { k, v: health(k).sleepH }; }), last = wk.at(-1).v ?? wk.at(-2).v, logged = wk.filter(x => x.v), debt = logged.reduce((a, x) => a + Math.max(0, goal - x.v), 0), avg = logged.length ? logged.reduce((a, x) => a + x.v, 0) / logged.length : 0, ready = latest('ready', 2)?.v, early = Math.min(60, Math.max(15, Math.round(debt / 7 * 4) * 15));
  const today = !last && !ready ? 'Log last night and this tells you how hard to go today.' : ready < 60 || last < 5.5 ? 'Keep it light: half the sets, or a walk and mobility.' : ready < 70 || last < goal - 1.5 ? 'Train, but stop two reps short and drop the last set of each lift.' : ready >= 85 && last >= goal - .5 ? 'Green light. Go for the extra rep or the heavier plate.' : 'Good to train as planned.';
  const tonight = !logged.length ? `Aim for ${r1(goal)} hours tonight.` : debt >= 2 ? `You are ${r1(debt)} h short over ${logged.length} ${logged.length > 1 ? 'nights' : 'night'}. Lights out ${early} minutes earlier tonight.` : `On track for the week. Keep the same bedtime.`;
  return { goal, wk, last, debt, avg, ready, n: logged.length, today, tonight };
}
export function sleepCard() {
  const r = recovery(), top = Math.max(r.goal + 1, ...r.wk.map(x => x.v || 0));
  return html`<section class="card sleep"><header><h2 class="h">${icon('moon', 18)}Sleep and recovery</h2><button class="link" data-act="checkin">Log</button></header>
    <div class="nights" style="--gn:${(r.goal / top).toFixed(3)}"><em>${r1(r.goal)} h goal</em>${r.wk.map(x => html`<button data-act="metric" data-f="sleepH" aria-label="${dfmt(x.k)}: ${x.v ? r1(x.v) + ' hours' : 'not logged'}"><span>${x.v ? r1(x.v) : ''}</span><i class="${x.v >= r.goal ? 'hit' : ''}" style="height:${x.v ? (x.v / top * 100).toFixed(1) : 2}%"></i><small>${dfmt(x.k, { weekday: 'narrow' })}</small></button>`)}</div>
    <div class="nut3"><div><b>${r.n ? r1(r.avg) : '-'}</b><span>h average</span></div><div><b>${r.n ? r1(r.debt) : '-'}</b><span>h short this week</span></div><div><b>${r.ready ?? '-'}</b><span>readiness</span></div></div>
    <p><b>Today</b> ${r.today}</p><p><b>Tonight</b> ${r.tonight}</p></section>`;
}
/** Trailing 7 day average, so one salty dinner does not look like fat gain. */
export const weightTrend = () => { const s = series('weight', 120); return s.map((p, i) => { const w = s.slice(Math.max(0, i - 6), i + 1); return { k: p.k, v: w.reduce((a, b) => a + b.v, 0) / w.length }; }); };

const ICON = { ready: 'body', sleepScore: 'star', sleepH: 'moon', hrv: 'heart', rhr: 'chart', steps: 'steps', active: 'flame', weight: 'scale' };
/** Rows of number, usual value and change. Up is good for all but resting heart rate; weight is neutral. */
export function bodyRows(fields) {
  return html`<div class="vitals">${fields.map(f => { const [, n, u] = FIELDS.find(x => x[0] === f), p = latest(f, f === 'weight' ? 120 : 14), s = series(f, 15).filter(x => x.k !== p?.k), avg = s.length > 2 ? s.reduce((a, b) => a + b.v, 0) / s.length : null, d = avg && p ? p.v - avg : 0, big = f === 'steps' || f === 'active', sh = v => big ? fmt(v) : r1(v), unit = f === 'weight' ? settings().unit : u.replace('/100', '').trim();
    return html`<button data-act="${p ? 'metric' : 'metric-log'}" data-f="${f}">${icon(ICON[f], 20)}<span><b>${n}</b><small>${!p ? 'No entry yet' : avg ? `Usually ${sh(avg)}` : relDay(p.k)}</small></span>${p ? html`<span class="val"><b>${sh(p.v)}</b><small>${unit}</small>${sh(Math.abs(d)) && sh(Math.abs(d)) !== '0' ? html`<em class="${f !== 'weight' && (d > 0) === (f !== 'rhr') ? 'good' : ''}">${d > 0 ? '+' : '-'}${sh(Math.abs(d))}</em>` : ''}</span>` : html`<span class="val soft">Log</span>`}</button>`; })}</div>`;
}
export function bodyPage() {
  const u = settings().unit, rd = latest('ready', 3), any = FIELDS.some(([f]) => latest(f, 60)), w = weightTrend();
  const connect = html`<section class="card"><header><h2 class="h">${any ? 'Update your numbers' : 'Connect your data'}</h2></header><div class="menu">
    <button data-act="sync">${icon('swap')}<span><b>Automatic sync</b><small>${syncNote()}</small></span></button>
    <button data-act="oura">${icon('ring')}<span><b>Oura screenshot</b><small>Reads readiness, sleep and HRV with one AI call</small></span></button>
    <button data-act="shortcut">${icon('heart')}<span><b>Apple Health by hand</b><small>Run a Shortcut, then paste</small></span></button>
    <button data-act="hk-file">${icon('copy')}<span><b>Apple Health, full history</b><small>Import the export file once</small></span></button>
    <button data-act="checkin">${icon('edit')}<span><b>Type them in</b><small>Any day, any number</small></span></button></div></section>`;
  return html`<header class="top"><div><h1>Body</h1><p class="sub">${rd ? readyWord(rd.v) : 'Oura and Apple Health'}</p></div><button class="round" data-act="checkin" aria-label="Log numbers">${icon('plus')}</button></header>
  <section class="orbit">${dial('ready', rd ? rd.v / 100 : 0, [['p', 1]], { n: 96, r: 89, len: 7, sweep: 292, label: rd ? `Readiness ${rd.v} of 100` : 'No readiness yet' })}<div class="fig" id="body-fig" data-foot=".42"></div><p>${rd ? html`<b data-n="ready">${rd.v}</b><span>Readiness</span>` : html`<span>No readiness yet</span>`}</p></section>
  ${any ? '' : connect}
  ${sleepCard()}
  <section class="card">${bodyRows(['sleepH', 'sleepScore', 'hrv', 'rhr', 'steps', 'active'])}</section>
  <section class="card"><header><h2 class="h">Weight</h2><button class="chip" data-act="metric-log" data-f="weight">Log</button></header>${w.length ? html`<p class="mega sm"><b>${r1(w.at(-1).v)}</b><small>${u}, 7 day average</small></p>` : ''}${line('wt', w, { unit: ' ' + u })}</section>
  ${any ? connect : ''}`;
}
export const bodyFigure = fresh => mount($('#body-fig'), weekLoad(), [.36, .72], fresh);

function form(title, vals, note) {
  const d = sheet(title, html`${note ? html`<p class="note">${note}</p>` : ''}<form id="hf" class="form"><label class="wide">Day<input type="date" id="hf-day" value="${dkey()}" max="${dkey()}"></label>${FIELDS.map(([f, n, u]) => html`<label>${n}${u.trim() && u !== '/100' ? ` (${u.trim()})` : f === 'weight' ? ` (${settings().unit})` : ''}<input id="hf-${f}" inputmode="decimal" value="${vals[f] ?? ''}"></label>`)}<button class="btn wide">Save</button></form>`);
  $('#hf-day', d).onchange = e => { if (!note) FIELDS.forEach(([f]) => { $('#hf-' + f, d).value = health(e.target.value)[f] ?? ''; }); };
  $('#hf', d).onsubmit = e => { e.preventDefault(); const o = {}; FIELDS.forEach(([f]) => { const v = $('#hf-' + f, d).value.trim(); if (v) o[f] = num(v); }); if (!Object.keys(o).length) return toast('Enter at least one number'); saveHealth($('#hf-day', d).value || dkey(), o); closeAll(); render(); toast('Saved'); };
}

// ---- Shortcut paste. Lines like "steps: 8123". Forgiving about names, commas and units. ----
const KEYS = [[/readiness/i, 'ready'], [/sleep\s*score/i, 'sleepScore'], [/sleep/i, 'sleepH'], [/hrv|variab/i, 'hrv'], [/rest|rhr/i, 'rhr'], [/step/i, 'steps'], [/active|energy/i, 'active'], [/weight|mass/i, 'weight']];
export function parsePaste(t) {
  const o = {};
  for (const l of t.split(/\n|;/)) { const m = /^\s*([^:=\d]+)[:=]\s*(-?[\d.,]+)/.exec(l); if (!m) continue; const k = KEYS.find(([r]) => r.test(m[1]))?.[1], v = parseFloat(m[2].replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')); if (k && v > 0) o[k] = k === 'sleepH' && v > 24 ? r1(v / 60) : k === 'steps' || k === 'active' ? r0(v) : r1(v); }
  return o;
}

// ---- Apple Health export.zip or export.xml, streamed so a huge file never sits in memory ----
export async function xmlStream(file) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (head[0] !== 0x50 || head[1] !== 0x4b) return file.stream();
  const tail = new DataView(await file.slice(Math.max(0, file.size - 66000)).arrayBuffer()); let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('That zip could not be read.');
  const size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true), cd = new DataView(await file.slice(off, off + size).arrayBuffer()), td = new TextDecoder();
  for (let p = 0; p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50;) {
    const method = cd.getUint16(p + 10, true), cs = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lo = cd.getUint32(p + 42, true), name = td.decode(new Uint8Array(cd.buffer, p + 46, nl));
    if (/(^|\/)export\.xml$/i.test(name)) { const lh = new DataView(await file.slice(lo, lo + 30).arrayBuffer()), at = lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true), s = file.slice(at, at + cs).stream(); return method ? s.pipeThrough(new DecompressionStream('deflate-raw')) : s; }
    p += 46 + nl + xl + cl;
  }
  throw new Error('No export.xml inside that zip.');
}
const HK = { StepCount: 'steps', ActiveEnergyBurned: 'active', RestingHeartRate: 'rhr', HeartRateVariabilitySDNN: 'hrv', BodyMass: 'weight', SleepAnalysis: 'sleepH' };
export async function parseHealth(file, unit, progress = () => {}) {
  const rd = (await xmlStream(file)).pipeThrough(new TextDecoderStream()).getReader(), acc = {}; let buf = '', seen = 0, n = 0;
  const at = (l, a) => { const i = l.indexOf(` ${a}="`); if (i < 0) return ''; const s = i + a.length + 3; return l.slice(s, l.indexOf('"', s)); };
  const eat = l => {
    if (!l.startsWith('Record ')) return; const type = at(l, 'type').replace(/^HK(Quantity|Category)TypeIdentifier/, ''), f = HK[type]; if (!f) return;
    const st = at(l, 'startDate'), en = at(l, 'endDate'), raw = at(l, 'value'), src = at(l, 'sourceName'); let v = +raw, k = st.slice(0, 10);
    if (f === 'sleepH') { if (!/Asleep/.test(raw)) return; const p = s => Date.parse(s.replace(' ', 'T').replace(' ', '').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); v = (p(en) - p(st)) / 36e5; k = en.slice(0, 10); }
    if (!(v > 0) || k.length < 10) return;
    if (f === 'weight') { const kg = /kg/i.test(at(l, 'unit')); if (kg !== (unit === 'kg')) v = kg ? v * 2.20462 : v / 2.20462; }
    const d = (acc[k] ||= {}), s = (d[f] ||= {}), c = (s[src] ||= { sum: 0, n: 0, last: 0 }); c.sum += v; c.n++; c.last = v; n++;
  };
  for (;;) { const { value, done } = await rd.read(); if (done) break; seen += value.length; const parts = (buf + value).split('<'); buf = parts.pop(); parts.forEach(eat); progress(seen, n); }
  eat(buf);
  // Watch, phone and ring all count steps. Take the best single source for a day rather than adding them up.
  const out = {};
  for (const k in acc) { const o = out[k] = {}; for (const f in acc[k]) { const src = Object.values(acc[k][f]); o[f] = f === 'steps' || f === 'active' ? r0(Math.max(...src.map(s => s.sum))) : f === 'sleepH' ? r1(Math.max(...src.map(s => s.sum))) : f === 'hrv' ? r0(src.reduce((a, s) => a + s.sum, 0) / src.reduce((a, s) => a + s.n, 0)) : r1(src.at(-1).last); } }
  return out;
}

const TEMPLATE = 'steps: \nactive: \nrhr: \nweight: ';
act({
  checkin: () => form('Log your numbers', health(dkey())),
  metric: ({ f }) => { const [, n, u] = FIELDS.find(x => x[0] === f); sheet(n, html`${line('mt', series(f, 90), { unit: u })}<button class="btn glass" data-act="metric-log" data-f="${f}">Log ${n.toLowerCase()}</button>`); },
  'metric-log': ({ f }) => { closeAll(); const [, n] = FIELDS.find(x => x[0] === f), d = sheet('Log ' + n.toLowerCase(), html`<form id="ml"><div class="big"><input id="mlv" inputmode="decimal" value="${latest(f, 120)?.v ?? ''}" aria-label="${n}"></div><button class="btn">Save for today</button></form>`, { cls: 'small' }); setTimeout(() => $('#mlv', d).select(), 60); $('#ml', d).onsubmit = e => { e.preventDefault(); const v = num($('#mlv', d).value); if (!v) return toast('Enter a number'); saveHealth(dkey(), { [f]: v }); d.close(); render(); }; },
  oura: async () => {
    const no = await aiState() === 'nokey';
    const d = sheet('Oura screenshot', html`<ol class="steps"><li>Open Oura and screenshot the Today or Readiness screen.</li><li>Choose it here and check the numbers.</li></ol>${no ? html`<p class="note">AI needs a Claude API key. <button class="link" data-act="open-ai">Add it in Settings</button></p>` : ''}<label class="btn">Choose screenshot<input type="file" id="oura-file" accept="image/*" hidden></label><p class="soft tiny">Oura does not share its readiness score with Apple Health, so this is the shortest route.</p>`);
    $('#oura-file', d).onchange = async e => { const photo = e.target.files[0]; if (!photo) return; setBody(d, html`<div class="busy"><i></i><p>Reading the screenshot...</p></div>`); try { const r = await runAI('oura', { photo }); if (!d.open) return; d.close(); const o = { ready: r.readiness, sleepScore: r.sleep_score, sleepH: r.sleep_hours && r1(r.sleep_hours), hrv: r.hrv_ms, rhr: r.resting_hr, steps: r.steps }; if (!Object.values(o).some(Boolean)) throw new Error('No health numbers found in that screenshot.'); form('Check the numbers', o, 'Read from your screenshot. Fix anything that looks off.'); } catch (x) { if (d.open) d.close(); toast(x.message); } };
  },
  shortcut: () => {
    const d = sheet('Apple Health, daily', html`<p>Safari apps cannot read Apple Health directly, so a Shortcut hands the numbers over. Set it up once:</p><ol class="steps"><li>In Shortcuts, tap + to make a new one named Health Dept.</li><li>Add <b>Find Health Samples</b>: type Steps, start date is today. Then <b>Calculate Statistics</b>: Sum.</li><li>Repeat for Active Energy (Sum), Resting Heart Rate (Average) and Weight (latest first, limit 1).</li><li>Add <b>Text</b> with the lines below and drop each result after its name.</li><li>Add <b>Copy to Clipboard</b>. Put the shortcut on your Home Screen.</li></ol><pre id="tpl">${TEMPLATE}</pre><button class="btn glass" id="cp">Copy the lines</button><h3>Every day</h3><p class="soft">Run the shortcut, come back, tap paste.</p><button class="btn" id="ps">${icon('copy')} Paste from Shortcut</button><textarea id="ps-t" rows="3" placeholder="Or paste here"></textarea>`);
    $('#cp', d).onclick = async () => { try { await navigator.clipboard.writeText(TEMPLATE); toast('Copied'); } catch { toast('Press and hold the lines to copy them'); } };
    const take = t => { const o = parsePaste(t); if (!Object.keys(o).length) return toast('No numbers found in that text'); saveHealth(dkey(), o); closeAll(); render(); toast(`Saved ${Object.keys(o).length} numbers for today`); };
    $('#ps', d).onclick = async () => { try { take(await navigator.clipboard.readText()); } catch { $('#ps-t', d).focus(); toast('Paste into the box instead'); } };
    $('#ps-t', d).oninput = e => { if (Object.keys(parsePaste(e.target.value)).length) take(e.target.value); };
  },
  'hk-file': () => {
    const d = sheet('Apple Health, full history', html`<ol class="steps"><li>In the Health app, tap your picture, then Export All Health Data.</li><li>Save export.zip to Files.</li><li>Choose it here. Large exports can take a few minutes.</li></ol><label class="btn">Choose export.zip<input type="file" id="hk" accept=".zip,.xml,application/zip,text/xml" hidden></label><p class="soft tiny">The file is read on this device and never uploaded. Oura writes sleep and heart rate into Apple Health if you allow it in the Oura app.</p>`);
    $('#hk', d).onchange = async e => {
      const f = e.target.files[0]; if (!f) return; setBody(d, html`<div class="busy"><i></i><p id="hkp">Opening...</p></div>`); let last = 0;
      try { const m = await parseHealth(f, settings().unit, (b, n) => { const t = Date.now(); if (t - last > 200) { last = t; const p = $('#hkp', d); if (p) p.textContent = `${fmt(b / 1e6)} MB read, ${fmt(n)} samples kept`; } }); const days = Object.keys(m).length; if (!days) throw new Error('No health records found in that file.'); saveHealthBulk(m); closeAll(); render(); toast(`Imported ${fmt(days)} days`); } catch (x) { if (d.open) d.close(); toast(x.message || 'That file could not be read'); }
    };
  },
});
