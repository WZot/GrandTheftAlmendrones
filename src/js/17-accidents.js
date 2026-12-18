/* ==================== road accidents: pedestrians, blood, ambulance ==================== */
// Blood stains on the ground: {x, y, t (age in seconds), s (random seed), big}. At most 24; they fade out and expire after 80 s.
const stains = [];
// Whether blood is shown (setting; true unless localStorage gta_blood is '0').
let BLOOD = true;
try {
  BLOOD = localStorage.getItem('gta_blood') !== '0';
} catch (e) {}
/**
 * Turns blood on or off, saves the choice, updates the button label, and clears existing stains when turning off.
 * @param {boolean} b New setting. Uses/changes: BLOOD, stains, localStorage, #bloodBtn.
 */
function setBlood(b) {
  BLOOD = !!b;
  try {
    localStorage.setItem('gta_blood', BLOOD ? '1' : '0');
  } catch (e) {}
  const e = $('bloodBtn');
  if (e) e.textContent = BLOOD ? _t('🩸 Blood: ON') : _t('🩸 Blood: OFF');
  if (!BLOOD) stains.length = 0;
}
/**
 * Adds a blood stain (ignored when blood is off); drops the oldest if there are more than 24.
 * @param {number} x World x. @param {number} y World y. @param {boolean} big Larger stain for a fatality.
 * Uses/changes: stains.
 */
function addStain(x, y, big) {
  if (!BLOOD) return;
  stains.push({x, y, t: 0, s: ri(1, 9999), big: big ? 1 : 0});
  if (stains.length > 24) stains.shift();
}
/**
 * Draws the stains in view as small dark-red dots (pattern from each stain's seed). Full opacity for 45 s, then fades by 80 s.
 * Uses: stains, camera CX/CY, canvas ctx.
 */
function drawStains() {
  for (const q of stains) {
    const sx = Math.round(q.x - CX),
      sy = Math.round(q.y - CY);
    if (sx < -12 || sx > VW + 12 || sy < -12 || sy > VH + 12) continue;
    const a = q.t < 45 ? 1 : Math.max(0, 1 - (q.t - 45) / 35);
    if (a <= 0) continue;
    const r = mulberry(q.s),
      n = q.big ? 9 : 5,
      w = q.big ? 9 : 6,
      h = q.big ? 6 : 4;
    ctx.globalAlpha = 0.8 * a;
    ctx.fillStyle = '#7a1620';
    for (let k = 0; k < n; k++)
      ctx.fillRect(
        sx + Math.round((r() - 0.5) * w),
        sy + Math.round((r() - 0.5) * h),
        1 + Math.floor(r() * 2),
        1 + Math.floor(r() * 2)
      );
    ctx.globalAlpha = 1;
  }
}
// True if world point (x, y) is on ground a pedestrian may stand on (sidewalk, plaza, cobble, grass, sand).
const pedGround = (x, y) => {
  const t = tileAt(Math.floor(x / TS), Math.floor(y / TS));
  return t === T.SIDE || t === T.PLAZA || t === T.COBBLE || t === T.GRASS || t === T.SAND;
};
/**
 * True if any cop car within maxD px has a clear line to the player.
 * @param {number} maxD Distance in px. @returns {boolean} Uses: cars, me.
 */
function copSees(maxD) {
  for (const c of cars)
    if (c.kind === 'cop' && Math.hypot(c.x - me.x, c.y - me.y) < maxD && clearLine(c.x, c.y, me.x, me.y)) return true;
  return false;
}
/* How hard the player's car hit someone decides what happens: a nudge (the person jumps away, shouts), a
   knock-down (injured, ambulance called) or, at high speed, a fatality. Witnesses (a cop or a small crowd)
   decide how much heat it causes. */
/**
 * Applies the result of the player's car hitting pedestrian p at speed sp (px/s): marks it down or dead, adds a stain, slows the car,
 * sets heat and reputation by whether it was seen, makes passengers flee on a fatality, and calls an ambulance.
 * @param {object} p Pedestrian. @param {number} sp Car speed in px/s.
 * Uses/changes: p.st, p.amb, S.heat, S.shake, S.lost, me.vx, me.vy, me.pax, peds (witness count within 110 px).
 */
