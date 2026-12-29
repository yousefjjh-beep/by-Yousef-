// The Base Boulevard: scene, light, camera path and scroll. One number, p, drives everything: -PRE to 0 is the opening, 0 to END the building.
import { stamp } from './logo.js';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { U, makeMaterials, patch, lineMat, penMats, pen as PEN, V, Kit } from './kit.js';
import { build, anim, TREES, cabin, leaf } from './building.js';
import { freeWalk } from './walk.js';
import { palms, smallPalms, cars, people, bollards, sign, signs } from './life.js';
import { LINES } from './data.js';
import { town as buildTown, tree, PALMS, CARS } from './town.js';
import { prologue, PRE } from './prologue.js';
const pro = prologue(document.getElementById('pro'));

const film = new URLSearchParams(location.search).has('film') || window.FILM;
if (!document.createElement('canvas').getContext('webgl2')) document.getElementById('load').textContent = 'هذا المتصفح ما يدعم العرض ثلاثي الأبعاد. جرّب متصفح ثاني.';
const canvas = document.getElementById('c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!film });
const phone = Math.min(innerWidth, innerHeight) < 600;
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .74;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.2); R.clippingPlanes = [cut];
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(4, 1, .1, 2000);

// late summer afternoon: the front faces about north-west, so the low sun comes from the road side
const sunDir = new THREE.Vector3(-.66, .37, -.65).normalize();
const sky = new Sky(); sky.scale.setScalar(1500); Object.assign(sky.material.uniforms, {}); const su = sky.material.uniforms; su.turbidity.value = 5; su.rayleigh.value = 1.3; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .8; su.sunPosition.value.copy(sunDir);
sky.material.clipping = false; const skyMix = { value: 0 };
const dusk = { value: 0 }; sky.material.uniforms.uSheet = U.uPap; sky.material.uniforms.skyMix = skyMix; sky.material.uniforms.dusk = dusk; sky.material.fragmentShader = 'uniform vec3 uSheet; uniform float skyMix,dusk;\n' + sky.material.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n vec3 dv=normalize(vWorldPosition); float dh=clamp(dv.y*2.2,0.,1.); vec3 dk=mix(vec3(.80,.47,.33),vec3(.30,.27,.42),smoothstep(0.,.32,dh)); dk=mix(dk,vec3(.055,.08,.19),smoothstep(.2,.95,dh)); dk*=mix(.62,1.12,smoothstep(-.6,1.,dot(normalize(dv.xz+1e-4),normalize(vec2(-.64,-.76))))); gl_FragColor.rgb=mix(gl_FragColor.rgb,dk,dusk); gl_FragColor.rgb=mix(uSheet*.967,gl_FragColor.rgb,skyMix);');

