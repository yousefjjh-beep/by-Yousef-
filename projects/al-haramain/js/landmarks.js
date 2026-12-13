// Hand-built landmarks placed on the real footprints from the map data.
import * as THREE from 'three';
import { centroid, bbox, pip, minaretGeometry, finial, mergeSimple, revealMat, rayExit, rayFirst } from './build.js';
const AMIRI = '"Amiri", serif';

const GOLD = 0xc9a24a;

/* ---------------- textures ---------------- */
function kiswaTexture(h){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, 1024, 1024);
  // woven jacquard: faint diagonal lattice
  g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 3;
  for(let i = -1024; i < 2048; i += 46){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 1024, 1024); g.moveTo(i, 1024); g.lineTo(i + 1024, 0); g.stroke(); }
  const y = v => (1 - v / h) * 1024;
  // the hizam (belt) about two thirds up, ~0.95 m wide, with ornament
  const b0 = y(9.95), b1 = y(9.0);
  const gold = g.createLinearGradient(0, b0, 0, b1); gold.addColorStop(0, '#e9cd7a'); gold.addColorStop(.5, '#b8902f'); gold.addColorStop(1, '#e2c26a');
  g.fillStyle = gold; g.fillRect(0, b0, 1024, b1 - b0);
  g.fillStyle = '#0b0b0c'; g.fillRect(0, b0 + 7, 1024, b1 - b0 - 14);
  g.strokeStyle = '#d8b65a'; g.lineWidth = 4; g.lineCap = 'round';
  for(let x = 8; x < 1024; x += 64){ // flowing gold strokes, abstract (not text)
    g.beginPath(); g.moveTo(x, b1 - 14); g.bezierCurveTo(x + 12, b0 + 10, x + 30, b0 + 12, x + 34, b1 - 18);
    g.moveTo(x + 40, b1 - 12); g.lineTo(x + 40, b0 + 14); g.moveTo(x + 48, b1 - 14); g.quadraticCurveTo(x + 58, b1 - 40, x + 52, b0 + 16); g.stroke(); }
  g.fillStyle = '#d8b65a';
  for(let x = 0; x < 1024; x += 128){ // roundels under the belt
    g.beginPath(); g.arc(x + 64, y(7.9), 20, 0, 7); g.fill(); g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(x + 64, y(7.9), 13, 0, 7); g.fill(); g.fillStyle = '#d8b65a'; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function curtainTexture(){
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#101010'; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = '#d6b45a'; g.lineWidth = 6; g.strokeRect(14, 14, 228, 484);
  g.lineWidth = 3; g.strokeRect(30, 30, 196, 452);
  g.fillStyle = '#c9a24a';
  for(let r = 0; r < 6; r++){ g.fillRect(44, 60 + r * 70, 168, 8); for(let k = 0; k < 7; k++){ g.beginPath(); g.arc(56 + k * 24, 84 + r * 70, 6, 0, 7); g.fill(); } }
  g.beginPath(); g.moveTo(128, 470); g.lineTo(80, 440); g.lineTo(176, 440); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function clockTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f5f2e8'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = '#167a4a'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke();
  g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 212, 0, 7); g.stroke();
  g.fillStyle = '#1b1b1b';
  for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.save(); g.translate(256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180); g.rotate(a); g.fillRect(-7, -22, 14, 44); g.restore(); }
  const hand = (a, L, w) => { g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(-w / 2, -L, w, L + 20); g.restore(); };
  hand(Math.PI * 2 * (8.25 / 12), 120, 16); hand(Math.PI * 2 * (15 / 60), 170, 10);
  g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- the Kaaba ---------------- */
