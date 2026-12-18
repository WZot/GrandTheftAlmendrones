/* ==================== AI cars ==================== */
// Handling per car kind: accel and brake in px/s^2, maxV in px/s, grip = sideways damping rate, turn = steering rate in rad/s.
const SPEC = {
  civ: {accel: 130, maxV: 95, brake: 170, grip: 8, turn: 3.1},
  rival: {accel: 215, maxV: 150, brake: 230, grip: 8, turn: 3.0},
  cop: {accel: 235, maxV: 178, brake: 250, grip: 9, turn: 3.2},
  fleet: {accel: 150, maxV: 112, brake: 190, grip: 8, turn: 3.1},
  bus: {accel: 90, maxV: 72, brake: 130, grip: 7, turn: 2.3},
  amb: {accel: 230, maxV: 150, brake: 240, grip: 9, turn: 3.1},
  tow: {accel: 150, maxV: 120, brake: 200, grip: 8, turn: 2.6},
  mil: {accel: 190, maxV: 160, brake: 230, grip: 8, turn: 2.7}
};
/**
 * Creates a car object of the given kind with its colours, mass, cruise speed and sprite. It is not placed or added to cars.
 * @param {string} kind One of civ, bus, rival, cop, amb, tow, fleet.
 * @returns {object} Car with physics fields (x, y, a, vx, vy, mass, L, W), ctrl, AI state and a sprite.
 * The caller positions it with placeOnRoad and pushes it into cars.
 */
function newCar(kind) {
  const c = {
    kind,
    x: 0,
    y: 0,
    a: 0,
    vx: 0,
    vy: 0,
    mass: 1,
    pax: null,
    ctrl: {thr: 0, str: 0, hand: false},
    ci: 0,
    cj: 0,
    cd: 0,
    stuck: 0,
    cruise: rand(55, 85),
    state: 'patrol',
    stun: 0,
    near: 0,
    lost: 0,
    paxN: 0,
    hold: 0,
    seed: ri(1, 9999),
    inc: rand(6, 14),
    spec: SPEC[kind]
  };
  const r = Math.random();
  if (kind === 'civ') {
    c.rude = Math.random() < 0.06;
    c.t = rollModel();
    c.col = modelColour(c.t);
    c.cruise = MODEL_CRUISE[c.t] ? rand(MODEL_CRUISE[c.t][0], MODEL_CRUISE[c.t][1]) : rand(50, 85);
    if (MODEL_MASS[c.t]) c.mass = MODEL_MASS[c.t];
    if (c.t === 'cart') c.roof = '#f2e8c8';
  } else if (kind === 'bus') {
    c.t = 'bus';
    c.col = pick(['#d98a3a', '#7aa0c0', '#b9a35a']);
    c.mass = 2.4;
    c.cruise = rand(40, 55);
    c.spec = SPEC.bus;
  } else if (kind === 'rival') {
    c.t = 'alm';
    c.col = pick(ALMC);
    c.roof = '#ffd166';
    c.cruise = rand(80, 98);
    c.mass = 1.1;
  } else if (kind === 'cop') {
    c.t = 'lada';
    c.col = '#f4f4f4';
    c.roof = '#f4f4f4';
    c.cop = 1;
    // about a third of the patrol cars are unmarked: a plain Lada with only a thin antenna to give it away
    c.plain = Math.random() < 0.35;
    if (c.plain) {
      c.col = pick(['#8b9097', '#6f7d6a', '#5a6678', '#b9b3a2', '#7a5f52']);
      c.roof = c.col;
    }
    c.cruise = 70;
    c.mass = 1.15;
  } else if (kind === 'tow') {
    c.t = 'truck';
    c.col = '#e8b42c';
    c.roof = '#f4d060';
    c.tow = 1;
    c.cruise = 95;
    c.mass = 2;
    c.state = 'go';
  } else if (kind === 'amb') {
    c.t = 'alm';
    c.col = '#f4f4f4';
    c.roof = '#f4f4f4';
    c.amb = 1;
    c.cruise = 115;
    c.mass = 1.3;
    c.state = 'go';
  } else if (kind === 'fleet') {
    c.t = 'alm';
    c.col = pick(['#5ec4b6', '#f4a6c0', '#f6d365', '#9be3c4']);
    c.roof = '#2ec4b6';
    c.cruise = rand(70, 90);
  }
  c.spr = carSprite({
    t: c.t,
    col: c.col,
    roof: c.roof,
    seed: c.seed,
    rust: kind === 'cop' || kind === 'amb' || kind === 'tow' ? 0 : ri(0, 6),
    cop: c.plain ? 0 : c.cop,
    ant: c.plain ? 1 : 0,
    amb: c.amb
  });
  c.L = c.spr.L;
  c.W = c.spr.W;
  return c;
}
/**
 * Turns a new police car (newCar('cop')) into an army truck: olive green, heavy, a little slower than a Lada but harder to stop.
 * Army trucks are cops for every rule (they chase, box in and bust), only they come for a hot government limousine.
 * @param {object} c A car from newCar('cop'). @returns {object} The same car.
 */
function toMil(c) {
  c.t = 'truck';
  c.col = '#5b6a3a';
  c.roof = '#6f7d4a';
  c.cop = 0;
  c.plain = 0;
  c.mil = 1;
  c.mass = 2.4;
  c.cruise = 85;
  c.spec = SPEC.mil;
  c.spr = carSprite({t: 'truck', col: c.col, roof: c.roof, seed: c.seed, rust: 0});
  c.L = c.spr.L;
  c.W = c.spr.W;
  return c;
}
/**
 * Puts a car on a random road lane, heading along it, at cruise speed. Skips spots that overlap other cars.
 * With minD, the spot must be at least minD px from the player; for the first 25 tries also at most 2.4 * minD.
 * @param {object} c Car to place (position, heading, node and direction fields are set).
 * @param {number} [minD] Minimum distance from the player in px.
 * @returns {boolean} False if no free spot was found in 30 tries.
 * Uses/changes: reads me and cars; writes c.
 */
