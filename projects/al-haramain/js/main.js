// Al-Haramain: one map of each holy city, built in front of you.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadCity, makeGround, drawMaps, makeTerrain, riseMesh, pip, centroid, bbox, rayExit, rayFirst } from './build.js';
import { buildKaaba, buildTawaf, buildMinaret, buildClocks, buildDome, buildUmbrellas } from './landmarks.js';
import { TXT } from './i18n.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const MOBILE = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const k = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const fmt = n => Math.round(n).toLocaleString('en-US');

/* ---------------- renderer ---------------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1, 80000);
const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.enabled = false;
controls.maxPolarAngle = Math.PI * .47; controls.minDistance = 20; controls.maxDistance = 9000;

// sky dome
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(60000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 top, bot; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0., 1.); gl_FragColor = vec4(mix(bot, top, pow(h, .7)), 1.); }' }));
scene.add(sky);
scene.fog = new THREE.Fog(0xd9d4c8, 4000, 16000);
const hemi = new THREE.HemisphereLight(0xfff4e2, 0x8a7a64, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
scene.add(sun, sun.target);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .2, .5, .9); composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------------- shared uniforms ---------------- */
const U = { uLand: { value: 0 }, uMap: { value: 1 }, uNight: { value: 0 }, uTime: { value: 0 }, uTawaf: { value: 0 } };

/* ---------------- the two cities ---------------- */
const CITY = {};
let totals = { buildings: 0, floors: 0, parts: 0 };

function floorsOf(h){ return Math.max(1, Math.floor(h / 3.6)); }

function cityBuildings(meta, ground, skip, delayFn){
  const A = meta.arr, items = []; let o = 0, floors = 0;
  const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(meta.name.length * 99 + 1);
  for(let b = 0; b < A.nv.length; b++){
    const n = A.nv[b], ring = new Array(n);
    let cx = 0, cz = 0;
    for(let q = 0; q < n; q++){ const x = A.co[(o+q)*2] / 10, z = A.co[(o+q)*2+1] / 10; ring[q] = [x, z]; cx += x; cz += z; }
    o += n; cx /= n; cz /= n;
    if(skip && skip(cx, cz)) continue;
    const h = A.h[b] / 10, g0 = ground(cx, cz);
    items.push({ ring, bottom: g0 - 4, h: h + 4, delay: delayFn(cx, cz, rnd()), seed: rnd(), kind: A.kind[b] });
    floors += floorsOf(h);
  }
  return { items, floors };
}