function hitPed(p, sp) {
  // 150 px/s or more is always fatal; from 95 px/s there is a 40% chance.
  const fatal = sp >= 150 || (sp >= 95 && Math.random() < 0.4);
  p.st = fatal ? 'dead' : 'down';
  p.t = 0;
  p.helped = 0;
  p.dx = p.dy = 0;
  p.amb = 1;
  addStain(p.x, p.y, fatal);
  me.vx *= 0.65;
  me.vy *= 0.65;
  S.shake = Math.min(6, S.shake + 3);
  sfxThud();
  spark(p.x, p.y, 3);
  let crowd = 0;
  for (const q of peds) if (q !== p && !q.st && Math.hypot(q.x - p.x, q.y - p.y) < 110) crowd++;
  // Seen if a cop with line of sight is within 260 px or three or more other pedestrians are near.
  const seen = copSees(260) || crowd >= 3;
  if (fatal) {
    S.heat = Math.max(S.heat, seen ? 3 : 1.5);
    addRep(-6);
    toast(
      _t(
        'Fatal accident. {0}',
        seen ? _t('People saw it. The police are coming!') : _t('Nobody seems to have seen it.')
      ),
      'warn'
    );
    if (me.pax.length) {
      let lost = 0;
      me.pax.forEach(q => {
        lost += q.fare;
      });
      S.lost += lost;
      me.pax = [];
      ftxt(me.x, me.y - 14, _t('Passengers flee!'), '#ff4d6d');
    }
  } else {
    S.heat = seen ? Math.max(S.heat, 2) : S.heat + 0.5;
    addRep(-2);
    toast(_t('You hit a pedestrian! {0}An ambulance is on its way.', seen ? _t('People saw it.') + ' ' : ''), 'warn');
  }
  spawnAmbulance(p);
}
/**
 * Per-frame accident logic: ages and expires stains, moves pedestrians that are jumping aside, lets the player stay to help a downed
 * pedestrian, lets pedestrians dodge a fast car, and detects car hits against pedestrians (bump if slower than 22 px/s, else hitPed).
 * @param {number} dt Seconds.
 * Uses/changes: stains, peds (jump, dodged, bump, helped), S.heat, reputation via addRep; reads me.
 */
function updatePedHits(dt) {
  for (const q of stains) q.t += dt;
  while (stains.length && stains[0].t > 80) stains.shift();
  for (const p of peds) {
    if (p.jump > 0 && p.jvx !== undefined) {
      const nx = p.x + p.jvx * dt,
        ny = p.y + p.jvy * dt;
      if (pedGround(nx, ny)) {
        p.x = nx;
        p.y = ny;
      }
    }
  }
  if (S.mode !== 'play' || S.foot) return;
  const sp = Math.hypot(me.vx, me.vy),
    ca = Math.cos(me.a),
    sa = Math.sin(me.a),
    r = me.W * 0.5 + 2.5,
    offs = [-0.3, 0, 0.3];
  for (const p of peds) {
    if (p.st) {
      if (p.st === 'down' && p.amb && sp < 12 && Math.hypot(p.x - me.x, p.y - me.y) < 80) {
        p.helped = (p.helped || 0) + dt;
        if (p.helped > 3 && !p.hd) {
          p.hd = 1;
          S.heat = Math.max(0, S.heat - 0.5);
          addRep(1);
          ftxt(p.x, p.y - 14, _t('You stayed to help'), '#7bd88f');
        }
      }
      continue;
    }
    const dx = p.x - me.x,
      dy = p.y - me.y;
    if (dx * dx + dy * dy > 4900) continue;
    const f = dx * ca + dy * sa,
      l = -dx * sa + dy * ca;
    if (sp > 55 && !p.dodged && f > 0 && f < sp * 0.45 + 14 && Math.abs(l) < 16) {
      // About 62% of pedestrians (p.rd below 0.62) jump sideways in time; the rest stay put.
      p.dodged = 1; /* a car is coming: some people jump aside in time */
      if (p.rd < 0.62) {
        const side = l >= 0 ? 1 : -1;
        p.jump = 0.25;
        p.jvx = -sa * side * 48;
        p.jvy = ca * side * 48;
        p.flee = 1.2;
        ftxt(p.x, p.y - 12, '¡Ay!', '#ffd166');
      }
    }
    if (p.jump > 0) continue;
    let hit = false;
    for (const o of offs) {
      const ox = me.x + ca * o * me.L,
        oy = me.y + sa * o * me.L;
      if (Math.hypot(p.x - ox, p.y - oy) < r) {
        hit = true;
        break;
      }
    }
    if (!hit || S.fly) continue;
    if (sp < 22) {
      if (!(p.bump > 0)) {
        p.bump = 1.5;
        p.flee = 1.2;
        ftxt(p.x, p.y - 12, _t('¡Ojo!'), '#ffd166');
        sfxThud();
      }
    } else hitPed(p, sp);
  }
  for (const p of peds) if (p.bump > 0) p.bump -= dt;
}
/**
 * Sends an ambulance to pedestrian p. At most 2 ambulances exist at once; if the limit is reached or no road spot is found,
 * p.amb is cleared so nobody comes.
 * @param {object} p Hurt pedestrian. Uses/changes: cars (adds an 'amb' car with c.tgt = p), p.amb.
 */
