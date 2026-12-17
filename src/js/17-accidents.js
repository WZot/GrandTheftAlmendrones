/* ==================== road accidents: pedestrians, blood, ambulance ==================== */
const stains = [];
let BLOOD = true;
try {
  BLOOD = localStorage.getItem('gta_blood') !== '0';
} catch (e) {}
function setBlood(b) {
  BLOOD = !!b;
  try {
    localStorage.setItem('gta_blood', BLOOD ? '1' : '0');
  } catch (e) {}
  const e = $('bloodBtn');
  if (e) e.textContent = BLOOD ? _t('🩸 Blood: ON') : _t('🩸 Blood: OFF');
  if (!BLOOD) stains.length = 0;
}
function addStain(x, y, big) {
  if (!BLOOD) return;
  stains.push({x, y, t: 0, s: ri(1, 9999), big: big ? 1 : 0});
  if (stains.length > 24) stains.shift();
}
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
const pedGround = (x, y) => {
  const t = tileAt(Math.floor(x / TS), Math.floor(y / TS));
  return t === T.SIDE || t === T.PLAZA || t === T.COBBLE || t === T.GRASS || t === T.SAND;
};
function copSees(maxD) {
  for (const c of cars)
    if (c.kind === 'cop' && Math.hypot(c.x - me.x, c.y - me.y) < maxD && clearLine(c.x, c.y, me.x, me.y)) return true;
  return false;
}
/* How hard the player's car hit someone decides what happens: a nudge (the person jumps away, shouts), a
   knock-down (injured, ambulance called) or, at high speed, a fatality. Witnesses (a cop or a small crowd)
   decide how much heat it causes. */
function hitPed(p, sp) {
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
    if (!hit) continue;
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
const crews = [];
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
