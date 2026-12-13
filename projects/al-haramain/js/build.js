// Geometry builders for the Haramain model: data loading, terrain, extruded buildings that
// rise floor by floor in the shader, and the hand-built landmarks (Kaaba, minarets, domes, umbrellas).
import * as THREE from 'three';

/* ---------------- data ---------------- */
export async function loadCity(name){
  const [meta, buf] = await Promise.all([
    fetch(`data/${name}.json`).then(r => r.json()),
    fetch(`data/${name}-geo.json`).then(r => r.json()).then(j => { const s = atob(j.b64), u = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }),
  ]);
  const T = { int16:Int16Array, uint16:Uint16Array, uint8:Uint8Array };
  const a = {};
  for(const k in meta.off){ const [o, n, t] = meta.off[k]; a[k] = new T[t](buf, o, n); }
  meta.arr = a;
  return meta;
}

/* ---------------- ground sampling (with the Haram valley flattened) ---------------- */
export function makeGround(meta, flatR){
  const { N, R } = meta, dem = meta.arr.dem;
  const raw = (x, z) => {
    let j = (x + R) / (2 * R) * (N - 1), i = (z + R) / (2 * R) * (N - 1);
    j = Math.min(Math.max(j, 0), N - 1.001); i = Math.min(Math.max(i, 0), N - 1.001);
    const i0 = i | 0, j0 = j | 0, fi = i - i0, fj = j - j0;
    const v = dem[i0*N+j0]*(1-fi)*(1-fj) + dem[i0*N+j0+1]*(1-fi)*fj + dem[(i0+1)*N+j0]*fi*(1-fj) + dem[(i0+1)*N+j0+1]*fi*fj;
    return v / 10;
  };
  const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  return (x, z) => {
    const d = Math.hypot(x, z);
    return raw(x, z) * ss(flatR[0], flatR[1], d);
  };
}

