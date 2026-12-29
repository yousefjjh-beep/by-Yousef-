// Scene, light, camera path and scroll. One number, p (0 to 1), drives everything.
import { stamp } from './logo.js';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { U, makeMaterials, patch, lineMat, penMats, pen as PEN, V, Kit, glaze } from './kit.js';
import { build, anim, cabin } from './building.js';
import { palms, smallPalms, cars, people, lamps, sign, signs } from './life.js';
import { LINES } from './data.js';
import { freeWalk } from './walk.js';
import { town as buildTown, PALMS, CARS } from './town.js';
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

// morning sun from true east (the sheet is turned about 35 degrees off north)
const sunDir = new THREE.Vector3(.84, .46, .30).normalize();
const sky = new Sky(); sky.scale.setScalar(1500); Object.assign(sky.material.uniforms, {}); const su = sky.material.uniforms; su.turbidity.value = 5; su.rayleigh.value = 1.3; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .8; su.sunPosition.value.copy(sunDir);
sky.material.clipping = false; const skyMix = { value: 0 };
const dusk = { value: 0 }; sky.material.uniforms.uSheet = U.uPap; sky.material.uniforms.skyMix = skyMix; sky.material.uniforms.dusk = dusk; sky.material.fragmentShader = 'uniform vec3 uSheet; uniform float skyMix,dusk;\n' + sky.material.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n vec3 dv=normalize(vWorldPosition); float dh=clamp(dv.y*2.2,0.,1.); vec3 dk=mix(vec3(.80,.47,.33),vec3(.30,.27,.42),smoothstep(0.,.32,dh)); dk=mix(dk,vec3(.055,.08,.19),smoothstep(.2,.95,dh)); dk*=mix(.62,1.12,smoothstep(-.6,1.,dot(normalize(dv.xz+1e-4),normalize(vec2(-.955,-.26))))); gl_FragColor.rgb=mix(gl_FragColor.rgb,dk,dusk); gl_FragColor.rgb=mix(uSheet*.967,gl_FragColor.rgb,skyMix);');
const sunset = new THREE.Vector3(-.955, .13, -.26).normalize(); // low over the west, true bearing about 250 degrees
const envs = [[sunDir, 9, .7, 0x5a4a3e], [sunset, 7, 2.2, 0x4a3a34]].map(([d, tb, ra, gc]) => { const es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(900); const v = s2.material.uniforms; v.turbidity.value = tb; v.rayleigh.value = ra; v.mieCoefficient.value = .004; v.mieDirectionalG.value = .8; v.sunPosition.value.copy(d); es.add(s2); const gr = new THREE.Mesh(new THREE.CircleGeometry(800, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: gc })); gr.position.y = -8; es.add(gr); R.clippingPlanes = []; const t = new THREE.PMREMGenerator(R).fromScene(es, 0, .1, 2000).texture; R.clippingPlanes = [cut]; return t; }); scene.environment = envs[0];
scene.environmentIntensity = 1.05; scene.add(sky);
const sun = new THREE.DirectionalLight(0xffe0bb, 4.3); sun.position.copy(sunDir).multiplyScalar(90).add(new THREE.Vector3(16, 0, -17)); sun.target.position.set(16, 0, -17); sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -36; sc.right = 36; sc.top = 32; sc.bottom = -32; sc.near = 20; sc.far = 170; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xfff1de, 0xb98f73, .85); scene.add(hemi);
scene.fog = new THREE.Fog(0xd9cbb4, 90, 400);
// room lights: a small set that moves with the visitor, each row is [x, y, height, strength, reach]
const SETS = { cafe: [[7.2, 30.8, 4.6, 26, 13], [1.6, 31, 3.3, 11, 7], [2.2, 28.6, 3.4, 6, 6], [.7, 30.8, 6.4, 12, 8]], lobby: [[5.9, 2.4, 3.5, 13, 9], [5.9, .6, 3.2, 5, 6], [9, 1, 10.7, 14, 9], [17, 1.6, 10.7, 16, 12]], bar: [[8.6, .8, 10.7, 10, 8], [16.5, 1.8, 10.7, 22, 13], [24, 1.6, 10.5, 22, 12], [30.2, 4.6, 10.6, 26, 14]], terrace: [[8.6, 29.5, 10.4, 20, 12], [9.6, 22.5, 10.4, 20, 12], [10.8, 15.5, 10.4, 20, 12], [13.5, 8.8, 10.6, 18, 12]] };
const warm = SETS.cafe.map(() => { const l = new THREE.PointLight(0xffd9ae, 0, 10, 1.7); scene.add(l); return l; }), lift = new THREE.PointLight(0xfff0d8, 0, 5, 1.6); scene.add(lift);

