// The Base Boulevard, modelled from the April 2019 drawing file. Sheet metres: x along the road, y up the sheet (towards the road).
// Height 0 = ground-floor level (+0.25 on the drawings); upper floor +4.05, roof deck +7.55, top +7.95.
import * as THREE from 'three';
import { Kit, V, wall, wbox, glaze, slab, box, cyl, beam, rnd } from './kit.js';
import { LINES } from './data.js';
const T = .2, F = 4.05, R = 7.55, TOP = 7.95, C30 = Math.cos(Math.PI / 6), S30 = .5;
export const Q = (u, v) => [u * C30 - v * S30, u * S30 + v * C30]; // the turned axes of the angled wing
export const POTS = [], anim = {}, PALMSPOTS = [], TREES = [];

export function build() { const K = new Kit(); site(K); west(K); wing(K); middle(K); terrace(K); south(K); north(K); roofFrame(K); return K; }

const ribs = (K, w, s0, s1, h0, h1, gap = .36, out = .3, tk = .14) => { const n = Math.round((s1 - s0 - tk) / gap); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0 - tk) * i / n; wbox(K, 'slat', w, s, s + tk, h0, h1, -out, 0); } }; // the deep timber fins of his render
const louvre = (K, w, s0, s1, h0, h1, holes = [], gap = .19) => { for (let h = h0; h < h1 - .05; h += gap) { let S = [[s0, s1]]; for (const [a, b, c, d] of holes) if (h + .08 > c && h < d) S = S.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([x, y]) => y - x > .05)); for (const [a, b] of S) wbox(K, 'slat', w, a, b, h, h + .1, -.07, 0, { edges: false }); } };
const rail = (K, a, b, z, H = 1.05) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = { a, d: new THREE.Vector3((b[0] - a[0]) / L, 0, -(b[1] - a[1]) / L) }; w.z = new THREE.Vector3().crossVectors(w.d, new THREE.Vector3(0, 1, 0)); wbox(K, 'rail', w, .02, L - .02, z + .08, z + H - .05, .05, .065, { edges: false }); wbox(K, 'steel', w, 0, L, z + H - .05, z + H, .03, .085); const n = Math.max(1, Math.round(L / 1.35)); for (let i = 0; i <= n; i++) { const c = Math.min(L - .03, Math.max(.03, L * i / n)); wbox(K, 'steel', w, c - .02, c + .02, z, z + H - .05, .035, .08, { edges: false }); } };
const door = (K, w, o, cols = 4, glass = 'glass') => glaze(K, w, o, { cols, transom: o[3] - o[2] > 2.6 ? o[2] + 2.15 : 0, t: .1, glass });
const awn = (K, w, s0, s1, h) => { const at = (s, out, z) => new THREE.Vector3().copy(w.d).multiplyScalar(s).add(V(w.a[0], w.a[1], z)).addScaledVector(w.z, out), b = (p, q, a, c = a) => beam(K, 'steel', [p.x, -p.z, p.y], [q.x, -q.z, q.y], a, c); const n = 4; b(at(s0, 1.25, h - .02), at(s1, 1.25, h - .02), .07, .1); b(at(s0, .03, h + .22), at(s1, .03, h + .22), .07); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; b(at(s, .03, h + .22), at(s, 1.25, h), .05); } const g = new THREE.BufferGeometry().setFromPoints([at(s0, .05, h + .25), at(s0, 1.25, h + .03), at(s1, 1.25, h + .03), at(s0, .05, h + .25), at(s1, 1.25, h + .03), at(s1, .05, h + .25)]); g.computeVertexNormals(); K.add('rail', g, { edges: false }); }; // glass canopy on a steel frame
export function tableSet(K, x, y, z, n = 4, r0 = .4, top = 'white') { cyl(K, top, x, y, z + .72, .42, .03, .42, 28); cyl(K, 'steel', x, y, z + .02, .03, .7, .03, 8, { edges: false }); cyl(K, 'steel', x, y, z, .22, .02, .22, 18, { edges: false }); for (let i = 0; i < n; i++) { const a = r0 + i * Math.PI * 2 / n; chair(K, x + Math.cos(a) * .72, y + Math.sin(a) * .72, a + Math.PI, z); } }
function chair(K, x, y, r, z, m = 'white') { const c = Math.cos(r), s = Math.sin(r), g = (w, d, h, ox, oy, oz, mm, o) => box(K, mm, x + ox * c - oy * s, y + ox * s + oy * c, z + oz, w, d, h, r, o); g(.42, .42, .04, 0, 0, .44, m); g(.04, .4, .34, -.2, 0, .5, m); for (const a of [-1, 1]) for (const b of [-1, 1]) g(.022, .022, .44, a * .18, b * .18, 0, 'steel', { edges: false }); }
function stool(K, x, y, z, m = 'white') { cyl(K, m, x, y, z + .74, .19, .05, .19, 20); cyl(K, 'steel', x, y, z + .02, .022, .72, .022, 8, { edges: false }); cyl(K, 'steel', x, y, z, .19, .02, .17, 18, { edges: false }); cyl(K, 'steel', x, y, z + .27, .13, .015, .13, 16, { edges: false }); }
const flight = (K, x, y0, y1, h0, n, r, w) => { const d = (y1 - y0) / n; for (let i = 0; i < n; i++) box(K, 'conc', x, y0 + d * (i + .5), h0 + r * i, w, Math.abs(d) + .02, r); }; // straight run along y
const hedge = (K, x0, y0, x1, y1, z, h = .5) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .22); for (let i = 0; i <= n; i++) for (let k = 0; k < 2; k++) { const t = i / n, g = new THREE.IcosahedronGeometry(.2 + rnd() * .15, 1); g.scale(1, .85 + rnd() * .3, 1); g.rotateY(rnd() * 6); g.translate(x0 + (x1 - x0) * t + (rnd() - .5) * .2, z + h * (.25 + rnd() * .5), -(y0 + (y1 - y0) * t) + (rnd() - .5) * .3); K.add('green', g, { edges: false }); } };

