// Free walk: the visitor moves by himself. Everything solid in the model stops him, floors and stairs carry him.
import * as THREE from 'three';
const X0 = -8, Y0 = -7, H0 = -.5, NX = 990, NY = 500, NH = 176, C = .1, D = .05, EYE = 1.62, STEP = .31, RAD = .2;
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const UP = 4.07, LC = [16.87, 6.85], LA = [.879, .477], LB = [-.517, .856]; // the lift: its centre and its two axes
const lu = (x, y) => [(x - LC[0]) * LA[0] + (y - LC[1]) * LA[1], (x - LC[0]) * LB[0] + (y - LC[1]) * LB[1]], inCab = (x, y, m) => { const [a, b] = lu(x, y); return Math.abs(a) < 1.12 + m && Math.abs(b) < 1.2 + (m > 0 ? 0 : m); };
export const PLACES = [
  ['الساحة الأمامية', 41, 25.6, 0, 36, 15], ['المقهى', 10.4, 11.4, .03, 10.6, 5.6], ['المصعد', 20.4, 9.4, .03, 17, 6.8], ['التراس', 27.4, 14.4, UP, 40, 15], ['المعرض', 54, 9.6, UP, 53.6, 3], ['البار العلوي', 65.6, 5.4, UP, 71, 2.4], ['الساحة المسقوفة', 75.4, 11.6, 0, 64, 12]];

// solid model as small blocks, 10 x 10 x 5 cm, filled by sampling every triangle
export class Solid {
  constructor(kits) { const B = this.b = new Uint32Array(Math.ceil(NX * NY * NH / 32)), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
    for (const K of kits) for (const [k, list] of Object.entries(K.g)) { if (k === 'asphalt') continue; const soft = k === 'linen' || k === 'leather'; for (const g of list) { const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) { for (let j = 0; j < 3; j++) { a[j] = p[i + j]; b[j] = p[i + 3 + j] - a[j]; c[j] = p[i + 6 + j] - a[j]; }
        const lb = Math.hypot(...b), lc = Math.hypot(...c), ny = b[2] * c[0] - b[0] * c[2], ar = Math.hypot(b[1] * c[2] - b[2] * c[1], ny, b[0] * c[1] - b[1] * c[0]) || 1e-9, s = Math.abs(ny) / ar > .9 ? .085 : .045, n = Math.ceil(lb / s) || 1, m = Math.ceil(lc / s) || 1;
        for (let u = 0; u <= n; u++) { const U = u / n, e = Math.floor(m * (1 - U) + 1e-6); for (let v = 0; v <= e; v++) { const W = v / m, x = Math.floor((a[0] + b[0] * U + c[0] * W - X0) / C), y = Math.floor((-(a[2] + b[2] * U + c[2] * W) - Y0) / C), h = Math.floor((a[1] + b[1] * U + c[1] * W - H0) / D - .02); if (x < 0 || y < 0 || h < 0 || x >= NX || y >= NY || h >= NH) continue; const q = (y * NX + x) * NH + h; B[q >> 5] |= 1 << (q & 31); if (soft && h + 10 < NH) B[(q + 10) >> 5] |= 1 << ((q + 10) & 31); } } } } } }
  at(x, y, h) { if (x < 0 || y < 0 || h < 0 || x >= NX || y >= NY || h >= NH) return 0; const q = (y * NX + x) * NH + h; return this.b[q >> 5] >>> (q & 31) & 1; }
  floor(x, y, h) { if (inCab(x, y, .18) && (h < 1 || h > 3.4)) return h > 3.4 ? UP : .02; // the lift cabin
    const i = Math.floor((x - X0) / C), j = Math.floor((y - Y0) / C), k = Math.floor((h + STEP - H0) / D); let best = -.25;
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) for (let t = k; t >= 0 && H0 + (t + 1) * D > best; t--) if (this.at(i + a, j + b, t)) { best = H0 + (t + 1) * D - .02; break; } return best; }
  hit(x, y, h) { const i = Math.floor((x - X0) / C), j = Math.floor((y - Y0) / C), k0 = Math.floor((h + STEP + .03 - H0) / D), k1 = Math.floor((h + 1.62 - H0) / D); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const dx = X0 + (i + a + .5) * C - x, dy = Y0 + (j + b + .5) * C - y; if (dx * dx + dy * dy > RAD * RAD) continue; for (let k = k0; k <= k1; k++) if (this.at(i + a, j + b, k)) return true; } return x < -7.5 || x > 90 || y < -4.6 || y > 42; }
}
export class Walker {
  constructor(S) { this.S = S; this.x = 0; this.y = 0; this.h = 0; this.eh = 0; this.yaw = 0; this.pitch = 0; this.lift = 0; }
  put(x, y, h, lx, ly) { let best = [x, y]; for (let r = 0; r < 25; r++) { let ok = false; for (let a = 0; a < 16; a++) { const u = x + Math.cos(a * .393) * r * .12, v = y + Math.sin(a * .393) * r * .12; if (!this.S.hit(u, v, h) && Math.abs(this.S.floor(u, v, h) - h) < .3) { best = [u, v]; ok = true; break; } } if (ok) break; } [this.x, this.y] = best; this.h = this.eh = this.S.floor(...best, h); this.yaw = Math.atan2(ly - this.y, lx - this.x); this.pitch = 0;  }
  try(x, y) { const f = this.S.floor(x, y, this.h); if (this.h - f > .45 || this.S.hit(x, y, Math.max(f, this.h - .06))) return false; this.x = x; this.y = y; this.h = f; return true; }
  move(dx, dy) { const n = Math.ceil(Math.hypot(dx, dy) / .06) || 1; let ok = true; dx /= n; dy /= n; for (let i = 0; i < n; i++) if (!this.try(this.x + dx, this.y + dy)) { ok = false; if (!this.try(this.x + dx, this.y)) this.try(this.x, this.y + dy); } return ok; }
  get inLift() { return inCab(this.x, this.y, -.12) && (this.h < 1 || this.h > 3.4); }
  get zone() { const { x, y, h } = this; if (h > 1.9) return x < 51.4 || (y > 11.5 && x < 60) ? 'terrace' : x < 58.6 ? 'gallery' : 'bar'; return x < 15 && y < 14 ? 'cafe' : x < 24 && y < 12 ? 'lobby' : 'end'; }
}

