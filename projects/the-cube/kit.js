// Materials, textures and geometry helpers for The Cube.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Shared uniforms: every material reads these.
export const U = {
  uC: { value: new THREE.Vector2(24, -24) }, // centre the outdoor materials spread from (x, z)
  uR: { value: 0 },                           // how far they have spread, metres
  uI: { value: 0 },                           // how far they have spread inside Store 01, metres from its door
  uL: { value: 0 },                           // the same for the lobby, from its street door
  uJ: { value: 0 },                           // the same for the first floor, from the lift
  uGlow: { value: 0 },                        // room lights seen as warm bounce, for every interior
  uRise: { value: 1 },                        // 1 while the building is still being cut
  uPap: { value: new THREE.Vector3(1.014, 1.014, 1.006) }, uPen: { value: new THREE.Vector3(.07, .075, .085) }, // the sheet and the ink on it, set by the look
  uInk: { value: 0 },                         // marker colours on the drawing while the walls rise
  uPlan: { value: 1 },                        // plan-only lines and lettering
};

const COMMON = `
varying vec3 vW;
uniform vec3 uPap,uPen; uniform vec2 uC; uniform float uR,uI,uRise,uL,uJ,uGlow;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
// distances to the inner faces of Store 01: west, east, south, north
vec4 s1(vec3 w){float y=-w.z;float xw=-4.53+(33.8-y)*.1711,xe=10.75+(33.8-y)*.1712;return vec4(w.x-xw,xe-w.x,y-26.6,33.6-y);}
bool inS1(vec3 w){vec4 d=s1(w);return min(min(d.x,d.y),min(d.z,d.w))>-.06&&w.y<7.6&&w.y>-.02;}
bool inBar(vec3 w){float y=-w.z;return w.y>7.79&&w.y<11.32&&w.x>1.2&&y>-1.24&&y<(w.x>21.35?9.94:4.86)&&w.x<36.8-(y+.4)*.2135;}
bool inLobby(vec3 w){float y=-w.z;return w.x>1.2&&w.x<7.17&&y>-.24&&y<4.84&&w.y>.28&&w.y<7.8;}
bool inShop(vec3 w){float y=-w.z;if(w.y<-.02||w.y>7.52)return false;
  if(y>4.95&&y<33.64)return w.x>-4.56+(33.8-y)*.1711&&w.x<(y>26.65?10.79+(33.8-y)*.1712:y>11.8?12.21+(26.7-y)*.17:14.54+(11.8-y)*.1706);
  return y>-.24&&((y<4.84&&w.x>1.2&&w.x<15.92)||(w.x>21.49&&y<9.84&&w.x<36.68-(y+.4)*.2067));}
float reveal(vec3 w){
  float n=vn(w.xz*1.7+w.y*1.3)*1.1;
  if(inS1(w)){float d=distance(w.xz,vec2(11.7,-29.2))+w.y*.35+n;return smoothstep(uI,uI-.25,d);}
  if(inBar(w)){float d=distance(w.xz,vec2(4.7,-2.3))+n;return smoothstep(uJ,uJ-.25,d);}
  if(inLobby(w)){float d=distance(w.xz,vec2(6.,.4))+n;return smoothstep(uL,uL-.25,d);}
  float d=distance(w.xz,uC)+w.y*.5+n*2.;return smoothstep(uR,uR-.5,d);
}
`;
const PAPER = 'uPap', INK = 'uPen';