const sunset = new THREE.Vector3(-.64, .115, -.76).normalize(); // about 20 minutes before a June sunset, true bearing near 291 degrees
const envs = [[sunDir, 8, 1, 0x5a4a3e], [sunset, 7, 2.2, 0x4a3a34]].map(([d, tb, ra, gc]) => { const es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(900); const v = s2.material.uniforms; v.turbidity.value = tb; v.rayleigh.value = ra; v.mieCoefficient.value = .004; v.mieDirectionalG.value = .8; v.sunPosition.value.copy(d); es.add(s2); const gr = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: gc })); gr.position.y = -8; es.add(gr); R.clippingPlanes = []; const t = new THREE.PMREMGenerator(R).fromScene(es, 0, .1, 2000).texture; R.clippingPlanes = [cut]; return t; }); scene.environment = envs[0];
scene.environmentIntensity = .92; scene.add(sky);
const sun = new THREE.DirectionalLight(0xffcd98, 6); sun.target.position.set(38, 0, -20); sun.position.copy(sunDir).multiplyScalar(110).add(sun.target.position); sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -54; sc.right = 54; sc.top = 40; sc.bottom = -34; sc.near = 10; sc.far = 220; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xfff1de, 0xb98f73, .85); scene.add(hemi);
scene.fog = new THREE.Fog(0xd9cbb4, 110, 520);
const SETS = { cafe: [[11.2, 7.6, 3, 10, 7], [13.6, 9, 3, 9, 7], [9.6, 4.6, 3, 8, 6], [12.6, 4.4, 3.1, 9, 7]], lobby: [[19.6, 7.4, 3, 9, 7], [18.4, 9.6, 3.2, 6, 6], [13.6, 9, 3, 9, 7], [20.4, 8.4, 7, 10, 8]], terrace: [[27, 14, 6.8, 10, 9], [36.8, 14, 6.9, 14, 9], [44.1, 13.4, 5.3, 12, 7], [50.2, 14, 6.9, 14, 9]], gallery: [[53, 8.6, 6.9, 13, 7], [56.6, 6.4, 6.9, 13, 7], [53.4, 3.4, 6.9, 13, 7], [51.4, 14.4, 6.8, 7, 8]], bar: [[70, 1.9, 6.8, 13, 8], [66.4, 6, 6.9, 9, 9], [73.6, 6, 6.9, 9, 9], [70, 12, 6.6, 14, 12]], end: [[70, 3, 6.6, 34, 13], [66, 12, 6.2, 40, 15], [74.6, 12, 6.2, 40, 15], [57, 17, 5, 22, 13]] };
const warm = SETS.cafe.map(() => { const l = new THREE.PointLight(0xffd9ae, 0, 8, 1.7); scene.add(l); return l; }), lift = new THREE.PointLight(0xfff0d8, 0, 5, 1.6); scene.add(lift); const glow = [[65.6, 21.6, 4.6], [74.4, 21.6, 4.6]].map(q => { const l = new THREE.PointLight(0xffc98f, 0, 14, 1.5); l.position.copy(V(...q)); scene.add(l); return l; }); // the two double-height shops, lit at dusk
const setLights = (n, f) => warm.forEach((l, i) => { const q = SETS[n][i]; l.position.copy(V(q[0], q[1], q[2])); l.distance = q[4]; l.intensity = q[3] * f; });

const M = makeMaterials(); // marker colours of the reference «الحجر والخشب», the same as The Cube, used while the building is still a drawing
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
for (const [c, k0, ks] of [['#b3b0aa', 2, ['panel', 'conc']], ['#b3b0aa', 1, ['panel_s', 'plaster', 'plaster_s', 'conc_s', 'flag', 'white', 'marble']], ['#8b8883', 2, ['dark']], ['#8a5b3b', 3, ['boards', 'timber', 'oak']], ['#8a5b3b', 1, ['slat', 'trunk', 'canvas']], ['#f1c88d', 4, ['glass', 'plank']], ['#d58a55', 1, ['fire', 'lamp']], ['#17181a', 1, ['darkglass', 'steel']], ['#cfcbc3', 1, ['grass']], ['#8b8883', 1, ['green']]]) for (const k of ks) if (M[k]) M[k].userData.sk = [...hx(c), k0];
const P = (c, o = {}) => patch(new THREE.MeshPhysicalMaterial({ color: c, side: THREE.DoubleSide, roughness: .5, ...o }), { ink: false });
Object.assign(M, { carDark: P(0x1c2a22, { metalness: .5, roughness: .3, clearcoat: 1 }), carSilver: P(0xb4b7b8, { metalness: .7, roughness: .3, clearcoat: 1 }), carWhite: P(0xe6e4de, { roughness: .35, clearcoat: 1 }), carGrey: P(0x4c5054, { metalness: .6, roughness: .3, clearcoat: 1 }), tail: P(0x8c1512, { roughness: .2 }), thobe: P(0xf0ede6, { roughness: .9 }), abaya: P(0x17171a, { roughness: .9 }), suit: P(0x2b3038, { roughness: .8 }), skin: P(0x9c6b4c, { roughness: .7 }), shemagh: P(0xc9807a, { roughness: .9 }) });
{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f1ebe6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b3342f'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 8, j * 8, 8, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; M.shemagh.map = t; M.shemagh.color.set(0xffffff); }


const K = build(); cars(K, M); people(K); bollards(K); for (const [x, y, z, s] of TREES) tree(K, x, y, z, s); K.build(M, scene);
const part = fn => { const D = new Kit(), g = new THREE.Group(); fn(D); D.build(M, g); scene.add(g); return g; };
anim.cab = part(cabin); anim.lf = [0, 1].map(k => part(D => leaf(D, k)));
const setLift = (h, shut) => { anim.cab.position.y = h; anim.lf.forEach((g, k) => { g.position.copy(anim.dl.d).multiplyScalar((k ? 1 : -1) * (1 - shut) * .5); g.position.y = h; }); };
const town = new THREE.Group(); town.name = 'city'; { const T = buildTown(); cars(T, M, CARS); T.build(M, town); smallPalms(town, PALMS); { const [Q, L] = town.userData.palmKit, tmp = new THREE.Group(); Q.build(M, tmp); for (const m of tmp.children) if (m.isMesh) { const I = new THREE.InstancedMesh(m.geometry, m.material, L.length); L.forEach(([x, y, h, s], i) => I.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y, h), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(s, s, s)))); I.frustumCulled = false; town.add(I); } } scene.add(town); }
const green = palms(scene); green.build(M, scene);
document.fonts.load('600 100px Alexandria').catch(() => 0).finally(() => { // plain names in place of the brands on his render
  for (const [t, s] of [['COFFEE', 4.95], ['BURGERS', 10.82], ['TEA HOUSE', 18.4]]) sign(scene, t, anim.N, s, 3.42, .42);
  sign(scene, 'THE BASE BOULEVARD', { a: [39.35, 39], d: new THREE.Vector3(-1, 0, 0), z: new THREE.Vector3(0, 0, -1) }, 0, 1.25, 1.9); dirty = true;
});