async function buildMakkah(){
  const meta = await loadCity('makkah');
  const ground = makeGround(meta, [300, 560]);
  const G = new THREE.Group(); G.name = 'makkah';
  const sp = n => meta.special.filter(s => s.name === n);
  const kaabaSp = sp('الكعبة')[0], maqamSp = sp('مقام إبراهيم')[0], haram = sp('المسجد الحرام');
  const core = haram.reduce((a, s) => s.holes.length ? s : a, haram[0]);
  const T = TXT;
  const labels = [
    { t: 'MAKKAH', x: 0, z: -1700, px: 120, w: 600, track: 40, font: 'Georgia, serif' },
    { t: 'مكة المكرمة', x: 0, z: -1450, px: 90, w: 400, font: '"Amiri", serif' },
    { t: 'Al-Masjid al-Haram', x: 0, z: -340, px: 34, italic: true },
    { t: 'Jabal Abu Qubais', x: 520, z: 120, px: 26, italic: true },
    { t: 'Ajyad', x: 360, z: 900, px: 30, italic: true },
    { t: 'Jarwal', x: -1500, z: -700, px: 30, italic: true },
    { t: 'Al-Aziziyah ›', x: 2500, z: 300, px: 30, italic: true },
    { t: '‹ Jeddah road', x: -2550, z: 400, px: 30, italic: true },
  ];
  const maps = drawMaps(meta, labels, MOBILE ? 2048 : 4096);
  G.add(makeTerrain(meta, ground, maps, U));
  // building parts (Abraj Al Bait and a few towers): skip the plain footprints they replace
  const partBoxes = meta.parts.map(p => ({ b: bbox(p.ext), r: p.ext }));
  const skip = (x, z) => partBoxes.some(p => x > p.b[0] && x < p.b[2] && z > p.b[1] && z < p.b[3] && pip(x, z, p.r));
  const Rmax = meta.R * 1.42;
  const city = cityBuildings(meta, ground, skip, (x, z, r) => (1 - Math.hypot(x, z) / Rmax) * .86 + r * .06);
  const cityMesh = riseMesh(city.items, { night: U.uNight, dur: .06 });
  G.add(cityMesh);
  // the Haram: the core around the mataf, the Mas'a, and the King Abdullah expansion
  const haramItems = haram.map((s, i) => ({ ring: s.ext, holes: s.holes, bottom: -3, h: 24, delay: [0, .12, .25][i] ?? .2, seed: .1 }));
  const haramMesh = riseMesh(haramItems, { night: U.uNight, dur: .7, floor: 6, arches: true, glow: .55, rough: .55, palette: [[.97,.96,.93],[.97,.96,.93],[.97,.96,.93],[.97,.96,.93],[.97,.96,.93]] });
  G.add(haramMesh);
  // mataf floor (white marble) inside the courtyard
  const hole = core.holes[0];
  const mShape = new THREE.Shape(hole.map(p => new THREE.Vector2(p[0], -p[1])));
  const mataf = new THREE.Mesh(new THREE.ShapeGeometry(mShape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdedbd3, roughness: .4, emissive: 0xffffff, emissiveIntensity: 0 }));
  mataf.position.y = .05; mataf.receiveShadow = true; G.add(mataf);
  // Kaaba, maqam, pilgrims
  const kaaba = buildKaaba(kaabaSp, maqamSp, U); G.add(kaaba.group);
  let rIn = 1e9; for(let a = 0; a < 64; a++) rIn = Math.min(rIn, rayFirst(hole, a / 64 * Math.PI * 2, kaaba.center));
  const tawaf = buildTawaf(kaaba.center, 11, Math.max(16, rIn - 3), MOBILE ? 4000 : 9000, U); G.add(tawaf);
  // minarets at the Haram's gates (positions approximated from the outline)
  const mU = { uReveal: { value: -1 }, uNight: U.uNight };
  const tower = meta.parts.filter(p => p.mh >= 460);
  const tc = tower.length ? centroid(tower.flatMap(p => p.ext)) : [-66, 486];
  const gates = [[Math.atan2(tc[1], tc[0]), 2, 96], [Math.PI - .12, 2, 92], [-2.35, 2, 92], [-1.72, 2, 92], [.62, 1, 92]];
  const minarets = [];
  for(const [ang, n, h] of gates){
    const d = rayExit(core.ext, ang) - 5;
    for(let i = 0; i < n; i++){
      const off = n === 2 ? (i ? 12 : -12) : 0;
      const x = Math.cos(ang) * d - Math.sin(ang) * off, z = Math.sin(ang) * d + Math.cos(ang) * off;
      const m = buildMinaret(x, z, -2, h, 6.5, mU); G.add(m); minarets.push(m);
    }
  }
  // Abraj Al Bait and the other towers mapped part by part
  const tg = ground(tc[0], tc[1]);
  const partItems = meta.parts.map((p, i) => ({ ring: p.ext, holes: p.holes, bottom: tg + p.mh - (p.mh < 1 ? 4 : 0), h: Math.max(1, p.h - p.mh) + (p.mh < 1 ? 4 : 0), delay: clamp(p.mh / 610) * .9 + (i % 7) * .004,
    seed: p.mh >= 530 ? .65 : (p.h > 300 ? (i % 3 ? .1 : .3) : (i % 2 ? .1 : .9)) }));
  const partMesh = riseMesh(partItems, { night: U.uNight, dur: .05, floor: 4, rough: .5, metal: .1,
    palette: [[.80,.76,.68],[.38,.42,.44],[.86,.83,.76],[.80,.62,.30],[.70,.66,.58]] });
  G.add(partMesh);
  const clocks = buildClocks(meta.parts, tg); if(clocks){ clocks.visible = false; G.add(clocks); }
  const ct = { buildings: city.items.length + haram.length + 2 + meta.parts.length, floors: city.floors + 4 * 3 + partItems.length };
  CITY.makkah = { meta, G, ground, cityMesh, haramMesh, partMesh, kaaba, tawaf, minarets, mU, clocks, mataf, tc: [tc[0], tg, tc[1]], counts: ct,
    nCity: city.items.length, delays: city.items.map(i => i.delay).sort((a, b) => a - b), nParts: partItems.length, partDelays: partItems.map(i => i.delay).sort((a, b) => a - b) };
  return CITY.makkah;
}