function placeOnRoad(c, minD) {
  for (let tries = 0; tries < 30; tries++) {
    const i = ri(0, BX),
      j = ri(0, BY),
      dirs = [0, 1, 2, 3].filter(d => edgeOk(i, j, d));
    if (!dirs.length) continue;
    const d = pick(dirs),
      dv = DIRS[d];
    const f = rand(0.2, 0.8) * 224,
      x = NX(i) + dv[0] * f - dv[1] * 16,
      y = NY(j) + dv[1] * f + dv[0] * 16;
    if (minD && Math.hypot(x - me.x, y - me.y) < minD) continue;
    if (minD && Math.hypot(x - me.x, y - me.y) > minD * 2.4 && tries < 25) continue;
    let bad = false;
    for (const o of cars)
      if (o !== c && Math.abs(o.x - x) < 40 && Math.abs(o.y - y) < 40) {
        bad = true;
        break;
      }
    if (bad) continue;
    c.x = x;
    c.y = y;
    c.ci = i;
    c.cj = j;
    c.cd = d;
    c.a = Math.atan2(dv[1], dv[0]);
    const v = c.cruise * 0.8;
    c.vx = Math.cos(c.a) * v;
    c.vy = Math.sin(c.a) * v;
    c.stuck = 0;
    return true;
  }
  return false;
}
/* Lane following. Each car drives on the right-hand lane line of the road between two junction nodes.
   The next turn is chosen early (peekDir) so the car can slow down for it, and the car steers at a point
   a short distance ahead along its path (lane line, a short diagonal across the junction, then the next
   lane line). That rounds the corner instead of aiming at the node and swinging wide into the other lane. */
/**
 * Chooses the direction to leave junction node (ni, nj) in. A U-turn is only allowed at a dead end.
 * With a goal, picks the direction whose next node is closest to it (unless a random roll below noise says otherwise);
 * without a goal it wanders, preferring to keep straight half the time.
 * @param {object} c Car (cd is its current direction index into DIRS).
 * @param {number} ni Node column.
 * @param {number} nj Node row.
 * @param {number} [goalX] Goal x in px, or undefined to wander.
 * @param {number} [goalY] Goal y in px.
 * @param {number} [noise] Chance 0..1 of ignoring the goal.
 * @returns {number} Direction index 0..3 (right, down, left, up).
 */
function pickDir(c, ni, nj, goalX, goalY, noise) {
  let opts = [];
  for (let d = 0; d < 4; d++) {
    if (d === (c.cd + 2) % 4) continue;
    if (edgeOk(ni, nj, d)) opts.push(d);
  }
  if (!opts.length) opts = [(c.cd + 2) % 4];
  let best;
  if (goalX !== undefined && Math.random() > (noise || 0)) {
    let bd = 1e9;
    for (const d of opts) {
      const [ax, ay] = DIRS[d];
      const dd = Math.hypot(NX(ni + ax) - goalX, NY(nj + ay) - goalY);
      if (dd < bd) {
        bd = dd;
        best = d;
      }
    }
  } else {
    best = opts.includes(c.cd) && Math.random() < 0.5 ? c.cd : pick(opts);
  }
  return best;
}
/**
 * Returns the direction the car will take at the next node, deciding it once and caching it in c.pk / c.pd.
 * This lets the car see the coming turn early so it can slow down and line up.
 * @param {object} c Car. @param {number} [goalX] @param {number} [goalY] @param {number} [noise] See pickDir.
 * @returns {number} Direction index 0..3.
 * Uses/changes: writes c.pk, c.pd.
 */
function peekDir(c, goalX, goalY, noise) {
  const [dx, dy] = DIRS[c.cd],
    ni = c.ci + dx,
    nj = c.cj + dy,
    key = ni + ',' + nj + ',' + c.cd;
  if (c.pk !== key) {
    c.pk = key;
    c.pd = pickDir(c, ni, nj, goalX, goalY, noise);
  }
  return c.pd;
}
/**
 * Commits to the next node: moves the car onto the next road segment (ci, cj, cd) using the direction from peekDir.
 * @param {object} c Car. @param {number} [goalX] @param {number} [goalY] @param {number} [noise] See pickDir.
 * Uses/changes: writes c.ci, c.cj, c.cd and clears c.pk.
 */
function chooseDir(c, goalX, goalY, noise) {
  const [dx, dy] = DIRS[c.cd],
    ni = c.ci + dx,
    nj = c.cj + dy;
  const best = peekDir(c, goalX, goalY, noise);
  c.pk = null;
  c.ci = ni;
  c.cj = nj;
  c.cd = best;
}
/**
 * Computes the lane geometry for the car's current segment: the end of its lane, the start of the next lane, where the
 * two lane lines cross, how far away those are, and whether it is time to switch to the next segment (commit).
 * @param {object} c Car. @param {number} [gx] @param {number} [gy] @param {number} [noise] Goal and noise for peekDir.
 * @returns {object} dx, dy (current direction), nx, ny (next node), rem (distance to node along the lane), nd (next direction),
 * ex, ey, turn (0 straight, 1 right, 2 left, 3 u-turn), x1, y1 (lane end), x2, y2 (next lane start), cx, cy (crossing), remC, commit.
 */
