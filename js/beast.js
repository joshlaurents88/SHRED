// Real photographs of animals, moved by bending the picture: jaws open, heads swing, legs stride.
// Each move is a soft region that turns, shifts or grows about a point; the deepest part goes first so parents carry it.
const { sin, cos, PI, max, min, hypot, exp, abs } = Math, rad = PI / 180, ease = (x) => (x = max(0, min(1, x)), x * x * (3 - 2 * x));
const key = (t, ...k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const [a, u] = k[i - 1], [b, v] = k[i]; return u + (v - u) * ease((t - a) / (b - a)); } return k[k.length - 1][1]; };
const wave = (t, p = 0) => sin(2 * PI * (t - p));
// part: a line from a to b, full strength within r, none past R, turning about p
const part = (a, b, r, R, p = a) => ({ a, b, r, R, p });
const BEASTS = {
  tiger: {
    img: ['tiger'], view: [90, -60, 960, 985], dur: 4.6, hit: 1.15,
    parts: [{ jaw: part([410, 585], [410, 640], 95, 185), tongue: part([415, 500], [415, 520], 40, 85), earL: part([215, 90], [215, 90], 60, 120, [240, 150]), earR: part([655, 90], [655, 90], 60, 120, [620, 150]), brow: part([300, 235], [520, 235], 45, 120), head: part([420, 230], [420, 480], 270, 430, [440, 640]), chest: part([500, 800], [600, 700], 200, 520) }],
    move(t) { const w = key(t, [0, 0], [.55, -.35], [.95, 1], [2.15, 1], [2.8, 0]), br = wave(t, 0) * .5, sh = w > .6 ? sin(t * 62) * (w - .6) * 4 : 0;
      return { jaw: [0, 0, -62 + 78 * max(0, w) + br * 4, 1, 1], tongue: [0, 0, -26 + 34 * max(0, w), 1, 1 - .25 * (1 - max(0, w))], earL: [-13 * max(0, w), 0, 0], earR: [15 * max(0, w), 0, 0], brow: [0, 0, 9 * max(0, w), 1, 1 - .07 * max(0, w)], head: [-3.2 * w + sh * .25, sh + 6 * wave(t / 4.6), 15 * w + br * 3, 1 + .105 * w, 1 + .105 * w], chest: [0, 0, 0, 1 + .012 * br + .02 * max(0, w), 1 + .014 * br + .02 * max(0, w)] }; } },
  // Three cut-outs: his body, then each forearm on top, so a fist can leave the chest and land on it again.
  gorilla: {
    img: ['gorilla', 'gorilla-l', 'gorilla-r'], view: [-6, -22, 890, 772], dur: 4.4, hit: .62,
    parts: [{ head: part([425, 120], [420, 260], 110, 190, [430, 330]), chest: part([330, 400], [500, 400], 90, 260), shL: part([150, 290], [240, 250], 60, 150, [290, 290]), shR: part([620, 270], [740, 320], 60, 150, [560, 300]) },
      { fist: part([285, 385], [230, 385], 60, 230, [70, 395]), arm: part([60, 380], [290, 380], 400, 401, [290, 290]) }, { fist: part([430, 385], [520, 385], 70, 330, [815, 395]), arm: part([430, 380], [815, 380], 600, 601, [560, 300]) }],
    move(t, n) {
      // each beat is a slow wind-up and a fast slam; left and right take turns
      const beat = (t, at) => { const q = t - at; return q < -.24 || q > .16 ? 0 : q < -.06 ? ease((q + .24) / .18) : q < 0 ? 1 - ease((q + .06) / .06) : -.22 * sin(PI * q / .16); };
      const L = [.62, 1.02, 1.38, 1.70, 1.98], R = [.82, 1.20, 1.54, 1.84, 2.12], sum = (l) => l.reduce((v, at) => v + beat(t, at), 0), l = sum(L), r = sum(R), on = key(t, [.1, 0], [.5, 1], [2.3, 1], [3.1, 0]), thud = [...L, ...R].reduce((v, at) => v + (t > at ? exp(-(t - at) * 15) : 0), 0), br = wave(t / 2.2) * (1 - on), up = [0, -9 * on + 3 * thud + 3 * br];
      const all = [1.5 * (r - l) * on, 5 * (r - l), up[1], 1 + .05 * on + .006 * br];
      if (n === 1) return { fist: [-15 * l, 0, -30 * max(0, l), 1 - .20 * l, 1 + .16 * max(0, l)], arm: [-4 * l, 0, -5 * l], all };
      if (n === 2) return { fist: [15 * r, 0, -34 * max(0, r), 1 - .20 * r, 1 + .15 * max(0, r)], arm: [4 * r, 0, -5 * r], all };
      return { head: [4 * (r - l) * on + sin(t * 40) * thud * .5, 0, -10 * on + 7 * thud, 1 + .03 * on, 1 + .03 * on], chest: [0, 0, 4 * thud, 1 + .035 * on + .03 * thud + .012 * br, 1 + .02 * on + .012 * br], shL: [-4 * l, 0, -5 * l], shR: [4 * r, 0, -5 * r], all }; } },
  croc: {
    img: ['croc'], view: [170, 30, 860, 950], dur: 4.0, hit: 1.62,
    parts: [{ mouth: part([500, 800], [560, 790], 84, 190, [540, 694]), snout: part([450, 655], [640, 650], 44, 120, [560, 600]), head: part([540, 700], [600, 640], 190, 330, [590, 560]), tail: part([310, 120], [440, 170], 70, 230, [640, 230]), body: part([600, 380], [600, 450], 170, 330, [600, 520]) }],
    move(t) { // jaws drift open, he rears at you, then they slam
      const o = key(t, [0, .55], [.45, .35], [1.2, 1.22], [1.5, 1.22], [1.62, .16], [1.95, .16], [2.35, .9], [2.62, .16], [2.9, .2], [4, .55]), l = key(t, [0, 0], [.5, -.35], [1.3, .55], [1.5, .6], [1.62, 1], [2, .55], [2.35, .5], [2.62, .8], [3.3, 0]), k = [1.62, 2.62].reduce((v, at) => v + (t > at ? exp(-(t - at) * 9) : 0), 0), br = wave(t / 2);
      return { mouth: [0, 0, 0, 1 - .05 * (1 - min(1, o)), .30 + .72 * o], snout: [0, 0, 16 - 26 * o + 6 * k], head: [4.5 * wave(t / 4) * (1 - max(0, l)) + sin(t * 46) * k * 1.6, 10 * wave(t / 4, .1), 34 * l, 1 + .13 * l, 1 + .13 * l], tail: [9 * wave(t / 2, .2) + 10 * k, 0, 0], body: [0, 0, 6 * l, 1 + .014 * br + .03 * l, 1 + .01 * br], all: [0, sin(t * 60) * k * 3, 0, 1 + .02 * max(0, l)] }; } },
  // Head down, two scrapes of the hoof, then he comes at you and throws the horns.
  bull: {
    img: ['bull'], view: [118, -22, 930, 712], dur: 4.1, hit: 2.42, dust: [[505, 600], [690, 590], [790, 580], [1000, 560]],
    puff: (t) => .12 + key(t, [.1, 0], [.4, 1.1], [.6, .4], [.85, 1.2], [1.2, .5], [1.6, 1.7], [3, 1.6], [3.7, .1]), snort: { at: [300, 318], on: [.22, .70, 1.12, 3.35] },
    parts: [{
      ffl: part([612, 520], [685, 585], 26, 46), fnl: part([526, 500], [500, 590], 34, 54), hnl: part([818, 495], [780, 575], 36, 58), hfl: part([962, 455], [995, 555], 34, 60),
      ff: part([600, 480], [680, 585], 30, 62, [572, 430]), fn: part([532, 455], [500, 595], 42, 74, [548, 385]), hn: part([800, 430], [780, 580], 48, 88, [790, 360]), hf: part([930, 400], [995, 555], 44, 84, [880, 330]),
      tail: part([930, 460], [880, 510], 26, 56, [950, 430]), head: part([385, 175], [330, 290], 118, 250, [515, 250]), front: part([480, 250], [500, 330], 130, 330, [660, 330]) }],
    move(t) {
      const go = key(t, [1.12, 0], [1.42, 1], [3.1, 1], [3.7, 0]), g = (t - 1.12) / .40, w = (p) => wave(g, p) * go, f = (p) => max(0, w(p + .25)), paw = key(t, [.08, 0], [.28, 1], [.50, -.8], [.72, 1], [.96, -.9], [1.16, 0]);
      const toss = key(t, [2.2, 0], [2.42, 1], [2.62, .2], [2.86, .9], [3.2, 0]), low = key(t, [0, .25], [.35, .8], [1.1, 1], [2.2, 1.15], [2.42, 0], [2.64, .7], [2.86, 0], [3.4, .3], [4.1, .25]), near = key(t, [0, 0], [1.0, -.7], [2.42, 1], [2.9, .8], [3.9, 0]), sh = sin(t * 66) * exp(-abs(t - 2.46) * 7);
      return { ffl: [38 * f(.5), 0, 0], fnl: [36 * f(0) + 44 * max(0, paw), 0, 0], hnl: [-32 * f(.62), 0, 0], hfl: [-30 * f(.12), 0, 0], ff: [23 * w(.5) + 9 * go, 0, 0], fn: [23 * w(0) + 17 * paw, 0, 0], hn: [20 * w(.62), 0, 0], hf: [19 * w(.12) + 6 * go, 0, 0], tail: [30 * wave(t / .5) * (.35 + .65 * go), 0, 0],
        head: [-20 * low + 21 * toss + 5 * w(.3), -10 * low - 12 * toss, 34 * low - 14 * toss + 9 * w(.3), 1 + .10 * max(0, near), 1 + .10 * max(0, near)], front: [-4 * low + 4.5 * toss - 3 * w(.22), 0, 12 * low - 10 * toss - 6 * w(.22), 1 + .05 * max(0, near), 1 + .05 * max(0, near)], all: [2.6 * w(.1) + sh, -34 * near + sh * 5, -13 * abs(w(.05)) + 5, 1 + .075 * near] }; } },
  // One photo, each leg its own cut-out, one stride over and over: reach, pull the ground under, reach again.
  cheetah: {
    img: ['cheetah-hf', 'cheetah-ff', 'cheetah', 'cheetah-hn', 'cheetah-fn'], view: [96, 62, 836, 480], dur: .56, run: 1, dust: [[300, 508], [470, 510], [720, 500]],
    parts: [{ foot: part([770, 430], [805, 485], 34, 62, [748, 400]), leg: part([600, 300], [800, 480], 400, 401, [650, 285]) },
      { foot: part([210, 445], [150, 505], 34, 66, [248, 402]), leg: part([300, 280], [150, 505], 400, 401, [312, 285]) },
      { tail: part([780, 275], [840, 285], 26, 60, [735, 245]), head: part([250, 160], [240, 220], 82, 160, [345, 205]), back: part([680, 230], [740, 290], 120, 300, [520, 240]) },
      { foot: part([830, 360], [875, 390], 30, 62, [796, 342]), leg: part([680, 250], [870, 385], 400, 401, [692, 255]) },
      { foot: part([262, 450], [258, 505], 28, 60, [275, 405]), leg: part([390, 300], [258, 500], 400, 401, [388, 312]) }],
    move(t, n) { const c = (p) => .5 - .5 * cos(2 * PI * (t - p)), up = (p) => max(0, -sin(2 * PI * (t - p))), fw = (p) => max(0, sin(2 * PI * (t - p))), all = [2.4 * sin(2 * PI * t), 5 * cos(2 * PI * t), -11 * abs(cos(2 * PI * t - .4)) + 4], b = -5 * c(.05);
      if (n === 0) return { foot: [-38 * fw(.04), 0, 0], leg: [-6 + 66 * c(.04), -8 * c(.05), b * 1.5], all };
      if (n === 1) return { foot: [-52 * up(0), 0, 0], leg: [7 - 66 * c(0), 0, 0], all };
      if (n === 3) return { foot: [-40 * fw(.12), 0, 0], leg: [-6 + 74 * c(.12), -10 * c(.05), b * 2], all };
      if (n === 4) return { foot: [-50 * up(.10), 0, 0], leg: [14 - 62 * c(.10), 0, 0], all };
      return { tail: [-12 + 13 * sin(2 * PI * (t - .2)), 0, 0], head: [3 * cos(2 * PI * (t - .1)), 0, 3 * cos(2 * PI * t)], back: [b, 0, 0, 1 - .05 * c(.05), 1], all }; } },
};
const BOX = { tiger: [17, 30, 1006, 891], gorilla: [28, 44, 820, 698], 'gorilla-l': [28, 287, 297, 189], 'gorilla-r': [390, 285, 458, 213], bull: [230, 109, 794, 510], croc: [204, 71, 791, 834], cheetah: [199, 112, 646, 268], 'cheetah-ff': [137, 253, 216, 275], 'cheetah-fn': [229, 289, 190, 224], 'cheetah-hf': [589, 283, 231, 217], 'cheetah-hn': [654, 234, 224, 166] };