// ---------- the sheet: lines and lettering that exist only on the plan ----------
const planL = []; const seg = (pts, h = .04) => { for (let i = 0; i + 3 < pts.length; i += 2) planL.push(pts[i], h, -pts[i + 1], pts[i + 2], h, -pts[i + 3]); };
for (const k in LINES) for (const q of LINES[k]) seg(q, k === 'tree' ? .62 : .6);
seg([0, 0, 78.66, 0, 78.66, 29.24, 0, 29.24, 0, 0], .05); // property line
const lab = (t, x, y, s, r = 0, w = 500) => { const c = document.createElement('canvas'), q = 72; let g = c.getContext('2d'); const f = `${w} ${q}px Alexandria, Arial, sans-serif`; g.font = f; c.width = Math.ceil(g.measureText(t).width) + 24; c.height = 100; g = c.getContext('2d'); g.font = f; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, c.width / 2, 53); const tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(s * c.width / 72, s * 100 / 72), new THREE.MeshBasicMaterial({ color: inkLabels, map: tx, transparent: true, depthTest: false, toneMapped: false, fog: false })); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 1, -y); m.renderOrder = 9; labels.add(m); };
let inkLabels = 0xffffff; const labels = new THREE.Group(); scene.add(labels);
const dim = (x0, y0, x1, y1, t, z = .95) => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * .22, ny = Math.cos(a) * .22, dx = Math.cos(a) * .2, dy = Math.sin(a) * .2; seg([x0, y0, x1, y1], .05); for (const [x, y] of [[x0, y0], [x1, y1]]) { seg([x - dx - nx, y - dy - ny, x + dx + nx, y + dy + ny], .05); seg([x - nx * 1.6, y - ny * 1.6, x + nx * 1.6, y + ny * 1.6], .05); } let r = a; if (r > Math.PI / 2 + .01 || r < -Math.PI / 2 + .01) r += Math.PI; lab(t, (x0 + x1) / 2 - Math.sin(r) * z * .85, (y0 + y1) / 2 + Math.cos(r) * z * .85, z, r, 400); };
document.fonts.load('500 72px Alexandria').catch(() => 0).finally(() => {
  [['STORE 1', 6.6, 18.6], ['STORE 2', 16.4, 21.6], ['STORE 5', 27.6, 14], ['STORE 6', 26, 6.6], ['STORE 7', 33.6, 6.6], ['STORE 8', 40.4, 6.6], ['STORE 9', 47.8, 6.6], ['STORE 10', 55, 6.6], ['STORE 11', 70, 4.2], ['STORE 12', 65.4, 24.4], ['STORE 13', 74.7, 24.4]].forEach(l => lab(...l, .95)); lab('CAFE', 11.3, 10.1, .8, .524); lab('LOBBY', 19.7, 7.4, .6); lab('STAGE', 58.4, 22.6, .55); lab('SEATING', 47.6, 24.6, .55); lab('FRONT SQUARE', 40.9, 20.2, .7); lab('5 M WALKWAY', 39.3, -2.5, .8); lab('GARDEN', -9.5, 14, .95, Math.PI / 2); lab('GARDEN', 88.2, 14, .95, Math.PI / 2); lab('AMR IBN AL AS ROAD', 39.3, 45, 1.05);
  dim(0, -7.4, 78.66, -7.4, '78.66'); dim(82, 0, 82, 29.24, '29.24'); dim(29.9, 9.9, 36.8, 9.9, '7.00'); dim(37.1, 9.9, 44, 9.9, '7.00'); dim(44.3, 9.9, 51.2, 9.9, '7.00'); dim(61.5, 14.2, 78.5, 14.2, '17.00');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(planL, 3)); const L = new THREE.LineSegments(g, lineMat(true, .8)); L.renderOrder = 4; scene.add(L); if (!film) try { apply(.9); warmUp(); shown = -9; } catch (e) { console.warn(e); } dirty = true; ready = true; document.body.classList.add('ready');
});

