/* ==================== physics ==================== */
/**
 * Advances one car by dt seconds: applies throttle, brake, drag, grip and steering, moves it, then resolves wall hits.
 * Velocity is split into a forward part (vf) and a sideways part (vl) in the car frame so grip can kill the sideways part.
 * @param {object} c Car (x, y, a, vx, vy, W, L). Position, angle and velocity are updated in place.
 * @param {number} dt Time step in seconds.
 * @param {{accel:number,maxV:number,brake:number,grip:number,turn:number}} spec Handling values (see SPEC, mySpec).
 * @param {{thr:number,str:number,hand:boolean}} ctrl Throttle -1..1, steering -1..1, handbrake.
 * @returns {{imp:number,vf:number,vl:number,tt:number}} imp: strongest wall impact speed this step (px/s); vf, vl: forward and sideways
 * speed before the move; tt: tile type under the car.
 * Uses/changes: reads SURF via tileAt; writes c; collideWorld may push c and change its velocity.
 */
function stepCar(c, dt, spec, ctrl) {
  const ca = Math.cos(c.a),
    sa = Math.sin(c.a);
  let vf = c.vx * ca + c.vy * sa,
    vl = -c.vx * sa + c.vy * ca;
  const tt = tileAt(Math.floor(c.x / TS), Math.floor(c.y / TS)),
    sf = SURF[tt] || SURF[1];
  const maxV = spec.maxV * sf.sp;
  // Forward throttle brakes first if the car is rolling backwards, otherwise accelerates and fades out near maxV.
  // Reverse (thr < 0) brakes while rolling forward, then backs up slowly (capped near 0.4 * maxV).
  if (ctrl.thr > 0) {
    if (vf < -10) vf += spec.brake * dt;
    else vf += spec.accel * ctrl.thr * Math.max(0, 1 - vf / maxV) * dt;
  } else if (ctrl.thr < 0) {
    if (vf > 10) vf -= spec.brake * dt * -ctrl.thr;
    else vf -= spec.accel * 0.55 * -ctrl.thr * Math.max(0, 1 + vf / (maxV * 0.4)) * dt;
  }
  // Rolling drag: stronger when off the throttle. The handbrake adds more drag.
  vf -= Math.sign(vf) * Math.min(Math.abs(vf), (ctrl.thr === 0 ? 70 : 22) * dt);
  if (ctrl.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 80 * dt);
  if (vf > maxV) vf -= (vf - maxV) * 3 * dt;
  // Grip damps the sideways velocity; the handbrake leaves only 16% of the grip so the car slides.
  vl *= Math.exp(-spec.grip * sf.grip * (ctrl.hand ? 0.16 : 1) * dt);
  const sp = Math.abs(vf),
    dir = vf >= 0 ? 1 : -1;
  // Steering needs some speed (full effect from 45 px/s), eases off at high speed, flips when reversing,
  // and turns 50% faster with the handbrake.
  c.a += ((ctrl.str * spec.turn * Math.min(1, sp / 45) * dir) / (1 + sp / 230)) * (ctrl.hand ? 1.5 : 1) * dt;
  c.vx = ca * vf - sa * vl;
  c.vy = sa * vf + ca * vl;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  return {imp: collideWorld(c), vf, vl, tt};
}
/**
 * Pushes a car out of solid tiles and palm trunks and bounces its velocity off them.
 * The body is approximated by 2 circles (3 for long vehicles, L > 30) spaced along its length.
 * @param {object} c Car (x, y, a, vx, vy, W, L). Position, velocity and angle are changed in place.
 * @returns {number} Strongest impact speed in px/s (0 if nothing was hit); callers use it for damage and sound.
 * Uses/changes: reads palmGrid (list of palms per tile, index ty * MW + tx).
 */
