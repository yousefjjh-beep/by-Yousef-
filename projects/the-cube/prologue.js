// The opening: where the plot is in Riyadh, then the idea in sketches, then the sketch becomes the plan sheet.
// Drawn in 2D on the same paper and in the same metres as the model, so it lands exactly on the plan.
import { MAP } from './map.js';
import { KERB } from './data.js';

export const PRE = 2.4; // the prologue runs from p = -PRE to 0
const INK = '#1b1d22', RED = '#d86f43', PAPER = '#fafaf8', PIN = [31, 29]; // the map pin, on the sheet
const SHD = '#1c1e23'; // shadow pen: dark on both looks
const TH = { paper: PAPER, ink: INK, coal: '#17181a', wadi: '#aebfae', halo: 1 }, tint = c => c === INK ? TH.ink : c === PAPER ? TH.paper : c === '#17181a' ? TH.coal : c;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, s5 = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- map ----------
const geo = (la, lo) => { const E = (lo - 46.5904002) * 111319.49 * Math.cos(24.6 * Math.PI / 180), N = (la - 24.598858) * 110780, A = 57 * Math.PI / 180; return [E * Math.sin(A) + N * Math.cos(A) + PIN[0], -E * Math.cos(A) + N * Math.sin(A) + PIN[1]]; };
const unit = { city: 10, area: 2, near: .5 }, paths = {};
for (const k in MAP) { paths[k] = {}; for (const c in MAP[k]) { const P = new Path2D(), u = unit[k]; for (const l of MAP[k][c]) { let x = l[0], y = l[1]; P.moveTo(x * u + PIN[0], y * u + PIN[1]); for (let i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; P.lineTo(x * u + PIN[0], y * u + PIN[1]); } } paths[k][c] = P; } }
const CITY = geo(24.70, 46.68);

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

// ---------- the idea, on the plot ----------
const wx = y => -4.73 + (33.8 - y) * .1711, ex = y => y > 11.8 ? 10.95 + (33.8 - y) * .19 : 15.14 + (11.8 - y) * .16;
const CUR = [[14.32, 13.8], [14.75, 12.5], [15.64, 11.1], [17.22, 10.12], [19.43, 9.8], [21.33, 10.05]];
group('plot'); KERB.forEach(k => put([...k, k[0]], { w: 2, amp: .12 }));
group('court'); hatch([[14.5, 36.4], [21, 34], [28, 29.5], [34.5, 22], [37.5, 12], [23, 12], [18, 13.5], [15.5, 20], [13, 30]], 1.7, .75, { a: .4, c: ORG });
arrow([[-13, 43], [-5, 41.8], [2, 38.6], [8, 37.1], [14.5, 36.4], [21, 33], [27.4, 28.4], [32.8, 22.4], [36.2, 15], [38.6, 7], [42.6, -1.4], [46, -8]], { c: RED, w: 4.2, amp: .08 }, 2.8);
curve([[27.6, 28], [25.4, 24.4], [21.6, 22.4], [18.4, 21]], { c: RED, w: 2.2 }); curve([[33, 22], [30.6, 18.6], [29.8, 14.4]], { c: RED, w: 2.2 });
const West = [[wx(33.8), 33.8], [10.95, 33.8], [ex(12), 12], [ex(5), 5], [wx(5), 5]], Bar = [[1.05, 5], [21.33, 5], [21.33, 10.1], [34.71, 10.1], [36.95, -.4], [1.05, -.4]];
group('mass'); poly(West, { w: .9, a: .7, amp: .25 }); poly(Bar, { w: .9, a: .7, amp: .25 }); fill(West, GREY, { ang: 1.4, cost: 22 }); wash(West, '#6e6a64', { ang: 1.4, w: 1.5, a: .16, cost: 12 }); fill(Bar, COAL, { ang: .1, cost: 22 });
for (const y of [26.6, 19.3, 12.1]) line([wx(y), y], [ex(y), y], { w: 2.2 }); poly(West, { w: 4.4, amp: .06, a: 1 }); poly(Bar, { w: 4.4, amp: .06, a: 1 });
for (const y of [30, 23, 15.8, 8.6]) arrow([[ex(y) - 5.4, y], [ex(y) - 2, y - .1], [ex(y) + 2.4, y - .3]], { c: RED, w: 2.6 }, 1.2); arrow([[27.6, 5], [27.6, 8], [27.6, 13]], { c: RED, w: 2.6 }, 1.2);
group('pass'); { const P = [[16.1, 5.6], [21.3, 5.6], [21.3, -1], [16.1, -1]]; G.s.push({ cutout: P, t0: 0, t1: 1 }); G.len = 1; line([16, 5.4], [16, -.9], { w: 4 }); line([21.4, 5.4], [21.4, -.9], { w: 4 }); arrow([[18.9, 17], [18.7, 10], [18.7, 2], [18.7, -8.4]], { c: RED, w: 4 }, 2.3); arrow([[17.3, -7], [17.3, 0], [17.4, 8], [17.6, 14.5]], { c: RED, w: 2.2 }, 1.5); }
group('terr'); { const T = [[4.2, 33.4], [10.7, 33.4], [14.2, 14], ...CUR, [21.3, 5.1], [8.9, 5.1]]; fill(T, AMB, { ang: .7, cost: 20 }); hatch([[4.2, 33.4], [10.7, 33.4], [14.2, 14], [15.3, 5.1], [8.9, 5.1]], .62, 1.74, { c: ORG, a: .8, w: 1, ink: 1 }); for (const y of [26.6, 19.3, 12.1]) line([4 + (33.6 - y) * .168, y], [ex(y), y], { w: 1.2, a: .8 }); curve(CUR, { w: 5, amp: .04, a: 1 }); line([3.9, 33.7], [8.8, 5], { w: 3, a: 1 }); line([10.95, 33.8], [ex(12), 12], { w: 4.4, amp: .05, a: 1 });
  for (const [a, b] of [[[10, 27], [24, 28.4]], [[11.4, 18.6], [27, 20.6]], [[14.6, 9.6], [25.4, 16]]]) arrow([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .8], b], { c: RED, w: 2.2 }, 1.4); }
{ const S = [-9.6, 21]; put(Array.from({ length: 30 }, (_, i) => [S[0] + Math.cos(i * .24) * 1.7, S[1] + Math.sin(i * .24) * 1.7]), { c: RED, w: 2.4, amp: .08 }); for (let i = 0; i < 10; i++) { const a = i * .628; put([[S[0] + Math.cos(a) * 2.4, S[1] + Math.sin(a) * 2.4], [S[0] + Math.cos(a) * 3.5, S[1] + Math.sin(a) * 3.5]], { c: RED, w: 1.9, amp: .05 }); } }