// ---------- the square: outlines as drawn ----------
export const P1 = [[25.96, 28.01], [24.02, 27.72], [23.76, 27.4], [23.62, 27.01], [23.6, 26.81], [23.62, 24.55], [23.71, 24.25], [23.88, 23.98], [24.11, 23.77], [24.4, 23.63], [24.6, 22.44], [24.69, 21.98], [24.95, 21.59], [25.34, 21.33], [25.8, 21.24], [26.26, 21.33], [27.23, 21.77], [27.46, 21.58], [27.73, 21.45], [28.03, 21.39], [28.61, 21.5], [29.11, 21.71], [29.63, 21.88], [30.16, 22], [30.69, 22.08], [31.24, 22.12], [32.32, 21.99], [32.77, 22.03], [33.04, 22.15], [39.49, 25.89], [39.83, 26.32], [39.94, 26.86], [39.8, 27.39], [39.43, 27.8], [38.92, 28.01], [33.05, 28.01], [33.05, 27.35], [30.2, 27.35], [30.2, 28.01]];
export const P2 = [[59.3, 19.35], [58.16, 19.11], [57.25, 19], [56.33, 18.99], [55.41, 19.09], [54.51, 19.29], [53.64, 19.6], [52.82, 20.01], [51.54, 20.69], [50.32, 21.27], [49.08, 21.8], [47.82, 22.3], [46.87, 22.64], [45.99, 22.86], [45.09, 22.97], [44.19, 22.98], [43.71, 23.02], [43.23, 23.22], [42.82, 23.55], [42.52, 23.98], [42.35, 24.47], [42.31, 24.99], [42.42, 25.5], [42.66, 25.96], [46.04, 28.01], [47.65, 28.01], [47.65, 27.35], [50.44, 27.35], [50.44, 28.01], [51.85, 28], [52.45, 27.74], [52.82, 27.21], [52.87, 26.57], [52.76, 26.26], [53.2, 26], [55.9, 27.1], [59.4, 27.1]];
const inset = (P, d) => { if (P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) d = -d; return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; }); };
function site(K) {
  const E = { edges: false };
  slab(K, 'flag', [[-5, -5], [83.66, -5], [83.66, 29.24], [-5, 29.24]], -.25, 0, [], E);
  // planters: a low rough wall, grass, and the raised sitting floor inside (+0.76 on his sheet, 0.5 above the square)
  for (const [P, G] of [[P1, [[25.6, 27.75], [33, 27.2], [39.2, 27.7], [39.6, 26.8], [39.2, 26], [35.2, 23.6], [33.4, 25.31], [27, 25.31]]], [P2, [[42.6, 25.2], [46.1, 27.75], [52.2, 27.5], [52.5, 26.6], [52.2, 25.9], [50.6, 25.2]]]]) {
    slab(K, 'panel', P, 0, .5, [inset(P, .2)], { angle: 40 }); slab(K, 'conc', inset(P, .2), 0, .44, [], E); slab(K, 'grass', G, .44, .53, [], E); }
  slab(K, 'grass', [[42.7, 24.5], [43.3, 23.55], [45, 23.35], [47.8, 22.55], [50.7, 21.35], [53.2, 20.1], [54.8, 19.55], [55.2, 19.75], [52.6, 21.4], [49.2, 22.9], [46.5, 23.8], [44, 24.2]], .44, .52, [], E); slab(K, 'grass', [[24.9, 24.2], [24.95, 22.2], [25.8, 21.55], [27.1, 22.2], [28, 21.7], [29.8, 22.3], [32.6, 22.3], [34, 23], [31, 22.95], [28, 22.9], [26.2, 23]], .44, .52, [], E);
  for (const [x, y, r] of [[48.3, 22.2, -.42], [31.1, 22.25, .05], [25.6, 27.6, -.8], [52.9, 25.6, .5]]) for (let i = 0; i < 2; i++) box(K, 'conc', x + Math.sin(r) * i * .34 * (y > 25 ? -1 : 1), y - Math.cos(r) * (.2 - i * .34) * (y > 25 ? -1 : 1), 0, 1.9, .36, .17 * (i + 1), r);
  // timber benches as drawn
  const bench = (x0, y0, x1, y1, z = .44) => { const w = x1 - x0, d = y1 - y0; box(K, 'boards', (x0 + x1) / 2, (y0 + y1) / 2, z + .33, w, d, .1); for (const s of [-1, 1]) w > d ? box(K, 'boards', (x0 + x1) / 2 + s * (w / 2 - .12), (y0 + y1) / 2, z, .12, d - .04, .33) : box(K, 'boards', (x0 + x1) / 2, (y0 + y1) / 2 + s * (d / 2 - .12), z, w - .04, .12, .33); };
  for (const b of [[53.35, 23.4, 53.8, 25.25], [54.2, 23.7, 54.65, 25.55], [55, 23.75, 55.45, 25.6], [55.8, 23.5, 56.25, 25.3], [53.35, 21.25, 53.8, 23.1], [54.2, 21, 54.65, 22.85], [55, 20.75, 55.45, 22.6], [55.8, 20.5, 56.25, 22.3], [25.95, 22.65, 26.4, 24.5], [28.95, 24.45, 30.8, 24.9], [31, 23.75, 32.85, 24.2], [43.3, 24.45, 45.15, 24.9]]) bench(...b); bench(30.3, 27.45, 32.95, 27.9, 0); bench(47.75, 27.45, 50.35, 27.9, 0); bench(9.95, 16.25, 11.75, 16.7, 0); bench(9.5, 14.3, 9.92, 16.1, 0);
  // stage against the stone wall and its water sheet
  { const S = []; for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + Math.PI * i / 16; S.push([59.3 + Math.cos(a) * 2.45, 22.59 + Math.sin(a) * 2.85]); } S.push([61.28, 19.74], [61.28, 25.44]); slab(K, 'boards', S, .44, .6, [], { angle: 40 }); slab(K, 'conc', S, 0, .44, [], E); box(K, 'conc', 61.12, 22.6, .6, .3, 5.4, 2.3); box(K, 'dark', 60.95, 22.6, .6, .06, 1.75, 2.1); box(K, 'water', 60.9, 22.6, .85, .03, 1.5, 1.7); box(K, 'steel', 60.86, 22.6, 2.5, .2, .9, .06); }
  // square stone boxes with palms or low shrubs, on the paving
  for (const [x, y, r] of [[11.65, 15.35, 0], [36.85, 19.2, 0], [44, 19.2, 0], [58.1, 16.7, -.8], [59.75, 15.05, -.8]]) { box(K, 'conc', x, y, 0, 1.2, 1, .45, r); box(K, 'soil', x, y, .43, 1, .8, .03, r, E); POTS.push([x, y, .44, 1.1]); }
  for (const [x, y, r] of [[21.95, 13.9, .524], [68.05, 12.05, 0], [72.05, 12.05, 0]]) { box(K, 'conc', x, y, 0, 2.2, .95, .45, r); box(K, 'boards', x, y, .45, 2.2, .95, .06, r); }
  box(K, 'conc', 61.45, 8.25, 0, 1.8, 1.95, .5); PALMSPOTS.push([61.45, 8.25, 4.9]); for (const p of [[27.75, 27.1, 5.4], [35.6, 25.6, 5], [44.85, 25.9, 5.2], [51.6, 26.9, 5.4], [58.1, 26.6, 5]]) PALMSPOTS.push([p[0], p[1], p[2], .5]);
  for (const [x, y] of [[29.6, 27.7], [36.9, 26.9], [48.9, 26.6]]) TREES.push([x, y, .5, .8]);
}

