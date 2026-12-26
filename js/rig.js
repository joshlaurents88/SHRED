// Skeleton and exercise motion for the statue. Directions are [outward, up, forward] for the left side; the right side mirrors.
// m: how it moves, a: start, b: end. Both ends blend along arcs, so limbs swing like joints do.
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
V.len = a => Math.hypot(...a); V.unit = a => V.mul(a, 1 / (V.len(a) || 1)); V.mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mm = (A, B) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]; return o; };
const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const D = Math.PI / 180, Rx = d => { const c = Math.cos(d * D), s = Math.sin(d * D); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Ry = d => { const c = Math.cos(d * D), s = Math.sin(d * D); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rz = d => { const c = Math.cos(d * D), s = Math.sin(d * D); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
/** Rotation that takes direction d0 with hinge axis n0 onto d with hinge axis n. */
const frame = (d, n) => { const a = V.unit(d), c = V.unit(V.cross(a, n)), b = V.cross(c, a); return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]]; };
const about = ([x, y, z], d) => { const c = Math.cos(d * D), s = Math.sin(d * D), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
const T = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const turn = (d0, n0, d, n) => mm(frame(d, n), T(frame(d0, n0)));
const slerp = (a, b, t) => { a = V.unit(a); b = V.unit(b); const w = Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))); if (w < .001) return a; const s = Math.sin(w); return V.add(V.mul(a, Math.sin((1 - t) * w) / s), V.mul(b, Math.sin(t * w) / s)); };

const STAND = { pr: 0, sp: 0, ch: 0, nk: 0, hy: 0, sh: 0, ua: [.24, -1, -.02], fa: [.14, -1, .24], th: [.075, -1, .02], sn: [.045, -1, -.06], ft: [.16, -.3, 1] };
const SIT = { th: [.2, -.04, 1], sn: [.03, -1, -.08], ft: [.12, -.3, 1] };
const LIE = { pr: -89, th: [.32, -.3, 1], sn: [.03, -1, -.05], ft: [.12, -.3, 1], nk: 8 };

/** The statue at rest: weight on one leg, looking down, one fist closed. */
export const HERO = { ...STAND, hy: 30, nk: 8, sp: -1, sh: -3, ua: [.28, -1, -.05], fa: [.15, -1, .20], grip: .42, R: { ua: [.29, -1, .03], fa: [.06, -1, .30], th: [.13, -1, .1], sn: [.07, -1, -.16], ft: [.35, -.3, 1], grip: 1 } };

