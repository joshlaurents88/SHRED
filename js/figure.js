// The statue: one WebGL canvas that moves between pages. Muscles glow from a level map (0 to 1).
// It makes a short turn when shown, then rests: nothing is drawn until you touch it. Drag to turn it.
// In an exercise sheet the same statue performs the lift.
import { $, clamp } from './util.js';
import { solve, gear, poseAt, moveOf, HERO, ALSO } from './rig.js';

const VS = `attribute vec3 p;attribute vec3 n;attribute vec2 u;attribute vec4 j;attribute vec4 w;attribute vec2 m;attribute vec3 l;
uniform vec4 B[72];uniform mat4 mv;uniform vec4 pr;uniform float k;varying vec3 R0;varying vec3 R1;varying vec3 R2;varying vec3 N;varying vec4 E;varying vec3 O;varying vec4 U;varying float K;
void main(){ivec4 q=ivec4(j*3.+.5);vec4 a=B[q.x]*w.x+B[q.y]*w.y+B[q.z]*w.z+B[q.w]*w.w,b=B[q.x+1]*w.x+B[q.y+1]*w.y+B[q.z+1]*w.z+B[q.w+1]*w.w,c=B[q.x+2]*w.x+B[q.y+2]*w.y+B[q.z+2]*w.z+B[q.w+2]*w.w;
vec4 h=vec4(p,1.);vec3 s=vec3(dot(a,h),dot(b,h),dot(c,h));vec4 e=mv*vec4(s,1.);R0=a.xyz;R1=b.xyz;R2=c.xyz;N=n;O=p;E=vec4(e.xyz,mix(m.x,m.y,k));U=vec4(u,l.xy);K=l.z*255.;
gl_Position=vec4(e.x*pr.x,e.y*pr.y,-e.z*1.02-.2,-e.z);}`;
const FS = `precision highp float;varying vec3 R0;varying vec3 R1;varying vec3 R2;varying vec3 N;varying vec4 E;varying vec3 O;varying vec4 U;varying float K;
uniform sampler2D tn;uniform sampler2D tl;uniform mat4 mv;uniform float fade;uniform float foot;uniform float baked;uniform vec3 hot;
float sp(vec3 n,vec3 l,vec3 v,float g){return pow(max(dot(n,normalize(l+v)),0.),g);}
void main(){float fd=fade*smoothstep(0.,1.,(gl_FragCoord.y+1.)/foot);vec3 o=N;vec2 L=U.zw;if(K<.5){o=texture2D(tn,U.xy).xyz*2.-1.;L=texture2D(tl,U.xy).xy;}
 vec3 wn=normalize(vec3(dot(R0,o),dot(R1,o),dot(R2,o))),n=normalize(mat3(mv)*wn),v=normalize(-E.xyz);float f=1.-max(dot(n,v),0.),ao=L.y*L.y;
 if(K<.5)ao=mix(ao,max(ao,.72),step(baked,.5)*step(abs(O.x),.32)*smoothstep(-.24,-.12,O.y)*smoothstep(.24,.14,O.y));   // skin the cloth shades at rest is not dark once he moves
 if(K>2.5){float d=max(wn.y,0.)*.55+max(dot(n,normalize(vec3(-.5,.6,.6))),0.)*.5;vec3 g=mix(vec3(.030,.032,.036),vec3(.34,.35,.37),K-3.);g=g*(.25+d*1.5)+(sp(n,normalize(vec3(-.4,.9,.3)),v,28.)*.55+pow(f,3.)*.30)*(.35+.65*(K-3.));g=1.-exp(-g*1.5);gl_FragColor=vec4(pow(g,vec3(.85)),1.)*fd;return;}
 float up=clamp(wn.y*.6+.4,0.,1.),live=up*up*ao*.95,top=mix(live,L.x*L.x,baked);
 vec3 kl=normalize(vec3(-.55,.62,.62)),rl=normalize(vec3(-1.,.15,-.65)),rr=normalize(vec3(1.,.3,-.55));
 float key=max(dot(n,kl),0.),l=max(dot(n,rl),0.),r=max(dot(n,rr),0.);
 vec3 q=O*vec3(5.,3.4,5.);float vein=abs(sin(q.x+1.7*sin(q.y*1.3+q.z)+.9*sin(q.z*2.3-q.x*1.9)));vein=smoothstep(.0,.16,vein);
 vec3 a=mix(vec3(.66,.63,.60),vec3(.90,.875,.83),.55+.45*vein);if(K>1.5)a*=O.y>.5?vec3(.27,.25,.24):vec3(.97,.95,.92);   // hair in a darker stone
 float d=top*1.30+key*key*.62*(.2+.8*ao)*(.35+.65*sqrt(top))+.04*ao;
 d+=smoothstep(.70,.80,O.y)*ao*(.07+.42*max(dot(n,normalize(vec3(-.45,.45,.8))),0.));   // a little more light on the face
 vec3 c=a*d*mix(vec3(1.02,.99,.95),vec3(1.),clamp(d,0.,1.));
 c+=vec3(.66,.76,.92)*(pow(l,1.6)*.20+pow(r,1.6)*.30)*(.10+.90*f*f)*(.4+.6*ao);
 c+=vec3(1.,.97,.92)*(sp(n,normalize(vec3(-.1,1.,.35)),v,26.)*.20*top+sp(n,kl,v,40.)*.08*ao);
 float g=smoothstep(.06,.72,E.w)*(K>1.5?.55:1.),s=clamp(d*1.05+.16*ao+.10*f,0.,1.2);
 vec3 em=mix(hot*vec3(.34,.16,.12),hot,smoothstep(.02,.55,s));em=mix(em,vec3(1.,.70,.40),smoothstep(.55,1.2,s)*.62);
 em=em*(.12+.98*s)+vec3(1.,.86,.66)*sp(n,normalize(vec3(-.1,1.,.35)),v,24.)*.30*top;c=mix(c,em,g*.93);
 c=1.-exp(-c*1.55);gl_FragColor=vec4(pow(c,vec3(.88)),1.)*fd;}`;