export function patch(m, { ink = true, glass = false } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uC: U.uC, uR: U.uR, uI: U.uI, uL: U.uL, uJ: U.uJ, uGlow: U.uGlow, uRise: U.uRise, uInk: U.uInk, uPap: U.uPap, uPen: U.uPen, uSk: { value: new THREE.Vector4(...(m.userData.sk || [1, 1, 1, 0])) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
      #endif
      vW=(modelMatrix*wp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInk; uniform vec4 uSk;\n' + COMMON)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float o=1.; vec3 w0=vW;
        if(inS1(vW)){ vec4 d=max(s1(vW),0.);
          float light=.36+.6*exp(-d.y/6.)+.42*exp(-d.w/3.2)*smoothstep(2.,5.,vW.x);
          if(vW.x<4.&&vW.y<4.1) light*=.62;
          vec3 an=abs(vNormal);
          float c=(1.-.42*exp(-d.x/.35))*(1.-.42*exp(-d.y/.35))*(1.-.42*exp(-d.z/.35))*(1.-.42*exp(-d.w/.35))*(1.-.34*exp(-max(vW.y,0.)/.35))*(1.-.4*exp(-max(7.5-vW.y,0.)/.4));
          o=min(light,1.)*pow(max(c,.05),.62);
        } else if(inBar(w0)){ float y=-vW.z; o=.42+.3*exp(-max(36.6-(y+.4)*.2135-vW.x,0.)/4.)+(vW.x>21.4?.3*exp(-max(9.9-y,0.)/3.):.12*exp(-max(4.8-y,0.)/2.)); o*=(1.-.35*exp(-(vW.y-7.8)/.35))*(1.-.4*exp(-max(11.3-vW.y,0.)/.4));
        } else if(inLobby(w0)){ o=.4*(1.-.35*exp(-max(vW.y-.35,0.)/.35));
        } else { o=mix(.62,1.,1.-exp(-max(vW.y+.02,0.)/.7)); if(vW.y<.02) o=1.; }
        if(uGlow>.001&&(inShop(vW)||inBar(vW))) reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(1.,.70,.42),vec3(1.,.55,.23),clamp(uGlow-.4,0.,1.))*uGlow*(.55+.45*smoothstep(0.,3.5,mod(vW.y,7.8)));
        reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=mix(o,1.,.25); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { float rv=reveal(vW);
        float sh=.93+.07*clamp(dot(normalize(vNormal),normalize(vec3(.3,.8,.5))),-1.,1.);
        vec3 pc=${PAPER}*sh; float sk=uInk*uSk.w; if(uInk>.001){ vec3 fx=dFdx(vW),fy=dFdy(vW),wn=normalize(cross(fx,fy)); float up=abs(wn.y);
          float st=vn(vec2(dot(vW.xz,vec2(1.,1.))*2.6,vW.y*.22)); pc=mix(pc,uSk.rgb*(.9+.2*st),sk);
          float d=(vW.x-vW.z)*1.9+vW.y*2.6,aa=fwidth(d),h=1.-smoothstep(.07,.07+aa,abs(fract(d)-.5)); h*=1.-smoothstep(.35,.9,aa);
          pc=mix(pc,vec3(.07,.075,.085),h*.75*sk*step(up,.4)*step(dot(wn,vec3(.84,0.,.30)),-.05)); }
        ${ink ? `if(!gl_FrontFacing&&uRise>.5) pc=${INK};` : ''}
        float line=4.*rv*(1.-rv);
        gl_FragColor.rgb=mix(mix(pc,gl_FragColor.rgb,rv),${INK},line*.35);
        ${glass ? 'gl_FragColor.a=mix(mix(.10,.94,sk),gl_FragColor.a,rv);' : ''} }`);
  };
  m.customProgramCacheKey = () => 'p' + ink + glass;
  return m;
}

export const penMats = [], pen = { c: 0x14161a };
export function lineMat(plan = false, op = 1) {
  const m = new THREE.LineBasicMaterial({ color: pen.c, transparent: true, opacity: op, fog: false, toneMapped: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uC: U.uC, uR: U.uR, uI: U.uI, uL: U.uL, uJ: U.uJ, uGlow: U.uGlow, uRise: U.uRise, uPlan: U.uPlan, uPap: U.uPap, uPen: U.uPen });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPlan;\n' + COMMON)
      .replace('#include <opaque_fragment>', `diffuseColor.a*=(1.-reveal(vW))${plan ? '*uPlan' : ''}; if(diffuseColor.a<.01) discard;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'l' + plan;
  penMats.push(m); return m;
}

// ---------- textures (procedural, so nothing to license) ----------
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 256, perm = new Float32Array(N * N); for (let i = 0; i < N * N; i++) perm[i] = rnd();
const vn = (x, y, p) => { const X = Math.floor(x), Y = Math.floor(y); let f = x - X, g = y - Y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = (i, j) => perm[(((i % p) + p) % p) + (((j % p) + p) % p) * N]; return (a(X, Y) * (1 - f) + a(X + 1, Y) * f) * (1 - g) + (a(X, Y + 1) * (1 - f) + a(X + 1, Y + 1) * f) * g; };
const fbm = (u, v, p, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(u * p, v * p, p); p *= 2; a *= .5; } return s; };