// ---------- west block: stores 1 and 2 ----------
function west(K) {
  // ground, dark board-marked concrete
  const A = wall(K, 'dark', [0, 14], [9.35, 14], T, 0, F - .3, [[.75, 2.85, 0, 2.8], [6.6, 8.9, 0, 2.8]]); door(K, A, [.75, 2.85, 0, 2.8], 3); door(K, A, [6.6, 8.9, 0, 2.8], 3);
  wall(K, 'dark', [9.35, 14], [9.35, 17], T, 0, F - .3); wall(K, 'dark', [9.35, 16.95], [14.7, 16.95], T, 0, TOP, [[.5, 2.5, F + .05, F + 2.5]]);
  const D = wall(K, 'dark', [14.7, 16.95], [21.72, 21], T, 0, TOP, [[.35, 7.4, 0, 3.2], [1, 3.6, F + .1, F + 2.6], [4.6, 7, F + .1, F + 2.6]]); door(K, D, [.35, 7.4, 0, 3.2], 6); for (const o of [[1, 3.6, F + .1, F + 2.6], [4.6, 7, F + .1, F + 2.6]]) glaze(K, D, o, { cols: 2 });
  const E = wall(K, 'dark', [21.72, 21], [21.72, 27], T, 0, TOP, [[.4, 3.1, 0, 3.2], [1, 2.7, F + .1, F + 2.6]]); door(K, E, [.4, 3.1, 0, 3.2], 3); glaze(K, E, [1, 2.7, F + .1, F + 2.6], { cols: 2 });
  const N = wall(K, 'dark', [21.72, 27], [4.1, 27], T, 0, TOP, [[2.35, 8.35, F + .35, 6.9], [12.8, 17.1, .1, 7.3]]); // the road front: planted niche and the tall stair window
  glaze(K, N, [12.8, 17.1, .1, 7.3], { cols: 3, transom: 4 }); wbox(K, 'conc', N, 2.35, 8.35, F - .75, F + .75, -.42, .02); hedge(K, 13.55, 27.15, 19.2, 27.15, F + .7, .4);
  wall(K, 'panel', [13.35, 24.3], [21.5, 24.3], .12, F, R, [[.6, 6.6, F, F + 2.7]]); 
  wall(K, 'dark', [4.1, 24.25], [0, 24.25], T, 0, F - .3); const W = wall(K, 'dark', [0, 24.25], [0, 14], T, 0, F - .3, [[.35, 7, 0, 2.6]]); louvre(K, W, .35, 7, .05, 2.6, [], .16); ribs(K, W, .5, 5.6, 0, TOP, .46, .34, .16); // service yard doors and the tall fins
  wall(K, 'plaster', [4.5, 24.2], [4.5, 17], T, 0, F - .3); wall(K, 'plaster', [.2, 17], [4.5, 17], .15, 0, F - .3); wall(K, 'plaster', [9.35, 26.8], [9.35, 20.6], .15, 0, F - .3); wall(K, 'plaster', [9.35, 20.6], [13.3, 20.6], .15, 0, F - .3, [[1, 1.9, 0, 2.2]]); wall(K, 'plaster', [13.3, 20.6], [13.3, 26.8], .15, 0, F - .3, [[4.2, 4.9, 0, 2.2]]); wall(K, 'plaster', [13.4, 24.1], [16, 24.1], .12, 0, F - .3, [[.6, 1.8, 0, 2.2]]); wall(K, 'plaster', [16, 24.1], [16, 26.8], .12, 0, F - .3);
  // upper room in plain concrete, opening on its terrace
  const U = wall(K, 'panel', [4.1, 27], [4.1, 16.95], T, F, TOP, [[3.7, 6.2, F + .02, F + 2.7], [7, 9.1, F + .02, F + 2.7]]); door(K, U, [3.7, 6.2, F + .02, F + 2.7], 3); door(K, U, [7, 9.1, F + .02, F + 2.7], 3); wall(K, 'panel', [4.1, 27], [4.1, 24.25], T, 0, F);
  const U2 = wall(K, 'panel', [4.1, 16.95], [9.35, 16.95], T, F, TOP, [[1.6, 3.9, F + .02, F + 2.7]]); door(K, U2, [1.6, 3.9, F + .02, F + 2.7], 3);
  slab(K, 'conc', [[4.7, 14.2], [9.15, 14.2], [9.15, 17.1], [14.6, 17.1], [21.5, 21.1], [21.5, 26.8], [4.7, 26.8]], -.02, .015, [], { edges: false }); slab(K, 'conc', [[.2, 14.2], [4.7, 14.2], [4.7, 24], [.2, 24]], -.02, .012, [], { edges: false });
  slab(K, 'plaster', [[0, 14], [9.35, 14], [9.35, 16.95], [14.7, 16.95], [21.6, 20.95], [21.6, 26.9], [4.1, 26.9], [4.1, 24.25], [0, 24.25]], F - .3, F, [[[4.4, 24.2], [9.1, 24.2], [9.1, 26.7], [4.4, 26.7]]]);
  slab(K, 'plaster', [[4.2, 17.05], [14.7, 17.05], [21.6, 21.05], [21.6, 26.9], [4.2, 26.9]], R - .3, R);
  slab(K, 'plank', [[.1, 14.1], [9.25, 14.1], [9.25, 16.85], [4.1, 16.85], [4.1, 24.15], [.1, 24.15]], F, F + .02, [], { edges: false }); rail(K, [9.3, 17], [9.3, 14.05], F); rail(K, [9.3, 14.05], [.05, 14.05], F); rail(K, [.05, 14.05], [.05, 24.2], F); 
  { const g = i => 18.9 + i * .46; for (let i = 0; i < 11; i++) box(K, 'slat', 2, g(i), TOP - .2, 4.4, .16, .2); box(K, 'slat', -.2, 21.2, TOP - .02, .34, 5.1, .1); } // fins turned over as a pergola
  tableSet(K, 2, 15.4, F + .02, 4, .3); tableSet(K, 5.6, 15.4, F + .02, 4, .9); tableSet(K, 1.7, 18.3, F + .02, 3, .2);
  // stair behind the tall window
  { const r = F / 23; let h = 0; for (let i = 0; i < 9; i++) { box(K, 'conc', 8.55, 23.3 + i * .27, h, 1.1, .29, r); h += r; } h += 0; box(K, 'conc', 8.4, 26.25, h - .1, 1.4, 1.1, .1 + r); h += r; for (let i = 0; i < 8; i++) { box(K, 'conc', 7.6 - i * .28, 26.2, h, .3, 1.1, r); h += r; } box(K, 'conc', 4.95, 26.2, h - .1, .9, 1.1, .1 + r); }
  // fire bowl on the corner of the roof
  box(K, 'conc', 20.45, 25.6, R, 1.8, 1.8, .55); cyl(K, 'conc', 20.45, 25.6, TOP + .12, .42, .5, .95, 28); cyl(K, 'soil', 20.45, 25.6, TOP + .55, .85, .04, .85, 24, { edges: false }); for (let i = 0; i < 9; i++) { const g = new THREE.ConeGeometry(.09 + rnd() * .1, .5 + rnd() * .7, 6); const a = i * 2.4; g.translate(20.45 + Math.cos(a) * .33, TOP + .85 + rnd() * .15, -25.6 + Math.sin(a) * .33); K.add('fire', g, { edges: false }); }
  tableSet(K, 13, 15.6, .01, 4, .2); tableSet(K, 16.2, 16.6, .01, 4, .7); tableSet(K, 19, 18.2, .01, 4, .4);
}