// ---------- section, under the plan ----------
const SX = -4, SY = -43, SK = 1.42, S = (x, h) => [SX + x * SK, SY + h * SK], SB = (x0, h0, x1, h1) => [S(x0, h0), S(x1, h0), S(x1, h1), S(x0, h1)], SR = [SX - 9 * SK, SY - 8, SX + 38.6 * SK, SY + 15.4 * SK];
group('sec'); {
  const t = { w: 1.1, amp: .04 }, L = (a, b, c, d, o = t) => line(S(a, b), S(c, d), { e: .1, ...o });
  halo([S(-5.4, 9), S(4, 9.6), S(11.6, 9)], 4, { g: SY }); halo([S(20.8, 11), S(21.4, 12), S(35.6, 12), S(36.6, 10)], 4.2, { g: SY });
  fill(SB(-4.6, 0, 10.9, 7.6), PAPER, { cost: 6 });
  // the cube standing behind the court
  conc(SB(21.33, 0, 35.6, 12)); panels(SB(21.33, 7.6, 35.6, 12), 6, 2); panels(SB(21.33, 3.9, 27.8, 7.6), 3, 1); wood(SB(27.8, 0, 35.6, 6.3), 4); for (let x = 28; x < 35.5; x += .42) L(x, 0, x, 6.3, { w: 1.3, c: '#22130a', e: 0, amp: .03 }); for (const x of [23.5, 26.2, 28.7, 30.8, 32.8]) { fill(SB(x - .75, 8.4, x + .75, 10.7), COAL, { cost: 1 }); } amber(SB(22.4, 0, 26.4, 3.7), .4); L(24.4, 0, 24.4, 3.7, { w: 1.8 }); L(22.4, 3.05, 26.4, 3.05, { w: 1.8 }); ink(SB(22.4, 0, 26.4, 3.7), 1.8); wood(SB(21.9, 3.7, 26.9, 4.4), 3); ink(SB(21.9, 3.7, 26.9, 4.4), 2); ink(SB(21.33, 0, 35.6, 12), 4.2); shade([S(21.33, 0), S(22.4, 0), S(22.4, 3.6), S(21.33, 7.4)], .34, .9);
  // the shop, cut open
  amber(SB(-4.5, 4.3, 4, 7.5), .5); fill(SB(-4.5, 0, 4, 4), GREY, { cost: 4 }); shade([S(-4.5, 0), S(-4.5, 4), S(1.5, 4)], .36, .8); brick(SB(4, 2.6, 10.8, 7.5), 13, { k: SK });
  { const P = []; for (let i = 0; i <= 12; i++) P.push(S(9.4 - i * .3, i * .195), S(9.4 - i * .3, (i + 1) * .195)); P.push(S(4.6, 2.54)); for (let i = 0; i <= 8; i++) P.push(S(4.6 - i * .28, 2.54 + (i + 1) * .195), S(4.32 - i * .28, 2.54 + (i + 1) * .195)); put(P, { w: 2.6, a: 1, amp: .02 }); put([S(9.4, 1.05), S(5.8, 3.4), S(4.6, 3.5), S(2.1, 5.3)], { w: 1.2 }); }
  for (const P of [SB(-4.75, 0, -4.5, 9.6), SB(-4.5, 4, 4, 4.3), SB(-4.5, 7.5, 11, 7.8), SB(4, 7.8, 4.2, 9.6), SB(10.8, 3.75, 11.02, 8.7)]) { fill(P, COAL, { cost: 1.4 }); ink(P, 1.6); }
  L(10.9, 0, 10.9, 3.75, { w: 1.8 }); { const A = [S(11, 4.42), S(12.4, 3.72), S(12.4, 3.4), S(11, 4.1)]; fill(A, WOOD, { cost: .6 }); ink(A, 2); }
  L(4, 5.3, 4, 4.3); L(4, 5.3, 2, 5.3); for (const [x, h] of [[6, 5], [7.4, 4.3], [8.7, 5.5]]) { L(x, 7.5, x, h + .2, { w: 1.1, e: 0 }); const R = Array.from({ length: 14 }, (_, i) => S(x + Math.cos(i * .5) * .24, h + Math.sin(i * .5) * .24)); fill(R, AMB, { cost: .2 }); put(R, { w: 1.4, amp: .01, step: .3 }); }
  { const R = SB(.8, 0, 1.7, 1.05); wood(R, 2); ink(R, 1.6); }
  put(smooth([S(4.2, 10.7), S(6, 10), S(8, 9.9), S(10.6, 10.6)]), { w: 1.2 }); for (let i = 0; i < 7; i++) { const x = 4.9 + i * .8, h = 9.92 + Math.pow((x - 7.4) / 3.1, 2) * .6; dot(S(x, h), .14, ORG); } L(10.6, 8.7, 10.6, 10.7, { w: 1.4 });
  man(S(-1.5, 4.3), SK); man(S(8.2, 0), SK); man(S(13.2, 0), SK); man(S(6.6, 7.8), SK); man(S(8.6, 7.8), SK); man(S(-1, 0), SK); palm(S(15.4, 0), SK, 5.6); car((x, y) => S(18.4 + x, y - .1));
  put([S(-8.6, -.08), S(38, -.08)], { w: 7, a: 1, amp: .03 }); stones(S(-6, 0)[0], S(36, 0)[0], SY - .1, 5.4);
  arrow([S(9, 9.1), S(13, 8.6), S(17.6, 4.8), S(19.6, 2.8)], { c: RED, w: 3 }, 1.6);
  L(-6.2, 0, -6.2, 7.5, { w: 1.2 }); for (const h of [0, 4.3, 7.5]) L(-6.6, h - .1, -5.8, h + .1, { w: 1.6, e: 0 });
}
say('+7.50', ...S(-7.9, 7.5), 1.35, 'sec'); say('+4.30', ...S(-7.9, 4.3), 1.35, 'sec'); say('0.00', ...S(-7.8, .5), 1.35, 'sec'); say('SECTION', SX - 12, SY - 10.4, 2.7, 'sec', { al: 'left' });

