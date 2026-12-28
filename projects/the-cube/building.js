// The Cube, modelled from the 2019 drawing set. Sheet metres: x east, y up the sheet. Height 0 = ground-floor level (+0.25 on the drawings).
import * as THREE from 'three';
import { Kit, V, wall, wbox, glaze, slab, box, cyl, beam, rnd } from './kit.js';
import { KERB } from './data.js';

const T = .2, ROOF1 = 7.8, TOP = 12;
const wx = y => -4.73 + (33.8 - y) * .1711;                 // outer west face
const ex = y => y > 26.65 ? 10.95 + (33.8 - y) * .1712 : y > 11.8 ? 12.37 + (26.7 - y) * .17 : 14.7 + (11.8 - y) * .1706; // outer east face
export const anim = {};

export function build() {
  const K = new Kit();
  site(K); westWing(K); southBar(K); firstFloor(K); cafe(K); mezzanine(K); lobby(K); storeSeven(K); terrace(K); anim.town = new Kit(); city(anim.town);
  return K;
}

function site(K) {
  slab(K, 'asphalt', [[-160, -160], [200, -160], [200, 200], [-160, 200]], -.45, -.25, [], { edges: false });
  for (const k of KERB) slab(K, 'paver', k, -.25, 0, [], { angle: 30 });
  // wheel stops: five by the shops, three in the middle bay, five on the south street
  const ws = [[14.95, 25.6, -.88], [15.4, 22.8, -.88], [15.95, 19.75, -.88], [16.45, 16.75, -.88], [17, 13.8, -.88], [27.1, 12.02, 0], [29.7, 12.02, 0], [32.2, 12.02, 0], [11.25, -2, 1.05], [16.15, -2, 1.05], [21.1, -1.85, 1.05], [25.9, -1.65, 1.05], [32, -2.15, 1.05]];
  for (const [x, y, r] of ws) box(K, 'conc', x, y, 0, 1.6, .15, .12, r);
}

function shopfront(K, w, s, W, leafT = 3.05) { // the drawn door: two 2 m leaves under a braced transom
  glaze(K, w, [s, s + W, leafT, 3.7], { cols: 2, t: .1 });
  for (let i = 0; i < 4; i++) { const a = s + .05 + i * (W - .1) / 4, b = a + (W - .1) / 4, p = (q, h) => new THREE.Vector3().copy(w.d).multiplyScalar(q).add(V(w.a[0], w.a[1], h)).addScaledVector(w.z, -.1); const o = [i % 2 ? leafT + .05 : 3.65, i % 2 ? 3.65 : leafT + .05];
    const P = p(a, o[0]), Q = p(b, o[1]); beam(K, 'steel', [P.x, -P.z, P.y], [Q.x, -Q.z, Q.y], .022, .022, { edges: false }); }
}
function awning(K, w, s0, s1) { // sloping awning over each shopfront, as in the cover render
  const at = (s, out, h) => new THREE.Vector3().copy(w.d).multiplyScalar(s).add(V(w.a[0], w.a[1], h)).addScaledVector(w.z, out);
  const A = [at(s0, .02, 4.42), at(s1, .02, 4.42), at(s1, 1.25, 3.72), at(s0, 1.25, 3.72)], B = A.map(p => p.clone().add(new THREE.Vector3(0, -.05, 0)));
  const C = [at(s0, 1.25, 3.44), at(s1, 1.25, 3.44)], pos = [], q = (a, b, c, d) => pos.push(a, b, c, a, c, d);
  q(A[0], A[3], A[2], A[1]); q(B[0], B[1], B[2], B[3]); q(A[3], C[0], C[1], A[2]); q(A[0], B[0].clone().setY(3.72), A[3], A[3]); q(A[1], A[2], B[1].clone().setY(3.72), B[1].clone().setY(3.72));
  const g = new THREE.BufferGeometry().setFromPoints(pos); g.computeVertexNormals(); K.add('canvas', g);
}
function rail(K, w, s0, s1, h, H = 1) { wbox(K, 'steel', w, s0, s1, h + H - .05, h + H, .06, .11); for (let i = 1; i < 5; i++) wbox(K, 'steel', w, s0, s1, h + H * i / 5 - .012, h + H * i / 5 + .012, .075, .095, { edges: false }); const n = Math.ceil((s1 - s0) / 1.2); for (let i = 0; i <= n; i++) { const c = s0 + .025 + (s1 - s0 - .05) * i / n; wbox(K, 'steel', w, c - .02, c + .02, h, h + H, .065, .105, { edges: false }); } }
export function stair(K, x0, y0, y1, side) { // x0 = foot (east end); 13 risers, landing, 9 risers up to +4.30
  const r = 4.3 / 22, tr = .3; let x = x0, h = 0; const c = (y0 + y1) / 2, d = y1 - y0 - .08;
  const step = () => { h += r; box(K, 'oak', x - tr / 2, c, h - .05, tr + .03, d, .05); x -= tr; };
  for (let i = 0; i < 12; i++) step(); h += r; const xl = x; box(K, 'oak', x - .6, c, h - .05, 1.2, d, .05); const hl = h; x -= 1.2; for (let i = 0; i < 9; i++) step();
  const xe = x, he = h;
  for (const y of [y0 + .05, y1 - .05]) { beam(K, 'steel', [x0, y, .02], [xl, y, hl - .12], .05, .26); beam(K, 'steel', [xl, y, hl - .12], [xl - 1.2, y, hl - .12], .05, .26); beam(K, 'steel', [xl - 1.2, y, hl - .12], [xe, y, he - .16], .05, .26); }
  const y = side; for (const k of [1, .55]) { beam(K, 'steel', [x0, y, k + .1], [xl, y, hl + k], .035); beam(K, 'steel', [xl, y, hl + k], [xl - 1.2, y, hl + k], .035); beam(K, 'steel', [xl - 1.2, y, hl + k], [xe, y, he + k], .035); }
  for (const [px, a, b] of [[x0, 0, 1.1], [(x0 + xl) / 2, hl / 2, hl / 2 + 1.05], [xl, hl, hl + 1], [xl - 1.2, hl, hl + 1], [(xl - 1.2 + xe) / 2, (hl + he) / 2, (hl + he) / 2 + 1], [xe, he, he + 1]]) beam(K, 'steel', [px, y, a], [px, y, b], .035);
}
const upper = s => [0, 1.6, 3.2].map(o => [s + o, s + o + .8, 4.5, 7]);