// ---------- the angled wing: kiosk, cafe under the terrace, lift and lobby ----------
function wing(K) {
  const a = Q(1.86, 3.15), b = Q(8.05, 3.15), c = Q(8.05, -1);
  // ground kiosk wrapped in timber
  const k = wall(K, 'boards', b, a, T, 0, F - .15, [[2.1, 4.2, 1, 2.9]]); glaze(K, k, [2.1, 4.2, 1, 2.9], { cols: 2 }); awn(K, k, 1.9, 4.4, 3);
  const k2 = wall(K, 'boards', a, [0, 0], T, 0, F - .15, [[.7, 1.3, .9, 2.8]]); glaze(K, k2, [.7, 1.3, .9, 2.8]);
  // the concrete volume above it, with the drawn L-shaped window
  const u0 = [2.02, 4.72], up = wall(K, 'panel', b, u0, T, F - .15, TOP, [[1.6, 5.2, 6.55, 7.15]]); glaze(K, up, [1.6, 5.2, 6.55, 7.15], { cols: 4, glass: 'darkglass' });
  const uw = wall(K, 'panel', u0, [4.6, 0], T, F - .15, TOP, [[.5, 1.1, 5, 7.15], [1.1, 3.6, 6.55, 7.15]]); glaze(K, uw, [.5, 1.1, 5, 7.15], { cols: 1, glass: 'darkglass' }); glaze(K, uw, [1.1, 3.6, 6.55, 7.15], { cols: 3, glass: 'darkglass' });
  slab(K, 'plaster', [a, [0, 0], [4.6, 0], u0], F - .3, F - .15); 
  wall(K, 'panel', c, b, T, 0, TOP); wall(K, 'panel', [0, 0], [17.7, 0], T, 0, F); wall(K, 'panel', [4.6, 0], [17.7, 0], T, F, TOP);
  // back of the cafe: folding doors either side of the counter, room with the kitchen behind
  const w = wall(K, 'boards', Q(16.55, -1), c, T, 0, F - .3, [[.45, 1.55, 0, 2.4], [1.6, 6.75, 1.05, 3], [6.85, 7.95, 0, 2.4]]); glaze(K, w, [.45, 1.55, 0, 2.4], { cols: 2 }); glaze(K, w, [6.85, 7.95, 0, 2.4], { cols: 2 });
  const wu = wall(K, 'boards', Q(16.55, -1), c, T, F, TOP, [[.7, 3.1, F + .02, F + 2.6], [3.9, 7.4, F + .02, F + 2.6]]); door(K, wu, [.7, 3.1, F + .02, F + 2.6], 3); door(K, wu, [3.9, 7.4, F + .02, F + 2.6], 4);
  slab(K, 'plank', [Q(8.05, -1), Q(17, -1), Q(17, 4.05), Q(8.05, 4.05)], 0, .03, [], { edges: false }); slab(K, 'conc', [[4.4, .2], [17.6, .2], [17.7, 3], Q(16.55, -1), c], -.02, .015, [], { edges: false });
  // the counter, four metres of it out under the terrace
  const m = (u, v, h0, wd, d, h, mat, o) => box(K, mat, ...Q(u, v), h0, wd, d, h, Math.PI / 6, o);
  m(12.4, .55, 0, 4.9, .5, 1.02, 'panel'); m(12.4, .6, 1.02, 5.1, .75, .05, 'marble'); m(9.75, -.4, 0, .45, 1.45, 1.02, 'panel'); m(9.7, -.4, 1.02, .6, 1.5, .05, 'marble'); m(15.05, -.4, 0, .45, 1.45, 1.02, 'panel'); m(15.1, -.4, 1.02, .6, 1.5, .05, 'marble'); for (let i = 0; i < 38; i++) m(10.05 + i * .126, .815, .08, .05, .03, .86, 'slat', { edges: false }); m(12.4, .83, .03, 4.9, .02, .03, 'lamp', { edges: false });
  m(12.4, -1.25, 0, 5, .7, .9, 'steel'); m(12.4, -1.25, .9, 5.05, .74, .04, 'marble'); m(11.3, -1.25, .94, .85, .55, .42, 'steel'); m(11.3, -1.25, 1.36, .8, .5, .03, 'brass'); for (const d of [-.25, 0, .25]) m(11.3 + d, -.93, 1.05, .06, .1, .1, 'steel'); m(13.4, -1.3, .94, .3, .4, .5, 'steel'); m(13.85, -1.3, .94, .25, .4, .55, 'steel');
  m(14.2, .55, 1.07, 1, .45, .03, 'steel'); m(14.2, .55, 1.1, 1, .45, .3, 'glass', { edges: false }); for (let i = 0; i < 8; i++) { const q = Q(13.85 + (i % 4) * .23, .45 + Math.floor(i / 4) * .2); cyl(K, 'canvas', q[0], q[1], 1.1, .07, .06, .05, 10, { edges: false }); }
  for (const h of [1.75, 2.2, 2.65]) { m(12.4, -2.4, h, 4.8, .28, .035, 'boards'); for (let i = 0; i < 30; i++) { const q = Q(10.15 + i * .155 + rnd() * .04, -2.4), t = rnd(); t < .4 ? cyl(K, 'white', ...q, h + .035, .045, .1, .05, 8, { edges: false }) : t < .7 ? cyl(K, 'brass', ...q, h + .035, .05, .2, .05, 8, { edges: false }) : cyl(K, 'bottle', ...q, h + .035, .04, .26, .02, 8, { edges: false }); } m(12.4, -2.52, h - .03, 4.7, .02, .02, 'lamp', { edges: false }); } m(12.4, -2.62, 0, 5.4, .1, 3.6, 'plaster');
  for (let i = 0; i < 7; i++) stool(K, ...Q(10.2 + i * .74, 1.45), .03); for (const v of [-.75, -.1]) stool(K, ...Q(9.05, v), .03);
  for (let i = 0; i < 6; i++) { const q = Q(10.4 + i * .8, .6); cyl(K, 'steel', q[0], q[1], 2.55, .006, 1.2, .006, 5, { edges: false }); const g = new THREE.SphereGeometry(.13, 18, 12); g.translate(q[0], 2.45, -q[1]); K.add('lamp', g, { edges: false }); }
  for (const u of [9.4, 15.4]) tableSet(K, ...Q(u, 2.9), .03, 4, .6 + u, 'marble');
  // terrace over the cafe, its rails, and the timber lid on fins above it
  slab(K, 'panel', [c, Q(16.95, -1), Q(16.95, .95), Q(16.95, 4.1), Q(7.95, 4.1), Q(7.95, 3.15), b], F - .3, F, [], { angle: 40 }); slab(K, 'plank', [c, Q(16.95, -1), Q(16.95, 4), Q(8.05, 4)], F, F + .02, [], { edges: false }); rail(K, Q(16.95, 4.05), Q(8, 4.05), F); rail(K, Q(16.95, 1.1), Q(16.95, 4.05), F);
  for (let i = 0; i < 19; i++) { const q = Q(8.3 + i * .48, 1.4); box(K, 'slat', q[0], q[1], TOP - .28, .12, 5, .24, Math.PI / 6); } { const q = Q(12.5, 3.85); box(K, 'slat', q[0], q[1], TOP - .3, 9, .14, .28, Math.PI / 6); } for (const u of [14.9, 15.25, 15.6, 15.95, 16.3, 16.65]) { const q = Q(u, 3.85); box(K, 'slat', q[0], q[1], 0, .13, .26, TOP - .05, Math.PI / 6); }
  for (const u of [9.6, 11.8, 14]) tableSet(K, ...Q(u, 1.9), F + .02, 4, u);
  slab(K, 'plaster', [[4.7, .1], [17.7, .1], [17.7, 3.1], Q(16.55, -1), c], F - .3, F); slab(K, 'plaster', [u0, [4.7, .1], [22.3, .1], [22.3, 8.9], Q(18.2, .95), Q(16.6, .95), Q(16.55, -1), c, b], R - .3, R);
  // lift tower in timber
  const L = [[15, 7.35], [16.45, 5.05], [18.75, 6.3], [17.3, 8.7]]; wall(K, 'boards', L[0], L[1], T, 0, TOP); wall(K, 'boards', L[1], L[2], T, 0, TOP); const dl = wall(K, 'boards', L[2], L[3], T, 0, TOP, [[.85, 1.95, 0, 2.2], [.85, 1.95, F, F + 2.2]]); wall(K, 'boards', L[3], L[0], T, 0, TOP); anim.dl = dl; anim.shaft = L;
  wall(K, 'plaster', [16.5, 5.1], [17.75, 3], .15, 0, F); wall(K, 'plaster', [17.7, 3.05], [22.4, 3.05], .15, 0, R, [[.3, 1.1, 0, 2.2], [2.9, 3.7, 0, 2.2]]); wall(K, 'plaster', [20.05, 0], [20.05, 3.05], .12, 0, F); wall(K, 'plaster', [17.7, 3.05], [17.7, .1], .15, 0, R);
  { const r = F / 24; let h = 0; for (let i = 0; i < 13; i++) { box(K, 'conc', 21.75, 8.35 - i * .29, h, 1.15, .31, r); h += r; } box(K, 'conc', 21.55, 3.95, h - .1, 1.55, 1.45, .1 + r); h += r; for (let i = 0; i < 6; i++) { box(K, 'conc', 20.6 - i * .28, 3.85, h, .3, 1.25, r); h += r; } box(K, 'conc', 18.4, 4, h - .1, 1.5, 1.5, .1 + r); h += r; for (let i = 0; i < 3; i++) { box(K, 'conc', 18.35, 4.88 + i * .27, h, 1.2, .29, r); h += r; } slab(K, 'panel', [[17.72, 5.68], [20.25, 5.68], [20.25, 8.95], [16.35, 8.85], [17.32, 8.74], [18.78, 6.32]], F - .22, F + .02, [], { angle: 40 }); rail(K, [20.2, 5.72], [20.2, 8.9], F); rail(K, [19, 5.72], [20.2, 5.72], F); rail(K, [22.35, 9.05], [20.25, 8.95], F); }
  slab(K, 'conc', [[17.7, 3.1], [22.3, 3.1], [22.3, 9], Q(17.3, 1)], 0, .06, [], { edges: false }); { const q = Q(17, .6); box(K, 'panel', q[0], q[1], 0, .5, .7, F - .3, Math.PI / 6); }
}

