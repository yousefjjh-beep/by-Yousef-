import * as THREE from '../lib/three.module.min.js';
import { build, planes } from './model.js';
import { EffectComposer } from '../lib/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/postprocessing/OutputPass.js';

// ---------- copy ----------
const STAGES = [
  { a: 0.00, b: 0.07, d: [0, 5], en: ['The plot', 'A walled plot in Wadi Safar', 'The house is set out on the ground first: a square of 18 metres a side, four wings around an open court.', [['Plot', '50 × 34 m'], ['House', '18 × 18 m']]], ar: ['الأرض', 'أرض مسوّرة في وادي صفار', 'يبدأ البيت خطوطاً على الأرض: مربع ضلعه ١٨ متراً، أربعة أجنحة حول فناء مفتوح.', [['الأرض', '٥٠ × ٣٤ م'], ['البيت', '١٨ × ١٨ م']]] },
  { a: 0.07, b: 0.19, d: [5, 45], en: ['Foundations', 'Footings, ground beams, one pour', 'Footings and ground beams follow the four wings. The ground slab is cast across them in a single pour.', [['Wings', '4'], ['Court', '7 × 7 m']]], ar: ['القواعد', 'قواعد وميدات وصبّة واحدة', 'القواعد والميدات تتبع الأجنحة الأربعة، ثم تُصبّ بلاطة الأرضية فوقها صبّة واحدة.', [['الأجنحة', '٤'], ['الفناء', '٧ × ٧ م']]] },
  { a: 0.19, b: 0.34, d: [45, 125], en: ['The frame', 'Columns, beams and roof slabs', 'Scaffold goes up, then the concrete frame. Three wings stop at 4.3 metres; the living room block carries on to 6.3.', [['Wings', '4.3 m'], ['Living room', '6.3 m']]], ar: ['الهيكل', 'أعمدة وجسور وأسقف', 'ترتفع السقالات ثم الهيكل الخرساني. ثلاثة أجنحة تقف عند ٤٫٣ متر، وكتلة الصالة تكمل إلى ٦٫٣ متر.', [['الأجنحة', '٤٫٣ م'], ['الصالة', '٦٫٣ م']]] },
  { a: 0.34, b: 0.48, d: [125, 180], en: ['Blockwork', 'The walls close the wings', 'Block walls fill the frame. The big openings stay open: 4.6 metres from the living room to the court, 3.2 metres from the dining room to the pool.', [['To the court', '4.6 m'], ['To the pool', '3.2 m']]], ar: ['البلوك', 'الجدران تغلق الأجنحة', 'جدران البلوك تملأ الهيكل، وتبقى الفتحات الكبيرة مفتوحة: ٤٫٦ متر من الصالة إلى الفناء، و٣٫٢ متر من الطعام إلى المسبح.', [['إلى الفناء', '٤٫٦ م'], ['إلى المسبح', '٣٫٢ م']]] },
  { a: 0.48, b: 0.62, d: [180, 235], en: ['Render', 'Sand outside, cream inside', 'A smooth sand render wraps the block. Parapets and rounded copings finish the roof line, then the scaffold comes down.', [['Outside', 'Sand render'], ['Inside', 'Cream plaster']]], ar: ['اللياسة', 'رملي من الخارج وكريمي من الداخل', 'لياسة رملية ناعمة تكسو البلوك. الدروات وحوافها المدوّرة تُنهي خط السطح، ثم تُفكّ السقالات.', [['الخارج', 'لياسة رملية'], ['الداخل', 'لياسة كريمية']]] },
  { a: 0.62, b: 0.80, d: [235, 315], en: ['Finishes', 'Stone, oak, bronze and palms', 'Travertine in the court, limestone floors, fluted oak, slim bronze frames. Outside, the pool is filled and the date palms go in.', [['Court', 'Travertine'], ['Pool', '4 × 10 m']]], ar: ['التشطيب', 'حجر وبلّوط وبرونز ونخيل', 'ترافرتين في الفناء، أرضيات حجر جيري، بلّوط مضلّع وإطارات برونزية نحيلة. وفي الخارج يُملأ المسبح ويُغرس النخيل.', [['الفناء', 'ترافرتين'], ['المسبح', '٤ × ١٠ م']]] },
  { a: 0.80, b: 0.92, d: [315, 320], en: ['Handover', 'The lights come on', 'From the first line on the ground to the key: the whole house in numbers.', []], ar: ['التسليم', 'تُضاء الأنوار', 'من أول خط على الأرض إلى المفتاح: البيت كله بالأرقام.', []] },
  { a: 0.92, b: 1.01, d: [320, 320], en: ['Welcome', 'One oak door, 1.56 metres wide', 'The front door is on the west side. It opens into the entry hall.', []], ar: ['أهلاً', 'درفة بلّوط واحدة بعرض ١٫٥٦ متر', 'الباب الرئيسي في الجهة الغربية، ويفتح على بهو المدخل.', []] },
];
const UI = {
  en: { name: 'Bayt Safar', sub: 'A court house in Wadi Safar', lang: 'ع', walk: 'Walk the house', day: 'Day', of: 'of 8', hint: 'Scroll to build', note: 'The 320-day programme is illustrative, not a contract schedule.',
    stats: [['320', 'days on site'], ['230 m²', 'indoors, one level'], ['7 × 7 m', 'open court'], ['5.2 m', 'living room ceiling'], ['10 m', 'pool']],
    w: ['Welcome to Bayt Safar', 'The house is finished. Come in through the front door and walk it room by room, at eye height.', [['Entry hall', '4.6 × 7.0 m'], ['Living room', '11.9 × 4.6 m'], ['Court', '7 × 7 m']], 'Walk the house', 'See the master plan', 'Built by Yousef. A design study; the build stages are a 3D model, not site photographs. The idea is inspired by the work of AIパースおじさん, uncle_render on X.'] },
  ar: { name: 'بيت صفار', sub: 'بيت بفناء في وادي صفار', lang: 'EN', walk: 'تجوّل في البيت', day: 'اليوم', of: 'من ٨', hint: 'مرّر للأسفل ليُبنى البيت', note: 'برنامج الـ٣٢٠ يوماً توضيحي وليس جدولاً تعاقدياً.',
    stats: [['٣٢٠', 'يوماً في الموقع'], ['٢٣٠ م²', 'مساحة داخلية، دور واحد'], ['٧ × ٧ م', 'فناء مفتوح'], ['٥٫٢ م', 'ارتفاع سقف الصالة'], ['١٠ م', 'طول المسبح']],
    w: ['أهلاً بك في بيت صفار', 'اكتمل البيت. ادخل من الباب الرئيسي وتجوّل فيه غرفة غرفة، على مستوى النظر.', [['بهو المدخل', '٤٫٦ × ٧٫٠ م'], ['الصالة', '١١٫٩ × ٤٫٦ م'], ['الفناء', '٧ × ٧ م']], 'تجوّل في البيت', 'شاهد المخطط العام', 'من أعمال يوسف. دراسة تصميمية؛ مراحل البناء نموذج ثلاثي الأبعاد وليست صوراً من الموقع. الفكرة مستوحاة من أعمال ⁦AIパースおじさん⁩، حساب ⁦uncle_render⁩ على منصة X.'] },
};
const $ = s => document.querySelector(s);
let lang = (navigator.language || 'en').startsWith('ar') ? 'ar' : 'en';
try { lang = localStorage.getItem('bs-lang') || lang; } catch (e) {}
const digits = n => lang === 'ar' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
let shown = -1;
function paintUI() {
  const u = UI[lang]; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#t-name').textContent = u.name; $('#t-sub').textContent = u.sub; $('#lang').textContent = u.lang; $('#walkTop').textContent = u.walk;
  $('#day span').textContent = u.day; $('#hint').textContent = u.hint; $('#note').textContent = u.note;
  $('#stats').innerHTML = u.stats.map(s => `<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
  $('#rail').innerHTML = STAGES.map((s, i) => `<button data-i="${i}"><span>${s[lang][0]}</span></button>`).join('');
  const w = u.w; $('#welcome h3').textContent = w[0]; $('#welcome p').textContent = w[1]; $('#welcome ul').innerHTML = w[2].map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('');
  $('#welcome .go').textContent = w[3]; $('#welcome .go2').textContent = w[4]; $('#welcome small').textContent = w[5];
  shown = -1; lastDay = -1;
}
function paintStage(i) {
  const s = STAGES[i][lang], el = $('#stage');
  el.classList.add('sw');
  setTimeout(() => {
    el.querySelector('.n').textContent = `${digits('0' + (i + 1))} ${UI[lang].of}`; el.querySelector('h1').textContent = s[0]; el.querySelector('h2').textContent = s[1]; el.querySelector('p').textContent = s[2];
    el.querySelector('dl').innerHTML = s[3].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join(''); el.querySelector('dl').style.display = s[3].length ? '' : 'none';
    el.classList.remove('sw');
  }, shown === -1 ? 0 : 260);
  document.querySelectorAll('#rail button').forEach((b, k) => b.classList.toggle('on', k === i));
  document.body.classList.toggle('night', i === 6); document.body.classList.toggle('end', i === 7);
  $('#stats').classList.toggle('on', i === 6); $('#note').classList.toggle('on', i === 6);
}
const go = id => { try { parent.postMessage({ go: id }, '*'); } catch (e) {} if (parent === window) location.href = '../bayt-safar/index.html' + (id.endsWith('plan') ? '#plan' : ''); };
$('#lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('bs-lang', lang); } catch (e) {} paintUI(); };
$('#walkTop').onclick = $('#welcome .go').onclick = () => go('bayt-safar');
$('#welcome .go2').onclick = () => go('bayt-safar-plan');
$('#rail').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = STAGES[+b.dataset.i]; const t = Math.min(1, s.a + (s.b - s.a) * (+b.dataset.i === 7 ? 0.95 : 0.6)); scrollTo({ top: t * (document.documentElement.scrollHeight - innerHeight), behavior: 'smooth' }); };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfd9e2, 130, 520);
const cam = new THREE.PerspectiveCamera(36, 1, 0.3, 1200);
const hemi = new THREE.HemisphereLight(0xf1eee6, 0xd6bb8c, 0.4); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 260 }); sun.target.position.set(5, 0, 9); scene.add(sun, sun.target);
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4f8fd6) }, hor: { value: new THREE.Color(0xcfe0ee) }, sunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() }, sunCol: { value: new THREE.Color(0xfff4e0) }, night: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec3 d; uniform vec3 top, hor, sunDir, sunCol; uniform float night; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); } void main(){ vec3 n = normalize(d); float t = pow(clamp(n.y, 0., 1.), .5); vec3 c = mix(hor, top, t); float s = max(dot(n, sunDir), 0.); c += sunCol * (pow(s, 400.) * 8. + pow(s, 10.) * .3); float st = step(.9987, h(floor(n * 240.))) * night * smoothstep(.04, .3, n.y); c += vec3(st * 1.6); gl_FragColor = vec4(c, 1.); }' });
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat()); sky.frustumCulled = false; scene.add(sky);
{ const es = new THREE.Scene(); { const em = skyMat(); em.uniforms.top.value.set(0xa9c2dc); em.uniforms.hor.value.set(0xe6e2d6); em.uniforms.sunCol.value.set(0xffe9c4); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), em)); } const g = new THREE.Mesh(new THREE.CircleGeometry(50, 24), new THREE.MeshBasicMaterial({ color: 0xd9c49a })); g.rotation.x = -Math.PI / 2; g.position.y = -0.5; es.add(g); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0, 0.1, 200).texture; pm.dispose(); }
const M = build(scene);
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.15, 0.7, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());

const sm = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const back = x => { const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// time of day: [T, sun azimuth, sun elevation, sun colour, sun intensity, hemi, sky top, horizon, environment]
const TOD = [[0, 1.9, 0.45, 0xffeccf, 3.1, 0.5, 0x5f97d6, 0xdfe6ea, 0.5], [0.3, 0.9, 1.0, 0xfff6e6, 3.6, 0.55, 0x4587d4, 0xd6e3ee, 0.55], [0.62, -0.5, 0.75, 0xffefd4, 3.4, 0.52, 0x4f8cd3, 0xd9e3ea, 0.52], [0.76, -1.25, 0.3, 0xffbd7c, 3.0, 0.4, 0x5f86bd, 0xf2c79c, 0.42], [0.83, -1.5, 0.1, 0xff8448, 1.2, 0.24, 0x35447a, 0xe58a58, 0.26], [0.89, -1.6, 0.5, 0x8fa2d6, 0.4, 0.16, 0x070b1c, 0x1b2540, 0.13], [1, -1.6, 0.5, 0x8fa2d6, 0.4, 0.16, 0x070b1c, 0x1b2540, 0.13]];
// camera: [T, target x,y,z, azimuth (0 = from the south), elevation, distance]
const CAM = [[0, 6, 0, 9, -0.95, 0.6, 104], [0.10, 9, 0, 9, -0.45, 0.85, 58], [0.22, 9, 1.5, 9, 0.35, 0.52, 54], [0.36, 9, 2.2, 9, 1.05, 0.34, 50], [0.50, 9, 2.5, 9, 2.25, 0.42, 50], [0.60, 9, 2.6, 9, 4.05, 0.2, 46], [0.69, 9, 1.5, 8.5, 5.3, 1.0, 44], [0.765, 9.4, 1.9, 6.2, 6.40, 0.1, 6.2], [0.80, 9.4, 1.9, 6.2, 6.46, 0.12, 6.0], [0.87, 9, 1, 9, 6.95, 0.55, 56], [0.925, 0, 1.6, 10.5, 4.712, 0.14, 19], [0.96, 0.2, 1.75, 10.48, 4.712, 0.05, 6.5], [1, 0.4, 1.8, 10.48, 4.712, 0.03, 4.4]];
function key(arr, T) { let i = 0; while (i < arr.length - 2 && T > arr[i + 1][0]) i++; const a = arr[i], b = arr[i + 1]; return [a, b, sm(a[0], b[0], T)]; }
const ca = new THREE.Color(), cb = new THREE.Color();
let Tcur = 0, Ttar = 0, time = 0, lastDay = -1, portrait = false;

function life(T, n) {
  // tower crane
  const c = M.crane, up = Math.min(sm(0.165, 0.205, T), 1 - sm(0.565, 0.6, T));
  planes.crane.constant = 32 * up - 0.01; M.groups.crane.visible = up > 0.01;
  c.slew.rotation.y = -0.62 + 0.75 * Math.sin(time * 0.16); c.trolley.position.x = 16 + 6 * Math.sin(time * 0.21 + 1);
  const len = 11.75 + 3.75 * Math.sin(time * 0.3); c.cable.scale.y = len; c.load.position.y = -len - 1.4;
  // concrete mixer
  const p = sm(0.052, 0.085, T) - sm(0.19, 0.22, T), s = p * 100, tr = M.truck; tr.visible = p > 0.002;
  if (s < 80.5) tr.position.set(-24, 0, -70 + s); else tr.position.set(-24 + (s - 80.5), 0, 10.5);
  tr.rotation.y = -Math.PI / 2 * (1 - sm(76, 86, s)); if (s > 76 && s < 86) tr.position.set(-24 + 5.5 * sm(76, 86, s) * (s - 76) / 10, 0, Math.min(10.5, -70 + s));
  M.drum.rotation.x = time * 1.4;
  // people
  for (const w of M.workers) {
    const u = w.userData, k = sm(u.t0, u.t0 + 0.012, T) * (1 - sm(u.t1 - 0.012, u.t1, T)); w.visible = k > 0.02; if (!w.visible) continue;
    const ph = time * u.sp + u.ph, f = 0.5 + 0.5 * Math.sin(ph), dir = Math.cos(ph) > 0 ? 1 : -1;
    w.position.set(u.a[0] + (u.b[0] - u.a[0]) * f, u.a[1] + Math.abs(Math.sin(time * 5 + u.ph)) * 0.03, u.a[2] + (u.b[2] - u.a[2]) * f);
    w.rotation.y = Math.atan2((u.b[0] - u.a[0]) * dir, (u.b[2] - u.a[2]) * dir); w.scale.setScalar(k);
  }
  // traffic
  for (const k of M.cars) {
    const u = k.userData, q = ((time * 8 + u.off) % 340) - 170;
    if (u.road === 'w') { k.position.set(u.dir > 0 ? -22 : -26, -0.03, q * u.dir); k.rotation.y = -u.dir * Math.PI / 2; } else { k.position.set(q * u.dir, -0.03, u.dir > 0 ? 31.2 : 27.8); k.rotation.y = u.dir > 0 ? 0 : Math.PI; }
    u.head.emissiveIntensity = 4 * n; u.tail.emissiveIntensity = 0.3 + 2 * n;
  }
  M.sway.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.9 + i * 1.3) * 0.03; g.rotation.x = Math.cos(time * 0.7 + i) * 0.02; });
}

function update(T) {
  const up = sm(0.19, 0.25, T), down = sm(0.575, 0.625, T);
  M.groups.lines.visible = T > 0.012 && T < 0.165;
  const yard = sm(0.03, 0.055, T) * (1 - sm(0.6, 0.64, T)); M.groups.yard.visible = yard > 0.01; M.groups.yard.scale.set(1, Math.max(0.001, yard), 1);
  planes.found.constant = -1 + 20.5 * sm(0.075, 0.135, T);
  planes.gslab.constant = -1 + 20.5 * sm(0.135, 0.185, T);
  planes.scaf.constant = 7.6 * Math.min(up, 1 - down) - 0.01;
  planes.struct.constant = 6.9 * sm(0.21, 0.29, T) - 0.01;
  planes.slab.constant = -1 + 20.5 * sm(0.29, 0.335, T);
  planes.block.constant = Math.floor(6.5 * sm(0.35, 0.46, T) / 0.2) * 0.2 - 0.01;
  planes.render.constant = 7.4 * sm(0.49, 0.575, T) - 0.01;
  planes.fin.constant = 6.5 * sm(0.63, 0.69, T) - 0.01;
  planes.site.constant = 3.4 * sm(0.655, 0.71, T) - 0.01;
  M.groups.scaf.visible = planes.scaf.constant > 0; M.groups.found.visible = T < 0.5;
  M.rebars.forEach(r => r.visible = T < 0.47); M.ao.material.opacity = 0.6 * sm(0.35, 0.46, T);
  M.trees.forEach((t, i) => { const s = sm(0.68 + i * 0.0035, 0.735 + i * 0.0035, T); t.visible = s > 0.001; t.scale.setScalar(Math.max(0.001, back(s))); });
  const n = sm(0.815, 0.885, T);
  M.lamps.forEach((l, i) => l.intensity = l.userData.base * n);
  M.glass.emissiveIntensity = 0.9 * n; M.glass.opacity = 0.3 + 0.3 * n; M.courtWater.material.emissiveIntensity = 0.8 * n; const sh = 1 + 0.06 * Math.sin(time * 1.7);
  M.poolWater.material.emissiveIntensity = (0.04 + 1.1 * n) * sh; M.npool.emissiveIntensity = (0.04 + 0.9 * n) * sh; M.lantern.material.emissiveIntensity = 4 * n; M.strip.emissiveIntensity = 5 * n; M.shade.emissiveIntensity = 3.2 * n;
  M.nwin[0].emissiveIntensity = 1.9 * n; M.nwin[1].emissiveIntensity = 1.2 * n; M.nwin[2].emissiveIntensity = 0.12 * n; M.lampHead.emissiveIntensity = 6 * n; M.lampPools.opacity = 0.5 * n;
  M.door.rotation.y = 1.3 * sm(0.955, 0.995, T);
  life(T, n);
  // sun and sky
  let [a, b, e] = key(TOD, T);
  const az = a[1] + (b[1] - a[1]) * e, el = a[2] + (b[2] - a[2]) * e, U = sky.material.uniforms;
  U.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  sun.position.copy(U.sunDir.value).multiplyScalar(120).add(sun.target.position);
  sun.color.copy(ca.set(a[3])).lerp(cb.set(b[3]), e); sun.intensity = a[4] + (b[4] - a[4]) * e; hemi.intensity = a[5] + (b[5] - a[5]) * e;
  U.top.value.copy(ca.set(a[6])).lerp(cb.set(b[6]), e); U.hor.value.copy(ca.set(a[7])).lerp(cb.set(b[7]), e); U.sunCol.value.copy(sun.color).multiplyScalar(1 - n); U.night.value = n;
  scene.fog.color.copy(U.hor.value); scene.environmentIntensity = a[8] + (b[8] - a[8]) * e;
  bloom.strength = 0.12 + 0.5 * n;
  // camera
  [a, b, e] = key(CAM, T);
  const L = k => a[k] + (b[k] - a[k]) * e;
  let caz = L(4) + 0.012 * Math.sin(time * 0.25), cel = L(5), cd = L(6) * (portrait && L(6) > 12 ? 1.75 : 1), ty = L(2) - (portrait ? cd * 0.13 : 0);
  cam.position.set(L(1) + Math.sin(caz) * Math.cos(cel) * cd, Math.max(0.6, L(2) + Math.sin(cel) * cd), L(3) + Math.cos(caz) * Math.cos(cel) * cd);
  cam.lookAt(L(1), ty, L(3)); sky.position.copy(cam.position);
  if (!portrait) { const rtl = lang === 'ar' ? -1 : 1, k = -0.13 + 0.31 * sm(0.9, 0.96, T), w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, rtl * k * w, 0, w, h); } else cam.clearViewOffset();
  // lettering
  let i = STAGES.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = 7;
  if (i !== shown) { paintStage(i); shown = i; }
  const s = STAGES[i], day = Math.round(s.d[0] + (s.d[1] - s.d[0]) * Math.min(1, (T - s.a) / (s.b - s.a)));
  if (day !== lastDay) { $('#day b').textContent = digits(String(day).padStart(3, '0')); lastDay = day; }
  $('#hint').style.opacity = T < 0.012 ? 0.85 : 0;
  $('#welcome').classList.toggle('on', T > 0.972); document.body.classList.toggle('wel', T > 0.972);
  if (bloom.enabled) composer.render(); else renderer.render(scene, cam);
}
let quality = 0;
function size() {
  const w = innerWidth, h = innerHeight; portrait = w / h < 0.8;
  const pr = quality ? 1 : Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h);
  cam.aspect = w / h; cam.fov = portrait ? 44 : 36; cam.updateProjectionMatrix();
}
function lower() { // slow device: step the quality down
  quality++; if (quality === 1) { bloom.enabled = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  if (quality === 2) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
  size();
}
addEventListener('resize', size); size(); paintUI();
const readScroll = () => { const m = document.documentElement.scrollHeight - innerHeight; Ttar = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0; };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); Tcur = Ttar;
let prev = performance.now(), acc = 0, frames = 0;
function loop(now) {
  const raw = (now - prev) / 1000, dt = Math.min(0.05, raw); prev = now; time += dt;
  acc += raw; if (++frames === 50) { if (acc / 50 > 0.05 && quality < 2 && !document.hidden) lower(); acc = 0; frames = 0; }
  Tcur += (Ttar - Tcur) * Math.min(1, dt * 4.5); if (Math.abs(Ttar - Tcur) < 0.00005) Tcur = Ttar;
  update(Tcur); requestAnimationFrame(loop);
}
window.__T = (t, tm) => { window.__manual = true; if (tm != null) time = tm; Tcur = Ttar = t; update(t); };
requestAnimationFrame(function start(n) { prev = n; if (!window.__manual) loop(n); });
window.ready = true;
