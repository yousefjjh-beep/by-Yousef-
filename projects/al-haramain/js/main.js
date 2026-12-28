// Al-Haramain: one map of each holy city, built in front of you.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { loadCity, makeGround, drawMaps, makeTerrain, riseMesh, swarm, swarmPieces, pip, centroid, bbox, rayExit, rayFirst } from './build.js';
import { buildKaaba, buildTawaf, buildPilgrims, buildMinaret, buildClocks, buildDome, buildUmbrellas } from './landmarks.js';
import { TXT } from './i18n.js';
import { createGeo, introView, travelView } from './geo.js';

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

// sky: gradient, sun glow and drifting clouds; the same shader feeds the reflections
const SKY_FRAG = `uniform vec3 top, bot, sunDir, sunCol; uniform float cloud, uTime; varying vec3 vP;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 5; i++){ s += a * vn(p); p *= 2.03; a *= .5; } return s; }
  void main(){
    vec3 d = normalize(vP); float h = d.y;
    vec3 c = mix(bot, top, pow(clamp(h * 1.5, 0., 1.), .55));
    c = mix(c, bot * .92, smoothstep(0., -.12, h));
    float sd = max(dot(d, sunDir), 0.);
    c += sunCol * (pow(sd, 6.) * .22 + pow(sd, 48.) * .35 + pow(sd, 900.) * 3.);
    if(h > 0. && cloud > 0.){
      vec2 uv = d.xz / (h + .12) * 1.6 + vec2(uTime * .006, 0.);
      float n = fbm(uv) * .7 + fbm(uv * 3.1) * .3;
      float cv = smoothstep(.52, .78, n) * smoothstep(0., .18, h) * cloud;
      vec3 cc = mix(bot * 1.08, vec3(1.), .55) + sunCol * pow(sd, 4.) * .35;
      c = mix(c, cc, cv * .85);
    }
    gl_FragColor = vec4(c, 1.);
  }`;
const SKY_VERT = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const mkSkyU = () => ({ top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(-.55, .62, .35).normalize() },
  sunCol: { value: new THREE.Color(1, .9, .75) }, cloud: { value: 1 }, uTime: { value: 0 } });
