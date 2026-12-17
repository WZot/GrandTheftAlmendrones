/* ==================== AI cars ==================== */
const SPEC = {
  civ: {accel: 130, maxV: 95, brake: 170, grip: 8, turn: 3.1},
  rival: {accel: 215, maxV: 150, brake: 230, grip: 8, turn: 3.0},
  cop: {accel: 235, maxV: 178, brake: 250, grip: 9, turn: 3.2},
  fleet: {accel: 150, maxV: 112, brake: 190, grip: 8, turn: 3.1},
  bus: {accel: 90, maxV: 72, brake: 130, grip: 7, turn: 2.3},
  amb: {accel: 230, maxV: 150, brake: 240, grip: 9, turn: 3.1}
};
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
    c.t = r < 0.5 ? 'alm' : r < 0.78 ? 'mosk' : 'lada';
    c.col = c.t === 'lada' ? pick(LADAC) : pick(ALMC);
    c.cruise = rand(50, 85);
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
    c.cruise = 70;
    c.mass = 1.15;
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
    rust: kind === 'cop' || kind === 'amb' ? 0 : ri(0, 6),
    cop: c.cop,
    amb: c.amb
  });
  c.L = c.spr.L;
  c.W = c.spr.W;
  return c;
}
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
function laneGeom(c, gx, gy, noise) {
  const [dx, dy] = DIRS[c.cd],
    nx = NX(c.ci + dx),
    ny = NY(c.cj + dy),
    rem = (nx - c.x) * dx + (ny - c.y) * dy;
  const nd = peekDir(c, gx, gy, noise),
    [ex, ey] = DIRS[nd];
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
    if (b < 22) v = 0;
    else if (b < 60) v = Math.min(v, (cruise * (b - 22)) / 38);
    if (b < 60 && spd < 6) c.wait = (c.wait || 0) + dt;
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
function offscreen(c, m) {
  return c.x < CX - m || c.x > CX + VW + m || c.y < CY - m || c.y > CY + VH + m;
}
function updateAI(c, dt) {
  if (c.kind === 'cop') copAI(c, dt);
  else if (c.kind === 'rival') rivalAI(c, dt);
  else if (c.kind === 'amb') ambAI(c, dt);
  else {
    const t = navTarget(c, undefined, undefined, 0);
    driveTo(c, dt, t.x, t.y, c.cruise);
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
  const info = stepCar(c, dt, c.spec, c.ctrl);
  const d = Math.hypot(c.x - me.x, c.y - me.y);
  if (c.kind !== 'amb' && (c.kind !== 'cop' || c.state === 'patrol')) {
    if (d > 950 && c.kind !== 'fleet') {
      if (placeOnRoad(c, 380)) {
        c.stuck = 0;
      }
    } else if (d > 1400 && c.kind === 'fleet') placeOnRoad(c, 300);
  }
}
let RIVN = 0;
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
}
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
      sfxHonk(0.6, c.x);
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
let FLN = 0;
function initFleet(c, cost) {
  const nm = ['Tío Rolando', 'Yuniesky', 'El Gallego', 'Mayra la Chofer'];
  c.fs = {name: nm[FLN % nm.length], trips: 0, earn: 0, top: 0, t: 0, cost: cost || 0};
  FLN++;
}
function setRivTab(t) {
  S.rivTab = t;
  renderRivals();
}
function openRivals() {
  if (S.mode !== 'play' && S.mode !== 'paused') return;
  S.mode = 'rivals';
  $('pause').classList.add('hidden');
  renderRivals();
  $('rivals').classList.remove('hidden');
}
function closeRivals() {
  $('rivals').classList.add('hidden');
  S.mode = 'play';
}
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
  $('tabRiv').style.opacity = 0.6;
  $('tabFleet').style.opacity = 1;
}
function renderRivals() {
  if (S.rivTab === 'fleet') {
    renderFleet();
    return;
  }
  $('tabRiv').style.opacity = 1;
  $('tabFleet').style.opacity = 0.6;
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
      d: Math.round(Math.hypot(c.x - me.x, c.y - me.y) / TS) * 1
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
function startChase(c, why) {
  c.state = 'chase';
  c.lost = 0;
  c.near = 0;
  const need = why === 'stolen car' ? 2 : 1;
  if (S.heat < need) {
    S.heat = need;
    toast(why ? _t('¡Policía! They are after you: {0}.', why) : '¡Policía! They spotted you.', 'warn');
  }
}
function copMinor(c, why) {
  S.strikes = (S.strikes || 0) + 1;
  S.copWarnCd = 25;
  const lvl = Math.ceil(S.strikes - 1e-6);
  if (lvl <= 1) {
    toast(_t('¡Oye, compadre! The police noticed: {0}. This is a warning.', why), 'warn');
    sfxHonk(0.5, c.x);
  } else if (lvl === 2) {
    const amt = Math.min(Math.floor(S.money), 12 + me.pax.length * 3);
    S.money -= amt;
    toast(_t('Multa: ${0} ({1}). Next time they will pull you over.', amt, why), 'warn');
  } else startChase(c, why);
}
function copAI(c, dt) {
  const dx = me.x - c.x,
    dy = me.y - c.y,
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
    const inView = S.bribeCd <= 0 && S.mode === 'play' && dist < 240 && (dist < 90 || clearLine(c.x, c.y, me.x, me.y));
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
  // chase
  const los = clearLine(c.x, c.y, me.x, me.y);
  if (los) c.lost = Math.max(0, c.lost - dt * 2);
  else c.lost += dt;
  if ((c.lost > 6 || dist > 480) && S.mode === 'play') {
    c.state = 'patrol';
    return;
  }
  let tx, ty;
  if (los && dist < 300) {
    tx = me.x + me.vx * 0.25;
    ty = me.y + me.vy * 0.25;
  } else {
    const t = navTarget(c, me.x, me.y, 0);
    tx = t.x;
    ty = t.y;
  }
  const da = wrapA(Math.atan2(ty - c.y, tx - c.x) - c.a);
  c.ctrl.str = clamp(da * 2.6, -1, 1);
  c.ctrl.thr = Math.abs(da) > 1.3 ? 0.35 : 1;
  if (!(los && dist < 300) && c.vlim && Math.hypot(c.vx, c.vy) > c.vlim * 1.7) c.ctrl.thr = -0.4;
  if (dist < 30 && Math.hypot(me.vx, me.vy) < 40) c.ctrl.thr = -0.2;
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
            ? _t('Overloaded: {0} passengers', me.pax.length)
            : 'Wanted vehicle (you were seen with heat on, lay low or repaint)',
        'cop'
      );
    }
  } else c.near = Math.max(0, c.near - dt * 0.5);
}
