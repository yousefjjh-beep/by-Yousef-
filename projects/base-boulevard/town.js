// The real surroundings: Amr Ibn Al As Road and the streets across it from OpenStreetMap, the park strip on both sides,
// the open ground behind. The buildings across the road stand on their mapped footprints; heights and faces are stand-ins.
import * as THREE from 'three';
import { Kit, V, slab, box, cyl, beam } from './kit.js';
import { MAP, BLD } from './map.js';
export const PIN = [39.33, 14.62]; const G = -.25, X = { edges: false };
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, lerp = (a, b, t) => a + (b - a) * t;
export const PALMS = [], CARS = [];
const lines = c => MAP.near[c].map(l => { let x = l[0], y = l[1]; const P = [[x * .5 + PIN[0], y * .5 + PIN[1]]]; for (let i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; P.push([x * .5 + PIN[0], y * .5 + PIN[1]]); } return P; });
function ribbon(K, mat, P, w, h) { const L = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; L.push([[P[i][0] + nx, P[i][1] + ny], [P[i][0] - nx, P[i][1] - ny]]); } const p = [], v = q => p.push(q[0], h, -q[1]); for (let i = 0; i + 1 < n; i++) { v(L[i][1]); v(L[i + 1][1]); v(L[i][0]); v(L[i][0]); v(L[i + 1][1]); v(L[i + 1][0]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); K.add(mat, g, X); }
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const ISLAND = (() => { const P = [[16, 42.2], [62.7, 42.2], [62.7, 40.2]]; for (let i = 0; i <= 10; i++) { const a = -i / 10 * Math.PI / 2; P.push([57.9 + Math.cos(a) * 4.8, 40.1 + Math.sin(a) * 4.8]); } for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 - i / 10 * Math.PI / 2; P.push([20.8 + Math.cos(a) * 4.8, 40.1 + Math.sin(a) * 4.8]); } return P; })(); // the drop-off island with the water and the name

