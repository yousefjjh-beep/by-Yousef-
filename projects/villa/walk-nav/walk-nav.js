// walk-nav.js: one way to move through every house on the site.
// Tap or click a spot and glide there, drag to look, a plan to jump from, stairs as buttons, a tour that can be taken over at any moment.
// Each house gives it a camera, a scene, a walk map, plan pictures, room names and its own keyboard step.
import { WalkMap } from './walk-map.js?v=4';

const TXT = {
  en: { plan: 'Plan', tour: 'Tour', stop: 'Pause', go: 'Continue', end: 'End tour', next: 'Next', help: 'How to move', close: 'Close', up: 'Up to', down: 'Down to', tapPlan: 'Tap a room, or any spot on the plan', you: 'You are here', walk: 'Hold to walk', lang: 'ع',
    keys: [['Tap or click', 'walk to that spot'], ['Drag', 'look around'], ['Pinch', 'zoom'], ['Plan', 'jump to any room or floor']], desk: [['W A S D', 'walk'], ['← →', 'turn'], ['Shift', 'walk faster'], ['Wheel', 'step forward or back'], ['Double-click', 'lock the mouse, Esc frees it'], ['P', 'plan'], ['T', 'tour']] },
  ar: { plan: 'المخطط', tour: 'جولة', stop: 'إيقاف', go: 'كمّل الجولة', end: 'إنهاء الجولة', next: 'التالي', help: 'طريقة الحركة', close: 'إغلاق', up: 'اطلع إلى', down: 'انزل إلى', tapPlan: 'المس غرفة، أو أي مكان في المخطط', you: 'أنت هنا', walk: 'اضغط مطوّل وامشِ', lang: 'EN',
    keys: [['المس الأرض', 'تمشي لنفس المكان'], ['اسحب', 'تلتفت حولك'], ['إصبعين', 'تقريب'], ['المخطط', 'تنتقل لأي غرفة أو دور']], desk: [['W A S D', 'مشي'], ['← →', 'التفات'], ['Shift', 'أسرع'], ['عجلة الماوس', 'خطوة قدام أو ورا'], ['ضغطتين', 'تثبيت الماوس، وEsc يفكّه'], ['P', 'المخطط'], ['T', 'الجولة']] },
};
const ICON = {
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8 6v12M16 6v12"/>', next: '<path d="M7 6l7 6-7 6M17 6v12"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', q: '<path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9v.3M12 17.6v.1"/>',
  up: '<path d="M4 19h4v-4h4v-4h4V7h4"/>', down: '<path d="M4 7h4v4h4v4h4v4h4"/>', walk: '<path d="M12 5v14M6 11l6-6 6 6"/>',
};
const svg = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const CSS = `
.wn{--p:var(--panel,rgba(27,25,22,.84));--i:var(--ink,#f3ede3);--m:var(--muted,#c4b8a6);--a:var(--accent,#d9a46c);--r:var(--rule,rgba(243,237,227,.18));--d:var(--display,Georgia,serif);--b:var(--body,system-ui,sans-serif);--ar:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;position:fixed;inset:0;z-index:3;pointer-events:none;color:var(--i);font:14px/1.4 var(--b);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.wn *{box-sizing:border-box}.wn [hidden]{display:none!important}
.wn[lang=ar]{font-family:var(--ar)}.wn[lang=ar] .wn-t{font-family:var(--ar);letter-spacing:0}
.wn button{margin:0;padding:0;letter-spacing:normal;text-transform:none;pointer-events:auto;font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;border:1px solid var(--r);background:var(--p);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.wn button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.wn-t{font-family:var(--d);letter-spacing:.03em}
.wn-top{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));display:flex;gap:8px;direction:ltr}
.wn-top button{min-width:44px;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px}
.wn-top .wn-tourb{padding:0 16px 0 12px;color:var(--a);border-color:var(--a)}
.wn-map{position:absolute;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));width:112px;height:112px;padding:0;border-radius:14px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.28)}
.wn-map canvas{display:block;width:100%;height:100%}.wn-map span{position:absolute;inset:auto 0 0 0;padding:12px 0 4px;font-size:12px;text-align:center;background:linear-gradient(transparent,rgba(20,18,15,.82))}
.wn-where{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));text-align:center;padding:7px 14px 6px;border-radius:14px;background:rgba(27,25,22,.55);max-width:calc(100% - 270px);min-width:110px}
.wn-where b{display:block;font-weight:400;font-size:19px;line-height:1.15}.wn-where small{font-size:12px;opacity:.92}
.wn-lifts{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(136px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px;align-items:center}
.wn-lifts button{height:46px;border-radius:23px;padding:0 18px 0 14px;display:flex;gap:9px;align-items:center;white-space:nowrap;border-color:var(--a)}.wn-lifts svg{color:var(--a)}
.wn-pad{position:absolute;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));width:96px;height:96px;border-radius:50%!important;padding:0;display:none;touch-action:none!important}
.wn.touch .wn-pad{display:block}.wn-pad i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:var(--a);color:#1b1916;display:flex;align-items:center;justify-content:center;transition:transform .12s}
.wn-hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;background:var(--p);border-radius:18px;padding:16px 22px 14px;width:max-content;max-width:calc(100% - 40px);transition:opacity .5s;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.wn-hint p{margin:0;font:500 17px/1.5 var(--ar)}.wn-hint p+p{font:15px/1.4 var(--b);color:var(--m)}.wn-hint em{display:block;height:34px;position:relative;margin:0 0 6px}
.wn-hint em::before{content:'';position:absolute;left:50%;top:5px;width:22px;height:22px;margin-left:-11px;border-radius:50%;border:2px solid var(--a);animation:wn-drag 1.8s ease-in-out infinite}.wn-hint.tap em::before{animation:wn-tap 1.4s ease-out infinite}
@keyframes wn-drag{0%,100%{transform:translateX(-34px)}50%{transform:translateX(34px)}}@keyframes wn-tap{0%{transform:scale(.45);opacity:1}100%{transform:scale(1.5);opacity:0}}
.wn-tourbar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(140px + env(safe-area-inset-bottom,0px));display:flex;gap:4px;align-items:center;background:var(--p);border:1px solid var(--r);border-radius:26px;padding:3px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.wn-tourbar button{border:0;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;min-width:46px;height:46px;border-radius:23px;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 12px;white-space:nowrap}.wn-tourbar button:first-child{color:var(--a)}.wn-tourbar span{font-variant-numeric:tabular-nums;color:var(--m);min-width:44px;text-align:center;direction:ltr;white-space:nowrap}
.wn-veil{position:absolute;inset:0;background:var(--bg,#1b1916);opacity:0;transition:opacity .24s}
.wn-sheet{position:absolute;inset:0;background:var(--bg,#1b1916);pointer-events:auto;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);transition:opacity .28s}.wn-sheet.off{opacity:0;pointer-events:none}
.wn-head{display:flex;gap:8px;align-items:center;padding:calc(10px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) 10px max(12px,env(safe-area-inset-left,0px))}
.wn-fl{display:flex;flex:1;min-width:0;scrollbar-width:none;gap:6px;overflow-x:auto}.wn-fl button{height:44px;border-radius:22px;padding:0 16px;white-space:nowrap;flex:none}.wn-fl button[aria-pressed=true]{background:var(--a);color:#1b1916;border-color:var(--a)}
.wn-head>button{width:44px;height:44px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center}
.wn-body{display:grid;min-height:0;grid-template-rows:auto minmax(0,1fr);overflow:hidden}
.wn-stage{display:flex;align-items:center;justify-content:center;min-height:0;min-width:0;padding:0 12px 6px;overflow:hidden}
.wn-paper{position:relative;transform-origin:50% 50%;cursor:pointer;touch-action:manipulation;background:#fff;border-radius:8px;direction:ltr}.wn-paper img{display:block;width:100%;height:100%;border-radius:8px;pointer-events:none}
.wn-dot{position:absolute;width:26px;height:26px;margin:-13px;border-radius:50%!important;padding:0;font:600 12px/1 var(--b)!important;background:#1b1916!important;color:#f3ede3!important;border:1.5px solid #fff!important;backdrop-filter:none!important;display:flex;align-items:center;justify-content:center;transition:background .15s,transform .15s}.wn-dot.on{background:#b34400!important;transform:scale(1.25);z-index:2}
.wn-me{position:absolute;width:44px;height:44px;margin:-22px;pointer-events:none;z-index:3}
.wn-list{overflow:auto;padding:4px 12px calc(14px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}.wn-list p{margin:2px 4px 8px;color:var(--m);font-size:13px}.wn-list div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.wn-list button{min-height:44px;border-radius:10px;text-align:start;padding:6px 10px;display:flex;gap:9px;align-items:center;background:none;backdrop-filter:none;-webkit-backdrop-filter:none}.wn-list button b{flex:none;min-width:20px;font-weight:600;color:var(--a);font-size:13px}.wn-list button.on{border-color:var(--a);background:rgba(217,164,108,.14)}
.wn-help{position:absolute;top:calc(64px + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));width:min(320px,calc(100% - 24px));background:var(--p);border:1px solid var(--r);border-radius:16px;padding:14px 16px;pointer-events:auto;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}.wn-help h2{margin:0 0 8px;font-weight:400;font-size:18px}.wn-help dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px}.wn-help dt{color:var(--a)}.wn-help dd{margin:0}
@media(min-width:760px){.wn-map{width:184px;height:184px;border-radius:16px}.wn-map span{font-size:13px}.wn-where b{font-size:24px}.wn-where small{font-size:13px}.wn-lifts{bottom:calc(92px + env(safe-area-inset-bottom,0px))}.wn-tourbar{bottom:calc(92px + env(safe-area-inset-bottom,0px))}
 .wn-body{grid-template-rows:none;grid-template-columns:minmax(0,1fr) 300px}.wn-list{padding-inline-end:20px}.wn-list div{grid-template-columns:1fr}}
@media(max-height:480px){.wn-map{width:92px;height:92px}.wn-lifts,.wn-tourbar{bottom:calc(70px + env(safe-area-inset-bottom,0px))}.wn-body{grid-template-rows:none;grid-template-columns:minmax(0,1fr) 260px}.wn-list div{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.wn-hint em::before{animation:none}.wn-veil,.wn-sheet{transition-duration:.01s}}`;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createWalkNav(o) {
  const { THREE, scene, camera: cam, canvas: el, player, step, levels, rooms, plans, tour: stops = [], film = null, onLang = null, seeThrough = 0.5, landings = [] } = o; let off = false; // film: { len, cam(u) } = the house's own filmed tour, in place of stops
  const map = new WalkMap(o.map, levels), calm = matchMedia('(prefers-reduced-motion:reduce)'); const FOV = o.fov || cam.fov;
  let lang = 'en'; try { lang = localStorage.getItem('walk-lang') || ''; } catch (e) {} if (!TXT[lang]) lang = /^ar/i.test(navigator.language || '') ? 'ar' : 'en';
  const N = (x) => (x && (x[lang] || x.en)) || '', T = () => TXT[lang];

  // ---------------------------------------------------------------- interface
  if (!document.getElementById('wn-css')) { const s = document.createElement('style'); s.id = 'wn-css'; s.textContent = CSS; document.head.appendChild(s); }
  const ui = document.createElement('div'); ui.className = 'wn'; ui.innerHTML = `
    <div class="wn-veil"></div>
    <div class="wn-top"><button class="wn-tourb" data-a="tour"></button><button data-a="lang"></button><button data-a="help">${svg('q')}</button></div>
    <button class="wn-map" data-a="plan"><canvas></canvas><span></span></button>
    <div class="wn-where" aria-live="polite"><b class="wn-t"></b><small></small></div>
    <div class="wn-lifts"></div>
    <div class="wn-tourbar" hidden><button data-a="toggle"></button><span></span><button data-a="next">${svg('next')}</button><button data-a="end">${svg('x')}</button></div>
    <button class="wn-pad" data-a="pad"><i>${svg('walk', 24)}</i></button>
    <div class="wn-hint" hidden><em></em><p lang="ar" dir="rtl"></p><p lang="en" dir="ltr"></p></div>
    <div class="wn-help" hidden></div>
    <div class="wn-sheet off" role="dialog" aria-modal="true" inert><div class="wn-head"><div class="wn-fl"></div><button data-a="closeplan">${svg('x')}</button></div>
      <div class="wn-body"><div class="wn-stage"><div class="wn-paper"><img alt=""><svg class="wn-me" viewBox="-22 -22 44 44"><path d="M0 0L-13 -19A23 23 0 0 1 13 -19Z" fill="#b34400" opacity=".45"/><circle r="6.5" fill="#b34400" stroke="#fff" stroke-width="2"/></svg></div></div><div class="wn-list"><p></p><div></div></div></div></div>`;
  document.body.appendChild(ui);
  const $ = (s) => ui.querySelector(s), A = (n) => ui.querySelector(`[data-a="${n}"]`);
  const sheet = $('.wn-sheet'), paper = $('.wn-paper'), img = $('.wn-paper img'), me = $('.wn-me'), hint = $('.wn-hint'), veil = $('.wn-veil'), mini = $('.wn-map canvas'), pad = $('.wn-pad'), knob = $('.wn-pad i');
  const setTouch = () => ui.classList.add('touch'); if (matchMedia('(pointer:coarse)').matches) setTouch();

  // rings on the floor: where you are pointing, where you are going, and a first one that invites a tap
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const mkRing = (color) => { const g = new THREE.Group(), m = ringMat.clone(); m.color.set(color); const a = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40), m), b = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), m); a.rotation.x = b.rotation.x = -Math.PI / 2; g.add(a, b); g.visible = false; g.renderOrder = 5; g.traverse((q) => { q.userData.walkNav = true; q.raycast = () => {}; }); g.mat = m; g.ring = a; scene.add(g); return g; };
  const hover = mkRing('#ffffff'), goal = mkRing('#d9a46c');
  const put = (g, a) => { g.position.set(map.x(a), map.Y[a] + 0.025, map.z(a)); g.visible = true; };

  // ---------------------------------------------------------------- state
  let trip = null, dirty = true, busy = false, zoom = 1, eyeY = player.pos.y, vf = 0, vs = 0, wheel = 0, moved = false, walked = false, looked = false, spinY = 0, spinP = 0, tour = null, here = -1, roomNow = null, chipsKey = '', hoverAt = null, planLevel = 0, planOpen = false;
  const keys = {}; const drive = { id: null, x: 0, y: 0 };
  const nodeHere = () => map.nearest(player.pos.x, player.pos.y, player.pos.z, { r: 1.6, tidy: false });
  const stop = () => { if (trip) { trip = null; goal.visible = false; dirty = true; } };
  const reached = () => { goal.visible = false; const t = trip; trip = null; dirty = true; t.done?.(); };

  // ---------------------------------------------------------------- going somewhere
  function glide(node, { yaw = null, done = null, quick = false } = {}) {
    const a = nodeHere(); if (a < 0) return dive(node, { yaw, done }); if (a === node) { done?.(); return true; }
    const pts = calm.matches ? null : map.line([player.pos.x, player.pos.z], a, node); if (!pts) return dive(node, { yaw, done });
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); const len = cum[cum.length - 1];
    if (len > (quick ? 60 : 34)) return dive(node, { yaw, done });
    trip = { pts, cum, len, s: 0, v: Math.min(1.2, trip?.v || 0), max: clamp(len / 2.8, 1.5, quick ? 4.2 : 5), steer: len > 0.9, yaw, done, node }; goal.scale.setScalar(1); put(goal, node); hover.visible = false; dirty = true; return true;
  }
  // too far, behind glass or on a floor with no stair in sight: a short blink instead of a long walk
  function dive(node, { yaw = null, done = null, zoomed = false } = {}) {
    stop(); if (busy) return false; busy = true; hover.visible = goal.visible = false; veil.style.opacity = 1;
    setTimeout(() => { place(node, yaw); if (!calm.matches) zoom = 1.28; veil.style.opacity = 0; busy = false; dirty = true; done?.(); }, calm.matches ? 20 : zoomed ? 60 : 250); return true;
  }
  function place(node, yaw) { player.pos.set(map.x(node), map.Y[node], map.z(node)); player.vy = 0; eyeY = player.pos.y; player.yaw = yaw ?? map.openYaw(node); player.pitch = 0; spinY = spinP = vf = vs = 0; dirty = true; }
  const at = (t, s) => { s = clamp(s, 0, t.len); let i = t.i || 1; while (i > 1 && t.cum[i - 1] > s) i--; while (i < t.cum.length - 1 && t.cum[i] < s) i++; const a = t.pts[i - 1], b = t.pts[i], l = t.cum[i] - t.cum[i - 1] || 1, u = (s - t.cum[i - 1]) / l; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  function travel(dt) {
    const t = trip, left = t.len - t.s; const look = at(t, t.s + 1.3); let want = null; const dx = look[0] - player.pos.x, dz = look[2] - player.pos.z;
    if (t.steer && Math.hypot(dx, dz) > 0.35 && left > 0.5) want = Math.atan2(-dx, -dz); if (t.steer && t.yaw !== null && left < 1.6) want = t.yaw;
    let off = 0; if (want !== null) { off = wrap(want - player.yaw); const rate = clamp(off * 3.2, -2.1, 2.1); player.yaw += Math.abs(rate * dt) > Math.abs(off) ? off : rate * dt; const slope = clamp((look[1] - player.pos.y) / 1.3, -0.7, 0.7) * (look[1] < player.pos.y ? 0.55 : 0.3); player.pitch += (slope - player.pitch) * Math.min(1, dt * 2.2); }
    const top = Math.min(t.max, Math.sqrt(2 * 2.6 * left) + 0.12) * (Math.abs(off) > 1 ? 0.45 : 1); t.v += clamp(top - t.v, -9 * dt, 3.4 * dt); t.s += Math.max(0.05, t.v) * dt;
    const p = at(t, t.s); player.pos.x = p[0]; player.pos.z = p[2]; player.pos.y = map.height(p[0], p[2], player.pos.y) ?? p[1]; player.vy = 0; if (t.s >= t.len - 0.004) { if (t.yaw !== null && t.steer && Math.abs(wrap(t.yaw - player.yaw)) > 0.04) { t.s = t.len; return; } reached(); }
  }

  // ---------------------------------------------------------------- pointing at the house
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), nrm = new THREE.Vector3(), nm = new THREE.Matrix3();
  const solid = (h) => { const m = [].concat(h.object.material)[h.face?.materialIndex || 0] || h.object.material; return !h.object.userData.walkNav && h.object.visible && !(m && m.transparent && m.opacity < seeThrough); };
  let targets = o.targets || null;
  function aim(cx, cy) { // -> a standing spot, or -1
    const r = el.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2); cam.updateMatrixWorld(); ray.setFromCamera(ndc, cam); ray.far = 120;
    const h = (targets ? ray.intersectObjects(targets, false) : ray.intersectObject(scene, true)).find(solid); const P = player.pos;
    if (h && h.face) { nm.getNormalMatrix(h.object.matrixWorld); nrm.copy(h.face.normal).applyMatrix3(nm).normalize(); if (nrm.dot(ray.ray.direction) > 0) nrm.negate(); if (nrm.y > -0.6) { const q = h.point, up = nrm.y > 0.7, back = clamp(h.distance * 0.35, 0.4, 1.1), x = q.x + (up ? 0 : nrm.x * back), z = q.z + (up ? 0 : nrm.z * back);
      let a = map.nearest(x, q.y, z, { r: 2.2, down: up ? 0.9 : 2.7, up: up ? 0.45 : 0.6 }); if (a < 0) a = map.nearest(x, P.y, z, { r: 3.5, down: 0.6, up: 0.6 }); if (a >= 0) return a; } }
    for (let l = 5; l > 0.6; l -= 0.5) { const d = ray.ray.direction, k = Math.hypot(d.x, d.z) || 1, a = map.nearest(P.x + d.x / k * l, P.y, P.z + d.z / k * l, { r: 0.7 }); if (a >= 0) return a; } return -1; // sky or ceiling: a few steps that way
  }
  function goTo(node) { if (node < 0) return; if (tour) pause(); learn('walk'); const a = nodeHere(); if (a >= 0 && map.comp[a] === map.comp[node]) { const direct = Math.hypot(map.x(node) - player.pos.x, map.z(node) - player.pos.z); const r = map.line([player.pos.x, player.pos.z], a, node); let L = 0; if (r) for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][2] - r[i - 1][2]); if (r && L < direct * 2.6 + 9) return glide(node); } dive(node, { yaw: Math.atan2(-(map.x(node) - player.pos.x), -(map.z(node) - player.pos.z)) }); }

  // ---------------------------------------------------------------- fingers, mouse, keys
  const pts = new Map(); let down = null, pinch = 0; const fov = () => cam.fov * Math.PI / 180; const locked = () => document.pointerLockElement === el;
  el.style.touchAction = 'none'; el.addEventListener('contextmenu', (e) => e.preventDefault());
  const turn = (dx, dy, k) => { player.yaw += dx * k; player.pitch = clamp(player.pitch + dy * k, -1.35, 1.35); dirty = true; if (trip) trip.steer = false; };
  el.addEventListener('pointerdown', (e) => { if (off || planOpen || locked()) return; $('.wn-help').hidden = true; if (e.pointerType === 'touch') setTouch(); if (e.button > 0) return; el.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); spinY = spinP = 0;
    if (pts.size === 1) down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), far: false, lt: performance.now() }; else { if (down) down.far = true; const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) * cam.fov; } });
  el.addEventListener('pointermove', (e) => { if (off) return;
    if (locked()) { player.yaw -= e.movementX * 0.0024; player.pitch = clamp(player.pitch - e.movementY * 0.0024, -1.35, 1.35); if (trip) trip.steer = false; dirty = true; return; }
    const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !planOpen) hoverAt = [e.clientX, e.clientY]; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); cam.fov = clamp(pinch / Math.max(20, d), 32, 78); cam.updateProjectionMatrix(); dirty = true; return; }
    if (!down || down.id !== e.pointerId) return; if (!down.far && Math.hypot(e.clientX - down.x, e.clientY - down.y) > (e.pointerType === 'mouse' ? 5 : 10)) { down.far = true; hover.visible = false; if (tour) pause(); }
    if (down.far) { const k = 2 * Math.tan(fov() / 2) / innerHeight * (e.pointerType === 'mouse' ? 1.15 : 1.35), now = performance.now(), s = Math.max(8, now - down.lt) / 1000; down.lt = now; turn(dx, dy, k); spinY = spinY * 0.6 + (dx * k / s) * 0.4; spinP = spinP * 0.6 + (dy * k / s) * 0.4; learn('look', Math.abs(dx) + Math.abs(dy)); } });
  const lift = (e) => { if (!pts.delete(e.pointerId)) return; if (!down || down.id !== e.pointerId) return; const d = down; down = null; const now = performance.now(); if (now - d.lt > 90 || !d.far) spinY = spinP = 0; if (e.type === 'pointerup' && !d.far && now - d.t < 450) goTo(aim(e.clientX, e.clientY)); };
  el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('pointerleave', () => { hoverAt = null; hover.visible = false; dirty = true; });
  el.addEventListener('dblclick', (e) => { if (off || ui.classList.contains('touch')) return; stop(); try { const p = el.requestPointerLock?.(); p?.catch?.(() => {}); } catch (x) {} });
  el.addEventListener('wheel', (e) => { if (off) return; e.preventDefault(); if (planOpen) return; if (tour) pause(); stop(); wheel = clamp(wheel - Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 100), -3, 3); learn('walk'); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !off) { /* first in line, so Esc closes what is open here before the site around it reacts */ if (planOpen) { showPlan(false); e.preventDefault(); } else if (!$('.wn-help').hidden) { $('.wn-help').hidden = true; e.preventDefault(); } else if (tour) { endTour(); e.preventDefault(); } } }, true);
  addEventListener('keydown', (e) => { if (off || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    if (e.code === 'KeyP') return showPlan(!planOpen); if (planOpen) return; if (e.code === 'KeyT') return tour ? (tour.on ? pause() : resume()) : startTour(); keys[e.code] = true; if (/^(Key[WASD]|Arrow)/.test(e.code)) { if (/^Arrow/.test(e.code)) e.preventDefault(); if (tour) pause(); if (!/ArrowLeft|ArrowRight/.test(e.code)) learn('walk'); } });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; drive.id = null; drive.x = drive.y = 0; });
  // the walk button: hold it to walk, slide to steer
  const padMove = (e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 40, y = (e.clientY - r.top - r.height / 2) / 40, l = Math.hypot(x, y), q = l > 1 ? 1 / l : 1; drive.x = x * q; drive.y = drive.free || l > 0.45 ? y * q : -0.75; if (l > 0.45) drive.free = true; knob.style.transform = `translate(${x * q * 24}px,${y * q * 24}px)`; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); drive.id = e.pointerId; drive.free = false; stop(); if (tour) pause(); learn('walk'); padMove(e); }); pad.addEventListener('pointermove', (e) => { if (drive.id === e.pointerId) padMove(e); });
  const padEnd = (e) => { if (drive.id !== e.pointerId) return; drive.id = null; drive.x = drive.y = 0; knob.style.transform = ''; }; pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd); pad.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------------------------------------------------------------- first-time hint
  const HINTS = { look: ['اسحب عشان تلتفت حولك', 'Drag to look around'], walk: ['المس الأرض وتمشي لها', 'Tap the floor to walk there'] }; let hintStep = null, dragged = 0;
  const showHint = (s) => { hintStep = s; if (!s) { hint.style.opacity = 0; setTimeout(() => { if (!hintStep) hint.hidden = true; }, 500); return; } hint.className = 'wn-hint' + (s === 'walk' ? ' tap' : ''); const [a, e] = HINTS[s]; const mouse = !ui.classList.contains('touch'); hint.children[1].textContent = mouse && s === 'walk' ? 'اضغط على الأرض وتمشي لها' : a; hint.children[2].textContent = mouse && s === 'walk' ? 'Click the floor to walk there' : e; hint.hidden = false; hint.style.opacity = 1; };
  hint.style.top = '23%';
  function learn(what, px = 999) { if (what === 'look') { dragged += px; if (dragged < 60 || looked) return; looked = true; if (hintStep === 'look') showHint(walked ? null : 'walk'); } else { if (walked) return; walked = true; if (hintStep) showHint(null); try { localStorage.setItem('walk-known', '1'); } catch (e) {} } }

  // ---------------------------------------------------------------- where am I, stairs nearby
  // where a stair button leaves you: past the stair, facing the open side. landings: [stair end x, y, z, stand x, z, yaw]
  const land = (e) => { const l = landings.find((q) => Math.hypot(q[0] - map.x(e.node), q[2] - map.z(e.node)) < 0.6 && Math.abs(q[1] - map.Y[e.node]) < 0.5), a = l ? map.nearest(l[3], l[1], l[4], { r: 0.6, tidy: false }) : -1; return a >= 0 && map.comp[a] === map.comp[e.node] ? { node: a, yaw: l[5] } : { node: e.node, yaw: map.openYaw(e.node) }; };
  const roomAt = (a) => { const j = map.room[a]; return j >= 0 ? rooms[j] : null; };
  function locate(force) {
    const a = nodeHere(); if (a < 0) return; if (a === here && !force) return; here = a; const r = roomAt(a), lv = map.levelAt(map.Y[a]);
    if (r !== roomNow || force || lv !== locate.lv) { roomNow = r; locate.lv = lv; $('.wn-where b').textContent = r ? N(r.name) : N(levels[lv].name); $('.wn-where small').textContent = r ? N(levels[lv].name) : ''; }
    const on = map.onLevel(map.Y[a]); const found = []; if (on >= 0 && !tour) for (const s of map.stairs) { const e = s.find((q) => q.level === on); if (!e || map.comp[e.node] !== map.comp[a]) continue; const d = Math.hypot(map.x(e.foot) - map.x(a), map.z(e.foot) - map.z(a)); const p = (e.land ||= land(e)).node, off = Math.hypot(map.x(p) - map.x(a), map.z(p) - map.z(a)); if (off < 1 || (d < 4.2 && map.straight(a, e.foot, 1) | (d < 1.6))) for (const t of s) if (t.level !== on) found.push([d, t]); }
    found.sort((p, q) => p[0] - q[0]); const uniq = [...new Map(found.map((f) => [f[1].level, f])).values()].slice(0, 2); const key = lang + uniq.map((f) => f[1].node).join(); if (key !== chipsKey) { chipsKey = key; const box = $('.wn-lifts'); box.textContent = ''; for (const [, t] of uniq) { const b = document.createElement('button'), up = levels[t.level].y > levels[on].y; b.innerHTML = svg(up ? 'up' : 'down'); b.append(`${up ? T().up : T().down} ${N(levels[t.level].name)}`); b.onclick = () => { learn('walk'); const l = t.land ||= land(t); glide(l.node, { quick: true, yaw: l.yaw }); }; box.appendChild(b); } }
  }

  // ---------------------------------------------------------------- plan
  const pics = {}; const pic = (id) => (pics[id] ||= Object.assign(new Image(), { src: plans[id].src, onload: () => { dirty = true; drawMini(); } }));
  function drawMini() { const lv = levels[map.levelAt(player.pos.y)], p = plans[lv.id], im = pic(lv.id), w = mini.clientWidth, d = Math.min(2, devicePixelRatio); if (!w) return; if (mini.width !== Math.round(w * d)) mini.width = mini.height = Math.round(w * d); const g = mini.getContext('2d'), S = w / (w > 150 ? 21 : 15); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = p.bg || '#fff'; g.fillRect(0, 0, w, w); const X = (x) => w / 2 + (x - player.pos.x) * S, Z = (z) => w * 0.47 + (z - player.pos.z) * S;
    if (im.complete && im.naturalWidth) g.drawImage(im, X(p.box[0]), Z(p.box[1]), (p.box[2] - p.box[0]) * S, (p.box[3] - p.box[1]) * S);
    if (trip) { g.strokeStyle = '#b34400'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(w / 2, w * 0.47); for (let i = 0; i < trip.pts.length; i++) if (trip.cum[i] > trip.s) g.lineTo(X(trip.pts[i][0]), Z(trip.pts[i][2])); g.stroke(); g.setLineDash([]); }
    g.save(); g.translate(w / 2, w * 0.47); g.rotate(-player.yaw); g.fillStyle = 'rgba(179,68,0,.4)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 25, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.fill(); g.restore(); g.fillStyle = '#b34400'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, w * 0.47, 6, 0, 7); g.fill(); g.stroke(); }
  let dots = [];
  function fillPlan() {
    const lv = levels[planLevel], p = plans[lv.id], [x0, z0, x1, z1] = p.box; img.src = p.src; img.alt = N(lv.name); const list = rooms.map((r, j) => ({ r, j })).filter((q) => q.r.level === lv.id && q.r.name);
    [...$('.wn-fl').children].forEach((b, j) => b.setAttribute('aria-pressed', j === planLevel)); paper.querySelectorAll('.wn-dot').forEach((d) => d.remove()); const box = $('.wn-list div'); box.textContent = ''; dots = [];
    list.forEach(({ r }, n) => { const d = document.createElement('button'), b = document.createElement('button'); d.className = 'wn-dot'; d.textContent = n + 1; d.tabIndex = -1; d.setAttribute('aria-hidden', 'true'); const [dx, dz] = r.dot || [r.x, r.z]; d.style.left = (dx - x0) / (x1 - x0) * 100 + '%'; d.style.top = (dz - z0) / (z1 - z0) * 100 + '%'; b.innerHTML = `<b>${n + 1}</b>`; b.append(N(r.name)); const on = (v) => { d.classList.toggle('on', v); b.classList.toggle('on', v); }; if (r === roomNow && levels[map.levelAt(player.pos.y)] === lv) on(true); for (const q of [b, d]) { q.onpointerenter = (e) => e.pointerType === 'mouse' && on(true); q.onpointerleave = (e) => e.pointerType === 'mouse' && on(r === roomNow); } d.title = N(r.name); b.onclick = () => enter(r); paper.appendChild(d); box.appendChild(b); dots.push({ r, x: dx, z: dz }); });
    const mine = map.levelAt(player.pos.y) === planLevel; me.style.display = mine ? '' : 'none'; me.style.left = (player.pos.x - x0) / (x1 - x0) * 100 + '%'; me.style.top = (player.pos.z - z0) / (z1 - z0) * 100 + '%'; me.style.transform = `rotate(${-player.yaw}rad)`; fitPlan();
  }
  function fitPlan() { const p = plans[levels[planLevel].id], a = (p.box[2] - p.box[0]) / (p.box[3] - p.box[1]), wide = innerWidth >= 760 || innerHeight <= 480; const W = (wide ? innerWidth - (innerWidth >= 760 ? 300 : 260) : innerWidth) - 24, H = wide ? innerHeight - 78 : innerHeight * 0.56; const w = Math.min(W, H * a); paper.style.width = w + 'px'; paper.style.height = w / a + 'px'; }
  function showPlan(v, level) { if (v === planOpen && !v) return; planOpen = v; document.body.classList.toggle('wn-planopen', v); sheet.classList.toggle('off', !v); sheet.inert = !v; paper.style.transition = 'none'; paper.style.transform = ''; if (v) { stop(); if (tour) pause(); $('.wn-help').hidden = true; if (locked()) document.exitPointerLock?.(); planLevel = level ?? map.levelAt(player.pos.y); fillPlan(); hover.visible = false; for (const k in keys) keys[k] = false; A('closeplan').focus({ preventScroll: true }); } else A('plan').focus({ preventScroll: true }); dirty = true; }
  // from the plan into the room: the paper rushes up to the spot, then the room opens
  function dropIn(x, z, node, yaw) { const [x0, z0, x1, z1] = plans[levels[planLevel].id].box; learn('look'); learn('walk'); const land = () => dive(node, { yaw, zoomed: true }); if (calm.matches) { showPlan(false); return land(); } paper.style.transformOrigin = `${(x - x0) / (x1 - x0) * 100}% ${(z - z0) / (z1 - z0) * 100}%`; paper.style.transition = 'transform .5s cubic-bezier(.6,0,.9,.4)'; paper.style.transform = 'scale(5)'; setTimeout(() => { veil.style.opacity = 1; land(); showPlan(false); }, 400); }
  const roomNode = (r) => map.nearest(r.x, levels.find((l) => l.id === r.level).y + (r.dy || 0), r.z, { r: 2, tidy: false });
  function enter(r) { dropIn(...(r.dot || [r.x, r.z]), roomNode(r), r.yaw); }
  paper.addEventListener('click', (e) => { const q = paper.getBoundingClientRect(), [x0, z0, x1, z1] = plans[levels[planLevel].id].box, S = q.width / (x1 - x0), x = x0 + (e.clientX - q.left) / S, z = z0 + (e.clientY - q.top) / S; let best = null, bd = 22; for (const d of dots) { const l = Math.hypot(d.x - x, d.z - z) * S; if (l < bd) { bd = l; best = d; } } if (best) return enter(best.r); const y = levels[planLevel].y, a = map.nearest(x, y, z, { r: 1.8, down: 2, up: 1 }); if (a >= 0) dropIn(x, z, a, null); });

  // ---------------------------------------------------------------- tour
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, clockText = () => `${mmss(tour.t)} / ${mmss(film.len)}`;
  const tourUI = () => { $('.wn-tourbar').hidden = !tour; A('tour').hidden = !!tour; ui.classList.toggle('touring', !!tour); if (tour) { A('toggle').innerHTML = svg(tour.on ? 'pause' : 'play') + (tour.on ? '' : `<span style="color:inherit;min-width:0">${T().go}</span>`); A('toggle').setAttribute('aria-label', tour.on ? T().stop : T().go); $('.wn-tourbar>span').textContent = film ? clockText() : `${tour.i + 1} / ${stops.length}`; A('next').hidden = !!film; } chipsKey = '?'; locate(true); };
  function startTour() { learn('look'); learn('walk'); stop(); tour = { i: 0, on: true, wait: 0, t: 0 }; tourUI(); if (film) hover.visible = false; else visit(); }
  function visit() { const r = stops[tour.i], t = tour, node = roomNode(r); t.wait = -1; tourUI(); const done = () => { if (tour === t && t.on) { t.wait = 0; t.yaw0 = player.yaw; } }; const a = nodeHere(); if (a >= 0 && map.comp[a] === map.comp[node]) glide(node, { yaw: r.yaw, done, quick: true }); else dive(node, { yaw: r.yaw, done }); }
  // stepping out of the film: stand on the floor under the camera, looking where it looked
  function stepOut() { const p = cam.position, d = cam.getWorldDirection(new THREE.Vector3()); let a = map.nearest(p.x, p.y - player.eye, p.z, { r: 1.5, down: 1.2, up: 0.6 }); if (a < 0) return dive(first, { yaw: yaw0 }); place(a, Math.atan2(-d.x, -d.z)); player.pitch = clamp(Math.asin(clamp(d.y, -1, 1)), -0.5, 0.5); cam.fov = FOV; cam.updateProjectionMatrix(); }
  function pause() { if (!tour || !tour.on) return; tour.on = false; if (film) stepOut(); stop(); tourUI(); } function resume() { tour.on = true; if (!film) visit(); else stop(); tourUI(); } function endTour() { if (film && tour?.on) stepOut(); tour = null; stop(); tourUI(); }
  function toRoom(r) { if (tour) pause(); const node = roomNode(r), a = nodeHere(); if (a >= 0 && map.comp[a] === map.comp[node]) glide(node, { yaw: r.yaw, quick: true }); else dive(node, { yaw: r.yaw }); }
  const nextStop = () => { if (tour.i + 1 >= stops.length) return endTour(); tour.i++; tour.on = true; visit(); };

  // ---------------------------------------------------------------- words
  function words() { ui.lang = lang; const t = T(); A('tour').innerHTML = svg('play', 20) + t.tour; A('lang').textContent = t.lang; A('lang').setAttribute('aria-label', lang === 'ar' ? 'English' : 'العربية'); A('help').setAttribute('aria-label', t.help); $('.wn-map span').textContent = t.plan; A('plan').setAttribute('aria-label', t.plan); A('closeplan').setAttribute('aria-label', t.close); A('next').setAttribute('aria-label', t.next); A('end').setAttribute('aria-label', t.end); pad.setAttribute('aria-label', t.walk); sheet.setAttribute('aria-label', t.plan); $('.wn-list p').textContent = t.tapPlan; for (const q of [sheet, $('.wn-help'), $('.wn-lifts'), $('.wn-tourbar'), $('.wn-where')]) q.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('.wn-help').innerHTML = `<h2 class="wn-t">${t.help}</h2><dl>${[...t.keys, ...(ui.classList.contains('touch') ? [] : t.desk)].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`; const f = $('.wn-fl'); f.textContent = ''; levels.forEach((l, j) => { const b = document.createElement('button'); b.textContent = N(l.name); b.onclick = () => { planLevel = j; fillPlan(); }; f.appendChild(b); }); if (planOpen) fillPlan(); chipsKey = '?'; tourUI(); }
  ui.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'plan') showPlan(true); else if (a === 'closeplan') showPlan(false); else if (a === 'lang') { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('walk-lang', lang); } catch (x) {} words(); onLang?.(lang); } else if (a === 'help') { words(); $('.wn-help').hidden = !$('.wn-help').hidden; } else if (a === 'tour') startTour(); else if (a === 'toggle') tour.on ? pause() : resume(); else if (a === 'next') nextStop(); else if (a === 'end') endTour(); if (a !== 'plan') b.blur(); });
  addEventListener('resize', () => { dirty = true; if (planOpen) fitPlan(); });

  // ---------------------------------------------------------------- every frame; returns true when the picture changed
  const seen = [0, 0, 0, 0, 0, 0]; let miniT = 0, invite = -1, inviteT = 0, clock = 0;
  function update(dt) {
    clock += dt; if (off || planOpen) return false;
    if (film && tour?.on) { const s0 = Math.floor(tour.t); tour.t += dt; if (tour.t >= film.len) { tour = null; tourUI(); dive(first, { yaw: yaw0 }); return true; } else { film.cam(tour.t / film.len); if (Math.floor(tour.t) !== s0) $('.wn-tourbar>span').textContent = clockText(); player.pos.set(cam.position.x, player.pos.y, cam.position.z); if ((miniT -= dt) <= 0) { miniT = 0.1; const p = cam.position, a = map.nearest(p.x, p.y - player.eye, p.z, { r: 1, down: 1, up: 0.6, tidy: false }); if (a >= 0) { player.pos.y = map.Y[a]; locate(); } drawMini(); } return true; } }
    if (tour && tour.on && tour.wait >= 0 && !trip && !busy) { tour.wait += dt; player.yaw = tour.yaw0 + Math.sin(Math.min(1, tour.wait / 4.6) * Math.PI * 2) * (calm.matches ? 0 : 0.38); if (tour.wait > 4.8) nextStop(); }
    if (busy) { /* behind the veil */ } else if (trip) travel(dt); else {
      if (wheel) { const w = Math.abs(wheel) < 0.02 ? wheel : wheel * Math.min(1, dt * 5); wheel -= w; vf += (w / dt * 0.55 - vf) * 0.5; if (Math.abs(wheel) < 0.02) wheel = 0; }
      let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - drive.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); const run = keys.ShiftLeft || keys.ShiftRight; const t = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) - Math.sign(drive.x) * Math.max(0, Math.abs(drive.x) - 0.25) * 1.25; if (t) player.yaw += t * 1.8 * dt;
      const L = Math.hypot(f, s); if (L > 1) { f /= L; s /= L; } const top = run ? 4.2 : 2.1; if (!wheel || f) vf += (f * top - vf) * Math.min(1, dt * (f ? 7 : 10)); vs += (s * top - vs) * Math.min(1, dt * (s ? 7 : 10)); if (!f && Math.abs(vf) < 0.02) vf = 0; if (!s && Math.abs(vs) < 0.02) vs = 0; const X = player.pos.x, Y = player.pos.y, Z = player.pos.z; step(dt, vf * dt, vs * dt);
      if ((vf || vs) && map.nearest(player.pos.x, player.pos.y, player.pos.z, { r: 0.45, up: 0.36, tidy: false }) < 0) { player.pos.set(X, Y, Z); player.vy = 0; } // the walk map ends here: a pool, a drop
    }
    if (!pts.size && (spinY || spinP) && !tour?.on) { player.yaw += spinY * dt; player.pitch = clamp(player.pitch + spinP * dt, -1.35, 1.35); const k = Math.exp(-dt * 5.5); spinY *= k; spinP *= k; if (Math.abs(spinY) + Math.abs(spinP) < 0.02 || calm.matches) spinY = spinP = 0; }
    eyeY += (player.pos.y - eyeY) * (Math.abs(player.pos.y - eyeY) > 1.2 ? 1 : Math.min(1, dt * 11)); if (zoom > 1) { zoom = Math.max(1, zoom - (zoom - 0.985) * dt * 5); cam.fov = FOV * zoom; cam.updateProjectionMatrix(); dirty = true; }
    if ((vf || vs || trip) && cam.fov < FOV - 0.1 && !pts.size) { cam.fov += (FOV - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); dirty = true; }
    cam.position.set(player.pos.x, eyeY + player.eye, player.pos.z); cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    if (hoverAt && !trip && !busy && !pts.size && !tour?.on && !ui.classList.contains('touch') && !locked()) { const a = aim(...hoverAt); hoverAt = null; if (a < 0) hover.visible = false; else put(hover, a); dirty = true; }
    if (!walked && !trip && !tour && !vf && !vs && hintStep === 'walk') { if (invite < 0 || clock - inviteT > 0.6) { inviteT = clock; const d = [3.6, 3, 2.4, 1.8].map((l) => map.nearest(player.pos.x - Math.sin(player.yaw) * l, player.pos.y, player.pos.z - Math.cos(player.yaw) * l, { r: 0.8 })).find((a) => a >= 0); invite = d ?? -2; } if (invite >= 0) { put(goal, invite); goal.scale.setScalar(1 + 0.22 * Math.sin(clock * 4)); dirty = true; } } else if (invite >= 0) { invite = -3; if (!trip) goal.visible = false; dirty = true; } else if (invite === -1 || invite === -2) invite = -1;
    const now = [cam.position.x, cam.position.y, cam.position.z, player.yaw, player.pitch, cam.fov]; const change = now.some((v, i) => Math.abs(v - seen[i]) > 1e-4); if (change) { now.forEach((v, i) => (seen[i] = v)); locate(); miniT -= dt; if (miniT <= 0) { miniT = 0.05; drawMini(); } still = false; } else if (!still) { still = true; drawMini(); }
    const r = change || dirty; dirty = false; return r;
  }
  let still = false; const first = map.nearest(player.pos.x, player.pos.y, player.pos.z, { r: 6, down: 2, up: 1, tidy: false }), yaw0 = player.yaw; // where the visit begins
  words(); levels.forEach((l) => pic(l.id)); let known = false; try { known = !!localStorage.getItem('walk-known'); } catch (e) {}
  const api = { update, map, glide, dive, place, enter, showPlan, startTour, pause, resume, endTour, goTo, toRoom, aim, stop, get trip() { return trip; }, get tour() { return tour; }, get room() { return roomNow; }, get busy() { return busy; }, setTargets: (t) => { targets = t; }, redraw: () => { dirty = true; }, get lang() { return lang; }, setLang(l) { if (TXT[l] && l !== lang) { lang = l; words(); } }, active(v) { off = !v; ui.hidden = off; if (off) { if (planOpen) showPlan(false); if (tour) endTour(); stop(); hover.visible = goal.visible = false; for (const k in keys) keys[k] = false; if (locked()) document.exitPointerLock?.(); } else { cam.fov = FOV; cam.updateProjectionMatrix(); dirty = true; locate(true); } }, start() { locate(true); drawMini(); if (!known) showHint('look'); }, ui };
  return api;
}