function laneGeom(c, gx, gy, noise) {
  const [dx, dy] = DIRS[c.cd],
    nx = NX(c.ci + dx),
    ny = NY(c.cj + dy),
    rem = (nx - c.x) * dx + (ny - c.y) * dy;
  const nd = peekDir(c, gx, gy, noise),
    [ex, ey] = DIRS[nd];
  // Turn type from the change of direction index: same = straight, +1 = right, +2 = reverse, +3 = left.
  const turn =
    nd === c.cd
      ? 0
      : nd === (c.cd + 2) % 4
        ? 3
        : nd === (c.cd + 1) % 4
          ? 1
          : 2; /* 0 straight, 1 right, 2 left, 3 u-turn */
  const x1 = nx - dy * 16,
    y1 = ny + dx * 16,
    x2 = nx - ey * 16,
    y2 = ny + ex * 16; /* end of this lane, start of the next lane */
  let cx = x1,
    cy = y1;
  if (turn === 1 || turn === 2) {
    cx = dx ? x2 : x1;
    cy = dx ? y1 : y2;
  } /* where the two lane lines cross */
  const remC = (cx - c.x) * dx + (cy - c.y) * dy;
  let commit;
  if (turn === 1 || turn === 2)
    commit = remC <= 4 || (remC < 26 && Math.abs(wrapA(c.a - Math.atan2(ey, ex))) < 0.35) || rem < -2;
  else commit = rem < 2;
  return {dx, dy, nx, ny, rem, nd, ex, ey, turn, x1, y1, x2, y2, cx, cy, remC, commit};
}
/**
 * Returns the point a car should steer toward: a look-ahead point on its lane line, rounding corners through the lane crossing.
 * Also sets c.vlim, the speed limit that lets the car take the coming turn inside its lane.
 * @param {object} c Car. @param {number} [gx] @param {number} [gy] Goal in px, or undefined to wander. @param {number} [noise] 0..1.
 * @returns {{x:number,y:number}} Target point in world px.
 * Uses/changes: may advance the car to the next segment (chooseDir); writes c.vlim.
 */
function navTarget(c, gx, gy, noise) {
  let g;
  for (let k = 0; k < 3; k++) {
    g = laneGeom(c, gx, gy, noise);
    if (g.commit && k < 2) {
      chooseDir(c, gx, gy, noise);
      continue;
    }
    break;
  }
  const {dx, dy, ex, ey, turn, x1, y1, x2, y2, cx, cy} = g;
  const spd = Math.hypot(c.vx, c.vy),
    Ld = clamp(16 + spd * 0.5, 24, 56);
  /* slow down so the turn can be made inside the lane: limit shrinks to a corner speed at the turning point */
  const dist = Math.max(0, turn === 1 || turn === 2 ? g.remC : g.rem);
  // Corner speed limit: v^2 = vc^2 + 2 * 140 * (distance - 8), i.e. the speed from which a 140 px/s^2 brake still
  // reaches the corner speed vc (54 right, 60 left, 28 u-turn) 8 px before the turn point.
  c.vlim = turn ? Math.sqrt([0, 54, 60, 28][turn] ** 2 + 2 * 140 * Math.max(0, dist - 8)) : 1e9;
  if (turn === 0) {
    const r = Math.max(0, g.rem);
    return {x: x1 - dx * (r - Ld), y: y1 - dy * (r - Ld)};
  } /* straight: a point ahead on the lane line */
  if (turn === 3) {
    /* dead end: cross over to the other lane */
    const r = Math.max(0, g.rem),
      l2 = Math.hypot(x2 - x1, y2 - y1);
    if (Ld < r) return {x: x1 - dx * (r - Ld), y: y1 - dy * (r - Ld)};
    const q = Ld - r;
    if (q < l2) return {x: x1 + ((x2 - x1) * q) / l2, y: y1 + ((y2 - y1) * q) / l2};
    return {x: x2 + ex * (q - l2), y: y2 + ey * (q - l2)};
  }
  /* right or left turn: follow lane 1 to the crossing point, then lane 2 */
  if (g.remC > 0) {
    if (Ld < g.remC) return {x: cx - dx * (g.remC - Ld), y: cy - dy * (g.remC - Ld)};
    const q = Ld - g.remC;
    return {x: cx + ex * q, y: cy + ey * q};
  }
  const t = (c.x - cx) * ex + (c.y - cy) * ey;
  return {x: cx + ex * (t + Ld), y: cy + ey * (t + Ld)}; /* already past the crossing point */
}
/**
 * Finds how far ahead the nearest obstacle is, in a narrow corridor in front of the car, within about 75 px.
 * Checks other cars, living pedestrians, animals that are not sitting (cats are ignored) and the player.
 * @param {object} c Car. @param {number} [ang] Look direction in radians; defaults to the car heading.
 * @returns {number} Distance in px from the car centre to the obstacle edge, or 1e9 if nothing is ahead.
 * Uses/changes: reads cars, peds, animals, me.
 */
