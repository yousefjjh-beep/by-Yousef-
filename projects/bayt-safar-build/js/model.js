import * as THREE from '../lib/three.module.min.js';

// Bayt Safar, built in stages. x = east, z = south, metres. House 18 x 18 at the origin.
const C = {
  sand: 0xd6c4a3, cap: 0xe6d9c0, cream: 0xe9dfce, lime: 0xd9cfba, trav: 0xd2c2a2, conc: 0xb9b6ad, block: 0xa9a7a0,
  oak: 0xb57f49, oakd: 0x7d5230, water: 0x2f9b94, dwater: 0x1b5552, olive: 0x7a8742, palm: 0x667a48, trunk: 0x6f5a45,
  sofa: 0xefe9dd, taupe: 0x978a77, bronze: 0x4a3d30, jute: 0xbfa97f, ink: 0x1f1c19, gravel: 0xb9ab8c, ground: 0xdccba9,
  desert: 0xcbb690, stone: 0xb8ac95, white: 0xf3f0ea, cush: 0xb07f52, steel: 0x8d949b, earth: 0x7a6650, road: 0x6e6b66,
  walk: 0xbdb5a4, chalk: 0xd9482f, crane: 0xe0ad2e, vest: 0xf26a1b, helmet: 0xf5d23a, skin: 0xc79a73, glassd: 0x39424a,
};

export const planes = {};
for (const k of ['found', 'gslab', 'slab']) planes[k] = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1);
for (const k of ['struct', 'block', 'render', 'fin', 'site', 'scaf', 'crane']) planes[k] = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

// ---------- procedural textures (tileable) ----------
const cv = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
function noise(layers, seed, size = 512) {
  const c = cv(size), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [n, a] of layers) {
    const l = cv(n), lx = l.getContext('2d'), im = lx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = R() * 255 | 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    lx.putImageData(im, 0, 0);
    x.save(); x.globalAlpha = a; x.imageSmoothingEnabled = true; const k = size / n; x.scale(k, k); x.fillStyle = x.createPattern(l, 'repeat'); x.fillRect(0, 0, n, n); x.restore();
  }
  return c;
}
const light = (c, a, draw) => { const x = c.getContext('2d'); x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(0, 0, c.width, c.height); if (draw) draw(x, c.width); return c; };
function tex(c, tile, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile); t.anisotropy = 8; return t; }
let TX;
function textures() {
  const rnd = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  TX = {
    stucco: { map: tex(light(noise([[32, .5], [128, .5], [512, .4]], 11), .78), 3.2), bumpMap: tex(noise([[256, .6], [512, .7]], 5), 0.9, false), bumpScale: 1.4, roughness: .96 },
    conc: { map: tex(light(noise([[16, .6], [64, .5], [512, .4]], 21), .62, (x, n) => { x.strokeStyle = 'rgba(60,60,60,.22)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, i * n / 4 + 2); x.lineTo(n, i * n / 4 + 2); x.stroke(); } x.fillStyle = 'rgba(50,50,50,.3)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(j * n / 4 + n / 8, i * n / 4 + n / 8, 3, 0, 7); x.fill(); } }), 2.4), bumpMap: tex(noise([[128, .5], [512, .7]], 8), 1.2, false), bumpScale: 1, roughness: .9 },
    trav: { map: tex(light(noise([[8, .5], [64, .4]], 31), .72, (x, n) => { for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(${rnd() > .5 ? '120,95,60' : '255,250,235'},${.04 + rnd() * .1})`; x.lineWidth = .6 + rnd() * 2; const y = rnd() * n; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(n / 3, y + rnd() * 8 - 4, n * 2 / 3, y + rnd() * 8 - 4, n, y); x.stroke(); } x.strokeStyle = 'rgba(70,55,35,.5)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * n / 4); x.lineTo(n, i * n / 4); x.stroke(); } for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const px = j * n / 2 + (i % 2) * n / 4; x.beginPath(); x.moveTo(px, i * n / 4); x.lineTo(px, (i + 1) * n / 4); x.stroke(); } }), 2.4), roughness: .5 },
    lime: { map: tex(light(noise([[8, .5], [128, .4]], 41), .8, (x, n) => { x.strokeStyle = 'rgba(80,65,45,.4)'; x.lineWidth = 1.5; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * n / 2); x.lineTo(n, i * n / 2); x.moveTo(i * n / 2, 0); x.lineTo(i * n / 2, n); x.stroke(); } }), 2.4), roughness: .42 },
    wood: { map: tex(light(noise([[4, .4], [32, .3]], 51), .5, (x, n) => { for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${rnd() > .5 ? '70,40,15' : '255,225,180'},${.05 + rnd() * .14})`; x.lineWidth = .5 + rnd() * 1.8; const px = rnd() * n; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + rnd() * 6 - 3, n / 3, px + rnd() * 6 - 3, n * 2 / 3, px, n); x.stroke(); } }), 0.9), roughness: .55 },
    asphalt: { map: tex(light(noise([[64, .4], [256, .6], [512, .8]], 61), .25), 3), bumpMap: tex(noise([[512, 1]], 62), 1.1, false), bumpScale: .8, roughness: .92 },
    sandg: { map: tex(light(noise([[4, .55], [16, .45], [128, .35], [512, .3]], 71), .7), 26), bumpMap: tex(noise([[128, .5], [512, .8]], 72), 2.2, false), bumpScale: 1.2, roughness: 1 },
    block: { map: tex((() => { const c = light(noise([[64, .5], [512, .6]], 81), .45), x = c.getContext('2d'), n = 512; x.strokeStyle = 'rgba(45,43,40,.7)'; x.lineWidth = 5; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * n / 4); x.lineTo(n, r * n / 4); x.stroke(); for (let k = 0; k < 2; k++) { const px = k * n / 2 + (r % 2) * n / 4; x.beginPath(); x.moveTo(px, r * n / 4); x.lineTo(px, (r + 1) * n / 4); x.stroke(); } } return c; })(), 0.8), roughness: .95 },
    fabric: { bumpMap: tex(noise([[512, 1]], 91), 0.5, false), bumpScale: 1.2, roughness: 1 },
    gravel: { map: tex(light(noise([[256, .6], [512, .9]], 95), .55), 1.6), bumpMap: tex(noise([[256, .7], [512, .9]], 96), 1.2, false), bumpScale: 2, roughness: 1 },
  };
}
const PRESET = c => ({
  [C.sand]: 'stucco', [C.cream]: 'stucco', [C.cap]: 'stucco', [C.conc]: 'conc', [C.trav]: 'trav', [C.lime]: 'lime', [C.oak]: 'wood', [C.oakd]: 'wood', [C.road]: 'asphalt',
  [C.ground]: 'sandg', [C.desert]: 'sandg', [C.earth]: 'sandg', [C.block]: 'block', [C.sofa]: 'fabric', [C.jute]: 'fabric', [C.cush]: 'fabric', [C.taupe]: 'fabric', [C.gravel]: 'gravel', [C.walk]: 'conc', [C.stone]: 'conc',
}[c]);

