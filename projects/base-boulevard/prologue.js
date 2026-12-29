// The opening: where the plot is in Tabuk, then his three ideas sketched one after the other on the same plot; the third becomes the plan sheet.
// Drawn in 2D on the same paper and in the same metres as the model, so it lands exactly on the plan.
import { mark, BOX } from './logo.js';
import { MAP } from './map.js';
import { P1, P2 } from './building.js';

export const PRE = 3.1; // the prologue runs from p = -PRE to 0
const INK = '#1b1d22', RED = '#d86f43', PAPER = '#fafaf8', PIN = [39.33, 14.62]; // the map pin, on the sheet
const SHD = '#1c1e23'; // shadow pen: dark on both looks
const TH = { paper: PAPER, ink: INK, coal: '#17181a', wadi: '#aebfae', halo: 1 }, tint = c => c === INK ? TH.ink : c === PAPER ? TH.paper : c === '#17181a' ? TH.coal : c;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, s5 = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- map ----------
const TURN = 29 * Math.PI / 180, geo = (la, lo) => { const E = (lo - 36.536756149) * 111319.49 * Math.cos(28.43 * Math.PI / 180), N = (la - 28.432553426) * 110800, A = 61 * Math.PI / 180; return [E * Math.sin(A) + N * Math.cos(A) + PIN[0], -E * Math.cos(A) + N * Math.sin(A) + PIN[1]]; };
const unit = { city: 10, area: 2, near: .5 }, paths = {};
for (const k in MAP) { paths[k] = {}; for (const c in MAP[k]) { const P = new Path2D(), u = unit[k]; for (const l of MAP[k][c]) { let x = l[0], y = l[1]; P.moveTo(x * u + PIN[0], y * u + PIN[1]); for (let i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; P.lineTo(x * u + PIN[0], y * u + PIN[1]); } } paths[k][c] = P; } }
const CITY = geo(28.402, 36.565);

// ---------- pencil strokes ----------
// a stroke is a list of points in metres; each point also carries a hand wobble that can be taken away
const groups = {}; let G;
const group = n => { G = groups[n] = { s: [], len: 0 }; };
const put = (pts, o = {}) => { const st = { w: 1, a: .9, c: INK, ...o, p: [], n: [] }; let L = 0; const step = o.step || .55, amp = o.amp ?? .13;
  const f1 = rnd() * 9, f2 = rnd() * 9; let q = pts[0]; const add = (x, y) => { st.p.push(x, y); const t = L; st.n.push(amp * (Math.sin(t * .27 + f1) + .3 * Math.sin(t * 1.1 + f2)), amp * (Math.cos(t * .23 + f2) + .3 * Math.sin(t * .95 + f1))); };
  add(...q); for (let i = 1; i < pts.length; i++) { const r = pts[i]; if (!r) continue; const d = Math.hypot(r[0] - q[0], r[1] - q[1]), n = Math.max(1, Math.ceil(d / step)); for (let k = 1; k <= n; k++) { L += d / n; add(lerp(q[0], r[0], k / n), lerp(q[1], r[1], k / n)); } q = r; }
  st.t0 = G.len; G.len += (o.cost ?? L) + .6; st.t1 = G.len; G.s.push(st); return st; };
const over = (a, b, e = .35) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / d * e, y = (b[1] - a[1]) / d * e; return [[a[0] - x * rnd(), a[1] - y * rnd()], [b[0] + x * rnd(), b[1] + y * rnd()]]; };
const line = (a, b, o) => put(over(a, b, o?.e), o), poly = (P, o) => P.forEach((a, i) => line(a, P[(i + 1) % P.length], o));
const smooth = (P, n = 8) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };
const curve = (P, o) => put(smooth(P), o);
const arrow = (P, o = {}, h = 1.7) => { const S = smooth(P); put(S, o); const e = S[S.length - 1], b = S[S.length - 5], a = Math.atan2(e[1] - b[1], e[0] - b[0]); for (const k of [2.6, -2.6]) put([e, [e[0] + Math.cos(a + k) * h, e[1] + Math.sin(a + k) * h]], o); };
// marker wash: broad parallel strokes kept inside a shape
const wash = (P, c, o = {}) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), A = o.ang ?? .5, w = o.w ?? 1.1, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, R = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy), l = []; for (let s = -R; s <= R; s += w * .84) { const u = (rnd() - .5) * w * .2; l.push([cx - Math.sin(A) * (s + u) - Math.cos(A) * R, cy + Math.cos(A) * (s + u) - Math.sin(A) * R, cx - Math.sin(A) * (s - u) + Math.cos(A) * R, cy + Math.cos(A) * (s - u) + Math.sin(A) * R, .8 + rnd() * .4]); } const st = { wash: 1, solid: o.solid, P, l, c, mw: w, a: o.a ?? .3, t0: G.len }; G.len += o.cost ?? 14; st.t1 = G.len; G.s.push(st); };
// hatching inside a convex shape, as pencil lines
const hatch = (P, gap, ang, o = {}) => { const nx = -Math.sin(ang), ny = Math.cos(ang), d = P.map(p => p[0] * nx + p[1] * ny), lo = Math.min(...d), hi = Math.max(...d); for (let s = lo + gap / 2; s < hi; s += gap * (.85 + rnd() * .3)) { const X = []; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = d[i] - s, b = d[j] - s; if (a * b < 0) { const t = a / (a - b); X.push([lerp(P[i][0], P[j][0], t), lerp(P[i][1], P[j][1], t)]); } } X.sort((a, b) => (a[0] - b[0]) * Math.cos(ang) + (a[1] - b[1]) * Math.sin(ang)); for (let i = 0; i + 1 < X.length; i += 2) put([X[i], X[i + 1]], { w: .6, a: .45, amp: .06, cost: .8, ...o }); } };

