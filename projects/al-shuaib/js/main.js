import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeMaterials, chediMaterials } from './tex.js';
import { buildHouse, colliders, stair, ROOF } from './house.js';
import { furnish } from './props.js';
import { buildSite } from './site.js';
import { drawPlan } from './plan.js';
import { planTrees } from './trees.js';
// one way to move through every house on the site; Al Shuaib's walk uses these same files
import { createWalkNav } from '../../villa/walk-nav/walk-nav.js?v=4';
import { makeStep } from '../../villa/walk-nav/walk-body.js?v=4';
import { HOUSE } from '../../bayt-safar/nav/bayt-safar.js?v=4';

const Q = new URLSearchParams(location.search), SHOT = Q.has('shot');
const canvas = document.getElementById('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { const p = document.getElementById('status'); p.textContent = 'This device could not open the 3D house'; const q = document.getElementById('statusAr'); q.textContent = 'ما قدر هذا الجهاز يفتح البيت ثلاثي الأبعاد'; q.style.display = 'block'; throw e; }
const TOUCH = !SHOT && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);
let dpr = Math.min(devicePixelRatio, SHOT ? 1 : TOUCH ? 1.25 : 1.5);
renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8b88e, 0.0016);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.06, 1500);

// ---- sun, sky, image-based light ----
const sunDir = new THREE.Vector3(-0.74, 0.56, 0.5).normalize(); // late afternoon, west-south-west
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
Object.assign(sky.material.uniforms.turbidity, { value: 7 }); sky.material.uniforms.rayleigh.value = 2.4; sky.material.uniforms.mieCoefficient.value = 0.008; sky.material.uniforms.mieDirectionalG.value = 0.85;
sky.material.uniforms.sunPosition.value.copy(sunDir);
{ const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(); const k = new Sky(); k.scale.setScalar(4000); k.material.uniforms = sky.material.uniforms; s.add(k); const gnd = new THREE.Mesh(new THREE.CircleGeometry(3000, 24), new THREE.MeshBasicMaterial({ color: 0xb9a88c })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; s.add(gnd); scene.environment = pm.fromScene(s, 0.02).texture; scene.environmentIntensity = 0.6; }
const sun = new THREE.DirectionalLight(0xffd29c, 5.4); sun.position.copy(sunDir).multiplyScalar(90).add(new THREE.Vector3(9, 0, 9)); sun.target.position.set(9, 0, 9);
sun.castShadow = true; sun.shadow.mapSize.set(TOUCH ? 2048 : 4096, TOUCH ? 2048 : 4096); const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 30; sc.bottom = -30; sc.near = 10; sc.far = 190; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight(0xd0dcff, 0xe2d4bc, 0.2));

// ---- build ----
const status = document.getElementById('status');
const M = chediMaterials(makeMaterials());
buildHouse(scene, M); furnish(scene, M); const site = buildSite(scene, M);
scene.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
scene.updateMatrixWorld(true);

// ---- post ----
const rt = new THREE.WebGLRenderTarget(innerWidth * dpr, innerHeight * dpr, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight); gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.2, thickness: 1.2, scale: 1.7, samples: 12 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 2, samples: 12 });
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.6, 1.0);
let useAO = Q.get('q') !== 'low' && !TOUCH; if (useAO) composer.addPass(gtao); if (!TOUCH) composer.addPass(bloom); composer.addPass(new OutputPass());
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

// ---- the visitor: walls are plan rectangles, the court stair is a ramp under the feet; moving, looking, the plan and the tour live in walk-nav ----
const RAD = 0.2, player = { pos: new THREE.Vector3(-22, 0, 10.5), yaw: -Math.PI / 2, pitch: 0.04, vy: 0, eye: 1.66 };
const onStair = (x, z) => x > stair.x1 && x < stair.x2 && z > stair.z1 && z < stair.z2;
function blocked(x, z, y) {
  for (const c of y > 2 ? colliders.roof : colliders.ground) if (x > c[0] - RAD && x < c[2] + RAD && z > c[1] - RAD && z < c[3] + RAD) return true;
  return y > 2 && !onStair(x, z) && (x < .5 || x > 17.5 || z < .5 || z > 17.5);
}
function ground(x, z, y) { return onStair(x, z) ? (z - stair.z1) / (stair.z2 - stair.z1) * stair.h : y > 2 ? ROOF : 0; }
const step = makeStep(player, { blocked, ground });
window.__walk = { THREE, scene, renderer, camera, player, blocked, ground, step, colliders, draw: () => composer.render() };