function spawnAmbulance(p) {
  if (cars.filter(c => c.kind === 'amb').length >= 2) {
    p.amb = 0;
    return;
  }
  const c = newCar('amb');
  c.tgt = p;
  if (placeOnRoad(c, 380)) cars.push(c);
  else p.amb = 0;
}
/* The ambulance drives to the road point closest to the patient, stops, and a two-person crew walks the rest of
   the way (across grass, plazas, whatever is walkable, so patients deep inside a park are reached too),
   treats the patient, walks back and climbs in before the ambulance leaves. */
// Ambulance crew members currently walking: {x, y, car, mode ('out', 'work', 'back'), off, work, t, stuck}.
const crews = [];
/**
 * Spawns the two crew members on either side of a stopped ambulance. Uses/changes: crews.
 * @param {object} c The ambulance car.
 */
function deployCrew(c) {
  const px = -Math.sin(c.a),
    py = Math.cos(c.a);
  for (let k = 0; k < 2; k++)
    crews.push({
      x: c.x + px * (k ? -10 : 10),
      y: c.y + py * (k ? -10 : 10),
      col: '#f4f4f4',
      ph: Math.random() * 6,
      crew: 1,
      car: c,
      mode: 'out',
      off: k ? -6 : 6,
      work: 0,
      t: 0,
      stuck: 0
    });
}
/**
 * Treats the ambulance target once: a dead pedestrian is removed, a downed one gets up and runs off.
 * @param {object} c The ambulance (uses c.treated flag). @param {object} p The patient.
 * Uses/changes: peds, p.st, p.flee.
 */
function crewTreat(c, p) {
  if (c.treated || !p) return;
  c.treated = 1;
  if (p.st === 'dead') {
    const k = peds.indexOf(p);
    if (k >= 0) peds.splice(k, 1);
  } else {
    p.st = null;
    p.flee = 3;
    p.amb = 0;
    ftxt(p.x, p.y - 14, _t('Gracias, doctor'), '#7bd88f');
  }
}
/**
 * Moves each crew member: out to the patient (mode out), 3.5 s of treatment (work), back to the ambulance (back).
 * Members are removed when the ambulance is gone or they reach it again (c.crewIn counts them).
 * @param {number} dt Seconds.
 * Uses/changes: crews, c.crewIn, peds via crewTreat. Walks at 64 px/s on walkOk tiles.
 */
function updateCrews(dt) {
  for (let i = crews.length - 1; i >= 0; i--) {
    const q = crews[i],
      c = q.car;
    if (c.dead) {
      crews.splice(i, 1);
      continue;
    }
    const p = c.tgt;
    let tx, ty;
    q.t += dt;
    if (q.mode === 'out') {
      if (!p || !peds.includes(p)) {
        q.mode = 'back';
        continue;
      }
      tx = p.x + q.off;
      ty = p.y + 5;
    } else if (q.mode === 'work') {
      q.work -= dt;
      q.ph += dt * 3;
      if (q.work <= 0) {
        crewTreat(c, p);
        q.mode = 'back';
      }
      continue;
    } else {
      tx = c.x;
      ty = c.y;
    }
    const dx = tx - q.x,
      dy = ty - q.y,
      d = Math.hypot(dx, dy);
    if (d < (q.mode === 'out' ? 7 : 11)) {
      if (q.mode === 'out') {
        q.mode = 'work';
        q.work = 3.5;
      } else {
        crews.splice(i, 1);
        c.crewIn = (c.crewIn || 0) + 1;
      }
      continue;
    }
    const st = 64 * dt,
      nx = q.x + (dx / d) * st,
      ny = q.y + (dy / d) * st;
    let moved = false;
    if (walkOk(nx, q.y)) {
      q.x = nx;
      moved = true;
    }
    if (walkOk(q.x, ny)) {
      q.y = ny;
      moved = true;
    }
    q.ph += dt * 8;
    q.stuck = moved ? Math.max(0, q.stuck - dt) : q.stuck + dt;
    if (q.stuck > 2.5 || q.t > 45) {
      q.x = tx;
      q.y = ty;
      q.stuck = 0;
    }
  }
} /* fail-safe if a crew member is boxed in */
/**
 * Draws the crew members in view (pedestrian sprite plus a red cross, and a flashing dot while treating).
 * Uses: crews, camera CX/CY, S.anim, canvas ctx.
 */