// ---------- camera ----------
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ss5 = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
// stops: p, eye (x, y, height), look (x, y, height), lens
const S1 = [
  [.40, 53, 66, 23, 38, 13, 1, 42], [.49, 47, 44, 11, 37.5, 14, 2.2, 50], [.57, 42.4, 31.6, 3.6, 36.5, 15, 3, 58], [.64, 41, 26.6, 1.62, 35.4, 15, 3, 62], [.72, 40.5, 22.4, 1.58, 30, 15.8, 2.8, 64],
  [.79, 34.6, 21, 1.6, 24, 15, 2.6, 64], [.85, 26.9, 19.9, 1.62, 17.4, 12.6, 2.5, 64], [.90, 21.6, 16.4, 1.62, 13.2, 9.6, 2.2, 64], [.95, 15, 14.7, 1.62, 10.6, 6.9, 1.9, 64], [1, 9.9, 12.5, 1.62, 10.5, 5.6, 1.62, 66]];
const F1 = 5.67; // eye height upstairs
const S2 = [
  [1, 9.9, 12.5, 1.62, 10.5, 5.6, 1.62, 66], [1.06, 11.6, 13.7, 1.62, 15.4, 8.4, 1.9, 64], [1.12, 15.4, 13, 1.62, 19.4, 7, 2.2, 64], [1.18, 19.2, 11, 1.62, 19.2, 5, 2.2, 66], [1.23, 20.3, 8.9, 1.62, 17.4, 7, 1.8, 66], [1.27, 19, 7.95, 1.62, 16.2, 6.4, 1.7, 68], [1.305, 17.2, 7, 1.62, 15.4, 6.1, 1.65, 70], [1.33, 16.75, 6.8, 1.62, 15.9, 8.2, 1.62, 72], [1.355, 16.6, 6.72, 1.62, 18.4, 7.7, 1.62, 72],
  [1.46, 16.6, 6.72, 1.62, 18.6, 7.9, 1.62, 72], [1.50, 18.7, 7.8, F1, 22, 10.8, 5.5, 70], [1.55, 20.6, 10.4, F1, 28.6, 15, 5.4, 66], [1.62, 26, 13.7, F1, 36, 15.2, 5.5, 64], [1.70, 32.6, 14.8, F1, 43.4, 14.2, 5, 64], [1.78, 39.4, 14.9, F1, 45, 13.6, 4.9, 62], [1.84, 43.2, 15.9, F1, 51, 14.4, 5.2, 62], [1.90, 48.4, 15.7, F1, 54.4, 11.6, 5.4, 62], [1.925, 51.3, 15.1, F1, 54.2, 9.4, 5.4, 63], [1.955, 53.3, 12.8, F1, 54.3, 6, 5.4, 64],
  [2.01, 54, 9.4, F1, 53.4, 3.4, 5.3, 66], [2.06, 55.9, 6.4, F1, 59.6, 3.6, 5.3, 66], [2.105, 57.6, 4.4, F1, 64, 4.6, 5.3, 66], [2.15, 61, 4.7, F1, 69, 3.4, 5.1, 64], [2.21, 65.4, 5.2, F1, 71.6, 2.4, 5, 62], [2.27, 69.8, 5.1, F1, 76, 9, 4.8, 64], [2.32, 74.2, 5.2, F1, 77.6, 10.6, 4.6, 66], [2.36, 77.2, 5.1, F1, 77.9, .6, 3.6, 68],
  [2.41, 77.9, 2.7, 4.5, 77.5, -1.4, 2.8, 68], [2.435, 77.5, .85, 3.66, 74.2, .7, 2.9, 70], [2.46, 76.8, 1.3, 3.5, 75.6, 7, 2.2, 70], [2.49, 76.5, 3.4, 2.6, 75.4, 12, 1.9, 68], [2.53, 76.4, 6.8, 1.62, 74, 14.6, 2.4, 66], [2.585, 76.2, 10.8, 1.62, 66, 12.8, 4.6, 68], [2.66, 80.4, 10.8, 1.62, 67, 11.4, 4.2, 66], [2.75, 87.6, 7.4, 1.7, 70, 13, 3.9, 60], [2.86, 95.4, 3.4, 1.75, 72.6, 13.4, 3.7, 56], [2.92, 97, 2.8, 1.8, 73, 13.4, 3.8, 55]];