async function buildMadinah(){
  const meta = await loadCity('madinah');
  const ground = makeGround(meta, [180, 420]);
  const G = new THREE.Group(); G.name = 'madinah'; G.visible = false;
  const sp = n => meta.special.filter(s => s.name === n);
  const mosque = sp('المسجد النبوي'), east = sp('التوسعة الشرقية للمسجد النبوي الشريف');
  const mc = centroid(mosque[0].ext);
  const labels = [
    { t: 'AL-MADINAH', x: 0, z: -1750, px: 120, w: 600, track: 40 },
    { t: 'المدينة المنورة', x: 0, z: -1500, px: 90, w: 400, font: '"Amiri", serif' },
    { t: 'Al-Masjid an-Nabawi', x: mc[0], z: mc[1] - 260, px: 34, italic: true },
    { t: 'Quba ›', x: -300, z: 2700, px: 30, italic: true },
    { t: 'Uhud ›', x: 300, z: -2700, px: 30, italic: true },
    { t: 'Al-Baqi', x: 380, z: -60, px: 28, italic: true },
  ];
  const maps = drawMaps(meta, labels, MOBILE ? 2048 : 4096);
  G.add(makeTerrain(meta, ground, maps, U));
  const Rmax = meta.R * 1.42;
  const city = cityBuildings(meta, ground, null, (x, z, r) => (1 - Math.hypot(x - mc[0], z - mc[1]) / Rmax) * .86 + r * .06);
  const cityMesh = riseMesh(city.items, { night: U.uNight, dur: .06 });
  G.add(cityMesh);
  const g0 = ground(mc[0], mc[1]);
  const mItems = [...mosque, ...east].map((s, i) => ({ ring: s.ext, holes: s.holes, bottom: g0 - 3, h: 16, delay: i ? .2 : 0, seed: .1 }));
  const mosqueMesh = riseMesh(mItems, { night: U.uNight, dur: .7, floor: 5.3, arches: true, glow: .35, rough: .55, palette: [[.93,.89,.80],[.93,.89,.80],[.93,.89,.80],[.93,.89,.80],[.93,.89,.80]] });
  G.add(mosqueMesh);
  // minarets from the map (heights 104 m and 70 m)
  const mU = { uReveal: { value: -1 }, uNight: U.uNight }, minarets = [];
  for(const s of sp('مئذنة')){
    const [x, z] = centroid(s.ext); const b = bbox(s.ext); const w = Math.min(7, Math.max(4.5, Math.min(b[2] - b[0], b[3] - b[1]) * .95));
    const m = buildMinaret(x, z, g0 - 2, s.h || 70, w, mU, 0xe8dfcc); G.add(m); minarets.push(m);
  }
  // domes
  const dU = { uReveal: { value: -1 }, uNight: U.uNight };
  const roofY = g0 + 13;
  const green = buildDome(sp('القبة الخضراء')[0], roofY, dU, 0x2f8a55, 1.35); G.add(green);
  const wsp = sp('القبة البيضاء')[0]; const white = wsp ? buildDome(wsp, roofY, dU, 0xf2efe6, 1.1) : null; if(white) G.add(white);
  // umbrellas: a grid over the open plazas round the mosque, clear of buildings
  const mb = bbox([...mosque, ...east].flatMap(s => s.ext));
  const near = [];
  { const A = meta.arr; let o = 0;
    for(let b = 0; b < A.nv.length; b++){ const n = A.nv[b], r = []; for(let q = 0; q < n; q++) r.push([A.co[(o+q)*2] / 10, A.co[(o+q)*2+1] / 10]); o += n;
      const bb = bbox(r); if(bb[2] > mb[0] - 200 && bb[0] < mb[2] + 200 && bb[3] > mb[1] - 200 && bb[1] < mb[3] + 200) near.push({ bb, r }); } }
  const blocked = (x, z) => [...mosque, ...east].some(s => pip(x, z, s.ext)) || near.some(p => x > p.bb[0] - 3 && x < p.bb[2] + 3 && z > p.bb[1] - 3 && z < p.bb[3] + 3);
  const spots = [];
  for(let x = mb[0] - 150; x <= mb[2] + 150; x += 26) for(let z = mb[1] - 160; z <= mb[3] + 120; z += 26){
    const ok = [[0, 0], [11, 11], [-11, 11], [11, -11], [-11, -11]].every(([dx, dz]) => !blocked(x + dx, z + dz));
    if(ok) spots.push([x, z]);
  }
  spots.sort((a, b) => Math.hypot(a[0] - mc[0], a[1] - mc[1]) - Math.hypot(b[0] - mc[0], b[1] - mc[1]));
  const umb = buildUmbrellas(spots.slice(0, 250), ground); G.add(umb.group);
  const ct = { buildings: city.items.length + mItems.length + 2, floors: city.floors + 3 * 2 };
  CITY.madinah = { meta, G, ground, cityMesh, mosqueMesh, minarets, mU, dU, green, white, umb, mc: [mc[0], g0, mc[1]], counts: ct,
    nCity: city.items.length, delays: city.items.map(i => i.delay).sort((a, b) => a - b) };
  return CITY.madinah;
}