let stage = 'base', force = null;
const groups = {}, mats = {};
function mat(color, o = {}) {
  const preset = o.tex || force || PRESET(color), k = stage + color + (preset || '') + JSON.stringify(o);
  if (!mats[k]) {
    const p = { color, roughness: .85, metalness: 0, ...(preset ? TX[preset] : {}), ...o }; delete p.tex;
    if (color === C.steel) Object.assign(p, { metalness: .85, roughness: .38 });
    if (color === C.bronze) Object.assign(p, { metalness: .7, roughness: .45 });
    if (color === C.crane) Object.assign(p, { metalness: .3, roughness: .5 });
    mats[k] = new THREE.MeshStandardMaterial(p);
    if (planes[stage]) { mats[k].clippingPlanes = [planes[stage]]; mats[k].clipShadows = true; }
  }
  return mats[k];
}
function special(o) { const m = new THREE.MeshStandardMaterial(o); if (planes[stage]) { m.clippingPlanes = [planes[stage]]; m.clipShadows = true; } return m; }
const geos = {};
function boxUV(w, h, d) {
  const k = [w, h, d].map(v => Math.round(v * 200)).join('|'); if (geos[k]) return geos[k];
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < 24; i++) { const f = i >> 3; uv.setXY(i, uv.getX(i) * (f === 0 ? d : w), uv.getY(i) * (f === 1 ? d : h)); }
  return geos[k] = g;
}
function put(m, shadow = true) { m.castShadow = shadow; m.receiveShadow = true; (groups[stage] ||= new THREE.Group()).add(m); return m; }
function B(x0, z0, x1, z1, y0, y1, color, o, shadow = true) {
  const m = put(new THREE.Mesh(boxUV(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), typeof color === 'number' ? mat(color, o || {}) : color), shadow);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m;
}
function Cyl(x, z, r, y0, y1, color, r2, seg = 20) { const m = put(new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, y1 - y0, seg), typeof color === 'number' ? mat(color) : color)); m.position.set(x, (y0 + y1) / 2, z); return m; }
function Sph(x, y, z, r, color, sy = 1) { const m = put(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), typeof color === 'number' ? mat(color) : color)); m.position.set(x, y, z); m.scale.y = sy; return m; }
// run fn with every new mesh going into group g
function into(g, fn) { const keep = groups[stage]; groups[stage] = g; fn(); if (keep) groups[stage] = keep; else delete groups[stage]; return g; }
function decal(x0, z0, x1, z1, y, opacity) {
  const c = cv(128), k = c.getContext('2d'); for (let i = 0; i < 26; i++) { k.fillStyle = `rgba(0,0,0,${0.05})`; k.fillRect(i, i, 128 - 2 * i, 128 - 2 * i); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ map: (decal.t ||= new THREE.CanvasTexture(c)), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.renderOrder = 1; (groups[stage] ||= new THREE.Group()).add(m); return m;
}

// one wall line: columns + ring beam (struct), blockwork (block), render coat (render)
const cols = new Set(), rebars = [];
function wall(ax, a0, a1, c0, c1, h, gaps = [], inner = false) {
  const box = (p, q, y0, y1, color, g = 0) => ax === 'x' ? B(p - g, c0 - g, q + g, c1 + g, y0, y1, color) : B(c0 - g, p - g, c1 + g, q + g, y0, y1, color);
  const segs = []; let s = a0; const sorted = [...gaps].sort((p, q) => p[0] - q[0]);
  for (const [g0, g1] of sorted) { if (g0 > s) segs.push([s, g0]); s = g1; }
  if (s < a1) segs.push([s, a1]);
  stage = 'block';
  for (const [p, q] of segs) box(p, q, 0, h, C.block);
  for (const [g0, g1, gh] of sorted) box(g0, g1, gh, h, C.block);
  stage = 'render';
  const coat = inner ? C.cream : C.sand;
  for (const [p, q] of segs) box(p, q, 0, h, coat, 0.014);
  for (const [g0, g1, gh] of sorted) box(g0, g1, gh - 0.014, h, coat, 0.014);
  stage = 'struct';
  const mid = (c0 + c1) / 2, t = Math.abs(c1 - c0) / 2 - 0.02;
  const pts = [a0 + 0.17, a1 - 0.17, ...sorted.flatMap(g => [g[0] - 0.17, g[1] + 0.17])];
  for (let v = a0 + 4.4; v < a1 - 3; v += 4.4) if (!sorted.some(g => v > g[0] - 0.4 && v < g[1] + 0.4)) pts.push(v);
  for (const v of pts) {
    const [x, z] = ax === 'x' ? [v, mid] : [mid, v]; const k = Math.round(x * 2) + ':' + Math.round(z * 2);
    if (cols.has(k)) continue; cols.add(k); B(x - t, z - t, x + t, z + t, 0, h - 0.02, C.conc);
    for (const [dx, dz] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) rebars.push(B(x + dx - .012, z + dz - .012, x + dx + .012, z + dz + .012, h - 0.02, h + 0.55, 0x6b3f2a, { metalness: .6, roughness: .6 }, false));
  }
  ax === 'x' ? B(a0 + 0.02, mid - t, a1 - 0.02, mid + t, h - 0.45, h - 0.02, C.conc) : B(mid - t, a0 + 0.02, mid + t, a1 - 0.02, h - 0.45, h - 0.02, C.conc);
}
let glassM;
function glaz(ax, a0, a1, c, h, n) {
  glassM ||= special({ color: 0x9fb8b6, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.2, emissive: 0xffc27a, emissiveIntensity: 0, envMapIntensity: 1.6 });
  ax === 'x' ? B(a0, c - 0.02, a1, c + 0.02, 0.05, h, glassM, null, false) : B(c - 0.02, a0, c + 0.02, a1, 0.05, h, glassM, null, false);
  for (let i = 0; i <= n; i++) { const v = a0 + (a1 - a0) * i / n; ax === 'x' ? B(v - 0.035, c - 0.06, v + 0.035, c + 0.06, 0, h, C.bronze) : B(c - 0.06, v - 0.035, c + 0.06, v + 0.035, 0, h, C.bronze); }
  ax === 'x' ? B(a0, c - 0.06, a1, c + 0.06, h - 0.1, h, C.bronze) : B(c - 0.06, a0, c + 0.06, a1, h - 0.1, h, C.bronze);
}
const trees = [], sway = [], treeRoot = new THREE.Group(), fixedRoot = new THREE.Group();
function tree(kind, x, z, s = 1, h = 5.3, fixed = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  into(g, () => {
    if (kind === 'palm') {
      for (let i = 0; i < 6; i++) Cyl(Math.sin(i * 1.3) * 0.04, Math.cos(i * 0.9) * 0.04, (0.27 - i * 0.012) * s, h * i / 6, h * (i + 1) / 6 + 0.02, C.trunk, (0.25 - i * 0.012) * s, 10);
      Sph(0, h, 0, 0.42 * s, C.oakd, 0.8);
      const crown = new THREE.Group(); crown.position.y = h + 0.1; g.add(crown); sway.push(crown);
      for (let i = 0; i < 16; i++) {
        const p = new THREE.Group(); p.rotation.y = (i / 16) * Math.PI * 2 + x * 0.7 + z;
        const L = 2.7 * s * (0.8 + 0.35 * ((i * 7) % 3) / 2), up = i % 2 ? 0.25 : -0.1;
        for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(boxUV(L / 3, 0.035, (0.52 - k * 0.14) * s), mat(k === 2 ? 0x5a6e3f : C.palm, { roughness: .8 })); f.castShadow = true; const a = up - k * 0.42; f.position.set(L / 3 * (k + 0.5) * Math.cos(up - k * 0.2), L / 3 * (k + 0.5) * Math.sin(up - k * 0.25) - k * k * 0.07 * L, 0); f.rotation.z = a; p.add(f); }
        crown.add(p);
      }
      for (let i = 0; i < 3; i++) Sph(Math.cos(i * 2.1) * 0.4 * s, h - 0.35, Math.sin(i * 2.1) * 0.4 * s, 0.2 * s, 0xb8742a, 1.3);
    } else {
      Cyl(0, 0, 0.14 * s, 0, 1.5 * s, C.trunk, 0.1 * s, 8); const cr = new THREE.Group(); g.add(cr); sway.push(cr);
      into(cr, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i ? 0.75 : 0) * s; Sph(Math.cos(a) * r, (2.1 + (i % 3) * 0.32) * s, Math.sin(a) * r, (0.72 + (i % 4) * 0.1) * s, i % 2 ? 0x86924a : C.olive, 0.85); } });
    }
  });
  if (fixed) { fixedRoot.add(g); return g; } trees.push(g); treeRoot.add(g); return g;
}
function chair(x, z, ry) { const p = new THREE.Group(); p.position.set(x, 0.37, z); p.rotation.y = ry; into(p, () => { B(-0.24, -0.24, 0.24, 0.24, 0.3, 0.46, C.taupe); B(-0.24, 0.18, 0.24, 0.26, 0.46, 0.9, C.taupe); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) B(a - .02, b - .02, a + .02, b + .02, 0, .3, C.oakd); }); groups.fin.add(p); }
function car(col, parked) {
  const g = new THREE.Group(); const head = special({ color: 0xfff3d6, emissive: 0xfff0c8, emissiveIntensity: 0 }), tail = special({ color: 0x7a1512, emissive: 0xff2a1a, emissiveIntensity: 0 });
  into(g, () => {
    const body = mat(col, { roughness: .3, metalness: .5 });
    B(-2.2, -0.9, 2.2, 0.9, 0.3, 0.85, body); B(-1.3, -0.82, 1.0, 0.82, 0.85, 1.42, mat(C.glassd, { roughness: .08, metalness: .6 })); B(-1.25, -0.84, 0.95, 0.84, 1.42, 1.47, body);
    for (const [x, z] of [[-1.4, -0.92], [1.4, -0.92], [-1.4, 0.92], [1.4, 0.92]]) { const w = Cyl(x, z, 0.34, -0.11, 0.11, 0x1b1b1b, 0.34, 14); w.rotation.x = Math.PI / 2; w.position.y = 0.34; }
    for (const z of [-0.6, 0.6]) { B(2.18, z - 0.2, 2.22, z + 0.2, 0.55, 0.72, head, null, false); B(-2.22, z - 0.2, -2.18, z + 0.2, 0.6, 0.74, tail, null, false); }
  });
  g.userData = { head, tail, parked }; return g;
}
function worker(i) {
  const g = new THREE.Group();
  into(g, () => { B(-0.15, -0.1, 0.15, 0.1, 0, 0.85, 0x2f3a4a); B(-0.19, -0.12, 0.19, 0.12, 0.85, 1.45, i % 3 ? C.vest : 0xd8e23a, { roughness: .7 }); B(-0.27, -0.07, -0.19, 0.07, 0.9, 1.42, 0x3a4658); B(0.19, -0.07, 0.27, 0.07, 0.9, 1.42, 0x3a4658); Sph(0, 1.58, 0, 0.115, C.skin); const h = Sph(0, 1.64, 0, 0.135, i % 4 ? C.helmet : C.white, 0.7); });
  return g;
}