export const END = 2.92;
const curve = (i, S = S1) => { const n = S.length; return p => { let k = 0; while (k < n - 2 && p > S[k + 1][0]) k++; const g = j => S[cl(j, 0, n - 1)], t0 = g(k)[0], t1 = g(k + 1)[0], h = t1 - t0, t = cl((p - t0) / h), m = j => { if (j <= 0 || j >= n - 1) return 0; return (g(j + 1)[i] - g(j - 1)[i]) / (g(j + 1)[0] - g(j - 1)[0]); }, a = m(k) * h, b = m(k + 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * g(k)[i] + (t3 - 2 * t2 + t) * a + (-2 * t3 + 3 * t2) * g(k + 1)[i] + (t3 - t2) * b; }; };
const C = [1, 2, 3, 4, 5, 6, 7].map(i => curve(i)), C2 = [1, 2, 3, 4, 5, 6, 7].map(i => curve(i, S2)), rideAt = p => 4.05 * ss5(1.375, 1.435, p), carry = p => p < 1.46 ? rideAt(p) : 0, eye = new THREE.Vector3(), look = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), mt = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
let aspect = 1, dirty = true, ready = false, shadowKey = '';

function place(p) {
  const land = aspect > 1, wide = land ? 106 : 92, tall = land ? 61 : 74, cx = 39.33, cy = land ? 18.5 : 16; // the sheet
  if (p < .40) { // plan, then a long tilt while the lens opens
    const t = ss5(.10, .40, p), a = S1[0], tf = Math.exp(lerp(Math.log(4), Math.log(a[7]), Math.pow(t, .8)));
    const f0 = Math.max(tall, wide / aspect), pe = V(a[1], a[2], a[3]), pl = V(a[4], a[5], a[6]), D1 = pe.distanceTo(pl), frame1 = 2 * D1 * Math.tan(a[7] * Math.PI / 360), frame = Math.exp(lerp(Math.log(f0), Math.log(frame1), t)) * (1 + .2 * Math.sin(Math.PI * t)) * (1 + .75 * Math.sin(Math.PI * ss5(.10, .37, p))), dist = frame / 2 / Math.tan(tf * Math.PI / 360);
    // the road is at the top of the sheet: the sheet turns once under the camera while it comes down
    const ph = Math.PI * (1 - .06) * ss5(.10, .37, p), up = new THREE.Vector3(Math.sin(ph) * .0 + Math.sin(ph), 0, -Math.cos(ph)); mt.lookAt(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), up); q0.setFromRotationMatrix(mt); mt.lookAt(pe, pl, UP); q1.setFromRotationMatrix(mt); cam.quaternion.slerpQuaternions(q0, q1, ss5(.14, .40, p));
    look.lerpVectors(V(cx, cy, 0), pl, t); cam.position.copy(new THREE.Vector3(0, 0, 1).applyQuaternion(cam.quaternion)).multiplyScalar(dist).add(look); cam.fov = tf;
    cam.near = Math.max(1, dist - 130); cam.far = dist + 1700;
  } else { const c = p > 1 ? C2 : C, up = p > 1.46 ? 0 : p > 1 ? rideAt(p) : 0, hy = p > 1.36 && p < 1.5 ? 1.62 + (p > 1.46 ? 4.05 : 0) : c[2](p), ly = p > 1.36 && p < 1.46 ? 1.62 : p >= 1.46 && p < 1.5 ? lerp(5.67, 5.5, sm(1.46, 1.5, p)) : c[5](p); eye.copy(V(c[0](p), c[1](p), hy + up)); look.copy(V(c[3](p), c[4](p), ly + up)); cam.position.copy(eye); cam.up.copy(UP); cam.lookAt(look); cam.fov = c[6](p); cam.near = p > .7 && p < 2.6 ? .06 : .3; cam.far = 1700; }
  if (aspect < 1) cam.fov *= lerp(1, 1.22, sm(.3, .42, p));
  cam.updateProjectionMatrix();
}
let hour = null;
function light(eve, n) { // afternoon, then sunset turning to dusk
  if (hour !== eve) { hour = eve; scene.environment = envs[+eve]; const d = eve ? sunset : sunDir; su.sunPosition.value.copy(d); su.rayleigh.value = eve ? 2.4 : 1.3; su.turbidity.value = eve ? 7 : 5; sun.position.copy(d).multiplyScalar(110).add(sun.target.position); sun.color.set(eve ? 0xff9a55 : 0xffcd98); shadowKey = ''; }
  dusk.value = eve ? lerp(.2, 1, n) : 0; sun.intensity = eve ? 5 * (1 - n) : 6; scene.environmentIntensity = eve ? lerp(1.1, .95, n) : .92; hemi.intensity = eve ? lerp(.75, .85, n) : .85; hemi.color.set(eve ? 0xffd2a8 : 0xfff1de).lerp(new THREE.Color(0x7f93c8), n);
  M.lamp.emissiveIntensity = lerp(2.4, 3.4, n); M.post.emissiveIntensity = n * 6; M.night.emissiveIntensity = n * 2; M.fire.emissiveIntensity = lerp(2.4, 3.6, n); signs.forEach(m => m.emissiveIntensity = lerp(.55, 1.3, n)); M.glass.opacity = eve ? lerp(.2, .12, n) : .26; glow.forEach(l => l.intensity = 110 * n); }