function collideWorld(c) {
  const ca = Math.cos(c.a),
    sa = Math.sin(c.a),
    r = c.W * 0.5 + 0.5,
    n = c.L > 30 ? 3 : 2,
    offs = n === 2 ? [-0.22, 0.22] : [-0.3, 0, 0.3];
  let imp = 0;
  for (const o of offs) {
    const off = o * c.L;
    let px = c.x + ca * off,
      py = c.y + sa * off;
    const tx0 = Math.floor((px - r) / TS),
      tx1 = Math.floor((px + r) / TS),
      ty0 = Math.floor((py - r) / TS),
      ty1 = Math.floor((py + r) / TS);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        if (!solidTile(tx, ty)) continue;
        const nxp = clamp(px, tx * TS, tx * TS + TS),
          nyp = clamp(py, ty * TS, ty * TS + TS);
        let dx = px - nxp,
          dy = py - nyp,
          d2 = dx * dx + dy * dy,
          nx,
          ny,
          pen;
        if (d2 >= r * r) continue;
        // Circle centre outside the tile: push out along the line from the nearest tile point.
        // Centre inside the tile (else branch): push out through the nearest tile edge.
        if (d2 > 1e-4) {
          const d = Math.sqrt(d2);
          nx = dx / d;
          ny = dy / d;
          pen = r - d;
        } else {
          const l = px - tx * TS,
            rt = tx * TS + TS - px,
            u = py - ty * TS,
            dn = ty * TS + TS - py,
            m = Math.min(l, rt, u, dn);
          if (m === l) {
            nx = -1;
            ny = 0;
          } else if (m === rt) {
            nx = 1;
            ny = 0;
          } else if (m === u) {
            nx = 0;
            ny = -1;
          } else {
            nx = 0;
            ny = 1;
          }
          pen = m + r;
        }
        c.x += nx * pen;
        c.y += ny * pen;
        px += nx * pen;
        py += ny * pen;
        const vn = c.vx * nx + c.vy * ny;
        if (vn < 0) {
          imp = Math.max(imp, -vn);
          // Cancel the inward speed and add a 25% bounce, plus a little energy loss.
          c.vx -= 1.25 * vn * nx;
          c.vy -= 1.25 * vn * ny;
          c.vx *= 0.985;
          c.vy *= 0.985;
          if (vn < -8) {
            // Hard hits away from the car centre twist the car (torque = lever arm x normal).
            const tq = ca * off * ny - sa * off * nx;
            c.a += tq * -vn * 0.0003;
          }
        }
      }
    // palms
    const kx0 = Math.floor((px - 12) / TS),
      kx1 = Math.floor((px + 12) / TS),
      ky0 = Math.floor((py - 12) / TS),
      ky1 = Math.floor((py + 12) / TS);
    for (let ty = ky0; ty <= ky1; ty++)
      for (let tx = kx0; tx <= kx1; tx++) {
        const l = palmGrid[ty * MW + tx];
        if (!l) continue;
        for (const p of l) {
          const dx = px - p.x,
            dy = py - p.y,
            rr = r + 2.6,
            d2 = dx * dx + dy * dy;
          if (d2 < rr * rr && d2 > 1e-4) {
            const d = Math.sqrt(d2),
              nx = dx / d,
              ny = dy / d,
              pen = rr - d;
            c.x += nx * pen;
            c.y += ny * pen;
            px += nx * pen;
            py += ny * pen;
            const vn = c.vx * nx + c.vy * ny;
            if (vn < 0) {
              imp = Math.max(imp, -vn);
              c.vx -= 1.2 * vn * nx;
              c.vy -= 1.2 * vn * ny;
            }
          }
        }
      }
  }
  return imp;
}
/**
 * Returns the collision circles of a car, using the same layout as collideWorld.
 * @param {object} c Car (x, y, a, W, L).
 * @returns {Array<[number,number,number]>} List of [x, y, radius] in world pixels.
 */
function circles(c) {
  const ca = Math.cos(c.a),
    sa = Math.sin(c.a),
    r = c.W * 0.5 + 0.5,
    offs = c.L > 30 ? [-0.3, 0, 0.3] : [-0.22, 0.22];
  return offs.map(o => [c.x + ca * o * c.L, c.y + sa * o * c.L, r]);
}
/**
 * Resolves a collision between two cars: separates overlapping circles by mass share and exchanges an impulse.
 * @param {object} a Car (x, y, vx, vy, mass, W, L), changed in place.
 * @param {object} b Other car, changed in place.
 * @returns {number} Closing speed of the hardest contact in px/s, or 0 if the cars did not collide.
 * Called from 31-update.js for car pairs.
 */
function carVsCar(a, b) {
  const ca = circles(a),
    cb = circles(b);
  let imp = 0,
    hit = false;
  for (const A of ca)
    for (const B of cb) {
      const dx = A[0] - B[0],
        dy = A[1] - B[1],
        rr = A[2] + B[2],
        d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 < 1e-6) continue;
      const d = Math.sqrt(d2),
        nx = dx / d,
        ny = dy / d,
        pen = rr - d,
        ma = a.mass,
        mb = b.mass,
        tm = ma + mb;
      a.x += (nx * pen * mb) / tm;
      a.y += (ny * pen * mb) / tm;
      b.x -= (nx * pen * ma) / tm;
      b.y -= (ny * pen * ma) / tm;
      A[0] += (nx * pen * mb) / tm;
      A[1] += (ny * pen * mb) / tm;
      B[0] -= (nx * pen * ma) / tm;
      B[1] -= (ny * pen * ma) / tm;
      const vr = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vr < 0) {
        // Impulse along the normal; 1.3 means a bounce of 0.3 (1 + restitution).
        const j = (-1.3 * vr) / (1 / ma + 1 / mb);
        a.vx += (j / ma) * nx;
        a.vy += (j / ma) * ny;
        b.vx -= (j / mb) * nx;
        b.vy -= (j / mb) * ny;
        if (-vr > imp) imp = -vr;
        hit = true;
      }
    }
  return hit ? imp : 0;
}
/**
 * Line-of-sight test: samples the segment every ~6 px and checks that none of the points is a solid tile.
 * @param {number} x0 Start x (world px).
 * @param {number} y0 Start y (world px).
 * @param {number} x1 End x (world px).
 * @param {number} y1 End y (world px).
 * @returns {boolean} True if the line is free of solid tiles.
 * Used by cops, passengers and the theft code to decide who can see whom.
 */
function clearLine(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0),
    n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (solidTile(Math.floor((x0 + (x1 - x0) * t) / TS), Math.floor((y0 + (y1 - y0) * t) / TS))) return false;
  }
  return true;
}