/* ---------------- timeline ---------------- */
const SW = 49.25;              // switch to Madinah
const END = 88;
const CH = [ // chapters: [start, end, city, key]
  [0, 4, 'makkah', 'map'], [4, 9, 'makkah', 'land'], [9, 18, 'makkah', 'city'], [18, 26, 'makkah', 'haram'], [26, 33, 'makkah', 'tower'],
  [33, 42, 'makkah', 'kaaba'], [42, SW, 'makkah', 'isha'],
  [SW, 54, 'madinah', 'map'], [54, 58, 'madinah', 'land'], [58, 65, 'madinah', 'city'], [65, 73, 'madinah', 'nabawi'], [73, 79, 'madinah', 'dome'], [79, END, 'madinah', 'night'],
];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let KEYS = [];
function makeKeys(){
  const M = CITY.makkah, D = CITY.madinah, tc = M.tc, kc = M.kaaba.center, mc = D.mc, gd = D.green.userData.xz, gy = D.mc[1] + 13;
  const orbit = (t0, t1, c, r, h, a0, a1, tgtY, n = 4) => { const out = []; for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; out.push([t0 + (t1 - t0) * i / n, V(c[0] + Math.cos(a) * r, h, c[1] + Math.sin(a) * r), V(c[0], tgtY, c[1])]); } return out; };
  KEYS = [
    [0, V(0, 7400, 1), V(0, 0, 0)],
    [4, V(0, 7000, 1), V(0, 0, 0)],
    [9, V(2300, 2700, 3700), V(0, 0, 100)],
    [14, V(1800, 1500, 2300), V(0, 0, 100)],
    [18, V(1150, 820, 1450), V(0, 0, 120)],
    ...orbit(19, 25.5, [0, 30], 600, 470, .95, .4, 0),
    [27.5, V(tc[0] + 420, 140, tc[2] + 360), V(tc[0], 180, tc[2])],
    [31, V(tc[0] + 380, 420, tc[2] + 380), V(tc[0], 420, tc[2])],
    [33, V(tc[0] + 300, 560, tc[2] + 260), V(tc[0], 470, tc[2])],
    [34.6, V(kc[0] + 70, 46, kc[1] + 80), V(kc[0], 6, kc[1])],
    ...orbit(35.2, 41.8, kc, 58, 30, .85, -.55, 6, 6),
    [44, V(260, 560, 470), V(0, 0, 70)],
    [48.5, V(560, 980, 980), V(0, 0, 160)],
    [SW, V(560, 980, 980), V(0, 0, 160)],
    [SW + .01, V(mc[0], 7400, mc[2] + 1), V(mc[0], 0, mc[2])],
    [54, V(mc[0], 7000, mc[2] + 1), V(mc[0], 0, mc[2])],
    [58, V(mc[0] + 1900, 2200, mc[2] + 3000), V(mc[0], 0, mc[2])],
    [65, V(mc[0] + 950, 600, mc[2] + 1150), V(mc[0], 0, mc[2])],
    ...orbit(66, 72.5, [mc[0], mc[2]], 560, 270, .9, .2, 10),
    [74.5, V(gd[0] + 60, gy + 40, gd[1] + 75), V(gd[0], gy + 10, gd[1])],
    ...orbit(75, 79, gd, 80, gy + 34, 1.0, .3, gy + 10, 3),
    [83, V(mc[0] + 380, 520, mc[2] + 560), V(mc[0], 0, mc[2])],
    [END, V(mc[0] + 620, 820, mc[2] + 900), V(mc[0], 0, mc[2])],
  ];
}
function camAt(t){
  let i = 0; while(i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1], s = ease(clamp((t - a[0]) / (b[0] - a[0] || 1)));
  return [a[1].clone().lerp(b[1], s), a[2].clone().lerp(b[2], s)];
}