export function apply(q) {
  const p = Math.max(0, q); if (p <= 1.4) light(false, 0); pro.draw(q); words(q); if (q < -.02) return false; // still on the 2D sheet
  place(p); const rise = ss5(.13, .36, p), c = p < .36 ? lerp(1.2, 9.6, rise) : 400; cut.constant = c; U.uRise.value = p < .36 ? 1 : 0;
  U.uPlan.value = 1 - sm(.10, .2, p); U.uInk.value = sm(.15, .3, p); labels.children.forEach(m => m.material.opacity = U.uPlan.value); labels.visible = U.uPlan.value > .01;
  U.uR.value = p < .37 ? 0 : Math.pow(cl((p - .37) / .19), 1.7) * 210 + Math.pow(cl((p - .37) / .19), 3) * 5000; U.uI.value = p < .87 ? -1 : cl((p - .87) / .11) * 21;
  skyMix.value = sm(.43, .54, p); sky.visible = true; scene.fog.color.set(p > 1.4 ? 0xd9a583 : 0xd9cbb4).lerp(new THREE.Color(0x4a4256), p > 1.4 ? sm(2.4, 2.84, p) : 0);
  const eve = p > 1.4, n = eve ? sm(2.2, 2.84, p) : 0; light(eve, n); // the hour changes while the lift doors are shut
  const set = p < 1.14 ? 'cafe' : p < 1.5 ? 'lobby' : p < 1.9 ? 'terrace' : p < 2.12 ? 'gallery' : p < 2.5 ? 'bar' : 'end'; setLights(set, set === 'cafe' ? sm(.86, .96, p) : set === 'terrace' ? .55 : set === 'end' ? sm(2.48, 2.8, p) : 1);
  setLift(rideAt(p), sm(1.345, 1.37, p) * (1 - sm(1.44, 1.462, p))); lift.position.copy(V(16.9, 6.9, 2.1 + rideAt(p))); lift.intensity = p > 1.15 && p < 1.55 ? 5 : 0;
  U.uGlow.value = eve ? lerp(.45, 1.9, n) : p > 1.05 ? .7 : .8 * (1 - .45 * sm(.84, .95, p));
  scene.children.forEach(m => { if (m.name.startsWith('city')) m.visible = p > .37; if (m.name === 'plants') m.visible = p > .13; });
  const key = p < .36 ? 'none' : 'full' + eve; if (key !== shadowKey) { shadowKey = key; if (key !== 'none') R.shadowMap.needsUpdate = true; }
  return true;
}
const el = id => document.getElementById(id), caps = [...document.querySelectorAll('[data-a]')];
const MK = document.querySelectorAll('.mk'); let drawn = film ? 1 : 0; // the mark draws itself once when the page opens
if (!film) { const t0 = performance.now() + 500, f = n => { drawn = cl((n - t0) / 2600, 0, 1); stamp(MK[0], drawn, document.documentElement.dataset.look === 'light' ? '#545454' : '#ece7db'); if (drawn < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); if (matchMedia('(prefers-reduced-motion:reduce)').matches) drawn = 1; }
function words(p) { const o = (e, v) => e.style.opacity = v, start = 1 - sm(-PRE + .1, -PRE + .2, p); o(el('title'), Math.max(start, sm(-.01, .02, p) * (1 - sm(.06, .13, p)))); el('stage-name').textContent = p > -.4 ? 'التصميم النهائي: مسقط الدور الأرضي' : 'ثلاث أفكار على أرض وحدة، ثم المبنى'; el('title').classList.toggle('mini', p > -.4); o(el('hint'), 1 - sm(-PRE + .02, -PRE + .07, p)); o(el('end'), sm(2.85, 2.905, p)); stamp(MK[0], drawn, document.documentElement.dataset.look === 'light' ? '#545454' : '#ece7db'); stamp(MK[1], sm(2.79, 2.91, p), '#f4f1ea');
  for (const e of caps) { const a = +e.dataset.a, b = +e.dataset.b; o(e, sm(a, a + .02, p) * (1 - sm(b - .02, b, p))); } }
let quality = 1; const ratio = () => film ? 1 : Math.min(devicePixelRatio, phone ? 1.5 : 1.75) * quality; let moving = 1, sharp = true, still = 0;
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; aspect = w / h; R.setPixelRatio(ratio()); R.setSize(w, h, false); cam.aspect = aspect; pro.size(w, h, film ? 1 : Math.min(devicePixelRatio, 2)); dirty = true; }
addEventListener('resize', size); size();