export function buildKaaba(sp, maqam, U){
  const g = new THREE.Group();
  const ring = sp.ext.slice(0, 4), H = 13.1, base = 0.25;
  // identify corners: N (min z), E (max x), S (max z), W (min x)
  const byN = ring.reduce((a, p) => p[1] < a[1] ? p : a), byE = ring.reduce((a, p) => p[0] > a[0] ? p : a), byW = ring.reduce((a, p) => p[0] < a[0] ? p : a);
  const [cx, cz] = centroid(ring);
  // stones (instanced), wall by wall
  const stones = [];
  for(let k = 0; k < 4; k++){
    const a = ring[k], b = ring[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; // one of the normals
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, out = Math.sign((mx - cx) * nx + (mz - cz) * nz) || 1;
    const rows = Math.round(H / .62), cols = Math.max(4, Math.round(L / 1.15));
    for(let r = 0; r < rows; r++){
      const off = (r % 2) * .5;
      for(let c = -off; c < cols; c++){
        const u0 = Math.max(0, c / cols), u1 = Math.min(1, (c + 1) / cols); if(u1 - u0 < .02) continue;
        const u = (u0 + u1) / 2, w = (u1 - u0) * L - .05;
        const x = a[0] + (b[0] - a[0]) * u - nx * out * .45, z = a[1] + (b[1] - a[1]) * u - nz * out * .45;
        stones.push({ x, y: base + r * (H / rows) + H / rows / 2, z, w, h: H / rows - .05, d: .9, ang, out: [nx * out, nz * out], d0: r / rows });
      }
    }
  }
  const sGeo = new THREE.BoxGeometry(1, 1, 1);
  const sMat = new THREE.MeshStandardMaterial({ color: 0x6c655c, roughness: .9 });
  const inst = new THREE.InstancedMesh(sGeo, sMat, stones.length); inst.castShadow = true; inst.receiveShadow = true;
  const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(7);
  stones.forEach(s => { s.d0 = s.d0 * .8 + rnd() * .15; s.spin = (rnd() - .5) * 3; });
  // roof slab
  const roofShape = new THREE.Shape(ring.map(p => new THREE.Vector2(p[0], -p[1])));
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: .3, bevelEnabled: false }).rotateX(-Math.PI / 2), sMat);
  roof.position.y = base + H - .3; roof.visible = false;
  g.add(inst, roof);
  // kiswa: four wall panels + roof, dropped from the top with a clipping plane
  const kTex = kiswaTexture(H);
  const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const kMat = new THREE.MeshStandardMaterial({ map: kTex, roughness: .75, metalness: .05, clippingPlanes: [clip], side: THREE.DoubleSide });
  const kiswa = new THREE.Group();
  for(let k = 0; k < 4; k++){
    const a = ring[k], b = ring[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if((mx - cx) * nx + (mz - cz) * nz < 0){ nx = -nx; nz = -nz; }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L + .12, H), kMat);
    p.position.set(mx + nx * .06, base + H / 2, mz + nz * .06); p.rotation.y = Math.atan2(nx, nz);
    p.material.map.repeat.set(1, 1); kiswa.add(p);
    // the door on the north-east face (between the N and E corners), with its gold curtain
    const isNE = (a === byN && b === byE) || (a === byE && b === byN);
    if(isNE){
      const e = byE, ux = (byN[0] - e[0]) / L, uz = (byN[1] - e[1]) / L, d = 3.4;
      const cur = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.6), new THREE.MeshStandardMaterial({ map: curtainTexture(), roughness: .5, metalness: .3, clippingPlanes: [clip], emissive: 0x2a1d05 }));
      cur.position.set(e[0] + ux * d + nx * .1, base + 2.2 + 3.3, e[1] + uz * d + nz * .1); cur.rotation.y = Math.atan2(nx, nz); kiswa.add(cur);
    }
    // the mizab (gold waterspout) on the north-west face
    const isNW = (a === byN && b === byW) || (a === byW && b === byN);
    if(isNW){
      const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, 2.2), new THREE.MeshStandardMaterial({ color: GOLD, metalness: .8, roughness: .3, clippingPlanes: [clip] }));
      m.position.set(mx + nx * 1.1, base + H - .4, mz + nz * 1.1); m.rotation.y = Math.atan2(nx, nz); kiswa.add(m);
      // Hijr Ismail: low semicircular wall opposite this face
      const hs = new THREE.Shape(); const R0 = 7.6, R1 = 6.1, a0 = -1.25, a1 = 1.25;
      hs.absarc(0, 0, R0, a0, a1, false); hs.absarc(0, 0, R1, a1, a0, true);
      const hg = new THREE.ExtrudeGeometry(hs, { depth: 1.3, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2);
      const hijr = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: .5 }));
      hijr.position.set(mx + nx * .4, 0, mz + nz * .4); hijr.rotation.y = Math.atan2(-nz, nx); hijr.castShadow = true;
      hijr.userData.late = true; g.add(hijr);
    }
  }
  const kroof = new THREE.Mesh(new THREE.ShapeGeometry(roofShape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .8, clippingPlanes: [clip] }));
  kroof.position.y = base + H + .02; kiswa.add(kroof);
  g.add(kiswa); kiswa.visible = false;
  // the Black Stone's silver frame at the east corner
  const bs = new THREE.Mesh(new THREE.TorusGeometry(.3, .09, 8, 20), new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 1, roughness: .25 }));
  const ex = byE[0] - cx, ez = byE[1] - cz, el = Math.hypot(ex, ez);
  bs.position.set(byE[0] + ex / el * .12, 1.5, byE[1] + ez / el * .12); bs.rotation.y = Math.atan2(ex, ez); bs.visible = false; g.add(bs);
  // shadharwan base
  const shs = new THREE.Shape(ring.map(p => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz); return new THREE.Vector2(p[0] + dx / l * .45, -(p[1] + dz / l * .45)); }));
  const shad = new THREE.Mesh(new THREE.ExtrudeGeometry(shs, { depth: base + .05, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdcd6c8, roughness: .5 }));
  g.add(shad);
  // Maqam Ibrahim: small gold and glass enclosure
  let maq = null;
  if(maqam){
    const [mx, mz] = centroid(maqam.ext); maq = new THREE.Group();
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(.75, .85, 2.0, 6), new THREE.MeshStandardMaterial({ color: GOLD, metalness: .9, roughness: .25, transparent: true, opacity: .85 }));
    cage.position.y = 1.2; const dome = new THREE.Mesh(new THREE.SphereGeometry(.78, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cage.material); dome.position.y = 2.2;
    const fin = new THREE.Mesh(finial(.5), cage.material); fin.position.y = 2.9;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, .3, 6), new THREE.MeshStandardMaterial({ color: 0xe8e2d4 })); plinth.position.y = .15;
    maq.add(cage, dome, fin, plinth); maq.position.set(mx, 0, mz); maq.visible = false; g.add(maq);
  }
  const t0 = new THREE.Object3D(), m4 = new THREE.Matrix4();
  // p: 0..1 stones, kiswa drop, details
  function set(p){
    const ps = Math.min(1, p / .62), pk = Math.min(1, Math.max(0, (p - .62) / .28));
    for(let i = 0; i < stones.length; i++){
      const s = stones[i], k = Math.min(1, Math.max(0, (ps - s.d0) / .12)), e = 1 - Math.pow(1 - k, 3), f = 1 - e;
      t0.position.set(s.x + s.out[0] * 22 * f, s.y + 30 * f, s.z + s.out[1] * 22 * f);
      t0.rotation.set(s.spin * f, -s.ang, s.spin * .6 * f);
      const sc = k > 0 ? 1 : 0; t0.scale.set(s.w * sc, s.h * sc, s.d * sc); t0.updateMatrix();
      inst.setMatrixAt(i, t0.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    roof.visible = ps > .97;
    kiswa.visible = pk > 0; clip.constant = -(base + H + .1 - pk * (H + .3));
    const det = p > .88; bs.visible = det; if(maq) maq.visible = det;
    g.children.forEach(c => { if(c.userData.late) c.visible = p > .5; });
  }
  set(0);
  return { group: g, set, stones: stones.length, center: [cx, cz], H };
}

/* ---------------- pilgrims circling (tawaf), anticlockwise seen from above ---------------- */
export function buildTawaf(center, rMin, rMax, count, U){
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), a = new Float32Array(count * 3);
  const rnd = (i => () => (i = (i * 48271) % 2147483647) / 2147483647)(11);
  for(let i = 0; i < count; i++){
    const r = rMin + Math.pow(rnd(), 1.6) * (rMax - rMin);
    a[i*3] = r; a[i*3+1] = rnd() * Math.PI * 2; a[i*3+2] = .55 + rnd() * .5;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aP', new THREE.BufferAttribute(a, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(center[0], 1, center[1]), rMax + 5);
  const mat = new THREE.PointsMaterial({ color: 0xf6f3ea, size: .6, sizeAttenuation: true, transparent: true });
  mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.uniforms.uOn = U.uTawaf;
    sh.vertexShader = 'attribute vec3 aP; uniform float uTime, uOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      float th = aP.y + uTime * aP.z / aP.x;
      vec3 transformed = vec3(${center[0].toFixed(2)} + aP.x * cos(th), .9, ${center[1].toFixed(2)} - aP.x * sin(th));`);
    sh.fragmentShader = 'uniform float uOn;\n' + sh.fragmentShader.replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\ngl_FragColor.a *= uOn;'); };
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  return pts;
}

/* ---------------- pilgrims as small figures in ihram, for the close-ups ---------------- */
export function buildPilgrims(center, rMin, rMax, count, U){
  const body = new THREE.CylinderGeometry(.2, .31, 1.42, 7, 1).translate(0, .71, 0);
  const head = new THREE.SphereGeometry(.12, 7, 5).translate(0, 1.58, 0);
  const base = mergeSimple([body, head]);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', base.attributes.position); geo.setAttribute('normal', base.attributes.normal);
  const a = new Float32Array(count * 4);
  const rnd = (i => () => (i = (i * 48271) % 2147483647) / 2147483647)(23);
  for(let i = 0; i < count; i++){
    const r = rMin + Math.pow(rnd(), 1.35) * (rMax - rMin), c = rnd();
    a.set([r, rnd() * Math.PI * 2, .5 + rnd() * .55, c < .74 ? 0 : c < .9 ? 1 : c < .95 ? 2 : 3], i * 4);
  }
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); geo.instanceCount = count;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85 });
  mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.uniforms.uOn = U.uTawaf;
    sh.vertexShader = `attribute vec4 aP; uniform float uTime, uOn; varying vec3 vCol;
      vec3 PC[4] = vec3[4](vec3(.95,.94,.90), vec3(.07,.07,.08), vec3(.76,.69,.56), vec3(.55,.56,.58));\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float th = aP.y + uTime * aP.z / aP.x;
      float sc = smoothstep(0., 1., uOn * 1.4 - fract(aP.y * 3.7) * .4);
      transformed *= sc * (.92 + fract(aP.y * 17.3) * .16);
      transformed.y += abs(sin(uTime * 5.5 + aP.y * 13.)) * .045;
      transformed += vec3(${center[0].toFixed(2)} + aP.x * cos(th), 0., ${center[1].toFixed(2)} - aP.x * sin(th));
      vCol = PC[int(aP.w)];`);
    sh.fragmentShader = 'varying vec3 vCol;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vCol;'); };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true;
  return m;
}

/* ---------------- minarets ---------------- */
export function buildMinaret(x, z, y0, h, w, U, color = 0xeee8da){
  const g = new THREE.Group(); g.position.set(x, y0, z);
  const m = revealMat({ color, roughness: .6, glow: 0x6b6250 }, U);
  const body = new THREE.Mesh(minaretGeometry(h, w), m); body.castShadow = true;
  const gm = revealMat({ color: GOLD, metalness: .85, roughness: .3, glow: 0x4a3810 }, U);
  const fin = new THREE.Mesh(finial(w * .9).translate(0, h * .96, 0), gm);
  g.add(body, fin); g.userData.h = h * .96 + w * 1.5;
  return g;
}

/* ---------------- Abraj Al Bait clock faces ---------------- */
export function buildClocks(parts, ground){
  const near = parts.filter(p => p.mh >= 426 && p.mh < 470 && p.h > 460);
  if(!near.length) return null;
  let b = [1e9, 1e9, -1e9, -1e9];
  near.forEach(p => { const q = bbox(p.ext); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; });
  const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, hx = (b[2] - b[0]) / 2, hz = (b[3] - b[1]) / 2;
  const r = Math.min(21.5, Math.min(hx, hz) * .9), y = ground + 447;
  const tex = clockTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .05, roughness: .4, transparent: true, alphaTest: .5 });
  const g = new THREE.Group();
  const words = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.font = `700 170px ${AMIRI}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f4d58a'; x.fillText('الله أكبر', 512, 140);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowMat = new THREE.MeshStandardMaterial({ map: words, emissiveMap: words, emissive: 0xffe2a0, emissiveIntensity: .1, transparent: true, alphaTest: .3, roughness: .4, metalness: .6, side: THREE.DoubleSide });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x1d8a52, emissive: 0x2bd67a, emissiveIntensity: .05, roughness: .35, metalness: .3 });
  [[0, hz + .6, 0], [0, -hz - .6, Math.PI], [hx + .6, 0, Math.PI / 2], [-hx - .6, 0, -Math.PI / 2]].forEach(([dx, dz, ry]) => {
    const f = new THREE.Group(); f.position.set(cx + dx, y, cz + dz); f.rotation.y = ry;
    f.add(new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + .9, .75, 8, 64), ringMat); ring.position.z = .3; f.add(ring);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, r * .52), glowMat); w.position.set(0, r + 7.5, .5); f.add(w);
    g.add(f);
  });
  // the crescent on the spire
  const cres = new THREE.Mesh(new THREE.TorusGeometry(10, 1.7, 10, 48, Math.PI * 1.55), new THREE.MeshStandardMaterial({ color: GOLD, metalness: .9, roughness: .25, emissive: 0xffc860, emissiveIntensity: .05 }));
  cres.position.set(cx, ground + 588, cz); cres.rotation.z = -Math.PI * 1.275; cres.rotation.y = Math.atan2(cx, cz);
  g.add(cres);
  g.userData.mat = mat; g.userData.glow = [glowMat, ringMat, cres.material]; g.userData.top = [cx, ground + 601, cz]; g.userData.c = [cx, cz];
  return g;
}