// ---------- the neighbourhood ----------
const nwin = [];
function hood() {
  stage = 'base';
  for (let i = 0; i < 3; i++) nwin.push(special({ color: C.glassd, roughness: 0.06, metalness: 0.55, emissive: [0xffc27a, 0xffd9a0, 0xffb060][i], emissiveIntensity: 0, envMapIntensity: 1.5 }));
  let wi = 0; const Wn = (x0, z0, x1, z1, y0, y1) => { B(x0, z0, x1, z1, y0, y1, nwin[wi++ % 5 === 0 ? 2 : wi % 2], null, false); };
  const frame = (ax, a, b, c, y0, y1) => { // recessed window with bronze frame on a face at c
    if (ax === 'x') { Wn(a, c - 0.05, b, c + 0.05, y0, y1); B(a - 0.07, c - 0.09, b + 0.07, c + 0.09, y1, y1 + 0.07, C.bronze, null, false); B(a - 0.07, c - 0.12, b + 0.07, c + 0.12, y0 - 0.08, y0, C.cap, null, false); for (const v of [a, (a + b) / 2, b]) B(v - 0.03, c - 0.08, v + 0.03, c + 0.08, y0, y1, C.bronze, null, false); }
    else { Wn(c - 0.05, a, c + 0.05, b, y0, y1); B(c - 0.09, a - 0.07, c + 0.09, b + 0.07, y1, y1 + 0.07, C.bronze, null, false); B(c - 0.12, a - 0.07, c + 0.12, b + 0.07, y0 - 0.08, y0, C.cap, null, false); for (const v of [a, (a + b) / 2, b]) B(c - 0.08, v - 0.03, c + 0.08, v + 0.03, y0, y1, C.bronze, null, false); }
  };
  const plot = (x0, z0, x1, z1, gate) => {
    B(x0, z0, x1, z1, -0.3, -0.02, C.ground);
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.4], [x0, z1 - 0.4, x1, z1], [x0, z0, x0 + 0.4, z1], [x1 - 0.4, z0, x1, z1]]) { B(a, b, c, d, 0, 2.4, C.sand); B(a - 0.04, b - 0.04, c + 0.04, d + 0.04, 2.4, 2.5, C.cap); }
    if (gate) { const [gx, gz, ax] = gate; ax === 'x' ? B(gx - 2, gz - 0.25, gx + 2, gz + 0.25, 0, 2.3, C.oakd) : B(gx - 0.25, gz - 2, gx + 0.25, gz + 2, 0, 2.3, C.oakd); }
  };
  const mass = (x0, z0, x1, z1, h, col, y0 = 0) => {
    force = 'stucco'; B(x0, z0, x1, z1, y0, h, col);
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.25], [x0, z1 - 0.25, x1, z1], [x0, z0, x0 + 0.25, z1], [x1 - 0.25, z0, x1, z1]]) { B(a, b, c, d, h, h + 0.6, col); B(a - 0.04, b - 0.04, c + 0.04, d + 0.04, h + 0.6, h + 0.68, C.cap); } force = null;
    B(x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25, h, h + 0.03, C.gravel, null, false);
    if (y0 === 0) decal(x0 - 1.6, z0 - 1.6, x1 + 1.6, z1 + 1.6, 0.0, 0.5);
  };
  const wins = (x0, z0, x1, z1, y0, y1, n = 3) => {
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + 0.28) / n, b = x0 + (x1 - x0) * (i + 0.72) / n; frame('x', a, b, z0, y0, y1); frame('x', a, b, z1, y0, y1); }
    const m = Math.max(1, n - 1); for (let i = 0; i < m; i++) { const a = z0 + (z1 - z0) * (i + 0.3) / m, b = z0 + (z1 - z0) * (i + 0.7) / m; frame('z', a, b, x0, y0, y1); frame('z', a, b, x1, y0, y1); }
  };
  const roofKit = (x, z) => { B(x, z, x + 1.1, z + 0.9, 7.95, 8.75, C.white, { roughness: .5 }); B(x + 2, z, x + 3.1, z + 0.9, 7.95, 8.75, C.white, { roughness: .5 }); Cyl(x + 5, z + 0.6, 0.75, 7.95, 9.5, C.white, 0.75, 16); };
  const two = (x0, z0, x1, z1, ux, uz, col, col2) => {
    mass(x0, z0, x1, z1, 4.3, col); wins(x0, z0, x1, z1, 0.9, 3.0, 3); mass(x0, z0, ux, uz, 7.9, col2 || col, 4.3); wins(x0, z0, ux, uz, 5.1, 7.0, 2);
    roofKit(Math.min(x0, ux) + 1.2, Math.min(z0, uz) + 1.2);
    const cx = (x0 + x1) / 2, front = Math.max(z0, z1); B(cx - 0.7, front - 0.06, cx + 0.7, front + 0.08, 0, 2.5, C.oakd); B(cx - 1.6, front, cx + 1.6, front + 1.5, 2.7, 2.85, C.cap); for (const v of [-1.45, 1.45]) B(cx + v - 0.08, front + 1.3, cx + v + 0.08, front + 1.46, 0, 2.7, C.cap);
  };
  const pool = (x0, z0, x1, z1) => { B(x0 - 1, z0 - 1, x1 + 1, z1 + 1, -0.02, 0.05, C.trav, null, false); B(x0, z0, x1, z1, 0.05, 0.09, mats.__npool ||= special({ color: C.water, roughness: 0.05, metalness: 0.1, emissive: 0x2fb8b0, emissiveIntensity: 0.05, envMapIntensity: 1.4 }), null, false); };
  // streets, kerbs, pavements, lane marks
  B(-28, -160, -20, 180, -0.31, -0.03, C.road, null, false); B(-160, 26, 160, 33, -0.31, -0.03, C.road, null, false);
  for (const x of [-27.9, -20.6]) B(x, -160, x + 0.5, 180, -0.03, 0.09, C.walk, null, false);
  for (const z of [26.1, 32.4]) { B(-160, z, -28, z + 0.5, -0.03, 0.09, C.walk, null, false); B(-20, z, 160, z + 0.5, -0.03, 0.09, C.walk, null, false); }
  const dash = new THREE.MeshBasicMaterial({ color: 0xe9e3d2 });
  for (let z = -150; z < 175; z += 7) if (z < 22 || z > 34) B(-24.08, z, -23.92, z + 3, -0.03, -0.024, dash, null, false);
  for (let x = -150; x < 155; x += 7) if (x < -31 || x > -19) B(x, 29.42, x + 3, 29.58, -0.03, -0.024, dash, null, false);
  // street lamps
  const head = mats.__lamp = special({ color: 0xfff1cf, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const pc = cv(128), pk = pc.getContext('2d'), gr = pk.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,.75)'); gr.addColorStop(.4, 'rgba(255,200,130,.28)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); pk.fillStyle = gr; pk.fillRect(0, 0, 128, 128);
  const poolM = mats.__pools = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const lampAt = (x, z, dx, dz) => { Cyl(x, z, 0.09, 0, 7, C.steel, 0.06, 8); B(Math.min(x, x + dx * 1.8) - 0.05, Math.min(z, z + dz * 1.8) - 0.05, Math.max(x, x + dx * 1.8) + 0.05, Math.max(z, z + dz * 1.8) + 0.05, 6.9, 7.0, C.steel, null, false); B(x + dx * 1.3 - 0.25, z + dz * 1.3 - 0.25, x + dx * 1.3 + 0.25, z + dz * 1.3 + 0.25, 6.78, 6.9, head, null, false); const p = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), poolM); p.rotation.x = -Math.PI / 2; p.position.set(x + dx * 2.5, 0.0, z + dz * 2.5); p.renderOrder = 2; groups.base.add(p); };
  for (let z = -124; z <= 150; z += 30) lampAt(-28.3, z, 1, 0);
  for (let x = -130; x <= 140; x += 30) if (x < -32 || x > -16) lampAt(x, 33.3, 0, -1);
  // north: the garden pavilion (Bayt Mustatil), 20 x 7 m
  plot(-20, -42, 30, -8); mass(-6, -31, 14, -24, 4.2, 0xe4dac7); for (let i = 0; i < 5; i++) frame('x', -5.6 + i * 4, -2.4 + i * 4, -24, 0.25, 3.5);
  for (const [x, z] of [[-5, -22], [13, -22], [-5, -17], [13, -17]]) B(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 0, 3.0, C.oakd); for (let i = 0; i <= 22; i++) B(-5.2 + i * 0.83, -22.3, -5.1 + i * 0.83, -16.7, 3.0, 3.1, C.oak);
  pool(-4, -15.5, 11.6, -12.5); for (const [x, z] of [[-15, -37], [-11, -39], [20, -16], [23, -14], [26, -17]]) tree('palm', x, z, 1.1, 5.2, true);
  // east: the tower house (Bayt Mustaqil), 9 x 9 m, two floors
  plot(30, -8, 80, 26); mass(47, 3, 56, 12, 7.9, 0xeee7da); wins(47, 3, 56, 12, 0.9, 3.2, 2); wins(47, 3, 56, 12, 4.8, 7.0, 2);
  for (const [x, z] of [[47.6, 3.6], [55.4, 3.6], [47.6, 11.4], [55.4, 11.4]]) B(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 8.5, 10.6, C.oakd); for (let i = 0; i <= 12; i++) B(47.4 + i * 0.68, 3.4, 47.5 + i * 0.68, 11.6, 10.6, 10.7, C.oak);
  mass(56, 5, 62, 10, 3.6, 0xe4dac7); pool(64, 5, 67, 11); for (const [x, z] of [[40, 0], [40, 18], [72, 20]]) tree('palm', x, z, 1.1, 5.4, true); tree('olive', 70, -2, 1.2, 0, true);
  // the other plots
  plot(30, -42, 80, -8); two(44, -34, 62, -18, 54, -22, 0xdfd2b9, 0xe9dfce); pool(66, -30, 70, -20); tree('palm', 38, -14, 1.1, 5.3, true); tree('palm', 74, -36, 1.1, 5.3, true);
  plot(-20, 33, 30, 67, [5, 33.2, 'x']); two(-8, 42, 14, 56, 2, 52, 0xe9e2d5); pool(18, 44, 22, 54); tree('palm', -14, 38, 1.1, 5.3, true); tree('palm', 24, 62, 1.1, 5.3, true); tree('olive', -12, 60, 1.3, 0, true);
  plot(30, 33, 80, 67, [55, 33.2, 'x']); mass(44, 40, 62, 45, 4.3, 0xd9caae); mass(44, 53, 62, 58, 4.3, 0xd9caae); mass(44, 45, 49, 53, 4.3, 0xd9caae); mass(57, 45, 62, 53, 6.2, 0xd9caae); wins(44, 40, 62, 58, 0.9, 3.0, 4); tree('olive', 53, 49, 0.9, 0, true); tree('palm', 70, 38, 1.1, 5.3, true);
  plot(-78, -8, -28, 26, [-28.2, 9, 'z']); two(-62, 1, -44, 17, -52, 13, 0xdccdb2, 0xebe3d3); pool(-72, 4, -68, 14); tree('palm', -34, -2, 1.1, 5.3, true); tree('palm', -34, 20, 1.1, 5.3, true); tree('olive', -70, 20, 1.2, 0, true);
  plot(-78, -42, -28, -8, [-28.2, -25, 'z']); two(-64, -34, -46, -20, -56, -24, 0xece5d7); tree('palm', -36, -14, 1.1, 5.3, true); tree('palm', -72, -12, 1.1, 5.3, true);
  plot(-78, 33, -28, 67, [-28.2, 50, 'z']); two(-60, 42, -42, 58, -50, 54, 0xd2c3a6, 0xe4dac7); pool(-72, 44, -68, 54); tree('palm', -36, 38, 1.1, 5.3, true); tree('olive', -70, 62, 1.2, 0, true);
  // parked cars
  for (const [x, z, r, c] of [[-22.2, -24, Math.PI / 2, 0xe8e6e1], [-22.2, 48, -Math.PI / 2, 0x2b2f35], [8, 34.4, 0, 0xbfc3c7], [52, 34.4, Math.PI, 0xd8cfbd], [-40, 34.4, 0, 0x6d737a]]) { const k = car(c, true); k.position.set(x, -0.03, z); k.rotation.y = r; fixedRoot.add(k); }
}