// marker fills: flat colour first, then the pen on top of it
const GREY = '#b3b0aa', DARK = '#8b8883', COAL = '#17181a', AMB = '#f1c88d', ORG = '#d58a55', WOOD = '#8a5b3b', BRK = '#a08a69';
const fill = (P, c, o = {}) => wash(P, c, { ang: .12, w: 1.6, ...o, solid: 1 });
const box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const amber = (P, gap = .42, o = {}) => { fill(P, AMB, { cost: 4, ...o }); hatch(P, gap, 1.571, { c: ORG, a: .85, w: 1, amp: .05, ink: 1 }); };
const conc = (P, o = {}) => { fill(P, o.c || GREY, { cost: 7, ang: o.ang ?? 1.5 }); wash(P, '#6e6a64', { ang: o.ang ?? 1.5, w: o.w ?? 1.3, a: .16, cost: 5 }); };
const at4 = (P, u, v) => [0, 1].map(k => lerp(lerp(P[0][k], P[1][k], u), lerp(P[3][k], P[2][k], u), v)); // P: bottom left, bottom right, top right, top left
const dot = (p, r = .09, c = SHD) => put(Array.from({ length: 6 }, (_, i) => [p[0] + Math.cos(i * 1.25) * r, p[1] + Math.sin(i * 1.25) * r]), { w: 1.3, amp: 0, step: .1, cost: .12, c });
const panels = (P, nu, nv, r = .09) => { for (let i = 1; i < nu; i++) put([at4(P, i / nu, 0), at4(P, i / nu, 1)], { w: .8, a: .75, c: SHD, amp: .03, cost: 1.4 }); for (let i = 1; i < nv; i++) put([at4(P, 0, i / nv), at4(P, 1, i / nv)], { w: .8, a: .75, c: SHD, amp: .03, cost: 1.4 }); for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) for (const [a, b] of [[.16, .2], [.84, .2], [.16, .8], [.84, .8]]) dot(at4(P, (i + a) / nu, (k + b) / nv), r); };
const wood = (P, n = 9, o = {}) => { fill(P, o.c || WOOD, { cost: 5 }); const m = Math.abs(P[1][0] - P[0][0]) > Math.abs(P[3][1] - P[0][1]) * 2 ? 16 : 10, c = .3 + rnd() * .4; for (let i = 0; i <= n; i++) { const L = []; for (let k = 0; k <= m; k++) { const u = k / m, b = Math.exp(-Math.pow((u - c) * 4.2, 2)) * .34 * Math.sin((i / n) * Math.PI) * (i / n < .5 ? -1 : 1); L.push(at4(P, u, cl(i / n + b, .02, .98))); } put(L, { w: .8, c: '#2e1b10', a: .85, amp: .02, cost: 1.2 }); } };
const brick = (P, rows, o = {}) => { fill(P, o.c || BRK, { cost: 6, ang: .03 }); const wm = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / (o.k || 1); for (let i = 1; i < rows; i++) put([at4(P, 0, i / rows), at4(P, 1, i / rows)], { w: .65, a: .7, c: '#3a2c1c', amp: .02, cost: .6 }); const n = Math.round(wm / 1.15); for (let i = 0; i < rows; i++) for (let k = 0; k <= n; k++) { if (rnd() < .35) continue; const u = (k + (i % 2) * .5 + (rnd() - .5) * .16) / n; if (u > .01 && u < .99) put([at4(P, u, i / rows), at4(P, u, (i + 1) / rows)], { w: .65, a: .7, c: '#3a2c1c', amp: 0, cost: .08 }); if (rnd() < .1 && u < .94 && u > 0) { const q = [at4(P, u, (i + .1) / rows), at4(P, u + .8 / n, (i + .1) / rows), at4(P, u + .8 / n, (i + .9) / rows), at4(P, u, (i + .9) / rows)]; wash(q, '#5c4630', { w: .4, a: .35, cost: .1, ang: 0 }); } } };
const shade = (P, gap = .36, a = .9, o = {}) => hatch(P, gap, a, { c: SHD, a: .85, w: .9, amp: .04, cost: .7, ink: 1, ...o }); // cast shadow, pen hatching
const ink = (P, w = 3.4, o = {}) => { P.forEach((a, i) => line(a, P[(i + 1) % P.length], { w, a: 1, amp: .05, e: .14, ...o })); };
const halo = (Q, h, o = {}) => { // warm air behind a building: spray, then loose vertical strokes
  const x0 = Q[0][0], x1 = Q[Q.length - 1][0], top = x => { for (let i = 1; i < Q.length; i++) if (x <= Q[i][0]) return lerp(Q[i - 1][1], Q[i][1], cl((x - Q[i - 1][0]) / Math.max(.01, Q[i][0] - Q[i - 1][0]))); return Q[Q.length - 1][1]; }, base = x => Math.max(o.g, top(x) - 9), end = x => Math.min(1, .35 + Math.min(x - x0, x1 - x) / 3.2);
  for (const [w, a, c, k] of [[3.4, .2, '#f8e0b4', .95], [2.2, .24, '#f5d29b', .62]]) for (let x = x0; x <= x1; x += w * .42) { const t = h * k * end(x) * (.72 + .28 * Math.sin(x * .31) * Math.sin(x * .11) + rnd() * .12); put([[x, base(x) + w * .5], [x, top(x) + t]], { m: w, a, c, amp: 0, cost: .5, step: 3 }); }
  for (let x = x0 - .8; x <= x1 + .8; x += .62) { const q = x + rnd() * .3, t = h * end(cl(q, x0, x1)) * (.45 + rnd() * .75); put([[q, base(q) + .1], [q, top(q) + t]], { w: 1.05, a: .7, c: ORG, amp: .04, cost: .45 }); if (rnd() < .5) put([[q, top(q) + t + .35], [q, top(q) + t + .75]], { w: 1.05, a: .6, c: ORG, amp: 0, cost: .1 }); } };
const stones = (x0, x1, y, d) => { // rubble under the ground line: every stone is the ground nearest to its own point
  seed = 4242; const pts = []; for (let j = 0; j < 4; j++) for (let x = x0 - 4 + (j % 2) * 1.2; x < x1 + 4; x += 2.5) pts.push([x + (rnd() - .5) * 1.7, y - .9 - j * 1.75 + (rnd() - .5) * 1.3, j]);
  for (const p of pts) { if (p[2] === 3 || p[0] < x0 || p[0] > x1) continue; if (p[2] === 2 && rnd() < .38) continue; let P = [[p[0] - 3, y - .25], [p[0] + 3, y - .25], [p[0] + 3, p[1] - 3], [p[0] - 3, p[1] - 3]];
    for (const q of pts) { const dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy; if (!l || l > 40) continue; const f = v => (v[0] - p[0]) * dx + (v[1] - p[1]) * dy - l / 2, O = []; P.forEach((v, i) => { const w = P[(i + 1) % P.length], a = f(v), b = f(w); if (a <= 0) O.push(v); if (a * b < 0) O.push([lerp(v[0], w[0], a / (a - b)), lerp(v[1], w[1], a / (a - b))]); }); P = O; if (P.length < 3) break; }
    if (P.length < 3) continue; const cx = P.reduce((s, v) => s + v[0], 0) / P.length, cy = P.reduce((s, v) => s + v[1], 0) / P.length, R = P.map(v => [cx + (v[0] - cx) * .9, cy + (v[1] - cy) * .9]); hatch(R, .32, (rnd() - .5) * 3, { a: .9, w: .9, amp: .02, cost: .25, ink: 1 }); put([...R, R[0]], { w: 1.9, amp: .03, cost: 1.2 }); } };