// ---------- middle block: stores 5 to 10 ----------
function middle(K) {
  const H = F - .3;
  wall(K, 'panel', [17.7, 0], [78.7, 0], T, 0, TOP, [27.8, 35.2, 42.4, 44.5, 56.6].map(x => [x - 17.7, x - 16.7, 0, 2.2]).concat([[7.4, 8.6, 1.7, 2.3], [14.9, 16, 1.7, 2.3], [22, 23.2, 1.7, 2.3], [31, 32.2, 1.7, 2.3], [36.4, 37.6, 1.7, 2.3]]));
  for (const x of [27.8, 35.2, 42.4, 44.5, 56.6]) box(K, 'steel', x + .5, .08, 0, 1, .05, 2.2); for (const [a, b] of [[17.2, 23.4], [35.4, 38.9], [49.8, 53.2], [69.6, 73]]) { box(K, 'conc', (a + b) / 2, -.5, F - .2, b - a, 1, .2); rail(K, [a, -.98], [b, -.98], F, .9); }
  // party walls, straight through both floors
  for (const x of [29.7, 36.9, 44.1, 51.3]) { wall(K, 'plaster', [x + .1, .1], [x + .1, 11.3], T, 0, R); wall(K, 'plaster', [x + .1, 11.3], [x + .1, 18.2], T, 0, H); }
  wall(K, 'panel', [22.4, 9], [22.4, 0], T, 0, TOP); wall(K, 'panel', [58.6, 0], [58.6, 11.5], T, 0, TOP, [[3.4, 4.9, F, F + 2.3]]);
  // store 6 behind the lobby, store 5 on the angle
  const d = wall(K, 'panel', [26.75, 11.5], [22.4, 9], T, 0, H, [[.3, 4.5, 0, 2.8]]); door(K, d, [.3, 4.5, 0, 2.8], 4); const s5 = wall(K, 'boards', [24.5, 15.45], [26.75, 11.5], T, 0, H, [[.5, 4, 0, 3.2]]); door(K, s5, [.5, 4, 0, 3.2], 3); wall(K, 'plaster', [26.75, 11.4], [29.7, 11.4], .15, 0, H);
  const f5 = wall(K, 'panel', [29.65, 18.42], [24.5, 15.45], T, 0, H, [[1, 5, 0, 3]]); door(K, f5, [1, 5, 0, 3], 4);
  // the front on the square
  const N = wall(K, 'panel', [51.45, 18.4], [29.65, 18.4], T, 0, H, [[3.65, 6.25, 0, 2.8], [9.35, 12.3, 0, 2.8], [16.95, 19.85, 0, 2.8]]); anim.N = N;
  door(K, N, [3.65, 6.25, 0, 2.8], 2, 'darkglass'); for (let i = 1; i < 9; i++) wbox(K, 'steel', N, 3.7, 6.2, i * .31 - .025, i * .31 + .025, .02, .07, { edges: false }); door(K, N, [9.35, 12.3, 0, 2.8], 2); door(K, N, [16.95, 19.85, 0, 2.8], 2); awn(K, N, 9.1, 12.55, 2.86); awn(K, N, 16.7, 20.1, 2.86);
  wall(K, 'panel', [51.45, 11.4], [51.45, 18.4], T, 0, H); const s10 = wall(K, 'panel', [58.6, 11.5], [51.45, 11.5], T, 0, H, [[1.8, 5.8, 0, 2.8]]); door(K, s10, [1.8, 5.8, 0, 2.8], 4);
  for (const p of [[[22.6, .1], [58.4, .1], [58.4, 11.4], [22.6, 11.4]], [[29.8, 11.4], [51.3, 11.4], [51.3, 18.25], [29.8, 18.25]], [[26.8, 11.5], [29.8, 11.5], [29.8, 18.3], [24.7, 15.4]]]) slab(K, 'conc', p, -.02, .015, [], { edges: false });
  slab(K, 'plaster', [[22.4, .1], [58.5, .1], [58.5, 11.4], [22.4, 11.4]], H, F); slab(K, 'panel', [Q(16.7, .95), Q(17.3, .95), [29.6, 18.35], [51.4, 18.35], [58.55, 11.5], [58.55, 11.35], [22.4, 11.35], [22.4, 8.9], Q(18.3, -.55)], H, F, [], { angle: 40 });
  // upper rooms: five long glass fronts under one roof
  const U = wall(K, 'panel', [58.6, 11.5], [22.4, 11.5], T, F, TOP, [[1.4, 5.8, F, F + 2.75], [8.3, 13, F, F + 2.75], [15.8, 20.3, F, F + 2.75], [22.8, 27.6, F, F + 2.75], [30.6, 35.4, F, F + 2.75]]); for (const o of [[1.4, 4.1], [8.3, 13], [15.8, 20.3], [22.8, 27.6], [30.6, 35.4]]) { glaze(K, U, [...o, F, F + 2.75], { cols: 4, transom: F + 2.1 }); }
  slab(K, 'plaster', [[22.4, .1], [58.5, .1], [58.5, 11.4], [22.4, 11.4]], R - .3, R); for (const x of [26, 33.3, 40.5, 47.7, 55]) { box(K, 'lamp', x, 5.5, R - .34, .08, 6, .03, 0, { edges: false }); box(K, 'lamp', x, 7, H - .04, .08, 7, .03, 0, { edges: false }); } for (const x of [33.3, 40.5, 47.7]) box(K, 'lamp', x, 15, H - .04, 4, .08, .03, 0, { edges: false });
  // plain fittings so the shops are not empty from the square
  for (const [x0, k] of [[30, 0], [37.2, 1], [44.4, 2]]) { box(K, 'oak', x0 + 3.4, 11.9, 0, 4, .7, 1.02); box(K, 'marble', x0 + 3.4, 11.9, 1.02, 4.1, .8, .05); box(K, 'boards', x0 + 3.4, 11.5, 0, 5.4, .08, 3.4); for (const h of [1.6, 2.1, 2.6]) box(K, 'steel', x0 + 3.4, 11.68, h, 4.6, .28, .03); for (const [a, b] of [[1.5, 16.2], [5.6, 16], [3.5, 14.4]]) tableSet(K, x0 + a, b, .015, 4, a + k, 'marble'); }
  // small rooms at the back
  for (const x of [22.6, 29.9, 37.1, 49.2, 51.6]) { wall(K, 'plaster', [x + 2, .2], [x + 2, 2.2], .1, 0, H, [[.9, 1.7, 0, 2.2]]); wall(K, 'plaster', [x + 2, 2.2], [x, 2.2], .1, 0, H); }
  wall(K, 'plaster', [61.35, 3.1], [58.6, 3.1], .15, 0, F, [[1.4, 2.2, 0, 2.2]]); wall(K, 'plaster', [61.35, 3.1], [61.35, .1], .12, 0, R); slab(K, 'panel', [[58.6, .1], [61.45, .1], [61.45, 4], [62.9, 4], [62.9, 5.3], [58.6, 5.3]], H, F); rail(K, [62.9, 5.25], [58.6, 5.25], F); wall(K, 'plaster', [61.35, 3.1], [58.6, 3.1], .15, F, R, [[1.4, 2.2, F, F + 2.2]]);
}