function westWing(K) {
  const H = 8.7;
  // west wall (street side), 9.60 high
  const W = wall(K, 'panel', [wx(33.8), 33.8], [wx(5), 5], T, 0, 9.6, [28.85, 27.5, 26.1, 24.7, 14.4, 13.1, 11.7, 10.3].flatMap(y => { const s = (33.8 - y) * 1.0145; return [[s, s + .6, 2.55, 3.15], [s, s + .6, 6.65, 7.25]]; }));
  // east wall, three planes with the two drawn 20 cm steps
  const k1 = Math.hypot(1, .1712), k2 = Math.hypot(1, .17), k3 = Math.hypot(1, .1706);
  const bal = s => [s, s + 4, 7.86, 8.58];
  const e3s = (6.43 - 5) * k3, E3 = wall(K, 'brick', [ex(5), 5], [14.7 - .05, 12.1], T, 0, 7.78, [[e3s, e3s + 4, 0, 3.7], ...upper(e3s)]); // no parapet here: the terrace runs through to its curved edge
  const q = y => (y - 11.8) * k2, E2 = wall(K, 'brick', [ex(11.801), 11.8], [ex(26.6), 26.7], T, 0, 7.8, [[q(13.63), q(13.63) + 4, 0, 3.7], [q(20.85), q(20.85) + 4, 0, 3.7], ...[12.52, 18, 19.63, 25.2].map(y => [q(y), q(y) + .8, .73, 3.35]), ...upper(q(13.63)), ...upper(q(20.85))]);
  const e2p = q(13.5), pw = 12.37 + (26.7 - 13.5) * .17; wall(K, 'brick', [pw, 13.5], [ex(26.6), 26.7], T, 7.8, H, [q(13.63), q(20.85)].map(s => [s - e2p, s - e2p + 4, 7.86, 8.58]));
  const e1s = (28.2 - 26.45) * k1, E1 = wall(K, 'brick', [10.95 + (33.8 - 26.45) * .1712, 26.45], [10.95, 33.8], T, 0, H, [[e1s, e1s + 4, 0, 3.7], ...upper(e1s), bal(e1s)]);
  anim.E1 = E1; anim.e1s = e1s;
  // north wall: brick by the shop window, taller grey panel behind
  const N1 = wall(K, 'brick', [10.95 - .2, 33.8], [4.2, 33.8], T, 0, H, [[1.67, 5.72, .5, 3.7], ...upper(1.7), [1.67, 5.72, 7.86, 8.58]]);
  const N2 = wall(K, 'panel', [4.2, 33.8], [wx(33.8) + .2, 33.8], T, 0, 9.6, [[1, 2, 4.5, 7], [2.5, 3.5, 4.5, 7]]);
  for (const [w, s] of [[E3, e3s], [E2, q(13.63)], [E2, q(20.85)], [E1, e1s], [N1, 1.7]]) {
    const n = w === N1; if (!n) shopfront(K, w, s, 4); else { shopfront(K, w, 1.67, 4.05); glaze(K, w, [1.67, 5.72, .5, 3.05], { cols: 2 }); }
    if (!n && w !== E1) { glaze(K, w, [s, s + 2.03, 0, 3.05], { t: .07 }); glaze(K, w, [s + 1.97, s + 4, 0, 3.05], { t: .13 }); }
    if (w === E1) glaze(K, w, [s + 1.97, s + 4, 0, 3.05], { t: .13 });
    for (const u of upper(s)) glaze(K, w, u, { t: .08, f: .045 });
    awning(K, w, s - .5, s + 4.5); if (w === E3) continue;
    wbox(K, 'steel', w, s, s + 4, 8.54, 8.58, .08, .12); wbox(K, 'steel', w, s, s + 4, 7.86, 7.9, .08, .12);
    for (let i = 0; i < 4; i++) { const p = (a, h) => { const v = new THREE.Vector3().copy(w.d).multiplyScalar(a).add(V(w.a[0], w.a[1], h)).addScaledVector(w.z, -.1); return [v.x, -v.z, v.y]; }; beam(K, 'steel', p(s + i, 7.9), p(s + i + 1, 8.54), .025, .025, { edges: false }); beam(K, 'steel', p(s + i, 8.54), p(s + i + 1, 7.9), .025, .025, { edges: false }); }
  }
  for (const y of [12.52, 18, 19.63, 25.2]) glaze(K, E2, [q(y), q(y) + .8, .73, 3.35]);
  for (const o of [[1, 2, 4.5, 7], [2.5, 3.5, 4.5, 7]]) glaze(K, N2, o);
  // party walls and the back wall to the south bar
  for (const y of [26.4, 19.2, 12]) wall(K, 'plaster', [wx(y) + T, y], [ex(y + .1) - T, y], T, 0, 7.5);
  wall(K, 'plaster', [.2, 4.8], [15.66, 4.8], T, 0, 7.5);
  // floors, mezzanines, roof
  const st = [[33.6, 26.6, 4, [10.45, 26.6, 27.72, 27.7]], [26.4, 19.4, 5.2, [10.5, 25.28, 26.4, 25.3]], [19.2, 12.2, 6.37, [12.95, 12.2, 13.32, 13.3]], [12, 5, 7.37, [12.95, 10.88, 12, 10.9]]];
  st.forEach(([y1, y0, m, s], i) => {
    slab(K, i ? 'conc' : 'floor', [[wx(y1) + T, y1], [wx(y0) + T, y0], [ex(y0 + .06) - (i ? T : .02), y0], [ex(y1) - (i ? T : .02), y1]], -.02, .015, [], { edges: false });
    const xe = s[0] - 7.5; // stair well cut out of the mezzanine edge
    const up = s[1] < (y0 + y1) / 2, poly = up ? [[wx(y1) + T, y1], [wx(y0) + T, y0], [xe, y0], [xe, s[2]], [m, s[2]], [m, y1]] : [[wx(y1) + T, y1], [wx(y0) + T, y0], [m, y0], [m, s[1]], [xe, s[1]], [xe, y1]];
    slab(K, 'plaster', poly, 4, 4.3); stair(K, s[0], s[1], s[2], s[3]);
    const a = up ? s[2] : y0, b = up ? y1 : s[1]; for (const h of [1, .75, .5, .25]) beam(K, 'steel', [m - .05, a, 4.3 + h], [m - .05, b, 4.3 + h], h === 1 ? .045 : .02, undefined, { edges: h === 1 }); for (let j = 0; j <= 5; j++) beam(K, 'steel', [m - .05, a + (b - a) * j / 5, 4.3], [m - .05, a + (b - a) * j / 5, 5.3], .03);
  });
  slab(K, 'plaster', [[wx(33.8) + T, 33.6], [.4, 5], [ex(5) - T, 5], [ex(11.75) - T, 11.8], [ex(11.85) - T, 11.8], [ex(26.6) - T, 26.65], [ex(26.7) - T, 26.7], [10.75, 33.6]], 7.5, 7.8);
  wall(K, 'panel', [8.8, 5], [3.99, 33.6], T, 7.8, 9.6);
  // small washrooms at the back of each shop
  for (const [a, b, x, wd] of [[29.2, 26.6, -.74, 1], [26.4, 23.7, -.74, 1], [14.8, 12.2, 1.72, 1], [12, 9.3, 1.72, 1]]) {
    const lo = Math.min(a, b), hi = Math.max(a, b), mid = lo + (hi - lo) * .5; const ds = lo < 26.5 && lo > 23 || lo < 10 ? [[.4, 1.15, 0, 2.2], [1.85, 2.6, 0, 2.2]] : [[.42, 1.17, 0, 2.2], [1.45, 2.2, 0, 2.2]];
    wall(K, 'plaster', [x, lo], [x, hi + .1], T, 0, 4, ds); wall(K, 'plaster', [wx(mid) + T, mid], [x - T, mid], .1, 0, 4);
    for (const o of ds) box(K, 'oak', x - .12, lo + (o[0] + o[1]) / 2, .02, .045, .74, 2.17);
    if (lo === 26.6 || lo === 12.2) wall(K, 'plaster', [x, hi + .1], [wx(hi) + T, hi + .1], .1, 0, 4); else wall(K, 'plaster', [wx(lo) + T, lo], [x, lo], .1, 0, 4);
  }
}

