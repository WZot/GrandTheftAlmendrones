/* ==================== player ==================== */
/**
 * Builds the handling values for the player's car (same shape as SPEC entries) from engine type, passenger count,
 * stolen car type, fuel, the speed buff and upgrades (wheels).
 * @returns {{accel:number,maxV:number,brake:number,grip:number,turn:number}} Values in px/s, px/s^2 and rad/s.
 * Uses: me, ENG, VK, S.buff. An empty tank caps maxV at 38 and cuts accel to 30%.
 */
function mySpec() {
  const e = ENG[me.engine],
    n = me.pax.length;
  let maxV = e.maxV * (1 - 0.02 * n * (1 - e.torque));
  if (me.stolen) maxV *= VK[me.stolen.t] || 1;
  if (me.fuel <= 0) maxV = 38;
  // a tired horse slows down: from 60% tiredness the top speed and the pull fade by up to 55% and 40%
  const tired = isHorse() ? clamp((me.brk - 60) / 40, 0, 1) : 0;
  maxV *= 1 - 0.55 * tired;
  return {
    accel: (e.accel / (1 + e.loadPen * n)) * (me.fuel <= 0 ? 0.3 : 1) * (S.buff > 0 ? 1.25 : 1) * (1 - 0.4 * tired),
    maxV,
    brake: 260 / (1 + 0.05 * n),
    grip: (8.6 * (me.up.wheel ? 1.18 : 1)) / (1 + 0.05 * n),
    turn: (2.75 * (me.up.wheel ? 1.2 : 1)) / (1 + 0.035 * n)
  };
}
/**
 * True while the player drives a stolen horse carriage. It has no engine and no petrol: me.fuel is how well fed the horse is
 * (it grazes while standing on grass), and me.brk is how tired it is (it rests while standing still).
 */
const isHorse = () => !!me.stolen && me.stolen.t === 'cart';
// Maximum passengers the player can carry normally: 6, or 8 with the bench upgrade.
const capacity = () => (me.stolen && VCAP[me.stolen.t]) || 6 + (me.up.bench ? 2 : 0);
/**
 * Draws the sprite of the player's own almendrón from its colour and engine (diesel gets a smokestack).
 * @returns {object} Sprite from carSprite. Uses: me.color, me.engine.
 */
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
/**
 * Rebuilds me.spr, me.L and me.W: from the stolen car if one is being driven, otherwise the player's own car (25 x 12 px).
 * Call after the car, colour or engine changes. Uses/changes: me.spr, me.L, me.W.
 */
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
/**
 * Applies crash damage to the player's car. Hard hits (above 20) are reported to the mission code, and hits above 26 add engine wear.
 * @param {number} imp Impact speed in px/s. @param {number} [mult] Extra wear multiplier (default 1).
 * Uses/changes: me.brk (engine wear, 0 to 100; 100 means stalled), ENG wear and the shocks upgrade.
 */
function damage(imp, mult) {
  if (imp > 20) {
    missionCrash(imp);
    paxJolt(imp);
  }
  const m = ENG[me.engine].wear * (me.up.shocks ? 0.65 : 1) * (mult || 1);
  if (imp > 26) me.brk += (imp - 26) * 0.14 * m;
}
/**
 * Checks the point just ahead of the car (nose plus 0.05 s of movement) and starts the sinking sequence if it is sea.
 * Only runs in play mode, on wheels, at 20 px/s or faster. Uses: me, S.mode, S.foot, S.sink.
 */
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
/**
 * Starts the sinking sequence: closes open dialogs, stops the car, and shows the message (passengers are dropped later, in sinkEnd).
 * @param {number} dx Unit heading x. @param {number} dy Unit heading y. @param {number} sp Speed in px/s (drift is capped at 70).
 * Uses/changes: S.sink, S.mode ('sink'), me velocity and stall, DOM message.
 */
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
/**
 * Ends the sinking sequence: charges Chicho up to 15% of the money (max 150), fails sea-related missions, drops passengers,
 * puts the car back at the garage, clears heat and sends cops back to patrol, then returns to play mode.
 * Uses/changes: S, me, cars (cops), S.mission via failMission, S.cam.
 */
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
/**
 * Draws the sinking effect on screen: ripple rings, rising bubbles and a fade to dark blue over time.
 * Uses: S.sink.t (advanced elsewhere), me, camera CX/CY, canvas ctx.
 */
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
/**
 * Per-frame update of the player's car in play mode. Reads the keys, runs stepCar, then applies engine wear from crashes,
 * sliding and rough ground, fuel use, stalling (passengers bail out) and smoke, spark and skid effects.
 * @param {number} dt Seconds.
 * Uses/changes: me (brk, fuel, stall, cough, pax, thr), S (shake, lost), peds via spawnPed, the wear layer wg; reads K.
 */