/* ---------------- the Green Dome and the white dome ---------------- */
export function buildDome(sp, roofY, U, color, scaleY = 1.25){
  const [x, z] = centroid(sp.ext);
  let A = 0; for(let k = 0; k < sp.ext.length; k++){ const a = sp.ext[k], b = sp.ext[(k + 1) % sp.ext.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const r = Math.sqrt(Math.abs(A) / 2 / Math.PI) * .9;
  const g = new THREE.Group(); g.position.set(x, roofY, z);
  const m = revealMat({ color, roughness: .45, metalness: .1, glow: new THREE.Color(color).multiplyScalar(.5).getHex() }, U);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.06, r * .55, 32).translate(0, r * .275, 0), m);
  const dg = new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2); dg.scale(1, scaleY, 1); dg.translate(0, r * .55, 0);
  const dome = new THREE.Mesh(dg, m);
  const fin = new THREE.Mesh(finial(r * .45).translate(0, r * .55 + r * scaleY - .2, 0), revealMat({ color: GOLD, metalness: .85, roughness: .3, glow: 0x4a3810 }, U));
  [drum, dome, fin].forEach(o => { o.castShadow = true; });
  g.add(drum, dome, fin);
  g.userData.r = r; g.userData.top = r * .55 + r * scaleY + r * .6; g.userData.xz = [x, z];
  return g;
}