const skyU = mkSkyU();
const sky = new THREE.Mesh(new THREE.SphereGeometry(60000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG }));
scene.add(sky);
scene.fog = new THREE.Fog(0xd9d4c8, 4000, 16000);
const hemi = new THREE.HemisphereLight(0xfff4e2, 0x8a7a64, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
scene.add(sun, sun.target);

const PR = renderer.getPixelRatio();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: MOBILE ? 0 : 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .2, .5, .9); composer.addPass(bloom);
composer.addPass(new OutputPass());
// grade: a touch of contrast and a soft vignette
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uV: { value: .9 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uV; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb;
      x = mix(x, x * x * (3. - 2. * x), .22);
      float v = smoothstep(1.15, .35, length((vUv - .5) * vec2(1.1, 1.))); x *= mix(1., v, uV * .45);
      gl_FragColor = vec4(x, c.a); }` }));
// reflections: environment maps rendered from the same sky
const pmrem = new THREE.PMREMGenerator(renderer);
function envFrom(st){ const u = mkSkyU(); u.top.value.copy(st.top); u.bot.value.copy(st.bot); u.cloud.value = st.cloud ?? 1; u.sunCol.value.copy(st.sun ?? new THREE.Color(1, .9, .75));
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG })));
  sc.add(new THREE.Mesh(new THREE.CircleGeometry(100, 32).rotateX(-Math.PI / 2).translate(0, -8, 0), new THREE.MeshBasicMaterial({ color: st.ground })));
  return pmrem.fromScene(sc, 0, .1, 1000).texture; }

/* ---------------- shared uniforms ---------------- */
const U = { uSat: { value: 0 }, uLand: { value: 0 }, uMap: { value: 1 }, uNight: { value: 0 }, uTime: { value: 0 }, uTawaf: { value: 0 } };

/* ---------------- the two cities ---------------- */
const CITY = {};
let totals = { buildings: 0, floors: 0, parts: 0 };

const texLoader = new THREE.TextureLoader();
const loadTex = url => new Promise((res, rej) => texLoader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, rej));
const SWARM_N = MOBILE ? 14000 : 46000;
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
  maps.sat = await loadTex('data/makkah-sat.jpg'); maps.skirt = 0xa4927a;
  G.add(makeTerrain(meta, ground, maps, U));
  // building parts (Abraj Al Bait and a few towers): skip the plain footprints they replace
  // building parts mapped round the Kaaba and the Hijr are drawn by the Kaaba itself; keep only the towers'
  { const hole0 = core.holes[0]; meta.parts = meta.parts.filter(p => { const c = centroid(p.ext); return !(hole0 && pip(c[0], c[1], hole0)) && Math.hypot(c[0], c[1]) > 60; }); }
  const partBoxes = meta.parts.map(p => ({ b: bbox(p.ext), r: p.ext }));
  const court = core.holes[0];
  const skip = (x, z) => (court && pip(x, z, court)) || partBoxes.some(p => x > p.b[0] && x < p.b[2] && z > p.b[1] && z < p.b[3] && pip(x, z, p.r));
  const Rmax = meta.R * 1.42;
  const city = cityBuildings(meta, ground, skip, (x, z, r) => (1 - Math.hypot(x, z) / Rmax) * .86 + r * .06);
  const cityMesh = riseMesh(city.items, { night: U.uNight, dur: .06, curtain: .55,
    palette: [[.93,.90,.84],[.86,.82,.75],[.96,.95,.92],[.78,.72,.63],[.70,.70,.70]] });
  G.add(cityMesh);
  G.add(swarm(swarmPieces(city.items, SWARM_N, .06), cityMesh.userData.U, { flight: .035, radius: 220, colors: [[.93,.90,.84],[.80,.76,.69],[.25,.32,.36]] }));
  // the Haram: the core around the mataf, the Mas'a, and the King Abdullah expansion
  const haramItems = haram.map((s, i) => ({ ring: s.ext, holes: s.holes, bottom: -3, h: 24, delay: [0, .12, .25][i] ?? .2, seed: .1 }));
  const haramMesh = riseMesh(haramItems, { night: U.uNight, dur: .7, floor: 6, arches: true, glow: .16, rough: .55, palette: [[.97,.96,.93],[.97,.96,.93],[.97,.96,.93],[.97,.96,.93],[.97,.96,.93]] });
  G.add(haramMesh);
  G.add(swarm(swarmPieces(haramItems, MOBILE ? 3000 : 9000, .7, 6), haramMesh.userData.U, { flight: .14, radius: 260, w: 3.2, h: 3.2, d: 3.2, colors: [[.97,.96,.93],[.92,.90,.86],[.85,.80,.70]] }));
  // mataf floor (white marble) inside the courtyard
  const hole = core.holes[0];
  const mShape = new THREE.Shape(hole.map(p => new THREE.Vector2(p[0], -p[1])));
  const mataf = new THREE.Mesh(new THREE.ShapeGeometry(mShape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdedbd3, roughness: .4, emissive: 0xffffff, emissiveIntensity: 0 }));
  mataf.position.y = .05; mataf.receiveShadow = true; G.add(mataf);
  // Kaaba, maqam, pilgrims
  const kaaba = buildKaaba(kaabaSp, maqamSp, U); G.add(kaaba.group);
  let rIn = 1e9; for(let a = 0; a < 64; a++) rIn = Math.min(rIn, rayFirst(hole, a / 64 * Math.PI * 2, kaaba.center));
  const tawaf = buildTawaf(kaaba.center, 11, Math.max(16, rIn - 3), MOBILE ? 4000 : 9000, U); G.add(tawaf);
  const pilgrims = buildPilgrims(kaaba.center, 11.5, Math.min(rIn - 3, 44), MOBILE ? 2600 : 7500, U); G.add(pilgrims);
  // mataf marble: faint rings round the Kaaba, softly lit at night
  mataf.material.onBeforeCompile = sh => { sh.uniforms.uNight = U.uNight;
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'uniform float uNight; varying vec3 vWp;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float rr = length(vWp.xz - vec2(${kaaba.center[0].toFixed(2)}, ${kaaba.center[1].toFixed(2)}));
      float ln = 1. - smoothstep(0., .06, abs(fract(rr / 1.8) - .5) - .47);
      float sq = step(.97, max(fract(vWp.x / 1.2), fract(vWp.z / 1.2))) * .4;
      diffuseColor.rgb *= 1. - max(ln * .1, sq * .05);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .96, .88) * uNight * .22;'); };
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
  const partMesh = riseMesh(partItems, { night: U.uNight, dur: .05, floor: 4, rough: .5, metal: .1, scan: true,
    palette: [[.80,.76,.68],[.38,.42,.44],[.86,.83,.76],[.80,.62,.30],[.70,.66,.58]] });
  G.add(partMesh);
  // the tower's facade, panel by panel: stone frames, dark glass and bronze near the top
  const panels = []; let rs = 77; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const big = meta.parts.filter(p => p.h > 140 && p.h - p.mh > 12);
  const PW = 3.6, PH = 4.2;
  for(const p of big){
    const r = p.ext, L = r.length;
    for(let e = 0; e < L; e++){
      const a = r[e], b = r[(e + 1) % L], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if(len < 3) continue;
      let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if(pip(mx + nx * .8, mz + nz * .8, r)) { nx = -nx; nz = -nz; }
      const nAlong = Math.max(1, Math.round(len / PW));
      for(let y = p.mh + PH / 2; y < p.h - 1; y += PH){
        for(let q = 0; q < nAlong; q++){
          const f = (q + .5) / nAlong, yy = tg + y;
          const fi = Math.round((y - p.mh) / PH), crown = y > 450, c = crown ? (q % 2 ? 2 : 0) : (q % 3 === 0 || fi % 5 === 0 ? 0 : 1);
          panels.push({ x: a[0] + (b[0] - a[0]) * f + nx * .45, y: yy, z: a[1] + (b[1] - a[1]) * f + nz * .45, nx, nz, t: clamp(y / 610) * .9 + .015 + rnd() * .02, seed: rnd(), c });
        }
      }
    }
  }
  const cap = MOBILE ? 16000 : 52000;
  const keep = panels.length > cap ? panels.filter((_, i) => (i * cap / panels.length) % 1 < cap / panels.length) : panels;
  const towerPanels = swarm(keep, partMesh.userData.U, { stay: true, flight: .1, radius: 190, w: PW * .92, h: PH * .9, d: .5, rough: .5, metal: .1, glassIdx: 1,
    colors: [[.88,.84,.76],[.30,.42,.47],[.80,.62,.32]] });
  G.add(towerPanels);
  const clocks = buildClocks(meta.parts, tg); if(clocks){ clocks.visible = false; G.add(clocks); }
  // light beams rising from the crescent when the tower is complete
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = new THREE.Group(); beams.userData.mat = beamMat; beams.visible = false;
  const crown = meta.parts.reduce((a, p) => p.h > a.h ? p : a, meta.parts[0]);
  const top = tg + (crown ? crown.h : 600);
  for(let i = 0; i < 6; i++){
    const b = new THREE.Mesh(new THREE.CylinderGeometry(9, 1.2, 1400, 16, 1, true), beamMat);
    b.geometry.translate(0, 700, 0); b.position.set(tc[0], top - 8, tc[1]);
    b.rotation.z = (i % 2 ? 1 : -1) * (.05 + i * .035); b.rotation.y = i * 1.05; beams.add(b);
  }
  G.add(beams);
  const ct = { buildings: city.items.length, floors: city.floors + 4 * 3 + partItems.length, panels: keep.length };
  CITY.makkah = { meta, G, ground, cityMesh, haramMesh, partMesh, kaaba, tawaf, pilgrims, minarets, mU, clocks, beams, mataf, tc: [tc[0], tg, tc[1]], counts: ct,
    nCity: city.items.length, delays: city.items.map(i => i.delay).sort((a, b) => a - b), nParts: partItems.length + keep.length, partDelays: [...partItems.map(i => i.delay), ...keep.map(p => p.t)].sort((a, b) => a - b) };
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
  maps.sat = await loadTex('data/madinah-sat.jpg'); maps.skirt = 0xb3a085;
  G.add(makeTerrain(meta, ground, maps, U));
  const Rmax = meta.R * 1.42;
  const city = cityBuildings(meta, ground, null, (x, z, r) => (1 - Math.hypot(x - mc[0], z - mc[1]) / Rmax) * .86 + r * .06);
  const cityMesh = riseMesh(city.items, { night: U.uNight, dur: .06, curtain: .35,
    palette: [[.93,.90,.84],[.88,.84,.77],[.96,.95,.92],[.80,.74,.65],[.74,.72,.70]] });
  G.add(cityMesh);
  G.add(swarm(swarmPieces(city.items, SWARM_N, .06), cityMesh.userData.U, { flight: .035, radius: 220, colors: [[.93,.90,.84],[.82,.78,.70],[.30,.34,.36]] }));
  const g0 = ground(mc[0], mc[1]);
  const mItems = [...mosque, ...east].map((s, i) => ({ ring: s.ext, holes: s.holes, bottom: g0 - 3, h: 16, delay: i ? .2 : 0, seed: .1 }));
  const mosqueMesh = riseMesh(mItems, { night: U.uNight, dur: .7, floor: 5.3, arches: true, glow: .35, rough: .55, palette: [[.93,.89,.80],[.93,.89,.80],[.93,.89,.80],[.93,.89,.80],[.93,.89,.80]] });
  G.add(mosqueMesh);
  G.add(swarm(swarmPieces(mItems, MOBILE ? 3000 : 9000, .7, 5.3), mosqueMesh.userData.U, { flight: .14, radius: 240, w: 3.2, h: 3.2, d: 3.2, colors: [[.93,.89,.80],[.88,.84,.76],[.80,.74,.62]] }));
  // the old mosque (the Ottoman-era hall round the Rawdah and the Green Dome) rises first
  const OLD = [[-84, -156], [20, -156], [20, 24], [-84, 24]];
  const oc = [-32, -66];
  const oldMesh = riseMesh([{ ring: OLD, holes: [], bottom: g0 - 3, h: 16.5, delay: 0, seed: .1 }], { night: U.uNight, dur: .7, floor: 5.5, arches: true, glow: .4, rough: .6,
    palette: [[.86,.80,.70],[.86,.80,.70],[.86,.80,.70],[.86,.80,.70],[.86,.80,.70]] });
  G.add(oldMesh);
  G.add(swarm(swarmPieces([{ ring: OLD, bottom: g0 - 3, h: 16.5, delay: 0 }], MOBILE ? 1500 : 4000, .7, 5.5), oldMesh.userData.U, { flight: .16, radius: 150, w: 2.4, h: 2.4, d: 2.4, colors: [[.86,.80,.70],[.80,.74,.62],[.74,.68,.58]] }));
  // minarets from the map (104 m on the expansions, 70 m on the old mosque)
  const mU = { uReveal: { value: -1 }, uNight: U.uNight }, mUo = { uReveal: { value: -1 }, uNight: U.uNight }, minarets = [], oldMinarets = [];
  for(const s of sp('مئذنة')){
    const [x, z] = centroid(s.ext); const b = bbox(s.ext); const w = Math.min(7, Math.max(4.5, Math.min(b[2] - b[0], b[3] - b[1]) * .95));
    const old = (s.h || 70) < 90 && x > -110 && x < 50 && z > -190 && z < 60;
    const m = buildMinaret(x, z, g0 - 2, s.h || 70, w, old ? mUo : mU, 0xe8dfcc); G.add(m); (old ? oldMinarets : minarets).push(m);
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
  const ct = { buildings: city.items.length, floors: city.floors + 3 * 3 };
  CITY.madinah = { meta, G, ground, cityMesh, mosqueMesh, oldMesh, oldMinarets, mUo, oc, minarets, mU, dU, green, white, umb, mc: [mc[0], g0, mc[1]], counts: ct,
    nCity: city.items.length, delays: city.items.map(i => i.delay).sort((a, b) => a - b) };
  return CITY.madinah;
}

/* ---------------- timeline ---------------- */
// Makkah: map, land, the Kaaba first, the Haram round it, the city, then Abraj Al Bait, Isha.
// Madinah: map, land, the old mosque with the Green Dome, the expansions, the city, the umbrellas, night.
const SW = 61.25;              // switch to Madinah
const MD = t => SW + t;        // Madinah-relative time
const END = MD(42);
const CH = [ // chapters: [start, end, city, key]
  [0, 4, 'makkah', 'map'], [4, 9, 'makkah', 'land'], [9, 16, 'makkah', 'kaaba'], [16, 23, 'makkah', 'haram'], [23, 31, 'makkah', 'city'],
  [31, 41, 'makkah', 'tower'], [41, 54, 'makkah', 'tawaf'], [54, SW, 'makkah', 'isha'],
  [SW, MD(4.75), 'madinah', 'map'], [MD(4.75), MD(8.75), 'madinah', 'land'], [MD(8.75), MD(15.5), 'madinah', 'old'], [MD(15.5), MD(22.5), 'madinah', 'nabawi'],
  [MD(22.5), MD(29), 'madinah', 'city'], [MD(29), MD(33.5), 'madinah', 'umbrellas'], [MD(33.5), END, 'madinah', 'night'],
];
// the map journey: an opening over Arabia, and the road between the two cities
const G1 = 6.5, TR = 9.5, END_R = END + G1 + TR;
const toInt = T => T < G1 ? 0 : T < SW + G1 ? T - G1 : T < SW + G1 + TR ? SW : T - G1 - TR;
const toReal = i => i <= 0 ? 0 : i < SW ? i + G1 : i + G1 + TR;
let GEO = null, geoOn = false, geoPhase = '', realT = 0;
function geoFrame(T){
  if(!GEO) return;
  let g = null;
  if(T < G1){ g = introView(T, G1); geoPhase = T > 2.6 ? 'where' : ''; }
  else if(T >= SW + G1 && T < SW + G1 + TR){ g = travelView(T - SW - G1, TR); geoPhase = 'travel'; }
  else geoPhase = '';
  geoOn = !!g && g.op > 0;
  document.body.classList.toggle('geo', geoOn);
  if(g) GEO.draw(g.v, { lang, route: g.route || 0, pin: g.pin, pin2: g.pin2, op: g.op }); else $('#geo').style.opacity = 0;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let KEYS = [];
function makeKeys(){
  const M = CITY.makkah, D = CITY.madinah, tc = M.tc, kc = M.kaaba.center, cl = M.clocks ? M.clocks.userData.c : [tc[0], tc[2]], mc = D.mc, gd = D.green.userData.xz, gy = D.mc[1] + 13, oc = D.oc;
  const orbit = (t0, t1, c, r, h, a0, a1, tgtY, n = 4) => { const out = []; for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; out.push([t0 + (t1 - t0) * i / n, V(c[0] + Math.cos(a) * r, h, c[1] + Math.sin(a) * r), V(c[0], tgtY, c[1])]); } return out; };
  KEYS = [
    [0, V(0, 7400, 1), V(0, 0, 0)],
    [4, V(0, 7000, 1), V(0, 0, 0)],
    [8, V(1500, 1900, 2300), V(0, 0, 40)],
    [9.6, V(kc[0] + 75, 50, kc[1] + 85), V(kc[0], 6, kc[1])],
    ...orbit(10, 15.6, kc, 58, 30, .85, -.55, 6, 6),
    [17.4, V(320, 260, 420), V(0, 10, 40)],
    ...orbit(18, 23, [0, 30], 600, 470, .95, .45, 0),
    [26.5, V(1700, 1400, 2200), V(0, 0, 120)],
    [31, V(1150, 820, 1450), V(0, 0, 160)],
    [32.6, V(tc[0] + 430, 150, tc[2] + 370), V(tc[0], 170, tc[2])],
    [36.2, V(tc[0] + 390, 430, tc[2] + 390), V(tc[0], 430, tc[2])],
    [38.2, V(tc[0] + 300, tc[1] + 430, tc[2] + 250), V(cl[0], tc[1] + 447, cl[1])],
    // up the tower: past the clock to the crescent
    [39.6, V(cl[0] + 190, tc[1] + 480, cl[1] + 170), V(cl[0], tc[1] + 470, cl[1])],
    [41, V(cl[0] + 70, tc[1] + 618, cl[1] + 56), V(cl[0], tc[1] + 590, cl[1])],
    [41.01, V(cl[0] + 70, tc[1] + 618, cl[1] + 56), V(cl[0], tc[1] + 590, cl[1])],
    [SW, V(kc[0], 3, kc[1] - 46), V(cl[0], tc[1] + 205, cl[1])],
    [SW + .01, V(mc[0], 7400, mc[2] + 1), V(mc[0], 0, mc[2])],
    [MD(4.75), V(mc[0], 7000, mc[2] + 1), V(mc[0], 0, mc[2])],
    [MD(8.2), V(oc[0] + 700, 900, oc[1] + 1000), V(oc[0], 0, oc[1])],
    [MD(9.4), V(oc[0] + 170, 120, oc[1] + 230), V(oc[0], 8, oc[1])],
    ...orbit(MD(9.6), MD(12.5), [oc[0], oc[1]], 260, 140, .95, .55, 8, 3),
    [MD(13.5), V(gd[0] + 60, gy + 40, gd[1] + 75), V(gd[0], gy + 10, gd[1])],
    [MD(15.4), V(gd[0] - 30, gy + 38, gd[1] + 85), V(gd[0], gy + 10, gd[1])],
    [MD(17), V(mc[0] + 520, 330, mc[2] + 620), V(mc[0], 0, mc[2])],
    ...orbit(MD(17.4), MD(22.5), [mc[0], mc[2]], 600, 330, .9, .35, 0),
    [MD(26), V(mc[0] + 1800, 1500, mc[2] + 2400), V(mc[0], 0, mc[2])],
    [MD(29), V(mc[0] + 900, 600, mc[2] + 1100), V(mc[0], 0, mc[2])],
    [MD(31), V(mc[0] + 380, 180, mc[2] + 440), V(mc[0], 10, mc[2])],
    [MD(33.5), V(mc[0] + 260, 200, mc[2] - 420), V(mc[0], 10, mc[2])],
    [MD(37.5), V(mc[0] + 380, 520, mc[2] + 560), V(mc[0], 0, mc[2])],
    [END, V(mc[0] + 620, 820, mc[2] + 900), V(mc[0], 0, mc[2])],
  ];
}
// the dive from the crescent, seven-times-blessed circling (shown as one and a half rounds), and the stop facing the tower
const TW = { dive: [41, 44.4], orbit: [44.4, 52.4], stop: [52.4, 54.2] };
let camFov = 40;
function camAt(t){
  camFov = 40;
  const M = CITY.makkah;
  if(M && t >= TW.dive[0] && t < SW){
    const kc = M.kaaba.center, tc = M.tc, cl = M.clocks ? M.clocks.userData.c : [tc[0], tc[2]];
    const R0 = 30, H0 = 7, a0 = Math.atan2(-(cl[1] - kc[1]), cl[0] - kc[0]);   // start on the tower's side
    const a1 = -Math.PI / 2 + 2 * Math.PI + Math.PI;                         // end on the north side, facing south to the tower
    const orb = a => V(kc[0] + Math.cos(a) * R0, H0, kc[1] - Math.sin(a) * R0);
    const kT = V(kc[0], 7, kc[1]);
    const stopP = V(kc[0], 3, kc[1] - 46), stopT = V(cl[0], tc[1] + 205, cl[1]);
    if(t < TW.dive[1]){
      const s = ease(k(t, TW.dive[0], TW.dive[1])), top = V(cl[0] + 70, tc[1] + 618, cl[1] + 56), end = orb(a0);
      // a high arc: drop fast, then swing in low over the mataf
      const p = top.clone().lerp(end, s); p.y = THREE.MathUtils.lerp(top.y, end.y, 1 - Math.pow(1 - s, 1.35));
      const tg = V(cl[0], tc[1] + 590, cl[1]).lerp(kT, 1 - Math.pow(1 - Math.min(1, s * 1.15), 3));
      return [p, tg];
    }
    if(t < TW.orbit[1]){
      const s = k(t, TW.orbit[0], TW.orbit[1]), sm = s * s * (3 - 2 * s) * .35 + s * .65;   // steady walk, gentle start and end
      const a = THREE.MathUtils.lerp(a0, a1, sm);
      const p = orb(a); p.y = H0 - Math.sin(s * Math.PI) * 2.5;
      return [p, kT.clone()];
    }
    const s = ease(k(t, TW.stop[0], TW.stop[1]));
    const p = orb(a1).lerp(stopP, s), tg = kT.clone().lerp(stopT, s);
    camFov = 40 + s * 24;
    if(t >= TW.stop[1]){ const d = ease(k(t, 54.2, SW)); p.z -= d * 10; p.y += d * 1.5; }
    return [p, tg];
  }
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
const DAY = { top: new THREE.Color(0x3f6fb6), bot: new THREE.Color(0xdcdcd6), sun: new THREE.Color(1, .9, .72), ground: 0x9a8a72 };
const DUSK = { top: new THREE.Color(0x24396a), bot: new THREE.Color(0xeaa98a), sun: new THREE.Color(1, .55, .35), ground: 0x4a4048 };
const NIGHT = { top: new THREE.Color(0x0a1430), bot: new THREE.Color(0x4a4262), sun: new THREE.Color(.5, .3, .35), ground: 0x15161f };
let ENV = null;
const PAPER = new THREE.Color(0xede6d6);
const HW = new THREE.Color(0xfff4e2), HN = new THREE.Color(0x6a7cae), GW = new THREE.Color(0x8a7a64), GN = new THREE.Color(0x1d2236);
function sky3(n, map){
  const a = n < .5 ? DAY : DUSK, b = n < .5 ? DUSK : NIGHT, s = n < .5 ? n * 2 : (n - .5) * 2;
  const top = a.top.clone().lerp(b.top, s), bot = a.bot.clone().lerp(b.bot, s);
  top.lerp(PAPER, map); bot.lerp(PAPER, map);
  skyU.top.value.copy(top); skyU.bot.value.copy(bot); scene.fog.color.copy(bot);
  skyU.sunCol.value.copy(a.sun).lerp(b.sun, s); skyU.cloud.value = (1 - map) * (1 - n * .5);
  skyU.sunDir.value.set(-.55, .62 - n * .58, .35).normalize();
  if(ENV){ scene.environment = n < .3 ? ENV.day : n < .75 ? ENV.dusk : ENV.night; scene.environmentIntensity = (1 - map) * (n < .75 ? .5 : .55); }
}
let state = {};
function evaluate(t){
  const city = t < SW ? 'makkah' : 'madinah'; setCity(city);
  const M = CITY.makkah, D = CITY.madinah;
  let map, land, night, cityP;
  if(city === 'makkah'){
    map = 1 - k(t, 4, 6.5); land = ease(k(t, 4.8, 9)); night = ease(k(t, 53.6, 58.6));
    const kp = k(t, 9.6, 15.4); M.kaaba.set(kp);
    U.uTawaf.value = k(t, 14.4, 16); M.tawaf.visible = U.uTawaf.value > 0; M.pilgrims.visible = M.tawaf.visible;
    const hp = k(t, 17.4, 21.5) * 1.3; M.haramMesh.userData.U.uT.value = hp;
    const mr = k(t, 19.8, 23); M.mU.uReveal.value = mr <= 0 ? -1 : mr * 112; M.minarets.forEach(m => m.visible = mr > 0);
    cityP = k(t, 23, 30.5) * 1.06; M.cityMesh.userData.U.uT.value = cityP;
    // Abraj Al Bait: assembled part by part under a gold scanline, then the clocks and the beams come on
    const tp = k(t, 31.3, 38) * 1.02; const PU = M.partMesh.userData.U; PU.uT.value = tp;
    PU.uScanY.value = M.tc[1] + clamp(tp / .9) * 610; PU.uScanOn.value = tp > 0 && tp < 1.01 ? 1 : 0;
    const cl = k(t, 37.6, 39); if(M.clocks){ M.clocks.visible = cl > 0; M.clocks.userData.mat.emissiveIntensity = .05 + cl * .9 * (1 - k(t, 39, 40.5) * .5) + night * .5; M.clocks.scale.setScalar(1);
      const gl = M.clocks.userData.glow; gl[0].emissiveIntensity = .1 + cl * .5 + night * 1.4; gl[1].emissiveIntensity = .05 + cl * .4 + night * 1.6; gl[2].emissiveIntensity = .05 + night * .9; }
    const bm = k(t, 38.6, 40) * (1 - k(t, SW - 2.5, SW - .8)); M.beams.visible = bm > 0; M.beams.userData.mat.opacity = bm * (.35 + night * .4);
    state.counter = t < 16 ? { mode: 'kaaba', v: Math.round(clamp(kp / .62) * M.kaaba.stones), of: M.kaaba.stones }
      : t < 23 ? { mode: 'floors', v: Math.min(1, hp) * 4 * 3 + mr * M.minarets.length * 8, of: 4 * 3 + M.minarets.length * 8 }
      : t < 31 ? { mode: 'buildings', v: cnt(M.delays, cityP), of: M.nCity }
      : t < 41 ? { mode: 'tower', v: cnt(M.partDelays, tp), of: M.nParts }
      : { mode: 'tawaf', v: t < 44.4 ? 0 : Math.min(7, 1 + Math.floor(k(t, 44.4, 52.4) * 7)), of: 7 };
  } else {
    const tt = t - SW;
    map = 1 - k(tt, 4.75, 7.25); land = ease(k(tt, 5.25, 8.75)); night = ease(k(tt, 33.5, 38));
    const op = k(tt, 9.4, 12.6) * 1.3; D.oldMesh.userData.U.uT.value = op;
    const omr = k(tt, 11.5, 14); D.mUo.uReveal.value = omr <= 0 ? -1 : omr * 80; D.oldMinarets.forEach(m => m.visible = omr > 0);
    const dr = k(tt, 12.6, 15.2); D.dU.uReveal.value = dr <= 0 ? -1 : dr * D.green.userData.top;
    D.green.visible = dr > 0; if(D.white) D.white.visible = dr > 0;
    const np = k(tt, 16.2, 20) * 1.3; D.mosqueMesh.userData.U.uT.value = np;
    const mr = k(tt, 18.5, 22.3); D.mU.uReveal.value = mr <= 0 ? -1 : mr * 115; D.minarets.forEach(m => m.visible = mr > 0);
    cityP = k(tt, 22.5, 28.8) * 1.06; D.cityMesh.userData.U.uT.value = cityP;
    const up = k(tt, 29.6, 33.3); D.umb.set(up); D.umb.group.visible = up > 0; D.umb.group.userData.canMat.emissiveIntensity = night * .16;
    state.counter = tt < 15.5 ? { mode: 'old', v: Math.min(1, op) * 3 + omr * 4 * 8 + dr * 10, of: 3 + 32 + 10 }
      : tt < 22.5 ? { mode: 'floors2', v: Math.min(1, np) * 3 + mr * D.minarets.length * 8, of: 3 + D.minarets.length * 8 }
      : tt < 29 ? { mode: 'buildings', v: cnt(D.delays, cityP), of: D.nCity }
      : { mode: 'umbrellas', v: Math.round(up * D.umb.count), of: D.umb.count };
  }
  U.uMap.value = map; U.uLand.value = land; U.uNight.value = night; U.uSat.value = ease(clamp(land * 1.25 - .15));
  // light and sky
  sky3(night, map);
  hemi.intensity = (.5 + night * .25) * (1 - map * .2) + map * .5; hemi.color.copy(HW).lerp(HN, night); hemi.groundColor.copy(GW).lerp(GN, night);
  sun.intensity = 2.5 * (1 - night) * (1 - map); sun.color.setHSL(.08, .6, .85 - night * .2);
  renderer.toneMappingExposure = .92 - night * .05;
  bloom.strength = .1 + night * .42; bloom.threshold = .93 - night * .15;
  scene.fog.near = 1800 + map * 20000; scene.fog.far = 11000 + map * 40000;
  // HUD
  const ch = CH.find(c => t >= c[0] && t < c[1]) || CH[CH.length - 1];
  state.ch = ch; state.t = t; state.city = city;
  // fade between cities
  const f = t < SW ? k(t, SW - 1.3, SW) : 1 - k(t, SW, SW + 1.3);
  $('#fade').style.opacity = f.toFixed(3);
  $('#fadeTxt').style.opacity = 0;
  $('#final').classList.toggle('on', t > END - 4.5);
  $('#intro').style.opacity = (1 - k(realT, 2.4, 3.2)).toFixed(3); document.body.classList.toggle('intro', realT < 2.9);
}

/* ---------------- HUD ---------------- */
const STEPS = { makkah: ['land', 'kaaba', 'haram', 'city', 'tower', 'tawaf', 'isha'], madinah: ['land', 'old', 'nabawi', 'city', 'umbrellas', 'night'] };
let hudKey = '';
function hud(){
  const T = TXT[lang], s = state, ch = s.ch; if(!ch) return;
  const key = lang + s.city + ch[3] + geoPhase;
  if(key !== hudKey){
    hudKey = key;
    $('#pCity').textContent = T.city[s.city]; $('#pRegion').textContent = T.region;
    const ul = $('#steps'); ul.textContent = '';
    const idx = STEPS[s.city].indexOf(ch[3] === 'map' ? 'land' : ch[3]);
    STEPS[s.city].forEach((st, i) => { const li = document.createElement('li'); li.textContent = T.steps[st];
      li.className = i < idx ? 'done' : i === idx ? 'now' : ''; li.dataset.st = st; li.onclick = () => jumpTo(s.city, st); ul.appendChild(li); });
    const cap = (geoPhase ? T.cap['geo.' + geoPhase] : T.cap[s.city + '.' + ch[3]]) || ['', ''];
    const C = s.city === 'makkah' ? CITY.makkah : CITY.madinah;
    const sub = cap[1].replace('{N}', fmt(C.nCity)).replace('{P}', fmt(CITY.makkah.nParts)).replace('{S}', fmt(CITY.makkah.kaaba.stones)).replace('{U}', fmt(CITY.madinah.umb.count));
    $('#capT').textContent = cap[0]; $('#capS').textContent = sub;
    const cp = $('#cap'); cp.classList.remove('in'); void cp.offsetWidth; cp.classList.add('in');
    $('#foot b').textContent = T.foot[s.city];
  }
  const c = s.counter; if(c){ $('#cLab').textContent = T.counter[c.mode]; $('#cVal').textContent = c.pct ? Math.round(c.v) + '%' : fmt(c.v); $('#cOf').textContent = c.pct ? '' : T.of + ' ' + fmt(c.of); }
  $('#bar i').style.width = (realT / END_R * 100).toFixed(2) + '%';
}
function fillFinal(){
  const T = TXT[lang], M = CITY.makkah, D = CITY.madinah;
  const b = M.counts.buildings + D.counts.buildings, fl = M.counts.floors + D.counts.floors;
  const parts = fl + M.kaaba.stones + M.nParts + D.umb.count + (M.minarets.length + D.minarets.length + D.oldMinarets.length) * 9;
  $('#fTot').textContent = fmt(parts); $('#fTotL').textContent = T.final.parts;
  const cells = [[b, T.final.buildings], [fl, T.final.floors], [M.kaaba.stones, T.final.stones], [M.minarets.length + D.minarets.length + D.oldMinarets.length, T.final.minarets], [D.umb.count, T.final.umbrellas]];
  $('#fGrid').innerHTML = cells.map(([v, l]) => `<div><b>${fmt(v)}</b><small>${l}</small></div>`).join('');
}
function applyLang(){
  const T = TXT[lang]; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'ع'; $('#fIdea').textContent = T.idea;
  $('#exploreBtn').textContent = explore ? T.ui.story : T.ui.explore;
  { const [a, ...rest] = T.credit.split(' · '), c = $('#credit'), m = document.createElement('span'); m.className = 'more'; m.textContent = ' · ' + rest.join(' · '); c.textContent = a; c.append(m); } /* phones show the first part, the map credit */
  $('#fadeT').textContent = T.fade[0]; $('#fadeS').textContent = T.fade[1];
  $('#loadT').textContent = T.loading; $('#introS').textContent = T.intro; $('#hint span').textContent = T.ui.hint;
  hudKey = ''; if(CITY.madinah) fillFinal(); hud();
}

/* ---------------- playback ---------------- */
let rt = parseFloat(qs.get('t') || '0'), playing = !qs.has('pause'), explore = false, last = performance.now();
function jumpTo(city, st){
  const c = CH.find(c => c[2] === city && c[3] === st); if(!c) return;
  rt = toReal(c[0]) + .01; if(explore) toggleExplore(false); playing = true; setPlayIcon();
}
function setPlayIcon(){ $('#playBtn').textContent = playing ? '❚❚' : '►'; $('#playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
function toggleExplore(on){
  explore = on ?? !explore; controls.enabled = explore; document.body.classList.toggle('explore', explore);
  if(explore){ playing = false; const [, tg] = camAt(toInt(rt)); controls.target.copy(tg); }
  setPlayIcon(); applyLang();
}
$('#playBtn').onclick = () => { if(explore) toggleExplore(false); if(rt >= END_R) rt = 0; playing = !playing; setPlayIcon(); };
$('#restartBtn').onclick = () => { if(explore) toggleExplore(false); rt = 0; playing = true; setPlayIcon(); };
$('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('haramain-lang', lang); applyLang(); };
$('#exploreBtn').onclick = () => toggleExplore();
$('#cityBtn').onclick = () => { rt = state.city === 'makkah' ? SW + G1 + .01 : 0.01; if(explore) toggleExplore(false); playing = true; setPlayIcon(); };
$('#bar').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width; if(lang === 'ar') x = x; rt = clamp(x) * END_R; if(explore) toggleExplore(false); };
canvas.addEventListener('pointerdown', () => { if(!explore && state.t > 1 && !geoOn) toggleExplore(true); });
addEventListener('keydown', e => { if(e.key === ' '){ e.preventDefault(); $('#playBtn').click(); } });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

function frame(now){
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if(playing){ rt += dt; if(rt >= END_R){ rt = END_R; playing = false; setPlayIcon(); } }
  U.uTime.value += dt; skyU.uTime.value = U.uTime.value;
  const t = toInt(rt); realT = rt;
  evaluate(t); geoFrame(rt);
  if(explore){ controls.update(); }
  else { const [p, tg] = camAt(t);
    // keep the portrait framing honest: pull back a little on narrow screens
    if(camera.aspect < .8 && !(t >= TW.dive[0] && t < SW)){ p.sub(tg).multiplyScalar(1 + (.8 - camera.aspect) * .9).add(tg); }
    if(camera.fov !== camFov){ camera.fov = camFov; }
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
    ENV = { day: envFrom(DAY), dusk: envFrom(DUSK), night: envFrom(NIGHT) };
    await buildMakkah(); $('#loadP').style.width = '55%';
    await buildMadinah(); $('#loadP').style.width = '100%';
  } catch(e){ console.error(e); $('#loadT').textContent = 'Could not load the map data.'; return; }
  scene.add(CITY.makkah.G, CITY.madinah.G);
  GEO = createGeo($('#geo'), await (await fetch('data/region.json')).json());
  makeKeys(); fillFinal(); applyLang(); setPlayIcon();
  renderer.compile(scene, camera);
  document.body.classList.add('ready');
  last = performance.now(); requestAnimationFrame(frame);
  window.__haramain = { setT: v => { rt = v; }, pause: () => { playing = false; } };
})();
