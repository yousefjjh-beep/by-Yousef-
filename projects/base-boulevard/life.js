// Palms, cars, people, street lamps and sign lettering.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { POTS, PALMSPOTS } from './building.js';
import { Kit, V, box, cyl, beam, rnd, patch } from './kit.js';

export function palms(scene) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 1024; const g = c.getContext('2d');
  for (let i = 0; i < 74; i++) { const y = 1010 - i * 13.2, t = i / 74, L = 60 * Math.sin(Math.min(1, t * 3.2 + .18) * Math.PI / 2) * (1 - Math.pow(t, 6) * .75); g.lineWidth = 3.6 - t; g.strokeStyle = `rgb(${92 + rnd() * 44},${112 + rnd() * 40},${70 + rnd() * 24})`; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * L * .6, y - 16, 64 + s * L, y - 44 - rnd() * 8); g.stroke(); } }
  g.strokeStyle = '#8a8453'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 1024); g.lineTo(64, 20); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const leaf = patch(new THREE.MeshStandardMaterial({ map: t, alphaTest: .3, side: THREE.DoubleSide, roughness: .7 }), { ink: false });
  leaf.userData.sk = [.56, .55, .52, 1]; const pos = [], uv = [], idx = [], K = new Kit();
  const spots = [...PALMSPOTS, [15, 38.6, 5.2, 0], [62.5, 38.6, 5.4, 0], [-2.4, 33.2, 4.8, 0], [80.9, 33.2, 4.8, 0], [-13, 25, 5.8, -.1], [-11, 12, 5.2, -.1], [-20, 5, 6, -.1], [90, 24, 5.6, -.1], [95, 9, 6, -.1], [101, 20, 5.2, -.1]];
  for (const [x, y, H0, z0 = 0] of spots) { const H = H0 + z0;
    const pts = []; for (let i = 0; i <= 26; i++) { const h = i / 26; pts.push(new THREE.Vector2(.21 + .09 * Math.exp(-h * 9) + (i % 2) * .028 + .05 * h, z0 + h * H0 - .02)); } const tg = new THREE.LatheGeometry(pts, 14); tg.translate(x, 0, -y); K.add('trunk', tg, { edges: false });
    cyl(K, 'soil', x, y, z0, .6, .05, .6, 24); const ring = new THREE.TorusGeometry(.62, .05, 6, 32); ring.rotateX(Math.PI / 2); ring.translate(x, z0 + .04, -y); K.add('conc', ring, { edges: false });
    for (let i = 0; i < 62; i++) { const a = i * 2.39996, q = i / 62, el = 1.42 - q * 1.95, L = 3.1 + rnd() * .5, w = .36, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); let p = new THREE.Vector3(x, H - .05 - q * .25, -y).addScaledVector(dir, .15), e = el; const b = pos.length / 3, n = 8;
      for (let k = 0; k <= n; k++) { const u = k / n, ww = w * (1 - .15 * u), dip = .16; for (const s of [-1, 0, 1]) { const v = p.clone().addScaledVector(side, s * ww); v.y -= Math.abs(s) * dip; pos.push(v.x, v.y, v.z); uv.push(.5 + s * .5, u); } p = p.clone().addScaledVector(dir, Math.cos(e) * L / n); p.y += Math.sin(e) * L / n; e -= (1.5 + q * .3) / n; }
      for (let k = 0; k < n; k++) for (let s = 0; s < 2; s++) { const i0 = b + k * 3 + s; idx.push(i0, i0 + 1, i0 + 4, i0, i0 + 4, i0 + 3); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, leaf); m.castShadow = m.receiveShadow = true; scene.add(m);
  // small indoor plants reuse the frond
  const p2 = [], u2 = [], i2 = []; for (const [x, y, h, s] of [...POTS.map(([x, y, h, s]) => [x, y, h, s * .8])]) for (let i = 0; i < 16; i++) { const a = i * 2.4, L = 1.35 * s * (.7 + rnd() * .5), e0 = 1.35 - (i / 16) * .6; let e = e0, r = .03, hh = h; const b = p2.length / 3; for (let k = 0; k <= 6; k++) { for (const q of [-1, 0, 1]) { p2.push(x + Math.cos(a) * r - Math.sin(a) * q * .17 * s, hh - Math.abs(q) * .05, -y + Math.sin(a) * r + Math.cos(a) * q * .17 * s); u2.push(.5 + q * .5, k / 6); } r += Math.cos(e) * L / 6; hh += Math.sin(e) * L / 6; e -= .22; } for (let k = 0; k < 6; k++) for (let q = 0; q < 2; q++) { const j = b + k * 3 + q; i2.push(j, j + 1, j + 4, j, j + 4, j + 3); } }
  const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g3.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); g3.setIndex(i2); g3.computeVertexNormals(); const m3 = new THREE.Mesh(g3, leaf); m3.castShadow = true; m3.name = 'plants'; scene.add(m3);
  return K;
}