const M = makeMaterials(); // marker colours of the sketch board, used while the building is still a drawing
for (const [c, ks] of [[[.70, .69, .665], ['panel', 'panel_s', 'conc']], [[.63, .54, .41], ['brick']], [[.54, .357, .23], ['canvas', 'timber', 'oak', 'trunk']], [[.36, .235, .15], ['slat']], [[.945, .785, .553], ['glass', 'lamp']], [[.09, .095, .1], ['darkglass', 'steel']], [[.80, .45, .29], ['leather']]]) for (const k of ks) M[k].userData.sk = [...c, 1];
const P = (c, o = {}) => patch(new THREE.MeshPhysicalMaterial({ color: c, side: THREE.DoubleSide, roughness: .5, ...o }), { ink: false });
Object.assign(M, { carDark: P(0x1c2a22, { metalness: .5, roughness: .3, clearcoat: 1 }), carSilver: P(0xb4b7b8, { metalness: .7, roughness: .3, clearcoat: 1 }), carWhite: P(0xe6e4de, { roughness: .35, clearcoat: 1 }), carGrey: P(0x4c5054, { metalness: .6, roughness: .3, clearcoat: 1 }), tail: P(0x8c1512, { roughness: .2 }), thobe: P(0xf0ede6, { roughness: .9 }), abaya: P(0x17171a, { roughness: .9 }), suit: P(0x2b3038, { roughness: .8 }), skin: P(0x9c6b4c, { roughness: .7 }), shemagh: P(0xc9807a, { roughness: .9 }) });
{ const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f1ebe6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b3342f'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 8, j * 8, 8, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; M.shemagh.map = t; M.shemagh.color.set(0xffffff); }

const K = build(); cars(K, M); people(K); lamps(K); K.build(M, scene); const town = new THREE.Group(); town.name = 'city'; { const T = buildTown(); cars(T, M, CARS); T.build(M, town); smallPalms(town, PALMS); { const [Q, L] = town.userData.palmKit, tmp = new THREE.Group(); Q.build(M, tmp); for (const m of tmp.children) if (m.isMesh) { const I = new THREE.InstancedMesh(m.geometry, m.material, L.length); L.forEach(([x, y, h, s], i) => I.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y, h), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(s, s, s)))); I.frustumCulled = false; town.add(I); } } scene.add(town); if (film) window.townInfo = buildTown.info; } const green = palms(scene); green.build(M, scene);
// moving parts: café door leaf, lobby doors, lift cabin and its doors
const part = fn => { const D = new Kit(), g = new THREE.Group(); fn(D); D.build(M, g); scene.add(g); return g; };
anim.leaf = part(D => glaze(D, anim.E1, [anim.e1s, anim.e1s + 2.03, 0, 3.05], { t: .07 }));
{ const F = x => ({ a: [0, 0], d: new THREE.Vector3(x, 0, 0), z: new THREE.Vector3(0, 0, x) }); anim.dl = part(D => glaze(D, F(1), [0, .9, 0, 2.63], { t: 0 })); anim.dr = part(D => glaze(D, F(-1), [0, .9, 0, 2.63], { t: 0 })); anim.dl.position.set(5.15, .37, .3); anim.dr.position.set(6.95, .37, .3); }
anim.cab = part(cabin); anim.cdl = part(D => D.add('cabin', new THREE.BoxGeometry(.03, 2.13, .47).translate(4.42, 1.085, -2.085))); anim.cdr = part(D => D.add('cabin', new THREE.BoxGeometry(.03, 2.13, .47).translate(4.42, 1.085, -2.535)));
document.fonts.load('600 100px Alexandria').catch(() => 0).finally(() => { // names from the cover render
  sign(scene, 'CAFE', anim.E1, anim.e1s + 2, 7.42, .62); dirty = true;
  const N = { a: [34.7, 10], d: new THREE.Vector3(-1, 0, 0), z: new THREE.Vector3(0, 0, -1) }; sign(scene, 'The\nCUBE', N, 10.5, 5.75, .72);
  const E2 = { a: [14.9, 11.8], d: V(12.37 - 14.9, 26.7 - 11.8).normalize(), z: null }; E2.z = new THREE.Vector3().crossVectors(E2.d, new THREE.Vector3(0, 1, 0)); sign(scene, 'Store', E2, 9.18 + 2, 7.42, .55); sign(scene, 'Burgers', E2, 1.86 + 2, 7.42, .55);
});