const P = {
  raise: { base: STAND, a: { ua: [.2, -1, .08], fa: [.1, -1, .3] }, b: { ua: [1, -.02, .16], fa: [1, -.08, .34] }, yaw: -.35, view: [.12, 1.02] },
  press: { base: { ...STAND, ...SIT, pr: -8, seat: 1, back: 1 }, a: { ua: [.8, -.62, .28], fa: [-.02, 1, .1] }, b: { ua: [.42, 1, .12], fa: [-.12, 1, .06] }, yaw: -.5, view: [.3, 1] },
  pulldown: { base: { ...STAND, ...SIT, pr: -5, seat: 1 }, a: { ua: [.66, 1, .12], fa: [.42, 1, .1], sh: 8 }, b: { ua: [.78, -.75, .02], fa: [.22, 1, .3], sh: -4 }, yaw: 2.6, view: [.3, 1] },
  incline: { base: { ...STAND, ...SIT, pr: -48, nk: 14, seat: 1, back: 1 }, a: { ua: [.9, -.45, .1], fa: [-.02, .72, .7] }, b: { ua: [.32, .72, .72], fa: [-.12, .72, .72] }, yaw: -.9, view: [.12, .86] },
  bench: { base: { ...STAND, ...LIE, seat: 1, back: 1 }, a: { ua: [.92, -.3, .32], fa: [-.02, 1, 0] }, b: { ua: [.32, 1, .1], fa: [-.08, 1, 0] }, yaw: -1.05, view: [-.02, .8] },
  row: { base: { ...STAND, ...SIT, pr: 6, seat: 1, pad: 1 }, a: { ua: [.34, -.12, 1], fa: [.02, -.06, 1], sh: 4 }, b: { ua: [1, -.16, -.34], fa: [.04, -.02, 1], sh: -2 }, yaw: 2.95, view: [.14, .9] },
  latrow: { base: { ...STAND, ...SIT, pr: 6, seat: 1, pad: 1 }, a: { ua: [.2, -.2, 1], fa: [-.02, -.06, 1] }, b: { ua: [.2, -.85, -.66], fa: [-.04, .12, 1] }, yaw: 2.2, view: [.14, .9] },
  fly: { base: { ...STAND, ...SIT, pr: -4, seat: 1, back: 1 }, a: { ua: [1, -.1, .06], fa: [.72, -.02, .8] }, b: { ua: [.36, -.08, 1], fa: [-.42, -.02, 1] }, yaw: -.35, view: [.14, .9] },
  pushdown: { base: { ...STAND, pr: 9, nk: 6 }, a: { ua: [.16, -1, .1], fa: [-.1, .42, 1] }, b: { ua: [.16, -1, .04], fa: [.02, -1, .22] }, yaw: -.95, view: [.12, 1.02] },
  overhead: { base: { ...STAND, pr: 6 }, a: { ua: [.24, 1, .26], fa: [-.16, -.5, -1] }, b: { ua: [.24, 1, .26], fa: [-.12, 1, .12] }, yaw: -1.9, view: [.25, 1.14] },
  curl: { base: STAND, a: { ua: [.16, -1, .02], fa: [.08, -1, .16] }, b: { ua: [.16, -1, .16], fa: [-.02, .92, .62] }, yaw: -.7, view: [.12, 1.02] },
  preacher: { base: { ...STAND, ...SIT, pr: 10, seat: 1, desk: 1 }, a: { ua: [.12, -.7, .8], fa: [.03, -.56, .9] }, b: { ua: [.12, -.7, .8], fa: [-.04, 1, .12] }, yaw: -.95, view: [.14, .9] },
  legext: { base: { ...STAND, ...SIT, pr: -10, seat: 1, back: 1, ua: [.24, -1, -.12], fa: [.05, -1, .2] }, a: { sn: [.03, -1, -.3] }, b: { sn: [.03, .02, 1], ft: [.1, .45, 1] }, yaw: -.95, view: [.06, .92] },
  legcurl: { base: { ...STAND, ...SIT, pr: -10, seat: 1, back: 1, ua: [.24, -1, -.12], fa: [.05, -1, .2] }, a: { sn: [.03, -.12, 1], ft: [.1, .35, 1] }, b: { sn: [.03, -.8, -.7] }, yaw: -1.05, view: [.06, .92] },
  lyingcurl: { base: { ...STAND, pr: 88, nk: -30, ua: [.3, -.5, 1], fa: [-.1, -.1, 1], th: [.08, 0, -1], seat: 1, prone: 1 }, a: { sn: [.04, -.02, -1], ft: [.1, -.7, -1] }, b: { sn: [.04, 1, -.25], ft: [.1, .1, -1] }, yaw: -1.2, view: [0, .85] },
  adduct: { base: { ...STAND, ...SIT, pr: -14, seat: 1, back: 1, ua: [.24, -1, -.1], fa: [.02, -1, .2] }, a: { th: [.86, -.04, .72], sn: [.1, -1, -.05] }, b: { th: [.13, -.04, 1], sn: [.02, -1, -.05] }, yaw: -.3, view: [.06, .92] },
  thrust: { base: { ...STAND, fix: 'foot', bench: 1, hips: 1 }, a: { pr: -46, th: [.2, .28, 1], sn: [.03, -1, .12], ua: [.5, -.55, .55], fa: [-.35, -.3, 1], nk: 20 }, b: { pr: -88, th: [.2, -.04, 1], sn: [.03, -1, -.06], ua: [.55, -.05, 1], fa: [-.55, .3, .8], nk: 34 }, yaw: -1.15, view: [-.36, .82] },
  calf: { base: { ...STAND, fix: 'toe', block: 1, ua: [.35, -.5, .5], fa: [-.1, .9, .5] }, a: { ft: [.12, .16, 1] }, b: { ft: [.12, -1.15, 1] }, yaw: 2.45, view: [.02, 1.1] },
  seatedcalf: { base: { ...STAND, ...SIT, fix: 'toe', seat: 1, ua: [.24, -.8, .5], fa: [-.05, -.35, 1] }, a: { ft: [.12, .16, 1] }, b: { ft: [.12, -1, 1], th: [.2, .08, 1] }, yaw: -1.1, view: [.1, .95] },
  crunch: { base: { ...STAND, th: [.1, -1, .16], sn: [.05, -.06, -1], ft: [.05, -.1, -1], rel: 1, ua: [.36, .42, 1], fa: [-.3, .85, -.62], fix: 'knee' }, a: { pr: 8, sp: 0, ch: 0, nk: 6 }, b: { pr: 20, sp: 34, ch: 30, nk: 18 }, yaw: -1.05, view: [-.18, .9] },
  legraise: { base: { ...STAND, ua: [.46, 1, .04], fa: [.12, 1, .06], fix: 'hand', bar: 1 }, a: { th: [.07, -1, .06] }, b: { th: [.1, .1, 1], sn: [.04, -.6, 1], pr: -14 }, yaw: -.95, view: [.1, 1.2] },
  squat: { base: { ...STAND, fix: 'foot', rel: 1, ua: [.62, -.78, -.42], fa: [.02, 1, -.12], rack: 1 }, a: { th: [.16, -1, .05], sn: [.07, -1, -.05] }, b: { pr: 24, sp: 8, nk: -14, th: [.42, .08, 1], sn: [-.1, -1, -.66] }, yaw: -.85, view: [-.02, 1.08] },
  legpress: { base: { ...STAND, pr: -44, nk: 16, seat: 1, back: 1, sled: 1, ua: [.3, -1, .1], fa: [0, -.6, .8] }, a: { th: [.34, 1, .12], sn: [-.1, -.42, 1], ft: [.08, 1, .1] }, b: { th: [.16, .42, 1], sn: [.02, .3, 1], ft: [.08, 1, .1] }, yaw: -1.15, view: [.12, .95] },
  split: { base: { ...STAND, fix: 'foot', ft: [.05, -.3, 1] }, a: { th: [.05, -1, .22], sn: [0, -1, -.06], R: { th: [.05, -1, -.3], sn: [0, -.25, -1], ft: [0, -.6, -1] } }, b: { pr: 12, th: [.06, -.02, 1], sn: [0, -1, -.3], R: { th: [.05, -1, -.12], sn: [0, .02, -1], ft: [0, -.6, -1] } }, yaw: -1.1, view: [-.08, 1.05] },
  hinge: { base: { ...STAND, fix: 'foot' }, a: { ua: [.14, -1, .1], fa: [.03, -1, .16] }, b: { pr: 68, sp: 6, nk: -18, th: [.1, -1, .3], sn: [.04, -1, -.03], ua: [.1, -1, .12], fa: [.02, -1, .02] }, yaw: -1.2, view: [-.05, 1.08] },
  deadlift: { base: { ...STAND, fix: 'foot' }, a: { pr: 52, sp: 4, nk: -20, th: [.2, -.62, .85], sn: [.02, -1, -.34], ua: [.12, -1, .1], fa: [.02, -1, .05] }, b: { ua: [.14, -1, .1], fa: [.03, -1, .16] }, yaw: -1.05, view: [-.05, 1.08] },
  pullup: { base: { ...STAND, fix: 'hand', bar: 1, th: [.06, -1, .14], sn: [.03, -.7, -.7], ft: [.1, -1, -.4] }, a: { ua: [.66, 1, .08], fa: [.34, 1, .06], sh: 9 }, b: { ua: [.85, -.62, .06], fa: [.12, 1, .2], pr: -8 }, yaw: 2.7, view: [.2, 1.25] },
  dip: { base: { ...STAND, fix: 'hand', rails: 1, th: [.06, -1, .2], sn: [.03, -.6, -.8], ft: [.1, -1, -.4] }, a: { ua: [.18, -1, .02], fa: [.03, -1, .16], pr: 6 }, b: { ua: [.32, -.2, -1], fa: [-.06, -1, .16], pr: 24, nk: -10 }, yaw: -.85, view: [.12, 1.12] },
  reardelt: { base: { ...STAND, fix: 'foot', pr: 68, nk: -14, th: [.1, -1, .3], sn: [.04, -1, -.1] }, a: { ua: [.1, -1, .1], fa: [-.02, -1, .16] }, b: { ua: [1, -.02, .16], fa: [.95, -.3, .3] }, yaw: 2.5, view: [-.08, 1.05] },
  shrug: { base: { ...STAND, ua: [.2, -1, .02], fa: [.08, -1, .14] }, a: { sh: -4 }, b: { sh: 19 }, yaw: 2.7, view: [.12, 1.02] },
  wrist: { base: { ...STAND, ...SIT, pr: 24, sp: 8, seat: 1, ua: [.1, -.85, .62], fa: [.02, -.06, 1] }, a: { hd: [0, -.8, .6] }, b: { hd: [0, .8, .7] }, yaw: -.9, view: [.1, .9] },
  bentrow: { base: { ...STAND, fix: 'foot', pr: 52, nk: -16, th: [.12, -1, .34], sn: [.05, -1, -.16] }, a: { ua: [.14, -1, .1], fa: [.02, -1, .1], sh: 3 }, b: { ua: [.5, -.12, -1], fa: [.04, -1, .12], sh: -2 }, yaw: -1.1, view: [-.06, 1.05] },
  armpull: { base: { ...STAND, pr: 16, nk: 4 }, a: { ua: [.2, .62, 1], fa: [.1, .62, 1], sh: 6 }, b: { ua: [.18, -1, .14], fa: [.08, -1, .3] }, yaw: -1.0, view: [.16, 1.06] },
  revfly: { base: { ...STAND, ...SIT, pr: 6, seat: 1, pad: 1 }, a: { ua: [.24, -.06, 1], fa: [.04, -.04, 1] }, b: { ua: [1, -.04, -.12], fa: [1, -.02, .12] }, yaw: 2.8, view: [.14, .9] },
  presstand: { base: STAND, a: { ua: [.46, -.8, .55], fa: [.02, 1, .1] }, b: { ua: [.3, 1, .06], fa: [-.02, 1, .02] }, yaw: -.55, view: [.24, 1.12] },
  frontraise: { base: STAND, a: { ua: [.16, -1, .1], fa: [.05, -1, .26] }, b: { ua: [.14, .02, 1], fa: [.04, .06, 1] }, yaw: -.8, view: [.12, 1.02] },
  upright: { base: STAND, a: { ua: [.2, -1, .12], fa: [-.02, -1, .26] }, b: { ua: [1, -.05, .26], fa: [-.55, -.72, .3], sh: 5 }, yaw: -.4, view: [.12, 1.02] },
  skull: { base: { ...STAND, ...LIE, seat: 1, back: 1 }, a: { ua: [.16, 1, -.3], fa: [-.04, -.1, -1] }, b: { ua: [.16, 1, -.2], fa: [-.04, 1, -.12] }, yaw: -1.2, view: [-.02, .8] },
  kickback: { base: { ...STAND, fix: 'foot', pr: 58, nk: -16, th: [.12, -1, .3], sn: [.05, -1, -.14], ua: [.16, -.14, -1] }, a: { fa: [.02, -1, .16] }, b: { fa: [.04, -.02, -1] }, yaw: -1.15, view: [-.06, 1.05] },
  curlback: { base: { ...STAND, pr: 5 }, a: { ua: [.18, -1, -.55], fa: [.1, -1, -.4] }, b: { ua: [.16, -1, -.32], fa: [.02, .8, .8] }, yaw: -1.0, view: [.12, 1.02] },
  goblet: { base: { ...STAND, fix: 'foot', rel: 1, ua: [.24, -.9, .62], fa: [-.36, .72, .62] }, a: { th: [.16, -1, .05], sn: [.07, -1, -.05] }, b: { pr: 18, sp: 5, nk: -10, th: [.46, .06, 1], sn: [-.1, -1, -.62] }, yaw: -.8, view: [-.02, 1.08] },
  beltsquat: { base: { ...STAND, fix: 'foot', ua: [.4, -.5, 1], fa: [0, -.1, 1] }, a: { th: [.2, -1, .05], sn: [.07, -1, -.05] }, b: { pr: 14, sp: 4, nk: -6, th: [.5, .04, 1], sn: [-.1, -1, -.6] }, yaw: -.9, view: [-.02, 1.08] },
  frontsquat: { base: { ...STAND, fix: 'foot', rel: 1, ua: [.3, .04, 1], fa: [-.2, .3, -.9] }, a: { th: [.16, -1, .05], sn: [.07, -1, -.05] }, b: { pr: 16, sp: 4, nk: -8, th: [.42, .06, 1], sn: [-.1, -1, -.64] }, yaw: -.85, view: [-.02, 1.08] },
  hingeback: { base: { ...STAND, fix: 'foot', rel: 1, ua: [.62, -.78, -.42], fa: [.02, 1, -.12], rack: 1 }, a: {}, b: { pr: 62, sp: 5, nk: -18, th: [.1, -1, .3], sn: [.04, -1, -.03] }, yaw: -1.2, view: [-.05, 1.08] },
  sumo: { base: { ...STAND, fix: 'foot', ft: [.7, -.3, 1] }, a: { pr: 38, sp: 3, nk: -16, th: [.95, -.72, .62], sn: [-.06, -1, -.16], ua: [.05, -1, .08], fa: [0, -1, .04] }, b: { th: [.5, -1, .04], sn: [.3, -1, -.05], ua: [.08, -1, .1], fa: [0, -1, .16] }, yaw: -.7, view: [-.05, 1.08] },
  backext: { base: { ...STAND, fix: 'foot', th: [.08, -1, -.75], sn: [.04, -1, -.75], ft: [.1, -.75, .8], ua: [.4, -.4, .8], fa: [-.7, .2, .5], rel: 1 }, a: { pr: 118, sp: 14, nk: 6 }, b: { pr: 36, sp: 0, nk: -4 }, yaw: -1.2, view: [-.05, 1.05] },
  kickleg: { base: { ...STAND, pr: 20, nk: -8, ua: [.3, -.3, 1], fa: [0, .1, 1] }, a: { R: { th: [.08, -1, .3], sn: [.04, -1, -.35], ft: [.1, -.5, .9] } }, b: { R: { th: [.1, -.75, -.8], sn: [.05, -.72, -.85], ft: [.1, -.9, .1] } }, yaw: -1.2, view: [-.05, 1.05] },
  situp: { base: { ...STAND, th: [.16, .55, 1], sn: [.03, -1, .1], ft: [.1, -.3, 1], rel: 1, ua: [.6, .1, .8], fa: [-.9, .5, .2], seat: 1 }, a: { pr: -86, nk: 12 }, b: { pr: -38, sp: 24, ch: 20, nk: 14 }, yaw: -1.2, view: [0, .85] },
  abwheel: { base: { ...STAND, fix: 'knee', th: [.1, -1, .1], sn: [.05, -.06, -1], ft: [.05, -.1, -1] }, a: { pr: 34, sp: 20, ch: 12, nk: 4, ua: [.12, -1, .3], fa: [.02, -1, .3] }, b: { pr: 66, sp: 6, ch: 4, nk: -8, th: [.1, -.75, -.72], ua: [.14, -.42, 1], fa: [.03, -.5, 1] }, yaw: -1.2, view: [-.4, .95] },
  pushup: { base: { ...STAND, nk: -20, fix: 'foot', ft: [.05, -1, -.12] }, a: { pr: 80, th: [.06, -.17, -1], sn: [.03, -.2, -1], ua: [.86, .12, -.5], fa: [.02, -1, .1] }, b: { pr: 65, th: [.06, -.44, -1], sn: [.03, -.47, -1], ua: [.26, -1, .04], fa: [.06, -1, .06] }, yaw: -1.2, view: [-.1, .85] },
  lunge: { base: { ...STAND, fix: 'foot', ft: [.05, -.3, 1] }, a: { th: [.05, -1, .34], sn: [0, -1, .08], R: { th: [.05, -1, -.36], sn: [0, -1, -.6], ft: [0, -1, .35] } }, b: { pr: 10, th: [.06, -.02, 1], sn: [0, -1, -.12], R: { th: [.05, -1, -.12], sn: [0, -.06, -1], ft: [0, -1, -.3] } }, yaw: -1.1, view: [-.08, 1.05] },
  plank: { base: { ...STAND, pr: 82, nk: -22, th: [.08, -.16, -1], sn: [.04, -.2, -1], ft: [.05, -1, -.2], ua: [.14, -1, .1], fa: [-.06, -.08, 1] }, a: { sp: 0 }, b: { sp: 3, pr: 84 }, yaw: -1.2, view: [-.05, .85] },
};
// exercise id: motion, gear, and three plain cues
export const MOVES = {
  'lat-raise': ['raise', 'lowcable', 'Set the cable at wrist height.|Lead with the elbow and reach out to the side.|Stop at shoulder height, then lower slowly.'],
  'db-raise': ['raise', 'db', 'Lean forward slightly, soft elbows.|Lead with the elbow and reach out to the side.|Stop at shoulder height, then lower slowly.'],
  'shoulder-press': ['press', 'handles', 'Back flat on the pad, ribs down.|Lower until your hands reach ear level.|Press up without shrugging at the top.'],
  pulldown: ['pulldown', 'latbar', 'Sit tall, do not lean back.|Drive the elbows down and out to your sides.|End at mouth height, then let the lats stretch at the top.'],
  'incline-press': ['incline', 'handles', 'Shoulder blades back and down.|Lower with control until the chest stretches.|Press up and in, and keep the chest high.'],
  'upper-row': ['row', 'handles', 'Chest stays on the pad.|Pull with elbows wide, at about shoulder height.|Squeeze the shoulder blades, then let them open.'],
  'lat-row': ['latrow', 'handles', 'Chest stays on the pad.|Keep the elbows tight and drive them to your hips.|Reach forward for a full stretch.'],
  'pec-deck': ['fly', 'handles', 'Upper back on the pad, slight bend in the elbows.|Open until you feel the chest stretch.|Hug inward and squeeze for a beat.'],
  pushdown: ['pushdown', 'highcable', 'Pin the elbows to your sides.|Push down until the arm is straight.|Let the forearm rise past level before the next rep.'],
  'oh-tricep': ['overhead', 'behindcable', 'Elbows point up and stay put.|Lower the hands behind the head for the stretch.|Extend until the arms are straight.'],
  'hammer-curl': ['curl', 'db', 'Thumbs up the whole time.|Elbows stay by your sides.|Lower all the way, no swing.'],
  'reverse-curl': ['curl', 'ez', 'Palms face down, thumbs around the bar.|Wrists stay straight.|Lower slowly to full length.'],
  preacher: ['preacher', 'ez', 'Armpits tight to the top of the pad.|Lower until the arms are almost straight.|Curl up without lifting the elbows.'],
  curl: ['curl', 'db', 'Stand tall with elbows by your sides.|Curl up without swinging.|Lower for two to three seconds.'],
  'incline-curl': ['curl', 'db', 'Let the arms hang behind the body.|Curl up without moving the elbows forward.|Lower to a full stretch.'],
  'leg-ext': ['legext', 'roller', 'Knee lines up with the machine pivot.|Kick up until the legs are straight, and hold.|Lower slowly, keep the hips down.'],
  'leg-curl': ['legcurl', 'roller', 'Thigh pad snug, hips back in the seat.|Pull the heels under you.|Return slowly until the legs are nearly straight.'],
  'lying-curl': ['lyingcurl', 'roller', 'Hips stay pressed into the pad.|Pull the heels toward your glutes.|Lower slowly to full length.'],
  sldl: ['hinge', 'bar', 'Soft knees that do not move.|Push the hips back, bar close to the legs.|Stop when the hamstrings are fully stretched, then stand.'],
  adduction: ['adduct', '', 'Sit tall and hold the handles.|Squeeze the knees together.|Open slowly to a deep stretch.'],
  abduction: ['adduct', '', 'Sit tall and hold the handles.|Push the knees apart.|Return slowly, do not let the stack drop.', 1],
  'hip-thrust': ['thrust', 'hipbar', 'Upper back on the pad, chin tucked.|Drive through the heels to a flat torso.|Squeeze at the top, then lower with control.'],
  calf: ['calf', '', 'Knees straight, ball of the foot on the edge.|Rise as high as you can and pause.|Sink into a full stretch at the bottom.'],
  'seated-calf': ['seatedcalf', '', 'Ball of the foot on the edge.|Rise as high as you can and pause.|Sink into a full stretch at the bottom.'],
  crunch: ['crunch', 'ropetop', 'Hips stay still.|Curl the ribs toward the pelvis.|Uncurl slowly until the abs are long.'],
  'leg-raise': ['legraise', '', 'Hang still, no swing.|Curl the pelvis up as the legs rise.|Lower slowly.'],
  'smith-squat': ['squat', 'backbar', 'Heels on the wedge, feet shoulder width.|Sit straight down, knees travel forward.|Drive up through the whole foot.'],
  squat: ['squat', 'backbar', 'Brace before every rep.|Hips and knees bend together, knees over toes.|Drive up through the whole foot.'],
  hack: ['squat', 'backbar', 'Back flat on the pad.|Go as deep as you can with heels down.|Drive up, stop just short of lockout.'],
  bss: ['split', 'db', 'Most of your weight on the front foot.|Drop the back knee straight down.|Drive up through the front heel.'],
  'leg-press': ['legpress', '', 'Lower back stays on the pad.|Lower until the hips are about to lift.|Press through the whole foot.'],
  deadlift: ['deadlift', 'bar', 'Bar over mid foot, back flat.|Push the floor away.|Stand tall, then hinge back down.'],
  bench: ['bench', 'bar', 'Shoulder blades back, feet planted.|Lower to the lower chest.|Press up and slightly back.'],
  'db-bench': ['bench', 'db', 'Shoulder blades back, feet planted.|Lower until the chest stretches.|Press up and in.'],
  pullup: ['pullup', '', 'Start from a full hang.|Drive the elbows down to your sides.|Chin over the bar, then lower slowly.'],
  dip: ['dip', '', 'Shoulders down, slight lean.|Lower until the upper arm is level.|Press to straight arms.'],
  'rear-delt': ['reardelt', 'db', 'Hinge over with a flat back.|Sweep the arms out wide.|Lead with the elbows, no shrug.'],
  shrug: ['shrug', 'db', 'Arms long, stand tall.|Lift the shoulders straight up.|Pause, then lower all the way.'],
  'wrist-curl': ['wrist', 'ez', 'Forearms rest on your thighs.|Let the bar roll to your fingers.|Curl the wrists up and squeeze.'],
  'incline-db': ['incline', 'db', 'Bench at about 30 degrees.|Lower until the chest stretches.|Press up and in, no clanking at the top.'],
  'smith-incline': ['incline', 'bar', 'Bar lands on the upper chest.|Elbows about 60 degrees from your sides.|Control the way down, then drive.'],
  'smith-bench': ['bench', 'bar', 'Bar lands on the lower chest.|Shoulder blades stay pinned.|Pause for a beat, then press.'],
  'machine-press': ['incline', 'handles', 'Handles level with mid chest.|Shoulder blades back and down.|Press without letting the shoulders roll forward.'],
  'cable-fly': ['fly', 'handles', 'Slight bend in the elbows, locked in.|Open until the chest stretches.|Bring the hands together and squeeze.'],
  pushup: ['pushup', '', 'Body in one straight line.|Lower until the chest is just off the floor.|Push the floor away.'],
  'bb-row': ['bentrow', 'bar', 'Hinge to about 45 degrees, flat back.|Pull the bar to your lower ribs.|Lower under control, no jerking.'],
  'db-row': ['bentrow', 'db', 'Flat back, long arm at the bottom.|Drive the elbow to your hip.|Let the lat stretch before the next rep.'],
  'tbar-row': ['bentrow', 'bar', 'Chest up, hips back.|Pull with the elbows, not the hands.|Squeeze, then lower slowly.'],
  'straight-pulldown': ['armpull', 'highcable', 'Arms long with a soft elbow.|Sweep the bar down to your thighs.|Let the lats stretch overhead.'],
  'close-pulldown': ['pulldown', 'handles', 'Lean back only slightly.|Drive the elbows to your front pockets.|Full stretch at the top.'],
  chinup: ['pullup', '', 'Palms face you, start from a full hang.|Drive the elbows down.|Chin over the bar, then lower slowly.'],
  facepull: ['row', 'handles', 'Cable at face height.|Pull toward your forehead with elbows high.|Finish with the hands beside your ears.'],
  'rev-pecdeck': ['revfly', 'handles', 'Chest on the pad, arms nearly straight.|Sweep out wide with the elbows.|Stop before the shoulder blades take over.'],
  ohp: ['presstand', 'bar', 'Squeeze the glutes, ribs down.|Press straight up past your face.|Lower to the collarbone.'],
  'db-shoulder': ['press', 'db', 'Back flat on the pad.|Lower until the hands reach ear level.|Press up without shrugging.'],
  arnold: ['press', 'db', 'Start with palms facing you.|Open the elbows as you press.|Reverse the path on the way down.'],
  'front-raise': ['frontraise', 'db', 'Soft elbows, no swing.|Raise to shoulder height.|Lower for two to three seconds.'],
  'upright-row': ['upright', 'ez', 'Hands about shoulder width.|Lead with the elbows, out and up.|Stop at chest height.'],
  skull: ['skull', 'ez', 'Upper arms tilt slightly back.|Lower behind the top of your head.|Extend without moving the elbows.'],
  'cg-bench': ['bench', 'bar', 'Hands just inside shoulder width.|Elbows stay close to your sides.|Press to straight arms.'],
  'rope-pushdown': ['pushdown', 'highcable', 'Elbows pinned to your sides.|Push down and split the rope.|Come up past level each rep.'],
  kickback: ['kickback', 'db', 'Upper arm level with your back.|Straighten the arm fully and hold.|Only the forearm moves.'],
  'ez-curl': ['curl', 'ez', 'Elbows by your sides.|Curl without leaning back.|Lower to nearly straight.'],
  'cable-curl': ['curl', 'ez', 'Step back so the cable stays tight.|Elbows still, curl to the chin.|Slow on the way down.'],
  bayesian: ['curlback', 'lowcable', 'Face away from the cable, arm behind you.|Curl without the elbow drifting forward.|Take the full stretch every rep.'],
  spider: ['preacher', 'db', 'Chest on the incline pad.|Arms hang straight down.|Squeeze hard at the top.'],
  goblet: ['goblet', 'db', 'Hold the weight at your chest.|Sit between your knees.|Drive up through the whole foot.'],
  pendulum: ['squat', 'backbar', 'Back flat on the pad.|Sink as deep as you can with heels down.|Stay just short of lockout.'],
  'belt-squat': ['beltsquat', '', 'Belt low on the hips.|Stay upright and sit straight down.|Push the floor away.'],
  'front-squat': ['frontsquat', 'bar', 'Elbows high, bar on the shoulders.|Stay upright all the way down.|Drive the elbows up first.'],
  lunge: ['lunge', 'db', 'Long step, tall torso.|Back knee nearly touches the floor.|Push through the front heel.'],
  stepup: ['lunge', 'db', 'Whole foot on the box.|Lean in and drive through the heel.|Lower slowly, no push off the back foot.'],
  goodmorning: ['hingeback', 'backbar', 'Soft knees that do not move.|Push the hips back, flat back.|Stand by squeezing the glutes.'],
  sumo: ['sumo', 'bar', 'Wide stance, toes out.|Knees track over the toes.|Push the floor apart and stand tall.'],
  trapbar: ['deadlift', 'bar', 'Stand in the middle, chest up.|Push the floor away.|Finish tall, no lean back.'],
  pullthrough: ['hinge', 'ez', 'Face away from the cable.|Reach back between your legs.|Snap the hips through and squeeze.'],
  'back-ext': ['backext', '', 'Pad just below the hip crease.|Round the upper back slightly, squeeze the glutes.|Come up until the body is straight.'],
  'db-rdl': ['hinge', 'db', 'Weights stay close to your legs.|Push the hips back, not down.|Stop when the hamstrings are tight.'],
  'glute-kick': ['kickleg', '', 'Hold the frame, slight lean.|Drive the heel back and up.|Squeeze, no arch in the lower back.'],
  'donkey-calf': ['calf', '', 'Knees straight, hips back.|Rise as high as you can and pause.|Two seconds in the stretch.'],
  'decline-crunch': ['situp', '', 'Hook the feet, chin tucked.|Curl one vertebra at a time.|Lower slowly, stay tight.'],
  'ab-wheel': ['abwheel', '', 'Brace and tuck the hips.|Roll out as far as you can stay flat.|Pull back with the abs.'],
  plank: ['plank', '', 'Elbows under the shoulders.|Squeeze the glutes and brace.|Count seconds as reps.'],
  'hammer-rope': ['curl', 'ez', 'Thumbs up, elbows still.|Curl to the shoulders.|Slow on the way down.'],
  farmer: ['shrug', 'db', 'Heavy weights, stand tall.|Short, quick steps.|Count steps as reps.'],
  'wrist-ext': ['wrist', 'ez', 'Palms face down on your thighs.|Lift the knuckles up.|Lower slowly.'],
};
// Muscles that help, lit softly next to the target.
export const ALSO = { 'shoulder-press': ['Side delts', 'Triceps'], pulldown: ['Biceps', 'Upper back'], pullup: ['Biceps', 'Upper back'], 'incline-press': ['Front delts', 'Triceps'], bench: ['Front delts', 'Triceps'], 'db-bench': ['Front delts', 'Triceps'], 'upper-row': ['Rear delts', 'Biceps'], 'lat-row': ['Upper back', 'Biceps'], 'pec-deck': ['Front delts'], 'hammer-curl': ['Biceps', 'Forearms'], 'reverse-curl': ['Brachialis', 'Biceps'], sldl: ['Glutes'], deadlift: ['Glutes', 'Upper back', 'Quads'], 'hip-thrust': ['Hamstrings'], 'smith-squat': ['Glutes', 'Adductors'], squat: ['Glutes', 'Adductors'], hack: ['Glutes'], bss: ['Glutes', 'Adductors'], 'leg-press': ['Glutes'], dip: ['Chest', 'Front delts'], 'rear-delt': ['Upper back'], preacher: ['Brachialis'], curl: ['Brachialis'], 'incline-curl': ['Brachialis'],
  'incline-db': ['Front delts', 'Triceps'], 'smith-incline': ['Front delts', 'Triceps'], 'smith-bench': ['Front delts', 'Triceps'], 'machine-press': ['Front delts', 'Triceps'], pushup: ['Front delts', 'Triceps'], 'bb-row': ['Lats', 'Biceps'], 'db-row': ['Upper back', 'Biceps'], 'tbar-row': ['Lats', 'Biceps'], 'close-pulldown': ['Biceps'], chinup: ['Biceps'], facepull: ['Upper back'], ohp: ['Side delts', 'Triceps'], 'db-shoulder': ['Side delts', 'Triceps'], arnold: ['Side delts', 'Triceps'], 'upright-row': ['Front delts', 'Upper back'], 'cg-bench': ['Chest', 'Front delts'], goblet: ['Glutes', 'Adductors'], pendulum: ['Glutes'], 'belt-squat': ['Glutes', 'Adductors'], 'front-squat': ['Glutes', 'Abs'], lunge: ['Glutes', 'Hamstrings'], stepup: ['Quads'], goodmorning: ['Glutes'], sumo: ['Quads', 'Adductors', 'Hamstrings'], trapbar: ['Glutes', 'Hamstrings'], pullthrough: ['Hamstrings'], 'back-ext': ['Glutes'], 'db-rdl': ['Glutes'], farmer: ['Upper back'], 'ez-curl': ['Brachialis'], 'cable-curl': ['Brachialis'] };