const slats = (K, w, s0, s1, h0, h1, gap = .2, out = .03) => { for (let s = s0 + .05; s < s1 - .02; s += gap) wbox(K, 'slat', w, s, s + .07, h0, h1, -out - .1, -out + .02); wbox(K, 'steel', w, s0, s1, h1 - .06, h1, -out + .02, .06, { edges: false }); wbox(K, 'steel', w, s0, s1, h0, h0 + .06, -out + .02, .06, { edges: false }); };

function southBar(K) {
  // lobby + store 05
  const S = wall(K, 'panel', [1.05, -.4], [16.07, -.4], T, 0, 7.5, [[4.1, 5.9, .35, 3.9], [4.25, 5.75, 4.75, 6.9], [6.35, 7.85, 4.75, 6.9], [6.65, 7.25, 2.55, 3.1], [12.5, 14, 1.25, 3.4]]);
  glaze(K, S, [4.1, 5.9, 3, 3.9]); anim.S = S; for (const o of [[4.25, 5.75, 4.75, 6.9], [6.35, 7.85, 4.75, 6.9], [12.5, 14, 1.25, 3.4]]) glaze(K, S, o, { glass: 'darkglass' });
  slab(K, 'conc', [[3.7, -1.9], [7.2, -1.9], [7.2, -.4], [3.7, -.4]], 0, .17); slab(K, 'conc', [[3.7, -1.6], [6.9, -1.6], [6.9, -.4], [3.7, -.4]], .17, .35);
  const L = wall(K, 'panel', [1.05, 5], [1.05, -.4], T, 0, 7.5); slats(K, L, 0, 5.4, 0, 7.5);
  slab(K, 'conc', [[1.25, -.2], [7.13, -.2], [7.13, 4.8], [1.25, 4.8]], .3, .35, [], { edges: false }); slab(K, 'conc', [[7.33, -.2], [15.9, -.2], [15.9, 4.8], [7.33, 4.8]], -.02, .015, [], { edges: false });
  wall(K, 'plaster', [7.33, -.2], [7.33, 4.8], T, 0, 7.5);
  // lift shaft and the winding stair round it
  for (const [a, b, o] of [[[2.35, .91], [4.63, .91], []], [[4.63, .91], [4.63, 3.71], [[.95, 1.85, .35, 2.5], [.95, 1.85, 7.8, 9.95]]], [[4.63, 3.71], [2.35, 3.71], []], [[2.35, 3.71], [2.35, .91], []]]) wall(K, 'conc', a, b, T, 0, 11.3, o);
  let h = .35; const r = .18; for (let i = 0; i < 9; i++) { box(K, 'conc', 4.57 - i * .3, 4.25, h, .3, 1.1, r); h += r; } for (let i = 0; i < 9; i++) { box(K, 'conc', 1.8, 3.45 - i * .3, h, 1.1, .3, r); h += r; } for (let i = 0; i < 7; i++) { box(K, 'conc', 2.6 + i * .3, .36, h, .3, 1.1, r); h += r; }
  slab(K, 'plaster', [[4.63, -.2], [15.87, -.2], [15.87, 4.8], [4.63, 4.8]], 4, 4.3);
  wall(K, 'plaster', [8.7, -.2], [8.7, 2], .1, 0, 4); wall(K, 'plaster', [8.7, 1.9], [7.33, 1.9], .1, 0, 4, [[.3, 1.05, 0, 2.2]]);
  // the passage: 5.47 m clear, open right through, with an open terrace over it
  const P = wall(K, 'panel', [16.07, -.4], [16.07, 5], T, 0, 7.5, [[.75, 4.75, 0, 3.7], [.9, 2.4, 4.3, 6.8], [2.7, 4.7, 5.1, 6.8]]); shopfront(K, P, .75, 4); glaze(K, P, [.75, 2.78, 0, 3.05], { t: .07 }); glaze(K, P, [2.72, 4.75, 0, 3.05], { t: .13 }); glaze(K, P, [.9, 2.4, 4.3, 6.8], { cols: 2 }); glaze(K, P, [2.7, 4.7, 5.1, 6.8]);
  slab(K, 'panel', [[16.07, -.4], [21.33, -.4], [21.33, 4.8], [16.07, 4.8]], 4, 4.3);
  const Np = wall(K, 'panel', [21.33, 5], [16.07, 5], T, 0, 7.5, [[.73, 4.73, 0, 4], [.73, 4.73, 4.3, 7.45]]); rail(K, Np, .73, 4.73, 4.3);
  const Sp = { a: [16.07, -.4], d: new THREE.Vector3(1, 0, 0), z: new THREE.Vector3(0, 0, 1) }; rail(K, Sp, 0, 5.26, 4.3); 
  // store 06, the cube
  wall(K, 'panel', [21.33, 10], [21.33, -.4], T, 0, 7.5);
  const A = [[.53, 4.76, 0, 4], [5.26, 7.27, 0, 4], [.53, 4.76, 4.49, 6.18], [5.26, 7.27, 4.49, 6.18]];
  const N = wall(K, 'panel', [34.7, 10], [21.53, 10], T, 0, 7.5, [...A, [8.5, 12.5, 0, 3.7]]); shopfront(K, N, 8.5, 4); glaze(K, N, [8.5, 10.53, 0, 3.05], { t: .07 }); glaze(K, N, [10.47, 12.5, 0, 3.05], { t: .13 }); awning(K, N, 8, 13);
  for (const o of A) glaze(K, N, o, { t: .14, cols: Math.round((o[1] - o[0]) / 1.4), glass: 'darkglass' });
  slats(K, N, .2, 7.45, 0, 6.3);
  const f = 1.0211, B = [[4.8, 6.53, 0, 4], [7.1, 9.85, 0, 4], [4.8, 6.53, 4.49, 6.18], [7.1, 9.85, 4.49, 6.18]].map(o => [(o[0] + .4) * f, (o[1] + .4) * f, o[2], o[3]]);
  const E = wall(K, 'panel', [36.85, -.4], [34.7, 10], T, 0, 7.5, B); for (const o of B) glaze(K, E, o, { t: .14, cols: 2, glass: 'darkglass' }); slats(K, E, 5.2, 10.6, 0, 6.3);
  const S6 = wall(K, 'panel', [21.33, -.4], [36.85, -.4], T, 0, 7.5, [[.7, 2.2, 4.75, 6.9], [.65, 1.25, 2.55, 3.1], [2, 2.6, 2.55, 3.1], [8.4, 13, 4.4, 7.1]]); glaze(K, S6, [.7, 2.2, 4.75, 6.9]); glaze(K, S6, [8.4, 13, 4.4, 7.1], { cols: 3, glass: 'darkglass' }); slats(K, S6, 8.4, 13, 4.4, 7.1);
  slab(K, 'conc', [[21.53, -.2], [36.6, -.2], [34.5, 9.8], [21.53, 9.8]], -.02, .015, [], { edges: false });
  slab(K, 'plaster', [[21.53, -.2], [29.93, -.2], [29.93, 7], [21.53, 7]], 4, 4.3);
  wall(K, 'plaster', [24.32, -.2], [24.32, 1.95], .15, 0, 4); wall(K, 'plaster', [24.32, 1.95], [21.53, 1.95], .1, 0, 4, [[.35, 1.1, 0, 2.2], [1.7, 2.45, 0, 2.2]]); wall(K, 'plaster', [22.95, 1.85], [22.95, -.2], .1, 0, 4);
  { let hh = 0; const rr = 4.3 / 24; for (let i = 0; i < 7; i++) { hh += rr; box(K, 'oak', 35.6 + (2.85 - i * .3) * -.0 - (2.85 - i * .3) * .2 + .35, 2.85 - i * .3, hh - .05, 1.2, .3, .05, .2); } for (let i = 0; i < 17; i++) { hh += rr; box(K, 'oak', 35.0 - i * .3, .41, hh - .05, .32, 1.15, .05); } }
  for (const [x, y] of [[29.68, 6.8], [29.68, 9.7], [21.45, 7.76], [15.82, 4.85], [15.82, -.26], [21.3, -.26]]) box(K, 'conc', x, y, 0, .5, .28, 7.5);
}

