// The real surroundings: roads traced from OpenStreetMap, the ring road down in its cutting under the Ibn Hazm bridge,
// and plain villas on the real blocks. The villas' own shapes are stand-ins.
import * as THREE from 'three';
import { Kit, V, slab, box, cyl, beam } from './kit.js';
import { MAP } from './map.js';
const PIN = [31, 29], G = -.25; // the map pin on the sheet, and street level
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, lerp = (a, b, t) => a + (b - a) * t;
const lines = c => MAP.near[c].map(l => { let x = l[0], y = l[1]; const P = [[x * .5 + PIN[0], y * .5 + PIN[1]]]; for (let i = 2; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; P.push([x * .5 + PIN[0], y * .5 + PIN[1]]); } return P; });
const seg = P => P.slice(1).map((b, i) => [P[i], b]), dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };

function ribbon(K, mat, P, w, h, off = 0) { // a flat strip along a line
  const L = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; L.push([[P[i][0] + nx * (off + w / 2), P[i][1] + ny * (off + w / 2)], [P[i][0] + nx * (off - w / 2), P[i][1] + ny * (off - w / 2)]]); }
  const p = [], v = (q) => p.push(q[0], h, -q[1]); for (let i = 0; i + 1 < n; i++) { v(L[i][1]); v(L[i + 1][1]); v(L[i][0]); v(L[i][0]); v(L[i + 1][1]); v(L[i + 1][0]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); K.add(mat, g, { edges: false }); }
const cutLine = (P, step) => { const o = []; let d = 0, on = [P[0]]; for (const [a, b] of seg(P)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = 0; while (t < l) { const r = Math.min(l - t, step - d); t += r; d += r; on.push([lerp(a[0], b[0], t / l), lerp(a[1], b[1], t / l)]); if (d >= step - 1e-6) { o.push(on); on = [on[on.length - 1]]; d = 0; } } } return o; };
const dashes = (K, P, off, h) => cutLine(P, 3).forEach((s, i) => { if (i % 3 === 0 && Math.hypot(s[0][0] - 20, s[0][1] - 20) < 190) ribbon(K, 'mark', [s[0], s[s.length - 1]], .16, h, off); });
const smooth = (P, n = 6) => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0))).getPoints(P.length * n).map(p => [p.x, p.y]);