export function town() {
  const K = new Kit(), at = (x, s) => s * (x - PIN[0]) + PIN[1], e = x => at(x, .0201) + 43, w = x => at(x, .0201) + 57.6; // the two carriageways rise a little to the right
  slab(K, 'sand', rect(-900, -900, 980, 1000), G - .5, G - .06, [], X);
  // roads
  const M = lines('mag'), g = lines('green'); for (const P of M) ribbon(K, 'asphalt', P, 10.5, G - .02); for (const P of g) ribbon(K, 'asphalt', P, 8, G - .03);
  slab(K, 'asphalt', rect(-420, 29.24, 460, 50), G - .3, G - .012, [], X); { const P = []; for (const x of [-420, 460]) P.push([x, w(x) + 6.5]); for (const x of [460, -420]) P.push([x, e(x) - 6]); slab(K, 'asphalt', P, G - .2, G - .008, [], X); }
  // the drop-off island: kerb, grass, long basin with the name standing in it
  slab(K, 'conc', ISLAND, G - .05, G + .17, []); slab(K, 'grass', ISLAND.map(([x, y]) => [39.35 + (x - 39.35) * .985, 39 + (y - 39) * .9]), G + .1, G + .22, [], X); slab(K, 'panel', rect(24.6, 37.7, 54, 40.3), G + .1, G + .75, [rect(24.85, 37.95, 53.75, 40.05)]); slab(K, 'water', rect(24.8, 37.9, 53.8, 40.1), G + .2, G + .6, [], X);
  for (let i = 0; i < 34; i++) { const x = 19 + rnd() * 41, y = rnd() < .5 ? 36.4 + rnd() * .8 : 40.8 + rnd() * .8; for (let k = 0; k < 7; k++) { const c = new THREE.ConeGeometry(.02, .5 + rnd() * .5, 4); c.rotateZ((rnd() - .5) * .5); c.translate(x + (rnd() - .5) * .3, G + .45, -y + (rnd() - .5) * .3); K.add('green', c, X); } }
  // corner planters at the two ends of the drop-off
  for (const x of [-4.8, 78.9]) { slab(K, 'conc', rect(x, 30.4, x + 4.6, 35.8), G - .05, G + .17, []); slab(K, 'grass', rect(x + .2, 30.6, x + 4.4, 35.6), G + .1, G + .22, [], X); }
  // median between the carriageways, lane marks, lamp posts
  for (let x = -400; x < 440; x += 20) { const m = u => (e(u) + 5.2 + w(u) - 5.2) / 2; if (Math.abs(x - 10) > 22) beam(K, 'conc', [x, m(x), G + .02], [x + 20, m(x + 20), G + .02], 2.4, .34, X); if (Math.abs(x - 40) > 8 && x % 40 === 0) PALMS.push([x + 6, m(x + 6), G + .15, .85 + rnd() * .3]); for (const o of [-1.75, 1.75]) for (const f of [e, w]) beam(K, 'mark', [x, f(x) + o, G - .004], [x + 4, f(x + 4) + o, G - .004], .15, .012, X); if (x % 40 === 0) { beam(K, 'steel', [x, m(x), G], [x, m(x), 9.6], .14, .14, X); for (const s of [-1, 1]) { beam(K, 'steel', [x, m(x), 9.4], [x, m(x) + s * 2, 9.7], .08, .08, X); box(K, 'post', x, m(x) + s * 1.9, 9.56, .3, .8, .08, 0, X); } } }
  // the kerb line and footpath of the park strip, gardens either side of the plot, the paved walk and low kerb behind
  for (const [a, b] of [[-190, -5.2], [83.9, 270]]) { slab(K, 'paver', rect(a, 26.6, b, 29.24), G - .1, G + .15, [], X); slab(K, 'grass', rect(a, -.4, b, 26.4), G - .2, G + .06, [], X); }
  slab(K, 'paver', rect(-190, -5, -5, -.4), G - .1, G + .12, [], X); slab(K, 'paver', rect(83.66, -5, 270, -.4), G - .1, G + .12, [], X); for (const [a, b] of [[-190, 270]]) beam(K, 'conc', [a, -5.1, G + .15], [b, -5.1, G + .15], .25, .5, X);
  for (const [a, b] of [[-190, -9], [88, 270]]) { const P = []; for (let i = 0; i <= 26; i++) P.push([lerp(a, b, i / 26), 13 + Math.sin(i * .9) * 5]); ribbon(K, 'paver', P, 2.6, G + .09); for (let i = 0; i < 30; i++) { const x = lerp(a, b, rnd()), y = 2 + rnd() * 23; if (Math.abs(y - 13) < 1) continue; if (i % 3) tree(K, x, y, G, .9 + rnd() * .7); else PALMS.push([x, y, G, .8 + rnd() * .4]); } }
  // buildings across the road, on their real footprints
  const seen = []; for (const [a, b, c, d] of BLD) seen.push([a + PIN[0], b + PIN[1], c + PIN[0], d + PIN[1]]); for (let i = 0; i < 7; i++) { const x = 72 + i * 31; for (const y of [92, 146, 170]) if (rnd() < .86) seen.push([x, y + rnd() * 2, x + 21 + rnd() * 3, y + 21 + rnd() * 4]); } // the map has no footprints on the right-hand blocks: these are stand-ins
  for (const [x0, y0, x1, y1] of seen) { const c = ['city', 'city2', 'city3'][Math.floor(rnd() * 2.99)], h = y0 < 120 ? 7.4 + Math.floor(rnd() * 3) * 3.4 : 7.4 + Math.floor(rnd() * 2) * 3.2, m = (x0 + x1) / 2, n = (y0 + y1) / 2, W = x1 - x0 - 1, D = y1 - y0 - 1; box(K, c, m, n, G, W, D, h, 0, X); for (const [px, py, a, b] of [[m, y0 + .7, W, .3], [m, y1 - .7, W, .3], [x0 + .7, n, .3, D], [x1 - .7, n, .3, D]]) box(K, c, px, py, G + h, a, b, 1, 0, X); box(K, c, m + W * .2, n, G + h, 4, 4.5, 2.7, 0, X);
    for (let z = 4.2; z + 1.8 < h; z += 3.4) for (let i = 0; i < 4; i++) box(K, rnd() < .4 ? 'night' : 'citywin', x0 + W * (.17 + i * .23), n, G + z, 1.7, D + .08, 1.7, 0, X); box(K, rnd() < .6 ? 'night' : 'citywin', m, n, G + .3, W * .82, D + .1, 2.6, 0, X); }
  // traffic
  for (const [x, f, o, p, r] of [[-36, e, 0, 'carWhite', 0], [22, e, 3.4, 'carGrey', 0], [92, e, 0, 'carSilver', 0], [-8, w, 0, 'carWhite', Math.PI], [58, w, 3.4, 'carDark', Math.PI], [120, w, 0, 'carGrey', Math.PI]]) CARS.push([p, x, f(x) + o - 1.7, r]);
  return K;
}
export function tree(K, x, y, z, s = 1) { cyl(K, 'trunk', x, y, z, .07 * s, 1.5 * s, .05 * s, 7, X); for (let i = 0; i < 7; i++) { const g = new THREE.IcosahedronGeometry(.55 * s * (.75 + rnd() * .5), 1); g.translate(x + (rnd() - .5) * .8 * s, z + (1.65 + rnd() * .7) * s, -y + (rnd() - .5) * .8 * s); K.add('green', g, X); } }