const bush = (x, y, w, h) => { for (let k = 0; k < 2; k++) { const P = []; for (let i = 0; i <= 26; i++) { const a = -.35 + i / 26 * 3.85, r = 1 + .16 * Math.sin(i * 2.1 + k) + .1 * Math.sin(i * 3.7); P.push([x + Math.cos(a) * w * r * (k ? .8 : 1), y + h * .55 + Math.sin(a) * h * .5 * r * (k ? .84 : 1)]); } put(smooth(P, 5), { w: .9, amp: .06, a: k ? .6 : .9 }); } put([[x - .2, y], [x - .1, y + h * .7]], { w: 1.1 }); put([[x + .2, y], [x + .3, y + h * .55], [x + w * .4, y + h * .85]], { w: 1 }); };
const words = []; const say = (t, x, y, s, g, o = {}) => words.push({ t, x, y, s, g, ...o });
const lead = (P, o = {}) => { put(P, { w: 1.5, amp: .02 }); const e = P[P.length - 1]; if (o.dot) put([e, e], { m: .5, amp: 0 }); };
const man = (at, k, o = {}) => { const [x, y] = at, m = (a, b) => [x + a * k, y + b * k], B = [m(-.27, 0), m(-.21, .75), m(-.3, .8), m(-.27, 1.3), m(-.08, 1.47), m(.1, 1.46), m(.28, 1.28), m(.31, .78), m(.21, .74), m(.28, 0)]; fill(B, PAPER, { cost: .3, w: 1 }); put([...B, B[0]], { w: 1.1, amp: .02, step: .3, ...o }); const H = Array.from({ length: 12 }, (_, i) => m(.01 + Math.cos(i * .6) * .13, 1.62 + Math.sin(i * .6) * .15)); fill(H, PAPER, { cost: .1, w: 1 }); put(H, { w: 1.1, amp: .01, step: .3, ...o }); };
const palm = (at, k, h = 6) => { const [x, y] = at, m = (a, b) => [x + a * k, y + b * k]; put([m(-.16, 0), m(-.1, h * .5), m(-.13, h)], { w: 1.2 }); put([m(.16, 0), m(.14, h * .5), m(.13, h)], { w: 1.2 }); for (let i = 1; i < h * 2; i++) put([m(-.14, i / 2), m(.14, i / 2 + .12)], { w: .7, a: .7, amp: .01, cost: .3 }); for (let i = 0; i < 13; i++) { const a = -.45 + i * .335, L = 1.9 + rnd() * .5, c = Math.cos(a), s = Math.sin(a), Q = smooth([m(0, h), m(c * L * .5, h + .35 + s * L * .55), m(c * L, h - .25 + s * L * .62 - .3 * Math.abs(c))], 6); put(Q, { w: 1.1, amp: .02 }); for (let j = 3; j < Q.length; j += 2) for (const d of [-.42, .3]) put([Q[j], [Q[j][0] + c * .3 * k, Q[j][1] + (d - .25) * k]], { w: .7, a: .8, amp: .01, cost: .25 }); } };
const car = (f, o = {}) => { const m = P => P.map(p => f(...p)), B = smooth(m([[-2.3, .35], [-2.35, .8], [-1.5, .95], [-.8, 1.42], [.6, 1.45], [1.35, 1], [2.2, .85], [2.35, .4]]), 6); fill(B, PAPER, { cost: .5 }); fill(m([[-1.35, .95], [-.75, 1.34], [.55, 1.36], [1.2, .98]]), COAL, { cost: .3 }); put([...B, B[0]], { w: 1.7, amp: .03, step: .3, ...o }); for (const x of [-1.4, 1.45]) { const R = Array.from({ length: 14 }, (_, i) => f(x + Math.cos(i * .5) * .34, .34 + Math.sin(i * .5) * .34)); fill(R, PAPER, { cost: .1 }); put(R, { w: 1.9, amp: .01, step: .3, ...o }); } };

// ---------- the plot itself: his 78.66 x 29.24 m between two gardens, with the road above ----------
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], W0 = 78.66, D0 = 29.24;
const shrub = (x, y, r, o = {}) => { for (let k = 0; k < 2; k++) put(smooth(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283 + k, q = r * (k ? .62 : 1) * (1 + .13 * Math.sin(i * 2.3 + x)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), 4), { w: 1, a: .7, amp: .04, cost: 2, ink: 1, ...o }); };
group('plot'); poly(rect(0, 0, W0, D0), { w: 2, amp: .1 }); line([-14, 42.2], [93, 42.2], { w: 2.2 }); line([-14, -5], [50, -5], { w: 1.4 }); line([-14, D0], [-5, D0], { w: 1.4 }); line([83.7, D0], [93, D0], { w: 1.4 }); for (const x of [-5, 83.7]) line([x, 0], [x, D0], { w: 1.4 });
for (const [x, y, r] of [[-9, 24, 1.7], [-11.4, 17, 2.1], [-8.4, 10, 1.6], [-11, 4, 1.9], [87.4, 23, 1.9], [90, 15.6, 1.6], [87, 8.4, 2], [90.4, 3, 1.5]]) shrub(x, y, r); for (let x = -12; x < 92; x += 8) put([[x, 45.4], [x + 4, 45.4]], { w: 1.2, a: .6, amp: .05 });
say('GARDEN', -9.6, 20.6, 1.15, 'plot'); say('GARDEN', 88.6, 19.4, 1.15, 'plot'); say('AMR IBN AL AS ROAD', 39.33, 47.2, 1.3, 'plot');

// ---------- shared: masses on a plan, and the same masses in perspective ----------
const block = (P, o = {}) => { poly(P, { w: .9, a: .6, amp: .2 }); (o.m || conc)(P, o.o || {}); if (o.cuts) for (const [a, b] of o.cuts) line(a, b, { w: 2, e: .1 }); poly(P, { w: 4.2, amp: .05, a: 1, e: .2 }); };
const room = (P, o) => conc(P, { ang: 1.4, ...o }), dark = P => conc(P, { c: DARK }), deck = P => { fill(P, AMB, { ang: .7, cost: 8 }); hatch(P, .8, 1.571, { c: ORG, a: .75, w: .9, ink: 1 }); }, lath = P => { fill(P, WOOD, { cost: 5 }); hatch(P, .62, 1.0, { c: '#2e1b10', a: .9, w: 1.1, amp: .03, cost: .6, ink: 1 }); };
const waterP = P => { fill(P, '#9fb4bb', { cost: 6 }); hatch(P, .9, .15, { c: '#4d6a74', a: .7, w: .9, ink: 1 }); };
function view3(ox, oy, k, E, T) { const sub = (a, b) => a.map((v, i) => v - b[i]), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, f = nm(sub(T, E)), r = nm(X(f, [0, 0, 1])), u = X(r, f), z = p => Math.max(.5, dt(sub(p, E), f));
  return { E, z, pr: (x, y, h = 0) => { const d = sub([x, y, h], E); return [ox + dt(d, r) / z([x, y, h]) * k, oy + dt(d, u) / z([x, y, h]) * k]; }, k: (x, y) => k / z([x, y, 0]) }; }