// ---------- elevations, from his 2019 sheets ----------
const elev = (n, X, Y, k) => { const E = (x, h) => [X + x * k, Y + h * k], B = (x0, h0, x1, h1) => [E(x0, h0), E(x1, h0), E(x1, h1), E(x0, h1)], L = (a, b, c, d, w = 1.1, o = {}) => line(E(a, b), E(c, d), { w, amp: .03, e: .08, ...o }); return { E, B, L };
}, shopAt = ({ B, L }, x, k) => { amber(B(x, 0, x + 4, 3.7), .4); L(x + 2, 0, x + 2, 3.7, 1.8); L(x, 3.05, x + 4, 3.05, 1.8); ink(B(x, 0, x + 4, 3.7), 1.9); for (const o of [0, 1.6, 3.2]) { fill(B(x + o, 4.6, x + o + .8, 7), COAL, { cost: .5 }); ink(B(x + o, 4.6, x + o + .8, 7), 1.2); } const A = B(x - .5, 3.72, x + 4.5, 4.42); wood(A, 3); ink(A, 2.2); const R = B(x, 7.86, x + 4, 8.58); fill(R, PAPER, { cost: .5 }); ink(R, 1.3); for (let i = 0; i < 4; i++) { L(x + i, 7.86, x + i + 1, 8.58, 1); L(x + i, 8.58, x + i + 1, 7.86, 1); } },
  slim = ({ B }, x) => { fill(B(x, .73, x + .6, 3.35), COAL, { cost: .4 }); ink(B(x, .73, x + .6, 3.35), 1.2); }, slatw = ({ B, L }, x0, x1, h0, h1) => { fill(B(x0, h0, x1, h1), AMB, { cost: 1 }); for (let x = x0 + .08; x < x1; x += .3) L(x, h0, x, h1, 2.2, { c: '#3a2114', e: 0 }); ink(B(x0, h0, x1, h1), 1.7); };
const EK = 1.3, NX = 60, NY = -43, EX = 124, EY = -43, ELR = [NX - 5, NY - 6, EX + 45 * EK, NY + 17];
group('north'); { const Q = elev('n', NX, NY, EK), { E, B, L } = Q;
  halo([E(-1, 10), E(0, 12), E(35.8, 12), E(36.4, 9.6), E(42.6, 9)], 4, { g: NY });
  fill(B(15.5, 8.7, 35.8, 12), PAPER, { cost: 4 }); fill(B(26, 0, 41.6, 9.6), PAPER, { cost: 4 }); ink(B(15.5, 7.8, 35.8, 12), 2.4); fill(B(16.6, 7.85, 20, 10.4), AMB, { cost: 1 }); ink(B(16.6, 7.85, 20, 10.4), 1.6);
  conc(B(0, 0, 2.24, 12), { c: DARK }); shade(B(0, 0, 2.24, 12), .4, .9); conc(B(2.24, 0, 15.5, 12)); panels(B(2.24, 7.8, 15.5, 12), 5, 1); panels(B(9.6, 3.9, 15.5, 7.6), 3, 1); L(0, 7.6, 15.5, 7.6, 2.4);
  for (const [a, b] of [[2.9, 4.5], [7.75, 9.35], [10.25, 11.85], [12.8, 14.9]]) slatw(Q, a, b, 7.85, 11.3); wood(B(2.24, 0, 9.55, 6.3), 5); for (let x = 2.5; x < 9.5; x += .36) L(x, 0, x, 6.3, 1.6, { c: '#1d1008', e: 0 }); ink(B(2.24, 0, 9.55, 6.3), 2);
  { const x = 10.65; amber(B(x, 0, x + 4, 3.7), .4); L(x + 2, 0, x + 2, 3.7, 1.8); L(x, 3.05, x + 4, 3.05, 1.8); ink(B(x, 0, x + 4, 3.7), 1.9); const A = B(x - .5, 3.72, x + 4.4, 4.42); wood(A, 3); ink(A, 2.2); }
  conc(B(15.5, 0, 21, 7.5), { c: '#c6c3bd' }); fill(B(16.2, 0, 20.3, 4), COAL, { cost: 1.5 }); fill(B(16.2, 4.3, 20.3, 7.4), COAL, { cost: 1.2 }); for (const h of [4.6, 4.9, 5.2]) L(16.2, h, 20.3, h, 1.3, { c: PAPER }); { const T = B(15.5, 7.5, 26, 8.7); conc(T, { c: '#c6c3bd' }); ink(T, 3); } shade([E(15.5, 0), E(16.2, 0), E(16.2, 7.4), E(15.5, 7.4)], .3, .9);
  brick(B(21, 0, 26, 7.5), 18, { k: EK }); for (const x of [21.3, 22.3, 23.6, 25]) slim(Q, x); brick(B(26, 0, 32.7, 8.7), 21, { k: EK }); shopAt(Q, 27.7, EK); ink(B(26, 0, 32.7, 8.7), 3);
  conc(B(32.7, 0, 41.6, 9.6), { c: '#c6c3bd' }); panels(B(32.7, 0, 41.6, 9.6), 5, 3); for (const x of [33.6, 35.1]) { fill(B(x, 4.6, x + 1, 7), COAL, { cost: .5 }); ink(B(x, 4.6, x + 1, 7), 1.3); } ink(B(32.7, 0, 41.6, 9.6), 3.8); ink(B(0, 0, 15.5, 12), 4.2); L(2.24, 0, 2.24, 12, 2.4);
  man(E(-3, 0), EK); man(E(22.6, 0), EK); bush(...E(45, 0), 2.4, 7.5); put([E(-6, -.08), E(47.5, -.08)], { w: 7, a: 1, amp: .03 }); }
