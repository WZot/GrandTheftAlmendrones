// Pigeons in the parks: small flocks that peck on the paths and the grass, walk a few steps, and burst into flight when the
// player, a car or a passer-by comes close. They fly a short way, circle down and land again somewhere else in the same park.
// Uses: PARKS, tiles, idx, T, TS, me, cars, S, CX, CY, VW, VH, ctx, rand. Called by: updateAnimals (update) and render (drawPigeons).
/* ==================== pigeons ==================== */
// All pigeons: {pk, x, y, z (height above the ground), vx, vy, st ('peck', 'walk' or 'fly'), t (timer), face, ph}.
let pigeons = [],
  pigeonSrc = null;
/**
 * True when a world position is open ground a pigeon may stand on: a paved or grass tile of the park, outside any zoo pen.
 * @param {Object} pk Park. @param {number} x World x. @param {number} y World y.
 */
function pigeonOk(pk, x, y) {
  const tx = Math.floor(x / TS),
    ty = Math.floor(y / TS);
  if (tx < pk.x0 || tx > pk.x1 || ty < pk.y0 || ty > pk.y1) return false;
  const t = tiles[idx(tx, ty)];
  if (t !== T.PLAZA && t !== T.GRASS) return false;
  for (const q of pk.pens || []) if (tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1) return false;
  return true;
}
/**
 * A random spot for a pigeon in a park, near a given point when one is given (within r pixels). Paths are preferred.
 * @returns {{x:number,y:number}|null} World position, or null when none was found.
 */
function pigeonSpot(pk, nx, ny, r) {
  for (let t = 0; t < 40; t++) {
    const x = nx === undefined ? rand(pk.x0 * TS, (pk.x1 + 1) * TS) : nx + rand(-r, r),
      y = ny === undefined ? rand(pk.y0 * TS, (pk.y1 + 1) * TS) : ny + rand(-r, r);
    if (!pigeonOk(pk, x, y)) continue;
    if (tiles[idx(Math.floor(x / TS), Math.floor(y / TS))] === T.GRASS && Math.random() < 0.5) continue;
    return {x, y};
  }
  return null;
}
/**
 * Moves the pigeons: pecking and strolling on the ground, scattering when something comes near, and landing again.
 * @param {number} dt Seconds. Uses/changes: pigeons, pigeonSrc.
 */