export const PALMS = []; // small palms down the middle of the ring road
export const CARS = [];
export function town() {
  const K = new Kit(), roads = [], add = (P, w) => roads.push([P, w]), near = (P, r) => P.some(p => Math.hypot(p[0] - 20, p[1] - 20) < r);
  // the cutting, along the middle of the two carriageways
  const blue = lines('blue').filter(P => Math.abs(P[0][1] - P[P.length - 1][1]) > 60), xAt = (y, hi) => { const X = []; for (const P of blue) for (const [a, b] of seg(P)) if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) X.push(lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1]))); return X.length ? X : null; };
  const C = []; for (let y = -420; y <= 480; y += 30) { const X = xAt(y); if (X) C.push([(Math.min(...X) + Math.max(...X)) / 2, y]); }
  C.unshift([C[0][0] - (C[1][0] - C[0][0]) * 6, C[0][1] - 180]); C.push([C[C.length - 1][0] + (C[C.length - 1][0] - C[C.length - 2][0]) * 6, C[C.length - 1][1] + 180]);
  const mid = y => { for (const [a, b] of seg(C)) if (y >= a[1] && y <= b[1]) return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); return C[0][0]; };
  const HW = 24, DEP = -7, B0 = 40, B1 = 88, part = (y0, y1) => { const Y = []; for (let y = y0; y < y1; y += 25) Y.push(y); Y.push(y1); return Y; }; // the bridge deck spans B0 to B1
  const holes = [part(-560, B0), part(B1, 620)], poly = Y => [...Y.map(y => [mid(y) - HW, y]), ...Y.slice().reverse().map(y => [mid(y) + HW, y])];
  slab(K, 'sand', [[-620, -640], [760, -640], [760, 700], [-620, 700]], G - .5, G - .05, holes.map(poly), { edges: false });
  const Yall = part(-560, 620); slab(K, 'asphalt', poly(Yall), DEP - .3, DEP, [], { edges: false });
  for (const s of [-1, 1]) { ribbon(K, 'sand', Yall.map(y => [mid(y), y]), 0.01, DEP); const W = part(-560, 620).map(y => [mid(y) + s * HW, y]); for (const [a, b] of seg(W)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(.5, 7.7, l); g.rotateY(-Math.atan2(b[0] - a[0], b[1] - a[1])); g.translate((a[0] + b[0]) / 2 + s * .25, DEP + 3.85, -(a[1] + b[1]) / 2); if ((a[1] + b[1]) / 2 > B0 && (a[1] + b[1]) / 2 < B1) g.scale(1, 1, 1); K.add('conc', g, { edges: false }); } }
  ribbon(K, 'soil', Yall.map(y => [mid(y), y]), 7.5, DEP + .25); for (const s of [-1, 1]) for (const [a, b] of seg(Yall.map(y => [mid(y) + s * 3.9, y]))) beam(K, 'conc', [a[0], a[1], DEP + .4], [b[0], b[1], DEP + .4], .3, .8, { edges: false });
  for (const s of [-1, 1]) for (const o of [8.4, 12, 15.6]) dashes(K, Yall.map(y => [mid(y) + s * o, y]), 0, DEP + .02);
  // bridge: deck edge beams, parapets and the shadowed space below
  for (const y of [B0, B1]) { beam(K, 'conc', [mid(y) - HW - 1, y, G - .75], [mid(y) + HW + 1, y, G - .75], .7, 1.5, { edges: false }); beam(K, 'conc', [mid(y) - HW - 1, y, G + .5], [mid(y) + HW + 1, y, G + .5], .3, 1, { edges: false }); }
  slab(K, 'asphalt', [[mid(B0) - HW - 20, B0 + 1], [mid(B0) + HW + 22, B0 + 1], [mid(B1) + HW + 22, B1 - 1], [mid(B1) - HW - 20, B1 - 1]], G - .5, G - .008, [], { edges: false });
  for (const x of [-4, 0, 4]) for (const y of [B0 + 5, B1 - 5]) cyl(K, 'conc', mid(y) + x * .1, y + x, DEP, .55, 6.4, .55, 14, { edges: false });
  for (let y = -180; y < 330; y += 11) if (y < B0 - 6 || y > B1 + 6) PALMS.push([mid(y), y, DEP + .2, .8 + rnd() * .35]);

  // roads: the alley west of the plot, the street behind it and the slip road round its corner are set against the plot's own kerbs
  const own = P => near(P, 1e9) && P.every(p => p[0] > -24 && p[0] < 58 && p[1] > -16 && p[1] < 60);
  const mag = lines('mag').filter(P => near(P, 420)), green = lines('green').filter(P => near(P, 420) && !own(P));
  const west = [[-15.4, 47], [-13.4, 36], [-6.6, -5], [-6.6, -14]].map(p => [p[0] - (p[1] > -10 ? .6 : 0), p[1]]), south = [[-8, -11.4], [52, -11.4]], slip = smooth([[-6, 47.4], [8, 46], [19.4, 45.2], [31.4, 39.4], [40.6, 30.4], [45.2, 19], [47.6, 6], [50, -10], [51.6, -26]]);
  for (const P of green) { add(P, 8); ribbon(K, 'asphalt', P, 8, G - .012); } for (const P of mag) { add(P, 11); ribbon(K, 'asphalt', P, 11.5, G - .006); if (near(P, 260)) for (const o of [-1.8, 1.8]) dashes(K, P, o, G + .012); }
  for (const [P, w] of [[west, 8], [south, 9.5], [slip, 7.5]]) { add(P, w + 1); ribbon(K, 'asphalt', P, w, G); } slab(K, 'asphalt', [[-10, 47], [20, 44.5], [34, 37], [44, 24], [48.5, 4], [50, -16], [-8, -16], [-8.5, 6], [-13, 36]], G - .2, G, [], { edges: false });
  for (const o of [-3.3, 3.3]) ribbon(K, 'mark', slip, .14, G + .014, o);
  // striped kerb along the plot's traffic island, as it is painted there
  { const I = [[17.04, 39.75], [21.23, 38.1], [24.89, 36.13], [28.35, 33.82], [31.56, 31.19], [34.5, 28.25], [37.14, 25.04], [37.6, 23.4], [41.26, 6.5]]; cutLine(I, .8).forEach((s, i) => { const a = s[0], b = s[s.length - 1]; beam(K, i % 2 ? 'kerbY' : 'kerbK', [a[0], a[1], -.1], [b[0], b[1], -.1], .16, .32, { edges: false }); }); }
  // barrier and tall lights of the service road, on the side of the cutting
  const bar = []; for (let y = -300; y < B0 - 6; y += 12) bar.push([mid(y) - HW - 9, y]); for (const [a, b] of seg(bar)) beam(K, 'conc', [a[0], a[1], G + .42], [b[0], b[1], G + .42], .28, .9, { edges: false });
  const pole = (x, y, r) => { beam(K, 'steel', [x, y, G], [x, y, 11.6], .16, .16, { edges: false }); beam(K, 'steel', [x, y, 11.6], [x + Math.cos(r) * 2.2, y + Math.sin(r) * 2.2, 11.9], .1, .1, { edges: false }); box(K, 'post', x + Math.cos(r) * 1.9, y + Math.sin(r) * 1.9, 11.78, .8, .3, .08, r, { edges: false }); };
  for (let y = -260; y < 34; y += 36) { pole(mid(y) - HW - 7.5, y, Math.PI); pole(mid(y) + HW + 6, y, 0); } for (let x = -260; x < 20; x += 38) pole(x, 57.6, -Math.PI / 2); for (let x = 110; x < 300; x += 38) pole(x, 63 + (x - 110) * .16, -Math.PI / 2);

  // fuel station on the next plot: long workshop and a canopy
  box(K, 'city', 22, -27, G, 34, 9, 5.2, 0, { edges: false }); for (let i = 0; i < 6; i++) box(K, 'citywin', 8.6 + i * 5.4, -22.45, G, 4, .1, 3.6, 0, { edges: false }); box(K, 'mark', 22, -22.6, 3.9, 34, .3, .9, 0, { edges: false }); slab(K, 'asphalt', [[2, -34], [47, -34], [47, -66], [2, -66]], G - .2, G - .002, [], { edges: false });
  box(K, 'mark', 28, -50, 5, 24, 13, .9, 0, { edges: false }); for (const x of [20, 36]) for (const y of [-54, -46]) box(K, 'steel', x, y, G, .4, .4, 5.3, 0, { edges: false }); for (const x of [20, 28, 36]) { box(K, 'conc', x, -50, G, 1.2, 5, .2, 0, { edges: false }); box(K, 'steel', x, -50, 0, .6, 1, 1.7, 0, { edges: false }); }

  // villas on the real blocks
  const S = 2, N = 420, X0 = -400, Y0 = -400, busy = new Uint8Array(N * N), mark = (x, y, r) => { const n = Math.ceil(r / S), i = Math.round((x - X0) / S), j = Math.round((y - Y0) / S); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (a * a + b * b <= n * n && i + a >= 0 && j + b >= 0 && i + a < N && j + b < N) busy[(j + b) * N + i + a] = 1; };
  for (const [P, w] of roads) for (const [a, b] of seg(P)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= l; t += 2) mark(lerp(a[0], b[0], t / l), lerp(a[1], b[1], t / l), w / 2 + 1.4); }
  for (let y = -400; y < 440; y += 3) for (let x = mid(y) - HW - 24; x < mid(y) + HW + 24; x += 3) mark(x, y, 3);
  const open = (x, y) => (x > -14 && x < 56 && y > -68 && y < 48) || (x > -165 && x < 66 && y > 58 && y < 190); // our plot, the station, and the open ground across Ibn Hazm
  const free = (x, y, w, d) => { for (let a = -.5; a <= .5; a += .25) for (let b = -.5; b <= .5; b += .25) { const u = x + a * w, v = y + b * d, i = Math.round((u - X0) / S), j = Math.round((v - Y0) / S); if (open(u, v) || i < 0 || j < 0 || i >= N || j >= N || busy[j * N + i]) return false; } return true; };
  const E = { edges: false }; let count = 0; for (const small of [0, 1]) for (let y = -330; y < 380; y += 3) for (let x = -330; x < 400; x += 3) { const far = Math.hypot(x - 20, y - 20); if (far > 330) continue; const w = small ? 12.5 + rnd() * 2 : 16 + rnd() * 5, d = small ? 13 + rnd() * 2 : 15 + rnd() * 5; if (!free(x, y, w, d)) continue; const m0 = Math.round((x - X0) / S), n0 = Math.round((y - Y0) / S), r = Math.ceil(w / 2 / S), q = Math.ceil(d / 2 / S); for (let a = -r; a <= r; a++) for (let b = -q; b <= q; b++) { const i = m0 + a, j = n0 + b; if (i >= 0 && j >= 0 && i < N && j < N) busy[j * N + i] = 1; }
    if (rnd() < .07) continue; count++; const c = ['city', 'city2', 'city3'][Math.floor(rnd() * 2.99)], bw = w - 4.4, bd = d - 4.6, h = rnd() < .3 ? 10.6 : 7.6 + rnd() * .8;
    for (const [px, py, pw, pd] of [[x, y - d / 2, w, .25], [x, y + d / 2, w, .25], [x - w / 2, y, .25, d], [x + w / 2, y, .25, d]]) box(K, c, px, py, G, pw, pd, 2.7, 0, E); box(K, c, x, y, G, bw, bd, h, 0, E); box(K, c, x, y, G + h, bw - .5, bd - .5, .02, 0, E);
    for (const [px, py, pw, pd] of [[x, y - bd / 2 + .12, bw, .24], [x, y + bd / 2 - .12, bw, .24], [x - bw / 2 + .12, y, .24, bd], [x + bw / 2 - .12, y, .24, bd]]) box(K, c, px, py, G + h, pw, pd, 1, 0, E); box(K, c, x + (rnd() - .5) * bw * .5, y + (rnd() - .5) * bd * .5, G + h, 3.8, 4.2, 2.7, 0, E); cyl(K, 'mark', x - bw * .28, y + bd * .25, G + h, .7, 1.5, .7, 10, E);
    if (far < 230) { for (let f = 0; f * 3.5 + 3 < h; f++) for (const k of [-.3, .05, .33]) { const s = 1 + rnd() * .5, z = G + 1.1 + f * 3.5; box(K, rnd() < .4 ? 'night' : 'citywin', x + k * bw, y, z, s, bd + .08, 1.6, 0, E); box(K, rnd() < .4 ? 'night' : 'citywin', x, y + k * bd, z, bw + .08, s, 1.6, 0, E); } box(K, 'steel', x + w * .2, y - d / 2, G, 3.2, .32, 2.3, 0, E); } }
  // traffic
  const ride = (P, off, t, paint, rev) => { const S2 = seg(P); let L = S2.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0) * t; for (const [a, b] of S2) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > l) { L -= l; continue; } const r = Math.atan2(b[1] - a[1], b[0] - a[0]), x = lerp(a[0], b[0], L / l) - Math.sin(r) * off, y = lerp(a[1], b[1], L / l) + Math.cos(r) * off; CARS.push([paint, x, y, rev ? r + Math.PI : r]); return; } };
  const ibn = mag.filter(P => { const a = P[0], b = P[P.length - 1]; return Math.abs(b[0] - a[0]) > 90 && Math.abs(b[1] - a[1]) < 40 && a[1] < 80 && b[1] < 80 && a[1] > 30; }); ibn.slice(0, 3).forEach((P, i) => { ride(P, 1.8, .35 + i * .2, 'carWhite'); ride(P, -1.8, .62, 'carGrey'); ride(P, 0, .9, 'carSilver'); });
  const srv = mag.filter(P => Math.abs(P[0][1] - P[P.length - 1][1]) > 60 && P.some(p => p[0] < mid(p[1]) && p[0] > 30 && p[1] < 40)); srv.slice(0, 2).forEach(P => { ride(P, 1.8, .3, 'carSilver'); ride(P, -1.8, .55, 'carWhite'); ride(P, 0, .75, 'carDark'); });
  town.info = { count, C: C.length, mag: mag.length, green: green.length, ibn: ibn.length, srv: srv.length }; return K;
}