export function cars(K0, M, more) {
  const prof = (pts, w, bev) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -(w - 2 * bev) / 2); return g; };
  const car = (paint, x, y, rot, suv) => { const h = suv ? .22 : 0; const put = (m, g, o) => { if (g.type === 'ExtrudeGeometry') g = toCreasedNormals(g, .7); g.rotateY(rot); g.translate(x, -.25, -y); K0.add(m, g, o); };
    const arch = c => [[c + .42, .32], [c + .4, .74, c, .76], [c - .4, .74, c - .42, .32]];
    put(paint, prof([[-2.25, .34], [-2.36, .5, -2.3, .8 + h * .6], [-2.2, .95 + h, -1.7, .97 + h], [.95, .95 + h], [1.95, .9 + h * .8, 2.2, .72 + h * .5], [2.34, .6, 2.26, .34], ...arch(1.42), ...arch(-1.4)], 1.84, .09), { angle: 20 });
    { const g = new THREE.BoxGeometry(4.3, .16, 1.7); g.translate(-.02, .36, 0); put('steel', g, { edges: false }); }
    put('darkglass', prof([[-1.95 + h, .94 + h], [-1.45, 1.4 + h * 1.2, -.95, 1.44 + h * 1.2], [.0, 1.47 + h * 1.2, .3, 1.38 + h * 1.2], [1.2, .93 + h]], 1.56, .13), { angle: 40 });
    put(paint, prof([[-1.25, 1.415 + h * 1.2], [-.5, 1.49 + h * 1.2, .22, 1.41 + h * 1.2], [.1, 1.44 + h * 1.2], [-1.2, 1.44 + h * 1.2]], 1.4, .03), { edges: false });
    for (const a of [1.42, -1.4]) for (const s of [-1, 1]) { const t = new THREE.CylinderGeometry(.34, .34, .22, 28); t.rotateX(Math.PI / 2); t.translate(a, .34, s * .8); put('steel', t, { edges: false }); const r = new THREE.CylinderGeometry(.22, .22, .235, 10); r.rotateX(Math.PI / 2); r.translate(a, .34, s * .8); put('white', r, { edges: false }); }
    for (const e of [2.33, -2.36]) { const f = new THREE.BoxGeometry(.05, .16, 1.1); f.translate(e, .48, 0); put('steel', f, { edges: false }); const n = new THREE.BoxGeometry(.055, .11, .4); n.translate(e, .5, 0); put('white', n, { edges: false }); }
    for (const s of [-1, 1]) { const f = new THREE.BoxGeometry(.06, .1, .4); f.translate(2.3, .7 + h * .5, s * .62); put('white', f, { edges: false }); const q = new THREE.BoxGeometry(.06, .13, .4); q.translate(-2.34, .8 + h * .5, s * .62); put('tail', q, { edges: false }); }
  };
  if (more) return more.forEach(([p, x, y, r], i) => car(p, x, y, r, i % 3 === 0));
  
}

export function people(K) {
  const one = (x, y, r, kind, h = 1, z = .015) => { const s = h, col = kind === 'w' ? 'abaya' : kind === 'm' ? 'thobe' : 'suit';
    const pr = [[.17, 0], [.2, .03], [.19, .5], [.175, .95], [.2, 1.25], [.215, 1.38], [.15, 1.47], [.06, 1.52]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)); const b = new THREE.LatheGeometry(pr, 18); b.scale(1.08, 1, .68); const put = (m, g) => { g.rotateY(r); g.translate(x, z, -y); K.add(m, g, { edges: false }); }; put(col, b);
    for (const q of [-1, 1]) { const a = new THREE.CapsuleGeometry(.052 * s, .5 * s, 4, 8); a.rotateZ(q * .1); a.translate(q * .235 * s, 1.08 * s, .03); put(col, a); const n = new THREE.SphereGeometry(.05 * s, 8, 6); n.translate(q * .265 * s, .77 * s, .04); put('skin', n); }
    const hd = new THREE.SphereGeometry(.105 * s, 16, 12); hd.scale(.9, 1.15, 1); hd.translate(0, 1.63 * s, .01); put('skin', hd);
    if (kind === 'm') { const g = new THREE.SphereGeometry(.135 * s, 16, 10, 0, Math.PI * 2, 0, 1.5); g.translate(0, 1.66 * s, -.015); put('shemagh', g); const d = new THREE.CylinderGeometry(.13 * s, .2 * s, .32 * s, 16, 1, true, Math.PI * .28, Math.PI * 1.44); d.translate(0, 1.52 * s, -.02); d.scale(1.05, 1, .9); put('shemagh', d); const ag = new THREE.TorusGeometry(.125 * s, .014, 6, 24); ag.rotateX(Math.PI / 2 - .12); ag.translate(0, 1.72 * s, -.015); put('abaya', ag); }
    if (kind === 'w') { const g = new THREE.SphereGeometry(.14 * s, 16, 12, -.9 + Math.PI / 2 + .9 * 2, Math.PI * 2 - 1.8); g.scale(1, 1.2, 1); g.translate(0, 1.63 * s, -.02); put('abaya', g); } };
  one(43.4, 16.9 + 4.1, -.7, 'm'); one(43.9, 20.6, 2.3, 'm', .97); one(32.6, 24.6, 1.2, 'w', .95, .54); one(33.2, 24.9, -1.9, 'w', .93, .54); one(22.9, 24.4, .5, 'm'); one(22.6, 23.7, -2.6, 'm', .98);
  one(5.2, 12.2, -2.2, 'm', .98); one(5.6, 11.6, 1.2, 'w', .94); one(11.4, 6, .5, 'm', .97, .03); one(13.3, 7.1, .55, 'suit', .97, .03); one(64.6, 13.3, .4, 'm'); one(56.9, 14.3, 1, 'w', .95); one(68.3, 28.3, 2.8, 'm'); one(60, 28.4, 1.4, 'm', .98); one(52, 28.4, -1.2, 'w', .95);
  one(44.7, 17.5, 3, 'm', .98, 4.07); one(36.9, 17.4, 2.7, 'm', .98, 4.07); one(37.5, 17.2, -.6, 'suit', .97, 4.07); one(24.6, 12.3, 2.5, 'm', 1, 4.07); one(56.6, 9.6, 2.9, 'm', .98, 4.07); one(57.1, 9.2, 2.6, 'w', .94, 4.07); one(70.6, 1.5, 1.5, 'suit', .98, 4.07); one(68.4, 3.8, -1.5, 'm', .98, 4.07); one(75.2, 7.5, 2, 'm', .98, 4.07); one(75.5, 6.7, 2.6, 'm', .97, 4.07); one(63.2, 13.6, -1, 'w', .95); one(83.6, 13.6, 3, 'm', .98); one(83, 13, .6, 'm', 1); one(13.1, 9.6, 2.4, 'm', .98, 4.07);
}