function frontBlock(c, ang) {
  let best = 1e9;
  const fa = ang === undefined ? c.a : ang,
    fx = Math.cos(fa),
    fy = Math.sin(fa);
  const chk = o => {
    if (o === c) return;
    const dx = o.x - c.x,
      dy = o.y - c.y;
    if (dx * dx + dy * dy > 5600) return;
    const f = dx * fx + dy * fy;
    if (f < 0) return;
    const l = Math.abs(-dx * fy + dy * fx);
    if (l < (c.W + (o.W || 5)) * 0.55 + 2 && f - (o.L || 4) * 0.4 < best) best = f - (o.L || 4) * 0.4;
  };
  for (const o of cars) chk(o);
  for (const q of peds) {
    if (q.st === 'dead') continue;
    if (Math.abs(q.x - c.x) > 80 || Math.abs(q.y - c.y) > 80) continue;
    chk(q);
  }
  for (const a of animals) if (a.state !== 'sit' && a.k !== 'cat') chk(a);
  chk(me);
  return best;
}
/**
 * True if a world point is on or just beside a zebra crossing of a junction (the stripes lie 3 to 12 px outside the 4-tile
 * junction box on each of its four sides; 14 px more is counted as "beside").
 * @param {number} x World x. @param {number} y World y. @returns {boolean}
 */
function nearZebra(x, y) {
  const per = P * TS,
    mx = ((x % per) + per) % per,
    my = ((y % per) + per) % per,
    band = v => (v >= per - 28 && v < per - 0) || (v >= 64 && v < 64 + 28),
    road = v => v < 64 || v >= per - 28 || (v >= 64 && v < 92);
  // a stripe band on one axis while within the road (or its crossing margin) on the other axis
  return (
    (band(my) && (mx < 78 || mx >= per - 14)) ||
    (band(mx) && (my < 78 || my >= per - 14)) ||
    (road(mx) && road(my) && (band(mx) || band(my)))
  );
}
/**
 * How far ahead of a car the walking player blocks it, in px (1e9 if not at all). The walker only counts when standing on a
 * road tile or on/next to a zebra crossing, and is seen from farther away at a crossing (cars brake early and stop for the
 * walker "in most cases"): the returned distance is shortened by a factor there so the usual braking ramp starts about 110 px out.
 * @param {object} c Car. @returns {number}
 * Uses: S.foot.
 */
function footBlock(c) {
  const f = S.foot;
  if (!f || c.rude) return 1e9; // about 6% of civilians are rude and never stop for walkers
  const dx = f.x - c.x,
    dy = f.y - c.y;
  if (dx * dx + dy * dy > 150 * 150) return 1e9;
  const onRoad = tileAt(Math.floor(f.x / TS), Math.floor(f.y / TS)) === T.ROAD,
    zebra = nearZebra(f.x, f.y);
  if (!onRoad && !zebra) return 1e9;
  const fx = Math.cos(c.a),
    fy = Math.sin(c.a),
    along = dx * fx + dy * fy,
    side = Math.abs(-dx * fy + dy * fx);
  // At a crossing a car watches a wider strip beside its lane the faster it goes (46 px, plus 0.7 px per px/s), so a walker
  // stepping onto the stripes is seen in time to stop; on a plain road only 8 px beside the lane count.
  if (along < 0 || side > c.W * 0.5 + (zebra ? 46 + 0.7 * Math.hypot(c.vx, c.vy) : 8)) return 1e9;
  return (along - c.L * 0.5 - 4) * (zebra ? 0.55 : 1);
}
/**
 * Steers and throttles an AI car toward (tx, ty) at up to the cruise speed, slowing for obstacles and big heading errors.
 * It only sets c.ctrl; stepCar applies it. If blocked for 2.5 to 4.5 s the car "ghosts" for 2 s (ignores obstacles) to clear jams.
 * If it barely moves while it should, it reverses with opposite steering for a moment (c.stuck).
 * @param {object} c Car. @param {number} dt Seconds.
 * @param {number} tx Target x (px).
 * @param {number} ty Target y (px).
 * @param {number} cruise Desired speed in px/s.
 * @param {boolean} [noAvoid] Skip obstacle avoidance.
 * Uses/changes: writes c.ctrl, c.wait, c.ghost, c.stuck; reads c.vlim.
 */
function driveTo(c, dt, tx, ty, cruise, noAvoid) {
  const da = wrapA(Math.atan2(ty - c.y, tx - c.x) - c.a);
  let str = clamp(da * 2.2, -1, 1),
    v = Math.min(cruise, c.vlim || 1e9);
  if (Math.abs(da) > 0.9) v *= 0.75;
  if (Math.abs(da) > 1.4) v *= 0.6; /* corners are already slowed by c.vlim, this only handles big heading errors */
  const spd = Math.hypot(c.vx, c.vy);
  if (c.ghost > 0) c.ghost -= dt;
  if (!noAvoid && !(c.ghost > 0)) {
    let b = frontBlock(c);
    if (Math.abs(da) > 0.25) {
      const tb = frontBlock(c, Math.atan2(ty - c.y, tx - c.x));
      if (tb < b) b = tb;
    } /* also look where the car is turning to */
    // the walking player: cars stop for them on the road and at zebra crossings, and never "give up and drive through"
    const fb = footBlock(c);
    if (fb < b) b = fb;
    const byFoot = fb <= b + 0.001 && fb < 1e8;
    // Stop within 22 px of an obstacle; between 22 and 60 px the speed ramps up linearly.
    if (b < 22) v = 0;
    else if (b < 60) v = Math.min(v, (cruise * (b - 22)) / 38);
    if (b < 60 && spd < 6 && !byFoot) c.wait = (c.wait || 0) + dt;
    else c.wait = Math.max(0, (c.wait || 0) - dt * 2);
    if (c.wait > 2.5 + Math.random() * 2) {
      c.ghost = 2;
      c.wait = 0;
    }
  }
  const vf = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
  let thr = clamp((v - vf) / 25, -1, 1);
  if (v > 10 && spd < 7) c.stuck += dt;
  else c.stuck = Math.max(0, c.stuck - dt * 2);
  if (c.stuck > 1.4) {
    thr = -1;
    str = -Math.sign(str || 1);
    if (c.stuck > 2.6) c.stuck = 0;
  }
  c.ctrl.thr = thr;
  c.ctrl.str = str;
  c.ctrl.hand = false;
}
/**
 * True if the car is outside the camera view by more than m px.
 * @param {object} c Car. @param {number} m Margin in px.
 * @returns {boolean}
 * Uses/changes: reads the camera (CX, CY) and view size (VW, VH).
 */