/* ---------------- evaluate the whole state at time t ---------------- */
let lang = qs.get('lang') === 'ar' ? 'ar' : (localStorage.getItem('haramain-lang') || 'en');
const cnt = (arr, v) => { let lo = 0, hi = arr.length; while(lo < hi){ const m = (lo + hi) >> 1; arr[m] < v ? lo = m + 1 : hi = m; } return lo; };
let cityNow = null;
function setCity(name){
  if(cityNow === name) return; cityNow = name;
  CITY.makkah.G.visible = name === 'makkah'; CITY.madinah.G.visible = name === 'madinah';
}
const DAY = { top: new THREE.Color(0x7fa6cf), bot: new THREE.Color(0xe9e1d0) };
const DUSK = { top: new THREE.Color(0x1b2a4a), bot: new THREE.Color(0xd99a6a) };
const NIGHT = { top: new THREE.Color(0x050a18), bot: new THREE.Color(0x1d2540) };
const PAPER = new THREE.Color(0xede6d6);
const HW = new THREE.Color(0xfff4e2), HN = new THREE.Color(0x5d6f96), GW = new THREE.Color(0x8a7a64), GN = new THREE.Color(0x1d2236);
function sky3(n, map){
  const a = n < .5 ? DAY : DUSK, b = n < .5 ? DUSK : NIGHT, s = n < .5 ? n * 2 : (n - .5) * 2;
  const top = a.top.clone().lerp(b.top, s), bot = a.bot.clone().lerp(b.bot, s);
  top.lerp(PAPER, map); bot.lerp(PAPER, map);
  skyU.top.value.copy(top); skyU.bot.value.copy(bot); scene.fog.color.copy(bot);
}
let state = {};
function evaluate(t){
  const city = t < SW ? 'makkah' : 'madinah'; setCity(city);
  const M = CITY.makkah, D = CITY.madinah;
  let map, land, night, cityP;
  if(city === 'makkah'){
    map = 1 - k(t, 4, 6.5); land = ease(k(t, 4.8, 9)); cityP = k(t, 9, 18) * 1.06; night = ease(k(t, 42, 46.5));
    M.cityMesh.userData.U.uT.value = cityP;
    M.haramMesh.userData.U.uT.value = k(t, 18.3, 23.5) * 1.3;
    const mr = k(t, 21.5, 25.8); M.mU.uReveal.value = mr <= 0 ? -1 : mr * 112;
    M.minarets.forEach(m => m.visible = mr > 0);
    M.partMesh.userData.U.uT.value = t < 26 ? Math.min(.04, k(t, 9, 18) * .04) * 0 : k(t, 26, 32.5) * 1.02;
    if(M.clocks){ M.clocks.visible = t > 31.6; M.clocks.userData.mat.emissiveIntensity = .05 + night * .55; }
    const kp = k(t, 34.2, 41); M.kaaba.set(kp);
    U.uTawaf.value = k(t, 39.5, 41.5); M.tawaf.visible = U.uTawaf.value > 0;
    M.mataf.material.emissiveIntensity = night * .18;
    state.counter = t < 18 ? { mode: 'buildings', v: cnt(M.delays, cityP), of: M.nCity }
      : t < 26 ? { mode: 'floors', v: k(t, 18.3, 23.5) * 1.3 * 4 * 3 + mr * M.minarets.length * 8, of: 4 * 3 + M.minarets.length * 8 }
      : t < 33 ? { mode: 'tower', v: cnt(M.partDelays, M.partMesh.userData.U.uT.value), of: M.nParts }
      : { mode: 'kaaba', v: Math.round(clamp(kp / .62) * M.kaaba.stones), of: M.kaaba.stones };
  } else {
    const tt = t;
    map = 1 - k(tt, 54, 56.5); land = ease(k(tt, 54.5, 58)); cityP = k(tt, 58, 65) * 1.06; night = ease(k(tt, 79, 83.5));
    D.cityMesh.userData.U.uT.value = cityP;
    D.mosqueMesh.userData.U.uT.value = k(tt, 65.2, 69.5) * 1.3;
    const mr = k(tt, 67, 71.5); D.mU.uReveal.value = mr <= 0 ? -1 : mr * 112; D.minarets.forEach(m => m.visible = mr > 0);
    const up = k(tt, 69.5, 73); D.umb.set(up); D.umb.group.visible = up > 0; D.umb.group.userData.canMat.emissiveIntensity = night * .16;
    const dr = k(tt, 74.2, 77.5); D.dU.uReveal.value = dr <= 0 ? -1 : dr * D.green.userData.top;
    D.green.visible = dr > 0; if(D.white) D.white.visible = dr > 0;
    state.counter = tt < 65 ? { mode: 'buildings', v: cnt(D.delays, cityP), of: D.nCity }
      : tt < 73 ? { mode: 'umbrellas', v: Math.round(up * D.umb.count), of: D.umb.count }
      : { mode: 'dome', v: Math.round(dr * 100), of: 100, pct: true };
  }
  U.uMap.value = map; U.uLand.value = land; U.uNight.value = night;
  // light and sky
  sky3(night, map);
  hemi.intensity = (.85 - night * .35) * (1 - map * .2); hemi.color.copy(HW).lerp(HN, night); hemi.groundColor.copy(GW).lerp(GN, night);
  sun.intensity = 3.0 * (1 - night) * (1 - map); sun.color.setHSL(.08, .6, .85 - night * .2);
  renderer.toneMappingExposure = 1 - night * .1;
  bloom.strength = .1 + night * .42; bloom.threshold = .93 - night * .15;
  scene.fog.near = 3000 + map * 20000; scene.fog.far = 14000 + map * 40000;
  // HUD
  const ch = CH.find(c => t >= c[0] && t < c[1]) || CH[CH.length - 1];
  state.ch = ch; state.t = t; state.city = city;
  // fade between cities
  const f = t < SW ? k(t, SW - 1.3, SW) : 1 - k(t, SW, SW + 1.3);
  $('#fade').style.opacity = f.toFixed(3);
  $('#fadeTxt').style.opacity = (k(t, SW - 1.6, SW - .6) * (1 - k(t, SW + .4, SW + 1.4))).toFixed(3);
  $('#final').classList.toggle('on', t > END - 4.5);
}