function updatePlayer(dt) {
  if (S.fly) {
    flyStep(dt);
    return;
  }
  checkSink();
  const n = me.pax.length,
    e = ENG[me.engine],
    spec = mySpec();
  me.mass = (1 + 0.1 * n) * ((me.stolen && MODEL_MASS[me.stolen.t]) || 1);
  let thr = 0,
    str = 0,
    hand = false;
  if (!me.stall && !S.foot) {
    thr = K.up - K.down;
    hand = !!K.space;
  }
  str = S.foot ? 0 : K.right - K.left;
  if (S.foot) hand = true;
  // A badly worn engine coughs now and then: throttle is cut for 0.28 s.
  if (me.brk > 85 && !isHorse() && !me.stall && me.cough <= 0 && Math.random() < dt * 1.1) {
    me.cough = 0.28;
    sfxPop();
  }
  if (me.cough > 0) {
    me.cough -= dt;
    thr = Math.min(thr, 0);
  }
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
  // Engine wear this frame: sliding, cobble, grass and kerb driving at speed, plain speed, and overloading.
  let add = 0;
  const slip = Math.abs(info.vl);
  if (slip > 75) add += (slip - 75) * 0.025 * dt;
  if (info.tt === T.COBBLE && sp > 40) add += 0.9 * (sp / 100) * dt;
  if (info.tt === T.GRASS && sp > 40) add += 0.7 * (sp / 100) * dt;
  if (info.tt === T.SIDE && sp > 50) add += 0.5 * (sp / 100) * dt;
  if (sp > 20) add += 0.05 * dt * (1 + 0.1 * n);
  if (n > 6 && sp > 80) add += 0.3 * dt;
  const horse = isHorse();
  if (horse) {
    // the horse tires when it runs (above 65% of its top speed, more with passengers) and rests when it stands or walks
    const f = sp / Math.max(1, spec.maxV / (1 - 0.55 * clamp((me.brk - 60) / 40, 0, 1)));
    add = f > 0.65 ? (f - 0.65) * 5 * (1 + 0.1 * n) : f < 0.1 ? -4 : -0.5;
    const was = me.brk;
    me.brk = clamp(me.brk + add * dt, 0, 99);
    if (was < 85 && me.brk >= 85) toast(_t('The horse is exhausted! Let it rest a moment.'), 'warn');
  } else me.brk = Math.min(100, me.brk + add * w);
  // Hitting the kerb at speed adds a wear jump and a shake.
  if (me.prevT === T.ROAD && info.tt === T.SIDE && sp > 85) {
    me.brk += (sp - 85) * 0.035 * w;
    S.shake = Math.min(5, S.shake + 1.5);
    sfxThud();
  }
  me.prevT = info.tt;
  // fuel
  if (horse && S.mode === 'play') {
    // the horse eats grass: standing still on grass refills it quickly; otherwise it slowly gets hungry
    const was = me.fuel;
    if (info.tt === T.GRASS && sp < 14) me.fuel = Math.min(100, me.fuel + 8 * dt);
    else me.fuel = Math.max(0, me.fuel - (0.2 + 0.3 * Math.min(1, sp / 100)) * dt);
    if (was > 15 && me.fuel <= 15) toast(_t('The horse is getting hungry. Find some grass!'), 'warn');
    if (was > 0 && me.fuel <= 0) toast(_t('The horse is starving and slows to a walk.'), 'warn');
  } else if (!me.stall && S.mode === 'play') {
    const rate = (0.12 + 0.36 * Math.max(0, thr) * (0.3 + sp / 200)) * e.fuel * (1 + 0.05 * n) * 0.5;
    const was = me.fuel;
    me.fuel = Math.max(0, me.fuel - rate * dt);
    if (was > 15 && me.fuel <= 15) toast(_t('Fuel low! Find a gas pump (or the garage).'), 'warn');
    if (was > 0 && me.fuel <= 0) toast(_t('¡Sin gasolina! Limping on fumes: the passengers push.'), 'warn');
  }
  // stall
  // Stall: the engine dies, each passenger gets a random bail-out time, and the player must mash SPACE (me.stall.prog)
  // to restart. Progress decays over time; at 0.95 the engine restarts with wear set to 42.
  if (me.brk >= 100 && !me.stall && !horse) {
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
/**
 * Uses one roll of duct tape to repair 24 points of engine wear. Refuses if none is left or the engine is nearly fine (wear < 8).
 * Uses/changes: me.tape, me.brk. Called from the key handler in 34-input.js.
 */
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