const NUM = ['pr', 'sp', 'ch', 'nk', 'hy', 'sh'], DIR = ['ua', 'fa', 'th', 'sn', 'ft', 'hd'];
const blend = (a, b, t) => { const o = { ...a, ...b }; for (const k of NUM) o[k] = (a[k] || 0) + ((b[k] ?? a[k] ?? 0) - (a[k] || 0)) * t; for (const k of DIR) if (a[k] || b[k]) o[k] = slerp(a[k] || b[k], b[k] || a[k], t); if (a.R || b.R) o.R = blend(a.R || {}, b.R || {}, t); for (const k in o) if (typeof o[k] === 'number' && isNaN(o[k])) delete o[k]; return o; };

/** Pose of an exercise at t: 0 is the start, 1 the hardest squeeze. */
/** An exercise you made can borrow the motion of a built-in one. Set by lift.js. */
export const LIKE = {};
const moveRow = id => MOVES[id] || MOVES[LIKE[id]];
export function poseAt(id, t) {
  const [m, gear, , flip] = moveRow(id), p = P[m]; const a = { ...p.base, ...p.a }, b = { ...p.base, ...p.b };
  return { ...blend(a, b, flip ? 1 - t : t), gear };
}
export const moveOf = id => { const r = moveRow(id); return r && { ...P[r[0]], cues: r[2].split('|') }; };