function offscreen(c, m) {
  return c.x < CX - m || c.x > CX + VW + m || c.y < CY - m || c.y > CY + VH + m;
}
/**
 * Per-frame update of one AI car: picks the behaviour by kind, steps the physics, and moves cars that are too far from the player.
 * Civilians, buses and fleet cars just follow the lanes; fleet cars also earn money on a timer.
 * @param {object} c Car. @param {number} dt Seconds.
 * Uses/changes: S.money and S.fleetEarn (fleet cars), c.fs stats, c.ctrl, car position; reads me.
 */
function updateAI(c, dt) {
  if (c.float) return; // the comparsa's float is moved by carnivalStep
  if (c.crash) {
    crashAI(c, dt);
    return;
  }
  if (c.kind === 'cop') copAI(c, dt);
  else if (c.kind === 'rival') rivalAI(c, dt);
  else if (c.kind === 'amb') ambAI(c, dt);
  else if (c.kind === 'tow') towAI(c, dt);
  else {
    const t = navTarget(c, c.goal && c.goal.x, c.goal && c.goal.y, 0);
    driveTo(c, dt, t.x, t.y, c.cruise * (S.apagonT > 0 && !c.escort ? 0.7 : 1));
    if (c.kind === 'fleet') {
      if (!c.fs) initFleet(c, 0);
      c.fs.t += dt;
      const fsp = Math.hypot(c.vx, c.vy);
      if (fsp > c.fs.top) c.fs.top = fsp;
      c.inc -= dt;
      if (c.inc <= 0) {
        c.inc = rand(10, 16);
        const amt = ri(16, 34);
        S.money += amt;
        S.fleetEarn += amt;
        c.fs.trips++;
        c.fs.earn += amt;
        if (!offscreen(c, 0)) ftxt(c.x, c.y - 10, '+$' + amt, '#ffd166');
      }
    }
  }
  stepCar(c, dt, c.spec, c.ctrl);
  const d = Math.hypot(c.x - me.x, c.y - me.y);
  if (c.kind !== 'amb' && c.kind !== 'tow' && !c.crash && (c.kind !== 'cop' || c.state === 'patrol')) {
    // Teleport far-away cars to a road near the player (cops only while patrolling; ambulances are left alone).
    if (d > 950 && c.kind !== 'fleet') {
      if (placeOnRoad(c, 380)) {
        c.stuck = 0;
      }
    } else if (d > 1400 && c.kind === 'fleet') placeOnRoad(c, 300);
  }
}
// Counter used to hand out rival driver names in order.
let RIVN = 0;
/**
 * Gives a rival car its stats record (name from a fixed list, fares, earnings, stolen fares, top speed, time).
 * @param {object} c Rival car. Uses/changes: writes c.st and advances RIVN.
 */
function initRival(c) {
  const nm = [
    'El Pichón',
    'Mayito Turbo',
    'Yoel Pistón',
    'La Jaba',
    'Barbarito',
    'Chino Rápido',
    'Ñoño',
    'Tato el Loco'
  ];
  c.st = {name: nm[RIVN % nm.length], fares: 0, earn: 0, stolen: 0, top: 0, t: 0};
  RIVN++;
  rivRoster.push(c.st);
}
// Every rival driver's stats record, and the drivers whose car is gone (crashed and towed, or stolen) waiting for a new one.
const rivRoster = [],
  rivPend = [];
/**
 * Keeps the rival drivers alive: when a rival's car has been removed (tow truck, crash clean-up, theft) the driver
 * keeps their fares and earnings and gets a replacement car on a road 25 s later.
 * @param {number} dt Seconds. Uses/changes: rivRoster, rivPend, cars.
 */
function rivalRespawn(dt) {
  const live = new Set(cars.filter(c => c.kind === 'rival' && c.st).map(c => c.st));
  for (const st of rivRoster) if (!live.has(st) && !rivPend.some(p => p.st === st)) rivPend.push({st, t: 25});
  for (let i = rivPend.length - 1; i >= 0; i--) {
    const p = rivPend[i];
    p.t -= dt;
    if (p.t > 0) continue;
    const c = newCar('rival');
    c.st = p.st;
    if (placeOnRoad(c, 300)) {
      cars.push(c);
      rivPend.splice(i, 1);
    } else p.t = 5;
  }
}
/**
 * Rival taxi driver: looks for waiting passengers within 300 px at the taxi stops, skips ones the player is clearly closer to,
 * picks them up when within 22 px, and earns a random fare when its 14 s hold timer runs out.
 * @param {object} c Rival car. @param {number} dt Seconds.
 * Uses/changes: removes passengers from paradas queues, writes c.st, c.paxN, c.hold, c.ctrl; reads me.
 */
