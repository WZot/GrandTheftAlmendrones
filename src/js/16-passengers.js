/* ==================== passengers ==================== */
/**
 * Adds one waiting passenger to a random taxi stop, with a destination at least 420 px away. Does nothing if 20 are already waiting.
 * Fare is 8 + distance / 14 dollars (x2.2 for a tourist at a landmark stop, 35% chance there). est is the expected ride time in
 * seconds, used for the tip. pat is how long they wait before leaving (seconds).
 * Uses/changes: paradas[].q (stop queues).
 */
function spawnPax() {
  let waiting = 0;
  paradas.forEach(p => (waiting += p.q.length));
  if (waiting >= 20) return;
  for (let t = 0; t < 14; t++) {
    const p = pick(paradas);
    if (p.q.length >= 2) continue;
    const d = pick(paradas);
    if (d === p) continue;
    const dist = Math.hypot(d.x - p.x, d.y - p.y);
    if (dist < 420) continue;
    const tour = p.lm && Math.random() < 0.35;
    p.q.push({
      x: p.x + rand(-5, 5),
      y: p.y + rand(-5, 5),
      home: p,
      dest: d,
      fare: Math.round((8 + dist / 14) * (tour ? 2.2 : 1)),
      est: dist / 85 + 9,
      pat: rand(32, 46) * (tour ? 0.75 : 1),
      mx: 0,
      col: tour ? '#ffd700' : pick(SHIRTS),
      tour,
      state: 'wait',
      cool: 0,
      ph: Math.random() * 6
    });
    p.q[p.q.length - 1].mx = p.q[p.q.length - 1].pat;
    return;
  }
}
/**
 * Per-frame update of waiting and riding passengers. Spawns new ones, makes them walk to the player's car after a honk (S.hail),
 * boards them (up to capacity()), and pays them out when the car reaches their destination slowly enough.
 * @param {number} dt Seconds.
 * Uses/changes: S.spawnT, S.hail, S.money, S.earned, S.delivered, me.pax, paradas queues. Pig and date passengers from missions
 * go to pigDelivered / rideArrived instead of paying.
 */
function updatePax(dt) {
  S.spawnT -= dt;
  if (S.spawnT <= 0) {
    S.spawnT = rand(1.4, 3);
    spawnPax();
  }
  if (S.hail > 0) S.hail -= dt;
  const sp = Math.hypot(me.vx, me.vy);
  for (const p of paradas)
    for (let i = p.q.length - 1; i >= 0; i--) {
      const q = p.q[i];
      q.cool -= dt;
      if (q.state === 'wait') {
        q.pat -= dt;
        if (q.pat <= 0) {
          p.q.splice(i, 1);
          continue;
        }
        if (S.hail > 0 && q.cool <= 0 && !me.stall) {
          const d = Math.hypot(me.x - q.x, me.y - q.y);
          if (d < 120 && clearLine(q.x, q.y, me.x, me.y)) q.state = 'come';
        }
      } else {
        // "come" state: the passenger walks toward the player's car at 46 px/s, and gives up if it is over 200 px away,
        // out of sight, or the car is stalled.
        // come
        const dx = me.x - q.x,
          dy = me.y - q.y,
          d = Math.hypot(dx, dy);
        if (d > 200 || !clearLine(q.x, q.y, me.x, me.y) || me.stall) {
          q.state = 'wait';
          continue;
        }
        if (d > 9) {
          q.x += (dx / d) * 46 * dt;
          q.y += (dy / d) * 46 * dt;
        }
        q.pat -= dt * 0.3;
        if (d < 16 && sp < 130) {
          if (me.pax.length >= capacity()) {
            q.state = 'wait';
            q.cool = 3;
            ftxt(q.x, q.y - 12, _t('¡Lleno!'), '#ff7a7a');
          } else {
            p.q.splice(i, 1);
            me.pax.push({dest: q.dest, fare: q.fare, est: q.est, t: 0, col: q.col, bail: 0});
            ftxt(me.x, me.y - 14, '→ ' + q.dest.name, '#9be3c4');
            sfxBoard();
            if (me.pax.length > 6) toast(_t("Overloaded! The inspectors won't like this…"), 'warn');
          }
        }
      }
    }
  // dropoff
  for (const q of me.pax) q.t += dt;
  if (!me.stall) {
    for (let i = me.pax.length - 1; i >= 0; i--) {
      const q = me.pax[i];
      const d = Math.hypot(me.x - q.dest.x, me.y - q.dest.y);
      if (d < 62 && sp < 150) {
        if (q.pig || q.date) {
          me.pax.splice(i, 1);
          if (q.date) {
            const mm = q.m;
            setTimeout(() => rideArrived(mm), 60);
          } else pigDelivered();
          continue;
        }
        // Tip: up to 50% of the fare, shrinking to 0 as the ride time q.t reaches the estimate q.est.
        const bonus = Math.round(q.fare * 0.5 * Math.max(0, 1 - q.t / q.est));
        const tot = q.fare + bonus;
        S.money += tot;
        S.earned += tot;
        S.delivered++;
        me.pax.splice(i, 1);
        ftxt(me.x + rand(-8, 8), me.y - 16 - i * 3, '+$' + tot + (bonus ? _t(' (tip {0})', bonus) : ''), '#ffd166');
        sfxCash();
        spawnPed(q.dest.x, q.dest.y, true);
      }
    }
  }
}
/**
 * Creates a pedestrian at (x, y) walking in a random horizontal direction, and adds it to peds. Keeps peds at 60 or fewer by
 * removing the first one that is not hurt.
 * @param {number} x World x. @param {number} y World y. @param {boolean} [walkAway] Passed by some callers; not used here.
 * @returns {object} The new pedestrian.
 * Uses/changes: peds.
 */