/** Solves a pose. Returns one 3x4 matrix per bone and the joint positions. */
export function solve(rig, pose) {
  const j = rig.j, R = {}, X = {}, put = (n, parent, rot) => { R[n] = rot; X[n] = V.add(X[parent], mv(R[parent], V.sub(j[n], j[parent]))); };
  R.pelvis = Rx(pose.pr || 0); X.pelvis = j.pelvis;
  put('spine', 'pelvis', mm(R.pelvis, Rx(pose.sp || 0))); put('chest', 'spine', mm(R.spine, Rx(pose.ch || 0)));
  put('neck', 'chest', mm(mm(R.chest, Rx((pose.nk || 0) / 2)), Ry((pose.hy || 0) * .4))); put('head', 'neck', mm(mm(R.neck, Ry((pose.hy || 0) * .6)), Rx((pose.nk || 0) / 2)));
  for (const s of ['L', 'R']) {
    const q = s === 'R' && pose.R ? { ...pose, ...pose.R } : pose, g = s === 'L' ? 1 : -1, flip = v => [v[0] * g, v[1], v[2]], rel = v => pose.rel ? mv(R.chest, flip(v)) : flip(v);
    const ua = V.unit(rel(q.ua)), fa = V.unit(rel(q.fa)), up = V.dot(ua, mv(R.chest, [0, 1, 0])), out = V.dot(ua, mv(R.chest, [g, 0, 0]));
    put('clav' + s, 'chest', mm(R.chest, Rz(g * ((q.sh || 0) + 20 * Math.max(0, up + .25) + 4 * Math.max(0, out)))));
    const d0 = V.sub(j['farm' + s], j['uarm' + s]), f0 = V.sub(j['hand' + s], j['farm' + s]), n0 = V.unit(V.cross(d0, f0));
    let n = V.cross(ua, fa); n = V.add(n, V.mul(mv(R.chest, [-1, 0, 0]), .04)); n = V.unit(n);
    put('uarm' + s, 'clav' + s, turn(d0, n0, ua, n)); put('farm' + s, 'uarm' + s, turn(f0, n0, fa, n));
    put('hand' + s, 'farm' + s, q.hd ? turn(f0, n0, V.unit(rel(q.hd)), n) : R['farm' + s]);
    const g1 = q.grip ?? (q.gear || pose.bar || pose.rails ? 1 : .22); put('k1' + s, 'hand' + s, mm(R['hand' + s], about(rig.ax[s], 72 * g1))); put('k2' + s, 'k1' + s, mm(R['k1' + s], about(rig.ax[s], 88 * g1)));
    const th = V.unit(flip(q.th)), sn = V.unit(flip(q.sn)), t0 = V.sub(j['shin' + s], j['thigh' + s]), s0 = V.sub(j['foot' + s], j['shin' + s]), k0 = [1, 0, 0];
    // The knee axis stays square to the thigh and the direction the foot points.
    let k = V.cross(sn, th); const side = V.cross([0, 1, 0], V.unit([flip(q.ft)[0], 0, flip(q.ft)[2]])); k = V.unit(V.add(V.mul(k, V.dot(k, side) < 0 ? -1 : 1), V.mul(pose.prone ? [1, 0, 0] : V.dot(side, [1, 0, 0]) < 0 ? V.mul(side, -1) : side, .12)));
    put('thigh' + s, 'pelvis', turn(t0, k0, th, k)); put('shin' + s, 'thigh' + s, turn(s0, k0, sn, k));
    const f0d = V.sub(j['tipF' + s], j['foot' + s]); put('foot' + s, 'shin' + s, turn(f0d, k0, V.unit(flip(q.ft)), k));
    for (const [tip, b] of [['tipH', 'hand'], ['tipF', 'foot'], ['grip', 'hand']]) X[tip + s] = V.add(X[b + s], mv(R[b + s], V.sub(j[tip + s], j[b + s])));
  }
  // Keep whatever touches the ground or the bar in place.
  const pin = { foot: 'foot', toe: 'tipF', hand: 'grip', knee: 'shin' }[pose.fix];
  let mvd = [0, 0, 0]; if (pin) { const p = X[pin + 'L'], to = pose.fix === 'hand' ? [p[0], pose.rails ? .1 : .98, .05] : pose.fix === 'knee' ? [p[0], -.93, 0] : pose.fix === 'toe' ? [p[0], -.93, .16] : [p[0], j.footL[1], pose.hips ? .55 : 0]; mvd = V.sub(to, p); mvd[0] = 0; }
  for (const n in X) X[n] = V.add(X[n], mvd);
  const M = new Float32Array(rig.names.length * 12); rig.names.forEach((n, i) => { const t = V.sub(X[n], mv(R[n], j[n])), r = R[n]; for (let q = 0; q < 3; q++) { M[i * 12 + q * 4] = r[q * 3]; M[i * 12 + q * 4 + 1] = r[q * 3 + 1]; M[i * 12 + q * 4 + 2] = r[q * 3 + 2]; M[i * 12 + q * 4 + 3] = t[q]; } });
  return { M, X, R };
}

