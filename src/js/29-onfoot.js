/* ==================== on foot ==================== */
// Player on foot: getting out of the car, walking, being run over, and drawing the character.
// S.foot holds the walker (null while driving). Uses S, me, cars, K (keys), tileAt, SOLIDT, SKINS, HAIRS, CH.
// toggleFoot is called from 34-input.js; update() in 31-update.js calls updateFoot; render() calls drawFoot;
// ACT and walkOk are also used by missions, animals and accidents (24-, 26-, 17-).
/**
 * The actor the player controls right now: the walker if on foot, otherwise the car.
 * @returns {Object} S.foot or me (both have x and y).
 */
const ACT = () => S.foot || me;
// Speed of the player in px/s: the car's speed, or on foot 0 when standing still, 58 walking, 95 running.
const actSpeed = () => (S.foot ? (S.foot.mv ? (K.run ? 95 : 58) : 0) : Math.hypot(me.vx, me.vy));
/**
 * Tells whether a walker may stand at a point: none of four points around it (about 3 px left/right, 2 px up, 3 px down) may be on a solid tile.
 * @param {number} x World x in pixels. @param {number} y World y in pixels.
 * @returns {boolean}
 * Uses: tileAt, SOLIDT, TS.
 */
function walkOk(x, y) {
  for (const [ox, oy] of [
    [-3, -2],
    [3, -2],
    [-3, 3],
    [3, 3]
  ]) {
    const t = tileAt(Math.floor((x + ox) / TS), Math.floor((y + oy) / TS));
    if (SOLIDT[t]) return false;
  }
  return true;
}
/**
 * Handles the G key: gets out of the car, or gets back in / takes a parked car when close enough.
 * Getting out needs the car almost stopped and a free spot at either side of it. Messages explain why it fails.
 * Uses/changes: S.foot, S.zone, me.vx, me.vy, S.myCar. Calls returnToOwn or stealCar when near those cars.
 */
function toggleFoot() {
  if (S.mode !== 'play') return;
  flyEnd(true); // getting out of the car lands the DeLorean first
  if (S.foot) {
    if (Math.hypot(me.x - S.foot.x, me.y - S.foot.y) <= 32) {
      S.foot = null;
      S.zone = null;
      sfxBoard();
      toast(me.stolen && !me.stolen.owned ? 'Back in the stolen car.' : 'Back in the almendrón.');
      return;
    }
    if (S.myCar && Math.hypot(S.myCar.ent.x - S.foot.x, S.myCar.ent.y - S.foot.y) <= 34) {
      returnToOwn();
      return;
    }
    const pc = nearestParked(S.foot, 34),
      dc = nearestDriven(S.foot, JACK_REACH);
    if (pc && (!dc || Math.hypot(pc.x - S.foot.x, pc.y - S.foot.y) <= Math.hypot(dc.x - S.foot.x, dc.y - S.foot.y))) {
      stealCar(pc);
      return;
    }
    if (dc) {
      carjack(dc);
      return;
    }
    if (fastCarNear(S.foot)) toast(_t('That car is moving too fast to grab. Wait for it to slow down.'), 'warn');
    else if (protectedCarNear(S.foot)) toast(_t('You cannot take over that vehicle.'), 'warn');
    else toast(_t('Your car is too far. Walk back to it.'), 'warn');
    return;
  }
  if (Math.hypot(me.vx, me.vy) > 45) {
    toast(_t('Stop the car first!'), 'warn');
    return;
  }
  // Unit vector pointing to the car's side (sx, sy); the walker appears there, or on the other side if blocked.
  const sx = Math.cos(me.a - Math.PI / 2),
    sy = Math.sin(me.a - Math.PI / 2),
    d = me.W * 0.5 + 9;
  let p = {x: me.x + sx * d, y: me.y + sy * d};
  if (!walkOk(p.x, p.y)) {
    p = {x: me.x - sx * d, y: me.y - sy * d};
    if (!walkOk(p.x, p.y)) {
      toast(_t('No room to get out here.'), 'warn');
      return;
    }
  }
  S.foot = {x: p.x, y: p.y, ph: 0, mv: 0, stun: 0, face: 1};
  me.vx *= 0.3;
  me.vy *= 0.3;
  sfxPop();
  toast(
    me.pax.length
      ? 'You got out. Your passengers wait in the car. [G] near the car to get back in.'
      : 'You got out. Walk with WASD, Shift to run. [G] next to the car to get back in.'
  );
}
/**
 * Per-frame update of the walker: WASD movement (Shift runs), knockback, and getting run over by moving cars.
 * @param {number} dt Seconds since the last update.
 * Uses/changes: S.foot, S.money, S.shake, K, cars, rep (via addRep).
 */