const anchors = {}, still = matchMedia('(prefers-reduced-motion:reduce)');
let nap, onPaint, gl, cv, prog, loc, at, mesh, masks, names, rig, count, buf, gearBuf, cur, from, mixT = 1, yaw = -.45, vel = 0, spin = 0, drag = false, host, raf, lastT = 0, view = [0, 1], shown = 0, ready, failed;
let foot = 0, lastKey = '', hold = null, move = null, pivot = 0, clockT = 0, stand, half = 1;

const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('texture ' + src)); i.src = new URL(src, import.meta.url); });
async function load() {
  const [m, tn, tl] = await Promise.all([import('../vendor/statue.js'), image('../vendor/statue-n.jpg'), image('../vendor/statue-l.jpg')]), { N, T } = m; names = m.MUSCLES; rig = m.RIG;
  const z = Uint8Array.from(atob(m.default), c => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let o = 0; const ints = (n, A) => { const a = new A(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + (b[o + i] | b[o + n + i] << 8)) & 65535; a[i] = v; } o += n * 2; return a; }, weave = (c, n = N) => { const a = new Uint8Array(n * c); for (let q = 0; q < c; q++) for (let i = 0; i < n; i++) a[i * c + q] = b[o + q * n + i]; o += c * n; return a; };
  const xyz = [ints(N, Int16Array), ints(N, Int16Array), ints(N, Int16Array)], uvs = [ints(N, Uint16Array), ints(N, Uint16Array)], idx = ints(T * 3, Uint16Array), P = new Float32Array(N * 3), uv = new Uint16Array(N * 2), n = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { for (let q = 0; q < 3; q++) P[i * 3 + q] = xyz[q][i] / 30000; uv[i * 2] = uvs[0][i]; uv[i * 2 + 1] = uvs[1][i]; }
  const j = weave(4), w = weave(4), l = weave(3); masks = names.map(() => b.subarray(o, o += N)); count = idx.length;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, c, d] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], wx = P[d] - P[a], wy = P[d + 1] - P[a + 1], wz = P[d + 2] - P[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [a, c, d]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) { const s = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= s; n[i + 1] /= s; n[i + 2] /= s; }
  stand = solve(rig, HERO);
  const put = (i, v, wt) => [0, 1, 2].map(r => { let s = 0; for (let q = 0; q < 4; q++) { const B = j[i * 4 + q] * 12 + r * 4; s += w[i * 4 + q] / 255 * (stand.M[B] * v[0] + stand.M[B + 1] * v[1] + stand.M[B + 2] * v[2] + stand.M[B + 3] * wt); } return s; });
  // One anchor per muscle and side, for callout lines: the lit point nearest the middle of the muscle.
  masks.forEach((m, k) => { anchors[names[k]] = [-1, 1].map(side => { let sum = 0, c = [0, 0, 0], best = 1e9, pick = 0; for (let i = 0; i < N; i++) if (m[i] > 150 && P[i * 3] * side > 0) { sum += m[i]; for (let q = 0; q < 3; q++) c[q] += P[i * 3 + q] * m[i]; } for (let i = 0; i < N; i++) if (m[i] > 150 && P[i * 3] * side > 0) { const d = Math.hypot(P[i * 3] - c[0] / sum, P[i * 3 + 1] - c[1] / sum, P[i * 3 + 2] - c[2] / sum); if (d < best) { best = d; pick = i; } } return [...put(pick, P.subarray(pick * 3, pick * 3 + 3), 1), ...put(pick, n.subarray(pick * 3, pick * 3 + 3), 0)]; }); });
  mesh = { N, P, n, idx, uv, j, w, l, tn, tl }; cur = new Float32Array(N); from = new Float32Array(N);
}
const LAYOUT = { p: [3], n: [3], u: [2, 'UNSIGNED_SHORT', true], j: [4, 'UNSIGNED_BYTE'], w: [4, 'UNSIGNED_BYTE', true], m: [2], l: [3, 'UNSIGNED_BYTE', true] };
const store = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
const bind = set => { for (const k in LAYOUT) { const [s, t = 'FLOAT', nz = false] = LAYOUT[k]; gl.bindBuffer(gl.ARRAY_BUFFER, set[k]); gl.vertexAttribPointer(at[k], s, gl[t], nz, 0, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, set.idx); };
function setup() {
  cv = document.createElement('canvas'); cv.className = 'fig-canvas'; cv.setAttribute('aria-hidden', 'true');
  gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  loc = Object.fromEntries(['mv', 'pr', 'k', 'fade', 'foot', 'B', 'tn', 'tl', 'baked', 'hot'].map(u => [u, gl.getUniformLocation(prog, u)]));
  at = Object.fromEntries(Object.keys(LAYOUT).map(k => { const a = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(a); return [k, a]; }));
  buf = { p: store(mesh.P), n: store(mesh.n), u: store(mesh.uv), j: store(mesh.j), w: store(mesh.w), l: store(mesh.l), m: store(new Float32Array(mesh.N * 2), gl.DYNAMIC_DRAW), idx: gl.createBuffer() };
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
  gearBuf = Object.fromEntries([...Object.keys(LAYOUT), 'idx'].map(k => [k, gl.createBuffer()]));
  ['tn', 'tl'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, mesh[k]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.uniform1i(loc[k], i); });
  gl.uniform3f(loc.hot, 1.0, .40, .13); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; ready = null; lastKey = ''; });
  let px = 0, pt = 0;
  cv.addEventListener('pointerdown', e => { drag = true; px = e.clientX; pt = e.timeStamp; vel = spin = 0; cv.setPointerCapture(e.pointerId); wake(); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const d = (e.clientX - px) * .011; yaw += d; vel = d / Math.max(8, e.timeStamp - pt) * 1000; px = e.clientX; pt = e.timeStamp; wake(); });
  const up = () => { drag = false; wake(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('click', e => e.stopPropagation());
}

/** Rods become 14 sided cylinders, boxes stay boxes. Tone 0 is black rubber, 1 is steel. */
function drawGear({ rods, boxes }) {
  const p = [], n = [], l = [], ix = [], add = (v, m, t) => { p.push(...v); n.push(...m); l.push(3 + t); return p.length / 3 - 1; }, S = 14;
  for (const [a, b, r, t] of rods) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= L;
    const h = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = [h[1] * d[2] - h[2] * d[1], h[2] * d[0] - h[0] * d[2], h[0] * d[1] - h[1] * d[0]], xl = Math.hypot(...x); x.forEach((_, i) => x[i] /= xl); const y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
    const o = p.length / 3; for (let i = 0; i <= S; i++) { const c = Math.cos(i / S * 6.2832), s = Math.sin(i / S * 6.2832), m = x.map((v, q) => v * c + y[q] * s); for (const e of [a, b]) add(e.map((v, q) => v + m[q] * r), m, t); }
    for (let i = 0; i < S; i++) { const q = o + i * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    for (const [e, m] of [[a, d.map(v => -v)], [b, d]]) { const c = add(e, m, t); for (let i = 0; i <= S; i++) { const cc = Math.cos(i / S * 6.2832), s = Math.sin(i / S * 6.2832); add(e.map((v, q) => v + (x[q] * cc + y[q] * s) * r), m, t); if (i) ix.push(c, c + i, c + i + 1); } }
  }
  for (const [c, h, tilt, t] of boxes) {
    const C = Math.cos(tilt * Math.PI / 180), s = Math.sin(tilt * Math.PI / 180), rot = v => [v[0], v[1] * C - v[2] * s, v[1] * s + v[2] * C];
    for (let a = 0; a < 3; a++) for (const g of [1, -1]) { const u = (a + 1) % 3, w = (a + 2) % 3, m = [0, 0, 0]; m[a] = g; const o = p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = [0, 0, 0]; v[a] = g * h[a]; v[u] = i * h[u]; v[w] = j * h[w]; add(rot(v).map((x, q) => x + c[q]), rot(m), t); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  }
  const N = p.length / 3; if (!N) return; const j = new Uint8Array(N * 4).fill(23), w = new Uint8Array(N * 4), L = new Uint8Array(N * 3); for (let i = 0; i < N; i++) { w[i * 4] = 255; L[i * 3 + 2] = l[i]; }
  const data = { p: new Float32Array(p), n: new Float32Array(n), u: new Uint16Array(N * 2), j, w, m: new Float32Array(N * 2), l: L };
  for (const k in data) { gl.bindBuffer(gl.ARRAY_BUFFER, gearBuf[k]); gl.bufferData(gl.ARRAY_BUFFER, data[k], gl.DYNAMIC_DRAW); }
  bind(gearBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
}
// One rep: lift, squeeze, lower slowly, breathe.
const REP = [1.05, .45, 1.75, .35], CYCLE = REP.reduce((a, b) => a + b), ez = t => t * t * (3 - 2 * t);
export const repAt = s => { let t = s % CYCLE; if (t < REP[0]) return [ez(t / REP[0]), 'Lift']; t -= REP[0]; if (t < REP[1]) return [1, 'Squeeze']; t -= REP[1]; if (t < REP[2]) return [1 - ez(t / REP[2]), 'Lower']; return [0, 'Reset']; };

function paint() {
  const d = Math.min(reel && slow ? 1 : 2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  let S = stand, pose = null, kit; if (reel && move && !drag) advance(); if (move) { const [t, phase] = hold != null ? [hold, 'Squeeze'] : still.matches ? [1, 'Squeeze'] : repAt(clockT); pose = poseAt(move.id, t); S = solve(rig, pose); kit = gear(pose, S.X); move.tell?.(t, phase); mixT = .25 + .75 * t; }
  const [cy, hh] = view; half = hh; const D = 7, f = D / half, c = Math.cos(yaw), s = Math.sin(yaw), t = move ? .12 : .035, ct = Math.cos(t), st = Math.sin(t);
  gl.uniformMatrix4fv(loc.mv, false, [c, st * s, -ct * s, 0, 0, ct, st, 0, s, -st * c, ct * c, 0, -s * pivot, -cy + st * c * pivot, -D - ct * c * pivot, 1]);
  const B = new Float32Array(288); B.set(S.M); B.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 276); gl.uniform4fv(loc.B, B);
  gl.uniform4f(loc.pr, f * h / w, f, 0, 0); gl.uniform1f(loc.k, mixT); gl.uniform1f(loc.fade, shown); gl.uniform1f(loc.foot, 1 + h * foot); gl.uniform1f(loc.baked, move ? .12 : 1);
  bind(buf); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); if (kit) drawGear(kit);
  // Screen spot of a muscle on whichever side of the body sits further left. Visibility runs 0 to 1.
  onPaint?.(k => { const o = (anchors[ALIAS[k] || k] || []).map(([x, y, z, a, , b]) => { const X = c * x + s * z, Z = -ct * s * x + ct * c * z - D + st * (y - cy); return { x: (X * f * h / w / -Z + 1) / 2 * w / d, y: (1 - (y - cy) * f / -Z) / 2 * h / d, v: clamp((-s * a + c * b) * 3 - .2, 0, 1) * shown }; }).filter(q => q.v > 0).sort((a, b) => a.x - b.x); return o[0]; });
}
function loop(t) {
  raf = 0; if (!host?.isConnected || document.hidden || !gl) return;
  // Nothing to draw while a sheet, a workout or a scroll hides the statue. Look again shortly.
  const b = host.getBoundingClientRect(), top = host.closest('dialog'), over = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (shown === 1 && (b.bottom < 40 || b.top > innerHeight || (top ? over !== top : over || document.body.classList.contains('lock')))) { clearTimeout(nap); nap = setTimeout(wake, 300); lastT = 0; return; }
  if (reel && !drag && t - scrolled < 160) { lastT = 0; return wake(); }   // scrolling gets the whole phone
  if (reel && lastT && !drag && t - lastT < 30) return wake();   // 30 frames a second is plenty here and easy on the battery
  if (reel && lastT && !drag && !reel.pause) { gap += (Math.min(200, t - lastT) - gap) * .08; if (gap > 55) slow = true; }
  const dt = Math.min(.05, lastT ? (t - lastT) / 1000 : .016); lastT = t;
  if (!drag) { if (spin > 0) { const v = move ? Math.min(1, spin * 1.2) : Math.max(.12, spin * 2.6); yaw += v * dt; spin -= v * dt; if (spin < .004) spin = 0; } yaw += vel * dt; vel *= Math.exp(-dt * 2.6); if (Math.abs(vel) < .01) vel = 0; }
  if (move) { if (!reel?.pause) clockT += dt; } else mixT = Math.min(1, mixT + dt / .7);
  const out = reel && !reel.pause && !still.matches && reel.list.length > 1 && clockT > CYCLE * REPS - .25; shown = out ? Math.max(0, shown - dt / .25) : Math.min(1, shown + dt / .35); paint();
  if (move && !still.matches && !reel?.pause || spin || vel || drag || mixT < 1 || shown < 1) wake();
}
const wake = () => { raf ||= requestAnimationFrame(loop); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

function light(levels) {
  const sig = JSON.stringify(levels); if (!move && sig === lastKey) return; lastKey = move ? '' : sig;
  const next = new Float32Array(mesh.N), e = mixT < 1 ? mixT : 1;
  names.forEach((k, i) => { const v = clamp(levels[k] || 0, 0, 1); if (v) for (let j = 0, m = masks[i]; j < next.length; j++) next[j] = Math.max(next[j], m[j] / 255 * v); });
  if (!move && next.every((v, i) => v === cur[i])) return;
  const b = new Float32Array(mesh.N * 2); for (let i = 0; i < next.length; i++) { from[i] += (cur[i] - from[i]) * e; if (move) from[i] = 0; b[i * 2] = from[i]; b[i * 2 + 1] = next[i]; }
  cur = next; mixT = still.matches ? 1 : 0; gl.bindBuffer(gl.ARRAY_BUFFER, buf.m); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW);
}
const BACK = ['Lats', 'Upper back', 'Rear delts', 'Triceps', 'Hamstrings', 'Glutes', 'Calves'];
const ALIAS = { Traps: 'Upper back', Shoulders: 'Side delts', Back: 'Lats', Core: 'Abs' };
async function show(el) {
  const was = host; host = el; if (!el || failed) return;
  try { await (ready ??= load().then(setup)); } catch (e) { failed = true; console.warn('figure off', e); }
  if (failed) { el.classList.add('nofig'); return; }
  if (host !== el || !el.isConnected) return; if (cv.parentNode !== el) el.prepend(cv);
  return { was };
}

/** Puts the statue into el. levels: {muscle: 0..1}. crop: [centre, half height] in body units (the body runs -1 to 1). */
export async function mount(el, levels, crop = [0, 1.06], fresh, paintFn) {
  reel = null; onPaint = paintFn; const ok = await show(el); if (!ok) return; const from = move; move = null; pivot = 0; view = crop; foot = +el.dataset.foot || 0; if (from) { cur.fill(0); mixT = 1; lastKey = ''; }
  const l = {}; for (const k in levels) l[ALIAS[k] || k] = Math.max(l[ALIAS[k] || k] || 0, levels[k]); light(l);
  if (fresh || from || !ok.was) {
    const back = BACK.reduce((a, k) => a + (l[k] || 0), 0), all = Object.values(l).reduce((a, v) => a + v, 0) || 1, end = el.dataset.front ? 0 : back / all > .62 ? Math.PI - .5 : -.42;
    if (still.matches || from || el.dataset.front) { yaw = end; spin = vel = 0; shown = 1; } else { shown = 0; vel = 0; spin = 1.9; yaw = end - 1.9; }
  }
  lastT = 0; paint(); wake();
}
/** Frames a whole rep: turn around its middle, and fit the widest reach. */
function frameUp(id, el) {
  let y0 = 9, y1 = -9, z0 = 9, z1 = -9, x = 0; for (const t of [0, .5, 1]) { const { X } = solve(rig, poseAt(id, t)); for (const k in X) { const p = X[k], top = k === 'head' ? .2 : .06; y0 = Math.min(y0, p[1] - .06); y1 = Math.max(y1, p[1] + top); z0 = Math.min(z0, p[2] - .08); z1 = Math.max(z1, p[2] + .08); x = Math.max(x, Math.abs(p[0]) + .1); } }
  const r = Math.min(Math.hypot(x * .8, (z1 - z0) / 2 * .95), .98), a = (el.clientWidth || 1) / (el.clientHeight || 1); pivot = (z0 + z1) / 2; view = [(y0 + y1) / 2, Math.max((y1 - y0) / 2 * 1.06, r / a) * 1.04];
}
/** The statue performs an exercise in el. tell(amount, phase) runs on every frame. */
export async function perform(el, id, muscle, tell) {
  const mv = moveOf(id); if (!mv) { el.classList.add('nofig'); return; }
  reel = null; onPaint = null; if (!await show(el)) return;
  foot = 0; move = { id, tell }; clockT = 0; frameUp(id, el); yaw = mv.yaw - (still.matches ? 0 : .5); spin = still.matches ? 0 : .5; vel = 0; shown = still.matches ? 1 : 0;
  const m = ALIAS[muscle] || muscle, l = { [m]: 1 }; for (const k of ALSO[id] || []) if (k !== m) l[k] = .42; light(l); lastT = 0; paint(); wake();
}
// ---- a reel: one lift after another ----
let slow = false, gap = 33, scrolled = -1e3;
addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
let reel;
const REPS = 2;
function playOne(i) {
  const q = reel.list[i], mv = moveOf(q.id); reel.i = i; reel.t0 = clockT = 0; move = { id: q.id, tell: reel.tell }; frameUp(q.id, host);
  yaw = mv.yaw - (still.matches ? 0 : .7); spin = still.matches ? 0 : .7; vel = 0; shown = still.matches ? 1 : 0;
  const m = ALIAS[q.muscle] || q.muscle, l = { [m]: 1 }; for (const k of ALSO[q.id] || []) if (k !== m) l[k] = .42; light(l); reel.on?.(i);
}
const advance = () => { if (!still.matches && reel.list.length > 1 && clockT >= CYCLE * REPS) { if (reel.i + 1 === reel.list.length) reel.pause = true; playOne((reel.i + 1) % reel.list.length); if (reel.pause) { spin = 0; yaw = moveOf(reel.list[0].id).yaw; shown = 1; reel.on?.(0); } } };   // one pass through the day, then it rests
/** The statue works through a list of lifts, two reps each. on(i) runs when a new one starts. A redraw of the page carries on where it was. */
export async function playReel(el, list, on, i = 0) {
  list = list.filter(q => moveOf(q.id)); if (!list.length) return false; const key = list.map(q => q.id).join(), was = reel?.key === key && reel;
  onPaint = null; const mine = reel = { key, list, on, i: 0, pause: was ? was.pause : false }; if (!await show(el)) return false; if (reel !== mine) return true;
  foot = 0; if (was && move) { reel.i = was.i; on?.(was.i); } else playOne(Math.min(i, list.length - 1)); lastT = 0; paint(); wake(); return true;
}
/** Jumps to one lift of the running reel. */
export const reelTo = i => { if (reel && reel.list[i] && host?.isConnected) { reel.pause = false; playOne(i); lastT = 0; paint(); wake(); } };
/** Stops or carries on. Returns whether it is now paused. */
export const reelPause = () => { if (!reel) return true; reel.pause = !reel.pause; if (!reel.pause) { lastT = 0; wake(); } return reel.pause; };
export const reelNow = () => ({ i: reel?.i || 0, pause: !!reel?.pause || still.matches });
/** Starts reading the statue before the page needs it. */
export const warm = () => { if (!failed) (ready ??= load().then(setup)).catch(() => {}); };
export const muscles = () => names;
/** Freezes a rep at one point, for still pictures. */
export const freeze = t => { hold = t; paint(); };
