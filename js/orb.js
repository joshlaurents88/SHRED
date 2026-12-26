// The big three as real objects: a dumbbell, a food bowl and the moon. One hidden WebGL canvas draws them all and copies
// each picture into its place on the page. The moon and dumbbell are built here; the bowl comes from vendor/bowl.js.
import { clamp } from './util.js';

const VS = `attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float g;uniform vec4 r;uniform vec4 f;varying vec3 N;varying vec3 C;varying vec3 V;varying float G;
vec3 q(vec3 v){vec3 a=vec3(r.x*v.x+r.y*v.z,v.y,r.x*v.z-r.y*v.x);return vec3(a.x,r.z*a.y-r.w*a.z,r.w*a.y+r.z*a.z);}
void main(){vec3 s=q(p-vec3(0.,f.z,0.));N=q(n);C=c;G=g;V=vec3(0.,0.,f.w)-s;float w=f.w-s.z;gl_Position=vec4(s.x*f.x*f.w,s.y*f.y*f.w,-s.z*.3*w,w);}`;
const FS = `precision highp float;varying vec3 N;varying vec3 C;varying vec3 V;varying float G;uniform vec3 L;uniform float k;
void main(){vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.45,.75,.55)),h=normalize(l+v);float d=max(dot(n,l),0.),e=1.-max(dot(n,v),0.);vec3 c;
if(k<.5){c=C*(.80+.34*d)+G*pow(max(dot(n,h),0.),38.)*.55+C*pow(e,3.)*.25;}
else if(k<1.5){float s=dot(n,normalize(L)),t=smoothstep(-.05,.55,s);vec3 b=C*C;c=b*(t*1.25+.018)*mix(vec3(1.05,.97,.86),vec3(1.),t)+vec3(.35,.5,.85)*pow(e,3.5)*(.05+.22*t);c=sqrt(1.-exp(-c*1.7));}
else{vec3 b=C*C,o=reflect(-v,n);float s=smoothstep(.35,.62,o.y)*(1.-smoothstep(.80,.97,o.y))+.55*smoothstep(.72,.9,-o.x)+.35*smoothstep(.75,.95,o.x);c=b*(.30+1.35*d+.25*max(n.y,0.))+mix(vec3(1.),C*1.2,.45)*G*s*.85+vec3(1.,.72,.45)*pow(e,3.)*(.10+.3*G);c=sqrt(1.-exp(-c*1.6));}
gl_FragColor=vec4(c,1.);}`;

const normals = (P, I) => { const n = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } } for (let i = 0; i < n.length; i += 3) { const s = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= s; n[i + 1] /= s; n[i + 2] /= s; } return n; };