export const CURVE = (() => { const c = new THREE.CatmullRomCurve3([[14.32, 13.8], [14.75, 12.5], [15.64, 11.1], [17.22, 10.12], [19.43, 9.8], [21.33, 10.05]].map(p => new THREE.Vector3(p[0], p[1], 0))); return c.getPoints(28).map(p => [p.x, p.y]); })();
function firstFloor(K) {
  const h0 = 7.5, slot = (c, w) => [c - w / 2, c + w / 2, 8.4, 10.7];
  // curved terrace edge that sweeps out over the passage
  slab(K, 'panel', [...CURVE, [21.33, 5], [15.86, 5], [14.72, 11.8], [14.5, 13.2]], 7.5, 7.8, [], { angle: 40 });
  { const c = CURVE, inn = c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * .2, p[1] - (b[0] - a[0]) / l * .2]; }); slab(K, 'panel', [...c, ...inn.reverse()], 7.8, 8.7, [], { angle: 40 }); }
  const S = wall(K, 'panel', [1.05, -1.4], [34.59, -1.4], T, h0, TOP, [4.25, 6.35, 8.45, 26.2, 28.75].map(s => [s, s + 1.5, 8.1, 10.3])); for (const s of [4.25, 6.35, 8.45, 26.2, 28.75]) glaze(K, S, [s, s + 1.5, 8.1, 10.3], { glass: 'darkglass' });
  wall(K, 'panel', [34.59, -1.4], [34.59, -.4], T, h0, TOP); wall(K, 'panel', [34.59, -.4], [36.95, -.4], T, h0, TOP);
  const ew = [1.7, 4.2, 6.7, 9.2], El = 10.74, E = wall(K, 'panel', [36.95, -.4], [34.71, 10.1], T, h0, TOP, ew.map(s => slot(El - s, 1.5))); ew.forEach((s, i) => { glaze(K, E, slot(El - s, 1.5), { glass: 'darkglass', t: .14 }); if (i < 3) slats(K, E, El - s - .85, El - s + .85, 7.8, 11.3, .15); });
  const nw = [23.48, 26.17, 28.66, 30.83, 32.83].map(x => 34.71 - x), N = wall(K, 'panel', [34.71, 10.1], [21.33, 10.1], T, h0, TOP, nw.map(s => slot(s, 1.5))); nw.forEach((s, i) => { glaze(K, N, slot(s, 1.5), { glass: 'darkglass', t: .14 }); if (i !== 3) slats(K, N, s - .85, s + .85, 7.8, 11.3, .15); });
  wall(K, 'panel', [21.33, 10.1], [21.33, 5], T, h0, TOP);
  const R = wall(K, 'panel', [21.33, 5], [1.05, 5], T, h0, TOP, [[1.07, 4.43, 7.85, 10.4], [14.6, 15.5, 7.85, 10.1]]); glaze(K, R, [1.07, 1.95, 7.85, 10.4]); glaze(K, R, [3.55, 4.43, 7.85, 10.4]); wbox(K, 'steel', R, 1.95, 3.55, 10.35, 10.4, .07, .13); glaze(K, R, [14.6, 15.5, 7.85, 10.1]);
  wall(K, 'panel', [1.05, 5], [1.05, -1.4], T, h0, TOP);
  const i = [[1.25, -1.2], [34.39, -1.2], [34.39, -.2], [36.7, -.2], [34.55, 9.9], [21.53, 9.9], [21.53, 4.8], [1.25, 4.8]];
  slab(K, 'panel', i, 7.5, 7.8, [[[1.3, -.15], [4.6, -.15], [4.6, 4.75], [1.3, 4.75]]]); slab(K, 'panel', i, 11.3, 11.6);
}