// ---------- the sheet: lines and lettering that exist only on the plan ----------
const planL = []; const seg = (pts, h = .04) => { for (let i = 0; i + 3 < pts.length; i += 2) planL.push(pts[i], h, -pts[i + 1], pts[i + 2], h, -pts[i + 3]); };
for (const k in LINES) for (const q of LINES[k]) seg(q, k === 'arrow' ? -.2 : .04);
seg([17.96, 29.89, 19.7, 28.05, 18.6, 27.15, 20.35, 25.05, 19.2, 24.1, 20.85, 22.1, 19.7, 21.15, 21.35, 19.15, 20.2, 18.2, 21.9, 16.15], -.2); seg([10.8, -3.2, 14.95, -5.5, 16.1, -3.4, 20.1, -5.65, 21.3, -3.5, 25, -5.55, 26.25, -3.4, 29.8, -5.35, 31.1, -3.15, 36, -5.85, 37.6, -3.8], -.2); seg([24, 17.18, 33, 17.18], -.2); seg([27.35, 17.18, 28.3, 11.71], -.2); seg([30.1, 17.18, 31, 11.9], -.2);
for (const [x0, y0, x1, y1] of [[3.99, 33.6, 3.99, 27.72], [5.2, 25.3, 5.2, 19.4], [6.37, 19.2, 6.37, 13.3], [7.37, 10.9, 7.37, 5], [21.53, 7, 29.93, 7], [29.93, 7, 29.93, 1]]) { const n = 26; for (let i = 0; i < n; i += 2) seg([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (i + 1) / n]); }
const lab = (t, x, y, s, r = 0, w = 500) => { const c = document.createElement('canvas'), q = 72; let g = c.getContext('2d'); const f = `${w} ${q}px Alexandria, Arial, sans-serif`; g.font = f; c.width = Math.ceil(g.measureText(t).width) + 24; c.height = 100; g = c.getContext('2d'); g.font = f; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, c.width / 2, 53); const tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(s * c.width / 72, s * 100 / 72), new THREE.MeshBasicMaterial({ color: inkLabels, map: tx, transparent: true, depthTest: false, toneMapped: false, fog: false })); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 1, -y); m.renderOrder = 9; labels.add(m); };
let inkLabels = 0xffffff; const labels = new THREE.Group(); scene.add(labels);
const dim = (x0, y0, x1, y1, t) => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * .22, ny = Math.cos(a) * .22, dx = Math.cos(a) * .2, dy = Math.sin(a) * .2; seg([x0, y0, x1, y1], .05); for (const [x, y] of [[x0, y0], [x1, y1]]) { seg([x - dx - nx, y - dy - ny, x + dx + nx, y + dy + ny], .05); seg([x - nx * 1.6, y - ny * 1.6, x + nx * 1.6, y + ny * 1.6], .05); } let r = a; if (r > Math.PI / 2 + .01 || r < -Math.PI / 2 + .01) r += Math.PI; lab(t, (x0 + x1) / 2 - Math.sin(r) * .48, (y0 + y1) / 2 + Math.cos(r) * .48, .5, r, 400); };
document.fonts.load('500 72px Alexandria').catch(() => 0).finally(() => {
  [['STORE 01', 7.2, 28.5], ['STORE 02', 8.4, 22.6], ['STORE 03', 9.6, 16], ['STORE 04', 10.6, 8], ['STORE 05', 11.8, 2.4], ['STORE 06', 27.2, 4.4]].forEach(l => lab(...l, .8)); lab('LOBBY', 5.9, 2.7, .52); lab('PASSAGE', 18.7, 2.2, .62); lab('ROAD', 26.5, 24.5, .62); lab('WALKWAY', 18.4, 8.2, .5); lab('WALKWAY', -4.05, 20, .5, -1.4);
  dim(-4.73, 35, 10.95, 35, '15.69'); dim(3.3, 26.6, 3.3, 33.6, '7.00'); dim(3.4, 19.4, 3.4, 26.4, '7.00'); dim(4.6, 12.2, 4.6, 19.2, '7.00'); dim(5.8, 5, 5.8, 12, '7.00'); dim(15.86, 5.9, 21.33, 5.9, '5.47'); dim(21.53, 6.1, 29.93, 6.1, '8.40');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(planL, 3)); const L = new THREE.LineSegments(g, lineMat(true, .8)); L.renderOrder = 4; scene.add(L); if (!film) try { apply(1.5); warmUp(true); shown = -9; } catch (e) { console.warn(e); } dirty = true; ready = true; document.body.classList.add('ready');
});