export function freeWalk({ kits, dress, camera, onExit }) { // dress(walker, eve, liftHeight, doorsShut) sets light and materials
  const root = document.getElementById('walk'), pad = root.querySelector('.pad'), nub = root.querySelector('.nub'), liftB = root.querySelector('.lift'), sunB = root.querySelector('.sun'), row = root.querySelector('.places'), keys = {}, mv = [0, 0], ptr = new Map(); let S, W, on = false, eve = false, ride = 0, rideDir = 0, moved = true, hinted = false;
  for (const P of PLACES) { const b = document.createElement('button'); b.textContent = P[0]; b.onclick = () => { go(P); b.blur(); }; row.append(b); P.b = b; }
  const go = P => { if (ride) return; W.put(...P.slice(1)); moved = true; };
  sunB.onclick = () => { eve = !eve; sunB.textContent = eve ? 'نهار' : 'غروب'; sunB.blur(); moved = true; };
  root.querySelector('.back').onclick = () => { stop(); };
  liftB.onclick = () => { if (!ride && W.inLift) { ride = .0001; rideDir = W.h > 3.4 ? -1 : 1; } liftB.blur(); };
  const CODE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => { if (!on) return; if (e.code === 'Escape') return stop(); if (e.code === 'KeyE') return liftB.onclick(); if (CODE[e.code]) { keys[CODE[e.code]] = 1; e.preventDefault(); seen(); } else if (e.code === 'Space' && e.target === document.body) e.preventDefault(); }); addEventListener('keyup', e => { delete keys[CODE[e.code]]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  const seen = () => { if (!hinted) { hinted = true; root.classList.add('seen'); } };
  root.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const isPad = !!e.target.closest('.pad'); ptr.set(e.pointerId, { pad: isPad, x: e.clientX, y: e.clientY }); root.setPointerCapture(e.pointerId); if (isPad) stick(e); seen(); e.preventDefault(); });
  const stick = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } mv[0] = x; mv[1] = -y; nub.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
  root.addEventListener('pointermove', e => { const q = ptr.get(e.pointerId); if (!q) return; if (q.pad) return stick(e); const k = 2.6 / Math.min(innerWidth, innerHeight) * (e.pointerType === 'touch' ? 1.15 : 1); W.yaw += (e.clientX - q.x) * k; W.pitch = cl(W.pitch + (e.clientY - q.y) * k, -1.1, 1.1); q.x = e.clientX; q.y = e.clientY; moved = true; });
  const up = e => { const q = ptr.get(e.pointerId); if (q?.pad) { mv[0] = mv[1] = 0; nub.style.transform = ''; } ptr.delete(e.pointerId); }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('contextmenu', e => e.preventDefault());
  root.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  function start(i = 0) { S ??= new Solid(kits); W ??= new Walker(S); on = true; document.body.classList.add('walking'); W.put(...PLACES[i].slice(1)); moved = true; }
  function stop() { if (!on || ride) return; on = false; document.body.classList.remove('walking'); for (const k in keys) delete keys[k]; mv[0] = mv[1] = 0; ptr.clear(); onExit(); }
  function tick(dt) { // seconds; true when the picture has to be drawn again
    dt = Math.min(dt, .06); let shut = 0, lh = W.h > 3.4 ? 4.05 : 0;
    if (ride) { ride += dt; const t = ride, k = cl((t - .9) / 2.6, 0, 1), s = k * k * (3 - 2 * k), a = rideDir > 0 ? s : 1 - s; shut = Math.min(cl(t / .8, 0, 1), cl((4.5 - t) / .8, 0, 1)); lh = 4.05 * a; W.eh = .02 + lh; if (t >= 4.5) { ride = 0; W.h = W.eh = rideDir > 0 ? UP : .02; shut = 0; } moved = true; }
    else { const f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) + mv[1], r = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + mv[0], tn = (keys.tl ? 1 : 0) - (keys.tr ? 1 : 0); if (tn) { W.yaw += tn * dt * 1.7; moved = true; }
      const l = Math.hypot(f, r); if (l > .06) { const v = (keys.run ? 4.6 : 2.5) * dt / Math.max(1, l), c = Math.cos(W.yaw), s = Math.sin(W.yaw); W.move((f * c + r * s) * v, (f * s - r * c) * v); moved = true; } const d = W.h - W.eh; if (Math.abs(d) > .002) { W.eh += d * Math.min(1, dt * 9); moved = true; } }
    liftB.hidden = !W.inLift || !!ride; if (!liftB.hidden) liftB.textContent = W.h > 3.4 ? 'انزل للدور الأرضي' : 'اطلع للتراس';
    if (!moved) return false; moved = false; dress(W, eve, lh, shut); const e = W.eh + EYE; camera.up.set(0, 1, 0); camera.position.set(W.x, e, -W.y); camera.lookAt(W.x + Math.cos(W.yaw) * Math.cos(W.pitch), e + Math.sin(W.pitch), -(W.y + Math.sin(W.yaw) * Math.cos(W.pitch))); return true; }
  return { start, stop, tick, wake: () => { moved = true; }, get on() { return on; }, get w() { return W; }, get ride() { return ride; }, press: () => liftB.onclick(), set eve(v) { if (v !== eve) sunB.onclick(); } };
}