// Store 01 as a café: the use comes from the cover render, the furniture is a proposal.
function cafe(K) {
  // counter under the mezzanine
  box(K, 'oak', 1.9, 31.2, 0, .75, 3.6, 1.02); box(K, 'marble', 1.93, 31.2, 1.02, .92, 3.76, .045); box(K, 'steel', 2.29, 31.2, 0, .02, 3.6, .1);
  for (let i = 0; i < 30; i++) box(K, 'oak', 2.29, 29.46 + i * .12, .1, .03, .05, .9, 0, { edges: false });
  box(K, 'steel', 1.75, 32.2, 1.065, .55, .8, .42); box(K, 'brass', 1.75, 32.2, 1.485, .5, .74, .03); for (const d of [-.25, 0, .25]) { box(K, 'steel', 2.05, 32.2 + d, 1.2, .08, .06, .1); cyl(K, 'white', 1.75, 32.2 + d, 1.515, .04, .07, .045, 10); }
  box(K, 'steel', 1.85, 30, 1.065, .5, 1.1, .03); box(K, 'glass', 1.85, 30, 1.095, .5, 1.1, .34, 0, { edges: false }); for (let i = 0; i < 8; i++) cyl(K, 'canvas', 1.72 + (i % 2) * .22, 29.6 + Math.floor(i / 2) * .27, 1.1, .075, .06, .05, 10);
  // timber back wall with shelves
  box(K, 'oak', -.65, 31.4, 0, .08, 4.2, 4); box(K, 'steel', -.35, 31.4, 0, .6, 4, .92); box(K, 'marble', -.35, 31.4, .92, .64, 4.04, .04);
  for (const h of [1.65, 2.15, 2.65]) { box(K, 'steel', -.47, 31.4, h, .28, 3.6, .03); for (let i = 0; i < 17; i++) { const y = 29.75 + i * .2 + rnd() * .05, t = rnd(); if (t < .4) cyl(K, 'white', -.45, y, h + .03, .045, .1, .05, 8); else if (t < .75) cyl(K, 'brass', -.45, y, h + .03, .05, .2, .05, 8); else cyl(K, 'leather', -.45, y, h + .03, .045, .26, .02, 8); } }
  box(K, 'lamp', -.5, 31.4, 1.6, .02, 3.5, .025, 0, { edges: false }); box(K, 'lamp', -.5, 31.4, 2.1, .02, 3.5, .025, 0, { edges: false });
  for (const x of [.6, 2.4]) box(K, 'lamp', x, 30.6, 3.96, .05, 4.6, .03, 0, { edges: false });
  // tables and chairs in the tall space
  const chair = (x, y, r) => { const g = (w, d, h, ox, oy, oz, m) => { const c = Math.cos(r), s = Math.sin(r); box(K, m, x + ox * c - oy * s, y + ox * s + oy * c, oz, w, d, h, r); }; g(.44, .44, .05, 0, 0, .43, 'leather'); g(.05, .42, .3, -.21, 0, .56, 'leather'); for (const a of [-1, 1]) for (const b of [-1, 1]) g(.025, .025, a < 0 ? .84 : .43, a * .2, b * .19, 0, 'steel'); };
  for (const [x, y, r0] of [[6.1, 32.2, .5], [8.4, 32.35, 1.2], [9.5, 30.9, .1], [5.6, 29.9, 2.2]]) { cyl(K, 'marble', x, y, .72, .4, .03, .4, 32); cyl(K, 'steel', x, y, .02, .03, .7, .03, 10); cyl(K, 'steel', x, y, .015, .24, .02, .22, 24); for (const k of [0, Math.PI]) { const a = r0 + k; chair(x + Math.cos(a) * .72, y + Math.sin(a) * .72, a + Math.PI); } }
  // window bench along the north glass
  box(K, 'oak', 7.05, 33.25, .4, 3.9, .5, .07); for (const x of [5.3, 7.05, 8.8]) box(K, 'steel', x, 33.25, 0, .05, .42, .4); for (const x of [5.6, 6.5, 7.6, 8.5]) box(K, 'linen', x, 33.43, .47, .46, .13, .4, 0);
  // planters
  for (const [x, y, s] of [[4.6, 33, 1], [10.1, 32.9, .9]]) { cyl(K, 'conc', x, y, 0, .24 * s + .05, .55 * s, .3 * s + .05, 24); cyl(K, 'soil', x, y, .53 * s, .27 * s, .02, .27 * s, 20, { edges: false }); }
  // pendant globes at mixed heights
  for (const [x, y, h] of PENDANTS) { cyl(K, 'steel', x, y, h + .16, .006, 7.5 - h - .16, .006, 5, { edges: false }); const g = new THREE.SphereGeometry(.17, 20, 14); g.translate(x, h, -y); K.add('lamp', g, { edges: false }); cyl(K, 'brass', x, y, h + .14, .05, .07, .04, 12, { edges: false }); }
}
export const PENDANTS = [[5.6, 30.9, 4.7], [6.6, 29.7, 5.5], [7.3, 31.5, 4.2], [8.1, 30.2, 5.1], [9, 31.4, 5.8], [6.2, 32.3, 5.7], [8.7, 29.5, 4.4], [7.5, 32.6, 5.2], [5.2, 29.4, 5.9]];