let target = -PRE, shown = -9, lenis = null;
// ---------- dark sheet by default, light on request ----------
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
function setLook(dark) {
  document.documentElement.dataset.look = dark ? 'dark' : 'light'; pro.look(dark);
  if (dark) { U.uPap.value.set(.085, .093, .110); U.uPen.value.set(.925, .906, .859); } else { U.uPap.value.set(1.014, 1.014, 1.006); U.uPen.value.set(.07, .075, .085); }
  const pen = dark ? 0xece7db : 0x14161a; for (const m of penMats) m.color.set(pen); inkLabels = PEN.c = pen; labels.children.forEach(m => m.material.color.set(pen));
  el('look').textContent = dark ? 'ثيم فاتح' : 'ثيم داكن'; dirty = true; shown = -9; }
{ const q = new URLSearchParams(location.search).get('look') || store.get('base-look') || store.get('byy-look'); setLook(q !== 'light'); }
el('look').onclick = () => { const d = document.documentElement.dataset.look !== 'dark'; store.set('base-look', d ? 'dark' : 'light'); setLook(d); }; if (film) window.setLook = setLook;

// ---------- free walk ----------
let wKey = '';
function dress(w, eve, lh, shut) { // full materials everywhere, light by the place he stands in
  const p = eve ? 2.3 : 1.05, z = w.zone, key = z + eve; if (key !== wKey) { if (!wKey.endsWith(String(eve))) { apply(p); R.shadowMap.needsUpdate = true; } wKey = key; }
  if (eve) light(true, .45); U.uI.value = 60; U.uR.value = 2000; cam.fov = aspect < 1 ? 78 : 66; cam.near = .06; cam.far = 1700; cam.updateProjectionMatrix();
  U.uGlow.value = eve ? 1.1 : .7; setLights(z, z === 'end' ? eve ? .8 : .15 : z === 'terrace' ? eve ? .8 : .2 : 1); setLift(lh, shut); lift.position.copy(V(16.9, 6.9, 2.1 + lh)); lift.intensity = z === 'lobby' || z === 'terrace' ? 5 : 0; }