say('NORTH ELEVATION', NX - 3, NY - 5, 2.7, 'north', { al: 'left' });
group('east'); { const Q = elev('e', EX, EY, EK), { E, B, L } = Q;
  halo([E(-1, 10), E(0, 12), E(11.6, 12), E(12.4, 9.6), E(38.6, 9.4)], 4, { g: EY });
  conc(B(11.5, 8.6, 37.6, 9.6), { c: '#c6c3bd' }); ink(B(11.5, 8.6, 37.6, 9.6), 2); brick(B(11.5, 0, 37.6, 8.7), 21, { k: EK }); for (const x of [17.4, 24.8, 32.1]) shopAt(Q, x, EK); { const x = 11.9; amber(B(x - .3, 0, x + 1.9, 3.7), .4); ink(B(x - .3, 0, x + 1.9, 3.7), 1.8); wood(B(x - .3, 3.72, x + 2.4, 4.42), 2); ink(B(x - .3, 3.72, x + 2.4, 4.42), 2); fill(B(x + 1.5, 4.6, x + 2.3, 7), COAL, { cost: .4 }); }
  for (const x of [14.7, 16, 22, 23.4, 29.6, 30.9, 36.6]) slim(Q, x); ink(B(11.5, 0, 37.6, 8.7), 3.4); { const A = [E(37.6, 4.42), E(39, 3.72), E(39, 3.45), E(37.6, 4.12)]; fill(A, WOOD, { cost: .4 }); ink(A, 2); }
  conc(B(0, 7.5, 11.6, 12)); panels(B(1, 7.5, 11.6, 12), 4, 1); conc(B(1, 0, 11.5, 7.5)); panels(B(1, 0, 6.3, 7.5), 2, 2); for (const [a, b] of [[3.8, 5.4], [6.3, 7.9], [8.85, 10.95]]) slatw(Q, a, b, 7.85, 11.3); fill(B(.2, 7.9, .75, 11), COAL, { cost: .4 }); ink(B(.2, 7.9, .75, 11), 1.2); wood(B(6.4, 0, 11.5, 6.2), 5); for (let x = 6.6; x < 11.5; x += .36) L(x, 0, x, 6.2, 1.6, { c: '#1d1008', e: 0 }); ink(B(6.4, 0, 11.5, 6.2), 2); { const s = B(2.7, 1.8, 4.9, 3.3); fill(s, PAPER, { cost: .5 }); ink(s, 1.8); }
  ink(B(0, 7.5, 11.6, 12), 4); ink(B(1, 0, 11.5, 7.5), 4); shade([E(11.5, 0), E(12.6, 0), E(14.4, 7.5), E(11.6, 7.5)], .36, 1.05);
  man(E(40.8, 0), EK); man(E(20, 0), EK); bush(...E(-4, 0), 2.2, 6.6); put([E(-7, -.08), E(43, -.08)], { w: 7, a: 1, amp: .03 }); }
say('EAST ELEVATION', EX + 1, EY - 5, 2.7, 'east', { al: 'left' });
say('BRICK', EX + 41, EY + 14.4, 1.5, 'east', { al: 'left', hand: 1 }); { G = groups.east; lead([[EX + 40.4, EY + 14.4], [EX + 37.4 * EK * .74, EY + 14.4], [EX + 34, EY + 9.6]], { dot: 1 }); }