// ---- start screen and the drawn master plan ----
const veil = document.getElementById('veil');
document.getElementById('walk').onclick = () => { veil.classList.add('off'); nav.active(true); nav.start(); };
document.getElementById('tour').onclick = () => { veil.classList.add('off'); nav.active(true); nav.startTour(); };
document.getElementById('menuBtn').onclick = () => { nav.active(false); veil.classList.remove('off'); };
const planEl = document.getElementById('plan'), planCv = document.getElementById('planCv');
const showPlan = () => { planEl.style.display = 'block'; drawPlan(planCv, { colliders, rooms, stair, trees: planTrees.filter(t => t.x > -17 && t.x < 35 && t.z > -9 && t.z < 27) }); };
document.getElementById('planBtn').onclick = showPlan; document.getElementById('planBack').onclick = () => { planEl.style.display = 'none'; };
addEventListener('resize', () => { if (planEl.style.display === 'block') showPlan(); });
const hashPlan = () => { if (location.hash === '#plan') showPlan(); else planEl.style.display = 'none'; }; addEventListener('hashchange', hashPlan);
if (TOUCH) document.body.classList.add('touch');
// ---- tour: eye-height walk through every room ----
const stops = [ // x, y(eye), z, look-at x,y,z
  [-34, 3.2, 14, 9, 3, 9], [-22, 1.7, 10.5, 0, 2.2, 10.5], [-8, 1.7, 10.5, 0, 1.9, 10.5], [-.6, 1.66, 10.6, 3, 1.6, 10.6], [2.6, 1.66, 10.6, 3.0, 1.4, 12.5], [3.2, 1.66, 8.6, 5.3, 1.5, 6.3], [3.9, 1.66, 6.5, 6, 1.5, 6.3],
  [6.4, 1.66, 6.4, 9.4, 1.2, 9.3], [8.8, 1.66, 6.7, 9, 1.5, 3], [9.0, 1.66, 4.7, 9, 1.2, 1], [7.9, 1.66, 4.3, 3, 1.4, 2.6], [6.0, 1.66, 4.25, 1, 1.6, 2.8], [4.6, 1.66, 3.6, 1.5, 1.4, 2.2], [5.0, 1.66, 3.9, 12, 1.5, 2.8], [7.6, 1.66, 4.3, 12.2, 1.5, 2.8],
  [9.0, 1.66, 4.9, 10, 1.4, 9], [9.4, 1.66, 6.6, 12.7, 1.5, 9], [12.0, 1.66, 7.7, 15.2, 1.3, 9], [12.4, 1.66, 9.0, 15.2, 1.3, 9], [13.8, 1.66, 9.0, 15.2, 1.2, 5.5], [15.3, 1.66, 6.4, 15, 1.2, 2.5], [15.6, 1.66, 4.3, 13.5, 1.4, 1],
  [15.4, 1.66, 6.4, 17.7, 1.5, 9], [16.75, 1.66, 7.4, 20, 1.3, 9], [16.9, 1.66, 9.0, 23, 1, 9], [19.8, 1.66, 9.0, 23.5, .2, 9], [20.6, 1.66, 13.6, 24, .4, 8], [20.2, 1.66, 9.2, 14, 1.6, 9], [13.4, 1.66, 9.0, 9.4, 1, 9.6], [12.1, 1.66, 9.0, 8, 1.6, 8.5], [12.0, 1.66, 7.6, 8, 1.6, 8.5],
  [8.9, 1.66, 6.9, 7.7, 2.2, 8.8], [8.85, 1.66, 9.4, 8.2, 1.5, 12.7], [8.75, 1.66, 10.9, 8.2, 1.5, 12.7], [8.3, 1.66, 11.9, 6, 1.2, 15.8], [8.0, 1.66, 14.0, 4.6, 1.0, 16.5], [8.6, 1.66, 15.6, 13, 1.2, 15.5], [11.6, 1.66, 15.3, 14.2, .9, 16.4], [12.6, 1.66, 14.8, 12.4, 1.5, 13],
  [9.2, 1.66, 15.5, 8.2, 1.5, 12], [8.3, 1.66, 11.9, 8.8, 1.6, 7], [8.75, 1.66, 10.6, 8.8, 1.6, 7], [8.8, 1.66, 6.9, 6.1, 1.5, 7], [6.1, 1.66, 6.7, 6.1, 1.8, 9.5], [6.1, 3.3, 9.9, 6.1, 4.6, 13], [6.1, 5.96, 12.9, 9, 5.6, 15], [9.2, 5.96, 14.4, 12, 4.8, 15.6], [12.5, 5.96, 14.4, 30, 5, 9], [15.6, 5.96, 10, -20, 6, 4], [15.6, 9, 14, 2, 3, 6], [30, 16, 34, 9, 1, 9]];
