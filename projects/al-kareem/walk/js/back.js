// owned by the 'back' builder: the service block behind the mosque. Men's ablution (door on the back court, level with the back entrance),
// women's entrance (door on the ramped platform), stair and lift up to the mezzanine, women's ablution.
// Runs FIRST: it trims the SketchUp shell before the finish modules restyle it. World axes: +Z qibla, -Z back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const views = {
  women_entrance: { pos: [12.6, 2.6, -19.0], look: [6.9, 2.3, -17.9], fov: 62 },
  men_ablution: { pos: [-4.6, 2.75, -14.4], look: [1.0, 2.35, -14.8], fov: 55 },
};

export async function build(ctx) {
  const { scene, lib, SPEC, zones } = ctx, F = SPEC.floorY, U = F + SPEC.mezzanine.floor, SB = SPEC.serviceBlock, G0 = 0.45;   // U = mezzanine floor
  const root = new THREE.Group(); root.name = 'service_block'; scene.add(root);

  // ---- the old washroom kiosk beside the minaret is replaced by this block
  for (const m of zones.wc) { m.visible = false; m.castShadow = false; } zones.wc.length = 0;
  // where something stood, its footprint is a hole in the paving: close it with the same paving, a finger below the surface
  for (const [x0, x1, z0, z1] of [[-12.1, -2.7, 7.7, 14.1], [1.4, 6.6, -20.6, -17.7]]) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) + (x0 + x1) / 2, G0 - .012, p.getZ(i) + (z0 + z1) / 2); uv.setXY(i, p.getX(i), p.getZ(i)); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.name = 'site--paving_patch'; m.userData = { zone: 'site', matName: 'Pavers_Stone_Walk' }; m.receiveShadow = true; ctx.glb.add(m); zones.site.push(m); }

  // ---- trim the shell: take out two partitions (rebuilt below with doors) and drop the internal wall heads from 4.89 to just under the upper floor
  const cut = [[6.3, 10.3, -16.3, -15.9], [9.75, 10.3, -18.0, -15.9]];
  const cutBar = [[1.2, 6.7, -20.6, -17.7, .3, 1.1], [-2.4, 1.9, -19.1, -17.1, 1.0, 1.1]];   // a loose ramp in the alley that ends in mid-air, and the thin strip hanging beside it
  for (const m of [...zones.tower, ...zones.hall, ...zones.bar, ...zones.site.filter((m) => m.userData.matName === 'material')]) { const p = m.geometry.attributes.position, keep = []; let moved = false;
    for (let i = 0; i < p.count; i += 3) { let drop = false;
      if (m.userData.zone === 'tower') for (const [x0, x1, z0, z1] of cut) { let all = true; for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); if (x < x0 || x > x1 || z < z0 || z > z1 || y < .4 || y > 4.95) all = false; } if (all) drop = true; }
      if (m.userData.zone !== 'hall') for (const [x0, x1, z0, z1, y0, y1] of cutBar) { let all = true; for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); if (x < x0 || x > x1 || z < z0 || z > z1 || y < y0 || y > y1) all = false; }
        if (all && (m.userData.zone !== 'tower' || Math.min(p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)) < -18.3)) drop = true; }
      if (!drop) keep.push(i); }
    if (/tower|hall/.test(m.userData.zone)) for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(p.getY(i) - 4.89) < .02 && x > (m.userData.zone === 'hall' ? 2.9 : 6.05) && x < (m.userData.zone === 'hall' ? 13.2 : 12.75) && z > -17.75 && z < -10.05) { p.setY(i, U - .03); moved = true; } }
    if (keep.length * 3 < p.count) { for (const n of Object.keys(m.geometry.attributes)) { const a = m.geometry.attributes[n], s = a.itemSize, out = new Float32Array(keep.length * 3 * s); keep.forEach((i, j) => out.set(a.array.subarray(i * s, (i + 3) * s), j * 3 * s)); m.geometry.setAttribute(n, new THREE.BufferAttribute(out, s)); } }
    if (moved || keep.length * 3 < p.count) { m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); } }

  // ---- materials: the mosque's own palette. Indoors there are no extra lights, the finishes carry a little of their own colour instead.
  const lit = (o, k) => { const m = lib.std(o); m.emissive = new THREE.Color(0xffffff); if (m.map) m.emissiveMap = m.map; else m.emissive.copy(m.color); m.emissiveIntensity = k; return m; };
  const stoneT = lib.honedLimestone(41); stoneT.offset.y = -F / 2.56;
  const tileT = lib.canvasTex(512, 512, (g, w, h) => { const r = lib.rng(8); g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = .96 + r() * .06; g.fillStyle = `rgb(${226 * v | 0},${221 * v | 0},${208 * v | 0})`; g.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); } }, { repeat: [1 / 2.4, 1 / 2.4] });   // 30 cm tiles
  const glazeT = lib.canvasTex(512, 512, (g, w, h) => { const r = lib.rng(12); g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = .86 + r() * .22; g.fillStyle = `rgb(${70 * v | 0},${112 * v | 0},${108 * v | 0})`; g.fillRect(i * 64 + (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29); } }, { repeat: [1 / 1.28, 1 / 1.28] });   // glazed brick tiles, 16 x 8 cm
  const woodT = lib.canvasTex(256, 512, (g, w, h) => { const r = lib.rng(5); g.fillStyle = '#9a7650'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const x = r() * w; g.strokeStyle = r() < .6 ? `rgba(50,28,12,${.05 + r() * .16})` : `rgba(214,170,120,${.05 + r() * .12})`; g.lineWidth = .6 + r() * 1.4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 8, h); g.stroke(); } }, { repeat: [1 / .9, 1 / 1.8] });
  const M = {
    plaster: lit({ color: 0xf1ede4, roughness: .93 }, .16), stone: lit({ map: stoneT, color: 0xeceef2, roughness: .8 }, .14), floor: lit({ map: tileT, roughness: .5 }, .14), glaze: lit({ map: glazeT, roughness: .28 }, .22),
    stoneOut: lib.std({ map: stoneT, color: 0xeceef2, roughness: .81 }), plasterOut: lib.std({ color: 0xf1ede4, roughness: .94 }), pave: lib.std({ color: 0xcdbfa6, roughness: .85 }),
    timber: lit({ map: woodT, roughness: .62 }, .1), bronze: lib.std({ color: 0x9a7444, metalness: .8, roughness: .4 }), dark: lib.std({ color: 0x2a221b, metalness: .5, roughness: .5 }),
    white: lit({ color: 0xf6f4ef, roughness: .25 }, .16), steel: lib.std({ color: 0xb9b6ae, metalness: .75, roughness: .35 }), mirror: lib.std({ color: 0x9fb0b4, metalness: .9, roughness: .08 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.08, .84) }), rail: lib.std({ color: 0x1c252c, roughness: .05, metalness: .4, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false }) };
  M.rail.name = 'Glass_rail';
  const add = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  // box from absolute corners; UVs follow world metres so courses run through
  const box = (x0, y0, z0, x1, y1, z1, mat, cast = true) => { const g = lib.boxM(x1 - x0, y1 - y0, z1 - z0), uv = g.attributes.uv, n = g.attributes.normal, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > .5, ay = Math.abs(n.getY(i)) > .5; uv.setXY(i, uv.getX(i) + (ax ? cz : cx), uv.getY(i) + (ay ? cz : cy)); }
    const m = new THREE.Mesh(g, mat); m.position.set(cx, cy, cz); return add(m, cast); };
  // horizontal slab from a plan polygon [[x,z]...] with optional holes
  const slab = (P, y0, y1, mat, holes = [], cast = true) => { const S = (Q) => Q.map(([x, z]) => [x, -z]); const m = new THREE.Mesh(lib.wallWithHoles(S(P), holes.map(S), y1 - y0), mat); m.rotation.x = -Math.PI / 2; m.position.y = y0; return add(m, cast); };
  const cyl = (x, y0, y1, z, r, mat, r1 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r, y1 - y0, 20), mat); m.position.set(x, (y0 + y1) / 2, z); return add(m); };
  // wall between two storeys, split round its door openings. axis 'x' runs along x at z0..z1, axis 'z' along z at x0..x1. doors: [from, to, headY]
  const wall = (axis, a0, a1, t0, t1, y0, y1, mat, doors = []) => { const b = (p, q, lo, hi) => q - p > .005 && (axis === 'x' ? box(p, lo, t0, q, hi, t1, mat) : box(t0, lo, p, t1, hi, q, mat)); let c = a0;
    for (const [d0, d1, head] of doors) { b(c, d0, y0, y1); b(d0, d1, head, y1); c = d1; } b(c, a1, y0, y1); };
  // colliders at one storey only
  const LOW = [-9, U - .3], UP = [U - .2, 99], solid = (x0, z0, x1, z1, st = LOW) => ctx.addCollider(x0, z0, x1, z1, st[0], st[1]);
  const wallC = (axis, a0, a1, t0, t1, doors = [], st = LOW) => { const b = (p, q) => q - p > .005 && (axis === 'x' ? solid(p, t0, q, t1, st) : solid(t0, p, t1, q, st)); let c = a0; for (const [d0, d1] of doors) { b(c, d0); c = d1; } b(c, a1); };

  const { men: MN, women: WN } = SB, WX0 = 6.57, NZ = -17.8, SZ = -12.6, WT = 4.32;   // WT = underside of the upper floor
  // plan outlines of the rooms, traced from the shell's inner faces
  const menP = [[.97, SZ], [.97, -17.02], [2.92, NZ], [6.37, NZ], [6.37, SZ]], womP = [[WX0, NZ], [12.15, NZ], [12.45, -17], [12.45, -16], [12.75, -16], [12.75, -10.44], [WX0, -10.44]];

  // ================================================================= BACK COURT: the sunken corner in front of the men's door is made up to floor level
  slab([[-2.5, -16.0], [.77, -16.0], [.77, -12.9], [-1.7, -12.9]], G0, F + .012, M.pave);
  const railing = (ax, az, bx, bz, y, h = 1.05) => { const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.1)); const g = new THREE.Mesh(new THREE.PlaneGeometry(L, h - .16), M.rail); g.rotation.y = a + Math.PI / 2; g.position.set((ax + bx) / 2, y + .08 + (h - .16) / 2, (az + bz) / 2); g.renderOrder = 2; add(g, false, false);
    const t = new THREE.Mesh(new THREE.BoxGeometry(.06, .045, L), M.timber); t.rotation.y = a; t.position.set((ax + bx) / 2, y + h, (az + bz) / 2); add(t); for (let i = 0; i <= n; i++) cyl(ax + (bx - ax) * i / n, y, y + h, az + (bz - az) * i / n, .018, M.dark); };
  railing(-2.35, -15.95, .74, -15.95, F + .01); solid(-2.4, -16.05, .77, -15.88);

  // ================================================================= ALLEY to the women's door: one paved surface over the platform and its ramp, and a plinth where the residence wall stops short of the ground
  { const X0 = 6.57, X1 = 8.37, X2 = 11.83, z0 = -19.0, z1 = -18.0, sh = new THREE.Shape([[X0, F - .05], [X0, F + .012], [X1, F + .012], [X2, G0 + .012], [X2, G0 - .05]].map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), ps = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < ps.count; i++) if (Math.abs(nr.getZ(i)) < .5) uv.setXY(i, ps.getX(i), ps.getZ(i)); const m = new THREE.Mesh(g, M.stoneOut); m.position.z = z0; add(m); box(X0 - .02, G0 - .01, -19.11, X0 + .1, F + .014, z1, M.stoneOut); }                                                    // and its closed end
  { const ax = -2.6, az = -17.275, L = 13.9, an = Math.atan2(.37295, .92785), g = lib.boxM(L, .4, .3), m = new THREE.Mesh(g, M.stoneOut); m.rotation.y = an; m.position.set(ax + .92785 * L / 2 - .37295 * .09, G0 + .2, az - .37295 * L / 2 - .92785 * .09); add(m); }

  // ================================================================= DOORS: a pair of timber leaves that open as the visitor comes near
  const doors = [];
  const pair = (axis, c, t, w, h, swing, y = F) => { for (const s of [-1, 1]) { const piv = new THREE.Group(), lw = w / 2 - .003; const L = (x0, y0, z0, x1, y1, z1, mat) => { const m = new THREE.Mesh(axis === 'x' ? lib.boxM(x1 - x0, y1 - y0, z1 - z0) : lib.boxM(z1 - z0, y1 - y0, x1 - x0), mat); const p = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; m.position.set(...(axis === 'x' ? p : [p[2], p[1], p[0]])); m.castShadow = m.receiveShadow = true; piv.add(m); };
      const d = -s, A = (a, b) => [Math.min(d * a, d * b), Math.max(d * a, d * b)]; const [x0, x1] = A(.005, lw); L(x0, .012, -.024, x1, h - .012, .024, M.timber);
      for (let k = 1; k < 4; k++) { const q = d * lw * k / 4; L(q - .004, .012, -.026, q + .004, h - .012, .026, M.dark); } const [h0, h1] = A(lw - .11, lw - .085); L(h0, .75, -.075, h1, 1.45, .075, M.bronze);
      piv.position.set(...(axis === 'x' ? [c + s * w / 2, y, t] : [t, y, c + s * w / 2])); root.add(piv); doors.push({ piv, s: s * swing * (axis === 'x' ? 1 : -1), x: axis === 'x' ? c : t, z: axis === 'x' ? t : c, y, open: 0 }); } };
  const single = (axis, a, b, t, h, swing, y = F, mat = M.timber) => { const piv = new THREE.Group(), w = b - a - .02, m = new THREE.Mesh(axis === 'x' ? lib.boxM(w, h - .02, .045) : lib.boxM(.045, h - .02, w), mat); m.position.set(...(axis === 'x' ? [w / 2, h / 2, 0] : [0, h / 2, w / 2])); m.castShadow = m.receiveShadow = true; piv.add(m);
    const k = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(.13, .025, .13) : new THREE.BoxGeometry(.13, .025, .13), M.bronze); k.position.set(...(axis === 'x' ? [w - .1, 1.02, 0] : [0, 1.02, w - .1])); piv.add(k);
    piv.position.set(...(axis === 'x' ? [a + .01, y, t] : [t, y, a + .01])); root.add(piv); doors.push({ piv, s: swing, x: axis === 'x' ? (a + b) / 2 : t, z: axis === 'x' ? t : (a + b) / 2, y, open: 0 }); };
  ctx.onFrame((dt) => { const c = ctx.camera.position; for (const d of doors) { const near = Math.hypot(c.x - d.x, c.z - d.z) < 2.6 && Math.abs(c.y - 1.65 - d.y) < 1.2 ? 1 : 0; d.open += (near - d.open) * Math.min(1, dt * 3.2); const e = d.open * d.open * (3 - 2 * d.open); d.piv.rotation.y = d.s * e * 1.5; } });
  const frameX = (a, b, z0, z1, h, y = F) => { for (const [p, q] of [[a - .07, a], [b, b + .07]]) box(p, y, z0, q, y + h + .07, z1, M.timber); box(a, y + h, z0, b, y + h + .07, z1, M.timber); };
  const frameZ = (a, b, x0, x1, h, y = F) => { for (const [p, q] of [[a - .07, a], [b, b + .07]]) box(x0, y, p, x1, y + h + .07, q, M.timber); box(x0, y + h, a, x1, y + h + .07, b, M.timber); };
  // upright timber louvres filling an opening above a door
  const louvres = (axis, a, b, t, y0, y1) => { const n = Math.round((b - a) / .11), im = new THREE.InstancedMesh(new THREE.BoxGeometry(axis === 'x' ? .035 : .11, y1 - y0, axis === 'x' ? .11 : .035), M.timber, n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const p = a + (b - a) * (i + .5) / n; m.makeTranslation(axis === 'x' ? p : t, (y0 + y1) / 2, axis === 'x' ? t : p); im.setMatrixAt(i, m); } add(im); };

  // ================================================================= MEN'S ABLUTION
  slab(menP, G0, F, M.floor); box(.77, G0, -17.2, .975, F, -12.4, M.stoneOut); box(.77, G0, SZ, 6.4, F, -12.4, M.stoneOut);            // raised floor and the plinth under the existing walls
  slab(menP, WT, WT + .22, M.plaster);                                                                                                   // ceiling
  wall('x', 2.75, 5.02, -18.0, NZ, G0, 4.9, M.plasterOut); wall('x', .97, 2.0, SZ, -12.4, F, 4.9, M.plaster);                              // the two openings closed
  wall('z', NZ, -16.2, 6.37, WX0, F, 4.9, M.plaster); wall('z', NZ, -10.6, 6.37, WX0, U - .04, 8.72, M.plaster);                          // full-height wall between the men's and women's sides
  slab([[.77, -17.15], [2.78, -18.0], [2.95, -17.78], [.97, -16.98]], G0, 4.9, M.plasterOut);                                              // the splayed corner, open below the upper wall in the shell
  { const [a, b] = [MN.door.z0, MN.door.z1], h = 2.4; frameZ(a + .07, b - .07, .74, 1.0, h); pair('z', (a + b) / 2, .86, b - a - .14, h, -1); louvres('z', a, b, .87, F + h + .07, 4.86); louvres('z', a, b, .87, 4.95, 8.7); box(.8, 4.86, a, .97, 4.95, b, M.timber);
    box(-.35, F + h + .14, a - .5, .8, F + h + .2, b + .5, M.timber); }                                                                       // plain timber canopy, as over the side doors
  // seats along a trough: wall panel, tap line, stools
  const LX = (x0, z0, x1, z1, inward, seats, len) => { const along = inward === 'z+' ? 'x' : 'z', t = .02;                                    // inward = direction from the wall into the room
    if (along === 'x') { box(x0, F, z0, x1, F + 1.3, z0 + .05, M.glaze); box(x0, F + 1.3, z0, x1, F + 1.36, z0 + .12, M.stone); box(x0, F + .92, z0 + .05, x1, F + 1.0, z0 + .13, M.stone); box(x0, F + .002, z0 + .05, x1, F + .012, z0 + .42, M.dark, false); box(x0, F, z0 + .42, x1, F + .1, z0 + .52, M.stone);
      for (const x of seats) { cyl(x, F, F + .42, z0 + .86, .17, M.stone, .19); tap(x, F + .8, z0 + .05, 0, 1); } }
    else { const s = inward === 'x+' ? 1 : -1, w = s > 0 ? x0 : x1, B = (p, q, y0, y1, m, c) => box(Math.min(w + s * p, w + s * q), F + y0, z0, Math.max(w + s * p, w + s * q), F + y1, z1, m, c); B(0, .05, 0, 1.3, M.glaze); B(0, .12, 1.3, 1.36, M.stone); B(.05, .13, .92, 1.0, M.stone); B(.05, .42, .002, .012, M.dark, false); B(.42, .52, 0, .1, M.stone);
      for (const z of seats) { cyl(w + s * .86, F, F + .42, z, .17, M.stone, .19); tap(w + s * .05, F + .8, z, s, 0); } } };
  const tap = (x, y, z, nx, nz) => { const b = (a, c, y0, y1, r) => box(x + nx * a - (nz ? r : 0) + Math.min(0, nx * (c - a)), y + y0, z + nz * a - (nx ? r : 0) + Math.min(0, nz * (c - a)), x + nx * a + (nz ? r : 0) + Math.max(0, nx * (c - a)), y + y1, z + nz * a + (nx ? r : 0) + Math.max(0, nz * (c - a)), M.bronze); b(0, .15, 0, .03, .014); b(.12, .15, -.05, 0, .014); b(.02, .05, .03, .08, .03); };
  LX(3.0, NZ, 6.32, NZ, 'z+', [3.55, 4.2, 4.85, 5.5, 6.0].map((x, i) => 3.35 + i * .62)); LX(6.37, -16.75, 6.37, -14.25, 'x-', [-16.1, -15.4, -14.7]);
  // cubicles: partitions and doors 2.1 m high, 15 cm clear of the floor
  const wc = (x, z, ry) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.18, .13, .36, 20), M.white); b.scale.z = 1.25; b.position.set(0, .2, .1); const s = new THREE.Mesh(new THREE.CylinderGeometry(.2, .19, .045, 24), M.white); s.scale.z = 1.25; s.position.set(0, .4, .1); const t = new THREE.Mesh(new THREE.BoxGeometry(.38, .36, .16), M.white); t.position.set(0, .58, -.22); for (const q of [b, s, t]) { q.castShadow = q.receiveShadow = true; g.add(q); } g.position.set(x, F, z); g.rotation.y = ry; root.add(g); };
  { const xs = [3.3, 4.3, 5.3, 6.3], zf = -14.1; for (const x of xs) box(x - .02, F + .15, zf, x + .02, F + 2.1, SZ, M.timber); for (let i = 0; i < 3; i++) { box(xs[i] + .02, F + .15, zf - .02, xs[i] + .16, F + 2.1, zf + .02, M.timber); box(xs[i + 1] - .16, F + .15, zf - .02, xs[i + 1] - .02, F + 2.1, zf + .02, M.timber); box(xs[i] + .17, F + .15, zf - .018, xs[i + 1] - .17, F + 2.1, zf + .018, M.stone); cyl(xs[i + 1] - .24, F + 1.02, F + 1.12, zf - .03, .014, M.bronze); wc(xs[i] + .5, SZ + .38, Math.PI); }
    box(xs[0] - .02, F + 2.1, zf - .025, xs[3] + .02, F + 2.15, zf + .025, M.bronze); solid(3.28, zf - .05, 6.37, SZ); }
  // two basins and a mirror by the door
  box(1.05, F + .78, -13.02, 2.95, F + .86, SZ, M.stone); box(1.05, F + 1.15, SZ - .03, 2.95, F + 2.0, SZ - .01, M.mirror, false); for (const x of [1.5, 2.45]) { cyl(x, F + .86, F + .97, -12.82, .15, M.white, .2); tap(x, F + 1.1, SZ - .03, 0, -1); } solid(1.0, -13.05, 3.0, SZ);
  for (const [x0, z0, x1, z1] of [[1.5, -16.6, 5.8, -16.52], [1.5, -14.9, 5.8, -14.82]]) box(x0, WT - .03, z0, x1, WT - .005, z1, M.glow, false);
  solid(3.0, NZ, 6.37, -16.75); solid(5.35, -16.8, 6.37, -14.2);

  // ================================================================= WOMEN'S ENTRANCE + LOBBY
  { const [a, b] = [WN.door.x0, WN.door.x1], h = 2.3; frameX(a + .07, b - .07, -18.04, -17.76, h); pair('x', (a + b) / 2, -17.9, b - a - .14, h, 1); louvres('x', a, b, -17.9, F + h + .07, 4.86); box(a - .45, F + h + .14, -18.95, b + .45, F + h + .2, -18.0, M.timber); }
  wall('x', WX0, 10.03, -16.2, -16.0, F, WT, M.plaster, [[WN.wash.x0, WN.wash.x1, F + 2.2], [WN.lift.dx0, WN.lift.dx1, F + 2.15]]); wall('z', NZ, -16.2, 9.83, 10.03, F, WT, M.plaster, [[WN.stairDoor.z0, WN.stairDoor.z1, F + 2.2]]);
  frameX(WN.wash.x0 + .06, WN.wash.x1 - .06, -16.22, -15.98, 2.13); single('x', WN.wash.x0 + .06, WN.wash.x1 - .06, -16.1, 2.13, -1); frameZ(WN.stairDoor.z0 + .06, WN.stairDoor.z1 - .06, 9.81, 10.05, 2.13);
  box(WX0, F, NZ, 9.83, F + .1, NZ + .02, M.stone, false); box(7.0, WT - .03, -17.04, 9.4, WT - .005, -16.96, M.glow, false);
  box(8.75, F, -17.72, 9.78, F + .44, -17.36, M.timber); solid(8.7, NZ, 9.83, -17.32);                                                      // bench

  slab([[WX0, NZ], [12.15, NZ], [12.45, -17], [12.45, -16], [12.75, -16], [12.75, SZ], [WX0, SZ]], F + .002, F + .012, M.floor, [], false);     // one tiled floor through the women's rooms
  solid(6.35, -19.12, 11.8, -19.0); solid(6.4, -19.12, 6.62, -18);                                                                       // parapet of the platform and ramp

  // ================================================================= LIFT: lobby door below, door on the same side above
  { const { x0, x1, z0, z1, dx0, dx1 } = WN.lift; for (const [y0, y1, st] of [[F, WT, LOW], [U, U + 2.75, UP]]) { wall('z', z0, z1, x0 - .1, x0, y0, y1, M.plaster); wall('z', z0, z1, x1, x1 + .06, y0, y1, M.plaster); wall('x', x0 - .1, x1 + .06, z1, z1 + .1, y0, y1, M.plaster); solid(x0 - .1, z0 - .2, x1 + .06, z1 + .1, st); }
    wall('x', x0 - .1, x1 + .06, z0 - .2, z0, U, U + 2.75, M.plaster, [[dx0, dx1, U + 2.15]]); box(x0 - .1, U + 2.65, z0 - .2, x1 + .06, U + 2.75, z1 + .1, M.plaster);
    for (const y of [F, U]) { const zf = z0 - .2; for (const [p, q] of [[dx0 - .08, dx0], [dx1, dx1 + .08]]) box(p, y, zf - .02, q, y + 2.23, zf + .03, M.bronze); box(dx0, y + 2.15, zf - .02, dx1, y + 2.23, zf + .03, M.bronze); const c = (dx0 + dx1) / 2; box(dx0, y + .01, zf + .05, c - .004, y + 2.15, zf + .09, M.steel); box(c + .004, y + .01, zf + .05, dx1, y + 2.15, zf + .09, M.steel); box(dx0 - .26, y + 1.0, zf - .015, dx0 - .15, y + 1.22, zf, M.steel, false); } }

  // ================================================================= WOMEN'S ABLUTION
  wall('x', 7.2, 8.58, SZ, -12.4, F, WT, M.plaster); wall('z', -16.0, SZ, 9.83, 10.03, F, WT, M.plaster);
  LX(9.83, -14.35, 9.83, -12.62, 'x-', [-13.92, -13.12]); LX(6.57, -15.0, 6.57, -13.0, 'x+', [-14.5, -13.6]);
  { const a = 7.65, b = 8.6, zf = -14.0; for (const x of [a, b]) box(x - .02, F + .15, zf, x + .02, F + 2.1, SZ, M.timber); box(a + .02, F + .15, zf - .018, b - .02, F + 2.1, zf + .018, M.stone); box(a - .02, F + 2.1, zf - .025, b + .02, F + 2.15, zf + .025, M.bronze); cyl(b - .12, F + 1.02, F + 1.12, zf - .03, .014, M.bronze); wc((a + b) / 2, SZ + .38, Math.PI); solid(a, zf - .05, b, SZ); }
  box(6.9, WT - .03, -15.1, 8.1, WT - .005, -15.02, M.glow, false); solid(8.85, -14.4, 9.83, SZ); solid(6.57, -15.05, 7.5, -12.95);

  // ================================================================= STAIR: two flights of 11 risers, 3.55 m in all
  const ST = WN.stair, RZ = (U - F) / 22, TR = (ST.z1 - ST.z0) / 10, xm = (ST.x0 + ST.x1) / 2;
  { const fa = [ST.x0, xm - .05], fb = [xm + .05, ST.x1]; const step = (x0, x1, za, zb, y) => { box(x0, y - .3, za, x1, y - .03, zb, M.plaster); box(x0, y - .03, za - .015, x1, y, zb + .015, M.stone); };
    for (let i = 0; i < 10; i++) { step(...fa, ST.z0 + i * TR, ST.z0 + (i + 1) * TR, F + (i + 1) * RZ); step(...fb, ST.z1 - (i + 1) * TR, ST.z1 - i * TR, F + (12 + i) * RZ); }
    box(ST.x0, F + 11 * RZ - .2, ST.z1, ST.x1, F + 11 * RZ, SZ + .05, M.stone);                                                              // half landing
    wall('x', 10.03, 12.75, SZ + .05, SZ + .2, F, WT, M.plaster); wall('z', ST.z0, SZ, ST.x1, 12.75, F, U - .25, M.plaster);
    // handrails on the open side of each flight
    const hr = (x, za, ya, zb, yb) => { const L = Math.hypot(zb - za, yb - ya), t = new THREE.Mesh(new THREE.BoxGeometry(.05, .045, L), M.timber); t.position.set(x, (ya + yb) / 2 + .92, (za + zb) / 2); t.rotation.x = -Math.atan2(yb - ya, zb - za); add(t); for (let i = 0; i <= 8; i++) { const k = i / 8; cyl(x, ya + (yb - ya) * k, ya + (yb - ya) * k + .92, za + (zb - za) * k, .011, M.dark); } };
    hr(xm - .08, ST.z0 + .1, F + RZ, ST.z1, F + 11 * RZ); hr(xm + .08, ST.z1, F + 12 * RZ, ST.z0 + .1, U); }

  // ================================================================= UPPER FLOOR, level with the mezzanine
  const well = [[ST.x0, ST.z0], [ST.x1, ST.z0], [ST.x1, SZ + .05], [ST.x0, SZ + .05]], shaft = [[WN.lift.x0, WN.lift.z0], [WN.lift.x1, WN.lift.z0], [WN.lift.x1, WN.lift.z1], [WN.lift.x0, WN.lift.z1]];
  slab(womP, WT, U, M.stone, [well, shaft]);
  railing(ST.x0 - .03, ST.z0, ST.x0 - .03, SZ + .02, U); railing(ST.x0, SZ + .1, ST.x1, SZ + .1, U); railing(ST.x0, ST.z0 - .04, xm - .02, ST.z0 - .04, U);
  solid(ST.x0 - .12, ST.z0 - .1, ST.x0 + .02, SZ + .2, UP); solid(ST.x0, SZ, ST.x1 + .3, SZ + .2, UP); solid(ST.x0, ST.z0 - .1, xm, ST.z0, UP); solid(xm - .05, ST.z0, xm + .05, ST.z1, [-9, 99]);
  { const [a, b] = [WN.mezzDoor.x0, WN.mezzDoor.x1]; box(a, U - .1, -10.45, b, U + .004, -10.08, M.stone); frameX(a + .07, b - .07, -10.46, -10.07, 2.2, U); pair('x', (a + b) / 2, -10.26, b - a - .14, 2.2, 1, U); }
  box(7.0, 8.0, -14.0, 7.08, 8.03, -11.4, M.glow, false); box(6.57, 8.03, NZ, 12.6, 8.06, -10.9, M.plaster, false);                         // ceiling and its light line

  // ================================================================= WALKING: floors (highest one within a step of the feet wins) and solids
  const fl = (x0, z0, x1, z1, h) => ctx.addFloor(x0, z0, x1, z1, typeof h === 'number' ? () => h : h);
  fl(-8.2, -15.9, .97, -10.9, (x, z) => x > -5.9 - (z + 10.9) * 0 && z > -15.9 ? F : null); fl(-14, -26, 20, -16.0, () => G0); fl(.77, -17.8, 6.4, -12.6, F);
  fl(6.4, -19.1, 8.37, NZ, F); fl(8.37, -19.1, 11.9, -18.0, (x) => Math.max(G0, F - (F - G0) * (x - 8.37) / 3.46));                                         // platform and its ramp (in the model)
  fl(6.4, NZ, 12.7, SZ, (x, z) => { if (x < ST.x0 || z < ST.z0) return F; if (z > ST.z1) return F + 11 * RZ; const k = (z - ST.z0) / (ST.z1 - ST.z0); return x < xm ? F + k * 11 * RZ : null; });
  fl(xm, ST.z0, 12.7, ST.z1, (x, z) => U - (z - ST.z0) / (ST.z1 - ST.z0) * 11 * RZ);
  fl(6.5, NZ, 12.75, -10.0, (x, z) => (x > ST.x0 && x < ST.x1 && z > ST.z0 && z < SZ + .05 ? null : U)); fl(SPEC.hall.x0, -10.6, SPEC.hall.x1, SPEC.mezzanine.zFront, U);
  wallC('z', -17.2, -12.4, .77, .97, [[MN.door.z0, MN.door.z1]]); solid(.8, -17.55, 1.9, -17.15); solid(1.6, -18.0, 2.95, -17.5);
  wallC('x', 2.75, 12.4, -18.0, NZ, [[WN.door.x0, WN.door.x1]], [-9, 99]); solid(12.15, -18, 13.7, -16.1, [-9, 99]); solid(12.62, -16.4, 13.7, -10.9, [-9, 99]);
  solid(.3, SZ, 13.7, -10.9); wallC('z', NZ, SZ, 6.37, WX0); wallC('z', NZ, -10.6, 6.3, WX0, [], UP);
  wallC('x', WX0, 10.03, -16.2, -16.0, [[WN.wash.x0, WN.wash.x1]]); wallC('z', NZ, SZ, 9.83, 10.03, [[WN.stairDoor.z0, WN.stairDoor.z1]]);
  // mezzanine: in through its back door only, front edge and ends closed
  wallC('x', SPEC.hall.x0, SPEC.hall.x1, -10.9, -10.0, [[WN.mezzDoor.x0, WN.mezzDoor.x1]], UP); solid(SPEC.hall.x0, SPEC.mezzanine.zFront - .1, SPEC.hall.x1, SPEC.mezzanine.zFront + .8, UP);
  for (const x of [SPEC.hall.x0 - .3, SPEC.hall.x1 - .1]) solid(x, -10.6, x + .4, -5, UP);

  // one mesh per material: the block costs a handful of draw calls
  { const by = new Map(); for (const m of [...root.children]) { if (!m.isMesh || m.isInstancedMesh || m.material.transparent) continue; m.updateMatrix(); let g = m.geometry; if (g.index) g = g.toNonIndexed(); g = g.clone().applyMatrix4(m.matrix); g.clearGroups(); for (const n of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(n)) g.deleteAttribute(n); const k = m.material.uuid + m.castShadow; (by.get(k) || by.set(k, { mat: m.material, cast: m.castShadow, gs: [] }).get(k)).gs.push(g); root.remove(m); }
    for (const { mat, cast, gs } of by.values()) add(new THREE.Mesh(mergeGeometries(gs), mat), cast); }
}