function updatePigeons(dt) {
  if (pigeonSrc !== PARKS) {
    pigeonSrc = PARKS;
    pigeons = [];
    for (const pk of PARKS) {
      const n = pk.kind === 'zoo' ? 4 : 7;
      for (let i = 0; i < n; i++) {
        const p = pigeonSpot(pk);
        if (p)
          pigeons.push({
            pk,
            x: p.x,
            y: p.y,
            z: 0,
            vx: 0,
            vy: 0,
            st: 'peck',
            t: rand(0.5, 3),
            face: Math.random() < 0.5 ? -1 : 1,
            ph: rand(0, 6)
          });
      }
    }
  }
  for (const b of pigeons) {
    // only pigeons near the screen are simulated in full; far ones just stay put
    if (Math.abs(b.x - me.x) > 700 || Math.abs(b.y - me.y) > 500) continue;
    b.ph += dt * (b.st === 'fly' ? 22 : 6);
    if (b.st !== 'fly') {
      // what scares them: the player close by (a fast approach scares them from further away), a moving car, a walker
      let fx = 0,
        fy = 0,
        scare = false;
      const dm = Math.hypot(b.x - me.x, b.y - me.y),
        sp = Math.hypot(me.vx || 0, me.vy || 0);
      if (dm < 22 + Math.min(40, sp * 0.3)) {
        scare = true;
        fx = b.x - me.x;
        fy = b.y - me.y;
      }
      if (!scare)
        for (const c of cars) {
          if (Math.abs(c.x - b.x) > 60 || Math.abs(c.y - b.y) > 60) continue;
          if (Math.hypot(c.vx || 0, c.vy || 0) > 25 && Math.hypot(c.x - b.x, c.y - b.y) < 44) {
            scare = true;
            fx = b.x - c.x;
            fy = b.y - c.y;
            break;
          }
        }
      if (scare) {
        const d = Math.hypot(fx, fy) || 1;
        b.st = 'fly';
        b.t = rand(1.1, 2.1);
        b.t0 = b.t;
        b.vx = (fx / d) * rand(70, 110) + rand(-25, 25);
        b.vy = (fy / d) * rand(70, 110) + rand(-25, 25);
        b.face = b.vx < 0 ? -1 : 1;
        continue;
      }
    }
    b.t -= dt;
    if (b.st === 'fly') {
      // up and over, then down: the height follows a half sine; they turn back if they would leave the park
      const k = 1 - b.t / b.t0;
      b.z = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) * 14;
      const nx = b.x + b.vx * dt,
        ny = b.y + b.vy * dt;
      if (nx < b.pk.x0 * TS || nx > (b.pk.x1 + 1) * TS) b.vx = -b.vx;
      else b.x = nx;
      if (ny < b.pk.y0 * TS || ny > (b.pk.y1 + 1) * TS) b.vy = -b.vy;
      else b.y = ny;
      if (b.t <= 0) {
        b.z = 0;
        const p = pigeonSpot(b.pk, b.x, b.y, 30);
        if (p) {
          b.x = p.x;
          b.y = p.y;
        } else {
          const q = pigeonSpot(b.pk);
          if (q) {
            b.x = q.x;
            b.y = q.y;
          }
        }
        b.st = 'peck';
        b.t = rand(1, 3);
      }
    } else if (b.st === 'walk') {
      const nx = b.x + b.vx * dt,
        ny = b.y + b.vy * dt;
      if (pigeonOk(b.pk, nx, ny)) {
        b.x = nx;
        b.y = ny;
      }
      if (b.t <= 0) {
        b.st = 'peck';
        b.t = rand(1.2, 3.5);
      }
    } else if (b.t <= 0) {
      // after pecking: a short stroll, or keep pecking
      if (Math.random() < 0.5) {
        const a = rand(0, 6.28);
        b.vx = Math.cos(a) * 14;
        b.vy = Math.sin(a) * 9;
        b.face = b.vx < 0 ? -1 : 1;
        b.st = 'walk';
        b.t = rand(0.6, 1.6);
      } else b.t = rand(1, 3);
    }
  }
}
/**
 * Draws the pigeons that are on screen: a grey bird with a darker head and a purple-green neck that bobs its head when it
 * walks and pecks, or flaps its wings while flying (with a shadow on the ground under it).
 * Uses: pigeons, CX, CY, VW, VH, S.anim, ctx.
 */
function drawPigeons() {
  for (const b of pigeons) {
    const sx = Math.round(b.x - CX),
      sy = Math.round(b.y - CY);
    if (sx < -10 || sx > VW + 10 || sy < -10 || sy > VH + 10) continue;
    const f = b.face,
      R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + (f > 0 ? x : -x - w), sy + y, w, h);
      };
    if (b.st === 'fly') {
      const z = Math.round(b.z),
        flap = Math.sin(b.ph) > 0;
      R(-3, 0, 7, 2, 'rgba(20,10,30,.25)');
      R(-3, -4 - z, 7, 4, '#7d828b');
      R(3, -6 - z, 3, 3, '#5f636c');
      R(6, -5 - z, 1, 1, '#e8a05a');
      // wings up or down
      if (flap) {
        R(-3, -10 - z, 3, 6, '#b4bac2');
        R(0, -9 - z, 3, 5, '#b4bac2');
      } else {
        R(-5, -2 - z, 4, 3, '#b4bac2');
        R(1, -2 - z, 4, 3, '#b4bac2');
      }
    } else {
      const peck = b.st === 'peck' && Math.sin(b.ph + b.x) > 0.3,
        bob = b.st === 'walk' && Math.sin(b.ph * 1.3) > 0 ? 1 : 0;
      R(-3, 0, 7, 1, 'rgba(20,10,30,.25)');
      R(-1, -2, 1, 2, '#c8654a');
      R(1, -2, 1, 2, '#c8654a');
      R(-3, -6, 7, 4, '#7d828b');
      R(-3, -4, 3, 2, '#5f636c');
      R(-1, -6, 3, 1, '#a5abb2');
      if (peck) {
        R(3, -4, 3, 3, '#5f636c');
        R(6, -2, 1, 1, '#e8a05a');
        R(3, -5, 2, 1, '#7a5aa0');
      } else {
        R(3, -8 + bob, 3, 3, '#5f636c');
        R(3, -6 + bob, 2, 2, '#7a5aa0');
        R(6, -7 + bob, 1, 1, '#e8a05a');
        R(4, -8 + bob, 1, 1, '#111');
      }
    }
  }
}