function solid(C, B, o = {}) { // B: { P counter-clockwise, h0, h1, m: material of the walls, top, glass: [[edge, s0, s1, h]] }
  const { pr, E } = C, n = B.P.length, far = B.P.map((a, i) => { const b = B.P[(i + 1) % n]; return { i, a, b, d: Math.hypot((a[0] + b[0]) / 2 - E[0], (a[1] + b[1]) / 2 - E[1]), v: (E[0] - a[0]) * (b[1] - a[1]) - (E[1] - a[1]) * (b[0] - a[0]) > 0 }; }).filter(q => q.v).sort((p, q) => q.d - p.d);
  for (const { i, a, b } of far) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s, h) => pr(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, h), F = [at(0, B.h0), at(L, B.h0), at(L, B.h1), at(0, B.h1)], side = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]); const m = B.w?.[i] || B.m || 'conc';
    if (m === 'wood') { wood(F, 6); if (B.h1 - B.h0 > 2) for (let s = .3; s < L; s += .55) put([at(s, B.h0), at(s, B.h1)], { w: 1.1, c: '#1d1008', amp: .02, cost: .5 }); } else { conc(F, { c: m === 'dark' ? DARK : side ? '#a19d97' : GREY, ang: 1.5 }); if (L > 4 && B.h1 - B.h0 > 2.5) panels(F, Math.max(2, Math.round(L / 3.4)), B.h1 - B.h0 > 6 ? 3 : 2, .07); if (side) shade(F, .5, .95, { a: .55 }); }
    for (const [e, s0, s1, h, hb = B.h0] of B.glass || []) if (e === i) { const g = [at(s0, hb), at(s1, hb), at(s1, h), at(s0, h)]; amber(g, .45); const c = Math.max(2, Math.round((s1 - s0) / 1.6)); for (let q = 1; q < c; q++) put([at(s0 + (s1 - s0) * q / c, hb), at(s0 + (s1 - s0) * q / c, h)], { w: 1.4, amp: .01 }); ink(g, 1.8); }
    ink(F, o.w || 3); }
  if (E[2] > B.h1) { const R = B.P.map(p => pr(...p, B.h1)); fill(R, B.top || '#d9d6d0', { cost: 4 }); if (B.deck) hatch(R, .7, .3, { c: ORG, a: .8, w: 1, ink: 1 }); ink(R, o.w || 3); } }
const lid = (C, P, h, n) => { const R = P.map(p => C.pr(...p, h)); for (let i = 0; i <= n; i++) { const t = i / n, a = at4(R, t, 0), b = at4(R, t, 1); put([a, b], { w: 3.2, c: '#5b3a22', a: 1, amp: .03, cost: 1.2 }); } for (const v of [.06, .5, .94]) put([at4(R, -.03, v), at4(R, 1.03, v)], { w: 2.6, c: '#3a2114', a: 1, amp: .03, cost: 1.5 }); for (const p of P) put([C.pr(...p, h), C.pr(...p, h - 3)], { w: 2, amp: .02 }); };
const street = (C, x0, x1) => { for (const y of [31, 42.2]) put([C.pr(x0, y), C.pr(x1, y)], { w: 1.8, amp: .05 }); for (let x = x0 + 4; x < x1 - 6; x += 9) put([C.pr(x, 47), C.pr(x + 4.5, 47)], { w: 1.3, a: .7, amp: .03 }); };
const folk = (C, L) => { for (const [x, y, h = 0] of L) man(C.pr(x, y, h), C.k(x, y) * 1.05); }, trees = (C, L) => { for (const [x, y, h = 6.4] of L) palm(C.pr(x, y), C.k(x, y), h); };
const auto = (C, x, y, a) => car((q, h) => C.pr(x + Math.cos(a) * q, y + Math.sin(a) * q, h));
const back = (C, L, h) => halo(L.map(p => C.pr(...p)).sort((a, b) => a[0] - b[0]), h, { g: C.pr(39, 29)[1] });

// ---------- idea 1: symmetry. Traced from his sheet; the plot is the same, the road is above ----------
const q1 = (x, y) => [(x - 133) / 15.35 + 1.97, (442 - y) / 15.35 + 1.55], m1 = P => P.map(([x, y]) => [W0 - x, y]).reverse(), t1 = L => L.map(p => q1(...p));
const A1 = t1([[133, 233], [242, 233], [242, 188], [325, 188], [340, 217], [394, 188], [394, 42], [167, 42], [167, 83], [133, 83]]), C1 = t1([[460, 194], [952, 194], [975, 163], [975, 42], [437, 42], [437, 163]]), K1 = t1([[172, 441], [404, 441], [404, 328], [372, 272], [318, 306], [332, 330], [218, 395], [180, 345], [133, 374]]), D1 = t1([[440, 441], [972, 441], [972, 347], [440, 347]]), T1 = t1([[440, 347], [972, 347], [972, 310], [940, 289], [475, 289], [440, 310]]), G1 = t1([[218, 395], [332, 330], [293, 265], [180, 345]]), O1 = t1([[242, 233], [325, 233], [325, 188], [242, 188]]);
group('i1'); for (const P of [A1, m1(A1)]) block(P); block(C1, { cuts: [545, 652, 760, 867].map(x => [q1(x, 42), q1(x, 194)]) }); block(D1, { cuts: [545, 652, 760, 867].map(x => [q1(x, 347), q1(x, 441)]) }); { deck(T1); poly(T1, { w: 3, amp: .05, a: 1 }); } for (const P of [K1, m1(K1)]) block(P, { m: dark }); for (const P of [G1, m1(G1), O1, m1(O1)]) { lath(P); poly(P, { w: 2.4, amp: .05, a: 1 }); }
{ const y = q1(0, 232)[1], y1 = q1(0, 252)[1]; hatch(rect(q1(470, 0)[0], y1 - .3, q1(945, 0)[0], y1 + 1.7), .7, .9, { c: '#7d8b6a', a: .8, w: 1.1, ink: 1 }); for (const x of [500, 585, 830, 915]) shrub(q1(x, 0)[0], y1 + .6, 1); for (const x of [418, 994]) { const c = q1(x, 236), P = [[c[0] - 1.5, c[1]], [c[0], c[1] - 1.3], [c[0] + 1.5, c[1]], [c[0], c[1] + 1.3]]; waterP(P); ink(P, 2); }
  arrow([[-9, y1 + 1.2], [10, y1 + .8], [30, y1 + .7], [48, y1 + .7], [68, y1 + .8], [87, y1 + 1.2]], { c: RED, w: 4, amp: .08 }, 2.2); for (const x of [416, 996]) arrow([[q1(x, 0)[0], 40], [q1(x, 0)[0], 31], [q1(x, 0)[0], y1 + 3]], { c: RED, w: 2.6 }, 1.5); put([[W0 / 2, 36], [W0 / 2, -4]], { c: RED, w: 1.4, a: .7, amp: .04 }); }