// a chair or stool in its own frame; r turns it
function seat(K, x, y, r, z, m = 'leather', high = false) { const c = Math.cos(r), s = Math.sin(r), h = high ? .74 : .43, g = (w, d, hh, ox, oy, oz, mm) => box(K, mm, x + ox * c - oy * s, y + ox * s + oy * c, z + oz, w, d, hh, r);
  if (high) { cyl(K, m, x, y, z + h, .19, .06, .19, 20); cyl(K, 'steel', x, y, z + .02, .025, h, .025, 8); cyl(K, 'steel', x, y, z, .2, .02, .18, 20); return; }
  g(.46, .46, .06, 0, 0, h, m); g(.05, .44, .32, -.22, 0, h + .12, m); for (const a of [-1, 1]) for (const b of [-1, 1]) g(.025, .025, a < 0 ? h + .4 : h, a * .2, b * .2, 0, 'steel'); }
function table(K, x, y, z, R = .42, top = 'marble', h = .72) { cyl(K, top, x, y, z + h, R, .03, R, 32); cyl(K, 'steel', x, y, z + .02, .03, h, .03, 10); cyl(K, 'steel', x, y, z, .25, .02, .23, 24); }
function sofa(K, x, y, r, z, L = 2.1, m = 'linen') { const c = Math.cos(r), s = Math.sin(r), g = (w, d, hh, ox, oy, oz, mm = m) => box(K, mm, x + ox * c - oy * s, y + ox * s + oy * c, z + oz, w, d, hh, r); g(L, .84, .1, 0, 0, .1, 'oak'); g(L - .08, .76, .2, 0, -.02, .2); g(L, .2, .42, 0, .33, .22); for (const a of [-1, 1]) g(.17, .8, .34, a * (L / 2 - .085), 0, .2); const n = Math.round(L / .75); for (let i = 0; i < n; i++) g((L - .42) / n - .03, .58, .1, -L / 2 + .21 + (i + .5) * (L - .42) / n, -.08, .4); for (const a of [-1, 1]) g(.42, .13, .36, a * (L / 2 - .5), .17, .48, a < 0 ? 'leather' : 'canvas'); }
function globe(K, x, y, h, top, r = .15) { cyl(K, 'steel', x, y, h + r, .006, top - h - r, .006, 5, { edges: false }); const g = new THREE.SphereGeometry(r, 20, 14); g.translate(x, h, -y); K.add('lamp', g, { edges: false }); }
export const POTS = [];
function pot(K, x, y, z, s = 1) { cyl(K, 'conc', x, y, z, .26 * s, .52 * s, .33 * s, 24); cyl(K, 'soil', x, y, z + .5 * s, .3 * s, .02, .3 * s, 20, { edges: false }); POTS.push([x, y, z + .5 * s, s]); }

function mezzanine(K) { const z = 4.3; // a quiet upper lounge over the counter
  slab(K, 'plank', [[-4.25, 33.6], [-3.45, 28.6], [4, 28.6], [4, 33.6]], z, z + .015, [], { edges: false }); slab(K, 'plank', [[-3.45, 28.6], [-3.12, 26.62], [2.95, 26.62], [2.95, 27.7], [4, 27.7], [4, 28.6]], z, z + .015, [], { edges: false });
  sofa(K, .6, 33.1, 0, z, 2.4); table(K, .7, 31.75, z, .5, 'oak', .36); seat(K, -.6, 31.3, .5, z); seat(K, 1.9, 31.5, 2.9, z);
  box(K, 'oak', -2.5, 29.2, z, 2.6, .34, 2.1); for (let i = 0; i < 4; i++) { box(K, 'white', -2.5, 29.02, z + .14 + i * .49, 2.46, .03, .4); for (let k = 0; k < 26; k++) { const h = .2 + rnd() * .15, m = ['leather', 'linen', 'steel', 'canvas', 'brass'][Math.floor(rnd() * 4.99)]; box(K, m, -3.65 + k * .09, 28.98, z + .15 + i * .49, .05 + rnd() * .03, .12, h, 0, { edges: false }); } }
  table(K, 3.1, 32.6, z, .36); seat(K, 3.1, 31.95, Math.PI / 2, z); pot(K, 3.35, 28.35, z, .8); globe(K, .7, 31.8, 6.2, 7.5, .2); globe(K, -2.3, 31.2, 6.5, 7.5); box(K, 'canvas', .7, 31.9, z + .016, 3, 2.3, .012, 0, { edges: false }); }

function lobby(K) { // ground-floor lobby and the lift
  slab(K, 'floor', [[4.66, -.2], [7.13, -.2], [7.13, 4.8], [4.66, 4.8]], .35, .365, [], { edges: false });
  box(K, 'oak', 7.09, 2.2, .37, .06, 4.2, 3.2); box(K, 'oak', 6.75, 3.6, .37, .5, 1.6, .42); pot(K, 6.7, .55, .365, .8); box(K, 'lamp', 5.9, 2.3, 3.97, .05, 4, .03, 0, { edges: false });
  for (const z of [.35, 7.8]) { box(K, 'steel', 4.65, 1.83, z, .05, .06, 2.2); box(K, 'steel', 4.65, 2.79, z, .05, .06, 2.2); box(K, 'steel', 4.65, 2.31, z + 2.15, .05, 1, .06); box(K, 'lamp', 4.655, 3.02, z + 1.08, .02, .05, .09, 0, { edges: false }); }
}