const VS = 'attribute vec2 p,u;uniform vec4 v;varying vec2 q;void main(){q=u;gl_Position=vec4((p.x-v.x)/v.z*2.-1.,1.-(p.y-v.y)/v.w*2.,0.,1.);}';
const FS = 'precision mediump float;varying vec2 q;uniform sampler2D s;uniform float a;void main(){gl_FragColor=texture2D(s,q)*a;}';
const VD = 'attribute vec4 p;uniform vec4 v;uniform float k;varying float o;void main(){o=p.w;gl_Position=vec4((p.x-v.x)/v.z*2.-1.,1.-(p.y-v.y)/v.w*2.,0.,1.);gl_PointSize=p.z*k;}';
const FD = 'precision mediump float;varying float o;uniform vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=o*(1.-smoothstep(0.,1.,d));gl_FragColor=vec4(c*a,a);}';
const load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `zoo/live-${n}.webp`; });
const seg = (x, y, { a, b }) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

export const hasBeast = (n) => Object.hasOwn(BEASTS, n);
export async function mountBeast(canvas, name) {
  const B = BEASTS[name], gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' }); if (!B || !gl) return null;
  const imgs = await Promise.all(B.img.map(load));
  const prog = (v, f) => { const p = gl.createProgram(); for (const [k, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, c); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const P = prog(VS, FS), D = B.dust && prog(VD, FD), at = (p, n) => gl.getAttribLocation(p, n), un = (p, n) => gl.getUniformLocation(p, n), pu = { v: un(P, 'v'), a: un(P, 'a') }, du = D && { v: un(D, 'v'), k: un(D, 'k'), c: un(D, 'c') };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const layers = imgs.map((im, n) => {
    const [x0, y0, w, h] = BOX[B.img[n]], parts = Object.entries(B.parts[n]), st = 15, nx = Math.ceil(w / st), ny = Math.ceil(h / st), N = (nx + 1) * (ny + 1), rest = new Float32Array(N * 2), uv = new Float32Array(N * 2), W = parts.map(() => new Float32Array(N)), ix = [];
    for (let j = 0, i = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) { const x = x0 + w * k / nx, y = y0 + h * j / ny; rest[2 * i] = x; rest[2 * i + 1] = y; uv[2 * i] = k / nx; uv[2 * i + 1] = j / ny; parts.forEach(([, q], m) => { W[m][i] = ease((q.R - seg(x, y, q)) / (q.R - q.r)); }); if (k < nx && j < ny) ix.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1); }
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const buf = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
    return { parts, rest, W, pos: new Float32Array(N * 2), n: ix.length, tx, c: [B.view[0] + B.view[2] / 2, B.view[1] + B.view[3] * .62], bp: buf(gl.ARRAY_BUFFER, new Float32Array(N * 2), gl.DYNAMIC_DRAW), bu: buf(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW), bi: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW) };
  });
  const bend = (L, m) => {
    L.pos.set(L.rest); const { pos, rest } = L, N = pos.length / 2;
    L.parts.forEach(([k, q], j) => { const v = m[k]; if (!v) return; const a = v[0] * rad, sx = v[3] ?? 1, sy = v[4] ?? 1, [px, py] = q.p, w = L.W[j]; for (let i = 0; i < N; i++) { const o = w[i]; if (!o) continue; const c = cos(a * o), s = sin(a * o), x = (pos[2 * i] - px) * (1 + (sx - 1) * o), y = (pos[2 * i + 1] - py) * (1 + (sy - 1) * o); pos[2 * i] = px + x * c - y * s + v[1] * o; pos[2 * i + 1] = py + x * s + y * c + v[2] * o; } });
    const g = m.all; if (!g) return; const z = g[3] ?? 1, c = cos(g[0] * rad) * z, s = sin(g[0] * rad) * z; for (let i = 0; i < N; i++) { const x = pos[2 * i] - L.c[0], y = pos[2 * i + 1] - L.c[1]; pos[2 * i] = L.c[0] + x * c - y * s + g[1]; pos[2 * i + 1] = L.c[1] + x * s + y * c + g[2]; }
  };
  const lp = at(P, 'p'), lu = at(P, 'u'), nose = B.snort ? (({ rest }, [X, Y]) => { let b = 0, d = 1e9; for (let i = 0; i < rest.length / 2; i++) { const e = hypot(rest[2 * i] - X, rest[2 * i + 1] - Y); if (e < d) { d = e; b = i; } } return b; })(layers[0], B.snort.at) : -1;
  const db = D && gl.createBuffer(), dn = 46, dd = new Float32Array(dn * 4), rnd = (i) => { const x = sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  const dots = (n, c, x, y, W, H, k) => { gl.useProgram(D); gl.uniform4f(du.v, x, y, W, H); gl.uniform1f(du.k, 1 / k); gl.uniform3f(du.c, ...c); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, dd.subarray(0, n * 4), gl.DYNAMIC_DRAW); const l = at(D, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, n); };
  const draw = (t) => {
    const r = min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r) || canvas.width, h = Math.round(canvas.clientHeight * r) || canvas.height; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // whole view fits, standing on the bottom edge
    let [x, y, vw, vh] = B.view; const k = max(vw / w, vh / h), W = k * w, H = k * h; x -= (W - vw) / 2; y -= H - vh; const u = B.run ? (t / B.dur) % 1 : t % B.dur;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    if (D) { const p = B.puff ? B.puff(u) : 1; for (let i = 0; i < dn; i++) { const life = .5 + rnd(i) * .5, q = ((t / life) + rnd(i + 90)) % 1, s = B.dust[i % B.dust.length]; dd.set([s[0] + (q * 330 + 10) * (.5 + rnd(i + 30)), s[1] - q * 120 * rnd(i + 60) + 6, 26 + 130 * q * (.4 + rnd(i + 7)), min(.5, .26 * p) * (1 - q) * min(1, q * 7) * (.4 + .6 * rnd(i + 12))], i * 4); } dots(dn, [.74, .62, .49], x, y, W, H, k); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    layers.forEach((L, n) => { bend(L, B.move(u, n)); gl.useProgram(P); gl.uniform4f(pu.v, x, y, W, H); gl.uniform1f(pu.a, 1); gl.bindTexture(gl.TEXTURE_2D, L.tx); gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(lu); gl.bindBuffer(gl.ARRAY_BUFFER, L.bp); gl.bufferData(gl.ARRAY_BUFFER, L.pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, L.bu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.bi); gl.drawElements(gl.TRIANGLES, L.n, gl.UNSIGNED_SHORT, 0); });
    if (nose >= 0) { const X = layers[0].pos[2 * nose], Y = layers[0].pos[2 * nose + 1]; let n = 0; for (const on of B.snort.on) for (let i = 0; i < 9 && n < dn; i++) { const q = (u - on - rnd(i) * .12) / (.5 + .3 * rnd(i + 20)); if (q <= 0 || q >= 1) continue; const d = 1 - (1 - q) * (1 - q); dd.set([X - d * (70 + 80 * rnd(i + 40)), Y + d * (10 + 60 * rnd(i + 50)), 16 + 85 * d, .24 * (1 - q)], n++ * 4); } if (n) dots(n, [.86, .87, .90], x, y, W, H, k); }
  };
  return { draw, dur: B.dur, hit: B.hit, run: !!B.run, free: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}

// ---- the one on the page ----
const still = matchMedia('(prefers-reduced-motion:reduce)'), SHOW = 45;   // seconds of movement, then it holds still until tapped
let live, raf = 0, nap = 0, scrolled = -1e3;
addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
const wake = () => { raf ||= requestAnimationFrame(loop); };
function loop(now) {
  raf = 0; const L = live; if (!L?.go || document.hidden) return; if (!L.cv.isConnected) return;
  const b = L.cv.getBoundingClientRect(), top = L.cv.closest('dialog'), over = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (b.bottom < 40 || b.top > innerHeight || (top ? over !== top : over || document.body.classList.contains('lock'))) { L.last = 0; clearTimeout(nap); nap = setTimeout(wake, 300); return; }
  if (now - scrolled < 160) { L.last = 0; return wake(); }
  if (L.last && now - L.last < 30) return wake();
  const was = L.t; L.t += L.last ? min(.06, (now - L.last) / 1000) : 0; L.last = now;
  const hit = L.m.hit; if (hit && was % L.m.dur < hit && L.t % L.m.dur >= hit) L.on?.();
  if (L.t > SHOW && (L.m.run || L.t % L.m.dur < was % L.m.dur)) { L.t = 0; L.go = false; }
  L.m.draw(L.t); L.cv.closest('.arena')?.classList.toggle('go', L.go); if (L.go) wake();
}
/** Puts an animal into el and sets it off. A redraw of the page carries on where it was. on() runs at each roar or snap. */
export async function beast(el, name, on) {
  if (!el || !hasBeast(name)) return false;
  if (live?.name === name && live.m) { live.on = on; if (live.cv.parentNode !== el) el.prepend(live.cv); if (!still.matches && !live.done) live.go = live.go || live.t > 0; live.m.draw(still.matches ? live.m.hit || 0 : live.t); wake(); return true; }
  live?.m?.free(); live?.cv.remove();
  const cv = document.createElement('canvas'), mine = live = { name, cv, on, t: 0, last: 0, go: false }; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
  try { mine.m = await mountBeast(cv, name); } catch (e) { console.warn('animal off', e); }
  if (live !== mine) { mine.m?.free(); return true; }
  if (!mine.m) { live = null; cv.remove(); el.classList.add('flat'); return false; }
  mine.m.draw(still.matches ? mine.m.hit || 0 : 0); el.classList.add('in'); mine.go = !still.matches; wake(); return true;
}
export const beastGo = () => { if (live?.m && !still.matches) { live.t = 0; live.go = true; live.last = 0; wake(); } };
export const beastNow = () => ({ name: live?.name, go: !!live?.go, t: live?.t || 0 });