/* ---------------- HUD ---------------- */
const STEPS = { makkah: ['land', 'city', 'haram', 'tower', 'kaaba', 'isha'], madinah: ['land', 'city', 'nabawi', 'dome', 'night'] };
let hudKey = '';
function hud(){
  const T = TXT[lang], s = state, ch = s.ch; if(!ch) return;
  const key = lang + s.city + ch[3];
  if(key !== hudKey){
    hudKey = key;
    $('#pCity').textContent = T.city[s.city]; $('#pRegion').textContent = T.region;
    const ul = $('#steps'); ul.textContent = '';
    const idx = STEPS[s.city].indexOf(ch[3] === 'map' ? 'land' : ch[3]);
    STEPS[s.city].forEach((st, i) => { const li = document.createElement('li'); li.textContent = T.steps[st];
      li.className = i < idx ? 'done' : i === idx ? 'now' : ''; li.dataset.st = st; li.onclick = () => jumpTo(s.city, st); ul.appendChild(li); });
    const cap = T.cap[s.city + '.' + ch[3]] || ['', ''];
    const C = s.city === 'makkah' ? CITY.makkah : CITY.madinah;
    const sub = cap[1].replace('{N}', fmt(C.nCity)).replace('{P}', fmt(CITY.makkah.nParts)).replace('{S}', fmt(CITY.makkah.kaaba.stones)).replace('{U}', fmt(CITY.madinah.umb.count));
    $('#capT').textContent = cap[0]; $('#capS').textContent = sub;
    const cp = $('#cap'); cp.classList.remove('in'); void cp.offsetWidth; cp.classList.add('in');
    $('#foot b').textContent = T.foot[s.city];
  }
  const c = s.counter; if(c){ $('#cLab').textContent = T.counter[c.mode]; $('#cVal').textContent = c.pct ? Math.round(c.v) + '%' : fmt(c.v); $('#cOf').textContent = c.pct ? '' : T.of + ' ' + fmt(c.of); }
  $('#bar i').style.width = (s.t / END * 100).toFixed(2) + '%';
}
function fillFinal(){
  const T = TXT[lang], M = CITY.makkah, D = CITY.madinah;
  const b = M.counts.buildings + D.counts.buildings, fl = M.counts.floors + D.counts.floors;
  const parts = fl + M.kaaba.stones + M.nParts + D.umb.count + (M.minarets.length + D.minarets.length) * 9;
  $('#fTot').textContent = fmt(parts); $('#fTotL').textContent = T.final.parts;
  const cells = [[b, T.final.buildings], [fl, T.final.floors], [M.kaaba.stones, T.final.stones], [M.minarets.length + D.minarets.length, T.final.minarets], [D.umb.count, T.final.umbrellas]];
  $('#fGrid').innerHTML = cells.map(([v, l]) => `<div><b>${fmt(v)}</b><small>${l}</small></div>`).join('');
}
function applyLang(){
  const T = TXT[lang]; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'ع';
  $('#exploreBtn').textContent = explore ? T.ui.story : T.ui.explore;
  $('#credit').textContent = T.credit;
  $('#fadeT').textContent = T.fade[0]; $('#fadeS').textContent = T.fade[1];
  $('#loadT').textContent = T.loading; $('#hint span').textContent = T.ui.hint;
  hudKey = ''; if(CITY.madinah) fillFinal(); hud();
}