// ---------- perspective, from the true sizes, seen from the corner of the plot ----------
const PX = 60, PY = 2, PR = [PX - 4, PY - 6, PX + 84, PY + 42];
group('per'); {
  const E = [47, 39, 7.6], T = [18, 13.5, 4.6], sub = (a, b) => a.map((v, i) => v - b[i]), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const f = nm(sub(T, E)), r = nm(X(f, [0, 0, 1])), u = X(r, f), pr = p => { const d = sub(p, E), z = Math.max(.5, dt(d, f)); return [PX + 39 + dt(d, r) / z * 60, PY + 18 + dt(d, u) / z * 60]; };
  const N = 10.1, e = y => y > 26.65 ? 10.95 + (33.8 - y) * .1712 : y > 11.8 ? 12.37 + (26.7 - y) * .17 : 14.7 + (11.8 - y) * .1706;
  const W = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return (s, h, z = 0) => pr([a[0] + (b[0] - a[0]) * s / l - (b[1] - a[1]) / l * z, a[1] + (b[1] - a[1]) * s / l + (b[0] - a[0]) / l * z, h]); }, F = (w, s0, h0, s1, h1) => [w(s0, h0), w(s1, h0), w(s1, h1), w(s0, h1)];
  const s1 = W([e(26.7), 26.7], [10.95, 33.8]), s2 = W([e(11.9), 11.9], [e(26.6), 26.6]), s4 = W([e(5), 5], [e(11.7), 11.7]), wN = W([34.71, N], [21.33, N]), wE = W([36.95, -.4], [34.71, N]), wB = W([21.33, 5], [1.05, 5]), wK = W([8.8, 5], [4, 33.6]);
  const court = [[-4, 41], [7, 39], [17, 39.6], [28.3, 33.8], [37.1, 25], [41.2, 6.3], [38, 5], [36, 10.5], [24, 11.4], [16.5, 14], [14.6, 24], [12.2, 33.6]].map(p => pr([...p, 0]));
  // pencil construction first
  const pc = { w: 1, a: .75, amp: .1, e: 1.6 }; for (const P of [F(wN, 0, 0, 13.38, 12), F(wE, 0, 0, 10.74, 12), F(s2, 0, 0, 14.9, 8.7), F(s1, 0, 0, 7.2, 8.7)]) poly(P, pc); put([wN(0, 0), wN(26, 0)], pc); put([wE(10.74, 12), wE(-6, 12)], pc);
  halo([[wE(0, 12)[0] - 1.6, wE(0, 11)[1]], wE(0, 12), wN(0, 12), wN(13.4, 12), wN(13.6, 9.4), s1(7.2, 8.7), [s1(7.2, 8.7)[0] + 2.6, s1(7.2, 7.6)[1]]], 7, { g: PY + 9 });
  // back to front
  { const P = F(wB, 0, 7.8, 20.2, 12); conc(P, { c: DARK }); for (let s = 5; s < 20; s += 3.4) { const q = F(wB, s, 8.4, s + 1.4, 10.4); fill(q, AMB, { cost: .4 }); ink(q, 1); } ink(P, 2.2); } { const P = F(wK, 0, 7.8, 29, 9.6); conc(P, { c: '#c6c3bd' }); ink(P, 1.8); }
  const shop = (w, s) => { const g = F(w, s, 0, s + 4, 3.7); amber(g, .5); put([w(s + 2, 0), w(s + 2, 3.7)], { w: 1.8, amp: .02 }); put([w(s, 3.05), w(s + 4, 3.05)], { w: 1.8, amp: .02 }); ink(g, 1.9); for (const o of [0, 1.6, 3.2]) { const q = F(w, s + o, 4.6, s + o + .8, 7); fill(q, COAL, { cost: .3 }); ink(q, 1.1); } const A = [w(s - .5, 3.72, -1.25), w(s + 4.5, 3.72, -1.25), w(s + 4.5, 4.42), w(s - .5, 4.42)]; const sh = F(w, s - .5, 2.9, s + 4.5, 4.4); shade(sh, .3, .9); wood(A, 3); ink(A, 2.4); }; // -z faces the court
  const br = (w, l, h, rows) => { const P = F(w, 0, 0, l, h); brick(P, rows, { k: 1.25 }); return P; };
  { const P = br(s4, 6.8, 7.5, 16); shop(s4, 1.4); ink(P, 2.2); } { const P = br(s2, 14.9, 8.7, 18); shop(s2, 1.9); shop(s2, 9.1); for (const s of [.6, 6.5, 8, 13.6]) { const q = F(s2, s, .73, s + .7, 3.35); fill(q, COAL, { cost: .3 }); ink(q, 1.1); } ink(P, 3); } { const P = br(s1, 7.2, 8.7, 18); shop(s1, 1.5); ink(P, 3.4); }
  { const c = smooth(CUR, 6), lo = c.map(p => pr([p[0], p[1], 7.5])), hi = c.map(p => pr([p[0], p[1], 8.7])), P = [...lo, ...hi.slice().reverse()]; fill(P, '#d9d6d0', { cost: 3 }); shade([pr([16.2, 5.2, 7.4]), pr([21.3, 5.2, 7.4]), lo[lo.length - 1], lo[12]], .3, .2); fill([pr([16.1, 5, 0]), pr([21.3, 5, 0]), pr([21.3, 5, 7.4]), pr([16.1, 5, 7.4])], COAL, { cost: 2 }); put(lo, { w: 3, amp: .03, a: 1 }); put(hi, { w: 2.6, amp: .03, a: 1 }); }
  for (const [x, y] of [[13, 24], [13.6, 17], [16.2, 11.6]]) man(pr([x, y, 7.8]), 60 / dt(sub([x, y, 0], E), f) * .98);
  { const A = [[10.5, 32], [11.35, 27.4], [12, 22.9], [12.75, 18.3], [13.6, 13.6]]; A.forEach(([x, y]) => put([pr([x, y, 8.7]), pr([x, y, 10.8])], { w: 1.3 })); A.slice(1).forEach((q, i) => { const o = A[i], P = []; for (let j = 0; j <= 10; j++) { const s = j / 10; P.push(pr([lerp(o[0], q[0], s), lerp(o[1], q[1], s), 10.75 - Math.sin(s * Math.PI) * .5])); } put(P, { w: 1.2, amp: .01 }); for (let j = 1; j < 10; j += 2) dot([P[j][0], P[j][1] - .12], .16, ORG); }); }
  // the cube
  { const P = F(wN, 0, 0, 13.38, 12); conc(P, { ang: 1.5 }); panels(F(wN, 0, 7.6, 13.38, 12), 6, 1, .13); panels(F(wN, 7.6, 3.9, 13.38, 7.6), 3, 1, .13); for (const x of [23.48, 26.17, 28.66, 30.83, 32.83]) { const q = F(wN, 34.71 - x - .75, 8.4, 34.71 - x + .75, 10.7); fill(q, COAL, { cost: .5 }); ink(q, 1.2); } put([wN(0, 7.6), wN(13.38, 7.6)], { w: 2 });
    wood(F(wN, .1, 0, 7.5, 6.3), 6); for (let s = .25; s < 7.45; s += .3) put([wN(s, 0), wN(s, 6.3)], { w: 1.4, c: '#1d1008', amp: .03, cost: .8 }); ink(F(wN, .1, 0, 7.5, 6.3), 2.2); { const g = F(wN, 8.7, 0, 12.7, 3.7); amber(g, .5); put([wN(10.7, 0), wN(10.7, 3.7)], { w: 1.8 }); put([wN(8.7, 3.05), wN(12.7, 3.05)], { w: 1.8 }); ink(g, 2); const A = [wN(8.2, 3.72, -1.25), wN(13.2, 3.72, -1.25), wN(13.2, 4.42), wN(8.2, 4.42)]; shade(F(wN, 8.2, 2.9, 13.2, 4.4), .3, .9); wood(A, 3); ink(A, 2.4); }
    const Q = F(wE, 0, 0, 10.74, 12); conc(Q, { c: DARK }); for (const s of [1.7, 4.2, 6.7, 9.2]) { const q = F(wE, 10.74 - s - .75, 8.4, 10.74 - s + .75, 10.7); fill(q, COAL, { cost: .5 }); ink(q, 1.2); } { const q = F(wE, 5.2, 0, 10.7, 6.3); fill(q, '#5d3c26', { cost: 2 }); for (let s = 5.3; s < 10.6; s += .3) put([wE(s, 0), wE(s, 6.3)], { w: 1.4, c: '#140a05', amp: .03, cost: .8 }); ink(q, 2); } shade(Q, .55, .95, { a: .6 }); ink(Q, 4.6); ink(P, 4.6); put([wE(0, 7.6), wE(10.74, 7.6)], { w: 2 }); }
  // ground
  hatch([pr([16, 11.6, 0]), pr([33, 11, 0]), pr([30, 17.5, 0]), pr([17, 17, 0])], .5, .1, { a: .8, w: 1, ink: 1 }); hatch([pr([13.4, 33.4, 0]), pr([15.4, 14, 0]), pr([18, 14, 0]), pr([17, 33.4, 0])], .5, .05, { a: .7, w: .9, ink: 1 });
  for (const k of KERB) { let run = []; for (const q of [...k, k[0]]) { const v = [q[0], q[1], 0], z = dt(sub(v, E), f), d = v[0] > 21 && v[1] < 10.2 || v[0] < e(v[1]) || v[1] < 5; if (z > 9 && !d && pr(v)[0] < PX + 84 && pr(v)[0] > PX - 8) run.push(pr(v)); else { if (run.length > 1) put(run, { w: 1.7, amp: .04 }); run = []; } } if (run.length > 1) put(run, { w: 1.7, amp: .04 }); }
  put([wN(0, 0), wN(13.4, 0)], { w: 6, a: 1, amp: .02 }); put([s2(0, 0), s2(14.9, 0)], { w: 5, a: 1, amp: .02 }); put([s1(0, 0), s1(7.2, 0)], { w: 5, a: 1, amp: .02 }); put([wE(0, 0), wE(10.74, 0)], { w: 6, a: 1, amp: .02 });
  const k = (x, y) => 60 / dt(sub([x, y, 0], E), f), P0 = (x, y, h = 0) => pr([x, y, h]); for (const [x, y] of [[22.4, 13], [13.8, 31.6]]) palm(P0(x, y), k(x, y), 6.6); for (const [x, y] of [[16.4, 22.6], [15.7, 23.5], [14.6, 28.6], [27.6, 12.6], [28.5, 13]]) man(P0(x, y), k(x, y)); for (const [x, y, a] of [[21.2, 18.6, -.3], [22.5, 28.5, -.75]]) car((q, h) => P0(x + Math.cos(a) * q, y + Math.sin(a) * q, h));
  { const q = wN(12.4, 11.4), g = [q[0] + 5, q[1] + 7]; put([g, q], { w: 1.4, amp: .02 }); dot(q, .22); say('CONCRETE', g[0], g[1] + 1.3, 1.6, 'per', { hand: 1 }); const t = wN(4, 3), h = [t[0] - 2, t[1] - 12.5]; put([h, t], { w: 1.4, amp: .02 }); dot(t, .22); say('TIMBER SLATS', h[0], h[1] - 1.4, 1.6, 'per', { hand: 1 }); }
}
say('PERSPECTIVE VIEW', PX - 2, PY - 6.6, 2.7, 'per', { al: 'left' });