function storeSeven(K) { const z = 7.815; // first floor: lobby, washrooms, then one long room with the bar
  slab(K, 'plank', [[4.63, -1.2], [34.39, -1.2], [34.39, -.2], [36.7, -.2], [34.55, 9.9], [21.53, 9.9], [21.53, 4.8], [4.63, 4.8]], 7.8, z, [], { edges: false });
  wall(K, 'plaster', [7.1, 2.1], [11.3, 2.1], .12, 7.8, 11.3); wall(K, 'plaster', [7.1, 4.8], [7.1, 2.1], .12, 7.8, 11.3); wall(K, 'plaster', [11.4, 2.1], [11.4, 4.8], .12, 7.8, 11.3); box(K, 'oak', 9.4, 2.06, z, .85, .04, 2.2);
  const D = wall(K, 'plaster', [11.4, -1.2], [11.4, 2.1], .12, 7.8, 11.3, [[.35, 2.85, 7.8, 10.6]]); glaze(K, D, [.35, 1.05, 7.82, 10.6], { t: .06 }); glaze(K, D, [2.15, 2.85, 7.82, 10.6], { t: .06 });
  wall(K, 'plaster', [21.33, 5], [21.33, 2.8], T, 7.8, 11.3); for (const [x, y] of [[29.68, 6.8], [21.3, -.3], [15.8, -.3], [29.55, -.3]]) box(K, 'conc', x, y, 7.8, .5, .28, 3.5);
  // the bar, on its drawn outline: 4.45 m out from the wall
  for (const [x, y, w, d] of [[23.8, 6.28, 4.53, .45], [23.8, 2.74, 4.53, .45], [25.84, 4.51, .45, 3.1]]) { box(K, 'oak', x, y, z, w - .06, d - .06, 1.05); box(K, 'marble', x, y, z + 1.05, w + .06, d + .06, .05); }
  for (let i = 0; i < 36; i++) box(K, 'brass', 21.62 + i * .124, 2.51, z + .08, .035, .03, .94, 0, { edges: false }); for (let i = 0; i < 31; i++) box(K, 'brass', 26.07, 2.62 + i * .124, z + .08, .03, .035, .94, 0, { edges: false });
  box(K, 'steel', 21.78, 4.5, z, .5, 3, .9); box(K, 'marble', 21.78, 4.5, z + .9, .54, 3, .04); box(K, 'oak', 21.56, 4.4, z + 1.1, .04, 3.1, 2.2);
  for (const h of [1.3, 1.75, 2.2, 2.65]) { box(K, 'steel', 21.7, 4.4, z + h, .26, 3, .025); box(K, 'lamp', 21.6, 4.4, z + h - .03, .02, 2.9, .02, 0, { edges: false }); for (let i = 0; i < 20; i++) { const y = 3 + i * .145, t = rnd(); cyl(K, ['bottle', 'brass', 'white', 'leather'][Math.floor(t * 3.99)], 21.72, y, z + h + .025, .038, .16 + rnd() * .13, .02 + rnd() * .018, 8, { edges: false }); } }
  box(K, 'steel', 25.84, 5, z + 1.1, .4, .8, .4); box(K, 'brass', 25.84, 5, z + 1.5, .38, .76, .03);
  box(K, 'steel', 23.8, 4.5, 10.62, 4.2, 3.6, .05); for (const [x, y] of [[21.8, 2.8], [25.8, 2.8], [21.8, 6.2], [25.8, 6.2]]) cyl(K, 'steel', x, y, 10.65, .012, .65, .012, 6, { edges: false }); for (let i = 0; i < 5; i++) globe(K, 22.2 + i * .85, 2.72, 9.95, 10.62, .1); for (let i = 0; i < 4; i++) globe(K, 25.84, 3.3 + i * .8, 9.95, 10.62, .1);
  for (let i = 0; i < 5; i++) seat(K, 22.2 + i * .85, 2.02, 0, z, 'leather', true); for (let i = 0; i < 4; i++) seat(K, 26.55, 3.25 + i * .8, 0, z, 'leather', true);
  // tables along the windows, sofas in the middle
  for (const x of [13.2, 18]) { table(K, x, -.55 + .1, z); seat(K, x - .78, -.45, 0, z); seat(K, x + .78, -.45, Math.PI, z); }
  for (const x of [23.5, 26.2, 28.7, 31.2, 33]) { table(K, x, 8.9, z); seat(K, x - .75, 8.9, 0, z); seat(K, x + .75, 8.9, Math.PI, z); } for (const y of [1.4, 4, 6.6]) { const x = 35.3 - (y + .4) * .21; table(K, x, y, z); seat(K, x, y - .75, Math.PI / 2, z); seat(K, x, y + .75, -Math.PI / 2, z); }
  sofa(K, 30.2, 1, Math.PI, z, 2.4); sofa(K, 30.2, 4.4, 0, z, 2.4, 'leather'); table(K, 30.2, 2.7, z, .55, 'oak', .36); box(K, 'canvas', 30.2, 2.7, z, 4, 3.2, .012, 0, { edges: false }); pot(K, 28.2, 1, z, 1); pot(K, 20.7, -.75, z, 1); pot(K, 12, 4.2, z, 1); pot(K, 6.6, 4.3, z, .9);
  box(K, 'conc', 8.2, -.7, z, 3, .8, .5); for (const x of [7.2, 8.2, 9.2]) POTS.push([x, -.7, z + .45, .8]);
  for (const x of [8.5, 14, 18.6]) box(K, 'lamp', x, 1, 11.27, 2.6, .05, .03, 0, { edges: false }); for (const [x, y, h] of [[29.4, 2.4, 10.2], [30.3, 3.1, 9.9], [31, 2.3, 10.4], [24.8, 8.9, 10.1], [27.5, 8.9, 10.1], [32.1, 8.9, 10.1], [13.2, -.45, 10], [18, -.45, 10]]) globe(K, x, y, h, 11.3);
  sofa(K, 14.2, 4.25, 0, z, 2.6, 'leather'); table(K, 14.2, 3.05, z, .45, 'marble', .38);
}