// ---------- the upper showroom, store 10: the way from the terrace to the roof bar ----------
function gallery(K) { const z = F + .015, X = { edges: false };
  slab(K, 'conc', [[51.55, .1], [58.4, .1], [58.4, 11.4], [51.55, 11.4]], F, z, [], X);
  const art = [[.32, .30, .28], 0]; for (const [y, w, h, m] of [[9.3, 1.5, 1.9, 'dark'], [6.9, 1.9, 1.3, 'boards'], [4.6, 1.3, 1.9, 'brass'], [2.2, 1.7, 1.2, 'panel']]) { box(K, 'steel', 51.6, y, F + 1.5 - h / 2 + .1, .05, w + .1, h + .1, 0); box(K, m, 51.64, y, F + 1.5 - h / 2 + .15, .04, w, h, 0, X); }
  for (const [y, w, h, m] of [[9, 1.6, 1.5, 'boards'], [6.7, 1.3, 1.9, 'dark']]) { box(K, 'steel', 58.36, y, F + 1.55 - h / 2, .05, w + .1, h + .1); box(K, m, 58.32, y, F + 1.6 - h / 2, .04, w, h, 0, X); }
  const plinth = (x, y, h, r = 0) => { box(K, 'white', x, y, z, .55, .55, h, r); return z + h; };
  { let t = plinth(53.1, 8.7, .95); const g = new THREE.TorusKnotGeometry(.17, .05, 90, 12, 2, 3); g.translate(53.1, t + .27, -8.7); K.add('brass', g, X); t = plinth(53, 5.7, 1.05, .3); for (let i = 0; i < 5; i++) box(K, 'boards', 53, 5.7, t + i * .1, .42 - i * .07, .42 - i * .07, .09, i * .35); t = plinth(56.9, 7.7, .85); const q = new THREE.SphereGeometry(.2, 26, 18); q.scale(1, 1.25, 1); q.translate(56.9, t + .24, -7.7); K.add('conc', q, X); t = plinth(54.6, 3.1, 1); for (const a of [0, .5, 1]) box(K, 'dark', 54.6 + (a - .5) * .28, 3.1, t, .08, .3, .3 + a * .28, .2); }
  box(K, 'oak', 55.1, 5.7, z + .36, .5, 1.9, .08); for (const s of [-.7, .7]) box(K, 'steel', 55.1, 5.7 + s, z, .4, .06, .36);
  for (const x of [52.6, 57.3]) { box(K, 'steel', x, 5.8, R - .42, .06, 9.6, .05, 0, X); for (let i = 0; i < 6; i++) { cyl(K, 'steel', x, 1.8 + i * 1.6, R - .6, .05, .18, .05, 10, X); cyl(K, 'lamp', x, 1.8 + i * 1.6, R - .615, .04, .015, .04, 10, X); } } }