function tex(size, metres, fn, bump = 2) { // fn(u,v) -> [r,g,b,height] 0..1
  const c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = c.height = n.width = n.height = size;
  const g = c.getContext('2d'), I = g.createImageData(size, size), H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = fn(x / size, y / size), i = y * size + x; I.data[i * 4] = r[0] * 255; I.data[i * 4 + 1] = r[1] * 255; I.data[i * 4 + 2] = r[2] * 255; I.data[i * 4 + 3] = 255; H[i] = r[3]; }
  g.putImageData(I, 0, 0);
  const g2 = n.getContext('2d'), J = g2.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x, dx = (H[y * size + (x + 1) % size] - H[y * size + (x + size - 1) % size]) * bump, dy = (H[((y + 1) % size) * size + x] - H[((y + size - 1) % size) * size + x]) * bump, l = Math.hypot(dx, dy, 1); J.data[i * 4] = (-dx / l * .5 + .5) * 255; J.data[i * 4 + 1] = (dy / l * .5 + .5) * 255; J.data[i * 4 + 2] = (1 / l * .5 + .5) * 255; J.data[i * 4 + 3] = 255; }
  g2.putImageData(J, 0, 0);
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(c, true), normalMap: mk(n, false) };
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function makeMaterials() {
  const S = (t, o = {}, p) => patch(new THREE.MeshStandardMaterial({ ...t, roughness: .85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, envMapIntensity: 1, ...o }), p);
  const brickC = [[.60, .51, .385], [.54, .45, .335], [.65, .56, .435], [.47, .38, .275], [.58, .50, .39], [.51, .44, .345]] // the khaki brick of the sample board;
  const brick = tex(1024, 2.4, (u, v) => { const row = Math.floor(v * 28), f = v * 28 - row, x = u * 7 + (row % 2 ? .5 : 0), k = Math.floor(x), g = x - k, q = (k % 7) * 7 + row * 13;
    const e = Math.min(ss(.0, .035, g) * ss(1, .965, g), ss(.02, .12, f) * ss(.98, .88, f)); const r = perm[q % 4096], n = fbm(u, v, 32, 3);
    const c = mix(brickC[Math.floor(r * 5.99)], [.36, .28, .2], (n - .45) * .8); return [...mix([.27, .225, .175].map(a => a * (.88 + n * .2)), c, e), e * (.75 + r * .25) + n * .35]; }, 3.2);
  const panel = tex(1024, 3, (u, v) => { const row = Math.floor(v * 2), x = u * 2 + row * .5, g = Math.abs((x % 1) - .5) * 2, f = Math.abs((v * 2 % 1) - .5) * 2, id = Math.floor(x) % 2 + row * 2;
    const e = Math.min(ss(1, .988, g), ss(1, .988, f)), n = fbm(u, v, 6, 6), s = vn(u * 96, v * 5, 96) * .6 + vn(u * 48, v * 3 + 7, 48) * .4; let b = .60 + (n - .47) * .2 + (perm[id + 50] - .5) * .05 + (s - .5) * .11;
    const px = (x % 1) - .5, py = (v * 2 % 1) - .5, h = Math.min(Math.hypot(Math.abs(px) - .4, Math.abs(py) - .4)); const hole = ss(.015, .021, h); b *= (.25 + .75 * e) * (.45 + .55 * hole); return [b * 1.06, b * 1.0, b * .915, e * .8 * hole + n * .12]; }, 3);
  const paver = tex(1024, 1.6, (u, v) => { const row = Math.floor(v * 8), f = v * 8 - row, x = u * 4 + (row % 2) * .5, k = Math.floor(x), g = x - k, r = perm[(k % 4) * 31 + row * 57 + 900], e = Math.min(ss(0, .04, g) * ss(1, .96, g), ss(0, .08, f) * ss(1, .92, f)), n = fbm(u, v, 24, 3);
    const c = mix([.50, .475, .435], [.63, .60, .55], r).map(a => a * (.82 + n * .36)); return [...mix([.24, .225, .205], c, e), e * (.8 + r * .2) + n * .2]; }, 2.2);
  const asphalt = tex(1024, 4, (u, v) => { const n = fbm(u, v, 128, 2), m = fbm(u, v, 4, 4), b = .30 + (n - .4) * .1 + (m - .47) * .1; return [b * 1.01, b, b * .98, n]; }, 1.1);
  const sand = tex(1024, 31, (u, v) => { const n = fbm(u, v, 7, 6), m = fbm(u, v, 128, 1), b = .92 + (n - .47) * .2 + (m - .25) * .1; return [.70 * b, .60 * b, .455 * b, m * .6 + n]; }, 1.2);
  const woodF = (a, b, seedv) => (u, v) => { const n = fbm(u * 1, v, 4, 3), g = vn(u * 48 + n * 3, v * 4 + seedv, 48), h = fbm(u, v * .1, 90, 2); return [...mix(a, b, g * .55 + h * .5), g * .4 + h * .3]; };
  const slat = tex(512, .8, woodF([.29, .19, .12], [.47, .325, .215], 3), 1.4), oak = tex(512, 1, woodF([.60, .43, .27], [.76, .58, .39], 9), 1);
  const timber = tex(1024, 1.7, (u, v) => { const n = fbm(u, v, 3, 3), d = v * 11 + Math.sin(u * 6.2832) * .9 + Math.cos(v * 6.2832) * Math.sin(u * 6.2832 + 1) * 1.6 + n * 2.6, l = Math.abs(d - Math.floor(d) - .5) * 2, k = ss(.62, .95, l), h = fbm(u * 1, v, 64, 2), b = .84 + h * .3; return [...mix([.47, .335, .225], [.235, .155, .10], k * .75).map(a => a * b), 1 - k * .8 + h * .2]; }, 1.6); // contour grain, as on the sample board
  const canvas = tex(512, .5, (u, v) => { const w = (Math.sin(u * 402) * Math.sin(v * 402)) * .5 + .5, n = fbm(u, v, 8, 3); return [...[.60, .42, .28].map(a => a * (.86 + w * .1 + n * .16)), w]; }, .6);
  const terr = tex(1024, 1.2, (u, v) => { let m = 9, id = 0; const G = 64, X = Math.floor(u * G), Y = Math.floor(v * G); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (X + i + G) % G, b = (Y + j + G) % G, k = a + b * N, d = Math.hypot(u * G - X - i - perm[k], v * G - Y - j - perm[k + 9999]) / (.5 + perm[k + 5000] * .7); if (d < m) { m = d; id = k; } }
    const c = [[.76, .73, .68], [.62, .56, .50], [.82, .79, .74], [.55, .52, .49], [.71, .63, .54]][Math.floor(perm[id + 300] * 4.99)], e = ss(.46, .40, m), n = fbm(u, v, 16, 3); return [...mix([.73, .705, .665].map(a => a * (.94 + n * .12)), c, e * .75), 0]; }, 0);
  const plank = tex(1024, 2, (u, v) => { const row = Math.floor(v * 12), f = v * 12 - row, o = perm[row * 17 + 3], x = u + o, k = Math.floor(x * 1), g = x - k, r = perm[row * 31 + 700], n = fbm(u, v, 4, 3), q = vn(u * 10 + n * 2 + o * 40, v * 190, 256), e = Math.min(ss(0, .03, f) * ss(1, .97, f), ss(0, .002, g) * ss(1, .998, g)); const c = mix([.50, .35, .22], [.70, .53, .36], r * .55 + q * .4); return [...c.map(a => a * (.35 + .65 * e)), e]; }, 1);
  const hex = tex(1024, 1.5588, (u, v) => { const W = 6, H = 6 * 1.7320508 / 1.7320508, X = u * W, Y = v * W * .8660254 / .8660254; let m = 9, m2 = 9, id = 0; for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const b = Math.floor(Y) + j, a = Math.floor(X) + i, cx = a + (((b % 2) + 2) % 2) * .5, d = Math.hypot(X - cx, (Y - b) * .8660254); if (d < m) { m2 = m; m = d; id = (((a % 6) + 6) % 6) + (((b % 6) + 6) % 6) * 7; } else if (d < m2) m2 = d; }
    const e = ss(.02, .06, m2 - m), n = fbm(u, v, 12, 4), r = perm[id + 1200], b = .64 + r * .09 + (n - .47) * .12; return [...[b, b * .955, b * .885].map(a => a * (.6 + .4 * e)), e]; }, 1.6);
  const plaster = tex(512, 2.5, (u, v) => { const n = fbm(u, v, 5, 5), m = fbm(u, v, 60, 2), b = .80 + (n - .47) * .07 + (m - .4) * .02; return [b, b * .982, b * .95, m * .5 + n]; }, .8);
  const conc = tex(512, 2.5, (u, v) => { const n = fbm(u, v, 5, 5), b = .56 + (n - .47) * .16; return [b, b * .99, b * .97, n]; }, .8);
  const P = (color, o = {}, p) => patch(new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, roughness: .6, ...o }), p);
  const all = {
    brick: S(brick, { roughness: .92 }), panel: S(panel, { roughness: .78 }), paver: S(paver, { roughness: .9 }), asphalt: S(asphalt, { roughness: .95 }),
    slat: S(slat, { roughness: .6 }), oak: S(oak, { roughness: .5 }), canvas: S(canvas, { roughness: .95 }, { ink: false }), timber: S(timber, { roughness: .6 }, { ink: false }), floor: S(terr, { roughness: .28 }), plaster: S(plaster, { roughness: .95 }), conc: S(conc, { roughness: .85 }),
    steel: P(0x1d1e20, { roughness: .45, metalness: .55 }), white: P(0xe9e6df, { roughness: .5 }), paint: P(0xd9d6cc, { roughness: .9 }),
    leather: P(0x74482f, { roughness: .55 }), linen: P(0xb9ad99, { roughness: .95 }), green: P(0x3f5a3a, { roughness: .9 }), marble: P(0xe4e0d8, { roughness: .18 }), brass: P(0xb08a4e, { roughness: .3, metalness: .9 }),
    glass: patch(new THREE.MeshPhysicalMaterial({ color: 0xdfb272, transparent: true, opacity: .25, roughness: .03, metalness: .1, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }), { ink: false, glass: true }),
    darkglass: patch(new THREE.MeshPhysicalMaterial({ color: 0x28323a, transparent: true, opacity: .72, roughness: .04, metalness: .3, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }), { ink: false, glass: true }),
    lamp: P(0xffe2b0, { emissive: 0xffc071, emissiveIntensity: 2.4 }), soil: P(0x4a3a2c, { roughness: 1 }),
    city: P(0xc9b79c, { roughness: 1 }), city2: P(0xb8a68c, { roughness: 1 }), city3: P(0xd3c6b0, { roughness: 1 }), mark: P(0xdedbd2, { roughness: .8 }), kerbY: P(0xc9a227, { roughness: .8 }), kerbK: P(0x1b1b1c, { roughness: .8 }), sand: S(sand, { roughness: 1, polygonOffsetFactor: 5, polygonOffsetUnits: 12 }), citywin: P(0x4d4c4a, { roughness: .4 }), trunk: P(0x75604a, { roughness: 1 }), plank: S(plank, { roughness: .42 }, { ink: false }), hex: S(hex, { roughness: .8 }, { ink: false }), cabin: P(0x9b978f, { roughness: .28, metalness: .85 }), bottle: P(0x5f6d4c, { roughness: .12 }), post: P(0x1d1e20, { emissive: 0xffd9a0, emissiveIntensity: 0 }), night: P(0x4d4c4a, { roughness: .4, emissive: 0xffc070, emissiveIntensity: 0 }),
    // slabs are never drawn as solid ink when the rising cut passes through them
    panel_s: S(panel, { roughness: .78 }, { ink: false }), plaster_s: S(plaster, { roughness: .95 }, { ink: false }), conc_s: S(conc, { roughness: .85 }, { ink: false }),
  };
  return all;
}