async function bowl() {
  const m = await import('../vendor/bowl.js'), { N, T } = m, z = Uint8Array.from(atob(m.default), c => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let o = 0; const ints = (n, A) => { const a = new A(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + (b[o + i] | b[o + n + i] << 8)) & 65535; a[i] = v; } o += n * 2; return a; };
  const xyz = [0, 1, 2].map(() => ints(N, Int16Array)), I = ints(T * 3, Uint16Array), P = new Float32Array(N * 3), c = new Uint8Array(N * 3), g = new Uint8Array(N); for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) { P[i * 3 + q] = xyz[q][i] / 30000; c[i * 3 + q] = b[o + q * N + i]; }
  g.set(b.subarray(o + 3 * N, o + 4 * N)); return { P, n: normals(P, I), c, g, I, at: m.AT, pitch: .72 };
}
function moon() {
  const W = 256, H = 192, N = W * H, P = new Float32Array(N * 3), c = new Uint8Array(N * 3), I = new Uint16Array(W * (H - 1) * 6); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); }, sm = t => t * t * (3 - 2 * t), step = (a, b, x) => sm(clamp((x - a) / (b - a), 0, 1));
  const ns = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), m = (a, b, t) => a + (b - a) * t; return m(m(m(h3(X, Y, Z), h3(X + 1, Y, Z), u), m(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), m(m(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), m(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }, fbm = (x, y, z, n) => { let a = .5, v = 0; for (; n--; a /= 2) { v += a * ns(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 5; } return v; };
  const pits = [...Array(190)].map(() => { const y = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - y * y), r = .022 + .13 * Math.pow(rnd(), 4); return [q * Math.cos(a), y, q * Math.sin(a), r, Math.cos(r * 2.4), rnd()]; });
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const th = (j + .5) / H * Math.PI, ph = i / W * 6.28318, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph); let up = (fbm(x * 5 + 9, y * 5, z * 5, 5) - .48) * .03, tone = .80 - .42 * step(.45, .60, fbm(x * 1.5 + 4, y * 1.5 + 2, z * 1.5 + 8, 4)) + (fbm(x * 11, y * 11, z * 11, 3) - .44) * .30;
    for (const [a, b, d, r, lim, f] of pits) { const k = a * x + b * y + d * z; if (k < lim) continue; const t = Math.acos(Math.min(1, k)) / r; if (t < 1) up += (t * t - 1) * .24 * r; up += Math.exp(-((t - 1) * (t - 1)) / .03) * .11 * r; tone += (t < 1 ? -.05 : .17 * f * Math.exp(-(t - 1) * 2.6)); }
    const o = (j * W + i) * 3, R = 1 + up; P[o] = x * R; P[o + 1] = y * R; P[o + 2] = z * R; tone = clamp(tone, .2, 1); c[o] = tone * 250; c[o + 1] = tone * 244; c[o + 2] = tone * 232;
  }
  let q = 0; for (let j = 0; j < H - 1; j++) for (let i = 0; i < W; i++) { const a = j * W + i, b = j * W + (i + 1) % W; I.set([a, b, a + W, b, b + W, a + W], q); q += 6; }
  return { P, n: normals(P, I), c, g: new Uint8Array(N), I, kind: 1, pitch: .12 };
}
function bell() {
  const S = 80, steel = [218, 221, 226, 255], dark = [92, 95, 101, 255], rub = [54, 56, 61, 60], hot = [255, 142, 62, 110], half = [[0, .100, steel], [.10, .099, steel], [.20, .093, steel], [.28, .085, steel], [.30, .085, dark], [.30, .20, steel], [.36, .20, steel], [.36, .43, rub], [.40, .53, rub], [.45, .56, rub], [.74, .56, rub], [.79, .53, rub], [.83, .43, rub], [.83, .365, rub], [.825, .365, hot], [.825, .315, hot], [.83, .31, steel], [.855, .27, steel], [.855, .10, dark], [.84, .09, dark], [.84, 0, dark]];
  const P = [], n = [], c = [], g = [], I = [], C = Math.cos(.42), Z = Math.sin(.42);
  for (const side of [1, -1]) for (let k = 0; k < half.length - 1; k++) {
    const [x0, r0, m] = half[k], [x1, r1] = half[k + 1], dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr) || 1, nx = -dr / l * side, nr = dx / l, o = P.length / 3; if (l < 1e-6) continue;
    for (let i = 0; i <= S; i++) { const a = i / S * 6.28318, s = Math.sin(a), t = Math.cos(a); for (const [x, r] of [[x0, r0], [x1, r1]]) { const X = x * side, Y = r * t, knurl = m === steel && x < .29 && k < 3 ? 1 + .010 * Math.sin(a * 20) : 1; P.push(X * C - Y * knurl * Z, X * Z + Y * knurl * C, r * s * knurl); const ny = nr * t; n.push(nx * C - ny * Z, nx * Z + ny * C, nr * s); c.push(m[0], m[1], m[2]); g.push(m[3]); } }
    for (let i = 0; i < S; i++) { const q = o + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
  return { P: new Float32Array(P), n: new Float32Array(n), c: new Uint8Array(c), g: new Uint8Array(g), I: new Uint16Array(I), kind: 2, pitch: .30 };
}

const MAKE = { bowl, moon, bell }, SIZE = { bowl: 1, moon: 1.06, bell: 1.02 }, still = matchMedia('(prefers-reduced-motion:reduce)');
let gl, cv, prog, loc, at, raf = 0, nap, last = 0, broken = false; const ready = {}, wait = {}, spin = new Map(), watch = new Map();
function setup() {
  cv = document.createElement('canvas'); cv.width = cv.height = 64; gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  loc = Object.fromEntries(['r', 'f', 'L', 'k'].map(u => [u, gl.getUniformLocation(prog, u)])); at = Object.fromEntries(['p', 'n', 'c', 'g'].map(u => { const a = gl.getAttribLocation(prog, u); gl.enableVertexAttribArray(a); return [u, a]; }));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; for (const k in ready) { delete ready[k]; delete wait[k]; } });
}
const need = kind => wait[kind] ??= (async () => {
  const m = await MAKE[kind](); if (!gl) setup(); const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  let lo = 9, hi = -9, R = 0; for (let i = 0; i < m.P.length; i += 3) { lo = Math.min(lo, m.P[i + 1]); hi = Math.max(hi, m.P[i + 1]); } const mid = (lo + hi) / 2; for (let i = 0; i < m.P.length; i += 3) R = Math.max(R, Math.hypot(m.P[i], m.P[i + 1] - mid, m.P[i + 2]));
  ready[kind] = { b: { p: buf(m.P), n: buf(m.n), c: buf(m.c), g: buf(m.g) }, i: buf(m.I, gl.ELEMENT_ARRAY_BUFFER), len: m.I.length, kind: m.kind || 0, pitch: m.pitch, mid, R, at: m.at }; wake();
})().catch(e => { broken = true; console.warn('3D off', e); document.documentElement.classList.add('noorb'); });