// ---------- the board: name, key pieces and the line that ties them ----------
const BX = 148, BY = 0, BR = [-19, -58, 187, 53]; group('board'); {
  const m = [BX + 2, BY + 22]; // the mark: his L around the court, in black, with an orange square
  fill([[m[0], m[1] + 14], [m[0] + 4.4, m[1] + 14], [m[0] + 5.6, m[1] + 4.6], [m[0] + 14, m[1] + 4.6], [m[0] + 14.8, m[1]], [m[0] + 1.6, m[1]]], INK, { cost: 5 }); fill([[m[0] + 7.2, m[1] + 6.4], ...Array.from({ length: 12 }, (_, i) => [m[0] + 7.2 + Math.cos(i / 11 * 1.571) * 7, m[1] + 6.4 + Math.sin(i / 11 * 1.571) * 7])], ORG, { cost: 2 }); // the court inside its arc of road
  put([[BX - 1.6, BY + 44], [BX - 1.6, BY - 22]], { w: 2.4, amp: 0, a: 1 }); for (const y of [BY + 14, BY - 14]) { put(Array.from({ length: 22 }, (_, i) => [BX - 1.6 + Math.cos(i * .31) * 1.3, y + Math.sin(i * .31) * 1.3]), { w: 2, amp: 0, step: .3 }); put([[BX - 1.6, y], [BX - 1.6, y]], { m: 1.2, amp: 0, cost: .3 }); }
  // pieces: concrete panel, brick, slats
  const D = (i) => box4(BX + 2 + i * 12, BY - 12, BX + 12 + i * 12, BY - 2); conc(D(0)); panels(D(0), 2, 2, .2); shade([D(0)[0], D(0)[1], [D(0)[1][0], D(0)[1][1] + 5]], .5, .9); ink(D(0), 3.4); brick(D(1), 12, { k: 2.2 }); ink(D(1), 3.4); wood(D(2), 12); ink(D(2), 3.4);
}
say('THE CUBE', BX + 2, BY + 16.4, 6.6, 'board', { al: 'left', w: 600 }); say('COMMERCIAL COMPLEX', BX + 2, BY + 10.2, 2.45, 'board', { al: 'left' }); say('AL URAIJA, RIYADH', BX + 2, BY + 6.2, 2.45, 'board', { al: 'left' }); say('CONCRETE', BX + 7, BY - 14.6, 1.6, 'board', { hand: 1 }); say('BRICK', BX + 19, BY - 14.6, 1.6, 'board', { hand: 1 }); say('TIMBER', BX + 31, BY - 14.6, 1.6, 'board', { hand: 1 }); say('CONCEPT PLAN', -12, -14, 2.7, 'board', { al: 'left' });