function rivalAI(c, dt) {
  if (!c.st) initRival(c);
  c.st.t += dt;
  const spd = Math.hypot(c.vx, c.vy);
  if (spd > c.st.top) c.st.top = spd;
  if (c.hold > 0) {
    c.hold -= dt;
    if (c.hold <= 0) {
      c.st.earn += c.paxN * ri(22, 48);
      c.paxN = 0;
    }
  }
  let tgt = null,
    bd = 1e9;
  if (c.paxN < 3) {
    for (const p of paradas)
      for (const q of p.q) {
        const d = Math.hypot(q.x - c.x, q.y - c.y);
        if (d > 300) continue;
        const dm = Math.hypot(me.x - q.x, me.y - q.y);
        // Leave the passenger to the player when the player is clearly closer.
        if (dm < d * 1.25 && dm < 260) continue;
        if (d < bd && !(q.state === 'come' && dm < 45)) {
          bd = d;
          tgt = q;
        }
      }
  }
  if (tgt && bd < 22) {
    const come = tgt.state === 'come';
    tgt.home.q.splice(tgt.home.q.indexOf(tgt), 1);
    c.paxN++;
    c.st.fares++;
    if (come) c.st.stolen++;
    c.hold = 14;
    if (Math.hypot(c.x - me.x, c.y - me.y) < 260) {
      ftxt(tgt.x, tgt.y - 12, _t('¡Se lo llevó!'), '#ff7a7a');
      sfxHonk(0.6, c.x, c.t);
    }
    tgt = null;
  }
  const t = navTarget(c, tgt ? tgt.x : undefined, tgt ? tgt.y : undefined, 0.12);
  let cr = c.cruise * 0.85;
  if (tgt && bd < 110) {
    cr = Math.max(40, cr * 0.55);
    driveTo(c, dt, tgt.x, tgt.y, cr);
  } else driveTo(c, dt, t.x, t.y, cr);
}
// Counter used to hand out fleet driver names in order.
let FLN = 0;
/**
 * Gives a fleet car (bought at the garage) its stats record: name, trips, earnings, top speed, time, purchase cost.
 * @param {object} c Fleet car. @param {number} cost Purchase price in dollars (0 if unknown).
 * Uses/changes: writes c.fs and advances FLN.
 */
function initFleet(c, cost) {
  const nm = ['Tío Rolando', 'Yuniesky', 'El Gallego', 'Mayra la Chofer'];
  c.fs = {name: nm[FLN % nm.length], trips: 0, earn: 0, top: 0, t: 0, cost: cost || 0};
  FLN++;
}
/**
 * Switches the rivals panel between its Rivals and Fleet tabs and redraws it.
 * @param {string} t Tab name; 'fleet' shows the fleet, anything else the rivals.
 * Uses/changes: S.rivTab.
 */
function setRivTab(t) {
  S.rivTab = t;
  renderRivals();
}
/**
 * Opens the rivals/fleet panel from play or pause and hides the pause menu.
 * Uses/changes: S.mode becomes 'rivals'; shows and hides DOM elements.
 */
function openRivals() {
  if (S.mode !== 'play' && S.mode !== 'paused') return;
  S.mode = 'rivals';
  $('pause').classList.add('hidden');
  renderRivals();
  $('rivals').classList.remove('hidden');
}
/**
 * Closes the rivals/fleet panel and returns to play mode.
 * Uses/changes: S.mode, DOM.
 */
function closeRivals() {
  $('rivals').classList.add('hidden');
  S.mode = 'play';
}
/**
 * Builds the Fleet tab HTML: one row per fleet car plus a row for the player, and a summary of fleet income.
 * Uses/changes: writes the #rivBody innerHTML and tab opacity; reads cars, S, me.
 */
function renderFleet() {
  const fl = cars.filter(c => c.kind === 'fleet');
  fl.forEach(c => {
    if (!c.fs) initFleet(c, 0);
  });
  const tot = fl.reduce((a, c) => a + c.fs.earn, 0),
    inv = fl.reduce((a, c) => a + c.fs.cost, 0),
    maxE = Math.max(1, S.earned, ...fl.map(c => c.fs.earn));
  const tr = (n, sw, tp, e, pm, top, st, d, hi) =>
    '<tr style="' +
    (hi ? 'background:#3a2644;color:var(--yel)' : '') +
    '"><td style="padding:3px 6px">' +
    sw +
    n +
    '</td><td>' +
    tp +
    '</td><td>$' +
    e +
    '</td><td style="width:110px"><span style="display:block;height:8px;background:#1a0f1c;border:1px solid #000"><i style="display:block;height:100%;width:' +
    Math.round((e / maxE) * 100) +
    '%;background:' +
    (hi ? '#ffd166' : '#2ec4b6') +
    '"></i></span></td><td>' +
    pm +
    '</td><td>' +
    top +
    '</td><td>' +
    st +
    '</td><td>' +
    d +
    '</td></tr>';
  let h =
    '<table style="width:100%;border-collapse:collapse;text-align:left"><tr style="color:#bda9c4"><th style="padding:3px 6px">Car / driver</th><th>Trips</th><th>Earned</th><th>Share</th><th>$/min</th><th>Top speed</th><th>Status</th><th>Dist (tiles)</th></tr>';
  h += tr(
    '★ YOU (main car)',
    '',
    S.delivered,
    Math.floor(S.earned),
    '—',
    '—',
    me.pax.length ? _t('Carrying {0} pax', me.pax.length) : 'Cruising',
    '—',
    true
  );
  fl.forEach(c => {
    const f = c.fs;
    h += tr(
      f.name,
      '<span class="sw" style="background:' + c.col + '"></span>',
      f.trips,
      Math.floor(f.earn),
      f.t > 5 ? (f.earn / (f.t / 60)).toFixed(1) : '…',
      Math.round(f.top * 0.32) + ' km/h',
      Math.hypot(c.vx, c.vy) > 8 ? 'On the road' : 'Stuck / waiting',
      Math.round(Math.hypot(c.x - me.x, c.y - me.y) / TS),
      false
    );
  });
  if (!fl.length)
    h +=
      '<tr><td colspan="8" style="padding:10px;color:#bda9c4">No fleet cars yet. Buy almendrones at Chicho\'s garage (500 / 900 / 1500 / 2400).</td></tr>';
  h += _t(
    '</table><div style="margin-top:8px;line-height:1.6">Fleet cars: <b>{0}/4</b> · earned <b style="color:var(--yel)">${1}</b> in total{2}<br>Fleet income is <b>{3}%</b> of everything you earned. Your drivers earn about $16–34 every 10–16 s while on the road; traffic jams and being far away don\'t hurt them.</div>',
    fl.length,
    Math.floor(tot),
    inv ? _t(' · invested ${0} · payback <b>{1}%</b>', inv, Math.min(100, Math.round((tot / inv) * 100))) : '',
    Math.round((tot / Math.max(1, tot + S.earned)) * 100)
  );
  $('rivBody').innerHTML = h;
  $('tabRiv').style.opacity = 0.7;
  $('tabFleet').style.opacity = 1;
  $('tabRiv').classList.remove('on');
  $('tabFleet').classList.add('on');
}
/**
 * Builds the Rivals tab HTML (drivers sorted by earnings, with the player on top). Delegates to renderFleet when the fleet tab is active.
 * Uses/changes: writes the #rivBody innerHTML; reads cars, S, me.
 */