say('IDEA 1', 0, -7.6, 2.3, 'i1', { al: 'left', w: 600 }); say('SYMMETRY', 10.6, -7.7, 1.5, 'i1', { al: 'left' }); say('GROUND 1385 M2   UPPER 380 M2   TERRACES 310 M2', 0, -10.2, 1.1, 'i1', { al: 'left' });
const PV1 = [-72, -62], R1 = [PV1[0] - 50, PV1[1] - 27, PV1[0] + 50, PV1[1] + 25];
group('p1'); { const C = view3(PV1[0] + 3, PV1[1] + 1, 101, [104, 84, 33], [36, 13, 0]), B = (P, h1, o = {}) => solid(C, { P, h0: 0, h1, ...o });
  back(C, [[0, 0, 7.6], [20, 0, 7.6], [40, 0, 7.6], [60, 0, 7.6], [78, 0, 7.6]], 7); street(C, -12, 92); poly(rect(0, 0, W0, D0).map(p => C.pr(...p)), { w: 1.3, a: .7 });
  const up = P => ({ glass: [[1, 0, 0, 0]] });
  B(K1, 7.6, { m: 'dark' }); lid(C, G1, 7.2, 9); B(T1, 4.1, { deck: 1, glass: [[4, 2, 9, 3.2], [4, 11, 18, 3.2], [4, 20, 28, 3.2]] }); solid(C, { P: D1, h0: 4.1, h1: 7.6, glass: [[2, 3, 9, 6.8], [2, 12, 22, 6.8], [2, 25, 31, 6.8]] }); B(m1(K1), 7.6, { m: 'dark' }); lid(C, m1(G1), 7.2, 9);
  B(A1, 4.1, { deck: 1, glass: [[6, 3, 11, 3.2]] }); solid(C, { P: rect(q1(167, 0)[0], q1(0, 170)[1], q1(394, 0)[0], q1(0, 42)[1]), h0: 4.1, h1: 7.6, glass: [[2, 2, 7, 6.8]] }); B(C1, 7.6, { glass: [[3, 1.4, 6, 3.4], [3, 8.4, 13, 3.4], [3, 15.4, 20, 3.4], [3, 22.4, 27, 3.4], [3, 29.4, 34, 3.4]] }); B(m1(A1), 4.1, { deck: 1, glass: [[2, 3, 7, 3.2], [3, 3, 11, 3.2]] }); solid(C, { P: rect(W0 - q1(394, 0)[0], q1(0, 170)[1], W0 - q1(167, 0)[0], q1(0, 42)[1]), h0: 4.1, h1: 7.6, w: { 1: 'wood' }, glass: [[2, 2, 7, 6.8]] });
  folk(C, [[22, 30], [23.4, 30.4], [55, 30.4], [63, 30.6], [40, 30.6]]); trees(C, [[-6, 20, 7], [86, 12], [88, 27, 6.8]]); auto(C, 34, 37, 0); auto(C, 66, 37.5, 0); hatch([C.pr(80, 31), C.pr(80, 29.6), C.pr(0, 29.6), C.pr(0, 31)], .5, .1, { a: .7, ink: 1 }); }
say('IDEA 1  PERSPECTIVE', R1[0] + 3, R1[1] + 3.4, 2, 'p1', { al: 'left' });