function spawnPed(x, y, walkAway) {
  const p = {
    x,
    y,
    dx: Math.random() < 0.5 ? 1 : -1,
    dy: 0,
    sp: rand(12, 20),
    col: pick(SHIRTS),
    flee: 0,
    ph: Math.random() * 6
  };
  peds.push(p);
  p.rd = Math.random();
  if (peds.length > 60) {
    const k = peds.findIndex(q => !q.st);
    peds.splice(k < 0 ? 0 : k, 1);
  }
  return p;
}
/**
 * Per-frame update of pedestrians: tops up to 30 around the player (160 to 420 px away, on walkable tiles), removes far ones,
 * moves them along sidewalks, plazas, grass and sand, and makes them run from a fast player car.
 * Hurt pedestrians (p.st) stay still; after 75 s a 'down' one gets up and flees.
 * @param {number} dt Seconds.
 * Uses/changes: peds; reads me.
 */
function updatePeds(dt) {
  while (peds.length < 30) {
    let ok = false;
    for (let t = 0; t < 12; t++) {
      const a = Math.random() * 6.28,
        r = rand(160, 420),
        x = me.x + Math.cos(a) * r,
        y = me.y + Math.sin(a) * r,
        tx = Math.floor(x / TS),
        ty = Math.floor(y / TS);
      const tt = tileAt(tx, ty);
      if (tt === T.SIDE || tt === T.PLAZA || tt === T.GRASS || tt === T.SAND) {
        const p = spawnPed((tx + 0.5) * TS, (ty + 0.5) * TS);
        const d = pick(DIRS);
        p.dx = d[0];
        p.dy = d[1];
        ok = true;
        break;
      }
    }
    if (!ok) break;
  }
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (Math.hypot(p.x - me.x, p.y - me.y) > (p.st ? 1100 : 700)) {
      peds.splice(i, 1);
      continue;
    }
    if (p.st) {
      p.t = (p.t || 0) + dt;
      if (p.st === 'down' && p.t > 75) {
        p.st = null;
        p.flee = 3;
        p.amb = 0;
      }
      continue;
    } /* hurt people lie still until help comes (or get up after a while) */
    if (p.jump > 0) {
      p.jump -= dt;
    }
    let sp = p.sp;
    if (p.flee > 0) {
      p.flee -= dt;
      sp = 55;
    }
    // flee from fast cars
    const sd = Math.hypot(me.vx, me.vy);
    if (sd > 60 && Math.hypot(p.x - me.x, p.y - me.y) < 34) {
      p.flee = 0.8;
      const d = Math.hypot(p.x - me.x, p.y - me.y) || 1;
      const ax = (p.x - me.x) / d,
        ay = (p.y - me.y) / d;
      if (Math.abs(ax) > Math.abs(ay)) {
        p.dx = Math.sign(ax);
        p.dy = 0;
      } else {
        p.dx = 0;
        p.dy = Math.sign(ay);
      }
    }
    const nx = p.x + p.dx * sp * dt,
      ny = p.y + p.dy * sp * dt,
      tt = tileAt(Math.floor(nx / TS), Math.floor(ny / TS));
    if (tt === T.SIDE || tt === T.PLAZA || tt === T.COBBLE || tt === T.GRASS || tt === T.SAND) {
      p.x = nx;
      p.y = ny;
      if (Math.random() < dt * 0.15) {
        const d = pick(DIRS);
        const t2 = tileAt(Math.floor((p.x + d[0] * 10) / TS), Math.floor((p.y + d[1] * 10) / TS));
        if (t2 === T.SIDE || t2 === T.PLAZA || t2 === T.GRASS || t2 === T.SAND) {
          p.dx = d[0];
          p.dy = d[1];
        }
      }
    } else {
      const opts = DIRS.filter(d => {
        const t2 = tileAt(Math.floor((p.x + d[0] * 10) / TS), Math.floor((p.y + d[1] * 10) / TS));
        return t2 === T.SIDE || t2 === T.PLAZA || t2 === T.GRASS || t2 === T.SAND;
      });
      if (opts.length) {
        const d = pick(opts);
        p.dx = d[0];
        p.dy = d[1];
      } else {
        p.dx *= -1;
        p.dy *= -1;
      }
    }
  }
}