function drawCrews() {
  for (const q of crews) {
    const sx = q.x - CX,
      sy = q.y - CY;
    if (sx < -10 || sx > VW + 10 || sy < -12 || sy > VH + 10) continue;
    ped(q);
    const x = Math.round(sx),
      y = Math.round(sy);
    ctx.fillStyle = '#d62b3a';
    ctx.fillRect(x, y - 3, 1, 2);
    ctx.fillRect(x - 1, y - 2, 3, 1);
    if (q.mode === 'work' && Math.floor(S.anim * 3) % 2) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 2, y - 6, 1, 1);
    }
  }
}
/**
 * Ambulance behaviour as a state machine: go (drive toward the patient) -> stop (brake with the handbrake) -> wait (crew works)
 * -> leave (drive away on the lanes; the car is marked dead once over 900 px from the player).
 * It goes to stop when within 46 px of the patient or when it has started moving away from the closest point it reached.
 * @param {object} c Ambulance car (c.tgt is the patient). @param {number} dt Seconds.
 * Uses/changes: c.state, c.bestD, c.tt (wait timer), c.dead, c.ctrl, crews.
 */
function ambAI(c, dt) {
  const p = c.tgt;
  if (c.state === 'go') {
    if (!p || !peds.includes(p) || !p.st) c.state = 'leave';
    else {
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      c.bestD = Math.min(c.bestD === undefined ? 1e9 : c.bestD, d);
      if (d < 46 || (c.bestD < 300 && d > c.bestD + 10)) c.state = 'stop'; /* reached the closest point of the road */
      else {
        const t = navTarget(c, p.x, p.y, 0.03);
        driveTo(c, dt, t.x, t.y, d < 150 ? c.cruise * 0.55 : c.cruise);
        return;
      }
    }
  }
  if (c.state === 'stop') {
    c.ctrl.thr = -1;
    c.ctrl.str = 0;
    c.ctrl.hand = true;
    if (Math.hypot(c.vx, c.vy) < 8) {
      c.state = 'wait';
      c.tt = 0;
      deployCrew(c);
    }
    return;
  }
  if (c.state === 'wait') {
    c.ctrl.thr = 0;
    c.ctrl.str = 0;
    c.ctrl.hand = true;
    c.tt += dt;
    if ((c.crewIn || 0) >= 2 || c.tt > 70) {
      for (let i = crews.length - 1; i >= 0; i--) if (crews[i].car === c) crews.splice(i, 1);
      crewTreat(c, p);
      c.state = 'leave';
    }
    return;
  }
  const t = navTarget(c, undefined, undefined, 0);
  driveTo(c, dt, t.x, t.y, c.cruise * 0.8);
  if (Math.hypot(c.x - me.x, c.y - me.y) > 900) c.dead = 1;
}

/* ---- crashes between traffic cars, onlookers and the tow truck ----
   When two civilian cars hit each other hard near the player, both stop with their hazard lights on, a few people gather, and after
   a while a tow truck comes and hauls them away one by one. At most two cars are crashed at once, and a new crash waits 40 to 80 s. */
/**
 * Called for every contact between two AI cars: a hard hit near the player starts a crash.
 * @param {object} a Car. @param {object} b Car. @param {number} imp Impact from carVsCar.
 * Uses/changes: a.crash, b.crash, S.crashCd, S.towT, peds (onlookers), the radio ticker.
 */