function terrace(K) { const z = 7.82, back = y => 3.99 + (33.6 - y) * .1682; // hexagon paving, as hatched on the site plan
  slab(K, 'hex', [[4.02, 33.58], [8.82, 5.02], [21.3, 5.02], [21.3, 9.82], [19.4, 9.6], [17.15, 9.95], [15.48, 10.98], [14.58, 12.45], [14.12, 13.8], [ex(26.6) - T - .02, 26.6], [10.76, 33.58]], 7.8, z, [], { edges: false });
  const lounge = (y, m) => { const x = back(y) + .75, r = Math.PI / 2 - .166; sofa(K, x, y, r + 0, z, 2.6, m); box(K, 'oak', x + 1.35, y - .2, z, .62, 1.3, .32, -.166); for (const d of [-.75, .75]) seat(K, x + 2.35, y - .35 + d, Math.PI - .166, z, 'canvas'); cyl(K, 'steel', x + 1.35, y + .1, z + .32, .1, .02, .1, 12); box(K, 'lamp', x + 1.35, y + .1, z + .36, .13, .13, .2, .4); box(K, 'steel', x + 1.35, y + .1, z + .57, .17, .17, .02, .4); };
  lounge(30.6, 'linen'); lounge(25.4, 'linen'); lounge(20.2, 'linen'); lounge(15, 'linen');
  for (const y of [28, 22.8, 17.6, 12.4]) pot(K, back(y) + .6, y, z, 1.25);
  for (const [x, y] of [[10.35, 30.2], [11.15, 25.2], [11.9, 20.8], [12.8, 16.2]]) { table(K, x, y, z, .38, 'steel', .95); }
  for (const [x, y] of [[12.6, 8.2], [10.6, 9.6]]) { table(K, x, y, z, .5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4; seat(K, x + Math.cos(a) * .82, y + Math.sin(a) * .82, a + Math.PI, z, 'canvas'); } }
  pot(K, 20.6, 9.1, z, 1.2); pot(K, 16, 5.5, z, 1); pot(K, 10, 5.6, z, 1);
  // festoon lights from the back wall to thin posts at the edge
  const posts = [[10.5, 32], [11.35, 27.4], [12, 22.9], [12.75, 18.3], [13.6, 13.6]]; posts.forEach(([x, y]) => cyl(K, 'steel', x, y, z, .03, 2.9, .03, 8));
  posts.forEach(([x, y], i) => { for (const y2 of [y + 1.6, y - 2.6]) { if (y2 > 33 || y2 < 6) continue; const x2 = back(y2) + .1; let q = null; for (let k = 0; k <= 9; k++) { const t = k / 9, h = z + 2.88 - t * 1.1 - Math.sin(t * Math.PI) * .32, c = [x + (x2 - x) * t, y + (y2 - y) * t, h]; if (q) beam(K, 'steel', q, c, .012, .012, { edges: false }); q = c; if (k && k < 9) { const g = new THREE.SphereGeometry(.045, 8, 6); g.translate(c[0], h - .06, -c[1]); K.add('lamp', g, { edges: false }); } } } });
}

// lift cabin (moves) and the two hinged lobby doors, built as separate groups by main.js
export function cabin(K) { const c = [3.49, 2.31]; box(K, 'floor', ...c, 0, 1.8, 2.3, .02); box(K, 'steel', ...c, 2.32, 1.8, 2.3, .06); box(K, 'lamp', ...c, 2.3, 1.1, 1.5, .02, 0, { edges: false }); for (const y of [1.18, 3.44]) { box(K, 'cabin', 3.49, y, .02, 1.8, .03, 2.3); box(K, 'oak', 3.49, y + (y < 2 ? .02 : -.02), .4, 1.5, .02, 1.5); } box(K, 'cabin', 2.61, 2.31, .02, .03, 2.3, 2.3); box(K, 'steel', 2.66, 2.31, .95, .04, 2, .05); box(K, 'cabin', 4.36, 1.52, .02, .05, .68, 2.3); box(K, 'cabin', 4.36, 3.1, .02, .05, .68, 2.3); box(K, 'cabin', 4.36, 2.31, 2.14, .05, .92, .18); box(K, 'steel', 4.32, 3.02, .95, .02, .14, .5); for (let i = 0; i < 4; i++) cyl(K, 'lamp', 4.3, 3.02, 1.02 + i * .1, .018, .02, .018, 10, { edges: false }); }

function city(K) { // distant plain blocks, only to give the site a horizon
  // the far side of the two 10 m back streets: pavement, garden wall and houses
  slab(K, 'paver', [[-14, -18.4], [70, -18.4], [70, -16.4], [-14, -16.4]], -.25, 0); slab(K, 'paver', [[-20.6, -18.4], [-18.6, -18.4], [-28.4, 40], [-30.4, 40]], -.25, 0);
  for (let i = 0; i < 5; i++) { const x = -5 + i * 17; box(K, i % 2 ? 'city' : 'city2', x, -18.8, -.25, 15.6, .3, 2.9); box(K, 'steel', x + 4.5, -18.62, -.25, 3.4, .08, 2.5, 0, { edges: false }); box(K, i % 2 ? 'city2' : 'city', x, -28, -.25, 12.4, 12, 8.4 + (i % 3) * .8); box(K, i % 2 ? 'city2' : 'city', x + 2, -29, 8, 4, 5, 3.2); for (let f = 0; f < 2; f++) for (const k of [-4, -.4, 3.4]) box(K, rnd() < .5 ? 'night' : 'citywin', x + k, -22, 1 + f * 3.7, 1.5, .12, 1.8, 0, { edges: false }); }
  for (let i = 0; i < 150; i++) { const a = rnd() * Math.PI * 2, r = 62 + rnd() * 105, x = 17 + Math.cos(a) * r, y = 17 + Math.sin(a) * r; if (Math.sin(a * 1 - .4) > .8 && r < 95) continue; const w = 9 + rnd() * 9, d = 9 + rnd() * 9, h = 6 + rnd() * 6.5, R = -.17, m = rnd() < .5 ? 'city' : 'city2'; box(K, m, x, y, -.25, w, d, h, R, { edges: false }); box(K, m, x + 1, y - 1, h - .3, 3.4, 3.4, 2.4, R, { edges: false });
    for (let f = 0; f < 3 && f * 3.3 + 3 < h; f++) for (let k = -1; k < 2; k++) { box(K, rnd() < .42 ? 'night' : 'citywin', x + k * w / 3.4, y, .8 + f * 3.3, 1.3, d + .06, 1.5, R, { edges: false }); box(K, rnd() < .42 ? 'night' : 'citywin', x, y + k * d / 3.4, .8 + f * 3.3, w + .06, 1.3, 1.5, R, { edges: false }); } }
}
