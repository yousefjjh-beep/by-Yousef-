// walk-map.js: where a visitor can stand in a house, and the way from one spot to another.
// Data comes from tools/build-map (one JSON per house). No dependencies.
export class WalkMap {
  constructor(data, levels) {
    this.C = data.cell; this.x0 = data.x0; this.z0 = data.z0 || 0; this.levels = levels; // levels: [{ id, y, band }], band = how far from y still counts as that floor
    let n = 0; for (const r of data.runs) n += r[2];
    this.n = n; this.I = new Int16Array(n); this.K = new Int16Array(n); this.Y = new Float32Array(n); this.comp = new Uint8Array(n); this.room = new Int16Array(n); this.furn = new Uint8Array(n); this.clear = new Uint8Array(n);
    this.cells = new Map(); let a = 0;
    for (const [k, i0, len, y, comp, room, furn] of data.runs) for (let q = 0; q < len; q++, a++) {
      this.I[a] = i0 + q; this.K[a] = k; this.Y[a] = y / 100; this.comp[a] = comp; this.room[a] = room; this.furn[a] = furn;
      const key = this.key(i0 + q, k), l = this.cells.get(key); if (l) l.push(a); else this.cells.set(key, [a]);
    }
    this.clearance(); this.findStairs();
  }
  key(i, k) { return i * 4096 + k; }
  x(a) { return this.x0 + (this.I[a] + 0.5) * this.C; }
  z(a) { return this.z0 + (this.K[a] + 0.5) * this.C; }
  around(a, out = []) { // neighbours one cell away that a person can step to
    out.length = 0; const i = this.I[a], k = this.K[a], y = this.Y[a];
    for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) { if (!di && !dk) continue; const l = this.cells.get(this.key(i + di, k + dk)); if (l) for (const b of l) if (Math.abs(this.Y[b] - y) <= 0.42) out.push(b); }
    return out;
  }
  clearance() { // distance (in cells) to the nearest wall or drop, 1 = right beside it
    const q = [], nb = [];
    for (let a = 0; a < this.n; a++) { this.around(a, nb); let c = 0; const seen = new Set(); for (const b of nb) seen.add(this.key(this.I[b], this.K[b])); c = seen.size; if (c < 8) { this.clear[a] = 1; q.push(a); } }
    for (let h = 0; h < q.length; h++) { const a = q[h]; this.around(a, nb); for (const b of nb) if (!this.clear[b]) { this.clear[b] = Math.min(250, this.clear[a] + 1); q.push(b); } }
  }
  levelAt(y) { let best = 0, d = 1e9; this.levels.forEach((l, j) => { const e = Math.abs(l.y - y); if (e < d) { d = e; best = j; } }); return best; }
  onLevel(y) { const j = this.levelAt(y); return Math.abs(this.levels[j].y - y) < (this.levels[j].band || 0.3) ? j : -1; }
  findStairs() { // every stair or ramp that joins two floors, with a standing spot at each end
    this.stairs = []; const seen = new Uint8Array(this.n), nb = [];
    for (let s = 0; s < this.n; s++) {
      if (seen[s] || this.onLevel(this.Y[s]) >= 0) continue; const st = [s]; seen[s] = 1; const ends = new Map(); let count = 0;
      while (st.length) { const a = st.pop(); count++; for (const b of this.around(a, nb)) { const l = this.onLevel(this.Y[b]); if (l < 0) { if (!seen[b]) { seen[b] = 1; st.push(b); } } else { if (!ends.has(l)) ends.set(l, []); ends.get(l).push(b); } } }
      if (ends.size > 1 && count > 12) { const e = []; for (const [l, list] of ends) { // the roomiest spot about a metre past the last step
          let best = list[0], bs = -1; for (const a of list) for (const b of this.within(a, 1.1)) { if (Math.abs(this.Y[b] - (this.levels[l].band ? this.Y[a] : this.levels[l].y)) > 0.1 || this.furn[b]) continue; const sc = Math.min(3, this.clear[b]) + 1.5 * Math.hypot(this.x(b) - this.x(a), this.z(b) - this.z(a)); if (sc > bs) { bs = sc; best = b; } }
          e.push({ level: l, node: best, foot: list[list.length >> 1] }); } this.stairs.push(e); }
    }
  }
  within(a, r) { // spots reachable from a in a few steps, on the same floor
    const out = [a], seen = new Set([a]), nb = []; for (let h = 0, end = 1, d = 0; d < Math.round(r / this.C); d++, end = out.length) for (; h < end; h++) for (const b of this.around(out[h], nb)) if (!seen.has(b) && Math.abs(this.Y[b] - this.Y[a]) < 0.32 && !(this.I[b] !== this.I[out[h]] && this.K[b] !== this.K[out[h]])) { seen.add(b); out.push(b); }
    return out;
  }
  // nearest standing spot to a point; y is the height of what was pointed at (floor, table, wall)
  nearest(x, y, z, { r = 2.5, down = 0.6, up = 0.45, comp = -1, tidy = true } = {}) {
    const i0 = Math.floor((x - this.x0) / this.C), k0 = Math.floor((z - this.z0) / this.C), R = Math.ceil(r / this.C); let best = -1, bs = 1e9;
    for (let q = 0; q <= R; q++) { if ((q - 1) * this.C > bs) break;
      for (let di = -q; di <= q; di++) for (let dk = -q; dk <= q; dk += (Math.abs(di) === q ? 1 : 2 * q || 1)) { const l = this.cells.get(this.key(i0 + di, k0 + dk)); if (!l) continue;
        for (const a of l) { const dy = this.Y[a] - y; if (dy > up || dy < -down || (comp >= 0 && this.comp[a] !== comp)) continue;
          const s = Math.hypot(this.x(a) - x, this.z(a) - z) + 0.4 * Math.abs(dy) + (tidy ? (this.furn[a] ? 0.8 : 0) + (this.clear[a] < 2 ? 0.2 : 0) : 0); if (s < bs) { bs = s; best = a; } } } }
    return best;
  }
  // shortest comfortable way (A*): keeps off furniture and away from walls where there is room
  route(a, b, limit = 200) {
    if (this.comp[a] !== this.comp[b]) return null; const n = this.n; this.g ||= new Float32Array(n); this.from ||= new Int32Array(n); this.g.fill(1e9); const g = this.g, from = this.from, nb = [];
    const bx = this.x(b), bz = this.z(b), H = (q) => Math.hypot(this.x(q) - bx, this.z(q) - bz);
    const hs = [], hv = []; const push = (v, s) => { let i = hs.length; hs.push(s); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hs[p] <= s) break; hs[i] = hs[p]; hv[i] = hv[p]; i = p; } hs[i] = s; hv[i] = v; };
    const pop = () => { const v = hv[0], s = hs.pop(), w = hv.pop(), len = hs.length; if (len) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= len) break; if (c + 1 < len && hs[c + 1] < hs[c]) c++; if (hs[c] >= s) break; hs[i] = hs[c]; hv[i] = hv[c]; i = c; } hs[i] = s; hv[i] = w; } return v; };
    g[a] = 0; from[a] = -1; push(a, H(a)); const done = new Uint8Array(n);
    while (hs.length) { const q = pop(); if (done[q]) continue; done[q] = 1; if (q === b) break; if (g[q] > limit * 6) return null;
      for (const m of this.around(q, nb)) { if (done[m]) continue; const di = this.I[m] - this.I[q], dk = this.K[m] - this.K[q]; if (di && dk && !(this.near(this.I[q] + di, this.K[q], this.Y[q]) >= 0 && this.near(this.I[q], this.K[q] + dk, this.Y[q]) >= 0)) continue; // no cutting across corners
        const w = this.C * Math.hypot(di, dk) * (1 + (this.furn[m] ? 7 : 0) + (this.clear[m] < 2 ? 2.2 : this.clear[m] < 3 ? 0.6 : 0)); const s = g[q] + w; if (s < g[m]) { g[m] = s; from[m] = q; push(m, s + H(m)); } } }
    if (!done[b]) return null; const p = []; for (let q = b; q >= 0; q = from[q]) p.push(q); return p.reverse();
  }
  near(i, k, y) { const l = this.cells.get(this.key(i, k)); if (l) for (const a of l) if (Math.abs(this.Y[a] - y) <= 0.42) return a; return -1; }
  // is the straight line between two spots free to walk?
  straight(a, b, min = 2) { const x0 = this.x(a), z0 = this.z(a), dx = this.x(b) - x0, dz = this.z(b) - z0, L = Math.hypot(dx, dz), N = Math.ceil(L / (this.C * 0.45)); let y = this.Y[a]; const rise = this.Y[b] - y;
    for (let q = 1; q <= N; q++) { const t = q / N, m = this.near(Math.floor((x0 + dx * t - this.x0) / this.C), Math.floor((z0 + dz * t - this.z0) / this.C), y); if (m < 0 || this.furn[m] || (this.clear[m] < min && q < N - 1 && q > 1)) return false; if (Math.abs(this.Y[m] - (this.Y[a] + rise * t)) > 0.3) return false; y = this.Y[m]; } return Math.abs(y - this.Y[b]) < 0.45; }
  // a route as a smooth line of points [x, y, z]
  line(from, a, b) {
    const r = this.route(a, b); if (!r) return null; const keep = [r[0]]; let i = 0;
    while (i < r.length - 1) { let j = Math.min(r.length - 1, i + 60); while (j > i + 1 && !this.straight(r[i], r[j], Math.min(2, this.clear[r[i]], this.clear[r[j]]))) j = j - i > 12 ? j - 4 : j - 1; keep.push(r[j]); i = j; }
    let p = keep.map((q) => [this.x(q), this.Y[q], this.z(q)]); p[0] = [from[0], this.Y[a], from[1]];
    // round the corners, never further than 0.45 m from them, so the walk stays inside the free space
    const out = [p[0]]; for (let q = 1; q < p.length - 1; q++) { const [A, B, D] = [p[q - 1], p[q], p[q + 1]]; const cut = (P) => { const l = Math.hypot(P[0] - B[0], P[2] - B[2]) || 1, t = Math.min(0.45, 0.45 * l) / l; return [B[0] + (P[0] - B[0]) * t, B[1] + (P[1] - B[1]) * t, B[2] + (P[2] - B[2]) * t]; }; const s = cut(A), e = cut(D); for (let t = 0; t <= 4; t++) { const u = t / 4, v = 1 - u; out.push([0, 1, 2].map((c) => v * v * s[c] + 2 * u * v * B[c] + u * u * e[c])); } }
    if (p.length > 1) out.push(p[p.length - 1]); return out;
  }
  height(x, z, y) { const a = this.near(Math.floor((x - this.x0) / this.C), Math.floor((z - this.z0) / this.C), y); return a < 0 ? null : this.Y[a]; }
  // the direction with the longest free view from a spot
  openYaw(a) { let best = 0, bl = -1; for (let q = 0; q < 16; q++) { const yaw = q * Math.PI / 8, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let l = 0; for (; l < 9; l += this.C) { const m = this.near(Math.floor((this.x(a) + dx * l - this.x0) / this.C), Math.floor((this.z(a) + dz * l - this.z0) / this.C), this.Y[a]); if (m < 0) break; } if (l > bl) { bl = l; best = yaw; } } return best; }
}