// ---------- timing ----------
const SH = .5; // the map and the plan sketches keep their own clock, half a unit earlier
const PLAY = [['plot', -1.7, -1.6], ['court', -1.59, -1.49], ['mass', -1.46, -1.34], ['pass', -1.31, -1.24], ['terr', -1.20, -1.10], ['sec', -1.0, -.86], ['north', -.76, -.65], ['east', -.68, -.56], ['per', -.45, -.26], ['board', -.2, -.11]], DIAG = ['plot', 'court', 'mass', 'pass', 'terr'];
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);

export function prologue(canvas) {
  const g = canvas.getContext('2d'), off = document.createElement('canvas'), h2 = off.getContext('2d'); let W = 1, H = 1, dpr = 1;
  const size = (w, h, d) => { W = w; H = h; dpr = d; canvas.width = off.width = Math.round(w * d); canvas.height = off.height = Math.round(h * d); };
  const fit = (r, a) => ({ x: (r[0] + r[2]) / 2, y: (r[1] + r[3]) / 2, f: Math.max(r[3] - r[1], (r[2] - r[0]) / a) });
  function view(p) {
    const a = W / H, land = a > 1, plan = land ? { x: 23.5, y: 16.9, f: Math.max(52, 66 / a) } : { x: 17.5, y: 14.5, f: Math.max(74, 57 / a) };
    if (p < -1.14 - SH) { p += SH; const t = sm(-1.85, -1.13, p), F0 = land ? 33000 : 46000, f = Math.exp(lerp(Math.log(F0), Math.log(plan.f), t)), k = (f - plan.f) / (F0 - plan.f), c0 = land ? CITY : geo(24.665, 46.66); return { x: plan.x + (c0[0] - plan.x) * k, y: plan.y + (c0[1] - plan.y) * k, f, r: 33 * Math.PI / 180 * (1 - s5(-1.62, -1.2, p)) }; }
    const V = [plan, fit(SR, a), land ? fit(ELR, a) : fit([NX - 5, NY - 7, NX + 45 * EK, NY + 17], a), fit(PR, a), land ? fit(BR, a) : fit([-17, -57, 58, 50], a), plan], T = [[-1.09, -.99], [-.83, -.73], [-.53, -.43], [-.24, -.13], [-.08, -.02]]; if (land) { V[1].f *= 1.1; V[2].f *= 1.02; V[3].f *= 1.06; } V[1].y -= V[1].f * .04; V[2].y -= V[2].f * .03; V[3].y -= V[3].f * .03;
    let v = { ...V[0], r: 0 }; T.forEach(([s, e], i) => { const t = s5(s, e, p); if (t > 0) { const A = V[i], B = V[i + 1], hop = 1 + (i < 3 ? .22 : 0) * Math.sin(Math.PI * t); v = { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), f: Math.exp(lerp(Math.log(A.f), Math.log(B.f), t)) * hop, r: 0 }; } }); return v;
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
    const out = 1 - sm(-1.17, -1.09, p), aC = band(5200, 11000), aA = (1 - band(9000, 17000)) * band(900, 1900), aN = 1 - band(1100, 2300);
    if (aC > .01) { clear(); set(h2, v); const P = paths.city, c = scr(v, ...CITY); h2.globalAlpha = .75; road(P.green, 7 * m, TH.wadi); h2.globalAlpha = 1; road(P.red, 1.15 * m); road(P.blue, 2.7 * m); flush(aC, 33000 / m, 17500 / m, ...c); }
    if (aA > .01) { clear(); set(h2, v); const P = paths.area, c = scr(v, ...PIN); h2.globalAlpha = .5; road(P.green, .8 * m); h2.globalAlpha = 1; road(P.mag, 1.6 * m); road(P.red, 2.4 * m); road(P.blue, 3.6 * m); flush(aA, 8300 / m, 4300 / m, ...c); }
    if (aN > .01) { clear(); set(h2, v); const P = paths.near, c = scr(v, ...PIN); // streets with their real width: two kerbs and paper between
      const L = [[P.green, 8], [P.mag, 10], [P.blue, 13]]; for (const [q, w] of L) { road(q, Math.max(w, 1.4 * m) + 1.7 * m); if (w > 2.4 * m) road(q, w - .2 * m, TH.paper); } flush(aN * out, 1010 / m, 520 / m, ...c); }
    // names
    const L = (la, lo, t, dy, al, dot) => { const q = scr(v, ...geo(la, lo)); if (dot && al > .01) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = al; g.fillStyle = TH.ink; g.beginPath(); g.arc(q[0], q[1], 3.4, 0, 7); g.fill(); g.globalAlpha = 1; } text(t, q[0], q[1] + dy, fs, al); };
    const cityA = band(13000, 22000); L(24.7114, 46.6744, 'برج المملكة', -16, cityA, 1); L(24.6312, 46.7133, 'المصمك', -16, cityA, 1); L(24.745, 46.578, 'وادي حنيفة', 0, cityA); 
    const na = aN * (1 - band(1000, 1500)) * band(130, 260) * out, sp = (a, b) => { const q = scr(v, a, b); return q; };
    { const A = sp(-240, 41), r = -v.r; text('طريق ابن حزم', A[0], A[1], fs * 1.05, na, { r }); const B = sp(64, -210), C = sp(49, -290); let a = Math.atan2(C[1] - B[1], C[0] - B[0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; text('الدائري الغربي', B[0], B[1], fs * 1.05, na, { r: a }); }
    // the plot
    const q = scr(v, ...PIN), ma = 1 - band(230, 90) * 0 - (1 - band(90, 240)), pop = s5(-1.9, -1.84, p + .03); if (ma > .01) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = ma; g.fillStyle = RED; g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill(); g.strokeStyle = RED; g.lineWidth = 1.6; g.beginPath(); g.arc(q[0], q[1], 17, 0, 7); g.stroke(); g.globalAlpha = 1; text('العريجاء', q[0], q[1] - 36, fs * 1.25, ma * band(2600, 5000), { c: RED, w: 600 }); }
    // north
    const nA = band(120, 400), nx = 46, ny = H > W ? H * .19 : 128; if (nA > .01) { g.save(); g.setTransform(dpr, 0, 0, dpr, nx * dpr, ny * dpr); g.rotate(33 * Math.PI / 180 - v.r); g.globalAlpha = nA; g.strokeStyle = g.fillStyle = TH.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -20); g.stroke(); g.beginPath(); g.moveTo(0, -24); g.lineTo(6, -8); g.lineTo(0, -12); g.lineTo(-6, -8); g.fill(); g.restore(); text('ش', nx + Math.sin(33 * Math.PI / 180 - v.r) * 37, ny - Math.cos(33 * Math.PI / 180 - v.r) * 37, 14, nA); }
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
    set(g, v); const wob = 1 - sm(-.05, -.005, p), notes = 1 - sm(-.055, -.018, p), rest = 1 - sm(-.05, -.015, p), fs = v.f, l = v.x - fs * W / H * .56, rr = v.x + fs * W / H * .56, T = v.y + fs * .56, B = v.y - fs * .56, box = { sec: SR, north: [NX - 8, NY - 8, NX + 66, NY + 24], east: [EX - 10, EY - 8, EX + 64, EY + 24], per: [PX - 8, PY - 10, PX + 88, PY + 48], board: BR };
    for (const [n, a, b] of PLAY) { const D = DIAG.includes(n), t = cl((p - a) / (b - a)); if (t <= 0) continue; const R = D ? [-16, -14, 50, 46] : box[n]; if (R[2] < l || R[0] > rr || R[3] < B || R[1] > T) continue; draw(n, D ? ease(t) : t, v, D ? wob : 1, D ? (n === 'court' && p < -.6 ? 1 - .45 * sm(-1.47, -1.4, p) : 1) : rest, D ? notes : 1);
      for (const w of words) if (w.g === n) { const q = scr(v, w.x, w.y), px = w.s * H / v.f; if (px > 5) text(w.t, q[0], q[1], px, sm(.55, .9, t) * rest, { al: w.al || 'center', d: 'ltr', w: w.w || (w.hand ? 500 : 500), bare: !w.hand }); } set(g, v); }
  } };
}