/* ---------------- playback ---------------- */
let t = parseFloat(qs.get('t') || '0'), playing = !qs.has('pause'), explore = false, last = performance.now();
function jumpTo(city, st){
  const c = CH.find(c => c[2] === city && c[3] === st); if(!c) return;
  t = c[0] + .01; if(explore) toggleExplore(false); playing = true; setPlayIcon();
}
function setPlayIcon(){ $('#playBtn').textContent = playing ? '❚❚' : '►'; $('#playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
function toggleExplore(on){
  explore = on ?? !explore; controls.enabled = explore; document.body.classList.toggle('explore', explore);
  if(explore){ playing = false; const [, tg] = camAt(t); controls.target.copy(tg); }
  setPlayIcon(); applyLang();
}
$('#playBtn').onclick = () => { if(explore) toggleExplore(false); if(t >= END) t = 0; playing = !playing; setPlayIcon(); };
$('#restartBtn').onclick = () => { if(explore) toggleExplore(false); t = 0; playing = true; setPlayIcon(); };
$('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('haramain-lang', lang); applyLang(); };
$('#exploreBtn').onclick = () => toggleExplore();
$('#cityBtn').onclick = () => { t = state.city === 'makkah' ? SW + .01 : 0.01; if(explore) toggleExplore(false); playing = true; setPlayIcon(); };
$('#bar').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if(lang === 'ar') x = x; t = clamp(x) * END; if(explore) toggleExplore(false); };
canvas.addEventListener('pointerdown', () => { if(!explore && state.t > 1) toggleExplore(true); });
addEventListener('keydown', e => { if(e.key === ' '){ e.preventDefault(); $('#playBtn').click(); } });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

function frame(now){
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if(playing){ t += dt; if(t >= END){ t = END; playing = false; setPlayIcon(); } }
  U.uTime.value += dt;
  evaluate(t);
  if(explore){ controls.update(); }
  else { const [p, tg] = camAt(t);
    // keep the portrait framing honest: pull back a little on narrow screens
    if(camera.aspect < .8){ p.sub(tg).multiplyScalar(1 + (.8 - camera.aspect) * .9).add(tg); }
    camera.position.copy(p); camera.lookAt(tg); }
  // shadows follow what the camera is looking at
  const tgt = explore ? controls.target : camAt(t)[1], dist = camera.position.distanceTo(tgt);
  const half = clamp(dist * .7, 60, 2200), sc = sun.shadow.camera;
  sun.position.set(tgt.x - half * 1.1, tgt.y + half * 1.6, tgt.z + half * .7); sun.target.position.copy(tgt);
  sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = half * 5; sc.updateProjectionMatrix();
  camera.near = clamp(dist / 200, .5, 20); camera.updateProjectionMatrix();
  hud();
  composer.render();
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
(async () => {
  applyLang();
  try { await Promise.race([document.fonts.load('400 90px Amiri'), new Promise(r => setTimeout(r, 2500))]); } catch(e){}
  try {
    await buildMakkah(); $('#loadP').style.width = '55%';
    await buildMadinah(); $('#loadP').style.width = '100%';
  } catch(e){ console.error(e); $('#loadT').textContent = 'Could not load the map data.'; return; }
  scene.add(CITY.makkah.G, CITY.madinah.G);
  makeKeys(); fillFinal(); applyLang(); setPlayIcon();
  renderer.compile(scene, camera);
  document.body.classList.add('ready');
  last = performance.now(); requestAnimationFrame(frame);
  window.__haramain = { setT: v => { t = v; }, pause: () => { playing = false; } };
})();
