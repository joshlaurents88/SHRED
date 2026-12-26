import { html, raw, dfmt, dkey, dparse, addDays, r1, fmt, clamp, $ } from './util.js';

/** Tick dial. parts: [[class, share of the lit arc]]. main.js sweeps it from its last value. */
export function dial(id, p, parts = [['p', 1]], { n = 84, r = 82, len = 13, sweep = 360, label = '' } = {}) {
  const R = 90, a0 = sweep === 360 ? -90 : 90 + (360 - sweep) / 2, tot = parts.reduce((a, x) => a + x[1], 0) || 1, on = Math.round(clamp(p, 0, 1) * n); let ticks = '';
  for (let i = 0; i < n; i++) {
    const a = (a0 + i * sweep / (sweep === 360 ? n : n - 1)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); let q = (i + .5) / (on || 1) * tot, k = parts.at(-1)[0]; for (const [name, v] of parts) { if (q <= v) { k = name; break; } q -= v; }
    ticks += `<path class="k ${k}${i < on ? ' on' : ''}" d="M${(R + c * (r - len)).toFixed(2)} ${(R + s * (r - len)).toFixed(2)}L${(R + c * r).toFixed(2)} ${(R + s * r).toFixed(2)}"/>`;
  }
  return html`<svg class="dial" data-dial="${id}" data-on="${on}" viewBox="0 0 180 180" role="img" aria-label="${label}">${raw(ticks)}</svg>`;
}
export const fuelDial = (s, t, id = 'fuel') => html`<div class="ring">${dial(id, s.k / (t.kcal || 1), [['p', s.p * 4], ['c', s.c * 4], ['f', s.f * 9]].filter(x => x[1] > 0).concat(s.p + s.c + s.f ? [] : [['p', 1]]), { label: `${fmt(s.k)} of ${fmt(t.kcal)} calories` })}<div><b data-n="left">${fmt(Math.abs(t.kcal - s.k))}</b><span>${s.k > t.kcal ? 'kcal over' : 'kcal left'}</span></div></div>`;

/** Line chart with a scrub tooltip. pts: [{k: day, v: number}] oldest first. */
export function line(id, pts, { unit = '', h = 130 } = {}) {
  if (pts.length < 2) return html`<p class="soft pad">${pts.length ? `One entry so far: ${r1(pts[0].v)}${unit}. The trend starts with the second.` : 'Nothing logged yet.'}</p>`;
  const W = 340, L = 6, Rr = 40, T = 12, B = 20, vs = pts.map(p => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs); const pad = (hi - lo || Math.max(1, hi * .05)) * .15; lo -= pad; hi += pad;
  const t0 = +dparse(pts[0].k), t1 = +dparse(pts.at(-1).k) || t0 + 1;
  const X = p => L + (t1 === t0 ? .5 : (dparse(p.k) - t0) / (t1 - t0)) * (W - L - Rr), Y = v => T + (hi - v) / (hi - lo) * (h - T - B);
  const xy = pts.map(p => [r1(X(p)), r1(Y(p.v))]), short = { month: 'short', day: 'numeric' }, e = xy.at(-1);
  const data = pts.map((p, i) => [...xy[i], `${dfmt(p.k, short)}: ${r1(p.v)}${unit}`]);
  return html`<div class="line" id="${id}" data-pts="${JSON.stringify(data)}"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Trend from ${r1(vs[0])} to ${r1(vs.at(-1))}${unit}">
    <path class="grid" d="M${L} ${h - B}H${W - Rr}"/><path class="area" d="M${xy.map(p => p.join(' ')).join('L')}L${e[0]} ${h - B}L${L} ${h - B}Z"/><path class="ln" pathLength="1" d="M${xy.map(p => p.join(' ')).join('L')}"/><circle class="dot" cx="${e[0]}" cy="${e[1]}" r="4.500"/>
    <text x="${e[0] + 8}" y="${e[1] + 4}" class="end">${r1(vs.at(-1))}</text><text x="${L}" y="${h - 4}">${dfmt(pts[0].k, short)}</text><text x="${W - Rr}" y="${h - 4}" text-anchor="end">${dfmt(pts.at(-1).k, short)}</text>
    <g class="scrub" visibility="hidden"><path d="M0 ${T}V${h - B}"/><circle r="4.500"/></g></svg><output></output></div>`;
}
const scrub = ev => {
  const box = ev.target.closest?.('.line'); if (!box) return;
  const pts = box._p ||= JSON.parse(box.dataset.pts), svg = $('svg', box), b = svg.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 340;
  const p = pts.reduce((a, c) => Math.abs(c[0] - x) < Math.abs(a[0] - x) ? c : a), g = $('.scrub', box);
  g.setAttribute('visibility', 'visible'); g.firstElementChild.setAttribute('transform', `translate(${p[0]} 0)`); g.lastElementChild.setAttribute('cx', p[0]); g.lastElementChild.setAttribute('cy', p[1]);
  $('output', box).textContent = p[2];
};
addEventListener('pointermove', scrub); addEventListener('pointerdown', scrub);

/** Year heatmap: a column per week, Monday on top. level(day) returns 0..4. */
export function yearHeat(year, level) {
  const first = `${year}-01-01`, lead = (dparse(first).getDay() + 6) % 7, today = dkey(), S = 15;
  let cells = '', months = '', k = first, i = lead, col = 0;
  while (k.startsWith(year + '-')) {
    col = Math.floor(i / 7);
    if (k.endsWith('-01')) months += `<text x="${col * S + (i % 7 ? S : 0)}" y="9">${dfmt(k, { month: 'short' })}</text>`;
    const l = k > today ? 'f' : level(k), z = { f: 4, 0: 5, 1: 7, 2: 9, 3: 11, 4: 12.5 }[l], o = (S - z) / 2;   // more done, bigger dot
    cells += `<rect x="${col * S + o}" y="${16 + (i % 7) * S + o}" width="${z}" height="${z}" rx="${z / 2}" class="h${l}${k === today ? ' now' : ''}" data-act="day-open" data-day="${k}"/>`;
    k = addDays(k, 1); i++;
  }
  const w = (col + 1) * S;
  return html`<div class="heat-scroll" tabindex="0" role="group" aria-label="${year} heatmap"><svg width="${w}" height="${16 + 7 * S}" viewBox="0 0 ${w} ${16 + 7 * S}">${raw(months + cells)}</svg></div>`;
}

/** A month of soft blobs. tone(day) gives [colour class, picture] for days with a workout. */
export function monthGrid(ym, level, tone = () => []) {
  const first = ym + '-01', lead = (dparse(first).getDay() + 6) % 7, today = dkey(), cells = [];
  for (let k = first; k.startsWith(ym); k = addDays(k, 1)) {
    const l = k > today ? 0 : level(k), [c, pic] = l ? tone(k) : [];
    cells.push(html`<button class="d ${k > today ? 'hf' : c || 'h' + l} ${k === today ? 'now' : ''}" data-act="day-open" data-day="${k}" aria-label="${dfmt(k)}${l ? ', logged' : ''}">${pic || ''}<b>${+k.slice(8)}</b></button>`);
  }
  return html`<div class="month"><div class="dow">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => html`<span>${d}</span>`)}</div><div class="days">${Array(lead).fill(html`<i></i>`)}${cells}</div></div>`;
}