/** Equipment for a pose, as rods [from, to, radius, tone] and boxes [centre, half size, tilt in degrees, tone]. */
export function gear(pose, X) {
  const rods = [], boxes = [], L = X.gripL, Rr = X.gripR, mid = V.mul(V.add(L, Rr), .5), ax = V.unit(V.sub(L, Rr)), pl = X.pelvis, rod = (a, b, r, t = 0) => rods.push([a, b, r, t]);
  const barbell = (c, half, plates = 1) => { rod(V.add(c, V.mul(ax, half)), V.add(c, V.mul(ax, -half)), .011, 1); if (plates) for (const s of [1, -1]) { const p = V.add(c, V.mul(ax, s * (half - .1))); rod(p, V.add(p, V.mul(ax, s * .045)), .19, 0); rod(V.add(p, V.mul(ax, s * .05)), V.add(p, V.mul(ax, s * .075)), .13, 0); } };
  const bell = (p, d) => { rod(V.add(p, V.mul(d, .075)), V.add(p, V.mul(d, -.075)), .013, 1); for (const s of [1, -1]) rod(V.add(p, V.mul(d, s * .05)), V.add(p, V.mul(d, s * .115)), .046, 0); };
  const tilt = pose.pr || 0, up = [0, Math.cos(tilt * D), Math.sin(tilt * D)], fwd = [0, -Math.sin(tilt * D), Math.cos(tilt * D)];
  switch (pose.gear) {
    case 'bar': barbell(mid, .62); break;
    case 'ez': barbell(mid, .34, 0); for (const s of [1, -1]) rod(V.add(mid, V.mul(ax, s * .28)), V.add(mid, V.mul(ax, s * .33)), .1, 0); break;
    case 'backbar': { const c = V.add(X.neck, V.add(V.mul([0, Math.cos((tilt + (pose.sp || 0)) * D), Math.sin((tilt + (pose.sp || 0)) * D)], -.07), V.mul([0, -Math.sin(tilt * D), Math.cos(tilt * D)], -.115))); barbell(c, .72); break; }
    case 'hipbar': barbell(V.add(X.pelvis, V.add(V.mul(fwd, .2), V.mul(up, -.02))), .66); break;
    case 'db': bell(L, pose.fix === 'foot' && !pose.R ? [1, 0, 0] : [.25, 0, 1]); bell(Rr, pose.fix === 'foot' && !pose.R ? [1, 0, 0] : [-.25, 0, 1]); break;
    case 'latbar': rod(V.add(mid, V.mul(ax, .56)), V.add(mid, V.mul(ax, -.56)), .013, 1); rod(mid, [0, 1.62, mid[2] + .02], .004, 1); break;
    case 'highcable': rod(L, Rr, .013, 1); rod(mid, [0, 1.5, .62], .004, 1); break;
    case 'behindcable': rod(L, Rr, .013, 1); rod(mid, [0, .1, -1.1], .004, 1); break;
    case 'ropetop': rod(L, [0, 1.1, .5], .006, 1); rod(Rr, [0, 1.1, .5], .006, 1); break;
    case 'lowcable': rod(L, [-.95, -.2, -.42], .004, 1); rod(Rr, [.95, -.2, -.42], .004, 1); break;
    case 'handles': for (const p of [L, Rr]) rod(V.add(p, [0, .07, 0]), V.add(p, [0, -.07, 0]), .016, 1); break;
    case 'roller': { const a = V.add(X.footL, V.mul(V.unit(V.sub(X.shinL, X.footL)), .06)), b = V.add(X.footR, V.mul(V.unit(V.sub(X.shinR, X.footR)), .06)), s = pose.prone || V.dot(V.sub(X.footL, X.shinL), [0, -1, 0]) > .2 && pose.sn[2] < -.4 ? 1 : 1, f = V.unit(V.cross([1, 0, 0], V.unit(V.sub(X.shinL, X.footL)))); const o = V.mul(f, pose.prone ? .075 : pose.curl ? -.075 : .075); rod(V.add(V.add(a, o), [.14, 0, 0]), V.add(V.add(b, o), [-.14, 0, 0]), .045, 0); break; }
  }
  const g = -1.0;
  if (pose.prone) boxes.push([[0, pl[1] - .19, pl[2] - .02], [.22, .035, .78], 0, 0]);
  else if (pose.seat) { boxes.push([[0, pl[1] - .175, pl[2] + .12], [.24, .035, .26], 0, 0]); rod([0, pl[1] - .2, pl[2] + .08], [0, g, pl[2] + .08], .03, 1); }
  if (pose.back && !pose.prone) boxes.push([V.add(pl, V.add(V.mul(up, .38), V.mul(fwd, -.205))), [.2, .44, .03], tilt, 0]);
  if (pose.pad) { boxes.push([V.add(X.chest, V.add(V.mul(up, .08), V.mul(fwd, .245))), [.13, .2, .028], tilt, 0]); }
  if (pose.desk) boxes.push([V.add(V.mul(V.add(X.farmL, X.farmR), .5), [0, .0, -.12]), [.3, .24, .03], -46, 0]);
  if (pose.bench) boxes.push([[0, X.chest[1] - .22, X.chest[2] - .1], [.42, .05, .14], 0, 0]);
  if (pose.block) boxes.push([[0, -1.0, .2], [.42, .045, .12], 0, 0]);
  if (pose.sled) boxes.push([V.add(V.mul(V.add(X.footL, X.footR), .5), [0, .1, .11]), [.36, .3, .025], -8, 0]);
  if (pose.bar) rod([-.95, L[1], L[2]], [.95, L[1], L[2]], .015, 1);
  if (pose.rails) for (const p of [L, Rr]) rod([p[0], p[1], -.45], [p[0], p[1], .45], .017, 1);
  return { rods, boxes };
}