const walk = freeWalk({ kits: [K, green], dress, camera: cam, onExit: () => { wKey = ''; shown = -9; dirty = true; lenis?.start(); if (location.hash === '#walk') history.replaceState(null, '', location.pathname + location.search); } });
let warmed = false; const enter = i => { const b = el('go'); b.textContent = 'لحظة…'; setTimeout(() => { lenis?.stop(); wKey = ''; walk.start(i); if (!warmed && !film) { warmed = true; walk.tick(.001); warmUp(false); walk.wake(); } b.textContent = 'تجوّل بنفسك'; }, 40); };
el('go').onclick = () => enter(0); if (film) window.walkApi = { walk, enter, draw: dt => { const r = walk.tick(dt); R.render(scene, cam); return r; } };
function warmUp(all) { const o = []; scene.traverse(m => { if (m.isLight || m === scene) return; o.push([m, m.visible, m.frustumCulled]); if (all) m.visible = true; m.frustumCulled = false; });
  R.setScissorTest(true); R.setScissor(0, 0, 8, 8); R.setViewport(0, 0, 8, 8); R.render(scene, cam); R.setScissorTest(false); for (const [m, v, f] of o) { m.visible = v; m.frustumCulled = f; }
  R.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight); const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }

if (film) window.viewAt = (x, y, h, a, b, c, f = 62) => { apply(.99); cam.fov = f; cam.near = .3; cam.far = 1700; cam.position.copy(V(x, y, h)); cam.up.set(0, 1, 0); cam.lookAt(V(a, b, c)); cam.updateProjectionMatrix(); U.uR.value = 3000; R.render(scene, cam); return R.info.render.triangles; };
if (film) { window.shot = p => { if (apply(p)) R.render(scene, cam); return true; }; window.isReady = () => ready; }
else {
  gsap.registerPlugin(ScrollTrigger); lenis = new Lenis({ lerp: .085 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  const st = { p: 0 }; gsap.to(st, { p: 1, ease: 'none', scrollTrigger: { trigger: '#track', start: 'top top', end: 'bottom bottom', scrub: matchMedia('(prefers-reduced-motion:reduce)').matches ? true : .6 } });
  addEventListener('hashchange', () => { if (location.hash === '#walk' && ready && !walk.on) enter(0); }); // the site switches views by the address alone
  if (location.hash === '#walk') { const t = setInterval(() => { if (ready) { clearInterval(t); enter(0); } }, 60); }
  const gl = R.getContext(); let fence = null, sent = 0, held = 0, load = 16, level = 1; let slow = 0, last = performance.now(); gsap.ticker.add(() => { const n = performance.now(), dt = n - last; last = n; if (walk.on) { // never queue a frame before the card finished the last one; lighter picture while moving if it needs it, full picture again when he stands still
      held += Math.min(dt, 100);
      if (fence) { const q = gl.clientWaitSync(fence, 0, 0), ms = n - sent; if (q === gl.TIMEOUT_EXPIRED && ms < 3000) return; gl.deleteSync(fence); fence = null;
        if (ms < 250 && dt < 250 && (!sharp || moving === 1)) { load += (ms - load) * .15; if (load > 38 && moving > .6 && ++slow > 12) { moving = Math.max(.6, moving * .85); slow = 0; load = 20; } } }
      if (dirty) { dirty = false; walk.wake(); } const drew = walk.tick(held / 1000); held = 0;
      const send = () => { R.render(scene, cam); fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); sent = performance.now(); };
      if (drew) { still = 0; if (moving < 1 && (sharp || level !== moving)) { sharp = false; level = moving; R.setPixelRatio(ratio() * moving); } send(); }
      else if (++still === 14 && !sharp) { sharp = true; R.setPixelRatio(ratio()); send(); }
      return; }
    target = -PRE + st.p * (END + PRE); if (Math.abs(target - shown) > .00001 || dirty) { dirty = false; shown = target; const three = apply(shown); if (three) R.render(scene, cam); if (three && ready && dt > 45 && dt < 400) { if (++slow > 25 && quality > .55) { quality *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - 1); } });
}