const cp = new THREE.CatmullRomCurve3(stops.map(s => new THREE.Vector3(s[0], s[1], s[2])), false, 'centripetal'), cl = new THREE.CatmullRomCurve3(stops.map(s => new THREE.Vector3(s[3], s[4], s[5])), false, 'centripetal');
function tourCam(u) { u = Math.max(0, Math.min(1, u)); camera.position.copy(cp.getPoint(u)); camera.lookAt(cl.getPoint(u)); }

const rooms = [['Living room', .5, .5, 12.4, 5.1], ['Entry hall', .5, 5.5, 5.1, 12.5], ['Court', 5.5, 5.5, 12.5, 12.5], ['Dining', 12.9, 5.5, 17.5, 12.5], ['Kitchen', 12.8, .5, 17.5, 5.1], ['Bedroom', .5, 12.9, 10.05, 17.5], ['Bath', 10.35, 12.9, 17.5, 17.5], ['Pool terrace', 18, 2, 29, 16]];
// ---- loop ----
let nav = null, last = performance.now(), idle = 0, slow = 0, shadowFrames = 0;
function frame(now) {
  requestAnimationFrame(frame); const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
  const moving = nav.update(dt); M.water.normalMap.offset.set(now * 0.00002, now * 0.000013);
  if (!moving && shadowFrames > 4 && ++idle % 4) { slow = 0; return; } // standing still: only the water moves, so the picture is drawn less often
  if (shadowFrames++ === 3) renderer.shadowMap.autoUpdate = false;
  composer.render();
  if (moving && gap < 400) { slow = slow * 0.95 + gap * 0.05; if (slow > 36) { slow = 0; if (useAO) { composer.removePass(gtao); useAO = false; } else if (dpr > 0.9) { dpr = Math.max(0.85, dpr * 0.85); renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr); } } } // can't keep up: softer, but smooth
}
// screenshot hooks
window.__view = (x, y, z, tx, ty, tz, fov = 66) => { camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); renderer.shadowMap.needsUpdate = true; composer.render(); composer.render(); };
window.__tour = (u) => { tourCam(u); composer.render(); };
window.__info = () => { let tris = 0, meshes = 0; scene.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (o.isInstancedMesh ? o.count : 1); } }); return { meshes, tris: Math.round(tris), geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; };
window.__tourCheck = () => { const bad = []; for (let i = 0; i <= 3000; i++) { const u = i / 3000, q = cp.getPoint(u); if (q.y > 7) continue; const list = q.y > 3.6 ? colliders.roof : colliders.ground; for (const c of list) if (q.x > c[0] - .12 && q.x < c[2] + .12 && q.z > c[1] - .12 && q.z < c[3] + .12) { bad.push([+(u * (stops.length - 1)).toFixed(2), +q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)]); break; } } return bad.filter((b, i) => i === 0 || Math.abs(b[0] - bad[i - 1][0]) > .06 || i % 12 === 0); };
const READY = 'A court house in the Wadi Safar manner · by Yousef'; document.getElementById('statusAr').style.display = 'block';
hashPlan();
if (SHOT) { veil.style.display = 'none'; composer.render(); composer.render(); window.__ready = true; }
else {
  const map = await fetch(HOUSE.map).then((r) => r.json());
  nav = createWalkNav({ THREE, scene, camera, canvas, player, step, ...HOUSE, map, film: { len: 75, cam: tourCam } });
  camera.position.set(player.pos.x, player.eye, player.pos.z); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ'); nav.active(false);
  status.textContent = READY; veil.classList.remove('loading'); document.getElementById('go').style.display = 'block';
  requestAnimationFrame(frame); window.__nav = nav; window.__ready = true;
}