function terrace(K) { gallery(K); const z = F + .02, X = { edges: false };
  slab(K, 'plank', [Q(17.3, .9), [29.65, 18.25], [51.35, 18.25], [58.35, 11.5], [22.4, 11.5], [22.4, 9.1]], F, z, [], X);
  // glass rails between concrete piers on the angled side and the front
  const G = i => { const t0 = .02 + i * .164; return [0, 1].map(k => [Q(17.3, 1)[k] + (29.65 - Q(17.3, 1)[k]) * t0, Q(17.3, 1)[k] + (29.65 - Q(17.3, 1)[k]) * 0]); };
  { const a = Q(17.3, 1.02), b = [29.65, 18.38]; for (let i = 0; i < 6; i++) { const f = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (i % 2) { const p = f((i + .5) / 6); box(K, 'panel', p[0] + .08, p[1] - .14, F - .3, 2.36, .2, 1.4, Math.PI / 6); } else rail(K, f((i + 1) / 6), f(i / 6), F); } rail(K, [32, 18.36], [29.65, 18.36], F); box(K, 'panel', 33.5, 18.28, F - .3, 3, .22, 1.4); }
  // the two timber portals: fins on the front, rafters back to the roof
  const w = anim.N, S = x => 51.45 - x; for (const [x0, x1] of [[35, 38.6], [49.2, 51.45]]) { ribs(K, w, S(x1), S(x0), 0, TOP, .4, .34, .16); const n = Math.round((x1 - x0 - .16) / .4); for (let i = 0; i <= n; i++) box(K, 'slat', x0 + .08 + (x1 - x0 - .16) * i / n, 15, TOP - .28, .16, 7.4, .26); box(K, 'panel', (x0 + x1) / 2, 18.28, F - .3, x1 - x0, .22, 1.35); }
  for (const x of [36.95, 51.3]) { box(K, 'panel', x, 18.1, F, .3, .4, TOP - F - .3); box(K, 'panel', x, 13.6, F, .24, .4, TOP - F - .3); }
  // rough stone trough along the front, planted
  box(K, 'conc', 43.9, 18.42, F - .3, 10.4, .62, 1.15); hedge(K, 38.9, 18.4, 48.9, 18.4, F + .85, .5);
  // the closed timber corner on the other angle
  const c = wall(K, 'boards', [58.6, 11.5], [51.45, 18.4], .12, F - .3, TOP, [[1, 2.9, F + .7, F + 2.9], [4.9, 7.2, F + .5, F + 3]]); for (const o of [[1, 2.9, F + .7, F + 2.9], [4.9, 7.2, F + .5, F + 3]]) { for (const [a, b, d, e] of [[o[0] - .1, o[1] + .1, o[3], o[3] + .12], [o[0] - .1, o[1] + .1, o[2] - .12, o[2]], [o[0] - .1, o[0], o[2], o[3]], [o[1], o[1] + .1, o[2], o[3]]]) wbox(K, 'steel', c, a, b, d, e, -.12, .16); }
  // fireplace, planters, tables
  box(K, 'conc', 44.1, 13.2, F, 1.4, 3.5, .5); box(K, 'steel', 44.1, 13.6, F + .5, .7, 1.7, .04); for (let i = 0; i < 26; i++) { const h = .16 + rnd() * .34, w = .035 + rnd() * .03, g = new THREE.LatheGeometry([[0, 0], [.75, .1], [1, .24], [.8, .45], [.42, .7], [.12, .92], [0, 1]].map(q => new THREE.Vector2(q[0] * w, q[1] * h)), 9); g.rotateZ((rnd() - .5) * .3); g.translate(44.1 + (rnd() - .5) * .36, F + .53, -(12.85 + i * .06)); K.add('fire', g, X); }
  for (const x of [29.6, 36.8, 50.9]) { box(K, 'conc', x, 11.95, F, 2.5, .55, .5); hedge(K, x - 1, 11.95, x + 1, 11.95, F + .45, .3); }
  for (const [x, y] of [[22.3, 12.7], [25.3, 14.4], [28.3, 16.1], [31.6, 17], [34.2, 16.9], [39.7, 16.9], [41.9, 17], [47.4, 16.9], [40.3, 12.7], [47.6, 12.8]]) tableSet(K, x, y, z, 4, x); for (const [x, y] of [[33.4, 12.5], [55.2, 13.2]]) { box(K, 'oak', x, y, z, 1.9, .8, .36); box(K, 'linen', x, y, z + .36, 1.9, .8, .14); }
}

// ---------- south-east: store 11, its roof bar and the two open stairs ----------
function south(K) { const H = F - .3;
  const N = wall(K, 'boards', [75.8, 8.75], [64.3, 8.75], T, 0, H, [[.5, 3, 0, 3.4], [3.85, 7.75, 0, 3.4], [8.6, 11, 0, 3.4]]); for (const [a, b, n] of [[.5, 3, 3], [3.85, 7.75, 4], [8.6, 11, 3]]) door(K, N, [a, b, 0, 3.4], n); wall(K, 'boards', [75.8, 0], [75.8, 8.75], T, 0, H); wall(K, 'boards', [64.3, 8.75], [64.3, 0], T, 0, H);
  slab(K, 'conc', [[64.4, .1], [75.7, .1], [75.7, 8.6], [64.4, 8.6]], -.02, .015, [], { edges: false }); slab(K, 'panel', [[64.25, .1], [75.85, .1], [75.85, 8.8], [64.25, 8.8]], H, F); slab(K, 'plank', [[64.3, .2], [75.8, .2], [75.8, 8.7], [64.3, 8.7]], F, F + .02, [], { edges: false }); rail(K, [75.8, 8.7], [64.3, 8.7], F); rail(K, [64.35, 8.7], [64.35, 5.4], F); rail(K, [75.75, 5.4], [75.75, 8.7], F);
  box(K, 'boards', 70, .28, F, 11, .12, 3.2); box(K, 'steel', 70, .75, F, 8.4, .6, .92); box(K, 'marble', 70, .75, F + .92, 8.5, .64, .04); box(K, 'boards', 70, 2.45, F, 5, .5, 1.05); box(K, 'marble', 70, 2.5, F + 1.05, 5.2, .7, .05); for (let i = 0; i < 4; i++) stool(K, 68.6 + i * .9, 3.15, F + .02); for (const [x, y] of [[66, 6.8], [69, 6.6], [72, 6.8], [73.4, 7.7]]) tableSet(K, x, y, F + .02, 4, x);
  for (const [x0, x1] of [[61.4, 64.3], [75.85, 78.6]]) { const m = (x0 + x1) / 2, w = (x1 - x0) / 2 - .14, r = F / 24; flight(K, x0 + w / 2 + .05, 4.75, 1.4, 0, 12, r, w); box(K, 'conc', m, .75, r * 12 - .1, x1 - x0, 1.25, .1 + r); flight(K, x1 - w / 2 - .05, 1.4, 4.75, r * 13, 11, r, w); box(K, 'conc', m, .72, 0, .3, .3, r * 12); box(K, 'conc', m, 5.1, F - .25, x1 - x0, .8, .25 + .02); rail(K, [x0 + .02, 5.5], [x1, 5.5], F); rail(K, [m, 4.8], [m, 1.4], r * 6, 1); }
}

