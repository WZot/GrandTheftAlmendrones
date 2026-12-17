/* ==================== player ==================== */
function mySpec() {
  const e = ENG[me.engine],
    n = me.pax.length;
  let maxV = e.maxV * (1 - 0.02 * n * (1 - e.torque));
  if (me.stolen) maxV *= VK[me.stolen.t] || 1;
  if (me.fuel <= 0) maxV = 38;
  return {
    accel: (e.accel / (1 + e.loadPen * n)) * (me.fuel <= 0 ? 0.3 : 1) * (S.buff > 0 ? 1.25 : 1),
    maxV,
    brake: 260 / (1 + 0.05 * n),
    grip: (8.6 * (me.up.wheel ? 1.18 : 1)) / (1 + 0.05 * n),
    turn: (2.75 * (me.up.wheel ? 1.2 : 1)) / (1 + 0.035 * n)
  };
}
const capacity = () => 6 + (me.up.bench ? 2 : 0);
function ownSprite() {
  return carSprite({
    t: 'alm',
    col: me.color,
    roof: me.color === '#b9573c' ? '#c88a4a' : shade(me.color, 18),
    seed: 7,
    rust: me.color === '#b9573c' ? 14 : 3,
    tape: 1,
    door: '#6aa0c0',
    stack: me.engine === 'diesel' ? 1 : 0
  });
}
function refreshSprite() {
  if (me.stolen) {
    const v = me.stolen;
    me.spr = carSprite({t: v.t, col: v.col, seed: v.seed, rust: v.rust || 0});
    me.L = me.spr.L;
    me.W = me.spr.W;
    return;
  }
  me.spr = ownSprite();
  me.L = 25;
  me.W = 12;
}
function damage(imp, mult) {
  if (imp > 20) missionCrash(imp);
  const m = ENG[me.engine].wear * (me.up.shocks ? 0.65 : 1) * (mult || 1);
  if (imp > 26) me.brk += (imp - 26) * 0.14 * m;
}
function checkSink() {
  if (S.mode !== 'play' || S.foot || S.sink) return;
  const sp = Math.hypot(me.vx, me.vy);
  if (sp < 20) return;
  const dx = me.vx / sp,
    dy = me.vy / sp,
    f = me.L / 2 + 3;
  const px = me.x + dx * f + me.vx * 0.05,
    py = me.y + dy * f + me.vy * 0.05;
  if (tileAt(Math.floor(px / TS), Math.floor(py / TS)) === T.SEA) startSink(dx, dy, sp);
}
function startSink(dx, dy, sp) {
  ['pull', 'talk', 'jump', 'dance', 'garage', 'bigmap'].forEach(id => {
    const e = $(id);
    e && e.classList.add('hidden');
  });
  S.sink = {t: 0, vx: dx * Math.min(sp, 70) * 0.6, vy: dy * Math.min(sp, 70) * 0.6, b: 0};
  me.vx = me.vy = 0;
  S.mode = 'sink';
  me.stall = null;
  sfxCrash(30);
  try {
    sfxStatic(0.8);
  } catch (e) {}
  const m = $('sinkMsg');
  m.innerHTML =
    _t('Sleeping with the fishes…') +
    (me.pax.length ? '<small>' + _t('Your passengers swam to shore. No tip.') + '</small>' : '');
  m.classList.remove('hidden');
}
function sinkEnd() {
  dropStolen();
  const m = $('sinkMsg');
  m.classList.remove('on');
  m.classList.add('hidden');
  const fee = Math.min(Math.floor(S.money * 0.15), 150);
  S.money -= fee;
  if (S.mission && (S.mission.id === 'pig' || S.mission.id === 'rom')) failMission('Your almendrón went for a swim.');
  S.date = null;
  me.pax = [];
  Object.assign(me, {x: GARAGE_Z.x, y: GARAGE_Z.y, a: Math.PI / 2, vx: 0, vy: 0, stall: null, brk: 0, thr: 0});
  me.fuel = Math.max(me.fuel, 30);
  S.heat = 0;
  S.chasing = 0;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  S.pullImmune = 6;
  S.sink = null;
  S.cam.x = me.x;
  S.cam.y = me.y;
  S.mode = 'play';
  toast(_t('Chicho fished your almendrón out of the sea and rebuilt the engine. (-${0})', fee), 'warn');
}
function drawSink() {
  const k = S.sink;
  if (!k) return;
  const sx = Math.round(me.x - CX),
    sy = Math.round(me.y - CY),
    t = k.t;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const r = (t * 14 + i * 9) % 26;
    ctx.globalAlpha = Math.max(0, 0.5 - r / 52);
    ctx.strokeStyle = '#dff6ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r + 4, (r + 4) * 0.6, 0, 0, 7);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const ph = (t * 1.6 + i * 0.37) % 1,
      bx = sx + Math.sin(i * 5.3 + t * 2) * 9,
      by = sy - ph * 18;
    ctx.globalAlpha = 0.8 * (1 - ph);
    ctx.fillStyle = '#eaf8ff';
    ctx.fillRect(Math.round(bx), Math.round(by), 2, 2);
  }
  ctx.globalAlpha = Math.min(0.6, Math.max(0, (t - 1.8) / 2.6) * 0.6);
  ctx.fillStyle = '#04233b';
  ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
}
function updatePlayer(dt) {
  checkSink();
  const n = me.pax.length,
    e = ENG[me.engine],
    spec = mySpec();
  me.mass = 1 + 0.1 * n;
  let thr = 0,
    str = 0,
    hand = false;
  if (!me.stall && !S.foot) {
    thr = K.up - K.down;
    hand = !!K.space;
  }
  str = S.foot ? 0 : K.right - K.left;
  if (S.foot) hand = true;
  if (me.brk > 85 && !me.stall && me.cough <= 0 && Math.random() < dt * 1.1) {
    me.cough = 0.28;
    sfxPop();
  }
  if (me.cough > 0) {
    me.cough -= dt;
    thr = Math.min(thr, 0);
  }
  if (me.fuel <= 0 && !me.stall) thr = thr * 1;
  me.thr = thr;
  me.hitCD -= dt;
  const info = stepCar(me, dt, spec, {thr, str, hand});
  const sp = Math.hypot(me.vx, me.vy),
    w = e.wear * (me.up.shocks ? 0.65 : 1);
  if (info.imp > 26) {
    damage(info.imp);
    S.shake = Math.min(6, S.shake + info.imp * 0.05);
    sfxCrash(info.imp);
    spark(me.x + Math.cos(me.a) * 10, me.y + Math.sin(me.a) * 10, 5);
  }
  let add = 0;
  const slip = Math.abs(info.vl);
  if (slip > 75) add += (slip - 75) * 0.025 * dt;
  if (info.tt === T.COBBLE && sp > 40) add += 0.9 * (sp / 100) * dt;
  if (info.tt === T.GRASS && sp > 40) add += 0.7 * (sp / 100) * dt;
  if (info.tt === T.SIDE && sp > 50) add += 0.5 * (sp / 100) * dt;
  if (sp > 20) add += 0.05 * dt * (1 + 0.1 * n);
  if (n > 6 && sp > 80) add += 0.3 * dt;
  me.brk = Math.min(100, me.brk + add * w);
  if (me.prevT === T.ROAD && info.tt === T.SIDE && sp > 85) {
    me.brk += (sp - 85) * 0.035 * w;
    S.shake = Math.min(5, S.shake + 1.5);
    sfxThud();
  }
  me.prevT = info.tt;
  // fuel
  if (!me.stall && S.mode === 'play') {
    const rate = (0.12 + 0.36 * Math.max(0, thr) * (0.3 + sp / 200)) * e.fuel * (1 + 0.05 * n) * 0.5;
    const was = me.fuel;
    me.fuel = Math.max(0, me.fuel - rate * dt);
    if (was > 15 && me.fuel <= 15) toast(_t('Fuel low! Find a gas pump (or the garage).'), 'warn');
    if (was > 0 && me.fuel <= 0) toast(_t('¡Sin gasolina! Limping on fumes: the passengers push.'), 'warn');
  }
  // stall
  if (me.brk >= 100 && !me.stall) {
    me.brk = 100;
    me.stall = {prog: 0, t: 0};
    me.pax.forEach(p => (p.bail = rand(2.5, 5.5)));
    toast(_t('¡SE APAGÓ! Mash SPACE to jump-start!'), 'warn');
    sfxStall();
    S.shake = 4;
  }
  if (me.stall) {
    me.stall.t += dt;
    me.stall.prog = Math.max(0, me.stall.prog - 0.18 * dt);
    for (let i = me.pax.length - 1; i >= 0; i--) {
      const p = me.pax[i];
      if (me.stall.t > p.bail) {
        me.pax.splice(i, 1);
        S.lost += p.fare;
        if (p.pig) failMission('The pig got out!');
        if (p.date) dateFail('She got out of the stalled car!');
        ftxt(me.x, me.y - 12, _t('¡Me bajo! No pago'), '#ff7a7a');
        spawnPed(me.x + rand(-12, 12), me.y + rand(-12, 12), true);
      }
    }
    if (me.stall.prog >= 0.95) {
      me.stall = null;
      me.brk = 42;
      toast(_t('¡Arrancó! Engine back… for now.'), 'good');
      sfxStart();
    }
  }
  // effects
  const rx = me.x - Math.cos(me.a) * 12,
    ry = me.y - Math.sin(me.a) * 12,
    hx = me.x + Math.cos(me.a) * 11,
    hy = me.y + Math.sin(me.a) * 11;
  if (me.brk > 50 && !me.stall && Math.random() < ((me.brk - 45) / 55) * dt * 14) smoke(hx, hy, me.brk > 75);
  if (me.stall && Math.random() < dt * 18) smoke(hx, hy, true);
  if (me.engine === 'diesel' && thr > 0 && Math.random() < dt * 10) smoke(rx, ry, true);
  if (me.brk > 75 && thr > 0 && Math.random() < dt * 0.9) {
    spark(rx, ry, 4);
    sfxPop();
  }
  if (slip > 65 && sp > 30 && S.mode === 'play') {
    const px = -Math.sin(me.a),
      py = Math.cos(me.a);
    wg.fillStyle = 'rgba(20,15,20,.22)';
    wg.fillRect(Math.round(rx + px * 4), Math.round(ry + py * 4), 2, 2);
    wg.fillRect(Math.round(rx - px * 4), Math.round(ry - py * 4), 2, 2);
  }
}
function useTape() {
  if (me.tape <= 0) {
    toast(_t('No duct tape left! Buy more at the garage.'), 'warn');
    return;
  }
  if (me.brk < 8) {
    toast(_t('Engine looks fine. Save the tape.'));
    return;
  }
  me.tape--;
  me.brk = Math.max(0, me.brk - 24);
  ftxt(me.x, me.y - 14, _t('¡Cinta!'), '#cfcfc4');
  sfxTape();
}