function draw(c, kind, yaw, lit, zoom = 1) {
  const m = ready[kind], d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!m || !w || !h || !gl) return;
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const D = 6, q = Math.min(w, h) / (m.R * SIZE[kind] * 1.03) * zoom, fx = q / w, fy = q / h, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(m.pitch), sp = Math.sin(m.pitch);
  gl.uniform4f(loc.r, cy, sy, cp, sp); gl.uniform4f(loc.f, fx, fy, m.mid, D); gl.uniform1f(loc.k, m.kind); const a = (1 - clamp(lit, 0, 1)) * 2.55; gl.uniform3f(loc.L, -Math.sin(a) - .22, .28, Math.cos(a) + .05);
  for (const [k, s, t, z] of [['p', 3, gl.FLOAT, false], ['n', 3, gl.FLOAT, false], ['c', 3, gl.UNSIGNED_BYTE, true], ['g', 1, gl.UNSIGNED_BYTE, true]]) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b[k]); gl.vertexAttribPointer(at[k], s, t, z, 0, 0); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.len, gl.UNSIGNED_SHORT, 0);
  const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  watch.get(c.dataset.key)?.(([X, Y, Z]) => { Y -= m.mid; const ax = cy * X + sy * Z, az = cy * Z - sy * X, ay = cp * Y - sp * az, z = sp * Y + cp * az, p = D / (D - z); return { x: (ax * fx * p + 1) / 2 * w / d, y: (1 - ay * fy * p) / 2 * h / d }; }, m.at);
}
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
function paint(now, dt) {
  const list = document.querySelectorAll('canvas[data-orb]'), busy = document.querySelector('dialog[open]') || document.body.classList.contains('lock') || document.hidden; let live = false;
  for (const c of list) {
    const key = c.dataset.key || c.dataset.orb, big = 'drag' in c.dataset, s = spin.get(key) || { yaw: big ? 0 : -.5, vel: 0 }, kind = c.dataset.orb; spin.set(key, s); let zoom = 1;
    if (!ready[kind]) { need(kind); continue; } if (!big && s.drawn) continue; if (busy && s.drawn) { live = true; continue; }
    s.seen ??= now; const age = (now - s.seen) / 1000, d = dt; let yaw = s.yaw;
    if (still.matches || !big) yaw = big && kind !== 'bell' ? 0 : -.5;
    else if (big) { if (!s.drag) { s.yaw += s.vel * d; s.vel *= Math.exp(-d * 2.2);  if (Math.abs(s.vel) < .02) s.vel = 0; } const intro = 1 - ease(age / 2.2); yaw = s.yaw - intro * 4.2; if (age < 2.3 || s.drag || s.vel) live = true; zoom *= .82 + .18 * ease(age / .9); }
    draw(c, kind, yaw, c.dataset.lit == null ? .62 : +c.dataset.lit, zoom); s.drawn = kind; c.classList.add('in');
  }
  return live && !still.matches ? busy ? 2 : 1 : 0;
}
function loop(t) { raf = 0; const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t; const k = paint(t, dt); if (k === 1) wake(); else if (k === 2) { clearTimeout(nap); nap = setTimeout(wake, 320); last = 0; } }
const wake = () => { if (!broken) raf ||= requestAnimationFrame(loop); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
/** Call after the page is redrawn. fresh replays the entrance of the large object. */
export function orbs(fresh) { if (broken) return; document.querySelectorAll('canvas[data-orb]').forEach(c => { const s = spin.get(c.dataset.key || c.dataset.orb); if (s) { s.drawn = null; if (fresh && 'drag' in c.dataset) { s.seen = null; s.yaw = 0; s.vel = 0; } } }); last = 0; wake(); }
/** fn(project, anchors) runs each time the object with this key is drawn, for callout lines. */
export const follow = (key, fn) => watch.set(key, fn);
let on; document.addEventListener('pointerdown', e => { const c = e.target.closest?.('canvas[data-drag]'); if (!c) return; const s = spin.get(c.dataset.key); if (!s) return; on = { c, s, x: e.clientX, t: e.timeStamp }; s.drag = true; s.vel = 0; c.setPointerCapture(e.pointerId); });
document.addEventListener('pointermove', e => { if (!on) return; const d = (e.clientX - on.x) * .012; on.s.yaw += d; on.s.vel = d / Math.max(8, e.timeStamp - on.t) * 1000; on.x = e.clientX; on.t = e.timeStamp; wake(); });
const off = () => { if (on) { on.s.drag = false; on = null; } }; document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