// ---------- idea 2: the curved street, terrace above it, the pool on the road ----------
const q2 = (x, y) => [(1530 - x) / 15.76, (y - 57) / 15.76 + .7], t2 = L => L.map(p => q2(...p)), arc = (L, n = 5) => smooth(t2(L), n);
const BA = arc([[784, 217], [622, 217], [458, 217], [345, 217], [310, 200], [291, 170]], 3), B2a = [...BA, ...t2([[291, 57], [784, 57]])], BB = arc([[1320, 236], [1205, 206], [1089, 194], [973, 203], [900, 214], [868, 200], [857, 165]], 4), B2b = [...BB, ...t2([[857, 57], [1320, 57]])], BC = arc([[1528, 237], [1430, 237], [1395, 220], [1380, 185]], 3), B2c = [...BC, ...t2([[1380, 57], [1528, 57]])];
const S2 = [...arc([[291, 312], [345, 312], [407, 330], [505, 346]], 3)], B2d = t2([[291, 488], [291, 345], [310, 320], [345, 312], [407, 313], [407, 330], [505, 346], [505, 468], [407, 468], [407, 488]]), B2e = t2([[570, 468], [570, 351], [667, 351], [667, 337], [784, 324], [784, 488], [667, 488], [667, 468]]), OUT = arc([[857, 297], [973, 270], [1089, 263], [1205, 276], [1290, 300], [1320, 345]], 4), INN = arc([[1205, 488], [1204, 430], [1170, 390], [1089, 375], [973, 386], [900, 412], [857, 433]], 4), B2f = [...OUT, ...t2([[1320, 488]]), ...INN], B2g = t2([[1413, 343], [1528, 343], [1528, 488], [1413, 488]]), POOL = arc([[893, 488], [960, 425], [1070, 403], [1150, 425], [1170, 470], [1170, 488]], 5);
const ccw = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? P.slice().reverse() : P;
const TER = arc([[367, 235], [450, 256], [556, 268], [700, 266], [830, 240], [960, 206], [1089, 196], [1205, 207], [1320, 238], [1400, 274], [1470, 306], [1515, 300], [1530, 262]], 5), TERP = [...TER, ...t2([[1530, 237], [1430, 237], [1390, 215], [1320, 180], [857, 180], [784, 217], [367, 217]])];
group('i2'); const cutsA = [[458, 57, 217], [622, 57, 217]].map(([x, a, b]) => [q2(x, a), q2(x, b)]), cutsB = [[973, 57, 203], [1089, 57, 194], [1205, 57, 206]].map(([x, a, b]) => [q2(x, a), q2(x, b)]); block(B2a, { cuts: cutsA }); block(B2b, { cuts: cutsB }); block(B2c); deck(TERP); put(TER, { w: 4.6, amp: .04, a: 1 }); block(B2d, { m: dark }); block(B2e, { m: dark }); block(B2f, { cuts: [[q2(973, 270), q2(973, 386)], [q2(1089, 263), q2(1089, 375)]] }); block(B2g, { m: lath }); waterP(POOL); poly(POOL, { w: 2.6, amp: .04, a: 1 }); for (let i = 1; i < 3; i++) put(INN.map(([x, y]) => [x + (x > 24 && x < 42 ? 0 : 0), y + i * .55]).filter(p => p[1] < 27.8), { w: 1.1, a: .7, amp: .03 });
arrow([[91, 17.6], ...t2([[330, 268], [450, 296], [620, 306], [780, 290], [930, 246], [1089, 230], [1220, 246], [1370, 304]]), [-9, 19.5]], { c: RED, w: 4.2, amp: .08 }, 2.3); arrow([[q2(815, 0)[0], 40], [q2(815, 0)[0], 31], [q2(812, 0)[0], q2(0, 310)[1]]], { c: RED, w: 2.6 }, 1.5); arrow([[q2(1365, 0)[0], 40], [q2(1365, 0)[0], 30], [q2(1365, 0)[0], q2(0, 330)[1]]], { c: RED, w: 2.6 }, 1.5);
say('IDEA 2', 0, -7.6, 2.3, 'i2', { al: 'left', w: 600 }); say('CURVED STREET', 10.6, -7.7, 1.5, 'i2', { al: 'left' }); say('GROUND 1180 M2   UPPER 567 M2', 0, -10.2, 1.1, 'i2', { al: 'left' });
const PV2 = [150, -62], R2 = [PV2[0] - 50, PV2[1] - 27, PV2[0] + 50, PV2[1] + 25];
group('p2'); { const C = view3(PV2[0] - 5, PV2[1] + 1, 101, [-22, 86, 34], [42, 13, 0]), B = (P, h0, h1, o = {}) => solid(C, { P: ccw(P), h0, h1, ...o }, { w: 2.6 });
  back(C, [[0, 0, 7.8], [20, 0, 7.8], [40, 0, 7.8], [60, 0, 7.8], [78, 0, 7.8]], 7); street(C, -14, 92); poly(rect(0, 0, W0, D0).map(p => C.pr(...p)), { w: 1.3, a: .7 });
  B(B2a, 0, 7.8); B(B2b, 0, 7.8); B(B2c, 0, 7.8, { m: 'wood' }); B(TERP, 3.8, 4.9, { deck: 1, top: AMB }); B(B2d, 0, 4.2, { m: 'dark' }); B(B2e, 0, 4.2, { m: 'dark' }); B(B2f, 0, 4.4, { m: 'conc' });
  { const P = INN.slice(3, -3), F = [...P.map(p => C.pr(...p, .1)), ...P.slice().reverse().map(p => C.pr(...p, 3.3))]; amber(F, .5); P.forEach((p, i) => i % 2 || put([C.pr(...p, .1), C.pr(...p, 3.3)], { w: 1.5, amp: .01 })); ink(F, 1.8); } { const W = POOL.map(p => C.pr(...p)); waterP(W); ink(W, 2.4); } B(B2g, 0, 4.2, { m: 'wood' });
  folk(C, [[45, 30], [46.4, 30.5], [12, 24, 4.4], [6, 30.3], [24, 28.4], [30, 28.7]]); trees(C, [[32, 28.3], [37, 28.6, 5.6], [-7, 18, 7], [87, 14]]); auto(C, 20, 37, 0); auto(C, 58, 37.4, 0); }
say('IDEA 2  PERSPECTIVE', R2[0] + 3, R2[1] + 3.4, 2, 'p2', { al: 'left' });

// ---------- idea 3, the chosen one: drawn on the true outlines, so it lands on the plan sheet ----------
const cs = Math.cos(Math.PI / 6), Q = (u, v) => [u * cs - v * .5, u * .5 + v * cs];
group('i3'); {
  const back3 = [[22.4, 0], [58.6, 0], [58.6, 11.5], [51.45, 11.5], [51.45, 18.4], [29.65, 18.4], [24.5, 15.45], [26.75, 11.5], [22.4, 9]], W3 = [[0, 14], [9.35, 14], [9.35, 16.95], [14.7, 16.95], [21.72, 21], [21.72, 27], [4.1, 27], [4.1, 24.25], [0, 24.25]], N3 = [[64.4, 15.4], [78.7, 15.4], [78.7, 27], [61.3, 27], [61.3, 18.35]], S3 = rect(64.3, 0, 75.8, 8.75), A3 = [[0, 0], [17.7, 0], [17.7, 3.05], Q(16.55, -1), Q(8.05, -1), Q(8.05, 3.15), Q(1.86, 3.15)];
  block(back3, { cuts: [[[29.7, 0], [29.7, 18.3]], [[36.9, 0], [36.9, 18.3]], [[44.1, 0], [44.1, 18.3]], [[51.3, 0], [51.3, 11.5]]] }); block(W3, { m: dark }); block(N3, { cuts: [[[70.1, 15.4], [70.1, 27]]] }); block(S3, { m: lath }); block(A3, { m: dark });
  { const P = [Q(8.05, -1), Q(16.95, -1), Q(16.95, 4.05), Q(8.05, 4.05)]; lath(P); poly(P, { w: 2.6, a: 1, amp: .05 }); } { const T = [[29.65, 18.4], [51.45, 18.4], [58.6, 11.5], [22.4, 11.5], Q(17.3, 1)]; hatch(T, .8, 1.571, { c: ORG, a: .85, w: 1.1, ink: 1 }); put([Q(17.3, 1), [29.65, 18.4], [51.45, 18.4], [58.6, 11.5]], { w: 3, c: ORG, a: 1, amp: .05 }); }
  hatch(rect(61.6, 9, 78.4, 15.2), .7, 1.571, { c: '#5b3a22', a: .7, w: 1.2, ink: 1 });
  for (const P of [P1, P2]) { put([...P, P[0]], { w: 2.4, amp: .04, a: 1 }); } for (const [x, y] of [[27.75, 27.1], [35.6, 25.6], [44.85, 25.9], [51.6, 26.9], [58.1, 26.6], [30.6, 23.4]]) shrub(x, y, 1.1);
  for (const [x, y] of [[61.4, .4], [75.85, .4]]) { poly(rect(x, y, x + 2.8, y + 4.8), { w: 1.6 }); for (let i = 1; i < 12; i++) put([[x, y + i * .4], [x + 2.8, y + i * .4]], { w: .8, amp: .02 }); }
  arrow([[41.1, 36], [41, 28], [40.4, 22.4], [33, 20.4], [23, 14.6], [14.6, 10.6]], { c: RED, w: 4.2, amp: .06 }, 2.2); arrow([[43, 21.6], [54, 17], [60, 12.4], [70, 12], [87, 12]], { c: RED, w: 3.4, amp: .06 }, 2); arrow([[8, 11], [3, 9], [-8, 7]], { c: RED, w: 2.8 }, 1.6); }