/* ---------------- umbrellas on the plazas of the Prophet's Mosque ---------------- */
export function buildUmbrellas(spots, ground){
  const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(.55, .75, 1, 10).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0xcfc3ad, roughness: .6 }), spots.length);
  const cg = new THREE.ConeGeometry(17.6, 1, 4, 1, true); cg.rotateY(Math.PI / 4); cg.rotateX(Math.PI); cg.translate(0, -.5, 0);
  const can = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: .7, side: THREE.DoubleSide, emissive: 0xfff3dc, emissiveIntensity: 0 }), spots.length);
  col.castShadow = can.castShadow = true; can.receiveShadow = true;
  const o = new THREE.Object3D(), rot = spots.map(() => 0);
  function set(p){
    for(let i = 0; i < spots.length; i++){
      const [x, z] = spots[i], y0 = ground(x, z), d = i / spots.length * .45;
      const k = Math.min(1, Math.max(0, (p - d) / .55)), e = k * k * (3 - 2 * k);
      const show = p > d * .6 ? 1 : 0;
      o.position.set(x, y0, z); o.rotation.set(0, 0, 0); o.scale.set(show, 14.5 * show, show); o.updateMatrix(); col.setMatrixAt(i, o.matrix);
      const s = .06 + .94 * e; o.position.set(x, y0 + 14.5 + 3.2 * (1 - e) + 2.6, z); o.scale.set(s * show, (2.6 + 5 * (1 - e)) * show, s * show); o.updateMatrix(); can.setMatrixAt(i, o.matrix);
    }
    col.instanceMatrix.needsUpdate = can.instanceMatrix.needsUpdate = true;
  }
  set(0);
  const g = new THREE.Group(); g.add(col, can); g.userData.canMat = can.material;
  return { group: g, set, count: spots.length };
}