// ---------- north-east: the double-height pair on the road ----------
function north(K) {
  const N = wall(K, 'panel', [78.7, 27], [61.3, 27], T, 0, TOP, [[4.8, 7.8, 0, 2.8], [10.2, 13.1, 0, 2.8]]); door(K, N, [4.8, 7.8, 0, 2.8], 3); door(K, N, [10.2, 13.1, 0, 2.8], 3); for (const [a, b] of [[4.5, 8.1], [9.9, 13.4]]) wbox(K, 'steel', N, a, b, 3.15, 3.3, -1.1, 0);
  const W = wall(K, 'boards', [61.3, 27], [61.3, 18.35], T, 0, TOP); for (const s of [2.9, 5.8]) wbox(K, 'steel', W, s, s + .03, 2.95, TOP, -.012, .02, { edges: false });
  const D = wall(K, 'panel', [61.3, 18.35], [64.4, 15.4], T, 0, TOP, [[.5, 3.8, 0, 7.3]]); glaze(K, D, [.5, 3.8, 0, 7.3], { cols: 3, transom: 3.6 });
  const S = wall(K, 'panel', [64.4, 15.4], [78.7, 15.4], T, 0, TOP, [[2.7, 4.6, 0, 2.8], [6.4, 8.8, 0, 2.8], [9.6, 14, 0, 7.3]]); door(K, S, [2.7, 4.6, 0, 2.8], 2); door(K, S, [6.4, 8.8, 0, 2.8], 2); glaze(K, S, [9.6, 14, 0, 7.3], { cols: 4, transom: 3.6 });
  const E = wall(K, 'panel', [78.7, 15.4], [78.7, 27], T, 0, TOP, [[.2, 1.7, 0, 7.3], [10, 10.7, 0, 7.3]]); glaze(K, E, [.2, 1.7, 0, 7.3], { transom: 3.6 }); glaze(K, E, [10, 10.7, 0, 7.3], { transom: 3.6 });
  wall(K, 'plaster', [70.1, 15.5], [70.1, 26.8], T, 0, R); slab(K, 'conc', [[64.4, 15.6], [78.5, 15.6], [78.5, 26.8], [61.5, 26.8], [61.5, 18.4]], -.02, .015, [], { edges: false }); slab(K, 'plaster', [[61.5, 21.75], [69.9, 21.75], [69.9, 26.8], [61.5, 26.8]], F - .3, F); slab(K, 'plaster', [[70.1, 21.75], [78.5, 21.75], [78.5, 26.8], [70.1, 26.8]], F - .3, F); rail(K, [61.5, 21.8], [66.6, 21.8], F); rail(K, [73.4, 21.8], [78.5, 21.8], F);
  const r = F / 24; for (const s of [-1, 1]) { const x = 70 + s * .65; flight(K, x, 24.6, 20.5, 0, 0 + 14, r, 1.05); for (let i = 0; i < 9; i++) box(K, 'conc', 70 + s * (1.35 + i * .27), 19.8, r * (14 + i), .3, 1.1, r); }
}

// ---------- the long roof over the east court, with its cut slots ----------
function roofFrame(K) { const h = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], S = [[62.6, 3.2, 62.9, 13.6], [63.5, 2.6, 63.8, 12.2], [64.4, 4, 65.5, 10.6], [66.1, 2.6, 66.4, 13.6], [67, 5.2, 68, 8.4], [67, 9.2, 67.35, 13.6], [68.6, 2.6, 68.9, 9.6], [68.6, 10.6, 69.6, 13], [70.2, 3.6, 70.5, 13.6], [71.1, 4.4, 72.2, 9], [71.1, 9.8, 71.4, 13.6], [72.8, 2.6, 73.1, 12.8], [73.7, 5, 74.8, 12], [75.4, 2.6, 75.7, 13.6], [76.3, 3.4, 76.6, 11.4], [77.2, 2.6, 77.5, 13.6]];
  slab(K, 'panel', [[61.3, 0], [78.7, 0], [78.7, 15.5], [78.7, 26.9], [61.3, 26.9]], R - .05, TOP, S.map(s => h(...s)), { angle: 30 }); for (let i = 0; i < 11; i++) box(K, 'steel', 70, 1.6 + i * 1.3, R - .35, 17.2, .1, .28, 0, { edges: false }); box(K, 'panel', 78.45, .35, 0, .5, .7, R); box(K, 'panel', 61.5, 13.5, 0, .3, .3, R);
  for (const [x, y0, y1] of [[65.9, 3, 13], [68.3, 3, 13.4], [70.8, 3, 13.4], [73.4, 3, 12.6], [75.9, 3, 13.4]]) box(K, 'lamp', x, (y0 + y1) / 2, R - .1, .1, y1 - y0, .04, 0, { edges: false });
  wall(K, 'panel', [78.7, 0], [78.7, 5.4], T, 0, 1.3); }
export const cabin = K => { const L = anim.shaft, P = inset(L, .24), X = { edges: false }; slab(K, 'conc', inset(L, .22), -.12, .02, [], X); slab(K, 'white', inset(L, .22), 2.36, 2.42, [], X); wall(K, 'oak', P[0], P[1], .03, .02, 2.36); wall(K, 'cabin', P[1], P[2], .03, .02, 2.36); wall(K, 'oak', P[3], P[0], .03, .02, 2.36); { const g = (p, q) => ((p[0] - q[0]) * (L[3][0] - L[2][0]) + (p[1] - q[1]) * (L[3][1] - L[2][1])) / Math.hypot(L[3][0] - L[2][0], L[3][1] - L[2][1]), o = g(P[2], L[2]); anim.ds = [.85 - o, 1.95 - o]; anim.fw = wall(K, 'boards', P[2], P[3], .03, .02, 2.36, [[...anim.ds, .02, 2.2]]); } const c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]; box(K, 'lamp', c[0], c[1], 2.33, 1.3, .08, .03, .49, X); box(K, 'lamp', c[0] - .25, c[1] + .42, 2.33, 1.3, .08, .03, .49, X); box(K, 'brass', P[1][0] + .35, P[1][1] + .27, .95, .7, .03, .04, .49, X); };
export const leaf = (K, k) => { const [a, b] = anim.ds, m = (a + b) / 2; wbox(K, 'cabin', anim.fw, k ? m : a - .02, k ? b + .02 : m, .03, 2.22, .02, .055, { edges: false }); }; // the doors ride with the cabin
export const PLANLINES = LINES;