say('IDEA 3', 0, -7.6, 2.3, 'i3', { al: 'left', w: 600 }); say('OPEN SQUARE', 10.6, -7.7, 1.5, 'i3', { al: 'left' });

// ---------- timing ----------
const SH = 1.2; // the map keeps its own clock
const PLAY = [['plot', -2.62, -2.36], ['i1', -2.3, -2.04], ['p1', -1.985, -1.7], ['i2', -1.44, -1.18], ['p2', -1.135, -.85], ['i3', -.58, -.24]], GONE = { i1: [-1.53, -1.45], i2: [-.68, -.6] };
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);

export function prologue(canvas) {
  const g = canvas.getContext('2d'), off = document.createElement('canvas'), h2 = off.getContext('2d'); let W = 1, H = 1, dpr = 1;
  const size = (w, h, d) => { W = w; H = h; dpr = d; canvas.width = off.width = Math.round(w * d); canvas.height = off.height = Math.round(h * d); };
  const fit = (r, a) => ({ x: (r[0] + r[2]) / 2, y: (r[1] + r[3]) / 2, f: Math.max(r[3] - r[1], (r[2] - r[0]) / a) });
  function view(p) {
    const a = W / H, land = a > 1, plan = land ? { x: 39.33, y: 18.5, f: Math.max(61, 106 / a) } : { x: 39.33, y: 16, f: Math.max(74, 92 / a) };
    if (p < -1.14 - SH) { p += SH; const t = sm(-1.85, -1.13, p), F0 = land ? 20000 : 30000, f = Math.exp(lerp(Math.log(F0), Math.log(plan.f), t)), k = (f - plan.f) / (F0 - plan.f); return { x: plan.x + (CITY[0] - plan.x) * k, y: plan.y + (CITY[1] - plan.y) * k, f, r: TURN * (1 - s5(-1.62, -1.2, p)) }; }
    const V = [plan, fit(R1, a), plan, fit(R2, a), plan], T = [[-2.0, -1.88], [-1.6, -1.47], [-1.15, -1.03], [-.75, -.62]];
    let v = { ...V[0], r: 0 }; T.forEach(([s, e], i) => { const t = s5(s, e, p); if (t > 0) { const A = V[i], B = V[i + 1], hop = 1 + .25 * Math.sin(Math.PI * t); v = { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), f: Math.exp(lerp(Math.log(A.f), Math.log(B.f), t)) * hop, r: 0 }; } }); return v;
  }
  const set = (c, v) => { const s = H / v.f * dpr, co = Math.cos(v.r) * s, si = Math.sin(v.r) * s; c.setTransform(co, -si, -si, -co, W * dpr / 2 - co * v.x + si * v.y, H * dpr / 2 + si * v.x + co * v.y); };
  const scr = (v, x, y) => { const s = H / v.f, dx = x - v.x, dy = y - v.y; return [W / 2 + (dx * Math.cos(v.r) - dy * Math.sin(v.r)) * s, H / 2 - (dx * Math.sin(v.r) + dy * Math.cos(v.r)) * s]; };
  const flush = (al, rx, ry, cx, cy) => { // one map level, soft at its edge, laid on the paper
    h2.setTransform(rx * dpr, 0, 0, ry * dpr, cx * dpr, cy * dpr); h2.globalCompositeOperation = 'destination-in'; const q = h2.createRadialGradient(0, 0, .62, 0, 0, 1); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); h2.fillStyle = q; h2.fillRect(-60, -60, 120, 120); h2.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = al; g.drawImage(off, 0, 0); g.globalAlpha = 1; };
  const clear = () => { h2.setTransform(1, 0, 0, 1, 0, 0); h2.clearRect(0, 0, off.width, off.height); h2.lineCap = h2.lineJoin = 'round'; };
  const road = (P, px, c = TH.ink) => { h2.strokeStyle = c; h2.lineWidth = px; h2.stroke(P); };
  const text = (t, x, y, s, al, o = {}) => { if (al < .01) return; g.save(); g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); g.rotate(o.r || 0); g.globalAlpha = al; g.font = `${o.w || 500} ${s}px Alexandria, "Segoe UI", Tahoma, sans-serif`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.direction = o.d || 'rtl'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = TH.paper; if (!o.bare) g.strokeText(t, 0, 0); g.fillStyle = o.c || TH.ink; g.fillText(t, 0, 0); g.restore(); };

  function map(p, v) {
    const f = v.f, m = f / H, lf = Math.log(f), band = (a, b) => cl((lf - Math.log(a)) / (Math.log(b) - Math.log(a))), fs = cl(W / 90, 12, 17);
    const out = 1 - sm(-1.17, -1.09, p), aC = band(3600, 7000), aA = (1 - band(5200, 9500)) * band(900, 1900), aN = 1 - band(1100, 2300);
    if (aC > .01) { clear(); set(h2, v); const P = paths.city, c = scr(v, ...CITY); h2.globalAlpha = 1; road(P.red, 1.15 * m); road(P.blue, 2.7 * m); flush(aC, 19000 / m, 10500 / m, ...c); }
    if (aA > .01) { clear(); set(h2, v); const P = paths.area, c = scr(v, ...PIN); h2.globalAlpha = .55; road(P.green, .9 * m); h2.globalAlpha = 1; road(P.mag, 1.6 * m); road(P.red, 2.4 * m); road(P.blue, 3.6 * m); flush(aA, 4700 / m, 2600 / m, ...c); }
    if (aN > .01) { clear(); set(h2, v); const P = paths.near, c = scr(v, ...PIN); // streets with their real width: two kerbs and paper between
      const L = [[P.green, 8], [P.mag, 10], [P.blue, 13]]; for (const [q, w] of L) { road(q, Math.max(w, 1.4 * m) + 1.7 * m); if (w > 2.4 * m) road(q, w - .2 * m, TH.paper); } flush(aN * out, 1000 / m, 560 / m, ...c); }
    // names
    const L = (la, lo, t, dy, al, dot) => { const q = scr(v, ...geo(la, lo)); if (dot && al > .01) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = al; g.fillStyle = TH.ink; g.beginPath(); g.arc(q[0], q[1], 3.4, 0, 7); g.fill(); g.globalAlpha = 1; } text(t, q[0], q[1] + dy, fs, al); };
    const cityA = band(7000, 12000); L(28.38773, 36.5619, 'محطة سكة حديد الحجاز', 20, cityA, 1); L(28.3656, 36.6189, 'المطار', -16, cityA, 1);
    const na = aN * (1 - band(1000, 1500)) * band(110, 220) * out, sp = (a, b) => scr(v, a, b); { const A = sp(-95, 66.5), r = -v.r; text('طريق عمرو بن العاص', A[0], A[1], fs * 1.05, na, { r }); const S = sp(170, 14); text('حديقة', S[0], S[1], fs, na * (1 - band(420, 700)), { r }); }
    // the plot
    const q = scr(v, ...PIN), ma = 1 - band(230, 90) * 0 - (1 - band(90, 240)), pop = s5(-1.9, -1.84, p + .03); if (ma > .01) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = ma; g.fillStyle = RED; g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill(); g.strokeStyle = RED; g.lineWidth = 1.6; g.beginPath(); g.arc(q[0], q[1], 17, 0, 7); g.stroke(); g.globalAlpha = 1; text('المصيف، تبوك', q[0], q[1] - 36, fs * 1.25, ma * band(1500, 3200), { c: RED, w: 600 }); }
    // north
    const nA = band(120, 400), nx = 46, ny = H > W ? H * .19 : 128; if (nA > .01) { g.save(); g.setTransform(dpr, 0, 0, dpr, nx * dpr, ny * dpr); g.rotate(TURN - v.r); g.globalAlpha = nA; g.strokeStyle = g.fillStyle = TH.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -20); g.stroke(); g.beginPath(); g.moveTo(0, -24); g.lineTo(6, -8); g.lineTo(0, -12); g.lineTo(-6, -8); g.fill(); g.restore(); text('ش', nx + Math.sin(TURN - v.r) * 37, ny - Math.cos(TURN - v.r) * 37, 14, nA); }
    text('© OpenStreetMap contributors', 18, H - 18, 11, .75 * band(120, 400), { al: 'left', w: 400, d: 'ltr' });
  }
  function draw(name, t, v, wob, al, note) {
    const G = groups[name], px = v.f / H, d = G.len * t; if (t <= 0 || al <= .01) return; const thick = Math.min(cl(H / 760, .72, 1.5) * px, .115);
    for (const s of G.s) {
      if (s.t0 >= d) continue; const fade = s.wash || s.soft || s.c === RED || s.w === .6 || s.ink ? note : 1; if (fade < .01) continue; const k = cl((d - s.t0) / (s.t1 - s.t0));
      if (s.cutout) { g.globalAlpha = al * k * fade; g.fillStyle = TH.paper; g.beginPath(); s.cutout.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill(); continue; }
      if (s.wash) { g.save(); g.beginPath(); s.P.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); if (s.solid && al * fade < 1) { g.globalAlpha = al * fade; g.fillStyle = tint(s.c); if (k >= 1) g.fill(); g.restore(); continue; } g.clip(); if (!s.solid) g.globalCompositeOperation = 'multiply'; g.strokeStyle = tint(s.c); g.lineCap = 'butt'; const n = s.l.length * k; for (let i = 0; i < n; i++) { const l = s.l[i], e = cl(n - i); g.globalAlpha = al * fade * (s.solid ? 1 : s.a * l[4]); g.lineWidth = s.mw * (s.solid ? 1.25 : 1); g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(lerp(l[0], l[2], e), lerp(l[1], l[3], e)); g.stroke(); } g.restore(); continue; }
      const n = s.p.length / 2, m = (n - 1) * k, e = Math.floor(m), X = i => s.p[i * 2] + s.n[i * 2] * wob, Y = i => s.p[i * 2 + 1] + s.n[i * 2 + 1] * wob; g.strokeStyle = tint(s.c); g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.m || s.w * thick; g.globalAlpha = al * fade * s.a * (s.m > 1.5 ? TH.halo : 1); if (s.m > 1.5) g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(0), Y(0)); for (let i = 1; i <= e; i++) g.lineTo(X(i), Y(i)); if (e < n - 1) g.lineTo(lerp(X(e), X(e + 1), m - e), lerp(Y(e), Y(e + 1), m - e)); g.stroke();
    } g.globalAlpha = 1;
  }
  return { size, look(dark) { Object.assign(TH, dark ? { paper: '#15171b', ink: '#ece7db', coal: '#060709', wadi: '#35514a', halo: .32 } : { paper: PAPER, ink: INK, coal: '#17181a', wadi: '#aebfae', halo: 1 }); }, draw(p) {
    if (p >= .035) { canvas.style.display = 'none'; return; } canvas.style.display = 'block'; canvas.style.opacity = 1 - sm(-.012, .03, p);
    const v = view(p); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = TH.paper; g.fillRect(0, 0, canvas.width, canvas.height);
    if (p < -1.08 - SH) map(p + SH, v);
    set(g, v); const wob = 1 - sm(-.07, -.01, p), notes = 1 - sm(-.075, -.025, p), fs = v.f, l = v.x - fs * W / H * .56, rr = v.x + fs * W / H * .56, T = v.y + fs * .56, B = v.y - fs * .56, SITE = [-16, -12, 94, 50], box = { p1: R1, p2: R2 };
    for (const [n, a, b] of PLAY) { const t = cl((p - a) / (b - a)), R = box[n] || SITE, go = GONE[n], al = go ? 1 - sm(...go, p) : 1; if (t <= 0 || al < .01 || R[2] < l || R[0] > rr || R[3] < B || R[1] > T) continue; const on = n === 'i3' || n === 'plot';
      if (go && al < 1) set(g, { ...v, y: v.y + (1 - al) * 3 }); // a sheet lifted off the table
      draw(n, box[n] ? t : ease(t), v, on ? wob : 1, al * (n === 'plot' ? notes : 1), on ? notes : 1);
      for (const w of words) if (w.g === n) { const q = scr(v, w.x, w.y), px = w.s * H / v.f; if (px > 5) text(w.t, q[0], q[1], px, sm(.5, .85, t) * al * (on ? notes : 1), { al: w.al || 'center', d: 'ltr', w: w.w || 500, bare: 1 }); } set(g, v); }
  } };
}