function updateFoot(dt) {
  const f = S.foot;
  if (!f) return;
  if (f.stun > 0) {
    f.stun -= dt;
    f.mv = 0;
  } else {
    let dx = K.right - K.left,
      dy = K.down - K.up;
    const l = Math.hypot(dx, dy);
    f.mv = l ? 1 : 0;
    if (l) {
      dx /= l;
      dy /= l;
      // Speed in px/s: 95 running, 58 walking. X and Y are tested separately so the walker slides along walls.
      const sp = K.run ? 95 : 58,
        nx = f.x + dx * sp * dt,
        ny = f.y + dy * sp * dt;
      if (walkOk(nx, f.y)) f.x = nx;
      if (walkOk(f.x, ny)) f.y = ny;
      f.ph += dt * (K.run ? 9 : 6);
      if (dx) f.face = dx > 0 ? 1 : -1;
    }
  }
  // Knockback from being hit: velocity decays by 10% per update and stops below 4 px/s.
  if (f.kx) {
    const nx = f.x + f.kx * dt,
      ny = f.y + f.ky * dt;
    if (walkOk(nx, f.y)) f.x = nx;
    if (walkOk(f.x, ny)) f.y = ny;
    f.kx *= 0.9;
    f.ky *= 0.9;
    if (Math.abs(f.kx) < 4) f.kx = f.ky = 0;
  }
  // Hit by any non-static car moving faster than 45 px/s: lose up to $15, stunned for 1.3 s, knocked back, -1 reputation.
  if (f.stun <= 0)
    for (const c of cars) {
      if (c.static) continue;
      const sp = Math.hypot(c.vx, c.vy);
      if (sp > 45 && Math.hypot(c.x - f.x, c.y - f.y) < c.L * 0.5 + 3) {
        const cost = Math.min(S.money, 15);
        S.money -= cost;
        f.stun = 1.3;
        f.kx = c.vx * 0.5;
        f.ky = c.vy * 0.5;
        S.shake = Math.min(6, S.shake + 3);
        sfxThud();
        ftxt(f.x, f.y - 14, _t('¡Atropellado! -${0}', Math.floor(cost)), '#ff4d6d');
        addRep(-1);
        break;
      }
    }
}
/**
 * Draws the walker as small rectangles (legs swing with f.ph, hat/shades/hair from S.style, skin and hair from CH).
 * Flashes white while stunned and shows a bobbing marker above the head.
 * Uses: S.foot, S.style, S.anim, CX, CY, ctx, SKINS, HAIRS, CH, FEM.
 */
function drawFoot() {
  const f = S.foot;
  if (!f) return;
  const sx = Math.round(f.x - CX),
    sy = Math.round(f.y - CY),
    s = S.style,
    SK = SKINS[CH.sk],
    HC = HAIRS[CH.hc];
  if (sx < -20 || sx > VW + 20 || sy < -30 || sy > VH + 20) return;
  const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(sx + x, sy + y, w, h);
    },
    st = f.mv > 0 ? Math.floor(f.ph) % 2 : 0,
    hit = f.stun > 0 && Math.floor(S.anim * 14) % 2;
  R(-3, 3, 7, 2, 'rgba(20,10,30,.35)');
  R(-2 + st, 3, 2, 3, '#2a2a3a');
  R(1 - st, 3, 2, 3, '#2a2a3a');
  R(-3, -4, 6, 7, hit ? '#fff' : ['#8a8a7a', '#f4f0e0', '#c8223a', '#e9e2cf'][s.shirt]);
  R(-4, -3 + st, 1, 4, SK);
  R(3, -3 - st, 1, 4, SK);
  R(-2, -8, 4, 4, SK);
  if (s.hair === 2) R(-3, -10, 6, 4, HC);
  else if (s.hair === 3) {
    R(-2, -10, 5, 3, HC);
  } else R(-2, -9, 4, 2, HC);
  if (FEM()) {
    R(-3, -9, 1, 6, HC);
    R(2, -9, 1, 6, HC);
    R(-2, -4, 4, 1, '#c8223a');
  }
  if (s.shades) R(-2, -7, 4, 1, s.shades === 2 ? '#c9a227' : '#000');
  if (s.hat === 2) {
    R(-4, -9, 8, 1, '#efe2b0');
    R(-2, -11, 4, 2, '#f4ead0');
  } else if (s.hat === 1) R(-3, -10, 6, 2, '#2a5a8a');
  if (s.jewel === 2) R(-1, -4, 2, 1, '#ffd23f');
  const b = Math.round(Math.sin(S.anim * 5));
  R(-1, -15 + b, 3, 1, '#ffd166');
  R(0, -14 + b, 1, 1, '#ffd166');
}