// ---------- camera ----------
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ss5 = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
// stops: p, eye (x, y, height), look (x, y, height), lens
const S1 = [
  [.40, 50, 37, 30, 14.5, 16, 3, 40], [.50, 37, 34, 12, 14.5, 13.5, 3.6, 46], [.58, 28.5, 29.5, 2.3, 15.5, 12, 3.6, 54], [.65, 25, 27.2, 1.45, 15.3, 14, 3.7, 58], [.72, 20.8, 28.2, 1.45, 11.6, 25, 4.1, 60],
  [.78, 16.4, 29.2, 1.62, 11.2, 29.7, 2.5, 62], [.84, 13, 29.2, 1.65, 6, 30.2, 2.5, 60], [.90, 10.3, 29.25, 1.65, 2, 30.9, 2.5, 62], [.96, 8.6, 28.75, 1.65, .8, 31, 3.0, 64], [1, 7.9, 28.65, 1.65, .4, 31, 3.3, 64]];
const S2 = [
  [1, 7.9, 28.65, 1.65, .4, 31, 3.3, 64], [1.05, 9.6, 28.75, 1.65, 2.5, 28.4, 2.9, 64], [1.10, 11.15, 27.5, 1.7, 5, 27.1, 2.7, 64], [1.14, 10, 27.16, 2.05, 3.8, 27.1, 4.1, 64], [1.20, 6.7, 27.16, 4.22, .4, 27.5, 5.3, 64], [1.225, 5.5, 27.16, 4.28, -.6, 27.9, 5.5, 64], [1.27, 2.7, 27.3, 5.95, -1.8, 30.4, 5.9, 64], [1.32, 1.5, 28.9, 5.95, 1.6, 34.5, 5.5, 66], [1.37, 1.7, 30.1, 5.95, 9, 31.6, 5.3, 66], [1.42, 3.4, 29.4, 5.9, 12.5, 29.4, 4.5, 64], [1.47, 6.9, 28.75, 4.2, 14, 28.7, 2.4, 62], [1.52, 11.2, 29.2, 1.8, 17.4, 27.8, 1.8, 62],
  [1.56, 14.4, 28.4, 1.62, 19.5, 20.5, 2.2, 62], [1.61, 18.6, 24.4, 1.45, 20.4, 11, 3.2, 62], [1.66, 20.7, 17, 1.45, 18.7, 4, 3.4, 60], [1.71, 19.2, 9.4, 1.65, 18.6, -3, 2.7, 62], [1.755, 18.7, 2.2, 1.65, 15.4, -6, 2, 64], [1.785, 17.4, -1, 1.65, 8.6, -2.6, 2, 66], [1.82, 11.6, -1.4, 1.65, 5.2, -.6, 2.1, 66], [1.85, 7.4, -2.5, 1.65, 5.9, 1.6, 2, 66], [1.878, 6.1, -1.2, 1.95, 5.8, 4, 1.95, 66], [1.905, 5.95, 1.2, 1.97, 3.4, 3.6, 1.9, 68], [1.93, 5.3, 2.3, 1.97, 1, 2.4, 1.9, 68], [1.95, 3.6, 2.31, 1.97, 2.2, 3.1, 1.94, 70], [1.965, 3.2, 2.31, 1.97, 3.9, 3.6, 1.95, 72], [1.98, 3.05, 2.31, 1.97, 5.6, 2.3, 1.95, 72],
  [2.05, 3.05, 2.31, 1.97, 5.9, 2.2, 1.95, 72], [2.085, 5.7, 1.7, 1.97, 11.5, .4, 1.9, 68], [2.12, 10.3, .3, 1.97, 19.5, 1, 1.85, 66], [2.17, 15, .9, 1.97, 25.5, 4, 1.7, 64], [2.23, 18.9, .9, 1.97, 27.5, 5.4, 1.7, 64], [2.28, 19.5, 1.8, 1.97, 20.6, 9.5, 1.8, 66], [2.32, 18.65, 4, 1.97, 16.6, 13, 1.8, 66], [2.36, 18.1, 7, 1.97, 13, 17.5, 1.8, 66], [2.41, 14, 10, 1.97, 9.6, 23, 1.7, 66], [2.46, 10.9, 15.4, 1.97, 9.2, 30, 1.7, 66], [2.52, 9.4, 22.5, 1.97, 15.8, 27, 1.3, 66], [2.57, 9, 26.2, 2.1, 18, 14.5, 1, 66], [2.63, 9.2, 28.6, 3.7, 19.4, 9.5, -.2, 64], [2.72, 13, 32.6, 7, 19.4, 10.5, -3.4, 60], [2.82, 22.5, 35.4, 5, 16.8, 13, -3.9, 54], [2.92, 30, 33.4, 1.2, 15.4, 13.6, -4, 50]];