/* ---------------- maps drawn from the data: paper map and land map ---------------- */
export function drawMaps(meta, labels, size){
  const { R } = meta, A = meta.arr;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const paper = mk(), land = mk(), glow = mk();
  const P = paper.getContext('2d'), L = land.getContext('2d'), G = glow.getContext('2d');
  const s = size / (2 * R), X = x => (x / 10 + R) * s;
  P.fillStyle = '#ede6d6'; P.fillRect(0, 0, size, size);
  L.fillStyle = '#ffffff'; L.fillRect(0, 0, size, size);
  G.fillStyle = '#000'; G.fillRect(0, 0, size, size);
  // roads
  const W = [0, 1.2, 1.6, 2.4, 3.4, 4.6];
  const roadPath = (ctx, cls) => { ctx.beginPath(); let o = 0;
    for(let r = 0; r < A.rn.length; r++){ const n = A.rn[r];
      if(A.rc[r] === cls){ for(let k = 0; k < n; k++){ const x = X(A.rco[(o+k)*2]), y = X(A.rco[(o+k)*2+1]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } }
      o += n; } };
  for(const ctx of [P, L, G]){ ctx.lineCap = 'round'; ctx.lineJoin = 'round'; }
  for(let cls = 1; cls <= 5; cls++){
    roadPath(P, cls); P.strokeStyle = '#c4b8a2'; P.lineWidth = (W[cls] + 1.6) * size / 2048; P.stroke();
    roadPath(L, cls); L.strokeStyle = cls >= 4 ? '#9d968c' : '#b4ada2'; L.lineWidth = W[cls] * .8 * size / 2048; L.stroke();
    roadPath(G, cls); G.strokeStyle = cls >= 3 ? '#e8b77a' : '#7a5a38'; G.lineWidth = W[cls] * .8 * size / 2048; G.stroke();
  }
  for(let cls = 1; cls <= 5; cls++){ roadPath(P, cls); P.strokeStyle = cls >= 4 ? '#f6dfae' : '#fbf8f1'; P.lineWidth = W[cls] * size / 2048; P.stroke(); }
  // building footprints
  P.fillStyle = '#d3c8b4'; P.strokeStyle = '#b3a68f'; P.lineWidth = .5 * size / 2048;
  L.fillStyle = '#e2dccf';
  let o = 0; P.beginPath(); L.beginPath();
  for(let b = 0; b < A.nv.length; b++){ const n = A.nv[b];
    for(let k = 0; k < n; k++){ const x = X(A.co[(o+k)*2]), y = X(A.co[(o+k)*2+1]); if(k){ P.lineTo(x, y); L.lineTo(x, y); } else { P.moveTo(x, y); L.moveTo(x, y); } }
    P.closePath(); L.closePath(); o += n; }
  P.fill(); P.stroke(); L.fill();
  for(const sp of meta.special){ P.beginPath(); sp.ext.forEach(([x, z], k) => k ? P.lineTo((x + R) * s, (z + R) * s) : P.moveTo((x + R) * s, (z + R) * s)); P.closePath(); P.fillStyle = '#c9b892'; P.fill(); P.stroke(); }
  // a fine grid and the labels, like a printed sheet
  P.strokeStyle = 'rgba(80,60,30,.08)'; P.lineWidth = 1;
  for(let g = -R; g <= R; g += 500){ const v = (g + R) * s; P.beginPath(); P.moveTo(v, 0); P.lineTo(v, size); P.moveTo(0, v); P.lineTo(size, v); P.stroke(); }
  P.fillStyle = '#5b4a33'; P.textAlign = 'center';
  for(const lb of labels){ P.font = `${lb.italic ? 'italic ' : ''}${lb.w || 500} ${lb.px * size / 2048}px ${lb.font || 'Georgia, serif'}`;
    if(lb.track){ P.letterSpacing = lb.track + 'px'; }
    P.fillText(lb.t, (lb.x + R) * s, (lb.z + R) * s); P.letterSpacing = '0px'; }
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { paper: tex(paper), land: tex(land), glow: tex(glow) };
}

/* ---------------- terrain ---------------- */
export function makeTerrain(meta, ground, maps, U){
  const { N, R } = meta;
  const seg = N - 1;
  const geo = new THREE.PlaneGeometry(2 * R, 2 * R, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, hgt = new Float32Array(pos.count);
  for(let i = 0; i < pos.count; i++) hgt[i] = ground(pos.getX(i), pos.getZ(i));
  geo.setAttribute('aH', new THREE.BufferAttribute(hgt, 1));
  for(let i = 0; i < pos.count; i++) pos.setY(i, hgt[i]);
  geo.computeVertexNormals();
  for(let i = 0; i < pos.count; i++) pos.setY(i, 0);
  const mat = new THREE.MeshStandardMaterial({ map: maps.land, roughness: .95, metalness: 0, color: 0xffffff });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uLand = U.uLand; sh.uniforms.uMap = U.uMap; sh.uniforms.uNight = U.uNight;
    sh.uniforms.tPaper = { value: maps.paper }; sh.uniforms.tGlow = { value: maps.glow };
    sh.uniforms.tSat = { value: maps.sat }; sh.uniforms.uSat = U.uSat; sh.uniforms.uSkirt = { value: new THREE.Color(maps.skirt) };
    sh.vertexShader = 'attribute float aH; uniform float uLand; varying float vH; varying vec3 vWN;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y = aH * uLand; vH = aH;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>');
    sh.fragmentShader = 'uniform float uMap, uNight, uLand, uSat; uniform sampler2D tPaper, tGlow, tSat; uniform vec3 uSkirt; varying float vH;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 lm = texture2D(map, vMapUv);
        vec3 sand = mix(vec3(.86,.74,.57), vec3(.56,.45,.36), smoothstep(25., 200., vH * uLand));
        vec3 sat = texture2D(tSat, vMapUv).rgb;
        float edge = smoothstep(.40, .5, max(abs(vMapUv.x - .5), abs(vMapUv.y - .5)));
        sat = mix(sat, uSkirt, edge);
        float road = clamp(1. - dot(lm.rgb, vec3(.333)) * 1.15, 0., 1.);
        float lmL = dot(lm.rgb, vec3(.333));
        sat = mix(sat, vec3(.30,.29,.28), road * .45) * mix(1., clamp(lmL * 1.15, 0., 1.), .35);
        sat = sat / (1. + sat * .55) * 1.1;
        diffuseColor.rgb = mix(sand * lm.rgb, sat, uSat);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += texture2D(tGlow, vMapUv).rgb * uNight * .55;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(tPaper, vMapUv).rgb, uMap);`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true;
  // a skirt plane far beyond the model so the horizon is ground, not void
  const far = new THREE.Mesh(new THREE.RingGeometry(R * .98, R * 9, 64, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(maps.skirt), roughness: 1 }));
  far.position.y = -2; far.material.onBeforeCompile = sh => { sh.uniforms.uMap = U.uMap;
    sh.fragmentShader = 'uniform float uMap;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.93,.90,.84), uMap);'); };
  const g = new THREE.Group(); g.add(mesh, far); return g;
}

/* ---------------- extrusions that rise floor by floor ----------------
   items: { ring:[[x,z]..], holes:[[[x,z]..]], bottom, h, delay, seed }   */
const P3 = (a, x, y, z) => a.push(x, y, z);
export function extrude(items){
  const pos = [], nor = [], info = [];
  const push = (x, y, z, nx, ny, nz, it) => { pos.push(x, y, z); nor.push(nx * 127, ny * 127, nz * 127); info.push(it.delay, it.bottom, it.h, it.seed); };
  for(const it of items){
    const top = it.bottom + it.h, rings = [it.ring, ...(it.holes || [])];
    rings.forEach((ring, ri) => {
      let A = 0; for(let k = 0; k < ring.length; k++){ const a = ring[k], b = ring[(k + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
      const sgn = (A > 0 ? 1 : -1) * (ri ? -1 : 1);
      for(let k = 0; k < ring.length; k++){
        const a = ring[k], b = ring[(k + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if(L < 1e-3) continue;
        const nx = sgn * dz / L, nz = -sgn * dx / L;
        const quad = [[a[0], it.bottom, a[1]], [b[0], it.bottom, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]];
        const tri = (nx * -dz + nz * dx) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for(const t of tri){ const q = quad[t]; push(q[0], q[1], q[2], nx, 0, nz, it); }
      }
    });
    // roof
    const c = it.ring.map(p => new THREE.Vector2(p[0], p[1]));
    const hs = (it.holes || []).map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(c, hs); } catch(e){ tris = []; }
    const all = c.concat(...hs);
    for(const t of tris){
      let [i0, i1, i2] = t; const a = all[i0], b = all[i1], d = all[i2];
      if(((b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y)) < 0){ const s = i1; i1 = i2; i2 = s; }
      for(const i of [i0, i1, i2]) push(all[i].x, top, all[i].y, 0, 1, 0, it);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true));
  g.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(info), 4));
  g.computeBoundingSphere();
  return g;
}

/* vertex: rise the top of each footprint by floors; fragment: palette, windows/arches, night lights */
const VERT_HEAD = `attribute vec4 aInfo; uniform float uT, uDur, uFloor; varying vec3 vWP; varying vec3 vWNo; varying vec4 vInfo; varying float vTop;
float riseG(vec4 info){
  float raw = clamp((uT - info.x) / uDur, 0., 1.);
  if(raw <= 0.) return 0.;
  float fl = max(1., floor(info.z / uFloor));
  return min(1., ceil(raw * fl) / fl);
}`;
const VERT_BODY = `#include <begin_vertex>
  { float g = riseG(aInfo); vTop = step(aInfo.y + .01, position.y);
    if(g <= 0.) transformed.y = aInfo.y - 1.;
    else transformed.y = aInfo.y + (position.y - aInfo.y) * g;
    vInfo = aInfo; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWNo = normalize(mat3(modelMatrix) * normal); }`;
export function riseMaterial(opt){
  const U = { uT:{ value:0 }, uDur:{ value:opt.dur ?? .08 }, uFloor:{ value:opt.floor ?? 3.6 }, uNight:opt.night, uGlow:{ value:opt.glow ?? 0 }, uScanY:{ value:-1e4 }, uScanOn:{ value:0 } };
  const m = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:opt.rough ?? .8, metalness:opt.metal ?? 0 });
  const pal = opt.palette || [[.93,.89,.81],[.88,.84,.76],[.95,.94,.90],[.83,.78,.69],[.90,.87,.82]];
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_HEAD + '\n' + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    sh.fragmentShader = `uniform float uNight, uGlow, uFloor, uScanY, uScanOn; varying vec3 vWP; varying vec3 vWNo; varying vec4 vInfo; varying float vTop;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 PAL[5] = vec3[5](${pal.map(c => `vec3(${c.map(v => v.toFixed(3)).join(',')})`).join(',')});\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        int pi = int(floor(vInfo.w * 4.999));
        vec3 base = PAL[pi];
        float wall = 1. - step(.5, abs(vWNo.y));
        float u = vWP.x * abs(vWNo.z) + vWP.z * abs(vWNo.x);
        float yl = vWP.y - vInfo.y;
        float win = 0.; float lit = 0.;
        ${opt.arches ? `
          vec2 cell = vec2(fract(u / 5.2), fract(yl / 6.4));
          float ax = abs(cell.x - .5), op = step(ax, .26) * step(.12, cell.y) * step(cell.y, .62);
          float arch = step(length(vec2(ax, (cell.y - .62) * .9)), .26) * step(.62, cell.y);
          win = max(op, arch) * wall * step(1.5, yl) * step(yl, vInfo.z - 1.5);` : `
          vec2 cell = vec2(fract(u / 3.1), fract(yl / uFloor));
          win = step(.18, cell.x) * step(cell.x, .82) * step(.28, cell.y) * step(cell.y, .78) * wall * step(2.5, yl) * step(yl, vInfo.z - 1.);
          lit = step(.58, hash(floor(vec2(u / 3.1, yl / uFloor)) + vInfo.w * 91.));`}
        float fw = max(fwidth(u) / 3.1, fwidth(yl) / uFloor);
        float sharp = 1. - smoothstep(.18, .5, fw);
        win = mix(${opt.arches ? '.12' : '.3'} * wall, win, sharp);
        lit = mix(.4, lit, sharp);
        float glass = ${opt.arches ? '0.' : 'win'};
        ${opt.arches ? '' : `
        float curtain = step(36., vInfo.z) * step(hash(vec2(vInfo.w * 37., 1.)), ${(opt.curtain ?? .5).toFixed(2)});
        if(curtain > .5){
          vec2 gc = vec2(fract(u / 1.6), fract(yl / uFloor));
          float mull = max(step(gc.x, .07), step(gc.y, .1));
          vec3 tint = mix(vec3(.30,.45,.50), vec3(.42,.50,.58), hash(vec2(vInfo.w * 11., 3.)));
          base = mix(base, tint, wall);
          win = mix(.85 * wall, (1. - mull) * wall, sharp); glass = win;
          lit = mix(.5, step(.45, hash(floor(vec2(u / 1.6, yl / uFloor)) + vInfo.w * 53.)), sharp);
        }`}
        float ao = mix(.62, 1., smoothstep(0., 9., yl)) * mix(1., .93, vTop);
        diffuseColor.rgb = base * mix(1., ${opt.arches ? '.6' : '.62'}, win * (1. - glass * .5)) * ao;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .14, glass);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, .55, glass);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += ${opt.arches ? 'vec3(1., .95, .85) * win * .75 * uNight' : 'vec3(1., .80, .55) * win * lit * .62 * uNight'};
        totalEmissiveRadiance += base * uGlow * uNight;
        ${opt.scan ? 'float sd = vWP.y - uScanY; totalEmissiveRadiance += vec3(1., .74, .32) * (exp(-abs(sd) / 4.) * 2.2 + step(sd, 0.) * exp(sd / 40.) * .35) * uScanOn;' : ''}`);
  };
  m.customProgramCacheKey = () => 'rise' + JSON.stringify([pal, !!opt.arches, !!opt.scan, opt.curtain ?? .5]);
  m.userData.U = U;
  // shadows must follow the same rise
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_HEAD + '\n' + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    sh.fragmentShader = 'varying vec3 vWP; varying vec3 vWNo; varying vec4 vInfo; varying float vTop;\n' + sh.fragmentShader; };
  return { mat: m, depth: dm, U };
}
export function riseMesh(items, opt){
  const geo = extrude(items), { mat, depth, U } = riseMaterial(opt);
  const mesh = new THREE.Mesh(geo, mat); mesh.customDepthMaterial = depth; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false; mesh.userData.U = U;
  return mesh;
}

/* materials that reveal a mesh upward: vertices above uReveal (local y) collapse onto it */
export function revealMat(params, U){
  const glow = params.glow ?? 0x000000; params = { ...params }; delete params.glow;
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = sh => { sh.uniforms.uReveal = U.uReveal; if(U.uNight) sh.uniforms.uNight = U.uNight; sh.uniforms.uGlowC = { value: new THREE.Color(glow) };
    sh.vertexShader = 'uniform float uReveal;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y = min(transformed.y, uReveal);');
    sh.fragmentShader = 'uniform float uNight; uniform vec3 uGlowC;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowC * uNight;'); };
  return m;
}

/* ---------------- a minaret, real size, base at y=0 ---------------- */
export function minaretGeometry(h, w){
  const parts = [], add = (g, y) => { g.translate(0, y, 0); parts.push(g); };
  const b1 = h * .26, b2 = h * .5, b3 = h * .74, b4 = h * .86;
  add(new THREE.BoxGeometry(w, b1, w), b1 / 2);                                     // square base
  add(new THREE.CylinderGeometry(w * .62, w * .66, w * .25, 8), b1 + w * .12);       // first balcony
  add(new THREE.CylinderGeometry(w * .42, w * .46, b2 - b1, 8), (b1 + b2) / 2);      // octagonal shaft
  add(new THREE.CylinderGeometry(w * .6, w * .5, w * .3, 16), b2 + w * .15);         // second balcony
  add(new THREE.CylinderGeometry(w * .36, w * .4, b3 - b2, 16), (b2 + b3) / 2);
  add(new THREE.CylinderGeometry(w * .55, w * .45, w * .28, 16), b3 + w * .14);      // third balcony
  add(new THREE.CylinderGeometry(w * .3, w * .3, b4 - b3, 12), (b3 + b4) / 2);       // lantern
  add(new THREE.ConeGeometry(w * .34, h * .1, 12), b4 + h * .05);                    // spire
  return mergeSimple(parts);
}
export function finial(h){ // gold crescent on a short stem
  const parts = [], s = h;
  const stem = new THREE.CylinderGeometry(s * .05, s * .05, s * .9, 6); stem.translate(0, s * .45, 0); parts.push(stem);
  const ball = new THREE.SphereGeometry(s * .16, 10, 8); ball.translate(0, s * .55, 0); parts.push(ball);
  const cr = new THREE.TorusGeometry(s * .32, s * .07, 6, 18, Math.PI * 1.35); cr.rotateZ(Math.PI * .5 - Math.PI * .675); cr.translate(0, s * 1.15, 0); parts.push(cr);
  return mergeSimple(parts);
}
export function mergeSimple(geos){
  let n = 0; const gs = geos.map(g => g.index ? g.toNonIndexed() : g);
  for(const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for(const g of gs){ P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.computeBoundingSphere(); return out;
}

/* ---------------- geometry helpers ---------------- */
export function pip(x, z, ring){ let c = false;
  for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){ const a = ring[i], b = ring[j];
    if(((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; }
  return c; }
export function centroid(ring){ let x = 0, z = 0; for(const p of ring){ x += p[0]; z += p[1]; } return [x / ring.length, z / ring.length]; }
export function bbox(ring){ let a = [1e9, 1e9, -1e9, -1e9]; for(const p of ring){ a[0] = Math.min(a[0], p[0]); a[1] = Math.min(a[1], p[1]); a[2] = Math.max(a[2], p[0]); a[3] = Math.max(a[3], p[1]); } return a; }
export function rayExit(ring, ang, from = [0, 0]){ // distance from `from` to the polygon edge along bearing ang (x=cos, z=sin)
  const dx = Math.cos(ang), dz = Math.sin(ang); let best = 0;
  for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){
    const a = ring[j], b = ring[i], ex = b[0] - a[0], ez = b[1] - a[1];
    const den = dx * ez - dz * ex; if(Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - from[0]) * ez - (a[1] - from[1]) * ex) / den, u = ((a[0] - from[0]) * dz - (a[1] - from[1]) * dx) / den;
    if(t > 0 && u >= 0 && u <= 1) best = Math.max(best, t);
  }
  return best;
}
export function rayFirst(ring, ang, from = [0, 0]){
  const dx = Math.cos(ang), dz = Math.sin(ang); let best = 1e9;
  for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){
    const a = ring[j], b = ring[i], ex = b[0] - a[0], ez = b[1] - a[1];
    const den = dx * ez - dz * ex; if(Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - from[0]) * ez - (a[1] - from[1]) * ex) / den, u = ((a[0] - from[0]) * dz - (a[1] - from[1]) * dx) / den;
    if(t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}

/* ---------------- swarms: small pieces fly in as each floor appears ----------------
   pieces: [{ x,y,z (target), nx,nz (wall normal), t (arrival in uT units), seed }]
   stay: pieces stay as facade panels after they land (the tower); otherwise they vanish into the floor */
export function swarm(pieces, U, opt = {}){
  const n = pieces.length;
  const base = new THREE.BoxGeometry(opt.w ?? 2.6, opt.h ?? 2.6, opt.d ?? 2.6);
  const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index;
  geo.setAttribute('position', base.attributes.position); geo.setAttribute('normal', base.attributes.normal);
  const tg = new Float32Array(n * 4), nm = new Float32Array(n * 4);
  pieces.forEach((p, i) => { tg.set([p.x, p.y, p.z, p.t], i * 4); nm.set([p.nx, p.nz, p.seed, p.c ?? 0], i * 4); });
  geo.setAttribute('aTg', new THREE.InstancedBufferAttribute(tg, 4)); geo.setAttribute('aNm', new THREE.InstancedBufferAttribute(nm, 4));
  geo.instanceCount = n;
  const r = opt.radius ?? 260, fl = (opt.flight ?? .05).toFixed(4), stay = opt.stay ? 1 : 0;
  const cols = opt.colors || [[.90,.86,.78],[.80,.76,.69],[.62,.60,.57]];
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: opt.rough ?? .7, metalness: opt.metal ?? 0 });
  const SU = { uT: U.uT, uNight: U.uNight };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, SU);
    sh.vertexShader = `attribute vec4 aTg; attribute vec4 aNm; uniform float uT; varying vec3 vCol; varying float vGlass;
      vec3 COLS[${cols.length}] = vec3[${cols.length}](${cols.map(c => `vec3(${c.map(v => v.toFixed(3)).join(',')})`).join(',')});
      mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      ` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float p = clamp((uT - aTg.w + ${fl}) / ${fl}, 0., 1.);
        float spin = (1. - p) * (1. - p) * 9. * (aNm.z - .5);
        mat3 R = rotY(atan(aNm.x, aNm.y)) * rotX(spin) * rotY(spin * 1.7);
        objectNormal = R * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float seen = ${stay ? 'step(.001, p)' : 'step(.001, p) * step(p, .999)'} * step(1e-4, uT);
        float e = 1. - pow(1. - p, 3.);
        float a1 = aNm.z * 43.7, a2 = fract(aNm.z * 7.31);
        vec3 from = aTg.xyz + vec3(aNm.x, 0., aNm.y) * ${(r * .35).toFixed(1)} + vec3(cos(a1) * ${r.toFixed(1)} * a2, ${(r * .7).toFixed(1)} + a2 * ${(r * .9).toFixed(1)}, sin(a1) * ${r.toFixed(1)} * a2);
        vec3 at = mix(from, aTg.xyz, e);
        transformed = R * transformed * seen * mix(1.6, 1., e) + at;
        vCol = COLS[int(aNm.w)]; vGlass = ${opt.glassIdx != null ? `float(int(aNm.w) == ${opt.glassIdx})` : '0.'};`);
    sh.fragmentShader = 'uniform float uNight; varying vec3 vCol; varying float vGlass;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vCol;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .14, vGlass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .55, vGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .82, .55) * vGlass * uNight * .5;');
  };
  mat.customProgramCacheKey = () => 'swarm' + JSON.stringify([cols, fl, stay, r, opt.glassIdx]);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!opt.stay;
  return mesh;
}
/* pieces for a set of rise items: spread over their walls, arriving as each height is reached */
export function swarmPieces(items, count, dur, floorH = 3.6){
  const w = items.map(it => it.h * Math.sqrt(Math.max(30, Math.abs(area(it.ring)))));
  const tot = w.reduce((a, b) => a + b, 0), out = [];
  let rs = 12345; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  items.forEach((it, i) => {
    let m = count * w[i] / tot; m = Math.floor(m) + (rnd() < m % 1 ? 1 : 0);
    const ring = it.ring, L = ring.length;
    for(let q = 0; q < m; q++){
      const k = Math.floor(rnd() * L), a = ring[k], b = ring[(k + 1) % L], f = rnd();
      let nx = b[1] - a[1], nz = -(b[0] - a[0]); const ln = Math.hypot(nx, nz) || 1; nx /= ln; nz /= ln;
      const yf = rnd(), fl = Math.max(1, Math.floor(it.h / floorH)), y = it.bottom + Math.min(it.h - 1, (Math.floor(yf * fl) + .5) * it.h / fl);
      out.push({ x: a[0] + (b[0] - a[0]) * f, y, z: a[1] + (b[1] - a[1]) * f, nx, nz, t: it.delay + Math.floor(yf * fl) / fl * dur, seed: rnd(), c: Math.floor(rnd() * 3) });
    }
  });
  return out;
}
function area(r){ let A = 0; for(let k = 0; k < r.length; k++){ const a = r[k], b = r[(k + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; }