// ---------- geometry collector: one mesh per material, one line set ----------
export class Kit {
  constructor() { this.g = {}; this.e = []; }
  add(mat, geo, { edges = true, angle = 25 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (edges) this.e.push(new THREE.EdgesGeometry(geo, angle).attributes.position);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals(); (this.g[mat] ??= []).push(g); return this;
  }
  build(M, scene, rot = {}) {
    for (const [k, list] of Object.entries(this.g)) {
      const g = mergeGeometries(list), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i); let a, b;
        if (Math.abs(ny) > .6) { a = x; b = -z; } else { const l = Math.hypot(nx, nz); a = (x * nz - z * nx) / l; b = y; } uv[i * 2] = a; uv[i * 2 + 1] = b; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, M[k]); const gl = k.includes('glass'); m.castShadow = !gl && !k.startsWith('city') && k !== 'asphalt'; m.receiveShadow = !gl; m.name = k; if (gl) m.renderOrder = 5; scene.add(m);
    }
    let c = 0; for (const a of this.e) c += a.array.length; const A = new Float32Array(c); c = 0; for (const a of this.e) { A.set(a.array, c); c += a.array.length; }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(A, 3)); const L = new THREE.LineSegments(lg, lineMat(false, .85)); L.renderOrder = 3; scene.add(L); return L;
  }
}
export const V = (x, y, h = 0) => new THREE.Vector3(x, h, -y); // sheet metres -> world
const basis = (d, z, o) => new THREE.Matrix4().makeBasis(d, new THREE.Vector3(0, 1, 0), z).setPosition(o);