function renderRivals() {
  if (S.rivTab === 'fleet') {
    renderFleet();
    return;
  }
  $('tabRiv').style.opacity = 1;
  $('tabFleet').style.opacity = 0.7;
  $('tabRiv').classList.add('on');
  $('tabFleet').classList.remove('on');
  const rv = cars.filter(c => c.kind === 'rival');
  rv.forEach(c => {
    if (!c.st) initRival(c);
  });
  const rows = rv
    .map(c => ({
      n: c.st.name,
      col: c.col,
      f: c.st.fares,
      e: Math.floor(c.st.earn),
      s: c.st.stolen,
      top: Math.round(c.st.top * 0.32),
      st: c.hold > 0 ? _t('Carrying {0} pax', c.paxN) : 'Hunting fares',
      d: Math.round(Math.hypot(c.x - me.x, c.y - me.y) / TS)
    }))
    .sort((a, b) => b.e - a.e);
  const you = Math.floor(S.earned),
    maxE = Math.max(you, ...rows.map(r => r.e), 1),
    totF = rows.reduce((a, r) => a + r.f, 0),
    stolen = rows.reduce((a, r) => a + r.s, 0);
  const tr = (n, sw, f, e, st, top, stat, d, hi) =>
    '<tr style="' +
    (hi ? 'background:#3a2644;color:var(--yel)' : '') +
    '"><td style="padding:3px 6px">' +
    sw +
    n +
    '</td><td>' +
    f +
    '</td><td>$' +
    e +
    '</td><td style="width:120px"><span style="display:block;height:8px;background:#1a0f1c;border:1px solid #000"><i style="display:block;height:100%;width:' +
    Math.round((e / maxE) * 100) +
    '%;background:' +
    (hi ? '#ffd166' : '#ff7aa2') +
    '"></i></span></td><td>' +
    st +
    '</td><td>' +
    top +
    '</td><td>' +
    stat +
    '</td><td>' +
    d +
    '</td></tr>';
  let h =
    '<table style="width:100%;border-collapse:collapse;text-align:left"><tr style="color:#bda9c4"><th style="padding:3px 6px">Driver</th><th>Fares</th><th>Earned</th><th>Share</th><th>Stolen from you</th><th>Top speed</th><th>Status</th><th>Dist (tiles)</th></tr>';
  h += tr(
    '★ YOU',
    '',
    S.delivered,
    you,
    '—',
    '—',
    me.pax.length ? _t('Carrying {0} pax', me.pax.length) : 'Cruising',
    '—',
    true
  );
  rows.forEach(r => {
    h += tr(
      r.n,
      '<span class="sw" style="background:' + r.col + '"></span>',
      r.f,
      r.e,
      r.s,
      r.top + ' km/h',
      r.st,
      r.d,
      false
    );
  });
  h += _t(
    '</table><div style="margin-top:8px;line-height:1.5">Rivals grabbed <b>{0}</b> fares in total, <b style="color:#ff7a7a">{1}</b> of them were already walking to <i>your</i> car.<br>Rivals take fares within ~300 px; if you are clearly closer to a waiting passenger they leave them to you. Honk (H) early!</div>',
    totF,
    stolen
  );
  $('rivBody').innerHTML = h;
}
/**
 * Puts a cop into chase state and raises the player's heat to at least 1 (2 for a stolen car), with a warning toast.
 * @param {object} c Cop car. @param {string|null} why Short reason shown to the player; 'stolen car' is special-cased.
 * Uses/changes: c.state, c.lost, c.near, S.heat.
 */
function startChase(c, why) {
  c.state = 'chase';
  c.lost = 0;
  c.near = 0;
  const need = why === 'stolen car' ? 2 : 1;
  if (S.heat < need) {
    S.heat = need;
    toast(
      c.plain
        ? _t('¡Policía! That plain Lada was undercover: it flips on a light and comes after you.')
        : why
          ? _t('¡Policía! They are after you: {0}.', why)
          : '¡Policía! They spotted you.',
      'warn'
    );
  }
}
/**
 * Handles a minor offence seen by a cop as a strike ladder: 1st strike a warning, 2nd a fine, later ones start a chase.
 * @param {object} c Cop car. @param {string} why Offence text for the toast.
 * Uses/changes: S.strikes, S.copWarnCd (25 s cooldown), S.money; may call startChase.
 */