export function build(scene) {
  textures();
  const H = 4.3, HL = 6.3;
  // ---------- base ----------
  stage = 'base';
  B(-445, -441, 455, 459, -0.5, -0.32, C.desert, null, false);
  B(-20, -8, 30, 26, -0.3, -0.02, C.ground);
  hood(); stage = 'base';
  for (const [a, b, c, d] of [[-20, -8, 30, -7.6], [-20, 25.6, 30, 26], [29.6, -8, 30, 26], [-20, -8, -19.6, 8.6], [-20, 12.4, -19.6, 26]]) { B(a, b, c, d, 0, 2.4, C.sand); B(a - 0.04, b - 0.04, c + 0.04, d + 0.04, 2.4, 2.5, C.cap); }
  // setting-out lines
  stage = 'lines';
  const chalk = new THREE.MeshBasicMaterial({ color: C.chalk });
  for (const [a, b, c, d] of [[0, 0, 18, 0], [0, 18, 18, 18], [0, 0, 0, 18], [18, 0, 18, 18], [0, 5.15, 18, 5.15], [0, 12.85, 18, 12.85], [5.15, 5.15, 5.15, 12.85], [12.85, 5.15, 12.85, 12.85], [12.45, 0, 12.45, 5.15]]) B(a - 0.05, b - 0.05, c + 0.05, d + 0.05, 0, 0.025, chalk, null, false);
  for (const [x, z] of [[-1.5, -1.5], [19.5, -1.5], [-1.5, 19.5], [19.5, 19.5]]) { B(x - 0.04, z - 0.6, x + 0.04, z + 0.6, 0, 0.9, C.oak); B(x - 0.6, z - 0.04, x + 0.6, z + 0.04, 0.7, 0.8, C.oak); }
  // site yard: cabin, pallets, sand, rebar, sign
  stage = 'yard';
  B(-16, -5, -10, -2.6, 0.15, 2.75, C.white, { roughness: .6 }); B(-16.1, -5.1, -9.9, -2.5, 2.75, 2.85, C.white); B(-14.6, -2.62, -13.7, -2.56, 0.15, 2.2, 0x3b5a78); B(-12.6, -2.62, -11, -2.56, 1.2, 2.1, C.glassd, { roughness: .1, metalness: .5 });
  for (const [x, z] of [[-4.5, 21], [-6.2, 21], [-4.5, 22.6], [-8.2, 21.4]]) { B(x, z, x + 1.2, z + 1.0, 0, 0.12, C.oak); B(x + 0.03, z + 0.03, x + 1.17, z + 0.97, 0.12, 1.1, C.block); }
  { const m = put(new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 18), mat(0xd9c08f, { tex: 'gravel' }))); m.position.set(-13, 0.75, 21); const g2 = put(new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.1, 18), mat(0x9d9a92, { tex: 'gravel' }))); g2.position.set(-9.5, 0.55, 23.2); }
  for (let i = 0; i < 9; i++) B(-15, 14 + i * 0.07, -6, 14.04 + i * 0.07, 0.1 + (i % 3) * 0.045, 0.14 + (i % 3) * 0.045, 0x6b3f2a, { metalness: .6, roughness: .6 }, false);
  B(-15.2, 13.9, -15, 14.8, 0, 0.1, C.oak); B(-9, 13.9, -8.8, 14.8, 0, 0.1, C.oak);
  { const c = cv(512), x = c.getContext('2d'); x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#1e1b17'; x.textAlign = 'center'; x.font = '600 76px "Reem Kufi","IBM Plex Sans Arabic",sans-serif'; x.fillText('بيت صفار', 256, 150); x.font = '500 46px system-ui,sans-serif'; x.fillText('BAYT SAFAR', 256, 240); x.strokeStyle = '#1e1b17'; x.lineWidth = 5; x.strokeRect(196, 300, 120, 120); x.strokeRect(236, 340, 40, 40); x.font = '400 26px system-ui,sans-serif'; x.fillText('Built by Yousef', 256, 472);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = put(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ map: t, roughness: .7, side: THREE.DoubleSide }))); s.position.set(-19.5, 2.4, 5.4); s.rotation.y = -Math.PI / 2; B(-19.6, 4.2, -19.5, 4.3, 0, 3.7, C.steel); B(-19.6, 6.5, -19.5, 6.6, 0, 3.7, C.steel); B(-19.58, 4.05, -19.52, 6.75, 1.05, 3.75, C.white); }
  // ---------- foundations ----------
  stage = 'found';
  B(-0.6, -0.6, 18.6, 18.6, -0.02, 0.012, C.earth, null, false);
  for (const [a, b, c, d] of [[0, 0, 18, 0], [0, 18, 18, 18], [0, 0, 0, 18], [18, 0, 18, 18], [0, 5.15, 18, 5.15], [0, 12.85, 18, 12.85], [5.15, 5.15, 5.15, 12.85], [12.85, 5.15, 12.85, 12.85]]) B(a - 0.3, b - 0.3, c + 0.3, d + 0.3, 0.012, 0.3, C.conc);
  for (let x = 0; x <= 18; x += 4.5) for (const z of [0, 5.15, 12.85, 18]) B(x - 0.75, z - 0.75, x + 0.75, z + 0.75, 0.012, 0.22, C.conc);
  stage = 'gslab';
  B(0.1, 0.1, 17.9, 5.2, 0.3, 0.36, C.conc); B(0.1, 5.2, 5.2, 12.8, 0.3, 0.36, C.conc); B(12.8, 5.2, 17.9, 12.8, 0.3, 0.36, C.conc); B(0.1, 12.8, 17.9, 17.9, 0.3, 0.36, C.conc);
  // ---------- walls ----------
  const T = 0.35;
  wall('x', 0, 12.6, 0, T, HL); wall('x', 12.6, 18, 0, T, H);
  wall('z', 0, 5.3, 0, T, HL); wall('z', 5.3, 18, 0, T, H, [[9.7, 11.26, 2.9]]);
  wall('z', 0, 18, 18 - T, 18, H, [[7.4, 10.6, 3.2]]);
  wall('x', 0, 18, 18 - T, 18, H, [[2.6, 6.2, 2.8]]);
  wall('x', 0, 12.6, 5.0, 5.3, HL, [[5.6, 10.2, 4.0]]); wall('x', 12.6, 18, 5.0, 5.3, H, [], true);
  wall('z', 0, 5.3, 12.3, 12.6, HL);
  wall('z', 5.3, 12.7, 5.0, 5.3, H, [[5.9, 7.1, 2.9]]); wall('z', 5.3, 12.7, 12.7, 13.0, H, [[7.4, 10.6, 3.2]]);
  wall('x', 0, 18, 12.7, 13.0, H);
  stage = 'slab';
  B(0.2, 0.2, 12.5, 5.2, HL - 0.3, HL - 0.03, C.conc); B(12.5, 0.2, 17.8, 5.2, H - 0.3, H - 0.03, C.conc);
  B(0.2, 5.2, 5.2, 12.8, H - 0.3, H - 0.03, C.conc); B(12.8, 5.2, 17.8, 12.8, H - 0.3, H - 0.03, C.conc); B(0.2, 12.8, 17.8, 17.8, H - 0.3, H - 0.03, C.conc);
  stage = 'render';
  const par = (a, b, c, d, y) => { B(a, b, c, d, y, y + 0.75, C.sand); B(a - 0.04, b - 0.04, c + 0.04, d + 0.04, y + 0.75, y + 0.83, C.cap); };
  par(0, 5.3, 0.3, 18, H); par(0, 17.7, 18, 18, H); par(17.7, 0, 18, 18, H); par(12.6, 0, 18, 0.3, H);
  par(5.0, 5.9, 5.3, 12.7, H); par(5.0, 12.7, 13, 13, H); par(12.7, 5.3, 13, 12.7, H);
  par(0, 0, 12.6, 0.3, HL); par(0, 5.0, 12.6, 5.3, HL); par(0, 0, 0.3, 5.3, HL); par(12.3, 0, 12.6, 5.3, HL);
  B(0.3, 5.3, 5.0, 17.7, H - 0.03, H + 0.02, C.trav); B(13, 5.3, 17.7, 17.7, H - 0.03, H + 0.02, C.trav); B(5.0, 13, 13, 17.7, H - 0.03, H + 0.02, C.trav); B(12.6, 0.3, 17.7, 5.3, H - 0.03, H + 0.02, C.trav);
  B(0.3, 0.3, 12.3, 5.0, HL - 0.03, HL + 0.02, C.gravel);
  const ao = decal(-2, -2, 20, 20, 0.004, 0);
  // ---------- scaffold ----------
  stage = 'scaf';
  for (const off of [0.9, 1.9]) {
    const a = -off, b = 18 + off;
    for (let v = a; v <= b + 0.01; v += (b - a) / 10) for (const [x, z, top] of [[v, a, 7.2], [v, b, 5.4], [a, v, v < 6 ? 7.2 : 5.4], [b, v, 5.4]]) B(x - 0.028, z - 0.028, x + 0.028, z + 0.028, 0, top, C.steel, null, false);
    for (let y = 1.8; y < 7; y += 1.8) { B(a, a - 0.025, b, a + 0.025, y, y + 0.05, C.steel, null, false); if (y < 5.4) { B(a, b - 0.025, b, b + 0.025, y, y + 0.05, C.steel, null, false); B(b - 0.025, a, b + 0.025, b, y, y + 0.05, C.steel, null, false); } B(a - 0.025, a, a + 0.025, y < 5.4 ? b : 6, y, y + 0.05, C.steel, null, false);
      if (off > 1) { B(a, a - 0.02, b, a + 0.02, y + 1.0, y + 1.04, C.steel, null, false); if (y < 5.4) { B(a, b - 0.02, b, b + 0.02, y + 1.0, y + 1.04, C.steel, null, false); B(b - 0.02, a, b + 0.02, b, y + 1.0, y + 1.04, C.steel, null, false); B(a - 0.02, a, a + 0.02, b, y + 1.0, y + 1.04, C.steel, null, false); } } }
  }
  for (let y = 1.8; y < 7; y += 1.8) { B(-1.9, -1.9, 19.9, -0.9, y + 0.05, y + 0.09, C.oak); if (y < 5.4) { B(-1.9, 18.9, 19.9, 19.9, y + 0.05, y + 0.09, C.oak); B(18.9, -0.9, 19.9, 18.9, y + 0.05, y + 0.09, C.oak); B(-1.9, -0.9, -0.9, 18.9, y + 0.05, y + 0.09, C.oak); } }
  // ---------- tower crane ----------
  stage = 'crane';
  const crane = new THREE.Group(); crane.position.set(-8, 0, -3); (groups.crane ||= new THREE.Group()).add(crane);
  const slew = new THREE.Group(), trolley = new THREE.Group(), cable = new THREE.Group(), load = new THREE.Group();
  into(crane, () => {
    B(-1.6, -1.6, 1.6, 1.6, 0, 0.5, C.conc);
    for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) B(x - .07, z - .07, x + .07, z + .07, 0.5, 24, C.crane);
    for (let y = 2; y < 24; y += 1.6) { B(-.6, -.64, .6, -.56, y, y + .07, C.crane, null, false); B(-.6, .56, .6, .64, y, y + .07, C.crane, null, false); B(-.64, -.6, -.56, .6, y, y + .07, C.crane, null, false); B(.56, -.6, .64, .6, y, y + .07, C.crane, null, false); }
  });
  slew.position.y = 24; crane.add(slew);
  into(slew, () => {
    B(-1, -1, 1, 1, 0, 0.5, C.crane); B(0.5, 0.9, 2.2, 2.3, -0.2, 1.7, C.white, { roughness: .5 }); B(1.4, 0.95, 2.22, 2.25, 0.6, 1.5, C.glassd, { roughness: .1, metalness: .5 });
    B(-.12, -.12, .12, .12, 0.5, 6.5, C.crane);
    B(-10, -.5, 0, -.42, 0.5, 0.62, C.crane); B(-10, .42, 0, .5, 0.5, 0.62, C.crane); for (let x = -10; x <= 0; x += 1.25) B(x - .04, -.5, x + .04, .5, 0.5, 0.58, C.crane, null, false);
    B(-10, -.9, -6.5, .9, -0.9, 0.5, C.conc);
    B(0, -.5, 32, -.42, 0.5, 0.62, C.crane); B(0, .42, 32, .5, 0.5, 0.62, C.crane); B(0, -.05, 32, .05, 1.7, 1.82, C.crane);
    for (let x = 0; x <= 32; x += 1.6) { B(x - .035, -.5, x + .035, .5, 0.5, 0.58, C.crane, null, false); const d1 = B(x - .03, -.03, x + .03, .03, 0.6, 1.9, C.crane, null, false); d1.position.z = -0.23; d1.rotation.x = 0.35; const d2 = B(x - .03, -.03, x + .03, .03, 0.6, 1.9, C.crane, null, false); d2.position.z = 0.23; d2.rotation.x = -0.35; }
    for (const [x1, ye] of [[20, 1.8], [-9, 0.6]]) { const dy = ye - 6.5, L = Math.hypot(x1, dy), r = B(-L / 2, -.02, L / 2, .02, -.02, .02, C.steel, null, false); r.position.set(x1 / 2, 6.5 + dy / 2, 0); r.rotation.z = Math.atan2(dy, x1); }
  });
  slew.add(trolley); trolley.position.set(18, 0.4, 0);
  into(trolley, () => { B(-.6, -.55, .6, .55, -0.1, 0.08, C.steel); });
  trolley.add(cable); into(cable, () => { B(-.02, -.02, .02, .02, -1, 0, 0x222222, null, false); });
  trolley.add(load); into(load, () => { B(-.2, -.2, .2, .2, 0.9, 1.4, C.crane); for (const [x, z] of [[-.55, -.45], [.55, -.45], [-.55, .45], [.55, .45]]) { const r = B(x - .012, z - .012, x + .012, z + .012, 0, 1.0, 0x222222, null, false); } B(-.65, -.55, .65, .55, -0.12, 0, C.oak); B(-.6, -.5, .6, .5, -1.0, -0.12, C.block); });
  // ---------- finishes ----------
  stage = 'fin';
  B(0.35, 0.35, 17.65, 5.0, 0.36, 0.372, C.lime, null, false); B(0.35, 5.3, 5.0, 12.7, 0.36, 0.372, C.lime, null, false); B(13, 5.3, 17.65, 12.7, 0.36, 0.372, C.lime, null, false); B(0.35, 13, 17.65, 17.65, 0.36, 0.372, C.lime, null, false);
  B(5.3, 5.3, 12.7, 12.7, 0, 0.346, C.trav);
  glaz('x', 5.6, 10.2, 5.15, 4.0, 5); glaz('z', 7.4, 10.6, 12.85, 3.2, 3); glaz('z', 7.4, 10.6, 17.83, 3.2, 3); glaz('x', 2.6, 6.2, 17.83, 2.8, 3);
  for (let i = 0; i < 7; i++) B(5.12, 5.92 + i * 0.17, 5.18, 6.06 + i * 0.17, 0.36, 2.9, C.oak);
  // triangle screens beside the openings
  { const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'destination-out'; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const px = k * 32, py = r * 32; x.beginPath(); if ((r + k) % 2) { x.moveTo(px + 4, py + 28); x.lineTo(px + 28, py + 28); x.lineTo(px + 16, py + 5); } else { x.moveTo(px + 4, py + 5); x.lineTo(px + 28, py + 5); x.lineTo(px + 16, py + 28); } x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.1, 1 / 1.1); const sm = special({ color: C.oak, alphaMap: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: .6 }); sm.transparent = false;
    B(10.35, 5.36, 12.3, 5.4, 0.36, 4.0, sm); B(12.6, 5.6, 12.64, 7.3, 0.36, 3.2, sm); B(12.6, 10.7, 12.64, 12.5, 0.36, 3.2, sm); }
  const strip = special({ color: 0xfff0d0, emissive: 0xffc98a, emissiveIntensity: 0 });
  B(5.6, 5.3, 10.2, 5.34, 3.96, 4.0, strip, null, false);
  // court
  B(8.6, 7.8, 11.0, 10.2, 0.34, 0.46, C.stone);
  const courtWater = B(8.75, 7.95, 10.85, 10.05, 0.46, 0.49, special({ color: C.dwater, roughness: 0.03, metalness: 0.3, emissive: 0x39b7ae, emissiveIntensity: 0, envMapIntensity: 1.8 }), null, false);
  B(6.5, 10.0, 8.4, 12.3, 0.34, 0.42, C.gravel);
  for (let i = 0; i < 16; i++) B(5.32, 7.2 + i * 0.34, 6.45, 7.2 + (i + 1) * 0.34, 0.34, 0.34 + (H - 0.34) * (i + 1) / 16, C.trav);
  for (const [x, z] of [[12.1, 12.1], [12.1, 5.95]]) { Cyl(x, z, 0.28, 0.345, 0.85, C.stone, 0.34, 14); Sph(x, 1.3, z, 0.46, C.olive, 1.15); }
  // living room, hall and dining, seen through the glass and the door
  const L = (a, b, c, d, y0, y1, col) => B(a + 0.35, b + 0.35, c + 0.35, d + 0.35, y0 + 0.37, y1 + 0.37, col);
  for (let i = 0; i < 17; i++) { L(11.87, 0.15 + i * 0.26, 11.95, 0.3 + i * 0.26, 0, 3.6, C.oak); L(0, 0.15 + i * 0.26, 0.08, 0.3 + i * 0.26, 0, 3.6, C.oak); }
  L(6.3, 0.7, 11.0, 4.1, 0, 0.025, C.jute); L(7.0, 0.75, 10.2, 1.75, 0.1, 0.48, C.sofa); L(7.0, 0.75, 10.2, 1.05, 0.48, 0.9, C.sofa); L(7.0, 0.75, 7.3, 1.75, 0.48, 0.72, C.sofa); L(9.9, 0.75, 10.2, 1.75, 0.48, 0.72, C.sofa);
  for (const x of [7.5, 8.4, 9.3]) L(x, 1.08, x + 0.5, 1.24, 0.52, 0.92, C.cush);
  L(7.8, 2.3, 8.6, 3.1, 0.05, 0.4, C.stone); L(8.75, 2.45, 9.4, 3.1, 0.05, 0.32, C.oakd); L(6.6, 2.9, 7.4, 3.7, 0.1, 0.5, C.oak); L(9.8, 3.0, 10.6, 3.8, 0.1, 0.5, C.oak); L(6.66, 2.96, 7.34, 3.64, 0.5, 0.58, C.sofa); L(9.86, 3.06, 10.54, 3.74, 0.5, 0.58, C.sofa);
  L(0.5, 0.5, 5.3, 4.0, 0, 0.025, C.jute); L(0.5, 0.5, 5.2, 1.3, 0.08, 0.4, C.sofa); L(0.5, 0.5, 5.2, 0.75, 0.4, 0.78, C.sofa); L(0.5, 1.3, 1.3, 4.0, 0.08, 0.4, C.sofa); L(0.5, 1.3, 0.75, 4.0, 0.4, 0.78, C.sofa); L(2.4, 2.1, 3.8, 3.1, 0.05, 0.3, C.oakd);
  { const sh = special({ color: 0xf5ead6, emissive: 0xffc98a, emissiveIntensity: 0 }); mats.__shade = sh; Cyl(6.9, 1.6, 0.02, 0.37, 1.85, C.bronze, 0.02, 6); Cyl(6.9, 1.6, 0.24, 1.7, 2.05, sh, 0.17, 14); Cyl(4.35, 12.05, 0.07, 1.21, 1.45, C.stone, 0.07, 8); Cyl(4.35, 12.05, 0.17, 1.45, 1.7, sh, 0.12, 12); B(15.29, 7.3, 15.41, 10.9, 2.3, 2.38, sh, null, false); }
  B(1.6, 9.0, 4.2, 12.0, 0.37, 0.395, C.jute); B(3.9, 11.6, 4.9, 12.5, 0.37, 1.17, C.oakd); B(3.85, 11.55, 4.95, 12.55, 1.17, 1.21, C.trav);
  for (let i = 0; i < 9; i++) B(4.9, 8.4 + i * 0.26, 4.98, 8.55 + i * 0.26, 0.37, 3.4, C.oak);
  Cyl(4.3, 8.0, 0.3, 0.37, 0.92, C.stone, 0.36, 14); Sph(4.3, 1.4, 8.0, 0.5, C.olive, 1.15); B(4.92, 9.6, 4.98, 11.2, 1.3, 2.5, C.jute);
  B(14.75, 6.9, 15.95, 11.3, 1.07, 1.15, C.oak); B(15.05, 7.5, 15.65, 8.1, 0.37, 1.07, C.trav); B(15.05, 10.1, 15.65, 10.7, 0.37, 1.07, C.trav);
  for (let i = 0; i < 4; i++) { chair(14.35, 7.6 + i, Math.PI / 2); chair(16.35, 7.6 + i, -Math.PI / 2); }
  // front door
  const door = new THREE.Group(); door.position.set(0.175, 0, 9.7); groups.fin.add(door);
  into(door, () => { for (let i = 0; i < 9; i++) B(-0.045, i * 0.175, 0.045, i * 0.175 + 0.15, 0.05, 2.9, C.oak); B(-0.025, 0, 0.025, 1.56, 0.05, 2.9, C.oakd); B(-0.11, 1.25, -0.05, 1.31, 0.8, 2.0, C.bronze); });
  B(-0.25, 9.4, 0, 11.56, 0, 0.36, C.trav); B(-1.2, 9.2, -0.25, 11.76, 0, 0.18, C.trav);
  for (let i = 0; i < 5; i++) { B(-0.05, 8.75 + i * 0.17, 0, 8.87 + i * 0.17, 0.36, 2.9, C.oak); B(-0.05, 11.42 + i * 0.17, 0, 11.54 + i * 0.17, 0.36, 2.9, C.oak); }
  const lantern = B(-0.12, 9.25, 0, 9.45, 2.0, 2.4, special({ color: 0x2a2622, emissive: 0xffc27a, emissiveIntensity: 0 }), null, false);
  // ---------- site works ----------
  stage = 'site';
  B(-19.6, 9.1, -0.25, 11.9, -0.02, 0.03, C.trav, null, false);
  B(19.6, 2.6, 26.6, 15.4, -0.02, 0.07, C.trav, null, false);
  const poolWater = B(21, 4, 25, 14, 0.07, 0.11, special({ color: C.water, roughness: 0.03, metalness: 0.15, emissive: 0x2fb8b0, emissiveIntensity: 0.05, envMapIntensity: 1.8 }), null, false);
  for (let i = 0; i < 3; i++) { B(27.2, 5 + i * 1.5, 29.1, 5.7 + i * 1.5, 0.2, 0.36, C.white); B(28.6, 5 + i * 1.5, 29.1, 5.7 + i * 1.5, 0.36, 0.62, C.white); }
  B(19.8, 16.6, 26.2, 21.4, 0, 0.07, C.oakd);
  for (const [x, z] of [[20.2, 17], [25.8, 17], [20.2, 21], [25.8, 21]]) B(x - 0.09, z - 0.09, x + 0.09, z + 0.09, 0, 2.9, C.oakd);
  B(20, 16.9, 26, 17.1, 2.9, 3.06, C.oakd); B(20, 20.9, 26, 21.1, 2.9, 3.06, C.oakd);
  for (let i = 0; i <= 13; i++) { const x = 20.2 + 5.6 * i / 13; B(x - 0.04, 16.7, x + 0.04, 21.3, 3.06, 3.16, C.oak); }
  B(21.2, 18.2, 24.8, 19.1, 0.1, 0.5, C.sofa); B(21.2, 18.2, 24.8, 18.45, 0.5, 0.9, C.sofa); B(22.4, 19.7, 23.6, 20.4, 0.1, 0.4, C.oakd);
  { const ring = put(new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.32, 8, 30, Math.PI * 1.5), mat(C.sand))); ring.rotation.x = Math.PI / 2; ring.rotation.z = 0.5; ring.position.set(9, 0.3, 22); Cyl(9, 22, 0.62, 0, 0.36, C.stone); }
  for (let i = 0; i < 16; i++) B(-19.86, 8.6 + i * 0.24, -19.76, 8.78 + i * 0.24, 0, 2.2, C.oak);
  // ---------- planting ----------
  stage = 'trees';
  for (let i = 0; i < 5; i++) { tree('palm', -17 + i * 3.5, 7.6, 1.0, 7.2); tree('palm', -17 + i * 3.5, 13.4, 1.0, 7.2); }
  tree('palm', 27.8, 17.5, 1.15, 5.6); tree('palm', 27.8, 1.2, 1.15); tree('palm', 19.6, 0.4, 1.1, 5.0); tree('palm', 14.5, -4.5, 1.1, 5.2);
  tree('olive', 7.45, 11.15, 0.72).position.y = 0.4;
  tree('olive', -9, -3, 1.3); tree('olive', -12, 21, 1.3); tree('olive', 3, 23.3, 1.1); tree('olive', 15.5, 22.6, 1.2); tree('olive', 24, -4.5, 1.2); tree('olive', 6, -4.5, 1.1);
  // ---------- machines and people ----------
  stage = 'life'; groups.life = new THREE.Group();
  const truck = new THREE.Group(), drum = new THREE.Group();
  into(truck, () => { B(-4, -1.1, 3.6, 1.1, 0.75, 1.05, 0x2d2f33); B(1.9, -1.2, 3.7, 1.2, 1.05, 2.9, C.white, { roughness: .4, metalness: .3 }); B(2.9, -1.1, 3.72, 1.1, 1.9, 2.7, C.glassd, { roughness: .1, metalness: .5 }); for (const x of [-3.1, -1.9, 2.7]) for (const z of [-1.05, 1.05]) { const w = Cyl(x, z, 0.52, -0.16, 0.16, 0x1b1b1b, 0.52, 14); w.rotation.x = Math.PI / 2; w.position.y = 0.52; } B(-4.6, -0.25, -3.9, 0.25, 1.0, 2.3, C.steel); });
  truck.add(drum); drum.position.set(-1.2, 2.25, 0); drum.rotation.z = 0.2;
  into(drum, () => { const d = Cyl(0, 0, 1.05, -2.3, 2.1, 0xe9e5dc, 1.25, 18); d.rotation.z = Math.PI / 2; d.position.set(0, 0, 0); const e = Cyl(0, 0, 1.25, -0.6, 0.6, C.vest, 1.3, 18); e.rotation.z = Math.PI / 2; e.position.set(0, 0, 0); for (let i = 0; i < 3; i++) { const s = B(-2.2, -0.05, 2.0, 0.05, 1.0, 1.24, 0xbdb7aa, null, false); s.position.set(-0.1, Math.cos(i * 2.1) * 1.13, Math.sin(i * 2.1) * 1.13); s.rotation.x = i * 2.1; } });
  groups.life.add(truck);
  const workers = [[[3, 0, -1.6], [13, 0, -1.6], .07, .19], [[-1.6, 0, 4], [-1.6, 0, 15], .07, .19], [[7, 0.3, 8], [11.5, 0.3, 10.5], .09, .185], [[-1.4, 1.89, 2], [-1.4, 1.89, 16], .2, .34], [[2, 1.89, 19.4], [16, 1.89, 19.4], .22, .575], [[-5, 0, -1], [-5, 0, 5], .2, .56], [[1, 3.69, -1.4], [12, 3.69, -1.4], .34, .575], [[19.4, 1.89, 3], [19.4, 1.89, 15], .34, .575], [[-1.4, 3.69, 4], [-1.4, 3.69, 14], .47, .575], [[4, 3.69, 19.4], [14, 3.69, 19.4], .47, .575], [[7.6, 0.35, 8.6], [11.6, 0.35, 11.6], .63, .76], [[20.4, 0.07, 3.4], [20.4, 0.07, 14.6], .655, .77], [[-12, 0.03, 10.5], [-3, 0.03, 10.5], .655, .77], [[3, 6.3, 2.6], [10, 6.3, 2.6], .30, .50]].map(([a, b, t0, t1], i) => { const g = worker(i); g.userData = { a, b, t0, t1, sp: 0.16 + (i % 4) * 0.035, ph: i * 1.7 }; groups.life.add(g); return g; });
  const cars = [[0xe9e7e2, 'w', 1, 0], [0x30343a, 'w', -1, 130], [0xc2c6ca, 's', 1, 60], [0xd9cfbc, 's', -1, 200], [0x7d1f1c, 'w', 1, 190]].map(([c, road, dir, off]) => { const k = car(c); k.userData.road = road; k.userData.dir = dir; k.userData.off = off; groups.life.add(k); return k; });
  for (const k in groups) scene.add(groups[k]); scene.add(treeRoot, fixedRoot);
  const lamps = [[8, 3.2, 2.7, 30, 14], [2.7, 2.8, 9.6, 16, 11], [15.3, 2.6, 9, 14, 10], [9, 1.2, 10.8, 5, 9], [-0.7, 2.2, 9.35, 7, 9], [23, 1.0, 9, 10, 14, 0x39c7bd], [-8, 0.6, 10.5, 10, 13], [9, 4.2, 15.3, 6, 9]].map(([x, y, z, i, d, c]) => { const l = new THREE.PointLight(c || 0xffc98a, 0, d, 1.7); l.position.set(x, y, z); l.userData.base = i; scene.add(l); return l; });
  const fixedCars = fixedRoot.children.filter(o => o.userData.parked);
  return { groups, trees, sway, door, lamps, nwin, npool: mats.__npool, glass: glassM, courtWater, poolWater, lantern, strip, shade: mats.__shade, lampHead: mats.__lamp, lampPools: mats.__pools, ao, rebars, crane: { root: crane, slew, trolley, cable, load }, truck, drum, workers, cars, fixedCars };
}