function maybeCrash(a, b, imp) {
  if (imp < (S.apagonT > 0 ? 14 : 22) || S.crashCd > 0 || S.mode !== 'play') return;
  const ok = k => (k.kind === 'civ' || k.kind === 'rival' || k.kind === 'bus') && !k.crash && !k.static;
  if (!ok(a) || !ok(b) || Math.hypot(a.x - me.x, a.y - me.y) > 650) return;
  if (cars.filter(c => c.crash).length >= 2) return;
  S.crashCd = rand(40, 80) * (S.apagonT > 0 ? 0.5 : 1);
  a.crash = {t: 0};
  b.crash = {t: 0};
  S.towT = 14;
  const x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2;
  spark(x, y, 8);
  if (Math.hypot(x - me.x, y - me.y) < 500) sfxCrash(Math.min(60, imp));
  // a few people come to look, on the nearest sidewalk or plaza
  let n = 0;
  for (let t = 0; t < 40 && n < 4; t++) {
    const tx = Math.floor(x / TS) + ri(-4, 4),
      ty = Math.floor(y / TS) + ri(-4, 4),
      tt = tileAt(tx, ty);
    if (tt !== T.SIDE && tt !== T.PLAZA) continue;
    const p = spawnPed((tx + 0.5) * TS, (ty + 0.5) * TS);
    p.gawk = S.clock + 70;
    p.dx = x < p.x ? -1 : 1;
    p.dy = 0;
    n++;
    if (n === 1) ftxt(p.x, p.y - 12, pick(['¡Ay, qué golpe!', '¡Coño, un choque!', '¡Llamen a la grúa!']), '#fff');
  }
  bulletin('Choque en la calle. Una grúa va en camino.', 'A crash in the street. A tow truck is on its way.', false);
}
/**
 * A crashed car: it stands still with its hazard lights on. If no tow truck has come after 75 s it is removed anyway.
 * @param {object} c Car with c.crash. @param {number} dt Seconds. Uses/changes: c.crash.t, c.dead, c.ctrl.
 */
function crashAI(c, dt) {
  c.crash.t += dt;
  c.ctrl.thr = 0;
  c.ctrl.str = 0;
  c.ctrl.hand = true;
  stepCar(c, dt, c.spec, c.ctrl);
  if (c.crash.t > 75) c.dead = 1;
}
/**
 * Sends the tow truck once the countdown S.towT ends, if any car is still crashed and no tow truck exists.
 * @param {number} dt Seconds. Uses/changes: S.towT, cars.
 */
function towStep(dt) {
  if (!(S.towT > 0)) return;
  S.towT -= dt;
  if (S.towT > 0) return;
  const left = cars.filter(c => c.crash && !c.dead);
  if (!left.length || cars.some(c => c.kind === 'tow')) return;
  const t = newCar('tow');
  if (placeOnRoad(t, 300)) cars.push(t);
  else S.towT = 5;
}
/**
 * Tow truck behaviour: go (drive to the nearest crashed car) -> wait (4 s: hook it up, then the car is gone) -> go to the next one,
 * or leave along the lanes (removed once over 900 px from the player).
 * @param {object} c Tow truck. @param {number} dt Seconds. Uses/changes: c.state, c.tgt, c.tt, the crashed cars.
 */
function towAI(c, dt) {
  if (c.state === 'go' || c.state === 'wait') {
    if (!c.tgt || c.tgt.dead || !cars.includes(c.tgt)) {
      c.tgt = cars
        .filter(k => k.crash && !k.dead)
        .sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y))[0];
      c.state = c.tgt ? 'go' : 'leave';
      c.tt = 0;
    }
  }
  if (c.state === 'go') {
    const d = Math.hypot(c.tgt.x - c.x, c.tgt.y - c.y);
    c.bestD = Math.min(c.bestD === undefined ? 1e9 : c.bestD, d);
    if (d < 52 || (c.bestD < 260 && d > c.bestD + 12)) {
      c.state = 'wait';
      c.tt = 0;
    } else {
      const t = navTarget(c, c.tgt.x, c.tgt.y, 0.03);
      driveTo(c, dt, t.x, t.y, d < 150 ? c.cruise * 0.55 : c.cruise);
      return;
    }
  }
  if (c.state === 'wait') {
    c.ctrl.thr = -1;
    c.ctrl.str = 0;
    c.ctrl.hand = true;
    c.tt += dt;
    if (c.tt > 4 && Math.hypot(c.vx, c.vy) < 8) {
      ftxt(c.tgt.x, c.tgt.y - 10, '🔧', '#ffd166');
      c.tgt.dead = 1;
      c.tgt.towed = 1;
      c.tgt = null;
      c.bestD = undefined;
    }
    return;
  }
  const t = navTarget(c, undefined, undefined, 0);
  driveTo(c, dt, t.x, t.y, c.cruise * 0.8);
  if (Math.hypot(c.x - me.x, c.y - me.y) > 900) c.dead = 1;
}