function copMinor(c, why) {
  S.strikes = (S.strikes || 0) + 1;
  S.copWarnCd = 25;
  const lvl = Math.ceil(S.strikes - 1e-6);
  if (lvl <= 1) {
    toast(
      c.plain
        ? _t('¡Oye, compadre! That plain Lada was a cop and noticed: {0}. This is a warning.', why)
        : _t('¡Oye, compadre! The police noticed: {0}. This is a warning.', why),
      'warn'
    );
    sfxHonk(0.5, c.x, c.t);
  } else if (lvl === 2) {
    const amt = Math.min(Math.floor(S.money), 12 + me.pax.length * 3);
    S.money -= amt;
    toast(_t('Multa: ${0} ({1}). Next time they will pull you over.', amt, why), 'warn');
  } else startChase(c, why);
}
/**
 * Police behaviour. Patrol: follow the lanes and watch the player. Chase: drive at the player, and pull them over when close.
 * @param {object} c Cop car. @param {number} dt Seconds.
 * Uses/changes: c.state, c.notice, c.lost, c.near, c.ctrl; S.heat, S.copWatch; may open the pull-over dialog (openPull); reads me.
 */
function copAI(c, dt) {
  // The target is the player: the car, or the walker when the player is on foot (the cops then chase the walker, who can run
  // where cars cannot follow).
  const A = ACT(),
    dx = A.x - c.x,
    dy = A.y - c.y,
    dist = Math.hypot(dx, dy);
  if (c.stun > 0) {
    c.stun -= dt;
    c.ctrl.thr = 0;
    c.ctrl.str = 0;
    c.ctrl.hand = true;
    return;
  }
  /* Offences come in tiers. Already wanted (heat) means a chase. Minor offences (no permit with passengers,
     more than 6 passengers) are noticed only after a few seconds in view, and the first two notices are a
     warning and a small fine. Only a repeat leads to a chase. Strikes fade slowly (see update()). */
  if (c.state === 'patrol') {
    const minor = NOPERM() || me.pax.length > 6,
      why = NOPERM() ? 'no taxi permit' : 'overloaded';
    const inView =
      S.bribeCd <= 0 &&
      S.mode === 'play' &&
      ((S.heliSees && S.heat > 0 && dist < 520) || dist < (S.apagonT > 0 ? 140 : 240)) &&
      ((S.heliSees && S.heat > 0) || dist < 90 || clearLine(c.x, c.y, A.x, A.y));
    // hot: driving a stolen car while the theft is still recent (S.hotT).
    const hot = me.stolen && S.hotT > 0;
    if (inView && (S.heat > 0 || hot)) startChase(c, hot && S.heat <= 0 ? 'stolen car' : null);
    else if (inView && minor && dist < 170) {
      c.notice = (c.notice || 0) + dt;
      S.copWatch = why;
      if (c.notice > 3 && S.copWarnCd <= 0) {
        c.notice = 0;
        copMinor(c, why);
      }
    } else c.notice = Math.max(0, (c.notice || 0) - dt);
    if (c.state === 'patrol') {
      const t = navTarget(c, undefined, undefined, 0);
      driveTo(c, dt, t.x, t.y, c.cruise);
      return;
    }
  }
  // In the chase state the cop aims 0.25 s ahead of the player when it has line of sight within 300 px,
  // otherwise it follows the roads toward the player. It gives up after 6 s out of sight or beyond 480 px.
  // chase
  const los = clearLine(c.x, c.y, A.x, A.y);
  if (los || S.heliSees) c.lost = Math.max(0, c.lost - dt * 2);
  else c.lost += dt;
  if ((c.lost > 6 || dist > 480) && S.mode === 'play') {
    c.state = 'patrol';
    return;
  }
  let tx, ty;
  if (los && dist < 300) {
    tx = A.x + (S.foot ? 0 : me.vx * 0.25);
    ty = A.y + (S.foot ? 0 : me.vy * 0.25);
  } else {
    const t = navTarget(c, A.x, A.y, 0);
    tx = t.x;
    ty = t.y;
  }
  const da = wrapA(Math.atan2(ty - c.y, tx - c.x) - c.a);
  c.ctrl.str = clamp(da * 2.6, -1, 1);
  c.ctrl.thr = Math.abs(da) > 1.3 ? 0.35 : 1;
  if (!(los && dist < 300) && c.vlim && Math.hypot(c.vx, c.vy) > c.vlim * 1.7) c.ctrl.thr = -0.4;
  if (dist < 30 && actSpeed() < 40) c.ctrl.thr = -0.2;
  c.ctrl.hand = false;
  const vf = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
  if (vf < 8 && Math.hypot(c.vx, c.vy) < 8) {
    c.stuck += dt;
    if (c.stuck > 1) {
      c.ctrl.thr = -1;
      c.ctrl.str *= -1;
      if (c.stuck > 2) c.stuck = 0;
    }
  } else c.stuck = 0;
  if (dist < 40 && S.mode === 'play') {
    c.near += dt;
    if (c.near > 1.2) {
      c.near = 0;
      openPull(
        NOPERM()
          ? 'No taxi permit'
          : me.pax.length > 6
            ? _p(me.pax.length, 'Overloaded: {0} passenger', 'Overloaded: {0} passengers')
            : S.foot
              ? 'Wanted on foot (you were seen with heat on, run or lay low)'
              : 'Wanted vehicle (you were seen with heat on, lay low or repaint)',
        'cop'
      );
    }
  } else c.near = Math.max(0, c.near - dt * 0.5);
}
