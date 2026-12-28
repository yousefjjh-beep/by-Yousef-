// walk-body.js: the visitor's feet, for houses that know their walls as plan rectangles.
// blocked(x, z, y) says whether a person standing at that height would touch something; ground(x, z, y) gives the floor under them, or null.
export function makeStep(player, { blocked, ground, home = null }) {
  return function step(dt, f = 0, s = 0) { // f, s = metres forward and sideways this frame
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = -fz, rz = fx, dx = fx * f + rx * s, dz = fz * f + rz * s, p = player.pos, x0 = p.x, z0 = p.z;
    const stuck = blocked(p.x, p.z, p.y); // placed against something, like a sofa: let the first step out
    if (stuck || !blocked(p.x + dx, p.z, p.y)) p.x += dx;
    if (stuck || !blocked(p.x, p.z + dz, p.y)) p.z += dz;
    // walking into the edge of a doorway: slide along to the opening instead of stopping dead
    const want = Math.hypot(dx, dz), px = p.x - x0, pz = p.z - z0;
    if (want > 1e-4 && px * dx + pz * dz < want * want * 0.4) { const ux = dx / want, uz = dz / want;
      find: for (let o = 0.08; o <= 0.56; o += 0.08) for (const q of [o, -o]) { const sx = -uz * q, sz = ux * q; if (blocked(p.x + sx, p.z + sz, p.y) || blocked(p.x + sx + ux * 0.35, p.z + sz + uz * 0.35, p.y)) continue; const m = Math.min(want * 0.8, Math.abs(q)) * Math.sign(q); if (!blocked(p.x - uz * m, p.z + ux * m, p.y)) { p.x -= uz * m; p.z += ux * m; } break find; } }
    const g = ground(p.x, p.z, p.y);
    if (g !== null && g <= p.y + 0.55 && g >= p.y - 0.05) { p.y = g; player.vy = 0; } else { player.vy -= 9.8 * dt; p.y += player.vy * dt; if (g !== null && p.y < g) { p.y = g; player.vy = 0; } }
    if (p.y < -20 && home) { p.set(...home); player.vy = 0; }
  };
}