export const END = 2.92;
const curve = (i, S = S1) => { const n = S.length; return p => { let k = 0; while (k < n - 2 && p > S[k + 1][0]) k++; const g = j => S[cl(j, 0, n - 1)], t0 = g(k)[0], t1 = g(k + 1)[0], h = t1 - t0, t = cl((p - t0) / h), m = j => { if (j <= 0 || j >= n - 1) return 0; return (g(j + 1)[i] - g(j - 1)[i]) / (g(j + 1)[0] - g(j - 1)[0]); }, a = m(k) * h, b = m(k + 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * g(k)[i] + (t3 - 2 * t2 + t) * a + (-2 * t3 + 3 * t2) * g(k + 1)[i] + (t3 - t2) * b; }; };
const C = [1, 2, 3, 4, 5, 6, 7].map(i => curve(i)), C2 = [1, 2, 3, 4, 5, 6, 7].map(i => curve(i, S2)), liftAt = p => 7.45 * ss5(1.99, 2.04, p), eye = new THREE.Vector3(), look = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), mt = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
let aspect = 1, dirty = true, ready = false, shadowKey = '';

function place(p) {
  const land = aspect > 1, wide = land ? 66 : 57, tall = land ? 52 : 74; // the sheet
  const cx = land ? 23.5 : 17.5, cy = land ? 16.9 : 14.5;
  if (p < .40) { // plan, then a long tilt while the lens opens
    const t = ss5(.10, .40, p), a = S1[0], tf = Math.exp(lerp(Math.log(4), Math.log(a[7]), Math.pow(t, .8)));
    const f0 = Math.max(tall, wide / aspect), pe = V(a[1], a[2], a[3]), pl = V(a[4], a[5], a[6]), D1 = pe.distanceTo(pl), frame1 = 2 * D1 * Math.tan(a[7] * Math.PI / 360), frame = Math.exp(lerp(Math.log(f0), Math.log(frame1), t)) * (1 + .22 * Math.sin(Math.PI * t)), dist = frame / 2 / Math.tan(tf * Math.PI / 360);
    mt.lookAt(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(0, 0, -1)); q0.setFromRotationMatrix(mt); mt.lookAt(pe, pl, UP); q1.setFromRotationMatrix(mt); cam.quaternion.slerpQuaternions(q0, q1, t);
    look.lerpVectors(V(cx, cy, 0), pl, t); cam.position.copy(new THREE.Vector3(0, 0, 1).applyQuaternion(cam.quaternion)).multiplyScalar(dist).add(look); cam.fov = tf;
    cam.near = Math.max(1, dist - 90); cam.far = dist + 1700;
  } else { const c = p > 1 ? C2 : C, up = p > 1 ? liftAt(p) : 0; eye.copy(V(c[0](p), c[1](p), c[2](p) + up)); look.copy(V(c[3](p), c[4](p), c[5](p) + up)); cam.position.copy(eye); cam.up.copy(UP); cam.lookAt(look); cam.fov = c[6](p) * (aspect < 1 ? 1.22 : 1); cam.near = p > .7 && p < 2.6 ? .06 : .3; cam.far = 1700; }
  if (p < .4 && aspect < 1) cam.fov *= lerp(1, 1.22, sm(.3, .4, p));
  cam.updateProjectionMatrix();
}
export function apply(q) {
  const p = Math.max(0, q); pro.draw(q); words(q); if (q < -.02) return false; // still on the 2D sheet
  place(p); const rise = ss5(.13, .36, p), c = p < .36 ? lerp(1.2, 13.2, rise) : 400; cut.constant = c; U.uRise.value = p < .36 ? 1 : 0;
  U.uPlan.value = 1 - sm(.10, .2, p); U.uInk.value = sm(.15, .3, p); labels.children.forEach(m => m.material.opacity = U.uPlan.value); labels.visible = U.uPlan.value > .01;
  U.uR.value = p < .37 ? 0 : Math.pow(cl((p - .37) / .19), 1.7) * 210 + Math.pow(cl((p - .37) / .19), 3) * 900; U.uI.value = p < .79 ? -1 : cl((p - .79) / .12) * 21;
  skyMix.value = sm(.40, .52, p); scene.fog.color.set(p > 2 ? 0xd9a583 : 0xd9cbb4).lerp(new THREE.Color(0x4a4256), p > 2 ? sm(2.36, 2.76, p) : 0); sky.visible = true;
  U.uL.value = p < 1.84 ? -1 : cl((p - 1.84) / .06) * 14; U.uJ.value = p < 2.03 ? -1 : cl((p - 2.03) / .14) * 40;
  const open = sm(.76, .83, p); if (anim.leaf) anim.leaf.position.copy(anim.E1.d).multiplyScalar(open * 1.95);
  const eve = p > 2.0, set = p < 1.76 ? 'cafe' : p < 2.14 ? 'lobby' : p < 2.345 ? 'bar' : 'terrace', on = set === 'cafe' ? sm(.74, .86, p) : 1; // the sun changes while the lift doors are shut
  warm.forEach((l, i) => { const q = SETS[set][i]; l.position.copy(V(q[0], q[1], q[2])); l.distance = q[4]; l.intensity = q[3] * on * (set === 'cafe' && i === 3 ? sm(1.1, 1.22, p) : set === 'terrace' ? .25 + .75 * sm(2.36, 2.6, p) : 1); });
  const h = liftAt(p), shut = sm(1.968, 1.984, p) * (1 - sm(2.04, 2.058, p)); anim.cab.position.y = anim.cdl.position.y = anim.cdr.position.y = .365 + h; anim.cdl.position.z = (1 - shut) * .46; anim.cdr.position.z = -(1 - shut) * .46; const out = p > 2.345; if (out) lift.position.set(25, 6.6, -21); else lift.position.set(3.4, 2.4 + h, -2.31); lift.distance = out ? 34 : 5; lift.intensity = out ? 90 * sm(2.4, 2.7, p) : p > 1.8 && p < 2.2 ? 5 : 0;
  const dr = sm(1.853, 1.875, p) * 1.45; anim.dl.rotation.y = dr; anim.dr.rotation.y = -dr;
  const n = eve ? sm(2.36, 2.76, p) : 0; dusk.value = eve ? lerp(.5, 1, n) : 0; // sunset turning to dusk
  if (scene.environment !== envs[+eve]) { scene.environment = envs[+eve]; const d = eve ? sunset : sunDir; su.sunPosition.value.copy(d); su.rayleigh.value = eve ? 2.4 : 1.3; su.turbidity.value = eve ? 7 : 5; sun.position.copy(d).multiplyScalar(90).add(sun.target.position); sun.color.set(eve ? 0xff9a55 : 0xffe0bb); }
  sun.intensity = eve ? 4.6 * (1 - n) : 4.3; scene.environmentIntensity = eve ? lerp(1.15, .42, n) : 1.05; hemi.intensity = eve ? lerp(.7, .3, n) : .85; hemi.color.set(eve ? 0xffd2a8 : 0xfff1de).lerp(new THREE.Color(0x7f93c8), n);
  U.uGlow.value = eve ? lerp(.35, 1.9, n) : Math.max(.28 * sm(1.3, 1.5, p), .75 * (1 - sm(.72, .82, p)), .75 * sm(1.46, 1.56, p)); // from outside, the shops glow M.lamp.emissiveIntensity = lerp(.4, 2.6, sm(.74, .86, p)); M.post.emissiveIntensity = n * 6; M.night.emissiveIntensity = n * 1.3; signs.forEach(m => m.emissiveIntensity = n * 1.1); M.glass.opacity = eve ? lerp(.2, .12, n) : .26; M.darkglass.opacity = eve ? .34 : .72;
  scene.children.forEach(m => { if (m.name.startsWith('city')) m.visible = p > .37; if (m.name === 'plants') m.visible = p > .13; });
  const key = p < .36 ? 'none' : 'full' + (open > .5) + (p > 2) + (dr > .7); if (key !== shadowKey) { shadowKey = key; if (key !== 'none') R.shadowMap.needsUpdate = true; }
  return true;
}
const el = id => document.getElementById(id), caps = [...document.querySelectorAll('[data-a]')];
const MK = document.querySelectorAll('.mk'); let drawn = film ? 1 : 0; // the mark draws itself once when the page opens
if (!film) { const t0 = performance.now() + 500, f = n => { drawn = cl((n - t0) / 2600, 0, 1); stamp(MK[0], drawn, document.documentElement.dataset.look === 'light' ? '#545454' : '#ece7db'); if (drawn < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); if (matchMedia('(prefers-reduced-motion:reduce)').matches) drawn = 1; }
function words(p) { const o = (e, v) => e.style.opacity = v, start = 1 - sm(-PRE + .1, -PRE + .2, p); o(el('title'), Math.max(start, sm(-.01, .02, p) * (1 - sm(.06, .13, p)))); el('stage-name').textContent = p > -.4 ? 'مسقط الدور الأرضي' : 'مشروع من أوله: الموقع، الفكرة، ثم المبنى'; o(el('hint'), 1 - sm(-PRE + .02, -PRE + .07, p)); o(el('end'), sm(2.86, 2.91, p)); const B = document.documentElement.dataset.look === 'light' ? '#545454' : '#ece7db'; stamp(MK[0], drawn, B); stamp(MK[1], sm(2.80, 2.915, p), '#f4f1ea');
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
{ const q = new URLSearchParams(location.search).get('look') || store.get('cube-look') || store.get('byy-look'); setLook(q !== 'light'); }
el('look').onclick = () => { const d = document.documentElement.dataset.look !== 'dark'; store.set('cube-look', d ? 'dark' : 'light'); setLook(d); }; if (film) window.setLook = setLook;
// ---------- free walk ----------
let wKey = '', fade = 1;
function dress(w, eve, lh, shut) { // full materials everywhere, light by the place he stands in
  const p = eve ? 2.55 : 1.5, z = w.zone, key = z + eve; if (key !== wKey) { if (!wKey.endsWith(String(eve))) { apply(p); R.shadowMap.needsUpdate = true; } wKey = key; }
  U.uL.value = 40; U.uJ.value = 80; U.uI.value = 60; U.uR.value = 2000; cam.fov = aspect < 1 ? 78 : 66; cam.near = .06; cam.far = 1700; cam.updateProjectionMatrix();
  U.uGlow.value = eve ? 1 : z === 'cafe' && (w.x > 11 || w.y < 26.6) ? .75 : .28; warm.forEach((l, i) => { const q = SETS[z][i]; l.position.copy(V(q[0], q[1], q[2])); l.distance = q[4]; l.intensity = q[3] * (z === 'terrace' ? eve ? .8 : 0 : 1); });
  anim.cab.position.y = anim.cdl.position.y = anim.cdr.position.y = .365 + lh; anim.cdl.position.z = (1 - shut) * .46; anim.cdr.position.z = -(1 - shut) * .46; anim.dl.rotation.y = 1.45; anim.dr.rotation.y = -1.45;
  if (z === 'lobby' || z === 'bar') { lift.position.set(3.4, 2.4 + lh, -2.31); lift.distance = 5; lift.intensity = 5; } else { lift.position.set(25, 6.6, -21); lift.distance = 34; lift.intensity = eve ? 40 : 0; } }
const walk = freeWalk({ kits: [K, green], dress, camera: cam, onExit: () => { wKey = ''; shown = -9; dirty = true; lenis?.start(); if (location.hash === '#walk') history.replaceState(null, '', location.pathname + location.search); } });
// draw every object once in a tiny corner so shaders and textures are on the card before he turns around
function warmUp(all) { const o = []; scene.traverse(m => { if (m.isLight || m === scene) return; o.push([m, m.visible, m.frustumCulled]); if (all) m.visible = true; m.frustumCulled = false; });
  R.setScissorTest(true); R.setScissor(0, 0, 8, 8); R.setViewport(0, 0, 8, 8); R.render(scene, cam); R.setScissorTest(false); for (const [m, v, f] of o) { m.visible = v; m.frustumCulled = f; }
  R.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight); const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
let warmed = false;
window.cubeLoad = () => moving;
const enter = i => { const b = el('go'); b.textContent = 'لحظة…'; setTimeout(() => { lenis?.stop(); wKey = ''; walk.start(i); if (!warmed && !film) { warmed = true; walk.tick(.001); warmUp(false); walk.wake(); } b.textContent = 'تجوّل بنفسك'; }, 40); };
el('go').onclick = () => enter(0); if (film) window.viewAt = (x, y, h, a, b, c) => { apply(1.5); cam.fov = 66; cam.near = .3; cam.far = 1700; cam.position.copy(V(x, y, h)); cam.up.set(0, 1, 0); if (h > 100) cam.up.set(0, 0, -1); cam.lookAt(V(a, b, c)); cam.updateProjectionMatrix(); U.uR.value = 3000; R.render(scene, cam); return R.info.render.triangles; }; if (film) window.walkApi = { walk, enter, draw: dt => { const r = walk.tick(dt); R.render(scene, cam); return r; } };
if (film) { window.shot = p => { if (apply(p)) R.render(scene, cam); return true; }; window.isReady = () => ready && !!anim.leaf; }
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