// Wall from sheet point a to b, thickness th to the left of a->b. Openings: [s0,s1,h0,h1]; h0==y0 makes a doorway.
export function wall(K, mat, a, b, th, y0, y1, ops = [], opt) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = new THREE.Vector3((b[0] - a[0]) / L, 0, -(b[1] - a[1]) / L), z = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)); // right side of a->b
  const s = new THREE.Shape(); if (y0 === 0) y0 = .018; s.moveTo(0, y0); // sits a joint above the paving
  for (const o of ops.filter(o => o[2] <= y0 + .001).sort((p, q) => p[0] - q[0])) { s.lineTo(o[0], y0); s.lineTo(o[0], o[3]); s.lineTo(o[1], o[3]); s.lineTo(o[1], y0); }
  s.lineTo(L, y0); s.lineTo(L, y1); s.lineTo(0, y1); s.closePath();
  for (const o of ops.filter(o => o[2] > y0 + .001)) { const h = new THREE.Path(); h.moveTo(o[0], o[2]); h.lineTo(o[0], o[3]); h.lineTo(o[1], o[3]); h.lineTo(o[1], o[2]); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th); g.applyMatrix4(basis(d, z, V(a[0], a[1]))); K.add(mat, g, opt); return { a, d, z, L, th };
}
// Box in a wall's own frame: s along, h up, t from outer face inward
export function wbox(K, mat, w, s0, s1, h0, h1, t0, t1, opt) { const g = new THREE.BoxGeometry(s1 - s0, h1 - h0, t1 - t0); g.translate((s0 + s1) / 2, (h0 + h1) / 2, -(t0 + t1) / 2); g.applyMatrix4(basis(w.d, w.z, V(w.a[0], w.a[1]))); K.add(mat, g, opt); }
export function glaze(K, w, [s0, s1, h0, h1], { cols = 1, transom = 0, t = .1, f = .05, glass = 'glass', x = false } = {}) {
  const b = (a, c, d, e, m = 'steel', q = f) => wbox(K, m, w, a, c, d, e, t - q / 2, t + q / 2, { edges: m !== 'glass' });
  b(s0, s0 + f, h0, h1); b(s1 - f, s1, h0, h1); b(s0 + f, s1 - f, h1 - f, h1); b(s0 + f, s1 - f, h0, h0 + f);
  for (let i = 1; i < cols; i++) { const c = s0 + (s1 - s0) * i / cols; b(c - f / 2, c + f / 2, h0 + f, h1 - f); }
  if (transom) b(s0 + f, s1 - f, transom - f / 2, transom + f / 2);
  wbox(K, glass, w, s0 + f, s1 - f, h0 + f, h1 - f, t - .006, t + .006, { edges: false });
}
export function slab(K, mat, poly, y0, y1, holes = [], opt) { if (['panel', 'plaster', 'conc'].includes(mat)) mat += '_s'; const s = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); K.add(mat, g, opt); }
export function box(K, mat, cx, cy, h0, w, d, h, rot = 0, opt) { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(cx, h0 + h / 2, -cy); K.add(mat, g, opt); }
export function cyl(K, mat, cx, cy, h0, r, h, r2 = r, seg = 20, opt) { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.translate(cx, h0 + h / 2, -cy); K.add(mat, g, opt); }
export function beam(K, mat, p, q, w, h = w, opt) { const a = V(...p), b = V(...q), L = a.distanceTo(b), g = new THREE.BoxGeometry(w, h, L); g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, new THREE.Vector3(0, 1, .001))); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); K.add(mat, g, opt); }