export function bollards(K) { for (const [x, y] of [[24.2, 20.6], [28.6, 20.9], [33.4, 21.4], [38, 24.4], [41.1, 24], [43, 21.9], [47.8, 21.3], [51.6, 19.6], [22.3, 28.6], [41.1, 28.6], [53.6, 28.6]]) { box(K, 'conc', x, y, 0, .14, .14, .62, .3); box(K, 'lamp', x, y, .62, .13, .13, .14, .3, { edges: false }); box(K, 'steel', x, y, .76, .15, .15, .02, .3); } }

export const signs = [];
export function sign(scene, text, w, s, h0, size, lines = 1) { // raised letters: four stacked cut-outs
  const c = document.createElement('canvas'), L = text.split('\n'), H = 200; { const q = c.getContext('2d'); q.font = `600 ${H * .8}px Alexandria, Arial, sans-serif`; c.width = Math.ceil(Math.max(...L.map(t => q.measureText(t).width))) + 60; } c.height = H * L.length; const g = c.getContext('2d'); g.font = `600 ${H * .8}px Alexandria, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; L.forEach((t, i) => g.fillText(t, c.width / 2, H * (i + .54)));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const hgt = size * L.length, wid = hgt * c.width / c.height;
  const m = patch(new THREE.MeshStandardMaterial({ color: 0xe8e6e0, alphaMap: t, alphaTest: .5, emissive: 0xffe3bd, emissiveIntensity: 0, roughness: .35, metalness: .4, side: THREE.DoubleSide }), { ink: false });
  const back = m.clone(); patch(back, { ink: false }); back.color.set(0x77756f);
  for (let i = 0; i < 6; i++) { signs.push(i === 5 ? m : back); const q = new THREE.Mesh(new THREE.PlaneGeometry(wid, hgt), i === 5 ? m : back); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(w.d, new THREE.Vector3(0, 1, 0), w.z)); q.position.copy(V(w.a[0], w.a[1], h0)).addScaledVector(w.d, s).addScaledVector(w.z, .04 + i * .012); q.castShadow = i === 5; scene.add(q); }
}

export function smallPalms(scene, L) { // one simple palm, repeated down the ring road
  const K = new Kit(), g = [], t = new THREE.CylinderGeometry(.16, .24, 5, 7); t.translate(0, 2.5, 0); K.add('trunk', t, { edges: false });
  for (let i = 0; i < 22; i++) { const a = i * 2.4, e = .75 - i * .06, p = []; let r = .1, h = 5; const P = [[r, h]]; let q = e; for (let k = 0; k < 4; k++) { r += Math.cos(q) * .72; h += Math.sin(q) * .72; q -= .42; P.push([r, h]); } const c = Math.cos(a), s = Math.sin(a), w = [.1, .3, .32, .22, .02]; for (let k = 0; k < 4; k++) { const A = (m, z) => [c * P[m][0] - s * w[m] * z, P[m][1] - Math.abs(z) * .08, s * P[m][0] + c * w[m] * z]; p.push(...A(k, -1), ...A(k + 1, -1), ...A(k, 1), ...A(k, 1), ...A(k + 1, -1), ...A(k + 1, 1)); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.computeVertexNormals(); K.add('green', b, { edges: false }); }
  scene.userData.palmKit = [K, L]; }
